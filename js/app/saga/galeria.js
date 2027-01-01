/* La galería de la sesión: lo que ven los jugadores, los personajes, lugares, imágenes y mapas que el máster muestra, cada
   uno con su nombre y sus fotos. Se guarda en saga/estado → galeria; las fotos, como los retratos (retratos/{id}).
   - El máster la maneja dentro de cada partida (saga/partidas.js): lo que muestra entra en la galería con su partida y su
     parte (par, ref). Lo que no es de ninguna partida sale allí mismo, plegado en «Fuera de partidas».
   - Todos la ven en una ventana flotante sobre la página: se mueve arrastrando su cabecera, cambia de tamaño desde la
     esquina y se oculta en una pestañita; cuando el máster cambia algo, la pestañita avisa. El sitio y el tamaño los
     recuerda cada navegador. Los cambios llegan con la sincronización de la saga (cada pocos segundos). Los jugadores
     pueden apuntar notas desde ella sobre lo que es de una partida.
   - El modo presentación (saga/presentacion.js) la enseña en una ventana aparte, para la pantalla o la tele de la mesa. Lo
     que sale en ella lo decide el máster en cada cosa con los botones «Imagen» y «Nombre» (pi, pn); lo de una partida que
     va a la pantalla entra en la galería, oculto a la ventana de los jugadores mientras no se lo muestre, y sale de ella al
     apagar los dos. Cada cosa lleva su tipo (k) y cuándo salió (t), para que la presentación sepa qué va de fondo; con pm está
     cerrada en miniatura: conserva pi y pn para volver igual. Los personajes de los jugadores que salen a su lado se guardan en galeria.pres. Cuando una ventana
     cambia la galería, las demás de este navegador la leen al momento. */
import { h, load, store } from '../base.js';
import { estandarte } from '../estandarte.js';
import { lightbox, zoomImg } from '../blocks.js';
import { KEYP, S } from './state.js';
import { defecto, retratoDe, tipoPj } from './imagenes.js';
import { confirmButton, dbWrite, inp, pjsSorted, shrinkImage, toast } from './core.js';
import { canWrite } from './rules.js';
import { writeEstado } from './seasons.js';
import { notasDe, openNotas } from './partidas.js';
import { elegidos } from './mesaquien.js';

const IMG_MAX = 1280;
const SUBIDAS = {};   // the photos just uploaded, until the saga's data brings them
// (an upload of this session is kept until the saga's copy arrives, then let go)
const fotoSrc = id => {
  const u = window.EM_WEB.blobUrl(id);
  if (u) { delete SUBIDAS[id]; return u; }
  return SUBIDAS[id] || null;
};
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const PARTES = ['pnj', 'lugares', 'ubis', 'imagenes', 'mapas'];
// what a thing of the gallery is (a list of a game); an old one without k is looked up in its game (only the master has them)
function tipoDe(x) {
  if (x.k) return x.k;
  if (x.pj) return 'pnj';
  const p = x.par && S.par && S.par[x.par];
  return p ? PARTES.find(k => (Array.isArray(p[k]) ? p[k] : []).some(e => e && e.id === x.ref)) : undefined;
}
// the presentation mode: which characters go at its side (pjs: null, those with a player in their sheet); what of each thing
// goes on its screen is in the thing (pi: its picture, pn: its name)
const presDe = p => { p = p || {}; return { pjs: Array.isArray(p.pjs) ? p.pjs.map(String) : null }; };
function galeria() {
  const g = (S.estado && S.estado.galeria) || {};
  return { activa: !!g.activa, cambio: g.cambio || 0, items: Array.isArray(g.items) ? g.items.filter(x => x && x.id) : [], pres: presDe(g.pres) };
}
// the other windows of this saga in this browser (another master's window, the presentation) read a change at once
const CANAL = typeof BroadcastChannel === 'function' ? new BroadcastChannel('em-galeria:' + KEYP) : null;
if (CANAL) CANAL.onmessage = () => { if (S.db && S.db._poll) S.db._poll(); };
// the photos of one: its own, and the portrait of the saga's character it is
function fotosDe(x) {
  const out = (x.fotos || []).map(f => f && f.id && fotoSrc(f.id)).filter(Boolean);
  const pj = x.pj && S.pj[x.pj];
  const ret = pj && pj.retrato && pj.retrato.id ? window.EM_WEB.blobUrl(pj.retrato.id) : null;
  return ret ? [ret].concat(out) : out;
}
// the same photos as ids (with whether each is here yet), to compare without the images' data
function firmaFotos(x) {
  const out = (x.fotos || []).filter(f => f && f.id).map(f => f.id + (fotoSrc(f.id) ? '' : '?'));
  const pj = x.pj && S.pj[x.pj], rid = pj && pj.retrato && pj.retrato.id;
  return rid ? ['r:' + rid + (window.EM_WEB.blobUrl(rid) ? '' : '?')].concat(out) : out;
}
/* quieto: a change of the presentation alone, which does not tell the players there is something new */
async function guarda(g, msg, quieto) {
  const p = presDe(g.pres), pres = {};
  if (p.pjs) pres.pjs = p.pjs;
  const ok = await writeEstado({ galeria: { activa: !!g.activa, cambio: quieto ? g.cambio || 0 : Date.now(), pres: pres, items: g.items.map(x => {
    const o = { id: x.id, n: String(x.n || '').trim() || 'Sin nombre', ver: x.ver !== false, fotos: (x.fotos || []).filter(f => f && f.id).map(f => ({ id: f.id })) };
    if (String(x.sub || '').trim()) o.sub = String(x.sub).trim();
    if (x.pj) o.pj = x.pj;
    if (x.par && x.ref) { o.par = x.par; o.ref = x.ref; }   // shown from a game: its game and its part (saga/partidas.js)
    if (x.pi) o.pi = true;   // on the screen of the presentation: its picture,
    if (x.pn) o.pn = true;   // its name
    if (tipoDe(x)) o.k = tipoDe(x);
    if (x.t && (x.pi || x.pn)) o.t = x.t;   // since when
    if (x.pm && (x.pi || x.pn)) o.pm = true;   // closed into a thumbnail
    return o;
  }) } }, msg);
  if (ok && CANAL) CANAL.postMessage('galeria');
  return ok;
}
// changes the presentation, after reading the saga again (it may be open in another window, or on another computer); one
// change after another, so that two quick clicks do not undo each other. cambia(g) works on a copy; false: nothing to save
let PRES_COLA = Promise.resolve();
function enCola(cambia) {
  const r = PRES_COLA.then(async () => {
    if (S.db && S.db._poll) { try { await S.db._poll(); } catch (e) { /* with what there is */ } }
    const g = galeria();
    g.items = g.items.map(x => Object.assign({}, x));
    return cambia(g) === false ? true : guarda(g, null, true);
  });
  PRES_COLA = r.catch(() => false);
  return r;
}
const guardaPres = cambio => enCola(g => { Object.assign(g.pres, cambio); });
/* «Imagen» or «Nombre» (k: pi, pn) of one thing on the screen. base: an item of the gallery, or a part of a game ({ par, ref,
   n, sub, fotos }), which comes into the gallery when it goes on the screen (hidden from the players' window) and leaves it
   when both go off, unless the players see it */
const mismo = base => x => (!!base.id && x.id === base.id) || (!!base.par && x.par === base.par && x.ref === base.ref);
const apaga = x => { delete x.pi; delete x.pn; delete x.pm; delete x.t; };
// what came only for the screen leaves the gallery with it
const limpia = L => L.filter(x => !(x.par && x.ver === false && !x.pi && !x.pn));
// a part of a game comes into the gallery, hidden from the players' window
function traeAGaleria(g, base) {
  const x = { id: nuevoId(), n: base.n, sub: base.sub, fotos: base.fotos || [], ver: false, par: base.par, ref: base.ref };
  if (base.pj) x.pj = base.pj;   // a PNJ with a sheet: its portrait goes first
  g.items.push(x);
  return x;
}
// onto the scene (nueva: it was not on the screen). Only one location is behind all: its picture takes the others out
function aEscena(g, x, nueva) {
  const ubi = tipoDe(x) === 'ubis';
  if (nueva || !x.t || (x.pm && ubi)) x.t = Date.now();
  delete x.pm;
  if (ubi && x.pi) g.items.forEach(y => { if (y !== x && !y.pm && tipoDe(y) === 'ubis') apaga(y); });
}
function enPantalla(base, k, on) {
  return enCola(g => {
    let x = g.items.find(mismo(base));
    if (!x) {
      if (!on || !base.par) return false;
      x = traeAGaleria(g, base);
    }
    const nueva = !x.pi && !x.pn;
    x[k] = on;
    if (on) aEscena(g, x, nueva);
    if (!x.pi && !x.pn) apaga(x);
    g.items = limpia(g.items);
  });
}
// closes one thing of the screen into its thumbnail, or brings it back to the scene
function enMiniatura(base, on) {
  return enCola(g => {
    const x = g.items.find(mismo(base));
    if (!x || !(x.pi || x.pn)) return false;
    if (on) x.pm = true; else aEscena(g, x);
    g.items = limpia(g.items);
  });
}
/* the eye of a game's cards (saga/partidas.js), one step forwards (dir 1) or back (-1): nothing, its picture, its picture and
   name. The step is worked out from what is saved, in the queue, so that quick clicks follow one another. A thumbnail comes
   back to the scene going forwards and stays one going back, while something is left on */
function pasoPantalla(base, dir) {
  return enCola(g => {
    let x = g.items.find(mismo(base));
    const pi = !!(x && x.pi), pn = !!(x && x.pn), foto = !!(fotosDe(base).length || (x && fotosDe(x).length));
    if (dir < 0) {
      if (!pi && !pn) return false;
      if (pi && pn && foto) delete x.pn; else apaga(x);
    } else if (x && x.pm) aEscena(g, x);
    else {
      const k = !pi && !pn ? (foto ? 'pi' : 'pn') : !pn ? 'pn' : !pi && foto ? 'pi' : '';
      if (!k || (!x && !base.par)) return false;
      if (!x) x = traeAGaleria(g, base);
      x[k] = true;
      aEscena(g, x, !pi && !pn);
    }
    g.items = limpia(g.items);
  });
}
const enPantallaN = () => galeria().items.filter(x => x.pi || x.pn).length;
// nothing on the screen: everything off, the thumbnails too
const vaciaPantalla = () => enCola(g => {
  if (!g.items.some(x => x.pi || x.pn)) return false;
  g.items.forEach(apaga);
  g.items = limpia(g.items);
});
const MINI = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><rect x="5.5" y="13" width="5.5" height="4.5" rx="1"/><path d="M17.5 7.5L13 12M13 8.5V12h3.5"/></svg>';
// «a miniatura» of one thing (x: its item in the gallery): there only while it is on the screen
function botonMini(x, base, fk) {
  const on = !!(x && x.pm), t = on ? 'En miniatura: devolverlo a la escena' : 'Cerrar a miniatura en la presentación';
  return h('button', { type: 'button', class: 'par-ojo pres-min', 'aria-pressed': String(on), 'aria-label': 'En miniatura: ' + (base.n || (x && x.n) || ''), title: t, 'data-fk': fk || null, hidden: x && (x.pi || x.pn) ? null : true, html: MINI,
    onclick: async ev => {
      const b = ev.currentTarget;
      b.disabled = true;
      if (await enMiniatura(base, b.getAttribute('aria-pressed') !== 'true')) b.dispatchEvent(new CustomEvent('em:pres', { bubbles: true }));
      b.disabled = false;
    } });
}
// the buttons of one thing (x: its item in the gallery, if it is there; base: as for enPantalla). Without a photo there
// is no picture to show. One closed into a thumbnail is not on the scene: either of the two brings it back
function botonesPantalla(x, base) {
  const fotos = (x && fotosDe(x).length) || fotosDe(base).length;
  const puesto = (y, k) => !!(y && y[k] && !y.pm);
  const tog = (k, t, title) => h('button', { type: 'button', class: 'seg', 'data-k': k, 'aria-pressed': String(puesto(x, k)), disabled: k === 'pi' && !fotos && !(x && x.pi) ? true : null,
    title: k === 'pi' && !fotos ? 'No tiene fotos' : title, onclick: async ev => {
      const b = ev.currentTarget, on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      if (!(await enPantalla(base, k, on))) b.setAttribute('aria-pressed', String(!on));
      else b.dispatchEvent(new CustomEvent('em:pres', { bubbles: true }));
    } }, t);
  const grupo = h('div', { class: 'pres-tog', role: 'group', 'aria-label': 'En la presentación: ' + (base.n || (x && x.n) || '') }, [h('span', { class: 'pres-se', text: 'Pantalla' }),
    tog('pi', 'Imagen', 'Su imagen en la presentación'), tog('pn', 'Nombre', 'Su nombre en la presentación'), botonMini(x, base)]);
  // (a window that does not draw itself again: the buttons follow what has been saved)
  grupo.addEventListener('em:pres', () => {
    const y = galeria().items.find(mismo(base));
    grupo.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', String(puesto(y, b.dataset.k))));
    const m = grupo.querySelector('.pres-min');
    m.hidden = !(y && (y.pi || y.pn));
    m.setAttribute('aria-pressed', String(!!(y && y.pm)));
  });
  return grupo;
}
// opens the presentation in a window of its own (saga/presentacion.js)
function abrePresentacion() {
  const w = window.open(location.href.split('#')[0] + '#presentacion', 'em-presentacion', 'width=1280,height=760');
  if (!w) toast('El navegador no ha dejado abrir otra ventana: permite las ventanas emergentes de esta web.'); else w.focus();
}
// «Modo presentación» and «Quitar todo de la pantalla»
function presAcciones() {
  const n = enPantallaN();
  const vacia = h('button', { type: 'button', class: 'btn ghost', disabled: n ? null : true, onclick: async ev => { ev.currentTarget.disabled = true; if (await vaciaPantalla()) toast('La pantalla, vacía'); } },
    'Quitar todo de la pantalla' + (n ? ' · ' + n : ''));
  return h('div', { class: 'gal-row pres-row' }, [estandarte({ k: 'presentacion', t: 'Modo presentación', d: 'Abre la pantalla que ven los jugadores', onclick: abrePresentacion }), vacia]);
}
// the players' characters at the side of the presentation
function jugadoresPres(pres) {
  if (!pres.pjs) return pjsSorted(false).filter(p => String(p.jugador || '').trim());
  const L = pjsSorted(true);
  return pres.pjs.map(id => L.find(p => p._id === id)).filter(Boolean);
}
// the same, and whoever a player has said they run in the game (saga/mesaquien.js); presJugadores saves from jugadoresPres
function jugadoresMesa(pres) {
  const L = jugadoresPres(pres), ya = new Set(L.map(p => p._id)), mas = elegidos();
  return L.concat(pjsSorted(true).filter(p => mas.has(p._id) && !ya.has(p._id)));
}
let PJS_ABIERTO = false;
function presJugadores() {
  const g = galeria(), elegidos = new Set(jugadoresPres(g.pres).map(p => p._id)), L = pjsSorted(true);
  const cajas = L.map(p => h('input', { type: 'checkbox', value: p._id, checked: elegidos.has(p._id) ? true : null }));
  cajas.forEach(c => c.addEventListener('change', () => guardaPres({ pjs: cajas.filter(x => x.checked).map(x => x.value) })));
  const det = h('details', { class: 'pres-pjs-sel', open: PJS_ABIERTO ? true : null }, [h('summary', { text: 'Jugadores de la partida · ' + elegidos.size }),
    h('p', { class: 'fh', text: g.pres.pjs ? 'Salen a la derecha de la presentación, en este orden.' : 'Mientras no elijas, salen los personajes que tienen jugador en su ficha.' }),
    L.length ? h('div', { class: 'pres-pjs-l' }, L.map((p, i) => h('label', { class: 'chk' }, [cajas[i], h('span', { text: p.nombre + (p.jugador ? ' · ' + p.jugador : '') + (p.retrato && p.retrato.id ? '' : ' (sin retrato)') })])))
      : h('p', { class: 'note', text: 'La saga no tiene personajes.' })]);
  det.addEventListener('toggle', () => { PJS_ABIERTO = det.open; });
  return det;
}
async function subir(file) {
  const small = await shrinkImage(file, IMG_MAX);
  const up = () => (small ? S.assets.upload(small, { type: 'image/jpeg' }) : S.assets.upload(file));
  let r;
  try { r = await up(); } catch (e) { if (e && e.code === 'store_unavailable') r = await up(); else throw e; }
  SUBIDAS[r.id] = r.url;
  return { id: r.id };
}
// a photo no one else uses (the gallery, the chronicle, a portrait) goes away with it
function fotoLibre(id, g) {
  if (g.items.some(x => (x.fotos || []).some(f => f.id === id))) return false;
  if (Object.values(S.cro || {}).some(c => c && c.img && c.img.id === id)) return false;
  if (Object.values(S.par || {}).some(p => p && ['pnj', 'lugares', 'ubis', 'imagenes', 'mapas'].some(k => (Array.isArray(p[k]) ? p[k] : []).some(e => e && (e.fotos || []).some(f => f && f.id === id))))) return false;
  return !Object.values(S.pj || {}).some(p => p && p.retrato && p.retrato.id === id);
}
async function subirFotos(files, x) {
  const ok = [];
  for (const f of files) {
    if (!/^image\//.test(f.type)) continue;
    try { toast('Subiendo ' + f.name + '…'); ok.push(await subir(f)); } catch (e) { toast('No se ha podido subir ' + f.name + '.'); }
  }
  x.fotos = (x.fotos || []).concat(ok);
  return ok.length;
}

/* ---------- the master's controls, inside a game (saga/partidas.js) */
let SUELTAS_ABIERTO = false;
/* the nodes: whether the players see the gallery, the presentation and its characters, and what is in no game */
function controlesGaleria() {
  const g = galeria(), can = canWrite() && S.owner === true;
  const activa = h('input', { type: 'checkbox', checked: g.activa ? true : null, disabled: can ? null : true });
  activa.addEventListener('change', async () => { g.activa = activa.checked; if (!(await guarda(g, g.activa ? 'La galería se ve' : 'Galería oculta a los jugadores'))) activa.checked = !activa.checked; });
  // what the players see: the same floating window, opened here (and, while it is not shown to them, only here)
  const ver = h('button', { type: 'button', class: 'btn ghost', onclick: () => verComoJugador() }, 'Ver como los jugadores');
  const out = [h('div', { class: 'actions gal-top' }, [h('label', { class: 'chk gal-activa' }, [activa, h('span', { text: 'Mostrar la galería a los jugadores' })]), ver])];
  if (!can) return out;
  out.push(presAcciones(), presJugadores());
  const sueltas = g.items.filter(x => !x.par);
  if (sueltas.length) out.push(galSueltas(g, sueltas));
  return out;
}
// what is in the gallery without a game: still to be seen, changed or taken out
function galSueltas(g, sueltas) {
  const ul = h('ul', { class: 'gal-list' });
  sueltas.forEach(x => {
    const fotos = fotosDe(x), propias = (x.fotos || []).filter(f => f && f.id);
    const ver = h('input', { type: 'checkbox', checked: x.ver !== false ? true : null });
    ver.addEventListener('change', async () => { x.ver = ver.checked; await guarda(g, x.n + (x.ver ? ': la ven los jugadores' : ': oculto a los jugadores')); });
    const mas = h('input', { type: 'file', accept: 'image/*', multiple: true, 'aria-label': 'Añadir fotos a ' + x.n });
    mas.addEventListener('change', async () => { const n = await subirFotos([...(mas.files || [])], x); mas.value = ''; if (n) await guarda(g, n + (n === 1 ? ' foto añadida' : ' fotos añadidas') + ' a ' + x.n); });
    const nombre = inp(x.n, v => { x.n = v; }, { 'aria-label': 'Nombre', class: 'gal-n' });
    const sub = inp(x.sub || '', v => { x.sub = v; }, { 'aria-label': 'Quién es', placeholder: 'Quién es', class: 'gal-sub' });
    [nombre, sub].forEach(el => el.addEventListener('change', () => guarda(g, 'Galería guardada')));
    ul.appendChild(h('li', { class: 'gal-it' + (x.ver === false ? ' oculto' : '') }, [
      h('div', { class: 'gal-fotos' }, fotos.length ? fotos.map((src, k) => {
        const img = zoomImg(h('img', { src: src, alt: x.n + (fotos.length > 1 ? ', foto ' + (k + 1) : ''), loading: 'lazy' }), src);
        const f = propias[k - (fotos.length - propias.length)];
        return h('span', { class: 'gal-f' }, [img, f ? h('button', { type: 'button', class: 'gal-fx', title: 'Quitar esta foto', 'aria-label': 'Quitar la foto ' + (k + 1) + ' de ' + x.n, onclick: async () => {
          x.fotos = propias.filter(y => y !== f);
          const ok = await guarda(g, 'Foto quitada');
          if (ok && fotoLibre(f.id, g)) dbWrite(() => S.db.doc(f.id).delete(), null);
        } }, '×') : null]);
      }) : [x.pj && S.pj[x.pj] ? retratoDe(x, 'gal-def') : h('span', { class: 'gal-sin', text: 'Sin fotos' })]),   // (a character with no portrait: the figure of its kind)
      h('div', { class: 'gal-b' }, [nombre, sub, x.pj ? h('small', { class: 'fh', text: 'Personaje de la saga: su retrato va primero.' }) : null,
        botonesPantalla(x, x),
        h('div', { class: 'gal-ctl' }, [h('label', { class: 'chk' }, [ver, h('span', { text: 'Visible' })]),
          h('label', { class: 'lnk gal-mas' }, [document.createTextNode('Añadir fotos'), mas]),
          confirmButton('Quitar', 'Pulsa otra vez para quitarlo', async () => {
            g.items = g.items.filter(y => y !== x);
            const ok = await guarda(g, x.n + ' fuera de la galería');
            if (ok) propias.forEach(f => { if (fotoLibre(f.id, g)) dbWrite(() => S.db.doc(f.id).delete(), null); });
          })])])]));
  });
  const det = h('details', { class: 'gal-sueltas', open: SUELTAS_ABIERTO ? true : null }, [h('summary', { text: 'Fuera de partidas · ' + sueltas.length }), ul]);
  det.addEventListener('toggle', () => { if (det.isConnected) SUELTAS_ABIERTO = det.open; });
  return det;
}

/* ---------- the floating window, for everyone in the saga */
const POS_KEY = KEYP + 'galeria-pos', OCULTA_KEY = KEYP + 'galeria-oculta';
let FLOT = null, FIRMA = '';
// the master looking at it as the players do, before showing it to them: only in this window
let PREVIA = false;
const enPrevia = g => PREVIA && !g.activa && S.owner === true;
function galeriaFlotante() {
  const g = galeria(), items = g.items.filter(x => x.ver !== false);
  // not over the presentation (saga/presentacion.js)
  const on = !!(S.db && (g.activa || enPrevia(g)) && items.length && !(window.EM_WEB && window.EM_WEB.guest) && !document.body.classList.contains('pres-on'));
  if (!on) { if (FLOT) FLOT.root.hidden = true; marcaBotones(false); return; }
  if (!FLOT) FLOT = crear();
  FLOT.root.hidden = false;
  FLOT.aviso.hidden = !enPrevia(g);
  // hidden by this player: the tab, which says when the master has changed something since
  const oculta = Number(load(OCULTA_KEY) || 0);
  const plegada = oculta > 0;
  FLOT.panel.hidden = plegada;
  FLOT.tab.hidden = !plegada;
  FLOT.tab.classList.toggle('nuevo', plegada && g.cambio > oculta);
  marcaBotones(true, plegada && g.cambio > oculta);
  FLOT.tabN.textContent = String(items.length);
  const firma = JSON.stringify(items.map(x => [x.n, x.sub, firmaFotos(x), x.par && x.ref ? notasDe(x.par, x.ref).length : null]));
  if (firma === FIRMA) return;
  FIRMA = firma;
  FLOT.titulo.textContent = 'Galería de la sesión · ' + items.length;
  FLOT.body.replaceChildren(...items.map(x => {
    const fotos = fotosDe(x);
    // (no photo: a character of the saga has the figure of its kind; the rest, its initial)
    const principal = fotos[0] ? zoomImg(h('img', { src: fotos[0], alt: x.n, loading: 'lazy' }), fotos[0]) : x.pj && S.pj[x.pj] ? h('img', { src: defecto(tipoPj(S.pj[x.pj])), alt: x.n, loading: 'lazy' }) : h('span', { class: 'gf-sin', 'aria-hidden': 'true', text: x.n.slice(0, 1).toUpperCase() });
    return h('figure', { class: 'gf-it' }, [h('div', { class: 'gf-img' }, principal),
      fotos.length > 1 ? h('div', { class: 'gf-mas' }, fotos.slice(1).map((src, k) => h('button', { type: 'button', 'aria-label': 'Ver la foto ' + (k + 2) + ' de ' + x.n, onclick: () => lightbox(src) }, h('img', { src: src, alt: '', loading: 'lazy' })))) : null,
      h('figcaption', null, [h('b', { text: x.n }), x.sub ? h('small', { text: x.sub }) : null,
        // a part of a game: the players' notes on it, and a way to add one
        x.par && x.ref ? h('button', { type: 'button', class: 'lnk gf-notas', onclick: () => openNotas(x) }, (n => n ? 'Notas · ' + n : 'Añadir una nota')(notasDe(x.par, x.ref).length)) : null])]);
  }));
}
/* «Ver como los jugadores»: the floating window opens here, as they see it (only what is visible); while the gallery is
   not shown to them, it says so, and closing it ends the preview */
function verComoJugador() {
  const g = galeria();
  if (!g.items.some(x => x.ver !== false)) { toast('No hay nada visible: usa «Mostrar a los jugadores» en lo que quieras que vean.'); return; }
  PREVIA = true;
  verGaleria();
}
/* opens the window if it is folded and brings it into view: whole inside the screen, on top, with a flash */
function verGaleria() {
  store(OCULTA_KEY, null);
  galeriaFlotante();
  if (!FLOT || FLOT.root.hidden) return;
  const p = FLOT.panel, r = p.getBoundingClientRect();
  const x = Math.min(Math.max(0, r.left), Math.max(0, window.innerWidth - r.width)), y = Math.min(Math.max(0, r.top), Math.max(0, window.innerHeight - r.height));
  if (Math.abs(x - r.left) > 1 || Math.abs(y - r.top) > 1) Object.assign(p.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
  p.classList.remove('gf-llama'); void p.offsetWidth; p.classList.add('gf-llama');
  p.querySelector('.gf-btn').focus({ preventScroll: true });
}
/* «Ver la partida», in a character's sheet: there while there is a window to see. With it on the page, the window's own tab
   is not shown (css), so there is one button only */
function botonGaleria() {
  const b = h('button', { type: 'button', class: 'btn gf-abrir', hidden: true, title: 'La ventana de la partida: la abre o la trae al frente', onclick: verGaleria }, 'Ver la partida');
  if (FLOT && !FLOT.root.hidden) { b.hidden = false; b.classList.toggle('nuevo', FLOT.tab.classList.contains('nuevo')); }
  return b;
}
const marcaBotones = (hay, nuevo) => document.querySelectorAll('.gf-abrir').forEach(b => { b.hidden = !hay; b.classList.toggle('nuevo', !!nuevo); });
function crear() {
  const titulo = h('span', { class: 'gf-t' });
  const ocultar = h('button', { type: 'button', class: 'gf-btn', title: 'Ocultar la galería', 'aria-label': 'Ocultar la galería' }, '–');
  const head = h('div', { class: 'gf-h' }, [titulo, ocultar]);
  const aviso = h('p', { class: 'gf-aviso', hidden: true, text: 'Vista previa: así la verán los jugadores, pero todavía no la ven.' });
  const body = h('div', { class: 'gf-b' });
  const panel = h('section', { class: 'gf-panel', role: 'dialog', 'aria-label': 'Galería de la sesión' }, [head, aviso, body]);
  const tabN = h('span', { class: 'gf-n' });
  const tab = h('button', { type: 'button', class: 'gf-tab', 'aria-label': 'Mostrar la galería de la sesión' }, [document.createTextNode('Galería'), tabN]);
  const root = h('div', { class: 'gf-root' }, [panel, tab]);
  document.body.appendChild(root);
  ocultar.addEventListener('click', () => {
    // a preview just closes; the real one folds into its tab
    if (enPrevia(galeria())) { PREVIA = false; galeriaFlotante(); return; }
    store(OCULTA_KEY, String(galeria().cambio || Date.now())); galeriaFlotante(); tab.focus();
  });
  tab.addEventListener('click', () => { store(OCULTA_KEY, null); galeriaFlotante(); ocultar.focus(); });
  // where it was and how big, in this browser
  try { const p = JSON.parse(load(POS_KEY) || 'null'); if (p) { Object.assign(panel.style, { left: p.x + 'px', top: p.y + 'px', right: 'auto', bottom: 'auto', width: p.w + 'px', height: p.h + 'px' }); } } catch (e) { /* the default place */ }
  const guardaPos = () => { const r = panel.getBoundingClientRect(); if (r.width) store(POS_KEY, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) })); };
  const dentro = () => {
    const r = panel.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
    const x = Math.min(Math.max(0, r.left), Math.max(0, W - 80)), y = Math.min(Math.max(0, r.top), Math.max(0, H - 40));
    Object.assign(panel.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' });
  };
  // dragged by its head
  head.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    const r = panel.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    head.setPointerCapture(e.pointerId);
    const move = ev => { Object.assign(panel.style, { left: (ev.clientX - dx) + 'px', top: (ev.clientY - dy) + 'px', right: 'auto', bottom: 'auto' }); };
    const up = () => { head.removeEventListener('pointermove', move); head.removeEventListener('pointerup', up); dentro(); guardaPos(); };
    head.addEventListener('pointermove', move);
    head.addEventListener('pointerup', up);
  });
  // resized from its corner (CSS resize): kept when it stops changing
  let t = null;
  if (window.ResizeObserver) new ResizeObserver(() => { clearTimeout(t); t = setTimeout(guardaPos, 300); }).observe(panel);
  window.addEventListener('resize', () => { if (!panel.hidden) dentro(); });
  return { root: root, panel: panel, body: body, titulo: titulo, tab: tab, tabN: tabN, aviso: aviso };
}

export { botonGaleria, botonMini, pasoPantalla, botonesPantalla, fotoSrc, fotosDe, galeria, galeriaFlotante, guarda, jugadoresMesa, jugadoresPres, nuevoId, presAcciones, subirFotos, controlesGaleria, tipoDe };
