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
        self.credentials = dict(name="测试甲", password="Test-only-123")
        self.assertEqual(self.c.post("/api/register", json=self.credentials).status_code, 200)

    def make_author(self):
        with app.database() as db:
            db.execute("INSERT INTO authors VALUES('小看001',1)")
            db.execute("INSERT INTO works VALUES('voice-ai','小看001')")

    def test_access(self):
        guest = app.app.test_client()
        path = "/works/voice-ai/"
        self.assertEqual(guest.get(path).status_code,302)
        self.assertNotIn("跟 AI 聊天",guest.get("/guest").get_data(as_text=True))
        self.assertEqual(guest.post("/api/subscribe",json={"follow":True}).status_code,401)
        self.make_author()
        self.assertIn("作者 · 小看001",self.c.get(path).get_data(as_text=True))
        self.assertEqual(guest.post("/api/register",json=dict(self.credentials,name="Viewer",author=True)).status_code,200)
        self.assertEqual(guest.post("/api/register",json=dict(self.credentials,name="viewer")).status_code,409)
        for api in ("collect","import"):
            self.assertEqual(guest.post("/api/"+api,json={}).status_code,403)
        self.assertEqual(guest.get(path).status_code,302)
        for follow,status in [(True,200),(False,302)]:
            self.assertEqual(guest.post("/api/subscribe",json={"follow":follow}).status_code,200)
            self.assertEqual(guest.get(path).status_code,status)
            self.assertEqual("跟 AI 聊天" in guest.get("/").get_data(as_text=True),follow)

    def test_reset(self):
        c=app.app.test_client()
        self.assertEqual(c.post("/api/register",json=dict(name="Guest",password="123456789012")).status_code,400)
        with app.database() as db:
            db.execute("UPDATE users SET reset=1")
        self.assertEqual(c.post("/api/login",json=self.credentials).status_code,428)
        self.assertEqual(c.post("/api/login",json=dict(self.credentials,newPassword="weak")).status_code,400)
        self.assertEqual(c.post("/api/login",json=dict(self.credentials,newPassword="New-Example123")).status_code,200)
        self.assertEqual(c.post("/api/login",json=self.credentials).status_code,401)

    def test_login(self):
        c = self.c
        self.assertEqual(c.post("/api/register",json=self.credentials).status_code,409)
        self.assertEqual(c.post("/api/logout",json={}).status_code,200)
        self.assertIn("注册", c.get("/").get_data(as_text=True))
        for path in ("save","collect","import","read"):
            self.assertEqual(c.post("/api/"+path,json={}).status_code,401)
        self.assertEqual(c.post("/api/login",json=dict(self.credentials,password="wrong-pass")).status_code,401)
        self.assertEqual(c.post("/api/login",json=self.credentials).status_code,200)
        self.assertIn("选题夹", c.get("/").get_data(as_text=True))
        self.assertEqual(c.get("/api/wechat/login").status_code,501)
        with app.database() as db:
            self.assertNotEqual(db.execute("SELECT password_hash FROM users").fetchone()[0],self.credentials["password"])

    def test_accounts(self):
        item = dict(title="test",source="量子位",url="https://example.org",date="",area="国内")
        with app.database() as db:
            app.store(db,dict(rows=[item],time="now"))
        for path,field in (("read","seen"),("save","saved")):
            self.assertEqual(self.c.post("/api/"+path,json={"url":item["url"],field:True}).status_code,200)
        other = app.app.test_client()
        self.assertEqual(other.post("/api/register",json=dict(self.credentials,name="测试乙")).status_code,200)
        self.assertEqual(other.post("/api/read",json={"url":item["url"],"seen":True}, headers={"X-Account":"1"}).status_code,401)
        app.init()
        for uid,expected in [(1,1),(2,0)]:
            row, = app.snapshot(uid)["rows"]
            self.assertEqual((row["saved"],row["seen"]),(expected,expected))

    def test_import(self):
        self.make_author()
        text = '标题\n量子位 · 2026-12-17 09:00\nhttps://example.org/1'
        self.assertEqual(self.c.post('/api/import', json={'text':text+'\n\nbad'}).status_code,400)
        self.assertFalse(app.snapshot(1)['rows'])
        for _ in range(2):
            self.assertEqual(self.c.post('/api/import',json={'text':text}).status_code,200)
        app.init()
        row, = app.snapshot(1)['rows']
        self.assertEqual(row['saved'],1)
        self.c.post('/api/save',json={'url':row['url'],'saved':False})
        self.assertEqual(app.snapshot(1)['rows'][0]['saved'],0)

    def test_history(self):
        self.make_author()
        row = dict(title='test', source='量子位', url='https://example.org',date='',area='国内')
        data = dict(rows=[row],status={'量子位':['成功','',1]},time='2026-12-17')
        with patch.object(app.news,'fetch_news',return_value=data):
            self.c.post('/api/collect',json={})
            self.c.post('/api/save',json={'url':row['url'],'saved':True})
            data['time']='2026-12-18'
            data['rows'] += [dict(row,url=row['url']+'/2'),dict(row,title='new',url=row['url']+'/3')]
            self.c.post('/api/collect',json={})
            self.assertEqual(len(app.snapshot(1)['rows']),2)
            data.update(rows=[],status={'量子位':['失败','',0]})
            self.c.post('/api/collect',json={})
            self.assertEqual(sum(r['saved'] for r in app.snapshot(1)['rows']),1)
            self.assertEqual(self.c.get('/').status_code,200)
            self.assertEqual(self.c.post('/api/collect',json={},headers={'Origin':'https://example.org'}).status_code,403)
