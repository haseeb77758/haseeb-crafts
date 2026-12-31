/* Unified navbar: transparent over hero; glass dark blur bar once scrolled. */
(() => {
  const hd = document.querySelector('#hd');
  if (!hd) return;
  hd.classList.remove('pm');
  let ticking = false;
  const update = () => {
    hd.classList.toggle('hc-scrolled', window.scrollY > 24);
    ticking = false;
  };
  update();
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
})();

/* Happy New Year 2027 strip + party poppers (homepage only, auto-hides after Jan 2027). */
(() => {
  if (!/^\/(index\.html)?$/.test(location.pathname)) return;
  if (new Date() > new Date('2027-01-31T23:59:59+05:00')) return;
  if (sessionStorage.getItem('hc-ny2027-closed')) return;
  const css = document.createElement('style');
  css.textContent = `
  #hc-ny-strip{position:fixed;top:0;left:0;right:0;z-index:99990;display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;padding:9px 48px;background:linear-gradient(90deg,#04140b,#0a2e18 45%,#04140b);color:#fff;font:600 15px/1.3 system-ui,sans-serif;text-align:center;border-bottom:2px solid #49ff00;box-shadow:0 4px 24px rgba(0,0,0,.35)}
  #hc-ny-strip .hc-ny-big{font-weight:900;letter-spacing:.04em}
  #hc-ny-strip .hc-ny-big b{color:#49ff00}
  #hc-ny-strip .hc-ny-sub{opacity:.85;font-weight:500}
  #hc-ny-strip a{background:#49ff00;color:#04140b;text-decoration:none;font-weight:800;padding:5px 16px;border-radius:999px}
  #hc-ny-strip button{position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:0;color:#fff;font-size:20px;cursor:pointer;line-height:1;padding:6px}
  body.hc-ny-on{padding-top:46px}
  body.hc-ny-on #hd{top:46px!important}
  #hc-ny-canvas{position:fixed;inset:0;z-index:99989;pointer-events:none}
  .hc-ny-popper{position:fixed;z-index:99991;font-size:44px;pointer-events:none;animation:hc-ny-pop .7s ease-out both}
  @keyframes hc-ny-pop{0%{transform:scale(.4) rotate(var(--r));opacity:0}60%{transform:scale(1.25) rotate(var(--r));opacity:1}100%{transform:scale(1) rotate(var(--r));opacity:1}}
  @media(max-width:640px){#hc-ny-strip{font-size:13px;padding:8px 40px;gap:8px}#hc-ny-strip .hc-ny-sub{display:none}#hc-ny-strip a{display:none}body.hc-ny-on{padding-top:42px}body.hc-ny-on #hd{top:42px!important}.hc-ny-popper{font-size:32px}}`;
  document.head.appendChild(css);
  const strip = document.createElement('div');
  strip.id = 'hc-ny-strip';
  strip.innerHTML = '<span class="hc-ny-big">🎉 HAPPY NEW YEAR <b>2027</b></span><span class="hc-ny-sub">New Year, New Creations — Haseeb Crafts</span><a href="/contact/">Start Your Project</a><button aria-label="Close">×</button>';
  document.body.appendChild(strip);
  document.body.classList.add('hc-ny-on');
  strip.querySelector('button').onclick = () => {
    strip.remove(); document.body.classList.remove('hc-ny-on');
    sessionStorage.setItem('hc-ny2027-closed', '1');
  };
  /* Party poppers: top corners + sides only, confetti never crosses the centre/face area. */
  const poppers = [
    ['6px', '52px', 'auto', 'auto', '35deg'], ['auto', '52px', '6px', 'auto', '-35deg'],
    ['2px', '38%', 'auto', 'auto', '70deg'], ['auto', '38%', '2px', 'auto', '-70deg']
  ];
  poppers.forEach(([l, t, r, b, rot]) => {
    const p = document.createElement('div');
    p.className = 'hc-ny-popper'; p.textContent = '🎉';
    p.style.cssText = `left:${l};top:${t};right:${r};bottom:${b};--r:${rot}`;
    document.body.appendChild(p);
    setTimeout(() => { p.style.transition = 'opacity .8s'; p.style.opacity = '0'; }, 2600);
    setTimeout(() => p.remove(), 3500);
  });
  const cv = document.createElement('canvas');
  cv.id = 'hc-ny-canvas'; document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const W = () => cv.width = innerWidth, H = () => cv.height = innerHeight;
  W(); H();
  const colors = ['#49ff00', '#ffd700', '#ffffff', '#8eb69b', '#ff5e8a', '#4dc9ff'];
  const parts = [];
  const burst = (x, y, dir) => {
    for (let i = 0; i < 90; i++) {
      const a = (Math.random() * 70 - 35) * Math.PI / 180;
      const sp = 3 + Math.random() * 6;
      parts.push({ x, y, vx: Math.cos(a) * sp * dir, vy: -Math.abs(Math.sin(a)) * sp - 3,
        s: 4 + Math.random() * 6, c: colors[i % colors.length],
        rot: Math.random() * 6.28, vr: (Math.random() - .5) * .3, life: 110 + Math.random() * 60 });
    }
  };
  burst(30, 90, 1); burst(innerWidth - 30, 90, -1);
  setTimeout(() => { burst(16, innerHeight * .42, 1); burst(innerWidth - 16, innerHeight * .42, -1); }, 450);
  const sideLimit = () => innerWidth * 0.18;
  (function tick() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    let alive = false;
    for (const p of parts) {
      if (p.life-- <= 0) continue;
      alive = true;
      p.x += p.vx; p.y += p.vy; p.vy += 0.22; p.vx *= 0.985; p.rot += p.vr;
      /* Keep confetti on the sides / top: bounce back before the centre face area. */
      if (p.x > sideLimit() && p.x < innerWidth - sideLimit()) {
        p.vx = (p.x < innerWidth / 2 ? -1 : 1) * Math.abs(p.vx || 2);
        p.x = p.x < innerWidth / 2 ? sideLimit() : innerWidth - sideLimit();
      }
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, p.life / 40); ctx.fillStyle = p.c;
      ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
    }
    if (alive) requestAnimationFrame(tick); else cv.remove();
  })();
})();

/* Navbar one-line fix: keep all links on a single row on desktop. */
(() => {
  const st = document.createElement('style');
  st.textContent = `
  @media(min-width:981px){
    #hd .hd-nav ul{display:flex!important;flex-wrap:nowrap!important;align-items:center;gap:clamp(8px,.85vw,16px)!important}
    #hd .hd-nav li{flex:none!important}
    #hd .hd-nav a{white-space:nowrap!important;font-size:clamp(.6rem,.68vw,.74rem)!important;letter-spacing:.06em!important;padding:8px 1px!important}
  }`;
  document.head.appendChild(st);
})();
