/* La alianza sobre la que trabajan la ficha (alianza.js) y sus hojas (alianzahojas.js, gobierno.js): la de la saga
   (saga/estado → ficha) o una de las demás (alianzas/{id} → ficha). Una alianza ajena es independiente del juego: sus hojas
   son manuales, así que no leen los personajes, la tesorería, el vis ni las estaciones de la saga (DS() da colecciones vacías)
   y su aura es la suya. Cada vista de la saga empieza con la alianza de la saga (usaAjena(null)). */
import { S } from './state.js';
import { numv, sagaAura } from './rules.js';

let AJ = null;
const VACIO = { pj: {}, tes: {}, lab: {}, arm: {}, vis: {}, av: {}, cro: {}, li: {}, tx: {} };
const usaAjena = id => { AJ = id || null; };
const ctxId = () => AJ;
/* runs fn (synchronous) with the covenant id given (null: the saga's own; undefined: the current one) and puts the current one back:
   a save path uses it so it neither depends on nor changes the covenant the page shows */
function enCtx(id, fn) {
  const antes = AJ;
  if (id !== undefined) AJ = id || null;
  try { return fn(); } finally { AJ = antes; }
}
const esAjena = () => !!AJ;
// the saga's data of play, or nothing for another covenant
const DS = () => (AJ ? VACIO : S);
const docAjena = () => (AJ ? S.al[AJ] || null : null);
// the sheet as it is saved (without normalising)
const fichaCruda = () => (AJ ? (S.al[AJ] || {}).ficha : S.estado && S.estado.ficha);
// the aura level: the saga's, or the covenant's (the last year of its aura history, else its own level, else 3: «Alianzas», p. 115)
function auraCtx() {
  if (!AJ) return sagaAura();
  const d = S.al[AJ] || {}, H = d.ficha && d.ficha.aura && d.ficha.aura.hist;
  if (Array.isArray(H) && H.length) {
    const r = H.slice().sort((x, y) => numv(x.a) - numv(y.a))[H.length - 1], v = r.act !== '' && r.act != null ? r.act : r.base;
    if (v !== '' && v != null && isFinite(Number(v))) return Number(v);
  }
  return d.aura !== '' && d.aura != null && isFinite(Number(d.aura)) ? Number(d.aura) : 3;
}

export { auraCtx, ctxId, docAjena, DS, enCtx, esAjena, fichaCruda, usaAjena };
