/* Las partidas, arriba en la pestaña «Sesión» de la pantalla del máster (partidas/{id}). Cada máster prepara las suyas: sus personajes no
   jugadores, lugares, imágenes, mapas, el resumen y sus notas. Solo las ve quien las preparó y los másteres a los que da
   permiso (ver: [usuario…]); el servidor no se las manda a nadie más (api/lib.php, partidasOcultas), tampoco a los jugadores.
   - Se ven como tarjetas con su título, su descripción breve y su estado (en preparación, en curso, terminada).
     Las terminadas van aparte, plegadas.
   - Una partida es un tablero: una cabecera corta (en todas sus pestañas) y las pestañas Lugares, Escenas, Imágenes, Notas,
     Personajes, Reglas y Calendario. En «Lugares», el elegido con sus ubicaciones (parte «ubis», {id, n, sub, d, fotos, clase,
     lugar}) en columnas y los PNJ como tarjetones (pnj → en: id del lugar o de la ubicación; sin él, «PNJ sin lugar»). Las
     tarjetas se mantienen pulsadas y se mueven (arrastrable); su orden es el de los arrays guardados. Cada cosa se abre en una ventana que sigue a la saga (ventanaViva). Quitar un lugar o una
     ubicación nunca borra PNJ.
   - Lo que el máster muestra de una partida («Mostrar a los jugadores», en su ventana) sale a los jugadores en la ventana
     flotante de la galería (saga/galeria.js), y ahí pueden apuntar notas sobre ello (pnotas/{id}: par, ref, texto, autor, nombre), que el máster
     lee dentro de la partida. Cada nota solo la cambia quien la escribió (o un máster).
   - Cada personaje, lugar, imagen o mapa tiene sus botones «Imagen» y «Nombre» para el modo presentación
     (saga/presentacion.js): lo que se activa sale en esa pantalla, sin pasar por la ventana flotante de los jugadores. El ojo
     de las tarjetas hace lo mismo por pasos: nada, la imagen, la imagen y el nombre.
   - Un personaje no jugador puede tener ficha (pj: personajes/{id}): «Crear un PNJ» y «Una plantilla» abren el editor
     de PNJ, que al guardarlo lo pone en la partida y vuelve a ella (creation/editor.js); también se añade uno que ya tiene
     la saga. Su retrato va primero entre sus fotos.
   - Un lugar tiene el reino y el nivel de su aura (tipo, nivel). «Situar aquí a los jugadores» pone la escena de la saga en ese
     lugar, con su aura (saga/estado → escena, como «Aura de la escena» del máster: cambian los totales de lanzamiento, las
     fichas y los efectos de luz); la escena recuerda la partida y el lugar (par, ref) y sigue al aura si se cambia.
   - Los lugares se guardan además en la saga (lugares/{id}), con sus ubicaciones (sin PNJ), para otras partidas.
   - «Asentar alianza», si hay una alianza móvil, la pone en ese lugar, con su aura (asentar.js).
   - Al terminarla, pasa al cronograma de la crónica (cronica/{id}) con su resumen y la imagen que se elija. */
import { h, norm, scrollHint } from '../base.js';
import { fechaError, MESES } from '../astro.js';
import { zoomImg } from '../blocks.js';
import { S } from './state.js';
import { defecto, tipoPj } from './imagenes.js';
import { alCambiarSaga, confirmButton, dbWrite, falta, field, localDel, localPut, openModal, retratoPos, seasonPicker, stamp, sagaChanged, toast } from './core.js';
import { CLASES, claseSrc } from './iconosdesplegable.js';
import { tarjetasSel } from './tarjetasel.js';
import { AURA_TIPOS, AURA_X, auraTxt, curSeason, newId, sagaSede, sname } from './rules.js';
import { writeEstado } from './seasons.js';
import { botonMini, botonesPantalla, fotoSrc, galeria, guarda, nuevoId, controlesGaleria, pasoPantalla, subirFotos } from './galeria.js';
import { fechaDeHoy, fechaTxt, openPasarDias, openPremios, porRellenar, seccionEscenas, temporada } from './escenas.js';
import { viewReglas } from './reglas.js';
import { viewCalendario } from './calendario.js';
import { viewPjsPartida } from './partidapjs.js';
import { ponOculto } from './registrotiradas.js';
import { asentarLugar, sigueLugar } from './asentar.js';

const ESTADOS = [['preparacion', 'En preparación'], ['curso', 'En curso'], ['terminada', 'Terminada']];
const ESTADO_TXT = Object.fromEntries(ESTADOS);
// every list of entries with photos («ubis»: the locations inside the places)
const PARTES = ['pnj', 'lugares', 'ubis', 'imagenes', 'mapas'];
const todas = x => PARTES.flatMap(k => (x && Array.isArray(x[k]) ? x[k] : []).filter(Boolean));
const CLASE_TXT = Object.fromEntries(CLASES.map(([k, n]) => [k, n]));
const claseDe = v => (CLASE_TXT[v] ? v : 'otra');
const fotosIds = e => (e.fotos || []).filter(f => f && f.id).map(f => ({ id: f.id }));
const W = () => window.EM_WEB || {};
const yo = () => String((W().user && W().user.usuario) || '');
const txt = v => String(v == null ? '' : v).trim();
const esMaster = () => S.owner === true && !!S.db;

/* ---------- the data, always complete */
function partidaDe(x) {
  x = x || {};
  const o = { n: txt(x.n) || 'Sin título', desc: txt(x.desc), estado: ESTADO_TXT[x.estado] ? x.estado : 'preparacion', autor: txt(x.autor), autorN: txt(x.autorN),
    ver: Array.isArray(x.ver) ? x.ver.map(String) : [], resumen: txt(x.resumen), notas: txt(x.notas), cro: txt(x.cro), creado: x.creado || 0, actualizado: x.actualizado || 0 };
  const entrada = e => ({ id: e.id, n: txt(e.n) || 'Sin nombre', sub: txt(e.sub), d: txt(e.d), fotos: fotosIds(e) });
  const de = k => (Array.isArray(x[k]) ? x[k] : []).filter(e => e && e.id);
  o.lugares = de('lugares').map(e => Object.assign(entrada(e), AURA_X[e.tipo] ? { tipo: e.tipo, nivel: nivelDe(e.nivel) } : {}, txt(e.lug) ? { lug: txt(e.lug) } : {}));
  o.ubis = de('ubis').filter(e => o.lugares.some(l => l.id === e.lugar)).map(e => Object.assign(entrada(e), { clase: claseDe(e.clase), lugar: e.lugar }, auraPropia(e)));
  // (a character whose place or location is no longer there is «without a place»)
  const sitios = new Set(o.lugares.concat(o.ubis).map(e => e.id));
  o.pnj = de('pnj').map(e => Object.assign(entrada(e), txt(e.pj) ? { pj: txt(e.pj) } : {}, sitios.has(e.en) ? { en: e.en } : {}));
  o.imagenes = de('imagenes').map(entrada);
  o.mapas = de('mapas').map(entrada);
  o.escenas = (Array.isArray(x.escenas) ? x.escenas : []).filter(e => e && e.id).map(e => ({ id: e.id, t: txt(e.t) || 'Sin título', texto: txt(e.texto),
    refs: (Array.isArray(e.refs) ? e.refs : []).filter(r => r && r.k && r.id).map(r => ({ k: r.k, id: r.id })), fecha: e.fecha || null }));
  if (x.fecha && x.fecha.y) o.fecha = { y: x.fecha.y, m: x.fecha.m, d: x.fecha.d };
  // the day it began (the first «fecha»): with the day it has reached, how long the adventure lasts (escenas.js, diasDe)
  if (x.inicio && x.inicio.y) o.inicio = { y: x.inicio.y, m: x.inicio.m, d: x.inicio.d };
  o.premiados = x.premiados && typeof x.premiados === 'object' ? Object.assign({}, x.premiados) : {};
  return o;
}
const nivelDe = v => Math.max(0, Math.min(10, Math.round(Number(v) || 0)));
/* a location has its place's aura, unless it has its own (aura: {tipo, nivel}, or {tipo: 'ninguna'} for none) */
const auraPropia = e => { const a = e.aura; return a && AURA_X[a.tipo] ? { aura: { tipo: a.tipo, nivel: nivelDe(a.nivel) } } : a && a.tipo === 'ninguna' ? { aura: { tipo: 'ninguna' } } : {}; };
// the aura in force in a place or location of the game p (tipo '': none)
function auraDe(p, e) {
  const a = e.lugar ? e.aura || p.lugares.find(l => l.id === e.lugar) || {} : e;
  return AURA_X[a.tipo] ? { tipo: a.tipo, nivel: nivelDe(a.nivel) } : { tipo: '', nivel: 0 };
}
// a non-player character with a sheet: its portrait, if it has one
const retratoDe = e => { const pj = e.pj && S.pj[e.pj]; return pj && pj.retrato && pj.retrato.id ? W().blobUrl(pj.retrato.id) : null; };
const ORD = { curso: 0, preparacion: 1, terminada: 2 };
const lista = () => Object.entries(S.par || {}).map(([id, x]) => Object.assign({ _id: id }, partidaDe(x)))
  .sort((a, b) => ORD[a.estado] - ORD[b.estado] || (b.actualizado || 0) - (a.actualizado || 0));
const mia = p => !p.autor || p.autor === S.uid;
// its picture on the card: the first image, else the first photo of anything
const portada = p => { for (const k of ['imagenes', 'lugares', 'ubis', 'pnj', 'mapas']) for (const e of p[k]) if (e.fotos[0]) return fotoSrc(e.fotos[0].id); const c = p.pnj.find(e => e.pj && S.pj[e.pj]); return c ? defecto(tipoPj(S.pj[c.pj])) : null; };   // (no photos: the figure of a character of the game)
async function guardaPar(id, p, msg, nueva) {
  // every place of the game is kept among the saga's places too (lugares/{lug}), to use it again in another game
  (p.lugares || []).forEach(e => { if (!e.lug) e.lug = newId('lugar ' + e.n); });
  const o = Object.assign({}, p);
  delete o._id;
  const datos = stamp(o, !!nueva);
  const antes = S.par && S.par[id] ? partidaDe(S.par[id]) : null;
  if (!nueva && S.par[id] && S.par[id].creado) datos.creado = S.par[id].creado;
  const ok = await dbWrite(() => S.db.doc('partidas/' + id).set(datos), msg);
  if (ok) { localPut('par', id, datos); sincroniza(id, datos); await guardaLugares(datos, antes); }
  return ok;
}
/* one field changed on the game's page: written over the game as it is saved now, so what another master has added meanwhile stays
   (p, the page's copy drawn a while ago, may be behind); pon(x) puts the change in a game, and it goes into p too.
   pon returns false when it cannot (what it changes is no longer in the saved game): then nothing is written */
async function cambiaPar(id, p, pon, msg) {
  if (!S.par || !S.par[id]) { toast('Otra persona ha borrado esta partida.'); return false; }
  const cur = partidaDe(S.par[id]);
  pon(p);
  // (players in a location: the scene follows its aura, also when its place's changes or it goes to another place)
  const ahi = () => { const s = S.estado && S.estado.escena; return s && s.par === id ? cur.ubis.find(u => u.id === s.ref) : null; };
  const u0 = ahi(), a0 = u0 && JSON.stringify(auraDe(cur, u0));
  if (pon(cur) === false) return false;
  const ok = await guardaPar(id, cur, msg);
  const u = ok && u0 && ahi();
  if (u && JSON.stringify(auraDe(cur, u)) !== a0) await situar(id, u, auraDe(cur, u));
  // (a place it has just kept among the saga's places: the page's copy keeps the same one)
  if (ok) (p.lugares || []).forEach(e => { if (!e.lug) { const x = cur.lugares.find(y => y.id === e.id); if (x && x.lug) e.lug = x.lug; } });
  return ok;
}

/* ---------- the saga's places (lugares/{id}): what a game's place is, without the game, with its locations (without ids nor
   characters). They are kept up to date with the game's copy, and a new game takes one of them from «Un lugar guardado» */
const ubiDe = u => Object.assign({ n: txt(u.n) || 'Sin nombre', sub: txt(u.sub), d: txt(u.d), fotos: fotosIds(u), clase: claseDe(u.clase) }, auraPropia(u));
// ubis: the locations of that place in its game; a saved place brings its own
function lugarDe(e, ubis) {
  const U = (ubis || (Array.isArray(e.ubis) ? e.ubis : [])).filter(Boolean).map(ubiDe);
  return Object.assign({ n: txt(e.n) || 'Sin nombre', sub: txt(e.sub), d: txt(e.d), fotos: fotosIds(e) }, AURA_X[e.tipo] ? { tipo: e.tipo, nivel: nivelDe(e.nivel) } : {}, U.length ? { ubis: U } : {});
}
const ubisDe = (p, lid) => (p.ubis || []).filter(u => u.lugar === lid);
// (the same locations in another order are the same place: moving the cards of a game does not write over it)
const sinOrden = l => { if (l.ubis) l.ubis = l.ubis.map(u => JSON.stringify(u)).sort(); return JSON.stringify(l); };
const mismoLugar = (a, b) => !!a && !!b && sinOrden(lugarDe(a)) === sinOrden(lugarDe(b));
/* p: the game just saved; antes: as it was. A saved place is only written over when this save changed it in this game (or it is
   not there), so that another game with an older copy does not take away what was added to it */
async function guardaLugares(p, antes) {
  const ops = [];
  (p.lugares || []).forEach(e => {
    if (!e.lug) return;
    const g = S.lug && S.lug[e.lug], mio = lugarDe(e, ubisDe(p, e.id));
    if (g) {
      if (mismoLugar(mio, g)) return;
      const a = antes && antes.lugares.find(x => x.id === e.id);
      if (a && mismoLugar(mio, lugarDe(a, ubisDe(antes, a.id)))) return;
    }
    ops.push([e.lug, stamp(mio, !g)]);
  });
  if (!ops.length) return;
  if (await dbWrite(() => { const b = S.db.batch(); ops.forEach(([lid, d]) => b.set('lugares/' + lid, d)); return b.commit(); }, null)) ops.forEach(([lid, d]) => localPut('lug', lid, d));
}
const lugaresGuardados = () => Object.entries(S.lug || {}).filter(([, x]) => x && x.n).map(([lid, x]) => Object.assign({ _id: lid }, x))
  .sort((a, b) => String(a.n).localeCompare(String(b.n), 'es'));
// a photo nothing else uses (another part, the gallery, the chronicle, a portrait) goes away with it
function fotoUsada(fid) {
  if (galeria().items.some(x => (x.fotos || []).some(f => f.id === fid))) return true;
  if (Object.values(S.cro || {}).some(c => c && c.img && c.img.id === fid)) return true;
  if (Object.values(S.pj || {}).some(p => p && p.retrato && p.retrato.id === fid)) return true;
  if (Object.values(S.lug || {}).some(x => x && fotosDeLugar(x).some(f => f.id === fid))) return true;
  return Object.values(S.par || {}).some(x => todas(x).some(e => (e.fotos || []).some(f => f && f.id === fid)));
}
const fotosDeLugar = x => [x].concat(Array.isArray(x.ubis) ? x.ubis : []).filter(Boolean).flatMap(fotosIds);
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
    const e = todas(p).find(y => y.id === x.ref);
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
/* en: the place or location of the game where the new PNJ stays */
function pnjParaPartida(pid, ref, n, en) { try { sessionStorage.setItem(PNJ_PAR, JSON.stringify(Object.assign({ id: pid, t: Date.now() }, ref ? { ref: ref, n: n || '' } : {}, en ? { en: en } : {}))); } catch (e) { /* then a PNJ of the saga, without the game */ } }
function olvidaPnjPartida() { try { sessionStorage.removeItem(PNJ_PAR); } catch (e) { /* nothing kept */ } }
function pnjPendiente() {
  try { const o = JSON.parse(sessionStorage.getItem(PNJ_PAR) || 'null'); return o && o.id && S.par && S.par[o.id] && Date.now() - o.t < 6 * 3600e3 ? o : null; } catch (e) { return null; }
}
function partidaDelPnj() { const o = pnjPendiente(); return o ? o.id : null; }
// the name of the game's PNJ that gets its sheet (the editor writes it in, also over a template)
function nombreDelPnj() { const o = pnjPendiente(); return o && o.ref ? o.n || '' : ''; }
/* the PNJ just created (personajes/{pjId}) into the game's characters (where it was asked for: en); suya: it was asked for from the game, and if it
   was for one the game had by its name, it becomes that one's sheet */
async function pnjEnPartida(pid, pjId, pj, suya) {
  const o = suya ? pnjPendiente() : null, ref = o && o.id === pid ? o.ref : null, en = o && o.id === pid ? o.en : null;
  olvidaPnjPartida();
  if (!S.par || !S.par[pid]) return false;
  const p = partidaDe(S.par[pid]);
  const suyo = ref && p.pnj.find(e => e.id === ref && !e.pj);
  if (suyo) { suyo.pj = pjId; if (!suyo.sub) suyo.sub = txt(pj.concepto) || txt(pj.tipo); }
  else if (!p.pnj.some(e => e.pj === pjId)) p.pnj.push({ id: nuevoId(), n: txt(pj.nombre) || 'Sin nombre', sub: txt(pj.concepto) || txt(pj.tipo), d: '', fotos: [], pj: pjId, en: en || undefined });
  ABRIR = en || null;   // (back in the game, the place where it went is in front)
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
// au: the aura in force there (a location's: auraDe)
function situar(pid, e, au = e) {
  const a = AURA_X[au.tipo] ? { tipo: au.tipo, nivel: au.nivel } : { tipo: 'magica', nivel: 0 };
  return writeEstado({ escena: { tipo: a.tipo, nivel: a.nivel, lugar: e.n, par: pid, ref: e.id } }, 'Los jugadores, en ' + e.n + ': ' + auraLugarTxt(au));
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
const cuantos = (n, una, varias) => n + ' ' + (n === 1 ? una : varias);
let ABRIR = null;   // a place or location to bring to the front on arriving (a PNJ just made there)
// the finished ones are always folded on arriving; this keeps them open through a redraw while they are being looked at
let HECHAS_VER = false;
window.addEventListener('hashchange', () => { HECHAS_VER = false; }, true);
function viewPartidas(content) {
  const L = lista(), can = esMaster();
  const sec = h('section', { class: 'm-sec par-sec', 'aria-labelledby': 'par-h' }, [h('h2', { class: 'm-h', id: 'par-h', text: 'Partidas' }),
    h('p', { class: 'fh', text: 'Cada máster ve sus partidas y las que otro le deja ver. Dentro preparas los personajes no jugadores, los lugares, las imágenes, los mapas y el resumen; lo que muestres sale a los jugadores en la ventana flotante, y al terminarla pasa al cronograma de la crónica.' })]);
  const tarjeta = p => {
    const src = portada(p), n = [['lugares', 'lugar', 'lugares'], ['ubis', 'ubicación', 'ubicaciones'], ['pnj', 'personaje', 'personajes'], ['imagenes', 'imagen', 'imágenes'], ['mapas', 'mapa', 'mapas']]
      .map(([k, una, varias]) => (p[k].length ? cuantos(p[k].length, una, varias) : '')).filter(Boolean);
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
  const mes = h('select', { 'aria-label': 'Mes', 'data-dd': 'mes' }, [h('option', { value: '' }, '—')].concat(MESES.map((n, i) => h('option', { value: String(i + 1) }, n))));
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

/* ---------- one game: a compact head on every tab, and a board */
// sub: the game's id (its places), or {id}--escenas, --imagenes, --notas, --personajes (saga/partidapjs.js), --reglas (saga/reglas.js) or --calendario (saga/calendario.js)
const PESTANAS = [['', 'Lugares'], ['escenas', 'Escenas'], ['imagenes', 'Imágenes'], ['notas', 'Notas'], ['personajes', 'Personajes'], ['reglas', 'Reglas'], ['calendario', 'Calendario']];
// what is done on the page keeps the focus through its redraws (data-fk: what the control is)
let FOCO = null;
document.addEventListener('focusin', e => { const x = e.target.closest && e.target.closest('[data-fk]'); FOCO = x ? x.dataset.fk : null; });
window.addEventListener('hashchange', () => { FOCO = null; }, true);
function recuperaFoco() {
  if (!FOCO || (document.activeElement && document.activeElement !== document.body) || document.querySelector('.modal')) return;
  const x = [...document.querySelectorAll('.page [data-fk]')].find(e => e.dataset.fk === FOCO);
  if (x) x.focus({ preventScroll: true });
}
function viewPartida(content, sub) {
  const m = /--(escenas|imagenes|notas|personajes|reglas|calendario)$/.exec(sub), tab = m ? m[1] : '', id = m ? sub.slice(0, -m[0].length) : sub;
  if (!S.par || !S.par[id]) {
    content.appendChild(h('a', { class: 'lnk par-back', href: '#master', text: '← Todas las partidas' }));
    content.appendChild(h('p', { class: 'note', text: S.status === 'ready' ? 'Esta partida no existe o no tienes permiso para verla.' : 'Cargando…' }));
    return;
  }
  const p = partidaDe(S.par[id]), c = { id: id, p: p, can: esMaster() };
  content.appendChild(cabecera(c));
  const cuantas = { '': p.lugares.length, escenas: p.escenas.length, imagenes: p.imagenes.length + p.mapas.length, notas: notasDe(id).length };
  const tabs = h('div', { class: 'tabs', role: 'navigation', 'aria-label': 'Pestañas de la partida' }, PESTANAS.map(([k, t]) =>
    h('a', { class: 'tab', href: '#master--galeria--' + id + (k ? '--' + k : ''), 'aria-current': k === tab ? 'page' : null, 'data-fk': 'tab-' + k }, [t, cuantas[k] ? h('span', { class: 'par-n', text: String(cuantas[k]) }) : null])));
  content.appendChild(h('div', { class: 'tabs-wrap par-tabs' }, tabs));
  scrollHint(tabs, tabs.querySelector('[aria-current="page"]'));
  if (tab === 'reglas') viewReglas(content);
  else if (tab === 'calendario') viewCalendario(content, p);
  else if (tab === 'personajes') viewPjsPartida(content, id);
  else if (tab === 'escenas') content.appendChild(seccionEscenas(p, c.can, msg => guardaPar(id, p, msg)));
  else if (tab === 'imagenes') content.appendChild(pestanaImagenes(c));
  else if (tab === 'notas') content.appendChild(pestanaNotas(c));
  else content.appendChild(tablero(c));
  setTimeout(recuperaFoco, 0);
}
/* one or two rows: back, title, state, the day, starting it, the presentation and what is seldom used («⋯») */
function cabecera(c) {
  const { id, p, can } = c;
  const tIn = h('input', { type: 'text', class: 'par-tin', value: p.n, maxlength: '120', 'aria-label': 'Título de la partida', 'data-fk': 'titulo', disabled: can ? null : true });
  tIn.addEventListener('change', () => { const v = tIn.value.trim() || p.n; cambiaPar(id, p, x => { x.n = v; }, 'Título guardado'); });
  tIn.addEventListener('keydown', e => { if (e.key === 'Enter') tIn.blur(); });
  const eSel = h('select', { 'aria-label': 'Estado', 'data-dd': 'estado-partida', disabled: can ? null : true }, ESTADOS.map(([k, t]) => h('option', { value: k, selected: k === p.estado ? true : null }, t)));
  eSel.addEventListener('change', async () => {
    const antes = p.estado, v = eSel.value;
    if (!(await cambiaPar(id, p, x => { x.estado = v; }, ESTADO_TXT[v]))) return;
    if (p.estado !== antes) await marcaEnCurso(id, p);
    if (p.estado === 'terminada' && antes !== 'terminada') repartir(id);
  });
  const dia = fechaDeHoy(p);
  // (openPasarDias puts the new day in p: it is written over the game as it is saved now)
  const pasa = () => openPasarDias(p, msg => { const f = p.fecha; return cambiaPar(id, p, x => { x.fecha = f; }, msg); });
  // «Iniciar partida»: in course, and the presentation opens as the common table of master and players (saga/mesa.js)
  const iniciar = !can ? null : enCursoId() === id ? h('a', { class: 'btn', href: '#presentacion', target: 'em-presentacion', rel: 'opener', 'data-fk': 'iniciar', text: '▶ Entrar' })
    : h('button', { type: 'button', class: 'btn', 'data-fk': 'iniciar', onclick: async () => {
      const w = window.open(location.href.split('#')[0] + '#presentacion', 'em-presentacion');   // (before waiting, or the browser blocks it)
      ponOculto(false);
      const ok = p.estado === 'curso' || await cambiaPar(id, p, x => { x.estado = 'curso'; }, null);
      if (ok) await marcaEnCurso(id, Object.assign({}, p, { estado: 'curso' }));
      if (!w && ok) location.hash = '#presentacion';
    } }, '▶ Iniciar');
  return h('header', { class: 'par-cab' }, [
    h('a', { class: 'btn ghost par-back', href: '#master', 'aria-label': 'Todas las partidas', title: 'Todas las partidas', 'data-fk': 'volver', text: '←' }),
    tIn, eSel,
    h('span', { class: 'par-dia' }, [h('span', { text: fechaTxt(dia) }), can ? h('button', { type: 'button', class: 'btn ghost', 'data-fk': 'dias', onclick: pasa }, 'Pasar días') : null]),
    h('span', { class: 'par-acc' }, [iniciar,
      can ? h('button', { type: 'button', class: 'btn ghost', 'data-fk': 'pantalla', onclick: () => openPantalla() }, 'Pantalla') : null,
      h('button', { type: 'button', class: 'btn ghost', 'data-fk': 'mas', 'aria-label': 'Más de la partida', title: 'Descripción, terminar, quién la ve, borrar', onclick: () => openMas(id) }, '⋯')])]);
}
/* a window that follows the saga: while it is open, the page is not drawn again, but its body is (saga/core.js, alCambiarSaga).
   firma(): what it depends on; pinta(): its body, or null when what it shows is gone. It waits while something in it is being
   typed, a list of cards is over it or a button asks to be pressed again, and the focus stays where it was */
function ventanaViva(titulo, firma, pinta) {
  const cont = h('div', { class: 'par-vv' });
  let f = firma(), pendiente = false, pulsado = false, fuera = () => {};
  const baja = () => { pulsado = true; }, sube = () => { pulsado = false; };
  const espera = () => { if (!pendiente) { pendiente = true; setTimeout(() => { pendiente = false; refresca(); }, 250); } };
  const quita = () => { fuera(); document.removeEventListener('pointerdown', baja, true); document.removeEventListener('pointerup', sube, true); };
  function refresca() {
    if (!cont.isConnected) { quita(); return; }
    const nueva = firma();
    if (nueva === f) return;
    // (a button that switches itself off while it saves leaves the focus nowhere: the last one counts)
    const a = document.activeElement === document.body && ultimo ? ultimo : document.activeElement, dentro = cont.contains(a);
    const escribiendo = dentro && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !/^(checkbox|file)$/.test(a.type) && a.value !== a.defaultValue;
    if (pulsado || escribiendo || cont.querySelector('.armed') || document.querySelector('.dd-pop:not([hidden])')) { espera(); return; }
    const clave = x => (x.getAttribute('aria-label') || x.textContent || '').split(':')[0];
    const focos = () => [...cont.querySelectorAll('button, input, textarea, a')].filter(e => e.offsetParent);
    const donde = dentro ? clave(a) : null, puesto = dentro ? focos().indexOf(a) : -1, sel = dentro && a.selectionStart != null ? [a.selectionStart, a.selectionEnd] : null;
    const caja = cont.parentNode, y = caja.scrollTop, abiertos = [...cont.querySelectorAll('details')].map(d => d.open);
    const r = pinta();
    if (!r) { cierra(); return; }
    f = nueva;
    cont.replaceChildren(...r.nodos);
    cont.querySelectorAll('details').forEach((d, i) => { if (abiertos[i]) d.open = true; });
    if (r.titulo) { const t = cont.closest('.modal-card'); t.querySelector('h2').textContent = r.titulo; t.setAttribute('aria-label', r.titulo); }
    caja.scrollTop = y;
    // (the drop-downs are put in after the redraw)
    if (dentro) setTimeout(() => {
      // (a button that changed its words keeps its place)
      const l = focos(), x = l.find(e => clave(e) === donde) || l[puesto];
      (x || cont.closest('.modal-card')).focus({ preventScroll: true });
      if (x && sel && x.selectionStart != null) x.setSelectionRange(sel[0], sel[1]);
    }, 0);
  }
  let ultimo = null;
  cont.addEventListener('focusin', e => { ultimo = e.target; });
  // (what has just been saved is no longer «being typed»)
  cont.addEventListener('change', e => { const x = e.target; if (/^(INPUT|TEXTAREA)$/.test(x.tagName) && x.type !== 'file' && x.type !== 'checkbox') x.defaultValue = x.value; }, true);
  const r = pinta();
  if (!r) return () => {};
  cont.replaceChildren(...r.nodos);
  const cierra = openModal(r.titulo || titulo, [cont], [h('button', { type: 'button', class: 'btn ghost', onclick: () => cierra() }, 'Cerrar')]);
  fuera = alCambiarSaga(refresca);
  document.addEventListener('pointerdown', baja, true); document.addEventListener('pointerup', sube, true);
  // (the window itself takes the focus, not its first field: on a phone the keyboard would cover it)
  setTimeout(() => { const t = cont.closest('.modal-card'); if (t) t.focus(); }, 40);
  return cierra;
}
const fotosListas = x => todas(x).flatMap(e => e.fotos.map(f => (fotoSrc(f.id) ? 1 : 0))).join('');
const firmaPartida = id => JSON.stringify([S.par && S.par[id], S.estado, notasDe(id), S.par && S.par[id] && fotosListas(partidaDe(S.par[id]))]);
/* the window of one entry (a character, a place, a location, a picture, a map), with all its controls */
function abreEntrada(id, k, eid) {
  const pinta = () => {
    if (!S.par || !S.par[id]) return null;
    const c = { id: id, p: partidaDe(S.par[id]), can: esMaster() }, e = c.p[k].find(x => x.id === eid);
    if (!e) return null;
    return { titulo: e.n, nodos: [h('div', { class: 'par-ent' + clasesEnt(id, e, k) }, tarjeta(c, k, e))] };
  };
  ventanaViva('', () => firmaPartida(id) + JSON.stringify(Object.values(S.pj || {}).map(x => x && [x.nombre, x.retrato && x.retrato.id, x.pnj])), pinta);
}
/* «Pantalla»: what the players see and the screen of the presentation (saga/galeria.js) */
function openPantalla() {
  ventanaViva('Pantalla', () => JSON.stringify(S.estado && S.estado.galeria), () => ({ nodos: controlesGaleria() }));
}
/* «⋯»: what is seldom used */
function openMas(id) {
  let cerrar = () => {}, miembros = null;
  const pinta = () => {
    if (!S.par || !S.par[id]) return null;
    const p = partidaDe(S.par[id]), can = esMaster(), autor = mia(p);
    const dIn = h('textarea', { rows: 3, maxlength: '600', 'aria-label': 'Descripción breve', placeholder: 'De qué va, en un par de líneas', disabled: can ? null : true }, p.desc);
    dIn.addEventListener('change', () => { const v = dIn.value.trim(); cambiaPar(id, p, x => { x.desc = v; }, 'Descripción guardada'); });
    const acts = !can ? [] : [
      h('button', { type: 'button', class: 'btn', onclick: () => { cerrar(); openTerminar(id); } }, p.cro && enCursoId() !== id ? 'Rehacer su entrada en la crónica' : 'Terminar la partida'),
      p.cro && S.cro && S.cro[p.cro] ? h('a', { class: 'btn ghost', href: '#cronica', text: 'Ver en la crónica' }) : null,
      p.estado === 'terminada' ? h('button', { type: 'button', class: 'btn ghost', onclick: () => { cerrar(); repartir(id); } }, 'Repartir Confianza y PX') : null,
      autor ? confirmButton('Borrar la partida', 'Pulsa otra vez para borrarla', () => borraPartida(id)) : null].filter(Boolean);
    return { nodos: [autor ? null : h('p', { class: 'note', text: 'La ha preparado ' + (p.autorN || 'otro máster') + '.' }), field('Descripción breve', dIn),
      h('div', { class: 'actions' }, acts),
      can && autor ? permisos(id, p, miembros || (miembros = W().api('miembros'))) : null].filter(Boolean) };
  };
  cerrar = ventanaViva('La partida', () => JSON.stringify(S.par && S.par[id]), pinta);
}
async function borraPartida(id) {
  if (!S.par || !S.par[id]) return;
  const fotos = todas(partidaDe(S.par[id])).flatMap(e => e.fotos);
  const g = galeria(), antes = g.items.length;
  g.items = g.items.filter(x => x.par !== id);
  if (g.items.length !== antes) await guarda(g, null);
  if (await dbWrite(() => S.db.doc('partidas/' + id).delete(), 'Partida borrada')) { localDel('par', id); if (enCursoId() === id) writeEstado({ enCurso: null }, null); location.hash = '#master'; setTimeout(() => borraFotos(fotos), 500); }
}
// who else may see it (its author decides): the saga's other masters
function permisos(id, p, miembros) {
  const box = h('div', { class: 'par-ver' }, [h('span', { class: 'note', text: 'Cargando los másteres…' })]);
  miembros.then(r => {
    const M = (r.miembros || []).filter(x => x.rol === 'master' && x.usuario !== yo());
    box.replaceChildren(...(M.length ? M.map(x => {
      const cb = h('input', { type: 'checkbox', checked: p.ver.includes(x.usuario) ? true : null, 'aria-label': x.nombre + ' puede verla' });
      cb.addEventListener('change', () => {
        const si = cb.checked;
        cambiaPar(id, p, y => { y.ver = si ? [...new Set(y.ver.concat(x.usuario))] : y.ver.filter(u => u !== x.usuario); }, si ? x.nombre + ' ya puede verla' : x.nombre + ' ya no la ve');
      });
      return h('label', { class: 'chk' }, [cb, h('span', { text: x.nombre + ' (' + x.usuario + ')' })]);
    }) : [h('p', { class: 'note', text: 'No hay otros másteres en la saga.' })]));
  }, () => box.replaceChildren(h('p', { class: 'note', text: 'No se han podido cargar los miembros.' })));
  return h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Quién más puede verla' }), box]);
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
    const pSel = h('select', { 'aria-label': 'Un PNJ de la saga para ' + e.n, 'data-dd': 'pj' }, [h('option', { value: '', text: 'O uno de la saga…' })]
      .concat(otros.map(pj => h('option', { value: pj, text: (S.pj[pj].nombre || 'Sin nombre') + (S.pj[pj].tipo ? ' · ' + S.pj[pj].tipo : '') }))));
    pSel.addEventListener('change', async () => {
      const pj = S.pj[pSel.value];
      if (!pj) return;
      pSel.disabled = true;
      const pjId = pSel.value;
      if (!(await cambiaEnt(id, p, 'pnj', e.id, y => { y.pj = pjId; if (!y.sub) y.sub = txt(pj.concepto) || txt(pj.tipo); }, e.n + ': su ficha es la de ' + (txt(pj.nombre) || 'ese PNJ')))) pSel.disabled = false;
    });
    fila.push(pSel);
  }
  return h('div', { class: 'gal-row par-darficha' }, fila);
}
/* one field or list of an entry changed, over the game as it is saved now (cambiaPar), found by its id */
const cambiaEnt = (id, p, k, eid, fn, msg) => cambiaPar(id, p, x => {
  const y = x[k].find(z => z.id === eid);
  if (!y) { if (x !== p) toast('Otra persona lo ha quitado de la partida.'); return false; }
  fn(y);
}, msg);
const clasesEnt = (id, e, k) => {
  const g = enGaleria(id, e);
  return (g && g.ver !== false ? ' visible' : '') + (g && (g.pi || g.pn) ? ' en-pantalla' : '') + ((k === 'lugares' || k === 'ubis') && aquiEn(id, e) ? ' aqui' : '');
};
const pnjEn = (p, sitio) => p.pnj.filter(x => x.en === sitio);
const nombreSitio = (p, sitio) => { const u = p.ubis.find(x => x.id === sitio), l = p.lugares.find(x => x.id === (u ? u.lugar : sitio)); return u && l ? u.n + ', ' + l.n : l ? l.n : 'Sin lugar'; };
// its first picture, small: the portrait, a photo, the figure of its kind, or its initial
function mini(e, cls) {
  const src = retratoDe(e) || (e.fotos[0] && fotoSrc(e.fotos[0].id)) || (e.pj && S.pj[e.pj] ? defecto(tipoPj(S.pj[e.pj])) : null);
  return src ? h('img', { class: cls, src: src, alt: '', loading: 'lazy' }) : h('span', { class: cls + ' vacia', 'aria-hidden': 'true', text: e.n.slice(0, 1).toUpperCase() });
}
/* «Dónde está» of a character: no place, a place of the game or one of its locations */
function sitioSel(c, e) {
  const { id, p, can } = c;
  const op = (x, clase) => h('option', { value: x.id, selected: e.en === x.id ? true : null, 'data-foto': x.fotos[0] ? fotoSrc(x.fotos[0].id) : null, 'data-clase': clase }, x.n);
  const s = h('select', { 'aria-label': 'Dónde está ' + e.n, 'data-dd': 'sitio', disabled: can ? null : true }, [h('option', { value: '' }, 'Sin lugar')]
    .concat(p.lugares.map(l => h('optgroup', { label: l.n }, [op(l, null)].concat(ubisDe(p, l.id).map(u => op(u, u.clase)))))));
  s.addEventListener('change', async () => {
    const v = s.value;
    await cambiaEnt(id, p, 'pnj', e.id, y => { if (v) y.en = v; else delete y.en; }, e.n + ': ' + (v ? 'en ' + nombreSitio(p, v) : 'sin lugar'));
  });
  return field('Dónde está', s);
}
// out of the players' window and of the screen: the gallery's copies of these entries
function fueraDeGaleria(pid, ids) {
  const g = galeria(), antes = g.items.length;
  g.items = g.items.filter(x => !(x.par === pid && ids.includes(x.ref)));
  return g.items.length !== antes ? guarda(g, null) : true;
}
/* a place goes away with its locations; a location alone. The characters stay: without a place, or in the place */
async function quita(c, k, e) {
  const { id, p } = c;
  if (k !== 'lugares' && k !== 'ubis') {
    const ok = await cambiaPar(id, p, x => { x[k] = x[k].filter(z => z.id !== e.id); }, e.n + ' quitado');
    if (ok) { await fueraDeGaleria(id, [e.id]); borraFotos(e.fotos); }
    return;
  }
  const fuera = [e].concat(k === 'lugares' ? ubisDe(p, e.id) : []), ids = fuera.map(x => x.id), fotos = fuera.flatMap(x => x.fotos);
  const ok = await cambiaPar(id, p, x => {
    // (also the locations another master has added to the place meanwhile)
    if (k === 'lugares') ubisDe(x, e.id).forEach(u => { if (!ids.includes(u.id)) ids.push(u.id); });
    x.pnj.forEach(z => { if (ids.includes(z.en)) { if (k === 'ubis') z.en = e.lugar; else delete z.en; } });
    x.lugares = x.lugares.filter(z => !ids.includes(z.id));
    x.ubis = x.ubis.filter(z => !ids.includes(z.id));
  }, e.n + ' quitado');
  if (ok) { await fueraDeGaleria(id, ids); borraFotos(fotos); }
}
/* what every entry of a game has, wherever it is drawn: [its photos, its body] */
function tarjeta(c, k, e) {
  const { id, p, can } = c;
  const enGal = enGaleria(id, e), gal = !!enGal && enGal.ver !== false, notas = notasDe(id, e.id);
  const cambia = (fn, msg) => cambiaEnt(id, p, k, e.id, fn, msg);
  const propias = e.fotos.map((f, j) => {
    const src = fotoSrc(f.id);
    return h('span', { class: 'gal-f' }, [src ? zoomImg(h('img', { src: src, alt: e.n + (e.fotos.length > 1 ? ', foto ' + (j + 1) : ''), loading: 'lazy' }), src) : h('span', { class: 'gal-sin', text: '…' }),
      can ? h('button', { type: 'button', class: 'gal-fx', 'aria-label': 'Quitar la foto ' + (j + 1) + ' de ' + e.n, onclick: async () => {
        if (await cambia(y => { y.fotos = y.fotos.filter(z => z.id !== f.id); }, 'Foto quitada')) borraFotos([f]);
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
  const ponEnt = (campo, v) => cambia(y => { y[campo] = v; }, 'Guardado');
  nIn.addEventListener('change', () => { ponEnt('n', nIn.value.trim() || e.n); });
  sIn.addEventListener('change', () => { ponEnt('sub', sIn.value.trim()); });
  dIn.addEventListener('change', () => { ponEnt('d', dIn.value.trim()); });
  const mas = h('input', { type: 'file', accept: 'image/*', multiple: true, 'aria-label': 'Añadir fotos a ' + e.n });
  mas.addEventListener('change', async () => {
    const nuevas = { fotos: [] }, n = await subirFotos([...(mas.files || [])], nuevas);
    mas.value = '';
    if (n) cambia(y => { y.fotos = y.fotos.concat(nuevas.fotos); }, n + (n === 1 ? ' foto añadida' : ' fotos añadidas'));
  });
  // a location: what kind it is
  let clase = null;
  if (k === 'ubis') {
    const s = h('select', { 'aria-label': 'Clase de ' + e.n, 'data-dd': 'ubicacion', disabled: can ? null : true }, CLASES.map(([v, t]) => h('option', { value: v, selected: v === e.clase ? true : null }, t)));
    s.addEventListener('change', () => { const v = s.value; cambia(y => { y.clase = v; }, e.n + ': ' + CLASE_TXT[v].toLowerCase()); });
    clase = field('Clase', s);
  }
  // a location's aura: its place's, its own or none; and the players in it
  let auraUbi = null;
  if (k === 'ubis') {
    const ef = auraDe(p, e), l = p.lugares.find(x => x.id === e.lugar), del = auraDe(p, l), aqui = aquiEn(id, e);
    const boton = (t, cls, fn) => h('button', { type: 'button', class: cls, onclick: async ev => { const b = ev.currentTarget; b.disabled = true; if (!(await fn())) b.disabled = false; } }, t);
    if (can) {
      const propia = e.aura ? e.aura.tipo : '';
      const rSel = h('select', { 'aria-label': 'Reino del aura de ' + e.n, 'data-dd': 'aura-ubi' }, [['', 'La del lugar'], ['ninguna', 'Sin aura']].concat(AURA_TIPOS).map(([v, t]) =>
        h('option', { value: v, selected: v === propia ? true : null, 'data-tipo': v ? null : del.tipo || null, 'data-sub': v ? null : l.n + ': ' + auraLugarTxt(del) }, t)));
      const nv = nivelIn(ef.nivel, 'Nivel del aura de ' + e.n, !AURA_X[propia]);
      const ponAura = () => {
        nv.disabled = !AURA_X[rSel.value];
        const tipo = rSel.value, aura = !tipo ? null : AURA_X[tipo] ? { tipo: tipo, nivel: nivelDe(nv.value) } : { tipo: tipo };
        cambia(y => { if (aura) y.aura = aura; else delete y.aura; }, e.n + ': ' + (aura ? auraLugarTxt(aura) : 'el aura del lugar'));
      };
      rSel.addEventListener('change', ponAura);
      nv.addEventListener('change', ponAura);
      auraUbi = h('div', { class: 'par-aura' }, [field('Reino del aura', rSel), field('Nivel', nv),
        aqui ? h('span', { class: 'badge-cur par-aqui', text: 'Los jugadores están aquí' }) : boton('Situar aquí a los jugadores', 'btn', () => situar(id, e, ef)),
        aqui ? boton('Volver a la alianza', 'btn ghost', volverAlianza) : null]);
    } else auraUbi = h('p', { class: 'fh', text: auraLugarTxt(ef) + (aqui ? ' · los jugadores están aquí' : '') });
  }
  // a place: the realm and level of its aura, and the players in it (the saga's scene)
  const aqui = k === 'lugares' && aquiEn(id, e);
  let aura = null;
  if (k === 'lugares' && can) {
    const sitio = () => ({ ref: e.lug || e.id, n: e.n, tipo: e.tipo, nivel: e.nivel }), refs = () => [e.lug, e.id].filter(Boolean);
    const rSel = auraSel(e.tipo, 'Reino del aura de ' + e.n), nv = nivelIn(e.tipo ? e.nivel : 0, 'Nivel del aura de ' + e.n, !e.tipo);
    const ponAura = async () => {
      nv.disabled = !rSel.value;
      const tipo = rSel.value, nivel = nivelDe(nv.value);
      // where the players are, the scene follows the place's aura; and so does a covenant settled there
      if (!(await cambia(y => { if (tipo) { y.tipo = tipo; y.nivel = nivel; } else { delete y.tipo; delete y.nivel; } }, e.n + ': ' + auraLugarTxt({ tipo: tipo, nivel: nivel })))) return;
      if (aquiEn(id, e)) await situar(id, e);
      await sigueLugar(sitio(), refs());
    };
    rSel.addEventListener('change', ponAura);
    nv.addEventListener('change', ponAura);
    const boton = (t, cls, fn) => h('button', { type: 'button', class: cls, onclick: async ev => { const b = ev.currentTarget; b.disabled = true; if (!(await fn())) b.disabled = false; } }, t);
    aura = h('div', { class: 'par-aura' }, [field('Reino del aura', rSel), field('Nivel', nv),
      aqui ? h('span', { class: 'badge-cur par-aqui', text: 'Los jugadores están aquí' }) : boton('Situar aquí a los jugadores', 'btn', () => situar(id, e)),
      aqui ? boton('Volver a la alianza', 'btn ghost', volverAlianza) : null].concat(asentarLugar(sitio(), refs())));
  } else if (k === 'lugares') aura = h('p', { class: 'fh', text: (AURA_X[e.tipo] ? 'Aura ' + auraTxt(e.tipo, e.nivel) : 'Sin aura') + (aqui ? ' · los jugadores están aquí' : '') });
  if (porRellenar(p, k, e)) fotos.appendChild(h('small', { class: 'badge-cur esc-falta', text: 'Por rellenar' }));
  return [fotos, h('div', { class: 'gal-b' }, [clase, nIn, sIn, dIn,
    k === 'pnj' && p.lugares.length ? sitioSel(c, e) : null,
    e.pj ? (S.pj[e.pj] ? h('a', { class: 'lnk par-ficha', href: '#pj--' + e.pj, text: 'Ver su ficha' }) : h('small', { class: 'fh', text: 'Su ficha ya no está en la saga.' })) : null,
    k === 'pnj' && can && (!e.pj || !S.pj[e.pj]) ? darFicha(id, p, e) : null,
    aura, auraUbi,
    can ? botonesPantalla(enGal, { par: id, ref: e.id, n: e.n, sub: e.sub, fotos: e.fotos, pj: e.pj }) : null,
    can ? h('div', { class: 'gal-ctl' }, [
      h('button', { type: 'button', class: gal ? 'btn ghost' : 'btn', onclick: ev => { ev.currentTarget.disabled = true; mostrar(id, e, !gal); } }, gal ? 'Quitar de la galería' : 'Mostrar a los jugadores'),
      h('label', { class: 'lnk gal-mas' }, [document.createTextNode('Añadir fotos'), mas]),
      confirmButton('Quitar', 'Pulsa otra vez para quitarlo', () => quita(c, k, e))]) : null,
    notas.length ? h('details', { class: 'pn-box' }, [h('summary', { text: 'Notas de los jugadores · ' + notas.length }), h('ul', { class: 'pn-list' }, notas.map(x => notaLi(x, c.can)))]) : null])];
}
/* ---------- the board of places */
// the eye of each step: crossed out (nothing), open (its picture) and open over a line, its name (also with the name alone)
const ojoSvg = d => '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
const OJO_ABIERTO = '<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
const OJOS = [ojoSvg(OJO_ABIERTO + '<path d="M4 20L20 4"/>'), ojoSvg(OJO_ABIERTO), ojoSvg('<g transform="translate(0 -3)">' + OJO_ABIERTO + '</g><path d="M7 20h10"/>')];
const PASOS = ['nada', 'imagen', 'imagen y nombre', 'solo el nombre'];
/* what is on the screen of the presentation (saga/galeria.js, pasoPantalla): right click, or holding a finger or a pen on it,
   one step more; left click, one less; with the keyboard, the arrows. (The players' window is the button in its own window) */
function ojo(c, e) {
  if (!c.can) return null;
  const g = enGaleria(c.id, e), n = !g || !(g.pi || g.pn) ? 0 : g.pi && g.pn ? 2 : g.pi ? 1 : 3;
  const estado = PASOS[n] + (n && g.pm ? ', en miniatura' : ''), gesto = 'Clic derecho: siguiente; clic izquierdo: anterior';
  const paso = dir => pasoPantalla({ par: c.id, ref: e.id, n: e.n, sub: e.sub, fotos: e.fotos, pj: e.pj }, dir);
  const b = h('button', { type: 'button', class: 'par-ojo par-paso', 'aria-pressed': String(n > 0), 'aria-label': 'Presentación: ' + e.n + ' (' + estado + '). ' + gesto, title: 'En la presentación: ' + estado + '. ' + gesto, 'data-fk': 'ojo-' + e.id, html: OJOS[Math.min(n, 2)] });
  // (a held finger: its click, if it comes, does not undo the step; and the long press of Android is not a right click)
  let reloj = 0, hecho = false, puntero = '', x0 = 0, y0 = 0;
  const suelta = () => clearTimeout(reloj);
  b.addEventListener('pointerdown', ev => {
    suelta(); hecho = false; puntero = ev.pointerType;
    if (ev.button !== 0 || !ev.isPrimary || puntero === 'mouse') return;
    x0 = ev.clientX; y0 = ev.clientY;
    reloj = setTimeout(() => {
      if (!b.isConnected) return;
      hecho = true;
      if (navigator.vibrate) { try { navigator.vibrate(15); } catch (k) { /* not allowed */ } }
      paso(1);
    }, 500);
  });
  b.addEventListener('pointermove', ev => { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 10) suelta(); });
  b.addEventListener('pointerup', suelta);
  b.addEventListener('pointercancel', suelta);
  b.addEventListener('click', ev => { if (hecho && ev.detail) { hecho = false; return; } paso(-1); });
  b.addEventListener('contextmenu', ev => { ev.preventDefault(); if (puntero !== 'touch' && puntero !== 'pen') paso(1); });
  b.addEventListener('keydown', ev => {
    puntero = '';
    const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
    if (!dir || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;   // (Alt + arrows move the card)
    ev.preventDefault(); ev.stopPropagation();
    paso(dir);
  });
  return b;
}
// beside the eye, what is on the screen of the presentation: into its thumbnail, or back
function aMini(c, e) {
  const g = c.can && enGaleria(c.id, e);
  return g && (g.pi || g.pn) ? botonMini(g, { par: c.id, ref: e.id, n: e.n }, 'mini-' + e.id) : null;
}
// the place being looked at in each game, while the browser's tab lasts ('' : the characters without a place)
const CLAVE_LUGAR = 'em-par-lugar-';
const ponElegido = (pid, lid) => { try { sessionStorage.setItem(CLAVE_LUGAR + pid, lid); } catch (e) { /* no storage */ } ELEGIDOS[pid] = lid; };
const ELEGIDOS = {};
function elegidoDe(c) {
  const { id, p } = c;
  let x = ELEGIDOS[id];
  if (x == null) { try { x = sessionStorage.getItem(CLAVE_LUGAR + id); } catch (e) { x = null; } }
  if (x === '' && (pnjEn(p, undefined).length || !p.lugares.length)) return '';
  if (x && p.lugares.some(l => l.id === x)) return x;
  const aqui = p.lugares.find(l => jugadoresEn(c, l));
  return (aqui || p.lugares[0] || { id: '' }).id;
}
const fotoLugarSrc = e => (e.fotos[0] && fotoSrc(e.fotos[0].id)) || 'img/vt/ciudad.svg';
// the players are in that place or in one of its locations
const jugadoresEn = (c, l) => aquiEn(c.id, l) || ubisDe(c.p, l.id).some(u => aquiEn(c.id, u));
const nPnj = (p, l) => pnjEn(p, l.id).length + ubisDe(p, l.id).reduce((n, u) => n + pnjEn(p, u.id).length, 0);
// an entry noted from a scene and still to be filled in
const porLlenar = (c, e, k) => (porRellenar(c.p, k, e) ? h('span', { class: 'badge-cur esc-falta', text: 'Por rellenar' }) : null);
/* a character on the board: its portrait, its name and who it is; a click opens its window, and it is held and moved */
function ficha(c, e) {
  const li = h('li', { class: 'par-pnj-t' + clasesEnt(c.id, e, 'pnj') }, [
    h('button', { type: 'button', class: 'par-abre', 'data-fk': 'pnj-' + e.id, onclick: () => abreEntrada(c.id, 'pnj', e.id) },
      [mini(e, 'par-ret'), h('span', { class: 'par-tx' }, [h('b', { text: e.n }), e.sub ? h('small', { text: e.sub }) : null, porLlenar(c, e, 'pnj')])]),
    aMini(c, e), ojo(c, e)]);
  if (c.can) arrastrable(c, 'pnj', e, li, li.firstChild);
  return li;
}
/* ---------- moving the cards, with the mouse, a finger or a pen: a card held still for a moment comes up and follows it (with
   the mouse, also as soon as it moves), a gap shows where it will go, and it stays where it is dropped. The order is the one of
   the saved arrays (p.pnj, p.ubis, p.lugares, p.imagenes, p.mapas). A character also goes to another column or onto another
   place's card, and a location onto another place's, with its characters. With the keyboard, Alt + arrows.
   A list of cards says what it holds (data-lista); what always stays at its end carries data-fin */
const ARRASTRE = { espera: 300, quieto: 8, raton: 6, borde: 70 };
let MOVIENDO = false;   // a card is being held or moved: one at a time
const hermanoId = (x, menos) => { let y = x.nextElementSibling; while (y && (!y.dataset.id || y === menos)) y = y.nextElementSibling; return y ? y.dataset.id : ''; };
const sitioDe = (tipo, e) => (tipo === 'pnj' ? e.en || '' : tipo === 'ubis' ? e.lugar : '');
// saves can follow one another quickly (Alt + arrows): one at a time, each over what the one before left
let COLA = Promise.resolve();
function mueve(c, tipo, e, sitio, antes) {
  const msg = tipo === 'pnj' && sitio !== sitioDe(tipo, e) ? e.n + ': ' + (sitio ? 'en ' + nombreSitio(c.p, sitio) : 'sin lugar')
    : tipo === 'ubis' && sitio !== e.lugar ? e.n + ': en ' + nombreSitio(c.p, sitio) : null;
  const pon = x => {
    const L = x[tipo], i = L.findIndex(z => z.id === e.id);
    if (i < 0 || (tipo === 'ubis' && !x.lugares.some(l => l.id === sitio))) { if (x !== c.p) toast(i < 0 ? 'Otra persona lo ha quitado de la partida.' : 'Otra persona ha quitado ese lugar.'); return false; }
    const y = L.splice(i, 1)[0];
    if (tipo === 'pnj') { if (sitio) y.en = sitio; else delete y.en; }
    if (tipo === 'ubis') y.lugar = sitio;
    const j = antes ? L.findIndex(z => z.id === antes) : -1;
    if (j < 0) L.push(y); else L.splice(j, 0, y);
  };
  // (reordering the places does not change the one in front)
  if (tipo === 'lugares') ponElegido(c.id, elegidoDe(c));
  // (not saved: the board is drawn again as it really is)
  COLA = COLA.then(async () => { if (!(await cambiaPar(c.id, c.p, pon, msg))) sagaChanged(); }).catch(() => sagaChanged());
  return COLA;
}
// read out by screen readers when a card is moved with the keyboard (it outlives the redraws)
function dice(t) {
  let v = document.getElementById('par-voz');
  if (!v) { v = h('div', { id: 'par-voz', class: 'par-voz', 'aria-live': 'polite' }); document.body.appendChild(v); }
  v.textContent = '';
  setTimeout(() => { v.textContent = t; }, 30);
}
function conTeclado(c, tipo, e, el, ev) {
  const paso = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[ev.key];
  if (!paso || !ev.altKey || ev.ctrlKey || ev.metaKey) return;
  // (also at the ends: Alt + left is «back» in the browser)
  ev.preventDefault(); ev.stopPropagation();
  const cont = el.parentNode, L = [...cont.children].filter(x => x.dataset.id), i = L.indexOf(el), j = i + paso;
  if (j < 0 || j >= L.length) { dice(e.n + ': ya está ' + (paso < 0 ? 'el primero' : 'el último')); return; }
  const foco = document.activeElement;
  cont.insertBefore(el, paso < 0 ? L[j] : L[j].nextSibling);
  if (foco) foco.focus();
  dice(e.n + ': posición ' + (j + 1) + ' de ' + L.length);
  mueve(c, tipo, e, sitioDe(tipo, e), hermanoId(el));
}
/* el: the card that moves (data-id); asa: where it is held (its button: the eye and «+ PNJ» are apart) */
function arrastrable(c, tipo, e, el, asa) {
  el.dataset.id = e.id;
  asa.classList.add('par-arrastra');
  asa.setAttribute('aria-keyshortcuts', 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight');
  // (a location's column holds its characters: its keys are only those of its header)
  (tipo === 'ubis' ? asa.parentNode : el).addEventListener('keydown', ev => conTeclado(c, tipo, e, el, ev));
  let tocando = false, levantada = false;
  asa.addEventListener('dragstart', ev => ev.preventDefault());
  asa.addEventListener('contextmenu', ev => { if (tocando || levantada) ev.preventDefault(); });
  // (set from the start: once the finger is down it is too late to stop the page from scrolling)
  asa.addEventListener('touchmove', ev => { if (levantada && ev.cancelable) ev.preventDefault(); }, { passive: false });
  asa.addEventListener('pointerdown', ev => {
    if (ev.button !== 0 || MOVIENDO || !ev.isPrimary) return;
    const pid = ev.pointerId, raton = ev.pointerType === 'mouse', x0 = ev.clientX, y0 = ev.clientY;
    let x = x0, y = y0, sombra = null, hueco = null, destino = null, chip = null, dx = 0, dy = 0, cuadro = 0, movida = false;
    const origen = el.parentNode;
    let antes0 = '';
    tocando = !raton;
    const marca = d => { if (d === chip) return; if (chip) chip.classList.remove('par-suelta'); chip = d; if (d) d.classList.add('par-suelta'); };
    const alOrigen = () => { let r = el.nextSibling; if (r === hueco) r = r.nextSibling; origen.insertBefore(hueco, r); };
    const levanta = () => {
      clearTimeout(reloj);
      if (!el.isConnected) { fin(false); return; }
      const r = el.getBoundingClientRect();
      antes0 = hermanoId(el);
      dx = x0 - r.left; dy = Math.min(y0 - r.top, 200);
      const copia = el.cloneNode(true);
      copia.querySelectorAll('[data-fk]').forEach(n => n.removeAttribute('data-fk'));
      sombra = h('div', { class: 'par-sombra', 'aria-hidden': 'true' }, copia);
      sombra.style.width = r.width + 'px';
      sombra.style.transformOrigin = dx + 'px ' + dy + 'px';
      hueco = h(el.tagName.toLowerCase(), { class: 'par-hueco', 'aria-hidden': 'true' });
      hueco.style.height = Math.min(r.height, 220) + 'px';
      if (tipo === 'lugares') hueco.style.width = r.width + 'px';
      origen.insertBefore(hueco, el);
      el.classList.add('par-levantada');
      document.body.appendChild(sombra); document.body.classList.add('par-arrastrando');
      const s = window.getSelection && window.getSelection(); if (s) s.removeAllRanges();
      if (!raton && navigator.vibrate) { try { navigator.vibrate(15); } catch (k) { /* not allowed */ } }
      levantada = true;
      destino = { cont: origen };
      pinta();
      cuadro = requestAnimationFrame(rueda);
    };
    // where it would go now: a place's card (chip) or a gap in a list; elsewhere, nowhere
    const busca = () => {
      const t = document.elementFromPoint(x, y);
      if (!t) return null;
      if (t.closest('.par-hueco')) return { cont: hueco.parentNode };
      if (tipo === 'pnj' || tipo === 'ubis') {
        const d = t.closest('.par-chip[data-drop]');
        if (d) return d.dataset.drop !== sitioDe(tipo, e) && (tipo === 'pnj' || d.dataset.drop) ? { chip: d } : null;
      }
      let cont;
      if (tipo === 'pnj') { const col = t.closest('.par-col[data-drop]'); cont = col && col.querySelector('.par-fichas'); } else cont = t.closest('[data-lista="' + tipo + '"]');
      return cont ? { cont: cont, sobre: t } : null;
    };
    // the gap, before or after the card under the finger (by height in a column, by width in a grid or a row)
    const coloca = d => {
      const cont = d.cont, L = [...cont.children].filter(k => k.dataset.id && k !== el), cola = cont.querySelector(':scope > [data-fin]');
      const alFinal = () => { if (hueco.parentNode !== cont || hermanoId(hueco, el)) cont.insertBefore(hueco, cola); };
      const alPrincipio = () => { if (L[0].previousElementSibling !== hueco) cont.insertBefore(hueco, L[0]); };
      if (!d.sobre) return;
      const k = L.find(n => n.contains(d.sobre));
      if (k) {
        const r = k.getBoundingClientRect(), fila = r.width < cont.clientWidth * .7;
        cont.insertBefore(hueco, (fila ? x > r.left + r.width / 2 : y > r.top + r.height / 2) ? k.nextSibling : k);
        return;
      }
      if (!L.length) { alFinal(); return; }
      const a = L[0].getBoundingClientRect(), z = L[L.length - 1].getBoundingClientRect();
      const antesDe = tipo === 'ubis' && d.sobre.closest('.par-en'), despues = cola && cola.contains(d.sobre);
      if (antesDe || y < a.top || (y < a.bottom && x < a.left)) alPrincipio();
      else if (despues || y > z.bottom || (y > z.top && x > z.right) || hueco.parentNode !== cont) alFinal();
    };
    const pinta = () => {
      sombra.style.left = (x - dx) + 'px'; sombra.style.top = (y - dy) + 'px';
      const d = busca();
      if (d && d.sobre) coloca(d);
      else if (!d) alOrigen();
      destino = d;
      marca(d && d.chip ? d.chip : null);
      hueco.classList.toggle('par-fuera', !!(d && d.chip));
    };
    // near the edges the page, and the row of places, move by themselves
    const rueda = () => {
      const B = ARRASTRE.borde, paso = n => Math.ceil(Math.min(1, n / B) * 14);
      let v = 0;
      if (y < B) v = -paso(B - y); else if (y > innerHeight - B) v = paso(y - (innerHeight - B));
      const antes = window.scrollY;
      if (v && movida) window.scrollBy({ top: v, behavior: 'instant' });
      let gira = window.scrollY !== antes;
      const tira = movida && document.querySelector('.par-chips');
      if (tira && tira.scrollWidth > tira.clientWidth) {
        const r = tira.getBoundingClientRect();
        if (y > r.top && y < r.bottom) {
          const h0 = tira.scrollLeft;
          if (x < r.left + 40) tira.scrollLeft -= 10; else if (x > r.right - 40) tira.scrollLeft += 10;
          gira = gira || tira.scrollLeft !== h0;
        }
      }
      if (gira) pinta();
      cuadro = requestAnimationFrame(rueda);
    };
    const mueveP = m => {
      if (m.pointerId !== pid) return;
      x = m.clientX; y = m.clientY;
      const lejos = Math.hypot(x - x0, y - y0);
      // (a finger that slides before the card has come up is scrolling)
      if (!levantada) { if (raton && lejos > ARRASTRE.raton) { movida = true; levanta(); } else if (!raton && lejos > ARRASTRE.quieto) fin(false); return; }
      if (lejos > (raton ? ARRASTRE.raton : ARRASTRE.quieto)) movida = true;
      if (!el.isConnected) fin(false); else pinta();
    };
    // (the click that may follow a card that has come up is not a click on it)
    const sinClic = () => {
      const traga = k => { k.preventDefault(); k.stopPropagation(); };
      const ya = () => { window.removeEventListener('click', traga, true); window.removeEventListener('pointerdown', ya, true); };
      window.addEventListener('click', traga, true); window.addEventListener('pointerdown', ya, true); setTimeout(ya, 400);
    };
    const fin = soltar => {
      clearTimeout(reloj); cancelAnimationFrame(cuadro);
      EVENTOS.forEach(([n, f]) => window.removeEventListener(n, f, true));
      MOVIENDO = false; tocando = false;
      if (!levantada) return;
      levantada = false;
      marca(null); sombra.remove(); document.body.classList.remove('par-arrastrando');
      // (a mouse button held without moving and let go is still a click)
      if (!raton || movida) sinClic();
      let cambio = null;
      if (soltar && destino && el.isConnected) {
        if (destino.chip) cambio = { sitio: destino.chip.dataset.drop, antes: '' };
        else {
          const cont = hueco.parentNode, antes = hermanoId(hueco, el);
          if (cont !== origen || antes !== antes0) {
            const col = tipo === 'pnj' && cont.closest('.par-col');
            cambio = { sitio: col ? col.dataset.drop : sitioDe(tipo, e), antes: antes };
          }
        }
      }
      // (it stays where it was dropped while it is saved)
      if (cambio && !destino.chip) { hueco.parentNode.insertBefore(el, hueco); el.classList.remove('par-levantada'); } else if (!cambio) el.classList.remove('par-levantada');
      hueco.remove();
      if (cambio) mueve(c, tipo, e, cambio.sitio, cambio.antes);
      // (what changed meanwhile can be drawn now: core.js)
      document.dispatchEvent(new Event('arrastre-fin'));
    };
    const arriba = u => { if (u.pointerId === pid) { x = u.clientX; y = u.clientY; if (levantada && movida && el.isConnected) pinta(); fin(movida); } };
    const anula = u => { if (u.pointerId === pid) fin(false); };
    const tecla = k => { if (k.key === 'Escape' && levantada) { k.preventDefault(); k.stopPropagation(); sinClic(); fin(false); } };
    const fuera = () => fin(false);
    const EVENTOS = [['pointermove', mueveP], ['pointerup', arriba], ['pointercancel', anula], ['keydown', tecla], ['hashchange', fuera]];
    EVENTOS.forEach(([n, f]) => window.addEventListener(n, f, true));
    const reloj = setTimeout(levanta, ARRASTRE.espera);
    MOVIENDO = true;
  });
}
// the characters at one site of the board, and «+ PNJ»
function columna(c, sitio, cabeza, cls, nombre) {
  const L = pnjEn(c.p, sitio || undefined);
  return h('section', { class: 'par-col ' + cls, 'data-drop': sitio, 'aria-label': nombre }, [cabeza,
    L.length || c.can ? h('ul', { class: 'par-fichas', 'data-lista': 'pnj' }, L.map(e => ficha(c, e))) : null,
    c.can ? h('button', { type: 'button', class: 'btn ghost par-mas-pnj', 'aria-label': 'Añadir un PNJ en ' + nombre, 'data-fk': 'mas-pnj-' + sitio, onclick: () => openPnjAqui(c, sitio) }, '+ PNJ') : null]);
}
function columnaUbi(c, u) {
  const abre = h('button', { type: 'button', class: 'par-abre', 'data-fk': 'ubi-' + u.id, onclick: () => abreEntrada(c.id, 'ubis', u.id) },
    [h('img', { class: 'par-cl', src: claseSrc(u.clase), alt: CLASE_TXT[u.clase], draggable: 'false' }), h('span', { class: 'par-tx' }, [h('b', { text: u.n }), u.sub ? h('small', { text: u.sub }) : null, u.aura ? h('small', { text: AURA_X[u.aura.tipo] ? 'Aura ' + auraTxt(u.aura.tipo, u.aura.nivel) : 'Sin aura' }) : null,
      aquiEn(c.id, u) ? h('small', { class: 'par-aqui', text: '● Jugadores aquí' }) : null, porLlenar(c, u, 'ubis')])]);
  const col = columna(c, u.id, h('header', { class: 'par-col-h' + clasesEnt(c.id, u, 'ubis') }, [abre, aMini(c, u), ojo(c, u)]), 'par-ubi', u.n);
  if (c.can) arrastrable(c, 'ubis', u, col, abre);
  return col;
}
// the place in front: its picture, name and aura, the players in it, and «Editar» for the rest
function barraLugar(c, l) {
  const { id, can } = c, aqui = aquiEn(id, l);
  const boton = (t, cls, fk, fn) => h('button', { type: 'button', class: cls, 'data-fk': fk, onclick: async ev => { const b = ev.currentTarget; b.disabled = true; if (!(await fn())) b.disabled = false; } }, t);
  return h('header', { class: 'par-lugar' + clasesEnt(id, l, 'lugares') }, [
    h('img', { class: 'par-lugar-f', src: fotoLugarSrc(l), alt: '' }),
    h('span', { class: 'par-tx' }, [h('b', { text: l.n }), h('small', { text: [l.sub, AURA_X[l.tipo] ? 'Aura ' + auraTxt(l.tipo, l.nivel) : 'Sin aura'].filter(Boolean).join(' · ') }), porLlenar(c, l, 'lugares')]),
    h('span', { class: 'par-acc' }, [
      aqui ? h('span', { class: 'badge-cur par-aqui', text: 'Los jugadores están aquí' }) : can ? boton('Situar aquí a los jugadores', 'btn', 'situar', () => situar(id, l)) : null,
      aqui && can ? boton('Volver a la alianza', 'btn ghost', 'situar', volverAlianza) : null,
      h('button', { type: 'button', class: 'btn ghost', 'data-fk': 'editar', 'aria-label': (can ? 'Editar ' : 'Ver ') + l.n, onclick: () => abreEntrada(id, 'lugares', l.id) }, can ? 'Editar' : 'Ver'),
      aMini(c, l), ojo(c, l)])]);
}
function tablero(c) {
  const { id, p, can } = c;
  if (ABRIR) { const u = p.ubis.find(x => x.id === ABRIR), lid = u ? u.lugar : ABRIR; if (p.lugares.some(l => l.id === lid)) ponElegido(id, lid); ABRIR = null; }
  const sel = elegidoDe(c), sueltos = pnjEn(p, undefined);
  const elige = lid => () => { ponElegido(id, lid); const viejo = document.querySelector('.par-tablero'); const nuevo = tablero({ id: id, p: partidaDe(S.par[id]), can: can }); viejo.replaceWith(nuevo); const b = nuevo.querySelector('.par-chip[aria-pressed="true"]'); if (b) b.focus({ preventScroll: true }); };
  const chip = (lid, img, titulo, datos, marca, cls) => h('li', null, h('button', { type: 'button', class: 'par-chip' + (cls || ''), 'aria-pressed': String(sel === lid), 'data-drop': lid, 'data-fk': 'chip-' + lid, onclick: elige(lid) }, [
    img ? h('img', { src: img, alt: '', draggable: 'false' }) : h('span', { class: 'par-chip-sin', 'aria-hidden': 'true', text: '?' }),
    h('span', { class: 'par-tx' }, [h('b', { text: titulo }), datos ? h('small', { text: datos }) : null, marca ? h('small', { class: 'par-aqui', text: marca }) : null])]));
  const chips = p.lugares.map(l => {
    const li = chip(l.id, fotoLugarSrc(l), l.n, [AURA_X[l.tipo] ? 'aura ' + auraTxt(l.tipo, l.nivel) : '', nPnj(p, l) + ' PNJ'].filter(Boolean).join(' · '),
      jugadoresEn(c, l) ? '● Jugadores aquí' : '', clasesEnt(id, l, 'lugares') + (!aquiEn(id, l) && jugadoresEn(c, l) ? ' aqui' : ''));
    if (can) arrastrable(c, 'lugares', l, li, li.firstChild);
    return li;
  });
  if (sueltos.length) { const li = chip('', null, 'PNJ sin lugar · ' + sueltos.length, '', ''); li.dataset.fin = ''; chips.push(li); }
  if (can) chips.push(h('li', { 'data-fin': '' }, h('button', { type: 'button', class: 'par-chip par-chip-mas', 'data-fk': 'mas-lugar', onclick: () => openLugar(c) }, '+ Lugar')));
  const l = p.lugares.find(x => x.id === sel);
  const panel = l ? [barraLugar(c, l), h('div', { class: 'par-cols', 'data-lista': 'ubis' }, [columna(c, l.id, h('header', { class: 'par-col-h' }, h('h4', { text: 'En el lugar' })), 'par-en', l.n)]
    .concat(ubisDe(p, l.id).map(u => columnaUbi(c, u)),
      can ? h('button', { type: 'button', class: 'par-col par-col-mas', 'data-fin': '', 'data-fk': 'mas-ubi', onclick: () => openUbicacion(c, l) }, '+ Ubicación') : null))]
    : [h('div', { class: 'par-cols' }, columna(c, '', h('header', { class: 'par-col-h' }, h('h4', { text: 'PNJ sin lugar' })), 'par-en', 'Sin lugar'))];
  return h('div', { class: 'par-tablero' }, [chips.length ? h('ul', { class: 'par-chips', 'aria-label': 'Lugares', 'data-lista': 'lugares' }, chips) : null, h('div', { class: 'par-panel' }, panel)]);
}
/* «+ Lugar»: a new one, or one of the saga's saved places with one touch */
function openLugar(c) {
  const { id, p } = c;
  const n = h('input', { type: 'text', maxlength: '100', 'aria-label': 'Nombre', placeholder: 'La posada del Puente…' });
  const rSel = auraSel('', 'Reino del aura'), nv = nivelIn(0, 'Nivel del aura', true);
  rSel.addEventListener('change', () => { nv.disabled = !rSel.value; });
  const go = h('button', { type: 'button', class: 'btn' }, 'Añadir');
  const mete = async (e, U, boton) => {
    boton.disabled = true;
    ponElegido(id, e.id);
    if (await cambiaPar(id, p, x => { x.lugares.push(e); x.ubis.push(...U); }, e.n + ' añadido')) close(); else boton.disabled = false;
  };
  const crea = () => {
    if (!n.value.trim()) { falta(n, 'Ponle un nombre.'); return; }
    mete(Object.assign({ id: nuevoId(), n: n.value.trim(), sub: '', d: '', fotos: [] }, rSel.value ? { tipo: rSel.value, nivel: nivelDe(nv.value) } : {}), [], go);
  };
  go.addEventListener('click', crea);
  [n, nv].forEach(x => x.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); crea(); } }));
  const ya = new Set(p.lugares.map(e => e.lug).filter(Boolean));
  // its locations come with it, with ids of their own in this game
  const carta = x => {
    const l = lugarDe(x), U = l.ubis || [], foto = l.fotos[0] && fotoSrc(l.fotos[0].id);
    const datos = [AURA_X[l.tipo] ? 'aura ' + auraTxt(l.tipo, l.nivel) : '', U.length ? cuantos(U.length, 'ubicación', 'ubicaciones') : ''].filter(Boolean).join(' · ');
    const li = h('li', { 'data-q': norm(l.n + ' ' + l.sub) }, [
      h('button', { type: 'button', class: 'tjs-o', onclick: ev => { const nid = nuevoId(); delete l.ubis; mete(Object.assign({ id: nid, lug: x._id }, l), U.map(u => Object.assign({ id: nuevoId(), lugar: nid }, u)), ev.currentTarget); } },
        [h('img', { class: 'tjs-img', src: foto || 'img/vt/ciudad.svg', alt: '' }), h('span', { class: 'tjs-t' }, [h('b', { text: l.n }), datos ? h('small', { text: datos }) : null])]),
      confirmButton('Olvidar', '¿Olvidarlo?', async () => {
        if (await dbWrite(() => S.db.doc('lugares/' + x._id).delete(), l.n + ': ya no está entre los lugares guardados')) {
          localDel('lug', x._id); li.remove();
          setTimeout(() => borraFotos(fotosDeLugar(x)), 500);
        }
      })]);
    li.lastChild.className = 'lnk par-olvidar';
    li.lastChild.setAttribute('aria-label', 'Olvidar ' + l.n);
    return li;
  };
  const guardados = lugaresGuardados().filter(x => !ya.has(x._id)).map(carta);
  const q = guardados.length > 10 ? h('input', { type: 'search', class: 'par-busca', placeholder: 'Buscar…', 'aria-label': 'Buscar un lugar guardado' }) : null;
  if (q) q.addEventListener('input', () => { const w = norm(q.value).split(/\s+/).filter(Boolean); guardados.forEach(li => { li.hidden = !w.every(x => li.dataset.q.includes(x)); }); });
  const close = openModal('Añadir un lugar', [field('Nombre', n), h('div', { class: 'fld-row' }, [field('Reino del aura', rSel), field('Nivel', nv)]),
    guardados.length ? h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Lugares guardados' }), q, h('ul', { class: 'par-guardados' }, guardados)]) : null].filter(Boolean),
    [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
}

/* ---------- pictures and maps */
const sinExtension = n => String(n || '').replace(/\.[^.]*$/, '').replace(/[_]+/g, ' ').trim().slice(0, 100) || 'Sin nombre';
// one entry for each picture, named after its file
async function anadeArchivos(c, k, files) {
  const L = [];
  for (const f of files) {
    const e = { id: nuevoId(), n: sinExtension(f.name), sub: '', d: '', fotos: [] };
    if (await subirFotos([f], e)) L.push(e);
  }
  if (L.length) await cambiaPar(c.id, c.p, x => { x[k].push(...L); }, L.length === 1 ? L[0].n + ' añadido' : L.length + ' añadidos');
  else if (files.length) toast('Solo se pueden añadir imágenes.');
}
function pestanaImagenes(c) {
  const { id, p, can } = c;
  const rejilla = (k, titulo, una, mas) => {
    const inF = h('input', { type: 'file', accept: 'image/*', multiple: true, 'aria-label': mas, 'data-fk': 'mas-' + k });
    inF.addEventListener('change', () => { const files = [...(inF.files || [])]; inF.value = ''; anadeArchivos(c, k, files); });
    const sec = h('section', { class: 'par-imgs', 'aria-label': titulo }, [h('h4', { text: titulo }), h('ul', { class: 'par-minis', 'data-lista': k }, p[k].map(e => {
      const li = h('li', { class: 'par-mini' + clasesEnt(id, e, k) }, [
        h('button', { type: 'button', class: 'par-abre', 'data-fk': k + '-' + e.id, onclick: () => abreEntrada(id, k, e.id) },
          [e.fotos[0] && fotoSrc(e.fotos[0].id) ? h('img', { src: fotoSrc(e.fotos[0].id), alt: '', loading: 'lazy', draggable: 'false' }) : h('span', { class: 'par-mini-sin', text: 'Sin foto' }), h('b', { text: e.n }), porLlenar(c, e, k)]),
        ojo(c, e)]);
      if (can) arrastrable(c, k, e, li, li.firstChild);
      return li;
    }).concat(can ? h('li', { 'data-fin': '' }, h('label', { class: 'par-mini par-mini-mas' }, [h('span', { text: '+ ' + una }), h('small', { text: 'o arrastra aquí' }), inF])) : [])),
      !can && !p[k].length ? h('p', { class: 'note', text: 'Nada todavía.' }) : null]);
    if (can) {
      const trae = ev => [...(ev.dataTransfer && ev.dataTransfer.types || [])].includes('Files');
      sec.addEventListener('dragover', ev => { if (!trae(ev)) return; ev.preventDefault(); sec.classList.add('par-suelta'); });
      sec.addEventListener('dragleave', ev => { if (!sec.contains(ev.relatedTarget)) sec.classList.remove('par-suelta'); });
      sec.addEventListener('drop', ev => { if (!trae(ev)) return; ev.preventDefault(); sec.classList.remove('par-suelta'); anadeArchivos(c, k, [...ev.dataTransfer.files].filter(f => /^image\//.test(f.type))); });
    }
    return sec;
  };
  const caja = h('div', { class: 'par-imagenes' }, [rejilla('imagenes', 'Imágenes', 'Imagen', 'Añadir imágenes'), rejilla('mapas', 'Mapas', 'Mapa', 'Añadir mapas')]);
  // (a file dropped beside the grids does not make the browser leave the page)
  ['dragover', 'drop'].forEach(t => caja.addEventListener(t, ev => ev.preventDefault()));
  return caja;
}
// the summary (it goes to the chronicle), the master's notes (only for whoever sees the game) and the players' notes
function pestanaNotas(c) {
  const { id, p, can } = c;
  const caja = (titulo, campo, filas, ph, msg) => {
    const t = h('textarea', { rows: filas, maxlength: '20000', 'aria-label': titulo, placeholder: ph, disabled: can ? null : true, 'data-fk': campo }, p[campo]);
    t.addEventListener('change', () => { const v = t.value.trim(); cambiaPar(id, p, x => { x[campo] = v; }, msg); });
    return h('section', null, [h('h4', { text: titulo }), t]);
  };
  const L = notasDe(id);
  return h('div', { class: 'par-txt' }, [caja('Resumen', 'resumen', 10, 'Qué pasó: es lo que irá a la crónica al terminarla.', 'Resumen guardado'),
    caja('Notas del máster', 'notas', 10, 'Secretos, ganchos, lo que no deben saber: solo las ven los másteres de esta partida.', 'Notas guardadas'),
    L.length ? h('section', { class: 'par-txt-jug' }, [h('h4', { text: 'Notas de los jugadores' }), h('ul', { class: 'pn-list' }, L.map(x => { const li = notaLi(x, can); li.prepend(h('b', { class: 'pn-de', text: x.n })); return li; }))]) : null]);
}

/* «+ Ubicación»: its kind, on cards with their drawing, and its name */
function openUbicacion(c, l) {
  const { id, p } = c;
  let clase = CLASES[0][0];
  const nIn = h('input', { type: 'text', maxlength: '100', 'aria-label': 'Nombre', placeholder: 'La casa del herrero…' });
  const go = h('button', { type: 'button', class: 'btn' }, 'Añadir');
  const close = openModal('Ubicación en ' + l.n, [tarjetasSel('Clase', CLASES.map(([v, n]) => ({ v: v, n: n, img: claseSrc(v) })), clase, v => { clase = v; }), field('Nombre', nIn)],
    [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  const crea = async () => {
    go.disabled = true;
    const u = { id: nuevoId(), n: nIn.value.trim() || CLASE_TXT[clase], sub: '', d: '', fotos: [], clase: clase, lugar: l.id };
    if (await cambiaPar(id, p, x => { if (!x.lugares.some(y => y.id === l.id)) { if (x !== p) toast('Otra persona ha quitado ese lugar.'); return false; } x.ubis.push(u); }, u.n + ' añadida')) close(); else go.disabled = false;
  };
  go.addEventListener('click', crea);
  nIn.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); crea(); } });
}
const ponPnj = (pj, pjId, sitio) => Object.assign({ id: nuevoId(), n: txt(pj.nombre) || 'Sin nombre', sub: txt(pj.concepto) || txt(pj.tipo), d: '', fotos: [], pj: pjId }, sitio ? { en: sitio } : {});
// the saga's PNJ and creatures that are not in the game
const pnjDeSaga = p => {
  const ya = new Set(p.pnj.map(x => x.pj).filter(Boolean));
  return Object.keys(S.pj || {}).filter(pj => S.pj[pj] && (S.pj[pj].pnj || S.pj[pj].tipo === 'Criatura') && !ya.has(pj))
    .sort((a, b) => String(S.pj[a].nombre || '').localeCompare(String(S.pj[b].nombre || ''), 'es'));
};
/* «+ PNJ»: on big cards, a new one, or one of the game that is elsewhere, or one of the saga */
function openPnjAqui(c, sitio) {
  const { id, p } = c, en = sitio || undefined, corto = nombreSitio(p, sitio).split(', ')[0];
  let close = () => {};
  const nuevos = tarjetasSel('Uno nuevo', [
    { n: 'Crear un PNJ', ic: 'personas', clic: () => { close(); pnjParaPartida(id, null, null, en); location.hash = '#pnj-nuevo'; } },
    { n: 'Una plantilla', ic: 'pergamino', clic: () => { close(); import('./plantillas.js').then(m => m.openPlantillas({ destino: '#pnj-nuevo', alElegir: () => pnjParaPartida(id, null, null, en) })); } },
    { n: 'Solo el nombre', ic: 'sello', clic: () => { close(); openSoloNombre(c, en, corto); } }], '', () => {});
  const pon = async (fn, msg) => { close(); await cambiaPar(id, p, fn, msg); };
  const carta = (e, nota, elige) => h('button', { type: 'button', class: 'tjs-o par-elige', 'data-q': norm(e.n + ' ' + nota), onclick: elige }, [mini(e, 'par-ret'), h('span', { class: 'tjs-t' }, [h('b', { text: e.n }), h('small', { text: nota })])]);
  const cartas = p.pnj.filter(e => e.en !== en).map(e => carta(e, e.en ? nombreSitio(p, e.en) : 'Sin lugar', () => pon(x => {
    const y = x.pnj.find(z => z.id === e.id);
    if (!y) return false;
    if (en) y.en = en; else delete y.en;
  }, e.n + ': en ' + corto))).concat(pnjDeSaga(p).map(pjId => {
    const pj = S.pj[pjId], e = ponPnj(pj, pjId, en);
    return carta(e, 'De la saga' + (pj.tipo ? ' · ' + pj.tipo : ''), () => pon(x => { x.pnj.push(e); }, e.n + ': en ' + corto));
  }));
  const rejilla = h('div', { class: 'tjs' }, cartas);
  const q = cartas.length > 10 ? h('input', { type: 'search', class: 'par-busca', placeholder: 'Buscar…', 'aria-label': 'Buscar un PNJ' }) : null;
  if (q) q.addEventListener('input', () => { const w = norm(q.value).split(/\s+/).filter(Boolean); cartas.forEach(b => { b.hidden = !w.every(x => b.dataset.q.includes(x)); }); });
  close = openModal('PNJ en ' + corto, [nuevos, cartas.length ? h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Ya están en la partida o en la saga' }), q, rejilla]) : null].filter(Boolean),
    [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
}
/* characters by their name, one after another: Enter adds one and leaves the field ready for the next */
function openSoloNombre(c, en, corto) {
  const { id, p } = c;
  const n = h('input', { type: 'text', maxlength: '100', 'aria-label': 'Nombre', placeholder: 'El barón de Jaca…' });
  const s = h('input', { type: 'text', maxlength: '140', 'aria-label': 'Quién es', placeholder: 'Quién es (opcional)' });
  const go = h('button', { type: 'button', class: 'btn' }, 'Añadir');
  const close = openModal('PNJ en ' + corto, [field('Nombre', n), field('Quién es', s)], [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  const crea = async otro => {
    const nombre = n.value.trim();
    if (!nombre) { falta(n, 'Ponle un nombre.'); return; }
    const e = Object.assign({ id: nuevoId(), n: nombre, sub: s.value.trim(), d: '', fotos: [] }, en ? { en: en } : {});
    n.value = ''; s.value = ''; n.focus();
    if (!(await cambiaPar(id, p, x => { x.pnj.push(e); }, e.n + ' añadido'))) { n.value = e.n; s.value = e.sub; } else if (!otro) close();
  };
  go.addEventListener('click', () => crea(false));
  [n, s].forEach(x => x.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); crea(true); } }));
  setTimeout(() => n.focus(), 30);
}

/* ---------- finishing it: an entry in the chronicle with its summary and an image (one already in the game) */
function openTerminar(id) {
  const p = partidaDe(S.par[id]);
  const [ca, ce] = curSeason();
  const ex = p.cro && S.cro && S.cro[p.cro];
  const d = { anio: ex ? ex.anio : ca, est: ex ? ex.est : ce };
  const imgs = todas(p).flatMap(e => e.fotos.map((f, j) => [f.id, e.n + (e.fotos.length > 1 ? ' ' + (j + 1) : '')]));
  const tIn = h('input', { type: 'text', value: ex ? ex.titulo || p.n : p.n, maxlength: '140', 'aria-label': 'Título en la crónica' });
  const rIn = h('textarea', { rows: 8, maxlength: '20000', 'aria-label': 'Resumen' }, ex && !p.resumen ? ex.texto || '' : p.resumen);
  const iSel = h('select', { 'aria-label': 'Imagen', 'data-dd': 'foto' }, [h('option', { value: '' }, 'Sin imagen')].concat(imgs.map(([fid, n]) => h('option', { value: fid, selected: (ex && ex.img ? ex.img.id === fid : fid === (imgs[0] || [])[0]) ? true : null }, n))));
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
