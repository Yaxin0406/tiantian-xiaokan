"""构建公开展示页或更新云端新闻。只接受公开 RSS 字段。"""
import json
import sys
from urllib.parse import urlsplit
from pathlib import Path

from news import ROOT, OUT, SOURCES, fetch_news

DOCS = ROOT / 'docs'


def combine(old, fresh):
    """保留原始入库时间，单源失败时沿用其上次成功状态与文章。"""
    rows, urls, titles = [], set(), set()
    for batch in (old, fresh):
        for item in batch.get('rows', []):
            source = item['source']
            url = item['url'].split('#')[0]
            key = ''.join(item['title'].split()).casefold()
            if source not in SOURCES or urlsplit(url).scheme not in ('http', 'https'):
                continue
            if not key or url in urls or key in titles:
                continue
            urls.add(url)
            titles.add(key)
            rows.append(dict(url=url, source=source, area=SOURCES[source][0],
                             title=item['title'], date=item['date'],
                             first_seen=item.get('first_seen', batch['time'])))
    status = {}
    for name in SOURCES:
        state = fresh['status'].get(name, ['失败', '', 0])
        last = old.get('status', {}).get(name)
        if state[0] != '成功' and last and last[1]:
            state = ['缓存', last[1], last[2], *state[3:]]
        status[name] = state
    if not rows or not any(s[0] == '成功' for s in status.values()):
        raise ValueError('所有来源不可用，保留上一次快照')
    return dict(time=fresh['time'], rows=rows, status=status)


def read(path):
    return json.loads(path.read_text(encoding='utf8'))


def build():
    data = combine({}, read(OUT / 'news.json'))
    data['online'] = True
    template = (ROOT / 'dashboard.html').read_text(encoding='utf8')
    template = template.replace('<script src="v19.js">','<script src="voice-seed.js"></script><script src="v19.js">')
    payload = json.dumps(data, ensure_ascii=False).replace('<', r'\u003c')
    DOCS.mkdir(exist_ok=True)
    article = (ROOT / '语音聊AI.html').read_text(encoding='utf8')
    cover = article.split('<svg class="hero"', 1)[1].split('</svg>', 1)[0]
    work = DOCS / 'works' / 'voice-ai'
    work.mkdir(parents=True, exist_ok=True)
    (work / 'index.html').write_text(article, encoding='utf8')
    (DOCS / 'mic.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg"' + cover + '</svg>', encoding='utf8')
    (DOCS / 'index.html').write_text(template.replace('__NEWS_DATA__', payload), encoding='utf8')


if __name__ == '__main__':
    if '--refresh' in sys.argv:
        target = Path('feed/news.json')
        if target.exists():
            old = read(target)
        else:
            html = (DOCS / 'index.html').read_text(encoding='utf8')
            old = json.loads(html.split('type="application/json">')[1].split('</script>')[0])
        data = combine(old, fetch_news())
        target.write_text(json.dumps(data, ensure_ascii=False), encoding='utf8')
        print(len(data['rows']), data['time'])
    else:
        build()
