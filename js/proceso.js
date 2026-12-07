/* El proceso: deslizador para comparar el dibujo en tiza con el tapiz final */
(function () {
  'use strict';
  var d = document.querySelector('.dib'), h = d && d.querySelector('.dib-h');
  if (!d || !h) return;
  var suave = !matchMedia('(prefers-reduced-motion: reduce)').matches, pos = 50, tocado = false, anim = 0;
  function poner(v) {
    pos = Math.max(0, Math.min(100, v));
    d.style.setProperty('--pos', pos + '%');
    d.setAttribute('data-lado', pos >= 50 ? '1' : '2');
    h.setAttribute('aria-valuenow', Math.round(pos));
  }
  function desde(e) { var r = h.getBoundingClientRect(); poner((e.clientX - r.left) / r.width * 100); }
  h.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    tocado = true; cancelAnimationFrame(anim); d.classList.add('arrastra');
    try { h.setPointerCapture(e.pointerId); } catch (_) {}
    desde(e);
  });
  h.addEventListener('pointermove', function (e) { if (d.classList.contains('arrastra')) desde(e); });
  function soltar() { d.classList.remove('arrastra'); }
  h.addEventListener('pointerup', soltar); h.addEventListener('pointercancel', soltar);
  h.addEventListener('keydown', function (e) {
    var k = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key];
    if (k) { e.preventDefault(); tocado = true; cancelAnimationFrame(anim); poner(pos + k); }
    else if (e.key === 'Home') { e.preventDefault(); poner(0); } else if (e.key === 'End') { e.preventDefault(); poner(100); }
  });
  /* al llegar a la imagen, el deslizador se mueve solo una vez para mostrar que se puede arrastrar */
  if (suave && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      var t0 = performance.now(), dur = 2600;
      setTimeout(function () {
        if (tocado) return;
        t0 = performance.now();
        (function paso(t) {
          if (tocado) return;
          var k = Math.min(1, (t - t0) / dur);
          poner(50 + Math.sin(k * Math.PI * 2) * 30 * (1 - k * 0.2));
          if (k < 1) anim = requestAnimationFrame(paso); else poner(50);
        })(t0);
      }, 600);
    }, { threshold: 0.6 });
    io.observe(d);
  }
  poner(50);
})();

/* Fotos de los pasos: en pantallas táctiles, un toque alterna entre duotono y color original */
(function () {
  'use strict';
  document.querySelectorAll('.paso .fo').forEach(function (f) {
    f.addEventListener('click', function () { if (!matchMedia('(hover: hover)').matches) f.classList.toggle('ver'); });
  });
})();
