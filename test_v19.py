import unittest
from unittest.mock import patch
import app
import test_studio


class HomeTests(unittest.TestCase):
    setUp = test_studio.StudioTest.setUp

    def test_recommendations(self):
        def items(client):
            return client.get("/api/featured").json["items"]
        a = self.author
        draft = dict(slug="",title="专栏测试",summary="",body="正文",cover="",published=False)
        draft["slug"] = a.post("/api/mp",json=draft).json["slug"]
        self.assertFalse(items(a))
        draft["published"] = True
        with patch("studio.now",return_value="2026-12-20 12:00"):
            a.post("/api/mp",json=draft)
        with patch("studio.now",return_value="2026-12-20 12:05"):
            a.post("/api/compose",json=dict(self.payload,published=True))
        self.assertEqual([x["kind"] for x in items(a)],["gallery","column"])
        import json
        html=self.author.get("/").get_data(as_text=True)
        payload=json.loads(html.split('id="payload" type="application/json">')[1].split('</script>')[0])
        self.assertEqual(payload["account"]["featured"]["items"],items(a))
        self.assertFalse(items(self.guest))
        self.assertFalse(items(self.reader))
        self.reader.post("/api/subscribe",json={"follow":True})
        self.assertEqual(items(a),items(self.reader))
        a.post("/api/mp",json=dict(draft,published=False))
        self.assertEqual([x["kind"] for x in items(self.reader)],["gallery"])

    def test_interrupted_feed(self):
        import io
        from http.client import IncompleteRead
        xml = b"<rss><channel><item><title>AI</title><link>https://example.org</link></item></channel></rss>"
        with patch("news.time.sleep"), patch("news.urlopen",side_effect=[
                IncompleteRead(b""),io.BytesIO(xml)]) as fetch:
            feed=app.news.fetch_news("MIT News")
        self.assertEqual(fetch.call_count,2)
        self.assertEqual(list(feed["status"]),["MIT News"])
        self.assertEqual(feed["status"]["MIT News"][0],"成功")

    def test_voice_edits(self):
        path="/api/voice-edit"
        url="/works/voice-ai/"
        self.assertEqual(self.reader.get(path).status_code,403)
        self.assertEqual(self.guest.get(path).status_code,403)
        edit=self.author.get(path).json["content"]
        self.assertEqual(len(edit["pages"]),8)
        edit["pages"][0][1]="新版标题"
        edit["pages"][1][2]="<script>坏标签</script>"
        edit["summary"]="修改后的简介"
        self.assertEqual(self.reader.post(path,json=dict(edit,slot="live")).status_code,403)
        self.assertTrue(self.author.post(path,json=dict(edit,slot="draft")).json["ok"])
        self.assertNotIn("新版标题",self.author.get(url).get_data(as_text=True))
        self.assertTrue(self.author.get(path).json["draft"])
        self.assertTrue(self.author.post(path,json=dict(edit,slot="live")).json["ok"])
        self.assertFalse(self.author.get(path).json["draft"])
        self.reader.post("/api/subscribe",json=dict(follow=True))
        page=self.reader.get(url).get_data(as_text=True)
        self.assertIn("新版标题",page)
        self.assertNotIn("<script>坏标签",page)
        self.assertEqual(page.count("<article"),8)
        self.assertIn("修改后的简介",self.reader.get("/").get_data(as_text=True))
        self.assertEqual(self.author.post(path,json=dict(edit,slot="live",pages=[])).status_code,400)

    def test_column_generation(self):
        payload=dict(links=[self.url],column=True,notes="说明影响")
        self.assertEqual(self.reader.post("/api/generate",json=payload).status_code,403)
        with patch("writer.read_article",return_value="示例原文"), patch(
                "writer.infer",return_value="文章标题\r\n"+"这是文章内容。"*12) as model:
            result=self.author.post("/api/generate",json=payload).json
            self.assertIn("示例原文",model.call_args.args[0])
            self.assertTrue(model.call_args.kwargs["column"])
            self.assertEqual(result["title"],"文章标题")
            self.assertIn(self.url,result["body"])
            self.assertEqual(self.author.get("/api/mp").json["items"],[])

    def test_single(self):
        with app.database() as db:
            app.store(db,dict(rows=[],time="2026-12-24 07:30",status={"量子位":["成功","07:30",9]}))
        before=app.snapshot(1)
        self.assertEqual(len(before["status"]),8)
        url="/api/collect"
        source="MIT News"
        sample=dict(rows=[],time="2026-12-24 12:05",status={source:["失败","",0,"连接超时"]})
        with patch("news.fetch_news",return_value=sample) as fetch:
            self.assertEqual(self.reader.post(url,json=dict(source=source)).status_code,403)
            self.assertEqual(self.author.post(url,json={"source":"unknown"}).status_code,400)
            after=self.author.post(url,json=dict(source=source)).json["data"]
            fetch.assert_called_once_with(source)
        self.assertEqual(after["time"],before["time"])
        self.assertEqual(after["status"]["量子位"],before["status"]["量子位"])
        self.assertEqual(after["status"][source][-1],"连接超时")
        self.assertNotEqual(after["revision"],before["revision"])
        self.assertEqual(self.author.get("/api/news-sync?uid=1&revision="+str(before["revision"])).status_code,200)
