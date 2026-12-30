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
function feDe(pj) {
  const propia = Math.max(numv(pj && pj.fe), tieneV(pj, 'True Faith', 'fe-verdadera') ? 1 : 0);
  const reliquia = Math.max(numv(pj && pj.reliquia), tieneV(pj, 'Powerful Relic', 'reliquia-poderosa') ? 3 : tieneV(pj, 'Relic', 'reliquia') ? 1 : 0);
  return { v: Math.max(propia, reliquia), propia: propia, reliquia: reliquia, porReliquia: reliquia > propia };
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

export { botonMenosFe, feDe, fePuntos, gastaFe };
