/* El contador de Puntos de Construcción sin repartir y el chequeador de viabilidad de una alianza: ¿se sostiene con lo que ingresa?,
   ¿tiene grogs para los magi, sirvientes y transportistas?, ¿hay habitantes? Usa las mismas cuentas que las hojas de Habitantes y
   Finanzas (alianzahojas.js) sobre la ficha que se le da, sea la guardada o una copia de trabajo. */
import { h } from '../base.js';
import { numv } from './rules.js';
import { calcFin, calcHab, normalizaHojas } from './alianzahojas.js';
import { nivelDe, revisa } from './alianza.js';

const lib = n => (Math.round(n * 10) / 10).toLocaleString('es-ES') + ' libras';
const pl = (n, a, b) => n + ' ' + (n === 1 ? a : b);

/* { pc: { tot, pres, quedan }, items: [{ n: 'error'|'aviso'|'ok', t }] } */
function viabilidad(ficha) {
  const f = normalizaHojas(JSON.parse(JSON.stringify(ficha))), items = [], add = (n, t) => items.push({ n: n, t: t });
  const nv = nivelDe(f), pres0 = numv(f.presupuesto), pres = pres0 > 0 ? pres0 : nv.elegido && isFinite(nv.n[1]) ? nv.n[1] : 0, quedan = pres > 0 ? pres - nv.tot : null;
  const pc = { tot: nv.tot, pres: pres > 0 ? pres : null, defecto: !(pres0 > 0) && pres > 0, quedan: quedan, nivel: nv.n ? nv.n[0] : '' };
  const r = revisa(f);
  r.errores.forEach(t => add('error', t));
  r.avisos.forEach(t => add('aviso', t));
  const hc = calcHab(f), personas = f.hab.personas.length;
  if (!personas) add('aviso', 'Todavía no hay habitantes: sin ellos no se pueden calcular los gastos ni saber si hay quien sirva a los magi.');
  else {
    const magi = hc.por.consejo.n, grogs = hc.por.turba.n;
    if (!magi) add('aviso', 'El Consejo no tiene ningún magus.');
    if (hc.grogReq > grogs) add('error', 'Faltan ' + pl(hc.grogReq - grogs, 'grog', 'grogs') + ': hace falta uno por magus en la turba (hay ' + grogs + ' para ' + pl(magi, 'magus', 'magi') + ').');
    if (hc.sirvReq > hc.por.sirvientes.n) add('error', 'Faltan ' + pl(hc.sirvReq - hc.por.sirvientes.n, 'sirviente', 'sirvientes') + ' (hay ' + hc.por.sirvientes.n + ' y hacen falta ' + hc.sirvReq + ').');
    if (hc.transReq > hc.por.transportistas.n) add('error', 'Faltan ' + pl(hc.transReq - hc.por.transportistas.n, 'transportista', 'transportistas') + ' para traer los suministros (hay ' + hc.por.transportistas.n + ' y hacen falta ' + hc.transReq + ').');
    const fin = calcFin(f, hc, f.vt);
    if (!f.fin.fuentes.length && fin.total > 0) add('error', 'No tiene ninguna fuente de ingresos y gasta ' + lib(fin.total) + ' al año.');
    else if (fin.balance < 0) add('error', 'No se sostiene: ingresa ' + lib(fin.ingresos) + ' y gasta ' + lib(fin.total) + ' al año (le faltan ' + lib(-fin.balance) + ').');
    else if (fin.total > 0 && fin.balance < fin.total * 0.1) add('aviso', 'Se sostiene por poco: ingresa ' + lib(fin.ingresos) + ', gasta ' + lib(fin.total) + ' y le sobran ' + lib(fin.balance) + '.');
    else if (fin.total > 0) add('ok', 'Se sostiene: ingresa ' + lib(fin.ingresos) + ', gasta ' + lib(fin.total) + ' y le sobran ' + lib(fin.balance) + ' al año.');
    if (hc.grogReq <= grogs && hc.sirvReq <= hc.por.sirvientes.n && hc.transReq <= hc.por.transportistas.n && magi) add('ok', 'Hay grogs, sirvientes y transportistas de sobra para ' + pl(magi, 'magus', 'magi') + ' y ' + hc.ph + ' puntos de habitantes.');
  }
  return { pc: pc, items: items };
}

/* el panel vivo: lee la ficha con get() cada vez que se llama a pinta() */
function panelViabilidad(get) {
  const box = h('div', { class: 'cov-viab', 'aria-live': 'polite' });
  function pinta() {
    let v;
    try { v = viabilidad(get()); } catch (e) { box.replaceChildren(h('p', { class: 'fh', text: 'No se ha podido revisar la alianza todavía.' })); return; }
    const { pc } = v, cls = pc.quedan == null ? '' : pc.quedan < 0 ? 'bad' : pc.quedan === 0 ? 'ok' : 'pend';
    const txt = pc.quedan == null ? pc.tot + ' repartidos · sin presupuesto indicado' : pc.quedan < 0 ? 'Te pasas en ' + -pc.quedan : pc.quedan === 0 ? 'Todos repartidos' : 'Sin repartir: ' + pc.quedan;
    box.replaceChildren(
      h('div', { class: 'cov-viab-pc ' + cls }, [h('b', { text: 'Puntos de Construcción' }), h('span', { text: pc.tot + (pc.pres ? ' de ' + pc.pres + (pc.defecto ? ' (máximo del nivel)' : '') : '') + ' · ' + txt }), pc.nivel ? h('small', { text: 'Nivel de poder: ' + pc.nivel }) : null]),
      v.items.length ? h('ul', { class: 'cov-viab-l' }, v.items.map(i => h('li', { class: i.n, text: (i.n === 'error' ? '✖ ' : i.n === 'aviso' ? '⚠ ' : '✔ ') + i.t }))) : null);
  }
  pinta();
  return { el: box, pinta: pinta };
}

export { panelViabilidad, viabilidad };
