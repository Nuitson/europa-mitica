/* Los gráficos de la alianza (los del editor, en «Sobrenatural» y «Tesorería», y los de la ficha): reciben la ficha y devuelven los nodos.
   - nodosVis(g, propia): el vis que dan las fuentes al año, el que se gasta (la media de los movimientos del libro de vis de la alianza de la saga y los
     hechizos permanentes), el balance y la reserva, por Arte y en cinco años.
   - nodosDinero(g): los ingresos y gastos al año, el balance y la tesorería, y la reserva en cinco años. */
import { ARTS, artVar, h, R } from '../base.js';
import { S } from './state.js';
import { curSeason, numv, reservaVis, visAnual } from './rules.js';
import { calcFin, calcHab, movimientos, reservaPorArte } from './alianzahojas.js';
import { visPermanentes } from './aegis.js';

const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
// the stock of each Art with its symbol (Techniques and Forms, as in «Ars Magica»): the colour of the Art and how many pawns
const stockArtes = (v, o) => reservaPorArte(v, Object.assign({ simbolo: true }, o));
// the share of each Art in a pie (the colour of the Art)
const tarta = (v, cap) => R.pie({ items: ARTS.map(a => ({ n: a, v: numv(v[a]), c: artVar(a) })), unit: 'peones', cap: cap });

function nodosVis(g, propia) {
  try {
    const fin = g.fin || {}, fuentes = fin.visf || [], pe = x => plural(Math.round(x), 'peón', 'peones'), [ca] = curSeason();
    const reserva = {}, anual = {};
    ARTS.forEach(a => { reserva[a] = 0; anual[a] = 0; });
    if (propia) { const V = reservaVis(); ARTS.forEach(a => { reserva[a] = numv(V.arte[a]); }); } else ARTS.forEach(a => { reserva[a] = numv((g.visres || {})[a]); });
    fuentes.forEach(x => { if (ARTS.includes(x.arte)) anual[x.arte] += visAnual(x, fin); });
    const ing = fuentes.reduce((t, x) => t + visAnual(x, fin), 0), res = ARTS.reduce((t, a) => t + reserva[a], 0);
    let gas = 0;
    if (propia) {
      const porAnio = {};
      Object.values(S.vis || {}).forEach(v => ARTS.forEach(a => { const n = numv(v.v && v.v[a]); if (n < 0) porAnio[v.anio] = (porAnio[v.anio] || 0) - n; }));
      const anios = Object.keys(porAnio);
      gas = anios.length ? Math.round(anios.reduce((t, k) => t + porAnio[k], 0) / anios.length * 10) / 10 : 0;
    }
    // (the permanent spells, the Aegis first, cost their pawns every year: a pawn for each magnitude)
    const perm = visPermanentes(g);
    gas = Math.round((gas + perm) * 10) / 10;
    const bal = ing - gas, n1 = x => (Math.round(x * 10) / 10).toLocaleString('es-ES', { useGrouping: 'always' }), kids = [];
    if (!ing && !res && !gas) kids.push(h('p', { class: 'fh', text: 'Sin vis todavía: añade fuentes de vis y vis en bruto.' }));
    else {
      // the charts side by side; under them the figures and what they say; then the stock of each Art, with its total
      kids.push(h('div', { class: 'cov-graf-g' }, [
    R.chart({ kind: 'bars', x: ['Fuentes', 'Gastado', 'Balance', 'Reserva'], series: [{ n: 'Peones', v: [ing, gas, bal, res], c: ['var(--pos)', 'var(--neg)', bal < 0 ? 'var(--neg)' : 'var(--pos)', 'var(--aq)'] }], y: 'Peones', cap: 'Balance de vis', zero: true }),
    R.chart({ kind: 'line', x: [0, 1, 2, 3, 4, 5].map(i => String(ca + i)), series: [{ n: 'Reserva', color: bal < 0 ? 'var(--neg)' : 'var(--aq)', v: [0, 1, 2, 3, 4, 5].map(i => Math.max(0, Math.round(res + bal * i))) }], y: 'Peones', cap: 'Reserva en 5 años', zero: true })]));
      kids.push(R.stats({ items: [{ l: 'Fuentes', v: n1(ing), s: 'peones al año' }].concat(gas ? [{ l: 'Gastado', v: n1(gas), s: 'peones al año (media)' }] : [], [{ l: 'Balance', v: (bal > 0 ? '+' : '') + n1(bal), s: bal < 0 ? 'peones al año de déficit' : 'peones al año de superávit' }, { l: 'Reserva', v: n1(res), s: 'peones en el almacén' }]) }));
      kids.push(h('div', { class: 'cov-graf-g' }, [h('div', null, [h('h4', { text: 'Reserva' }), tarta(reserva, 'Por Arte'), stockArtes(reserva, { sinOtros: true, vacio: 'No hay vis en la reserva.' })]), h('div', null, [h('h4', { text: 'Fuentes' }), tarta(anual, 'Por Arte'), stockArtes(anual, { sinOtros: true, vacio: 'Ninguna fuente de vis da peones.', sin: 'sin fuentes', sinCol: 'Sin fuentes.' })])]));
    }
    return kids;
  } catch (e) { console.error(e); return [h('p', { class: 'fh', text: 'No se pudo calcular el vis de la alianza: ' + (e && e.message || e) })]; }
}

function nodosDinero(g) {
  let c, saldo;
  try { c = calcFin(g, calcHab(g), g.vt); } catch (e) { console.error(e); return [h('p', { class: 'fh', text: 'No se pudo calcular el dinero de la alianza: ' + (e && e.message || e) })]; }
    // (the treasury: the sheet's movements; if they cannot be read, what its history says)
    try { saldo = (movimientos(g).slice(-1)[0] || { saldo: 0 }).saldo; } catch (e) { console.error(e); saldo = ((g.tes || {}).hist || []).reduce((t, x) => t + (numv(x.libras) || 0), 0); }
    const r0 = x => Math.round(numv(x) * 100) / 100, lib = x => plural(Math.round(x), 'libra', 'libras');
    const ing = r0(c.ingresos), gas = r0(c.total), bal = r0(c.balance), res = r0(saldo), [ca] = curSeason();
    const kids = [];
    if (!ing && !gas) kids.push(h('p', { class: 'fh', text: 'Sin ingresos ni gastos todavía: añade fuentes de ingresos y habitantes.' }));
    else {
      // (income green, expenses red, the balance by its sign, the reserve blue; the two charts side by side, and under them the summary)
      const anios = [0, 1, 2, 3, 4, 5];
      kids.push(h('div', { class: 'cov-graf-g' }, [
        R.chart({ kind: 'bars', x: ['Ingresos', 'Gastos', 'Balance', 'Reserva'], series: [{ n: 'Libras', v: [ing, gas, bal, res], c: ['var(--pos)', 'var(--neg)', bal < 0 ? 'var(--neg)' : 'var(--pos)', res < 0 ? 'var(--neg)' : 'var(--aq)'] }], y: 'Libras', cap: 'Balance anual' }),
        R.chart({ kind: 'line', x: anios.map(i => String(ca + i)), series: [{ n: 'Reserva', color: bal < 0 ? 'var(--neg)' : 'var(--aq)', v: anios.map(i => Math.round(res + bal * i)) }], y: 'Libras', cap: 'Reserva en 5 años', zero: true })]));
      const n = x => Math.round(x).toLocaleString('es-ES', { useGrouping: 'always' });
      kids.push(R.stats({ items: [{ l: 'Ingresos', v: n(ing), s: 'libras al año' }, { l: 'Gastos', v: n(gas), s: 'libras al año' }, { l: 'Balance', v: (bal > 0 ? '+' : '') + n(bal), s: bal < 0 ? 'libras al año de déficit' : 'libras al año de superávit' }, { l: 'Reserva', v: n(res), s: 'libras en la tesorería' }] }));
    }
  return kids;
}

export { nodosDinero, nodosVis, stockArtes, tarta };
