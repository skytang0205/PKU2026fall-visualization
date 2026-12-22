"use strict";
const paths={
globe:'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0ZM2 12h20M12 2C6 7 6 17 12 22C18 17 18 7 12 2Z',
time:'M3 5v14h18M7 15v-5m5 5V4m5 11V8',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
info:'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0ZM12 11v6M12 7v.5',
museum:'M2 8h20L12 2ZM5 11v6m5-6v6m4-6v6m5-6v6M3 19h18M2 22h20',
pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0Z',
plus:'M5 12h14M12 5v14',minus:'M5 12h14',target:'M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0ZM12 1v5m0 12v5M1 12h5m12 0h5M12 12h.01',
left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',x:'M6 6l12 12M6 18L18 6',
full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',shrink:'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6',
rotate:'M7 15 3 12l4-3M3 12c0 8 18 8 18 0 0-5-9-7-13-5M12 3v18',
reset:'M4 11a8 8 0 1 1 2 7M4 5v6h6',
slice:'M3 12l9-5 9 5-9 5zM3 16l9 5 9-5M12 3v4',
search:'M17 10a7 7 0 1 1-14 0a7 7 0 0 1 14 0Zm-2 5 6 6'
};
function icon(name){return '<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg></i>'}
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=icon(el.dataset.i));
document.querySelectorAll('button[title]').forEach(el=>el.setAttribute('aria-label',el.title));
let selected=works[2],pool=works,title='碑刻漫览',page=0,cols=7,period='',decade='',current='geo';
const byEra=['北魏','东魏','西魏或北周','北齐','北周','北齐至隋','隋','唐'];
function dateOf(a){return a.era+(a.year?' · '+a.year+(a.date||/\d$/.test(a.year)?' 年':''):'')}
function tile(a,detail=false){
 return '<button data-work="'+a.i+'" class="tile" title="'+a.name+' · '+sites[a.place].name+'"><small>'+String(a.i).padStart(2,'0')+'</small><img loading="lazy" src="thumbs/'+a.i+'-0.webp" alt=""><span>'+a.name+'</span>'+(detail?'<b>'+dateOf(a)+'</b>':'')+'</button>'
}
function sync(){
 document.querySelectorAll('[data-work]').forEach(el=>{el.classList.toggle('on',+el.dataset.work===selected.i);el.setAttribute('aria-pressed',+el.dataset.work===selected.i?'true':'false')})
}
function shelf(){
 const total=Math.ceil(pool.length/cols);
 page=clamp(page,0,total-1);
 $('railTitle').textContent=title.length>13?title.slice(0,12)+'…':title;
 $('railTitle').title=title;$('clear').hidden=pool===works;$('count').textContent=pool.length+' 件';
 $('pages').textContent=String(page+1).padStart(2,'0')+' / '+String(total).padStart(2,'0');
 $('paging').hidden=total<2;
 $('cards').style.setProperty('--cols',cols);
 $('cards').innerHTML=pool.slice(page*cols,(page+1)*cols).map(a=>tile(a)).join('');
 sync()
}
function choose(i,follow=false){
 selected=works[i-1];const a=selected,s=sites[a.place];
 $('art').textContent=a.name;$('age').textContent=dateOf(a);
 $('museum').textContent=s.city+' · '+s.name;
 atlas.select(i);viewer.load(a);sync();
 if(follow&&window.innerWidth<=800)$('viewer').scrollIntoView({block:'center',behavior:'smooth'})
}
function selectGroup(arr,label,id=arr[0]?.i){
 if(!arr.length)return;
 pool=arr;title=label;
 page=Math.floor(pool.findIndex(a=>a.i===id)/cols);shelf();
 if(selected.i!==id)choose(id)
}
function all(){selectGroup(works,'碑刻漫览',selected.i)}
function fitRail(){
 const n=innerWidth<490?3:innerWidth<760?4:innerWidth<1000?5:innerWidth<1250?6:innerWidth<1680?7:9;
 if(n!==cols){page=Math.floor(Math.max(0,pool.indexOf(selected))/n);cols=n;shelf()}
}
$('prev').onclick=()=>{page=(page+Math.ceil(pool.length/cols)-1)%Math.ceil(pool.length/cols);shelf()};
$('next').onclick=()=>{page=(page+1)%Math.ceil(pool.length/cols);shelf()};
$('clear').onclick=()=>{atlas.close();all()};
addEventListener('resize',fitRail);
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-work]');if(!btn)return;
 const i=+btn.dataset.work;
 if(!btn.closest('#cards')){
  const arr=[...btn.parentElement.querySelectorAll('[data-work]')].map(x=>works[+x.dataset.work-1]);
  selectGroup(arr,current==='list'?'图录选集':'年代选集',i);
  if(innerWidth<=800)$('viewer').scrollIntoView({block:'center',behavior:'smooth'})
 }else choose(i,true);
 atlas.close()
});
for(const [el,head,options] of [[$('era'),'所有年代',byEra],[$('kind'),'所有类型',[...new Set(works.map(a=>a.typ))]]]){
 el.add(new Option(head,''));options.forEach(x=>el.add(new Option(x,x)));el.onchange=results
}
function results(){
 const q=$('query').value.trim().toLowerCase(),typ=$('kind').value,era=$('era').value;
 const arr=works.filter(a=>(!typ||a.typ===typ)&&(!era||a.era===era)&&[a.id,a.name,a.year,a.era,a.origin?.name,...Object.values(sites[a.place])].join(' ').toLowerCase().includes(q));
 $('hits').textContent=arr.length+' / 53 件';
 $('results').innerHTML=arr.length?arr.map(a=>tile(a,true)).join(''):'<p>没有匹配的碑刻</p>';
 $('results').scrollTop=0;sync()
}
$('query').oninput=results;
function timeline(){
 const eraData=byEra.map(name=>({name,n:works.filter(a=>a.era===name).length})),max=Math.max(...eraData.map(e=>e.n));
 const years=[...new Set(works.filter(a=>a.date).map(a=>Math.floor(a.date/10)*10))].sort();
 const arr=works.filter(a=>(!period||a.era===period)&&(!decade||(decade==='待定'?!a.date:a.date>=+decade&&a.date<+decade+10))).sort((a,b)=>(a.date||1000)-(b.date||1000));
 const t=$('time');
 t.innerHTML='<div class="heading"><h1>造像年代</h1><button id="unfilter">全部年代 ↺</button></div><p>按断代分组 · 每件只计一次，跨朝代记录单列</p><div id="bars">'+eraData.map(e=>'<button class="'+(period===e.name?'on':'')+'" data-period="'+e.name+'" style="height:'+Math.max(6,e.n/max*100)+'%"><b>'+e.n+'</b><span>'+e.name+'</span></button>').join('')+'</div><h3>纪年分段</h3><p>31 件有明确纪年，区间及推测年份另列。点击分段查看碑刻。</p><div id="years">'+[...years,'待定'].map(y=>'<button data-decade="'+y+'" class="'+(decade==y?'on':'')+'">'+(y==='待定'?'无确年':y+'–'+(y+9))+' · '+works.filter(a=>y==='待定'?!a.date:a.date>=y&&a.date<y+10).length+'</button>').join('')+'</div><div id="records">'+arr.map(a=>'<button data-work="'+a.i+'"><img loading="lazy" src="thumbs/'+a.i+'-0.webp" alt=""><span>'+a.name+'</span><small>'+dateOf(a)+'</small>'+icon('right')+'</button>').join('')+'</div>';
 sync();
 t.querySelectorAll('[data-period],[data-decade],#unfilter').forEach(btn=>btn.onclick=()=>{
  const p=btn.dataset.period||'',d=btn.dataset.decade||'';
  period=p===period?'':p;decade=d===decade?'':d;timeline();
  if(!period&&!decade)return all();
  const group=[...$('records').children].map(el=>works[+el.dataset.work-1]);
  selectGroup(group,period||(decade==='待定'?'无确年':decade+' 年代'))
 })
}
document.querySelectorAll('nav button').forEach(btn=>btn.onclick=()=>{
 current=btn.dataset.page;
 for(const p of ['geo','time','list'])$(p).hidden=p!==current;
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b===btn));
 atlas.close();all();
 if(current==='list')results();else if(current==='time'){period=decade='';timeline()}else atlas.select(selected.i);
});
function show(html){
 $('sheet').querySelector('article').innerHTML=html;$('sheet').showModal();$('sheet').scrollTop=0
}
const url=(s,label)=>'<a href="'+encodeURI(decodeURI(s)).replaceAll('"','%22')+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>';
$('detail').onclick=()=>{
 const a=selected,s=sites[a.place],o=a.origin;
 show('<h2>'+a.name+'</h2><p>'+dateOf(a)+'　/　'+a.id+'</p><h3>收藏与保存</h3><p>'+s.country+' · '+s.city+' · '+s.name+'</p><p>'+a.info+'</p><h3>出土与原存</h3><p>'+(o?o.name+'（'+o.type+'）':'出土地待考，未按馆藏地推定。')+'</p><h3>'+a.typ+' · '+(a.photo?'原色纹理':'素色石材')+'</h3><p>'+a.note+'</p><h3>来源与署名</h3><ul>'+a.refs.map(([author,license,u,src])=>'<li>'+url(src,author)+' · '+(u?url(u,license):license)+'</li>').join('')+'</ul>')
};
$('about').onclick=()=>show(`<h2>碑迹 · 数据说明</h2>
<p>北京大学数据可视化课程 · 第 24 组</p>
<h3>样本范围</h3><p>从实物总表与补充馆藏中按编号选出 53 件。6 件由外部模型转换为网页预览，25 件来自多面或早期重建，另有 19 件正面和 3 件局部浮雕。缩放适配画面，不表示实际尺寸。点击名称下方的馆名，查看各件资料、限制和署名。</p>
<h3>地点怎样读</h3><p>点位采用城市或县级近似坐标，邻近地点合并计数。馆藏包括文献记载的移存地、在地遗存和展出地，部分现藏归属待核。弧线与汇聚动画示意中国造像碑的分布，不能据此推定出土地、迁移路线或流转时间。出土地待考的藏品只参加总体示意，随后淡出。</p>
<p>出土地视图另列原存、发现、传出与在地记录。可选择“只看明确出土”。资料包括刘莉莉《河洛地区北朝佛教造像碑研究》、泾川与临沂调查报告及各馆公开资料。</p>
<h3>怎样看深度</h3><p>左右视图共用同一网格。法线图把朝向屏幕右、上和观察者的分量编码为红、绿、蓝。彩色深度将当前视角的模型纵深归一化，远处蓝紫，近处橙红。单面起伏来自照片估计，可能混入阴影与印刷纹理，不能据此测量真实刻深。</p>
<p>水平截面按模型高度从底部 0% 到顶部 100% 取三角网格的交线，保持模型原始正面朝下。开放面只显示曲线。拖动模型可旋转，按住 Shift 拖动平移。单面只允许正视、平移和缩放。</p>
<h3>展示与授权</h3><p>网页模型经过压缩、量化与必要的网格简化。原模型文件保留不变。无颜色或未附原图的模型以素色展示。署名、非商业和相同方式共享条件按各件来源适用，CC BY-SA 及 CC BY-NC-SA 的改编沿用各自版本。本页用于非商业教学展示。</p>
<p>地形与海岸线来自 ${url('https://www.naturalearthdata.com/','Natural Earth')}，网格解码采用 ${url('https://github.com/zeux/meshoptimizer','meshoptimizer')}。</p>`);
$('close').onclick=()=>$('sheet').close();
$('sheet').onclick=e=>{if(e.target===$('sheet'))$('sheet').close()};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('sheet').open){if($('viewer').classList.contains('big'))$('full').click();else atlas.close()}
});
fitRail();shelf();choose(3);

