/* Command Center Private Files Gallery — integration file.
   Requires: existing session token exposed via window event 'hc-admin-session'
   with detail {token, userId}, and 'hc-admin-signout' to clear.
   Uses window.HC_STUDIO_CONFIG {url, publishableKey}. Private bucket only. */
(()=>{"use strict";
const $=id=>document.getElementById(id);
let token="",userId="",rows=[];
const cfg=()=>window.HC_STUDIO_CONFIG;
const msg=t=>{const el=$("files-message");if(el)el.textContent=t};
async function api(path,options={}){const r=await fetch(cfg().url+path,{...options,cache:"no-store",
  headers:{apikey:cfg().publishableKey,Authorization:"Bearer "+token,...(options.headers||{})}});
  if(!r.ok){let m="";try{const b=await r.json();m=b.message||b.msg||""}catch{}throw Error(m||"Request failed ("+r.status+")")}
  if(options.method==="DELETE")return null;
  return r.status===204?null:r.json()}
const esc=s=>String(s??"");
async function downloadBackup(row,button){
  const owner=userId;
  if(!owner||!token||!row.storage_path.startsWith(owner+"/"))return msg("Please sign in again.");
  button.disabled=true;
  button.textContent="Downloading…";
  msg("Downloading "+row.name);
  try{
    const path=row.storage_path.split("/").map(encodeURIComponent).join("/");
    const response=await fetch(cfg().url+"/storage/v1/object/authenticated/hc-private-files/"+path,{
      cache:"no-store",redirect:"error",
      headers:{apikey:cfg().publishableKey,Authorization:"Bearer "+token}
    });
    if(response.status!==200)throw Error("Download failed ("+response.status+").");
    const file=await response.blob();
    if(file.size!==Number(row.size_bytes))throw Error("Incomplete download. Please retry.");
    if(!token||owner!==userId)return;
    const url=URL.createObjectURL(file.slice(0,file.size,"application/octet-stream"));
    const link=document.createElement("a");
    try{
      link.href=url;
      link.download=row.name;
      document.body.append(link);
      link.click();
      msg("Download started: "+row.name);
    }finally{
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    }
  }catch(e){if(owner===userId)msg(row.name+": "+e.message)}
  finally{button.disabled=false;button.textContent="Download"}
}
function render(){const grid=$("files-grid");if(!grid)return;grid.replaceChildren();
  const q=($("files-search")?.value||"").toLowerCase();
  const list=rows.filter(r=>r.name.toLowerCase().includes(q));
  $("files-count").textContent=list.length+" files · private";
  for(const r of list){const card=document.createElement("article");card.className="gallery-card";
    const body=document.createElement("div");body.className="gallery-card-body";
    const h=document.createElement("h3");h.textContent=esc(r.name);h.title=h.textContent;h.style.overflowWrap="anywhere";
    const small=document.createElement("small");
    const size=Number(r.size_bytes).toLocaleString()+" bytes";
    const saved=new Date(r.created_at).toLocaleString();
    small.textContent=esc(r.category)+" · "+size+" · Private";
    const stamp=document.createElement("small");
    stamp.textContent="Backed up "+saved;
    const acts=document.createElement("div");acts.className="gallery-actions";
    const dl=document.createElement("button");dl.type="button";dl.textContent="Download";
    dl.onclick=()=>downloadBackup(r,dl);
    const del=document.createElement("button");del.type="button";del.textContent="Delete";
    del.onclick=async()=>{if(!confirm(r.name+" delete kar dun?"))return;
      try{await api("/storage/v1/object/hc-private-files",{method:"DELETE",
        headers:{"Content-Type":"application/json"},body:JSON.stringify({prefixes:[r.storage_path]})});
        await api("/rest/v1/hc_private_files?id=eq."+encodeURIComponent(r.id),{method:"DELETE"});
        await load();msg("File delete ho gayi.")}catch(e){msg(e.message)}};
    acts.append(dl,del);body.append(h,small,stamp,acts);card.append(body);grid.append(card)}}
async function load(){if(!token)return;
  rows=await api("/rest/v1/hc_private_files?select=id,name,category,storage_path,mime_type,size_bytes,created_at&order=created_at.desc&limit=500");
  render()}
async function upload(files){if(!token||!userId){msg("Pehle login karo.");return}
  const errors=[];
  for(const f of files){if(f.size>50*1024*1024){errors.push(f.name+" 50 MB se bari hai, skip kar di.");continue}
    const safe=f.name.replace(/[^\w.\- ]+/g,"_").slice(0,180);
    const path=userId+"/"+Date.now()+"-"+safe;
    try{msg("Upload ho rahi hai: "+f.name);
      await api("/storage/v1/object/hc-private-files/"+path,{method:"POST",
        headers:{"Content-Type":f.type||"application/octet-stream","x-upsert":"false"},body:f});
      const category=f.type.startsWith("image/")?"Image":(f.type.includes("pdf")||f.type.startsWith("text/")?"Document":"Other");
      await api("/rest/v1/hc_private_files",{method:"POST",
        headers:{"Content-Type":"application/json",Prefer:"return=representation"},
        body:JSON.stringify({name:f.name,category,storage_path:path,mime_type:f.type,size_bytes:f.size})});
    }catch(e){errors.push(f.name+": "+e.message)}}
  try{await load()}catch(e){errors.push(e.message)}
  msg(errors.length?errors.join(" · "):"Files add ho gayin.")}
window.addEventListener("hc-admin-session",e=>{token=e.detail?.token||"";userId=e.detail?.userId||"";load().catch(err=>msg(err.message))});
window.addEventListener("hc-admin-signout",()=>{token="";userId="";rows=[];render()});
const init=()=>{
  const drop=$("files-drop"),pick=$("files-pick");if(!drop||!pick)return;
  drop.addEventListener("click",()=>pick.click());
  ["dragover","dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();
    if(ev==="drop")upload(e.dataTransfer.files)}));
  pick.addEventListener("change",async()=>{try{await upload(Array.from(pick.files))}finally{pick.value=""}});
  $("files-search")?.addEventListener("input",render);
  $("files-refresh")?.addEventListener("click",()=>load().catch(e=>msg(e.message)))};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
