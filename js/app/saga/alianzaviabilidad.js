/* El contador de Puntos de Construcción sin repartir y el chequeador de viabilidad de una alianza: ¿se sostiene con lo que ingresa?,
   ¿tiene grogs para los magi, sirvientes y transportistas?, ¿hay habitantes? Usa las mismas cuentas que las hojas de Habitantes y
   Finanzas (alianzahojas.js) sobre la ficha que se le da, sea la guardada o una copia de trabajo. */
import { h } from '../base.js';
import { numv } from './rules.js';
import { calcFin, calcHab, normalizaHojas } from './alianzahojas.js';
import { nivelDe, PAQUETES, revisa } from './alianza.js';
import { pcFila } from './pcedit.js';

const lib = n => (Math.round(n * 10) / 10).toLocaleString('es-ES') + ' libras';
const pl = (n, a, b) => n + ' ' + (n === 1 ? a : b);

/* which rows of the distribution are only a plan: the rows the resources' template puts («Summa de un Arte, nivel 15…», «Fuentes de
   vis: 4 peones al año», «200 niveles de efectos…») until they are made real (linked to a book, a text or an item, or rewritten to say
   what it is), and any row of books or lab texts with no book or text. A plan is not spent: it counts apart, «sin concretar».
   ficha._filas, when given (another covenant: its rows are in its resources), says it already: [{ cat, pts, plan }] */
const LIGABLES = ['Biblioteca', 'Textos de laboratorio'];
let DE_PLANTILLA = null;
const dePlantilla = t => { if (!DE_PLANTILLA) DE_PLANTILLA = new Set(Object.values(PAQUETES).flatMap(p => p.pc.map(r => String(r[1]).trim()))); return DE_PLANTILLA.has(String(t || '').trim()); };
const esPlan = (r, hecha) => !hecha && (LIGABLES.includes(String(r[0] || '').trim()) || dePlantilla(r[1]));
function filasDe(f) {
  if (Array.isArray(f._filas)) return f._filas;
  return (f.pc || []).map(r => ({ cat: String(r[0] || '').trim() || 'Otros', pts: pcFila(r).pts, plan: esPlan(r, !!String(r[3] || '').trim()) }));
}

/* { pc: { tot, plan, pres, quedan }, items: [{ n: 'error'|'aviso'|'ok', t }] } */
function viabilidad(ficha) {
  const f = normalizaHojas(JSON.parse(JSON.stringify(ficha))), items = [], add = (n, t) => items.push({ n: n, t: t });
  const nv = nivelDe(f), pres0 = numv(f.presupuesto), pres = pres0 > 0 ? pres0 : nv.elegido && isFinite(nv.n[1]) ? nv.n[1] : 0, filas = filasDe(f), plan = filas.filter(x => x.plan).reduce((t, x) => t + x.pts, 0), hechos = nv.tot - plan, quedan = pres > 0 ? pres - hechos : null;
  const cats = [];
  filas.forEach(x => { let c = cats.find(y => y.cat === x.cat); if (!c) cats.push(c = { cat: x.cat, hecho: 0, plan: 0 }); c[x.plan ? 'plan' : 'hecho'] += x.pts; });
  const pc = { tot: hechos, plan: plan, cats: cats, pres: pres > 0 ? pres : null, defecto: !(pres0 > 0) && pres > 0, quedan: quedan, nivel: nv.n ? nv.n[0] : '' };
  const r = revisa(f);
  r.errores.forEach(t => add('error', t));
  r.avisos.forEach(t => add('aviso', t));
  if (plan > 0) add('aviso', plan + ' Puntos de Construcción están en filas sin concretar (las de la plantilla de recursos, o libros y textos que todavía no existen): genera la biblioteca al azar («Poder y recursos»), enlaza cada fila a su libro, texto u objeto, o reescríbela diciendo qué es (qué fuente de vis, qué especialista…).');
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
    const txt = (pc.quedan == null ? 'sin presupuesto indicado' : pc.quedan < 0 ? 'te pasas en ' + -pc.quedan : pc.quedan === 0 ? 'todos repartidos' : 'sin repartir: ' + pc.quedan)
      + (pc.plan > 0 ? ' (' + pc.plan + ' sin concretar)' : '');
    box.replaceChildren(
      h('div', { class: 'cov-viab-pc ' + cls }, [h('b', { text: 'Puntos de Construcción' }), h('span', { text: 'Repartidos ' + pc.tot + (pc.pres ? ' de ' + pc.pres + (pc.defecto ? ' (máximo del nivel)' : '') : '') + ' · ' + txt }), pc.nivel ? h('small', { text: 'Nivel de poder: ' + pc.nivel }) : null]),
      // by category: what is distributed and what is still a plan
      pc.cats.length ? h('ul', { class: 'cov-viab-cats' }, pc.cats.map(c => h('li', { class: c.plan ? 'pend' : '' }, [h('b', { text: c.cat + ' ' }), h('span', { text: c.hecho + (c.plan ? ' · ' + c.plan + ' sin concretar' : '') })]))) : null,
      v.items.length ? h('ul', { class: 'cov-viab-l' }, v.items.map(i => h('li', { class: i.n, text: (i.n === 'error' ? '✖ ' : i.n === 'aviso' ? '⚠ ' : '✔ ') + i.t }))) : null);
  }
  pinta();
  return { el: box, pinta: pinta };
}

export { esPlan, panelViabilidad, viabilidad };
