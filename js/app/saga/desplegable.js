/* Los desplegables con dibujo del proyecto (norma de estilo: CLAUDE.md, «Desplegables»). La lista se abre en una ventana centrada de tarjetones.
   desplegables(raíz) cambia solo todos los de dentro, los que ya hay y los que se añadan después:
   - un <select>: sigue ahí, escondido, con su valor, su «disabled», su clase «need» y sus avisos de cambio, así que la pantalla lo maneja como siempre;
   - un <input list="…">: se escribe igual, y sus sugerencias salen debajo, en una lista pegada al campo (se leen de su <datalist> al abrir); con la
     flecha del campo, o flecha abajo, se abre la ventana.
   Cada opción lleva su dibujo y, si la hay, una segunda línea; las apagadas dicen el motivo. Una lista larga lleva buscador. El dibujo lo pone
   iconosdesplegable.js, según el data-dd del control (lo que es: 'casa', 'virtud', 'hab'…). */
import { h, norm } from '../base.js';
import { dibujoDe } from './iconosdesplegable.js';

const LARGA = 10;   // with more options than these, a search box
const nativo = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
const HECHOS = new WeakMap();   // control → its drop-down
const signo = t => t.replace(/−/g, '-');   // («-3», typed with the keyboard's hyphen, finds «−3»)
let num = 0;

// (the text is put apart from h(): it would add the symbol of the Arts by itself)
const tx = (cls, t) => { const s = h('span', { class: cls }); s.textContent = t; return s; };
const cara = o => [h('span', { class: 'dd-ic', 'aria-hidden': 'true' }, o.ico || null), h('span', { class: 'dd-t' }, [tx('dd-n', o.n), o.sub ? tx('dd-s', o.sub) : null]), o.tag ? tx('dd-tag', o.tag) : null].filter(Boolean);
const rotuloDe = c => {
  const l = c.closest('label, .fld'), fl = l && l.querySelector('.fl');
  return c.getAttribute('aria-label') || (fl && fl.firstChild ? fl.firstChild.textContent : '').trim() || (l && l.dataset.l) || c.title || 'Opciones';
};

/* what both share: the menu (a window of cards, or the small list under a text field), its keys and its search. o: { ancla(), opciones() → [{ v, n, sub, tag, ico, color, g, no }],
   valor(), elige(v), cambia(abierto) } */
function menuDe(o) {
  const lid = 'dd-' + (++num), lista = h('div', { class: 'dd-l', role: 'listbox', id: lid });
  const menu = h('div', { class: 'dd-m sin-ico', popover: 'manual', hidden: true });
  let ventana = false;   // the window of cards, not the small list
  let ops = [], grupos = [], busca = null, nada = null, letras = '', reloj = 0;
  const abierto = () => !menu.hidden, vistas = () => ops.filter(b => !b.hidden && b.getAttribute('aria-disabled') !== 'true');
  // under the control; over it when there is no room
  const sitio = () => {
    const r = o.ancla().getBoundingClientRect(), vv = window.visualViewport, alto = vv ? vv.height + vv.offsetTop : innerHeight, ab = alto - r.bottom - 10, ar = r.top - 10, sube = ab < 260 && ar > ab;
    const pag = Math.min(document.documentElement.clientWidth, document.body.clientWidth), w = Math.min(Math.max(r.width, 260), pag - 16);   // (without the scroll bar)
    Object.assign(menu.style, { width: w + 'px', left: Math.max(8, Math.min(r.left, pag - w - 8)) + 'px', maxHeight: Math.min(sube ? ar : ab, 480) + 'px',
      top: sube ? 'auto' : r.bottom + 4 + 'px', bottom: sube ? innerHeight - r.top + 4 + 'px' : 'auto' });
  };
  const fuera = e => { const a = o.ancla(); if (!a.isConnected || (!ventana && !(menu.contains(e.target) || a.contains(e.target)))) cierra(false); };
  // outside the window, on its dimmed backdrop: the whole click stays there (neither what is behind nor a window below hears of it) and closes it
  const fondo = e => {
    if (!ventana || (e.type === 'click' && !e.detail)) return;   // (a click made with the keyboard has no place)
    const r = menu.getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return;
    e.preventDefault(); e.stopPropagation();
    if (e.type === 'click') cierra(true);
  };
  const DEL_FONDO = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'];
  const mueve = e => {
    const a = o.ancla();
    if (!a.isConnected) { cierra(false); return; }
    if (ventana) return;   // (the window stays where it is)
    if (e.type === 'scroll' && menu.contains(e.target)) return;
    const r = a.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) cierra(false); else sitio();
  };
  const oyentes = f => { DEL_FONDO.forEach(t => window[f](t, fondo, true)); document[f]('pointerdown', fuera, true); document[f]('scroll', mueve, true); window[f]('resize', mueve); if (window.visualViewport) window.visualViewport[f]('resize', mueve); };
  // the names first; what the second line says only when no name fits
  function filtra(q) {
    const w = signo(norm(q)).split(/\s+/).filter(Boolean), pon = de => ops.forEach(b => { b.hidden = !w.every(x => b._k[de].includes(x)); });
    pon(0); if (w.length && ops.every(b => b.hidden)) pon(1);
    grupos.forEach(g => { g.hidden = ![...g.querySelectorAll('.dd-o')].some(b => !b.hidden); });
    nada.hidden = ops.some(b => !b.hidden);
    lista.scrollTop = 0;
  }
  function pinta(conBusca) {
    const L = o.opciones(), v = o.valor();
    grupos = []; lista.replaceChildren(); let g = null, gn = null;
    ops = L.map((x, i) => {
      const b = h('button', { type: 'button', role: 'option', tabindex: '-1', id: lid + '-' + i, class: 'dd-o' + (x.v === '' ? ' vacia' : ''), style: x.color ? '--a:' + x.color : null, 'aria-selected': String(x.v === v), 'aria-disabled': x.no ? 'true' : null,
        title: x.sub && x.sub.length > 90 ? x.sub : null, onclick: () => { if (!x.no) { cierra(true); o.elige(x.v); } } }, cara(x));
      b._k = [signo(norm(x.n + ' ' + (x.g || ''))), signo(norm(x.n + ' ' + (x.sub || '')))]; b._n = norm(x.n);
      if (x.g !== gn) { gn = x.g; g = gn ? h('div', { role: 'group', 'aria-label': gn }, tx('dd-g', gn)) : null; if (g) { grupos.push(g); lista.append(g); } }
      (g || lista).append(b);
      return b;
    });
    nada = tx('dd-nada', 'Ninguna opción coincide.'); nada.hidden = true; lista.append(nada);
    busca = (conBusca || ventana) && L.length > LARGA ? h('input', { type: 'search', class: 'dd-q', placeholder: 'Buscar…', autocomplete: 'off', 'aria-label': 'Buscar en la lista', 'aria-controls': lid }) : null;
    if (busca) ['input', 'change'].forEach(t => busca.addEventListener(t, e => { e.stopPropagation(); if (t === 'input') filtra(busca.value); }));   // (it is not a field of the form)
    lista.setAttribute('aria-label', o.rotulo());
    const cab = ventana ? h('div', { class: 'dd-h' }, [tx('dd-h-t', o.rotulo()), h('button', { type: 'button', class: 'dd-x', 'aria-label': 'Cerrar', onclick: () => cierra(true) }, '×')]) : null;
    menu.replaceChildren(...[cab, busca, lista].filter(Boolean));
  }
  function abre(conFoco, comoVentana) {
    if (abierto()) cierra(false);
    ventana = !!comoVentana;
    pinta(conFoco);
    if (!ops.length) return;
    menu.classList.toggle('dd-pop', ventana);
    menu.removeAttribute('style');
    if (ventana) { menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', o.rotulo()); menu.style.setProperty('--n', String(ops.length)); }
    else { menu.removeAttribute('role'); menu.removeAttribute('aria-label'); }
    menu.hidden = false; if (menu.showPopover) menu.showPopover(); if (!ventana) sitio(); oyentes('addEventListener'); o.cambia(true);
    const act = ops.find(b => b.getAttribute('aria-selected') === 'true');
    // (only the list moves: scrollIntoView would move the page behind the window too)
    if (act) { const r = act.getBoundingClientRect(), l = lista.getBoundingClientRect(); lista.scrollTop += r.top - l.top - (l.height - r.height) / 2; }
    // (on a touch screen the keyboard would cover the list: the search box waits to be touched)
    if (conFoco) (busca && matchMedia('(pointer: fine)').matches ? busca : act || vistas()[0] || lista).focus({ preventScroll: true });
  }
  function cierra(foco) {
    if (!abierto()) return;
    if (menu.hidePopover && menu.isConnected) menu.hidePopover();
    menu.hidden = true; menu.replaceChildren(); ops = []; oyentes('removeEventListener'); o.cambia(false);
    if (foco) o.ancla().focus({ preventScroll: true });
    // (a redraw of the page that was waiting for the window to close: saga/core.js)
    if (ventana) document.dispatchEvent(new Event('dd-cerrado'));
  }
  menu.addEventListener('mousedown', e => { if (e.target !== busca && e.target !== lista) e.preventDefault(); });
  // what happens in it stays in it: inside a <label> a click would press the control, and a window below would take it for its own
  menu.addEventListener('click', e => { if (!e.target.closest('button')) e.preventDefault(); e.stopPropagation(); });
  ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'dblclick'].forEach(t => menu.addEventListener(t, e => e.stopPropagation()));
  // up and down in the grid of cards: the nearest one of the next row
  const porFilas = (V, b, paso) => {
    const r = b.getBoundingClientRect(), R = V.map(x => [x, x.getBoundingClientRect()]).filter(([, q]) => (paso > 0 ? q.top > r.top + 4 : q.top < r.top - 4));
    if (!R.length) return null;
    const fila = (paso > 0 ? Math.min : Math.max)(...R.map(([, q]) => q.top));
    return R.filter(([, q]) => Math.abs(q.top - fila) < 4).sort((a, c) => Math.abs(a[1].left - r.left) - Math.abs(c[1].left - r.left))[0][0];
  };
  menu.addEventListener('keydown', e => {
    const V = vistas(), i = V.indexOf(document.activeElement), en = document.activeElement === busca;
    let va = { ArrowDown: Math.min(V.length - 1, i + 1), ArrowUp: i - 1, PageDown: Math.min(V.length - 1, i + 8), PageUp: Math.max(0, i - 8), Home: en ? null : 0, End: en ? null : V.length - 1 }[e.key];
    if (ventana && i >= 0 && /^Arrow/.test(e.key)) {
      if (e.key === 'ArrowLeft') va = Math.max(0, i - 1);
      else if (e.key === 'ArrowRight') va = Math.min(V.length - 1, i + 1);
      else { const b = porFilas(V, V[i], e.key === 'ArrowDown' ? 1 : -1); va = b ? V.indexOf(b) : e.key === 'ArrowUp' ? -1 : i; }
    } else if (ventana && en && e.key === 'ArrowDown') va = Math.max(0, V.findIndex(b => b.getAttribute('aria-selected') === 'true'));
    if (e.key === 'Escape') { e.preventDefault(); cierra(true); }   // (only the drop-down, not the window)
    else if (e.key === 'Tab') {
      e.preventDefault();
      if (!ventana) cierra(true);
      else {   // (inside the window: the search, the cards, the ×)
        const T = [busca, V[i] || V.find(b => b.getAttribute('aria-selected') === 'true') || V[0], menu.querySelector('.dd-x')].filter(Boolean), k = T.indexOf(document.activeElement);
        T[(k + (e.shiftKey ? T.length - 1 : 1)) % T.length].focus();
      }
    } else if (e.key === 'Enter' && en) { e.preventDefault(); if (V[0] && busca.value.trim()) V[0].click(); }
    else if (va != null) { e.preventDefault(); if (va < 0) { if (busca) busca.focus(); } else if (V[va]) V[va].focus(); }
    else if (!en && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (busca) { busca.focus(); return; }   // (the letter goes to the search box)
      clearTimeout(reloj); letras += norm(e.key); reloj = setTimeout(() => { letras = ''; }, 700);
      const b = V.find(x => x._n.startsWith(letras)); if (b) b.focus();
    }
    e.stopPropagation();
  });
  return { menu, lid, abierto, abre, cierra, filtra, vistas, enVentana: () => abierto() && ventana };
}

/* ---------- a <select> */
const opsDe = s => [...s.options].map(op => {
  const g = op.parentNode.tagName === 'OPTGROUP' ? op.parentNode.label : '';
  return Object.assign({ v: op.value, g: g, no: op.disabled }, dibujoDe(s, op.value, op.textContent, g, op.disabled));
});
function deSelect(s) {
  const btn = h('button', { type: 'button', class: 'dd-b', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', onclick: () => (m.abierto() ? m.cierra(true) : m.abre(true, true)) });
  const m = menuDe({ ancla: () => btn, rotulo: () => rotuloDe(s), opciones: () => opsDe(s), valor: () => nativo.get.call(s),
    cambia: si => btn.setAttribute('aria-expanded', String(si)),
    elige: v => { if (v === nativo.get.call(s)) return; nativo.set.call(s, v); pinta(); ['input', 'change'].forEach(t => s.dispatchEvent(new Event(t, { bubbles: true }))); } });
  const dd = h('span', { class: 'dd sin-ico' }, [btn, m.menu]);
  function pinta() {
    const op = s.selectedOptions[0], o = op ? dibujoDe(s, op.value, op.textContent, '', false) : { n: '' };
    btn.replaceChildren(...cara({ n: o.n, ico: o.ico }));
    btn.style.setProperty('--a', o.color || ''); btn.classList.toggle('color', !!o.color); btn.classList.toggle('vacia', !op || !op.value);
    btn.setAttribute('aria-label', rotuloDe(s) + ': ' + o.n); btn.title = s.title || o.n;
  }
  function estado() {
    dd.hidden = s.hidden; btn.disabled = s.disabled;
    btn.classList.toggle('need', s.classList.contains('need')); btn.classList.toggle('mal', s.getAttribute('aria-invalid') === 'true');
    btn.title = s.title || btn.querySelector('.dd-n').textContent;
  }
  // what the code does to the <select> is seen in the drawing: its value, its focus and its place
  Object.defineProperty(s, 'value', { configurable: true, get() { return nativo.get.call(s); }, set(v) { nativo.set.call(s, v); pinta(); } });
  s.focus = x => btn.focus(x); s.scrollIntoView = x => btn.scrollIntoView(x);
  const conFoco = document.activeElement === s;   // (one just drawn and already asked for)
  s.classList.add('dd-oculto'); s.before(dd);
  btn.addEventListener('keydown', e => { if (!m.abierto() && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); m.abre(true, true); } });
  // its label only takes there, as with a native one: it does not open it
  const l = s.closest('label');
  if (l) l.addEventListener('click', e => { if (dd.contains(e.target) || e.target.closest('button, a, input, select, textarea') || l.querySelector('input, button, select, textarea') !== btn) return; e.preventDefault(); btn.focus(); });
  pinta(); estado(); if (conFoco) btn.focus({ preventScroll: true });
  new MutationObserver(ms => { if (ms.some(x => x.type !== 'attributes')) pinta(); estado(); }).observe(s, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'disabled', 'class', 'title', 'aria-invalid'] });
}

/* ---------- an <input list>: the browser's own suggestions are taken off (its list goes to data-lista) */
function deInput(i) {
  const datos = () => { const dl = document.getElementById(i.dataset.lista || ''); return dl ? [...dl.children] : []; };
  let sel = null;
  const m = menuDe({ ancla: () => i, rotulo: () => rotuloDe(i), valor: () => i.value.trim(),
    opciones: () => datos().map(op => Object.assign({ v: op.value }, dibujoDe(i, op.value, op.label || op.value, '', false))),
    cambia: si => { i.setAttribute('aria-expanded', String(si)); marca(null); },
    elige: v => { i.value = v; ['input', 'change'].forEach(t => i.dispatchEvent(new CustomEvent(t, { bubbles: true, detail: 'dd' }))); } });
  function marca(b) {
    if (sel) sel.classList.remove('foco');
    sel = b;
    if (b) { b.classList.add('foco'); b.scrollIntoView({ block: 'nearest' }); i.setAttribute('aria-activedescendant', b.id); } else i.removeAttribute('aria-activedescendant');
  }
  const pasa = () => { if (i.hasAttribute('list')) { i.dataset.lista = i.getAttribute('list'); i.removeAttribute('list'); } i.classList.toggle('dd-in', !!i.dataset.lista); };
  pasa();
  Object.entries({ role: 'combobox', autocomplete: 'off', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': m.lid }).forEach(([k, v]) => i.setAttribute(k, v));
  i.after(m.menu);
  const puede = () => i.dataset.lista && !i.disabled && !i.readOnly;
  const abre = () => { if (puede() && !m.abierto()) m.abre(false); };
  const ventana = () => { if (puede()) { marca(null); m.abre(true, true); } };
  const enFlecha = e => puede() && e.clientX > i.getBoundingClientRect().right - 30;   // (the arrow drawn at the end of the field)
  i.addEventListener('mousemove', e => { i.style.cursor = enFlecha(e) ? 'pointer' : ''; });
  i.addEventListener('click', e => { if (e.detail && enFlecha(e)) ventana(); else if (m.abierto()) m.cierra(false); else abre(); });
  i.addEventListener('input', e => { if (e.detail === 'dd' || !i.dataset.lista) return; abre(); if (!m.abierto()) return; m.filtra(i.value); marca(null); if (!m.vistas().length) m.cierra(false); });
  i.addEventListener('blur', () => { if (!m.enVentana()) m.cierra(false); });
  i.addEventListener('keydown', e => {
    const V = m.abierto() ? m.vistas() : [], n = V.indexOf(sel);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!i.dataset.lista) return; e.preventDefault(); if (!m.abierto()) { if (e.key === 'ArrowDown') ventana(); else abre(); } else marca(V[e.key === 'ArrowDown' ? Math.min(V.length - 1, n + 1) : Math.max(0, n - 1)]); }
    else if (e.key === 'Escape' && m.abierto()) { e.preventDefault(); e.stopPropagation(); m.cierra(false); }
    else if (e.key === 'Enter' && sel) { e.preventDefault(); e.stopImmediatePropagation(); sel.click(); }
  }, true);
  new MutationObserver(pasa).observe(i, { attributes: true, attributeFilter: ['list', 'data-lista'] });
}

function mejora(c) {
  if (HECHOS.has(c) || !c.parentNode || c.multiple) return;
  HECHOS.set(c, true);
  if (c.tagName === 'SELECT') deSelect(c); else deInput(c);
}
const CUALES = 'select, input[list]';
/* todos los desplegables de esa parte de la página, los de ahora y los que se le añadan */
function desplegables(raiz) {
  if (raiz.classList.contains('con-dd')) return raiz;
  raiz.classList.add('con-dd');   // (reinos.js, the realms' own, leaves these alone)
  const recorre = n => { if (n.nodeType !== 1) return; if (n.matches(CUALES)) mejora(n); n.querySelectorAll(CUALES).forEach(mejora); };
  recorre(raiz);
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(recorre))).observe(raiz, { childList: true, subtree: true });
  return raiz;
}

export { desplegables };
