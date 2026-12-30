/* Piezas comunes de las tiradas sobrenaturales de la ficha (maleficia.js, milagros.js, magiapropia.js): una casilla numérica, un desplegable, las fichas de elegir, las cifras del total y el bloque «Más opciones»,
   para que la ficha enseñe solo lo necesario (qué lanzas y el botón) y lo demás quede plegado. */
import { h, load, store } from '../base.js';
import { vmOn } from './vistamovil.js';

const caja = (label, el) => h('label', { class: 'sob-f' }, [h('span', { text: label }), el]);

export function num(label, val, on, min) {
  const i = h('input', { type: 'number', inputmode: 'numeric', value: String(val), 'aria-label': label });
  if (min != null) i.min = String(min);
  i.addEventListener('input', () => on(Number(i.value) || 0));
  return caja(label, i);
}

/* lista: [[valor, texto]]; get/set: el estado */
export function sel(label, lista, get, set) {
  const s = h('select', { 'aria-label': label }, lista.map(o => h('option', { value: String(o[0]), text: o[1] })));
  s.value = String(get());
  s.addEventListener('change', () => { const o = lista.find(x => String(x[0]) === s.value); set(o ? o[0] : s.value); });
  return caja(label, s);
}

export function chk(label, get, set) {
  const c = h('input', { type: 'checkbox', checked: get() ? true : null });
  c.addEventListener('change', () => set(c.checked));
  return h('label', { class: 'sob-c' }, [c, ' ' + label]);
}

/* elegir una entre pocas, en fichas pequeñas (por dentro, botones de radio). op: [[valor, texto, detalle]]; con runa: su signo delante; con ayuda: lo que sale al pasar el ratón */
let nf = 0;
export function fichas(label, op, valor, on) {
  const id = 'mp-' + (++nf);
  return h('div', { class: 'mp-g', role: 'radiogroup', 'aria-labelledby': id }, [h('span', { class: 'mp-l', id, text: label }),
    h('div', { class: 'mp-fs' }, op.map(o => h('label', { class: 'mp-f' + (o.runa ? ' mp-runa' : ''), title: o.ayuda || null }, [h('input', { type: 'radio', name: id, value: String(o[0]), checked: String(o[0]) === String(valor) ? true : null, onchange: () => on(o[0]) }),
      o.runa ? h('i', { 'aria-hidden': 'true', text: o.runa }) : null, h('span', { text: o[1] }), o[2] != null && o[2] !== '' ? h('small', { text: String(o[2]) }) : null])))]);
}
/* las tres cifras de una tirada: el total sin el dado, el factor (o el nivel) y lo que hay que sacar */
export const cifras = (total, fd, falta, rotulo) => h('p', { class: 'mp-num' }, [h('span', null, ['Total ', h('b', { text: String(total).replace('-', '−') })]), fd == null ? null : h('span', null, [(rotulo || 'Factor') + ' ', h('b', { text: String(fd) })]),
  falta == null ? null : h('span', { class: falta > 10 ? 'mp-lejos' : '' }, falta <= 0 ? 'Sale, salvo pifia' : ['Un ', h('b', { text: String(falta) }), ' en el dado'])].filter(Boolean));

/* lo que no hace falta casi nunca, plegado */
export const mas = (titulo, hijos) => h('details', { class: 'sob-mas' }, [h('summary', { text: titulo }), h('div', { class: 'sob-campos' }, hijos)]);
export const fila = hijos => h('div', { class: 'sob-fila' }, hijos);

/* una sección de la ficha que se pliega: junto a su título, un botón con una flecha «^» (que gira al plegar) deja solo el nombre o enseña todo. Se queda como
   se dejó, en este aparato, por personaje y sección (clave = 'maleficia', 'artes'…); por defecto desplegada.
   sel: el título, si no es el de una sección (.sh-h); siempre: también en la vista móvil, y se pliega igual al pulsar el título */
export function plegable(sec, id, clave, sel, siempre) {
  const tit = sec.querySelector(sel || '.sh-h');
  if (!tit || (vmOn() && !siempre)) return sec;   // (la vista móvil pliega por el título: vistamovil.js)
  const k = 'ficha:plegada:' + (id || '-') + ':' + clave, nombre = tit.textContent;
  const b = h('button', { type: 'button', class: 'sh-plg', html: '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d="M2 8.2 6 4l4 4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' });
  const pon = plegada => {
    sec.classList.toggle('sh-plegada', plegada);
    b.setAttribute('aria-expanded', String(!plegada));
    b.setAttribute('aria-label', (plegada ? 'Mostrar ' : 'Ocultar ') + nombre);
    b.title = plegada ? 'Mostrar' : 'Ocultar';
  };
  const cambia = () => { const p = !sec.classList.contains('sh-plegada'); store(k, p ? '1' : null); pon(p); };
  b.addEventListener('click', cambia);
  if (siempre) { tit.classList.add('sh-pulsa'); tit.addEventListener('click', cambia); }
  const caja = h('div', { class: 'sh-tit' });
  tit.replaceWith(caja);
  caja.append(tit, b);
  pon(load(k) === '1');
  return sec;
}
