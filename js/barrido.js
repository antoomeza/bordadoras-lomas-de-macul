/* Barrido rosa y azul entre páginas */
(function () {
  'use strict';
  var h = document.documentElement, KEY = 'barrido';
  function limpiar() { h.classList.remove('bw-in', 'bw-salir', 'bw-out'); }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { try { sessionStorage.removeItem(KEY); } catch (_) {} limpiar(); return; }
  if (h.classList.contains('bw-in')) {
    var ir = function () { h.classList.add('bw-salir'); setTimeout(limpiar, 900); };
    var una = function () { if (!h.classList.contains('bw-salir')) setTimeout(ir, 250); };
    if (document.readyState !== 'loading') una(); else document.addEventListener('DOMContentLoaded', una);
    setTimeout(function () { if (!h.classList.contains('bw-salir')) ir(); }, 1800);
  }
  window.addEventListener('pageshow', function (e) { if (e.persisted) limpiar(); });
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    var u; try { u = new URL(a.href, location.href); } catch (_) { return; }
    if (u.origin !== location.origin || !/^https?:$/.test(u.protocol)) return;
    if (u.pathname === location.pathname && u.search === location.search) return;
    e.preventDefault();
    try { sessionStorage.setItem(KEY, '1'); } catch (_) {}
    h.classList.add('bw-out');
    setTimeout(function () { location.href = u.href; }, 600);
  });
})();
