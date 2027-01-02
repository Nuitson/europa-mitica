/* La alianza sobre la que trabajan la ficha (alianza.js) y sus hojas (alianzahojas.js, gobierno.js): la de la saga
   (saga/estado → ficha) o una de las demás (alianzas/{id} → ficha). Una alianza ajena es independiente del juego: sus hojas
   son manuales, así que no leen los personajes, la tesorería, el vis ni las estaciones de la saga (DS() da colecciones vacías)
   y su aura es la suya. Cada vista de la saga empieza con la alianza de la saga (usaAjena(null)). */
import { S } from './state.js';
import { sagaSede, auraOculta } from './rules.js';
import { sedeDe, veAl } from './visitas.js';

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
// the aura as it is, with its realm and, if it is a mobile one, the place where it has settled ({ tipo, nivel, lugar }), and its level: the saga's, or the covenant's (the last year of its aura history, else its own level, else 3: «Alianzas», p. 115)
const sedeCtx = () => (AJ ? sedeDe(AJ) : sagaSede());
const auraCtx = () => sedeCtx().nivel;
// is its aura hidden from who looks? (another covenant's, the players only if the master has revealed it)
const auraTapada = () => (AJ ? !veAl(AJ, 'aura') : auraOculta(true));
// the regio as it is written, without the aura of each level
const regioTxt = t => (auraTapada() ? String(t || '').replace(/:?\s*\(?aura\s+(m[aá]gica|fe[eé]rica|divina|infernal)?\s*\d+\)?/gi, '') : t || '');

export { auraCtx, ctxId, docAjena, DS, enCtx, esAjena, fichaCruda, sedeCtx, usaAjena, auraTapada, regioTxt };
