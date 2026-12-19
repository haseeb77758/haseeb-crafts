(()=>{'use strict';
 const crew=window.HC_DISTRICT_CREW,router=window.HC_JARVIS_INTENTS;
 const $=id=>document.getElementById(id);
 const dialog=$('jarvis-desk'),workspace=$('workspace'),login=$('login'),entry=$('cc-jarvis-button');
 if(!crew||!router||!dialog||!workspace||!login||!entry)return;
 const reply=$('jarvis-reply'),form=$('jarvis-form'),input=$('jarvis-command'),mic=$('jarvis-mic'),voice=$('jarvis-voice'),lang=$('jarvis-lang'),read=$('jarvis-repeat'),next=$('jarvis-next'),queueList=$('jarvis-queue'),roster=$('jarvis-roster'),orb=$('jarvis-orb');
 let queue=[],recognition=null,lastSpeech=null,awaiting=null;
 const recog=window.SpeechRecognition||window.webkitSpeechRecognition;
 const tts=typeof window.speechSynthesis!=='undefined'&&typeof window.SpeechSynthesisUtterance==='function';
 const session=()=>!workspace.hidden&&login.hidden;
 const english='Jarvis is ready. Choose an agent, or say “check leads and chat bot.”';
 const current=()=>lang.value;
 function say(message){
  if(!session()||!tts||!voice.checked)return;
  const s=current(),chosen=s==='ur-PK'?message.ur:s==='hi-IN'?message.hi:message.en;
  const voices=speechSynthesis.getVoices(),matching=voices.find(v=>v.lang.toLowerCase().startsWith(s.split('-')[0].toLowerCase()));
  const line=matching||s==='en-US'?chosen??message.en:message.en;
  if(!line)return;
  const u=new SpeechSynthesisUtterance(line);u.lang=matching?.lang||'en-US';u.rate=.96;if(matching)u.voice=matching;
  // Speech output is limited to safe phrases and agent names, never private records or raw commands.
  u.onstart=()=>orb.classList.add('talking');u.onend=u.onerror=()=>orb.classList.remove('talking');
  speechSynthesis.cancel();speechSynthesis.speak(u);
 }
 function report(en,ur,hi,{speak=true,reveal=false}={}){
  lastSpeech={en,ur,hi};reply.textContent=current()==='ur-PK'?ur:current()==='hi-IN'?hi:en;
  if(reveal&&!dialog.open&&session())dialog.showModal();
  if(speak)say(lastSpeech);
 }
 function renderQueue(){
  queueList.replaceChildren();
  for(const id of queue){const chip=document.createElement('li');chip.textContent=crew[id].name;queueList.append(chip)}
  $('jarvis-queue-wrap').hidden=!queue.length;
  next.textContent=queue.length?'Run next: '+crew[queue[0]].name:'No agents queued';
  entry.textContent=queue.length?'Jarvis · '+queue.length:'Jarvis';
 }
 function open(){
  if(!session())return;
  if(!dialog.open)dialog.showModal();input.focus();
 }
 function clear(){queue=[];renderQueue();lastSpeech=null;awaiting=null;input.value='';reply.textContent=english;stopMic();if(tts)speechSynthesis.cancel();orb.classList.remove('talking');if(dialog.open)dialog.close()}
 function stopMic(){
  if(!recognition)return;
  const r=recognition;recognition=null;
  try{r.abort()}catch{}
  mic.textContent='Talk';mic.setAttribute('aria-pressed','false');orb.classList.remove('listening');
 }
 function dispatch(id,brief=true){
  if(!session()||!Object.hasOwn(crew,id))return;
  stopMic();
  const a=crew[id];
  report(
   brief?'Opening '+a.name+' and running the station check.':'Opening '+a.name+'’s station.',
   brief?'میں '+a.name+' کا سیکشن کھول کر چیک چلا رہا ہوں۔':'میں '+a.name+' کا سیکشن کھول رہا ہوں۔',
   brief?'मैं '+a.name+' का स्टेशन खोलकर चेक चला रहा हूँ।':'मैं '+a.name+' का स्टेशन खोल रहा हूँ।',{speak:!brief});
  awaiting=brief?id:null;
  if(dialog.open)dialog.close();
  renderQueue();
  window.dispatchEvent(new CustomEvent('hc-jarvis-route',{detail:{station:id,brief}}));
  if(awaiting===id){awaiting=null;if(brief&&lastSpeech)say(lastSpeech);}
 }
 window.addEventListener('hc-district-brief-ready',e=>{
  const {station,count}=e.detail??{};
  if(!session()||!awaiting||awaiting!==station||!Object.hasOwn(crew,station))return;
  awaiting=null;
  const a=crew[station],n=Number.isInteger(count)&&count>=0&&count<=10000?count:null;
  const units={overview:'enquiries',combined:'visible workbook records',gallery:'visible references',extensions:'access requests',leads:'recent enquiries',chatbot:'quick replies in the form',seo:'resource links',knowledge:'knowledge entries',webnext:'WebNextOnline links',credentials:'verification matches'};
  const en=n===null?a.name+'’s station check is ready.':a.name+' found '+n+' '+units[station]+'. The full check is on screen.';
  const ur=n===null?a.name+' کا چیک تیار ہے۔':a.name+' کے چیک میں '+n+' آئٹمز نظر آئے۔ تفصیل اسکرین پر ہے۔';
  const hi=n===null?a.name+' की रिपोर्ट तैयार है।':a.name+' के चेक में '+n+' आइटम दिखे। रिपोर्ट स्क्रीन पर है।';
  report(en,ur,hi);
 });

 function runNext(){
  if(queue.length)dispatch(queue.shift());
  else report('The queue is empty. Choose an agent to get started.','قطار خالی ہے۔ شروع کرنے کے لیے ایک ایجنٹ چنیں۔','कतार खाली है। शुरू करने के लिए एक एजेंट चुनें।');
 }
 function route(line){
  if(!session())return;
  const result=router.intent(line);
  if(result.kind==='restricted'){report('I can open stations and run read-only checks. Use the original controls yourself to make changes.','میں سیکشن کھول سکتا ہوں اور صرف معلومات کا جائزہ لے سکتا ہوں۔ تبدیلی کے لیے اصل کنٹرول استعمال کریں۔','मैं स्टेशन खोल सकता हूँ और केवल जानकारी पढ़ सकता हूँ। बदलाव के लिए मूल कंट्रोल इस्तेमाल करें।');return}
  if(result.kind==='empty'||result.kind==='unknown'){report('Try “check leads”, “open gallery” or “all agents”. You can also pick an agent below.','مثلاً کہیں: لیڈز دکھاؤ، گیلری کھولو، یا سارے ایجنٹس۔','कहें: लीड दिखाओ, गैलरी खोलो, या सारे एजेंट।');return}
  if(result.kind==='city'){if(dialog.open)dialog.close();report('Back to the city.','واپس شہر میں۔','वापस शहर में।');window.dispatchEvent(new Event('hc-jarvis-city'));return}
  if(result.kind==='roster'){report('All ten agents are listed below. Choose one to run its check.','دسوں ایجنٹ نیچے موجود ہیں۔ چیک کے لیے ایک ایجنٹ چنیں۔','दसों एजेंट नीचे हैं। चेक के लिए कोई एक चुनें।');return}
  if(result.kind==='next'){runNext();return}
  if(result.kind==='queue'){queue=result.ids.slice();renderQueue();report(queue.length+' agents queued. Select Run next to review them one at a time.',queue.length+' ایجنٹ قطار میں ہیں۔ اگلا چلائیں اور نتیجہ دیکھیں۔',queue.length+' एजेंट कतार में हैं। अगला चलाएँ और रिपोर्ट देखें।');return}
  dispatch(result.ids[0],result.brief);
 }
 function startMic(){
  if(!session()||!recog)return;
  if(recognition){stopMic();return;}
  if(tts)speechSynthesis.cancel();
  const r=new recog();recognition=r;r.lang=current();r.continuous=false;r.interimResults=false;r.maxAlternatives=1;
  r.onstart=()=>{mic.textContent='Stop mic';mic.setAttribute('aria-pressed','true');orb.classList.add('listening');reply.textContent='Listening…'};
  r.onresult=e=>{if(recognition!==r||!dialog.open||!session())return;const spoken=e.results[e.resultIndex??0]?.[0]?.transcript?.slice(0,180);stopMic();if(spoken)route(spoken);};
  r.onerror=e=>{if(recognition!==r)return;stopMic();reply.textContent=e.error==='not-allowed'?'Mic access was not granted. Type your command instead.':'Could not recognize speech. You can type your command.';};
  r.onend=()=>{if(recognition===r){stopMic();if(reply.textContent==='Listening…')reply.textContent='Nothing heard. Try again or type your command.';}};
  try{r.start()}catch{stopMic();reply.textContent='Microphone unavailable. Type your command instead.'}
 }
 for(const id of router.all){
  const a=crew[id],b=document.createElement('button'),name=document.createElement('strong'),role=document.createElement('small');b.type='button';b.dataset.jarvisAgent=id;b.style.setProperty('--crew-color',a.color);name.textContent=a.name;role.textContent=a.role;b.append(name,role);b.addEventListener('click',()=>dispatch(id));roster.append(b);
 }
 entry.addEventListener('click',open);window.addEventListener('hc-district-jarvis',open);window.addEventListener('hc-admin-signout',clear);
 form.addEventListener('submit',e=>{e.preventDefault();const line=input.value;input.value='';route(line)});
 dialog.addEventListener('close',()=>{stopMic();input.value=''});
 voice.addEventListener('change',()=>{if(!voice.checked&&tts){speechSynthesis.cancel();orb.classList.remove('talking')}});
 lang.addEventListener('change',()=>{if(lastSpeech)reply.textContent=current()==='ur-PK'?lastSpeech.ur:current()==='hi-IN'?lastSpeech.hi:lastSpeech.en});
 mic.addEventListener('click',startMic);read.addEventListener('click',()=>{if(!lastSpeech){report(english,'جاروس تیار ہے۔ کوئی ایجنٹ چنیں۔','जार्विस तैयार है। कोई एजेंट चुनें।');}else say(lastSpeech)});
 next.addEventListener('click',runNext);
 $('jarvis-all').addEventListener('click',()=>route('all agents'));
 $('jarvis-clear').addEventListener('click',()=>{queue=[];renderQueue();report('Queue cleared. No changes were made.','قطار صاف ہو گئی۔ کوئی تبدیلی نہیں کی گئی۔','कतार साफ़ है। कोई बदलाव नहीं हुआ।')});
 if(!recog){mic.disabled=true;mic.title='Speech input is not supported in this browser';$('jarvis-privacy').textContent='Microphone recognition is not available here. Use typed commands.';}
 if(!tts){voice.disabled=true;voice.checked=false;read.hidden=true;}
 renderQueue();
})();
