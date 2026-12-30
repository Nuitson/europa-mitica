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

const o = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 1.1) + '" fill="currentColor" stroke="none"/>';   // (an eye)
const DIBUJO = {
  '-10': '<path d="M15 31C6 32 3 25 8 20"/><path class="r" d="M15 31C14 18 27 12 39 17C48 19 56 25 58 29C58 31 56 31 54 31z"/><circle class="f" cx="38" cy="15" r="5.500"/><path d="M22 31v3h5M43 31v3h5"/>' + o(48, 23),
  '-9': '<path class="r" d="M14 32C11 21 19 14 32 14S53 21 50 32z"/><circle class="f" cx="22" cy="12" r="5"/><circle class="f" cx="42" cy="12" r="5"/><path d="M21 22Q32 29 43 22M14 32C6 31 6 22 13 21M50 32C58 31 58 22 51 21M8 35H22M42 35H56"/>' + o(22, 12, 1.6) + o(42, 12, 1.6),
  '-8': '<path d="M18 30C8 34 2 28 4 19Q5 13 10 13"/><path class="r" d="M18 30C16 19 26 14 38 17C46 17 55 22 62 27C61 30 56 30 50 30z"/><circle class="f" cx="43" cy="16" r="3.500"/><path d="M24 30v4h5M45 30v4h5M57 28l4 4M55 29l1 4"/>' + o(51, 22),
  '-7': '<path class="r" d="M26 34C8 36 4 20 10 10C14 2 26 4 25 12C24 17 18 16 19 21C20 26 26 25 28 29z"/><path class="r" d="M26 34C24 24 30 19 37 18C36 11 42 7 48 9C54 10 57 14 57 17C54 20 50 20 47 20C49 26 48 31 44 34z"/><path d="M42 8L41 3L46 8M46 23L53 25M26 35H50"/><circle class="f" cx="55" cy="25" r="2.500"/>' + o(49, 14),
  '-6': '<path class="r" d="M8 32L6 26L10 26L8 19L14 20L14 13L20 15L22 8L27 12L32 6L35 12L42 9L42 16L48 17C54 21 58 25 60 29C59 32 56 32 52 32z"/><path d="M44 17C41 21 41 27 44 32M18 22l3 3M26 18l3 3M34 19l2 3M24 26l3 3M33 26l3 3M18 32v3M40 32v3M50 32v3"/>' + o(51, 24),
  '-5': '<circle class="f" cx="12" cy="27" r="4"/><path class="r" d="M14 34C10 22 20 15 32 18C36 19 38 18 40 16C44 11 54 13 56 20C57 25 52 27 48 27C48 31 48 34 46 34z"/><path class="r" d="M43 14C37 10 32 5 33 2C38 2 44 8 46 13M47 13C44 7 44 2 47 1C51 3 51 9 50 13"/><path d="M22 34C20 27 28 23 33 28M12 35H50"/>' + o(50, 19),
  '-4': '<path class="r" d="M4 29L18 20C24 12 34 12 38 10C41 4 50 4 52 9L61 12L52 14C52 24 42 30 30 28C24 27 20 28 8 33z"/><path d="M22 20C28 26 36 25 41 18M32 28V36M38 27V36M28 36H42"/>' + o(47, 9.5),
  '-3': '<path d="M42 33C54 34 58 26 52 20Q49 16 53 13"/><path class="r" d="M22 36C20 28 22 23 25 20C20 17 20 11 21 3L27 7H37L43 3C44 11 44 17 39 20C42 23 44 28 42 36z"/><path d="M30 14L32 16L34 14M32 16V18M29 36V29M35 36V29M17 13L23 14M17 18L23 17M47 13L41 14M47 18L41 17"/>' + o(27, 12) + o(37, 12),
  '-2': '<path d="M20 28V37M26 28V37M38 28V37M44 28V37"/><path class="r" d="M14 26C8 24 9 16 14 15C14 9 22 7 25 10C28 5 37 5 39 10C45 7 51 12 49 17C54 21 50 28 45 27C42 32 35 31 33 29C29 32 22 31 20 28C17 29 14 28 14 26z"/><path class="f" d="M46 11C51 9 57 13 58 19C57 22 53 22 50 20C46 18 45 14 46 11z"/><path d="M47 12L42 15"/>' + o(52, 15),
  '-1': '<path class="r" d="M14 18C8 18 4 23 3 30C8 30 12 27 15 25L14 37H18L22 27H36L39 37H43L44 25C47 22 48 19 50 17L60 16L61 13L53 9L50 3L46 8C42 11 38 15 32 16z"/><path d="M22 27L25 37M36 27L35 37M44 14L47 17"/>' + o(51, 11),
  '0': '<circle class="r" cx="32" cy="7" r="5"/><path class="r" d="M25 14H39C41 14 42 16 42 18V26H39V18L38 38H33L32 27L31 38H26L25 18V26H22V18C22 16 23 14 25 14z"/>',
  '1': '<path class="r" d="M12 16C6 17 5 26 7 32C11 30 13 26 14 23L16 36H20L22 26C28 28 34 28 38 26L40 36H44L46 23C49 20 50 17 51 15L56 19L60 17L56 8L51 5L50 2L47 5C42 7 38 12 34 16z"/><path d="M47 5C42 10 45 13 40 15C43 18 38 19 36 20M50 5L52 10M22 26L25 36M38 26L36 36"/>' + o(53, 10),
  '2': '<path class="r" d="M12 13C5 14 4 23 6 29C10 26 12 22 13 19L12 27L14 38H17L18 28L23 22C29 24 34 24 38 22L42 30L41 38H44L46 28L45 20C48 16 49 13 50 11L57 16L60 14L56 6L50 3L49 0.900L46 3C42 5 40 10 35 13z"/><path d="M46 3C42 7 43 10 38 14M23 22L26 30L24 38M38 22L36 30L38 38"/>' + o(52.5, 7),
  '3': '<path d="M6 13C2 18 4 24 3 29"/><path class="r" d="M6 13C14 11 24 13 30 9C36 5 44 8 47 12L55 14C58 18 60 23 59 26C56 28 52 27 50 24L46 25L43 28L44 38H40L37 28H22L19 27L18 38H14L13 27C8 24 6 18 6 13z"/><path d="M50 13C47 9 49 5 54 4M55 14C60 12 62 8 60 3M22 28L24 38M37 28L34 38"/>' + o(53, 18),
  '4': '<path d="M6 15C3 19 4 23 3 27"/><path class="r" d="M6 16C8 6 20 4 32 7C36 3 48 3 52 9C56 15 55 24 57 31C58 34 61 33 61 30L63 31C63 38 55 39 53 33C52 29 51 25 49 23L44 24L44 37H37L36 28H22L21 37H13L12 27C8 25 6 21 6 16z"/><path class="f" d="M34 8C29 13 31 22 37 23C42 21 43 13 41 8"/><path d="M50 23Q54 28 60 24"/>' + o(47, 12),
  '5': '<circle class="r" cx="28" cy="6" r="4.600"/><path class="r" d="M20 12H36L42 19L50 16L51 19L42 24L36 19L36 38H30L28 27L26 38H20L20 19L16 27L13 26L16 15C17 13 18 12 20 12z"/><path class="r" d="M48 21L57 3C60 1 63 4 61 7L51 22z"/><circle cx="6" cy="29" r="1.800"/><path d="M6 31V35L4 39M6 35L8 39M3 33H9"/>',
  '6': '<path class="r" d="M4 12C8 12 10 15 11 19C18 15 24 14 28 14C29 8 32 4 36 2C36 7 37 11 40 14C50 15 58 19 61 24C57 29 48 31 38 31C26 31 16 28 10 23C7 25 4 27 1 27C2 23 4 20 7 20C5 18 4 15 4 12z"/><path class="f" d="M60 25C52 25 46 27 40 27C32 27 26 26 20 27C27 30 42 33 52 29z"/><path d="M36 29C36 34 33 37 29 38C28 34 29 31 30 29"/><ellipse class="f" cx="49" cy="20" rx="3.200" ry="1.600"/>' + o(54, 22),
  '7': '<path class="r" d="M26 20C24 10 16 4 6 3C10 7 9 11 6 14C11 14 13 17 13 21C17 19 21 20 24 24z"/><path class="r" d="M3 35C10 39 16 36 20 31C20 24 28 20 36 21C42 21 43 16 42 11C42 5 48 3 52 5L61 9C62 12 59 13 55 13L51 14C54 22 50 30 44 31L45 37H40L38 32H29L28 37H23L22 33C17 39 8 41 3 35z"/><path d="M46 4L42 1M49 4L47 0.900M55 13L53 10"/>' + o(51, 8.5),
  '8': '<path class="r" d="M30 17C28 7 18 1 4 1C9 5 9 9 5 12C11 11 14 14 13 18C18 16 21 18 22 22z"/><path class="r" d="M36 17C38 10 36 5 30 1C42 1 47 8 46 16z"/><path class="r" d="M1 27C5 33 11 33 15 28C19 20 28 16 38 17C46 17 47 14 47 10C47 5 51 3 55 4L63 9C63 12 60 13 56 13C57 23 52 30 45 31L47 38H41L38 32H26L25 38H19L18 32C11 39 3 37 1 27z"/><path d="M50 4L46 1M53 4L52 0.900M57 13L55 10M27 23l3 2 3-2M34 24l3 2 3-2M22 27l3 2 3-2"/>' + o(54.5, 7.5),
  '9': '<path class="r" d="M3 8C7 8 10 11 11 16C20 20 26 11 40 10C54 9 62 17 61 25C60 33 50 36 38 35C22 34 10 29 8 19C5 19 2 17 1 13C3 13 5 14 6 14C4 12 3 10 3 8z"/><path d="M61 24C52 20 44 23 40 29M36 32C35 36 31 38 27 38C27 35 29 32 31 31M48 7C48 3 45 1 42 2M48 7C48 3 51 1 54 2"/>' + o(41, 24),
  '10': '<path class="r" d="M1 11C5 12 8 15 9 18C20 17 30 13 44 13C54 13 62 17 63 22C61 28 52 30 42 30C28 30 16 26 8 21C6 23 3 24 1 24C2 21 3 20 5 19C3 17 1 14 1 11z"/><path d="M63 22C56 21 50 22 46 21M60 25L42 24M56 27.500L40 27M36 28C35 33 31 36 27 37C27 33 29 30 31 28M18 18L21 15L23 17M50 9C50 5 47 3 44 4M50 9C50 5 53 3 56 4"/>' + o(45, 18.5)
};
const DT = d => '<svg viewBox="0 0 64 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';

const conSigno = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
/* { ico, n, sub, tag } de un Tamaño, para el desplegable. Uno de fuera de la lista (un ser muy grande o muy pequeño) lleva el dibujo del extremo */
function opcionTamano(v) {
  const n = Math.round(numv(v)), her = Math.max(1, 5 + n);
  return { ico: h('span', { class: 'dd-tam', html: DT(DIBUJO[Math.max(-10, Math.min(10, n))]) }), n: conSigno(n) + (EJEMPLO[n] ? ' · ' + EJEMPLO[n] : ''), sub: 'Heridas de ' + her + (her === 1 ? ' punto' : ' puntos'), tag: n ? '' : 'normal' };
}
/* el <select> del Tamaño: la pantalla le pasa desplegables() (desplegable.js), como a los demás */
function eligeTamano(valor, alElegir, attrs) {
  const v = Math.round(numv(valor)), L = Array.from({ length: 21 }, (_, i) => i - 10);
  if (v < -10) L.unshift(v); else if (v > 10) L.push(v);
  return sel(L.map(n => [String(n), opcionTamano(n).n]), String(v), x => alElegir(Number(x)), Object.assign({ 'data-dd': 'tam', 'aria-label': 'Tamaño' }, attrs || {}));
}

export { eligeTamano, opcionTamano };
