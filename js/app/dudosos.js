/* Resalta, en los libros traducidos al castellano (data/es/<libro>-x.json), los términos de la traducción que conviene revisar.
   La lista está en data/es/dudosos.json: por libro (lom, ri, rd, cg, aa, tm), pares [castellano, original en inglés]. Solo con el idioma «Castellano»
   (EM_I18N.modo === 'es') y si la casilla «Resaltar términos dudosos» (que sale bajo la presentación del libro; se guarda en em:dudosos) está marcada.
   Un observador vigila el panel del libro y marca también lo que se pinta después, al cambiar de pestaña. */
const KEY = 'em:dudosos';
let LISTA = null;
const lista = () => LISTA || (LISTA = fetch('data/es/dudosos.json').then(r => r.ok ? r.json() : {}).catch(() => ({})));
const activo = () => localStorage.getItem(KEY) !== '0';
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function marca(raiz, re, por) {
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, {
    acceptNode: n => n.parentNode && !/^(MARK|SCRIPT|STYLE|TEXTAREA|SELECT|OPTION)$/.test(n.parentNode.nodeName) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const nodos = []; while (w.nextNode()) nodos.push(w.currentNode);
  nodos.forEach(n => {
    const t = n.nodeValue; re.lastIndex = 0;
    if (!re.test(t)) return;
    re.lastIndex = 0;
    const f = document.createDocumentFragment(); let i = 0, m;
    while ((m = re.exec(t))) {
      if (m.index > i) f.appendChild(document.createTextNode(t.slice(i, m.index)));
      const k = document.createElement('mark'); k.className = 'dudoso'; k.textContent = m[0];
      const en = por.get(m[0].toLowerCase()); k.title = 'Término dudoso de la traducción' + (en ? ' · original: ' + en : '');
      f.appendChild(k); i = m.index + m[0].length;
    }
    if (i < t.length) f.appendChild(document.createTextNode(t.slice(i)));
    n.parentNode.replaceChild(f, n);
  });
}

/* área: el panel del libro; libro: 'lom', 'ri', 'rd', 'cg', 'aa' o 'tm'; conCasilla: false en las guías (ya hay una en la página del libro) */
export function resaltarDudosos(area, libro, conCasilla = true) {
  if (!window.EM_I18N || window.EM_I18N.modo !== 'es' || !area) return;
  lista().then(L => {
    const T = L[libro]; if (!T || !T.length) return;
    const por = new Map(T.map(([es, en]) => [es.toLowerCase(), en]));
    const re = new RegExp('(?<![\\p{L}\\p{N}])(?:' + T.map(x => esc(x[0])).sort((a, b) => b.length - a.length).join('|') + ')(?![\\p{L}\\p{N}])', 'giu');
    let obs = null;
    const poner = () => { if (!obs) { obs = new MutationObserver(() => { obs.disconnect(); marca(area, re, por); vigila(); }); } marca(area, re, por); vigila(); };
    const vigila = () => obs && obs.observe(area, { childList: true, subtree: true });
    const quitar = () => { if (obs) obs.disconnect(); area.querySelectorAll('mark.dudoso').forEach(k => k.replaceWith(document.createTextNode(k.textContent))); area.normalize(); };
    if (conCasilla && !document.getElementById('dudosos-casilla')) {
      const c = document.createElement('input'); c.type = 'checkbox'; c.checked = activo(); c.id = 'dudosos-casilla';
      c.onchange = () => { localStorage.setItem(KEY, c.checked ? '1' : '0'); if (c.checked) poner(); else quitar(); };
      const lb = document.createElement('label'); lb.className = 'dudosos-aviso'; lb.append(c, ' Resaltar los términos dudosos de la traducción (' + T.length + ' en este libro; pasa el ratón para ver el original)');
      area.before(lb);
    }
    if (activo()) poner();
  });
}
