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

    def test_edit_and_share(self):
        endpoint = '/api/library/views/'
        payload = {'title':'私有稿','body':'## 一\n正文'}
        for action in ('preview','save','share','revoke','status','generate'):
            self.assertEqual(self.reader.post(endpoint+action,json=payload).status_code,403)
            self.assertEqual(self.guest.post(endpoint+action,json=payload).status_code,401)
        self.assertEqual(self.author.post(endpoint+'save',json=payload).json['url'],'/library/views/01')
        self.assertEqual(self.author.post('/api/library/materials/save',json=dict(payload,pair='01')).status_code,200)
        self.assertEqual(self.author.post('/api/library/materials/save',json=dict(payload,pair='01')).status_code,409)
        self.assertIn('<h2',self.author.post(endpoint+'preview',json=payload).json['html'])
        self.assertIsNone(self.author.post(endpoint+'status',json={'id':'01'}).json.get('token'))
        url = self.author.post(endpoint+'share',json={'id':'01'}).json['url']
        self.assertEqual(self.guest.get(url).status_code,403)
        self.assertEqual(self.reader.get(url).status_code,403)
        self.reader.post('/api/subscribe',json={'follow':True})
        article=self.reader.get(url).get_data(as_text=True)
        self.assertIn('私有稿',article)
        for term in ('编辑观点','制作观点','素材库','/api/library/'):
            self.assertNotIn(term,article)
        import library
        path=app.DB.parent/'小看001'/'观点库'/'01.md'
        edit=dict(payload,id='01',revision=library.revision(path.read_text('utf8')),body='修改后')
        self.assertEqual(self.author.post(endpoint+'save',json=edit).status_code,200)
        self.assertEqual(self.author.post(endpoint+'save',json=edit).status_code,409)
        self.assertIn('修改后',path.read_text('utf8'))
        self.assertTrue(self.author.post(endpoint+'status',json={'id':'01'}).json['outdated'])
        self.assertNotIn('修改后',self.reader.get(url).get_data(as_text=True))
        new=self.author.post(endpoint+'share',json={'id':'01'}).json['url']
        self.assertEqual(self.reader.get(url).status_code,404)
        self.assertIn('修改后',self.reader.get(new).get_data(as_text=True))
        self.author.post(endpoint+'revoke',json={'id':'01'})
        self.assertEqual(self.reader.get(new).status_code,404)
        self.assertEqual(self.author.post(endpoint+'share',json={'id':'../01'}).status_code,404)

    def test_draft_only(self):
        from unittest.mock import patch
        with patch('writer.infer',return_value='## AI 建议') as model:
            result=self.author.post('/api/library/views/generate',json={'title':'例题'})
            self.assertTrue(model.called)
            self.assertEqual(result.json['body'],'## AI 建议')
            self.assertFalse((app.DB.parent/'小看001'/'观点库'/'01.md').exists())
