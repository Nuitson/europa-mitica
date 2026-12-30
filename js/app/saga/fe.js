/* Puntos de Fe (Reglas básicas, «Reinos»): la Fe Verdadera propia (pj.fe, o 1 con la Virtud) o la de una reliquia (pj.reliquia, o la de su Virtud: 1, poderosa 3);
   solo cuenta la mayor. Se gastan como la Confianza y vuelven cada amanecer: pj.feGastada son los gastados hoy. */
import { h } from '../base.js';
import { S, tkey } from './state.js';
import { dbWrite, localPut, stamp, toast } from './core.js';
import { canWrite, numv } from './rules.js';
import { feDisponible } from './reinosregla.js';

// the exact English name, or the Spanish one without what goes in brackets at the end (not the Hyperborean Relic nor the Heir of True Faith)
const tieneV = (pj, en, es) => (pj && Array.isArray(pj.virtudes) ? pj.virtudes : []).some(x => x && typeof x === 'object' &&
  (x.en === en || tkey(String(x.n || '').replace(/\s*\([^()]*\)\s*$/, '')) === es));
/* The relic is a thing: its Points and its Resistance only count while it is carried, in the backpack (or as the weapon, shield or armour it is set in). The
   Virtue gives the thing: it is in the backpack until pj.equipo.rel says it has already been handed out (equipo.js), and then it is what the backpack says */
const puntosVd = pj => (tieneV(pj, 'Powerful Relic', 'reliquia-poderosa') ? 3 : tieneV(pj, 'Relic', 'reliquia') ? 1 : 0);
const esReliquia = x => { const t = x ? tkey((x.n || '') + ' ' + (x.d || '')) : ''; return /reliquia(?!-hiperb)|relicario/.test(t); };
const reliquias = e => (Array.isArray(e.mochila) ? e.mochila : []).concat(Array.isArray(e.armas) ? e.armas : [], e.escudo || [], e.armadura || []).filter(esReliquia);
const enEquipo = e => reliquias(e).length > 0;
// what a relic says it is worth, whoever carries it: «Fe 2» in its name or description, or 3 if it is «poderosa»; 0 when it says nothing (1, or its owner's Virtue)
const puntosObjeto = x => { const t = tkey((x.n || '') + ' ' + (x.d || '')), m = /(?:^|-)fe-(\d+)/.exec(t); return m ? Number(m[1]) : /poderosa/.test(t) ? 3 : 0; };
// the object the Virtue still has to hand out, or null
function objetoReliquia(pj) {
  const e = (pj && pj.equipo) || {}, p = puntosVd(pj);
  return p && !e.rel && !enEquipo(e) ? { n: p === 3 ? 'Reliquia poderosa' : 'Reliquia', cant: 1, peso: 0, d: '', ars: '' } : null;
}
const llevaReliquia = pj => !!objetoReliquia(pj) || enEquipo((pj && pj.equipo) || {});
function feDe(pj) {
  const propia = Math.max(numv(pj && pj.fe), tieneV(pj, 'True Faith', 'fe-verdadera') ? 1 : 0);
  const lleva = llevaReliquia(pj), dicho = Math.max(0, ...reliquias((pj && pj.equipo) || {}).map(puntosObjeto));   // (only one relic counts)
  const puntos = Math.max(numv(pj && pj.reliquia), dicho || puntosVd(pj) || (lleva ? 1 : 0)), reliquia = lleva ? puntos : 0;
  return { v: Math.max(propia, reliquia), propia: propia, reliquia: reliquia, puntos: puntos, porReliquia: reliquia > propia };
}
const fePuntos = pj => feDisponible(feDe(pj).v, pj && pj.feGastada);

/* spends one Point of Faith; false when it cannot */
async function gastaFe(id) {
  const pj = S.pj[id];
  if (!pj || !canWrite()) return false;
  const v = feDe(pj).v, quedan = fePuntos(pj);
  if (quedan < 1) { toast('No le quedan Puntos de Fe hoy.'); return false; }
  const patch = { feGastada: Math.min(Math.max(0, numv(pj.feGastada)), v) + 1 };
  const bien = await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(patch, false)), 'Un Punto de Fe gastado: +3 a la tirada (quedan ' + (quedan - 1) + ')');
  if (bien) localPut('pj', id, Object.assign({}, S.pj[id], patch));
  return bien;
}
/* the «−» next to Fe on the sheet; null without Faith or the right to write */
function botonMenosFe(id) {
  const pj = S.pj[id];
  if (!pj || !feDe(pj).v || !canWrite()) return null;
  const sin = fePuntos(pj) < 1;
  const b = h('button', { type: 'button', class: 'esp-btn conf-menos', 'aria-label': 'Gastar un Punto de Fe', title: sin ? 'No le quedan Puntos de Fe hoy' : 'Gastar un Punto de Fe (+3 a la tirada)', disabled: sin ? true : null }, '−');
  b.addEventListener('click', async () => { b.disabled = true; if (!(await gastaFe(id))) b.disabled = false; });
  return b;
}

/* The Faith Point of communion (RoP: The Divine, pp. 74-75): one at most, spent like Confidence, no Magic Resistance, and no other until it is spent.
   Not the pagans, the agnostics (the «Religión» of the Historia tab) or those of the infernal (in mortal sin, without the state of grace it asks for).
   pj.comunion: not written yet, 1; 0, spent */
const NO_COMULGA = /pagan|agnost|\bate[oa]\b|judi|jud[ií]o|musulm|islam|excomulg/;
const DIABOLICO = /infernal|diabol|chthonic|ctonic|demoniac/;
const llano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function comulga(pj) {
  if (!pj || pj.tipo === 'Criatura' || NO_COMULGA.test(llano(pj.historia && pj.historia.religion)) || (pj.poder && pj.poder.reino === 'infernal')) return false;
  return !(pj.virtudes || []).concat(pj.defectos || []).some(x => { const t = llano(x && typeof x === 'object' ? (x.n || '') + ' ' + (x.en || '') : x); return /\bpagan/.test(t) || DIABOLICO.test(t); });
}
const comunionDe = pj => (!comulga(pj) ? 0 : pj.comunion != null && !numv(pj.comunion) ? 0 : 1);
/* «−» spends the point; «+», once spent, takes communion again */
function botonComunion(id) {
  const pj = S.pj[id];
  if (!pj || !comulga(pj) || !canWrite()) return null;
  const tiene = comunionDe(pj), que = tiene ? 'Gastar el Punto de Fe de la comunión (+3 a la tirada)' : 'Comulgar: recupera el Punto de Fe';
  const b = h('button', { type: 'button', class: 'esp-btn conf-menos', 'aria-label': que, title: que }, tiene ? '−' : '+');
  b.addEventListener('click', async () => {
    b.disabled = true;
    const patch = { comunion: tiene ? 0 : 1 };
    if (await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(patch, false)), tiene ? 'Punto de Fe de la comunión gastado: +3 a la tirada' : 'Comunión: un Punto de Fe')) localPut('pj', id, Object.assign({}, S.pj[id], patch));
    else b.disabled = false;
  });
  return b;
}

export { botonComunion, botonMenosFe, comulga, comunionDe, feDe, fePuntos, gastaFe, objetoReliquia, puntosVd };
