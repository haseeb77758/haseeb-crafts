(()=>{const $=id=>document.getElementById(id);
const seedTasks=[
["GBP verification video","HASEEB CRAFTS","Pending","Google Business Profile verify karna hai — live video Google ke andar record karna hai."],
["Meta restriction status check","HASEEB CRAFTS","Pending","Account Quality mein review status check karke screenshot bhejna hai."],
["Odoo impersonator recheck","HASEEB CRAFTS","Pending","haseeb-crafts2.odoo.com dobara check karna hai (28 Dec)."],
["Command Center 17 AI Tools live","HASEEB CRAFTS","Pending","Approved change hai, sirf yehi push karke live verify karna hai."],
["Files Gallery bucket fix","Command Center","Pending","Asal Supabase project mein setup run karna hai, upload par Bucket not found aata hai."],
["Pricing / testimonials / LinkedIn link","HASEEB CRAFTS","Pending","Website GEO ke liye ye details Abdul se chahiye, invented nahi lagana."],
["Rankify scan","HASEEB CRAFTS","Pending","Website add karke free scan chalana hai, trial ke din reh gaye hain."],
["Addas + TIMEORA sitemap submit","SEO","Pending","Search Console mein dono sitemap submit karne hain."],
["TIMEORA Rolex-dial watch decision","TIMEORA","Pending","Golden Diamond Classic naam se lagana hai ya nahi, faisla baqi hai."],
["TIMEORA merchant onboarding","TIMEORA","On hold","JazzCash/Easypaisa merchant — Abdul ne kaha tha baad mein karenge."],
["WESPAK office number confirm","WESPAK","Pending","Office No. 6 / 25 / 26 — confirm karke poster/site theek karna hai."],
["WESPAK website mobile verdict","WESPAK","Pending","Mobile par dekh kar verdict dena hai."],
["Libaas carousel/heroes verdict","Libaas By SH","Pending","Phone par dekh kar verdict dena hai."],
["Addas Ramadan video v3 verdict","Addas Travels","Pending","Video dekh kar verdict dena hai."],
["HASEEB CRAFTS promo video verdict","HASEEB CRAFTS","Pending","30s promo dekh kar verdict dena hai."],
["Games playtest verdict","Games","Pending","Midnight Drive, HC Ridge Drive, Shadow Quest phone par test karna hai."],
["Photos TeraBox shift","Storage","In progress","Google Photos export chal raha hai, phir TeraBox upload + verify."],
["GitHub recovery codes regenerate","Security","Pending","Chat mein aaye codes regenerate karke password manager mein rakhne hain."],
["UGC service","HASEEB CRAFTS","On hold","Abdul ne kaha tha UGC abhi nahi karna, pack tayyar hai."],
["67 Boxing promo v2 verdict","67 Boxing","Pending","Video dekh kar verdict dena hai."]];
const seedProjects=[
["HASEEB CRAFTS","haseebcrafts.com","Website, motion graphics, design, AI automation","Instagram @haseeb.crafts1, TikTok @abdul.haseeb6657, Behance, Fiverr","","Active"],
["WESPAK","wespak.org","Website, course posters/videos","","","Active"],
["Libaas By SH","libaasbysh.com","Abaya storefront website","","","Active"],
["TIMEORA","timeoura.com","Watch store, posters, backend (online payment)","","","Active"],
["Addas Travels","addastravels.com","Umrah videos, logo, SEO","","","Active"],
["TRT Packaging","trtpackaging.com","SEO, Search Console","","","Active"],
["WebNextOnline","webnextonline.com","Website work, portfolio, joint videos","","","Active"],
["67 Boxing","67boxing.org","Promo video","","","Active"]];
function load(k,seed,fields){try{const v=JSON.parse(localStorage.getItem(k));if(Array.isArray(v))return v}catch(e){}
 return seed.map((r,i)=>{const o={id:k+i};fields.forEach((f,j)=>o[f]=r[j]||"");return o})}
let tasks=load("hc-tracker-v1",seedTasks,["title","project","status","notes"]);
let projects=load("hc-projects-v1",seedProjects,["name","website","work","social","payment","status"]);
const save=()=>{localStorage.setItem("hc-tracker-v1",JSON.stringify(tasks));localStorage.setItem("hc-projects-v1",JSON.stringify(projects))};
const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let editTask=null,editProj=null;
function renderTasks(){const q=($("tracker-search").value||"").toLowerCase(),st=$("tracker-filter").value;
 const rows=tasks.filter(t=>(!st||t.status===st)&&[t.title,t.project,t.status,t.notes].join(" ").toLowerCase().includes(q));
 $("tracker-count").textContent=tasks.filter(t=>t.status!=="Done").length+" pending / "+tasks.length+" total kaam";
 $("tracker-list").innerHTML=rows.length?rows.map(t=>`<article class="item"><strong>${esc(t.title)}</strong> <span class="small">· ${esc(t.project)} · ${esc(t.status)}</span><p class="small">${esc(t.notes)}</p><button type="button" class="secondary" data-tdone="${t.id}">${t.status==="Done"?"Pending karo":"Done karo"}</button><button type="button" class="secondary" data-tedit="${t.id}">Edit</button><button type="button" class="secondary" data-tdel="${t.id}">Delete</button></article>`).join(""):'<p class="small">Koi kaam nahi mila.</p>'}
function renderProjects(){const q=($("projects-search").value||"").toLowerCase();
 const rows=projects.filter(p=>[p.name,p.website,p.work,p.social,p.payment,p.status].join(" ").toLowerCase().includes(q));
 $("projects-count").textContent=projects.length+" projects · payment sirf wahi likho jo confirm ho";
 $("projects-list").innerHTML=rows.length?rows.map(p=>`<article class="item"><strong>${esc(p.name)}</strong> <span class="small">· ${esc(p.website)} · ${esc(p.status)}</span><p class="small"><b>Kaam:</b> ${esc(p.work)||"—"}<br><b>Social media:</b> ${esc(p.social)||"—"}<br><b>Payment:</b> ${esc(p.payment)||"— (edit karke likho)"}</p><button type="button" class="secondary" data-pedit="${p.id}">Edit</button><button type="button" class="secondary" data-pdel="${p.id}">Delete</button></article>`).join(""):'<p class="small">Koi project nahi mila.</p>'}
function render(){renderTasks();renderProjects()}
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
 if(b.dataset.tdone){const t=tasks.find(x=>x.id===b.dataset.tdone);t.status=t.status==="Done"?"Pending":"Done";save();render()}
 if(b.dataset.tdel&&confirm("Ye kaam delete kar dun?")){tasks=tasks.filter(x=>x.id!==b.dataset.tdel);save();render()}
 if(b.dataset.pdel&&confirm("Ye project delete kar dun?")){projects=projects.filter(x=>x.id!==b.dataset.pdel);save();render()}
 if(b.dataset.tedit){const t=tasks.find(x=>x.id===b.dataset.tedit);editTask=t.id;const f=$("tracker-form");["title","project","status","notes"].forEach(k=>f.elements[k].value=t[k]||"");$("tracker-save").textContent="Update kaam";f.scrollIntoView({block:"nearest"})}
 if(b.dataset.pedit){const p=projects.find(x=>x.id===b.dataset.pedit);editProj=p.id;const f=$("projects-form");["name","website","work","social","payment","status"].forEach(k=>f.elements[k].value=p[k]||"");$("projects-save").textContent="Update project";f.scrollIntoView({block:"nearest"})}});
$("tracker-form").addEventListener("submit",e=>{e.preventDefault();const f=e.target,o={};["title","project","status","notes"].forEach(k=>o[k]=f.elements[k].value.trim());
 if(editTask)Object.assign(tasks.find(x=>x.id===editTask),o);else tasks.unshift({id:"t"+Date.now(),...o});
 editTask=null;f.reset();$("tracker-save").textContent="Kaam add karo";save();render()});
$("projects-form").addEventListener("submit",e=>{e.preventDefault();const f=e.target,o={};["name","website","work","social","payment","status"].forEach(k=>o[k]=f.elements[k].value.trim());
 if(editProj)Object.assign(projects.find(x=>x.id===editProj),o);else projects.unshift({id:"p"+Date.now(),...o});
 editProj=null;f.reset();$("projects-save").textContent="Project add karo";save();render()});
["tracker-search","tracker-filter","projects-search"].forEach(id=>$(id).addEventListener("input",render));
save();render();})();
