"""Read only public articles from the configured publishers, without cookies."""
import re
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from bs4 import BeautifulSoup
from news import SOURCES


class ReadError(Exception):
    pass


def checked(url, source):
    parts=urlsplit(url)
    if (parts.scheme!="https" or source not in SOURCES or
            parts.netloc!=urlsplit(SOURCES[source][1]).netloc or "\\" in url):
        raise ReadError(f"{source} 链接不属于已配置的 HTTPS 站点。")
    return url


class PublisherRedirect(HTTPRedirectHandler):
    def __init__(self,source):
        self.source=source

    def redirect_request(self,req,fp,code,msg,headers,newurl):
        return super().redirect_request(req,fp,code,msg,headers,checked(newurl,self.source))


def extract(html,source):
    doc=BeautifulSoup(html,"html.parser")
    for el in doc.select("script,style,nav,footer,aside,noscript,form,button,iframe,[hidden],.related,.comments,.advertisement"):
        el.decompose()
    choices=["#paragraph",".article-content",".article__body",".entry-content",".post-content",
             ".post_content",".article-detail",".detail-content","article","main"]
    if source=="IT之家":
        choices=["#paragraph"]
    for selector in choices:
        root=doc.select_one(selector)
        if not root:
            continue
        pieces=[]
        for p in root.select("p,li,h2,h3"):
            if p.name=="li" and p.find("p"):
                continue
            s=" ".join(p.get_text().split())
            if len(s)<8 or re.search("广告声明|相关阅读|投诉水文|责任编辑|扫码关注|微信公众号二维码|cookie settings|Subscribe to",s,re.I):
                continue
            if s not in pieces:
                pieces.append(s)
        text="\n".join(pieces)
        if len(text)>=120:
            return text
    raise ReadError(f"{source} 没有找到可用正文。")


def read_article(row):
    for attempt in range(2):
        try:
            return _read(row)
        except ReadError as exc:
            if attempt or not isinstance(exc.__cause__,OSError) or getattr(exc.__cause__,"code",0) in (403,404,429):
                raise


def _read(row):
    source=row["source"]
    try:
        request=Request(checked(row["url"],source),headers={"User-Agent":"Mozilla/5.0","Accept":"text/html"})
        with build_opener(PublisherRedirect(source)).open(request,timeout=15) as resp:
            if resp.headers.get_content_type()!="text/html":
                raise ReadError("返回内容不是网页。")
            data=resp.read(5_000_001)
            if len(data)>5_000_000:
                raise ReadError("网页过大，未处理。")
        return extract(data.decode("utf8","replace"),source)
    except (OSError,ValueError,ReadError) as exc:
        raise ReadError(f"未读到《{row['title'][:28]}…》正文（{getattr(exc,'code',None) or str(exc)[:60]}）。请取消该条后再试。") from exc

