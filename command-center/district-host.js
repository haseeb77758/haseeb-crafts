(()=>{'use strict';
 const workspace=document.getElementById('workspace');
 const login=document.getElementById('login');
 const bar=document.getElementById('cc-district-bar');
 const city=document.getElementById('cc-district-view');
 const mount=document.getElementById('cc-district-mount');
 const modeButton=document.getElementById('cc-district-switch');
 const back=document.getElementById('cc-district-back');
 const logout=document.getElementById('cc-district-signout');
 const title=document.getElementById('page-title');
 const legacy=workspace?.querySelector(':scope > .shell');
 if(!workspace||!login||!bar||!city||!mount||!modeButton||!back||!logout||!legacy||!title)return;
 const valid=new Set(['overview','combined','gallery','extensions','leads','chatbot','seo','knowledge','webnext','credentials']);
 const explicit=new URLSearchParams(location.search).get('view');
 let mode='city', frame=null, initialized=false;
 function signedIn(){return !workspace.hidden&&login.hidden}
 function mountCity(){
  if(frame)return;
  frame=document.createElement('iframe');
  frame.title='Haseeb Crafts Command District';
  frame.setAttribute('referrerpolicy','same-origin');
  frame.src='/command-center/district/?embedded=1&crew=1&jarvis=1';
  mount.append(frame);
 }
 function change(next,{focus=false}={}){
  if(!signedIn())return;
  mode=next;
  if(next!=='station')window.dispatchEvent(new Event('hc-district-agent-clear'));
  workspace.classList.toggle('cc-district-active',next!=='classic');
  workspace.classList.toggle('cc-district-show-city',next==='city');
  city.hidden=next!=='city';
  back.hidden=next!=='station';
  modeButton.textContent=next==='classic'?'Game view':'Classic view';
  modeButton.setAttribute('aria-pressed',String(next!=='classic'));
  if(next==='city'){mountCity();if(focus)modeButton.focus({preventScroll:true})}
  if(next==='station'&&focus){title.setAttribute('tabindex','-1');title.focus({preventScroll:true})}
  if(focus)bar.scrollIntoView({block:'start'});
 }
 function announceAgent(station,brief=false){window.dispatchEvent(new CustomEvent('hc-district-station',{detail:{station,brief}}));}
 function section(station,brief=false){
  if(!signedIn()||!valid.has(station))return;
  const tab=legacy.querySelector('.sidebar [data-tab="'+station+'"]');
  if(!tab)return;
  tab.click();change('station',{focus:true});announceAgent(station,brief);
 }
 function sync(){
  if(signedIn()){
   if(initialized)return;
   initialized=true;bar.hidden=false;
   change(valid.has(explicit)?'station':'city');
   if(valid.has(explicit))announceAgent(explicit);
  } else {
   bar.hidden=true;city.hidden=true;initialized=false;workspace.classList.remove('cc-district-active','cc-district-show-city');
   window.dispatchEvent(new Event('hc-district-agent-clear'));
   if(frame){frame.remove();frame=null}
  }
 }
 window.addEventListener('message',e=>{
  if(e.origin!==location.origin||!frame||e.source!==frame.contentWindow||!signedIn()||mode!=='city')return;
  if(e.data?.type==='hc-district-jarvis')window.dispatchEvent(new Event('hc-district-jarvis'));
  if(e.data?.type==='hc-district-open'&&typeof e.data.station==='string')section(e.data.station,e.data.brief===true);
  if(e.data?.type==='hc-district-height'&&Number.isInteger(e.data.height)){
   const height=e.data.height;
   if(height===0)frame.style.removeProperty('height');
   else if(height>=500&&height<=1550)frame.style.height=(height+2)+'px';
  }
 });
 legacy.addEventListener('click',e=>{
  const b=e.target.closest('[data-go],[data-tab]'),station=b?.dataset.go??b?.dataset.tab;
  if(mode==='station'&&signedIn()&&valid.has(station))announceAgent(station);
 });
 window.addEventListener('hc-jarvis-route',e=>{if(signedIn()&&valid.has(e.detail?.station))section(e.detail.station,e.detail.brief===true)});
 window.addEventListener('hc-jarvis-city',()=>{if(signedIn())change('city',{focus:true})});
 modeButton.addEventListener('click',()=>change(mode==='classic'?'city':'classic',{focus:true}));
 back.addEventListener('click',()=>change('city',{focus:true}));
 logout.addEventListener('click',()=>{if(signedIn())document.getElementById('logout')?.click()});
 const observer=new MutationObserver(sync);
 observer.observe(workspace,{attributes:true,attributeFilter:['hidden']});
 observer.observe(login,{attributes:true,attributeFilter:['hidden']});
 sync();
})();
