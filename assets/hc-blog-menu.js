(() => {
  const trigger = document.querySelector('#pill');
  const menu = document.querySelector('#menu');
  const close = document.querySelector('#menu-x');
  if (!trigger || !menu || !close) return;
  const toggle = (open, restore = false) => {
    trigger.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
    menu.classList.toggle('open', open);
    menu.inert = !open;
    document.body.classList.toggle('no-scroll', open);
    if (open) requestAnimationFrame(() => close.focus());
    if (!open && restore) trigger.focus();
  };
  toggle(false);
  trigger.addEventListener('click', () => toggle(true));
  close.addEventListener('click', () => toggle(false, true));
  menu.addEventListener('click', e => { if (e.target === menu) toggle(false, true); });
  document.addEventListener('keydown', e => {
    if (trigger.getAttribute('aria-expanded') !== 'true') return;
    if (e.key === 'Escape') { e.preventDefault(); toggle(false, true); }
    if (e.key !== 'Tab') return;
    const links = [...menu.querySelectorAll('button, a[href]')];
    if (e.shiftKey && document.activeElement === links[0]) { e.preventDefault(); links.at(-1)?.focus(); }
    else if (!e.shiftKey && document.activeElement === links.at(-1)) { e.preventDefault(); links[0]?.focus(); }
  });
})();
