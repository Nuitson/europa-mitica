/* Calculadoras de «Reinos de Poder: Feérico», grupo a (cap. 1, pp. 9-19): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   Ver a través de una Simulación, el aura que crea un ser feérico y las tiradas para entrar en una regio. */
import { calc, dec, linea, sg } from './tradiciones.js';

const pos = n => Math.max(0, Math.floor(n));
// total con dado contra una dificultad: lineas comunes
const tirada = (base, fd, si, no) => ({ base, pifia: 1, res: t => (t >= fd ? si : no),
  lineas: [linea('Sin el dado:', sg(base) + ' contra ' + fd + '.'), linea('Hace falta en el dado:', fd - base <= 1 ? 'cualquier resultado sin pifia.' : dec(fd - base) + ' o más.')] });

export const CALC = {
  'a-glamour': () => [
    calc('Notar una Simulación (p. 11)', [
      { k: 'tu', l: 'Tu puntuación en la Habilidad', v: 6, min: 0 }, { k: 'fe', l: 'Puntuación que el ser feérico finge', v: 3, min: 0 }, { k: 'p', l: 'Percepción', v: 0 }, { k: 'a', l: 'Atención', v: 2, min: 0 }], v => {
      if (v.tu < 6) return { base: null, lineas: [linea('No la dominas:', 'hace falta una puntuación de 6 o más.')] };
      return tirada(v.p + v.a, 12 - v.fe, 'Notas la magia sutil.', 'No la notas.');
    }),
  ],
  'a-auras': () => [
    calc('Aura de un ser feérico (pp. 14-16)', [
      { k: 'm', l: 'Poder (Might) del que manda o del mayordomo', v: 25, min: 0 }, { k: 'd', l: 'Hay otro ser feérico poderoso disputando el lugar', chk: true }, { k: 'o', l: 'Poder del otro', v: 0, min: 0 },
      { k: 'e', l: 'Cosechas de vis que no puede impedir', v: 0, min: 0 }], v => {
      const q = n => Math.ceil(Math.max(0, n) / 5), antes = v.d ? Math.min(9, 2 + q(Math.max(v.m, v.o))) : q(v.m);
      const L = [linea('Aura feérica:', String(antes) + (v.d ? ' (2 + el Poder más alto / 5, máximo 9).' : ' (Poder / 5).'))];
      if (pos(v.e)) L.push(linea('Tras las cosechas:', String(Math.max(0, antes - pos(v.e))) + ' (cada una la baja en 1).'));
      return { base: null, lineas: L };
    }, 'El libro no dice cómo redondear; aquí, hacia arriba. Si el ser se va sin que otro ocupe su papel, el aura se desvanece.'),
  ],
  'a-regiones': () => [
    calc('Leer cómo entrar en el siguiente nivel de la regio (p. 16)', [
      { k: 'p', l: 'Percepción', v: 0 }, { k: 'a', l: 'Atención', v: 2, min: 0 }, { k: 'x', l: 'Aura actual', v: 2, min: 0 }, { k: 'y', l: 'Aura del siguiente nivel', v: 4, min: 0 }],
      v => tirada(v.p + v.a, 5 + 2 * Math.abs(v.y - v.x), 'Sabes cómo entrar.', 'No lo ves.'),
      'Con Visión feérica, Clarividencia o Sensibilidad a la magia, y en un lugar apropiado.'),
    calc('Adivinar la acción que abre la entrada (p. 17)', [
      { k: 'i', l: 'Inteligencia', v: 1 }, { k: 'c', l: 'Cultura feérica', v: 2, min: 0 }, { k: 'fd', l: 'La historia', op: [[15, 'No acota las opciones: 15'], [3, 'Solo hay que elegir entre dos o tres: 3']], v: 15 }],
      v => tirada(v.i + v.c, Number(v.fd), 'Aciertas la acción.', 'No la adivinas.')),
  ],
};
