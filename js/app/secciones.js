/* The sections of the site (Tu perfil, La saga, Ayudas de juego, Zona del máster): which one each address belongs to, the
   bookmarks at the edge of the side panel, and the entries of each section, which the user can hide or reorder (saga/perfil.js).
   The start page needs it: it imports nothing from saga/. */
import { DOCS, h, ICON } from './base.js';
import { LIBROS_TEXTO } from './librostexto.js';
import { cambiaPrefs, prefs } from './prefs.js';

/* the pages of the game aids (tree.js) and their module in saga/ */
const PAGINAS = { reglas: 'librosreglas', bestiario: 'bestiarioasist', cronologia: 'casas', orden: 'orden', hechizos: 'hechizossaga', traspaso: 'traspasoia' };
['bonisagus', 'guernicus', 'mercere', 'tremere', 'nohermetica', 'jerbiton', 'tytalus', 'exmiscellanea', 'agencias', 'misterios', 'bjornaer', 'criamon', 'merinita', 'verditius',
  'reino-infernal', 'reino-divino', 'art-academe', 'lords-of-men', 'cities-guilds', 'reino-magico', 'flambeau', 'tradiciones', 'magiaprovenza'].forEach(p => { PAGINAS[p] = p; });
Object.keys(LIBROS_TEXTO).forEach(p => { PAGINAS[p] = 'librotexto'; });

/* ---------------------------------------------------------------- the sections */
// (the drawings the index already had: its engravings, img/iconos-ui.svg, and the folder of «Ayudas de juego»)
const grabado = k => '<svg viewBox="0 0 480 480" aria-hidden="true" focusable="false"><use href="img/iconos-ui.svg#' + k + '"/></svg>';
const SECCIONES = [
  { k: 'perfil', n: 'Tu perfil', corto: 'Perfil', d: 'Tus personajes y tu índice', href: '#perfil', ico: grabado('pj') },
  { k: 'saga', n: 'La saga', corto: 'Saga', d: 'Personajes, estaciones y alianzas', href: '#saga', ico: grabado('saga') },
  { k: 'ayudas', n: 'Ayudas de juego', corto: 'Ayudas', d: 'Guías, tablas, libros y hechizos', href: '#ayudas', ico: ICON.folder },
  { k: 'master', n: 'Zona del máster', corto: 'Máster', d: 'Pantalla, opciones y Tribunales', href: '#master', ico: grabado('master') }
];
const soloAyudas = () => !!(window.EM_WEB.guest || window.EM_WEB.offline);
// (the role is the one the page acts with: «jugador» while a master sees the saga as a player)
const disponibles = () => SECCIONES.filter(s => soloAyudas() ? s.k === 'ayudas' : s.k !== 'master' || window.EM_WEB.rol === 'master');

/* the saga's «Otras alianzas» (saga/home.js says which, once the saga is here): a master reaches any other covenant from the
   Tribunals of their index */
let otras = null, actual = null;
const marcaOtras = ids => { otras = new Set(ids); };
const RUTAS_SAGA = /^(saga|estaciones|agenda|personajes|grogs|pnj|pnj-nuevo|pj-nuevo|pj|armeria|vis|otras-alianzas|libros|cronica|alianza|hb|hbal|presentacion)$/;
// the section an address is from, whoever looks
function suSeccion(raw) {
  const p = String(raw || '').split('--'), k = p[0];
  if (DOCS[k]) return DOCS[k].saga ? 'saga' : 'ayudas';
  if (k === 'ayudas' || Object.prototype.hasOwnProperty.call(PAGINAS, k)) return 'ayudas';
  if (k === 'perfil') return 'perfil';
  if (k === 'master' || k === 'opciones') return 'master';
  if (k === 'alianza' && p[1] !== 'propia' && window.EM_WEB.rol === 'master' && otras && (!otras.has(p[1]) || actual === 'master')) return 'master';
  return RUTAS_SAGA.test(k) ? 'saga' : null;
}
/* the section the index shows for an address (without #); null on the start page and on an unknown one (they show the start page) */
function seccionDe(raw) {
  let sec = suSeccion(raw);
  const L = disponibles().map(s => s.k);
  if (sec === 'master' && !L.includes('master')) sec = 'saga';
  return L.includes(sec) ? sec : null;
}

/* ---------------------------------------------------------------- the side panel: one section at a time, and the bookmarks */
let marcas = null, seguir = false, abierta = null;
const CAJAS = { perfil: 'perfilside', saga: 'sagaside', ayudas: 'tree', master: 'masterside' };
const OYENTES = [];   // (favoritos.js: it follows the page too)
const alPintar = fn => OYENTES.push(fn);
function iniciaMarcas() {
  marcas = h('nav', { id: 'marcas', class: 'marcas', 'aria-label': 'Secciones' }, disponibles().map(s =>
    h('a', { class: 'marca', href: s.href, 'data-sec': s.k, title: s.n, html: s.ico + '<span>' + s.corto + '</span>',
      onclick: e => { seguir = !(e.ctrlKey || e.metaKey || e.shiftKey) && location.hash !== s.href; } })));
  document.getElementById('side').appendChild(marcas);
}
// (on a phone, true once after a bookmark: the panel stays open)
const sigueAbierto = () => { const x = seguir; seguir = false; return x; };
/* the number of things waiting on each bookmark: { perfil: 3, master: 1 } (saga/perfil.js, avisos) */
function ponAvisos(n) {
  if (!marcas) return;
  [...marcas.children].forEach(a => {
    const s = SECCIONES.find(x => x.k === a.dataset.sec), v = n[s.k] || 0, viejo = a.querySelector('b');
    if (viejo) viejo.remove();
    const t = v ? s.n + ': ' + v + (v === 1 ? ' pendiente' : ' pendientes') : s.n;
    a.title = t;
    if (!v) { a.removeAttribute('aria-label'); return; }
    a.setAttribute('aria-label', t);
    a.appendChild(h('b', { class: 'marca-n', 'aria-hidden': 'true', text: v > 99 ? '99+' : String(v) }));
  });
}
function pintaSeccion(raw) {
  const sec = seccionDe(raw), cambia = sec !== actual;
  actual = sec;
  Object.keys(CAJAS).forEach(k => { const el = document.getElementById(CAJAS[k]); if (el) el.hidden = k !== sec; });
  // (the guest's note and its way in, views.js ladoInvitado)
  if (window.EM_WEB.guest) document.getElementById('sagaside').hidden = sec !== 'ayudas';
  if (marcas) [...marcas.children].forEach(a => { if (a.dataset.sec === sec) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  if (cambia) { const c = document.querySelector('.side-in'); if (c) c.scrollTop = 0; }
  if (sec) asoma(sec, raw);
  OYENTES.forEach(fn => fn(raw));
}
/* the entry of the page in sight: its folds open (once for each page: closed again by hand, they stay closed) and, if the user
   hid it, shown while its page is open */
function asoma(sec, raw) {
  ocultaDe(sec);
  const caja = document.getElementById(CAJAS[sec]), a = caja && caja.querySelector('a[aria-current="page"]');
  if (!a) return;
  for (let li = a.closest('li'); li && caja.contains(li); li = li.parentElement.closest('li')) {
    li.hidden = false;
    // (a fold opens for what is inside it, not for its own name)
    if (abierta !== raw && li._abre && !li.firstElementChild.contains(a)) li._abre();
  }
  abierta = raw;
}

/* ---------------------------------------------------------------- the entries of a section and what the user made of them */
// in the preferences (prefs.js): indice: { saga: { orden: [keys], ocultas: [keys] }, … }
const leeIndice = () => prefs().indice || {};
const guardaIndice = x => cambiaPrefs(d => { d.indice = x; });

// base in its order, plus the keys of extra that are not there, each after the one it follows in extra
function mezcla(base, extra) {
  const out = base.slice();
  extra.forEach((k, i) => {
    if (out.includes(k)) return;
    let j = i - 1;
    while (j >= 0 && !out.includes(extra[j])) j--;
    out.splice(j < 0 ? 0 : out.indexOf(extra[j]) + 1, 0, k);
  });
  return out;
}

const LISTAS = {};   // section → { ul, mas, items: [{ k, n, ico, li }] } (the order of items is the web's own)
const propio = sec => (soloAyudas() ? null : leeIndice()[sec]) || {};
const ordenDe = (sec, keys) => mezcla((propio(sec).orden || []).filter(k => keys.includes(k)), keys);
// the entries of a section, in the user's order
function listaDe(sec) {
  const L = LISTAS[sec];
  if (!L) return [];
  const ocultas = new Set(propio(sec).ocultas || []);
  return ordenDe(sec, L.items.map(i => i.k)).map(k => Object.assign({ oculta: ocultas.has(k) }, L.items.find(i => i.k === k)));
}
function ocultaDe(sec) {
  const L = LISTAS[sec];
  if (!L) return;
  const lista = listaDe(sec), n = lista.filter(x => x.oculta).length;
  lista.forEach(x => { x.li.hidden = x.oculta; });
  L.mas.hidden = !n;
  L.mas.textContent = n === 1 ? '1 oculta' : n + ' ocultas';
}
function ordena(sec) {
  listaDe(sec).forEach(x => LISTAS[sec].ul.appendChild(x.li));
  ocultaDe(sec);
}
/* the block of the index for a section, from [key, <li>] pairs: the name and the drawing are the ones in the <li> */
function monta(sec, pares) {
  const items = pares.map(([k, li]) => {
    const a = li.querySelector('.t-doc, .t-folder'), s = a.querySelector('span').cloneNode(true), svg = a.querySelector('svg');
    s.querySelectorAll('small').forEach(x => x.remove());
    return { k: k, n: s.textContent.replace(/ · \d+$/, '').trim(), ico: svg ? svg.outerHTML : '', li: li };
  });
  LISTAS[sec] = { items: items, ul: h('ul'), mas: h('a', { class: 't-doc t-more t-ocultas', href: '#perfil--indice' }) };
  ordena(sec);
  return h('div', { class: 'tree' }, [LISTAS[sec].ul, LISTAS[sec].mas]);
}

/* keys: the order of the entries the section has now; ocultas: the hidden ones among them. What is kept about entries that are
   not there now (no PNJ yet…) stays */
function ponIndice(sec, keys, ocultas) {
  const todo = Object.assign({}, leeIndice()), antes = todo[sec] || {}, base = LISTAS[sec].items.map(i => i.k);
  const fuera = (antes.ocultas || []).filter(k => !base.includes(k)), oc = keys.filter(k => ocultas.includes(k)).concat(fuera);
  const orden = mezcla(keys, antes.orden || []);
  const igual = orden.filter(k => base.includes(k)).join() === base.join();
  const x = {};
  if (!igual) x.orden = orden;
  if (oc.length) x.ocultas = oc;
  if (x.orden || x.ocultas) todo[sec] = x; else delete todo[sec];
  guardaIndice(todo);
  ordena(sec);
}
const indiceCambiado = () => Object.keys(leeIndice()).length > 0;
function restauraIndice() { guardaIndice({}); Object.keys(LISTAS).forEach(ordena); }
// (the account's preferences have arrived: everything in its order again)
const reordena = () => Object.keys(LISTAS).forEach(ordena);

export { alPintar, disponibles, indiceCambiado, iniciaMarcas, listaDe, marcaOtras, monta, PAGINAS, pintaSeccion, ponAvisos, ponIndice, reordena, restauraIndice, seccionDe, sigueAbierto, suSeccion };
