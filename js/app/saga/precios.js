/* La «Lista de precios» de «Alianzas» (sección 5, pág. 95): el precio de un artículo de los gastos varios, con los multiplicadores
   de calidad y de tamaño y la cantidad; en los edificios, lo que se tarda en construirlos (un año por planta; la mitad pagando un
   50 % más, pág. 96). Lo que sale se puede apuntar como gasto en la tesorería. La abren las hojas de Finanzas y Tesorería. */
import { h } from '../base.js';
import { field, inp, openModal, sel, toast } from './core.js';
import { canWrite, curSeason, numv } from './rules.js';
import { CONSTRUCCION_TXT, MULT_PRECIO, MULT_TXT, PRECIOS, PRECIOS_INTRO } from './finanzaslibro.js';

// two that the text gives without putting them in the list: buildings for the inhabitants and fitting out a laboratory
const EXTRA = {
  edificios: [['Un edificio para los habitantes de la alianza (por cada punto de habitantes que alberga, pág. 96)', 1, 'puntos']],
  hermeticos: [['Equipar o mejorar un laboratorio (1 libra por cada 2 puntos de laboratorio, pág. 94)', 0.5, 'puntos']]
};
const fmt = x => (Math.round(x * 100) / 100).toLocaleString('es-ES', { maximumFractionDigits: 2 });

function openPrecios() {
  const st = { cat: PRECIOS[0].k, i: 0, cal: 1, tam: 1, n: 1, plantas: 1, prisa: false };
  const cats = () => PRECIOS.map(c => Object.assign({}, c, { items: c.items.concat(EXTRA[c.k] || []) }));
  const box = h('div'), res = h('div');
  const draw = () => {
    const C = cats(), c = C.find(x => x.k === st.cat) || C[0], it = c.items[st.i] || c.items[0];
    const porPuntos = it[2] === 'puntos';
    const edificio = c.k === 'edificios';
    box.replaceChildren(
      h('div', { class: 'fld-row tri' }, [
        field('Categoría', sel(C.map(x => [x.k, x.n]), st.cat, v => { st.cat = v; st.i = 0; st.cal = 1; st.tam = 1; draw(); }, {})),
        field('Artículo', sel(c.items.map((x, i) => [String(i), x[0] + ' · ' + fmt(x[1]) + (x[2] === 'puntos' ? ' por punto' : x[1] === 1 ? ' libra' : ' libras')]), String(st.i), v => { st.i = Number(v); if ((c.items[st.i] || [])[2] === 'puntos') { st.cal = 1; st.tam = 1; } draw(); }, {}), null, 'w2')]),
      h('div', { class: 'fld-row tri' }, [
        porPuntos ? null : field('Calidad', sel(MULT_PRECIO.map(m => [String(m[2]), m[0] + ' ×' + fmt(m[2])]), String(st.cal), v => { st.cal = Number(v); draw(); }, {})),
        porPuntos ? null : field('Tamaño', sel(MULT_PRECIO.map(m => [String(m[2]), m[1] + ' ×' + fmt(m[2])]), String(st.tam), v => { st.tam = Number(v); draw(); }, {})),
        field(porPuntos ? 'Puntos' : 'Cantidad', inp(st.n, v => { st.n = v; drawRes(); }, { type: 'number', min: '0', step: 'any', inputmode: 'decimal' }))]),
      edificio ? h('div', { class: 'fld-row tri' }, [
        field('Plantas (o cada tres metros de altura)', inp(st.plantas, v => { st.plantas = v; drawRes(); }, { type: 'number', min: '1', step: '1', inputmode: 'numeric' })),
        h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: st.prisa ? true : null, onchange: ev => { st.prisa = ev.target.checked; drawRes(); } }), h('span', { text: 'Pagar un 50 % más para construirlo en la mitad de tiempo' })])]) : null,
      c.nota ? h('p', { class: 'fh', text: c.nota }) : null, res);
    drawRes();
  };
  const calcula = () => {
    const C = cats(), c = C.find(x => x.k === st.cat) || C[0], it = c.items[st.i] || c.items[0];
    const n = Math.max(0, numv(st.n));
    let lb = it[1] * st.cal * st.tam * n;
    const edificio = c.k === 'edificios';
    if (edificio && st.prisa) lb *= 1.5;
    const anios = edificio ? Math.max(1, numv(st.plantas) || 1) / (st.prisa ? 2 : 1) : null;
    const q = [MULT_PRECIO.find(m => m[2] === st.cal), MULT_PRECIO.find(m => m[2] === st.tam)];
    const concepto = (n !== 1 && it[2] !== 'puntos' ? fmt(n) + ' × ' : '') + it[0].replace(/ \(.*\)$/, '') + (it[2] === 'puntos' ? ' (' + fmt(n) + ' puntos)' : '') + (st.cal !== 1 ? ', ' + q[0][0] : '') + (st.tam !== 1 ? ', ' + q[1][1] : '');
    return { lb: Math.round(lb * 100) / 100, anios: anios, concepto: concepto, it: it };
  };
  const drawRes = () => {
    const r = calcula();
    res.replaceChildren(h('p', { class: 'note' }, [h('b', { text: 'Precio: ' + fmt(r.lb) + (r.lb === 1 ? ' libra' : ' libras') }),
      document.createTextNode(' (' + fmt(r.it[1]) + ' × calidad ' + fmt(st.cal) + ' × tamaño ' + fmt(st.tam) + ' × ' + fmt(Math.max(0, numv(st.n))) + (st.cat === 'edificios' && st.prisa ? ' × 1,5' : '') + ')'
        + (r.anios != null ? '. Se tarda ' + fmt(r.anios) + (r.anios === 1 ? ' año' : ' años') + ' en construirlo.' : '.'))]));
  };
  draw();
  const body = [h('p', { class: 'fh', text: PRECIOS_INTRO }), box,
    h('details', {}, [h('summary', { text: 'Multiplicadores a la Calidad y al Tamaño' }), h('p', { class: 'fh', text: MULT_TXT })]),
    h('details', {}, [h('summary', { text: 'Construcción de laboratorios y propiedades («Alianzas», págs. 94 y 96)' })].concat(CONSTRUCCION_TXT.map(t => h('p', { class: 'fh', text: t }))))];
  const acts = [];
  if (canWrite()) acts.push(h('button', { type: 'button', class: 'btn', onclick: async () => {
    const r = calcula();
    if (!(r.lb > 0)) { toast('Ese artículo no cuesta nada.'); return; }
    const [ca, ce] = curSeason();
    close();
    (await import('./seasons.js')).openTesEditor(null, ca, ce, { concepto: r.concepto, libras: -r.lb });
  } }, 'Apuntarlo en la tesorería'));
  acts.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar'));
  const close = openModal('Lista de precios («Alianzas», pág. 95)', body, acts);
}
export { openPrecios };
