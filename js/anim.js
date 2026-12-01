/* Aparición con scroll: marca los elementos de cada página y los revela cuando entran en pantalla */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  var cls = document.body.className;
  var SEL;
  if (cls.indexOf('proyecto') > -1) SEL = '.stage .a:not(.costura), .stage .fotoc';
  else if (cls.indexOf('donde') > -1) SEL = '.tit, .d-intro, .col';
  else if (document.querySelector('.hl')) SEL = '.ev > .a:not(.hilo):not(.costura), .nms > .a';
  else if (document.querySelector('.pr')) SEL = '.a.ttl, .a.tx, .a.cit, .a.paso, .a.btn, .a.dib';
  else if (document.querySelector('.portada')) SEL = '.titulo, .intro, .portada .collage, .bloque, .cita, .accesos .etq';
  else return;
  var els = [].slice.call(document.querySelectorAll(SEL));
  if (!els.length) return;
  els.forEach(function (e) { e.classList.add('rv'); });
  var io = new IntersectionObserver(function (entradas) {
    var k = 0;
    entradas.filter(function (e) { return e.isIntersecting; })
      .sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left; })
      .forEach(function (e) {
        e.target.style.setProperty('--rvd', Math.min(k * 0.07, 0.35) + 's'); k++;
        e.target.classList.add('vis'); io.unobserve(e.target);
      });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  els.forEach(function (e) { io.observe(e); });
})();
