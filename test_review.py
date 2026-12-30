from unittest.mock import patch
import unittest
import app
import review
import test_app


class ReviewTests(test_app.TestDashboard):
    def test_access_and_history(self):
        draft=dict(work="one",body="观点。\n"+"补充说明。"*250,action="start")
        def call(**data):
            return self.c.post("/api/review",json=dict(draft,**data))
        self.assertEqual(call().status_code,403)
        self.make_author()
        self.assertEqual(call(urls=["https://invalid.invalid"]).status_code,400)
        result=call().json
        self.assertNotIn("total",result)
        self.assertEqual(result["count"],2)
        rid=result["id"]
        with patch("writer.infer",side_effect=RuntimeError("busy")):
            self.assertEqual(call(action="next",id=rid).status_code,503)
        self.assertEqual(call(action="history").json["items"][0]["votes"],[])
        with patch("review.judge",side_effect=lambda t,p,b:[[4,b[0][0]]]*7):
            step=call(action="next",id=rid).json
            self.assertNotIn("scores",step)
            done=call(action="next",id=rid).json
            self.assertEqual(len(done["scores"]),7)
            self.assertEqual(sum(x["max"] for x in done["scores"]),100)
            self.assertEqual(done["total"],79)  # One long paragraph costs one readability point.
        self.assertEqual(call(action="history",work="other").json["items"],[])
        self.assertEqual(call(action="next",work="other",id=rid).status_code,404)
        self.assertEqual(call(action="history").json["items"][0]["body"],draft["body"])


class ScanTests(unittest.TestCase):
    def test_compare(self):
        phrase="团队使用语音输入后工作效率提高了20%。"
        lines=["在当今科技发展的时代，我们可以使用语音。",phrase,phrase.replace("20","80"),"研究表明读书提高记忆力。","我认为需要实测。"]
        flags=review.scan(lines,[("原文",phrase)])["issues"]
        self.assertEqual([x["label"] for x in flags],["模板化表达","原文有对应表述","数字疑似冲突","缺少依据","作者观点"])
        self.assertEqual(flags[2]["index"],2)
        self.assertIn("20%",flags[2]["match"])

    def test_bad_output(self):
        with patch("writer.infer",return_value="无法评估"):
            with self.assertRaises(ValueError):
                review.judge("标题","观点",[(0,"正文")])

