/* Reglas del capítulo X «El Paso del Tiempo» del libro básico, como funciones puras (no importa nada): escribir una summa o un tractatus,
   enseñar a varios alumnos, efectos de la Decrepitud y Reputaciones como Habilidades. */

/* ---- Escribir libros ---- */
/* lv: puntuación del autor en el Arte o la Habilidad; com: su Comunicación; len: su puntuación en el idioma; arte: true si es un Arte;
   nivel: el que elige (como mucho la mitad de lv); bono: bonos de Virtudes a la calidad */
export function summa(lv, com, len, arte, nivel, bono) {
  const max = Math.floor(Math.max(0, lv) / 2), n = Math.max(0, Math.min(max, Math.floor(Number(nivel) || 0)));
  const base = com + 6 + (bono || 0), baja = max - n, porNivel = arte ? 1 : 3;
  const extra = Math.min(baja * porNivel, Math.max(0, base - (bono || 0)));   // la bonificación no pasa de la calidad base
  const pts = com + len, total = arte ? n : 5 * n;
  return { max: max, nivel: n, base: base, extra: extra, calidad: base + extra, pts: pts, total: total, estaciones: pts > 0 && n > 0 ? Math.ceil(total / pts) : null,
    tope: 2 * com + 12 + (bono || 0) };
}
/* los tractatus que puede escribir: la mitad de la Habilidad o un quinto del Arte, hacia arriba */
export const maxTractatus = (lv, arte) => Math.ceil(Math.max(0, lv) / (arte ? 5 : 2));
export const calidadTractatus = (com, bono) => com + 6 + (bono || 0);
/* puede escribir un libro útil: 5 en el Arte o 2 en la Habilidad, y 5 en el idioma */
export const puedeEscribir = (lv, arte, len) => lv >= (arte ? 5 : 2) && len >= 5;

/* ---- Enseñar ---- */
/* profesor: com, ens (Enseñanza), lv (su puntuación en la materia); alumnos: cuántos; arte: es un Arte; bono: otros bonos */
export function ensenanza(com, ens, lv, alumnos, arte, bono) {
  const max = arte ? 1 : Math.max(0, ens) === 0 ? 1 : 5 * ens, n = Math.max(1, Math.floor(alumnos) || 1);
  const por = n === 1 ? 6 : n === 2 ? 3 : 0, calidad = com + Math.max(0, ens) + 3 + por + (bono || 0);
  const av = [];
  if (n > max) av.push(arte ? 'Las Artes Herméticas se pueden enseñar, pero solamente a un alumno, aplicándose el bono de +6 por tener un único estudiante.' : 'El número máximo de estudiantes es igual a cinco veces la Habilidad de Enseñanza del profesor. Si el profesor tiene una puntuación de cero en Enseñanza, solo puede tener un único estudiante.');
  if (lv < (arte ? 5 : 2)) av.push('Un personaje debe tener una puntuación de al menos dos en una Habilidad o cinco en un Arte antes de que pueda enseñar a otros.');
  return { max: max, bono: por, calidad: calidad, limite: lv, av: av, ok: !av.length };
}

/* ---- Decrepitud ---- */
export function decrepitudTxt(dec) {
  if (dec >= 5) return 'Los personajes con una Puntuación de Decrepitud de 5 no podrán levantarse de la cama y expirarán en pocos meses a lo sumo, sin posibilidad de ser salvados por medios mortales.';
  if (dec >= 4) return 'Los personajes con una puntuación de Decrepitud de 4 están muy débiles y entecos, y tendrán que tirar en la tabla de Crisis si llevan a cabo actividades extenuantes, como largos viajes o combates.';
  return '';
}
/* qué nivel de Creo Corpus ritual (Momentáneo) pospone o resuelve una crisis según su total */
export const crcoDeCrisis = t => (t <= 14 ? null : t === 15 ? 20 : t === 16 ? 25 : t === 17 ? 30 : t === 18 ? 35 : 40);
export const informidadCrCo = nivel => (nivel != null && nivel >= 30);   // magnitud 6 o más

/* ---- Reputaciones: se tratan como Habilidades, un punto de experiencia por cada acción notoria ---- */
export const costeRep = n => 5 * n * (n + 1) / 2;
export function nivelRep(xp) { let n = 0; while (costeRep(n + 1) <= xp) n++; return n; }
/* de qué nivel sale y a cuál llega con unas acciones notorias más */
export function sumaRep(xp, acciones) {
  const x = Math.max(0, xp) + Math.max(0, acciones);
  return { xp: x, de: nivelRep(xp), a: nivelRep(x), falta: costeRep(nivelRep(x) + 1) - x };
}
/* librarse de una mala Reputación: la nueva tiene que superar a la vieja; entonces, con experiencia suficiente, se baja la vieja un punto
   en vez de subir la nueva */
export function libraseDe(vieja, nueva) {
  if (nueva < 1) return 'Primero tendrá que hacer algo que sea realmente espectacular para ganarse una nueva Reputación y conseguir una puntuación de 1 en ella.';
  if (nueva <= vieja) return 'Nueva ' + nueva + ', vieja ' + vieja + '. Entonces podrá realizar acciones notables, específicas de la nueva Reputación, para que ayuden a incrementarla en vez de alimentar la mala Reputación; las acciones notorias que no sean específicas seguirán incrementando la Reputación original.';
  return 'Nueva ' + nueva + ', vieja ' + vieja + '. Una vez la nueva Reputación supere a la vieja, cualquier acción no específica otorgará experiencia a la nueva Reputación. En este momento, cuando haya ganado la suficiente experiencia, el personaje puede decidir reducir la vieja Reputación en un punto en vez de incrementar la nueva.';
}
