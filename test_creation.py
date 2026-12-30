from unittest.mock import patch
import app
import creation
import test_app


class CreationTests(test_app.TestDashboard):
    def test_author_only_and_source_validation(self):
        request = dict(action="ideas", urls=["https://example.org/not-in-library"])
        self.assertEqual(self.c.post("/api/creation",json=request).status_code,403)
        self.make_author()
        with patch("creation.read") as read:
            self.assertEqual(self.c.post("/api/creation",json=request).status_code,400)
            read.assert_not_called()

    def test_uses_body_and_stops_on_failure(self):
        self.make_author()
        row=dict(title="测试标题",url="https://example.org/news",date="2026-12-30",area="国内",source="测试")
        with app.database() as db:
            app.store(db,dict(time="today",rows=[row]))
        payload=dict(action="ideas",urls=[row["url"]])
        with patch("creation.read",side_effect=creation.article_reader.ReadError("未读到原文")),patch("writer.infer") as infer:
            self.assertEqual(self.c.post("/api/creation",json=payload).status_code,422)
            infer.assert_not_called()
        with patch("creation.read",return_value="正文证据"),patch("writer.infer",return_value="日常影响：保留完整信息。\n认知误区：先弄清场景。\n实际行动：记录关键词。") as infer:
            res=self.c.post("/api/creation",json=payload)
            self.assertEqual(len(res.json["result"]),3)
            self.assertIn("正文证据",infer.call_args.args[0])

    def test_private_plan(self):
        self.make_author()
        draft=dict(title="文章",slug="",summary="",body="成稿",cover="",published=False,plan='{"notes":"私有材料"}')
        draft["slug"]=self.c.post("/api/mp",json=draft).json["slug"]
        url="/api/mp/"+draft["slug"]
        self.assertEqual(self.c.get(url).json["plan"],draft["plan"])
        draft["published"]=True
        self.c.post("/api/mp",json=draft)
        viewer=app.app.test_client()
        viewer.post("/api/register",json=dict(self.credentials,name="Viewer"))
        viewer.post("/api/subscribe",json={"follow":True})
        self.assertNotIn("plan",viewer.get(url).json)

    def test_no_fake_success(self):
        self.make_author()
        with patch("writer.infer",side_effect=RuntimeError("busy")):
            res=self.c.post("/api/creation",json=dict(action="ideas",notes="学习材料"))
            self.assertEqual(res.status_code,503)
            self.assertNotIn("result",res.json)
