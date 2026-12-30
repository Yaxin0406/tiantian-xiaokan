"""天天小看：只在本机运行的选题台。"""
import json
import secrets
from datetime import timedelta
import re
import sqlite3
import threading
import webbrowser
from contextlib import closing, contextmanager
from urllib.parse import urlsplit

from flask import send_file, Flask, abort, request, session, g, redirect
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.serving import make_server

import news
import studio
import mp_api
import creation
import review
import voice_edit
import topics
import library

DB = news.ROOT / "instance" / "news.sqlite3"
app = Flask(__name__, static_folder=None)
app.config.update(MAX_CONTENT_LENGTH=2_000_000, TRUSTED_HOSTS=["127.0.0.1", "localhost"])
collect_lock = threading.Lock()
app.config.update(SECRET_KEY=secrets.token_bytes(32), SESSION_COOKIE_NAME="tt_local",
                  SESSION_COOKIE_SAMESITE="Strict", SESSION_COOKIE_HTTPONLY=True,
                  PERMANENT_SESSION_LIFETIME=timedelta(hours=12))


@contextmanager
def database():
    # 一个请求一个连接，发生异常就回滚本次修改。
    with closing(sqlite3.connect(DB, timeout=10)) as db:
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys=ON")
        with db:
            yield db


def store(db, data, source=None):
    before = db.total_changes
    for r in data["rows"]:
        db.execute("""INSERT OR IGNORE INTO articles
            (url,title,title_key,source,area,date,first_seen) VALUES(?,?,?,?,?,?,?)""",
            (r["url"].split("#")[0], r["title"], "".join(r["title"].split()).casefold(),
             r["source"], r["area"], r["date"], data["time"]))
    added = db.total_changes - before
    if "status" in data:
        # 单源操作不改变全量调度的成功时间和重试判定。
        if source:
            db.execute("INSERT OR REPLACE INTO source_updates VALUES(?,?)",
                       (source, json.dumps(data["status"][source])))
        else:
            db.execute("DELETE FROM source_updates")
            db.execute("INSERT OR REPLACE INTO latest VALUES(1,?,?)",
                       (data["time"], json.dumps(data["status"])))
        db.execute("UPDATE feed_version SET revision=revision+1")
    return added


def init():
    DB.parent.mkdir(exist_ok=True)
    with database() as db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS articles(
          url TEXT PRIMARY KEY, title TEXT, title_key TEXT UNIQUE,
          source TEXT, area TEXT, date TEXT, first_seen TEXT, saved INTEGER DEFAULT 0);
        CREATE TABLE IF NOT EXISTS latest(id INTEGER PRIMARY KEY, time TEXT, status TEXT);
        CREATE TABLE IF NOT EXISTS users(
          id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE,
          password_hash TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE IF NOT EXISTS marks(
          uid INTEGER REFERENCES users(id), url TEXT REFERENCES articles(url),
          saved INTEGER DEFAULT 0, seen INTEGER DEFAULT 0, PRIMARY KEY(uid,url));
        CREATE TABLE IF NOT EXISTS authors(
          code TEXT PRIMARY KEY, uid INTEGER UNIQUE NOT NULL REFERENCES users(id));
        CREATE TABLE IF NOT EXISTS subscriptions(
          uid INTEGER REFERENCES users(id), code TEXT REFERENCES authors(code), PRIMARY KEY(uid,code));
        CREATE TABLE IF NOT EXISTS source_updates(name TEXT PRIMARY KEY, status TEXT);
        CREATE TABLE IF NOT EXISTS feed_version(id INTEGER PRIMARY KEY,revision INTEGER);
        INSERT OR IGNORE INTO feed_version VALUES(1,0);
        CREATE TABLE IF NOT EXISTS feedback(
          id INTEGER PRIMARY KEY, uid INTEGER NOT NULL REFERENCES users(id),
          category TEXT NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL,
          resolved INTEGER NOT NULL DEFAULT 0);
        CREATE TABLE IF NOT EXISTS works(
          slug TEXT PRIMARY KEY, code TEXT NOT NULL REFERENCES authors(code));
        """)
        if "reset" not in [r[1] for r in db.execute("PRAGMA table_info(users)")]:
            db.execute("ALTER TABLE users ADD COLUMN reset INTEGER NOT NULL DEFAULT 0")
        db.executescript(studio.SCHEMA)
        db.execute(mp_api.SCHEMA)
        db.execute(review.SCHEMA)
        db.execute("CREATE TABLE IF NOT EXISTS creation_notes(slug TEXT PRIMARY KEY REFERENCES mp_articles(slug), plan TEXT NOT NULL)")
        db.execute(voice_edit.SCHEMA)
        seed = news.OUT / "news.json"
        if seed.exists() and not db.execute("SELECT 1 FROM latest").fetchone():
            store(db, json.loads(seed.read_text(encoding="utf-8")))


def snapshot(uid):
    with database() as db:
        db.execute("BEGIN")
        meta = db.execute("SELECT * FROM latest").fetchone()
        version = db.execute("SELECT revision FROM feed_version").fetchone()[0]
        author = db.execute("SELECT 1 FROM authors WHERE uid=?", (uid,)).fetchone()
        status = json.loads(meta["status"]) if meta else {}
        for name, state in db.execute("SELECT name,status FROM source_updates"):
            status[name] = json.loads(state)
        rows = [dict(r) for r in db.execute("""
            SELECT a.url,title,source,area,date,first_seen,
                   coalesce(m.saved,0) saved, coalesce(m.seen,0) seen
            FROM articles a LEFT JOIN marks m ON a.url=m.url AND m.uid=?
            ORDER BY date DESC,a.rowid""", (uid,))]
    if not author:
        for row in rows:
            row.pop("first_seen",None)
        return dict(dynamic=True, rows=rows, time=meta["time"] if meta else "", revision=version,
                    status={name:[] for name in news.SOURCES})
    if author:
        day=news.datetime.now(news.BJ).date()
        for row in rows:
            row["points"]=topics.score(row["title"],row["date"],day)
    return dict(dynamic=True, rows=rows, time=meta["time"] if meta else "尚未采集",
                revision=version, status={name:status.get(name, ["未采集", "", 0])
                                          for name in news.SOURCES})


@app.before_request
def local_only():
    if request.method == "POST" and (not request.is_json or
            request.headers.get("Origin", request.host_url.rstrip("/")) != request.host_url.rstrip("/")):
        abort(403)
    if request.endpoint not in {"authenticate","wechat_pending","cover",None}:
        with database() as db:
            g.user = db.execute("""SELECT u.id,u.name,a.code AS author,
                  EXISTS(SELECT 1 FROM subscriptions s JOIN works w ON s.code=w.code
                         WHERE s.uid=u.id AND w.slug='voice-ai') AS subscribed
                FROM users u LEFT JOIN authors a ON u.id=a.uid
                WHERE u.id=? AND u.reset=0""", (session.get("uid"),)).fetchone()
        if request.method=="POST" and (not g.user or
                request.headers.get("X-Account", str(session.get("uid"))) != str(g.user["id"])):
            return {"message":"请重新登录"}, 401
        if request.endpoint in {"collect","import_saved"} and not g.user["author"]:
            return {"message":"仅作者可使用此功能"},403


def valid_password(value,name):
    return (isinstance(value,str) and 12 <= len(value) <= 24
            and name.casefold() not in value.casefold()
            and all(re.search(rule,value) for rule in (r"[a-z]",r"[A-Z]",r"[0-9]",r"[^\w\s]|_")))


RULE = "密码需 12–24 位，含大小写英文字母、数字和符号，不能包含用户名。"


@app.post("/api/register")
@app.post("/api/login")
def authenticate():
    body = request.get_json()
    if not isinstance(body, dict) or not all(isinstance(body.get(k),str) for k in ("name","password")):
        return {"message":"请输入用户名和密码"}, 400
    name, password = body["name"].strip(), body["password"]
    if not re.fullmatch(r"[一-鿿a-zA-Z0-9_-]{2,24}", name) or not 8 <= len(password) <= 24 or not password.strip():
        return {"message":"用户名需 2–24 位中文、字母、数字、下划线或短横线，密码需 8–24 位。"}, 400
    role = body.get("role")
    if role not in (None,"author","reader") or (request.path == "/api/register" and role=="author"):
        return {"message":"仅支持注册读者账号。"},400
    with database() as db:
        if request.path == "/api/register":
            if not valid_password(password,name):
                return {"message":RULE},400
            hashed = generate_password_hash(password, method="scrypt")
            try:
                uid = db.execute("INSERT INTO users(name,password_hash) VALUES(?,?)",
                                 (name,hashed)).lastrowid
            except sqlite3.IntegrityError:
                return {"message":"用户名已使用，请更换或直接登录。"}, 409
            if uid == 1:
                db.execute("INSERT INTO marks(uid,url,saved) SELECT 1,url,1 FROM articles WHERE saved=1")
        else:
            user = db.execute("SELECT * FROM users WHERE name=?", (name,)).fetchone()
            if not user or not check_password_hash(user["password_hash"], password):
                return {"message":"用户名或密码错误"}, 401
            uid = user["id"]
            is_author = bool(db.execute("SELECT 1 FROM authors WHERE uid=?", (uid,)).fetchone())
            if role and (role == "author") != is_author:
                return {"message":"请切换到作者入口登录。" if is_author else "该账号是读者，请切换到读者入口。"},403
            if user["reset"]:
                new = body.get("newPassword")
                if new is None:
                    return {"message":"临时密码已验证，请设置新密码。"},428
                if not valid_password(new,name) or new == password:
                    return {"message":RULE+"请勿复用临时密码。"},400
                if not db.execute("UPDATE users SET password_hash=?,reset=0 WHERE id=? AND reset=1",
                                  (generate_password_hash(new),uid)).rowcount:
                    return {"message":"密码已更新，请重新登录"},409
    if request.path == "/api/login" and user["reset"]:
        (DB.parent / f"临时登录-{uid}.txt").unlink(missing_ok=True)
    session.clear()
    session["uid"] = uid
    return {"ok":True}


@app.post("/api/logout")
def logout():
    session.clear()
    return {"ok":True}


@app.get("/api/wechat/login")
@app.get("/api/wechat/callback")
def wechat_pending():
    return {"enabled":False,"message":"微信登录尚未接入，请使用本机账号。"}, 501


@app.after_request
def prevent_cache(response):
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Frame-Options"] = "DENY"
    return response


@app.get("/article.js")
def wechat_article():
    if not can_read():
        abort(404)
    return send_file(news.ROOT / "docs" / "article.js")


@app.get("/works/voice-ai/")
def voice_article():
    if not g.user:
        return redirect("/")
    if not can_read():
        return redirect("/#works")
    with database() as db:
        _,html=voice_edit.render(voice_edit.read(db))
    return html.replace("← 天天小看 · 小看图鉴","← 小看图鉴　｜　作者 · 小看001").replace("@天天小看","@小看001").replace("</html>",studio.voice_panel()+"</html>")


def can_read():
    return g.user and (g.user["author"]=="小看001" or g.user["subscribed"])


@app.post("/api/subscribe")
def subscribe():
    body=request.get_json()
    if not isinstance(body,dict) or type(body.get("follow")) is not bool or g.user["author"]:
        abort(400)
    with database() as db:
        if body["follow"]:
            db.execute("INSERT OR IGNORE INTO subscriptions VALUES(?,?)",(g.user["id"],"小看001"))
        else:
            db.execute("DELETE FROM subscriptions WHERE uid=? AND code=?",(g.user["id"],"小看001"))
    return {"ok":True}


@app.get("/v19.js")
def home_script():
    return send_file(news.ROOT / "docs/v19.js")


@app.get("/api/featured")
def featured():
    if not can_read():
        return {"items": []}
    with database() as db:
        rows = db.execute("""
            SELECT kind,slug,title,updated FROM (
                SELECT 'column' kind,slug,title,updated,rowid seq FROM mp_articles WHERE published=1
                UNION ALL
                SELECT 'gallery',slug,title,updated,rowid FROM posts WHERE published=1
            ) ORDER BY updated DESC,seq DESC LIMIT 8
        """)
        items = [dict(row) for row in rows]
    return {"items":items,"subscribed":True}


@app.get("/mic.svg")
def cover():
    return app.response_class((news.ROOT / "docs/mic.svg").read_bytes(), mimetype="image/svg+xml")


@app.get("/")
def index():
    if not g.user:
        return (news.ROOT / "login.html").read_text(encoding="utf-8")
    return dashboard()


@app.get("/guest")
def guest():
    return redirect("/") if g.user else dashboard()


def dashboard():
    template = (news.ROOT / "dashboard.html").read_text(encoding="utf-8")
    account=dict(g.user) if g.user else dict(id=0,name="游客",author=None,subscribed=False)
    account.update(studio.home(account,can_read()))
    account["creationVersion"]="2.3.1"
    account["featured"] = featured()
    if account["author"]:
        if account["author"]=="小看001":
            links = '<a href="/library/materials">素材库</a><a href="/library/views">观点库</a>'
            template = template.replace('<!--libraries-->', links)
        account["themes"]=list(topics.THEMES)
        account["caps"]=topics.CAPS
    if can_read():
        from html import escape
        with database() as db:
            live=voice_edit.read(db)
            if live:
                template=template.replace("<h3>跟 AI 聊天，说比打字好在哪？</h3>",
                    "<h3>"+escape(live["pages"][0][1])+"</h3>").replace(voice_edit.SUMMARY,escape(live["summary"]))
            if account["author"]:
                draft=voice_edit.read(db,"draft")
                account["voiceDraft"]=draft["pages"][0][1] if draft else ""
    if not can_read():
        template=re.sub(r'<a class="work".*?</a>',"",template,flags=re.S)
    extra = '<script src="/review.js?v=2.3.1"></script><script src="/creation.js?v=2.3.1"></script><script src="/topics.js?v=2.3.0"></script>' if account["author"] else ""
    payload = json.dumps(dict(snapshot(account["id"]), account=account), ensure_ascii=False).replace("<", r"\u003c")
    return template.replace('src="mp.js"','src="mp.js?v=2.3.1"').replace("</html>",'<script src="/cards.js"></script><script src="/studio.js"></script>'+extra+'</html>').replace("__NEWS_DATA__", payload)


SCHEDULE = ("07:30", "12:00", "18:00", "22:00")


def due_slot(now):
    today = now.astimezone(news.BJ)
    slots = [today.strftime("%Y-%m-%d ") + t for t in SCHEDULE]
    previous = (today - timedelta(days=1)).strftime("%Y-%m-%d ") + SCHEDULE[-1]
    return max(t for t in [previous, *slots] if t <= today.strftime("%Y-%m-%d %H:%M"))


def refresh_due(now):
    if not collect_lock.acquire(blocking=False):
        return
    try:
        with database() as db:
            latest = db.execute("SELECT time,status FROM latest WHERE id=1").fetchone()
        if latest:
            last = latest["time"]
            if last >= due_slot(now):
                if any(s[0]=="成功" for s in json.loads(latest["status"]).values()):
                    return
                if last > (now.astimezone(news.BJ)-timedelta(minutes=10)).strftime("%Y-%m-%d %H:%M"):
                    return
        data = news.fetch_news()
        with database() as db:
            return store(db,data)
    finally:
        collect_lock.release()


def auto_collect():
    timer = threading.Event()
    while True:
        try:
            refresh_due(news.datetime.now(news.BJ))
        except Exception:
            app.logger.exception("自动采集异常，稍后重试")
        timer.wait(30)


@app.get("/api/news-sync")
def news_sync():
    uid = g.user["id"] if g.user else 0
    if request.args.get("uid") != str(uid):
        return "", 401
    with database() as db:
        row = db.execute("SELECT time FROM latest WHERE id=1").fetchone()
        revision = db.execute("SELECT revision FROM feed_version").fetchone()[0]
    if request.args.get("day") and request.args["day"]!=str(news.datetime.now(news.BJ).date()):
        return snapshot(uid)
    if "revision" in request.args:
        if request.args["revision"] == str(revision):
            return "", 204
    elif not row or row["time"] == request.args.get("since"):
        return "", 204
    return snapshot(uid)


@app.post("/api/collect")
def collect():
    body = request.get_json()
    if not isinstance(body, dict):
        abort(400)
    source = body.get("source")
    if "source" in body and (not isinstance(source,str) or source not in news.SOURCES):
        abort(400, description="请选择已配置的资讯来源")
    if not collect_lock.acquire(blocking=False):
        return {"message": "已有采集任务运行中，请稍后刷新"}, 409
    try:
        data = news.fetch_news(source) if source else news.fetch_news()
        with database() as db:
            added = store(db, data, source)
        if source:
            state = data["status"][source][0]
            return {"message":f"{source} · {state} · 新增 {added} 条。",
                    "data":snapshot(g.user["id"])}
        ok = sum(state[0] == "成功" for state in data["status"].values())
        return {"message": f"{ok}/{len(news.SOURCES)} 个来源更新成功，新增 {added} 条。"
                + ("未更新的来源保留历史数据。" if ok < len(news.SOURCES) else ""),
                "data": snapshot(g.user["id"])}
    finally:
        collect_lock.release()


@app.post("/api/save")
def save():
    return mark("saved")


@app.post("/api/read")
def read_status():
    return mark("seen")


def mark(field):
    body = request.get_json()
    if not isinstance(body, dict) or not isinstance(body.get("url"), str) or type(body.get(field)) is not bool:
        abort(400)
    with database() as db:
        if not db.execute(f"""INSERT INTO marks(uid,url,{field})
                SELECT ?,url,? FROM articles WHERE url=?
                ON CONFLICT(uid,url) DO UPDATE SET {field}=excluded.{field}""",
                (g.user["id"],body[field],body["url"])).rowcount:
            abort(404)
    return {"ok": True}


@app.post("/api/import")
def import_saved():
    body = request.get_json()
    if not isinstance(body, dict) or not isinstance(body.get("text"), str):
        abort(400)
    # 旧版 TXT 每条三行：标题、来源与时间、链接。只读文本，不访问链接。
    blocks = re.split(r"\n\s*\n", body["text"].replace("\r", "").strip().lstrip("\ufeff"))
    count = 0
    with database() as db:
        for block in blocks:
            try:
                title, meta, url = block.splitlines()
                source, date = meta.split(" · ", 1)
                parsed = urlsplit(url)
                if (not title.strip() or source not in news.SOURCES or
                        parsed.scheme not in ("https", "http") or not parsed.hostname):
                    raise ValueError
                if date:
                    news.datetime.strptime(date, "%Y-%m-%d %H:%M")
            except ValueError:
                abort(400, description="请选择旧版选题夹导出的 TXT 文件。")
            row = dict(title=title, url=url, source=source, date=date, area=news.SOURCES[source][0])
            store(db, dict(rows=[row], time=news.datetime.now(news.BJ).strftime("%Y-%m-%d %H:%M")))
            count += db.execute("""INSERT INTO marks(uid,url,saved)
                SELECT ?,url,1 FROM articles WHERE url=COALESCE(
                (SELECT url FROM articles WHERE url=?),(SELECT url FROM articles WHERE title_key=?))
                ON CONFLICT(uid,url) DO UPDATE SET saved=1 WHERE marks.saved=0""",
                (g.user["id"],url.split("#")[0], "".join(title.split()).casefold())).rowcount
    return {"message": f"已新增 {count} 条收藏，跳过 {len(blocks)-count} 条重复项。", "data": snapshot(g.user["id"])}


@app.post("/api/feedback")
def feedback():
    item = request.get_json()
    if not isinstance(item, dict):
        abort(400)
    author = bool(g.user["author"])
    uid = g.user["id"]
    with database() as db:
        action = item.get("action")
        if action == "create":
            category, body = item.get("category"), item.get("body")
            if category not in ("功能异常","内容纠错","体验建议","其他") or not (
                    isinstance(body, str) and 1 <= len(body.strip()) <= 500):
                abort(400, description="请选择分类并填写 1–500 字的反馈。")
            created = news.datetime.now(news.BJ).strftime("%Y-%m-%d %H:%M")
            db.execute("INSERT INTO feedback(uid,category,body,created) VALUES(?,?,?,?)",
                       (uid,category,body.strip(),created))
        elif action == "resolve":
            if not author:
                return {"message":"仅作者可以更新处理状态"},403
            if type(item.get("id")) is not int or type(item.get("resolved")) is not bool:
                abort(400)
            if not db.execute("UPDATE feedback SET resolved=? WHERE id=?",
                              (item["resolved"],item["id"])).rowcount:
                abort(404)
        elif action != "list":
            abort(400)
        rows = db.execute("""SELECT id,category,body,created,resolved FROM feedback
                             WHERE uid=? OR ? ORDER BY id DESC""", (uid,author))
        return {"items":[dict(row) for row in rows]}


@app.errorhandler(400)
def bad_request(error):
    return {"message": error.description}, 400


studio.install(app,database)
creation.install(app,database)
review.install(app,database)
mp_api.install(app,database,can_read)
voice_edit.install(app,database)
topics.install(app,database)
library.install(app, lambda: DB.parent)

def existing_dashboard():
    from http.client import HTTPConnection, HTTPException
    conn = HTTPConnection("127.0.0.1", 5050, timeout=3)
    try:
        conn.request("GET", "/")
        response = conn.getresponse()
        return response.status == 200 and "<title>天天小看" in response.read(8192).decode("utf-8", "replace")
    except (OSError, HTTPException):
        return False
    finally:
        conn.close()


if __name__ == "__main__":
    import socket
    url = "http://127.0.0.1:5050/"
    with socket.socket() as check:
        if check.connect_ex(("127.0.0.1", 5050)) == 0:
            if not existing_dashboard():
                print("5050 端口已占用，未能确认是天天小看。请检查本机服务。")
                raise SystemExit(1)
            print("天天小看已在运行，正在打开首页", url)
            if not webbrowser.open(url):
                print("请在浏览器打开", url)
                raise SystemExit(1)
            raise SystemExit(0)
    init()
    server = make_server("127.0.0.1", 5050, app, threaded=True)
    print("天天小看", url, "保持窗口运行，按 Ctrl+C 退出。")
    threading.Thread(target=auto_collect, daemon=True, name="rss-auto").start()
    webbrowser.open(url)
    server.serve_forever()
