/* Las piezas comunes de las actividades de las nuevas reglas oficiales (actosregla.js): sumas con su texto, casillas, Reputaciones, dados y oficios.
   Sin pantalla. x es el contexto que prepara actosregla.js. */
import { catOficio, claveOficio, tkey } from './state.js';
import { abCost, abLvl, cifraParte, entriesOf, numv, skey, sprev } from './rules.js';
import { reglaOf } from './reglasoficiales.js';

/* los sumandos [[rótulo, valor]] como texto, y su total */
export const suma = L => {
  const l = L.filter(p => p && p[1]), n = l.reduce((s, p) => s + p[1], 0);
  return { n, t: (l.length ? l.map(([t, v], i) => (i ? (v < 0 ? ' − ' : ' + ') : v < 0 ? '−' : '') + t + ' ' + cifraParte(t, v)).join('') + ' = ' : '') + String(n).replace('-', '−') };
};
export const sg = n => (n < 0 ? '−' : '+') + Math.abs(n);
export const pl = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
export const num = (k, l, hint, o) => Object.assign({ k, l, tipo: 'num', hint }, o || {});
export const txt = (k, l, ph, o) => Object.assign({ k, l, tipo: 'txt', ph }, o || {});
export const chk = (k, l, hint, o) => Object.assign({ k, l, tipo: 'chk', hint }, o || {});
export const op = (k, l, L, hint, o) => Object.assign({ k, l, tipo: 'sel', op: L, hint }, o || {});
export const dado = (k, l, hint, o) => Object.assign({ k, l, tipo: 'dado', hint }, o || {});
export const simpleD = (k, l, hint, o) => Object.assign({ k, l, tipo: 'simple', hint }, o || {});
export const v = (x, k) => numv(x.w[k]);
export const s = (x, k) => String(x.w[k] == null ? '' : x.w[k]).trim();

/* ---- Reputaciones: una fila aparte de los px de la estación. No bajan de 0 */
export const repDe = (x, def) => s(x, 'rep') || def;
export const repCampo = (x, def) => {
  const L = (x.base.hab || []).filter(y => y.cat === 'Reputaciones').map(y => y.n);
  return op('rep', 'Reputación que cambia', [['', def]].concat(L.filter(n => tkey(n) !== tkey(def)).map(n => [n, n + ' ' + x.nivel(n)])), 'Los px de Reputación van aparte de los de la estación.');
};
export const filaRep = (x, n, px) => ({ r: n, px: px < 0 ? -Math.min(-px, x.xp(n)) : px, cat: 'Reputaciones', et: 'Reputación' });
export const unNivel = (x, n) => abCost(x.nivel(n) + 1) - x.xp(n);                        // lo que falta para el nivel siguiente
export const unMenos = (x, n) => -Math.min(x.xp(n), x.nivel(n) * 5);                      // un nivel entero menos
export const filaInf = n => ({ r: 'Informidad', px: n, et: 'Informidad' });

/* ---- los oficios: las Manufacturas, Profesiones y artes del personaje */
export const oficios = x => (x.base.hab || []).filter(y => /^(Manufacturas|Profesiones)$/.test(y.cat) || (y.cat !== 'Reputaciones' && (claveOficio(y.n) || /^(m[uú]sica|prestidigit)/i.test(y.n)))).map(y => y.n);
export const tieneOficio = x => oficios(x).length > 0;
export const oficioCampo = (x, l) => { const L = oficios(x); return op('hab', l || 'Habilidad', (L.length ? [] : [['', 'No tiene ninguna Manufactura ni Profesión']]).concat(L.map(n => [n, n + ' ' + x.hab(n)])), null, { re: true, req: true }); };
export const deVoz = (n, x) => /^m[uú]sica/i.test(n) || catOficio(n) === 'Profesiones' || (x.base.hab || []).some(y => y.n === n && y.cat === 'Profesiones');
export const carDe = (x, def) => s(x, 'car') || def;
export const carCampo = (x, L, def) => op('car', 'Característica', L.map(c => [c, c + ' ' + sg(x.car(c))]).map(([c, t]) => [c === def ? '' : c, t]), null);

/* ---- la Investigación Ininterrumpida («Casas de Hermes: Castas», pág. 21): +1 al Total de Laboratorio con 5 estaciones seguidas en lo mismo, +2 con 15… */
const proyectoDe = e => (e.lab && e.lab.proyecto) || (e.obj && e.obj.proyecto) || (e.reg && e.reg.proyecto) || '';
/* las estaciones seguidas dedicadas al proyecto justo antes de esa, y el bono que dan */
export function ininterrumpida(pjId, anio, est, proyecto) {
  if (!proyecto || !reglaOf('hc-ininterrumpida')) return 0;
  const ya = new Set(entriesOf(pjId).filter(e => proyectoDe(e) === proyecto).map(e => skey(e.anio, e.est)));
  let n = 0;
  for (let p = sprev(Number(anio), Number(est)); ya.has(skey(...p)); p = sprev(...p)) n++;
  return abLvl(n);
}
