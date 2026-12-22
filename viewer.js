"use strict";
const $=id=>document.getElementById(id);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const viewer=(()=>{
 const c=$('model'),gl=c.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
 let prog,vb,ib,texture,loaded=false,work,single=false,rot=0,tilt=0,zoom=1,x=0,y=0,spinning=false,mode=1,token=0,verts,faces,points,box,frameId,raf=0;
 const vs=`#version 300 es
 layout(location=0) in vec3 p;
 layout(location=1) in vec3 n;
 layout(location=2) in vec2 st;
 uniform vec2 turn,scale,pan;
 uniform float level;
 out vec3 N;out vec2 uv;out vec3 v;out vec3 P;
 void main(){
  float a=cos(turn.x),b=sin(turn.x),h=cos(turn.y),t=sin(turn.y);
  mat3 R=mat3(a,-b*t,b*h,0.,h,t,-b,-a*t,a*h);
  P=p/60000.;v=R*P;N=R*n;uv=st;
  gl_Position=vec4(v.xy*scale+pan,-v.z,1.);
 }`;
 const fs=`#version 300 es
 precision highp float;
 in vec3 N;in vec2 uv;in vec3 v;in vec3 P;
 uniform sampler2D tex;
 uniform int mode,paint;
 uniform float level;
 uniform vec2 zr;
 out vec4 frag;
 vec3 spectrum(float t){
  vec3 a=vec3(.19,.13,.52),b=vec3(.13,.37,.79),c=vec3(.11,.71,.78);
  vec3 d=vec3(.54,.82,.48),e=vec3(1.,.86,.33),f=vec3(.93,.38,.23);
  float t5=clamp(t,0.,1.)*5.;
  if(t5<1.)return mix(a,b,t5);
  if(t5<2.)return mix(b,c,t5-1.);
  if(t5<3.)return mix(c,d,t5-2.);
  if(t5<4.)return mix(d,e,t5-3.);
  return mix(e,f,t5-4.);
 }
 void main(){
  vec3 n=normalize(N);if(n.z<-.05)n=-n;
  float a=max(dot(n,normalize(vec3(-.8,.67,.54))),0.);
  float b=max(dot(n,normalize(vec3(.82,.16,.27))),0.);
  float rim=max(0.,dot(n,normalize(vec3(.55,.48,-.42))));
  vec3 col;
  if(mode==0){
   vec3 base=paint==1?texture(tex,uv).rgb:vec3(.73,.656,.55);
   col=base*((paint==1?.64:.42)+vec3(1.,.967,.917)*a*(paint==1?.64:.88)+.23*b+.13*rim);
  }else if(mode==1)col=n*.5+.5;
  else col=spectrum((v.z-zr.x)/(zr.y-zr.x))*(.79+.34*a);
  if(abs(P.y-level)<max(fwidth(P.y)*1.25,.0007))col=vec3(.95,.19,.08);
  frag=vec4(col,1.);
 }`;
 function init(){
  if(!gl||!window.MeshoptDecoder||!MeshoptDecoder.supported)return;
  prog=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(prog,sh)
  }
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);vb=gl.createBuffer();ib=gl.createBuffer();texture=gl.createTexture();
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.SCISSOR_TEST);
  gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
 }
 const u=k=>gl.getUniformLocation(prog,k);
 const bytes=s=>{const a=atob(s),b=new Uint8Array(a.length);for(let i=0;i<a.length;i++)b[i]=a.charCodeAt(i);return b};
 function receive(data,img){
  const v=new Uint8Array(data.n*16);
  faces=new Uint32Array(data.l);
  MeshoptDecoder.decodeVertexBuffer(v,data.n,16,bytes(data.v));
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(faces.buffer),data.l,4,bytes(data.f));
  verts=new Int16Array(v.buffer);
  box=[1,-1,1,-1,1,-1];points=[];
  const skip=Math.ceil(data.n/8000);
  for(let j=0;j<data.n;j++){
   for(let k=0;k<3;k++){
    const p=verts[8*j+k]/60000;
    if(p<box[k*2])box[k*2]=p;
    if(p>box[k*2+1])box[k*2+1]=p
   }
   if(j%skip===0)points.push([verts[8*j]/60000,verts[8*j+1]/60000,verts[8*j+2]/60000])
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces,gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,3,gl.SHORT,false,16,0);gl.vertexAttribPointer(1,3,gl.BYTE,true,16,6);gl.vertexAttribPointer(2,2,gl.UNSIGNED_SHORT,true,16,10);
  for(let j=0;j<3;j++)gl.enableVertexAttribArray(j);
  if(img)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(u('paint'),img?1:0);loaded=true;reset();hint()
 }
 function cutY(){return box[2]+(box[3]-box[2])*(+$('cut').value/100)}
 function draw(){
  if(!loaded)return;
  const dpr=Math.min(2.5,devicePixelRatio||1),w=Math.round(c.clientWidth*dpr/2),h=Math.round(c.clientHeight*dpr);
  if(!w||!h)return;
  if(c.width!==2*w||c.height!==h){c.width=w*2;c.height=h}
  const s=zoom*Math.min(.9*h/(box[3]-box[2]),.845*w/(box[1]-box[0]));
  gl.uniform2f(u('scale'),2*s/w,2*s/h);
  gl.uniform2f(u('turn'),rot,tilt);gl.uniform2f(u('pan'),x,y);gl.uniform1f(u('level'),$('slice').hidden?2:cutY());
  if(mode===2){
   const i=Math.sin(rot)*Math.cos(tilt),j=Math.sin(tilt),k=Math.cos(rot)*Math.cos(tilt);
   let lo=1,hi=-1;
   for(const p of points){const z=p[0]*i+p[1]*j+p[2]*k;lo=Math.min(lo,z);hi=Math.max(hi,z)}
   gl.uniform2f(u('zr'),lo,Math.max(lo+.0001,hi))
  }
  for(let a=0;a<2;a++){
   gl.viewport(a*w,0,w,h);gl.scissor(a*w,0,w,h);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform1i(u('mode'),a?mode:0);gl.drawElements(gl.TRIANGLES,faces.length,gl.UNSIGNED_INT,0)
  }
  document.querySelectorAll('.ground').forEach(el=>el.style.opacity=zoom===1&&!x&&!y&&Math.abs(tilt)<.2?'1':'0');
 }
 function slice(){
  if(!loaded||$('slice').hidden)return;
  const cv=$('profile'),ctx=cv.getContext('2d'),w=cv.width=cv.clientWidth*2,h=cv.height=cv.clientHeight*2,cut=cutY()*60000;
  const r=Math.min(.92*w/(box[1]-box[0]),.86*h/(box[5]-box[4]))/60000;
  $('height').textContent=$('cut').value+'%';
  ctx.strokeStyle='#c8cec2';ctx.lineWidth=1;
  for(let a=0;a<w;a+=24){ctx.beginPath();ctx.moveTo(a,0);ctx.lineTo(a,h);ctx.stroke()}
  for(let a=0;a<h;a+=24){ctx.beginPath();ctx.moveTo(0,a);ctx.lineTo(w,a);ctx.stroke()}
  ctx.strokeStyle='#b4432c';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();
  function edge(a,b){
   const t=(cut-verts[a+1])/(verts[b+1]-verts[a+1]);
   return [w/2+r*(verts[a]+t*(verts[b]-verts[a])),h/2+r*(verts[a+2]+t*(verts[b+2]-verts[a+2]))]
  }
  for(let i=0;i<faces.length;i+=3){
   let a=8*faces[i],b=8*faces[i+1],c=8*faces[i+2];
   const A=verts[a+1]>cut,B=verts[b+1]>cut,C=verts[c+1]>cut;
   if(A===B&&B===C)continue;
   if(A===B)[a,c]=[c,a];else if(A===C)[a,b]=[b,a];
   ctx.moveTo(...edge(a,b));ctx.lineTo(...edge(a,c))
  }
  ctx.stroke()
 }
 function stop(){spinning=false;cancelAnimationFrame(frameId);$('auto').classList.remove('on')}
 function reset(){stop();x=y=rot=tilt=0;zoom=1;draw();slice()}
 function hint(){
  $('hint').textContent=loaded?(single?'单面 · 正视锁定　 拖动平移　 滚轮或双指缩放':'拖动旋转　·　滚轮缩放　·　Shift 拖动平移'):'静态预览 · 请在支持 WebGL 2 的浏览器中查看三维模型';
  for(const id of ['auto','zoomOut','zoomIn','reset','section'])$(id).disabled=!loaded||(id==='auto'&&single);
  $('material').textContent=work.photo?'原色纹理':'素色石材';
  $('sectionHint').textContent=single?'正面起伏 · 下方为前':'俯视轮廓 · 下方为前';
 }
 function fallback(){
  $('fallback').hidden=false;
  $('fallback').children[0].src='thumbs/'+work.i+'-0.webp';$('fallback').children[1].src='thumbs/'+work.i+'-'+mode+'.webp'
 }
 function load(a){
  const id=++token;work=a;single=a.i>=32;stop();loaded=false;c.style.visibility='hidden';
  $('slice').hidden=true;$('section').classList.remove('on');$('loading').hidden=true;
  fallback();hint();
  if(!prog)return;
  $('hint').textContent='正在载入三维网格…';
  const img=a.photo?new Image():null;
  const script=document.createElement('script');
  const promise=new Promise((resolve,reject)=>{
   script.src='models/'+a.i+'.js';script.onerror=reject;
   script.onload=()=>script.data?resolve(script.data):reject(Error('Mesh missing'));
   document.head.append(script)
  });
  Promise.all([promise,MeshoptDecoder.ready]).then(async ([data])=>{
   if(img){img.src='data:image/webp;base64,'+data.texture;await img.decode()}
   if(id!==token)return;
   receive(data,img);c.style.visibility='visible';$('fallback').hidden=true
  }).catch(err=>{console.warn(err);if(id===token){loaded=false;hint()}}).finally(()=>script.remove())
 }
 function setMode(n){
  mode=n;$('normal').classList.toggle('on',n===1);$('depth').classList.toggle('on',n===2);$('scale').hidden=n!==2;
  if(loaded)draw();else fallback()
 }
 function scale(f){
  const next=clamp(zoom*f,.62,6.5);
  x=clamp(x*next/zoom,-next*.84,next*.84);y=clamp(y*next/zoom,-next*.84,next*.84);
  zoom=next;draw()
 }
 function drag(dx,dy,pan){
  if(!loaded)return;
  if(single||pan){x=clamp(x+dx*4/c.clientWidth,-zoom*.8,zoom*.8);y=clamp(y-dy*2/c.clientHeight,-zoom*.8,zoom*.8)}
  else{rot-=dx*.012;tilt=clamp(tilt+dy*.009,-1.35,1.35)}
  draw()
 }
 const pointers=new Map(),dist=()=>{let [a,b]=pointers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])};
 c.onpointerdown=e=>{stop();c.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])};
 c.onlostpointercapture=e=>pointers.delete(e.pointerId);
 c.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  const dbl=pointers.size===2,before=dbl?dist():0;
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(dbl&&before>1)scale(dist()/before);
  else drag(e.clientX-prev[0],e.clientY-prev[1],e.shiftKey||e.buttons===2)
 };
 c.oncontextmenu=e=>e.preventDefault();c.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.0012))};
 c.ondblclick=reset;c.onkeydown=e=>{
  if(e.key.startsWith('Arrow')){e.preventDefault();drag(({ArrowLeft:-9,ArrowRight:9})[e.key]||0,({ArrowUp:-9,ArrowDown:9})[e.key]||0,e.shiftKey)}
  if(['+','='].includes(e.key))scale(1.14);if(e.key==='-')scale(.88);if(e.key==='0')reset()
 };
 $('reset').onclick=reset;$('zoomIn').onclick=()=>scale(1.22);$('zoomOut').onclick=()=>scale(1/1.22);
 $('normal').onclick=()=>setMode(1);$('depth').onclick=()=>setMode(2);
 $('auto').onclick=()=>{
  if(spinning)return stop();
  spinning=true;$('auto').classList.add('on');let last=performance.now();
  function spin(t){if(!spinning)return;rot+=Math.min(60,t-last)*.00053;last=t;draw();frameId=requestAnimationFrame(spin)}
  frameId=requestAnimationFrame(spin)
 };
 $('section').onclick=()=>{const open=$('slice').hidden;$('slice').hidden=!open;$('section').classList.toggle('on',open);slice();draw()};
 $('cut').oninput=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{draw();slice()})};
 $('full').onclick=()=>{
  const big=$('viewer').classList.toggle('big');$('full').title=big?'退出大图':'展开对照';
  $('full').innerHTML=icon(big?'shrink':'full')
 };
 new ResizeObserver(()=>{draw();slice()}).observe(c);
 c.onwebglcontextlost=e=>{e.preventDefault();stop();loaded=false;fallback();hint()};
 c.onwebglcontextrestored=()=>{init();load(work)};
 try{init()}catch(e){prog=null;console.warn(e)}
 return {load}
})();
function receiveMesh(data){document.currentScript.data=data}

