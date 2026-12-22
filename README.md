# 天天小看 · 每天看点 AI

## V1.7 本机创作和互动

- 作者从资讯行点「＋ 写稿」，或从作品库打开「制作图文」，勾选 1–5 条资讯。点击「读原文生成图文」，程序从公开网页读取正文，并让本机模型分配每篇 1–3 页。长文会选取代表段落。保留 ## 页标题｜来源序号 的格式可编辑分镜。读取失败时请取消该条重试。输出可能包含原文摘句，发布前请核对事实和引用。材料在当前编辑窗口内使用，保存草稿时只保存所选链接、标题、正文和配色。
- 选择封面颜色后点「生成图文卡片」，可逐张导出 1080 × 1440 PNG。保存后到作品库继续编辑。发布只面向本机订阅读者，可以撤回草稿。作品分享地址仅在运行服务的电脑有效。
- 头像下打开「阅读设置」。在资讯标题上方点「评分 · 评论」进入站内讨论，点标题仍打开来源网站。作品下方也可评论。每人每条内容有一个可覆盖的星级，评论会显示用户名。
- 本机模型放在 `instance/ai/model.gguf`，使用 Qwen2.5-1.5B-Instruct Q4_K_M，运行程序为 `instance/ai/bin/llama-completion.exe`（llama.cpp Windows CPU b13595 及配套 DLL）。该目录不进 Git。搬迁时需自行配置这两部分，缺少模型时仍可用素材提纲手写。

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

## V1.6 本机账号与订阅

双击「启动天天小看.bat」，打开 http://127.0.0.1:5050/ 。首次使用点「注册」，用户名 2–24 位，用户名不区分英文大小写，不可重复。密码 12–128 位，含大小写英文字母、数字和符号，不能包含用户名。没有默认账号或找回密码服务。退出后可切换账号，重启服务需重新登录。

SQLite 文件位于 `instance/news.sqlite3`。所有账号共用资讯库（包括导入的标题、链接），`users` 保存用户名与密码哈希，`marks` 按账号与文章记录收藏及已读。旧版数据库收藏归首个注册账号，浏览器旧已读记录不自动导入。停止服务后再复制数据库备份。不要上传 instance 目录。

仅用于本机，能直接读取本机文件的人也能读取数据库。公开静态网站不连接本机账号。微信入口 `GET /api/wechat/login` 和回调 `GET /api/wechat/callback` 目前返回 501，尚未实现授权。请勿把微信密钥填进网页或提交到仓库。

游客可看资讯。注册账号默认为读者，进入作品库订阅小看001 后可阅读作品。采集、来源监控、导入和导出入口仅向作者展示。订阅限制仅适用于本机服务，已发布的静态站不受影响。

本机重置的账号和新作者请用各自的临时密码登录，按提示设置新密码。临时文件在改密成功后删除。勿分享临时文件或备份。
