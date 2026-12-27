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
  drawFolders();
  const list=rows.filter(r=>(active==="all"||r.folder_id===active)&&r.name.toLowerCase().includes(q));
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
    const move=document.createElement("button");move.type="button";move.textContent="Move";move.onclick=()=>folderDialog("Move file",r);
    stamp.textContent=title(r.folder_id)+" · "+stamp.textContent;
    acts.append(dl,move,del);body.append(h,small,stamp,acts);card.append(body);grid.append(card)}}
let folders=[],active="all",generation=0;
const folderAPI="/rest/v1/hc_file_folders",fileAPI="/rest/v1/hc_private_files";
const title=id=>id==="all"?"All files":id?folders.find(f=>f.id===id)?.name||"Unfiled":"Unfiled";
function choose(id){
  active=id;
  $("files-search").value="";
  msg("");
  render();
}
function drawFolders(){
  const box=$("hc-folders");
  if(!box)return;
  const counts=new Map();
  for(const row of rows)counts.set(row.folder_id,(counts.get(row.folder_id)||0)+1);
  box.replaceChildren();
  for(const f of [{id:"all"},{id:null},...folders]){
    const button=document.createElement("button");
    button.type="button";
    button.setAttribute("aria-pressed",String(active===f.id));
    button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 7V5a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z"/><path d="M2 10h20"/></svg><span></span><b></b>';
    button.querySelector("span").textContent=title(f.id);
    button.querySelector("b").textContent=f.id==="all"?rows.length:counts.get(f.id)||0;
    button.onclick=()=>choose(f.id);
    box.append(button);
  }
  $("hc-target").textContent="Upload to "+title(active==="all"?null:active);
  $("hc-edit").hidden=$("hc-remove").hidden=!active||active==="all";
  $("hc-remove").disabled=!!counts.get(active);
  $("hc-remove").title=counts.get(active)?"Move files out before deleting this folder":"Delete empty folder";
}
async function pages(url){
  const data=[];
  for(;;){
    const page=await api(url+"&limit=250&offset="+data.length);
    data.push(...page);
    if(page.length<250)return data;
  }
}
async function load(){
  if(!token)return;
  const version=++generation;
  const [groups,files]=await Promise.all([
    pages(folderAPI+"?select=id,name&order=name.asc,id.asc"),
    pages(fileAPI+"?select=id,name,category,folder_id,storage_path,mime_type,size_bytes,created_at&order=created_at.desc,id.desc")
  ]);
  if(version!==generation)return;
  folders=groups;rows=files;
  if(active&&active!=="all"&&!folders.some(f=>f.id===active))active="all";
  render();
}
async function change(url,method,data){
  const result=await api(url,{method,headers:{"Content-Type":"application/json",Prefer:"return=representation"},body:JSON.stringify(data)});
  if(method!=="DELETE"&&!result?.length)throw Error("Nothing changed. Refresh and try again.");
  return result;
}
function folderDialog(mode,row){
  const dialog=$("hc-dialog"),name=$("hc-folder-name"),dest=$("hc-destination");
  const moving=mode==="Move file",id=active,owner=userId;
  $("hc-dialog-heading").textContent=mode;
  $("hc-dialog-info").textContent=moving?row.name:"Enter a project name";
  name.hidden=moving;name.required=!moving;name.value=mode==="Rename folder"?title(id):"";
  dest.hidden=!moving;dest.replaceChildren();
  if(moving){
    for(const f of [{id:null},...folders])if(f.id!==row.folder_id)dest.add(new Option(title(f.id),f.id||""));
  }
  const save=$("hc-save");
  save.textContent=moving?"Move":"Save";
  save.disabled=moving&&!dest.options.length;
  const feedback=$("hc-dialog-status");
  feedback.textContent=save.disabled?"Create a folder first.":"";
  $("hc-folder-form").onsubmit=async e=>{
    e.preventDefault();
    if(save.disabled||!owner||owner!==userId)return;
    const value=name.value.trim();
    if(!moving&&(!value||["all files","unfiled",...folders.filter(f=>mode==="New folder"||f.id!==id).map(f=>f.name.toLowerCase())].includes(value.toLowerCase()))){
      feedback.textContent="Choose a unique folder name.";return;
    }
    save.disabled=true;
    try{
      if(moving){
        const target=dest.value||null;
        await change(fileAPI+"?id=eq."+row.id,"PATCH",{folder_id:target});
        active=target;
      }else{
        const adding=mode==="New folder";
        const [saved]=await change(folderAPI+(adding?"":"?id=eq."+id),adding?"POST":"PATCH",{name:value});
        active=saved.id;
      }
      if(owner!==userId)return;
      $("files-search").value="";
      dialog.close();
      await load();
      msg(moving?"Moved to "+title(active):"Folder saved.");
    }catch(err){if(dialog.open)feedback.textContent=err.message;else msg(err.message)}
    finally{save.disabled=false}
  };
  dialog.showModal();
  (moving?dest:name).focus();
}
function setupFolders(){
  const root=$("files-gallery");
  root.insertAdjacentHTML("afterbegin",`
<style>
#files-gallery .hc-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:14px 0}
#files-gallery .hc-bar strong{margin-right:auto;overflow-wrap:anywhere}
#hc-folders{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(190px,100%),1fr));gap:10px}
#hc-folders button{display:flex;align-items:center;text-align:left;gap:9px;border-radius:13px;padding:14px;background:white;color:#164936;border:1px solid #cce1d6;min-width:0;height:auto;white-space:normal}
#hc-folders button[aria-pressed=true]{background:#103e30;color:white;border-color:#103e30}
#hc-folders button:hover{border-color:#269867}
#hc-folders svg{width:23px;flex:none}
#hc-folders span{flex:1;overflow-wrap:anywhere}
#hc-folders b{font-size:12px;background:#8eb69b38;border-radius:20px;padding:4px 8px}
#hc-dialog{width:min(410px,92vw);border:1px solid #cce1d6;border-radius:18px;padding:22px;background:white;color:#103e30}
#hc-dialog::backdrop{background:#051f2080}
#hc-dialog :is(input,select){width:100%;padding:12px;border-radius:9px;border:1px solid #b8cfc4;background:white;color:#103e30}
#hc-dialog p{overflow-wrap:anywhere}#hc-dialog-status{color:#a22828}
#files-gallery [hidden]{display:none!important}
#files-gallery button:disabled{opacity:.5;cursor:not-allowed}
</style>
<div class="hc-bar"><strong>Project folders</strong><button type="button" id="hc-new">+ New folder</button></div>
<div id="hc-folders"></div>
<div class="hc-bar"><strong id="hc-target"></strong><button type="button" id="hc-edit" hidden>Rename</button><button type="button" id="hc-remove" hidden>Delete empty folder</button></div>
<dialog id="hc-dialog" aria-labelledby="hc-dialog-heading"><form id="hc-folder-form">
<h3 id="hc-dialog-heading"></h3><p id="hc-dialog-info"></p>
<input id="hc-folder-name" aria-label="Folder name" maxlength="80" autocomplete="off" placeholder="Project name">
<select id="hc-destination" aria-label="Destination folder"></select>
<p role="alert" id="hc-dialog-status"></p><div class="hc-bar"><button type="button" id="hc-cancel">Cancel</button><button type="submit" id="hc-save">Save</button></div>
</form></dialog>`);
  $("hc-cancel").onclick=()=>$("hc-dialog").close();
  $("hc-new").onclick=()=>folderDialog("New folder");
  $("hc-edit").onclick=()=>folderDialog("Rename folder");
  $("hc-remove").onclick=async()=>{
    if(!active||active==="all"||rows.some(r=>r.folder_id===active)||!confirm("Delete empty folder "+title(active)+"?"))return;
    try{await change(folderAPI+"?id=eq."+active,"DELETE");active="all";await load();msg("Folder deleted.")}
    catch(e){msg(e.message)}
  };
  drawFolders();
}
async function upload(files){if(!token||!userId){msg("Pehle login karo.");return}
  const errors=[],folder_id=active==="all"?null:active,owner=userId;
  for(const f of files){if(owner!==userId)return;if(f.size>50*1024*1024){errors.push(f.name+" 50 MB se bari hai, skip kar di.");continue}
    const safe=f.name.replace(/[^\w.\- ]+/g,"_").slice(0,180);
    const path=userId+"/"+Date.now()+"-"+safe;
    try{msg("Upload ho rahi hai: "+f.name);
      await api("/storage/v1/object/hc-private-files/"+path,{method:"POST",
        headers:{"Content-Type":f.type||"application/octet-stream","x-upsert":"false"},body:f});
      const category=f.type.startsWith("video/")?"Video":f.type.startsWith("image/")?"Image":(f.type.includes("pdf")||f.type.startsWith("text/")?"Document":"Other");
      await api("/rest/v1/hc_private_files",{method:"POST",
        headers:{"Content-Type":"application/json",Prefer:"return=representation"},
        body:JSON.stringify({folder_id,name:f.name,category,storage_path:path,mime_type:f.type,size_bytes:f.size})});
    }catch(e){errors.push(f.name+": "+e.message)}}
  try{await load()}catch(e){errors.push(e.message)}
  msg(errors.length?errors.join(" · "):"Files add ho gayin.")}
window.addEventListener("hc-admin-session",e=>{token=e.detail?.token||"";userId=e.detail?.userId||"";load().catch(err=>msg(err.message))});
window.addEventListener("hc-admin-signout",()=>{token="";userId="";rows=[];folders=[];active="all";generation++;$("hc-dialog")?.close();msg("");render()});
const init=()=>{
  const drop=$("files-drop"),pick=$("files-pick");if(!drop||!pick)return;
  setupFolders();
  drop.addEventListener("click",()=>pick.click());
  ["dragover","dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();
    if(ev==="drop")upload(e.dataTransfer.files)}));
  pick.addEventListener("change",async()=>{try{await upload(Array.from(pick.files))}finally{pick.value=""}});
  $("files-search")?.addEventListener("input",render);
  $("files-refresh")?.addEventListener("click",()=>load().then(()=>msg("")).catch(e=>msg(e.message)))};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();

