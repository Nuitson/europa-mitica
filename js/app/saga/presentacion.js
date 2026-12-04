/* El modo presentación de la galería de la sesión (#presentacion): una ventana aparte para la pantalla o la tele que ven los
   jugadores, que se pone a pantalla completa (botón, tecla F o doble clic). Solo para el máster.
   - A la derecha, siempre, los retratos de los personajes de los jugadores de la partida (galeria.pres.pjs; sin elegir, los
     que tienen jugador en su ficha).
   - En el resto, lo que está visible en la galería (galeria.js): la imagen, el nombre o las dos cosas, según los botones
     «Imagen» y «Nombre» (teclas I y N), que están aquí y en la pestaña de la galería. Con solo la imagen no sale lo que no
     tiene foto, para no descubrir quién es; con los dos apagados, nada.
   - Lo nuevo entra con un fundido; los nombres, despacio, saliendo de un desenfoque y abriéndose desde el centro, con dos
     rayas que crecen a los lados.
   - Se pone al día al momento cuando el máster cambia algo en otra ventana de este navegador, y cada pocos segundos si
     está en otro ordenador. Mientras está abierta, la pantalla no se apaga (si el navegador lo permite). */
import { h } from '../base.js';
import { S } from './state.js';
import { canWrite } from './rules.js';
import { fotosDe, galeria, guardaPres, jugadoresPres, presBotones } from './galeria.js';

const RAPIDO = 4000;   // how often it reads the saga while open (the changes from this browser arrive at once)
const P = { root: null, esc: null, lado: null, barra: null, togs: null, full: null, aviso: null, celdas: new Map(), lados: new Map(), firmaLado: '', reloj: null, quieto: null, lock: null, ro: null };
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
  const master = S.owner === true && !!S.db;
  P.aviso.hidden = master;
  if (!master) {
    P.aviso.textContent = window.EM_WEB && window.EM_WEB.offline ? 'Sin conexión: el modo presentación necesita el servidor de la saga.'
      : S.owner == null && S.db ? 'Cargando la saga…' : 'El modo presentación es del máster: entra en la saga con el código de máster.';
    P.aviso.hidden = false;
    P.esc.replaceChildren(); P.celdas.clear();
    P.lado.replaceChildren(); P.lados.clear(); P.firmaLado = '';
    P.root.classList.add('sin-lado');
    return;
  }
  const g = galeria(), p = g.pres;
  // the buttons of the bar (once it is known that this is the master), as they are now
  if (!P.togs.firstChild && canWrite()) P.togs.appendChild(presBotones());
  P.togs.querySelectorAll('.seg').forEach((b, i) => b.setAttribute('aria-pressed', String(i ? p.nom : p.img)));
  pintaLado(p);
  pintaEscena(g, p);
}

// the players' characters, on the right
function pintaLado(p) {
  const L = jugadoresPres(p).map(pj => ({ id: pj._id, n: pj.nombre || '', src: pj.retrato && pj.retrato.id ? window.EM_WEB.blobUrl(pj.retrato.id) : null }));
  P.root.classList.toggle('sin-lado', !L.length);
  const firma = JSON.stringify(L.map(x => [x.id, x.n, x.src ? x.src.length + x.src.slice(-40) : '']));
  if (firma === P.firmaLado) return;
  P.firmaLado = firma;
  const nuevos = new Map();
  const els = L.map(x => {
    const f = x.n + '|' + (x.src ? x.src.length + x.src.slice(-40) : '');
    const viejo = P.lados.get(x.id);
    if (viejo && viejo.f === f) { nuevos.set(x.id, viejo); return viejo.el; }
    const el = h('li', { class: 'pr-pj entra' }, [x.src ? h('img', { src: x.src, alt: '' }) : h('span', { class: 'pr-pj-sin', 'aria-hidden': 'true', text: inicial(x.n) }), h('span', { class: 'pr-pj-n', text: x.n })]);
    yaEntro(el);
    nuevos.set(x.id, { el: el, f: f });
    return el;
  });
  P.lados = nuevos;
  coloca(P.lado, els);
}

// what is visible in the gallery: one figure each, with its picture and its name as the buttons say
function pintaEscena(g, p) {
  const L = (p.img || p.nom ? g.items.filter(x => x.ver !== false) : [])
    .map(x => ({ id: x.id, n: x.n || '', sub: x.sub || '', src: p.img ? fotosDe(x)[0] || null : null }))
    .filter(x => p.nom || x.src);
  P.esc.classList.toggle('solo-nom', p.nom && !p.img);
  const nuevos = new Map();
  const els = L.map(x => {
    let c = P.celdas.get(x.id);
    if (!c) c = { el: h('figure', { class: 'pr-it' }), src: null, img: null, nom: null, txt: null };
    // the picture
    if (x.src !== c.src) {
      if (c.img) c.img.remove();
      c.img = x.src ? h('div', { class: 'pr-img entra' }, h('img', { src: x.src, alt: x.n })) : null;
      if (c.img) { c.el.prepend(c.img); yaEntro(c.img); }
      c.src = x.src;
    }
    // the name, which comes in slowly
    const txt = p.nom ? x.n + '|' + x.sub : null;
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
  // a name never takes more than about a third of its place
  const caps = [...P.esc.querySelectorAll('.pr-nom')];
  for (let k = 0; k < 10 && fs > 13 && caps.some(c => c.offsetHeight > c.parentNode.clientHeight * 0.36); k++) { fs = Math.floor(fs * 0.9); P.esc.style.setProperty('--fs', fs + 'px'); }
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
  const cerrar = h('button', { type: 'button', class: 'seg', onclick: () => { window.close(); setTimeout(() => { if (!window.closed) location.hash = '#master--galeria'; }, 250); } }, 'Cerrar');
  const togs = h('span', { class: 'pres-togs' });
  const barra = h('div', { class: 'pres-barra', role: 'toolbar', 'aria-label': 'Presentación' }, [togs, full, cerrar]);
  const root = h('div', { class: 'pres', role: 'region', 'aria-label': 'Presentación de la galería' }, [h('div', { class: 'pres-main' }, [esc, aviso]), h('aside', { class: 'pres-der' }, lado), barra]);
  document.body.appendChild(root);
  Object.assign(P, { root: root, esc: esc, lado: lado, barra: barra, togs: togs, full: full, aviso: aviso });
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
  else if ((k === 'i' || k === 'n') && S.owner === true && canWrite()) { e.preventDefault(); const p = galeria().pres, c = k === 'i' ? 'img' : 'nom'; guardaPres({ [c]: !p[c] }); }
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
  Object.assign(P, { root: null, esc: null, lado: null, barra: null, togs: null, full: null, aviso: null, celdas: new Map(), lados: new Map(), firmaLado: '', reloj: null, quieto: null, lock: null, ro: null });
  document.body.classList.remove('pres-on');
}

export { viewPresentacion };
