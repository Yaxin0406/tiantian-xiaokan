"""保留首发图鉴的插图与版式，只允许作者修改文字。"""
import json
import re
from html import escape
from bs4 import BeautifulSoup, NavigableString
from flask import abort, g, request
import news

SCHEMA = """CREATE TABLE IF NOT EXISTS voice_edits(
    slot TEXT PRIMARY KEY, payload TEXT NOT NULL)"""
SUMMARY = "打字跟不上思路、说错了要改口、工位太安静怎么办？从三种办公室场景入手，试试能直接复制的对话模板。"


def read(db, slot="live"):
    row = db.execute("SELECT payload FROM voice_edits WHERE slot=?", (slot,)).fetchone()
    return json.loads(row[0]) if row else None


def render(values=None, preview=False):
    source = (news.ROOT/"语音聊AI.html").read_text(encoding="utf8")
    match = re.search(r"\['封面 .*?\](?=\.forEach)", source)
    labels = json.loads(match.group().replace("'", '"'))
    defaults = {"summary": SUMMARY, "pages": []}

    def card(m):
        i = len(defaults["pages"])
        fragment = BeautifulSoup(m.group(), "html.parser")
        heading = fragment.find(["h1","h2"])
        fields = [labels[i],heading.get_text()]
        nodes = [n for n in fragment.find_all(string=True) if type(n) is NavigableString
                 and n.strip() and not n.find_parent(["svg","h1","h2"])]
        fields.extend(map(str,nodes))
        defaults["pages"].append(fields)
        page = values["pages"][i] if values else fields
        if len(page)!=len(fields):
            abort(400, description="卡片结构已变化，请刷新后重试")
        if page[1]!=fields[1]:
            heading.string = page[1]
        if preview:
            heading["data-field"]="1"
        for j,node in enumerate(nodes,2):
            if preview:
                tag=fragment.new_tag("span",attrs={"data-field":str(j)})
                tag.string=page[j]
                node.replace_with(tag)
            elif page[j]!=fields[j]:
                node.replace_with(NavigableString(page[j]))
        return str(fragment)

    html = re.sub(r"<article\b.*?</article>",card,source,flags=re.S)
    content = values or defaults
    nav = json.dumps([p[0] for p in content["pages"]],ensure_ascii=False).replace("<",r"\u003c")
    html = html.replace(match.group(),nav).replace("+'</b>'+title;", "+'</b>';b.append(title);")
    html = re.sub(r"<title>.*?</title>",lambda _: "<title>"+escape(content["pages"][0][1])+"｜天天小看</title>",html)
    if preview:
        html=html.replace("</style>","aside{display:none!important}main{display:block!important;width:100%!important;margin:0!important}#deck{width:100%!important}article{overflow-wrap:anywhere}</style>")
    return content,html


def install(app,database):
    @app.route("/api/voice-edit",methods=["GET","POST"])
    def voice_edit():
        if not g.user or g.user["author"]!="小看001":
            abort(403)
        with database() as db:
            if request.method=="GET":
                draft=read(db,"draft")
                content,html=render(draft or read(db),True)
                return dict(content=content,preview=html,draft=bool(draft))
            item=request.get_json()
            if not isinstance(item,dict) or item.get("slot") not in ("draft","live"):
                abort(400)
            pages=item.get("pages")
            summary=item.get("summary")
            if not (isinstance(summary,str) and 0<len(summary.strip())<=200
                    and isinstance(pages,list) and len(pages)==8 and all(
                    isinstance(p,list) and 2<=len(p)<=100 and all(
                    isinstance(t,str) and t.strip() and len(t)<=limit
                    for t,limit in zip(p,[40,80]+[600]*98)) for p in pages)):
                abort(400,description="请检查各页文字，目录、标题和正文均不可留空。")
            payload=dict(pages=pages,summary=summary)
            render(payload)
            db.execute("INSERT OR REPLACE INTO voice_edits VALUES(?,?)",
                       (item["slot"],json.dumps(payload,ensure_ascii=False)))
            if item["slot"]=="live":
                db.execute("DELETE FROM voice_edits WHERE slot='draft'")
            return {"ok":True}

