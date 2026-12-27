/* El tamaño de la letra: el botón «Aa», arriba a la derecha en todas las páginas (también en la entrada y en «Mi zona»; en el móvil, en la barra
   de arriba). Cambia solo la letra: las imágenes, los dibujos y los márgenes se quedan como están. Se recuerda en este navegador (em:letra, en %).
   Los tamaños de css/styles.css están en píxeles: la primera vez que hace falta, cada uno pasa a ser calc(tamaño * var(--letra)), y después
   basta con cambiar --letra. Al imprimir, --letra vale 1 (styles.css). Es un script suelto, y no un módulo de la app, para que la página se
   pinte ya con su tamaño. */
(function () {
  'use strict';
  var KEY = 'em:letra', MIN = 80, MAX = 160, PASO = 10;
  var tam = 100, hecho = false, botones = [], panel = null, abierto = null;
  try { var v = parseInt(localStorage.getItem(KEY), 10); if (v >= MIN && v <= MAX) tam = v; } catch (e) { /* storage unavailable */ }

  /* the size in a «font: 500 15px/1.4 var(--f-body)» or a «font-size: 15px»; not the relative ones (em, %), which follow their parent's */
  var MEDIDA = /(?:^|\s)(clamp\([^()]*\)|[\d.]+(?:px|rem))(?=$|[\s/])/;
  // the texts inside a drawing are in the drawing's own units, and the top bar has no room to grow
  var FUERA = /\bsvg\b|\btext\b|\btspan\b|\.topbar|\.tb-|\.fx-btn|\.letra-/;
  /* A rule with «font: … var(…)» and then another font property (font-variant-numeric…) does not tell its size: the browser gives the shorthand
     empty. The size of those is read in the text of the sheet, by selector and in order (it is the file the page has just loaded: it comes from the cache). */
  var texto = {};
  function llave(sel) { return sel.replace(/["'\s]+/g, '').toLowerCase(); }
  function leeTexto(href) {
    texto = {};
    var x = new XMLHttpRequest(), m, re = /([^{}]*)\{([^{}]*)\}/g;
    try { x.open('GET', href, false); x.send(); } catch (e) { return; }
    if (x.status !== 200) return;
    var css = x.responseText.replace(/\/\*[\s\S]*?\*\//g, '');
    while ((m = re.exec(css))) {
      var f = /(?:^|[;\s])font:([^;]*var\([^;]*)/.exec(m[2]), t = f && MEDIDA.exec(f[1]);
      if (t && /font-[a-z-]+:/.test(m[2].slice(f.index + f[0].length))) (texto[llave(m[1])] = texto[llave(m[1])] || []).push(t[1]);
    }
  }
  function delTexto(sel) { var c = texto[llave(sel)]; return c && c.length ? [null, c.shift()] : null; }
  function reglas(lista) {
    for (var i = 0; i < lista.length; i++) {
      var r = lista[i];
      if (r.type === 4 && /^\s*print\s*$/.test(r.media.mediaText)) continue;
      if (r.style && r.selectorText && !FUERA.test(r.selectorText) && !r.style.getPropertyValue('fill')) {
        var directo = r.style.getPropertyValue('font-size'), p = directo ? 'font-size' : 'font', corto = r.style.getPropertyValue('font');
        var m = directo || corto ? MEDIDA.exec(directo || corto) : r.style.length ? delTexto(r.selectorText) : null;
        if (m) r.style.setProperty('font-size', 'calc(' + m[1] + ' * var(--letra, 1))', r.style.getPropertyPriority(p));
      }
      if (r.cssRules && r.cssRules.length) reglas(r.cssRules);
    }
  }
  function aplica() {
    if (tam !== 100 && !hecho) {
      hecho = true;
      for (var i = 0; i < document.styleSheets.length; i++) {
        var s = document.styleSheets[i];
        if (s.href && s.href.indexOf(location.origin) === 0) { try { leeTexto(s.href); reglas(s.cssRules); } catch (e) { /* a sheet that cannot be read keeps its sizes */ } }
      }
    }
    document.documentElement.style.setProperty('--letra', String(tam / 100));
    document.documentElement.classList.toggle('letra-gg', tam > 130);
    document.documentElement.classList.toggle('letra-g', tam > 110);   // big letters: some grids need fewer columns (styles.css)
  }
  function pon(n) {
    tam = Math.max(MIN, Math.min(MAX, n));
    try { localStorage.setItem(KEY, String(tam)); } catch (e) { /* storage unavailable */ }
    aplica(); pinta();
  }

  function el(tag, attrs, texto) {
    var e = document.createElement(tag);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (texto) e.textContent = texto;
    return e;
  }
  var menos, mas, cifra, normal;
  function creaPanel() {
    panel = el('div', { class: 'letra-panel', role: 'group', 'aria-label': 'Tamaño de la letra', hidden: '' });
    menos = el('button', { type: 'button', class: 'letra-b', 'aria-label': 'Letra más pequeña', title: 'Más pequeña' }, 'A−');
    cifra = el('span', { class: 'letra-n', 'aria-live': 'polite' });
    mas = el('button', { type: 'button', class: 'letra-b grande', 'aria-label': 'Letra más grande', title: 'Más grande' }, 'A+');
    normal = el('button', { type: 'button', class: 'letra-0' }, 'Tamaño normal');
    menos.addEventListener('click', function () { pon(tam - PASO); });
    mas.addEventListener('click', function () { pon(tam + PASO); });
    normal.addEventListener('click', function () { pon(100); });
    [el('span', { class: 'letra-t' }, 'Tamaño de la letra'), menos, cifra, mas, normal].forEach(function (x) { panel.appendChild(x); });
    document.body.appendChild(panel);
  }
  // (aria-disabled, not disabled: the focus stays on the button when it reaches the end)
  function pinta() {
    cifra.textContent = tam + ' %';
    menos.setAttribute('aria-disabled', String(tam <= MIN));
    mas.setAttribute('aria-disabled', String(tam >= MAX));
    normal.setAttribute('aria-disabled', String(tam === 100));
  }
  function cierra(foco) {
    if (!abierto) return;
    var b = abierto;
    abierto = null; panel.hidden = true;
    b.setAttribute('aria-expanded', 'false');
    if (foco) b.focus();
  }
  function boton(cls) {
    var b = el('button', { type: 'button', class: 'letra-btn ' + cls, 'aria-expanded': 'false', 'aria-label': 'Tamaño de la letra', title: 'Tamaño de la letra' }, 'Aa');
    b.addEventListener('click', function () {
      if (abierto) { cierra(); return; }
      abierto = b; b.setAttribute('aria-expanded', 'true');
      var r = b.getBoundingClientRect();
      panel.style.top = r.bottom + 6 + 'px';
      panel.hidden = false;
      panel.style.left = Math.max(8, Math.min(r.right, document.documentElement.clientWidth - 8) - panel.offsetWidth) + 'px';
      menos.focus();
    });
    botones.push(b);
    return b;
  }
  aplica(); creaPanel(); pinta();
  document.body.appendChild(boton('letra-fijo'));
  var barra = document.querySelector('.topbar');
  if (barra) barra.appendChild(boton('letra-tb'));
  document.addEventListener('pointerdown', function (e) { if (abierto && !panel.contains(e.target) && !abierto.contains(e.target)) cierra(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && abierto) { e.stopPropagation(); cierra(true); } }, true);
  window.addEventListener('resize', function () { cierra(); });
  // another tab of the web changes it: this one too
  window.addEventListener('storage', function (e) { if (e.key === KEY) { var n = parseInt(e.newValue, 10); tam = n >= MIN && n <= MAX ? n : 100; aplica(); pinta(); } });
})();
