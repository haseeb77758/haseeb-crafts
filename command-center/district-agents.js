(()=>{'use strict';
 const crew=window.HC_DISTRICT_CREW,workspace=document.getElementById('workspace'),login=document.getElementById('login');
 const card=document.getElementById('district-agent-card');
 if(!crew||!workspace||!login||!card)return;
 const get=id=>document.getElementById(id);
 const fields={badge:get('agent-badge'),name:get('agent-name'),role:get('agent-role'),stage:get('agent-stage'),run:get('agent-run'),guide:get('agent-guide'),result:get('agent-result')};
 if(Object.values(fields).some(x=>!x))return;
 const el=(tag,value)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;return n};
 const numbers=(id,re)=>get(id)?.textContent.trim().match(re);
 const query=(id,selector)=>Array.from(get(id)?.querySelectorAll(selector)??[]);
 const cleanCount=n=>Number.isFinite(n)?n:0;
 const countStatus=(rows,read,allowed)=>{const stats={};for(const k of allowed)stats[k]=0;for(const row of rows){const s=read(row);if(allowed.includes(s))stats[s]++}return stats};
 const summary={
  overview(){
   const metrics=query('metrics','.metric');
   const values=metrics.map(x=>({name:x.querySelector('span,small')?.textContent.trim(),value:x.querySelector('strong')?.textContent.trim()})).filter(x=>x.name&&/^\d+$/.test(x.value??''));
   const leads=query('leads','.item').length;
   const open=query('extension-requests','.item').filter(x=>/\bStatus:\s*pending\b/i.test(x.textContent)).length;
   return ['Daily operations brief',[...(values.length?values.slice(0,5).map(x=>x.name+': '+x.value):['Enquiries loaded: '+leads]),'Pending access requests in the loaded list: '+open,'This is a snapshot of what the dashboard currently has loaded.']];
  },
  combined(){const found=numbers('combined-count',/^(\d+) of (\d+) records/);return ['Workbook view',found?['Visible after filters: '+found[1],'Total in the selected sheet: '+found[2],'This is the saved workbook snapshot, not a live sheet.']:['Workbook totals are not available. Use Refresh in Combined Work and try again.']]},
  gallery(){const m=numbers('gallery-count',/^(\d+) references/);const tagged=query('gallery-grid','article.gallery-card').length;const presentation=!!get('gallery-present')?.checked;return ['Gallery readiness',m?['References shown: '+m[1],'Gallery cards rendered: '+tagged,'Mode: '+(presentation?'Approved showcase only':'All matching references')]:['Gallery data is not ready yet. Wait for the reference list, then run again.']]},
  extensions(){
   const rows=query('extension-requests','.item'),states=['pending','approved','rejected','revoked'];
   const result=countStatus(rows,r=>r.textContent.match(/\bStatus:\s*(pending|approved|rejected|revoked)\b/i)?.[1]?.toLowerCase(),states);
   return ['Access review queue',['Requests loaded: '+rows.length,...states.map(k=>k[0].toUpperCase()+k.slice(1)+': '+result[k]),'No permissions were changed.']];
  },
  leads(){
   const rows=query('leads','.item'),states=['new','contacted','qualified','closed'];
   const result=countStatus(rows,r=>r.querySelector('select')?.value,states);
   return ['Enquiry triage',['Recent enquiries loaded: '+rows.length,...states.map(k=>k[0].toUpperCase()+k.slice(1)+': '+result[k]),'Start with New, then review Qualified. No contact details were copied.']];
  },
  chatbot(){
   const wel=get('chatbot-welcome'),reply=get('chatbot-replies'),flag=get('chatbot-enabled'),warning=!wel||!reply||get('chatbot-save')?.disabled;
   return ['Chatbot settings check',warning?['Settings are unavailable or being saved. Wait for the settings panel to finish loading.']:['Current form: '+(flag?.checked?'Enabled':'Disabled'),'Welcome message: '+(wel.value.trim()?'Present':'Missing'),'Quick replies: '+reply.value.split('\n').filter(x=>x.trim()).length+' (expected: 1–6)','This checks the form; it does not save or publish anything.']];
  },
  seo(){
   const links=query('panel-seo','a[href^="https://"]').length;
   return ['SEO toolkit',['External resource links saved in this panel: '+links,'Suggested order: page indexing, page title and description, then internal links.','No links were visited and no website scan was run.']];
  },
  knowledge(){
   const list=query('entries','.item');
   return ['Knowledge base review',['Entries currently loaded: '+list.length,'Before publishing, verify the answer, language and keywords.','No drafts were edited or published.']];
  },
  webnext(){
   const count=query('panel-webnext','a[href^="https://webnextonline.com/"]').length;
   return ['WebNextOnline resources',['Links to the WebNextOnline site in this panel: '+count,'Use Services, Guides or the Project Calculator through the existing controls.','Private student records remain behind Credential Studio sign-in.']];
  },
  credentials(){
   const connected=!!get('cert-work')&&!get('cert-work').hidden;
   const rows=connected?query('cert-quick-list','.cert-record').length:0;
   return ['Certificate workspace check',[connected?'Credential Studio session: connected in this workspace.':'Credential Studio session: not connected here. Separate sign-in is required for private records.', 'Quick verification matches currently shown: '+cleanCount(rows),'No certificate was looked up, issued, or revoked.']];
  }
 };
 const allowed=id=>Object.hasOwn(crew,id)&&Object.hasOwn(summary,id);
 let active=null;
 function clear(){active=null;card.hidden=true;fields.result.hidden=true;fields.result.replaceChildren()}
 function signedIn(){return !workspace.hidden&&login.hidden}
 function render(title,items){fields.result.replaceChildren(el('h4',title));const ul=el('ul');for(const value of items)ul.append(el('li',value));fields.result.append(ul);fields.result.hidden=false;}
 function run(checklist=false){
  if(!active||card.hidden||!signedIn())return;
  const agent=crew[active];
  const result=checklist?['Review checklist',agent.checks]:summary[active]();render(...result);
  if(!checklist){
   const pattern={overview:/^Enquiries loaded: (\d+)$/,combined:/^Visible after filters: (\d+)$/,gallery:/^References shown: (\d+)$/,extensions:/^Requests loaded: (\d+)$/,leads:/^Recent enquiries loaded: (\d+)$/,chatbot:/^Quick replies: (\d+) \(expected: 1–6\)$/,seo:/^External resource links saved in this panel: (\d+)$/,knowledge:/^Entries currently loaded: (\d+)$/,webnext:/^Links to the WebNextOnline site in this panel: (\d+)$/,credentials:/^Quick verification matches currently shown: (\d+)$/}[active];
   const m=result[1].map(line=>line.match(pattern)).find(Boolean);
   window.dispatchEvent(new CustomEvent('hc-district-brief-ready',{detail:{station:active,count:m?Number(m[1]):null}}));
  }
 }
 window.addEventListener('hc-district-station',e=>{
  if(!signedIn()||!allowed(e.detail?.station))return;
  const id=e.detail.station,a=crew[id];active=id;card.style.setProperty('--agent-tint',a.color);
  fields.badge.textContent=a.name.slice(0,2).toUpperCase();fields.name.textContent=a.name;fields.role.textContent=a.role;fields.stage.textContent='STATION '+(Object.keys(crew).indexOf(id)+1).toString().padStart(2,'0');
  fields.run.textContent=a.verb;fields.result.replaceChildren();fields.result.hidden=true;card.hidden=false;
  if(e.detail.brief){run();fields.name.setAttribute('tabindex','-1');fields.name.focus({preventScroll:true});}
 });
 window.addEventListener('hc-district-agent-clear',clear);
 window.addEventListener('hc-admin-signout',clear);
 fields.run.addEventListener('click',()=>run());
 fields.guide.addEventListener('click',()=>run(true));
})();
