/* Calculadoras de «Aprendices», grupo b (cap. 3, Infantia, pp. 14-22): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   El bono al parto, las Turbulencias de un niño con el Don y las heridas cambiadas por Defectos. */
import { calc, dec, linea, sg } from './tradiciones.js';
import { stress } from './aura.js';

const pos = n => Math.max(0, Math.floor(n));
const HERIDAS = ['ninguna', 'leve', 'media', 'grave', 'incapacitante', 'mortal'];

export const CALC = {
  'b-nacimiento': () => [
    calc('Bono a las tiradas de recuperación del parto (p. 14)', [{ k: 'p', l: 'Profesión: Partera o Medicina de quien asiste', v: 3, min: 0 }, { k: 'f', l: 'Puntos de Fe de la reliquia gastados en la tirada', v: 0, min: 0 }, { k: 'c', l: 'Bono de Creo Corpus', v: 0, min: 0 }], v =>
      ({ base: null, lineas: [linea('Bono a la tirada:', sg(Math.max(0, v.p) + 3 * pos(v.f) + Math.max(0, v.c)) || '0')] }),
    'La madre cuenta como con una herida media: se tira cada dos horas hasta que sane. Cada empeoramiento quita un nivel de Fatiga al niño; con cinco, muere.'),
  ],
  'b-turbulencia': () => [
    calc('¿Incurre en una Turbulencia? (p. 18)', [
      { k: 'i', l: 'Inteligencia (ya con la edad)', v: -1 }, { k: 'a', l: 'Aura', v: 2 }, { k: 'e', l: 'Edad', v: 7, min: 0 }, { k: 'g', l: 'Nivel del Aegis en el que no participó', v: 0, min: 0 }], v => {
      const base = v.i + v.a - Math.ceil(Math.max(0, v.g) / 2), e = pos(v.e);
      return { base, pifia: 1,
        res: t => { const dj = stress(0).v; return 'Contra la tirada del director (' + dj + ') y la edad (' + e + '): ' + (t > dj && t > e ? 'hay Turbulencia.' : 'no hay Turbulencia.'); },
        lineas: [linea('Sin el dado:', sg(base) || '0'), linea('Hace falta:', 'superar la edad (' + e + ') y el dado de estrés del director.')] };
    }, 'Forzarla cuesta 1 punto de Confianza. Eleanor (p. 18): 9 − 1 + 2 = 10 contra 6 y 7 años: incurre. La mitad del Aegis, aquí hacia arriba.'),
    calc('Controlar la Turbulencia (p. 18)', [{ k: 's', l: 'Vitalidad (ya con la edad)', v: -1 }, { k: 'w', l: 'Puntuación de Informidad', v: 0, min: 0 }], v => {
      const w = Math.max(0, v.w);
      return { base: v.s, pifia: 1,
        res: t => { const dj = w + stress(0).v, d = t - dj, m = Math.ceil(Math.abs(d) / 2); return 'Contra ' + dj + ': ' + (d > 0 ? 'la controla' : 'no la controla') + '; efecto de magnitud ' + m + ' (nivel ' + 5 * m + ').'; },
        lineas: [linea('Sin el dado:', sg(v.s) || '0'), linea('Contra:', 'Informidad ' + w + ' + dado de estrés del director.')] };
    }),
    calc('Magnitud con las tiradas ya hechas (p. 18)', [{ k: 'j', l: 'Total de Vitalidad', v: 3 }, { k: 'd', l: 'Total de Informidad', v: 9 }], v => {
      const m = Math.ceil(Math.abs(v.j - v.d) / 2);
      return { base: null, lineas: [linea('Turbulencia:', v.j > v.d ? 'controlada: la describe el jugador.' : 'incontrolada: la decide el director.'), linea('Magnitud:', m + ' (nivel ' + 5 * m + ').')] };
    }, 'La mitad de la diferencia; el libro no dice cómo redondear, aquí hacia arriba. Eleanor: (9 − 3) / 2 = 3, nivel 15.'),
    calc('Penetración de la Turbulencia (p. 19)', [{ k: 'p', l: 'Habilidad de Penetración', v: 0, min: 0 }, { k: 'm', l: 'Multiplicador de simpatía', v: 0, min: 0 }], v =>
      ({ base: null, lineas: [linea('Penetración:', dec(Math.max(0, v.p) * (1 + Math.max(0, v.m))))] })),
  ],
  'b-historias': () => [
    calc('Cambiar una herida del niño por un Defecto (p. 19)', [{ k: 'h', l: 'Herida', op: HERIDAS.slice(1).map((x, i) => [i + 1, x]), v: 2 }, { k: 'd', l: 'Defecto que se acepta', op: [[1, 'Menor (un paso)'], [3, 'Mayor (tres pasos)']], v: 1 }], v =>
      ({ base: null, lineas: [linea('La herida queda en:', HERIDAS[Math.max(0, Number(v.h) - Number(v.d))] + '.')] }),
    'La otra opción: sumar a la recuperación la penalización de la edad.'),
  ],
};
