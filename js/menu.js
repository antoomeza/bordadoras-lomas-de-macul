/* Menú de celular: barra rosa con tres rayitas que despliega el listado de secciones */
(function () {
  'use strict';
  var b = document.getElementById('mbar-b'), p = document.getElementById('mbar-p'), x = document.getElementById('mbar-x');
  if (!b || !p) return;
  function abrir(si) {
    p.hidden = !si;
    b.setAttribute('aria-expanded', si ? 'true' : 'false');
    document.documentElement.classList.toggle('menu-abierto', si);
  }
  b.addEventListener('click', function () { abrir(p.hidden); });
  x.addEventListener('click', function () { abrir(false); b.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !p.hidden) { abrir(false); b.focus(); } });
  document.addEventListener('click', function (e) { if (!p.hidden && !p.contains(e.target) && !b.contains(e.target)) abrir(false); });
  p.addEventListener('click', function (e) { if (e.target.closest('a')) abrir(false); });
  matchMedia('(min-width: 801px)').addEventListener('change', function (m) { if (m.matches) abrir(false); });
})();
