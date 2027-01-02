/* «Otras alianzas»: the travel calculator's map (viaje/index.html?modo=alianzas) over the list, with every covenant that
   has a place. This page says which ones and where (window.ponAlianzas of the frame); a double click on one opens its page
   in a window, in a frame of the web itself (?embed=alianza-ver), so the usual permissions apply.
   What covenant.js has (bookCovs, imgAlianzaDe…) comes as a parameter: no circular import. */
import { h } from '../base.js';
import { coordsDe } from '../astro.js';
import { S } from './state.js';
import { openModal } from './core.js';

let MARCO = null, AHORA = null;   // the map's frame now on the page, and what it has to show
let LIBRO = null, LIBRO_P = null; // where the books' covenants are (viaje/iberia.json and viaje/alianzas.json)

const json = u => fetch(u).then(r => (r.ok ? r.json() : null)).catch(() => null);
/* resolves to LIBRO (also for the trips of the spies, viajeespia.js) */
export function sitiosLibro() {
  if (!LIBRO_P) LIBRO_P = Promise.all([json('viaje/iberia.json'), json('viaje/alianzas.json')]).then(([ib, otras]) => {
    LIBRO = {};
    Object.keys(otras || {}).forEach(id => { const o = otras[id]; if (o && o.p) LIBRO[id] = { p: o.p, pais: o.c || '', aprox: !!o.a }; });
    ((ib && ib.puntos) || []).forEach(o => { if (o.f && (o.c === 'viva' || o.c === 'ruina')) LIBRO[o.f] = { p: o.p, pais: '', aprox: false }; });
  }).then(() => LIBRO);
  return LIBRO_P;
}

/* the theme the user picked, for the frames (same origin) */
function tema(f) {
  try {
    const d = f.contentDocument && f.contentDocument.documentElement, t = document.documentElement.getAttribute('data-theme');
    if (!d) return;
    if (t) d.setAttribute('data-theme', t); else d.removeAttribute('data-theme');
  } catch (e) { /* the frame keeps the system's theme */ }
}
new MutationObserver(() => document.querySelectorAll('iframe.mapa-al-f, iframe.mapa-al-v').forEach(tema))
  .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

/* every covenant the account may see: [{ id, n, ruinas, propia, img, p, pais, aprox }] (p null: no place) */
function lista(d) {
  const master = S.owner === true, E = S.estado || {}, norm = d.normName;
  const libros = d.bookCovs(), porNombre = new Map(libros.map(b => [norm(b.n), b]));
  const nombreDe = id => (id.startsWith('l-') ? (libros.find(b => 'l-' + b.id === id) || {}).n : (S.al[id] || {}).n);
  const ocultas = d.otrasOcultas(), nombresOcultos = new Set([...ocultas].map(nombreDe).filter(Boolean).map(norm));
  const tribs = d.tribHidden(), vistos = new Set(), out = [];
  const pon = (c, ficha, n, ruinas, tribunales) => {
    const k = norm(n), b = porNombre.get(k);
    if (!k || vistos.has(k)) return;
    vistos.add(k);
    // (a player: nothing of the others until the books are read, which the hidden names need)
    if (!master && !c.propia && (!libros.length || ocultas.has(c._id) || (b && ocultas.has('l-' + b.id)) || nombresOcultos.has(k)
      || tribunales.concat(b ? b.trib : []).some(t => tribs.has(t)))) return;
    const co = ficha && (coordsDe(ficha.coords) || coordsDe(ficha.mapa));
    const sitio = co ? { p: [co.lon, co.lat], pais: '', aprox: false } : (b && LIBRO && LIBRO[b.id]) || { p: null, pais: '', aprox: false };
    const src = d.imgAlianzaDe(c).getAttribute('src');
    out.push({ id: c.propia ? 'propia' : c._id, n: n, ruinas: !!ruinas, propia: !!c.propia, img: src ? new URL(src, document.baseURI).href : '',
      p: sitio.p, pais: sitio.pais, aprox: sitio.aprox });
  };
  const propia = d.sagaCov(), principal = E.principal && E.principal.id;
  pon(propia, E.ficha, propia.n, false, []);
  Object.keys(S.al).filter(id => id !== principal).forEach(id => {
    const a = S.al[id];
    pon({ _id: id, n: a.n }, a.ficha, a.n, a.ruinas, [a.tribunal]);
  });
  libros.forEach(b => pon({ _id: 'l-' + b.id, n: b.n }, null, b.n, !!b.estado, [b.trib]));
  return out;
}

/* a covenant's page in a window over the map */
function abre(id, nombre) {
  const W = window.EM_WEB;
  // (the frame opens the last saga of this browser: the one of this tab, whatever another tab opened meanwhile)
  try { if (W && W.saga) localStorage.setItem('em:ultima', W.saga.id); } catch (e) { /* storage unavailable */ }
  const url = './?embed=alianza-ver#alianza--' + id;
  const f = h('iframe', { class: 'mapa-al-v', src: url, title: nombre });
  const close = openModal(nombre, [f], []);
  const alMensaje = e => {
    if (!f.isConnected) { window.removeEventListener('message', alMensaje); return; }
    if (e.source !== f.contentWindow || e.origin !== location.origin || !e.data) return;
    // (a character's editor inside the window takes it for the creator's frame: it stays here)
    if (e.data.em === 'cancelar') f.contentWindow.location.hash = '#alianza--' + id;
    else if (e.data.em === 'pj-creado') f.contentWindow.location.hash = '#pj--' + e.data.pid;
  };
  window.addEventListener('message', alMensaje);
  f.addEventListener('load', () => {
    tema(f);
    try {
      f.contentDocument.documentElement.classList.add('en-mapa');   // (the page under the window already has the effects button)
      // (Escape inside the frame closes this window, unless the frame has one of its own open)
      f.contentDocument.addEventListener('keydown', e => { if (e.key === 'Escape' && !f.contentDocument.querySelector('.modal')) close.ask(); });
    } catch (e) { /* same origin */ }
  });
  const caja = f.closest('.modal');
  if (caja) caja.classList.add('mapa-al-modal');
}

/* gives the map its covenants: when it says it is ready and the books' places are read */
function envia() {
  const f = MARCO;
  sitiosLibro().then(() => {
    if (f !== MARCO || !f.isConnected || !f.listo) return;
    const L = AHORA.filtra();
    const w = f.contentWindow;
    if (w && w.ponAlianzas) w.ponAlianzas(L.filter(a => a.p), { abre: id => { const a = L.find(x => x.id === id); if (a) abre(id, a.n); } });
    AHORA.sinSitio(L.filter(a => !a.p));
  });
}
window.addEventListener('message', e => {
  if (!MARCO || e.source !== MARCO.contentWindow || e.origin !== location.origin || !e.data || e.data.em !== 'mapa-listo') return;
  MARCO.listo = true;
  tema(MARCO);
  envia();
});

/* d: { bookCovs, imgAlianzaDe, sagaCov, tribHidden, otrasOcultas, normName } of covenant.js. The page is drawn again often:
   each time the frame is a new one, and it keeps its own state (layers and view) in sessionStorage */
export function mapaAlianzas(d) {
  const f = h('iframe', { class: 'mapa-al-f', src: 'viaje/index.html?modo=alianzas', title: 'Mapa de las alianzas' });
  const resto = h('details', { class: 'mapa-al-sin', hidden: true });
  MARCO = f;
  AHORA = {
    filtra: () => lista(d),
    sinSitio: L => {
      resto.hidden = S.owner !== true || !L.length;
      if (resto.hidden) return;
      L.sort((a, b) => a.n.localeCompare(b.n, 'es'));
      resto.replaceChildren(h('summary', { text: 'Sin sitio en el mapa · ' + L.length }),
        h('ul', null, L.map(a => h('li', null, h('a', { class: 'lnk', href: '#alianza--' + a.id, text: a.n })))));
    },
  };
  f.addEventListener('load', () => tema(f));
  return h('div', { class: 'mapa-al' }, [f, resto]);
}
