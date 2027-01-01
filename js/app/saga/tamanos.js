/* El Tamaño de un ser, de −10 a +10, cada uno con un ejemplo y su dibujo: el desplegable de los editores (eligeTamano; el dibujo de cada opción lo
   pide iconosdesplegable.js con data-dd="tam"). Es como el Tamaño base de los laboratorios (labmenus.js), con seres en vez de salas.
   Los ejemplos son los de «Ejemplos de Tamaño» del Bestiario (EJEMPLOS_TAMANO, bestiarioregla.js). Los que esa tabla salta: −9, la rana de «Arte y
   Academia»; −7, la ardilla de Lombardía; −4, el cuervo y el búho de «La Magia»; +5, el gigante típico de «La Magia»; +8, el dragón Stellatus del
   libro básico; +9, la ballena de Provenza. −6, +6 y +10 no salen de un libro: van por la masa (cada 3 puntos, diez veces más o menos; 0, unos 70 kg). */
import { h } from '../base.js';
import { sel } from './core.js';
import { EJEMPLOS_TAMANO } from './bestiarioregla.js';
import { numv } from './rules.js';

const OTROS = { '-9': 'Rana', '-7': 'Ardilla', '-6': 'Erizo', '-4': 'Cuervo, búho', '5': 'Gigante', '6': 'Orca', '8': 'Dragón grande', '9': 'Ballena', '10': 'Ballena azul' };
const EJEMPLO = Object.assign({}, OTROS, Object.fromEntries(EJEMPLOS_TAMANO.map(([t, e]) => [String(Number(t)), e])));

const DT = n => '<svg viewBox="0 0 64 40" aria-hidden="true" focusable="false"><use href="img/iconos-ui.svg#t' + n + '" width="64" height="40"/></svg>';

const conSigno = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
/* { ico, n, sub, tag } de un Tamaño, para el desplegable. Uno de fuera de la lista (un ser muy grande o muy pequeño) lleva el dibujo del extremo */
function opcionTamano(v) {
  const n = Math.round(numv(v)), her = Math.max(1, 5 + n);
  return { ico: h('span', { class: 'dd-tam', html: DT(Math.max(-10, Math.min(10, n))) }), n: conSigno(n) + (EJEMPLO[n] ? ' · ' + EJEMPLO[n] : ''), sub: 'Heridas de ' + her + (her === 1 ? ' punto' : ' puntos'), tag: n ? '' : 'normal' };
}
/* el <select> del Tamaño: la pantalla le pasa desplegables() (desplegable.js), como a los demás */
function eligeTamano(valor, alElegir, attrs) {
  const v = Math.round(numv(valor)), L = Array.from({ length: 21 }, (_, i) => i - 10);
  if (v < -10) L.unshift(v); else if (v > 10) L.push(v);
  return sel(L.map(n => [String(n), opcionTamano(n).n]), String(v), x => alElegir(Number(x)), Object.assign({ 'data-dd': 'tam', 'aria-label': 'Tamaño' }, attrs || {}));
}

export { eligeTamano, opcionTamano };
