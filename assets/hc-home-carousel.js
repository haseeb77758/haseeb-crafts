/* Homepage portfolio coverflow carousel — all 74 websites, seamless infinite loop.
   Center card largest/front; desktop shows 5, mobile center + peeking sides.
   Prev / counter / Pause-Play / Next, auto-advance, swipe, side-click centers.
   Wrap is seamless: signed circular distance means 74 -> 01 (and 01 -> 74)
   animates exactly like any other step, with entering/leaving cards sliding
   through the hidden ±3 slot. Only ±3 cards are positioned/rendered and
   images load lazily for the ±4 window (visible + next few preloaded). */
(() => {
  const section = document.querySelector('.hc-live-work');
  if (!section) return;
  const grid = section.querySelector('.hc-lw-grid');
  const cards = [...grid.querySelectorAll('.hc-lw-card')];
  if (cards.length < 3) return;
  const n = cards.length;
  let index = 0, timer = null, paused = false, hovering = false, onScreen = true;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const controls = document.createElement('div');
  controls.className = 'hc-cf-controls';
  controls.innerHTML =
    '<button type="button" class="hc-cf-prev" aria-label="Previous website">Prev</button>' +
    '<span class="hc-cf-count" aria-live="polite"></span>' +
    '<button type="button" class="hc-cf-pause" aria-label="Pause auto-play">Pause</button>' +
    '<button type="button" class="hc-cf-next" aria-label="Next website">Next</button>';
  grid.after(controls);
  const count = controls.querySelector('.hc-cf-count');
  const pauseBtn = controls.querySelector('.hc-cf-pause');
  section.classList.add('hc-cf-on');
  grid.setAttribute('role', 'region');
  grid.setAttribute('aria-label', 'All 74 portfolio websites carousel');

  const pad = v => String(v).padStart(2, '0');
  // Signed circular distance: +1 is always the next card, even across the
  // 74 -> 01 wrap, so the loop never jumps or resets.
  const dist = i => {
    let d = i - index;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    return d;
  };
  function loadWindow() {
    for (let k = -4; k <= 4; k++) {
      const img = cards[(index + k + n) % n].querySelector('img[data-src]');
      if (img) { img.closest('.hc-lw-card').classList.remove('is-no-preview'); img.src = img.dataset.src; img.removeAttribute('data-src'); }
    }
  }
  function layout() {
    const w = innerWidth;
    // Coverflow overlap: [x-offset as fraction of card width, scale, opacity]
    // per distance. ±3 is the hidden staging slot cards slide through.
    const steps = w > 1024
      ? [[0,1,1],[.65,.92,.97],[1.25,.82,.9],[1.78,.72,0]]
      : [[0,1,1],[.60,.88,.94],[1.08,.76,.55],[1.5,.66,0]];
    const cardW = cards[0].offsetWidth;
    cards.forEach((card, i) => {
      const d = dist(i), ad = Math.abs(d);
      if (ad > 3) { // far cards: not rendered at all
        if (card.style.visibility !== 'hidden') {
          card.style.visibility = 'hidden';
          card.style.pointerEvents = 'none';
          card.setAttribute('aria-hidden', 'true');
          card.tabIndex = -1;
          card.classList.remove('is-center');
        }
        return;
      }
      const s = steps[ad];
      card.style.visibility = 'visible';
      card.style.transform = `translateX(${Math.sign(d) * s[0] * cardW}px) translateY(${d === 0 ? -14 : ad === 1 ? 8 : ad === 2 ? 22 : 34}px) scale(${s[1]})`;
      card.style.opacity = String(s[2]);
      card.style.zIndex = String(20 - ad);
      card.style.pointerEvents = ad > 2 ? 'none' : 'auto';
      card.classList.toggle('is-center', d === 0);
      card.setAttribute('aria-hidden', ad > 2 ? 'true' : 'false');
      card.tabIndex = ad > 2 ? -1 : 0;
    });
    count.textContent = `${pad(index + 1)} / ${pad(n)}`;
    loadWindow();
  }
  const go = dir => { index = (index + dir + n) % n; layout(); restart(); };
  function restart() {
    clearInterval(timer);
    if (!paused && !hovering && onScreen && !document.hidden && !reduced)
      timer = setInterval(() => { index = (index + 1) % n; layout(); }, 3750);
  }
  controls.querySelector('.hc-cf-prev').addEventListener('click', () => go(-1));
  controls.querySelector('.hc-cf-next').addEventListener('click', () => go(1));
  pauseBtn.addEventListener('click', () => {
    paused = !paused;
    pauseBtn.textContent = paused ? 'Play' : 'Pause';
    pauseBtn.setAttribute('aria-label', paused ? 'Play auto-play' : 'Pause auto-play');
    restart();
  });
  cards.forEach((card, i) => card.addEventListener('click', e => {
    const d = dist(i);
    if (d !== 0) { // side card: step towards it (keeps loop seamless)
      e.preventDefault();
      index = (index + Math.sign(d) * Math.min(Math.abs(d), 2) + n) % n;
      layout(); restart();
    }
  }));
  section.addEventListener('mouseenter', () => { hovering = true; restart(); });
  section.addEventListener('mouseleave', () => { hovering = false; restart(); });
  let startX = null;
  grid.addEventListener('pointerdown', e => { startX = e.clientX; });
  grid.addEventListener('pointerup', e => {
    if (startX === null) return;
    const dx = e.clientX - startX; startX = null;
    if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
  });
  grid.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });
  if ('IntersectionObserver' in window)
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; restart(); },
      { threshold: .15 }).observe(section);
  document.addEventListener('visibilitychange', restart);
  addEventListener('resize', layout);
  layout(); restart();
})();
