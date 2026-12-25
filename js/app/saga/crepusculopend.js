/* Los Crepúsculos que esperan al máster. Cuando un jugador resuelve el Crepúsculo de su magus (magiaasist.js, «Crepúsculo») o uno de los
   «viajes» de la magia que no es hermética (crepusculos.js: Vituperación, Ascensión divina, Llamada feérica, Catarsis extática), el máster
   tiene que decidir las consecuencias: la cicatriz, la experiencia que gana o pierde, la Virtud o el Defecto, los hechizos. Para que no se
   le pase, la tirada deja una nota en la ficha (personajes/{id} → crepPend: [{ id, t, anio, est, tipo, comprende, pts, txt }]) y le avisa:
   un aviso al entrar (toast), el número en «Pantalla del máster» del menú, un cuadro arriba de la pantalla del máster y otro en la ficha.
   En todos, el botón abre la ventana de decisiones del máster (crepefectos.js, decide): la del hermético ('crep') o la de los demás ('vit' | 'asc' |
   'fee' | 'cat' y los de crepefectoslim.js), que llevan también en la nota lo que dejó la tirada (dat); al aplicarla, la nota se va.
   Si quien tira es el máster, se le abre a él y solo queda pendiente si pulsa «Dejar pendiente». */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, localPut, stamp, toast } from './core.js';
import { canWrite, curSeason, numv, sname } from './rules.js';
import { decide } from './crepefectos.js';
import { estadosDe } from './crepefectoslim.js';
import { anotaAvance } from './informidad.js';

const TIPOS = { crep: 'Crepúsculo', vit: 'Vituperación', asc: 'Ascensión divina', fee: 'Llamada feérica', cat: 'Catarsis extática',
  lun: 'Luna de Bruja', gru: 'Transmutación', int: 'Intervención', nat: 'Nátt-thel', ama: 'Enfermedad sagrada', aug: 'Destino fatal', mus: 'Heipt', soc: 'Transformación en árbol' };
const plural = (n, una, varias) => n + ' ' + (n === 1 ? una : varias);
const listaDe = pj => (pj && Array.isArray(pj.crepPend) ? pj.crepPend : []).filter(p => p && p.id && TIPOS[p.tipo]);
const nuevoId = () => 'cp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

async function guarda(id, lista, msg) {
  const datos = stamp({ crepPend: lista }, false);
  const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(datos), msg);
  if (ok) localPut('pj', id, Object.assign({}, S.pj[id], datos));
  return ok;
}

/* the player's roll leaves its note for the master: o = { tipo, comprende, pts, txt }. The master himself leaves none (he decides on the spot).
   Returns true when it is saved (or was already there) */
async function avisaMaster(id, o) {
  const pj = S.pj[id];
  if (!pj || !S.db || S.owner === true || !canWrite() || !TIPOS[o.tipo]) return false;
  const lista = listaDe(pj), pts = Math.max(0, Math.round(Number(o.pts) || 0)), txt = String(o.txt || '').slice(0, 600);
  const igual = lista.some(p => p.tipo === o.tipo && !!p.comprende === !!o.comprende && Number(p.pts || 0) === pts && String(p.txt || '') === txt);
  if (igual) return true;
  const [anio, est] = curSeason();
  const ok = await guarda(id, lista.concat([Object.assign({ id: nuevoId(), t: Date.now(), anio: anio, est: est, tipo: o.tipo, comprende: !!o.comprende, pts: pts, txt: txt }, o.dat ? { dat: o.dat } : null)]), null);
  if (ok) toast('Se ha avisado al máster: decidirá las consecuencias.');
  return ok;
}
/* the master leaves one for later from its window (crepusculo.js, «Dejar pendiente»): the same note as a player's, with what was already
   chosen (bor). o = { pid (the note it was opened from, if any), tipo, comprende, pts, dat, txt, bor }. Returns true when it is saved */
async function dejaPendiente(id, o) {
  const pj = S.pj[id];
  if (!pj || !S.db || S.owner !== true || !TIPOS[o.tipo || 'crep']) return false;
  const lista = listaDe(pj), pts = Math.max(0, Math.round(Number(o.pts) || 0)), [anio, est] = curSeason();
  const ya = o.pid && lista.find(p => p.id === o.pid);
  const p = Object.assign({}, ya || { id: nuevoId(), t: Date.now(), anio: anio, est: est, tipo: o.tipo || 'crep', comprende: !!o.comprende, pts: pts, txt: String(o.txt || '').slice(0, 600) }, !ya && o.dat ? { dat: o.dat } : null);
  if (o.bor) p.bor = o.bor; else delete p.bor;
  const ok = await guarda(id, ya ? lista.map(x => (x.id === p.id ? p : x)) : lista.concat([p]), null);
  if (ok) { AVISADO = cuantos(); toast(TIPOS[p.tipo] + ' de ' + (pj.nombre || 'un personaje') + ' pendiente: tienes el aviso en su ficha y en la pantalla del máster.'); }
  return ok;
}
/* the master clears one (decided, or put aside) */
async function quita(id, pid) {
  if (S.owner !== true || !S.db || !S.pj[id]) return false;
  return guarda(id, listaDe(S.pj[id]).filter(p => p.id !== pid), null);
}
// every one waiting in the saga: [{ id, pj, p }], the oldest first
function pendientes() {
  const out = [];
  Object.entries(S.pj || {}).forEach(([id, pj]) => listaDe(pj).forEach(p => out.push({ id, pj, p })));
  return out.sort((a, b) => (a.p.t || 0) - (b.p.t || 0));
}
const cuantos = () => pendientes().length;

const resumen = p => TIPOS[p.tipo] + (p.tipo === 'crep' ? (p.comprende ? ': lo comprendió' : ': no lo comprendió') + (p.pts ? ', ' + plural(p.pts, 'punto', 'puntos') + ' de Informidad' : '') : '') + (p.txt ? (p.tipo === 'crep' ? '. ' : ': ') + p.txt : '')
  + (p.anio ? ' (' + sname(p.anio, p.est) + ')' : '');
function filaMaster(id, pj, p, conNombre) {
  const bs = [];
  bs.push(h('button', { type: 'button', class: 'btn', onclick: () => decide(id, { tipo: p.tipo, comprende: p.comprende, pts: p.pts, dat: p.dat, txt: p.txt, pid: p.id, bor: p.bor, alAplicar: () => quita(id, p.id) }) }, p.tipo === 'crep' ? 'Elegir cicatriz y efectos…' : 'Elegir los efectos…'));
  bs.push(h('button', { type: 'button', class: 'btn ghost', title: 'Quitar el aviso sin aplicar nada', onclick: ev => { ev.currentTarget.disabled = true; quita(id, p.id); } }, 'Descartar'));
  return h('li', null, [h('span', null, [conNombre ? h('a', { href: '#pj--' + id + '--varias', text: pj.nombre || 'Sin nombre' }) : null, conNombre ? ': ' : '', h('b', { text: resumen(p) })]), h('span', { class: 'rit-act' }, bs)]);
}
// the master's screen: all of them, character by character
function crepPendSec() {
  if (S.owner !== true) return null;
  const L = pendientes();
  if (!L.length) return null;
  return h('section', { class: 'rit-pend crep-pend', 'aria-labelledby': 'crep-pend-h' }, [
    h('h3', { id: 'crep-pend-h', text: L.length === 1 ? 'Un Crepúsculo por decidir' : L.length + ' Crepúsculos por decidir' }),
    h('p', { class: 'fh', text: 'Los han resuelto los jugadores en su ficha: falta elegir la cicatriz y lo que se gana o se pierde. El aviso se va al aplicarlo (o con «Descartar»).' }),
    h('ul', { class: 'rit-list' }, L.map(({ id, pj, p }) => filaMaster(id, pj, p, true)))]);
}
// the sheet: the master sees the same buttons; its player, that the master has it to decide
function crepPendNota(id) {
  const pj = S.pj[id], L = listaDe(pj);
  if (!L.length) return null;
  if (S.owner === true) return h('div', { class: 'note rit-note crep-pend' }, [h('p', { text: L.length === 1 ? 'Un Crepúsculo por decidir:' : L.length + ' Crepúsculos por decidir:' }), h('ul', { class: 'rit-list' }, L.map(p => filaMaster(id, pj, p, false)))]);
  return h('div', { class: 'note rit-note crep-pend' }, [h('p', { text: (L.length === 1 ? 'El máster tiene pendiente decidir las consecuencias de un Crepúsculo' : 'El máster tiene pendiente decidir las consecuencias de ' + L.length + ' Crepúsculos') + ' (cicatriz, experiencia, Virtudes o Defectos).' }),
    h('ul', null, L.map(p => h('li', { text: resumen(p) })))]);
}
/* lo que le dura al personaje (pj.crepEstado: sin el Don, abducido, hecho un árbol…): todos lo ven arriba de su ficha y el máster lo quita cuando acaba;
   si al acabar gana experiencia (r, px), se anota en la estación en curso */
async function acaba(id, x) {
  const pj = S.pj[id];
  if (S.owner !== true || !S.db || !pj) return false;
  if (x.r && numv(x.px) > 0 && !(await anotaAvance(id, x.r, numv(x.px), x.por || 'Crepúsculo'))) return false;
  const d = stamp({ crepEstado: estadosDe(S.pj[id] || pj).filter(y => y.id !== x.id) }, false);
  if (!(await dbWrite(() => S.db.doc('personajes/' + id).update(d), null))) return false;
  localPut('pj', id, Object.assign({}, S.pj[id] || pj, d));
  toast((pj.nombre || 'El personaje') + ': ha terminado' + (x.r && numv(x.px) > 0 ? '; +' + numv(x.px) + ' px en ' + x.r : ''));
  return true;
}
function crepEstadoNota(id) {
  const L = estadosDe(S.pj[id]);
  if (!L.length) return null;
  return h('div', { class: 'note rit-note crep-pend' }, h('ul', { class: 'rit-list' }, L.map(x => h('li', null, [h('span', null, [h('b', { text: x.txt + '.' }), x.r && numv(x.px) > 0 ? ' Al volver gana ' + numv(x.px) + ' px en ' + x.r + '.' : '']),
    S.owner === true ? h('span', { class: 'rit-act' }, h('button', { type: 'button', class: 'btn ghost', onclick: async ev => { const b = ev.currentTarget; b.disabled = true; if (!(await acaba(id, x))) b.disabled = false; } }, 'Ha terminado')) : null]))));
}
let AVISADO = 0;
// the master's toast: when there are more waiting than the last time it looked (the side menu calls it on every change)
function avisaCrepPend() {
  if (S.owner !== true) { AVISADO = 0; return; }
  const L = pendientes(), n = L.length, antes = AVISADO;
  AVISADO = n;
  if (n <= antes) return;
  toast(n === 1 ? TIPOS[L[0].p.tipo] + ' de ' + (L[0].pj.nombre || 'un personaje') + ': elige la cicatriz y las consecuencias.' : plural(n, 'Crepúsculo', 'Crepúsculos') + ' por decidir en la pantalla del máster.');
}

export { avisaCrepPend, avisaMaster, crepEstadoNota, crepPendNota, crepPendSec, cuantos, dejaPendiente, pendientes, quita };
