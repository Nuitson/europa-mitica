/* Elegir una opción con tarjetas y su dibujo, en vez de un desplegable:
   tarjetasSel(rótulo, [{ v, n, ic, da, clic }], valor, onChange(valor), { req, nota }) da el grupo entero, con su rótulo.
   - ic: la clave del dibujo (iconos.js), o img: la dirección de una imagen; da: una línea debajo del nombre.
   - clic: la tarjeta no se elige, hace eso (abrir otra ventana).
   Por dentro son botones de radio: se mueve con las flechas y avisa con «change», como un desplegable. */
import { h } from '../base.js';
import { ICONOS } from './iconos.js';
import { SEASONS } from './state.js';
import { field, inp } from './core.js';

let n = 0;
function tarjetasSel(rotulo, ops, valor, onChange, o) {
  o = o || {};
  const id = 'tjs-' + (++n);
  const dentro = x => [x.img ? h('img', { class: 'tjs-img', src: x.img, alt: '' }) : h('span', { class: 'tjs-ic', 'aria-hidden': 'true', html: ICONOS[x.ic] || ICONOS.estrella4 }), h('span', { class: 'tjs-t' }, [h('b', { text: x.n }), x.da ? h('small', { text: x.da }) : null])];
  return h('div', { class: 'fld tjs-f', role: 'radiogroup', 'aria-labelledby': id, 'aria-required': o.req ? 'true' : null }, [
    h('span', { class: 'fl', id: id }, [rotulo, o.req ? h('abbr', { class: 'req-m', title: 'Obligatorio' }, ' *') : null]),
    h('div', { class: 'tjs' }, ops.map(x => (x.clic ? h('button', { type: 'button', class: 'tjs-o', onclick: x.clic }, dentro(x))
      : h('label', { class: 'tjs-o' + (/^m-/.test(x.ic) ? ' sin-ico' : '') }, [h('input', { type: 'radio', name: id, value: x.v, checked: String(x.v) === String(valor) ? true : null, onchange: () => onChange(x.v) })].concat(dentro(x)))))),
    o.nota ? h('span', { class: 'fh', text: o.nota }) : null]);
}
/* la estación en tarjetas y el año (d: { anio, est }), como seasonPicker (core.js) */
const IC_EST = ['flor', 'sol', 'hoja_seca', 'copo'];
function estacionTarjetas(d) {
  return h('div', { class: 'tjs-est' }, [tarjetasSel('Estación', SEASONS.map((s, i) => ({ v: i + 1, n: s, ic: IC_EST[i] })), d.est, v => { d.est = Number(v); }),
    field('Año', inp(d.anio, v => { const a = parseInt(v, 10); if (a) d.anio = a; }, { type: 'number', min: '1000', max: '1500', inputmode: 'numeric' }))]);
}

export { estacionTarjetas, tarjetasSel };
