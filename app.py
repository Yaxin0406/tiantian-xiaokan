"""天天小看：只在本机运行的选题台。"""
import json
import re
import sqlite3
import threading
import webbrowser
from contextlib import closing, contextmanager
from urllib.parse import urlsplit

from flask import Flask, abort, request
from werkzeug.serving import make_server

import news

DB = news.ROOT / "instance" / "news.sqlite3"
app = Flask(__name__, static_folder=None)
app.config.update(MAX_CONTENT_LENGTH=2_000_000, TRUSTED_HOSTS=["127.0.0.1", "localhost"])
collect_lock = threading.Lock()


@contextmanager
def database():
    # 一个请求一个连接，发生异常就回滚本次修改。
    with closing(sqlite3.connect(DB, timeout=10)) as db:
        db.row_factory = sqlite3.Row
        with db:
            yield db


def store(db, data):
    before = db.total_changes
    for r in data["rows"]:
        db.execute("""INSERT OR IGNORE INTO articles
            (url,title,title_key,source,area,date,first_seen) VALUES(?,?,?,?,?,?,?)""",
            (r["url"].split("#")[0], r["title"], "".join(r["title"].split()).casefold(),
             r["source"], r["area"], r["date"], data["time"]))
    added = db.total_changes - before
    if "status" in data:
        db.execute("INSERT OR REPLACE INTO latest VALUES(1,?,?)",
                   (data["time"], json.dumps(data["status"])))
    return added


def init():
    DB.parent.mkdir(exist_ok=True)
    with database() as db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS articles(
          url TEXT PRIMARY KEY, title TEXT, title_key TEXT UNIQUE,
          source TEXT, area TEXT, date TEXT, first_seen TEXT, saved INTEGER DEFAULT 0);
        CREATE TABLE IF NOT EXISTS latest(id INTEGER PRIMARY KEY, time TEXT, status TEXT);
        """)
        seed = news.OUT / "news.json"
        if seed.exists() and not db.execute("SELECT 1 FROM latest").fetchone():
            store(db, json.loads(seed.read_text(encoding="utf-8")))


def snapshot():
    with database() as db:
        meta = db.execute("SELECT * FROM latest").fetchone()
        rows = [dict(r) for r in db.execute(
            "SELECT url,title,source,area,date,first_seen,saved FROM articles ORDER BY date DESC,rowid")]
    return dict(dynamic=True, rows=rows, time=meta["time"] if meta else "尚未采集",
                status=json.loads(meta["status"]) if meta else
                {name: ["未采集", "", 0] for name in news.SOURCES})


@app.before_request
def local_only():
    if request.method == "POST" and (not request.is_json or
            request.headers.get("Origin", request.host_url.rstrip("/")) != request.host_url.rstrip("/")):
        abort(403)


@app.after_request
def prevent_cache(response):
    response.headers["Cache-Control"] = "no-store"
    response.headers["X-Frame-Options"] = "DENY"
    return response


@app.get("/works/voice-ai/")
def voice_article():
    return (news.ROOT / "语音聊AI.html").read_text(encoding="utf-8")


@app.get("/mic.svg")
def cover():
    return app.response_class((news.ROOT / "docs/mic.svg").read_bytes(), mimetype="image/svg+xml")


@app.get("/")
def index():
    template = (news.ROOT / "dashboard.html").read_text(encoding="utf-8")
    payload = json.dumps(snapshot(), ensure_ascii=False).replace("<", r"\u003c")
    return template.replace("__NEWS_DATA__", payload)


@app.post("/api/collect")
def collect():
    if not collect_lock.acquire(blocking=False):
        return {"message": "已有采集任务运行中，请稍后刷新"}, 409
    try:
        data = news.fetch_news()
        with database() as db:
            added = store(db, data)
        ok = sum(s == "成功" for s, _, _ in data["status"].values())
        return {"message": f"{ok}/{len(news.SOURCES)} 个来源更新成功，新增 {added} 条。"
                + ("未更新的来源保留历史数据。" if ok < len(news.SOURCES) else ""),
                "data": snapshot()}
    finally:
        collect_lock.release()


@app.post("/api/save")
def save():
    body = request.get_json()
    if not isinstance(body, dict) or not isinstance(body.get("url"), str) or type(body.get("saved")) is not bool:
        abort(400)
    with database() as db:
        if not db.execute("UPDATE articles SET saved=? WHERE url=?",
                          (body["saved"], body["url"])).rowcount:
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
            count += db.execute("""UPDATE articles SET saved=1 WHERE saved=0 AND url=COALESCE(
                (SELECT url FROM articles WHERE url=?),(SELECT url FROM articles WHERE title_key=?))""",
                (url.split("#")[0], "".join(title.split()).casefold())).rowcount
    return {"message": f"已新增 {count} 条收藏，跳过 {len(blocks)-count} 条重复项。", "data": snapshot()}


@app.errorhandler(400)
def bad_request(error):
    return {"message": error.description}, 400


if __name__ == "__main__":
    init()
    server = make_server("127.0.0.1", 5050, app, threaded=True)
    url = "http://127.0.0.1:5050/"
    print("天天小看", url, "保持窗口运行，按 Ctrl+C 退出。")
    webbrowser.open(url)
    server.serve_forever()
