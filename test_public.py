import unittest
from build_demo import combine, DOCS
import json


class PublicFeedTest(unittest.TestCase):
    def test_history(self):
        html = (DOCS / 'index.html').read_text(encoding='utf8')
        old = json.loads(html.split('type="application/json">')[1].split('</script>')[0])
        item = old['rows'][0]
        duplicate = dict(item, url='https://example.org/other')
        new = dict(item, title='测试新内容', url='https://example.org/new', saved=1)
        new.pop('first_seen', None)
        feed = combine(old, dict(time='2027-01-02 12:00', rows=[duplicate, new],
                                 status={'量子位': ['成功', '2027-01-02 12:00', 1]}))
        self.assertEqual(len(feed['rows']), len(old['rows']) + 1)
        self.assertEqual(feed['rows'][-1]['first_seen'], '2027-01-02 12:00')
        self.assertNotIn('saved', feed['rows'][-1])
        self.assertEqual(feed['status']['OpenAI'][0], '缓存')
        with self.assertRaises(ValueError):
            combine(old, dict(time='', rows=[], status={}))

    def test_gallery(self):
        work = DOCS / 'works/voice-ai/index.html'
        self.assertEqual(work.read_text(encoding='utf8'),
                         (DOCS.parent / '语音聊AI.html').read_text(encoding='utf8'))
        self.assertEqual(work.read_text(encoding='utf8').count('<article'), 8)
        self.assertTrue((DOCS / 'mic.svg').exists())
