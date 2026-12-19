'use strict';
const DASH='/command-center/';
const crew=window.HC_DISTRICT_CREW??{};
const embedded=window.parent!==window;
if(embedded)document.documentElement.classList.add('is-embedded');
else location.replace(DASH);
const rows=[
 ['overview','Operations','OP','#b9f4d5','Open the main overview for workspace metrics and recent activity.'],
 ['combined','Combined Work','CW','#a6f4d0','Review your combined trackers and find existing work records.'],
 ['gallery','Reference Gallery','RG','#f3ce94','Open the saved designs and creative references library.'],
 ['extensions','Extensions','EX','#8fdcef','Review extension access requests in the real dashboard.'],
 ['leads','Leads','LD','#b8d2ff','Open the existing leads panel and review enquiries.'],
 ['chatbot','Chatbot','AI','#bbfab2','Manage site chatbot settings inside the Command Center.'],
 ['seo','Important Links','IL','#f4d4a1','Open the saved tools and reference links panel.'],
 ['knowledge','Knowledge','KB','#bcd9ff','Open the knowledge base to review and update approved content.'],
 ['webnext','WebNextOnline','WN','#a7e6f9','Use the WebNextOnline tools linked in the Command Center.'],
 ['credentials','Certificates','CV','#ecc7fe','Open certificate tools with their existing access checks.']
];
const stations=rows.map(([id,name,code,tint,body],i)=>({id,name,code,tint,body,x:(i%5-2)*3.7,y:i<5?-3.55:3.55,h:[2.4,3.2,2.2,3.0,2.6,2.65,2.15,3,2.35,2.8][i]}));
const $=q=>document.querySelector(q),canvas=$('#world'),ctx=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const get=(k,f)=>{try{return JSON.parse(localStorage.getItem('hc-hq-'+k))??f}catch{return f}},set=(k,v)=>{try{localStorage.setItem('hc-hq-'+k,JSON.stringify(v))}catch{}};
const saved=get('visits',[]),visited=new Set(Array.isArray(saved)?saved.filter(id=>stations.some(s=>s.id===id)):[]);
const starter=[{id:'walk',text:'Visit Operations and open your dashboard.',done:false},{id:'review',text:'Review your next project in Combined Work.',done:false}];
let tasks=get('missions',starter);if(!Array.isArray(tasks))tasks=starter;
let selected=null,route=[],driving=false,night=get('night',true)!==false,fx=get('effects',true)!==false&&!reduce.matches;
let actor={x:0,y:0,dx:0,dy:1},held=new Set(),W=0,H=0,D=1,scale=1,HIT=[],now=0,last=0;
const solid=(x,y)=>stations.some(z=>Math.abs(x-z.x)<1.33&&Math.abs(y-z.y)<1.21);
const constrain=(v,a,b)=>Math.min(b,Math.max(a,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const approach=s=>({x:s.x,y:s.y>0?1.85:-1.85});
const nearby=()=>stations.find(s=>dist(actor,approach(s))<.76);
function progress(){
 const n=visited.size;$('#progress').textContent=n+' / '+stations.length;$('#progress-bar').style.width=(n*100/stations.length)+'%';
 $('#objective').textContent=n===stations.length?'District explored':n?'Stations visited':'Visit a station to start';
 document.querySelectorAll('.station').forEach(b=>b.classList.toggle('visited',visited.has(b.dataset.station)));
}
function mark(s){if(!visited.has(s.id)){visited.add(s.id);set('visits',[...visited]);progress()}}
function show(s){
 selected=s;document.querySelectorAll('.station').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.station===s.id)));
 $('#terminal-tag').textContent='TERMINAL / '+s.code;
 $('#terminal-title').textContent=s.name;$('#terminal-description').textContent=s.body;
 const guard=crew[s.id],person=$('#terminal-agent'),ask=$('#agent-brief');
 person.hidden=!guard;ask.hidden=!guard;
 if(guard){person.style.setProperty('--station-agent',guard.color);$('#terminal-monogram').textContent=guard.name.slice(0,2).toUpperCase();$('#terminal-agent-name').textContent=guard.name;$('#terminal-agent-role').textContent=guard.role;ask.textContent='Ask '+guard.name;}

 const a=$('#launch');a.href=DASH+'?view='+encodeURIComponent(s.id);if(embedded)a.removeAttribute('target');a.hidden=false;$('#login-note').hidden=false;
}
function choose(s){
 show(s);const p=approach(s);
 if(dist(actor,p)<.64){route=[];mark(s);return}
 // Every station joins the central avenue; waypoints avoid walking through a building.
 const to=[];if(Math.abs(actor.y)>.85)to.push({x:actor.x,y:0});
 to.push({x:s.x,y:0},p);route=to;
}
function openStation(s,brief=false){
 mark(s);
 if(embedded){window.parent.postMessage({type:'hc-district-open',station:s.id,brief},location.origin);}
 else {location.href=DASH+'?view='+encodeURIComponent(s.id);}
}
function interact(){const s=nearby();if(s){show(s);openStation(s)}}
function changeVehicle(){driving=!driving;toggle($('#drive'),driving);$('#drive').textContent=driving?'Walk':'Drive';}
for(const s of stations){const b=document.createElement('button');b.type='button';b.className='station';b.dataset.station=s.id;b.style.setProperty('--station',s.tint);b.setAttribute('aria-pressed','false');const badge=document.createElement('span');badge.textContent=s.code;badge.setAttribute('aria-hidden','true');const label=document.createElement('span');label.className='station-description';const labelName=document.createElement('strong');labelName.textContent=s.name;label.append(labelName);if(crew[s.id]){const labelAgent=document.createElement('small');labelAgent.textContent=crew[s.id].name;label.append(labelAgent)}b.append(badge,label);b.addEventListener('click',()=>choose(s));$('#station-list').append(b)}
$('#launch').addEventListener('click',e=>{if(selected){e.preventDefault();openStation(selected)}});
$('#agent-brief').addEventListener('click',()=>{if(selected)openStation(selected,true)});
$('#drive').addEventListener('click',changeVehicle);
$('#interact').addEventListener('click',interact);
const keymap={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d',w:'w',s:'s',a:'a',d:'d'};
window.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]')||e.target.closest('input,textarea,select'))return;const k=e.key.toLowerCase();if(keymap[k]){e.preventDefault();held.add(keymap[k]);route=[]}if(k==='v'&&!e.repeat){e.preventDefault();changeVehicle()}if(k==='e'&&!e.repeat){e.preventDefault();interact()}});
window.addEventListener('keyup',e=>{const k=keymap[e.key.toLowerCase()];if(k)held.delete(k)});window.addEventListener('blur',()=>held.clear());
for(const b of document.querySelectorAll('[data-move]')){const k=b.dataset.move;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);route=[];held.add(k)});for(const evt of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(evt,()=>held.delete(k));b.addEventListener('click',e=>{if(!e.detail){route=[];const sx=k==='a'?-1:k==='d'?1:0,sy=k==='w'?-1:k==='s'?1:0;moveBy((sx+sy)*.38,(sy-sx)*.38)}})}
canvas.addEventListener('pointerup',e=>{const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const hit=HIT.map(h=>({...h,d:Math.hypot((x-h.x),(y-h.y)*1.12)})).sort((a,b)=>a.d-b.d)[0];if(hit&&hit.d<Math.max(19,scale*1.1))choose(hit.s)});
const toggle=(el,val)=>el.setAttribute('aria-pressed',String(val));
$('#mode').addEventListener('click',()=>{night=!night;set('night',night);toggle($('#mode'),night);$('#mode').textContent=night?'Night mode':'Day mode'});
$('#fx').addEventListener('click',()=>{fx=!fx;set('effects',fx);toggle($('#fx'),fx)});toggle($('#mode'),night);toggle($('#fx'),fx);$('#mode').textContent=night?'Night mode':'Day mode';
$('#district-jarvis').addEventListener('click',()=>{if(embedded)window.parent.postMessage({type:'hc-district-jarvis'},location.origin)});
$('#brief').addEventListener('click',()=>$('#help').showModal());$('#board-open').addEventListener('click',()=>$('#board').showModal());
function renderTasks(){const list=$('#mission-list');list.replaceChildren();if(!tasks.length){const p=document.createElement('p');p.textContent='No missions yet.';list.append(p)}
 for(const t of tasks){const el=document.createElement('div');el.className='mission';const label=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=!!t.done;label.append(c,document.createTextNode(t.text));c.addEventListener('change',()=>{t.done=c.checked;set('missions',tasks)});
 const b=document.createElement('button');b.type='button';b.textContent='Remove';b.setAttribute('aria-label','Remove mission: '+t.text);b.addEventListener('click',()=>{tasks=tasks.filter(x=>x.id!==t.id);set('missions',tasks);renderTasks();$('#mission').focus()});el.append(label,b);list.append(el)}}
$('#mission-form').addEventListener('submit',e=>{e.preventDefault();const field=$('#mission'),v=field.value.trim();if(!v||tasks.length>=50)return;tasks.push({id:Date.now().toString(36),text:v,done:false});set('missions',tasks);field.value='';renderTasks()});
progress();renderTasks();
function resize(){
 const r=canvas.getBoundingClientRect();W=Math.round(r.width);H=Math.round(r.height);D=Math.min(devicePixelRatio||1,1.65);
 canvas.width=W*D;canvas.height=H*D;ctx.setTransform(D,0,0,D,0,0);
 scale=Math.min(W/29.4,H/16.1);
}
new ResizeObserver(resize).observe(canvas);resize();
if(embedded){
 const wrapper=document.querySelector('.shell');let oldHeight=0;
 new ResizeObserver(()=>{const height=Math.ceil(wrapper.getBoundingClientRect().height);if(innerWidth<=860 && height>0 && height!==oldHeight){oldHeight=height;window.parent.postMessage({type:'hc-district-height',height},location.origin)} else if(innerWidth>860 && oldHeight){oldHeight=0;window.parent.postMessage({type:'hc-district-height',height:0},location.origin)}}).observe(wrapper);
}
function P(x,y,z=0){return [W*.50+(x-y)*scale*.866,H*(W<560?.61:.59)+(x+y)*scale*.417-z*scale*.84]}
function poly(points,fill,stroke,line=1){
 ctx.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)}ctx.closePath();
 if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}
}
function line(a,b,color,w=1){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
function diamond(x,y,w,d,z,fill,stroke){poly([P(x-w/2,y-d/2,z),P(x+w/2,y-d/2,z),P(x+w/2,y+d/2,z),P(x-w/2,y+d/2,z)],fill,stroke)}
function box(x,y,w,d,z,h,c){
 const a=x-w/2,b=x+w/2,l=y-d/2,m=y+d/2;
 poly([P(a,m,z),P(b,m,z),P(b,m,h),P(a,m,h)],c[1],c[3],.6);
 poly([P(b,l,z),P(b,m,z),P(b,m,h),P(b,l,h)],c[2],c[3],.6);
 poly([P(a,l,h),P(b,l,h),P(b,m,h),P(a,m,h)],c[0],c[3],.7);
}
function gradient(cx,cy,R,start,end){const g=ctx.createRadialGradient(cx,cy,0,cx,cy,R);g.addColorStop(0,start);g.addColorStop(1,end);return g}
function paintSky(){
 const bg=ctx.createLinearGradient(0,0,0,H);
 bg.addColorStop(0,night?'#0c1919':'#25473d');bg.addColorStop(.49,night?'#142e2c':'#557a64');bg.addColorStop(1,night?'#081813':'#243f36');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 ctx.fillStyle=gradient(W*.56,H*.42,W*.48,night?'#408b703e':'#eee3b777','#0e1f1800');ctx.fillRect(0,0,W,H);
 const off=27;for(let i=0;i<32;i++){const x=(i*off*1.45)%(W+40)-15,w=10+i%6*4,h=12+(i*79)%58;ctx.fillStyle=night?(i%3?'#172e2d':'#193634'):(i%3?'#36594d':'#416558');ctx.fillRect(x,H*.37-h,w,h+10);if(night)for(let j=0;j<3;j++){ctx.fillStyle='#bcebc137';ctx.fillRect(x+4+(j%2)*5,H*.37-h+7+j*7,2,2)}}
 if(fx&&night){for(let i=0;i<28;i++){ctx.globalAlpha=.24+(i%4)*.11;ctx.fillStyle=i%3?'#99edc3':'#e7cc93';ctx.fillRect(((i*233.6)%Math.max(1,W)),(i*79)%Math.max(1,H*.35),1+(i%2),1)}ctx.globalAlpha=1}
}
function paintFloor(){
 diamond(0,0,21.7,12.8,-.13,night?'#0a1d17':'#2f4940','#80c6a772');
 diamond(0,0,21.1,12.2,0,night?'#1b3930':'#4d6b5a','#8adaae7c');
 for(let x=-10;x<=10;x++)line(P(x,-6),P(x,6),night?'#98dbb21b':'#acd8b838',.6);
 for(let y=-6;y<=6;y++)line(P(-10.5,y),P(10.5,y),night?'#98dbb21b':'#acd8b838',.6);
 diamond(0,0,21,2.5,.012,night?'#0d211c':'#314b42','#93d4ad62');
 for(let x=-10;x<10;x+=1)line(P(x,0,.018),P(x+.42,0,.018),'#d1eac38c',1);
 for(const side of [-1,1])for(let x=-8.3;x<9.9;x+=3.65){line(P(x,side*1.34),P(x,side*1.34,.68),'#648e7e',1.5);const [lx,ly]=P(x,side*1.34,.68);if(fx){ctx.fillStyle=gradient(lx,ly,scale*.62,'#a4ffb96e','#a4ffb900');ctx.fillRect(lx-scale,ly-scale,scale*2,scale*2)}ctx.fillStyle='#c5fcce';ctx.fillRect(lx-1,ly-1,3,2)}
}
function renderBuilding(s){
 const {x,y,h,tint}=s,active=selected===s,w=2.7,d=2.44;
 diamond(x,y,3.23,2.83,.032,active?'#8fcea87b':night?'#294b3e':'#658673',active?tint:'#80c99e44');
 box(x+.22,y+.25,w+.21,d+.17,0,.1,['#0b1715','#0b1715','#0b1715','#071410']);
 const p=night?['#324c48','#223e39','#132e2c','#7bbca159']:['#95a59c','#59796c','#42645b','#b1d2b8a0'];
 box(x,y,w,d,0,h,p);
 for(let r=.46,i=0;r<h-.22;r+=.42,i++){
  for(let j=0;j<5;j++){const a=x-1.12+j*.47,b=a+.28;poly([P(a,y+1.225,r),P(b,y+1.225,r),P(b,y+1.225,r+.14),P(a,y+1.225,r+.14)],(i+j)%4===0?'#ffddb7a8':i%3===0?tint+(night?'99':'6b'):'#87dbc247')}
  for(let j=0;j<4;j++){const a=y-.93+j*.5;line(P(x+1.354,a,r+.07),P(x+1.354,a+.32,r+.07),j%3===0?tint+'8f':'#8ac6b658',Math.max(.8,scale*.045))}
 }
 box(x,y,w+.12,d+.13,h-.046,h+.095,night?['#3a5e53','#426555','#24453d',active?tint:'#91c8ae92']:['#a1baab','#85a594','#618b79',tint]);
 box(x+.38,y-.18,.73,.75,h+.095,h+.39,night?['#658f83','#36564f','#294541','#97bfad96']:['#b7c9bd','#6e9787','#5b8575','#dce8d8']);
 for(let j=0;j<3;j++)line(P(x-.88,y-.75+.24*j,h+.1),P(x-.35,y-.75+.24*j,h+.1),tint+'94',1);
 const a=approach(s);diamond(a.x,a.y,.61,.48,.032,visited.has(s.id)?tint+'ae':'#83c4a848',active?tint:'#9fceb77e');
 if(active&&fx){const [cx,cy]=P(x,y,h+.25);ctx.fillStyle=gradient(cx,cy,scale*2,tint+'36',tint+'00');ctx.fillRect(cx-scale*2,cy-scale*2,scale*4,scale*4)}
}
function renderTag(s){
 const [x,y]=P(s.x,s.y,s.h+.58),active=s===selected,font=W<560?10:Math.round(constrain(scale*.39,11,15));
 const w=W<560?23:34,h=W<560?17:23;
 ctx.fillStyle=active?s.tint:'#102b23ed';ctx.strokeStyle=s.tint+(active?'ff':'ad');ctx.lineWidth=1;
 ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,4);ctx.fill();ctx.stroke();
 ctx.fillStyle=active?'#0a1e16':s.tint;ctx.font='700 '+font+'px ui-monospace,monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s.code,x,y+1);
 HIT.push({x,y:y+scale*.54,s});
}
function renderAvatar(){
 const {x,y}=actor;
 if(driving){
  const colors=['#93e3b6','#37684f','#214a36','#c0ffda66'];
  diamond(x+.11,y+.11,1.37,.88,.045,'#03100ab0');
  box(x,y,1.2,.72,.11,.32,colors);
  box(x-.12,y,.57,.56,.29,.49,['#709f94','#2d5148','#1a3833','#b9e7c888']);
  for(const side of [-1,1]){box(x-.39,y+side*.36,.19,.15,.045,.20,['#19231e','#090f0b','#080d09','#50685b']);box(x+.39,y+side*.36,.19,.15,.045,.20,['#19231e','#090f0b','#080d09','#50685b']);const a=P(x+.61,y+side*.22,.22);if(fx){ctx.fillStyle=gradient(a[0],a[1],scale*.63,'#ffffb784','#ffffb700');ctx.fillRect(a[0]-scale,a[1]-scale,scale*2,scale*2)}ctx.fillStyle='#fff6b4';ctx.fillRect(a[0]-1,a[1]-1,3,2)}
  return;
 }
 const pos=P(x,y,.09),[px,py]=pos;ctx.beginPath();ctx.ellipse(px,py,scale*.3,scale*.14,0,0,Math.PI*2);ctx.fillStyle='#060d0cc0';ctx.fill();
 if(fx){ctx.fillStyle=gradient(px,py,scale*.58,'#a5ffd45f','#a5ffd400');ctx.fillRect(px-scale,py-scale,scale*2,scale*2)}
 const steps=actor.walking&&fx?Math.sin(now/52)*.11:0;
 for(const d of [-1,1])box(x+d*.082,y+d*steps,.105,.15,.04,.29,['#597e71','#1b4037','#2b5447','#162c26']);
 box(x,y,.34,.24,.27,.62,['#b8f8cf','#568f73','#376755','#b7ffcf70']);
 box(x,y,.23,.225,.62,.83,['#f6e7cb','#c6a389','#917666','#ffe3be8f']);
 box(x,y,.245,.232,.81,.865,['#173a30','#0a2a22','#112e28','#7ee1ae67']);
 const [tx,ty]=P(x,y,1.14);poly([[tx-3,ty-6],[tx+3,ty-6],[tx,ty-1]],'#ebffae');
}
function step(dt){
 const u=(held.has('d')?1:0)-(held.has('a')?1:0),v=(held.has('s')?1:0)-(held.has('w')?1:0);
 let vx=0,vy=0;if(u||v){vx=u+v;vy=v-u}else if(route.length){vx=route[0].x-actor.x;vy=route[0].y-actor.y;if(Math.hypot(vx,vy)<.12){route.shift();if(!route.length&&selected)mark(selected);return}}
 const norm=Math.hypot(vx,vy);actor.walking=norm>.01;
 if(norm){const t=Math.min(route.length?norm:Infinity,(route.length?(driving?17:12):(driving?9.9:5.7))*dt)/norm;moveBy(vx*t,vy*t)}
 const n=nearby(),btn=$('#interact');if(btn.disabled===!!n){btn.disabled=!n;btn.textContent=n?'Enter '+n.code:'Interact'}
}
function moveBy(dx,dy){const nx=constrain(actor.x+dx,-9.8,9.8),ny=constrain(actor.y+dy,-5.65,5.65);if(!solid(nx,actor.y))actor.x=nx;if(!solid(actor.x,ny))actor.y=ny}
function paint(t){
 now=t;step(Math.min(.055,(t-(last||t))/1000));last=t;
 if(W>0&&H>0){paintSky();paintFloor();
  if(route.length&&activeRoute()){let p=P(actor.x,actor.y,.035);for(const a of route){const n=P(a.x,a.y,.035);line(p,n,'#baf8bf8b',1.4);p=n}}
  const objects=[...stations,{x:actor.x,y:actor.y,avatar:true}].sort((a,b)=>a.x+a.y-b.x-b.y);
  for(const s of objects)if(s.avatar)renderAvatar();else renderBuilding(s);
  for(const s of stations){const a=approach(s),[x,y]=P(a.x+.22,a.y,.37);ctx.fillStyle=s.tint;ctx.fillRect(x-1.5,y-3,3,3);ctx.fillStyle='#283e36';ctx.fillRect(x-2.3,y,4.6,Math.max(3,scale*.13));}
  HIT=[];for(const s of stations)renderTag(s);
 }
 requestAnimationFrame(paint);
}
function activeRoute(){return fx||route.length>0}
if(ctx)requestAnimationFrame(paint);
