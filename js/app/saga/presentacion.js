/* El modo presentación de la galería de la sesión (#presentacion): una ventana aparte para la pantalla o la tele que ven los
   jugadores, que se pone a pantalla completa (botón, tecla F o doble clic). Del máster; los jugadores también la ven mientras
   hay una partida en curso (saga/estado.enCurso), con el botón «Ver la presentación» de las fichas.
   - A la derecha, siempre, los retratos de los personajes de los jugadores de la partida (galeria.pres.pjs; sin elegir, los
     que tienen jugador en su ficha).
   - En el resto, lo que el máster activa con los botones «Imagen» y «Nombre» de cada cosa, dentro de la partida o en la
     lista de la galería (galeria.js: pi, pn): su imagen, su nombre o las dos cosas. Si solo hay nombres, salen grandes en
     el centro; lo que no tiene foto no sale con solo «Imagen».
   - Lo nuevo entra con un fundido; los nombres, despacio, saliendo de un desenfoque y abriéndose desde el centro, con dos
     rayas que crecen a los lados.
   - Se pone al día al momento cuando el máster cambia algo en otra ventana de este navegador, y cada pocos segundos si
     está en otro ordenador. Mientras está abierta, la pantalla no se apaga (si el navegador lo permite). */
import { h } from '../base.js';
import { S } from './state.js';
import { retratoPos } from './core.js';
import { defecto, tipoPj } from './imagenes.js';
import { fotosDe, galeria, jugadoresPres } from './galeria.js';

const RAPIDO = 4000;   // how often it reads the saga while open (the changes from this browser arrive at once)
const P = { root: null, esc: null, lado: null, barra: null, full: null, aviso: null, celdas: new Map(), lados: new Map(), firmaLado: '', reloj: null, quieto: null, lock: null, ro: null };
const fuera = () => location.hash !== '#presentacion';
const sagaN = () => (window.EM_WEB && window.EM_WEB.saga && window.EM_WEB.saga.nombre) || 'Europa Mítica';
const inicial = n => String(n || '?').trim().slice(0, 1).toUpperCase();

function viewPresentacion() {
  document.title = 'Presentación — ' + sagaN();
  document.body.classList.add('pres-on');
  const page = document.getElementById('page');
  if (page) page.replaceChildren();
  if (!P.root) crear();
  pinta();
}

/* ---------- what is on the screen */
function pinta() {
  // the master always; the players while a game is in course (saga/estado.enCurso), to follow it on their own screen
  const master = S.owner === true && !!S.db, jugador = !master && !!S.db && !!(S.estado && S.estado.enCurso && S.estado.enCurso.par);
  P.aviso.hidden = master || jugador;
  if (!master && !jugador) {
    P.aviso.textContent = window.EM_WEB && window.EM_WEB.offline ? 'Sin conexión: el modo presentación necesita el servidor de la saga.'
      : S.owner == null && S.db ? 'Cargando la saga…' : S.db ? 'Ahora no hay ninguna partida en curso: la presentación se ve mientras se juega.' : 'El modo presentación es del máster: entra en la saga con el código de máster.';
    P.aviso.hidden = false;
    P.esc.replaceChildren(); P.celdas.clear();
    P.lado.replaceChildren(); P.lados.clear(); P.firmaLado = '';
    P.root.classList.add('sin-lado');
    return;
  }
  const g = galeria();
  pintaLado(g.pres);
  pintaEscena(g);
}

// the players' characters, on the right
function pintaLado(p) {
  const L = jugadoresPres(p).map(pj => ({ id: pj._id, n: pj.nombre || '', src: (pj.retrato && pj.retrato.id ? window.EM_WEB.blobUrl(pj.retrato.id) : null) || defecto(tipoPj(pj)), pos: pj.retrato && pj.retrato.id ? retratoPos(pj) : '' }));   // (no portrait: the figure of its kind)
  P.root.classList.toggle('sin-lado', !L.length);
  const firma = JSON.stringify(L.map(x => [x.id, x.n, x.src ? x.src.length + x.src.slice(-40) : '', x.pos]));
  if (firma === P.firmaLado) return;
  P.firmaLado = firma;
  const nuevos = new Map();
  const els = L.map(x => {
    const f = x.n + '|' + (x.src ? x.src.length + x.src.slice(-40) : '') + '|' + x.pos;
    const viejo = P.lados.get(x.id);
    if (viejo && viejo.f === f) { nuevos.set(x.id, viejo); return viejo.el; }
    const el = h('li', { class: 'pr-pj entra' }, [x.src ? h('img', { src: x.src, alt: '', style: x.pos ? 'object-position:' + x.pos : null }) : h('span', { class: 'pr-pj-sin', 'aria-hidden': 'true', text: inicial(x.n) }), h('span', { class: 'pr-pj-n', text: x.n })]);
    yaEntro(el);
    nuevos.set(x.id, { el: el, f: f });
    return el;
  });
  P.lados = nuevos;
  coloca(P.lado, els);
}

// what the master puts on the screen: one figure each, with its picture and its name as its buttons say
function pintaEscena(g) {
  const L = g.items.filter(x => x.pi || x.pn)
    .map(x => ({ id: x.id, n: x.n || '', sub: x.sub || '', src: x.pi ? fotosDe(x)[0] || (x.pj && S.pj[x.pj] ? defecto(tipoPj(S.pj[x.pj])) : null) : null, nom: !!x.pn }))
    .filter(x => x.nom || x.src);
  P.esc.classList.toggle('solo-nom', L.length > 0 && L.every(x => !x.src));
  const nuevos = new Map();
  const els = L.map(x => {
    let c = P.celdas.get(x.id);
    if (!c) c = { el: h('figure', { class: 'pr-it' }), src: null, img: null, nom: null, txt: null };
    c.el.classList.toggle('solo', !x.src);   // a name without its picture, among pictures
    // the picture
    if (x.src !== c.src) {
      if (c.img) c.img.remove();
      c.img = x.src ? h('div', { class: 'pr-img entra' }, h('img', { src: x.src, alt: x.n })) : null;
      if (c.img) { c.el.prepend(c.img); yaEntro(c.img); }
      c.src = x.src;
    }
    // the name, which comes in slowly
    const txt = x.nom ? x.n + '|' + x.sub : null;
    if (txt !== c.txt) {
      if (c.nom) c.nom.remove();
      c.nom = txt ? h('figcaption', { class: 'pr-nom entra' }, [h('span', { class: 'pr-n', text: x.n }), x.sub ? h('span', { class: 'pr-sub', text: x.sub }) : null]) : null;
      if (c.nom) { c.el.appendChild(c.nom); yaEntro(c.nom); }
      c.txt = txt;
    }
    nuevos.set(x.id, c);
    return c.el;
  });
  P.celdas = nuevos;
  coloca(P.esc, els);
  // nothing to show: the saga's name, very faint
  if (!els.length) P.esc.replaceChildren(h('p', { class: 'pr-vacio', text: sagaN() }));
  encaja();
}

// puts the elements in order touching only what changes (an element moved would play its entrance again)
function coloca(box, els) {
  [...box.children].forEach(c => { if (!els.includes(c)) c.remove(); });
  els.forEach((el, i) => { if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null); });
}
// the entrance plays once
function yaEntro(el) { setTimeout(() => { el.classList.remove('entra'); if (P.root) encaja(); }, 3200); }

// the grid that leaves the pictures biggest, and the size of the names
function encaja() {
  const n = P.esc.querySelectorAll('.pr-it').length, r = P.esc.getBoundingClientRect();
  if (!n || !r.width) return;
  // the names alone: big, with air around them (a long one takes two lines)
  if (P.esc.classList.contains('solo-nom')) {
    const its = P.esc.querySelectorAll('.pr-it'), cs = getComputedStyle(P.esc);
    const libre = (P.esc.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) * 0.84;
    const usa = () => its[its.length - 1].offsetTop + its[its.length - 1].offsetHeight - its[0].offsetTop;
    let fs = Math.round(Math.max(20, Math.min(76, r.height / (n * 3.2), r.width / 17)));
    P.esc.style.setProperty('--fs', fs + 'px');
    for (let k = 0; k < 16 && fs > 16 && usa() > libre; k++) { fs = Math.floor(fs * 0.92); P.esc.style.setProperty('--fs', fs + 'px'); }
    return;
  }
  const conNom = !!P.esc.querySelector('.pr-nom');
  let cols = 1, mejor = 0;
  for (let c = 1; c <= n; c++) {
    const filas = Math.ceil(n / c), w = r.width / c, alto = r.height / filas * (conNom ? 0.82 : 1);
    const s = Math.min(w, alto * 0.8);   // a portrait, about 4:5
    if (s > mejor + 0.5) { mejor = s; cols = c; }
  }
  P.esc.style.setProperty('--cols', cols);
  P.esc.style.setProperty('--filas', Math.ceil(n / cols));
  let fs = Math.round(Math.max(16, Math.min(52, r.width / cols / 15, r.height / Math.ceil(n / cols) / 9)));
  P.esc.style.setProperty('--fs', fs + 'px');
  // a name never takes more than about a third of its place (all of it, a name without its picture)
  const caps = [...P.esc.querySelectorAll('.pr-nom')];
  const grande = c => c.offsetHeight > c.parentNode.clientHeight * (c.parentNode.classList.contains('solo') ? 0.9 : 0.36) || c.scrollWidth > c.parentNode.clientWidth + 1;
  for (let k = 0; k < 10 && fs > 13 && caps.some(grande); k++) { fs = Math.floor(fs * 0.9); P.esc.style.setProperty('--fs', fs + 'px'); }
  // each picture as tall as its place leaves under the name, so that the name goes right below it
  P.esc.querySelectorAll('.pr-it').forEach(f => {
    const cap = f.querySelector('.pr-nom');
    f.style.setProperty('--alto', Math.max(40, Math.floor(f.clientHeight - (cap ? cap.offsetHeight + (parseFloat(getComputedStyle(f).rowGap) || 0) : 0))) + 'px');
  });
}

/* ---------- the window */
function crear() {
  const esc = h('div', { class: 'pres-esc' });
  const lado = h('ul', { class: 'pres-lado', 'aria-label': 'Los jugadores' });
  const aviso = h('p', { class: 'pres-aviso', hidden: true });
  const full = h('button', { type: 'button', class: 'seg', title: 'Tecla F o doble clic', onclick: () => pantallaCompleta() }, 'Pantalla completa');
  const cerrar = h('button', { type: 'button', class: 'seg', onclick: () => { window.close(); setTimeout(() => { if (!window.closed) location.hash = S.owner === true ? '#master--galeria' : '#personajes'; }, 250); } }, 'Cerrar');
  const barra = h('div', { class: 'pres-barra', role: 'toolbar', 'aria-label': 'Presentación' }, [full, cerrar]);
  const root = h('div', { class: 'pres', role: 'region', 'aria-label': 'Presentación de la galería' }, [h('div', { class: 'pres-main' }, [esc, aviso]), h('aside', { class: 'pres-der' }, lado), barra]);
  document.body.appendChild(root);
  Object.assign(P, { root: root, esc: esc, lado: lado, barra: barra, full: full, aviso: aviso });
  // the bar and the pointer go away when the mouse is still
  const despierta = () => { root.classList.remove('quieto'); clearTimeout(P.quieto); P.quieto = setTimeout(() => { if (!barra.matches(':hover, :focus-within')) root.classList.add('quieto'); }, 2600); };
  ['pointermove', 'pointerdown', 'keydown'].forEach(t => root.addEventListener(t, despierta));
  despierta();
  root.addEventListener('dblclick', e => { if (!e.target.closest('.pres-barra')) pantallaCompleta(); });
  document.addEventListener('keydown', teclas);
  document.addEventListener('fullscreenchange', rotulo);
  window.addEventListener('hashchange', salir);
  document.addEventListener('visibilitychange', despiertaPantalla);
  if (window.ResizeObserver) { P.ro = new ResizeObserver(() => encaja()); P.ro.observe(esc); }
  // reads the saga often while open: on another computer, the master's changes arrive within a few seconds
  P.reloj = setInterval(() => { if (document.visibilityState === 'visible' && S.db && S.db._poll) S.db._poll(); }, RAPIDO);
  despiertaPantalla();
  rotulo();
}
function teclas(e) {
  if (fuera() || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
  const k = e.key.toLowerCase();
  if (k === 'f') { e.preventDefault(); pantallaCompleta(); }
}
function pantallaCompleta() {
  const d = document;
  if (d.fullscreenElement) { d.exitFullscreen().catch(() => {}); return; }
  if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => {});
}
function rotulo() {
  if (P.full) P.full.textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
  if (P.root) setTimeout(encaja, 120);
}
// keeps the screen on while it shows
async function despiertaPantalla() {
  if (fuera() || document.visibilityState !== 'visible' || !navigator.wakeLock || P.lock) return;
  try { P.lock = await navigator.wakeLock.request('screen'); P.lock.addEventListener('release', () => { P.lock = null; }); } catch (e) { P.lock = null; }
}
// another page of the saga: the presentation goes away
function salir() {
  if (!fuera() || !P.root) return;
  clearInterval(P.reloj); clearTimeout(P.quieto);
  if (P.ro) P.ro.disconnect();
  if (P.lock) P.lock.release().catch(() => {});
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  document.removeEventListener('keydown', teclas);
  document.removeEventListener('fullscreenchange', rotulo);
  document.removeEventListener('visibilitychange', despiertaPantalla);
  window.removeEventListener('hashchange', salir);
  P.root.remove();
  Object.assign(P, { root: null, esc: null, lado: null, barra: null, full: null, aviso: null, celdas: new Map(), lados: new Map(), firmaLado: '', reloj: null, quieto: null, lock: null, ro: null });
  document.body.classList.remove('pres-on');
}

export { viewPresentacion };
