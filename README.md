# 天天小看 · 每天看点 AI

为微信公众号日常选题搭建的 AI 资讯工作台。把国内外五个 RSS 来源放在同一个页面，按日期、来源和关键词筛选，再把准备阅读的文章加入选题夹。

**[在线体验](https://yaxin0406.github.io/tiantian-xiaokan/)**　·　[查看采集代码](news.py)　·　[查看本地服务](app.py)

## 版本记录

- **V1.4**　[作品库](https://yaxin0406.github.io/tiantian-xiaokan/#works) 和独立图文页 [跟 AI 聊天，说比打字好在哪？](https://yaxin0406.github.io/tiantian-xiaokan/works/voice-ai/)。首页右上角可查看版本记录。
- **V1.3**　[自动采集](https://github.com/Yaxin0406/tiantian-xiaokan/actions/workflows/news.yml)、快捷日期、20/50/100 条分页和已读筛选。今日新增按北京时间首次采集统计，筛选日期按原文发布时间计算。阅读标记保存在当前浏览器。

## 选择使用方式

| 功能 | 在线展示版 | 本地工作台 |
| --- | --- | --- |
| 搜索、筛选、查看原文、导出 TXT | 支持 | 支持 |
| 资讯更新 | 北京时间 07:30、12:00、18:00、22:00 计划更新 | 点击「立即采集」 |
| 收藏位置 | 当前浏览器 | 本机 SQLite 数据库 |
| 跨日期去重与历史记录 | 独立 news-data 分支 | 支持 |

## 本地启动

使用 Windows 和 Python 3.13 在项目目录中运行以下 PowerShell 命令。

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

浏览器会打开 [本地工作台](http://127.0.0.1:5050/)。首次使用点击「立即采集」，后续可双击「启动天天小看.bat」。运行时保持终端开启，按 Ctrl+C 退出。

## 数据来源和处理

订阅源来自 [量子位](https://www.qbitai.com/feed)、[IT之家](https://www.ithome.com/rss/)、[OpenAI](https://openai.com/news/rss.xml)、[Google AI](https://blog.google/technology/ai/rss/) 和 [TechCrunch](https://techcrunch.com/category/artificial-intelligence/feed/)。

程序按标题关键词筛选 IT之家，按链接或规范化标题去重。时间统一为北京时间。标题及文章版权归原作者或发布方所有，请点击原文核实信息。当前版本不向微信发布文章。

## 开发与维护

激活虚拟环境后可使用以下命令。

| 命令 | 用途 |
| --- | --- |
| `python -m unittest -v` | 在临时数据库测试收藏、导入与去重 |
| `python news.py` | 采集并生成本地快照 |
| `python build_demo.py` | 从快照重新构建公开的 `docs/index.html` |

GitHub Pages 使用 `main` 分支的 `/docs`。打开公开页时加载 news-data 分支的 news.json。云端采集不依赖本地电脑，调度可能延迟。读取失败则回退到随站快照。修改作品或模板后运行构建命令，再检查并提交 docs。数据库、缓存和密钥保留在本机，请勿上传 `instance/`、`output/` 或 `.env`。
