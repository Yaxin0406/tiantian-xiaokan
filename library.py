"""只处理汇总文档用到的 Markdown 子集。原文不进入静态目录。"""
import re
from html import escape
from flask import abort, g, render_template, send_file, request

LIBRARIES = {'materials':'素材库', 'views':'观点库'}


def inline(s):
    text = escape(s)
    link = re.fullmatch(r'\[(.+?)\]\((https?://[^\s]+)\)', text)
    if link:
        return f'<a href="{link[2]}" target="_blank" rel="noreferrer">{link[1]} ↗</a>'
    return re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', text)


def render(text):
    parts, toc = [], []
    for block in text.strip().split('\n\n')[1:]:
        if not block:
            continue
        if block.startswith('| ') and '\n| ---' in block:
            parts.append('<div class="scroll"><table>')
            for i,row in enumerate(block.splitlines()):
                if i == 1:
                    continue
                tag = 'td' if i else 'th'
                parts.append('<tr>'+''.join(f'<{tag}>{inline(c.strip())}</{tag}>'
                            for c in row.strip('|').split('|'))+'</tr>')
            parts.append('</table></div>')
        elif match := re.fullmatch(r'(#{2,4}) (.+)', block):
            level = len(match[1])
            heading = match[2].replace('**','')
            index = len(toc)
            toc.append((level,heading))
            parts.append(f'<h{level} id="s{index}">{escape(heading)}</h{level}>')
        elif block.startswith('- '):
            parts.append('<p class="item">•　'+inline(block[2:])+'</p>')
        else:
            parts.append('<p>'+inline(block)+'</p>')
    return ''.join(parts),toc


def install(app, folder):
    @app.get('/library/<kind>')
    @app.get('/library/<kind>/<number>')
    def library(kind,number=None):
        if not g.user or g.user['author'] != '小看001':
            abort(403)
        if kind not in LIBRARIES:
            abort(404)
        other = 'views' if kind=='materials' else 'materials'
        root = folder() / '小看001' / LIBRARIES[kind]
        records = []
        for file in sorted(root.glob('*.md'), reverse=True):
            if not re.fullmatch('[0-9]+',file.stem):
                continue
            text = file.read_text(encoding='utf8')
            first,_,body = text.partition('\n\n')
            title = re.sub(r'^# (?:\d+　)?','',first)
            brief = next((s for s in body.split('\n\n') if len(s)>45 and not s.startswith(('#','|','[','**讨论原文'))),'')
            records.append(dict(id=file.stem,title=title,length=len(text),brief=brief.replace('**','')[:105]))
        current = next((r for r in records if r['id']==number),None)
        html,toc = '',[]
        if number is not None:
            if not current:
                abort(404)
            path = root/(number+'.md')
            if 'download' in request.args:
                return send_file(path,as_attachment=True,download_name=LIBRARIES[kind]+'-'+number+'.md')
            html,toc = render(path.read_text(encoding='utf8'))
        return render_template('library.html', kinds=LIBRARIES,kind=kind,other=other,
                               current=current,records=records,html=html,toc=toc)

