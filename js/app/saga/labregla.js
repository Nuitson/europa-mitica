/* Laboratorio (libro básico, cap. VIII, págs. 150–173): las reglas y las tablas que no son del laboratorio de la alianza ni del generador
   de objetos, sin pantalla (la pantalla es labasist.js). No importa nada. Los textos son resúmenes propios del libro de Ars Magica 5.ª ed.
   (Atlas Games; edición española de Holocubierta), bajo licencia CC BY-SA 4.0. */

/* ---- Vis ---- */
const extraccion = total => Math.max(0, Math.ceil(Math.max(0, total) / 10));            // peones de Vim por estación: un décimo del Total de Creo Vim
const limiteVis = tm => 2 * Math.max(0, tm);                                            // peones por estación: el doble de la Teoría Mágica

/* ---- Ayuda y distracciones ---- */
const ayudaDe = (int, tm) => int + tm;                                                  // lo que suma un ayudante con El Don y Teoría Mágica 1 o más
const maxAyudantes = liderazgo => Math.max(1, Math.round(liderazgo));
/* días perdidos en una estación: hasta 10 no cuesta nada; de 11 a 20, −10 y −2 por cada día de más (tope −30); más de 20, no hay actividad (null) */
function penDistraccion(dias) {
  if (dias <= 10) return 0;
  if (dias > 20) return null;
  return Math.min(30, 10 + 2 * (dias - 10));
}

/* ---- Hechizos de un profesor ---- */
/* filas: [{ tec, forma, nivel }]; tProf y tAl: (tec, forma) → Total de Laboratorio del profesor y del alumno. Devuelve los avisos */
function revisaProfesor(filas, tProf, tAl) {
  const av = [], porPar = {}, hechas = filas.filter(f => f.tec && f.forma && f.nivel > 0);
  let total = 0, mejor = 0;
  hechas.forEach(f => {
    const k = f.tec + ' ' + f.forma, tp = tProf(f.tec, f.forma), ta = tAl(f.tec, f.forma);
    porPar[k] = (porPar[k] || 0) + f.nivel; total += f.nivel; mejor = Math.max(mejor, tp);
    if (f.nivel > ta) av.push((f.nom || k) + ': nivel ' + f.nivel + ' y su Total de Laboratorio de ' + k + ' es ' + ta + '.');
  });
  Object.keys(porPar).forEach(k => { const [t, fo] = k.split(' '), tp = tProf(t, fo); if (porPar[k] > tp) av.push(k + ': ' + porPar[k] + ' niveles y el profesor tiene ' + tp + ' en esa combinación.'); });
  if (total > mejor) av.push('Suman ' + total + ' niveles y el Total más alto del profesor es ' + mejor + '.');
  return { av: av, total: total, mejor: mejor };
}

/* ---- Textos de laboratorio ---- */
const copiaPropios = latin => 20 * Math.max(0, latin);                                  // niveles que se pasan en limpio por estación
const copiaTraducidos = escriba => 60 * Math.max(0, escriba);

/* ---- Ritual de Longevidad ---- */
const bonoLongevidad = (total, mundano) => Math.max(0, Math.ceil(total / (mundano ? 10 : 5)));   // −1 a las tiradas de envejecimiento por cada 5 (10 si es mundano)
const costeLongevidad = (edad, extra) => Math.ceil(Math.max(0, edad) / 5) + Math.max(0, extra || 0);  // peones: uno por cada 5 años, más la vis añadida (+1 al Total cada una)

/* ---- Familiar ---- */
const nivelFamiliar = (poder, tam) => 25 + poder + 5 * tam;
const costeFamiliar = total => Math.max(1, Math.ceil(total / 5));                         // peones de la Técnica o la Forma
const COSTE_LAZO = [0, 5, 15, 30, 50, 75];
const costeLazos = l => COSTE_LAZO[Math.max(0, Math.min(5, l.oro | 0))] + COSTE_LAZO[Math.max(0, Math.min(5, l.plata | 0))] + COSTE_LAZO[Math.max(0, Math.min(5, l.bronce | 0))];
const fortalecerVis = (totalActual, gastadas) => Math.max(0, Math.ceil(totalActual / 5) - gastadas);
const LAZOS = {
  oro: 'Lazo de oro (habilidades mágicas): resta su puntuación a los dados de pifia que tira el magus al usar magia (siempre uno, al menos).',
  plata: 'Lazo de plata (mentes): su puntuación se suma a las tiradas de Rasgos de Personalidad, a la resistencia natural a la magia mental y a proteger la mente de la intimidación; si la mente del magus es dominada, el familiar puede liberarle con 9+ en dado de estrés + el lazo (un intento al día; si pifia, cae con él).',
  bronce: 'Lazo de bronce (cuerpos): su puntuación se suma al Aguante, a las tiradas de curación, a resistir carencias (aguantar la respiración, el sueño) y al envejecimiento; no ayuda contra la Fatiga.' };
const FAMILIAR_EN_JUEGO = 'Se vinculan con la Virtud Amistad Verdadera y el Rasgo Leal (compañero) +3. El familiar no muere de viejo mientras viva el magus, gana Inteligencia −3 si no tenía, los idiomas del magus y puede aprender Habilidades y Teoría Mágica (y ayudar en el laboratorio), pero no magia. Son Conexiones Arcanas el uno del otro y no tienen que superar la Resistencia Mágica entre sí. El familiar usa su mejor Resistencia Mágica o la de la Forma del magus (no se suma a la Parma). Si uno muere, el otro sufre. Solo se puede tener uno.';
/* poderes imbuidos en el vínculo: +5 si comparte una Técnica o Forma con las del vínculo, +10 si las dos; varios a la vez si son de la misma Técnica y Forma y suman la mitad del Total */
const bonoVinculo = (tecFam, formaFam, tec, forma) => (tec === tecFam ? 5 : 0) + (forma === formaFam ? 5 : 0);

/* ---- Investigar un encantamiento: del poder más débil al más fuerte, mientras se supere el nivel ---- */
function investiga(niveles, total, dado) {
  const orden = niveles.slice().sort((a, b) => a - b);
  let n = 0;
  while (n < orden.length && total + dado(n) > orden[n]) n++;
  return { halla: n, quedan: orden.length - n };
}

/* ---- Aprendices ---- */
/* Total de Intellego Vim necesario para introducir en las Artes a quien ya tiene una Habilidad sobrenatural: 5 × su puntuación (con mínimo 10 si viene de una Virtud Menor, 30 si Mayor);
   sin Habilidad relacionada, 10 o 30. Con el Total igual o algo mayor, la Habilidad se pierde; con el doble, se conserva o se vuelve Virtud Hermética */
function introduceAprendiz(total, poderes) {
  const nivel = poderes.reduce((s, p) => s + Math.max(p.mayor ? 30 : 10, p.hab > 0 ? 5 * p.hab : 0), 0);
  if (!poderes.length) return { ok: true, nivel: 0, txt: 'No tiene Habilidades ni poderes sobrenaturales: puede introducirlo sin tirar.' };
  if (total < nivel) return { ok: false, nivel: nivel, txt: 'Necesita un Total de Intellego Vim de ' + nivel + ' y tiene ' + total + ': no puede introducirlo en las Artes.' };
  if (total >= 2 * nivel) return { ok: true, nivel: nivel, txt: 'Con ' + total + ' (el doble de ' + nivel + ') puede conservar la Habilidad o convertirla en una Virtud Hermética del mismo valor (Menor o Mayor).' };
  return { ok: true, nivel: nivel, txt: 'Con ' + total + ' (' + nivel + ' necesarios) lo introduce, pero las Habilidades sobrenaturales del aprendiz se pierden.' };
}
const buscaAprendiz = (per, dado) => per + dado >= 12;

/* ---- Experimentación arcana ---- */
const FILAS_EXTRA = [
  { desde: -99, hasta: -99, k: 'pifia', n: 'Desastre (pifia)' }, { desde: 0, hasta: 4, k: 'nada', n: 'Sin efectos extraordinarios' }, { desde: 5, hasta: 6, k: 'sec', n: 'Efecto secundario' },
  { desde: 7, hasta: 7, k: 'sinben', n: 'Sin beneficios' }, { desde: 8, hasta: 8, k: 'fracaso', n: 'Completo fracaso' }, { desde: 9, hasta: 9, k: 'especial', n: 'Resultado especial o relato asociado' },
  { desde: 10, hasta: 10, k: 'desc', n: 'Descubrimiento' }, { desde: 11, hasta: 11, k: 'mod', n: 'Efecto modificado' }, { desde: 12, hasta: 99, k: 'dos', n: 'Tira dos veces más' }];
const filaExtra = (tirada, pifia) => pifia ? FILAS_EXTRA[0] : FILAS_EXTRA.slice(1).find(f => tirada >= f.desde && tirada <= f.hasta) || FILAS_EXTRA[1];
/* Desastre: dado simple + riesgo − Percepción */
function desastre(v) {
  if (v <= 0) return 'Te anticipas al desastre antes de que ocurra. Aun así pierdes la estación (Completo Fracaso).';
  if (v <= 2) return 'Tu creación se destruye.';
  if (v <= 4) return 'Tu creación se destruye, junto con algún otro objeto de valor de tu laboratorio.';
  if (v <= 6) return '¡Explosión! Tu equipo de laboratorio queda inservible; tira un dado simple por cada cosa valiosa del laboratorio (un 0 la destruye). Recibes daño igual a un dado simple + el nivel del hechizo o del efecto.';
  if (v <= 8) return 'Toda la alianza se ve amenazada por tu experimento fallido (un incendio, una gran amenaza invocada u otra calamidad del narrador).';
  if (v <= 10) return 'Ganas Puntos de Informidad igual al número de ceros de la tirada de pifia; si son dos o más, tira para evitar el Crepúsculo.';
  return 'Tira dos veces más en esta tabla.';
}
/* Efecto secundario: dado simple (1 a 10) */
function secundario(d) {
  if (d <= 1) return 'La fuerza de tu impronta se amplifica de forma exagerada y se vuelve parte importante del efecto.';
  if (d <= 3) return 'El efecto tiene un defecto menor.';
  if (d <= 5) return 'El efecto tiene un efecto secundario menor.';
  if (d === 6) return 'El efecto tiene un beneficio secundario menor.';
  if (d === 7) return 'El efecto tiene un defecto mayor.';
  if (d === 8) return 'El efecto tiene un efecto secundario mayor.';
  if (d === 9) return 'El efecto tiene un beneficio secundario mayor.';
  return 'El efecto tiene un defecto fatal.';
}
/* Efecto modificado: dado simple + riesgo */
function modificado(v) {
  if (v <= 3) return 'El hechizo o el efecto se reduce en alcance, duración, objetivo o potencia.';
  if (v <= 6) return 'El alcance, la duración, el objetivo o la potencia del hechizo o del efecto aumenta.';
  if (v <= 8) return 'El uso del hechizo o del efecto queda restringido (por ejemplo, no funciona si llueve).';
  if (v <= 10) return 'El efecto actual de la experimentación se modifica (el hechizo hace algo parecido pero distinto).';
  return 'El efecto cambia por completo, sin cambiar Técnica ni Forma, con un nivel parecido.';
}
/* Descubrimiento: dado simple + riesgo */
function descubrimiento(v) {
  if (v <= 4) return 'Ganas 15 puntos de experiencia en Teoría Mágica.';
  if (v <= 6) return 'Ganas 15 puntos de experiencia en una Habilidad relacionada con la experimentación.';
  if (v <= 8) return 'Ganas 3 puntos de experiencia en una de las Artes que usaste.';
  if (v === 9) return 'Ganas puntos para subir al siguiente nivel una de las Artes relacionadas (o 3 puntos, lo que más te convenga).';
  return 'Tira dos veces más en esta subtabla (y otra vez si vuelve a salir este resultado).';
}
const TEXTO_FILA = {
  nada: 'Tu experimentación funciona sin producir efectos no deseados.',
  sinben: 'No produce resultados: pierdes los beneficios del dado simple y del riesgo; vuelve a calcular el Total sin ellos. Si ya no llega, el proyecto se abandona.',
  fracaso: 'No obtienes nada y pierdes la estación. Si trabajabas en un familiar o un objeto encantado, tira un dado simple: con un 0, se destruye.',
  especial: 'Ocurre algo distinto a lo de la tabla o, a discreción del narrador, un suceso que involucra a toda la alianza.' };
/* un hechizo reinventado tras un experimento defectuoso: la Teoría Mágica de entonces se suma otra vez; el hechizo defectuoso se queda si no se reinventa */
const REINVENTAR = 'Si el hechizo sale defectuoso puedes vivir con ello o reinventarlo en otra estación (sin experimentar): tu Teoría Mágica de entonces se suma otra vez al Total.';

export { COSTE_LAZO, FAMILIAR_EN_JUEGO, LAZOS, REINVENTAR, TEXTO_FILA, ayudaDe, bonoLongevidad, bonoVinculo, buscaAprendiz, copiaPropios, copiaTraducidos, costeFamiliar, costeLazos, costeLongevidad,
  descubrimiento, desastre, extraccion, filaExtra, fortalecerVis, introduceAprendiz, investiga, limiteVis, maxAyudantes, modificado, nivelFamiliar, penDistraccion, revisaProfesor, secundario };
