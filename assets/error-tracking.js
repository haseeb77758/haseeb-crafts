/* Lightweight error capture: stores last 20 JS errors locally only, sends nothing anywhere.
   To enable real reporting later, point HC_ERROR_ENDPOINT at a service (e.g. Sentry) with Abdul's approval. */
(function(){if(window.HC_FLAGS&&!window.HC_FLAGS.errorTracking)return;
function save(m){try{var k='hc-errors',a=JSON.parse(localStorage.getItem(k)||'[]');a.push({t:Date.now(),m:String(m).slice(0,300),p:location.pathname});localStorage.setItem(k,JSON.stringify(a.slice(-20)));}catch(e){}}
window.addEventListener('error',function(e){save(e.message);});
window.addEventListener('unhandledrejection',function(e){save(e.reason);});})();
