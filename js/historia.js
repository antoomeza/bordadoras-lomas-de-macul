/* Historia del taller: ventanitas de las bordadoras y menú de secciones */
(function () {
  var suave = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Hilos: las puntadas se dibujan solas a medida que se hace scroll ---- */
  (function () {
    if (!suave) return;
    var hilos = [].slice.call(document.querySelectorAll('svg.hilo')).map(function (sv) {
      var ps = [].slice.call(sv.querySelectorAll('path'));
      ps.forEach(function (p) { p.style.strokeDasharray = '1 1'; p.style.strokeDashoffset = '1'; p.style.visibility = 'hidden'; });
      return { sv: sv, ps: ps, n: ps.length, p: 0 };
    });
    if (!hilos.length) return;
    function poner(h, i, local) {
      var p = h.ps[i], rev = p.hasAttribute('data-r');
      if (local <= 0) { p.style.visibility = 'hidden'; return; }
      p.style.visibility = 'visible'; p.style.strokeDashoffset = ((1 - local) * (rev ? -1 : 1)).toFixed(3);
    }
    function actualizar() {
      var vh = window.innerHeight;
      hilos.forEach(function (h) {
        if (!h.sv.getClientRects().length) return;                      /* oculto en celular */
        var r = h.sv.getBoundingClientRect();
        if (r.bottom < -300 && h.p >= 1) return;
        if (r.top > vh + 300 && h.p <= 0) return;
        var p = Math.max(0, Math.min(1, (vh * 0.88 - r.top) / (r.height + vh * 0.3)));
        if (Math.abs(p - h.p) < 0.0005) return;
        var a = Math.max(0, Math.floor(Math.min(p, h.p) * h.n) - 1), b = Math.min(h.n - 1, Math.ceil(Math.max(p, h.p) * h.n) + 1);
        for (var i = a; i <= b; i++) poner(h, i, Math.max(0, Math.min(1, p * h.n - i)));
        h.p = p;
      });
    }
    var raf = 0;
    function pedir() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; actualizar(); }); }
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    actualizar();
  })();

  /* ---- Ventanitas ---- */
  var GRUPOS = [
    ['raquel', 'nancy', 'leonor', 'maria-munoz'],
    ['juana-bagyinka', 'catalina', 'juana-reyes', 'gertrudis', 'rosa', 'maria-duarte']
  ];
  var abierta = null, origen = null, slugAct = null;
  function grupoDe(slug) { for (var i = 0; i < GRUPOS.length; i++) if (GRUPOS[i].indexOf(slug) > -1) return GRUPOS[i]; return null; }
  function nombreDe(slug) { var m = document.getElementById('m-' + slug); return m ? m.getAttribute('aria-label') : ''; }
  function abrir(slug, desde, dir) {
    var m = document.getElementById('m-' + slug);
    if (!m) return;
    if (desde) origen = desde;
    m.classList.remove('desde-der', 'desde-izq');
    var wrap = m.querySelector('.mv-wrap');
    if (dir) m.classList.add(dir === 'der' ? 'desde-der' : 'desde-izq');
    else if (desde && wrap) {                                  /* la ventanita crece desde el botón que la abrió */
      var rb = desde.getBoundingClientRect(), W = Math.min(window.innerWidth - 32, +getComputedStyle(m).getPropertyValue('--W') || 900);
      wrap.style.setProperty('--ox', (rb.left + rb.width / 2 - (window.innerWidth - W) / 2) + 'px');
      wrap.style.setProperty('--oy', (rb.top + rb.height / 2 - Math.max(16, (window.innerHeight - W * 0.6) / 2)) + 'px');
    }
    if (abierta && abierta !== m) { abierta.classList.remove('abierto'); abierta.hidden = true; }
    abierta = m; slugAct = slug;
    m.hidden = false; m.classList.add('abierto');
    document.documentElement.style.overflow = 'hidden';
    m.scrollTop = 0;
    m.querySelector('.mv-x').focus({ preventScroll: true });
  }
  function ir(paso) {
    var g = grupoDe(slugAct); if (!g) return;
    var k = (g.indexOf(slugAct) + paso + g.length) % g.length;
    abrir(g[k], null, paso > 0 ? 'der' : 'izq');
    origen = document.querySelector('[data-m="' + g[k] + '"]') || origen;
  }
  function cerrar() {
    if (!abierta) return;
    abierta.classList.remove('abierto'); abierta.hidden = true; abierta = null; slugAct = null;
    document.documentElement.style.overflow = '';
    if (origen) origen.focus({ preventScroll: true });
  }
  var FL = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M9 2L4 7l5 5"/></svg>';
  var FR = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M5 2l5 5-5 5"/></svg>';
  [].forEach.call(document.querySelectorAll('[data-m]'), function (b) {
    b.addEventListener('click', function () { abrir(b.getAttribute('data-m'), b); });
  });
  [].forEach.call(document.querySelectorAll('.mv'), function (m) {
    m.addEventListener('click', function (e) { if (e.target === m || e.target.classList.contains('mv-wrap')) cerrar(); });
    m.querySelector('.mv-x').addEventListener('click', cerrar);
    var slug = m.id.replace(/^m-/, ''), g = grupoDe(slug);
    if (!g) return;
    var k = g.indexOf(slug);
    var ant = g[(k + g.length - 1) % g.length], sig = g[(k + 1) % g.length];
    var b1 = document.createElement('button'); b1.type = 'button'; b1.className = 'mv-n ant'; b1.innerHTML = FL; b1.setAttribute('aria-label', 'Bordadora anterior: ' + nombreDe(ant));
    var b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'mv-n sig'; b2.innerHTML = FR; b2.setAttribute('aria-label', 'Bordadora siguiente: ' + nombreDe(sig));
    var c = document.createElement('div'); c.className = 'mv-c'; c.setAttribute('aria-hidden', 'true'); c.textContent = (k + 1) + ' / ' + g.length;
    b1.addEventListener('click', function () { ir(-1); }); b2.addEventListener('click', function () { ir(1); });
    m.insertBefore(c, m.firstChild); m.insertBefore(b2, m.firstChild); m.insertBefore(b1, m.firstChild);
  });
  document.addEventListener('keydown', function (e) {
    if (!abierta) return;
    if (e.key === 'Escape') cerrar();
    if (e.key === 'ArrowLeft') ir(-1);
    if (e.key === 'ArrowRight') ir(1);
    if (e.key === 'Tab') {  /* el foco solo circula entre cerrar y las flechas */
      e.preventDefault();
      var cs = [].slice.call(abierta.querySelectorAll('.mv-x, .mv-n')), i = cs.indexOf(document.activeElement);
      cs[(i + (e.shiftKey ? cs.length - 1 : 1)) % cs.length].focus();
    }
  });

  /* Carga anticipada de las formas de las ventanitas, para que no parpadeen al abrir */
  addEventListener('load', function () {
    setTimeout(function () {
      [].forEach.call(document.querySelectorAll('.mv [style*="--f"]'), function (el) {
        var u = /url\(([^)]+)\)/.exec(el.getAttribute('style') || '');
        if (u) { var i = new Image(); i.src = u[1].replace(/^\.\.\//, ''); }
      });
    }, 600);
  });

  /* ---- Menú de secciones y flecha ---- */
  var menu = document.querySelector('.menu');
  var nav = document.getElementById('h-nav'), pild = document.getElementById('h-pildora'), panel = document.getElementById('h-panel'), flecha = document.getElementById('h-flecha');
  var marcas = [].slice.call(pild.querySelectorAll('.h-marca')), items = [].slice.call(panel.querySelectorAll('.h-lista button'));
  var ids = ['s-0', 's-1', 's-2', 's-3', 's-4'], pos = [], actual = -1, ticking = false;
  function mh() { return menu ? menu.getBoundingClientRect().height : 0; }
  function top(el) { return el.getBoundingClientRect().top + window.scrollY; }
  function medir() {
    var m = mh();
    ids.forEach(function (id, k) { var el = document.getElementById(id); pos[k] = k === 0 ? 0 : Math.max(0, top(el) - m - 28); });
  }
  function pintar() {
    ticking = false;
    var y = window.scrollY, ref = y + window.innerHeight * 0.35, i = 0, k;
    for (k = 0; k < pos.length; k++) if (ref >= pos[k] + 28) i = k;
    var fin = document.documentElement.scrollHeight - window.innerHeight;
    var p = (y - pos[i]) / Math.max(1, (i < pos.length - 1 ? pos[i + 1] : fin) - pos[i]);
    items.forEach(function (b, k) {
      b.parentNode.classList.toggle('on', k === i); b.setAttribute('aria-current', k === i ? 'true' : 'false');
      b.parentNode.style.setProperty('--p', k === i ? Math.max(0, Math.min(1, p)).toFixed(3) : (k < i ? 1 : 0));
    });
    marcas.forEach(function (mk, k) { mk.classList.toggle('on', k === i); });
    flecha.classList.toggle('oculta', y + window.innerHeight >= document.documentElement.scrollHeight - 60);
  }
  function pedir() { if (!ticking) { ticking = true; requestAnimationFrame(pintar); } }
  function abrirNav(v) { panel.hidden = !v; nav.classList.toggle('abierto', v); pild.setAttribute('aria-expanded', v ? 'true' : 'false'); if (v) { medir(); pintar(); } }
  pild.addEventListener('click', function () { abrirNav(panel.hidden); });
  document.getElementById('h-cerrar').addEventListener('click', function () { abrirNav(false); pild.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden && !abierta) { abrirNav(false); pild.focus(); } });
  document.addEventListener('click', function (e) { if (!panel.hidden && !nav.contains(e.target)) abrirNav(false); });
  items.forEach(function (b) {
    b.addEventListener('click', function () {
      medir(); var k = +b.getAttribute('data-i');
      window.scrollTo({ top: pos[k], behavior: suave ? 'smooth' : 'auto' });
      abrirNav(false);
    });
  });
  addEventListener('scroll', pedir, { passive: true });
  var t; addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { medir(); pedir(); }, 250); });
  addEventListener('load', function () { setTimeout(function () { medir(); pedir(); }, 300); });
  medir(); pintar();
})();
