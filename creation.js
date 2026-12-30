(()=>{
const style=document.createElement('style')
style.textContent=`
#creation{width:min(1120px,96vw);max-width:96vw;box-sizing:border-box;inset:0;margin:auto;max-height:calc(100dvh - 16px);height:min(790px,calc(100dvh - 16px));padding:0;border:1px solid var(--line);border-radius:20px;background:#f6faf7;color:var(--ink);overflow:hidden}
#creation[open]{display:grid;grid-template-rows:auto auto auto minmax(0,1fr) auto}
#creation .crow{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
#creation .chead{background:linear-gradient(110deg,#fff2d6,#e0f1e8);padding:18px 22px}
#creation .chead b{font-size:20px}
#creation small{font-size:13px;color:var(--muted);line-height:1.65;display:block;overflow-wrap:anywhere}
#creation button{font:inherit;line-height:1.5;color:var(--teal);background:white;border:1px solid #d4e2dd;padding:8px 13px;border-radius:10px;white-space:normal;cursor:pointer;box-shadow:none}
#creation button:hover,#creation button.chosen{border-color:var(--teal);background:var(--mint)}
#creation button.cgo{background:var(--teal);color:white;border-color:var(--teal)}
#creation button:disabled{opacity:.5}
#creation .ctabs{display:grid;grid-template-columns:repeat(4,1fr);padding:14px 22px 0;gap:9px}
#creation .cgrid{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:16px;padding:16px 22px;min-height:0}
#creation .cpane{padding:19px;border:1px solid var(--line);border-radius:16px;background:#ffffffbf;overflow:auto;min-width:0;scrollbar-width:thin}
#creation h3{font-size:18px;margin:0 0 10px;overflow-wrap:anywhere}
#creation :is(textarea,input,select){font:inherit;line-height:1.7;padding:10px 12px;border:1px solid #d4e2dd;background:white;color:var(--ink);border-radius:10px;width:100%;min-width:0;resize:vertical;box-sizing:border-box}
#creation textarea{display:block;min-height:76px}
#creation .clist{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0;max-height:29dvh;overflow:auto}
#creation .cpick{text-align:left;overflow-wrap:anywhere;padding:11px 14px;display:block;color:var(--ink);width:100%;margin:0}
#creation .cbox{margin:12px 0;border-radius:12px;background:#f1f6f3;padding:13px;overflow-wrap:anywhere}
#creation .cbox b{display:block;margin-bottom:6px;color:var(--teal)}
#creation .cfoot{border-top:1px solid var(--line);padding:14px 22px;background:white}
#creation [role=status]{flex:1;min-width:170px;color:var(--teal);font-weight:600}
#creation [role=status].warn{color:#ab401d}
#creation .busy:before{content:"";display:inline-block;border:2px solid var(--mint);border-top-color:var(--teal);border-radius:50%;width:12px;height:12px;margin-right:8px;animation:crspin 1s infinite linear}
#creation .ctabs button::before{content:attr(data-icon);font-weight:bold}
#creation .ctabs .locked{background:#f0f4f2;color:#62746f;border-style:dashed}
#creation .ctabs .done{background:var(--mint);border-color:#b6dccc}
#creation .chint{margin:9px 22px 0;background:#fff2d9;color:#734218;border-radius:10px;padding:7px 12px;display:flex;align-items:center;justify-content:space-between;gap:6px}
#creation .chint[hidden]{display:none}
#creation .chint button{background:none;border:none;text-decoration:underline;white-space:nowrap;padding:4px}
#creation .cfoot{min-width:0;overflow-wrap:anywhere}
#creation .cfoot [role=status]{max-height:4.6em;overflow:auto}
#creation .auto{background:#fff1cf;color:#714111;border-color:#efd498;font-weight:600}
@keyframes crspin{to{transform:rotate(360deg)}}
#creation .cgap{margin-top:12px}
#creation .cend{margin-left:auto}
@media(max-width:800px){
#creation .cgrid{display:block;overflow:auto;padding:10px}
#creation .cpane{padding:13px;overflow:visible;margin-bottom:10px}
#creation .chead,#creation .cfoot,#creation .ctabs{padding:10px;gap:6px}
#creation .ctabs{padding-bottom:0}
#creation button{padding:7px 9px;font-size:13px}
#creation .ctabs button{padding:8px 0}
#creation .clist{grid-template-columns:1fr}
#creation [role=status]{flex-basis:100%;font-size:13px}
#creation .chead small{display:none}
#creation .chead b{font-size:17px}
}
`
style.textContent+=`
#creation .cgrid{grid-row:4}
#creation .cfoot{grid-row:5}
@media(max-width:800px){
 #creation .chint{margin:8px 10px 0;font-size:13px}
 #creation .ctabs button{font-size:12px}
 #creation .cfoot{gap:5px;padding:8px}
 #creation .cfoot button{flex:1;padding:7px 2px;font-size:12px}
}
@media(max-height:600px){
 #creation .chead,#creation .ctabs,#creation .cfoot,#creation .cgrid{padding:5px 10px}
 #creation button{padding:5px 8px}
 #creation .chead b{font-size:15px}
 #creation .cfoot [role=status]{max-height:2.8em;font-size:12px}
 #creation .chint{margin:0 10px;padding:3px 9px}
}
`
document.head.append(style)
window.openCreation=(article,seed,apply)=>{
 if(document.getElementById('creation'))return
 const el=(p,t,text='',cls='')=>{
  const n=document.createElement(t);n.className=cls;n.textContent=text;p.append(n);return n
 }
 const div=(p,c)=>el(p,'div','',c)
 const btn=(p,label,fn,c='')=>{
  const b=el(p,'button',label,c);b.onclick=fn;return b
 }
 const field=(p,label,val,limit,change,rows=0)=>{
  const n=el(p,rows?'textarea':'input')
  n.value=val;n.maxLength=limit;n.placeholder=label;n.setAttribute('aria-label',label)
  if(rows)n.rows=rows
  n.oninput=()=>{if(n.type!=="search")changed=true;change(n.value);updateSteps()}
  return n
 }
 const plan={urls:seed?.url?[seed.url]:[],notes:'',point:seed?.notes?.slice(0,500)||'',ideas:[],parts:[],reader:'普通读者',tone:'轻松科普',size:'约 200 字'}
 if(article.plan)try{Object.assign(plan,JSON.parse(article.plan))}catch{}
 let title=article.title,changed=false,busy=false,idx=0,query='',step=plan.point.trim()&&plan.parts.length&&plan.parts.every(x=>x.name.trim())?3:0
 const read=new Map()
 const d=el(document.body,'dialog');d.id='creation';d.setAttribute('aria-label','深度创作工作台')
 const head=div(d,'crow chead')
 el(head,'b','天天小看　/　深度创作')
 el(head,'small','V2.3.1　·　本地作者工作台')
 const close=()=>{if(!busy&&(!changed||confirm('放弃本次工作台修改？可先带回编辑器保存。')))d.close()}
 const exit=btn(head,'关闭 ×',close,'cend')
 const tabs=div(d,'ctabs'),hint=div(d,'chint')
 hint.hidden=true
 const notice=el(hint,'span');notice.setAttribute('role','alert')
 let missing=null,stopping=false
 const jump=btn(hint,'去填写',()=>{
  const target=missing
  go(target)
  if(target===2&&!plan.parts.length){plan.parts.push({name:'',body:''});changed=true;draw()}
  const field=target===2?[...main.querySelectorAll('input')].find(n=>!n.value.trim()):main.querySelector('textarea')
  field?.focus()
  field?.scrollIntoView({block:'nearest'})
 })
 const grid=div(d,'cgrid'),main=div(grid,'cpane'),side=div(grid,'cpane')
 const foot=div(d,'crow cfoot'),msg=div(foot,'')
 msg.setAttribute('role','status')
 const say=(text,kind='')=>{msg.className=kind;msg.textContent=text}
 const text=()=>plan.parts.filter(x=>x.body.trim()).map(x=>'## '+x.name+'\n\n'+x.body.trim()).join('\n\n')
 function finish(save,review=false){
  const body=text()||article.body
  if(!title.trim())return say('请在创作设置中填写文章标题','warn')
  if(body.length>30000)return say('正文超过 30000 字，请精简','warn')
  if(article.body&&article.body!==body&&!confirm('用已写小节替换编辑器中的正文？未写的小节保留在创作计划中。'))return
  d.close()
  apply({title,body,summary:article.summary||plan.parts.find(x=>x.body)?.body.slice(0,120)||'',plan:JSON.stringify(plan)},save,review)
 }
 btn(foot,'带回编辑器',()=>finish(false))
 if(!article.published)btn(foot,'保存草稿',()=>finish(true))
 const stop=btn(foot,'本节后停止',()=>{stopping=true;stop.disabled=true;say('当前请求结束后停止，保留已完成内容','busy')})
 stop.hidden=true
 const next=btn(foot,'下一步',()=>go(step+1),'cgo')
 d.oncancel=e=>{e.preventDefault();close()}
 d.onclose=()=>{d.remove();window.removeEventListener('hashchange',route)}
 const route=()=>d.close()
 window.addEventListener('hashchange',route)
 async function run(fn,batch=false){
  if(busy)return
  busy=true;stopping=false;hint.hidden=true;grid.inert=tabs.inert=exit.disabled=true
  foot.querySelectorAll('button').forEach(b=>b.disabled=true)
  stop.hidden=!batch;stop.disabled=false
  try{await fn()}catch(e){say(e.message,'warn')}
  finally{
   stop.hidden=true;busy=false;grid.inert=tabs.inert=exit.disabled=false
   foot.querySelectorAll('button').forEach(b=>b.disabled=false)
   draw()
  }
 }
 async function load(){
  if(!plan.urls.length&&!plan.notes.trim()&&!plan.point.trim())throw Error('请先选择资讯、补充材料或填写个人观点')
  for(const [i,url] of plan.urls.entries()){
   if(!read.has(url)){
    say('读取原文中　'+(i+1)+' / '+plan.urls.length,'busy')
    read.set(url,await post('creation',{action:'read',urls:[url]}))
    checkStop()
   }
  }
  say(read.size?'已读取 '+read.size+' 篇原文 · 可展开查看摘录':'使用补充材料 · 未调用模型')
 }
 async function ask(action,label,spec=''){
  await load()
  say('本地 AI 正在'+label+'…','busy')
  const res=await post('creation',{action,urls:plan.urls,notes:plan.notes.trim()||(!plan.urls.length?'作者观点，未经核实：'+plan.point:''),point:plan.point,title,
   spec:'读者：'+plan.reader+'，文风：'+plan.tone+'\n'+spec})
  say('本地 AI 已完成 · '+label+'　请核对后保存')
  changed=true
  return res.result
 }
 function needs(n){
  if(n>=2&&!plan.point.trim())return 1
  if(n===3&&(!plan.parts.length||plan.parts.some(p=>!p.name.trim())))return 2
  return null
 }
 function updateSteps(){
  const done=[plan.urls.length||plan.notes.trim(),plan.point.trim(),needs(3)===null,plan.parts.length&&plan.parts.every(p=>p.body.trim())]
  const labels=['素材','观点','大纲','写作']
  labels.forEach((name,i)=>{
   const b=tabs.children[i]||btn(tabs,'0'+(i+1)+' '+name,()=>go(i))
   const lock=needs(i)
   b.className=i===step?'cgo':lock?'locked':done[i]?'done':''
   b.dataset.icon=b.className==='locked'?'🔒 ':b.className==='done'?'✓ ':''
   b.title=lock===1?'请先填写中心观点':lock===2?'请先补全大纲':done[i]?'已填写':'可进入'
   b.setAttribute('aria-current',step===i?'step':'false')
   b.setAttribute('aria-label',name+' · '+b.title)
  })
  if((missing===0&&(plan.notes.trim()||plan.urls.length)) || (missing===1&&plan.point.trim()) || (missing===2&&!needs(3)))hint.hidden=true
 }
 function requireStep(target){
  missing=target
  hint.hidden=false
  notice.textContent=['请先选择资讯或补充材料，也可在「观点」手动填写。','请先在「02 观点」填写或选定一个中心观点。','请先添加至少一个小节，并填好所有小标题。'][target]
  jump.textContent=['去补充','去填观点','去补大纲'][target]
 }
 function go(n){
  if(n===4){
   if(!window.openReview)return finish(false)
   if(!text()&&!article.body.trim())return say('请先写好至少一节正文，再进入审稿','warn')
   return finish(false,true)
  }
  const target=needs(n)
  if(target!==null)return requireStep(target)
  hint.hidden=true
  if(msg.classList.contains('warn'))say('可手动填写或使用 AI 生成')

  step=n;grid.scrollTop=main.scrollTop=side.scrollTop=0;draw()
 }
 function remove(url){plan.urls=plan.urls.filter(u=>u!==url);read.delete(url);changed=true}
  async function write(i){
   idx=i;draw()
   const current=plan.parts[i]
   const spec='大纲：'+plan.parts.map(p=>p.name).join(' / ')+'\n前文末尾：'+plan.parts.slice(0,i).map(p=>p.body).join('').slice(-170)+'\n指定小节：'+current.name+'，'+plan.size
   current.body=await ask('write','撰写第 '+(i+1)+' / '+plan.parts.length+' 节',spec)
  }
 function checkStop(){
  if(stopping||!d.open)throw Error('已停止 · 已完成的内容仍在工作台中，请保存草稿')
 }
 async function fillEmpty(){
  for(const [i,p] of plan.parts.entries()){
   checkStop()
   if(!p.body.trim())await write(i)
  }
  say('初稿已生成 · 请核对内容并保存草稿')
 }
 function autoDraft(){
  if(!plan.urls.length&&!plan.notes.trim()&&!plan.point.trim())return requireStep(0)
  if(plan.parts.some(p=>!p.name.trim()))return requireStep(plan.point.trim()?2:1)
  if(plan.parts.length&&plan.parts.every(p=>p.body.trim()))return go(3)
  run(async()=>{
   if(!plan.point.trim()){
    go(1)
    plan.ideas=await ask('ideas','生成观点')
    plan.point=plan.ideas[0]
   }
   title||=plan.point.slice(0,100)
   checkStop()
   if(!plan.parts.length){
    go(2)
    const names=await ask('outline','生成四节大纲')
    plan.parts=names.map(name=>({name,body:''}));idx=0
   }
   checkStop()
   go(3)
   await fillEmpty()
  },true)
 }
 function materials(){
  const h=el(main,'h3')
  field(main,'搜索资讯标题或来源',query,100,v=>{query=v;list()}).type='search'
  const results=div(main,'clist')
  function list(){
   h.textContent='选择写作素材　'+plan.urls.length+' / 5'
   results.replaceChildren()
   const q=query.trim().toLowerCase()
   for(const r of data.rows.filter(x=>(x.title+x.source).toLowerCase().includes(q))){
    const on=plan.urls.includes(r.url)
    const b=btn(results,'',()=>{
     if(!on&&plan.urls.length===5)return say('最多可选 5 篇','warn')
     if(on)remove(r.url);else{plan.urls.push(r.url);title||=r.title.slice(0,100)}
     changed=true;hint.hidden=true;list();brief();updateSteps();say('素材已调整，请确认观点和大纲')
    },'cpick'+(on?' chosen':''))
    b.setAttribute('aria-pressed',String(on))
    el(b,'small',(on?'✓ 已选　':'＋　')+r.source+'　'+r.date.slice(0,10))
    el(b,'span',r.title)
   }
   if(!results.children.length)el(results,'small','没有匹配的资讯，试试其他关键词')
  }
  list()
  const bar=div(main,'crow')
  btn(bar,'一键生成初稿',autoDraft,'auto')
  btn(bar,'读取原文',()=>plan.urls.length?run(load):say('尚未选择资讯，可直接用补充材料生成初稿','warn'),'cgo')
  el(bar,'small','没有观点时采用首条建议，只续写空白小节。')
  field(div(main,'cgap'),'补充材料、个人经历或已核实的案例',plan.notes,5000,v=>plan.notes=v,4)
  el(main,'small','长文截取首、中、尾供模型参考。读取失败时请移除该条，或手动补充材料。')
 }
 function ideas(){
  el(main,'h3','这篇文章，最想让读者记住什么？')
  field(main,'写下你的核心判断，或从下方选择一个方向',plan.point,500,v=>plan.point=v,4)
  const bar=div(main,'crow cgap')
  btn(bar,plan.ideas.length?'再想三个方向':'AI 提出三个观点',()=>run(async()=>{plan.ideas=await ask('ideas','生成观点')}),'cgo')
  btn(bar,'一键生成初稿',autoDraft,'auto')
  el(bar,'small','点击建议可修改，一键生成优先使用已填观点')
  plan.ideas.forEach((idea,i)=>{
   const b=btn(div(main,'cgap'),'',()=>{plan.point=idea;changed=true;draw()},'cpick'+(plan.point===idea?' chosen':''))
   el(b,'small',['日常影响','认知误区','实际行动'][i]);el(b,'span',idea)
  })
 }
 function outline(){
  el(main,'h3','安排文章结构')
  const bar=div(main,'crow')
  btn(bar,'AI 生成大纲',()=>run(async()=>{
   if(plan.parts.length&&!confirm('重新生成会替换当前大纲及已写小节，继续吗？'))return
   const names=await ask('outline','生成四节大纲')
   plan.parts=names.map(name=>({name,body:''}));idx=0
  }),'cgo')
  btn(bar,'＋ 添加小节',addPart)
  function addPart(){
   if(plan.parts.length>=12)return say('最多 12 小节','warn')
   plan.parts.push({name:'',body:''});changed=true;draw();main.querySelectorAll('input')[plan.parts.length-1].focus()
  }
  el(bar,'small','可修改标题，拖动或用箭头调整顺序')
  const move=(i,j)=>{
   if(i===j||!plan.parts[i]||!plan.parts[j])return
   plan.parts.splice(j,0,...plan.parts.splice(i,1));changed=true;idx=0;draw()
  }
  let from
  plan.parts.forEach((part,i)=>{
   const line=div(main,'crow cbox');line.draggable=true
   line.ondragstart=()=>from=i;line.ondragover=e=>e.preventDefault()
   line.ondrop=e=>{e.preventDefault();move(from,i)}
   el(line,'b',String(i+1).padStart(2,'0'))
   const wrap=div(line,'');wrap.style.flex='1 1 170px'
   field(wrap,'第 '+(i+1)+' 节标题',part.name,80,v=>part.name=v)
   btn(line,'↑',()=>move(i,i-1)).disabled=!i
   btn(line,'↓',()=>move(i,i+1)).disabled=i===plan.parts.length-1
   btn(line,'删除',()=>{
    if(part.body&&!confirm('同时删除这节正文？'))return
    plan.parts.splice(i,1);changed=true;idx=0;draw()
   })
  })
 }
 function writing(){
  const nav=div(main,'crow')
  plan.parts.forEach((p,i)=>btn(nav,(p.body.trim()?'✓ ':'')+'第 '+(i+1)+' 节',()=>{idx=i;draw()},i===idx?'cgo':''))
  const part=plan.parts[idx]
  el(main,'h3',part.name,'cgap')
  const count=el(main,'small')
  const update=()=>count.textContent='本节 '+part.body.length+' 字　·　全文 '+text().length+' 字'
  field(main,'手动写作或使用下方 AI 生成',part.body,3000,v=>{part.body=v;update()},10)
  update()
  const bar=div(main,'crow cgap')
  btn(bar,part.body?'AI 重写本节':'AI 写本节',()=>run(async()=>{
   if(part.body.trim()&&!confirm('替换本节现有正文？'))return
   await write(idx)
  }),'cgo')
  btn(bar,'生成所有空白小节',()=>run(async()=>{
   if(plan.parts.every(p=>p.body.trim()))return say('每一节都已有正文')
   await fillEmpty()
  },true))
  el(main,'small','分节生成会保留已写内容。请核实事实与引用，带回编辑器后可预览全文。','cgap')
 }
 function brief(){
  side.replaceChildren()
  el(side,'h3','创作设置')
  field(side,'文章标题',title,100,v=>title=v)
  for(const [k,label,opts] of [['reader','目标读者',['普通读者','职场人士','学生','技术人员']],['tone','写作风格',['轻松科普','日常分享','深度分析','专业解读']],['size','每节篇幅',['约 120 字','约 200 字','约 350 字']]]){
   const row=div(side,'crow cgap')
   el(row,'small',label)
   const s=el(row,'select');s.style.flex='1';s.setAttribute('aria-label',label)
   opts.forEach(v=>s.add(new Option(v,v)));s.value=plan[k]
   s.onchange=()=>{plan[k]=s.value;changed=true}
  }
  if(step>=2){const box=div(side,'cbox');el(box,'b','中心观点');el(box,'span',plan.point)}
  el(side,'h3','已选资讯 · '+plan.urls.length,'cgap')
  plan.urls.forEach(url=>{
   const box=div(side,'cbox'),info=read.get(url)
   el(box,'b',data.rows.find(r=>r.url===url)?.title||'资讯已失效，请移除')
   if(info){
    const detail=el(box,'details')
    el(detail,'summary','已读取 '+info.length+' 字 · 摘录')
    el(detail,'small',info.sample)
   }else el(box,'small','待读取')
   btn(box,'移除',()=>{remove(url);draw();say('素材已移除，请复核已有内容')},'cgap')
  })
  el(side,'small','创作计划随草稿保存在本机，仅作者可见。')
 }
 function draw(){
  main.replaceChildren();updateSteps()
  next.textContent=['确定观点 →','编排大纲 →','分段写作 →',window.openReview?'05 智能审稿 →':'完成编辑 →'][step]
  ;[materials,ideas,outline,writing][step]()
  brief()
 }
 say('尚未调用 AI · 点击生成按钮后开始')
 draw();d.showModal()
}
})()
