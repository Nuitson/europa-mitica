/* Calculadoras de «Cities and Guilds» (Ciudades y Gremios), grupo E (caps. VI y VII, ferias y comercio): la dote de las hijas de los mercaderes
   (pp. 112-113, «Marriage and Dowries»). CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js). Las fórmulas son las del libro
   (entre paréntesis, la página). «Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { calc, linea } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });

function dote() {
  return calc('Dote de la hija de un mercader', [
    { k: 'beneficio', l: 'Beneficio anual del padre de la novia (libras míticas)', v: 0, min: 0 },
    { k: 'hijos', l: 'Número de hijos del padre (sin contar las hijas ya casadas)', v: 1, min: 1 },
    { k: 'mismo', l: 'El nivel social del padre es igual o un nivel mayor que el del yerno', chk: true },
  ], v => {
    if (!v.mismo) {
      return { base: null, lineas: [linea('Dos niveles por encima:', 'el padre usa su influencia y su dinero: el yerno pasa a ser Pobre del Estatus Social inmediatamente inferior al de su suegro, y pierde los Puntos de Trabajo sobrantes (p. 113).')] };
    }
    const d = (v.beneficio * 10) / Math.max(1, Math.round(v.hijos));
    return { base: null, lineas: [
      linea('Dote en monedas y bienes:', 'beneficio anual × 10, dividido entre los hijos (sin las hijas ya casadas): ' + v.beneficio + ' × 10 / ' + Math.max(1, Math.round(v.hijos)) + ' = ' + d.toFixed(1) + ' libras míticas (p. 113).'),
      nota('Puede ser mayor si la novia se casa con un novio de una familia menos rica (p. 113); el libro no fija más reglas de cobro: se paga en plazos o según sucesos de la historia.'),
    ] };
  });
}

const CALC = {
  'e-urbano': () => [dote()],
};

export { CALC };
