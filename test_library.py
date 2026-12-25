import unittest
import app
import test_studio


class LibraryTest(unittest.TestCase):
    setUp = test_studio.StudioTest.setUp

    def test_limit_and_role(self):
        c = self.guest
        for length, expected in ((25,400),(24,200)):
            password="Tt-1"+"!"*(length-4)
            payload=dict(name="读者乙",password=password,role="reader")
            self.assertEqual(c.post("/api/register",json=payload).status_code,expected)
            self.assertEqual(c.post("/api/login",json=payload).status_code,expected)
        c.post("/api/logout",json={})
        payload.update(role="author")
        self.assertEqual(c.post("/api/login",json=payload).status_code,403)
        self.assertEqual(c.post("/api/register",json=payload).status_code,400)
        self.assertEqual(c.get('/library/views').status_code,403)

    def test_visibility(self):
        for name,slug in [('素材库','materials'),('观点库','views')]:
            d=app.DB.parent/'小看001'/name
            d.mkdir(parents=True)
            (d/'01.md').write_text('# 测试稿\n\n## 标题\n\n<script>bad()</script>',encoding='utf8')
            url='/library/'+slug
            self.assertIn(name,self.author.get('/').get_data(as_text=True))
            self.assertNotIn(name,self.reader.get('/').get_data(as_text=True))
            self.reader.post('/api/subscribe',json={'follow':True})
            for path in (url,url+'/01',url+'/01?download'):
                for c in (self.reader,self.guest):
                    self.assertEqual(c.get(path).status_code,403)
                with self.author.get(path) as result:
                    self.assertEqual(result.status_code,200)
                    if '?' not in path:
                        self.assertNotIn('<script>bad()',result.get_data(as_text=True))
            self.assertEqual(self.author.get(url+'/999').status_code,404)
        self.assertEqual(self.guest.get('/instance/小看001/素材库/01.md').status_code,404)
        self.assertFalse(any(self.reader.get('/api/news-sync?uid=2&revision=-1').json['status'].values()))
