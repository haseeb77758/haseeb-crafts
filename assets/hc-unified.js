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
