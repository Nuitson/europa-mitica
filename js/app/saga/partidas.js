/* Las partidas, arriba en la pestaña «Sesión» de la pantalla del máster (partidas/{id}). Cada máster prepara las suyas: sus personajes no
   jugadores, lugares, imágenes, mapas, el resumen y sus notas. Solo las ve quien las preparó y los másteres a los que da
   permiso (ver: [usuario…]); el servidor no se las manda a nadie más (api/lib.php, partidasOcultas), tampoco a los jugadores.
   - Se ven como tarjetas con su título, su descripción breve y su estado (en preparación, en curso, terminada).
     Las terminadas van aparte, plegadas.
   - Lo que el máster muestra de una partida sale a los jugadores en la ventana flotante de la galería (saga/galeria.js), y
     ahí pueden apuntar notas sobre cada personaje o lugar (pnotas/{id}: par, ref, texto, autor, nombre), que el máster lee
     dentro de la partida. Cada nota solo la cambia quien la escribió (o un máster).
   - Cada personaje, lugar, imagen o mapa tiene sus botones «Imagen» y «Nombre» para el modo presentación
     (saga/presentacion.js): lo que se activa sale en esa pantalla, sin pasar por la ventana flotante de los jugadores.
   - Un personaje no jugador puede tener ficha (pj: personajes/{id}): «Crear un PNJ» y «Elegir una plantilla» abren el editor
     de PNJ, que al guardarlo lo pone en la partida y vuelve a ella (creation/editor.js); también se añade uno que ya tiene
     la saga. Su retrato va primero entre sus fotos.
   - Un lugar tiene el reino y el nivel de su aura (tipo, nivel). «Situar aquí a los jugadores» pone la escena de la saga en ese
     lugar, con su aura (saga/estado → escena, como «Aura de la escena» del máster: cambian los totales de lanzamiento, las
     fichas y los efectos de luz); la escena recuerda la partida y el lugar (par, ref) y sigue al aura si se cambia.
   - «Asentar alianza», si hay una alianza móvil, la pone en ese lugar, con su aura (asentar.js).
   - Al terminarla, pasa al cronograma de la crónica (cronica/{id}) con su resumen y la imagen que se elija. */
import { h } from '../base.js';
import { fechaError, MESES } from '../astro.js';
import { zoomImg } from '../blocks.js';
import { S } from './state.js';
import { defecto, tipoPj } from './imagenes.js';
import { confirmButton, dbWrite, falta, field, localDel, localPut, openModal, retratoPos, seasonPicker, stamp, toast } from './core.js';
import { AURA_TIPOS, AURA_X, auraTxt, curSeason, newId, sagaSede, sname } from './rules.js';
import { writeEstado } from './seasons.js';
import { botonesPantalla, fotoSrc, galeria, guarda, nuevoId, controlesGaleria, subirFotos } from './galeria.js';
import { openPremios, porRellenar, seccionEscenas, temporada } from './escenas.js';
import { viewReglas } from './reglas.js';
import { viewCalendario } from './calendario.js';
import { viewPjsPartida } from './partidapjs.js';
import { ponOculto } from './registrotiradas.js';
import { asentarLugar, sigueLugar } from './asentar.js';

const ESTADOS = [['preparacion', 'En preparación'], ['curso', 'En curso'], ['terminada', 'Terminada']];
const ESTADO_TXT = Object.fromEntries(ESTADOS);
// the parts of a game: [key, heading, one of them]
const SECC = [['pnj', 'Personajes no jugadores', 'personaje'], ['lugares', 'Lugares', 'lugar'], ['imagenes', 'Imágenes', 'imagen'], ['mapas', 'Mapas', 'mapa']];
const W = () => window.EM_WEB || {};
const yo = () => String((W().user && W().user.usuario) || '');
const txt = v => String(v == null ? '' : v).trim();
const esMaster = () => S.owner === true && !!S.db;

/* ---------- the data, always complete */
function partidaDe(x) {
  x = x || {};
  const o = { n: txt(x.n) || 'Sin título', desc: txt(x.desc), estado: ESTADO_TXT[x.estado] ? x.estado : 'preparacion', autor: txt(x.autor), autorN: txt(x.autorN),
    ver: Array.isArray(x.ver) ? x.ver.map(String) : [], resumen: txt(x.resumen), notas: txt(x.notas), cro: txt(x.cro), creado: x.creado || 0, actualizado: x.actualizado || 0 };
  SECC.forEach(([k]) => { o[k] = (Array.isArray(x[k]) ? x[k] : []).filter(e => e && e.id).map(e => Object.assign({ id: e.id, n: txt(e.n) || 'Sin nombre', sub: txt(e.sub), d: txt(e.d),
    fotos: (e.fotos || []).filter(f => f && f.id).map(f => ({ id: f.id })) }, k === 'pnj' && txt(e.pj) ? { pj: txt(e.pj) } : {},
    k === 'lugares' && AURA_X[e.tipo] ? { tipo: e.tipo, nivel: nivelDe(e.nivel) } : {}, k === 'lugares' && txt(e.lug) ? { lug: txt(e.lug) } : {})); });
  o.escenas = (Array.isArray(x.escenas) ? x.escenas : []).filter(e => e && e.id).map(e => ({ id: e.id, t: txt(e.t) || 'Sin título', texto: txt(e.texto),
    refs: (Array.isArray(e.refs) ? e.refs : []).filter(r => r && r.k && r.id).map(r => ({ k: r.k, id: r.id })), fecha: e.fecha || null }));
  if (x.fecha && x.fecha.y) o.fecha = { y: x.fecha.y, m: x.fecha.m, d: x.fecha.d };
  // the day it began (the first «fecha»): with the day it has reached, how long the adventure lasts (escenas.js, diasDe)
  if (x.inicio && x.inicio.y) o.inicio = { y: x.inicio.y, m: x.inicio.m, d: x.inicio.d };
  o.premiados = x.premiados && typeof x.premiados === 'object' ? Object.assign({}, x.premiados) : {};
  return o;
}
const nivelDe = v => Math.max(0, Math.min(10, Math.round(Number(v) || 0)));
// a non-player character with a sheet: its portrait, if it has one
const retratoDe = e => { const pj = e.pj && S.pj[e.pj]; return pj && pj.retrato && pj.retrato.id ? W().blobUrl(pj.retrato.id) : null; };
const ORD = { curso: 0, preparacion: 1, terminada: 2 };
const lista = () => Object.entries(S.par || {}).map(([id, x]) => Object.assign({ _id: id }, partidaDe(x)))
  .sort((a, b) => ORD[a.estado] - ORD[b.estado] || (b.actualizado || 0) - (a.actualizado || 0));
const mia = p => !p.autor || p.autor === S.uid;
// its picture on the card: the first image, else the first photo of anything
const portada = p => { for (const k of ['imagenes', 'lugares', 'pnj', 'mapas']) for (const e of p[k]) if (e.fotos[0]) return fotoSrc(e.fotos[0].id); const c = p.pnj.find(e => e.pj && S.pj[e.pj]); return c ? defecto(tipoPj(S.pj[c.pj])) : null; };   // (no photos: the figure of a character of the game)
async function guardaPar(id, p, msg, nueva) {
  // every place of the game is kept among the saga's places too (lugares/{lug}), to use it again in another game
  (p.lugares || []).forEach(e => { if (!e.lug) e.lug = newId('lugar ' + e.n); });
  const o = Object.assign({}, p);
  delete o._id;
  const datos = stamp(o, !!nueva);
  if (!nueva && S.par[id] && S.par[id].creado) datos.creado = S.par[id].creado;
  const ok = await dbWrite(() => S.db.doc('partidas/' + id).set(datos), msg);
  if (ok) { localPut('par', id, datos); sincroniza(id, datos); guardaLugares(datos.lugares); }
  return ok;
}
/* one field changed on the game's page: written over the game as it is saved now, so what another master has added meanwhile stays
   (p, the page's copy drawn a while ago, may be behind); pon(x) puts the change in a game, and it goes into p too.
   pon returns false when it cannot (what it changes is no longer in the saved game): then nothing is written */
async function cambiaPar(id, p, pon, msg) {
  if (!S.par || !S.par[id]) { toast('Otra persona ha borrado esta partida.'); return false; }
  const cur = partidaDe(S.par[id]);
  pon(p);
  if (pon(cur) === false) return false;
  const ok = await guardaPar(id, cur, msg);
  // (a place it has just kept among the saga's places: the page's copy keeps the same one)
  if (ok) (p.lugares || []).forEach(e => { if (!e.lug) { const x = cur.lugares.find(y => y.id === e.id); if (x && x.lug) e.lug = x.lug; } });
  return ok;
}

/* ---------- the saga's places (lugares/{id}): what a game's place is, without the game. They are kept up to date with the game's
   copy, and a new game takes one of them from «Un lugar guardado» */
const lugarDe = e => Object.assign({ n: txt(e.n) || 'Sin nombre', sub: txt(e.sub), d: txt(e.d), fotos: (e.fotos || []).filter(f => f && f.id).map(f => ({ id: f.id })) },
  AURA_X[e.tipo] ? { tipo: e.tipo, nivel: nivelDe(e.nivel) } : {});
const mismoLugar = (a, b) => !!a && !!b && JSON.stringify(lugarDe(a)) === JSON.stringify(lugarDe(b));
function guardaLugares(lugares) {
  const ops = (lugares || []).filter(e => e.lug && !mismoLugar(e, S.lug && S.lug[e.lug])).map(e => [e.lug, stamp(lugarDe(e), !(S.lug && S.lug[e.lug]))]);
  if (!ops.length) return;
  dbWrite(() => { const b = S.db.batch(); ops.forEach(([lid, d]) => b.set('lugares/' + lid, d)); return b.commit(); }, null)
    .then(ok => { if (ok) ops.forEach(([lid, d]) => localPut('lug', lid, d)); });
}
const lugaresGuardados = () => Object.entries(S.lug || {}).filter(([, x]) => x && x.n).map(([lid, x]) => Object.assign({ _id: lid }, x))
  .sort((a, b) => String(a.n).localeCompare(String(b.n), 'es'));
// a photo nothing else uses (another part, the gallery, the chronicle, a portrait) goes away with it
function fotoUsada(fid) {
  if (galeria().items.some(x => (x.fotos || []).some(f => f.id === fid))) return true;
  if (Object.values(S.cro || {}).some(c => c && c.img && c.img.id === fid)) return true;
  if (Object.values(S.pj || {}).some(p => p && p.retrato && p.retrato.id === fid)) return true;
  if (Object.values(S.lug || {}).some(x => x && (x.fotos || []).some(f => f && f.id === fid))) return true;
  return Object.values(S.par || {}).some(x => SECC.some(([k]) => (Array.isArray(x[k]) ? x[k] : []).some(e => (e.fotos || []).some(f => f && f.id === fid))));
}
const borraFotos = fotos => fotos.forEach(f => { if (!fotoUsada(f.id)) dbWrite(() => S.db.doc(f.id).delete(), null); });

/* ---------- what the players see: the gallery's copy of a part (par, ref), kept in step with it. It is there while the
   players see it in their window (ver) or while it is on the screen of the presentation (pi, pn: saga/galeria.js) */
const enGaleria = (pid, e) => galeria().items.find(x => x.par === pid && x.ref === e.id);
// todo: out of the gallery whatever it is showing (the part goes away)
async function mostrar(pid, e, on, todo) {
  const g = galeria(), es = x => x.par === pid && x.ref === e.id;
  g.items = g.items.map(x => (es(x) ? Object.assign({}, x) : x));
  const x = g.items.find(es);
  if (on && x) x.ver = true;
  else if (on) g.items.push(Object.assign({ id: nuevoId(), n: e.n, sub: e.sub, fotos: e.fotos, ver: true, par: pid, ref: e.id }, e.pj ? { pj: e.pj } : {}));
  else if (x && !todo && (x.pi || x.pn)) x.ver = false;   // it stays on the screen of the presentation
  else g.items = g.items.filter(y => !es(y));
  return guarda(g, on ? e.n + ': lo ven los jugadores' : todo ? null : e.n + ' fuera de la ventana de los jugadores');
}
function sincroniza(pid, p) {
  const g = galeria();
  let cambia = false;
  g.items.forEach(x => {
    if (x.par !== pid) return;
    const e = SECC.map(([k]) => (p[k] || []).find(y => y && y.id === x.ref)).find(Boolean);
    if (!e) return;
    const fotos = (e.fotos || []).filter(f => f && f.id).map(f => ({ id: f.id }));
    if (x.n !== e.n || (x.sub || '') !== (e.sub || '') || JSON.stringify(x.fotos || []) !== JSON.stringify(fotos) || (x.pj || '') !== (e.pj || '')) {
      x.n = e.n; x.sub = e.sub; x.fotos = fotos; if (e.pj) x.pj = e.pj; else delete x.pj; cambia = true;
    }
  });
  if (cambia) guarda(g, null);
}

/* ---------- a PNJ made for a game: «Crear un PNJ» and «Elegir una plantilla» leave the game in this tab and open the PNJ
   editor (#pnj-nuevo), which puts the new sheet in the game when it is saved (creation/editor.js). It lasts a few hours */
const PNJ_PAR = 'em-pnj-partida';
/* ref, n: the game's PNJ that had only its name, and gets its sheet now (it keeps its name, its photos and its notes) */
function pnjParaPartida(pid, ref, n) { try { sessionStorage.setItem(PNJ_PAR, JSON.stringify(Object.assign({ id: pid, t: Date.now() }, ref ? { ref: ref, n: n || '' } : {}))); } catch (e) { /* then a PNJ of the saga, without the game */ } }
function olvidaPnjPartida() { try { sessionStorage.removeItem(PNJ_PAR); } catch (e) { /* nothing kept */ } }
function pnjPendiente() {
  try { const o = JSON.parse(sessionStorage.getItem(PNJ_PAR) || 'null'); return o && o.id && S.par && S.par[o.id] && Date.now() - o.t < 6 * 3600e3 ? o : null; } catch (e) { return null; }
}
function partidaDelPnj() { const o = pnjPendiente(); return o ? o.id : null; }
// the name of the game's PNJ that gets its sheet (the editor writes it in, also over a template)
function nombreDelPnj() { const o = pnjPendiente(); return o && o.ref ? o.n || '' : ''; }
/* the PNJ just created (personajes/{pjId}) into the game's «Personajes no jugadores»; suya: it was asked for from the game, and if it
   was for one the game had by its name, it becomes that one's sheet */
async function pnjEnPartida(pid, pjId, pj, suya) {
  const o = suya ? pnjPendiente() : null, ref = o && o.id === pid ? o.ref : null;
  olvidaPnjPartida();
  if (!S.par || !S.par[pid]) return false;
  const p = partidaDe(S.par[pid]);
  const suyo = ref && p.pnj.find(e => e.id === ref && !e.pj);
  if (suyo) { suyo.pj = pjId; if (!suyo.sub) suyo.sub = txt(pj.concepto) || txt(pj.tipo); }
  else if (!p.pnj.some(e => e.pj === pjId)) p.pnj.push({ id: nuevoId(), n: txt(pj.nombre) || 'Sin nombre', sub: txt(pj.concepto) || txt(pj.tipo), d: '', fotos: [], pj: pjId });
  return guardaPar(pid, p, (txt(pj.nombre) || 'El PNJ') + (suyo ? ' ya tiene ficha en' : ' en') + ' la partida «' + p.n + '»');
}

/* ---------- «Añadir a partida» (the Bestiary): a window with the games in preparation; mete(pid) puts the character in the
   chosen one. A game that has one of that name already says so */
function elegirPartida(nombre, mete) {
  const L = lista().filter(p => p.estado === 'preparacion');
  let close = () => {};
  const filas = L.map(p => {
    const ya = p.pnj.some(e => e.n === nombre);
    const b = h('button', { type: 'button', class: 'btn ghost', disabled: ya ? true : null }, p.n + (ya ? ' · ya está' : ''));
    b.addEventListener('click', async () => { b.disabled = true; if (await mete(p._id)) close(); else b.disabled = false; });
    return b;
  });
  close = openModal('Añadir a partida', filas.length ? [h('p', { class: 'fh', text: nombre + ' entra como PNJ, sin publicar, en la partida que elijas.' }), h('div', { class: 'actions' }, filas)]
    : [h('p', { class: 'note', text: 'No hay ninguna partida en preparación.' }), h('a', { class: 'lnk', href: '#master', text: 'Ir a las partidas' })],
    [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
}

/* ---------- the players in a place of a game: the saga's scene aura, with the place's name, realm and level (without a realm,
   aura 0), and the game and the place it comes from (par, ref) */
const aquiEn = (pid, e) => { const x = S.estado && S.estado.escena; return !!x && x.par === pid && x.ref === e.id; };
const auraLugarTxt = e => (AURA_X[e.tipo] ? 'aura ' + auraTxt(e.tipo, e.nivel) : 'sin aura');
function situar(pid, e) {
  const a = AURA_X[e.tipo] ? { tipo: e.tipo, nivel: e.nivel } : { tipo: 'magica', nivel: 0 };
  return writeEstado({ escena: { tipo: a.tipo, nivel: a.nivel, lugar: e.n, par: pid, ref: e.id } }, 'Los jugadores, en ' + e.n + ': ' + auraLugarTxt(e));
}
/* the game being played (saga/estado → enCurso: {par, n}): every character sheet shows «Ver la presentación» while it lasts */
const enCursoId = () => (S.estado && S.estado.enCurso && S.estado.enCurso.par) || '';
function marcaEnCurso(pid, p) {
  if (p.estado === 'curso') return writeEstado({ enCurso: { par: pid, n: p.n, t: Date.now() } }, null);
  if (enCursoId() === pid) return writeEstado({ enCurso: null }, null);
  return true;
}
const volverAlianza = () => writeEstado({ escena: null }, 'De vuelta en la alianza: aura ' + auraTxt(sagaSede().tipo, sagaSede().nivel));
const auraSel = (tipo, label) => h('select', { 'aria-label': label }, [['', 'Sin aura']].concat(AURA_TIPOS).map(([v, t]) => h('option', { value: v, selected: v === (tipo || '') ? true : null }, t)));
const nivelIn = (v, label, off) => h('input', { type: 'number', min: '0', max: '10', step: '1', inputmode: 'numeric', value: String(v), 'aria-label': label, disabled: off ? true : null });

/* ---------- the players' notes on a part shown in the gallery (pnotas/{id}) */
const notasDe = (pid, ref) => Object.entries(S.pno || {}).map(([id, x]) => Object.assign({ _id: id }, x))
  .filter(x => x.par === pid && (ref == null || x.ref === ref)).sort((a, b) => (a.creado || 0) - (b.creado || 0));
const fecha = t => { try { return new Date(t).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
const OJO = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M1 8s2.6-4.5 7-4.5S15 8 15 8s-2.6 4.5-7 4.5S1 8 1 8z M2 14 14 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
/* one note, signed; a hidden one, marked. puede: may delete it; its author also hides it or makes it public. repinta: after a change */
function notaLi(x, puede, repinta) {
  const otra = async ev => {
    ev.currentTarget.disabled = true;
    const oculta = !x.oculta;
    if (await dbWrite(() => S.db.doc('pnotas/' + x._id).update({ oculta: oculta }), oculta ? 'Nota oculta' : 'Nota pública')) localPut('pno', x._id, Object.assign({}, S.pno[x._id], { oculta: oculta }));
    if (repinta) repinta();
  };
  const borra = async ev => {
    ev.currentTarget.disabled = true;
    if (await dbWrite(() => S.db.doc('pnotas/' + x._id).delete(), 'Nota borrada')) { localDel('pno', x._id); if (repinta) repinta(); }
  };
  return h('li', { class: 'pn-it' + (x.oculta ? ' oculta' : '') }, [
    h('div', { class: 'pn-cab' }, [h('b', { class: 'pn-autor', text: x.nombre || 'Alguien' }), x.oculta ? h('span', { class: 'pn-ojo', title: 'Solo la ven el máster y quien la escribió' }, [h('span', { html: OJO }), 'Oculta']) : null]),
    h('p', { text: x.texto }), h('small', null, [x.creado ? fecha(x.creado) : '',
      x.autor === S.uid ? h('button', { type: 'button', class: 'lnk', onclick: otra }, x.oculta ? 'Hacer pública' : 'Ocultar') : null,
      puede ? h('button', { type: 'button', class: 'lnk', onclick: borra }, 'Borrar') : null])]);
}
/* who will see a new note: «Pública» (as it starts) or «Oculta». oculta(): the second one */
function notaModo() {
  let oculta = false;
  const B = [[false, 'Pública', 'La ven todos los de la saga'], [true, 'Oculta', 'Solo la ven el máster y tú']].map(([v, t, title]) =>
    h('button', { type: 'button', class: 'seg', title: title, 'aria-pressed': String(v === oculta), onclick: () => { oculta = v; B.forEach((b, i) => b.setAttribute('aria-pressed', String(!!i === oculta))); } }, t));
  return { el: h('div', { class: 'pn-modo', role: 'group', 'aria-label': 'Quién ve la nota' }, B), oculta: () => oculta };
}
/* the window with the notes of one part (from the floating gallery: item = { par, ref, n }) */
function openNotas(item) {
  if (!S.db || !item || !item.par || !item.ref) return;
  const list = h('ul', { class: 'pn-list' });
  const pinta = () => {
    const L = notasDe(item.par, item.ref);
    list.replaceChildren(...(L.length ? L.map(x => notaLi(x, x.autor === S.uid || S.owner === true, pinta)) : [h('li', { class: 'note', text: 'Todavía no hay notas.' })]));
  };
  pinta();
  const ta = h('textarea', { rows: 3, maxlength: '1500', 'aria-label': 'Tu nota sobre ' + item.n, placeholder: 'Lo que sabéis, sospecháis o queréis recordar de ' + item.n + '…' });
  const go = h('button', { type: 'button', class: 'btn' }, 'Añadir la nota');
  const modo = notaModo();
  const close = openModal('Notas sobre ' + item.n, [list, field('Nueva nota', ta), modo.el],
    [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  go.addEventListener('click', async () => {
    const t = ta.value.trim();
    if (!t) { ta.focus(); return; }
    const id = newId('nota');
    const datos = stamp({ par: item.par, ref: item.ref, n: item.n, texto: t, autor: S.uid, nombre: (W().user && W().user.nombre) || yo() }, true);
    if (modo.oculta()) datos.oculta = true;
    go.disabled = true;
    if (await dbWrite(() => S.db.doc('pnotas/' + id).set(datos), 'Nota guardada')) { localPut('pno', id, datos); ta.value = ''; pinta(); }
    go.disabled = false;
  });
  setTimeout(() => ta.focus(), 30);
}

/* ---------- the cards */
// the finished ones are always folded on arriving; this keeps them open through a redraw while they are being looked at
let HECHAS_VER = false;
window.addEventListener('hashchange', () => { HECHAS_VER = false; }, true);
function viewPartidas(content) {
  const L = lista(), can = esMaster();
  const sec = h('section', { class: 'm-sec par-sec', 'aria-labelledby': 'par-h' }, [h('h2', { class: 'm-h', id: 'par-h', text: 'Partidas' }),
    h('p', { class: 'fh', text: 'Cada máster ve sus partidas y las que otro le deja ver. Dentro preparas los personajes no jugadores, los lugares, las imágenes, los mapas y el resumen; lo que muestres sale a los jugadores en la ventana flotante, y al terminarla pasa al cronograma de la crónica.' })]);
  const tarjeta = p => {
    const src = portada(p), n = SECC.map(([k, , una]) => p[k].length ? p[k].length + ' ' + (p[k].length === 1 ? una : k === 'pnj' ? 'personajes' : k) : '').filter(Boolean);
    return h('li', null, h('a', { class: 'par-card', href: '#master--galeria--' + p._id }, [
      src ? h('img', { class: 'par-img', src: src, alt: '', loading: 'lazy' }) : h('span', { class: 'par-img vacia', 'aria-hidden': 'true', text: p.n.slice(0, 1).toUpperCase() }),
      h('span', { class: 'par-est ' + p.estado, text: ESTADO_TXT[p.estado] }),
      h('b', { class: 'par-t', text: p.n }), p.desc ? h('span', { class: 'par-desc', text: p.desc }) : null,
      h('small', { class: 'par-meta', text: [mia(p) ? '' : 'de ' + (p.autorN || 'otro máster'), n.join(' · ')].filter(Boolean).join(' · ') })]));
  };
  const vivas = L.filter(p => p.estado !== 'terminada'), hechas = L.filter(p => p.estado === 'terminada');
  const cards = vivas.map(tarjeta);
  if (can) cards.push(h('li', null, h('button', { type: 'button', class: 'par-card par-nueva', onclick: openNueva }, [h('span', { class: 'par-mas', 'aria-hidden': 'true', text: '+' }), h('b', { text: 'Nueva partida' })])));
  if (L.length) sec.appendChild(h('h3', { class: 'par-sep', text: 'En curso y en preparación' }));
  if (!cards.length) sec.appendChild(h('p', { class: 'note', text: hechas.length ? 'No hay partidas en curso.' : 'Todavía no hay partidas.' }));
  else sec.appendChild(h('ul', { class: 'par-cards' }, cards));
  if (hechas.length) {
    const det = h('details', { class: 'par-hechas', open: HECHAS_VER ? true : null }, [h('summary', { text: 'Terminadas · ' + hechas.length }), h('ul', { class: 'par-cards' }, hechas.map(tarjeta))]);
    det.addEventListener('toggle', () => { if (det.isConnected) HECHAS_VER = det.open; });
    sec.appendChild(det);
  }
  content.appendChild(sec);
  return sec;
}
function openNueva() {
  const nIn = h('input', { type: 'text', maxlength: '120', 'aria-label': 'Título', placeholder: 'El asedio de Jaca, la feria de Monzón…' });
  const dIn = h('textarea', { rows: 3, maxlength: '600', 'aria-label': 'Descripción breve', placeholder: 'De qué va, en un par de líneas' });
  // the day it is played, in the saga's calendar: day and month are chosen, the year starts at the saga's
  const dia = h('input', { type: 'number', min: '1', max: '31', step: '1', inputmode: 'numeric', 'aria-label': 'Día' });
  const mes = h('select', { 'aria-label': 'Mes' }, [h('option', { value: '' }, '—')].concat(MESES.map((n, i) => h('option', { value: String(i + 1) }, n))));
  const anio = h('input', { type: 'number', min: '900', max: '1600', step: '1', inputmode: 'numeric', 'aria-label': 'Año', value: String(curSeason()[0]) });
  const cae = h('p', { class: 'fh', 'aria-live': 'polite' });
  const fecha = () => ({ y: parseInt(anio.value, 10), m: parseInt(mes.value, 10), d: parseInt(dia.value, 10) });
  const mal = () => { const f = fecha(); return fechaError(f.y, f.m, f.d); };
  const pinta = () => {
    if (!dia.value || !mes.value || !anio.value) { cae.textContent = 'Es el día de la partida en la saga: su estación es la de la aventura.'; return; }
    const err = mal(), t = err ? null : temporada(fecha());
    cae.textContent = err || 'Cae en ' + sname(t[0], t[1]).toLowerCase() + '.';
  };
  [dia, anio].forEach(x => x.addEventListener('input', pinta));
  mes.addEventListener('change', pinta);
  pinta();
  const go = h('button', { type: 'button', class: 'btn' }, 'Crear la partida');
  const close = openModal('Nueva partida', [field('Título', nIn, null, 'req'), h('div', { class: 'fld-row tri' }, [field('Día', dia, null, 'req'), field('Mes', mes, null, 'req'), field('Año', anio, null, 'req')]), cae,
    field('Descripción breve', dIn, 'Es lo que sale en su tarjeta.')], [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', async () => {
    const n = nIn.value.trim();
    if (!n) { falta(nIn, 'Ponle un título a la partida.'); return; }
    if (!dia.value || !mes.value || !anio.value) { falta(!dia.value ? dia : !mes.value ? mes : anio, 'Elige la fecha en la que se juega.'); return; }
    if (mal()) { toast(mal()); dia.focus(); return; }
    const id = newId(n);
    const p = partidaDe({ n: n, desc: dIn.value.trim(), fecha: fecha(), inicio: fecha(), estado: 'preparacion', autor: S.uid, autorN: (W().user && W().user.nombre) || yo(), ver: [] });
    go.disabled = true;
    if (await guardaPar(id, p, 'Partida creada', true)) { close(); location.hash = '#master--galeria--' + id; } else go.disabled = false;
  });
  setTimeout(() => nIn.focus(), 30);
}

// Confidence and experience for a finished game (saga/escenas.js); who has had them stays in the game
function repartir(id) {
  if (!S.par || !S.par[id]) return;
  openPremios(id, partidaDe(S.par[id]), async hechos => {
    const p = partidaDe(S.par[id]);
    p.premiados = hechos;
    return guardaPar(id, p, null);
  });
}

/* ---------- one game */
// sub: the game's id, or {id}--reglas for its tab with all the rules (saga/reglas.js), {id}--calendario for its calendar (saga/calendario.js) or {id}--personajes for its players' characters (saga/partidapjs.js)
function viewPartida(content, sub) {
  const tab = (/--(reglas|calendario|personajes)$/.exec(sub) || [])[1] || '', enReglas = tab === 'reglas', id = tab ? sub.slice(0, -(tab.length + 2)) : sub;
  const back = h('a', { class: 'lnk par-back', href: '#master', text: '← Todas las partidas' });
  if (!S.par || !S.par[id]) {
    content.appendChild(back);
    content.appendChild(h('p', { class: 'note', text: S.status === 'ready' ? 'Esta partida no existe o no tienes permiso para verla.' : 'Cargando…' }));
    return;
  }
  const p = partidaDe(S.par[id]), can = esMaster(), autor = mia(p);
  const save = msg => guardaPar(id, p, msg);
  content.appendChild(back);
  content.appendChild(h('div', { class: 'tabs-wrap par-tabs' }, h('div', { class: 'tabs', role: 'navigation', 'aria-label': 'Pestañas de la partida' },
    [['', 'Partida'], ['personajes', 'Personajes'], ['reglas', 'Reglas'], ['calendario', 'Calendario']].map(([k, t]) => h('a', { class: 'tab', href: '#master--galeria--' + id + (k ? '--' + k : ''), 'aria-current': k === tab ? 'page' : null, text: t })))));
  if (enReglas) { content.appendChild(h('h2', { class: 'm-h', text: p.n })); viewReglas(content); return; }
  if (tab === 'calendario') { content.appendChild(h('h2', { class: 'm-h', text: p.n })); viewCalendario(content, p); return; }
  if (tab === 'personajes') { content.appendChild(h('h2', { class: 'm-h', text: p.n })); viewPjsPartida(content, id); return; }
  // the head: title, short description, state; who prepared it
  const tIn = h('input', { type: 'text', class: 'par-tin', value: p.n, maxlength: '120', 'aria-label': 'Título de la partida', disabled: can ? null : true });
  tIn.addEventListener('change', () => { const v = tIn.value.trim() || p.n; cambiaPar(id, p, x => { x.n = v; }, 'Título guardado'); });
  const dIn = h('textarea', { rows: 2, maxlength: '600', 'aria-label': 'Descripción breve', placeholder: 'De qué va, en un par de líneas', disabled: can ? null : true }, p.desc);
  dIn.addEventListener('change', () => { const v = dIn.value.trim(); cambiaPar(id, p, x => { x.desc = v; }, 'Descripción guardada'); });
  const eSel = h('select', { 'aria-label': 'Estado', disabled: can ? null : true }, ESTADOS.map(([k, t]) => h('option', { value: k, selected: k === p.estado ? true : null }, t)));
  eSel.addEventListener('change', async () => {
    const antes = p.estado, v = eSel.value;
    if (!(await cambiaPar(id, p, x => { x.estado = v; }, ESTADO_TXT[v]))) return;
    if (p.estado !== antes) await marcaEnCurso(id, p);
    if (p.estado === 'terminada' && antes !== 'terminada') repartir(id);
  });
  const acts = [];
  // «Iniciar partida»: in course, and the presentation opens as the common table of master and players (saga/mesa.js)
  const jugando = enCursoId() === id;
  if (can) acts.push(jugando ? h('a', { class: 'btn', href: '#presentacion', target: 'em-presentacion', rel: 'opener', text: '▶ Entrar en la partida' })
    : h('button', { type: 'button', class: 'btn', onclick: async () => {
      const w = window.open(location.href.split('#')[0] + '#presentacion', 'em-presentacion');   // (before waiting, or the browser blocks it)
      ponOculto(false);
      const ok = p.estado === 'curso' || await cambiaPar(id, p, x => { x.estado = 'curso'; }, null);
      if (ok) await marcaEnCurso(id, Object.assign({}, p, { estado: 'curso' }));
      if (!w && ok) location.hash = '#presentacion';
    } }, '▶ Iniciar partida'));
  if (can) acts.push(p.cro && S.cro && S.cro[p.cro] ? h('a', { class: 'btn ghost', href: '#cronica', text: 'Ver en la crónica' }) : null,
    h('button', { type: 'button', class: 'btn', onclick: () => openTerminar(id) }, p.cro && !jugando ? 'Rehacer su entrada en la crónica' : 'Terminar la partida'));
  if (can && p.estado === 'terminada') acts.push(h('button', { type: 'button', class: 'btn', onclick: () => repartir(id) }, 'Repartir Confianza y PX'));
  if (can && autor) acts.push(confirmButton('Borrar la partida', 'Pulsa otra vez para borrarla', async () => {
    const fotos = SECC.flatMap(([k]) => p[k].flatMap(e => e.fotos));
    const g = galeria(), antes = g.items.length;
    g.items = g.items.filter(x => x.par !== id);
    if (g.items.length !== antes) await guarda(g, null);
    if (await dbWrite(() => S.db.doc('partidas/' + id).delete(), 'Partida borrada')) { localDel('par', id); if (enCursoId() === id) writeEstado({ enCurso: null }, null); location.hash = '#master'; setTimeout(() => borraFotos(fotos), 500); }
  }));
  content.appendChild(h('header', { class: 'par-head' }, [tIn, dIn, h('div', { class: 'par-head-r' }, [field('Estado', eSel),
    h('small', { class: 'fh', text: autor ? 'La has preparado tú.' : 'La ha preparado ' + (p.autorN || 'otro máster') + ': puedes verla y cambiarla.' })]),
    h('div', { class: 'actions' }, acts.filter(Boolean))]));
  content.appendChild(seccionEscenas(p, can, save));
  // who else may see it (its author decides): the saga's other masters
  if (can && autor) content.appendChild(permisos(id, p));
  // what the players see (the floating window) and the screen of the presentation (saga/galeria.js)
  if (can) content.appendChild(h('section', { class: 'pres-sec par-pres' }, [h('p', { class: 'fh', text: 'Con «Imagen» y «Nombre» de cada personaje, lugar, imagen o mapa decides qué sale en la pantalla del modo presentación: la imagen, el nombre o las dos cosas.' })].concat(controlesGaleria())));
  // the parts
  SECC.forEach(([k, titulo, una]) => content.appendChild(seccion(id, p, k, titulo, una, can)));
  // the summary (it goes to the chronicle) and the master's notes (only for whoever sees the game)
  const rIn = h('textarea', { rows: 6, maxlength: '20000', 'aria-label': 'Resumen de la partida', placeholder: 'Qué pasó: es lo que irá a la crónica al terminarla.', disabled: can ? null : true }, p.resumen);
  rIn.addEventListener('change', () => { const v = rIn.value.trim(); cambiaPar(id, p, x => { x.resumen = v; }, 'Resumen guardado'); });
  const nIn = h('textarea', { rows: 4, maxlength: '20000', 'aria-label': 'Notas del máster', placeholder: 'Secretos, ganchos, lo que no deben saber…', disabled: can ? null : true }, p.notas);
  nIn.addEventListener('change', () => { const v = nIn.value.trim(); cambiaPar(id, p, x => { x.notas = v; }, 'Notas guardadas'); });
  content.appendChild(h('section', { class: 'par-txt' }, [h('h3', { text: 'Resumen' }), rIn, h('h3', { text: 'Notas del máster' }),
    h('p', { class: 'fh', text: 'Solo las ven los másteres que ven esta partida.' }), nIn]));
  // every note the players wrote on this game
  const L = notasDe(id);
  if (L.length) content.appendChild(h('section', { class: 'par-txt' }, [h('h3', { text: 'Notas de los jugadores · ' + L.length }),
    h('ul', { class: 'pn-list' }, L.map(x => { const li = notaLi(x, can); li.prepend(h('b', { class: 'pn-de', text: x.n })); return li; }))]));
}
function permisos(id, p) {
  const box = h('div', { class: 'par-ver' }, [h('span', { class: 'note', text: 'Cargando los másteres…' })]);
  const sec = h('details', { class: 'par-perm', open: p.ver.length ? true : null }, [h('summary', { text: 'Quién más puede verla' + (p.ver.length ? ' · ' + p.ver.length : '') }),
    h('p', { class: 'fh', text: 'Los másteres a los que se la dejes ver la verán y podrán cambiarla; solo tú puedes borrarla o cambiar esto. Los jugadores nunca la ven: solo lo que muestres en la galería.' }), box]);
  W().api('miembros').then(r => {
    const M = (r.miembros || []).filter(m => m.rol === 'master' && m.usuario !== yo());
    box.replaceChildren(...(M.length ? M.map(m => {
      const cb = h('input', { type: 'checkbox', checked: p.ver.includes(m.usuario) ? true : null });
      cb.addEventListener('change', () => {
        const si = cb.checked;
        cambiaPar(id, p, x => { x.ver = si ? [...new Set(x.ver.concat(m.usuario))] : x.ver.filter(u => u !== m.usuario); }, si ? m.nombre + ' ya puede verla' : m.nombre + ' ya no la ve');
      });
      return h('label', { class: 'chk' }, [cb, h('span', { text: m.nombre + ' (' + m.usuario + ')' })]);
    }) : [h('p', { class: 'note', text: 'No hay otros másteres en la saga.' })]));
  }, () => box.replaceChildren(h('p', { class: 'note', text: 'No se han podido cargar los miembros.' })));
  return sec;
}
/* the saga's places kept from other games: one goes into this game as it was left (name, notes, photos, aura); «Olvidar» takes it
   out of the list (the games that have it keep it) */
function guardados(id, p) {
  const ya = new Set(p.lugares.map(e => e.lug).filter(Boolean));
  const L = lugaresGuardados().filter(x => !ya.has(x._id));
  if (!L.length) return h('p', { class: 'fh', text: ya.size ? 'Los lugares que añadas se guardan en la saga para usarlos en otras partidas.' : 'Cada lugar que añadas se guarda en la saga: en otra partida lo eliges en «Un lugar guardado».' });
  const opt = x => h('option', { value: x._id, text: x.n + (x.sub ? ' · ' + x.sub : '') + (AURA_X[x.tipo] ? ' · aura ' + auraTxt(x.tipo, x.nivel) : '') });
  const lSel = h('select', { 'aria-label': 'Un lugar guardado' }, [h('option', { value: '', text: 'Un lugar guardado…' })].concat(L.map(opt)));
  const elegido = () => lSel.value && S.lug[lSel.value];
  const add = h('button', { type: 'button', class: 'btn ghost', onclick: async () => {
    const x = elegido();
    if (!x) { lSel.focus(); return; }
    add.disabled = true;
    p.lugares.push(Object.assign({ id: nuevoId(), lug: lSel.value }, lugarDe(x)));
    if (!(await guardaPar(id, p, x.n + ' añadido'))) add.disabled = false;
  } }, 'Añadirlo');
  const olvidar = confirmButton('Olvidar', 'Pulsa otra vez para olvidarlo', async () => {
    const lid = lSel.value, x = elegido();
    if (!x) { lSel.focus(); return; }
    if (await dbWrite(() => S.db.doc('lugares/' + lid).delete(), x.n + ': ya no está entre los lugares guardados')) {
      localDel('lug', lid);
      setTimeout(() => borraFotos(x.fotos || []), 500);
    }
  });
  return h('div', { class: 'gal-row par-guardados' }, [field('Lugares de otras partidas', lSel), add, olvidar]);
}
/* a PNJ of the game with only its name (or whose sheet is gone): a sheet for it, blank, from a template or one the saga has */
function darFicha(id, p, e) {
  const usados = new Set(p.pnj.map(x => x.pj).filter(Boolean));
  const otros = Object.keys(S.pj || {}).filter(pj => S.pj[pj] && (S.pj[pj].pnj || S.pj[pj].tipo === 'Criatura') && !usados.has(pj))
    .sort((a, b) => String(S.pj[a].nombre || '').localeCompare(String(S.pj[b].nombre || ''), 'es'));
  const fila = [h('span', { class: 'fl', text: 'Darle ficha' }),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => { pnjParaPartida(id, e.id, e.n); location.hash = '#pnj-nuevo'; } }, 'Crear su ficha'),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => import('./plantillas.js').then(m => m.openPlantillas({ destino: '#pnj-nuevo', alElegir: () => pnjParaPartida(id, e.id, e.n) })) }, 'Desde una plantilla')];
  if (otros.length) {
    const pSel = h('select', { 'aria-label': 'Un PNJ de la saga para ' + e.n }, [h('option', { value: '', text: 'O uno de la saga…' })]
      .concat(otros.map(pj => h('option', { value: pj, text: (S.pj[pj].nombre || 'Sin nombre') + (S.pj[pj].tipo ? ' · ' + S.pj[pj].tipo : '') }))));
    pSel.addEventListener('change', async () => {
      const pj = S.pj[pSel.value];
      if (!pj) return;
      pSel.disabled = true;
      e.pj = pSel.value;
      if (!e.sub) e.sub = txt(pj.concepto) || txt(pj.tipo);
      if (!(await guardaPar(id, p, e.n + ': su ficha es la de ' + (txt(pj.nombre) || 'ese PNJ')))) { delete e.pj; pSel.disabled = false; }
    });
    fila.push(pSel);
  }
  return h('div', { class: 'gal-row par-darficha' }, fila);
}
function seccion(id, p, k, titulo, una, can) {
  const L = p[k];
  const sec = h('section', { class: 'par-parte', 'aria-labelledby': 'par-' + k }, [h('h3', { id: 'par-' + k, text: titulo + (L.length ? ' · ' + L.length : '') })]);
  const ul = h('ul', { class: 'par-ents' });
  L.forEach((e, i) => {
    const enGal = enGaleria(id, e), gal = !!enGal && enGal.ver !== false, notas = notasDe(id, e.id);
    const propias = e.fotos.map((f, j) => {
      const src = fotoSrc(f.id);
      return h('span', { class: 'gal-f' }, [src ? zoomImg(h('img', { src: src, alt: e.n + (e.fotos.length > 1 ? ', foto ' + (j + 1) : ''), loading: 'lazy' }), src) : h('span', { class: 'gal-sin', text: '…' }),
        can ? h('button', { type: 'button', class: 'gal-fx', 'aria-label': 'Quitar la foto ' + (j + 1) + ' de ' + e.n, onclick: async () => {
          e.fotos = e.fotos.filter(y => y !== f);
          if (await guardaPar(id, p, 'Foto quitada')) borraFotos([f]);
        } }, '×') : null]);
    });
    // the portrait of its sheet goes first (it is changed in the sheet)
    const ret = retratoDe(e);
    if (ret) propias.unshift(h('span', { class: 'gal-f' }, zoomImg(h('img', { src: ret, alt: 'Retrato de ' + e.n, loading: 'lazy', style: retratoPos(S.pj[e.pj]) ? 'object-position:' + retratoPos(S.pj[e.pj]) : null }), ret)));
    // (a character of the saga with no photo or portrait: the figure of its kind)
    const fotos = h('div', { class: 'par-fotos' }, propias.length ? propias : [e.pj && S.pj[e.pj] ? h('span', { class: 'gal-f' }, h('img', { src: defecto(tipoPj(S.pj[e.pj])), alt: e.n, loading: 'lazy' })) : h('span', { class: 'gal-sin', text: 'Sin fotos' })]);
    const nIn = h('input', { type: 'text', value: e.n, maxlength: '100', 'aria-label': 'Nombre', class: 'gal-n', disabled: can ? null : true });
    const sIn = h('input', { type: 'text', value: e.sub, maxlength: '140', 'aria-label': 'Quién es o qué es', placeholder: k === 'pnj' ? 'Quién es' : 'Qué es', class: 'gal-sub', disabled: can ? null : true });
    const dIn = h('textarea', { rows: 2, maxlength: '4000', 'aria-label': 'Notas de ' + e.n, placeholder: 'Para el máster: lo que sabe, lo que quiere, lo que esconde…', disabled: can ? null : true }, e.d);
    // (over the entry as the game has it now, found by its id)
    const ponEnt = (campo, v) => cambiaPar(id, p, x => {
      const y = x === p ? e : x[k].find(z => z.id === e.id);
      if (!y) { toast('Otra persona lo ha quitado de la partida.'); return false; }
      y[campo] = v;
    }, 'Guardado');
    nIn.addEventListener('change', () => { ponEnt('n', nIn.value.trim() || e.n); });
    sIn.addEventListener('change', () => { ponEnt('sub', sIn.value.trim()); });
    dIn.addEventListener('change', () => { ponEnt('d', dIn.value.trim()); });
    const mas = h('input', { type: 'file', accept: 'image/*', multiple: true, 'aria-label': 'Añadir fotos a ' + e.n });
    mas.addEventListener('change', async () => { const n = await subirFotos([...(mas.files || [])], e); mas.value = ''; if (n) guardaPar(id, p, n + (n === 1 ? ' foto añadida' : ' fotos añadidas')); });
    const pantalla = !!enGal && !!(enGal.pi || enGal.pn);
    // a place: the realm and level of its aura, and the players in it (the saga's scene)
    const aqui = k === 'lugares' && aquiEn(id, e);
    let aura = null;
    if (k === 'lugares' && can) {
      const sitio = () => ({ ref: e.lug || e.id, n: e.n, tipo: e.tipo, nivel: e.nivel }), refs = () => [e.lug, e.id].filter(Boolean);
      const rSel = auraSel(e.tipo, 'Reino del aura de ' + e.n), nv = nivelIn(e.tipo ? e.nivel : 0, 'Nivel del aura de ' + e.n, !e.tipo);
      const cambia = async () => {
        nv.disabled = !rSel.value;
        if (rSel.value) { e.tipo = rSel.value; e.nivel = nivelDe(nv.value); } else { delete e.tipo; delete e.nivel; }
        // where the players are, the scene follows the place's aura; and so does a covenant settled there
        if (!(await guardaPar(id, p, e.n + ': ' + auraLugarTxt(e)))) return;
        if (aquiEn(id, e)) await situar(id, e);
        await sigueLugar(sitio(), refs());
      };
      rSel.addEventListener('change', cambia);
      nv.addEventListener('change', cambia);
      const boton = (t, cls, fn) => h('button', { type: 'button', class: cls, onclick: async ev => { const b = ev.currentTarget; b.disabled = true; if (!(await fn())) b.disabled = false; } }, t);
      aura = h('div', { class: 'par-aura' }, [field('Reino del aura', rSel), field('Nivel', nv),
        aqui ? h('span', { class: 'badge-cur par-aqui', text: 'Los jugadores están aquí' }) : boton('Situar aquí a los jugadores', 'btn', () => situar(id, e)),
        aqui ? boton('Volver a la alianza', 'btn ghost', volverAlianza) : null].concat(asentarLugar(sitio(), refs())));
    } else if (k === 'lugares') aura = h('p', { class: 'fh', text: (AURA_X[e.tipo] ? 'Aura ' + auraTxt(e.tipo, e.nivel) : 'Sin aura') + (aqui ? ' · los jugadores están aquí' : '') });
    if (porRellenar(p, k, e)) fotos.appendChild(h('small', { class: 'badge-cur esc-falta', text: 'Por rellenar' }));
    ul.appendChild(h('li', { class: 'par-ent' + (gal ? ' visible' : '') + (pantalla ? ' en-pantalla' : '') + (aqui ? ' aqui' : '') }, [fotos, h('div', { class: 'gal-b' }, [nIn, sIn, dIn,
      e.pj ? (S.pj[e.pj] ? h('a', { class: 'lnk par-ficha', href: '#pj--' + e.pj, text: 'Ver su ficha' }) : h('small', { class: 'fh', text: 'Su ficha ya no está en la saga.' })) : null,
      k === 'pnj' && can && (!e.pj || !S.pj[e.pj]) ? darFicha(id, p, e) : null,
      aura,
      can ? botonesPantalla(enGal, { par: id, ref: e.id, n: e.n, sub: e.sub, fotos: e.fotos, pj: e.pj }) : null,
      can ? h('div', { class: 'gal-ctl' }, [
        h('button', { type: 'button', class: gal ? 'btn ghost' : 'btn', onclick: ev => { ev.currentTarget.disabled = true; mostrar(id, e, !gal); } }, gal ? 'Quitar de la galería' : 'Mostrar a los jugadores'),
        h('label', { class: 'lnk gal-mas' }, [document.createTextNode('Añadir fotos'), mas]),
        confirmButton('Quitar', 'Pulsa otra vez para quitarlo', async () => {
          p[k].splice(i, 1);
          if (enGal) await mostrar(id, e, false, true);
          if (await guardaPar(id, p, e.n + ' quitado')) borraFotos(e.fotos);
        })]) : null,
      notas.length ? h('details', { class: 'pn-box' }, [h('summary', { text: 'Notas de los jugadores · ' + notas.length }), h('ul', { class: 'pn-list' }, notas.map(x => notaLi(x, can)))]) : null])]));
  });
  if (L.length) sec.appendChild(ul);
  // a non-player character with a sheet: a new one (blank, or one of the book's characters) or one the saga already has
  if (can && k === 'pnj') {
    const ya = new Set(L.map(e => e.pj).filter(Boolean));
    const otros = Object.keys(S.pj || {}).filter(pj => S.pj[pj] && (S.pj[pj].pnj || S.pj[pj].tipo === 'Criatura') && !ya.has(pj))
      .sort((a, b) => String(S.pj[a].nombre || '').localeCompare(String(S.pj[b].nombre || ''), 'es'));
    const fila = [h('button', { type: 'button', class: 'btn', onclick: () => { pnjParaPartida(id); location.hash = '#pnj-nuevo'; } }, 'Crear un PNJ'),
      h('button', { type: 'button', class: 'btn ghost', onclick: () => import('./plantillas.js').then(m => m.openPlantillas({ destino: '#pnj-nuevo', alElegir: () => pnjParaPartida(id) })) }, 'Elegir una plantilla')];
    if (otros.length) {
      const pSel = h('select', { 'aria-label': 'Un PNJ de la saga' }, [h('option', { value: '', text: 'Un PNJ de la saga…' })]
        .concat(otros.map(pj => h('option', { value: pj, text: (S.pj[pj].nombre || 'Sin nombre') + (S.pj[pj].tipo ? ' · ' + S.pj[pj].tipo : '') }))));
      const pAdd = h('button', { type: 'button', class: 'btn ghost', onclick: async () => {
        const pj = S.pj[pSel.value];
        if (!pj) { pSel.focus(); return; }
        pAdd.disabled = true;
        p.pnj.push({ id: nuevoId(), n: txt(pj.nombre) || 'Sin nombre', sub: txt(pj.concepto) || txt(pj.tipo), d: '', fotos: [], pj: pSel.value });
        if (!(await guardaPar(id, p, (txt(pj.nombre) || 'El PNJ') + ' en la partida'))) pAdd.disabled = false;
      } }, 'Añadirlo');
      fila.push(pSel, pAdd);
    }
    sec.appendChild(h('div', { class: 'gal-row par-pnj' }, fila));
    sec.appendChild(h('p', { class: 'fh', text: 'Con ficha: «Crear un PNJ» abre el editor de PNJ en blanco y «Elegir una plantilla», con un personaje del libro ya hecho; al guardarlo vuelve aquí.' + (otros.length ? ' También puedes traer uno que ya tiene la saga.' : '') + ' Abajo, uno sin ficha, solo con su nombre y sus fotos.' }));
  }
  if (can) {
    const n = h('input', { type: 'text', maxlength: '100', 'aria-label': 'Nombre del nuevo ' + una, placeholder: k === 'pnj' ? 'Nombre: el barón de Jaca…' : k === 'lugares' ? 'Nombre: la posada del Puente…' : 'Nombre' });
    const s = h('input', { type: 'text', maxlength: '140', 'aria-label': 'Quién o qué es', placeholder: k === 'pnj' ? 'Quién es (opcional)' : 'Qué es (opcional)' });
    const f = h('input', { type: 'file', accept: 'image/*', multiple: true, 'aria-label': 'Fotos' });
    // a new place: the realm and level of its aura
    const rNew = k === 'lugares' ? auraSel('', 'Reino del aura del nuevo lugar') : null, nNew = rNew ? nivelIn(0, 'Nivel del aura del nuevo lugar', true) : null;
    if (rNew) rNew.addEventListener('change', () => { nNew.disabled = !rNew.value; });
    const add = h('button', { type: 'button', class: 'btn ghost', onclick: async () => {
      const nn = n.value.trim();
      if (!nn) { falta(n, 'Ponle un nombre.'); return; }
      add.disabled = true;
      const e = { id: nuevoId(), n: nn, sub: s.value.trim(), d: '', fotos: [] };
      if (rNew && rNew.value) { e.tipo = rNew.value; e.nivel = nivelDe(nNew.value); }
      await subirFotos([...(f.files || [])], e);
      p[k].push(e);
      if (!(await guardaPar(id, p, nn + ' añadido'))) add.disabled = false;
    } }, 'Añadir');
    sec.appendChild(h('div', { class: 'gal-row par-add' }, [n, s].concat(rNew ? [field('Reino del aura', rNew), field('Nivel', nNew)] : [], [f, add])));
    if (k === 'lugares') sec.appendChild(guardados(id, p));
  } else if (!L.length) sec.appendChild(h('p', { class: 'note', text: 'Nada todavía.' }));
  return sec;
}

/* ---------- finishing it: an entry in the chronicle with its summary and an image (one already in the game) */
function openTerminar(id) {
  const p = partidaDe(S.par[id]);
  const [ca, ce] = curSeason();
  const ex = p.cro && S.cro && S.cro[p.cro];
  const d = { anio: ex ? ex.anio : ca, est: ex ? ex.est : ce };
  const imgs = SECC.flatMap(([k]) => p[k].flatMap(e => e.fotos.map((f, j) => [f.id, e.n + (e.fotos.length > 1 ? ' ' + (j + 1) : '')])));
  const tIn = h('input', { type: 'text', value: ex ? ex.titulo || p.n : p.n, maxlength: '140', 'aria-label': 'Título en la crónica' });
  const rIn = h('textarea', { rows: 8, maxlength: '20000', 'aria-label': 'Resumen' }, ex && !p.resumen ? ex.texto || '' : p.resumen);
  const iSel = h('select', { 'aria-label': 'Imagen' }, [h('option', { value: '' }, 'Sin imagen')].concat(imgs.map(([fid, n]) => h('option', { value: fid, selected: (ex && ex.img ? ex.img.id === fid : fid === (imgs[0] || [])[0]) ? true : null }, n))));
  const prev = h('div', { class: 'par-prev' });
  const pintaPrev = () => { const src = iSel.value ? fotoSrc(iSel.value) : null; prev.replaceChildren(src ? zoomImg(h('img', { src: src, alt: 'La imagen elegida' }), src) : h('span', { class: 'note', text: 'Sin imagen.' })); };
  iSel.addEventListener('change', pintaPrev); pintaPrev();
  const go = h('button', { type: 'button', class: 'btn' }, ex ? 'Guardar en la crónica' : 'Terminar y llevar a la crónica');
  const close = openModal(ex ? 'La partida en la crónica' : 'Terminar la partida', [h('p', { class: 'fh', text: 'Se añade al cronograma de la crónica con su resumen y su imagen, y la partida queda como terminada.' }),
    seasonPicker(d), field('Título', tIn), field('Resumen', rIn, null, 'req'), field('Imagen', iSel, imgs.length ? 'Una de las fotos de la partida.' : 'La partida no tiene fotos: se puede poner después desde la crónica.'), prev],
  [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', async () => {
    const titulo = tIn.value.trim() || p.n, texto = rIn.value.trim();
    if (!texto) { falta(rIn, 'Escribe el resumen.'); return; }
    go.disabled = true;
    const croId = p.cro && S.cro && S.cro[p.cro] ? p.cro : newId('cronica ' + titulo);
    const ent = stamp({ anio: Number(d.anio), est: Number(d.est), titulo: titulo, texto: texto, partida: id }, !ex);
    if (ex && ex.creado) ent.creado = ex.creado;
    if (iSel.value) ent.img = { id: iSel.value };
    if (!(await dbWrite(() => S.db.doc('cronica/' + croId).set(ent), (ex ? 'Crónica actualizada: ' : 'En la crónica: ') + titulo + ', ' + sname(ent.anio, ent.est).toLowerCase()))) { go.disabled = false; return; }
    localPut('cro', croId, ent);
    const p2 = partidaDe(S.par[id]);
    p2.estado = 'terminada'; p2.cro = croId; if (!p2.resumen) p2.resumen = texto;
    const acababa = p2.estado === 'terminada' && p.estado !== 'terminada';
    const bien = await guardaPar(id, p2, null);
    if (bien && enCursoId() === id) await writeEstado({ enCurso: null }, null);
    close();
    if (bien && acababa) setTimeout(() => repartir(id), 60);
  });
}

export { partidaDe, elegirPartida, fotoUsada, nombreDelPnj, notaLi, notaModo, notasDe, olvidaPnjPartida, openNotas, partidaDelPnj, pnjEnPartida, viewPartida, viewPartidas };
