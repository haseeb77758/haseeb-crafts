// Public lead intake: disabled until Turnstile secret is set.
const allowed=new Set(["https://haseebcrafts.com","https://www.haseebcrafts.com"]);
Deno.serve(async(req)=>{
 const origin=req.headers.get("origin")||"";
 const headers={"Content-Type":"application/json","Vary":"Origin","Cache-Control":"no-store",...(allowed.has(origin)?{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST,OPTIONS","Access-Control-Allow-Headers":"content-type,apikey"}:{})};
 const out=(status,data)=>new Response(JSON.stringify(data),{status,headers});
 if(!allowed.has(origin))return out(403,{error:"Origin denied"});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return out(405,{error:"Method not allowed"});
 const secret=Deno.env.get("HC_TURNSTILE_SECRET"),url=Deno.env.get("SUPABASE_URL"),serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!secret||!url||!serviceKey)return out(503,{error:"Lead intake is not enabled"});
 try{
  const reader=req.body?.getReader();if(!reader)return out(400,{error:"Missing body"});
  let total=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>12000){await reader.cancel();return out(413,{error:"Request too large"});}chunks.push(value);}
  const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}const body=JSON.parse(new TextDecoder().decode(bytes));
  const field=(key,max)=>typeof body[key]==="string"?body[key].trim().slice(0,max+1):"";
  const name=field("name",100),contact=field("contact",200),service=field("service",150),brief=field("brief",2000),budget=field("budget",150),captcha=field("captcha",2048);
  if(!name||name.length>100||contact.length<3||contact.length>200||!service||service.length>150||!brief||brief.length>2000||budget.length>150||!captcha||captcha.length>2048||body.consent!==true)return out(400,{error:"Invalid form or missing consent"});
  const proof=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:new URLSearchParams({secret,response:captcha}),signal:AbortSignal.timeout(7000)});
  const result=await proof.json();
  if(!proof.ok||!result.success||!["haseebcrafts.com","www.haseebcrafts.com"].includes(result.hostname)||result.action!=="hc_lead")return out(403,{error:"Verification failed"});
  const insert=await fetch(url+"/rest/v1/rpc/hc_submit_lead",{method:"POST",headers:{apikey:serviceKey,Authorization:"Bearer "+serviceKey,"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({p_name:name,p_contact:contact,p_service:service,p_brief:brief,p_budget:budget||null,p_consent:true}),signal:AbortSignal.timeout(7000)});
  if(!insert.ok)return out(503,{error:"Unable to save inquiry"});
  if(await insert.json()!==true)return out(429,{error:"Intake limit reached. Try later or contact us."});
  return out(201,{ok:true});
 }catch{return out(400,{error:"Unable to process request"});}
});