"""练习一：延时生成本地预览，不连接微信。"""
from datetime import datetime
from html import escape
from pathlib import Path
from time import sleep

ROOT = Path(__file__).resolve().parent
DELAY_SECONDS = 5


def create_preview():
    # 约定第一行是标题，其余非空行是段落。
    lines = (ROOT / "draft.md").read_text(encoding="utf-8-sig").splitlines()
    if not lines or not lines[0].startswith("# ") or not lines[0][2:].strip():
        raise ValueError("请在 draft.md 第一行用 # 加空格写标题")
    title = escape(lines[0][2:].strip())
    body = "".join(f"<p>{escape(line)}</p>" for line in lines[1:] if line.strip())
    now = datetime.now()
    page = f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{title}</title>
    <style>body{{max-width:620px;margin:8vh auto;padding:0 22px;color:#25333a;
    font:17px/1.9 sans-serif}}small{{color:#167561}}h1{{font-size:26px;line-height:1.45}}
    p:nth-of-type(2){{background:#eef7f4;padding:16px}}</style>
    <small>本地预览 · 未发布 · {now:%Y-%m-%d %H:%M:%S}</small>
    <h1>{title}</h1>{body}</html>"""
    output = ROOT / "output"
    output.mkdir(exist_ok=True)
    (output / "preview.html").write_text(page, encoding="utf-8")
    print("已生成 output/preview.html")


if __name__ == "__main__":
    print(f"{DELAY_SECONDS} 秒后生成预览，请保持终端打开。", flush=True)
    sleep(DELAY_SECONDS)
    create_preview()
