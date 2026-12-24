import unittest
from datetime import date
from unittest.mock import patch
import app
import topics
import test_studio


class TopicTests(unittest.TestCase):
    setUp = test_studio.StudioTest.setUp

    def test_access(self):
        for client,status in ((self.guest,401),(self.reader,403)):
            self.assertEqual(client.post("/api/topics",json={}).status_code,status)
        self.assertEqual(self.author.post("/api/topics",json=dict(action="angles",url="outside")).status_code,404)

    def test_dedup(self):
        self.author.post("/api/compose",json=self.payload)
        data=self.author.post("/api/topics",json={}).json
        self.assertEqual(data["items"],[])
        self.assertIn("草稿",data["excluded"][0]["reason"])
        self.assertTrue(topics.similar(topics.words("机器人怎么学会做家务？"), topics.words("机器人如何学会做家务")))
        self.assertFalse(topics.similar(topics.words("AI 聊天"), topics.words("AI 训练")))

    def test_scores(self):
        today=date(2026,12,24)
        values=topics.score("首次研究报告：学生如何让机器人学习做家务？3款免费手机工具发布",str(today),today)
        self.assertEqual(values["时效性"][0],30)
        self.assertEqual(sum(v[0] for v in values.values()),100)
        self.assertEqual(topics.score("AI","2027-01-01",today)["时效性"][0],0)

    def test_evidence(self):
        today=date(2026,12,24)
        plain=topics.score("Latest news？",str(today),today)
        self.assertEqual(sum(v[0] for v in plain.values()),30)
        self.assertEqual(topics.score("测试测试","2026-12-19",today)["时效性"][0],15)
        value,reason=topics.score("测试测试","",today)["实用性"]
        self.assertEqual(value,8)
        self.assertIn("测试」+8",reason)

    def test_filter_and_sort(self):
        today=str(topics.datetime.now(app.news.BJ).date())
        with app.database() as db:
            rows=[dict(url=f"https://example.org/{i}",title=f"Project{i} release",
                       date=today,area="海外",source="Demo") for i in range(20)]
            rows.append(dict(url="https://example.org/robot",title="机器人家务教程",
                             date=today,area="国内",source="Demo"))
            app.store(db,dict(time=today,rows=rows))
        def fetch(order,**filters):
            return self.author.post("/api/topics",json=dict(order=order,filters=filters))
        for order in ("score","asc","实用性"):
            items=fetch(order,source="Demo").json["items"]
            self.assertEqual(len(items),21)
            values=[x["detail"][order][0] if order in topics.CAPS else x["score"] for x in items]
            self.assertEqual(values,sorted(values,reverse=order!="asc"))
        filters=dict(themes=["工具办公","机器人与硬件"],area="国内",days=1,
                     source="Demo",q="语音 家务",min=45)
        self.assertEqual(fetch("ai",**filters).json["items"][0]["title"],"机器人家务教程")
        self.assertFalse(fetch("score",**dict(filters,min=100)).json["items"])
        self.assertEqual(fetch("score",days=-1).status_code,400)
        self.assertEqual(fetch("score",themes=["未知"]).status_code,400)

    def test_model_and_cache(self):
        topics.rank.cache_clear()
        self.addCleanup(topics.rank.cache_clear)
        with patch("topics.ask",return_value="家务机器人：B\n智能工作流：A\n智能工作流：A") as model:
            for _ in range(2):
                self.assertEqual(topics.rank("day",("工作流","机器人","视频")),[1,0])
            model.assert_called_once()
        with patch("topics.ask",return_value="如果科技动态进入课堂会怎样？\n为什么要学做家务？\n怎样验证它的能力？"):
            result=self.author.post("/api/topics",json=dict(action="angles",url=self.url))
            self.assertEqual(len(result.json["angles"]),3)
        with patch("topics.ask",side_effect=RuntimeError("busy")):
            self.assertEqual(self.author.post("/api/topics",json=dict(action="angles",url=self.url)).status_code,503)

