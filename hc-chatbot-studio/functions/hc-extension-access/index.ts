const sites=new Set(["https://haseebcrafts.com","https://www.haseebcrafts.com"]);
const hex=/^[a-f0-9]{64}$/;
Deno.serve(async(req)=>{
 const origin=req.headers.get("origin")||"";
 const headers={"Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin",...(sites.has(origin)?{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST,OPTIONS","Access-Control-Allow-Headers":"authorization,apikey,content-type"}:{})};
 const out=(status,data)=>new Response(JSON.stringify(data),{status,headers});
 if(req.method==="OPTIONS")return sites.has(origin)?new Response(null,{status:204,headers}):out(403,{error:"Origin denied"});
 if(req.method!=="POST")return out(405,{error:"Method denied"});
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),anon=Deno.env.get("SUPABASE_ANON_KEY");
 if(!url||!key||!anon)return out(503,{ok:false,state:"offline"});
 const rest=(path,opts={})=>fetch(url+"/rest/v1/"+path,{...opts,headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",...(opts.headers||{})},signal:AbortSignal.timeout(7000)});
 try{
  const reader=req.body?.getReader();if(!reader)return out(400,{error:"Missing body"});
  let size=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>2048){await reader.cancel();return out(413,{error:"Body too large"});}chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  const b=JSON.parse(new TextDecoder().decode(bytes));
  if(b.action==="pair"){
   if(!sites.has(origin)||typeof b.pair!=="string"||!hex.test(b.pair))return out(400,{error:"Invalid pairing"});
   const auth=req.headers.get("authorization");if(!auth?.startsWith("Bearer "))return out(401,{error:"Sign in required"});
   const u=await fetch(url+"/auth/v1/user",{headers:{apikey:anon,Authorization:auth},signal:AbortSignal.timeout(7000)});
   if(!u.ok)return out(401,{error:"Invalid session"});
   const user=await u.json();if(!user.id||!user.email_confirmed_at||user.is_anonymous)return out(403,{error:"Verified email required"});
   const r=await rest("hc_extension_devices",{method:"POST",body:JSON.stringify({device_hash:b.pair,user_id:user.id}),headers:{Prefer:"return=minimal"}});
   return r.ok?out(201,{ok:true}):out(409,{error:"Pairing unavailable. Start a new connection from the extension."});
  }
  if(!["check","logout"].includes(b.action)||typeof b.token!=="string"||!hex.test(b.token))return out(400,{ok:false,state:"signedout"});
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(b.token))),x=>x.toString(16).padStart(2,"0")).join("");
  const filter="device_hash=eq."+hash;
  if(b.action==="logout"){const r=await rest("hc_extension_devices?"+filter,{method:"DELETE"});return r.ok?out(200,{ok:true,state:"signedout"}):out(503,{ok:false,state:"offline"});}
  const d=await rest("hc_extension_devices?select=user_id,expires_at&"+filter+"&limit=1");
  if(!d.ok)return out(503,{ok:false,state:"offline"});
  const device=(await d.json())[0];if(!device)return out(200,{ok:false,state:"linking"});if(Date.parse(device.expires_at)<=Date.now())return out(401,{ok:false,state:"signedout"});
  const a=await rest("hc_extension_requests?select=status,display_name,expires_at&user_id=eq."+encodeURIComponent(device.user_id)+"&extension_id=eq.maps-lead-finder&limit=1");
  if(!a.ok)return out(503,{ok:false,state:"offline"});
  const row=(await a.json())[0];let state=row?.status||"unregistered";if(state==="approved"&&row.expires_at&&Date.parse(row.expires_at)<=Date.now())state="expired";if(state==="revoked"||state==="rejected")state="blocked";
  return out(200,{ok:state==="approved",state,name:row?.display_name||"",expires:row?.expires_at?Date.parse(row.expires_at):0});
 }catch{return out(503,{ok:false,state:"offline"});}
});