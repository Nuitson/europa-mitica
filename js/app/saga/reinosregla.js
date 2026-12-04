/* Reglas del capítulo XII «Reinos» del libro básico, como funciones puras (no importa nada): avistar una regio, dados de pifia
   duplicados, Fe Verdadera y fuentes de vis. */

/* Factor de Dificultad para avistar una regio: 5 + 2 × la diferencia entre el nivel del aura donde estás y el que quieres alcanzar;
   si estás en un aura de otro tipo, las dos auras se suman */
export function dfAvistar(actual, objetivo, mismoReino) {
  const a = Math.max(0, Number(actual) || 0), o = Math.max(0, Number(objetivo) || 0);
  return 5 + 2 * (mismoReino ? Math.abs(o - a) : a + o);
}
/* dados de pifia con las condiciones que los duplican (regio extraña, vis Infernal): cada una dobla el número normal */
export function pifiaDoble(normal, duplicadores) {
  const n = Number(normal) || 0;
  return n > 0 ? n * Math.pow(2, Math.max(0, duplicadores | 0)) : n;
}
/* Puntos de Fe: bono +3 cada uno, hasta la puntuación (como la Confianza); se recuperan cada amanecer */
export const feDisponible = (fe, gastados) => Math.max(0, (Number(fe) || 0) - (Number(gastados) || 0));
export const resistenciaFe = fe => 10 * Math.max(0, Number(fe) || 0);

/* ---- fuentes de vis ---- */
export const FUENTES = [
  { n: 'Bellotas de oro de un árbol', artes: ['Creo', 'Herbam', 'Terram'] },
  { n: 'Los huesos de los cadáveres de un antiguo cementerio pagano, enterrados durante el último año', artes: ['Perdo', 'Corpus', 'Mentem'] },
  { n: 'La primera helada del invierno que se forma en una charca', artes: ['Rego', 'Aquam'] },
  { n: 'Los capullos de las crisálidas de las mariposas de un bosque mágico', artes: ['Muto', 'Animal', 'Imaginem'] },
  { n: 'Los ecos de un grito en un valle en un momento dado', artes: ['Intellego', 'Imaginem'] },
  { n: 'El viento avivando un fuego en un bosque mágico', artes: ['Auram', 'Ignem'] },
  { n: 'Piedras de formas extrañas de unas cuevas profundas y laberínticas', artes: ['Imaginem', 'Terram', 'Vim'] },
  { n: 'Cristales que difractan la luz con destellos, en el pico de una montaña', artes: ['Ignem', 'Imaginem', 'Vim'] }];
export const RECOLECCION = ['Basta con recogerla: se ve a simple vista.', 'Hay que saber cuáles de las muchas piezas ordinarias son la vis.', 'Hace falta un hechizo para recolectarla (por ejemplo, en la brisa al amanecer del solsticio de verano).'];
/* una fuente al azar; r() devuelve un entero 0..n-1 al darle n */
export function generaFuente(r) {
  const f = FUENTES[r(FUENTES.length)], arte = f.artes[r(f.artes.length)], variable = r(6) === 0;
  const cantidad = variable ? null : Math.min(6, 1 + Math.floor(Math.abs(r(6) - r(6)) + (r(3) === 0 ? 1 : 0)));
  return { que: f.n, arte: arte, variable: variable, cantidad: cantidad, recoleccion: RECOLECCION[r(RECOLECCION.length)] };
}
