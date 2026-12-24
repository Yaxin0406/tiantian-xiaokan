(()=>{
 if(!data.account?.author)return;
 const root=$("topicMount"),tab=$("topicsTab");root.replaceChildren();
 if(!data.account.themes){
  add(root,"p","选题服务需要更新，请关闭旧服务，重新运行「启动天天小看.bat」后刷新。");
  return;
 }

 add(document.head,"style",`
 #topicMount{padding:24px 0 60px}
 .topicIntro,.topicCard,.topicSkipped{border:1px solid var(--line);border-radius:18px;background:var(--surface,white);padding:22px}
 .topicIntro{background:linear-gradient(115deg,#fff2d7,#f2faf5);margin-bottom:16px}
 .topicIntro h1{font:700 28px/1.4 "Microsoft YaHei",sans-serif;letter-spacing:1px;margin:6px 0}
 .topicIntro p{margin:6px 0;color:#48635d}
 .topicColumns{display:grid;grid-template-columns:minmax(300px,39%) minmax(0,1fr);align-items:start;gap:16px}
 .topicList{max-height:76vh;overflow:auto;padding-right:5px}
 .topicList button{display:block;text-align:left;width:100%;background:var(--surface,white);padding:15px;border-radius:14px;line-height:1.55;margin-bottom:8px;overflow-wrap:anywhere}
 .topicList button.active,.topicAngles .active{background:#e1f4eb;border-color:#248b76}
 .topicList strong{display:block;margin-top:6px;font-size:15px}
 .topicList b{color:#14695c;float:right}
 .topicCard h2{margin:12px 0;overflow-wrap:anywhere}.topicCard a{color:#14695c}
 .topicScores{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:18px 0}
 .topicScores div{background:#f4f7f5;border-radius:12px;padding:12px;overflow-wrap:anywhere}
 .topicScores b,.topicScores small{display:block}
 .topicScores b{font-size:18px;color:#17695e}
 .topicAngles button{display:block;width:100%;text-align:left;margin:8px 0}
 .topicCard textarea{width:100%;font:inherit;color:inherit;border:1px solid #ceded9;border-radius:12px;padding:12px;margin:10px 0;resize:vertical}
 .topicCard h3{font-size:17px;margin:8px 0}
 .topicSkipped{margin-top:16px;overflow-wrap:anywhere}.topicSkipped summary{cursor:pointer}
 .topicSkipped div{max-height:330px;overflow:auto}.topicSkipped small{display:block}
 .topicCard output{display:block;color:#98550f;margin:8px 0}
 @media(max-width:1100px){header>div:has(#topicsTab){flex-wrap:wrap;height:auto;padding:6px 0}header nav:has(#topicsTab){order:4;width:100%;height:42px;justify-content:space-between;overflow:auto}}
 .topicFilters,.topicThemes{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:12px}
 .topicThemes button[aria-pressed=true]{background:#14695c;color:white;border-color:#14695c}
 .topicFilters input{min-width:160px;flex:1;border:1px solid var(--line);border-radius:10px;padding:11px;font:inherit}
 .topicFilters select,.topicFilters input{max-width:100%}
 .topicIntro .line,.topicCard .line{flex-wrap:wrap}
 .topicScores small{line-height:1.65}
 @media(max-width:520px){#topicMount .topicScores{grid-template-columns:1fr}.topicFilters input{flex-basis:100%}}
 @media(max-width:760px){.topicColumns{display:block}.topicList{display:flex;gap:8px;max-height:none;overflow-x:auto}.topicList button{flex:0 0 76%}.topicScores{grid-template-columns:1fr 1fr}.topicCard,.topicIntro{padding:14px}header nav:has(#topicsTab) button{font-size:13px;padding:2px}}
 `);

 const div=(parent,cls)=>{const n=add(parent,"div","");n.className=cls;return n};
 const intro=div(root,"topicIntro"),top=div(intro,"line");
 add(top,"h1","今日选题");const refresh=add(top,"button","刷新结果");
 const stats=add(intro,"p",""),state=add(intro,"small","");
 const ordering=add(top,"select","");ordering.setAttribute("aria-label","选题排序");
 for(const [id,label] of [["ai","AI 推荐 · 最多 10 条"],["score","选题分从高到低"],["asc","选题分从低到高"],["latest","最新优先"],...Object.keys(topicCaps).map(k=>[k,k+"优先"])]){
  ordering.add(new Option(label,id));
 }
 top.insertBefore(ordering,refresh);
 const themes=div(intro,"topicThemes");
 add(themes,"strong","关注方向");
 add(themes,"small","可多选，匹配任一");
 for(const label of data.account.themes){
  const b=add(themes,"button",label);
  b.setAttribute("aria-pressed","false");
  b.onclick=()=>{b.setAttribute("aria-pressed",String(b.getAttribute("aria-pressed")!=="true"));changed()};
 }
 const form=add(intro,"form","");form.className="topicFilters";
 const query=add(form,"input","");query.type="search";query.placeholder="标题关键词，空格分隔匹配任一";query.maxLength=160;
 query.setAttribute("aria-label","标题关键词");
 function select(label,values){
  const el=add(form,"select","");el.setAttribute("aria-label",label);
  for(const [value,text] of values)el.add(new Option(text,value));
  return el;
 }
 const area=select("地区",[["","全部地区"],["国内","国内"],["海外","海外"]]);
 const source=select("资讯来源",[["","全部来源"],...Object.keys(data.status).map(s=>[s,s])]);
 const days=select("发布时间",[[0,"不限日期"],[1,"今天"],[3,"近 3 天"],[7,"近 7 天"],[30,"近 30 天"]]);
 const floor=select("最低分",[[0,"不限分数"],...[30,45,60,75].map(n=>[n,n+" 分及以上"])]);
 const apply=add(form,"button","应用筛选");apply.className="primary";
 const reset=add(form,"button","清空筛选");reset.type="button";
 scoreGuide(intro);
 function changed(){apply.textContent="应用筛选 · 待更新"}
 form.oninput=changed;
 function submit(){
  apply.textContent="应用筛选";
  current="";load(true);
 }
 form.onsubmit=e=>{e.preventDefault();submit()};
 reset.onclick=()=>{form.reset();themes.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed","false"));submit()};
 ordering.onchange=submit;
 function params(){
  return {order:ordering.value,filters:{themes:Array.from(themes.querySelectorAll('[aria-pressed="true"]'),b=>b.textContent),
   area:area.value,source:source.value,days:Number(days.value),min:Number(floor.value),q:query.value.trim()}};
 }
 const columns=div(root,"topicColumns"),list=div(columns,"topicList"),card=div(columns,"topicCard");
 const skipped=add(root,"details","");skipped.className="topicSkipped";
 const cache=new Map();
 let current="",serial=0,stamp="",pending=false;
 function detail(item){
  current=item.url;
  for(const el of list.children)el.classList.toggle("active",el.dataset.url===current);
  card.replaceChildren();
  const head=div(card,"line");
  add(head,"small",item.source+" · "+item.date);
  const link=add(head,"a","核对原文 ↗");link.href=item.url;link.target="_blank";link.rel="noopener noreferrer";
  add(card,"h2",item.title);
  add(card,"strong",item.score+" / 100 · "+topicTier(item.score)+(item.tags.length?"　"+item.tags.join(" · "):""));
  const score=div(card,"topicScores");
  Object.keys(topicCaps).forEach(key=>{
   const [value,reason]=item.detail[key];
   const slot=div(score,"");add(slot,"span",key);add(slot,"b",value+" / "+topicCaps[key]);add(slot,"small",reason);
  });
  add(card,"small","评分与 AI 角度仅依据标题和日期，可能有误。写作前请核对原文。");
  const line=div(card,"line");line.style.marginTop="18px";
  add(line,"h3","从哪个问题写起？");
  const gen=add(line,"button","AI 衍生三个角度");
  const status=add(card,"output",""),choices=div(card,"topicAngles");
  const notes=add(card,"textarea","");
  notes.rows=3;notes.maxLength=600;notes.placeholder="输入你想讨论的问题，或让本地模型提出三个角度。";notes.setAttribute("aria-label","写作角度");
  if(!cache.has(current))cache.set(current,{note:"",angles:[]});
  const saved=cache.get(current);notes.value=saved.note;
  function draw(){
   choices.replaceChildren();
   for(const angle of saved.angles){
    const button=add(choices,"button",angle);button.classList.toggle("active",angle===notes.value);
    button.onclick=()=>{saved.note=notes.value=angle;draw()};
   }
   gen.disabled=!!saved.busy||pending;
   gen.textContent=saved.angles.length?"重新衍生":"AI 衍生三个角度";
   status.textContent=saved.busy?"本机模型正在构思…":saved.error||"";
  }
  notes.oninput=()=>{saved.note=notes.value;draw()};
  gen.onclick=async()=>{
   saved.busy=true;saved.error="";draw();
   try{saved.angles=(await post("topics",{action:"angles",url:item.url})).angles}
   catch(e){saved.error=e.message}
   finally{saved.busy=false;if(current===item.url)detail(item)}
  };
  draw();
  const buttons=div(card,"actions");
  const seed=()=>({url:item.url,title:(notes.value.trim()||item.title).slice(0,100),notes:notes.value.trim()});
  const article=add(buttons,"button","写专栏 →");article.className="primary";
  article.onclick=()=>{window.columnTopic=seed();navigate("#wechat/edit")};
  add(buttons,"button","制作图鉴 →").onclick=()=>window.compose(item.url,seed());
  add(card,"small","自动带入所选资讯和写作角度。生成与发布均由你确认。");
 }
 function show(result){
  list.scrollTop=list.scrollLeft=0;
  const {day,total,excluded,candidates}=result;
  const items=result.items.slice();

  stats.textContent=day+" · 北京时间　"+total+" 条匹配　/　"+candidates+" 条候选　/　显示 "+items.length+" 条";
  list.replaceChildren();card.replaceChildren();skipped.replaceChildren();
  add(skipped,"summary","重复提醒 · 已排除 "+excluded.length+" 条");
  const matches=div(skipped,"");
  for(const x of excluded){const p=add(matches,"p",x.title);add(p,"small",x.reason)}
  items.forEach((item,i)=>{
   const b=add(list,"button","");b.dataset.url=item.url;
   add(b,"b",item.score+" 分 · "+topicTier(item.score));add(b,"small",String(i+1).padStart(2,"0")+"　"+item.source+(item.ai?" · AI 推荐":""));
   add(b,"strong",item.title);
   b.onclick=()=>detail(item);
  });
  if(items.length)detail(items.find(x=>x.url===current)||items[0]);
  else add(card,"p","没有符合条件的选题，请放宽筛选条件或查看重复提醒。");
 }
 async function load(force=false){
  const key=dayBJ()+":"+data.revision;
  if(root.hidden||(!force&&stamp===key))return;
  stamp=key;const token=++serial;
  refresh.disabled=true;state.textContent="正在核对草稿、已发布作品和相近资讯…";
  try{
   const options=params();
   const initial=await post("topics",{action:"list",...options});
   if(token!==serial)return;
   pending=options.order==="ai"&&!!initial.items.length;show(initial);
   if(options.order!=="ai"){state.textContent="已按所选顺序显示全部去重结果，同分优先展示较新资讯。";return}
   if(!initial.items.length){state.textContent="初筛完成";return}
   state.textContent="已显示规则初筛结果。本地 AI 正在复选，完成后可衍生角度。";
   pending=true;
   const final=await post("topics",{action:"rank",...options});
   if(token!==serial)return;
   pending=false;
   show(final);
   const n=final.items.filter(x=>x.ai).length;
   state.textContent="本地 AI 选出 "+n+" 条，按规则补充 "+(final.items.length-n)+" 条。分数不代表真实阅读量。";
  }catch(e){if(token===serial){state.textContent=e.message+" 当前仅显示已有结果。";stamp=""}}
  finally{if(token===serial){pending=false;refresh.disabled=false;if(current&&stamp===""){const b=card.querySelector("button");if(b)b.disabled=false}}}
 }
 refresh.onclick=submit;
 window.showTopics=active=>{
  tab.classList.toggle("active",active);
  if(active)load();else {stamp="";serial++;pending=false;refresh.disabled=false}
 };
 window.showTopics(!root.hidden);
 setInterval(()=>{if(!document.hidden&&!root.hidden&&!pending&&stamp)load()},60000);
})();
