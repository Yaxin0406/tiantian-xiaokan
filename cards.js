// 工作台与阅读页使用同一份分镜，导出分辨率 1080 × 1440。
window.drawCards=function(host,title,body,style,links=[]){
 host.replaceChildren();
 if(!document.querySelector("#deckCss")){
  const css=document.createElement("style");css.id="deckCss";
  css.textContent=' .book{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(255px,1fr);background:white;border-radius:18px;overflow:hidden;color:#282322;border:1px solid #ede7de;font:15px/1.6 "Microsoft YaHei",sans-serif}.book canvas{width:100%;align-self:center;touch-action:pan-y}.book .side{min-width:0;display:flex;flex-direction:column;padding:clamp(12px,2vw,28px);gap:12px}.book .side strong{font-size:21px}.book .toc{flex:1;max-height:min(42vh,340px);overflow:auto}.book button{cursor:pointer;background:white;border:1px solid #eee4da;font:inherit;border-radius:10px;color:#332e29;padding:8px 12px}.book button:disabled{opacity:.4}.book .toc button{display:block;width:100%;text-align:left;border:none;overflow-wrap:anywhere}.book .toc .current{background:#fff0eb;color:#c63828;font-weight:bold}.book .buttons{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between}.book .next{color:white;background:#d63729}.book a{color:#14695c}.book .hint{font-size:13px;color:#726460}.book .side div{overflow-wrap:anywhere} @media(max-width:730px){.book{grid-template-columns:1fr}.book canvas{width:min(100%,48vh);margin:auto}.book .side{gap:7px}.book .toc{flex:auto;max-height:118px}.book .side strong{font-size:17px}}';
  document.head.append(css)
 }
 function el(p,t,cls="",text=""){const e=document.createElement(t);e.className=cls;e.textContent=text;p.append(e);return e}
 const book=el(host,"div","book"),canvas=el(book,"canvas"),side=el(book,"div","side");
 canvas.width=1080;canvas.height=1440;
 const ctx=canvas.getContext("2d"),ink="#2b2422",red="#e33f30",yellow="#ffda52",teal="#56bdaf";
 const bg=({"暖阳":"#fff8e9","青山":"#e3f6e9","夜读":"#273552"})[style]||"#fff8e9",dark=style==="夜读",fg=dark?"#fff6dc":ink;
 const pad=n=>String(n).padStart(2,"0");
 const pages=[{heading:title,text:""}];
 const parts=body.trim().split(/(?=^##\s+)/m);
 for(const part of parts){
  const match=part.match(/^##[ \t]+([^\n]+)\n/),header=match?match[1]:"";
  const num=Number(header.match(/｜(\d+)$/)?.[1]||0);
  let rest=part.slice(match?.[0].length||0).trim();
  let n=0;
  while(rest){
   let end=rest.length;
   if(end>(match?220:156)){
    const cut=rest.slice(0,156);end=Math.max(...["。","！","？","\n",". "].map(s=>cut.lastIndexOf(s)))+1;
    if(end<65)end=150;
   }
   const text=rest.slice(0,end).trim();rest=rest.slice(end).trim();
   const heading=header.replace(/｜\d+$/,"")||text.split(/[，。！？\n]/)[0].slice(0,16)||"延伸阅读";
   pages.push({heading:heading+(n++?" · 续":""),text,num});
  }
 }
 function font(size,bold=true){ctx.font=(bold?"bold ":"")+size+'px "Microsoft YaHei",sans-serif'}
 function lines(text,size,bold=true){
  font(size,bold);const out=[];
  for(const paragraph of text.split(/\n+/)){
   let line="";
   for(const word of paragraph.match(/[A-Za-z0-9]+(?:[./-][A-Za-z0-9]+)*|./gu)||[]){
    if(line&&ctx.measureText(line+word).width>906&&!/^[。！？、，：；）]/.test(word)){out.push(line.trim());line=""}
    line+=word
   }
   if(line.trim())out.push(line.trim())
  }
  return out
 }
 function box(x,y,w,h,r,color,border=0){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();
  if(border){ctx.lineWidth=border;ctx.strokeStyle=ink;ctx.stroke()}
 }
 function dot(x,y,r,color,border=0){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  if(border){ctx.strokeStyle=ink;ctx.lineWidth=border;ctx.stroke()}
 }
 function line(x,y,u,v,color=ink,w=10){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.lineCap="round";ctx.stroke()
 }
 function label(s,x,y,size,color=ink,width=920,bold=true){font(size,bold);ctx.fillStyle=color;ctx.fillText(s,x,y,width)}
 function visual(text,y,scale){
  ctx.save();ctx.translate(540,y);ctx.scale(scale,scale);
  ctx.rotate(-.07);box(-340,-126,680,255,125,yellow);
  for(const [x,v] of [[-348,-90],[328,102],[-265,141],[279,-128]]){
   line(x-19,v,x+19,v,fg,7);line(x,v-19,x,v+19,fg,7)
  }
  const face=()=>{for(const x of [-46,46])dot(x,-9,10,ink);ctx.beginPath();ctx.arc(0,4,22,.1,3);ctx.strokeStyle=ink;ctx.lineWidth=8;ctx.stroke()};
  if(/混合专家|量化|产业链|生态合作|架构|网络/.test(text)){
   for(const [x,v] of [[-228,-94],[-228,90],[228,-94],[228,90]]){
    line(0,0,x,v,ink,12);box(x-55,v-47,110,94,23,v<0?red:teal,9);
    line(x-26,v-11,x+26,v-11,"white",8);line(x-26,v+12,x+5,v+12,"white",8)
   }
   box(-99,-96,198,192,40,"white",12);face()
  }else if(/布局|按键|镜头盖/.test(text)){
   box(-138,-148,276,296,48,teal,10);box(-140,-160,268,288,48,"white",10);
   dot(-25,-40,64,ink);dot(-25,-40,45,teal);dot(-25,-40,25,ink);dot(79,-89,14,red);
   box(130,2,18,57,6,red,6);line(-56,61,55,61,ink,12);
   for(const [x,v] of [[-295,-40],[295,36]]){dot(x,v,20,red,6);line(x,v,x*.52,v,ink,6)}
  }else if(/吊坠|相机|摄像|镜头|穿戴|手机|Moto|camera|拍摄/i.test(text)){
   line(-145,-165,0,-60);line(145,-165,0,-60);
   box(-141,-104,294,257,58,teal,12);box(-150,-120,292,252,58,"white",12);
   dot(-14,4,93,ink);dot(-14,4,69,teal);dot(-14,4,47,ink);dot(-36,-20,19,"white");dot(102,-77,13,red);
   for(const k of [-1,1])for(let j=0;j<3;j++)line(182*k,(j-1)*30,232*k,(j-1)*48)
  }else if(/监管|政策|竞争|诉讼|禁令|法律|法院|投资|市场|股价|融资|美元|开源/.test(text)){
   box(-118,107,236,39,18,red,10);line(0,-106,0,104,ink,22);line(-205,-83,205,-122,ink,14);
   for(const x of [-198,198]){const v=x<0?-83:-122;line(x,v,x-88,v+164,ink,6);line(x,v,x+88,v+164,ink,6);
    box(x-100,v+156,200,67,[8,8,60,60],x<0?teal:"#ff7656",10)}
   dot(0,-102,30,"white",10)
  }else if(/硬盘|内存|存储|SSD|延迟|调度/i.test(text)){
   for(let j=0;j<3;j++){const v=56-j*92;box(-186,v,372,90,22,[red,teal,"white"][j],11);dot(-135,v+43,13,ink);line(-80,v+43,133,v+43)}
   for(const x of [-250,250]){const k=Math.sign(x);line(x,-65,x,65);line(x,65*k,x-26,36*k);line(x,65*k,x+26,36*k)}
  }else if(/芯片|显卡|英伟达|GPU|RTX|算力|处理器|Token|参数/i.test(text)){
   box(-243,89,466,52,8,yellow,10);
   for(let j=-9;j<10;j++)line(j*22,101,j*22,135,ink,5);
   box(-275,-125,550,235,29,teal,13);
   for(const x of [-132,132]){dot(x,-9,97,ink);for(let j=0;j<7;j++){ctx.save();ctx.translate(x,-9);ctx.rotate(j*Math.PI*2/7);box(-15,-84,36,71,18,"white");ctx.restore()}dot(x,-9,27,red,8)}
  }else if(/语音|音频|声音|播客|麦克风|voice/i.test(text)){
   box(-117,-95,234,217,90,teal,10);line(0,110,0,155);line(-87,155,87,155);
   box(-89,-157,178,237,85,"white",11);face();
   for(let j=-5;j<=5;j++)if(Math.abs(j)>2)line(j*52,-42,j*52,40+(j%2)*26)
  }else{
   line(0,-150,0,-92);dot(0,-155,22,red,8);
   box(-208,-51,416,124,34,teal,10);box(-164,-107,328,236,68,"white",13);face();
   for(const x of [-93,93])box(x-17,15,34,13,6,"#ff8b76");
   for(const x of [-265,265]){line(x-18,-46,x+18,0);line(x+18,0,x-18,46)}
  }
  ctx.restore()
 }

 el(side,"strong","","小看001 · AI 日常手记");
 const desc=el(side,"div"),toc=el(side,"div","toc"),ref=el(side,"a","","查看本页原文 ↗");
 ref.target="_blank";ref.rel="noopener noreferrer";
 const bar=el(side,"div","buttons"),back=el(bar,"button","","← 上一张"),counter=el(bar,"span"),next=el(bar,"button","next","下一张 →");
 const actions=el(side,"div","buttons"),copy=el(actions,"button","","复制本页"),download=el(actions,"button","","下载 PNG");
 el(side,"div","hint","点击目录或左右滑动翻页");
 let index=0;
 const tabs=pages.map((p,i)=>{
  const b=el(toc,"button","",pad(i+1)+"　"+(i?p.heading:"封面"));
  b.onclick=()=>paint(i);return b
 });
 function paint(i){
  if(i<0||i>=pages.length)return;
  index=i;const p=pages[i];canvas.setAttribute("aria-label",p.heading+" "+p.text);
  tabs.forEach((b,n)=>b.classList.toggle("current",n===i));
  const active=tabs[i];if(active.offsetTop-toc.offsetTop<toc.scrollTop||active.offsetTop-toc.offsetTop+active.offsetHeight>toc.scrollTop+toc.clientHeight)toc.scrollTop=active.offsetTop-toc.offsetTop;
  desc.textContent=i?p.heading:title;
  ref.hidden=!links[p.num-1];if(!ref.hidden)ref.href=links[p.num-1];
  back.disabled=!i;next.disabled=i===pages.length-1;counter.textContent=(i+1)+" / "+pages.length;copy.textContent="复制本页";
  ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1440);
  ctx.fillStyle=dark?"#ffffff12":"#9c663217";
  for(let x=12;x<1080;x+=32)for(let y=12;y<1440;y+=32)ctx.fillRect(x,y,3,3);
  box(72,56,225,65,34,fg);label("天天小看",110,101,36,bg);
  label("AI 日常手记    "+pad(i+1)+" / "+pad(pages.length),638,101,34,fg,365);
  let size=i?76:102;
  while(size>38&&lines(p.heading,size).length>(i?2:4))size-=3;
  const h=lines(p.heading,size);
  h.forEach((s,j)=>label(s,78,184+size+j*size*1.21,size,j===h.length-1?(dark?yellow:red):fg));
  if(!i){
   visual(links.length>1?"AI":pages[1]?.text||title,865,1.22);
   const banner=links.length+" 篇报道   /   "+(pages.length-1)+" 个看点";
   ctx.save();ctx.translate(540,1192);ctx.rotate(-.035);box(-358,-55,716,110,21,yellow,6);
   ctx.textAlign="center";label(links.length?banner:"要点拆解 · "+(pages.length-1)+" 页",0,17,45);ctx.restore()
  }else{
   visual(p.heading+p.text,572,1.02);
   box(66,792,948,480,34,dark?"#344464":"#ffffffed",3);
   let fs=46;
   while(fs>18&&lines(p.text,fs,false).length*fs*1.44>416)fs-=2;
   lines(p.text,fs,false).forEach((s,j)=>label(s,99,827+fs+j*fs*1.44,fs,fg,881,false))
  }
  line(76,1311,1004,1311,fg,2);label("@小看001",78,1380,35,dark?yellow:red);
  ctx.save();ctx.textAlign="right";label(p.num?"来源 "+pad(p.num)+"   ·   每天看点 AI":"每天看点 AI",1000,1380,35,fg);ctx.restore()
 }
 back.onclick=()=>paint(index-1);next.onclick=()=>paint(index+1);
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(pages[index].heading+"\n"+pages[index].text);copy.textContent="已复制"}catch{copy.textContent="复制失败"}};
 download.onclick=()=>{const a=document.createElement("a");a.download="天天小看-"+pad(index+1)+".png";a.href=canvas.toDataURL();a.click()};
 let start;canvas.ontouchstart=e=>start=e.touches[0].clientX;
 canvas.ontouchend=e=>{const dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>42)paint(index-Math.sign(dx))};
 book.tabIndex=0;book.onkeydown=e=>{if(e.key==="ArrowRight")paint(index+1);if(e.key==="ArrowLeft")paint(index-1)};
 paint(0)
};
