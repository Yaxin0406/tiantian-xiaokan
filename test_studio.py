import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import app


class StudioTest(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        for p in (patch.object(app,"DB",Path(tmp.name)/"test.db"),patch.object(app.news,"OUT",Path(tmp.name))):
            p.start()
            self.addCleanup(p.stop)
        app.init()
        self.author,self.reader,self.guest=[app.app.test_client() for _ in range(3)]
        for c,name in [(self.author,"小看001"),(self.reader,"读者")]:
            assert c.post("/api/register",json=dict(name=name,password="Demo-Case-1234")).status_code==200
        self.url="https://example.com/article"
        with app.database() as db:
            db.execute("INSERT INTO authors VALUES('小看001',1)")
            db.execute("INSERT INTO works VALUES('voice-ai','小看001')")
            app.store(db,dict(time="now",rows=[dict(title="科技动态",url=self.url,source="量子位",area="国内",date="")]))
        self.payload=dict(slug="",title="今日图文",body="正文<script>alert(1)</script>",links=[self.url],style="青山",published=False)

    def test_posts(self):
        a,b=self.author,self.reader
        for api in ("generate","compose"):
            self.assertEqual(b.post("/api/"+api,json=self.payload).status_code,403)
        with patch("studio.generate",return_value="初稿"):
            self.assertEqual(a.post("/api/generate",json=self.payload).json["body"],"初稿")
        slug=a.post("/api/compose",json=self.payload).json["slug"]
        path="/works/p/"+slug
        self.assertEqual(b.get(path).status_code,404)
        self.assertIn("草稿预览",a.get(path).get_data(as_text=True))
        self.assertEqual(b.get("/api/draft/"+slug).status_code,403)
        self.assertEqual(a.post("/api/compose",json=dict(self.payload,slug=slug,published=True)).status_code,200)
        self.assertEqual(b.get(path).status_code,302)
        b.post("/api/subscribe",json={"follow":True})
        html=b.get(path).get_data(as_text=True)
        self.assertIn("drawCards",html)
        self.assertNotIn("<script>alert(1)",html)
        self.assertEqual(b.post("/api/respond",json=dict(target=slug,content="好文")).status_code,200)
        self.assertIn("好文",a.get(path).get_data(as_text=True))
        b.post("/api/subscribe",json={"follow":False})
        self.assertEqual(b.post("/api/respond",json=dict(target=slug,stars=2)).status_code,403)

    def test_interaction(self):
        r=self.reader
        for score,status in [(6,400),(True,400),(3,200),(5,200)]:
            self.assertEqual(r.post("/api/respond",json=dict(target=self.url,stars=score)).status_code,status)
        self.assertEqual(self.guest.post("/api/respond",json=dict(target=self.url,stars=5)).status_code,401)
        html=self.guest.get("/story",query_string={"url":self.url}).get_data(as_text=True)
        self.assertIn("5.0 分 · 1 人评分",html)
        self.assertIn("分享链接",self.author.get("/works/voice-ai/").get_data(as_text=True))
        config=dict(theme="护眼",font="宋体",size="大字",source="量子位",area="国内",unread="未读",count="50")
        self.assertEqual(r.post("/api/preferences",json=config).status_code,200)
        self.assertIn('"theme": "护眼"',r.get("/").get_data(as_text=True))
        self.assertNotIn('"theme": "护眼"',self.author.get("/").get_data(as_text=True))

