/* 首页只读取公开元数据。切回首页立即刷新，停留时每 20 秒检查一次。 */
(()=>{
 const strip=$("recommendations"), next=$("nextPick");
 let items=[],index=0,last="",sequence=0;
 function draw(){
  const pick=items[index];
  strip.hidden=only||!pick;
  $("pickTitle").textContent=pick?.title||"";
  if(!pick)return;
  const column=pick.kind==="column", news=pick.kind==="news";
  const link=$("pickLink");
  link.href=pick.href;
  link.target=news?"_blank":"_self";
  link.rel="noopener noreferrer";
  $("pickMeta").textContent=(news?"资讯精选 · "+pick.source:column?"小看专栏":"小看图鉴")+
    (pick.updated?"　/　"+pick.updated.slice(0,10):"")+(index===0&&!news&&pick.updated?"　最新更新":"");
  $("pickAction").textContent=news?"看原文 ↗":column?"读文章 →":"看图鉴 →";
  next.hidden=items.length<2;
  const illustration=column||news
   ? '<path d="M17 7h25l7 8v34H17z" fill="white"/><path d="M23 19h13m-13 7h18m-18 7h12"/><path fill="#ffbd4e" d="m33 44 3-9 15-15 6 6-15 15z"/>'
   : '<rect x="9" y="12" width="44" height="35" rx="5" fill="white"/><circle cx="39" cy="22" r="5" fill="#ffb04b"/><path d="m10 41 15-15 11 12 6-6 10 10v4H11z" fill="#6dc4a7"/>';
  $("pickArt").innerHTML='<svg viewBox="0 0 64 56" fill="none" stroke="#174f48" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><circle cx="30" cy="28" r="25" stroke="none" fill="#ffe39b"/>'+illustration+'</svg>';
 }
 next.onclick=()=>{index=(index+1)%items.length;draw()};
 async function refresh(initial=false){
  if((document.hidden&&initial!==true)||only||$("feed").hidden)return;
  const request=++sequence;
  let rows=[],allowed=!data.dynamic;
  try{
   if(data.dynamic){
    if(initial===true && data.account.featured){
     rows=data.account.featured.items;allowed=data.account.featured.subscribed;
    }else{
    const res=await fetch("/api/featured",{cache:"no-store",signal:AbortSignal.timeout(10000)});
    if(!res.ok)throw Error();
    const result=await res.json();rows=result.items;allowed=result.subscribed;
    }
   }else{
    rows=window.publicColumns().map(({slug,title,updated})=>({slug,title,updated,kind:"column"}))
      .sort((a,b)=>String(b.updated).localeCompare(String(a.updated))).slice(0,8);
   }
  }catch{if(items.length)return}
  if(request!==sequence)return;
  for(const row of rows)row.href=(row.kind==="column"?"#wechat/read/":"/works/p/")+encodeURIComponent(row.slug);
  const original=document.querySelector(".work");
  if(original && allowed){
   rows.push({kind:"gallery",href:original.href||original.querySelector('a').href,title:original.querySelector("h3").textContent});
  }
  if(!rows.length)rows=data.rows.filter(r=>/^https?:\/\//.test(r.url))
    .sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5)
    .map(r=>({kind:"news",title:r.title,source:r.source,updated:r.date,href:r.url}));
  const signature=JSON.stringify(rows);
  if(signature!==last){items=rows;index=0;last=signature;draw()}
 }
 window.addEventListener("hashchange",refresh);
 window.addEventListener("storage",refresh);
 document.addEventListener("visibilitychange",refresh);
 setInterval(refresh,20000);
 refresh(true);
})();

async function retrySource(name){
 const msg=$("sourceMessage");
 if($("collect").disabled){msg.textContent="已有采集任务，请稍后再试。";return}
 $("collect").disabled=true;
 msg.textContent="正在更新 "+name+"…";
 try{
  const result=await post("collect",{source:name});
  Object.assign(data,result.data);
  updateHeader();loadSaved();render();
  msg.textContent=result.message;
 }catch(err){msg.textContent=err.message}
 finally{$("collect").disabled=false}
}
