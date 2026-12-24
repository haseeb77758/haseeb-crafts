/* Non-blocking intro: first page of a session only, capped well under half a
   second, skipped for reduced motion, and never waits for assets. */
(function () {
  var el = document.getElementById('hc-intro-loader');
  if (!el) return;
  var seen = false;
  try {
    seen = sessionStorage.getItem('hc-intro-seen') === '1';
    sessionStorage.setItem('hc-intro-seen', '1');
  } catch (e) { /* storage unavailable: still cap the duration below */ }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (seen || reduce) { el.remove(); return; }
  var finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    el.classList.add('hc-exit');
    setTimeout(function () { el.remove(); }, 200);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(finish, 120); }, { once: true });
  } else {
    setTimeout(finish, 120);
  }
  setTimeout(finish, 450);
})();
