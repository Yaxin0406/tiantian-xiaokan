import unittest
from unittest.mock import patch

import article_reader
import deep_topics
import test_studio
import topics


BODY = ("某大学研究团队发现，学生使用 AI 助手后，完成作业的时间减少了20%。"
        "然而，在新的对照实验中，学生仍然难以独立解决问题。") * 7


class DeepTests(unittest.TestCase):
    setUp = test_studio.StudioTest.setUp

    def setUpCache(self):
        deep_topics.interpret.cache_clear()
        self.addCleanup(deep_topics.interpret.cache_clear)

    def request_deep(self, client):
        return client.post("/api/topics", json={"action":"deep", "url":self.url})

    @patch("article_reader.read_article")
    def test_author_only_and_stored_urls(self, read):
        self.assertEqual(self.request_deep(self.guest).status_code, 401)
        self.assertEqual(self.request_deep(self.reader).status_code, 403)
        self.url = "https://example.org/unlisted"
        self.assertEqual(self.request_deep(self.author).status_code, 404)
        read.assert_not_called()

    @patch("article_reader.read_article", side_effect=article_reader.ReadError("正文不可用"))
    def test_failed_read_has_no_score(self, read):
        response = self.request_deep(self.author)
        self.assertEqual(response.status_code, 422)
        self.assertNotIn("total", response.json)

    @patch("article_reader.read_article", return_value=BODY)
    @patch("writer.infer", return_value="AI作用：2A\n核心观点：2B\n读者影响：3A\n新发现：1A")
    def test_citations_and_total(self, infer, read):
        self.setUpCache()
        result = self.request_deep(self.author).json
        self.assertEqual(result["sampled"], 10)
        self.assertGreater(result["fragments"], 10)
        self.assertEqual(len(result["scores"]), 6)
        self.assertEqual(sum(s["cap"] for s in result["scores"]), 100)
        self.assertEqual(result["total"], sum(s["points"] for s in result["scores"]))
        self.assertTrue(result["idea"] and result["idea"] in BODY)
        for score in result["scores"]:
            for evidence in score["evidence"]:
                self.assertIn(evidence["quote"], BODY)
        self.request_deep(self.author)
        infer.assert_called_once()

    @patch("article_reader.read_article", return_value=BODY)
    @patch("writer.infer", return_value="错误的模型结果")
    def test_fallback_and_overlap(self, infer, read):
        self.setUpCache()
        result = self.request_deep(self.author).json
        self.assertTrue(result["warning"])
        self.assertEqual(result["sampled"], 0)
        self.assertEqual(result["idea"], "")
        line = BODY.split("。")[0]
        score = deep_topics.overlap("另一标题", [line], [("草稿","原稿",line)], topics.words)
        self.assertEqual(score["points"], 0)
        self.assertIn("原稿", score["reason"])
