/* Haseeb Crafts blog: topic filter (index) + reading progress / TOC highlight (articles). */
(function () {
  "use strict";

  /* Topic filter */
  var filters = document.querySelectorAll(".hcb-filter");
  if (filters.length) {
    var cards = document.querySelectorAll("#articles [data-category]");
    var count = document.getElementById("hcb-count");
    filters.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var topic = btn.getAttribute("data-filter");
        filters.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
        var shown = 0;
        cards.forEach(function (card) {
          var match = topic === "All guides" || card.getAttribute("data-category") === topic;
          card.hidden = !match;
          if (match) shown++;
        });
        if (count) count.textContent = "Showing " + shown + " of " + cards.length + " guides";
      });
    });
  }

  /* Reading progress + TOC highlight */
  var bar = document.querySelector(".hcb-progress span");
  var tocLinks = document.querySelectorAll(".hcb-toc nav a[href^='#']");
  if (bar || tocLinks.length) {
    var sections = [];
    tocLinks.forEach(function (a) {
      var el = document.getElementById(a.getAttribute("href").slice(1));
      if (el) sections.push({ link: a, el: el });
    });
    var ticking = false;
    function update() {
      ticking = false;
      if (bar) {
        var doc = document.documentElement;
        var max = doc.scrollHeight - window.innerHeight;
        bar.style.width = (max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0) + "%";
      }
      var current = null;
      sections.forEach(function (s) {
        if (s.el.getBoundingClientRect().top <= 140) current = s;
      });
      sections.forEach(function (s) {
        s.link.classList.toggle("hcb-toc-active", s === current);
      });
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }
})();
