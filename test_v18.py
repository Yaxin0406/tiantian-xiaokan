import io
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

import app
import news
import test_app


class FeedbackTests(unittest.TestCase):
    setUp = test_app.TestDashboard.setUp
    make_author = test_app.TestDashboard.make_author

    def test_feedback(self):
        self.make_author()
        url = "/api/feedback"
        reader = app.app.test_client()
        self.assertEqual(reader.post(url,json=dict(action="list")).status_code,401)
        reader.post("/api/register",json=dict(name="Reader2",password="Test-only-123"))
        payload = dict(action="create",category="内容纠错",body="正文有错字")
        for bad in ["   ","长"*501]:
            self.assertEqual(reader.post(url,json=dict(payload,body=bad)).status_code,400)
        item = reader.post(url,json=payload).json["items"][0]
        other = app.app.test_client()
        other.post("/api/register",json=dict(name="Reader3",password="Test-only-123"))
        self.assertEqual(other.post(url,json=dict(action="list")).json["items"],[])
        change = dict(action="resolve",id=item["id"],resolved=True)
        self.assertEqual(reader.post(url,json=change).status_code,403)
        self.assertEqual(self.c.post(url,json=change).json["items"][0]["body"],payload["body"])
        self.assertTrue(reader.post(url,json=dict(action="list")).json["items"][0]["resolved"])
        self.assertFalse(self.c.post(url,json=dict(change,resolved=False)).json["items"][0]["resolved"])

    def test_versions(self):
        local = self.c.get("/").get_data(as_text=True)
        public = (news.ROOT/"docs/index.html").read_text(encoding="utf8")
        self.assertIn(">V2.3.1</button>",local)
        self.assertIn("正文深度评估",local)
        self.assertIn(">V2.2</button>", public)
        for page in (local, public):
            self.assertIn('id="reportBtn"', page)
            for n in range(3,10):
                self.assertIn("<strong>V1."+str(n),page)


class RecoveryTests(unittest.TestCase):
    @patch("news.time.sleep")
    @patch("news.urlopen")
    def test_retry(self, fetch, sleep):
        xml = b"<rss><channel><item><title>AI</title><link>https://example.org</link></item></channel></rss>"
        with tempfile.TemporaryDirectory() as tmp, patch.object(news,"OUT",Path(tmp)):
            fetch.side_effect = [TimeoutError(),io.BytesIO(xml),TimeoutError(),TimeoutError(),
                                 HTTPError("https://example.org",404,"Missing",{},None)]
            good = news.collect("OpenAI")
            self.assertNotIn("error",good)
            self.assertEqual(len(good["rows"]),1)
            cached = news.collect("OpenAI")
            self.assertIn("error",cached)
            self.assertEqual(cached["rows"],good["rows"])
            self.assertIn("error",news.collect("OpenAI"))
            self.assertEqual(fetch.call_count,5)
            self.assertEqual(sleep.call_count,2)
