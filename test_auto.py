from datetime import datetime
from unittest.mock import patch
import test_app
import app

class AutoTests(test_app.TestDashboard):
    def test_slots(self):
        for clock, slot in [('00:00','22 22:00'),('07:29','22 22:00'),('07:30','23 07:30'),
                            ('11:59','23 07:30'),('12:00','23 12:00'),('18:00','23 18:00'),('22:00','23 22:00')]:
            self.assertEqual(app.due_slot(datetime.fromisoformat('2026-12-23T'+clock+'+08:00')), '2026-12-'+slot)

    def test_auto(self):
        now = datetime.fromisoformat('2026-12-23T12:01+08:00')
        feed = dict(time='2026-12-23 12:01',rows=[],status={'x':['失败','',0]})
        with patch.object(app.news,'fetch_news',return_value=feed) as fetch:
            app.refresh_due(now)
            app.refresh_due(now+app.timedelta(minutes=9))
            self.assertEqual(fetch.call_count,1)
            feed.update(time='2026-12-23 12:11',status={'x':['成功','',1]})
            app.refresh_due(now+app.timedelta(minutes=10))
            app.refresh_due(now+app.timedelta(hours=1))
            self.assertEqual(fetch.call_count,2)
            self.assertEqual(self.c.get('/api/news-sync?uid=1').json['time'],feed['time'])
            self.assertEqual(self.c.get('/api/news-sync?uid=1&since=2026-12-23%2012:11').status_code,204)
            self.assertEqual(self.c.get('/api/news-sync?uid=0').status_code,401)
