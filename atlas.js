"use strict";
const atlas=(()=>{
 const canvas=$('earth'),ctx=canvas.getContext('2d'),map=$('map'),earth=new Image(),detail=new Image();
 let excav=false,focus=3,w=0,h=0,k=1,lat=0,lon=0,groups=[],markers=[],motion=null;
 let pointer,anim,lastFrame=0,strict=false;
 const cn=[111.6,34.6],unknown=a=>!a.origin,proved=a=>a.origin?.type==='出土';
 const project=(x,y)=>[w*.5+(x-lon)*k,h*.5+(lat-y)*k];
 const view=()=>excav?[112.55,34.8,Math.min(w/16,h/8)]:[0,14,Math.min(w/335,h/147)];
 const xy=a=>excav?a.origin:sites[a.place];
 const hidden=a=>excav&&(!a.origin||strict&&!proved(a));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function summary(){
  $('mapTitle').textContent=excav?'出土与原存':'世界馆藏';
  $('summary').innerHTML=excav?'<strong>'+works.filter(proved).length+'</strong> 件出土<em></em><strong>'+works.filter(a=>!unknown(a)&&!proved(a)).length+'</strong> 件相关地点<em></em><strong>'+works.filter(unknown).length+'</strong> 件待考':'<strong>53</strong> 件碑刻<em></em><strong>4</strong> 个国家<em></em><strong>'+Object.keys(sites).length+'</strong> 处收藏与保存地';
  $('legend').innerHTML=excav?'<span><i class="dot"></i>地点合计</span><button id="strict">'+(strict?'显示全部地点':'只看明确出土')+'</button><button id="unknown">查看待考</button>':'<span><i class="dot"></i>馆藏数量</span><span><i class="dot red"></i>当前选中</span><span><b class="dash"></b>分布示意</span>';
  $('library').classList.toggle('on',!excav);$('source').classList.toggle('on',excav);
  if(excav){
   $('strict').onclick=()=>{strict=!strict;close();summary();layout();selectGroup(works.filter(a=>!hidden(a)),strict?'明确出土':'有地点记录')};
   $('unknown').onclick=()=>{selectGroup(works.filter(unknown),'出土地待考');close()}
  }
 }
 function close(){$('loc').hidden=true;$('tip').hidden=true}
 function open(g){
  const groupBy=new Map();
  g.arr.forEach(a=>{
   const key=excav?a.origin.type+' · '+a.origin.name:sites[a.place].name;
   if(!groupBy.has(key))groupBy.set(key,[]);
   groupBy.get(key).push(a)
  });
  const entries=[...groupBy.entries()],title=[...new Set(g.arr.map(a=>xy(a).city))].join('、');
  if(!g.arr.some(a=>a.i===focus))selectGroup(g.arr,title);
  else selectGroup(g.arr,title,focus);
  $('tip').hidden=true;
  const panel=$('loc');panel.hidden=false;
  panel.innerHTML='<div class="row"><h3>'+title+' · '+g.arr.length+' 件</h3><button title="关闭">'+icon('x')+'</button></div>'+entries.map(([key,arr],i)=>'<button class="entry" data-j="'+i+'">'+key+'<span>'+arr.length+'</span>'+icon('right')+'</button>').join('');
  panel.querySelector('button').onclick=close;
  panel.querySelectorAll('.entry').forEach((el,i)=>{
   el.onclick=()=>{const [label,arr]=entries[i];selectGroup(arr,label);close()};
   el.classList.toggle('on',entries[i][1].some(a=>a.i===focus))
  });
  panel.style.left=(g.x>w/2?14:Math.max(14,w-panel.offsetWidth-14))+'px'
 }
 function makeGroups(){
  const arr=[];
  for(const a of works){
   if(hidden(a))continue;
   const p=xy(a),[x,y]=project(p.x,p.y);
   if(x<-10||x>w+10||y<-10||y>h+10)continue;
   let group=arr.find(b=>b.city===p.city&&Math.hypot(b.x-x,b.y-y)<46);
   if(!group)group=arr.find(b=>Math.hypot(b.x-x,b.y-y)<(w<460?26:35));
   if(!group){group={x,y,city:p.city,arr:[]};arr.push(group)}
   group.arr.push(a)
  }
  return arr
 }
 function layout(){
  groups=makeGroups();markers=[];$('nodes').replaceChildren();$('tip').hidden=true;
  const obstacles=[];
  const small=w<480;
  for(const g of groups){
   const n=g.arr.length;
   g.r=(small?8:10)+Math.sqrt(n)*(small?1.5:1.96);
   obstacles.push([g.x-g.r-3,g.y-g.r-3,g.x+g.r+3,g.y+g.r+3])
  }
  for(const g of groups.sort((a,b)=>b.arr.length-a.arr.length)){
   const n=g.arr.length,places=[...new Set(g.arr.map(a=>xy(a).city))];
   let label=places[0];
   if(places.length>1){
    const state=sites[g.arr[0].place].country;
    label=excav?places[0]+'等':state==='中国'?(places.length>5?'中国':places.includes('郑州')?'河南':places[0]+'等'):state==='美国'?(places.includes('纽约')?'纽约等':places.includes('明尼阿波利斯')?'美国中西部':'美国西部'):'欧洲'
   }
   const active=g.arr.some(a=>a.i===focus);
   const btn=document.createElement('button'),tag=document.createElement('button');
   btn.className='mark';tag.className='place';
   btn.textContent=n;tag.textContent=label;
   btn.setAttribute('aria-label',places.join('、')+' '+n+' 件');tag.tabIndex=-1;
   btn.style.cssText='left:'+g.x+'px;top:'+g.y+'px;width:'+g.r*2+'px;height:'+g.r*2+'px';
   for(const el of [btn,tag]){
    el.classList.toggle('active',active);el.onclick=()=>open(g);
    el.onpointerenter=()=>{
     if(pointer||!$('loc').hidden)return;
     const tip=$('tip');tip.textContent=places.join('、')+' · '+n+' 件';tip.hidden=false;
     tip.style.left=clamp(g.x-tip.offsetWidth/2,4,w-tip.offsetWidth-4)+'px';tip.style.top=(g.y>65?g.y-61:g.y+25)+'px'
    };
    el.onpointerleave=()=>$('tip').hidden=true;
    $('nodes').append(el)
   }
   const tw=tag.offsetWidth,th=tag.offsetHeight;
   let order=({'纽约':[0,1,7],'纽约等':[1,0,2],'美国中西部':[6,5,4],'明尼阿波利斯':[6,5,4],'旧金山':[2,3,4],'巴黎':[2,3,4],'斯德哥尔摩':[7,0,6],'中国':[0,1,2],'欧洲':[0,2],'华盛顿':[2,1,3],'郑州':[0,6,2],'新郑':[2,1,3]})[label]||[];
   order=[...new Set(order.concat([0,4,2,6,7,1,5,3]))];
   let placed=false;
   for(let plus of [0,16,32,50,72]){
    for(const d of order){
     const X=Math.round(Math.cos(d*Math.PI/4)),Y=Math.round(Math.sin(d*Math.PI/4));
     const dx=g.x+X*(g.r+6+tw/2+plus),dy=g.y+Y*(g.r+4+th/2+plus);
     const x=dx-tw/2,y=dy-th/2;
     if(x<4||x+tw>w-3||y<4||y+th>h-3||obstacles.some(b=>x+tw>b[0]&&x<b[2]&&y+th>b[1]&&y<b[3]))continue;
     obstacles.push([x-3,y-2,x+tw+3,y+th+2]);
     tag.style.cssText='left:'+x+'px;top:'+y+'px';placed=true;
     if(plus>0)markers.push([g.x,g.y,dx-X*tw/2,dy-Y*th/2]);break
    }
    if(placed)break
   }
   if(!placed)tag.hidden=true
  }
  paint(performance.now())
 }
 function line(x,y,x2,y2){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
 function curve(A,B,bend,t,index=0){
  const dx=B[0]-A[0],dy=B[1]-A[1],mx=(B[0]+A[0])*.5,my=Math.max(-25,Math.min(A[1],B[1])-bend);
  const q=1-t;
  ctx.beginPath();ctx.moveTo(...A);ctx.quadraticCurveTo(mx,my,...B);ctx.stroke();
  return [A[0]+dx*t,A[1]*q*q+2*q*t*my+B[1]*t*t]
 }
 function paint(now){
  ctx.clearRect(0,0,w,h);
  const [left,top]=project(-180,90);
  if(earth.naturalWidth)ctx.drawImage(earth,left,top,360*k,180*k);
  if(detail.naturalWidth&&k>10){
   const [a,b]=project(94,48);
   ctx.save();ctx.globalAlpha=clamp((k-10)/9,0,1);ctx.drawImage(detail,a,b,37*k,27*k);ctx.restore()
  }
  if(k>18&&excav){
   ctx.fillStyle='#39534c84';ctx.font='600 15px SimSun,serif';ctx.textAlign='center';
   for(const [text,x,y] of [['陕　西',108.5,33.6],['河　南',114.6,33.1],['山　东',117.8,36.6],['山　西',111.85,36.75],['甘　肃',106.1,35.95]])ctx.fillText(text,...project(x,y))
  }
  ctx.strokeStyle='#345e5819';ctx.lineWidth=.8;
  const step=[.25,.5,1,2,5,10,15,30,60].find(x=>x*k>=40)||60;
  for(let l=Math.floor((lon-w/2/k)/step)*step;l<lon+w/2/k;l+=step){const x=project(l,0)[0];line(x,0,x,h)}
  for(let l=Math.floor((lat-h/2/k)/step)*step;l<lat+h/2/k;l+=step){const y=project(0,l)[1];line(0,y,w,y)}
  if(k<5.5){
   ctx.textAlign='center';ctx.font='italic '+clamp(w/55,10,16)+'px Georgia,serif';ctx.fillStyle='#395f5d90';
   for(const [name,x,y] of [['Pacific Ocean',-135,-12],['Atlantic',-31,4],['Indian Ocean',78,-23]])ctx.fillText(name,...project(x,y))
  }
  const fade=clamp((viewWorld()*3-k)/(viewWorld()*2),0,1);
  if(fade>.01){
   ctx.save();ctx.globalAlpha=fade;
   let i=0;
   for(const key of ['sf','mia','cma','met','si','gm','sto']){
    const site=sites[key],A=project(...cn),B=project(site.x,site.y);
    const picked=({bk:'met',par:'gm'}[works[focus-1].place]||works[focus-1].place)===key;
    ctx.strokeStyle=picked?'#b83e28':'#b35b40a8';ctx.lineWidth=picked?1.55:1.0;
    ctx.setLineDash(picked?[]:[4,3]);
    let t=(now/6800+i*.173)%1;
    if(motion)t=motion.from?motion.t:1-motion.t;
    const point=curve(A,B,Math.abs(B[0]-A[0])*(.305-.032*i),t);
    ctx.setLineDash([]);ctx.beginPath();ctx.arc(...point,picked?3.6:2.6,0,7);ctx.fillStyle='#c3472b';ctx.fill();ctx.strokeStyle='#fff5df';ctx.stroke();i++
   }
   ctx.restore()
  }
  if(motion){
   const t=motion.from?motion.t:1-motion.t;
   for(const a of works){
    const s=sites[a.place],o=a.origin;
    const A=project(...(o?[o.x,o.y]:cn)),B=project(s.x,s.y);
    const u=clamp((t-(a.i%5)*.036)/.85,0,1);
    ctx.save();ctx.globalAlpha=o?1:clamp((u-.06)*4,0,1);ctx.strokeStyle='#b8452826';ctx.lineWidth=.6;
    const pt=curve(A,B,Math.min(150,Math.hypot(A[0]-B[0],A[1]-B[1])*.36)+a.i%6*4,u);
    ctx.fillStyle=o?'#b7472f':'#b7472f75';ctx.beginPath();ctx.arc(...pt,3.5,0,7);ctx.fill();ctx.restore()
   }
  }else{ctx.strokeStyle='#34605a99';ctx.lineWidth=1;markers.forEach(m=>line(...m))}
 }
 function viewWorld(){return Math.min(w/335,h/147)}
 function loop(t){
  anim=requestAnimationFrame(loop);
  if(!$('geo').hidden&&!document.hidden&&(motion||(!reduced&&!excav&&t-lastFrame>62))){
   if(motion){
    let u=clamp((t-motion.start)/1900,0,1);
    u=u*u*(3-2*u);motion.t=motion.from?clamp((u-.38)/.62,0,1):clamp(u/.62,0,1);
    const [dx,dy,dk]=view(),v=motion.from?clamp(u/.6,0,1):clamp((u-.4)/.6,0,1);
    k=motion.k*Math.pow(dk/motion.k,v);
    const d=v*dk/k;
    lon=motion.lon+(dx-motion.lon)*(dk>motion.k?1-(1-v)*motion.k/k:d);
    lat=motion.lat+(dy-motion.lat)*(dk>motion.k?1-(1-v)*motion.k/k:d);
    if(u>=1){motion=null;home();return}
   }
   paint(t);lastFrame=t
  }
 }
 function home(){if(!w)return;motion=null;[lon,lat,k]=view();layout()}
 function change(to){
  close();if(to===excav)return home();
  motion={from:excav,start:performance.now(),t:0,k,lon,lat};
  excav=to;strict=false;summary();$('nodes').replaceChildren();
  if(reduced)home()
 }
 function zoom(f,px=w/2,py=h/2){
  if(motion)home();
  if(f<1&&k*f<=viewWorld()&&!excav)return home();
  const next=clamp(k*f,viewWorld(),Math.max(250,w*.7));
  lon=clamp(lon+(px-w/2)*(1/k-1/next),-175,175);
  lat=clamp(lat-(py-h/2)*(1/k-1/next),-80,80);
  k=next;close();layout()
 }
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0017),e.offsetX,e.offsetY)};
 canvas.onpointerdown=e=>{close();if(motion)home();pointer=[e.clientX,e.clientY,lon,lat];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!pointer)return;lon=clamp(pointer[2]-(e.clientX-pointer[0])/k,-175,175);lat=clamp(pointer[3]+(e.clientY-pointer[1])/k,-80,80);layout()};
 canvas.onlostpointercapture=()=>pointer=null;
 $('source').onclick=()=>change(true);$('library').onclick=()=>change(false);
 $('plusMap').onclick=()=>zoom(1.55);$('minusMap').onclick=()=>zoom(1/1.55);$('homeMap').onclick=()=>{close();home()};
 new ResizeObserver(()=>{
  if(!map.clientWidth)return;
  const d=Math.min(2,devicePixelRatio);w=map.clientWidth;h=map.clientHeight;
  canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);home()
 }).observe(map);
 detail.onload=()=>paint(performance.now());detail.src='assets/detail.webp';earth.onload=()=>paint(performance.now());earth.src='assets/earth.webp';summary();anim=requestAnimationFrame(loop);
 return {select(i){focus=i;if(w&&!motion&&!$('geo').hidden)layout()},close,home}
})();
