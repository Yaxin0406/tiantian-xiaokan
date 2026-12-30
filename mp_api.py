"""小看专栏长文与小看图鉴共用小看001的订阅关系。"""
import re
import secrets
from flask import abort, g, request, send_file
import news
import studio

SCHEMA = """CREATE TABLE IF NOT EXISTS mp_articles(
 slug TEXT PRIMARY KEY, uid INTEGER NOT NULL REFERENCES users(id),
 title TEXT NOT NULL, summary TEXT NOT NULL, body TEXT NOT NULL,
 cover TEXT NOT NULL, published INTEGER NOT NULL, updated TEXT NOT NULL)"""


def install(app, database, can_read):
    @app.get("/mp.js")
    def mp_client():
        return send_file(news.ROOT / "docs/mp.js")

    @app.get("/api/mp")
    def mp_index():
        owner = bool(g.user and g.user["author"] == "小看001")
        with database() as db:
            rows = db.execute("""SELECT slug,title,summary,cover,published,updated
                FROM mp_articles WHERE published=1 OR uid=? ORDER BY updated DESC,rowid DESC""",
                (g.user["id"] if owner else -1,))
            return {"items": [dict(row) for row in rows]}

    @app.get("/api/mp/handfeel/art/<int:index>")
    def handfeel_art(index):
        if index not in range(7) or not can_read():
            abort(404)
        with database() as db:
            visible = db.execute("SELECT 1 FROM mp_articles WHERE slug='handfeel' AND (published=1 OR uid=?)",
                                 (g.user["id"],)).fetchone()
        image = news.ROOT / "instance" / "handfeel" / f"{index}.png"
        if not visible or not image.is_file():
            abort(404)
        return send_file(image)

    @app.get("/api/mp/<slug>")
    def mp_detail(slug):
        if not can_read():
            abort(403)
        with database() as db:
            row = db.execute("SELECT * FROM mp_articles WHERE slug=? AND (published=1 OR uid=?)",
                             (slug,g.user["id"])).fetchone()
            if row is None:
                abort(404)
            result=dict(row)
            if row["uid"]==g.user["id"] and g.user["author"]=="小看001":
                plan=db.execute("SELECT plan FROM creation_notes WHERE slug=?",(slug,)).fetchone()
                if plan:
                    result["plan"]=plan[0]
            return result

    @app.post("/api/mp")
    def mp_write():
        if g.user["author"] != "小看001":
            abort(403)
        item = request.get_json()
        if not isinstance(item,dict):
            abort(400)
        fields = ("title","summary","body","cover","slug")
        if any(not isinstance(item.get(k),str) or len(item[k]) > limit
               for k,limit in zip(fields,(100,160,30000,1200000,32))):
            abort(400)
        title,summary,body,cover,slug = (item[k].strip() for k in fields)
        pub = item.get("published")
        if type(pub) is not bool or not title or (pub and not body):
            abort(400)
        if cover and not re.fullmatch(r"data:image/jpeg;base64,[a-zA-Z0-9+/]+=*",cover):
            abort(400)
        values = (title,summary,body,cover,pub,studio.now())
        uid = g.user["id"]
        with database() as db:
            if slug:
                if not db.execute("""UPDATE mp_articles SET title=?,summary=?,body=?,cover=?,
                    published=?,updated=? WHERE slug=? AND uid=?""", (*values,slug,uid)).rowcount:
                    abort(404)
            else:
                slug = secrets.token_hex(10)
                db.execute("INSERT INTO mp_articles VALUES(?,?,?,?,?,?,?,?)",(slug,uid,*values))
                key=item.get("reviewKey")
                if isinstance(key,str) and re.fullmatch(r"draft-[a-f0-9-]{36}",key):
                    db.execute("UPDATE reviews SET work=? WHERE uid=? AND work=?",(slug,uid,key))
            if "plan" in item:
                if not isinstance(item["plan"],str) or len(item["plan"])>90000:
                    abort(400)
                db.execute("INSERT OR REPLACE INTO creation_notes VALUES(?,?)",(slug,item["plan"]))
        return {"slug":slug}
