/* Calculadoras de «Cities and Guilds» (Ciudades y Gremios), grupo B (cap. II «Labor», pp. 38-40, y cap. III «Guilds»): los Puntos de Trabajo que
   gana un personaje por temporada trabajada y las temporadas que necesita al año para mantener su negocio, y lo que cuesta subir de nivel de
   riqueza (p. 38). CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js). Las cifras y fórmulas son las del libro (entre paréntesis,
   la página). «Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { calc, linea } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });

// multiplicador por nivel de riqueza (p. 38) y temporadas trabajadas al año: pobre 2 y 3, medio 3 y 2, rico 6 y 1
const NIVEL = [null, { n: 'Pobre', mult: 2, temp: 3 }, { n: 'Medio', mult: 3, temp: 2 }, { n: 'Rico', mult: 6, temp: 1 }];
const MANTENER = 36;   // Puntos de Trabajo que cuesta mantener el negocio al año, en su nivel actual (p. 38)

function puntosTrabajo() {
  return calc('Puntos de Trabajo por año', [
    { k: 'car', l: 'Característica primaria (Inteligencia, Fuerza…) o Comunicación', v: 0 },
    { k: 'hab', l: 'Habilidad de Oficio (p. ej. Craft) o Profesión (Profession)', v: 0, min: 0 },
    { k: 'niv', l: 'Nivel de riqueza: 1 = pobre, 2 = medio, 3 = rico', v: 2, min: 1 },
  ], v => {
    const n = NIVEL[Math.min(3, Math.max(1, Math.round(v.niv)))], base = v.car + v.hab;
    const porTemp = base * n.mult, alAnio = porTemp * n.temp, sobra = alAnio - MANTENER;
    return { base: null, lineas: [
      linea('Base por temporada trabajada:', '(característica + Habilidad) = ' + base + ' (p. 38).'),
      linea('Puntos por temporada:', base + ' × ' + n.mult + ' (multiplicador de ' + n.n.toLowerCase() + ') = ' + porTemp + '.'),
      linea('Temporadas trabajadas al año:', n.temp + ' (pobre 3, medio 2, rico 1).'),
      linea('Puntos de Trabajo al año:', porTemp + ' × ' + n.temp + ' = ' + alAnio + '.'),
      linea('Mantener el negocio:', MANTENER + ' Puntos al año (p. 38): ' + (sobra >= 0 ? 'sobran ' + sobra + ' para invertir o subir de nivel.' : 'faltan ' + (-sobra) + '.')),
      nota('Subir de nivel de riqueza cuesta: de pobre a medio, 120 Puntos; de medio a rico, 360 (de pobre a rico, 480 en total, sin saltarse el medio; p. 38).'),
    ] };
  });
}

function subirNivel() {
  return calc('Subir de nivel de riqueza', [
    { k: 'de', l: 'Nivel actual: 1 = pobre, 2 = medio', v: 1, min: 1 },
  ], v => {
    const de = Math.round(v.de) >= 2 ? 2 : 1;
    return { base: null, lineas: [linea('Coste:', de === 1 ? 'de pobre a medio, 120 Puntos de Trabajo (p. 38).' : 'de medio a rico, 360 Puntos de Trabajo (p. 38); si es pobre, sumar 120 para llegar a medio: 480 en total.')] };
  });
}

const CALC = {
  'b-trabajo': () => [puntosTrabajo(), subirNivel()],
};

export { CALC };
