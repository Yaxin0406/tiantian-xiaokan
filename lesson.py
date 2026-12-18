"""不用联网，单独观察 RSS 解析、关键词过滤和去重。"""
from news import parse, merge

# 实验：把第一条标题里的“游戏”改为“AI”，再运行一次。
sample = """<rss><channel>
<item><title>英伟达发布游戏更新</title><link>https://example.org/1</link></item>
<item><title>开源大模型上线</title><link>https://example.org/2</link>
<pubDate>Fri, 18 Dec 2026 01:00:00 GMT</pubDate></item>
<item><title>开源大模型上线</title><link>https://example.org/3</link></item>
</channel></rss>"""

rows = parse(sample, "IT之家")
print("原始新闻共 3 条")
print("关键词筛选后", len(rows), "条")
for row in rows:
    print(row)
unique = merge([{"rows": rows}])
print("去重后", len(unique), "条")
for row in unique:
    print(row["date"], row["title"])
