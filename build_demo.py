"""从本地 RSS 快照构建 GitHub Pages，仅读取公开字段。"""
import json
from urllib.parse import urlsplit
from news import ROOT, OUT, SOURCES


def build():
    source = json.loads((OUT / 'news.json').read_text(encoding='utf-8'))
    rows = []
    for item in source['rows']:
        if item['source'] not in SOURCES or urlsplit(item['url']).scheme not in ('http', 'https'):
            continue
        rows.append({k: item[k] for k in ('title', 'date', 'url', 'area', 'source')})
    if not rows:
        raise ValueError('没有新闻，保留上一次展示页')
    data = dict(rows=rows, status=source['status'], time=source['time'])
    template = (ROOT / 'dashboard.html').read_text(encoding='utf-8')
    page = template.replace('__NEWS_DATA__', json.dumps(data, ensure_ascii=False).replace('<', r'\u003c'))
    page = page.replace('上次采集 ', '展示版 · 采集于 ').replace('来源正常', '来源已采集')
    page = page.replace('双击项目中的「更新新闻.bat」重新采集',
                        '收藏仅保存在当前浏览器 · <a href="https://github.com/Yaxin0406/tiantian-xiaokan">项目源码</a>')
    page = page.replace('updateHeader();loadSaved();\nfunction render()', '''
$("day").hidden=false;
$("day").onchange=()=>render();
updateHeader();loadSaved();
function render()''')
    folder = ROOT / 'docs'
    folder.mkdir(exist_ok=True)
    (folder / 'index.html').write_text(page, encoding='utf-8')
    print(len(rows), '条新闻已写入 docs/index.html')


if __name__ == '__main__':
    build()
