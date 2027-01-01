/* El modo presentación de la galería de la sesión (#presentacion): una ventana aparte para la pantalla o la tele que ven los
   jugadores, que se pone a pantalla completa (botón, tecla F o doble clic). Del máster; los jugadores también la ven mientras
   hay una partida en curso (saga/estado.enCurso), con el botón «Ver la presentación» de las fichas.
   - A la derecha, siempre, los retratos de los personajes de los jugadores de la partida (galeria.pres.pjs; sin elegir, los
     que tienen jugador en su ficha). Con la partida en curso, cada jugador dice al entrar a quién lleva (saga/mesaquien.js) y
     su nombre sale debajo del personaje.
   - En el resto, lo que el máster activa con los botones «Imagen» y «Nombre» de cada cosa, dentro de la partida o en la
     lista de la galería (galeria.js: pi, pn). La foto de la ubicación encendida (o, sin ninguna, la del lugar) es el fondo,
     con su nombre abajo; todo lo demás, ventanitas encima, que cada uno mueve y amplía para sí (saga/ventanitas.js). Si solo
     hay nombres, salen grandes en el centro; lo que no tiene foto no sale con solo «Imagen».
   - Lo cerrado a miniatura (pm) se queda en filas: los PNJ abajo, de lado a lado de la escena (la barra sube por encima), y
     lo demás arriba; con el ratón o el teclado encima sale su nombre y, al pulsarlo, su imagen, su nombre y las notas. El
     icono «Personajes» de la barra abre una ventana con las miniaturas de los PNJ, más grandes.
   - Lo nuevo entra con un fundido; los nombres, despacio, saliendo de un desenfoque y abriéndose desde el centro, con dos
     rayas que crecen a los lados. Un lugar o una imagen que llega habiendo PNJ sale delante de todo y poco a poco pasa detrás.
   - Se pone al día al momento cuando el máster cambia algo en otra ventana de este navegador, y cada pocos segundos si
     está en otro ordenador. Mientras está abierta, la pantalla no se apaga (si el navegador lo permite).
   - Con un clic en una imagen (o en el fondo, o en una miniatura) se despliega a su lado el panel de notas: las que hay sobre ella y una casilla para añadir
     otra. Son notas de los jugadores (pnotas/{id}, como las de la ventana flotante, saga/partidas.js), firmadas: públicas, que
     ven todos los de la saga y el máster dentro de su partida, u ocultas, que solo ven el máster y quien la escribió (y no
     salen en la pantalla limpia); una parte de una partida usa su par y ref, y una imagen suelta de la galería, la partida en
     curso y «gal-{id}». Cada nota solo la borra quien la escribió (o un máster). */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, localPut, retratoPos, stamp } from './core.js';
import { newId } from './rules.js';
import { notaLi, notaModo, notasDe } from './partidas.js';
import { defecto, tipoPj } from './imagenes.js';
import { fotosDe, galeria, jugadoresMesa, tipoDe } from './galeria.js';
import { desmontaMesa, pantallaLimpia, pintaMesa } from './mesa.js';
import { marcas } from './mesacombate.js';
import { ventanitas } from './ventanitas.js';
import { abierto as eligiendo, cierra as cierraQuien, desmonta as desmontaQuien, llevanA, monta as montaQuien, pide as pideQuien } from './mesaquien.js';

const RAPIDO = 4000;   // how often it reads the saga while open (the changes from this browser arrive at once)
const FRENTE = 7300;   // how long a new place stays in front of the characters (css: pr-frente)
const P = { root: null, esc: null, lado: null, barra: null, full: null, aviso: null, fondos: null, vents: null, arriba: null, abajo: null, vacio: null, v: null, fondo: null, frente: null, antes: null, celdas: new Map(), minis: new Map(), lados: new Map(), firmaLado: '', reloj: null, quieto: null, lock: null, ro: null, notas: null, globo: null, globoDe: null, perBot: null, pers: null };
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
    vaciaEsc();
    P.lado.replaceChildren(); P.lados.clear(); P.firmaLado = '';
    P.root.classList.add('sin-lado');
    cierraNotas();
    desmontaMesa();
    desmontaQuien();
    return;
  }
  // while a game is in course, the common table: characters, rolls and combat (saga/mesa.js)
  const jugando = !!(S.estado && S.estado.enCurso && S.estado.enCurso.par);
  if (jugando) montaQuien(P.root, pinta); else desmontaQuien();
  pintaMesa(P.root, jugando);
  const g = galeria();
  pintaLado(g.pres);
  pintaEscena(g);
  if (P.notas) P.notas.pinta();
  pideQuien();
}

// the players' characters, on the right
function pintaLado(p) {
  const jugando = !!(S.estado && S.estado.enCurso && S.estado.enCurso.par);
  const L = jugadoresMesa(p).map(pj => ({ j: llevanA(pj._id).join(', '), pj: jugando ? pj : null, est: jugando ? JSON.stringify([pj.heridas, pj.fatiga, pj.contusiones]) : '', id: pj._id, n: pj.nombre || '', src: (pj.retrato && pj.retrato.id ? window.EM_WEB.blobUrl(pj.retrato.id) : null) || defecto(tipoPj(pj)), pos: pj.retrato && pj.retrato.id ? retratoPos(pj) : '' }));   // (no portrait: the figure of its kind)
  P.root.classList.toggle('sin-lado', !L.length);
  const firma = JSON.stringify(L.map(x => [x.id, x.n, x.src ? x.src.length + x.src.slice(-40) : '', x.pos, x.est, x.j]));
  if (firma === P.firmaLado) return;
  P.firmaLado = firma;
  const nuevos = new Map();
  const els = L.map(x => {
    const f = x.n + '|' + (x.src ? x.src.length + x.src.slice(-40) : '') + '|' + x.pos + '|' + x.est + '|' + x.j;
    const viejo = P.lados.get(x.id);
    if (viejo && viejo.f === f) { nuevos.set(x.id, viejo); return viejo.el; }
    const el = h('li', { class: viejo ? 'pr-pj' : 'pr-pj entra' }, [x.src ? h('img', { src: x.src, alt: '', style: x.pos ? 'object-position:' + x.pos : null }) : h('span', { class: 'pr-pj-sin', 'aria-hidden': 'true', text: inicial(x.n) }), h('span', { class: 'pr-pj-n', text: x.n }), x.j ? h('span', { class: 'pr-pj-j', title: x.j, text: x.j }) : null, x.pj ? marcas(x.pj) : null]);
    yaEntro(el);
    nuevos.set(x.id, { el: el, f: f });
    return el;
  });
  P.lados = nuevos;
  coloca(P.lado, els);
}

/* what the master puts on the screen: the location (or the place) behind, the rest in little windows over it, and what is
   closed into a thumbnail in the corners */
function pintaEscena(g) {
  const todo = g.items.filter(x => x.pi || x.pn)
    .map(x => ({ id: x.id, n: x.n || '', sub: x.sub || '', k: tipoDe(x), t: x.t || 0, mini: !!x.pm, src: x.pi ? fotosDe(x)[0] || (x.pj && S.pj[x.pj] ? defecto(tipoPj(S.pj[x.pj])) : null) : null, nom: !!x.pn, par: x.par || '', ref: x.ref || '' }))
    .filter(x => x.nom || x.src);
  const L = todo.filter(x => !x.mini);
  const ultimo = k => L.filter(x => x.k === k && x.src).sort((a, b) => b.t - a.t)[0];
  const fondo = ultimo('ubis') || ultimo('lugares') || null;
  const vents = L.filter(x => x !== fondo);
  const soloNom = L.length > 0 && L.every(x => !x.src);
  // what arrives now: a place or a picture, with characters already there
  const antes = P.antes, hayPnj = x => x.k === 'pnj';
  const nuevo = antes && [...antes.values()].some(hayPnj) && vents.some(x => hayPnj(x) && antes.has(x.id))
    ? L.filter(x => x.src && !hayPnj(x) && !(antes.get(x.id) || {}).src).sort((a, b) => b.t - a.t)[0] : null;
  const salen = antes ? todo.filter(x => x.mini && (antes.get(x.id) || {}).src).map(x => ({ x: x, src: antes.get(x.id).src, de: cajaDe(x.id) })) : [];
  P.antes = new Map(L.map(x => [x.id, x]));
  pintaFondo(fondo);
  pintaVentanas(vents, soloNom);
  pintaMinis(todo.filter(x => x.mini));
  if (g.items.length) P.v.poda(new Set(g.items.map(x => x.id)));
  // nothing to show: the saga's name, very faint
  P.vacio.textContent = sagaN();
  P.vacio.hidden = L.length > 0;
  // a note's panel goes away with what it is about
  if (P.notas && !(P.notas.mini ? todo.some(x => x.mini && x.id === P.notas.id) : L.some(x => x.id === P.notas.id))) cierraNotas();
  cuenta();
  encaja();
  if (P.frente && !L.some(x => x.id === P.frente.id)) quitaFrente();
  if (nuevo) alFrente(nuevo, nuevo === fondo);
  salen.forEach(encoge);
}
function vaciaEsc() {
  quitaFrente();
  [P.fondos, P.vents, P.arriba, P.abajo].forEach(el => el.replaceChildren());
  P.celdas.clear(); P.minis.clear(); P.fondo = null; P.antes = null; P.vacio.hidden = true;
  ocultaNombre(); cierraPers(); P.perBot.hidden = true; P.root.style.setProperty('--minis', '0px');
}
// the picture behind everything, changing with a crossfade, and its name
function pintaFondo(x) {
  let f = P.fondo;
  if (f && (!x || f.src !== x.src || f.x.id !== x.id)) {
    const el = f.el, cap = f.cap;
    if (cap) cap.remove();
    el.classList.add(x ? 'debajo' : 'sale');   // (under the one coming in until this one is whole)
    setTimeout(() => el.remove(), 1500);
    f = P.fondo = null;
  }
  if (!x) return;
  if (!f) {
    const el = h('div', { class: 'pr-fondo entra', title: 'Clic: notas sobre ' + (x.n || 'esta imagen') }, h('img', { src: x.src, alt: x.n }));
    P.fondos.appendChild(el); yaEntro(el);
    f = P.fondo = { el: el, src: x.src, cap: null, txt: null };
  }
  f.x = x;
  const txt = x.nom ? x.n + '|' + x.sub : null;
  if (txt !== f.txt) {
    if (f.cap) f.cap.remove();
    f.cap = txt ? rotuloDe(x, 'pr-nom pr-rotulo entra') : null;
    if (f.cap) { P.fondos.appendChild(f.cap); yaEntro(f.cap); }
    f.txt = txt;
  }
}
// the name, which comes in slowly
const rotuloDe = (x, cls) => h('figcaption', { class: cls }, [h('span', { class: 'pr-n', text: x.n }), x.sub ? h('span', { class: 'pr-sub', text: x.sub }) : null]);
// one little window each; with names alone, the names big in the middle
function pintaVentanas(L, soloNom) {
  if (P.vents.classList.contains('solo-nom') !== soloNom) { P.vents.replaceChildren(); P.celdas.clear(); }
  P.vents.classList.toggle('solo-nom', soloNom);
  const nuevos = new Map();
  const els = L.map(x => {
    let c = P.celdas.get(x.id);
    if (!c) {
      c = { id: x.id, el: h('figure', { class: soloNom ? 'pr-it' : 'pr-it pr-vent', 'data-id': x.id }), src: null, img: null, nom: null, txt: null, ar: .75, g: null };
      if (!soloNom) {
        Object.assign(c.el, { tabIndex: 0, title: 'Arrastra para mover; clic: notas' });
        c.el.setAttribute('role', 'button');
        c.el.appendChild(h('span', { class: 'pr-tira', 'aria-hidden': 'true' }));
        P.v.atiende(c);
      }
    }
    c.x = x; c.pnj = x.k === 'pnj'; c.sin = !x.src;
    c.el.classList.toggle('solo', !x.src);   // a name without its picture
    if (!soloNom) c.el.setAttribute('aria-label', (x.n || 'Imagen') + ': Intro abre las notas, las flechas la mueven, + y − cambian su tamaño');
    // the picture
    if (x.src !== c.src) {
      if (c.img) c.img.remove();
      c.img = null;
      if (x.src) {
        const img = h('img', { src: x.src, alt: x.n, draggable: 'false' });
        img.addEventListener('load', () => { if (img.naturalHeight) { c.ar = img.naturalWidth / img.naturalHeight; img.style.aspectRatio = c.ar; encaja(); } });
        img.style.aspectRatio = c.ar;
        c.img = h('div', { class: 'pr-img entra' }, img);
        c.el.prepend(c.img); yaEntro(c.img);
      }
      c.src = x.src;
    }
    const txt = x.nom ? x.n + '|' + x.sub : null;
    if (txt !== c.txt) {
      if (c.nom) c.nom.remove();
      c.nom = txt ? rotuloDe(x, 'pr-nom entra') : null;
      if (c.nom) { c.el.insertBefore(c.nom, c.el.querySelector('.pr-tira')); yaEntro(c.nom); }
      c.txt = txt;
    }
    nuevos.set(x.id, c);
    return c.el;
  });
  P.celdas = nuevos;
  // (a window is not moved in the page: it would lose the focus and play its entrance again)
  if (soloNom) coloca(P.vents, els);
  else {
    [...P.vents.children].forEach(el => { if (!els.includes(el)) el.remove(); });
    els.forEach(el => { if (!el.isConnected) { P.vents.appendChild(el); sube(el); } });
  }
}
// to the front of its layer: pictures and places under the characters
let ORDEN = 0;
function sube(el) {
  const c = P.celdas.get(el.dataset.id);
  if (c) el.style.zIndex = (c.pnj ? 20000 : 10000) + (++ORDEN % 9000);
}
// the thumbnails: rows of the characters resting on the bottom edge, of the rest under the top one
function pintaMinis(L) {
  const nuevos = new Map();
  L.forEach(x => {
    const f = [x.n, x.src, x.k].join('|');
    let m = P.minis.get(x.id);
    if (!m || m.f !== f) {
      const el = h('button', { type: 'button', class: 'pr-mini' + (m ? '' : ' entra'), 'aria-label': (x.n || 'Imagen') + ': ver y leer las notas' },
        x.src ? h('img', { src: x.src, alt: '', draggable: 'false' }) : h('span', { 'aria-hidden': 'true', text: inicial(x.n) }));
      el.addEventListener('click', () => { ocultaNombre(); abreNotas(P.minis.get(x.id).x, el, true); });
      el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') muestraNombre(el, x.id); });
      el.addEventListener('focus', () => { if (el.matches(':focus-visible')) muestraNombre(el, x.id); });
      el.addEventListener('pointerleave', ocultaNombre);
      el.addEventListener('blur', ocultaNombre);
      if (m) m.el.replaceWith(el);
      m = { el: el, f: f };
    }
    m.x = x;
    nuevos.set(x.id, m);
  });
  [[P.arriba, false], [P.abajo, true]].forEach(([box, pnj]) => coloca(box, L.filter(x => (x.k === 'pnj') === pnj).map(x => nuevos.get(x.id).el)));
  P.minis = nuevos;
  if (P.globoDe && !P.globoDe.isConnected) ocultaNombre();
  pintaPers();
}
// the name of the thumbnail under the mouse or the keyboard: one label in the scene, so the rows do not clip it
function muestraNombre(el, id) {
  const m = P.minis.get(id), g = P.globo;
  if (!m) return;
  P.globoDe = el;
  g.textContent = m.x.n || 'Imagen';
  g.style.left = '0px';
  g.hidden = false;
  const r = P.esc.getBoundingClientRect(), a = el.getBoundingClientRect();
  g.style.left = Math.round(Math.max(4, Math.min(r.width - g.offsetWidth - 4, a.left - r.left + (a.width - g.offsetWidth) / 2))) + 'px';
  g.style.top = Math.round(P.arriba.contains(el) ? a.bottom - r.top + 4 : a.top - r.top - g.offsetHeight - 4) + 'px';
}
function ocultaNombre() { if (P.globo) { P.globo.hidden = true; P.globoDe = null; } }
/* ---------- «Personajes»: the characters' thumbnails, bigger and with their names, in a little window by the bar */
const pnjMinis = () => [...P.minis.values()].filter(m => m.x.k === 'pnj').map(m => m.x);
function abrePers() {
  if (P.pers) { cierraPers(); return; }
  cierraNotas();
  const lista = h('div', { class: 'pr-pers-l' });
  const box = h('div', { class: 'pr-notas pr-pers', role: 'dialog', 'aria-label': 'Personajes' }, [
    h('div', { class: 'pr-notas-cab' }, [h('b', { text: 'Personajes' }), h('button', { type: 'button', class: 'pr-notas-x', 'aria-label': 'Cerrar los personajes', onclick: () => cierraPers(true) }, '×')]),
    lista]);
  P.root.appendChild(box);
  P.pers = { el: box, lista: lista, firma: '' };
  P.perBot.setAttribute('aria-expanded', 'true');
  pintaPers();
  cuenta();
  situaPers();
  const uno = lista.querySelector('button');
  if (uno) uno.focus({ preventScroll: true });
}
// (the polling comes by every few seconds: drawn again only when something changes, keeping the focus and the scroll)
function pintaPers() {
  const L = pnjMinis();
  P.perBot.hidden = !L.length;
  if (!P.pers) return;
  if (!L.length) { cierraPers(); return; }
  const firma = JSON.stringify(L.map(x => [x.id, x.n, x.src]));
  if (firma === P.pers.firma) return;
  P.pers.firma = firma;
  const lista = P.pers.lista, y = lista.scrollTop, foco = lista.contains(document.activeElement) ? document.activeElement.dataset.id : null;
  lista.replaceChildren(...L.map(x => h('button', { type: 'button', class: 'pr-per', 'data-id': x.id, 'aria-label': (x.n || 'Imagen') + ': ver y leer las notas', onclick: () => notasDesdePers(x.id) }, [
    h('span', { class: 'pr-per-f' }, x.src ? h('img', { src: x.src, alt: '', draggable: 'false' }) : h('span', { 'aria-hidden': 'true', text: inicial(x.n) })),
    h('span', { class: 'pr-per-n', text: x.n || 'Imagen' })])));
  lista.scrollTop = y;
  const el = foco && [...lista.children].find(b => b.dataset.id === foco);
  if (el) el.focus({ preventScroll: true });
}
// the notes open beside the thumbnail of the bottom row, which stays when this window goes
function notasDesdePers(id) {
  const m = P.minis.get(id);
  cierraPers();
  if (m) abreNotas(m.x, m.el, true);
}
// above the bar (under it, when it is at the top), centred on its icon and whole inside the window
function situaPers() {
  if (!P.pers) return;
  const box = P.pers.el, b = P.barra, i = P.perBot.getBoundingClientRect(), W = P.root.clientWidth, H = P.root.clientHeight;
  const w = Math.min(420, W - 24), enAlto = b.offsetTop < 20, libre = enAlto ? H - b.offsetTop - b.offsetHeight - 20 : b.offsetTop - 20;
  const cabe = libre >= 180;   // (a very low window: over the bar, from the top)
  Object.assign(box.style, { width: w + 'px', left: Math.round(Math.max(12, Math.min(W - 12 - w, i.left + (i.width - w) / 2))) + 'px',
    maxHeight: (cabe ? libre : H - 24) + 'px', top: !cabe ? '12px' : enAlto ? (b.offsetTop + b.offsetHeight + 8) + 'px' : 'auto', bottom: cabe && !enAlto ? (H - b.offsetTop + 8) + 'px' : 'auto' });
}
function cierraPers(foco) {
  if (!P.pers) return;
  P.pers.el.remove(); P.pers = null;
  P.perBot.setAttribute('aria-expanded', 'false');
  if (foco) P.perBot.focus({ preventScroll: true });
}
// how many notes each has
function cuenta() {
  const n = x => String(notasVis(...refDe(x)).length || '');
  P.celdas.forEach(c => { c.el.dataset.notas = c.el.classList.contains('pr-vent') ? n(c.x) : ''; });
  P.minis.forEach(m => { m.el.dataset.notas = n(m.x); });
  if (P.pers) [...P.pers.lista.children].forEach(b => { const m = P.minis.get(b.dataset.id); if (m) b.firstChild.dataset.notas = n(m.x); });
  if (P.fondo) P.fondo.el.dataset.notas = n(P.fondo.x);
}
/* ---------- a new place, in front of the characters until it slowly goes behind them */
function alFrente(x, entero) {
  retiraFrente();
  const el = h('div', { class: entero ? 'pr-frente entero' : 'pr-frente', 'aria-hidden': 'true' }, h('img', { src: x.src, alt: '' }));
  P.esc.appendChild(el);
  P.frente = { id: x.id, el: el, entero: entero, reloj: setTimeout(quitaFrente, FRENTE) };
  sigue();
}
// over its window, wherever it is now
function sigue() {
  const f = P.frente, c = f && !f.entero && P.celdas.get(f.id);
  if (c && c.img) Object.assign(f.el.style, { left: c.el.style.left, top: c.el.style.top, width: c.el.style.width, aspectRatio: c.ar });
}
function quitaFrente() { if (P.frente) { clearTimeout(P.frente.reloj); P.frente.el.remove(); P.frente = null; } }
// another arrives meanwhile: this one fades from where it is
function retiraFrente() {
  if (!P.frente) return;
  const el = P.frente.el, op = getComputedStyle(el).opacity;
  clearTimeout(P.frente.reloj); P.frente = null;
  Object.assign(el.style, { animation: 'none', opacity: op });
  void el.offsetWidth;
  Object.assign(el.style, { transition: 'opacity .6s', opacity: 0 });
  setTimeout(() => el.remove(), 650);
}
/* ---------- a picture shrinks into its thumbnail */
function cajaDe(id) {
  const c = P.celdas.get(id);
  if (P.fondo && P.fondo.x.id === id) return P.fondo.el.getBoundingClientRect();
  return c && c.img ? c.img.getBoundingClientRect() : null;
}
function encoge(s) {
  const m = P.minis.get(s.x.id);
  if (!m || !s.de || !s.de.width || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const R = P.esc.getBoundingClientRect(), a = m.el.getBoundingClientRect();
  const el = h('img', { class: 'pr-vuela', src: s.src, alt: '', style: 'left:' + (s.de.left - R.left) + 'px;top:' + (s.de.top - R.top) + 'px;width:' + s.de.width + 'px;height:' + s.de.height + 'px' });
  P.esc.appendChild(el);
  void el.offsetWidth;
  Object.assign(el.style, { left: (a.left - R.left) + 'px', top: (a.top - R.top) + 'px', width: a.width + 'px', height: a.height + 'px', opacity: .2 });
  setTimeout(() => el.remove(), 750);
}

// puts the elements in order touching only what changes (an element moved would play its entrance again)
function coloca(box, els) {
  [...box.children].forEach(c => { if (!els.includes(c)) c.remove(); });
  els.forEach((el, i) => { if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null); });
}
// the entrance plays once
function yaEntro(el) { setTimeout(() => { el.classList.remove('entra'); if (P.root) encaja(); }, 3200); }

// where everything goes, in the room the bar and the thumbnails leave
function encaja() {
  if (!P.root) return;
  const r = P.esc.getBoundingClientRect(), b = P.barra;
  if (!r.width) return;
  // the characters' thumbnails rest on the bottom edge: a bar at the bottom goes up above them (with room for a name)
  P.root.style.setProperty('--minis', (P.abajo.childElementCount ? P.abajo.offsetHeight + 16 : 0) + 'px');
  // what the bar covers, at the top or at the bottom (offsetTop: it does not count its hiding)
  const br = b.getBoundingClientRect();
  let arriba = 0, abajo = 0;
  if (br.width && br.left < r.right && br.right > r.left && b.offsetTop < r.bottom && b.offsetTop + b.offsetHeight > r.top) {
    if (b.offsetTop - r.top < 20) arriba = b.offsetTop + b.offsetHeight - r.top + 6; else abajo = r.bottom - b.offsetTop + 6;
  }
  P.esc.style.setProperty('--arriba', (arriba || 8) + 'px');
  situaPers();
  // what the bar and the thumbnails take, on each side
  const techo = Math.max(arriba, P.arriba.childElementCount ? P.arriba.offsetTop + P.arriba.offsetHeight + 6 : 0);
  const suelo = Math.max(abajo, P.abajo.childElementCount ? r.height - P.abajo.offsetTop + 6 : 0);
  const cap = P.fondo && P.fondo.cap, solo = P.vents.classList.contains('solo-nom');
  if (cap) cap.style.bottom = (suelo || 10) + 'px';
  P.vents.style.paddingTop = solo && techo ? 'max(5vmin, ' + techo + 'px)' : '';
  P.vents.style.paddingBottom = solo && suelo ? 'max(5vmin, ' + suelo + 'px)' : '';
  if (solo) { ajustaNombres(); return; }
  P.v.coloca([...P.celdas.values()], { arriba: techo, abajo: cap ? (suelo || 10) + cap.offsetHeight + 4 : suelo });
  sigue();
}
// the names alone: big, with air around them (a long one takes two lines)
function ajustaNombres() {
  const box = P.vents, its = box.children, n = its.length, r = box.getBoundingClientRect();
  if (!n) return;
  const cs = getComputedStyle(box), libre = (box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) * 0.84;
  const usa = () => its[n - 1].offsetTop + its[n - 1].offsetHeight - its[0].offsetTop;
  let fs = Math.round(Math.max(20, Math.min(76, r.height / (n * 3.2), r.width / 17)));
  box.style.setProperty('--fs', fs + 'px');
  for (let k = 0; k < 16 && fs > 16 && usa() > libre; k++) { fs = Math.floor(fs * 0.92); box.style.setProperty('--fs', fs + 'px'); }
}

/* ---------- the notes on a picture: a panel unfolds beside it */
const refDe = x => x.par && x.ref ? [x.par, x.ref] : [(S.estado && S.estado.enCurso && S.estado.enCurso.par) || '', 'gal-' + x.id];
// on the clean screen (the TV) the hidden ones are neither seen nor counted, as with the hidden rolls
const notasVis = (par, ref) => notasDe(par, ref).filter(y => !(y.oculta && pantallaLimpia()));
// mini: from its thumbnail, with its picture on top
function abreNotas(x, ancla, mini) {
  if (P.notas && P.notas.id === x.id && P.notas.mini === !!mini) { cierraNotas(); return; }
  cierraNotas();
  cierraPers();
  const [par, ref] = refDe(x), n = x.n || 'esta imagen';
  const list = h('ul', { class: 'pn-list' });
  const ta = h('textarea', { rows: 3, maxlength: '1500', 'aria-label': 'Tu nota sobre ' + n, placeholder: 'Lo que sabéis, sospecháis o queréis recordar de ' + n + '…' });
  const go = h('button', { type: 'button', class: 'seg' }, 'Guardar la nota');
  const modo = notaModo();
  const box = h('div', { class: 'pr-notas', role: 'dialog', 'aria-label': 'Notas sobre ' + n }, [
    h('div', { class: 'pr-notas-cab' }, [h('b', { text: mini ? x.n || 'Imagen' : 'Notas · ' + n }), h('button', { type: 'button', class: 'pr-notas-x', 'aria-label': 'Cerrar las notas', onclick: () => cierraNotas() }, '×')]),
    mini && x.src ? h('img', { class: 'pr-notas-img', src: x.src, alt: x.n }) : null,
    list, ta, h('div', { class: 'pr-notas-pie' }, [modo.el, go])]);
  const situa = () => {
    if (box.isConnected) box.style.top = Math.round(Math.max(12, Math.min(ancla.getBoundingClientRect().top, P.root.clientHeight - box.offsetHeight - 12))) + 'px';
  };
  const pinta = () => {
    const L = notasVis(par, ref);
    list.replaceChildren(...(L.length ? L.map(y => notaLi(y, y.autor === S.uid || S.owner === true, pinta))
      : [h('li', { class: 'pn-vacia', text: 'Todavía no hay notas sobre ' + n + '.' })]));
    situa();
  };
  go.addEventListener('click', async () => {
    const t = ta.value.trim();
    if (!t) { ta.focus(); return; }
    const W = window.EM_WEB || {}, id = newId('nota');
    const datos = stamp({ par: par, ref: ref, n: x.n || 'Imagen', texto: t, autor: S.uid, nombre: (W.user && (W.user.nombre || W.user.usuario)) || '' }, true);
    if (modo.oculta()) datos.oculta = true;
    go.disabled = true;
    if (await dbWrite(() => S.db.doc('pnotas/' + id).set(datos), 'Nota guardada')) { localPut('pno', id, datos); ta.value = ''; pinta(); pintaEscena(galeria()); }
    go.disabled = false;
  });
  ta.addEventListener('keydown', ev => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) go.click(); });
  P.root.appendChild(box);
  // beside the picture, on the side with more room, and whole inside the window (also as notes are added)
  const r = ancla.getBoundingClientRect(), R = P.root.getBoundingClientRect(), dcha = R.width - r.right - 26, izqL = r.left - 26;
  const w = Math.min(380, R.width - 24, Math.max(260, dcha, izqL));
  const izq = dcha >= izqL ? Math.min(r.right + 14, R.width - 12 - w) : Math.max(12, r.left - 14 - w);
  box.style.left = Math.round(izq) + 'px';
  box.style.width = w + 'px';
  P.notas = { id: x.id, mini: !!mini, el: box, pinta: pinta };
  pinta();
  if (!(mini && matchMedia('(pointer: coarse)').matches)) setTimeout(() => ta.focus(), 30);
}
function cierraNotas() { if (P.notas) { P.notas.el.remove(); P.notas = null; } }

/* ---------- the window */
function crear() {
  const fondos = h('div', { class: 'pr-fondos' }), vents = h('div', { class: 'pr-vents' }), vacio = h('p', { class: 'pr-vacio', hidden: true });
  const arriba = h('div', { class: 'pr-minis arriba' }), abajo = h('div', { class: 'pr-minis abajo' });
  const globo = h('div', { class: 'pr-globo', 'aria-hidden': 'true', hidden: true });
  const esc = h('div', { class: 'pres-esc' }, [fondos, vacio, vents, arriba, abajo, globo]);
  [arriba, abajo].forEach(el => el.addEventListener('scroll', ocultaNombre));
  const lado = h('ul', { class: 'pres-lado', 'aria-label': 'Los jugadores' });
  const aviso = h('p', { class: 'pres-aviso', hidden: true });
  const full = h('button', { type: 'button', class: 'seg', title: 'Tecla F o doble clic', onclick: () => pantallaCompleta() }, 'Pantalla completa');
  const cerrar = h('button', { type: 'button', class: 'seg', onclick: () => { window.close(); setTimeout(() => { if (!window.closed) location.hash = S.owner === true ? '#master--galeria' : '#personajes'; }, 250); } }, 'Cerrar');
  const perBot = h('button', { type: 'button', class: 'seg pres-pers', 'aria-label': 'Personajes', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', hidden: true, onclick: () => abrePers(),
    html: '<svg viewBox="0 0 480 480" aria-hidden="true" focusable="false"><use href="img/iconos-ui.svg#pnj"/></svg>' });   // (the PNJ one of the side menu, saga/home.js)
  const barra = h('div', { class: 'pres-barra', role: 'toolbar', 'aria-label': 'Presentación' }, [perBot, full, cerrar]);
  const root = h('div', { class: 'pres', role: 'region', 'aria-label': 'Presentación de la galería' }, [h('div', { class: 'pres-main' }, [esc, aviso]), h('aside', { class: 'pres-der' }, lado), barra]);
  document.body.appendChild(root);
  Object.assign(P, { root: root, fondos: fondos, vents: vents, arriba: arriba, abajo: abajo, vacio: vacio, esc: esc, lado: lado, barra: barra, full: full, aviso: aviso, globo: globo, perBot: perBot });
  P.v = ventanitas(esc, { abre: c => abreNotas(c.x, c.img || c.el), cierra: cierraNotas, movida: c => { if (P.frente && P.frente.id === c.id) sigue(); } });
  vents.addEventListener('pointerdown', e => { const el = e.target.closest('.pr-vent'); if (el) sube(el); });
  vents.addEventListener('focusin', e => { const el = e.target.closest('.pr-vent'); if (el) sube(el); });
  // a click on the picture behind: its notes (the second of a double click is for the full screen)
  let espera = null;
  fondos.addEventListener('click', e => {
    clearTimeout(espera);
    if (e.detail > 1 || !P.fondo) return;
    if (P.notas || P.pers) { cierraNotas(); cierraPers(); return; }
    const p = { left: e.clientX, right: e.clientX, top: e.clientY, bottom: e.clientY };
    espera = setTimeout(() => { if (P.root && P.fondo) abreNotas(P.fondo.x, { getBoundingClientRect: () => p }); }, 280);
  });
  // the bar and the pointer go away when the mouse is still
  const despierta = () => { root.classList.remove('quieto'); clearTimeout(P.quieto); P.quieto = setTimeout(() => { if (!barra.matches(':hover, :focus-within') && !P.notas && !P.pers) root.classList.add('quieto'); }, 2600); };
  ['pointermove', 'pointerdown', 'keydown'].forEach(t => root.addEventListener(t, despierta));
  despierta();
  root.addEventListener('dblclick', e => { if (!e.target.closest('.pres-barra, .pr-notas, .pr-quien, .pr-vent, .pr-mini, .ms-panel, .ms-arena') && !eligiendo()) pantallaCompleta(); });
  // a click outside the notes folds them; outside «Personajes», closes it
  root.addEventListener('click', e => {
    if (P.notas && !e.target.closest('.pr-notas, .pr-vent, .pr-mini, .pr-fondo')) cierraNotas();
    if (P.pers && !e.target.closest('.pr-pers, .pres-pers')) cierraPers();
  });
  root.addEventListener('em:limpia', () => pinta());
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
  // Escape: first the selector, then the notes, then «Personajes»; with the selector open, nothing under it
  if (!fuera() && eligiendo()) { if (e.key === 'Escape') cierraQuien(true); return; }
  if (!fuera() && e.key === 'Escape' && P.notas) { cierraNotas(); return; }
  if (!fuera() && e.key === 'Escape' && P.pers) { cierraPers(true); return; }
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
  cierraNotas();
  cierraPers();
  quitaFrente();
  desmontaMesa();
  desmontaQuien();
  P.root.remove();
  Object.assign(P, { root: null, esc: null, lado: null, barra: null, full: null, aviso: null, fondos: null, vents: null, arriba: null, abajo: null, vacio: null, v: null, fondo: null, frente: null, antes: null, celdas: new Map(), minis: new Map(), lados: new Map(), firmaLado: '', reloj: null, quieto: null, lock: null, ro: null, notas: null, globo: null, globoDe: null, perBot: null, pers: null });
  document.body.classList.remove('pres-on');
}

export { viewPresentacion };
