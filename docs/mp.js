window.showMP=(()=>{
let route='',seq=0,script,dirty=false
const key='tt.mp.local', host=()=>document.getElementById('mpMount')
const css=document.createElement('style')
css.textContent=`
.mpChoice{display:grid;gap:10px;background:#f3f8f4;border:1px solid #dceae3;padding:18px;border-radius:16px;margin:22px 0;white-space:normal;letter-spacing:0}
.mpChoice .caption{font:600 14px/1.6 "Microsoft YaHei",sans-serif;color:#146858}
.mpChoice button{display:flex;justify-content:flex-start;align-items:center;gap:10px;width:100%;padding:12px;border:1px solid #dbe8e1;border-radius:10px;font:15px/1.6 "Microsoft YaHei",sans-serif;color:#273c36;background:white;text-align:left;cursor:pointer}
.mpChoice button:before{content:attr(data-letter);font:bold 14px/26px Arial;color:#17695e;background:#eaf4ef;flex:0 0 26px;text-align:center;border-radius:50%}
.mpChoice button[aria-pressed=true]{border-color:#17695e;background:#e3f2ea}
.mpChoice button[aria-pressed=true]:before{content:'✓';color:white;background:#17695e}
.mpChoice button:hover{border-color:#549886}
.mpChoice .msg{font:13px/1.6 "Microsoft YaHei",sans-serif;color:#50675f}
@media(max-width:490px){.mpChoice{padding:12px}.mpChoice button{font-size:14px;padding:10px}}

#mpMount{margin:22px 0 70px;overflow-wrap:anywhere}
#mpMount .face{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;font-size:21px;background:#ffedcf}#mpMount .bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
#mpMount .end{margin-left:auto}
#mpMount .panel{border:1px solid #d7e4dd;border-radius:17px;background:var(--surface,white);padding:22px;margin:14px 0}
#mpMount .go{background:#17695e;color:white;border-color:#17695e}
#mpMount small{color:#617872;display:block;font-size:13px}
#mpMount .mpCard{background:linear-gradient(115deg,#fff3d7,#fffdfa);padding:30px;display:grid;grid-template-columns:32% 1fr;gap:32px;align-items:center}
#mpMount .mpCard img{width:100%;max-height:220px;object-fit:contain;border-radius:12px}
#mpMount .mpCard h3{font-size:clamp(21px,2.3vw,30px);line-height:1.42;margin:10px 0}
#mpMount .mpCard p{color:#526763;font-size:15px;line-height:1.8}
#mpMount .mpCard a{color:inherit;text-decoration:none}
#mpMount .mpCard a:hover{color:#17695e}
#mpMount .mpCard small{color:#985825}
#mpMount .mpGrid{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:20px;align-items:start}
#mpMount .mpGrid :is(input,textarea){display:block;width:100%;max-width:100%;padding:12px;background:white;border:1px solid #d9e5df;border-radius:9px;color:#213c38;font-family:inherit;font-size:16px;line-height:1.7;cursor:text;resize:vertical}
#mpMount .mpGrid input.mpTitle{font-size:23px;font-weight:bold;border:0;border-radius:0;border-bottom:1px solid #eee;padding-left:0}
#mpMount .mpGrid label{display:block;font-weight:bold;margin:16px 0 6px}
#mpMount .mpGrid button{font-size:14px;padding:7px 12px}
#mpMount .mpGrid textarea{min-height:340px}
#mpMount .mpGrid .phone{position:sticky;top:10px;max-height:85vh;overflow:auto;padding:14px;border-radius:22px}
#mpMount .story{max-width:740px;background:white;margin:18px auto;border-radius:16px;padding:clamp(16px,4vw,48px);color:#252e2b;font-size:17px;line-height:1.95;white-space:pre-wrap}
#mpMount .story h2{display:block;font:700 1.5em/1.42 "Microsoft YaHei",sans-serif;margin:0 0 15px}
#mpMount .story h3{margin-top:32px;color:#17695e}
#mpMount .story img{width:100%;border-radius:8px;margin-top:20px}
#mpMount .story blockquote{margin:16px 0;padding:10px 16px;background:#eff8f3;border-left:3px solid #17695e}
#mpMount .phone .story{padding:12px;margin:10px 0;font-size:16px}
#mpMount .phone .story h2{font-size:21px}
#mpMount .story strong{color:#17695e}
#mpMount .tools{margin:10px 0}
@media(max-width:850px){#mpMount .mpGrid,#mpMount .mpCard{grid-template-columns:1fr;gap:6px}#mpMount .panel{padding:15px}#mpMount .mpCard img{max-height:165px}#mpMount .phone{width:min(100%,390px);justify-self:center}#mpMount button{padding:8px 10px}}
`
document.head.append(css)
const make=(p,t,v='',c='')=>{let e=document.createElement(t);e.textContent=v;e.className=c;p.append(e);return e}
const box=(p,c)=>make(p,'div','',c)
const btn=(p,t,fn,c='')=>{let e=make(p,'button',t,c);e.onclick=fn;return e}
function shareArticle(slug,live){
 const url=new URL(location.href)
 url.hash='wechat/read/'+encodeURIComponent(slug)
 if(live)return window.shareWork(url.href)
 if(slug!=='voice')return alert('这篇文章仅保存在本浏览器，无法生成跨设备链接。')
 const d=make(host(),'dialog'),field=make(d,'input')
 field.value=url.href;field.readOnly=true;field.style.width='100%'
 const bar=box(d,'bar')
 btn(bar,'复制链接',async e=>{field.select();try{await navigator.clipboard.writeText(field.value);e.target.textContent='已复制'}catch{alert('请手动复制链接')}})
 btn(bar,'关闭',()=>d.close());d.onclose=()=>d.remove();d.showModal()
}
const go=s=>location.hash='wechat'+(s?'/'+s:'')
const localItems=()=>{
 const items=JSON.parse(localStorage.getItem(key)||'[]')
 if(window.voiceSeed&&!items.some(x=>x.slug==='voice'))items.push(window.voiceSeed)
 return items
}
window.publicColumns=()=>localItems().filter(item=>item.published)
async function get(s=''){
 const r=await fetch('/api/mp'+s,{cache:'no-store'})
 if(!r.ok)throw Error('文章暂时无法读取，请检查订阅状态。')
 return r.json()
}
const geniusPics={"封面": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA3MjAgMzAwIj48cmVjdCB3aWR0aD0iNzIwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2ZmZjFkOSIvPjxnIHN0cm9rZT0iIzMwMjkzMiIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSI0LjciIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PHBhdGggZD0iTTEyMCAyNDBRNTUgMTkxIDEzOSAxMzhRMTE1IDUwIDI0NiA4MFEzMDAgLTUgMzg5IDU3UTUxNyA2IDUzMSA5NFE2NzkgNjIgNjEzIDE2NVE2OTQgMjQ0IDU1MSAyNDlaIiBmaWxsPSIjZmZkYTYyIiBzdHJva2U9Im5vbmUiLz48ZWxsaXBzZSBjeD0iMzQ3IiBjeT0iMjU4IiByeD0iMjIyIiByeT0iMTAiIGZpbGw9IiM1NDM5MWUyMCIgc3Ryb2tlPSJub25lIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMjQ5IDE2NSkgcm90YXRlKC03KSBzY2FsZSgxLjA1KSI+PHBhdGggZD0iTS00NyA5MkwtNjEgNDRRLTY3IDEwIDAgMTBUNjIgNDhMNDkgOTVaIiBmaWxsPSIjZmY3NjUwIiBzdHJva2U9IiMzMDI5MzIiLz48cGF0aCBkPSJNLTE5IDE5TDAgNDNMMjEgMTkiIGZpbGw9IiNmZmVkYzAiIHN0cm9rZT0iIzMwMjkzMiIvPjxlbGxpcHNlIGN4PSItNzAiIGN5PSItMTgiIHJ4PSIxNSIgcnk9IjE1IiBmaWxsPSIjZmZlZGMwIiBzdHJva2U9IiMzMDI5MzIiLz48ZWxsaXBzZSBjeD0iNzAiIGN5PSItMTgiIHJ4PSIxNSIgcnk9IjE1IiBmaWxsPSIjZmZlZGMwIiBzdHJva2U9IiMzMDI5MzIiLz48cmVjdCB4PSItNjkiIHk9Ii05NCIgd2lkdGg9IjEzOCIgaGVpZ2h0PSIxMjAiIHJ4PSI1MCIgZmlsbD0iI2ZmZWRjMCIgc3Ryb2tlPSIjMzAyOTMyIi8+PHBhdGggZD0iTS02OCAtMjNRLTEwNiAtODkgLTQxIC0xMDBRLTkgLTEzMiAzNiAtMTAzUTkyIC0xMDUgNjkgLTI4UTM2IC01MCAyMSAtNzdRNyAtNTMgLTIyIC00OEwtMTUgLTY5US00MCAtNDIgLTY4IC0yM1oiIGZpbGw9IiM1MjNlNDIiIHN0cm9rZT0iIzMwMjkzMiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDAgLTIzKSByb3RhdGUoMCkgc2NhbGUoMSkiPjxlbGxpcHNlIGN4PSItNDMiIGN5PSIxMCIgcng9IjEwIiByeT0iNSIgZmlsbD0iI2ZmOWM5ZSIgc3Ryb2tlPSJub25lIi8+PGVsbGlwc2UgY3g9IjQzIiBjeT0iMTAiIHJ4PSIxMCIgcnk9IjUiIGZpbGw9IiNmZjljOWUiIHN0cm9rZT0ibm9uZSIvPjxlbGxpcHNlIGN4PSItMzAiIGN5PSItNCIgcng9IjUiIHJ5PSI5IiBmaWxsPSIjMzAyOTMyIiBzdHJva2U9Im5vbmUiLz48cGF0aCBkPSJNMjEgLTEwbDEzIDYgLTEzIDUiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0tMTAgNnExMCAxNiAyMCAwIiBmaWxsPSJub25lIiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PGVsbGlwc2UgY3g9Ii0zMSIgY3k9Ii0yOCIgcng9IjIwIiByeT0iMjAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjxlbGxpcHNlIGN4PSIzMSIgY3k9Ii0yOCIgcng9IjIwIiByeT0iMjAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0tMTEgLTMwaDIyIiBmaWxsPSJub25lIiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNDcwIDE0OCkgcm90YXRlKDkpIHNjYWxlKDAuOTMpIj48cGF0aCBkPSJNMCAtODBWLTExMyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMzAyOTMyIi8+PGVsbGlwc2UgY3g9IjAiIGN5PSItMTE4IiByeD0iMTIiIHJ5PSIxMiIgZmlsbD0iI2ZmNzY1MCIgc3Ryb2tlPSIjMzAyOTMyIi8+PHJlY3QgeD0iLTkyIiB5PSItNjIiIHdpZHRoPSIxODQiIGhlaWdodD0iNDMiIHJ4PSIxNiIgZmlsbD0iIzYzY2JiMyIgc3Ryb2tlPSIjMzAyOTMyIi8+PHJlY3QgeD0iLTc4IiB5PSItOTMiIHdpZHRoPSIxNTYiIGhlaWdodD0iMTA5IiByeD0iNDEiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxyZWN0IHg9Ii02NSIgeT0iLTc4IiB3aWR0aD0iMTMwIiBoZWlnaHQ9Ijc0IiByeD0iMjkiIGZpbGw9IiMyNDQ1NGIiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0tMzIgLTUwdjE2TTMyIC01MHYxNk0tNyAtMzVxNyAxMSAxNCAwIiBmaWxsPSJub25lIiBzdHJva2U9IiNmZmQxNTYiLz48cmVjdCB4PSItNDkiIHk9IjE2IiB3aWR0aD0iOTgiIGhlaWdodD0iNzUiIHJ4PSIyNyIgZmlsbD0iIzYzY2JiMyIgc3Ryb2tlPSIjMzAyOTMyIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCA1Mykgcm90YXRlKDApIHNjYWxlKDAuNTQpIj48cGF0aCBkPSJNMCAyOUMtNjAgLTcgLTE2IC00MSAwIC0xNkMxOCAtNDEgNjAgLTcgMCAyOVoiIGZpbGw9IiNmZjc2NTAiIHN0cm9rZT0iIzMwMjkzMiIvPjwvZz48cGF0aCBkPSJNLTQwIDg1bC00IDE0TTQwIDg1bDQgMTQiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjxyZWN0IHg9Ii02MyIgeT0iOTQiIHdpZHRoPSI0MCIgaGVpZ2h0PSIxNyIgcng9IjgiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxyZWN0IHg9IjIzIiB5PSI5NCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjE3IiByeD0iOCIgZmlsbD0iI2ZmZmRmMyIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjxwYXRoIGQ9Ik00MjEgMTczcS00NSAtNSAtNTMgLTU2TTUyMyAxODFxNDEgNiA1MSAtMjUiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0yOTggMTk2cTQ5IC0xNSA1MCAtNjgiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjxlbGxpcHNlIGN4PSI1NzQiIGN5PSIxNTQiIHJ4PSIxMyIgcnk9IjEzIiBmaWxsPSIjZmZmZGYzIiBzdHJva2U9IiMzMDI5MzIiLz48ZWxsaXBzZSBjeD0iMzUwIiBjeT0iMTE1IiByeD0iMTciIHJ5PSIxNyIgZmlsbD0iI2ZmZWRjMCIgc3Ryb2tlPSIjMzAyOTMyIi8+PGVsbGlwc2UgY3g9IjM3OCIgY3k9IjEwNSIgcng9IjE3IiByeT0iMTciIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0zNTcgNzdsLTMgLTI2TTMzOCA4MWwtMTkgLTE3TTM3OSA3NGwxMiAtMjEiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEwOCAxMTEpIHJvdGF0ZSg4KSBzY2FsZSgxLjIpIj48cGF0aCBkPSJNMCAtMjFRMiAtMyAxOCAwUTMgMyAwIDIxUS0zIDMgLTE4IDBRLTMgLTMgMCAtMjFaIiBmaWxsPSIjZmZmZGYzIiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNjIxIDE5NCkgcm90YXRlKDgpIHNjYWxlKDAuODcpIj48cGF0aCBkPSJNMCAtMjFRMiAtMyAxOCAwUTMgMyAwIDIxUS0zIDMgLTE4IDBRLTMgLTMgMCAtMjFaIiBmaWxsPSIjZmY3NjUwIiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNTkyIDYxKSByb3RhdGUoOCkgc2NhbGUoMC43KSI+PHBhdGggZD0iTTAgLTIxUTIgLTMgMTggMFEzIDMgMCAyMVEtMyAzIC0xOCAwUS0zIC0zIDAgLTIxWiIgZmlsbD0iI2ZmZmRmMyIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjwvZz48L3N2Zz4=", "编辑部": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA3MjAgMzAwIj48cmVjdCB3aWR0aD0iNzIwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2VhZjRmZiIvPjxnIHN0cm9rZT0iIzMwMjkzMiIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSI0LjciIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PHBhdGggZD0iTTEyMCAyNDBRNTUgMTkxIDEzOSAxMzhRMTE1IDUwIDI0NiA4MFEzMDAgLTUgMzg5IDU3UTUxNyA2IDUzMSA5NFE2NzkgNjIgNjEzIDE2NVE2OTQgMjQ0IDU1MSAyNDlaIiBmaWxsPSIjYWVkOWYyIiBzdHJva2U9Im5vbmUiLz48ZWxsaXBzZSBjeD0iMzUwIiBjeT0iMjU1IiByeD0iMjIyIiByeT0iMTAiIGZpbGw9IiM1NDM5MWUyMCIgc3Ryb2tlPSJub25lIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMzcwIDE2MCkgcm90YXRlKC00KSBzY2FsZSgxKSI+PHJlY3QgeD0iLTE0OSIgeT0iLTk3IiB3aWR0aD0iMjk4IiBoZWlnaHQ9IjE3OCIgcng9IjIwIiBmaWxsPSIjNjNjYmIzIiBzdHJva2U9IiMzMDI5MzIiLz48cmVjdCB4PSItMTM1IiB5PSItODMiIHdpZHRoPSIyNzAiIGhlaWdodD0iMTQ4IiByeD0iMTIiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxyZWN0IHg9Ii0xMjEiIHk9Ii02OSIgd2lkdGg9Ijk1IiBoZWlnaHQ9IjExNyIgcng9IjciIGZpbGw9IiNmZmQxNTYiIHN0cm9rZT0iIzMwMjkzMiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKC03NCAtOSkgcm90YXRlKDApIHNjYWxlKDAuOCkiPjxlbGxpcHNlIGN4PSItNDMiIGN5PSIxMCIgcng9IjEwIiByeT0iNSIgZmlsbD0iI2ZmOWM5ZSIgc3Ryb2tlPSJub25lIi8+PGVsbGlwc2UgY3g9IjQzIiBjeT0iMTAiIHJ4PSIxMCIgcnk9IjUiIGZpbGw9IiNmZjljOWUiIHN0cm9rZT0ibm9uZSIvPjxlbGxpcHNlIGN4PSItMzAiIGN5PSItNCIgcng9IjUiIHJ5PSI5IiBmaWxsPSIjMzAyOTMyIiBzdHJva2U9Im5vbmUiLz48cGF0aCBkPSJNMjEgLTEwbDEzIDYgLTEzIDUiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0tMTAgNnExMCAxNiAyMCAwIiBmaWxsPSJub25lIiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PHJlY3QgeD0iLTEwIiB5PSItNjgiIHdpZHRoPSIxMjQiIGhlaWdodD0iMjAiIHJ4PSI1IiBmaWxsPSIjZmY3NjUwIiBzdHJva2U9IiMzMDI5MzIiLz48cGF0aCBkPSJNLTggLTI3aDEyME0tOCAtOGg4ME0tOCAxNGgxMjBNLTggMzVoOTUiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0tMTc5IDc5aDM1OHEtNyAyNCAtMzAgMjRoLTMwMHEtMjIgMCAtMjggLTI0WiIgZmlsbD0iIzg0YzVlNSIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEyOCAxMzApIHJvdGF0ZSgtMjIpIHNjYWxlKDEpIj48cmVjdCB4PSItNDYiIHk9Ii01NyIgd2lkdGg9IjkyIiBoZWlnaHQ9IjExNCIgcng9IjQiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0tMzAgLTIzaDU3TS0zMCAwaDQ2TS0zMCAyMmg1MyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDU4NiAxMzUpIHJvdGF0ZSgyNCkgc2NhbGUoMSkiPjxwYXRoIGQ9Ik0tNTQgLTU1aDEwOEwwIDU5WiIgZmlsbD0iI2ZmNzY1MCIgc3Ryb2tlPSIjMzAyOTMyIi8+PHBhdGggZD0iTS01NCAtNTVMMCAtNEw1NCAtNTVNMCAtNFY1OSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDU0NyA1NSkgcm90YXRlKDgpIHNjYWxlKDEpIj48cGF0aCBkPSJNMCAtMjFRMiAtMyAxOCAwUTMgMyAwIDIxUS0zIDMgLTE4IDBRLTMgLTMgMCAtMjFaIiBmaWxsPSIjZmZkMTU2IiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTY0IDIxOCkgcm90YXRlKDgpIHNjYWxlKDAuOCkiPjxwYXRoIGQ9Ik0wIC0yMVEyIC0zIDE4IDBRMyAzIDAgMjFRLTMgMyAtMTggMFEtMyAtMyAwIC0yMVoiIGZpbGw9IiNmZmQxNTYiIHN0cm9rZT0iIzMwMjkzMiIvPjwvZz48L2c+PC9zdmc+", "验算": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA3MjAgMzAwIj48cmVjdCB3aWR0aD0iNzIwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2ZmZjJjZiIvPjxnIHN0cm9rZT0iIzMwMjkzMiIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSI0LjciIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PHBhdGggZD0iTTEyMCAyNDBRNTUgMTkxIDEzOSAxMzhRMTE1IDUwIDI0NiA4MFEzMDAgLTUgMzg5IDU3UTUxNyA2IDUzMSA5NFE2NzkgNjIgNjEzIDE2NVE2OTQgMjQ0IDU1MSAyNDlaIiBmaWxsPSIjZmZlMDkzIiBzdHJva2U9Im5vbmUiLz48ZWxsaXBzZSBjeD0iMzY0IiBjeT0iMjU2IiByeD0iMTg0IiByeT0iMTAiIGZpbGw9IiM1NDM5MWUyMCIgc3Ryb2tlPSJub25lIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMjg2IDE1MCkgcm90YXRlKC0xMCkgc2NhbGUoMSkiPjxyZWN0IHg9Ii0xMDIiIHk9Ii0xMDgiIHdpZHRoPSIyMDQiIGhlaWdodD0iMjE2IiByeD0iMTIiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxyZWN0IHg9Ii04MyIgeT0iLTkwIiB3aWR0aD0iMTY2IiBoZWlnaHQ9IjQzIiByeD0iOCIgZmlsbD0iIzYzY2JiMyIgc3Ryb2tlPSIjMzAyOTMyIi8+PHJlY3QgeD0iLTgxIiB5PSItMjkiIHdpZHRoPSI0NCIgaGVpZ2h0PSIzMSIgcng9IjYiIGZpbGw9IiNmZmVkYzAiIHN0cm9rZT0iIzMwMjkzMiIvPjxyZWN0IHg9Ii04MSIgeT0iMTQiIHdpZHRoPSI0NCIgaGVpZ2h0PSIzMSIgcng9IjYiIGZpbGw9IiNmZmVkYzAiIHN0cm9rZT0iIzMwMjkzMiIvPjxyZWN0IHg9Ii04MSIgeT0iNTciIHdpZHRoPSI0NCIgaGVpZ2h0PSIzMSIgcng9IjYiIGZpbGw9IiNmZmVkYzAiIHN0cm9rZT0iIzMwMjkzMiIvPjxyZWN0IHg9Ii0yMiIgeT0iLTI5IiB3aWR0aD0iNDQiIGhlaWdodD0iMzEiIHJ4PSI2IiBmaWxsPSIjZmZlZGMwIiBzdHJva2U9IiMzMDI5MzIiLz48cmVjdCB4PSItMjIiIHk9IjE0IiB3aWR0aD0iNDQiIGhlaWdodD0iMzEiIHJ4PSI2IiBmaWxsPSIjZmZlZGMwIiBzdHJva2U9IiMzMDI5MzIiLz48cmVjdCB4PSItMjIiIHk9IjU3IiB3aWR0aD0iNDQiIGhlaWdodD0iMzEiIHJ4PSI2IiBmaWxsPSIjZmZlZGMwIiBzdHJva2U9IiMzMDI5MzIiLz48cmVjdCB4PSIzNyIgeT0iLTI5IiB3aWR0aD0iNDQiIGhlaWdodD0iMzEiIHJ4PSI2IiBmaWxsPSIjZmY3NjUwIiBzdHJva2U9IiMzMDI5MzIiLz48cmVjdCB4PSIzNyIgeT0iMTQiIHdpZHRoPSI0NCIgaGVpZ2h0PSIzMSIgcng9IjYiIGZpbGw9IiNmZjc2NTAiIHN0cm9rZT0iIzMwMjkzMiIvPjxyZWN0IHg9IjM3IiB5PSI1NyIgd2lkdGg9IjQ0IiBoZWlnaHQ9IjMxIiByeD0iNiIgZmlsbD0iI2ZmNzY1MCIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDQ1NyAxNDMpIHJvdGF0ZSgtMTIpIHNjYWxlKDEpIj48cGF0aCBkPSJNNDggNDVsNzEgNjYiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik02NiA0N2w2MyA2MCAtMjAgMjEgLTYzIC02M1oiIGZpbGw9IiNmZjc2NTAiIHN0cm9rZT0iIzMwMjkzMiIvPjxlbGxpcHNlIGN4PSIwIiBjeT0iMCIgcng9Ijg3IiByeT0iODciIGZpbGw9IiM4NGM1ZTUiIHN0cm9rZT0iIzMwMjkzMiIvPjxlbGxpcHNlIGN4PSIwIiBjeT0iMCIgcng9IjcxIiByeT0iNzEiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDAgMCkgcm90YXRlKDApIHNjYWxlKDEpIj48ZWxsaXBzZSBjeD0iLTQzIiBjeT0iMTAiIHJ4PSIxMCIgcnk9IjUiIGZpbGw9IiNmZjljOWUiIHN0cm9rZT0ibm9uZSIvPjxlbGxpcHNlIGN4PSI0MyIgY3k9IjEwIiByeD0iMTAiIHJ5PSI1IiBmaWxsPSIjZmY5YzllIiBzdHJva2U9Im5vbmUiLz48ZWxsaXBzZSBjeD0iLTMwIiBjeT0iLTQiIHJ4PSI1IiByeT0iOSIgZmlsbD0iIzMwMjkzMiIgc3Ryb2tlPSJub25lIi8+PGVsbGlwc2UgY3g9IjMwIiBjeT0iLTQiIHJ4PSI1IiByeT0iOSIgZmlsbD0iIzMwMjkzMiIgc3Ryb2tlPSJub25lIi8+PGVsbGlwc2UgY3g9IjAiIGN5PSI5IiByeD0iNiIgcnk9IjciIGZpbGw9IiNmZjc2NTAiIHN0cm9rZT0iIzMwMjkzMiIvPjwvZz48cGF0aCBkPSJNLTQ1IC0yNGwyMCA4TTIwIC0xNmwyMCAtMTIiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxMjQgMTE3KSByb3RhdGUoOCkgc2NhbGUoMSkiPjxwYXRoIGQ9Ik0wIC0yMVEyIC0zIDE4IDBRMyAzIDAgMjFRLTMgMyAtMTggMFEtMyAtMyAwIC0yMVoiIGZpbGw9IiNmZmQxNTYiIHN0cm9rZT0iIzMwMjkzMiIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1OTIgNzgpIHJvdGF0ZSg4KSBzY2FsZSgxLjEpIj48cGF0aCBkPSJNMCAtMjFRMiAtMyAxOCAwUTMgMyAwIDIxUS0zIDMgLTE4IDBRLTMgLTMgMCAtMjFaIiBmaWxsPSIjZmZmZGYzIiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PC9nPjwvc3ZnPg==", "练习": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA3MjAgMzAwIj48cmVjdCB3aWR0aD0iNzIwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2ZmZWJlNyIvPjxnIHN0cm9rZT0iIzMwMjkzMiIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSI0LjciIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PHBhdGggZD0iTTEyMCAyNDBRNTUgMTkxIDEzOSAxMzhRMTE1IDUwIDI0NiA4MFEzMDAgLTUgMzg5IDU3UTUxNyA2IDUzMSA5NFE2NzkgNjIgNjEzIDE2NVE2OTQgMjQ0IDU1MSAyNDlaIiBmaWxsPSIjZmZjOWJlIiBzdHJva2U9Im5vbmUiLz48ZWxsaXBzZSBjeD0iMzY4IiBjeT0iMjUyIiByeD0iMjIzIiByeT0iMTAiIGZpbGw9IiM1NDM5MWUyMCIgc3Ryb2tlPSJub25lIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMzU0IDE0OSkgcm90YXRlKDcpIHNjYWxlKDEpIj48cGF0aCBkPSJNLTY0IC04OFEtNzAgLTI3IC05IDBRLTcwIDI3IC02NCA4OEg2NFE3MCAyNyA5IDBRNzAgLTI3IDY0IC04OFoiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0tNTAgLTU1SDUwTDAgLTVaIiBmaWxsPSIjZmZkMTU2IiBzdHJva2U9IiMzMDI5MzIiLz48cGF0aCBkPSJNLTUzIDc5UTAgOCA1MyA3OVoiIGZpbGw9IiNmZmQxNTYiIHN0cm9rZT0iIzMwMjkzMiIvPjxyZWN0IHg9Ii04MCIgeT0iLTEwNiIgd2lkdGg9IjE2MCIgaGVpZ2h0PSIyMCIgcng9IjEyIiBmaWxsPSIjNjNjYmIzIiBzdHJva2U9IiMzMDI5MzIiLz48cmVjdCB4PSItODAiIHk9Ijg2IiB3aWR0aD0iMTYwIiBoZWlnaHQ9IjIwIiByeD0iMTIiIGZpbGw9IiM2M2NiYjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0wIDV2MTIiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxNjMgMTQyKSByb3RhdGUoLTEyKSBzY2FsZSgxKSI+PHJlY3QgeD0iLTc1IiB5PSItNTgiIHdpZHRoPSIxNTAiIGhlaWdodD0iMTE2IiByeD0iNDIiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0yMCA1N2wzMyAyNiAtNSAtMzAiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDAgLTIpIHJvdGF0ZSgwKSBzY2FsZSgxKSI+PGVsbGlwc2UgY3g9Ii00MyIgY3k9IjEwIiByeD0iMTAiIHJ5PSI1IiBmaWxsPSIjZmY5YzllIiBzdHJva2U9Im5vbmUiLz48ZWxsaXBzZSBjeD0iNDMiIGN5PSIxMCIgcng9IjEwIiByeT0iNSIgZmlsbD0iI2ZmOWM5ZSIgc3Ryb2tlPSJub25lIi8+PHBhdGggZD0iTS0zNyAwcTcgLTE0IDE0IDBNMjMgMHE3IC0xNCAxNCAwIiBmaWxsPSJub25lIiBzdHJva2U9IiMzMDI5MzIiLz48cGF0aCBkPSJNLTEwIDZxMTAgMTYgMjAgMCIgZmlsbD0iI2ZmNzY1MCIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1NDUgMTU2KSByb3RhdGUoMTIpIHNjYWxlKDEpIj48cmVjdCB4PSItNzMiIHk9Ii02NSIgd2lkdGg9IjE0NiIgaGVpZ2h0PSIxMzAiIHJ4PSIxMiIgZmlsbD0iI2ZmZWRjMCIgc3Ryb2tlPSIjMzAyOTMyIi8+PHBhdGggZD0iTTAgLTYydjEyNE0tNTggLTM1aDQyTS01OCAtMTJoMzhNLTU4IDEyaDQxTS01OCAzNWgyNU0xMyAtMzRoNDVNMTMgLTEyaDQwTTEzIDloMzciIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0yMCAzMGwxMCAxMiAyNyAtMjgiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzE1Nzg2NSIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgyMzMgNTApIHJvdGF0ZSg4KSBzY2FsZSgxKSI+PHBhdGggZD0iTTAgLTIxUTIgLTMgMTggMFEzIDMgMCAyMVEtMyAzIC0xOCAwUS0zIC0zIDAgLTIxWiIgZmlsbD0iI2ZmZDE1NiIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDY0MCA5MSkgcm90YXRlKDgpIHNjYWxlKDEpIj48cGF0aCBkPSJNMCAtMjFRMiAtMyAxOCAwUTMgMyAwIDIxUS0zIDMgLTE4IDBRLTMgLTMgMCAtMjFaIiBmaWxsPSIjZmZkMTU2IiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PC9nPjwvc3ZnPg==", "话题": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA3MjAgMzAwIj48cmVjdCB3aWR0aD0iNzIwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2VjZjhmMCIvPjxnIHN0cm9rZT0iIzMwMjkzMiIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSI0LjciIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PHBhdGggZD0iTTEyMCAyNDBRNTUgMTkxIDEzOSAxMzhRMTE1IDUwIDI0NiA4MFEzMDAgLTUgMzg5IDU3UTUxNyA2IDUzMSA5NFE2NzkgNjIgNjEzIDE2NVE2OTQgMjQ0IDU1MSAyNDlaIiBmaWxsPSIjYjFlYmQ5IiBzdHJva2U9Im5vbmUiLz48ZWxsaXBzZSBjeD0iMzQ4IiBjeT0iMjU0IiByeD0iMTkzIiByeT0iMTAiIGZpbGw9IiM1NDM5MWUyMCIgc3Ryb2tlPSJub25lIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMjUzIDE1MCkgcm90YXRlKC02KSBzY2FsZSgxKSI+PHBhdGggZD0iTS03MCAtNzZINzBRMTAzIC03NiAxMDMgLTQzVjM0UTEwMyA2OSA2OCA2OUgtOEwtNjEgMTA3TC01NCA2OUgtNzBRLTEwMiA2OSAtMTAyIDM1Vi00MVEtMTAyIC03NiAtNzAgLTc2WiIgZmlsbD0iI2ZmZDE1NiIgc3Ryb2tlPSIjMzAyOTMyIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCAwKSByb3RhdGUoMCkgc2NhbGUoMS4zKSI+PGVsbGlwc2UgY3g9Ii00MyIgY3k9IjEwIiByeD0iMTAiIHJ5PSI1IiBmaWxsPSIjZmY5YzllIiBzdHJva2U9Im5vbmUiLz48ZWxsaXBzZSBjeD0iNDMiIGN5PSIxMCIgcng9IjEwIiByeT0iNSIgZmlsbD0iI2ZmOWM5ZSIgc3Ryb2tlPSJub25lIi8+PGVsbGlwc2UgY3g9Ii0zMCIgY3k9Ii00IiByeD0iNSIgcnk9IjkiIGZpbGw9IiMzMDI5MzIiIHN0cm9rZT0ibm9uZSIvPjxlbGxpcHNlIGN4PSIzMCIgY3k9Ii00IiByeD0iNSIgcnk9IjkiIGZpbGw9IiMzMDI5MzIiIHN0cm9rZT0ibm9uZSIvPjxwYXRoIGQ9Ik0tMTAgNnExMCAxNiAyMCAwIiBmaWxsPSJub25lIiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDQ3MSAxMzUpIHJvdGF0ZSgxMCkgc2NhbGUoMSkiPjxwYXRoIGQ9Ik0tNjcgLTcySDY3UTk3IC03MiA5NyAtNDJWMzZROTcgNjMgNjkgNjNINTJMNjUgOTdMMTIgNjNILTY5US05NyA2MyAtOTcgMzNWLTQzUS05NyAtNzIgLTY3IC03MloiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0tMjEgLTI1Qy0yMCAtNjcgNDMgLTQ2IDE3IC0xNVEwIC0zIDAgOCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMzAyOTMyIi8+PGVsbGlwc2UgY3g9IjAiIGN5PSIzMSIgcng9IjUiIHJ5PSI1IiBmaWxsPSIjZmY3NjUwIiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoOTYgOTApIHJvdGF0ZSg4KSBzY2FsZSgwLjg2KSI+PHBhdGggZD0iTTAgLTIxUTIgLTMgMTggMFEzIDMgMCAyMVEtMyAzIC0xOCAwUS0zIC0zIDAgLTIxWiIgZmlsbD0iI2ZmZmRmMyIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDYxNiAxODMpIHJvdGF0ZSg4KSBzY2FsZSgxLjIpIj48cGF0aCBkPSJNMCAtMjFRMiAtMyAxOCAwUTMgMyAwIDIxUS0zIDMgLTE4IDBRLTMgLTMgMCAtMjFaIiBmaWxsPSIjZmY3NjUwIiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PC9nPjwvc3ZnPg==", "倾听": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA3MjAgMzAwIj48cmVjdCB3aWR0aD0iNzIwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2ZmZjBkYiIvPjxnIHN0cm9rZT0iIzMwMjkzMiIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSI0LjciIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PHBhdGggZD0iTTEyMCAyNDBRNTUgMTkxIDEzOSAxMzhRMTE1IDUwIDI0NiA4MFEzMDAgLTUgMzg5IDU3UTUxNyA2IDUzMSA5NFE2NzkgNjIgNjEzIDE2NVE2OTQgMjQ0IDU1MSAyNDlaIiBmaWxsPSIjZmZkYTg3IiBzdHJva2U9Im5vbmUiLz48ZWxsaXBzZSBjeD0iMzQ4IiBjeT0iMjUxIiByeD0iMTk0IiByeT0iMTAiIGZpbGw9IiM1NDM5MWUyMCIgc3Ryb2tlPSJub25lIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNDc2IDE0NCkgcm90YXRlKDEyKSBzY2FsZSgxLjE4KSI+PHBhdGggZD0iTS00MiAxNkMtMTEwIC05MSA3NCAtMTI5IDYyIC0yOFE2MCAyIDMwIDE2QzkgMjQgMzcgNzUgLTcgNzlRLTQwIDc3IC0zNSA1MCIgZmlsbD0iI2ZmZWRjMCIgc3Ryb2tlPSIjMzAyOTMyIi8+PHBhdGggZD0iTS0yOSAtMTdDLTUxIC02MCA0MyAtNzkgMzggLTMyUTM3IC0xMiAxNSAtMTFRLTE2IC05IC03IDE5IiBmaWxsPSJub25lIiBzdHJva2U9IiMzMDI5MzIiLz48ZWxsaXBzZSBjeD0iLTkiIGN5PSI1NiIgcng9IjciIHJ5PSI3IiBmaWxsPSIjZmY3NjUwIiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMjQxIDEzOCkgcm90YXRlKC02KSBzY2FsZSgxKSI+PHJlY3QgeD0iLTkyIiB5PSItNjUiIHdpZHRoPSIxODQiIGhlaWdodD0iMTI1IiByeD0iMzUiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0zMiA1OGw1MCAzMiAtOSAtMzQiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDAgLTQpIHJvdGF0ZSgwKSBzY2FsZSgxKSI+PGVsbGlwc2UgY3g9Ii00MyIgY3k9IjEwIiByeD0iMTAiIHJ5PSI1IiBmaWxsPSIjZmY5YzllIiBzdHJva2U9Im5vbmUiLz48ZWxsaXBzZSBjeD0iNDMiIGN5PSIxMCIgcng9IjEwIiByeT0iNSIgZmlsbD0iI2ZmOWM5ZSIgc3Ryb2tlPSJub25lIi8+PGVsbGlwc2UgY3g9Ii0zMCIgY3k9Ii00IiByeD0iNSIgcnk9IjkiIGZpbGw9IiMzMDI5MzIiIHN0cm9rZT0ibm9uZSIvPjxlbGxpcHNlIGN4PSIzMCIgY3k9Ii00IiByeD0iNSIgcnk9IjkiIGZpbGw9IiMzMDI5MzIiIHN0cm9rZT0ibm9uZSIvPjxlbGxpcHNlIGN4PSIwIiBjeT0iOSIgcng9IjYiIHJ5PSI3IiBmaWxsPSIjZmY3NjUwIiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PC9nPjxwYXRoIGQ9Ik0zNTEgMTI2bDI4IC02TTM1MiAxNTFsMjIgN00zNDIgMTA0bDIyIC0xOCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMzAyOTMyIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNTk4IDc0KSByb3RhdGUoOCkgc2NhbGUoMSkiPjxwYXRoIGQ9Ik0wIC0yMVEyIC0zIDE4IDBRMyAzIDAgMjFRLTMgMyAtMTggMFEtMyAtMyAwIC0yMVoiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg5NiAxOTApIHJvdGF0ZSg4KSBzY2FsZSgxKSI+PHBhdGggZD0iTTAgLTIxUTIgLTMgMTggMFEzIDMgMCAyMVEtMyAzIC0xOCAwUS0zIC0zIDAgLTIxWiIgZmlsbD0iI2ZmZDE1NiIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjwvZz48L3N2Zz4=", "信任": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA3MjAgMzAwIj48cmVjdCB3aWR0aD0iNzIwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2ZmZWRlOCIvPjxnIHN0cm9rZT0iIzMwMjkzMiIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSI0LjciIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PHBhdGggZD0iTTEyMCAyNDBRNTUgMTkxIDEzOSAxMzhRMTE1IDUwIDI0NiA4MFEzMDAgLTUgMzg5IDU3UTUxNyA2IDUzMSA5NFE2NzkgNjIgNjEzIDE2NVE2OTQgMjQ0IDU1MSAyNDlaIiBmaWxsPSIjZmZjOWJlIiBzdHJva2U9Im5vbmUiLz48ZWxsaXBzZSBjeD0iMzUyIiBjeT0iMjQ5IiByeD0iMjEyIiByeT0iMTAiIGZpbGw9IiM1NDM5MWUyMCIgc3Ryb2tlPSJub25lIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMjM2IDE2Mykgcm90YXRlKC04KSBzY2FsZSgxKSI+PGVsbGlwc2UgY3g9Ii02MCIgY3k9Ii00NyIgcng9IjI3IiByeT0iMjciIGZpbGw9IiM5MTUzMzMiIHN0cm9rZT0iIzMwMjkzMiIvPjxlbGxpcHNlIGN4PSI2MCIgY3k9Ii00NyIgcng9IjI3IiByeT0iMjciIGZpbGw9IiM5MTUzMzMiIHN0cm9rZT0iIzMwMjkzMiIvPjxlbGxpcHNlIGN4PSIwIiBjeT0iMCIgcng9IjkwIiByeT0iNzkiIGZpbGw9IiNmZmVkYzAiIHN0cm9rZT0iIzMwMjkzMiIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDAgMSkgcm90YXRlKDApIHNjYWxlKDEpIj48ZWxsaXBzZSBjeD0iLTQzIiBjeT0iMTAiIHJ4PSIxMCIgcnk9IjUiIGZpbGw9IiNmZjljOWUiIHN0cm9rZT0ibm9uZSIvPjxlbGxpcHNlIGN4PSI0MyIgY3k9IjEwIiByeD0iMTAiIHJ5PSI1IiBmaWxsPSIjZmY5YzllIiBzdHJva2U9Im5vbmUiLz48cGF0aCBkPSJNLTM3IDBxNyAtMTQgMTQgME0yMyAwcTcgLTE0IDE0IDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0tMTAgNnExMCAxNiAyMCAwIiBmaWxsPSIjZmY3NjUwIiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDQ3OCAxNTkpIHJvdGF0ZSgxMCkgc2NhbGUoMSkiPjxwYXRoIGQ9Ik0tNzkgLTEzTC02OCAtOTdMLTIwIC02MlE1IC03MyAyMCAtNjJMNzAgLTk2TDgwIC0xOFExMTIgNzkgMCA3OVEtMTA2IDc5IC03OSAtMTNaIiBmaWxsPSIjZmZmZGYzIiBzdHJva2U9IiMzMDI5MzIiLz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgwIDApIHJvdGF0ZSgwKSBzY2FsZSgxKSI+PGVsbGlwc2UgY3g9Ii00MyIgY3k9IjEwIiByeD0iMTAiIHJ5PSI1IiBmaWxsPSIjZmY5YzllIiBzdHJva2U9Im5vbmUiLz48ZWxsaXBzZSBjeD0iNDMiIGN5PSIxMCIgcng9IjEwIiByeT0iNSIgZmlsbD0iI2ZmOWM5ZSIgc3Ryb2tlPSJub25lIi8+PGVsbGlwc2UgY3g9Ii0zMCIgY3k9Ii00IiByeD0iNSIgcnk9IjkiIGZpbGw9IiMzMDI5MzIiIHN0cm9rZT0ibm9uZSIvPjxwYXRoIGQ9Ik0yMSAtMTBsMTMgNiAtMTMgNSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMzAyOTMyIi8+PHBhdGggZD0iTS0xMCA2cTEwIDE2IDIwIDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjwvZz48cGF0aCBkPSJNLTU2IDEzbC0zNCA5TTU1IDE0bDMzIDYiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgzNjEgOTQpIHJvdGF0ZSgwKSBzY2FsZSgxLjMyKSI+PHBhdGggZD0iTTAgMjlDLTYwIC03IC0xNiAtNDEgMCAtMTZDMTggLTQxIDYwIC03IDAgMjlaIiBmaWxsPSIjZmY3NjUwIiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PGVsbGlwc2UgY3g9IjMzNCIgY3k9IjIxNCIgcng9IjM2IiByeT0iMjEiIGZpbGw9IiNmZmVkYzAiIHN0cm9rZT0iIzMwMjkzMiIvPjxlbGxpcHNlIGN4PSIzODciIGN5PSIyMTQiIHJ4PSIzNSIgcnk9IjIxIiBmaWxsPSIjZmZmZGYzIiBzdHJva2U9IiMzMDI5MzIiLz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxMDYgODYpIHJvdGF0ZSg4KSBzY2FsZSgxKSI+PHBhdGggZD0iTTAgLTIxUTIgLTMgMTggMFEzIDMgMCAyMVEtMyAzIC0xOCAwUS0zIC0zIDAgLTIxWiIgZmlsbD0iI2ZmZDE1NiIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDYwNCAxNzIpIHJvdGF0ZSg4KSBzY2FsZSgwLjkyKSI+PHBhdGggZD0iTTAgLTIxUTIgLTMgMTggMFEzIDMgMCAyMVEtMyAzIC0xOCAwUS0zIC0zIDAgLTIxWiIgZmlsbD0iI2ZmZDE1NiIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjwvZz48L3N2Zz4=", "协作": "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA3MjAgMzAwIj48cmVjdCB3aWR0aD0iNzIwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2VkZWJmZiIvPjxnIHN0cm9rZT0iIzMwMjkzMiIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSI0LjciIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCI+PHBhdGggZD0iTTEyMCAyNDBRNTUgMTkxIDEzOSAxMzhRMTE1IDUwIDI0NiA4MFEzMDAgLTUgMzg5IDU3UTUxNyA2IDUzMSA5NFE2NzkgNjIgNjEzIDE2NVE2OTQgMjQ0IDU1MSAyNDlaIiBmaWxsPSIjY2VjM2ZmIiBzdHJva2U9Im5vbmUiLz48ZWxsaXBzZSBjeD0iMzU4IiBjeT0iMjU3IiByeD0iMjI4IiByeT0iMTAiIGZpbGw9IiM1NDM5MWUyMCIgc3Ryb2tlPSJub25lIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNDg3IDE0NCkgcm90YXRlKC05KSBzY2FsZSgwLjkpIj48cGF0aCBkPSJNMCAtODBWLTExMyIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMzAyOTMyIi8+PGVsbGlwc2UgY3g9IjAiIGN5PSItMTE4IiByeD0iMTIiIHJ5PSIxMiIgZmlsbD0iI2ZmNzY1MCIgc3Ryb2tlPSIjMzAyOTMyIi8+PHJlY3QgeD0iLTkyIiB5PSItNjIiIHdpZHRoPSIxODQiIGhlaWdodD0iNDMiIHJ4PSIxNiIgZmlsbD0iIzYzY2JiMyIgc3Ryb2tlPSIjMzAyOTMyIi8+PHJlY3QgeD0iLTc4IiB5PSItOTMiIHdpZHRoPSIxNTYiIGhlaWdodD0iMTA5IiByeD0iNDEiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxyZWN0IHg9Ii02NSIgeT0iLTc4IiB3aWR0aD0iMTMwIiBoZWlnaHQ9Ijc0IiByeD0iMjkiIGZpbGw9IiMyNDQ1NGIiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik0tMzIgLTUwdjE2TTMyIC01MHYxNk0tNyAtMzVxNyAxMSAxNCAwIiBmaWxsPSJub25lIiBzdHJva2U9IiNmZmQxNTYiLz48cmVjdCB4PSItNDkiIHk9IjE2IiB3aWR0aD0iOTgiIGhlaWdodD0iNzUiIHJ4PSIyNyIgZmlsbD0iIzYzY2JiMyIgc3Ryb2tlPSIjMzAyOTMyIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCA1Mykgcm90YXRlKDApIHNjYWxlKDAuNTQpIj48cGF0aCBkPSJNMCAyOUMtNjAgLTcgLTE2IC00MSAwIC0xNkMxOCAtNDEgNjAgLTcgMCAyOVoiIGZpbGw9IiNmZjc2NTAiIHN0cm9rZT0iIzMwMjkzMiIvPjwvZz48cGF0aCBkPSJNLTQwIDg1bC00IDE0TTQwIDg1bDQgMTQiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjxyZWN0IHg9Ii02MyIgeT0iOTQiIHdpZHRoPSI0MCIgaGVpZ2h0PSIxNyIgcng9IjgiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxyZWN0IHg9IjIzIiB5PSI5NCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjE3IiByeD0iOCIgZmlsbD0iI2ZmZmRmMyIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDIyOCAxNTMpIHJvdGF0ZSgtOCkgc2NhbGUoMSkiPjxyZWN0IHg9Ii05NiIgeT0iLTk4IiB3aWR0aD0iMTkyIiBoZWlnaHQ9IjE5OCIgcng9IjE0IiBmaWxsPSIjZmZmZGYzIiBzdHJva2U9IiMzMDI5MzIiLz48cmVjdCB4PSItNDYiIHk9Ii0xMDgiIHdpZHRoPSI5MiIgaGVpZ2h0PSIzMCIgcng9IjEyIiBmaWxsPSIjZmZkMTU2IiBzdHJva2U9IiMzMDI5MzIiLz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtNzIgLTU2KSByb3RhdGUoMCkgc2NhbGUoMSkiPjxyZWN0IHg9IjAiIHk9IjAiIHdpZHRoPSIyNyIgaGVpZ2h0PSIyNyIgcng9IjYiIGZpbGw9IiM2M2NiYjMiIHN0cm9rZT0iIzMwMjkzMiIvPjxwYXRoIGQ9Ik03IDExbDYgNyAxOCAtMjBNNDcgMTNoNzYiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMwMjkzMiIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgtNzIgLTkpIHJvdGF0ZSgwKSBzY2FsZSgxKSI+PHJlY3QgeD0iMCIgeT0iMCIgd2lkdGg9IjI3IiBoZWlnaHQ9IjI3IiByeD0iNiIgZmlsbD0iIzYzY2JiMyIgc3Ryb2tlPSIjMzAyOTMyIi8+PHBhdGggZD0iTTcgMTFsNiA3IDE4IC0yME00NyAxM2g3NiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKC03MiAzOCkgcm90YXRlKDApIHNjYWxlKDEpIj48cmVjdCB4PSIwIiB5PSIwIiB3aWR0aD0iMjciIGhlaWdodD0iMjciIHJ4PSI2IiBmaWxsPSIjNjNjYmIzIiBzdHJva2U9IiMzMDI5MzIiLz48cGF0aCBkPSJNNyAxMWw2IDcgMTggLTIwTTQ3IDEzaDc2IiBmaWxsPSJub25lIiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PC9nPjxwYXRoIGQ9Ik00MjIgMTcwTDM3NCAxMjlNNTM0IDE2Mkw1NzAgMTM3IiBmaWxsPSJub25lIiBzdHJva2U9IiMzMDI5MzIiLz48ZWxsaXBzZSBjeD0iNTcyIiBjeT0iMTM2IiByeD0iMTMiIHJ5PSIxMyIgZmlsbD0iI2ZmZmRmMyIgc3Ryb2tlPSIjMzAyOTMyIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMzY0IDEyNCkgcm90YXRlKDM1KSBzY2FsZSgwLjc4KSI+PHBhdGggZD0iTS0xOCAtNjdIMThWNDhMMCA4MkwtMTggNDhaIiBmaWxsPSIjZmZkMTU2IiBzdHJva2U9IiMzMDI5MzIiLz48cmVjdCB4PSItMTgiIHk9Ii04NiIgd2lkdGg9IjM2IiBoZWlnaHQ9IjI3IiByeD0iNSIgZmlsbD0iI2ZmNzY1MCIgc3Ryb2tlPSIjMzAyOTMyIi8+PHBhdGggZD0iTS0xOCA0OGgzNiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMzAyOTMyIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDk4IDExOCkgcm90YXRlKDgpIHNjYWxlKDEpIj48cGF0aCBkPSJNMCAtMjFRMiAtMyAxOCAwUTMgMyAwIDIxUS0zIDMgLTE4IDBRLTMgLTMgMCAtMjFaIiBmaWxsPSIjZmZkMTU2IiBzdHJva2U9IiMzMDI5MzIiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNjEwIDc0KSByb3RhdGUoOCkgc2NhbGUoMC44OCkiPjxwYXRoIGQ9Ik0wIC0yMVEyIC0zIDE4IDBRMyAzIDAgMjFRLTMgMyAtMTggMFEtMyAtMyAwIC0yMVoiIGZpbGw9IiNmZmZkZjMiIHN0cm9rZT0iIzMwMjkzMiIvPjwvZz48L2c+PC9zdmc+"};
const handPics=(()=>{
 const white='#fffdfa',red='#ff7354',green='#60c9b7',gold='#ffda55',ink='#302833'
 const path=(d,f='none')=>'<path d="'+d+'" fill="'+f+'"/>'
 const dot=(x,y,r,f=white)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>'
 const box=(x,y,w,h,r,f=white)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'"/>'
 const at=(x,y,a,s,g)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')">'+g+'</g>'
 const face=path('M-25 -7v7M25 -7v7M-7 3q7 12 14 0')+'<path d="M-40 6h8M32 6h8" stroke="#ff8376"/>'
 const star=path('M0 -21Q3 -3 18 0Q3 3 0 21Q-3 3 -18 0Q-3 -3 0 -21Z',white)
 const scene=g=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 300"><rect width="720" height="300" fill="#fff2d8"/><path fill="#ffdf66" d="M129 195Q19 113 192 120Q147 6 332 81Q442 -22 469 93Q700 52 595 167Q703 255 486 235Q266 287 129 245Q67 235 129 195"/><ellipse cx="362" cy="262" rx="226" ry="10" fill="#ead9be"/><g stroke="#302833" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">'+at(87,90,9,1,star)+at(632,212,-8,.86,star)+g+'</g></svg>')
 const bot=path('M0 -46v-29')+dot(0,-80,10,red)+box(-85,-20,170,43,16,green)+box(-70,-52,140,106,34)+box(-57,-38,114,74,24,ink)+'<g stroke="#fff2aa">'+face+'</g>'
 const egg=path('M-70 0C-88 -43 -39 -54 -16 -47C19 -86 68 -51 65 -20C104 10 55 48 33 42C9 70 -65 59 -70 0Z',white)+dot(0,-3,35,gold)+at(0,-4,0,.65,face)
 const lens=at(42,39,-45,1,box(-12,0,24,103,12,red))+dot(0,0,79,green)+dot(0,0,65,'#e9faf6')
 const pan=box(71,-8,135,29,14,red)+path('M-106 0Q-92 71 0 69Q92 71 106 0Z',green)+box(-111,-10,222,20,10)+at(0,35,0,.9,face)
 const clock=box(-16,-101,32,24,5,red)+dot(0,0,80,green)+dot(0,0,66)+path('M0 -48V0L37 16')+dot(0,0,6,red)+path('M-49 0h6M0 46v6')
 const arm=path('M0 0l66 -65 56 47','none')+at(33,-32,46,1,box(-15,-45,30,90,13,white))+at(94,-41,-49,1,box(-14,-40,28,80,13,green))+dot(0,0,22,green)+dot(66,-65,20,red)+dot(122,-18,15,white)+path('M120 0l-20 17 10 19M127 0l18 17 -10 19')
 return {
 '封面':scene(at(209,142,-12,1,path('M-65 40V-31C-138 -45 -89 -125 -43 -98C-26 -151 54 -127 53 -91C112 -112 124 -41 70 -32V40Z',white)+box(-66,-22,136,88,39,'#ffdab0')+face+path('M-65 -23H70M-25 -45l-6 -22M20 -45l6 -22'))+at(507,120,12,1.16,bot)+at(344,156,8,.82,egg)+at(344,198,-4,.94,pan)+path('M339 72V48M310 81l-14 -17M367 80l15 -21')),
 '火候':scene(at(210,150,-13,1,clock)+at(460,138,12,1.22,egg)+at(430,187,-7,1,pan)+path('M407 59q-20 -11 0 -31M449 53q-18 -12 0 -31M292 66l19 -18M306 82l23 -5')),
 '示范':scene(at(138,145,0,1,arm)+'<g transform="translate(582 145) scale(-1 1)">'+arm+'</g>'+box(110,165,56,91,17,red)+box(554,165,56,91,17,red)+box(247,174,226,24,11)+box(283,154,154,99,28,green)+dot(360,122,15,red)+path('M272 156Q360 95 448 156Z',white)+at(360,205,0,1,face)+path('M360 76v-33M325 85l-20 -24M395 85l20 -24')),
 '光纹':scene(path('M180 226C70 139 161 55 242 69L236 111C174 108 161 163 231 217Z',green)+at(256,100,24,1,box(-16,-75,32,150,7,ink)+box(-33,-48,66,92,9)+box(-33,14,66,24,6,red))+box(171,222,166,33,12)+box(205,179,133,18,9,green)+dot(174,123,24,red)+path('M327 147l10 -6M352 133l12 -7')+at(483,142,-7,1,[104,85,66,47].map((r,i)=>dot(0,0,r,[white,green,red,gold][i])).join('')+at(0,0,0,.9,face)+path('M-71 -48l8 -10M-56 -66l12 -7'))),
 '线索':scene(at(205,147,-9,.9,bot)+path('M288 122l20 -9M291 152h23M290 179l22 9')+at(439,126,4,1.12,lens+at(0,0,-8,.65,egg))+at(581,60,0,1,star)),
 '话题':scene(at(253,138,-8,1,path('M-71 -71H67Q100 -71 100 -38V30Q100 60 65 60H-23L-59 94V60H-71Q-103 60 -103 27V-39Q-103 -71 -71 -71Z',white)+at(0,-3,0,1.5,face))+at(471,150,9,1,path('M-67 -74H69Q100 -74 100 -40V28Q100 60 68 60H54V92L20 60H-67Q-98 60 -98 28V-42Q-98 -74 -67 -74Z',green)+path('M0 32C-105 -30 -12 -66 0 -28C20 -66 97 -28 0 32Z',red)))
 }
})()

const handRefs=[
 ['斯坦福大学 · 跟着人学炒虾的 Mobile ALOHA','https://news.stanford.edu/stories/2024/04/meet-robot-that-can-saute-shrimp'],
 ['山西大学 · 机器人如何制备魔角石墨烯','https://news.sxu.edu.cn/jxky/4978139241ad43afae2e2cd87c937101.htm']
]
function mpChoice(parent,account,tacit=false){
 const opts=tacit?['厨师怎么知道该出锅了','修车师傅怎么一听就知道哪里出了问题','摄影师怎么预判按快门的时机','球员怎么提前看出对手要往哪边跑','编辑怎么读了两行就知道哪里不对劲']:['多听听客户或读者的心里话，弄清他们真正的难处','和同事商量，解决一件反复扯皮的事','学会用 AI，做出一个自己一直想做的工具','把省下来的时间用来核实信息、打磨作品','先留给自己和家人，找回被工作挤掉的时间']
 const key='tt.mp.choice.'+(tacit?'handfeel':'genius02')+'.v1.'+account
 const group=document.createElement('div')
 group.className='mpChoice';group.setAttribute('role','group');group.setAttribute('aria-label','今日话题，单选')
 group.innerHTML='<div class="caption">'+(tacit?'选一项最想看懂的本领':'选一项最想做的事')+' · 单选</div>'
 parent.append(group)
 const msg=document.createElement('div');msg.className='msg';msg.setAttribute('aria-live','polite')
 let value=''
 const buttons=opts.map((opt,i)=>{
  const b=document.createElement('button')
  b.type='button';b.textContent=opt;b.dataset.letter='ABCDE'[i]
  b.onclick=()=>{
   value=value===b.dataset.letter?'':b.dataset.letter
   try{if(value)localStorage.setItem(key,value);else localStorage.removeItem(key);draw(true)}
   catch{draw(false)}
  }
  group.append(b);return b
 })
 group.append(msg)
 function draw(persist){
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(value===b.dataset.letter)))
  msg.textContent=(value?'已选 '+value+' · 可改选，再点取消':'请选择一项')+(persist?' · 仅本机保存':' · 仅本次有效')
 }
 try{const last=localStorage.getItem(key);if(last&&/^[A-E]$/.test(last))value=last;draw(true)}catch{draw(false)}
}
function confirmPublish(title,live){
 return confirm('发布《'+title+'》？'+(live?'发布后，天天小看的订阅者可以阅读。不会同步至微信。':'仅发布在当前浏览器的离线体验中。'))
}
function publishButton(parent,slug,live){
 const b=btn(parent,'发布文章',async()=>{
  b.disabled=true
  try{
   const a=live?await get('/'+encodeURIComponent(slug)):localItems().find(x=>x.slug===slug)
   if(!a||!a.body.trim())return alert('请先在「继续制作」中填写正文。')
   if(!a.published){
    if(!confirmPublish(a.title,live))return
    if(live)await post('mp',{...a,published:true})
    else localStorage.setItem(key,JSON.stringify(localItems().map(x=>x.slug===slug?{...x,published:true}:x)))
   }
   go('')
  }catch(e){alert(e.message)}finally{b.disabled=false}
 },'go')
}
function story(p,a){
 if(a.slug==='voice'){
  p.classList.add('voiceWrap')
  return window.renderVoice(p,a)
 }
 p.replaceChildren()
 make(p,'h2',a.title||'文章标题')
 make(p,'small','原创　小看001　 天天小看　'+(a.updated||''))
 const tacit=a.slug==='handfeel', pics=tacit?handPics:geniusPics
 const illustrated=tacit||a.slug==='genius02'
 if(a.cover||illustrated)make(p,'img').src=a.cover||pics['封面']
 for(const line of a.body.split('\n')){
  if(!line.trim())continue
  const art=line.match(/^\[插画：(.+)\]$/)
  if(illustrated&&art&&Object.hasOwn(pics,art[1])){
   const im=make(p,'img');im.src=pics[art[1]];im.alt=art[1];continue
  }
  if(line==='---'){make(p,'hr');continue}
  let tag=line.startsWith('## ')?'h3':line.startsWith('> ')?'blockquote':'p'
  const node=make(p,tag)
  line.replace(/^(## |> )/,'').split(/(\*\*.+?\*\*)/g).forEach(s=>{
   if(s.startsWith('**')&&s.length>4)make(node,'strong',s.slice(2,-2))
   else node.append(s)
  })
 }
 if(illustrated){
  mpChoice(p,data.account?.id||'offline',tacit)
  const foot=make(p,'small','参考资料')
  for(const [label,url] of tacit?handRefs:[["PNAS · 被倾听的感受与 AI 身份标签", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10998586/"], ["哈佛商学院 · 758 名顾问参与的 AI 实验", "https://www.library.hbs.edu/working-knowledge/humans-vs-machines-untangling-the-tasks-ai-can-and-cant-handle"]]){
   const link=make(foot,'a',label+' ↗');link.href=url;link.target='_blank';link.rel='noopener';link.style.display='block'
  }
 }
}
function compose(root,item,live){
 const a={slug:'',title:'',summary:'',body:'',cover:'',...item}
 const top=box(root,'bar')
 btn(top,'← 小看专栏',()=>go(''))
 make(top,'h2',item?'编辑文章':'制作文章')
 let status=make(top,'small','', 'end')
 const grid=box(root,'mpGrid'),form=box(grid,'panel'),phone=box(grid,'panel phone')
 make(phone,'small','手机预览　·　天天小看')
 const preview=box(phone,'story')
 const field=(k,desc,limit,tag='input')=>{
  const e=make(form,tag);e.value=a[k];e.placeholder=desc;e.maxLength=limit;e.setAttribute('aria-label',desc)
  e.oninput=()=>{a[k]=e.value;dirty=true;renderPreview()};return e
 }
 const title=field('title','在这里输入标题',100);title.className='mpTitle'
 make(form,'small','作者　小看001　 ·　 天天小看')
 make(form,'label','摘要')
 const summary=field('summary','文章列表中显示的导语，最多 160 字',160)
 make(form,'label','封面')
 const tools=box(form,'bar tools'),upload=make(tools,'input');upload.type='file';upload.accept='image/png,image/jpeg,image/webp';upload.style.display='none'
 btn(tools,'上传图片',()=>upload.click())
 btn(tools,'移除封面',()=>{a.cover='';upload.value='';dirty=true;renderPreview()})
 upload.onchange=async()=>{
  if(!upload.files.length)return
  try{
   const img=await createImageBitmap(upload.files[0]),canvas=document.createElement('canvas')
   let scale=Math.min(1,1200/img.width,900/img.height)
   canvas.width=Math.max(1,img.width*scale);canvas.height=Math.max(1,img.height*scale)
   const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close()
   const url=canvas.toDataURL('image/jpeg',.8)
   if(url.length>1200000)throw Error()
   a.cover=url;dirty=true;renderPreview()
  }catch{alert('请换一张较小的图片。')}
 }
 const row=box(form,'bar tools')
 const body=field('body','从这里开始写正文。可以先选中文字，再点上方工具排版。',30000,'textarea')
 for(const [name,before,after] of [['小标题','## ',''],['加粗','**','**'],['引用','> ',''],['分隔线','\n---\n','']]){
  btn(row,name,()=>{
   const i=body.selectionStart,j=body.selectionEnd
   let start=after?i:body.value.lastIndexOf('\n',i-1)+1
   let selected=body.value.slice(start,j)
   if(!after&&name!=='分隔线')selected=selected.replace(/^(## |> )/,'')
   body.setRangeText(before+selected+after,start,j,'end');body.focus();body.oninput()
  })
 }
 if(a.slug==='voice')make(form,'small','保留插画标记和每行开头的提示词、对话、数据及表格符号，可维持原有排版。')
 const count=make(row,'small','','end')
 const actions=box(top,'bar tools')
 const seed=live&&!item?window.columnTopic:null
 if(seed)delete window.columnTopic
 function openWriter(){
  window.compose(seed?.url||null,seed||{},(heading,text)=>{
  if(!form.isConnected)return false
  if((body.value.trim()||(!seed&&(title.value.trim()||summary.value.trim())))&&!confirm('替换编辑器中的标题、摘要和正文？保存前不会修改原文。'))return false
  title.value=heading
  summary.value=text.split('\n').find(s=>s.trim()&&!s.startsWith('#'))?.slice(0,120)||''
  body.value=text
  Object.assign(a,{title:heading,summary:summary.value,body:text})
  dirty=true;renderPreview();return true
  })
 }
 if(live)btn(actions,'AI 制作文章',openWriter,'go')
 const renderPreview=()=>{story(preview,a);count.textContent=(body.value.replace(/^\s*(?:## |\[插画：).*$/gm,'').match(/\p{Script=Han}/gu)||[]).length+' 个汉字';status.textContent=dirty?'未保存':'编辑中'}
 renderPreview()
 if(seed){
  title.value=a.title=seed.title
  summary.value=a.summary=seed.notes.slice(0,160)
  dirty=true;renderPreview();openWriter()
 }
 async function save(pub){
  if(!a.title.trim()||(pub&&!a.body.trim()))return alert('请填写标题，发布前还需要填写正文。')
  if(!pub&&item?.published&&!confirm('撤回后读者将无法继续阅读，确认转为草稿？'))return
  if(pub&&!item?.published&&!confirmPublish(a.title,live))return
  const payload={...a,published:pub}
  actions.querySelectorAll('button').forEach(b=>b.disabled=true)
  form.inert=true
  try{
   if(live)await post('mp',payload)
   else{
    payload.slug||=crypto.randomUUID();payload.updated=new Date(Date.now()+28800000).toISOString().slice(0,19).replace('T',' ')
    localStorage.setItem(key,JSON.stringify([payload,...localItems().filter(x=>x.slug!==payload.slug)]))
   }
   dirty=false;go(pub?'':'drafts')
  }catch(e){alert(e.message)}finally{form.inert=false;actions.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
 btn(actions,'预览',()=>{const d=make(root,'dialog');d.style='width:min(440px,96%);padding:14px;max-height:90vh';btn(d,'关闭预览',()=>d.close());story(box(d,'story'),a);if(!item?.published)btn(d,'发布文章',()=>{d.close();save(true)},'go');d.onclose=()=>d.remove();d.showModal()})
 btn(actions,item?.published?'撤回为草稿':'保存草稿',()=>save(false))
 btn(actions,item?.published?'更新文章':'发布到小看专栏',()=>save(true),'go end')
 make(form,'small',live?'发布后仅本站订阅者可读，不会发送至微信。':'离线体验 · 文章仅保存在当前浏览器。')
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
return async function show(){
 const root=host(),hash=location.hash
 if(hash===route)return
 if(dirty&&!confirm('离开将放弃未保存的更改，确定离开？')){location.hash=route;return}
 dirty=false;route=hash;const tick=++seq
 if(!hash.startsWith('#wechat'))return
 const [,page,id]=hash.split('/'),live=!!data.dynamic,owner=live&&data.account.author==='小看001',allowed=!live||owner||data.account.subscribed
 root.replaceChildren()
 try{
  if(!live&&!window.voiceSeed){
   await new Promise((resolve,reject)=>{
    const s=document.createElement('script')
    s.src=data.online?'voice-seed.js':'../docs/voice-seed.js'
    s.onload=resolve;s.onerror=()=>reject(Error('首篇文章加载失败'));document.body.append(s)
   })
  }
  if(id==='voice'&&allowed&&!window.renderVoice){
   await (script||=new Promise((resolve,reject)=>{
    const s=document.createElement('script')
    s.src=live?'/article.js':data.online?'article.js':'../docs/article.js'
    s.onload=resolve;s.onerror=()=>{script=null;reject(Error('文章配图加载失败'))};document.body.append(s)
   }))
  }
  if(tick!==seq)return
  if(page==='read'&&allowed&&id){
   btn(root,'← 返回小看专栏',()=>go(''))
    const a=live?await get('/'+encodeURIComponent(id)):window.publicColumns().find(x=>x.slug===id)
    if(tick!==seq)return
    if(owner&&!a.published){
     const head=box(root,'bar tools')
     make(head,'small','草稿预览 · 仅作者可见')
     btn(head,'继续制作',()=>go('edit/'+a.slug),'end')
     publishButton(head,a.slug,live)
    }
    const article=box(root,'story')
    story(article,a)
    if(a.published)btn(article,'分享文章',()=>shareArticle(a.slug,live))
    if(owner&&!a.published){
     const bottom=box(article,'bar tools')
     btn(bottom,'返回草稿箱',()=>go('drafts'))
     publishButton(bottom,a.slug,live)
    }
   return
  }
  if(owner&&page==='edit'){
   const a=id?(live?await get('/'+encodeURIComponent(id)):window.publicColumns().find(x=>x.slug===id)):null
   if(tick===seq)compose(root,a,live)
   return
  }
  const line=box(root,'bar');make(line,'h2','小看专栏');make(line,'small','天天小看原创长文','end')
  const card=box(root,'panel bar')
  make(card,'span','🧑‍🎨','face')
  const bio=box(card,'');make(bio,'b','小看001 · 作者');make(bio,'small',owner?'我的文章':!live?'AI 日常手记':allowed?'已订阅 · AI 日常手记':'订阅后阅读完整文章')
  if(owner)btn(card,live?'＋ 制作文章 · AI':'＋ 制作文章',()=>go('edit'),'go end')
  else if(live)btn(card,allowed?'取消订阅':'订阅作者',async e=>{
   e.target.disabled=true
   try{await post('subscribe',{follow:!allowed});location.reload()}catch(err){alert(err.message);e.target.disabled=false}
  },'go end')
  const all=live?(await get()).items:localItems()
  if(tick!==seq)return
  const draft=owner&&page==='drafts',tabs=box(root,'bar')
  const pub=all.filter(x=>x.published), drafts=all.filter(x=>!x.published)
  btn(tabs,'已发布 · '+pub.length,()=>go(''),draft?'':'active')
  if(owner)btn(tabs,'草稿箱 · '+drafts.length,()=>go('drafts'),draft?'active':'')
  const q=make(tabs,'input','','end');q.placeholder='搜索标题或摘要';q.type='search'
  const list=box(root,'')
  function draw(){
   list.replaceChildren()
   for(const a of draft?drafts:pub){
    if(!(a.title+a.summary).toLowerCase().includes(q.value.trim().toLowerCase()))continue
    const row=box(list,'panel mpCard'),pic=make(row,'img')
    pic.alt='文章封面';pic.src=a.cover||(a.slug==='handfeel'&&handPics['封面'])||(a.slug==='genius02'&&geniusPics['封面'])||(live?'/mic.svg':data.online?'mic.svg':'../docs/mic.svg')
    const info=box(row,'');make(info,'small','小看001　 /　'+(draft?'草稿':'AI 日常手记')+(a.updated?'　·　'+a.updated:''))
    const title=make(info,'h3')
    if(allowed){const link=make(title,'a',a.title);link.href='#wechat/read/'+a.slug;pic.style.cursor='pointer';pic.onclick=()=>link.click()}
    else title.textContent=a.title
    if(a.summary)make(info,'p',a.summary)
    const actions=box(info,'bar')
    if(allowed)btn(actions,draft?'预览草稿':'开始阅读　→',()=>go('read/'+a.slug),draft?'':'go')
    else btn(actions,'订阅后阅读',()=>card.querySelector('button').click(),'go')
    if(!draft&&allowed)btn(actions,'分享文章',()=>shareArticle(a.slug,live))
    if(draft)publishButton(actions,a.slug,live)
    if(owner)btn(actions,draft?'继续制作':'编辑文章',()=>go('edit/'+a.slug))
   }
   if(!list.children.length)make(list,'p',q.value?'未找到相关文章':!draft?'暂无已发布文章':'还没有草稿，点击「制作文章」开始写作。','panel')
  }
  q.oninput=draw;draw()
 }catch(e){if(tick===seq){make(root,'p',e.message);btn(root,'返回列表',()=>{route='';go('');show()})}}
}
})()