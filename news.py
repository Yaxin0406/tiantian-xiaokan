"""第 2 课：从公开 RSS 读取 AI 新闻，生成可离线打开的选题台。"""
import json
import re
import time
from http.client import IncompleteRead
from urllib.error import HTTPError
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from html import unescape
from pathlib import Path
from urllib.parse import urlsplit, urljoin
from urllib.request import Request, urlopen
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "output"
BJ = timezone(timedelta(hours=8))
# 来源名 -> (来源地区, 公开接口)
SOURCES = {
    "雷峰网": ("国内", "https://www.leiphone.com/feed"),
    "MIT News": ("海外", "https://news.mit.edu/rss/topic/artificial-intelligence2"),
    "Ars Technica": ("海外", "https://arstechnica.com/ai/feed/"),
    "量子位": ("国内", "https://www.qbitai.com/feed"),
    "IT之家": ("国内", "https://www.ithome.com/rss/"),
    "OpenAI": ("海外", "https://openai.com/news/rss.xml"),
    "Google AI": ("海外", "https://blog.google/technology/ai/rss/"),
    "TechCrunch": ("海外", "https://techcrunch.com/category/artificial-intelligence/feed/"),
}
AI = re.compile(r"(?<![a-z])ai(?![a-z])|人工智能|智能体|大模型|机器人|深度学习|机器学习|AI芯片|算力|GPT|豆包|千问|DeepSeek|Claude|Gemini|OpenAI|生成式|智谱|Anthropic|大语言模型|具身智能", re.I)


def clean(value):
    return " ".join(unescape(re.sub("<[^>]*>", " ", value or "")).split())


def parse(xml, source):
    # RSS 是 XML 文本。每个 item 就是一篇文章。
    area, base = SOURCES[source]
    items = ElementTree.fromstring(xml).findall("./channel/item")
    if not items:
        raise ValueError("没有找到 RSS 条目")
    rows = []
    for item in items:
        title = clean(item.findtext("title"))
        link = (item.findtext("link") or "").strip()
        if not title or not link:
            continue
        url = urljoin(base, link)
        if urlsplit(url).scheme not in ("https", "http") or not urlsplit(url).hostname:
            continue
        # 综合科技站需要额外筛选，其他来源使用 AI 专栏或机构动态。
        if source in ("IT之家","雷峰网") and not AI.search(title):
            continue
        try:
            dt = parsedate_to_datetime(item.findtext("pubDate", ""))
            stamp = dt.astimezone(BJ).strftime("%Y-%m-%d %H:%M") if dt.tzinfo else ""
        except (ValueError, TypeError, OverflowError):
            stamp = ""
        rows.append(dict(title=title, url=url, source=source, area=area, date=stamp))
    return sorted(rows, key=lambda r: r["date"], reverse=True)[:30]


def diagnose(error):
    if isinstance(error, IncompleteRead):
        return "来源提前断开，未收到完整内容"
    if isinstance(error, HTTPError):
        return f"来源返回 HTTP {error.code}，请稍后重试"
    if isinstance(getattr(error, "reason", error), TimeoutError):
        return "连接超时，请稍后重试"
    if isinstance(error, ElementTree.ParseError):
        return "订阅内容不是有效 XML"
    if isinstance(error, ValueError):
        return "订阅内容过大或缺少 RSS 条目"
    if isinstance(error, PermissionError):
        return "无法访问本机缓存"
    return "连接或读取失败，请检查网络与订阅地址"


def collect(source):
    # 一次请求只读取一个公开订阅源，不下载文章全文。
    cache = OUT / (source + ".json")
    try:
        request = Request(SOURCES[source][1], headers={"User-Agent": "NewsReader/1.0"})
        for attempt in range(2):
            try:
                with urlopen(request, timeout=12) as response:
                    xml = response.read(8_000_001)
                break
            except (OSError, IncompleteRead) as exc:
                if isinstance(exc, HTTPError):
                    exc.close()
                    if exc.code not in (408, 500, 502, 503, 504) or exc.headers.get("Retry-After"):
                        raise
                if attempt:
                    raise
                time.sleep(1)
        if len(xml) > 8_000_000:
            raise ValueError("订阅文件过大")
        rows = parse(xml, source)
        result = dict(rows=rows, time=datetime.now(BJ).strftime("%Y-%m-%d %H:%M"))
        temp = cache.with_suffix(".json.tmp")
        temp.write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
        temp.replace(cache)
        return result
    except Exception as error:
        # 一个站点失效时，其他站点仍然可以正常更新。
        print(source, error)
        try:
            result = json.loads(cache.read_text(encoding="utf-8"))
            if not isinstance(result, dict) or not isinstance(result.get("rows"), list) or not result.get("time"):
                raise ValueError("无效缓存")
        except (OSError, ValueError):
            result = dict(rows=[], time="")
        return dict(result, error=diagnose(error))


def merge(results):
    rows, seen = [], set()
    for result in results:
        for row in result["rows"]:
            key = row["url"].split("#")[0]
            title = re.sub(r"\s+", "", row["title"]).casefold()
            if key in seen or title in seen:
                continue
            seen.update((key, title))
            rows.append(row)
    return sorted(rows, key=lambda r: r["date"], reverse=True)


def fetch_news(source=None):
    names = [source] if source else list(SOURCES)
    OUT.mkdir(exist_ok=True)
    # 并发访问不同站点，减少等待时间。
    with ThreadPoolExecutor(max_workers=5) as pool:
        results = list(pool.map(collect, names))
    rows = merge(results)
    status = {}
    for name, result in zip(names, results):
        state = ("缓存" if result["time"] else "失败") if "error" in result else "成功"
        status[name] = [state, result["time"], len(result["rows"])]
        if "error" in result:
            status[name].append(result["error"])
        print(name, *status[name])
    return dict(rows=rows, status=status, time=datetime.now(BJ).strftime("%Y-%m-%d %H:%M"))


def main():
    data = fetch_news()
    # 把 JSON 嵌进 HTML，双击网页就能用，无需部署服务器。
    payload = json.dumps(data, ensure_ascii=False, indent=2)
    (OUT / "news.json").write_text(payload, encoding="utf-8")
    template = (ROOT / "dashboard.html").read_text(encoding="utf-8")
    template = template.replace('src="v19.js"', 'src="../docs/voice-seed.js"></script><script src="../docs/v19.js"').replace('src="mp.js"', 'src="../docs/mp.js"')
    page = template.replace("__NEWS_DATA__", payload.replace("<", r"\u003c"))
    (OUT / "news.html").write_text(page, encoding="utf-8")
    print(f"共 {len(data['rows'])} 条，已生成 output/news.html")


if __name__ == "__main__":
    main()

