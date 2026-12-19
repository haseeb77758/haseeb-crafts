'use strict';
window.HC_JARVIS_INTENTS=(()=>{
 const routes=Object.freeze({
  overview:['atlas','operations','overview','daily brief','dashboard','آپریشن','جائزہ','ऑपरेशन'],
  combined:['ledger','combined work','work register','workbook','projects','projects ka','کمبائنڈ','پروجیکٹ','प्रोजेक्ट','वर्कबुक'],
  gallery:['muse','reference gallery','gallery','design references','گيلری','گیلری','ڈیزائن','गैलरी'],
  extensions:['gatekeeper','extensions','extension access','access requests','ایکسٹینشن','اجازت','एक्सटेंशन'],
  leads:['scout','leads','lead','enquiry','enquiries','inquiries','لیڈز','لیڈ','انکوائری','लीड','लीड्स'],
  chatbot:['echo','chatbot','chat bot','quick replies','چیٹ بوٹ','चैटबॉट','चैट बॉट'],
  seo:['index','seo','important links','keyword tools','search console','ایس ای او','لنکس','एस ई ओ','एसईओ'],
  knowledge:['scribe','knowledge base','knowledge','faqs','faq','معلومات','سوال جواب','नॉलेज','एफएक्यू'],
  webnext:['nexus','webnextonline','webnext online','webnext','project calculator','ویب نیکسٹ','वेब नेक्स्ट'],
  credentials:['seal','certificates','certificate','credentials','سرٹیفیکیٹ','سرٹیفکیٹ','सर्टिफिकेट','प्रमाणपत्र']
 });
 const all=Object.keys(routes);
 const blocked=['publish','approve','revoke','delete','send','reject','disable','issue certificate','issue a certificate','save changes','remove access','allow access','run shell','shutdown','password','secret','پاس ورڈ','منظور کرو','حذف','شائع','بھیج','بند کرو','ڈیلیٹ','جاری کرو','पब्लिश','डिलीट','भेज','पासवर्ड','अप्रूव','منظور','kar do issue','bhej do','bhejo'];
 const groups=['all agents','all stations','all checks','check all','saare agents','sare agents','sab agents','saray agents','sare check','sab check','saare station','تمام ایجنٹس','تمام ایجنٹ','سارے ایجنٹس','سارے ایجنٹ','सारे एजेंट','सभी एजेंट'];
 const city=['back to city','go back','open city','show city','city kholo','wapis city','wapas city','شہر دکھاؤ','شہر واپس','वापस शहर','सिटी खोलो'];
 const roster=['agents list','agent list','show agents','list agents','team list','agents dikhao','agents batao','ایجنٹس دکھاؤ','एजेंट दिखाओ'];
 const next=['next','next agent','agla','agla agent','agli','اگلا','اگلا ایجنٹ','अगला','अगला एजेंट'];
 const norm=x=>String(x??'').normalize('NFKC').toLocaleLowerCase('en').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
 const has=(s,p)=>(' '+s+' ').includes(' '+norm(p)+' ');
 function intent(line){
  const s=norm(String(line??'').slice(0,180));
  if(!s)return {kind:'empty'};
  if(blocked.some(p=>has(s,p)))return {kind:'restricted'};
  if(next.includes(s)||s==='jarvis next agent')return {kind:'next'};
  if(city.some(p=>has(s,p)))return {kind:'city'};
  if(roster.some(p=>has(s,p)))return {kind:'roster'};
  if(groups.some(p=>has(s,p)))return {kind:'queue',ids:[...all]};
  const matched=[];for(const [id,aliases] of Object.entries(routes)){
   const indexes=aliases.filter(a=>has(s,a)).map(a=>(' '+s+' ').indexOf(' '+norm(a)+' '));
   if(indexes.length)matched.push([id,Math.min(...indexes)]);
  }
  // Multi-word tools belong to their specialist, not the generic Projects route.
  if(has(s,'project calculator')){const i=matched.findIndex(x=>x[0]==='combined');if(i>=0&&!has(s,'workbook')&&!has(s,'ledger')&&!has(s,'projects'))matched.splice(i,1);}
  const ids=matched.sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
  if(!ids.length)return {kind:'unknown'};
  if(ids.length>1)return {kind:'queue',ids};
  return {kind:'station',ids,brief:!['open','kholo','کھولو','खोलो'].some(p=>has(s,p))||['check','brief','summary','status','count','batao','dekho','بتاؤ','دیکھو','बताओ'].some(p=>has(s,p))};
 }
 return Object.freeze({intent,all:Object.freeze(all)});
})();
