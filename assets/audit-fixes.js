/* Haseeb Crafts — audit fixes: footer year, work search/filter. */
(function () {
  'use strict';
  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }
  ready(function () {
    var year = String(new Date().getFullYear());
    document.querySelectorAll('[data-hc-year]').forEach(function (el) { el.textContent = year; });

    document.querySelectorAll('.hc-lw-card img').forEach(function (img) {
      function noPreview() { img.closest('.hc-lw-card').classList.add('is-no-preview'); }
      img.addEventListener('error', noPreview);
      if (img.complete && img.naturalWidth === 0) noPreview();
    });

    var grid = document.getElementById('hcg-grid');
    var search = document.getElementById('hc-work-search');
    var select = document.getElementById('hc-work-category');
    var clear = document.getElementById('hc-work-clear');
    if (!grid || !search || !select) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.hcg-card'));
    var counter = document.querySelector('[data-hcg-counter]');
    var pager = document.querySelector('[data-hcg-pages]');
    var categories = [];
    cards.forEach(function (card) {
      var small = card.querySelector('.hcg-copy small');
      var cat = small ? small.textContent.trim() : '';
      card.setAttribute('data-category', cat.toLowerCase());
      if (cat && categories.indexOf(cat) === -1) categories.push(cat);
    });
    categories.sort(function (a, b) { return a.localeCompare(b); });
    categories.forEach(function (cat) {
      var opt = document.createElement('option');
      opt.value = cat.toLowerCase();
      opt.textContent = cat;
      select.appendChild(opt);
    });
    function apply() {
      var q = search.value.trim().toLowerCase();
      var cat = select.value;
      if (!q && !cat) {
        if (pager) pager.hidden = false;
        if (typeof window.HCG_refresh === 'function') window.HCG_refresh();
        return;
      }
      var shown = 0;
      cards.forEach(function (card) {
        var match = (!cat || card.getAttribute('data-category') === cat) &&
          (!q || card.textContent.toLowerCase().indexOf(q) !== -1);
        card.hidden = !match;
        if (match) shown++;
      });
      if (pager) pager.hidden = true;
      if (counter) counter.textContent = shown === 1 ? 'Showing 1 matching website' :
        'Showing ' + shown + ' matching websites';
    }
    search.addEventListener('input', apply);
    select.addEventListener('change', apply);
    if (clear) clear.addEventListener('click', function () {
      search.value = '';
      select.value = '';
      apply();
      search.focus();
    });
  });
})();
