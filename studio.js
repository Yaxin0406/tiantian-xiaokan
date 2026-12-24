(()=>{
const me=data.account, prefs=me.prefs, root=document.documentElement;
const css=add(document.head,"style",`
body{background:var(--paper,#f8f9f6)}
#list,header,.authorBox,#list article:hover,dialog{background:var(--surface,white)}
#list article a{font-size:var(--reading,17px);font-family:var(--family,inherit)}
#list article small button:not(.readToggle){background:transparent;color:#17695e;padding:1px 4px}
dialog.studio{max-height:90vh;width:min(880px,95vw);padding:clamp(16px,3vw,32px);border:0}
.studio .row,.postItem{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.studio input,.studio textarea,.studio select{box-sizing:border-box;width:100%;margin:5px 0 12px;padding:10px;border:1px solid #d2dfd9;border-radius:10px;font:inherit;color:inherit;background:white}
.studio textarea{resize:vertical}.studio label{font-weight:600;display:block}
.studio button,.postItem button{padding:7px 12px}.primary{background:#14695c;color:white}
.studio .row>label{flex:1;min-width:120px}
html:has(dialog.composer[open]){overflow:hidden}
dialog.studio.composer{width:min(1190px,96vw);height:min(850px,94dvh);max-height:94dvh;padding:0;overflow:hidden}
.composer[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto}
.composer>.line,.composer>.actions{padding:14px 22px;border-bottom:1px solid var(--line)}
.composer>.actions{justify-content:flex-end;border-top:1px solid var(--line);border-bottom:none}
.workspace{display:grid;grid-template-columns:minmax(300px,39%) minmax(0,1fr);min-height:0}
.picker,.editor{padding:18px 22px;min-height:0;min-width:0;overscroll-behavior:contain}
.picker{display:grid;grid-template-rows:auto auto minmax(0,1fr) auto;border-right:1px solid var(--line);background:#17695e05}
.picker>.line{flex-wrap:nowrap;gap:4px}
.picker>.line button{font-size:13px;padding:5px 9px}
.picker .options{overflow:auto;overscroll-behavior:contain;padding-right:4px;scrollbar-width:thin}
.picker .options label{display:flex;align-items:flex-start;gap:10px;padding:10px;border:1px solid transparent;border-bottom-color:var(--line);font-size:14px;font-weight:500;cursor:pointer;overflow-wrap:anywhere}
.picker .options label:hover{background:#17695e0b}
.picker .options label:has(:checked){background:#e1f3ed;border-color:#90c8b9;border-radius:10px}
.picker .options input{flex:none;width:16px;height:16px;margin:3px 0;accent-color:#17695e}
.picker .options small{display:block;color:var(--teal);margin-bottom:3px}
.picker .pager{padding-top:10px}
.editor{overflow:auto;display:flex;flex-direction:column;gap:10px}
.editor>*{flex-shrink:0}
.editor textarea,.editor input,.editor select{margin:0}
.editor textarea{resize:none}
.editor textarea:last-child{flex:1 0 130px;line-height:1.8}
.editor .row small{flex:1;min-width:140px;line-height:1.5}
.editor .row input{flex:1;min-width:130px}
.editor .row select{width:auto}
.editor .mini{padding:9px 14px;overflow-wrap:anywhere}
.editor output:empty,.composer .mobileSwitch{display:none}
@media(max-width:740px){
 .workspace{grid-template-columns:100%;grid-template-rows:minmax(0,1fr)}
 .composer .mobileSwitch{display:flex;margin-left:auto}
 .composer:not(.editing) .editor,.composer.editing .picker{display:none}
 .composer>.line,.composer>.actions,.picker,.editor{padding:10px}
 .composer>.line,.composer>.actions{gap:5px}
 .composer h2{font-size:16px}
 .composer>.actions button,.composer>.line button{padding:7px;font-size:12px}
 .composer>.actions{justify-content:center}
}
.voiceRead{text-decoration:none}
dialog.studio.voiceEditor{width:min(980px,96vw);padding:20px}
.voiceTabs{display:flex;gap:6px;overflow:auto;margin:12px 0}
.voiceTabs button{white-space:nowrap}
.voiceGrid{display:grid;grid-template-columns:1fr 46%;gap:20px;height:min(55vh,580px);margin-bottom:16px}
.voiceFields{overflow:auto;padding-right:10px}
.voiceGrid iframe{border:none;width:100%;height:100%;border-radius:12px}
.voiceEditor .row{justify-content:flex-end}
@media(max-width:650px){.voiceGrid{display:flex;flex-direction:column;height:auto}.voiceFields{max-height:36vh}.voiceGrid iframe{height:35vh}}
.galleryTools,.galleryShare{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:16px 0}
.galleryTools input{margin-left:auto;width:min(100%,290px);cursor:text}
.galleryShare{justify-content:flex-end;margin:8px 0 20px}
.galleryShare button{font-size:13px;padding:6px 14px;color:var(--teal)}
.galleryEntry .work,.galleryEntry .postItem{margin-bottom:0}
@media(max-width:650px){.galleryTools input{width:100%}}
.studio output{display:block;margin-top:8px;color:#935416}
.postItem{padding:20px;margin:14px 0;background:var(--surface,white);border:1px solid var(--line);border-radius:16px}
.postItem a{flex:1;min-width:160px;overflow-wrap:anywhere;font-size:18px;color:#17695e;text-decoration:none;font-weight:bold}
.postItem small{display:block;font-weight:400}
.mini{background:linear-gradient(145deg,#fff5df,#ffc191);padding:14px;border-radius:12px;font-weight:bold}
.青山{background:linear-gradient(140deg,#e6f9ee,#93cabb)}.夜读{background:linear-gradient(130deg,#17343d,#426480);color:white}
@media(max-width:850px){.postItem{padding:12px}.studio button{font-size:14px}}
`);
function block(parent,cls){
 const el=add(parent,"div","");el.className=cls;return el
}
function modal(title){
 const d=add(document.body,"dialog","");d.className="studio";
 const line=block(d,"line");add(line,"h2",title);
 add(line,"button","关闭 ×").onclick=()=>d.close();
 d.onclose=()=>d.remove();d.showModal();return d
}
function choose(parent,label,values,initial){
 const s=add(add(parent,"label",label),"select","");
 for(const v of values)s.add(new Option(v||"所有来源",v));
 if(values.includes(initial))s.value=initial;
 return s
}
window.shareWork=share;
function share(path){
 const d=modal("分享链接"),i=add(d,"input","");
 i.readOnly=true;i.value=new URL(path,location.origin).href;
 add(d,"small","仅限这台电脑打开，读者需登录并订阅小看001。");
 const copy=add(d,"button","复制链接");
 copy.onclick=async()=>{i.select();try{await navigator.clipboard.writeText(i.value);copy.textContent="已复制"}catch{copy.textContent="请按 Ctrl+C"}}
}
if(me.id){
 const menu=document.querySelector(".identity div");
 const settings=add(menu,"button","阅读设置");menu.insertBefore(settings,menu.lastElementChild.previousElementSibling);
 settings.onclick=()=>{
  menu.parentNode.open=false;
  const d=modal("阅读设置");
  const row=block(d,"row");
  const fields={}, opt=(parent,key,label,values)=>fields[key]=choose(parent,label,values,prefs[key]);
  opt(row,"theme","页面配色",["明亮","护眼","清新"]);
  opt(row,"font","资讯字体",["默认","宋体","楷体"]);
  opt(row,"size","标题字号",["标准","大字","特大"]);
  const next=block(d,"row");
  opt(next,"area","默认地区",["全部","国内","海外"]);
  opt(next,"source","偏好来源",["",...Object.keys(data.status)]);
  opt(next,"unread","阅读习惯",["全部","未读"]);
  opt(next,"count","每页条数",Array.from($("size").options,o=>o.value));
  const save=add(d,"button","保存并应用");save.className="primary";
  save.onclick=async()=>{
   try{
    if(fields.source.value&&fields.area.value!=="全部"&&data.rows.some(r=>r.source===fields.source.value&&r.area!==fields.area.value))return alert("来源和地区不匹配，请调整其中一项");
    await post("preferences",Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value])));location.reload()
   }catch(e){alert(e.message)}
  }
 };
 const colors={"明亮":["#f6f8fb","#fff"],"护眼":["#efe6ce","#fff9e9"],"清新":["#e0f2eb","#f6fffb"]}[prefs.theme];
 if(colors){root.style.setProperty("--paper",colors[0]);root.style.setProperty("--surface",colors[1])}
 if(prefs.font&&prefs.font!=="默认")root.style.setProperty("--family",prefs.font==="宋体"?"SimSun,serif":"KaiTi,serif");
 root.style.setProperty("--reading",({"大字":"20px","特大":"23px"})[prefs.size]||"17px");
 if(prefs.count)$("size").value=prefs.count;
 function defaults(){
  if(location.hash==="#saved"||location.hash==="#works")return;
  if(prefs.area)Array.from($("areas").children).find(b=>b.textContent===prefs.area)?.click();
  if(prefs.source)$("source").value=prefs.source;
  if(prefs.unread==="未读")$("reading").value="no";
  restart()
 }
 defaults();window.addEventListener("hashchange",defaults);
}
const box=document.querySelector(".authorBox");
if(me.author){
 const make=add(box,"button","＋ 制作图文 · AI");
 make.onclick=()=>compose();
}
const collection=document.createElement("div");box.after(collection);
const controls=block(collection,"galleryTools"), original=document.querySelector("#gallery .work");
let draftMode=!!me.author && sessionStorage.getItem("galleryDrafts")==="1";sessionStorage.removeItem("galleryDrafts");
const entries=[];
const pubTab=add(controls,"button","已发布 · "+(Number(!!original)+me.posts.filter(p=>p.published).length));
const draftTab=me.author?add(controls,"button","草稿箱 · "+(Number(!!me.voiceDraft)+me.posts.filter(p=>!p.published).length)):null;
const search=add(controls,"input","");search.type="search";search.placeholder="搜索图鉴标题或配色";
search.setAttribute("aria-label",search.placeholder);
const empty=add(collection,"p","");
function filterGallery(){
 pubTab.classList.toggle("active",!draftMode);
 draftTab?.classList.toggle("active",draftMode);
 const q=search.value.trim().toLowerCase();
 for(const item of entries)item.node.hidden=item.draft!==draftMode||!item.text.toLowerCase().includes(q);
 empty.hidden=entries.some(item=>!item.node.hidden);
 empty.textContent=q?"未找到匹配的图鉴":draftMode?"还没有草稿，点击「制作图文」开始。":me.author?"暂无已发布图鉴":"订阅后查看图鉴。";
}
pubTab.onclick=()=>{draftMode=false;filterGallery()};
if(draftTab)draftTab.onclick=()=>{draftMode=true;filterGallery()};
search.oninput=filterGallery;
function shareBelow(node,path){
 const bar=block(node,"galleryShare");
 add(bar,"button","分享图鉴").onclick=()=>share(path);
}
for(const p of me.posts){
 const node=block(collection,"galleryEntry");
 entries.push({node,draft:!p.published,text:p.title+" "+p.style});
 const wrap=block(node,"postItem"),path="/works/p/"+p.slug;
 add(wrap,"div",p.style).className="mini "+p.style;
 const a=add(wrap,"a",p.title);a.href=path;
 add(a,"small",(p.published?"已发布":"草稿")+" · 小看001 · "+p.updated);
 if(me.author)add(wrap,"button","编辑").onclick=async()=>{
  const r=await fetch("/api/draft/"+p.slug);if(!r.ok)return alert("请重新登录");
  compose(null,await r.json())
 };
 if(p.published)shareBelow(node,path);
}
if(original){
 const node=block(collection,"galleryEntry");node.append(original);
 entries.push({node,draft:false,text:original.textContent+" 语音输入"});
 if(me.author){
  const info=original.querySelector("div"),read=info.querySelector("b");
  const card=block(node,"work");
  card.append(...original.childNodes);
  original.className="voiceRead";original.append(read);
  const row=block(info,"galleryTools");row.append(original);
  add(row,"button","编辑图鉴").onclick=editVoice;
  if(me.voiceDraft){
   const draft=block(collection,"postItem");
   entries.push({node:draft,draft:true,text:me.voiceDraft});
   add(draft,"strong",me.voiceDraft);
   add(draft,"small","首发图鉴 · 未发布的修改");
   add(draft,"button","继续编辑").onclick=editVoice;
  }
 }
 shareBelow(node,original.href);
}
filterGallery();
async function editVoice(){
 const d=modal("编辑图鉴");
 d.classList.add("voiceEditor");
 const status=add(d,"output","正在加载八张卡片…");
 try{
  const res=await fetch("/api/voice-edit",{cache:"no-store"});
  if(!res.ok)throw Error("无法加载，请检查作者登录状态。");
  const {content,preview,draft}=await res.json();
  if(!d.open)return;
  status.textContent=draft?"已载入上次保存的草稿。":"保存草稿不会改变已发布版本。";
  const tabs=block(d,"voiceTabs"),grid=block(d,"voiceGrid");
  const fields=block(grid,"voiceFields"),frame=add(grid,"iframe","");
  frame.title="卡片实时预览";
  let page=0,dirty=false;
  function view(){
   const doc=frame.contentDocument;
   const cards=doc.querySelectorAll("article");
   if(!cards.length)return;
   cards.forEach((card,i)=>card.hidden=i!==page);
   cards[page].querySelectorAll("[data-field]").forEach(el=>{
    const value=content.pages[page][el.dataset.field];
    if(el.textContent!==value)el.textContent=value;
   });
  }
  frame.onload=view;frame.srcdoc=preview;
  function field(label,value,max,update){
   const wrap=add(fields,"label",label);
   const input=add(wrap,value.length>30||max===200?"textarea":"input","");
   input.value=value;input.maxLength=max;
   if(input.tagName==="TEXTAREA")input.rows=3;
   input.oninput=()=>{update(input.value);dirty=true;view();status.textContent="有未保存的修改"};
  }
  function select(i){
   page=i;fields.replaceChildren();
   [...tabs.children].forEach((b,j)=>b.classList.toggle("active",j===i));
   content.pages[i].forEach((value,j)=>{
    field(j===0?"目录名称":j===1?(i?"卡片标题":"图鉴标题"):"文案 "+(j-1),value,j===0?40:j===1?80:600,v=>content.pages[i][j]=v);
    if(i===0&&j===1)field("图鉴简介",content.summary,200,v=>content.summary=v);
   });
   fields.scrollTop=0;frame.contentWindow.scrollTo(0,0);view();
  }
  content.pages.forEach((_,i)=>add(tabs,"button",i?"第 "+(i+1)+" 页":"封面").onclick=()=>select(i));
  select(0);
  function close(){if(!dirty||confirm("放弃未保存的修改？"))d.close()}
  d.oncancel=e=>{e.preventDefault();close()};
  d.querySelector("button").onclick=close;
  const actions=block(d,"row");
  for(const slot of ["draft","live"]){
   const button=add(actions,"button",slot==="live"?"更新已发布图鉴":"保存草稿");
   if(slot==="live")button.className="primary";
   button.onclick=async()=>{
    if(slot==="live"&&!confirm("更新原图鉴？分享链接和评论将保留。"))return;
    try{
     d.inert=true;
     await post("voice-edit",{...content,slot});
     dirty=false;
     if(slot==="draft")sessionStorage.setItem("galleryDrafts","1");
     location.reload();
    }catch(e){d.inert=false;status.textContent=e.message}
   }
  }
 }catch(e){status.textContent=e.message}
}
window.compose=function(url,p={},onColumn=null){
 if(!me.author)return;
 const d=modal(onColumn?"AI 制作专栏":"图文工作台");
 const selected=new Set(p.links?JSON.parse(p.links):url?[url]:[]);
 d.classList.add("composer");
 const workspace=block(d,"workspace"),picker=block(workspace,"picker"),editor=block(workspace,"editor");
 const mobile=add(d.firstElementChild,"button","");mobile.className="mobileSwitch";
 d.firstElementChild.querySelector("button").before(mobile);
 const editMode=on=>{d.classList.toggle("editing",on);mobile.textContent=on?"← 选资讯":"写稿 →"};
 mobile.onclick=()=>editMode(!d.classList.contains("editing"));editMode(Boolean(url||p.slug));
 const top=block(picker,"line"),count=add(top,"strong",""),filter=add(top,"button","只看已选");
 const query=add(picker,"input","");query.type="search";query.placeholder="搜索标题或来源";
 const opts=block(picker,"options"),pager=block(picker,"line pager");
 const prev=add(pager,"button","上一页"),info=add(pager,"small",""),next=add(pager,"button","下一页");
 let pageIndex=0,pickedOnly=false;
 const limit=8;
 const updateCount=()=>count.textContent="选取资讯 · "+selected.size+" / 5";
 const refresh=()=>{
  opts.replaceChildren();updateCount();
  const q=query.value.trim().toLowerCase();
  const matches=data.rows.filter(r=>(!pickedOnly||selected.has(r.url))&&(r.title+r.source).toLowerCase().includes(q));
  const pages=Math.max(1,Math.ceil(matches.length/limit));
  pageIndex=Math.max(0,Math.min(pageIndex,pages-1));
  prev.disabled=pageIndex===0;next.disabled=pageIndex===pages-1;
  info.textContent=(pageIndex+1)+" / "+pages+" 页 · "+matches.length+" 条";
  for(const r of matches.slice(pageIndex*limit,(pageIndex+1)*limit)){
   const label=add(opts,"label",""),check=add(label,"input","");check.type="checkbox";check.checked=selected.has(r.url);
   const caption=add(label,"span","");
   add(caption,"small",r.source+" · "+r.date);caption.append(r.title);
   check.onchange=()=>{
    if(check.checked&&selected.size===5){check.checked=false;return alert("最多选 5 条")}
    if(check.checked)selected.add(r.url);else selected.delete(r.url);
    updateCount();if(pickedOnly)refresh()
   };
  }
  if(!matches.length)add(opts,"small",pickedOnly&&!selected.size?"尚未选择资讯":"没有匹配的资讯");
  opts.scrollTop=0
 };
 prev.onclick=()=>{pageIndex--;refresh()};next.onclick=()=>{pageIndex++;refresh()};
 query.oninput=()=>{pageIndex=0;refresh()};
 filter.onclick=()=>{pickedOnly=!pickedOnly;filter.textContent=pickedOnly?"全部资讯":"只看已选";query.value="";query.oninput()};
 if(selected.size)filter.click();else refresh();
 add(editor,"strong",onColumn?"从资讯生成专栏初稿":"撰写图文");
 const notes=add(editor,"textarea","");notes.value=p.notes||"";notes.placeholder="编辑备注（可选，最多 600 字）";notes.maxLength=600;
 const tools=block(editor,"row"),gen=add(tools,"button",onColumn?"读原文生成文章":"读原文生成图文"),outline=add(tools,"button","素材提纲");
 gen.className="primary";add(tools,"small",onColumn?"选取 1–5 篇资讯，生成后核对事实与出处。":"每篇按正文生成 1–3 页，另加封面。长文会抽取代表段落。");
 const status=add(editor,"output","");
 const heading=block(editor,"row");
 const title=add(heading,"input","");title.maxLength=100;title.placeholder="图文标题";title.value=p.title||"";
 const style=add(heading,"select","");style.setAttribute("aria-label","封面配色");
 for(const v of ["暖阳","青山","夜读"])style.add(new Option("配色 · "+v,v));
 if(p.style)style.value=p.style;
 const cover=add(editor,"div","");
 const preview=()=>{cover.className="mini "+style.value;cover.textContent="小看001　/　"+(title.value||"封面标题预览")};
 title.oninput=style.onchange=preview;preview();
 const body=add(editor,"textarea","");body.rows=6;body.maxLength=12000;body.value=p.body||"";body.placeholder="点击「读原文生成图文」，也可用 ## 小标题 分页撰写";
 if(onColumn){
  style.hidden=cover.hidden=outline.hidden=true;title.placeholder="文章标题";
  body.placeholder="选好资讯后，点击「读原文生成文章」。";body.rows=12;
 }
 function showPreview(){
  if(!title.value.trim()||!body.value.trim())return alert("请先填写标题和正文");
  const view=modal("图文预览");view.style.width="min(1090px,96vw)";
  drawCards(block(view,"slides"),title.value,body.value,style.value,Array.from(selected))
 }
 gen.onclick=outline.onclick=async e=>{
  if(!selected.size)return alert("请先选择资讯");
  if(body.value.trim()&&!confirm("替换当前编辑框内的正文？"))return;
  const rows=data.rows.filter(r=>selected.has(r.url));
  if(e.currentTarget===outline){body.value=rows.map(r=>r.source+"｜"+r.title).join("\n\n");return}
  gen.disabled=outline.disabled=body.disabled=true;picker.inert=true;
  const links=[...selected];status.textContent="正在读取 "+links.length+(onColumn?" 篇原文，本机模型正在写稿…":" 篇原文，本机模型将逐篇分配页数…");
  try{
   const result=await post("generate",{links,notes:notes.value,column:!!onColumn});
   if(!d.open)return;
   body.value=result.body;if(!title.value.trim())title.value=result.title;
   if(onColumn){status.textContent="初稿已生成，请核对后带入编辑器。";return}
   preview();status.textContent="已读 "+links.length+" 篇 · 含封面共 "+(1+(body.value.match(/^## /gm)||[]).length)+" 页。## 为页标题，｜后为来源序号，请对照原文校对。";
   showPreview()
  }
  catch(err){status.textContent=err.message}
  finally{gen.disabled=outline.disabled=body.disabled=false;picker.inert=false}
 };
 const actions=block(d,"row actions");
 if(onColumn){
  add(actions,"button","带入专栏编辑器").onclick=()=>{
   if(gen.disabled||!title.value.trim()||!body.value.trim())return alert("请先生成或填写标题和正文");
   if(onColumn(title.value.trim(),body.value.trim()))d.close()
  };
  return;
 }
 add(actions,"button","预览与下载").onclick=showPreview;
 for(const publish of [false,true]){
  const b=add(actions,"button",publish?"发布到小看图鉴":p.published?"撤回到草稿":"保存草稿");if(publish)b.className="primary";
  b.onclick=async()=>{
   if(!selected.size||!title.value.trim()||!body.value.trim()||gen.disabled)return alert("请选择资讯并完成标题及正文");
   if(publish&&!confirm("已核对内容，发布给本机订阅读者？"))return;
   b.disabled=true;
   try{
    const result=await post("compose",{slug:p.slug||"",published:publish,title:title.value,body:body.value,style:style.value,links:[...selected]});
    if(!publish){location.hash="works";sessionStorage.setItem("galleryDrafts","1");location.reload();return}
    location.href="/works/p/"+result.slug
   }catch(e){alert(e.message);b.disabled=false}
  }
 }
}
})();
