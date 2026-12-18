import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import app


class TestDashboard(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        for mock in (patch.object(app, 'DB', Path(temp.name)/'test.db'),
                     patch.object(app.news, 'OUT', Path(temp.name))):
            mock.start()
            self.addCleanup(mock.stop)
        app.init()
        self.c = app.app.test_client()

    def test_import(self):
        text = '标题\n量子位 · 2026-12-17 09:00\nhttps://example.org/1'
        self.assertEqual(self.c.post('/api/import', json={'text':text+'\n\nbad'}).status_code,400)
        self.assertFalse(app.snapshot()['rows'])
        for _ in range(2):
            self.assertEqual(self.c.post('/api/import',json={'text':text}).status_code,200)
        app.init()
        row, = app.snapshot()['rows']
        self.assertEqual(row['saved'],1)
        self.c.post('/api/save',json={'url':row['url'],'saved':False})
        self.assertEqual(app.snapshot()['rows'][0]['saved'],0)

    def test_history(self):
        row = dict(title='test', source='量子位', url='https://example.org',date='',area='国内')
        data = dict(rows=[row],status={'量子位':['成功','',1]},time='2026-12-17')
        with patch.object(app.news,'fetch_news',return_value=data):
            self.c.post('/api/collect',json={})
            self.c.post('/api/save',json={'url':row['url'],'saved':True})
            data['time']='2026-12-18'
            data['rows'] += [dict(row,url=row['url']+'/2'),dict(row,title='new',url=row['url']+'/3')]
            self.c.post('/api/collect',json={})
            self.assertEqual(len(app.snapshot()['rows']),2)
            data.update(rows=[],status={'量子位':['失败','',0]})
            self.c.post('/api/collect',json={})
            self.assertEqual(sum(r['saved'] for r in app.snapshot()['rows']),1)
            self.assertEqual(self.c.get('/').status_code,200)
            self.assertEqual(self.c.post('/api/collect',json={},headers={'Origin':'https://example.org'}).status_code,403)
