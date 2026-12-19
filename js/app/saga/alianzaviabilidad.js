/* El contador de Puntos de Construcción sin repartir y el chequeador de viabilidad de una alianza: ¿se sostiene con lo que ingresa?,
   ¿tiene grogs para los magi, sirvientes y transportistas?, ¿hay habitantes? Usa las mismas cuentas que las hojas de Habitantes y
   Finanzas (alianzahojas.js) sobre la ficha que se le da, sea la guardada o una copia de trabajo. */
import { h } from '../base.js';
import { numv } from './rules.js';
import { calcFin, calcHab, normalizaHojas } from './alianzahojas.js';
import { nivelDe, PAQUETES, revisa } from './alianza.js';
import { PC_CATS, pcFila } from './pcedit.js';

const lib = n => (Math.round(n * 10) / 10).toLocaleString('es-ES') + ' libras';
const pl = (n, a, b) => n + ' ' + (n === 1 ? a : b);

/* which rows of the distribution are only a plan: the rows the resources' template puts («Summa de un Arte, nivel 15…», «Fuentes de
   vis: 4 peones al año», «200 niveles de efectos…») until they are made real (linked to a book, a text or an item, or rewritten to say
   what it is), and any row of books or lab texts with no book or text. A plan is not spent: it counts apart, «sin concretar».
   ficha._filas, when given (another covenant: its rows are in its resources), says it already: [{ cat, pts, plan }]. The counter counts
   every row, a plan too (the master asked for it): esPlan only marks them «sin concretar» in the resources' view */
const LIGABLES = ['Biblioteca', 'Textos de laboratorio'];
let DE_PLANTILLA = null;
const dePlantilla = t => { if (!DE_PLANTILLA) DE_PLANTILLA = new Set(Object.values(PAQUETES).flatMap(p => p.pc.map(r => String(r[1]).trim()))); return DE_PLANTILLA.has(String(t || '').trim()); };
const esPlan = (r, hecha) => !hecha && (LIGABLES.includes(String(r[0] || '').trim()) || dePlantilla(r[1]));
function filasDe(f) {
  if (Array.isArray(f._filas)) return f._filas;
  // (a row paid from a fund, like Recursos Secretos or Volumen Excepcional, does not cost the covenant's points: it is not in the total, so not in its category either)
  return (f.pc || []).map(r => { const x = pcFila(r); return { cat: String(r[0] || '').trim() || 'Otros', pts: x.fondo ? 0 : x.pts, plan: false }; });
}

/* { pc: { tot, plan, pres, quedan }, items: [{ n: 'error'|'aviso'|'ok', t }] } */
function viabilidad(ficha) {
  // (a sheet that is already a copy of its own, ficha._copia, is not copied again: it is normalised in place)
  const f = normalizaHojas(ficha && ficha._copia ? ficha : JSON.parse(JSON.stringify(ficha))), items = [], add = (n, tit, t) => items.push({ n: n, tit: tit, t: t });

  const nv = nivelDe(f), pres0 = numv(f.presupuesto), pres = pres0 > 0 ? pres0 : nv.elegido && isFinite(nv.n[1]) ? nv.n[1] : 0, filas = filasDe(f), plan = filas.filter(x => x.plan).reduce((t, x) => t + x.pts, 0), hechos = nv.tot - plan, quedan = pres > 0 ? pres - hechos : null;
  // every category of the book, with what is really spent in each (the template's rows are a suggestion, not a target to fill)
  const cats = PC_CATS.map(c => ({ cat: c, hecho: 0 }));
  filas.forEach(x => { if (x.plan) return; let c = cats.find(y => y.cat === x.cat); if (!c) cats.push(c = { cat: x.cat, hecho: 0 }); c.hecho += x.pts; });
  const pc = { tot: hechos, plan: plan, cats: cats, pres: pres > 0 ? pres : null, defecto: !(pres0 > 0) && pres > 0, quedan: quedan, nivel: nv.n ? nv.n[0] : '' };
  // each check: n (error | aviso | ok), a short title and one line that says what to do
  const r = revisa(f);
  r.errores.forEach(t => add('error', 'Contra las reglas', t));
  // (what the counter already shows, the points not distributed, is not repeated)
  r.avisos.filter(t => !/sin repartir/.test(t)).forEach(t => add('aviso', 'Por hacer', t));
  const hc = calcHab(f), personas = f.hab.personas.length;
  if (!personas) add('aviso', 'Sin habitantes', 'Añádelos en la hoja de Habitantes para calcular los gastos y saber si hay quien sirva a los magi.');
  else {
    const magi = hc.por.consejo.n, grogs = hc.por.turba.n;
    if (!magi) add('aviso', 'Consejo vacío', 'Añade los magi de la alianza al Consejo, en la hoja de Habitantes.');
    if (hc.grogReq > grogs) add('error', 'Faltan ' + pl(hc.grogReq - grogs, 'grog', 'grogs'), 'Hace falta uno por magus en la turba: hay ' + grogs + ' para ' + pl(magi, 'magus', 'magi') + '.');
    if (hc.sirvReq > hc.por.sirvientes.n) add('error', 'Faltan ' + pl(hc.sirvReq - hc.por.sirvientes.n, 'sirviente', 'sirvientes'), 'Hay ' + hc.por.sirvientes.n + ' y hacen falta ' + hc.sirvReq + '.');
    if (hc.transReq > hc.por.transportistas.n) add('error', 'Faltan ' + pl(hc.transReq - hc.por.transportistas.n, 'transportista', 'transportistas'), 'Para traer los suministros: hay ' + hc.por.transportistas.n + ' y hacen falta ' + hc.transReq + '.');
    const fin = calcFin(f, hc, f.vt);
    if (!f.fin.fuentes.length && fin.total > 0) add('error', 'Sin ingresos', 'Gasta ' + lib(fin.total) + ' al año y no tiene ninguna fuente de ingresos: añádelas en Finanzas.');
    else if (fin.balance < 0) add('error', 'No se sostiene', 'Ingresa ' + lib(fin.ingresos) + ' y gasta ' + lib(fin.total) + ' al año: le faltan ' + lib(-fin.balance) + '.');
    else if (fin.total > 0 && fin.balance < fin.total * 0.1) add('aviso', 'Se sostiene por poco', 'Ingresa ' + lib(fin.ingresos) + ', gasta ' + lib(fin.total) + ' y le sobran ' + lib(fin.balance) + '.');
    else if (fin.total > 0) add('ok', 'Se sostiene', 'Ingresa ' + lib(fin.ingresos) + ', gasta ' + lib(fin.total) + ' y le sobran ' + lib(fin.balance) + ' al año.');
    if (hc.grogReq <= grogs && hc.sirvReq <= hc.por.sirvientes.n && hc.transReq <= hc.por.transportistas.n && magi) add('ok', 'Personal suficiente', 'Grogs, sirvientes y transportistas para ' + pl(magi, 'magus', 'magi') + ' y ' + hc.ph + ' puntos de habitantes.');
  }
  // errors first, then what is left to do, then what is right
  const ORD = { error: 0, aviso: 1, ok: 2 };
  items.sort((a, b) => ORD[a.n] - ORD[b.n]);
  return { pc: pc, items: items };
}

/* the live panel: reads the sheet with get() each time pinta() is called.
   Top: the Build Points as a bar (distributed, not yet real, free) with the numbers; under it, each category; then the checks */
function panelViabilidad(get) {
  const box = h('div', { class: 'cov-viab', 'aria-live': 'polite' });
  const barra = (hecho, plan, total, cls) => {
    const t = Math.max(total, hecho + plan, 1), pct = x => Math.max(0, Math.min(100, x / t * 100)) + '%';
    return h('div', { class: 'cv-bar' + (cls ? ' ' + cls : ''), role: 'img', 'aria-label': hecho + ' repartidos' + (plan ? ', ' + plan + ' sin concretar' : '') + ' de ' + total },
      [h('span', { class: 'cv-bar-h', style: 'width:' + pct(hecho) }), h('span', { class: 'cv-bar-p', style: 'width:' + pct(plan) })]);
  };
  function pinta() {
    let v;
    try { v = viabilidad(get()); } catch (e) { box.replaceChildren(h('p', { class: 'fh', text: 'No se ha podido revisar la alianza todavía.' })); return; }
    const { pc } = v, pres = pc.pres || 0;
    const estado = !pres ? ['', 'Sin presupuesto: indica cuántos tiene la alianza'] : pc.quedan < 0 ? ['bad', 'Te pasas en ' + -pc.quedan]
      : pc.quedan === 0 ? ['ok', 'Todos repartidos'] : ['pend', pc.quedan + ' por repartir'];
    const cab = h('div', { class: 'cv-head' }, [
      h('div', { class: 'cv-tit' }, [h('span', { class: 'fl', text: 'Puntos de Construcción' }), pc.nivel ? h('span', { class: 'cv-niv', text: 'Nivel de poder ' + pc.nivel.toLowerCase() }) : null]),
      h('div', { class: 'cv-num' }, [h('b', { text: String(pc.tot) }), h('span', { text: pres ? ' de ' + pres + (pc.defecto ? ' (máximo del nivel)' : '') + ' repartidos' : ' repartidos' })]),
      barra(pc.tot, 0, pres, estado[0]),
      h('div', { class: 'cv-est ' + estado[0], text: estado[1] })]);
    const cats = pc.cats.length ? h('div', { class: 'cv-cats' }, pc.cats.map(c => h('div', { class: 'cv-cat' }, [
      h('span', { class: 'cv-cat-n', text: c.cat }), barra(c.hecho, 0, Math.max(pres, pc.tot)), h('span', { class: 'cv-cat-v' + (c.hecho ? '' : ' cero'), text: String(c.hecho) })]))) : null;
    const ICO = { error: '✖', aviso: '!', ok: '✔' };
    const lista = v.items.length ? h('ul', { class: 'cv-checks' }, v.items.map(i => h('li', { class: 'cv-' + i.n }, [
      h('span', { class: 'cv-ico', 'aria-hidden': 'true', text: ICO[i.n] }), h('div', null, [h('b', { text: i.tit }), h('p', { text: i.t })])]))) : null;
    box.replaceChildren(cab, cats, lista);
  }
  pinta();
  return { el: box, pinta: pinta, datos: () => viabilidad(get()) };
}

export { esPlan, panelViabilidad, viabilidad };
