/* Calculadoras de «Aprendices», grupo a (caps. 1-2, pp. 5-13): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   La Tabla de Edad, la experiencia de un personaje joven y el modelo estándar de aprendizaje. */
import { calc, dec, linea, sg } from './tradiciones.js';

const pos = n => Math.max(0, Math.floor(n));
// Tabla de Edad (p. 7): [edad desde, modificador de Características, modificador de Tamaño]
const EDAD = [[0, -10, -3], [1, -9, -3], [2, -8, -3], [3, -7, -2], [4, -6, -2], [5, -5, -2], [6, -4, -2], [8, -3, -2], [10, -2, -2], [12, -1, -1], [14, 0, 0]];
const fila = edad => EDAD.reduce((a, f, i) => (edad >= f[0] ? i : a), 0);

export const CALC = {
  'a-personajes': () => [
    calc('Características y Tamaño por la edad (pp. 7, 9 y 10)', [
      { k: 'e', l: 'Edad', v: 7, min: 0 }, { k: 'c', l: 'Característica antes de la edad', v: 3 },
      { k: 'g', l: 'Crecimiento', op: [[0, 'Normal'], [1, 'Crecimiento rápido (una categoría más)'], [-1, 'Flor tardía (una categoría menos)']], v: 0 },
      { k: 'd', l: 'Característica depurada (mitad de penalización en esta)', chk: true },
      { k: 't', l: 'Tamaño', op: [['n', 'Normal'], ['g', 'Grande (+1)'], ['s', 'Sangre de gigante (+2)'], ['p', 'Pequeño (−1)'], ['e', 'Enano (−2)']], v: 'n' }], v => {
      const e = pos(v.e), f = EDAD[Math.min(EDAD.length - 1, Math.max(0, fila(e) + Number(v.g)))];
      const mod = v.d ? -Math.floor(-f[1] / 2) : f[1];
      // las Virtudes de Tamaño se notan a partir del primer año; nadie baja de −3
      const extra = { n: 0, g: e >= 1 ? 1 : 0, s: e >= 1 ? 2 : 0, p: -1, e: -2 }[v.t];
      const tam = Math.max(-3, f[2] + extra);
      return { base: null, lineas: [linea('Modificador de Características:', sg(mod) + ' (a todas).'), linea('La Característica queda en:', sg(v.c + mod) + '.'), linea('Tamaño:', sg(tam) + '.')] };
    }, 'Ejemplo de Eleanor (p. 18): Inteligencia +3 a los 7 años queda en −1.'),
  ],
  'a-habilidades': () => [
    calc('Puntos de experiencia de un personaje joven (pp. 8, 11 y 12)', [
      { k: 'e', l: 'Edad', v: 10, min: 0 }, { k: 'r', l: 'Recursos', op: [[15, 'Normal: 15 al año'], [20, 'Rico: 20 al año'], [10, 'Pobre: 10 al año']], v: 15 },
      { k: 'o', l: 'Regla opcional: 24 al año hasta los 5 (en lugar de 45)', chk: true }, { k: 'p', l: 'Puntuación vocacional del padre', v: 5, min: 0 }], v => {
      const e = pos(v.e), antes = v.o ? 24 * Math.min(5, e) : e >= 5 ? 45 : null, despues = Math.max(0, e - 5) * Number(v.r);
      if (antes == null) return { base: null, lineas: [linea('Menor de 5 años:', 'usa la regla opcional (24 al año).')] };
      return { base: null, lineas: [linea('Experiencia:', dec(antes + despues) + ' (' + antes + ' de la infancia + ' + despues + ' desde los 5 años).'),
        ...(v.o ? [linea('De la infancia:', dec(15 * Math.min(5, e)) + ' en un idioma vivo y ' + dec(9 * Math.min(5, e)) + ' en las Habilidades de niño.')] : []),
        linea('Máximo en una Habilidad:', '5' + (e <= 14 ? '; en las del oficio del padre, ' + Math.floor(Math.max(0, v.p) / 2) + ' (la mitad de la suya).' : '.'))] };
    }, 'Las Artes herméticas no tienen límite por la edad. Errata: el hijo del comerciante de la p. 25 (Rico, 13 años) suma 160, y sus cifras no cuadran con esta regla.'),
  ],
  'a-estandar': () => [
    calc('Aprendizaje estándar: lo ganado hasta ahora (pp. 12-13)', [{ k: 'a', l: 'Años de aprendizaje cumplidos (de 0 a 15)', v: 15, min: 0 }], v => {
      const a = Math.min(15, pos(v.a)), ult = Math.max(0, a - 12);
      const xp = (a ? 8 : 0) + 19 * Math.max(0, Math.min(a, 12) - 1) + 8 * ult;
      const resumen = 19 * Math.min(a, 12) + 6 * ult;
      return { base: null, lineas: [linea('Según el modelo de la p. 13:', xp + ' puntos de experiencia y ' + 40 * ult + ' niveles de hechizo.'),
        linea('Según el resumen de la p. 12:', resumen + ' puntos y ' + 40 * ult + ' niveles.')] };
    }, 'El libro se contradice: la p. 13 da 241 puntos y 120 niveles en quince años (el total de ArM5 es 240 y 120); el resumen de la p. 12 sumaría 246.'),
  ],
};
