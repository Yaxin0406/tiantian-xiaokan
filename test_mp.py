import test_app

class MPTests(test_app.TestDashboard):
    def test_mp(self):
        self.make_author()
        r = self.c.post
        reader = test_app.app.app.test_client()
        reader.post('/api/register',json=dict(name='Reader2',password='Test-only-123'))
        item=dict(slug='',title='新文章',summary='测试',body='## 小标题',cover='',published=False)
        self.assertEqual(reader.post('/api/mp',json=item).status_code,403)
        item['slug']=r('/api/mp',json=item).json['slug']
        url='/api/mp/'+item['slug']
        self.assertEqual(self.c.get(url).json['body'],item['body'])
        self.assertEqual(reader.get('/api/mp').json['items'],[])
        item.update(published=True,title='已修改')
        self.assertEqual(r('/api/mp',json=item).status_code,200)
        self.assertEqual(reader.get('/api/mp').json['items'][0]['title'],'已修改')
        self.assertEqual(reader.get(url).status_code,403)
        reader.post('/api/subscribe',json={'follow':True})
        self.assertEqual(reader.get(url).status_code,200)
        with reader.get('/article.js') as res:
            self.assertEqual(res.status_code,200)
        item['published']=False
        r('/api/mp',json=item)
        self.assertEqual(reader.get(url).status_code,404)
        self.assertEqual(reader.get('/api/mp').json['items'],[])
        reader.post('/api/subscribe',json={'follow':False})
        self.assertEqual(reader.get('/article.js').status_code,404)
