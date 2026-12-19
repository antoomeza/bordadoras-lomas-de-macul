/* El archivo: vista "explorar" (lienzo que se arrastra) y vista "categorías" (rejilla con filtros). */
(function () {
  'use strict';

  var TODOS = (window.BORDADOS || []).filter(function (b) { return b.img; });
  var ORDEN = window.ORDEN_CATEGORIAS || {};
  var EJES = [
    { k: 'a', clave: 'autora', nombre: 'autora' },
    { k: 'd', clave: 'decada', nombre: 'año' },
    { k: 't', clave: 'tematica', nombre: 'temática' },
    { k: 'l', clave: 'localidad', nombre: 'localidad' }
  ];
  var $ = function (id) { return document.getElementById(id); };
  var body = document.body, plano = $('plano'), explorar = $('explorar'), rejilla = $('rejilla'), vacio = $('vacio');
  var catsEl = $('cats'), subsEl = $('subs');
  var modo = 'explorar';
  var filtros = {}; EJES.forEach(function (e) { filtros[e.k] = []; });
  var abierta = null;

  /* ---------- fichas de los bordados (dos juegos: explorar y categorías) ---------- */
  function crear(b) {
    var t = document.createElement('button');
    t.type = 'button'; t.className = 'bordado'; t.setAttribute('data-c', b.c);
    t.setAttribute('aria-label', (b.n || 'Sin título') + (b.a ? ', ' + b.a : ''));
    var im = new Image(); im.alt = ''; im.decoding = 'async'; im.draggable = false;
    im.src = 'assets/archivo/miniatura/' + b.c + '.webp';
    t.appendChild(im); return t;
  }
  var celdas = {};
  TODOS.forEach(function (b) {
    var t = crear(b);
    t.style.left = b.e[0] + 'px'; t.style.top = b.e[1] + 'px'; t.style.width = b.e[2] + 'px'; t.style.height = b.e[3] + 'px';
    plano.appendChild(t);
    var g = crear(b); rejilla.appendChild(g); celdas[b.c] = g;
  });
  var porCodigo = {}; TODOS.forEach(function (b) { porCodigo[b.c] = b; });
  var yaPrecargadas = {};
  function precargarObra(e) { var t = e.target.closest && e.target.closest('.bordado'); if (!t) return; var c = t.getAttribute('data-c'); if (yaPrecargadas[c]) return; yaPrecargadas[c] = 1; precargar(c); }
  plano.addEventListener('pointerover', precargarObra); rejilla.addEventListener('pointerover', precargarObra);

  /* ---------- EXPLORAR: lienzo de 2905 x 1874 que se recorre arrastrando ---------- */
  var ANCHO = 2905, ALTO = 1874, MARGEN = 28, esc = 1, px = 0, py = 0, vx = 0, vy = 0, inercia = 0, yaCentrado = false;
  /* caja que ocupan los bordados en el lienzo (el recorrido llega justo hasta sus bordes, con un margen parejo) */
  var CAJA = TODOS.reduce(function (r, b) {
    return [Math.min(r[0], b.e[0]), Math.min(r[1], b.e[1]), Math.max(r[2], b.e[0] + b.e[2]), Math.max(r[3], b.e[1] + b.e[3])];
  }, [1e9, 1e9, -1e9, -1e9]);
  function calcularEscala() { esc = Math.max(0.7, Math.min(2.1, window.innerWidth / 1440 * 1.4)); }
  function altoBarra() { var r = $('barra').getBoundingClientRect(); return Math.max(0, r.bottom); }
  function rango() {
    var W = window.innerWidth, H = window.innerHeight, top = altoBarra(), m = MARGEN;
    var x0 = CAJA[0] * esc - m, x1 = CAJA[2] * esc + m - W, y0 = CAJA[1] * esc - top - m, y1 = CAJA[3] * esc + m - H;
    if (x1 < x0) x0 = x1 = (x0 + x1) / 2;
    if (y1 < y0) y0 = y1 = (y0 + y1) / 2;
    return { x0: x0, x1: x1, y0: y0, y1: y1 };
  }
  function aplicar() {
    var l = rango();
    px = Math.max(l.x0, Math.min(l.x1, px)); py = Math.max(l.y0, Math.min(l.y1, py));
    plano.style.transform = 'translate3d(' + (-px) + 'px,' + (-py) + 'px,0) scale(' + esc + ')';
  }
  function centrar() { calcularEscala(); var l = rango(); px = (l.x0 + l.x1) / 2; py = l.y0; aplicar(); yaCentrado = true; }

  var arr = null, hubo = false;
  explorar.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    cancelAnimationFrame(inercia);
    arr = { x: e.clientX, y: e.clientY, px: px, py: py, id: e.pointerId, t: performance.now(), mx: e.clientX, my: e.clientY, mover: false };
    hubo = false; vx = vy = 0;
  });
  explorar.addEventListener('pointermove', function (e) {
    if (!arr || e.pointerId !== arr.id) return;
    var dx = e.clientX - arr.x, dy = e.clientY - arr.y;
    if (!arr.mover && Math.hypot(dx, dy) > 6) {
      arr.mover = true; hubo = true; explorar.classList.add('arrastrando');
      try { explorar.setPointerCapture(e.pointerId); } catch (_) {}
    }
    if (!arr.mover) return;
    var ahora = performance.now(), dt = Math.max(1, ahora - arr.t);
    vx = (arr.mx - e.clientX) / dt * 16; vy = (arr.my - e.clientY) / dt * 16;
    arr.mx = e.clientX; arr.my = e.clientY; arr.t = ahora;
    px = arr.px - dx; py = arr.py - dy; aplicar();
  });
  function soltar(e) {
    if (!arr || e.pointerId !== arr.id) return;
    var movio = arr.mover; arr = null; explorar.classList.remove('arrastrando');
    if (movio) deslizar();
  }
  explorar.addEventListener('pointerup', soltar);
  explorar.addEventListener('pointercancel', soltar);
  function deslizar() {
    vx *= 0.96; vy *= 0.96;
    if (Math.abs(vx) < 0.15 && Math.abs(vy) < 0.15) return;
    px += vx; py += vy; aplicar(); vx *= 0.94; vy *= 0.94;
    inercia = requestAnimationFrame(deslizar);
  }
  explorar.addEventListener('wheel', function (e) {
    e.preventDefault(); cancelAnimationFrame(inercia);
    var k = e.deltaMode === 1 ? 16 : 1;
    px += e.deltaX * k; py += e.deltaY * k; aplicar();
  }, { passive: false });
  explorar.addEventListener('click', function (e) {
    if (hubo) { hubo = false; e.preventDefault(); return; }
    var t = e.target.closest('.bordado'); if (!t) return;
    abrir(t.getAttribute('data-c'), t);
  });

  /* ---------- CATEGORÍAS: filtros y rejilla ---------- */
  var LECTURA = TODOS.slice().sort(function (a, b) {
    return (Math.round(a.f[1] / 25) - Math.round(b.f[1] / 25)) || (a.f[0] - b.f[0]);
  });
  function pasa(b) {
    for (var i = 0; i < EJES.length; i++) {
      var s = filtros[EJES[i].k];
      if (s.length && s.indexOf(b[EJES[i].k]) < 0) return false;
    }
    return true;
  }
  function visibles() { return LECTURA.filter(pasa); }

  function disponer() {
    var W = document.documentElement.clientWidth;
    var mg = W >= 900 ? 40 : 20;
    var disp = W - 2 * mg, GAP = 16;
    var cols = W >= 1800 ? 7 : W >= 1440 ? 6 : Math.max(2, Math.round((disp + GAP) / 208));
    var tw = (disp - GAP * (cols - 1)) / cols;
    var alto = []; for (var i = 0; i < cols; i++) alto.push(0);
    var vis = {}; visibles().forEach(function (b) { vis[b.c] = true; });
    LECTURA.forEach(function (b) {
      var g = celdas[b.c];
      g.style.width = tw + 'px'; g.style.height = (tw / b.r) + 'px';
      if (!vis[b.c]) { g.classList.add('oculto'); g.tabIndex = -1; return; }
      var c = 0; for (var j = 1; j < cols; j++) if (alto[j] < alto[c]) c = j;
      g.classList.remove('oculto'); g.tabIndex = 0;
      g.style.transform = 'translate(' + (mg + c * (tw + GAP)) + 'px,' + alto[c] + 'px)';
      alto[c] += tw / b.r + 22;
    });
    rejilla.style.height = Math.max.apply(null, alto) + 'px';
    var n = Object.keys(vis).length;
    vacio.hidden = n > 0;
    return n;
  }

  /* barra: categorías, subcategorías y contador */
  var chips = {}, estadoNum, btnLimpiar;
  function chip(texto, clase) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (clase ? ' ' + clase : '');
    var s = document.createElement('span'); s.textContent = texto; b.appendChild(s); return b;
  }
  EJES.forEach(function (e) {
    var c = chip(e.nombre); c.setAttribute('aria-expanded', 'false');
    c.addEventListener('click', function () { abierta = (abierta === e.k) ? null : e.k; actualizar(); });
    chips[e.k] = c; catsEl.appendChild(c);
  });
  var estado = document.createElement('div'); estado.className = 'estado';
  estadoNum = document.createElement('span');
  btnLimpiar = chip('limpiar'); btnLimpiar.hidden = true;
  btnLimpiar.addEventListener('click', function () { EJES.forEach(function (e) { filtros[e.k] = []; }); actualizar(); });
  estado.appendChild(estadoNum); estado.appendChild(btnLimpiar); catsEl.appendChild(estado);

  function pintarSubs() {
    subsEl.innerHTML = '';
    if (!abierta) { subsEl.classList.remove('abierta'); return; }
    var e = EJES.filter(function (x) { return x.k === abierta; })[0];
    (ORDEN[e.clave] || []).forEach(function (v) {
      if (!TODOS.some(function (b) { return b[e.k] === v; })) return;      // solo categorías que tienen bordados
      var c = chip(e.k === 'd' ? v.replace(/^(\d{4})s$/, '$1') : v, filtros[e.k].indexOf(v) >= 0 ? 'sel' : '');
      c.addEventListener('click', function () {
        var i = filtros[e.k].indexOf(v);
        if (i >= 0) filtros[e.k].splice(i, 1); else filtros[e.k].push(v);
        actualizar();
      });
      subsEl.appendChild(c);
    });
    subsEl.classList.add('abierta');
  }
  function actualizar() {
    EJES.forEach(function (e) {
      chips[e.k].setAttribute('aria-expanded', abierta === e.k ? 'true' : 'false');
      chips[e.k].classList.toggle('tiene', filtros[e.k].length > 0 && abierta !== e.k);
    });
    pintarSubs();
    var n = disponer();
    estadoNum.textContent = n + (n === 1 ? ' bordado' : ' bordados');
    btnLimpiar.hidden = !EJES.some(function (e) { return filtros[e.k].length; });
  }

  /* ---------- modos ---------- */
  function irA(m) {
    modo = m; body.setAttribute('data-modo', m);
    [].forEach.call(document.querySelectorAll('.tab[data-modo]'), function (t) {
      t.setAttribute('aria-pressed', t.getAttribute('data-modo') === m ? 'true' : 'false');
    });
    if (m === 'explorar') { if (!yaCentrado) centrar(); }
    else {
      window.scrollTo(0, 0); actualizar();
      if (!sinMov) {                                         /* los bordados se van tendiendo uno tras otro */
        var k = 0;
        LECTURA.forEach(function (b) { var g = celdas[b.c]; if (g.classList.contains('oculto')) return; g.style.setProperty('--d', Math.min(k++, 30) * 0.03 + 's'); });
        rejilla.classList.add('entra'); clearTimeout(irA.t); irA.t = setTimeout(function () { rejilla.classList.remove('entra'); }, 1600);
      }
    }
    history.replaceState(null, '', '#' + m);
  }
  [].forEach.call(document.querySelectorAll('.tab[data-modo]'), function (t) {
    t.addEventListener('click', function () { irA(t.getAttribute('data-modo')); });
  });
  rejilla.addEventListener('click', function (e) {
    var t = e.target.closest('.bordado'); if (!t || t.classList.contains('oculto')) return;
    abrir(t.getAttribute('data-c'), t);
  });

  /* ---------- ficha: escena fija con pasos por scroll (datos, otras categorías, bordado que crece) ---------- */
  /* ---------- ficha individual (página propia dentro del archivo) ---------- */
  var enFicha = false, volverA = 'explorar', guardadoY = 0;
  function fila(rotulo, valor) { return '<div class="f-fila"><b>' + rotulo + '</b><span>' + valor + '</span></div>'; }
  var ONDA = '<div class="f-onda" aria-hidden="true"></div>';
  function txt(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  var NOMBRES = { 'raquel torres': 'Raquel Torres Silva', 'nancy guajardo': 'Nancy Guajardo', 'maría muñoz': 'María Muñoz Méndez', 'leonor soto': 'Leonor Soto Díaz',
    'juana reyes': 'Juana Reyes Soto', 'catalina herrera': 'Catalina Herrera Oyarce', 'juana bagyinka': 'Juana Bagyinka Aguilar',
    'gertrudis urzúa': 'Gertrudis Urzúa Espinoza', 'maría duarte': 'María Duarte López', 'rosa miranda': 'Rosa Miranda Duarte' };
  function nombreCompleto(a) {
    var k = (a || '').toLowerCase().replace(/\s+/g, ' ').trim();
    return NOMBRES[k] || a;
  }
  function ajustarNombre() {                       // si el nombre es largo, se achica hasta caber en la columna
    var nom = $('f-nombre'), sp = nom.firstChild; if (!sp) return;
    nom.style.fontSize = '';
    var cap = nom.parentNode.clientWidth, fs = parseFloat(getComputedStyle(nom).fontSize), pad = 2 * parseFloat(getComputedStyle(nom).borderLeftWidth);
    while (cap > 0 && sp.getBoundingClientRect().width + pad > cap && fs > 28) { fs -= 2; nom.style.fontSize = fs + 'px'; }
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (enFicha) ajustarNombre(); });
  window.addEventListener('resize', function () { if (enFicha) ajustarNombre(); });
  function pintarFicha(b) {
    var x = b.x || {}, anio = (b.y.match(/\d{4}/) || [''])[0];
    var aut = b.a && b.a !== 'Sin autora confirmada' ? nombreCompleto(b.a) : '';
    var im = $('f-img'); im.src = 'assets/archivo/grande/' + b.c + '.webp'; im.alt = (b.n || 'Bordado') + (aut ? ', de ' + aut : '');
    $('f-imgbox').classList.remove('zoom', 'sigue');
    var nom = $('f-nombre'); nom.textContent = ''; var sp = document.createElement('span'); sp.textContent = b.n || '-'; nom.appendChild(sp);
    ajustarNombre();
    $('f-hecho').hidden = !aut;
    var au = $('f-autora'); au.textContent = aut || 'Autora no identificada'; au.classList.toggle('sin', !aut);
    var cita = $('f-cita'); cita.hidden = !x.q;
    $('f-q').textContent = x.q || ''; $('f-qa').textContent = x.qa || '';
    var rep = x.rep || ''; $('f-rep').textContent = rep; $('f-rep').hidden = !rep;
    $('f-tabla').innerHTML = '<div class="f-c1"><b>Año</b><span>' + txt(anio || '-') + '</span></div><div class="f-c2"><b>Medidas</b><span>' + txt(x.med || '-') + '</span></div>' +
      '<div class="f-c3"><b>Técnica</b></div><div class="f-c4"><span>' + txt(x.tec || '-') + '</span></div>';
    var im2 = $('f-img2'); im2.src = im.src; im2.alt = im.alt;
    $('f-grande').classList.toggle('vert', b.r < 0.9);
    var cont = $('f-chips'); cont.innerHTML = '';
    [['d', b.d], ['a', b.a], ['l', b.l], ['t', b.t]].forEach(function (par) {
      if (!par[1]) return;
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'f-chip';
      btn.textContent = par[0] === 'd' ? par[1].replace(/^(\d{4})s$/, '$1´s') : par[1];
      btn.addEventListener('click', function () { irAFiltro(par[0], par[1]); });
      cont.appendChild(btn);
      btn.className += btn.offsetWidth > 200 ? ' larga' : ' corta';
    });
  }
  /* ---------- ficha: escena fija; al bajar, la foto crece desde la miniatura hasta casi los bordes ---------- */
  var escenaFicha = (function () {
    var pista = $('f-pista'), escena = $('f-escena'), ancho = $('f-ancho'), lado = $('f-lado'), caja = $('f-imgbox'), img = $('f-img'), btn = $('f-baja');
    var mq = window.matchMedia('(min-width: 901px) and (prefers-reduced-motion: no-preference)'), M = null, vivo = false, ticking = false;
    function clamp(v) { return Math.min(1, Math.max(0, v)); }
    function suave(t) { return t * t * (3 - 2 * t); }
    function limpiar() {
      vivo = false; M = null; escena.style.removeProperty('--fh');
      [lado, caja, ancho, btn].forEach(function (e) { e.style.transform = ''; e.style.opacity = ''; }); btn.style.left = '';
      caja.classList.remove('crece'); pista.style.height = '';
    }
    function medir() {
      if (!enFicha || !mq.matches) { limpiar(); return; }
      lado.style.transform = ''; caja.style.transform = ''; ancho.style.transform = ''; caja.classList.remove('crece');
      var menu = document.querySelector('.menu'); if (!menu || !menu.offsetHeight) menu = document.querySelector('.mbar'); var mh = menu ? menu.offsetHeight : 0, vh = window.innerHeight, H = vh - mh;
      escena.style.setProperty('--fh', Math.max(260, H - 56 - 64) + 'px');   /* la foto se limita al alto disponible; los textos nunca se achican */
      var k = 1;
      /* si la ficha no cabe entera en pantallas bajas, primero se desplaza el contenido; luego hay una pausa y recién ahí crece la foto */
      var extra = Math.max(0, ancho.offsetHeight + 56 + 64 - H), pausa = Math.max(260, vh * .45), s0 = extra + pausa;
      ancho.style.transform = extra ? 'translateY(' + (-extra) + 'px)' : '';
      var cr = caja.getBoundingClientRect(), er = escena.getBoundingClientRect();
      if (cr.width) btn.style.left = (cr.left + cr.width / 2 - er.left).toFixed(1) + 'px';   /* el botón queda centrado con el bordado */
      if (!cr.width || !img.naturalWidth) return;
      var vert = $('f-grande').classList.contains('vert'), Wf = vert ? Math.min(window.innerWidth * .83, 1196) : Math.min(window.innerWidth * .94, 1600), S = Wf / cr.width, imgH = cr.height * S;
      var alto = imgH + 60 > H;
      var dx = (er.left + er.width / 2) - (cr.left + cr.width / 2);
      var cy = alto ? (mh + 30 + imgH / 2) : (mh + H / 2), dy = cy - (cr.top + cr.height / 2);
      var G = Math.max(380, vh * .85), slide = alto ? imgH + 60 - H : 0, fin = .25 * vh;
      M = { extra: extra, s0: s0, G: G, slide: slide, S: S, dx: dx / k, dy: dy / k, k: k, mh: mh };
      ancho.style.transform = '';
      pista.style.height = (H + s0 + G + slide + fin) + 'px';
      vivo = true; aplicar();
    }
    function aplicar() {
      ticking = false;
      if (!vivo || !M) return;
      var s = Math.max(0, M.mh - pista.getBoundingClientRect().top);
      var g = suave(clamp((s - M.s0) / M.G)), sl = clamp((s - M.s0 - M.G) / (M.slide || 1)) * M.slide;
      ancho.style.transform = M.extra ? 'translateY(' + (-Math.min(s, M.extra)).toFixed(1) + 'px)' : '';
      lado.style.opacity = Math.max(0, 1 - g * 2.6).toFixed(3);
      btn.style.opacity = Math.max(0, 1 - g * 5).toFixed(3); btn.style.pointerEvents = g > .2 ? 'none' : '';
      caja.style.transform = g > 0 ? 'translate(' + (M.dx * g).toFixed(1) + 'px,' + ((M.dy * g - sl) / 1).toFixed(1) + 'px) scale(' + (1 + (M.S - 1) * g).toFixed(4) + ')' : '';
      caja.classList.toggle('crece', g > .001);
      if (g > .001) caja.classList.remove('zoom', 'sigue');
    }
    function pedir() { if (!ticking) { ticking = true; requestAnimationFrame(aplicar); } }
    window.addEventListener('scroll', function () { if (vivo) pedir(); }, { passive: true });
    window.addEventListener('resize', function () { if (enFicha) medir(); });
    img.addEventListener('load', function () { if (enFicha) medir(); });
    if (mq.addEventListener) mq.addEventListener('change', function () { if (enFicha) { limpiar(); reiniciar(); } });
    btn.addEventListener('click', function () {                     /* atajo: baja hasta que la foto termina de crecer */
      if (!M) return;
      var top0 = pista.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top0 - M.mh + M.s0 + M.G, behavior: 'smooth' });
    });
    function reiniciar() {
      limpiar();
      if (mq.matches) { setTimeout(medir, 0); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (enFicha) medir(); }); }
    }
    return { reiniciar: reiniciar, limpiar: limpiar, medir: medir };
  })();
  /* transición "elemento compartido": la miniatura crece hasta la foto de la ficha (y vuelve al cerrar) */
  var sinMov = matchMedia('(prefers-reduced-motion: reduce)').matches, codAct = null;
  function miniDe(cod, desdeModo) {
    var t = desdeModo === 'categorias' ? celdas[cod] : plano.querySelector('.bordado[data-c="' + cod + '"]');
    return t && !t.classList.contains('oculto') ? t.querySelector('img') : null;
  }
  function esperarFoto() {
    var im = $('f-img');
    return new Promise(function (ok) { if (im.complete) return ok(); im.onload = im.onerror = ok; setTimeout(ok, 700); });
  }
  function precargar(cod) { var i = new Image(); i.src = 'assets/archivo/grande/' + cod + '.webp'; }
  function abrir(cod, desdeBtn, sinPush) {
    var b = porCodigo[cod]; if (!b) return;
    var pasar = function () {
      guardadoY = window.scrollY; volverA = modo; enFicha = true; codAct = cod;
      body.setAttribute('data-vista', 'ficha');
      pintarFicha(b); window.scrollTo(0, 0); escenaFicha.reiniciar();
      var url = '#' + modo + '/' + cod;                      /* cada ficha es un paso del historial: la flecha del navegador vuelve al archivo */
      if (!sinPush && location.hash.indexOf('/') < 0) history.pushState({ ficha: cod }, '', url); else history.replaceState({ ficha: cod }, '', url);
    };
    var mini = desdeBtn && !sinMov && document.startViewTransition ? desdeBtn.querySelector('img') : null;
    if (!mini) { pasar(); return; }
    mini.style.viewTransitionName = 'obra';
    var vt = document.startViewTransition(function () { mini.style.viewTransitionName = ''; pasar(); return esperarFoto(); });
    vt.finished.then(function () {}, function () {});
  }
  function salirFicha() { enFicha = false; body.removeAttribute('data-vista'); escenaFicha.limpiar(); }
  function volver() { if (history.state && history.state.ficha) history.back(); else cerrar(); }
  function cerrar() {
    var hecho = function () {
      salirFicha(); irA(volverA);
      if (volverA === 'categorias') window.scrollTo(0, guardadoY);
    };
    if (sinMov || !document.startViewTransition) { hecho(); return; }
    var vt = document.startViewTransition(function () {
      hecho();
      var m = miniDe(codAct, volverA); if (m) m.style.viewTransitionName = 'obra';
    });
    vt.finished.then(function () { var m = miniDe(codAct, volverA); if (m) m.style.viewTransitionName = ''; }, function () {});
  }
  function irAFiltro(k, v) {                       // un chip de la ficha lleva a la vista categorías con ese filtro
    EJES.forEach(function (e) { filtros[e.k] = []; });
    filtros[k] = [v]; abierta = k; salirFicha(); irA('categorias');
  }
  $('f-volver').addEventListener('click', volver);
  window.addEventListener('popstate', function () {          /* flecha atrás / adelante del navegador */
    var h = location.hash.replace('#', '').split('/');
    if (enFicha && !h[1]) cerrar();
    else if (!enFicha && h[1]) { var c = h[1].toUpperCase(); if (porCodigo[c]) abrir(c, null, true); }
  });

  /* ---------- lupa sobre la foto de la ficha ---------- */
  (function () {
    var caja = $('f-imgbox'), img = $('f-img'), tactil = false;
    var Z = 2.6, D = 190;                                          /* aumento y diámetro del círculo */
    var lente = document.createElement('div'); lente.className = 'lente'; lente.setAttribute('aria-hidden', 'true'); document.body.appendChild(lente);
    function mover(e) {
      var r = img.getBoundingClientRect();
      var fx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), fy = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      lente.style.left = e.clientX + 'px'; lente.style.top = e.clientY + 'px';
      lente.style.backgroundSize = (r.width * Z) + 'px ' + (r.height * Z) + 'px';
      lente.style.backgroundPosition = (D / 2 - fx * r.width * Z) + 'px ' + (D / 2 - fy * r.height * Z) + 'px';
    }
    caja.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      lente.style.width = lente.style.height = D + 'px';
      lente.style.backgroundImage = 'url("' + img.src + '")';
      mover(e); lente.classList.add('on'); caja.classList.add('con-lente');
    });
    caja.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') mover(e); });
    caja.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { lente.classList.remove('on'); caja.classList.remove('con-lente'); } });
    /* pantallas táctiles: un toque acerca, otro aleja (y mover el dedo recorre la foto) */
    function origen(e) {
      var r = img.getBoundingClientRect();
      var px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      img.style.transformOrigin = (px * 100) + '% ' + (py * 100) + '%';
    }
    caja.addEventListener('pointerdown', function (e) { tactil = e.pointerType !== 'mouse'; });
    caja.addEventListener('click', function (e) {
      if (!tactil) return;
      if (caja.classList.toggle('zoom')) { caja.classList.add('sigue'); origen(e); } else caja.classList.remove('sigue');
    });
    caja.addEventListener('pointermove', function (e) { if (tactil && e.pointerType !== 'mouse' && caja.classList.contains('zoom')) origen(e); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') lente.classList.remove('on'); });
    window.addEventListener('scroll', function () { lente.classList.remove('on'); }, { passive: true });
  })();

  document.addEventListener('keydown', function (e) {
    if (aviso.classList.contains('abierto')) return;
    if (enFicha) { if (e.key === 'Escape') volver(); return; }
    if (modo !== 'explorar') return;
    var paso = 160, ok = true;
    if (e.key === 'ArrowLeft') px -= paso; else if (e.key === 'ArrowRight') px += paso;
    else if (e.key === 'ArrowUp') py -= paso; else if (e.key === 'ArrowDown') py += paso; else ok = false;
    if (ok) { e.preventDefault(); aplicar(); }
  });
  /* ---------- invitación a aportar ---------- */
  var aviso = $('aviso-aportar'), btnAportar = $('b-aportar');
  function abrirAviso() { aviso.hidden = false; aviso.classList.add('abierto'); $('a-ir').focus(); }
  function cerrarAviso() { aviso.classList.remove('abierto'); aviso.hidden = true; btnAportar.focus(); }
  btnAportar.addEventListener('click', abrirAviso);
  $('a-cerrar').addEventListener('click', cerrarAviso);
  aviso.addEventListener('click', function (e) { if (e.target === aviso) cerrarAviso(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aviso.classList.contains('abierto')) cerrarAviso(); });

  var espera = false;
  window.addEventListener('resize', function () {
    if (espera) return; espera = true;
    requestAnimationFrame(function () { espera = false; calcularEscala(); aplicar(); if (modo === 'categorias') actualizar(); });
  });

  /* ---------- inicio ---------- */
  centrar();
  /* ---------- explorar: entrada escalonada, balanceo, minimapa y pista para arrastrar ---------- */
  (function () {
    var W0 = window.innerWidth, H0 = window.innerHeight, top0 = altoBarra();
    var vcx = (px + W0 / 2) / esc, vcy = (py + top0 + (H0 - top0) / 2) / esc;
    [].forEach.call(plano.querySelectorAll('.bordado'), function (t, i) {
      var b = porCodigo[t.getAttribute('data-c')]; if (!b) return;
      var dist = Math.hypot(b.e[0] + b.e[2] / 2 - vcx, b.e[1] + b.e[3] / 2 - vcy);
      t.style.setProperty('--d', Math.min(dist * 0.0007, 1.1).toFixed(2) + 's');
      t.style.setProperty('--mr', (0.35 + ((i * 37) % 10) / 10 * 0.45).toFixed(2));
      t.style.setProperty('--mt', (5.5 + ((i * 53) % 10) / 10 * 3.5).toFixed(1) + 's');
    });
    if (!sinMov) explorar.classList.add('entra');
    var interactuo = false;
    function listo() {
      if (interactuo) return; interactuo = true;
      cancelAnimationFrame(nudge); pista.classList.add('fuera');
    }
    var pista = document.createElement('div'); pista.className = 'pista'; pista.setAttribute('aria-hidden', 'true');
    pista.innerHTML = '<svg viewBox="0 0 28 28"><path d="M14 3v22M3 14h22M14 3l-3.5 3.5M14 3l3.5 3.5M14 25l-3.5-3.5M14 25l3.5-3.5M3 14l3.5-3.5M3 14l3.5 3.5M25 14l-3.5-3.5M25 14l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span>';
    pista.lastChild.textContent = matchMedia('(hover: none)').matches ? 'desliza para explorar' : 'arrastra para explorar';
    explorar.appendChild(pista);
    ['pointerdown', 'wheel', 'keydown'].forEach(function (ev) { explorar.addEventListener(ev, listo, { passive: true }); });
    window.addEventListener('keydown', listo);

    /* minimapa */
    var mini = document.createElement('div'); mini.className = 'mini'; mini.setAttribute('aria-hidden', 'true');
    var MW = 168, kk = MW / (CAJA[2] - CAJA[0]), MH = (CAJA[3] - CAJA[1]) * kk;
    mini.style.width = MW + 'px'; mini.style.height = MH + 'px';
    var lienzoMini = document.createElement('div'); lienzoMini.className = 'mini-l'; lienzoMini.style.width = MW + 'px'; lienzoMini.style.height = MH + 'px';
    var vista = document.createElement('b'); lienzoMini.appendChild(vista); mini.appendChild(lienzoMini); explorar.appendChild(mini);
    function actualizarMini() {
      var W = window.innerWidth, H = window.innerHeight, top = altoBarra();
      var x0 = Math.max(0, (px / esc - CAJA[0]) * kk), y0 = Math.max(0, ((py + top) / esc - CAJA[1]) * kk);
      var x1 = Math.min(MW, ((px + W) / esc - CAJA[0]) * kk), y1 = Math.min(MH, ((py + H) / esc - CAJA[1]) * kk);
      vista.style.cssText = 'left:' + x0.toFixed(1) + 'px;top:' + y0.toFixed(1) + 'px;width:' + Math.max(4, x1 - x0).toFixed(1) + 'px;height:' + Math.max(4, y1 - y0).toFixed(1) + 'px';
    }
    var aplicar0 = aplicar; aplicar = function () { aplicar0(); actualizarMini(); };
    function irAlPunto(e) {
      var r = lienzoMini.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, top = altoBarra();
      var X = CAJA[0] + (e.clientX - r.left) / kk, Y = CAJA[1] + (e.clientY - r.top) / kk;
      px = X * esc - W / 2; py = Y * esc - (top + H) / 2; aplicar();
    }
    var arrMini = false;
    mini.addEventListener('pointerdown', function (e) { e.stopPropagation(); listo(); cancelAnimationFrame(inercia); arrMini = true; try { mini.setPointerCapture(e.pointerId); } catch (_) {} irAlPunto(e); });
    mini.addEventListener('pointermove', function (e) { if (arrMini) irAlPunto(e); });
    mini.addEventListener('pointerup', function () { arrMini = false; }); mini.addEventListener('pointercancel', function () { arrMini = false; });
    mini.addEventListener('wheel', function (e) { e.stopPropagation(); }, { passive: true });
    actualizarMini();

    /* pequeño empujón inicial: el lienzo se mueve solo un poco para mostrar que se puede arrastrar */
    var nudge = 0;
    function empujon() {
      if (interactuo || sinMov) return;
      var base = px, t0 = performance.now(), dur = 1700, dist = Math.min(110, window.innerWidth * 0.12);
      (function paso(t) {
        if (interactuo) return;
        var k = Math.min(1, (t - t0) / dur);
        px = base + Math.sin(k * Math.PI) * dist; aplicar();
        if (k < 1) nudge = requestAnimationFrame(paso); else px = base, aplicar();
      })(t0);
    }
    setTimeout(function () { if (modo === 'explorar' && !enFicha) nudge = requestAnimationFrame(function () { empujon(); }); }, 2000);
    setTimeout(function () { explorar.classList.remove('entra'); }, 4500);
  })();

  var movido = false; explorar.addEventListener('pointerdown', function () { movido = true; }); explorar.addEventListener('wheel', function () { movido = true; });
  function recentrar() { if (!movido && modo === 'explorar' && !enFicha) centrar(); }
  window.addEventListener('load', recentrar);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(recentrar);
  var partes = location.hash.replace('#', '').split('/');
  irA(partes[0] === 'categorias' ? 'categorias' : 'explorar');
  if (partes[1]) { var c = partes[1].toUpperCase(); if (porCodigo[c]) { history.replaceState(null, '', '#' + (partes[0] === 'categorias' ? 'categorias' : 'explorar')); abrir(c); } }
})();
