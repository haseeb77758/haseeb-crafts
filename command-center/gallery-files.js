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
    stamp.style.overflowWrap="anywhere";stamp.textContent=(r.source_path?r.source_path+" · ":"")+title(r.folder_id)+" · "+stamp.textContent;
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
    pages(fileAPI+"?select=id,name,category,source_path,folder_id,storage_path,mime_type,size_bytes,created_at&order=created_at.desc,id.desc")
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
function installCloudPanel(){
  const wrap=document.createElement("div");
  wrap.id="hc-cloud";
  wrap.innerHTML=`
    <style>
    #hc-cloud{background:#f4fbf7;color:#103e30;border:1px solid #cce3d7;border-radius:16px;padding:16px;margin-bottom:18px;overflow-wrap:anywhere}
    #hc-cloud header,#hc-cloud .cloud-row{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap}
    #hc-cloud .cloud-link{background:#103e30;color:#fff;border-radius:10px;font-weight:600;text-decoration:none;padding:10px 14px;font-size:14px}
    #hc-cloud .cloud-row{border-bottom:1px solid #dbece2;padding:10px 0;font-size:13px}
    #hc-cloud summary{cursor:pointer;font-weight:600}
    #hc-cloud p{font-size:13px;color:#345d50;margin:10px 0}
    #hc-cloud-list{max-height:320px;overflow:auto;padding-right:6px}
    </style>
    <div class="cloud-row"><strong>☁ &nbsp; TeraBox · My Cloud</strong>
    <a class="cloud-link" href="https://www.terabox.com/main?category=all" target="_blank" rel="noopener noreferrer">Open TeraBox ↗</a></div>
    <p>Manual backup · TeraBox opens separately. Automatic sync is off.</p>
    <div id="hc-snapshot" hidden>
      <div class="cloud-row"><span id="hc-remote-name"></span><button type="button" id="hc-copy-name">Copy folder name</button></div>
      <p id="hc-inventory-info"></p>
      <details><summary>Local project inventory</summary><div id="hc-cloud-list"></div></details>
    </div>`;
  $("files-gallery").prepend(wrap);
  $("hc-copy-name").onclick=async()=>{
    try{await navigator.clipboard.writeText($("hc-remote-name").textContent);msg("Folder name copied.")}
    catch{msg("Select the folder name to copy it.")}
  };
  if(token)refreshCloud();
}
function resetCloud(){
  if(!$("hc-snapshot"))return;
  $("hc-snapshot").hidden=true;
  for(const id of ["hc-remote-name","hc-inventory-info","hc-cloud-list"])$(id).replaceChildren();
}
async function refreshCloud(){
  if(!$("hc-snapshot")||!userId||!token)return;
  const id=userId,epoch=sessionEpoch;
  try{
    const [item]=await api("/rest/v1/hc_backup_inventory?select=projects,snapshot_date,pending_review,duplicates,remote_folder&limit=1");
    if(!item||id!==userId||epoch!==sessionEpoch)return;
    const groups=Object.entries(item.projects).sort(([a],[b])=>a.localeCompare(b));
    let count=0,bytes=0;
    const size=n=>n>=1073741824?(n/1073741824).toFixed(2)+" GiB":n>=1048576?(n/1048576).toFixed(1)+" MiB":Math.ceil(n/1024)+" KiB";
    const list=$("hc-cloud-list");
    list.replaceChildren();
    for(const [name,[total,n]] of groups){
      count+=total;bytes+=n;
      const line=document.createElement("div"),label=document.createElement("span"),value=document.createElement("strong");
      line.className="cloud-row";label.textContent=name;
      value.textContent=total.toLocaleString()+" files · "+size(n);
      line.append(label,value);list.append(line);
    }
    $("hc-remote-name").textContent=item.remote_folder;
    $("hc-inventory-info").textContent="PC scan "+item.snapshot_date+" · "+count.toLocaleString()+" local files · "+size(bytes)+" · "+item.duplicates+" duplicates skipped · "+item.pending_review.toLocaleString()+" to review. Cloud copies unverified.";
    $("hc-snapshot").hidden=false;
  }catch{if(id===userId)resetCloud()}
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
<div class="hc-bar"><button type="button" id="hc-batch">Bulk import files</button><button type="button" id="hc-tree">Import folder</button>
<input type="file" multiple hidden id="hc-many"><input type="file" multiple webkitdirectory hidden id="hc-directory"></div>
<dialog id="hc-bulk" aria-label="Review import">
<h3>Review project folders</h3>
<select id="hc-mode" aria-label="Folder layout"><option value="multiple">Each subfolder is a project</option><option value="single">One project for the entire folder</option></select>
<p id="hc-summary"></p><p class="small">Expand groups to exclude files. Check for private keys and sensitive files before upload. Max 50 MB per file.</p>
<datalist id="hc-folder-options"></datalist><div id="hc-preview"></div><p id="hc-bulk-error" role="alert"></p>
<div class="hc-bar"><button type="button" id="hc-back">Cancel</button><button type="button" id="hc-import">Upload files</button></div></dialog>
<style>
#hc-bulk{width:min(540px,94vw);max-height:88dvh;padding:20px;border:1px solid #bdd9ce;border-radius:17px;background:white;color:#103e30}
#hc-bulk::backdrop{background:#051f2090}
#hc-preview{max-height:42dvh;overflow:auto;padding:4px}
#hc-preview>input,#hc-mode{width:100%;padding:10px;border:1px solid #bdd9ce;border-radius:8px;color:#103e30;background:white}
#hc-preview summary{cursor:pointer;padding:8px 0 15px;overflow-wrap:anywhere}
#hc-preview label{display:flex;align-items:center;gap:8px;overflow-wrap:anywhere}
#hc-preview input[type=checkbox]{width:16px;height:16px;flex:none}
</style>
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
let importing=false,sessionEpoch=0;
const normalize=s=>s.trim().toLowerCase().replace(/[\s._-]+/g," ");
const invalidFolder=s=>!s||s.length>80||/^[\s.]+$|[\x00-\x1f]/.test(s)||["all files","unfiled"].includes(s.toLowerCase());
function planImport(files){
  const dialog=$("hc-bulk"),root=$("hc-preview"),mode=$("hc-mode");
  const groups=new Map();
  const paths=files.map(f=>f.webkitRelativePath||f.name);
  const known=[...folders.map(f=>f.name),"Addas Travels","Noon","Haseeb Crafts","TRT Packaging","Libaas by SH","WebNextOnline","Sohail Crafts","Timeora Watches"].sort((a,b)=>b.length-a.length);
  function infer(path){
    const parts=path.split("/");
    if(parts.length>1){
      const base=parts[0],child=parts[1];
      return mode.value==="single"||parts.length===2?base:child;
    }
    const stem=normalize(path.replace(/\.[^.]+$/,""));
    const match=known.find(n=>stem===normalize(n)||stem.startsWith(normalize(n)+" "));
    if(match)return match;
    const prefix=path.split(/__| - /);
    return prefix.length>1?prefix[0].trim():"Unknown";
  }
  function renderPlan(){
    root.replaceChildren();groups.clear();
    files.forEach((file,i)=>{
      const name=infer(paths[i])||"Unknown",key=name.toLowerCase();
      if(!groups.has(key))groups.set(key,{name,items:[]});
      groups.get(key).items.push(file);
    });
    $("hc-summary").textContent=files.length+" files · "+groups.size+" groups. Edit a name to change its destination.";
    for(const group of groups.values()){
      const section=document.createElement("details"),summary=document.createElement("summary");
      summary.textContent=group.name+" · "+group.items.length+" files";
      section.append(summary);
      const input=document.createElement("input");
      input.value=group.name;input.maxLength=80;input.required=true;input.setAttribute("aria-label","Destination for "+group.name);
      input.setAttribute("list","hc-folder-options");
      group.input=input;
      root.append(input,section);
      section.ontoggle=()=>{
        if(!section.open||section.children.length>1)return;
        for(const f of group.items){
          const label=document.createElement("label"),check=document.createElement("input");
          check.type="checkbox";check.checked=true;
          label.append(check,document.createTextNode(f.webkitRelativePath||f.name));
          section.append(label);
        }
      };
      group.section=section;
    }
  }
  mode.hidden=!files.some(f=>f.webkitRelativePath);
  mode.value="multiple";mode.onchange=renderPlan;
  $("hc-folder-options").replaceChildren(...folders.map(f=>new Option(f.name,f.name)));
  $("hc-bulk-error").textContent="";
  renderPlan();dialog.showModal();
  dialog.onclose=()=>{root.replaceChildren();mode.onchange=null;$("hc-import").onclick=null;dialog.onclose=null};
  $("hc-import").onclick=async()=>{
    const plan=[];
    for(const group of groups.values()){
      const name=group.input.value.trim();
      if(invalidFolder(name)){$("hc-bulk-error").textContent="Use a valid folder name (1–80 characters).";group.input.focus();return}
      const checks=group.section.querySelectorAll("input");
      group.items.forEach((file,i)=>{if(!checks[i]||checks[i].checked)plan.push({file,name})});
    }
    if(!plan.length){$("hc-bulk-error").textContent="Select at least one file.";return}
    dialog.close();await upload(plan.map(x=>x.file),plan);
  };
}
function importFiles(list,force=false){
  if(importing){msg("An upload is already running.");return}
  const files=Array.from(list);
  if(!files.length||!userId)return;
  if(force||(active==="all"&&files.length>1))planImport(files);
  else return upload(files);
}
async function upload(files,plan=null){
  if(importing||!token||!userId)return;
  const errors=[],target=active==="all"?null:active,owner=userId,epoch=sessionEpoch;
  const byName=new Map(folders.map(f=>[f.name.toLowerCase(),f.id]));
  let completed=0;
  importing=true;
  try{
    for(const [i,f] of files.entries()){
      if(epoch!==sessionEpoch)return;
      if(f.size>50*1024*1024){errors.push(f.name+" exceeds 50 MB");continue}
      const safe=f.name.replace(/[^\w.\- ]+/g,"_").slice(0,150);
      const path=owner+"/"+crypto.randomUUID()+"-"+safe;
      try{
        msg("Uploading "+(i+1)+" / "+files.length+" · "+f.name);
        let folder_id=target;
        if(plan){
          const name=plan[i].name,key=name.toLowerCase();
          if(!byName.has(key)){
            const [saved]=await change(folderAPI,"POST",{name});
            byName.set(key,saved.id);
          }
          folder_id=byName.get(key);
        }
        if(epoch!==sessionEpoch)return;
        await api("/storage/v1/object/hc-private-files/"+path,{method:"POST",
          headers:{"Content-Type":f.type||"application/octet-stream","x-upsert":"false"},body:f});
        if(epoch!==sessionEpoch)return;
        const category=f.type.startsWith("video/")?"Video":f.type.startsWith("image/")?"Image":(f.type.includes("pdf")||f.type.startsWith("text/")?"Document":"Other");
        await change(fileAPI,"POST",{folder_id,name:f.name,category,storage_path:path,source_path:f.webkitRelativePath||null,mime_type:f.type,size_bytes:f.size});
        completed++;
      }catch(e){errors.push(f.name+": "+e.message)}
    }
    if(epoch!==sessionEpoch)return;
    active=plan?"all":target;
    $("files-search").value="";
    await load();
    msg(completed+" / "+files.length+" uploaded. "+errors.join(" · "));
  }catch(e){msg(e.message)}
  finally{importing=false}
}
window.addEventListener("hc-admin-session",e=>{token=e.detail?.token||"";userId=e.detail?.userId||"";resetCloud();refreshCloud();load().catch(err=>msg(err.message))});
window.addEventListener("hc-admin-signout",()=>{token="";userId="";rows=[];folders=[];active="all";generation++;sessionEpoch++;resetCloud();$("hc-bulk")?.close();$("hc-dialog")?.close();msg("");render()});
const init=()=>{
  const drop=$("files-drop"),pick=$("files-pick");if(!drop||!pick)return;
  setupFolders();installCloudPanel();
  $("hc-back").onclick=()=>$("hc-bulk").close();
  for(const [trigger,input] of [["hc-batch","hc-many"],["hc-tree","hc-directory"]]){
    $(trigger).onclick=()=>$(input).click();
    $(input).onchange=()=>{importFiles($(input).files,true);$(input).value=""};
  }
  drop.addEventListener("click",()=>pick.click());
  ["dragover","dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();
    if(ev==="drop")importFiles(e.dataTransfer.files)}));
  pick.addEventListener("change",async()=>{try{await importFiles(pick.files)}finally{pick.value=""}});
  $("files-search")?.addEventListener("input",render);
  $("files-refresh")?.addEventListener("click",()=>load().then(()=>msg("")).catch(e=>msg(e.message)))};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();

