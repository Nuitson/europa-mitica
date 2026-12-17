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

/* a character being created for a covenant (the editor's tab «Personajes» opens the character creator): {al: 'propia' or the id
   of the covenant, g: the group of its inhabitants}. Read with no argument, set with an object, clear with null. It lasts in the
   tab for three hours: the character saved after that goes into the covenant (alianza.js, asignaPendiente) */
const PEND = 'em-alianza-pj';
function pendientePj(v) {
  try {
    if (v === undefined) { const o = JSON.parse(sessionStorage.getItem(PEND) || 'null'); return o && Date.now() - o.t < 3 * 3600e3 ? o : null; }
    if (v) sessionStorage.setItem(PEND, JSON.stringify(Object.assign({ t: Date.now() }, v))); else sessionStorage.removeItem(PEND);
  } catch (e) { /* without sessionStorage it is not remembered */ }
  return null;
}

export { auraCtx, ctxId, docAjena, DS, esAjena, fichaCruda, pendientePj, usaAjena };
