"""只处理汇总文档用到的 Markdown 子集。原文不进入静态目录。"""
import re
import secrets
import threading
import hashlib
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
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
    body = text.partition('\n')[2]
    for block in re.findall(r'^\|[^\n]*(?:\n\|[^\n]*)*|^[^\n]+', body, re.M):
        if not block:
            continue
        if re.search(r'\n\|\s*:?-{3}',block):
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


OWNER = '小看001'
lock = threading.Lock()


def save_file(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(mode='w', encoding='utf8', dir=path.parent, delete=False) as tmp:
        tmp.write(text)
    Path(tmp.name).replace(path)


def split_text(text):
    title, _, body = text.partition('\n')
    return title.removeprefix('# '), body.strip('\n')


def revision(text):
    return hashlib.sha256(text.encode()).hexdigest()


def install(app, folder):
    def root(kind):
        if kind not in LIBRARIES:
            abort(404)
        return folder()/OWNER/LIBRARIES[kind]

    def author():
        if not g.user or g.user['author'] != OWNER:
            abort(403)

    def path_for(kind, number):
        if not isinstance(number,str) or not re.fullmatch('[0-9]{2,9}',number):
            abort(404)
        return root(kind)/(number+'.md')

    def ids(kind):
        return {f.stem for f in root(kind).glob('*.md') if re.fullmatch('[0-9]{2,9}',f.stem)}

    def record(kind, number):
        path = path_for(kind,number)
        if not path.is_file():
            abort(404)
        text = path.read_text(encoding='utf8')
        title, body = split_text(text)
        lines = [s for s in body.split('\n\n') if not s.startswith(('#','|','[','**讨论原文'))]
        brief = next((s for s in lines if len(s)>45), next(iter(lines),''))
        brief = brief.replace('**','').removeprefix('摘要　')
        return dict(id=number,title=title,body=body,revision=revision(text),
                    brief=brief[:104]+('…' if len(brief)>104 else ''))

    @app.get('/library/<kind>')
    @app.get('/library/<kind>/<number>')
    def library(kind,number=None):
        author()
        other = 'views' if kind=='materials' else 'materials'
        ctx = dict(kinds=LIBRARIES, kind=kind, other=other, owner=OWNER,
                   label='观点' if kind=='views' else '素材')
        editing = 'edit' in request.args
        current = record(kind,number) if number else None
        if editing:
            pair = request.args.get('pair') if not number else None
            seed = record(other,pair) if pair else None
            if pair and path_for(kind,pair).exists():
                abort(409)
            return render_template('library.html',**ctx,current=current,editing=True,seed=seed)
        if current:
            if 'download' in request.args:
                return send_file(path_for(kind,number),as_attachment=True,
                                 download_name=LIBRARIES[kind]+'-'+number+'.md')
            html,toc = render('# 标题\n\n'+current['body'])
            return render_template('library.html',**ctx,current=current,html=html,toc=toc,
                                   paired=number in ids(other))
        records = [record(kind,i) for i in sorted(ids(kind),key=int,reverse=True)]
        return render_template('library.html',**ctx,records=records,pairs=ids(other))

    @app.post('/api/library/<kind>/<action>')
    def library_write(kind,action):
        author()
        directory = root(kind)
        data = request.get_json()
        if not isinstance(data,dict):
            abort(400)
        number = data.get('id')
        if action in ('preview','save','generate'):
            title,body = data.get('title',''),data.get('body','')
            if not isinstance(title,str) or not isinstance(body,str) or len(body)>200000 or len(title)>160:
                abort(400,description='标题限 160 字，正文限 20 万字。')
            title = title.strip()
            body = body.replace('\r\n','\n').strip('\n')
            if '\n' in title or '\r' in title:
                abort(400)
            if action=='preview':
                return {'html':render('# 标题\n\n'+body)[0]}
            if not title:
                abort(400,description='请填写标题。')
            if action=='generate':
                import writer
                if not writer.lock.acquire(False):
                    return {'message':'本机模型正在使用，请稍后再试。'},409
                try:
                    task = ('写一篇有明确论点、推理、反方观点和结论的中文科技短论。' if kind=='views'
                            else '从不同角度展开中文头脑风暴，给出待核实的问题、可行实验和衍生选题。')
                    prompt = ('<|im_start|>system\n'+task+'用 Markdown 二级标题分段，不重复标题，不编造数据或文献。'
                              '<|im_end|>\n<|im_start|>user\n'+(title+'\n'+body[:1200]).replace('<|','')
                              +'<|im_end|>\n<|im_start|>assistant\n')
                    return {'body':writer.infer(prompt,column=True)}
                except (OSError,RuntimeError):
                    return {'message':'本机模型不可用或超时，请稍后重试。原稿未改变。'},503
                finally:
                    writer.lock.release()
            if not body.strip():
                abort(400,description='请填写正文。')
            with lock:
                if number:
                    path = path_for(kind,number)
                    old = record(kind,number)
                    if data.get('revision') != old['revision']:
                        return {'message':'原稿已更新，请复制当前内容后重新打开。'},409
                    backup = directory/'.history'/number/(old['revision']+'.md')
                    save_file(backup,path.read_text(encoding='utf8'))
                else:
                    number = data.get('pair')
                    if number:
                        record('materials' if kind=='views' else 'views',number)
                    else:
                        taken = ids('materials') | ids('views')
                        number = str(max(map(int,taken),default=0)+1).zfill(2)
                    path = path_for(kind,number)
                    if path.exists():
                        return {'message':'同题稿件已存在，请返回列表查看。'},409
                save_file(path,'# '+title+'\n\n'+body+'\n')
            return {'url':f'/library/{kind}/{number}'}
        if action not in ('share','status','revoke'):
            abort(404)
        with lock:
            item = record(kind,number)
            target = directory/'.shares'/(number+'.json')
            share = json.loads(target.read_text('utf8')) if target.exists() else None
            if action=='share':
                share = dict(item,token=secrets.token_urlsafe(24))
                save_file(target,json.dumps(share,ensure_ascii=False))
            elif action=='revoke':
                target.unlink(missing_ok=True)
                share = None
            return {'url':f"/shared/{kind}/{number}/{share['token']}" if share else '',
                    'outdated':bool(share and share['revision']!=item['revision'])}

    @app.get('/shared/<kind>/<number>/<token>')
    def library_share(kind,number,token):
        if not g.user or not (g.user['author']==OWNER or g.user['subscribed']):
            abort(403,description='请先在天天小看登录并订阅小看001，再打开分享链接。')
        path = path_for(kind,number)
        target = path.parent/'.shares'/(number+'.json')
        if not target.is_file():
            abort(404)
        item = json.loads(target.read_text('utf8'))
        if not secrets.compare_digest(item['token'].encode(),token.encode()):
            abort(404)
        html,toc = render('# 标题\n\n'+item['body'])
        return render_template('library.html',shared=True,owner=OWNER,kinds=LIBRARIES,
                               kind=kind,current=item,html=html,toc=toc)
