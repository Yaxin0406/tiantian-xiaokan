"""本地创作、读者设置和互动。"""
import json
import secrets
from flask import request, g, abort, render_template, redirect, send_from_directory
import news
from writer import generate, write_column
from article_reader import ReadError

SCHEMA = """
CREATE TABLE IF NOT EXISTS preferences(uid INTEGER PRIMARY KEY REFERENCES users(id), config TEXT);
CREATE TABLE IF NOT EXISTS posts(slug TEXT PRIMARY KEY, uid INTEGER REFERENCES users(id),
 title TEXT, body TEXT, links TEXT, style TEXT, published INTEGER DEFAULT 0, updated TEXT);
CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY, target TEXT, uid INTEGER REFERENCES users(id),
 content TEXT, created TEXT);
CREATE INDEX IF NOT EXISTS thread ON comments(target,id);
CREATE TABLE IF NOT EXISTS ratings(target TEXT, uid INTEGER REFERENCES users(id), stars INTEGER CHECK(stars BETWEEN 1 AND 5),
 PRIMARY KEY(target,uid));
"""


def now():
    return news.datetime.now(news.BJ).strftime("%Y-%m-%d %H:%M:%S")


def home(account, allowed):
    with database() as db:
        row = db.execute("SELECT config FROM preferences WHERE uid=?", (account["id"],)).fetchone()
        posts = db.execute("""SELECT slug,title,style,published,updated FROM posts
            WHERE uid=? OR (published=1 AND ?) ORDER BY updated DESC,rowid DESC""",
            (account["id"],bool(allowed))).fetchall()
        return dict(prefs=json.loads(row[0]) if row else {}, posts=[dict(r) for r in posts])


def permission(work):
    if work and not (g.user and (g.user["author"]=="小看001" or g.user["subscribed"])):
        abort(403)


def panel(target):
    with database() as db:
        comments=db.execute("""SELECT name,content,created FROM comments JOIN users ON uid=users.id
            WHERE target=? ORDER BY comments.id DESC""",(target,)).fetchall()
        rating=db.execute("""SELECT count(*),round(avg(stars),1),max(case when uid=? then stars end)
            FROM ratings WHERE target=?""",(g.user["id"] if g.user else 0,target)).fetchone()
    return render_template("discussion.html",target=target,comments=comments,rating=rating,user=g.user)


def voice_panel():
    return panel("voice-ai")


def fields():
    data=request.get_json()
    if not isinstance(data,dict):
        abort(400)
    return data


def sources(data):
    links=data.get("links",[])
    if not isinstance(links,list) or not 1<=len(links)<=5 or not all(isinstance(u,str) for u in links):
        abort(400)
    with database() as db:
        rows=[db.execute("SELECT title,source,url,date FROM articles WHERE url=?",(url,)).fetchone()
              for url in dict.fromkeys(links)]
    if not all(rows):
        abort(400)
    return [dict(r) for r in rows]


def install(app,connect):
    global database
    database=connect

    @app.get("/studio.js")
    def studio_js():
        return send_from_directory(news.ROOT,"studio.js")

    @app.get("/cards.js")
    def cards_js():
        return send_from_directory(news.ROOT,"cards.js")

    @app.post("/api/preferences")
    def preferences():
        data=fields()
        choices=dict(theme=["明亮","护眼","清新"],font=["默认","宋体","楷体"],size=["标准","大字","特大"],
                     area=["全部","国内","海外"],source=["",*news.SOURCES],unread=["全部","未读"],count=["10","20","50","100"])
        if set(data)!=set(choices) or any(data[k] not in v for k,v in choices.items()):
            abort(400)
        with database() as db:
            db.execute("INSERT OR REPLACE INTO preferences VALUES(?,?)",(g.user["id"],json.dumps(data)))
        return {"ok":True}

    @app.get("/story")
    def story():
        url=request.args.get("url","")
        with database() as db:
            row=db.execute("SELECT * FROM articles WHERE url=?",(url,)).fetchone()
        if not row:
            abort(404)
        return render_template("story.html",title=row["title"],links=[row],body="",style="资讯",
                               panel=panel(url))

    @app.get("/works/p/<slug>")
    def published(slug):
        if not g.user:
            return redirect("/")
        with database() as db:
            row=db.execute("SELECT * FROM posts WHERE slug=?",(slug,)).fetchone()
        if not row or (not row["published"] and row["uid"]!=g.user["id"]):
            abort(404)
        if row["uid"]!=g.user["id"] and not g.user["subscribed"]:
            return redirect("/#works")
        return render_template("story.html", title=row["title"],body=row["body"],style=row["style"],
                               links=sources(dict(links=json.loads(row["links"]))),
                               panel=panel(slug) if row["published"] else "草稿预览 · 仅作者可见")

    @app.post("/api/respond")
    def respond():
        data=fields()
        target=data.get("target")
        content=data.get("content","")
        stars=data.get("stars")
        if not isinstance(target,str) or not isinstance(content,str) or len(content)>1000:
            abort(400)
        content=content.strip()
        if stars is not None and (type(stars)!=int or not 1<=stars<=5):
            abort(400)
        if not content and stars is None:
            abort(400)
        with database() as db:
            if not db.execute("SELECT 1 FROM articles WHERE url=?",(target,)).fetchone():
                permission(True)
                if target!="voice-ai" and not db.execute("SELECT 1 FROM posts WHERE slug=? AND published=1",(target,)).fetchone():
                    abort(404)
            if stars is not None:
                db.execute("INSERT OR REPLACE INTO ratings VALUES(?,?,?)",(target,g.user["id"],stars))
            if content:
                db.execute("INSERT INTO comments(target,uid,content,created) VALUES(?,?,?,?)",
                           (target,g.user["id"],content,now()))
        return {"ok":True}

    @app.post("/api/compose")
    @app.post("/api/generate")
    def compose():
        if g.user["author"]!="小看001":
            abort(403)
        data=fields()
        rows=sources(data)
        if request.path.endswith("generate"):
            notes=data.get("notes","")
            if not isinstance(notes,str) or len(notes)>1200:
                abort(400)
            try:
                if data.get("column") is True:
                    return write_column(rows,notes)
                body=generate(rows,notes)
                return {"body":body,"title":body.splitlines()[0].removeprefix("## ").split("｜")[0]
                        if len(rows)==1 else f"今天的 AI，有哪些新进展？"}
            except ReadError as error:
                return {"message":str(error)},422
            except (OSError,RuntimeError,ValueError) as error:
                app.logger.warning("生成未完成 %s",type(error).__name__)
                return {"message":"本地模型未就绪或生成超时。可重试或先用素材提纲。"},503
        title,body,style,slug,pub=[data.get(k) for k in ("title","body","style","slug","published")]
        if (not all(isinstance(x,str) and x.strip() for x in [title,body]) or len(title)>100
                or len(body)>12000 or style not in ["暖阳","青山","夜读"] or type(pub)!=bool
                or not isinstance(slug,str)):
            abort(400)
        values=(title.strip(),body.strip(),json.dumps([r["url"] for r in rows]),style,pub,now())
        with database() as db:
            if slug:
                if not db.execute("""UPDATE posts SET title=?,body=?,links=?,style=?,published=?,updated=?
                        WHERE slug=? AND uid=?""",(*values,slug,g.user["id"])).rowcount:
                    abort(404)
            else:
                slug=secrets.token_hex(10)
                db.execute("INSERT INTO posts VALUES(?,?,?,?,?,?,?,?)",(slug,g.user["id"],*values))
        return {"slug":slug}

    @app.get("/api/draft/<slug>")
    def draft(slug):
        if not g.user or not g.user["author"]:
            abort(403)
        with database() as db:
            row=db.execute("SELECT * FROM posts WHERE slug=? AND uid=?",(slug,g.user["id"])).fetchone()
        if not row:
            abort(404)
        return dict(row)

