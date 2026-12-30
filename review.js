(()=>{
const css=document.createElement("style")
css.textContent=`
#review{width:min(1190px,97vw);height:min(860px,96dvh);max-width:98vw;max-height:97dvh;box-sizing:border-box;padding:0;background:#f5f9f6;color:var(--ink);overflow:hidden}
#review[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto}
#review .rbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#review .rhead,#review .rfoot{padding:13px 18px;background:white}
#review .rhead{background:linear-gradient(105deg,#fff2d5,#e4f2e9)}
#review .rhead b{font-size:18px;margin-right:auto}
#review button,#review select{background:white;border:1px solid #d7e5dd;border-radius:10px;padding:8px 12px;color:var(--teal);font:inherit;white-space:normal;cursor:pointer;min-width:0;max-width:100%}
#review button:hover{border-color:var(--teal)}
#review button.rgo{background:var(--teal);color:white}
#review button:disabled{opacity:.52;cursor:default}
#review [hidden]{display:none!important}
#review .rgrid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:14px;padding:14px;min-height:0}
#review .rpane{padding:18px;background:#fff;border:1px solid var(--line);border-radius:16px;overflow:auto;min-width:0;overflow-wrap:anywhere;scrollbar-width:thin}
#review .rleft{display:flex;flex-direction:column;gap:10px}
#review input,#review textarea{font:inherit;line-height:1.8;box-sizing:border-box;color:var(--ink);padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:#fff;width:100%;min-width:0}
#review .rtitle{font-weight:700;font-size:18px}
#review textarea{flex:1;resize:none;min-height:145px;font-size:16px}
#review textarea::selection{background:#ffda87;color:#382b15}
#review small{display:block;color:var(--muted);font-size:13px;line-height:1.65}
#review .rtiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(175px,100%),1fr));gap:8px;margin:12px 0}
#review .rtile,#review .rnote{background:#f2f7f4;border:1px solid transparent;padding:12px;border-radius:12px;text-align:left;color:var(--ink)}
#review button.rtile{display:block}
#review .rtile b{display:block;font-size:19px;color:var(--teal)}
#review .rtile[aria-pressed=true]{border-color:#348876;background:#e6f3ec}
#review .rnote{margin:10px 0}
#review .rnote.risk{background:#fff3e8;color:#8b411b}
#review .rnote blockquote{background:transparent;border-left:3px solid #a4c8b8;margin:8px 0;padding:0 10px;white-space:pre-wrap}
#review .rnote button{padding:5px 9px;font-size:13px;margin-top:7px}
#review .rtotal{font-size:23px;color:var(--teal);margin:8px 0}
#review .rfoot{border-top:1px solid var(--line)}
#review [role=status]{flex:1;min-width:150px;color:var(--teal);font-weight:600;max-height:4.5em;overflow:auto}
#review summary{cursor:pointer;color:var(--teal);margin:8px 0}
#review .rrefs{overflow:auto;max-height:148px}
#review .rrefs label{display:flex;align-items:baseline;gap:8px;padding:6px 0;cursor:pointer}
#review .rrefs input{width:auto}
#review .rswitch{display:none}
#review .rfinal{white-space:pre-wrap;line-height:1.9;font-size:16px}
@media(max-width:820px){
 #review .rhead,#review .rfoot,#review .rpane{padding:10px}
 #review .rgrid{display:grid;grid-template-columns:100%;padding:7px}
 #review .rswitch{display:block}
 #review .rgrid[data-side=article] .rright,#review .rgrid[data-side=result] .rleft{display:none}
 #review [role=status]{flex-basis:100%;font-size:13px}
 #review button{font-size:13px;padding:7px}
 #review .rhead b{font-size:15px}
 #review .rtiles{grid-template-columns:repeat(2,minmax(0,1fr))}
 #review .rtile{padding:9px}
}
`
document.head.append(css)
window.openReview=(a,apply)=>{
 const el=(p,tag,text='',c='')=>{
  const n=document.createElement(tag);n.textContent=text;n.className=c;p.append(n);return n
 }
 const box=(p,c='rbar')=>el(p,'div','',c)
 const button=(p,t,fn,c='')=>{const n=el(p,'button',t,c);n.onclick=fn;return n}
 const field=(p,label,value,limit,tag='input')=>{
  const n=el(p,tag);n.placeholder=label;n.setAttribute('aria-label',label);n.value=value;n.maxLength=limit;return n
 }
 const d=el(document.body,'dialog');d.id='review';d.setAttribute('aria-label','智能审稿')
 const head=box(d,'rhead rbar'),brand=el(head,'b','天天小看　/　05 智能审稿')
 const grid=box(d,'rgrid'),left=box(grid,'rpane rleft'),right=box(grid,'rpane rright')
 const foot=box(d,'rbar rfoot'),status=el(foot,'div')
 status.setAttribute('role','status')
 let plan={}
 try{plan=JSON.parse(a.plan||'{}')}catch{}
 const title=field(left,'文章标题',a.title,100);title.className='rtitle'
 const point=field(left,'审稿参考 · 中心观点（可选）',plan.point||'',500)
 const refs=el(left,'details'),summary=el(refs,'summary')
 const search=field(refs,'搜索站内资讯，最多选择 5 篇','',100)
 const list=box(refs,'rrefs'),urls=new Set(plan.urls||[])
 const body=field(left,'待审正文',a.body,30000,'textarea')
 const info=el(left,'small'),preview=el(left,'div','','rfinal')
 const api=(action,extra={})=>post('review',{action,work:a.slug||a.reviewKey,...extra})
 let history=[],report=null,busy=false,stopped=false,final=false,active=-1,ignored=new Set()
 const sections=['主旨明确性','逻辑与结构','论据说服力','内容真实性','认知增量','可读性与趣味性','实用价值']
 const say=t=>status.textContent=t
 const show=side=>{grid.dataset.side=side;articleBtn.classList.toggle('rgo',side==='article');resultBtn.classList.toggle('rgo',side==='result')}
 const articleBtn=button(head,'文章',()=>show('article'),'rswitch')
 const resultBtn=button(head,'结果',()=>show('result'),'rswitch')
 const close=()=>{
  if(busy)return say('请先停止审稿，等待当前请求完成')
  if((body.value!==a.body||title.value!==a.title)&&!confirm('放弃当前修改？选择取消可带回编辑器。'))return
  d.close()
 }
 button(head,'关闭 ×',close)
 d.oncancel=e=>{e.preventDefault();close()}
 const route=()=>{stopped=true;d.close()}
 window.addEventListener('hashchange',route)
 d.onclose=()=>{window.removeEventListener('hashchange',route);d.remove()}
 const run=button(foot,'开始审稿',()=>start(false),'rgo')
 const retry=button(foot,'继续审稿',()=>start(true))
 const stop=button(foot,'停止审稿',()=>{stopped=true;stop.disabled=true;say('等待本次请求结束，已完成的检查会保留')})
 const finish=button(foot,'06 定稿 →',()=>{
  if(!final&&!current())return say('请先对当前稿件完成审稿')
  final=!final
  show('article');render()
 })
 button(foot,'带回编辑器',()=>{
  if(busy)return
  if(!body.value.trim())return say('正文为空')
  apply({title:title.value,body:body.value})
  d.close()
 }).className='rreturn'
 const current=()=>report&&report.body===body.value&&report.title===title.value&&report.point===point.value&&JSON.stringify(report.urls)===JSON.stringify([...urls])
 function sources(){
  summary.textContent='核对素材 · 已选 '+urls.size+' / 5'
  list.replaceChildren()
  const q=search.value.trim().toLowerCase()
  for(const row of [...data.rows].sort((x,y)=>Number(urls.has(y.url))-Number(urls.has(x.url)))){
   if(!urls.has(row.url)&&!(row.title+row.source).toLowerCase().includes(q))continue
   const l=el(list,'label'),c=el(l,'input');c.type='checkbox';c.checked=urls.has(row.url)
   el(l,'span',row.source+' · '+row.title)
   c.onchange=()=>{
    if(c.checked&&urls.size>=5){c.checked=false;return say('最多选择五篇素材')}
    if(c.checked)urls.add(row.url);else urls.delete(row.url)
    sources();edited()
   }
  }
 }
 search.oninput=sources
 function edited(){
  info.textContent=body.value.length+' 字符 · 按非空行编号，含小标题'
  if(report){say(current()?'已恢复所选版本':'稿件或来源已变更，请重新审稿');render()}
 }
 title.oninput=point.oninput=body.oninput=edited
 function locate(i){
  if(!current()||final)return
  const m=[...body.value.matchAll(/[^\n]+/g)].filter(x=>x[0].trim())[i]
  if(!m)return
  show('article')
  body.focus()
  body.setSelectionRange(m.index,m.index+m[0].length)
  const mirror=document.createElement('div'),s=getComputedStyle(body)
  Object.assign(mirror.style,{position:'fixed',visibility:'hidden',whiteSpace:'pre-wrap',overflowWrap:'break-word',font:s.font,lineHeight:s.lineHeight,width:(body.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight))+'px'})
  mirror.textContent=body.value.slice(0,m.index)+'|'
  document.body.append(mirror)
  body.scrollTop=Math.max(0,mirror.offsetHeight-body.clientHeight*.35)
  mirror.remove()
  say('已定位第 '+(i+1)+' 段 · 可直接修改正文')
 }
 function toggleBusy(value){
  busy=value
  left.inert=value
  run.disabled=value;stop.hidden=!value;stop.disabled=false
  d.querySelector('.rreturn').disabled=value
  render()
 }
 async function start(resume){
  if(busy)return
  if(!body.value.trim())return say('请先填写正文')
  stopped=false;active=-1;ignored.clear();refs.open=false;show('result');toggleBusy(true)
  try{
   if(!resume){
    say('正在检查全文并核对 '+urls.size+' 篇素材…')
    const draft={title:title.value,body:body.value,point:point.value,urls:[...urls]}
    const result=await api('start',draft)
    report={...draft,...result}
    history.unshift(report);history.length=Math.min(10,history.length)
    render()
   }
   while(!stopped&&!report.scores){
    say('本地 AI 审稿中 · 第 '+(report.votes.length+1)+' / '+report.count+' 组')
    Object.assign(report,await api('next',{id:report.id}))
    render()
   }
   say(report.scores?'全文审稿完成 · 已记录，未发布':'审稿已停止，可继续')
  }catch(e){say(e.message)}
  finally{toggleBusy(false)}
 }
 function render(){
  right.replaceChildren()
  brand.textContent='天天小看　/　'+(final?'06 定稿':'05 智能审稿')
  preview.hidden=!final
  for(const n of [title,body,point,refs])n.hidden=final
  if(final)preview.textContent=title.value+'\n\n'+body.value
  run.hidden=final
  run.textContent=report?'重新审稿':'开始审稿'
  retry.hidden=busy||!current()||!!report?.scores
  finish.disabled=busy||!current()||!report?.scores
  finish.textContent=final?'← 返回审稿':'06 定稿 →'
  if(final)el(right,'div','定稿预览 · 核对后带回编辑器保存，不会自动发布。','rnote')
  const bar=box(right)
  el(bar,'b','审稿记录')
  if(history.length){
   const sel=el(bar,'select')
   sel.setAttribute('aria-label','选择审稿记录')
   history.forEach((r,i)=>sel.add(new Option((i+1)+' · '+r.time+' · '+(r.total??'未完成'),String(i))))
   sel.selectedIndex=history.indexOf(report)
   sel.disabled=busy||final
   sel.onchange=()=>{report=history[sel.selectedIndex];active=-1;ignored.clear();render()}
  }
  if(!report){
   el(right,'h3','先看文章，再看分数')
   el(right,'small','可直接审稿，也可在文章区选择原文。先检查重复、套话和量化陈述，再由本地模型逐组评估。审稿快照仅本人可见。')
   const tiles=box(right,'rtiles')
   sections.forEach(name=>{const tile=box(tiles,'rtile');el(tile,'span',name);el(tile,'small','未评估')})
   return
  }
  const r=report,prev=history.slice(history.indexOf(r)+1).find(h=>h.scores)
  const delta=(x,y)=>y===undefined?'':(x>y?' +':' ')+(x-y)
  if(!current()){
   el(right,'div','这是其他版本的结果，当前稿件需重新审稿。','rnote risk')
   const detail=el(right,'details');el(detail,'summary','查看当时的原稿');el(detail,'div',r.title+'\n'+r.body,'rfinal')
  }
  const total=r.total
  el(right,'div',r.scores?total+' / 100　'+(total>=90?'优秀':total>=80?'良好':total>=70?'建议修改':total>=60?'重点修改':'建议重构'):'语义评估未完成','rtotal')
  if(prev&&r.scores)el(right,'small','与上一次完整审稿相比　'+delta(total,prev.total)+' 分')
  const st=r.stats
  el(right,'small',st.paragraphs+' 段 · '+st.chars+' 字符 · '+st.templates+' 处模板表达 · '+st.examples+' 段案例线索 · '+st.claims+' 处待核查陈述')
  el(right,'small','模型已评估 '+r.votes.length+' / '+r.count+' 组 · 原文读取 '+r.loaded+' / '+r.urls.length+' 篇')
  if(r.failed.length)el(right,'div','未能读取：'+r.failed.join('、')+'。可重新审稿重试。','rnote risk')
  if(st.chars<150)el(right,'div','短稿提示 · 不足 150 字符，结构、论据和认知增量最多计一半。','rnote')
  if(r.votes.some(group=>new Set(group.map(v=>v[0])).size===1))el(right,'small','部分分组的七项模型等级相同，区分度较低，请结合原文复核。')
  const risks=r.issues.filter(x=>x.kind==='风险').length
  if(risks)el(right,'div',risks+' 处重要陈述待核实，发布前请核对。','rnote risk')
  const tiles=box(right,'rtiles')
  sections.forEach((name,i)=>{
   const score=r.scores?.[i]
   const b=button(tiles,'',()=>{active=active===i?-1:i;render();right.querySelector('.rdetail')?.scrollIntoView({block:'nearest'})},'rtile')
   b.disabled=!score;b.setAttribute('aria-pressed',String(active===i))
   el(b,'span',name)
   el(b,'b',score?score.value+' / '+score.max:'未评估')
   if(score&&prev)el(b,'small','较上次'+delta(score.value,prev.scores[i].value))
  })
  const lines=r.body.split('\n').map(x=>x.trim()).filter(Boolean)
  function note(parent,index){
   el(parent,'blockquote','第 '+(index+1)+' 段　'+lines[index].slice(0,180))
   if(current()&&!final)button(parent,'定位原文',()=>locate(index))
  }
  if(active>=0&&r.scores){
   const s=r.scores[active],detail=box(right,'rnote rdetail')
   el(detail,'b',s.name+' · '+s.value+' / '+s.max)
   el(detail,'small',s.why)
   note(detail,s.index)
   el(detail,'div',s.tip)
  }
  const rules=el(right,'details')
  el(rules,'summary','评分依据与局限')
  el(rules,'small','模型按每组 0–5 分评估，按字符数加权折算。每处缺少依据或数字疑似冲突扣真实性 2 分，套话、长段和重复句每处扣可读性 1 分，各最多扣该项满分的一半（向下取整）。真实性衡量出处线索，无法验证事实。仅比对所选原文，近似文本和数字需人工判断。')
  el(right,'h3','段落检查 · '+(r.issues.length-ignored.size))
  if(!r.issues.length)el(right,'small','规则未发现明显问题，仍需人工核实。')
  const levels=['风险','建议','提示','对应','观点']
  const ordered=r.issues.map((x,i)=>({...x,i})).sort((x,y)=>levels.indexOf(x.kind)-levels.indexOf(y.kind))
  for(const x of ordered){
   if(ignored.has(x.i))continue
   const n=box(right,'rnote'+(x.kind==='风险'?' risk':''))
   el(n,'b',x.kind+' · '+x.label)
   el(n,'blockquote','第 '+(x.index+1)+' 段　'+x.quote)
   el(n,'small',x.advice)
   if(x.source){
    const detail=el(n,'details')
    el(detail,'summary','查看依据 · '+x.source);el(detail,'div',x.match)
    const source=data.rows.find(row=>row.title===x.source&&r.urls.includes(row.url))
    if(source&&/^https:\/\//.test(source.url)){
     const link=el(detail,'a','打开原文 ↗');link.href=source.url;link.target='_blank';link.rel='noopener noreferrer'
    }
   }
   if(current()&&!final)button(n,'定位原文',()=>locate(x.index))
   button(n,'本次忽略',()=>{ignored.add(x.i);render()})
  }
  if(ignored.size)button(right,'恢复忽略项',()=>{ignored.clear();render()})
 }
 sources();edited();show('article');toggleBusy(false);d.showModal()
 say('审稿记录保存在本机，修改后请带回编辑器保存')
 run.disabled=true
 api('history').then(res=>{
  history=res.items;report=history.find(r=>r.title===title.value&&r.body===body.value)||history[0]
  if(report&&report.title===title.value&&report.body===body.value){
   if(!point.value)point.value=report.point
   urls.clear()
   report.urls.forEach(url=>urls.add(url))
   sources()
  }
  render()
 }).catch(e=>say(e.message)).finally(()=>run.disabled=false)
}
})()
