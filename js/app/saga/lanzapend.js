/* Los hechizos lanzados sobre el personaje de otro jugador: no se escriben en una ficha ajena, sino que esperan a que quien la lleva (o el máster) los acepte.
   La nota queda en la ficha de quien lanza (personajes/{lanzador} → lanzPend: [{ id, t, obj (sobre quién), ef (el efecto, como en pj.efectos) }]) y la ve, en la suya, el
   objetivo: al aceptarla, el efecto pasa a su ficha; aceptada o rechazada, su id queda en pj.lanzVis del objetivo, y la nota se limpia sola cuando el lanzador vuelve
   a lanzar, o la retira con «Retirar». */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, localPut, stamp, toast } from './core.js';
import { canWrite, esMio } from './rules.js';
import { modsTxt } from './virtudesjuego.js';

const listaDe = pj => (pj && Array.isArray(pj.lanzPend) ? pj.lanzPend : []).filter(p => p && p.id && p.obj && p.ef);
const visto = p => !S.pj[p.obj] || (Array.isArray(S.pj[p.obj].lanzVis) ? S.pj[p.obj].lanzVis : []).includes(p.id);
async function escribe(id, patch, msg) {
  const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(Object.assign({}, patch), false)), msg);
  if (ok) localPut('pj', id, Object.assign({}, S.pj[id], patch));
  return ok;
}
// what the caster leaves waiting (nuevos: [{ obj, ef }]); the ones already answered go
const deja = (lanId, nuevos) => escribe(lanId, { lanzPend: listaDe(S.pj[lanId]).filter(p => !visto(p)).concat(nuevos.map(x => ({ id: x.ef.id, t: Date.now(), obj: x.obj, ef: x.ef }))) }, null);
const retira = (lanId, pid) => escribe(lanId, { lanzPend: listaDe(S.pj[lanId]).filter(p => p.id !== pid && !visto(p)) }, 'Hechizo retirado');
// everything waiting: [{ lan, p }]
const todos = () => Object.keys(S.pj || {}).flatMap(lan => listaDe(S.pj[lan]).filter(p => !visto(p)).map(p => ({ lan: lan, p: p })));
async function responde(x, si, anota) {
  const pj = S.pj[x.p.obj];
  if (!pj || visto(x.p)) return false;
  const vivos = new Set(todos().map(y => y.p.id)), ef = Object.assign({}, x.p.ef);
  if (si && anota) await anota(x.p.obj, ef);
  return escribe(x.p.obj, Object.assign({ lanzVis: (Array.isArray(pj.lanzVis) ? pj.lanzVis : []).filter(i => vivos.has(i)).concat([x.p.id]) }, si ? { efectos: (Array.isArray(pj.efectos) ? pj.efectos : []).concat([ef]) } : {}),
    si ? '«' + ef.n + '» hace efecto en ' + pj.nombre : '«' + ef.n + '» rechazado');
}
const linea = x => { const t = modsTxt(x.p.ef.mods); return '«' + x.p.ef.n + '»' + (t ? ': ' + t : '') + (x.p.ef.dur ? ' (Duración ' + x.p.ef.dur + ')' : ''); };
function botones(x, anota) {
  const b = (t, cls, si) => { const el = h('button', { type: 'button', class: cls }, t); el.addEventListener('click', async () => { el.disabled = true; if (!(await responde(x, si, anota))) el.disabled = false; }); return el; };
  return h('span', { class: 'rit-act' }, [b('Aceptar', 'btn', true), b('Rechazar', 'btn ghost', false)]);
}
/* on a sheet: the spells waiting for it to accept, for whoever may (its player, the master), and the ones it cast that still wait. anota: what writes down the Warping */
function lanzNota(id, anota) {
  const mias = canWrite() && esMio(id), L = todos(), para = L.filter(x => x.p.obj === id), de = L.filter(x => x.lan === id && x.p.obj !== id);
  if (!mias || (!para.length && !de.length)) return null;
  return h('section', { class: 'rit-pend lanz-pend', 'aria-label': 'Hechizos por aceptar' }, [
    para.length ? h('h3', { text: para.length === 1 ? 'Le han lanzado un hechizo' : 'Le han lanzado ' + para.length + ' hechizos' }) : null,
    para.length ? h('ul', { class: 'rit-list' }, para.map(x => h('li', null, [h('span', null, [h('b', { text: (S.pj[x.lan] || {}).nombre || 'Alguien' }), ' · ' + linea(x)]), botones(x, anota)]))) : null,
    de.length ? h('h3', { text: 'Hechizos que esperan respuesta' }) : null,
    de.length ? h('ul', { class: 'rit-list' }, de.map(x => h('li', null, [h('span', null, ['Sobre ', h('b', { text: S.pj[x.p.obj].nombre }), ' · ' + linea(x) + '. Lo acepta quien lleva la ficha, o el máster.']),
      h('span', { class: 'rit-act' }, h('button', { type: 'button', class: 'btn ghost', onclick: ev => { ev.currentTarget.disabled = true; retira(id, x.p.id); } }, 'Retirar'))]))) : null].filter(Boolean));
}
// the master's screen: all of them
function lanzPendSec(anota) {
  if (S.owner !== true) return null;
  const L = todos();
  if (!L.length) return null;
  return h('section', { class: 'rit-pend lanz-pend', 'aria-labelledby': 'lanz-pend-h' }, [h('h3', { id: 'lanz-pend-h', text: L.length === 1 ? 'Un hechizo por aceptar' : L.length + ' hechizos por aceptar' }),
    h('p', { class: 'fh', text: 'Los ha lanzado un jugador sobre el personaje de otro: los acepta quien lo lleva, o tú.' }),
    h('ul', { class: 'rit-list' }, L.map(x => h('li', null, [h('span', null, [h('b', { text: S.pj[x.lan].nombre }), ' sobre ', h('a', { href: '#pj--' + x.p.obj + '--efectos', text: S.pj[x.p.obj].nombre }), ' · ' + linea(x)]), botones(x, anota)])))]);
}
// how many wait for this player's characters (the number on the bookmark: saga/perfil.js)
const lanzParaMi = () => todos().filter(x => esMio(x.p.obj) && !esMio(x.lan)).length;
// a toast, once each, when someone casts one on a character of this player
const AVISADOS = new Set();
function avisaLanz() {
  if (S.owner === true || !canWrite()) return;
  const L = todos().filter(x => esMio(x.p.obj) && !esMio(x.lan) && !AVISADOS.has(x.p.id));
  L.forEach(x => AVISADOS.add(x.p.id));
  if (L.length) toast(L.length === 1 ? (S.pj[L[0].lan].nombre || 'Alguien') + ' ha lanzado «' + L[0].p.ef.n + '» sobre ' + S.pj[L[0].p.obj].nombre + ': acéptalo o recházalo en su ficha.' : 'Han lanzado ' + L.length + ' hechizos sobre tus personajes: míralos en su ficha.');
}

export { avisaLanz, deja, lanzNota, lanzParaMi, lanzPendSec };
