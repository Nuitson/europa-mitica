/* Laboratorio (libro básico, cap. VIII, págs. 150–173): las reglas y las tablas que no son del laboratorio de la alianza ni del generador
   de objetos, sin pantalla (la pantalla es labasist.js). No importa nada. Los textos son literales del libro de Ars Magica 5.ª ed.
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
  oro: 'El Lazo de Oro: El familiar te ayuda a evitar errores mágicos, permitiéndote tirar menos dados de pifia cuando utilices magia. Resta la puntuación de tu lazo de oro al número de dados de pifia que tengas que tirar (aunque debes tirar siempre al menos uno).',
  plata: 'El Lazo de Plata: Puedes aplicar la puntuación de tu lazo de plata como un bono a todas las tiradas relacionadas con Rasgos de Personalidad, a todas las tiradas de resistencia natural contra magia mental, y a las tiradas para proteger tu mente de las influencias naturales como la intimidación o artimañas verbales. Además, si tu mente se viera dominada alguna vez por cualquier fuerza, tu familiar podría ser capaz de liberarte. Para conseguirlo, tendrá que sacar un 9+ en un dado de estrés con la puntuación del lazo de plata como bono (un intento por día). Si pifia la tirada, la mente del animal quedará dominada junto con la tuya.',
  bronce: 'El Lazo de Bronce: Puedes aplicar la puntuación de tu lazo de bronce como un bono a los totales de Aguante, a las tiradas de curación, a las tiradas para resistir carencias (como contener la respiración o resistirse al sueño), y a las tiradas de envejecimiento. No te ayudará a resistir la Fatiga.' };
const FAMILIAR_EN_JUEGO = 'El vínculo otorga al familiar y al magus la Virtud Menor Amistad Verdadera, en relación a la otra parte de la pareja. Además, ganan el Rasgo de Personalidad de Leal (compañero) +3. El familiar no morirá de viejo mientras el magus continúe con vida, y solo sufrirá los efectos de las enfermedades cuando el magus se vea afligido por ellas. Si el familiar no tenía inteligencia humana, ahora la consigue, con una puntuación de –3. El familiar gana una puntuación igual a la del magus en cualquier idioma que este hable; cualquier familiar puede entender los idiomas que comprenda su amo, y puede hablarlos si dispone de una laringe capaz de articularlos. Los familiares pueden aprender Habilidades de la misma forma que los humanos, pero no pueden aprender magia, aunque sí pueden aprender Teoría Mágica y servir como ayudantes de laboratorio. El magus y el familiar están mágicamente unidos, por lo que ambos sirven como Conexiones Arcanas el uno del otro. Tampoco necesitan superar su Resistencia Mágica entre sí para poder afectarse con hechizos o con habilidades mágicas. El familiar utiliza la mejor de sus Resistencias Mágicas, o la resistencia de la Forma del magus, para aguantar hechizos, pero esta resistencia no se acumula con la Parma Magica. El magus puede elegir usar la Resistencia Mágica del familiar, aunque tampoco se acumula con la Parma Magica. El familiar y el magus mantienen cualquier habilidad que tuvieran antes de la realización del ritual para vincularse. Solo puedes tener un familiar a la vez.';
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
  if (v <= 0) return 'Te anticipas al desastre antes de que ocurra. Aun así pierdes la estación: ver «Completo Fracaso».';
  if (v <= 2) return 'Tu creación se destruye.';
  if (v <= 4) return 'Tu creación se destruye, junto con algún otro objeto de valor que guardes en tu laboratorio.';
  if (v <= 6) return '¡Explosión! Tu equipo de laboratorio queda inservible, y tienes que tirar un dado simple por cada cosa valiosa que haya en tu laboratorio. Con un 0, se destruirá. Recibes una cantidad de daño igual a un dado simple + el nivel del hechizo o del efecto en el que estuvieras trabajando.';
  if (v <= 8) return 'Toda la alianza se verá amenazada debido tu experimentación fallida, ya sea por un incendio, por la invocación de una gran amenaza o cualquier otra calamidad que el narrador invente.';
  if (v <= 10) return 'Ganas un número de Puntos de Informidad igual al número de ceros que hayas sacado en la tirada de pifia. Tira para evitar el Crepúsculo si ganas dos puntos o más de Informidad.';
  return 'Tira dos veces más en esta tabla.';
}
/* Efecto secundario: dado simple (1 a 10) */
function secundario(d) {
  if (d <= 1) return 'La fuerza de tu impronta se amplifica de forma exagerada, convirtiéndose en una parte significativa del efecto.';
  if (d <= 3) return 'El efecto tiene un defecto menor. Por ejemplo, un hechizo que te permita comunicarte con animales podría hacer que conservaras algunos de los patrones del habla del animal durante un tiempo después de que terminara el hechizo.';
  if (d <= 5) return 'El hechizo tiene un efecto secundario menor. Por ejemplo, un hechizo que controle un animal podría hacer brotar la hierba bajo sus patas.';
  if (d === 6) return 'El hechizo tiene un beneficio secundario menor. Por ejemplo, un hechizo de aire tendría un aroma agradable y podría repeler a los insectos voladores.';
  if (d === 7) return 'El hechizo tiene un defecto mayor. Por ejemplo, un hechizo de curación podría causar gran dolor a su objetivo.';
  if (d === 8) return 'El hechizo tiene un efecto secundario mayor. Por ejemplo, un hechizo para controlar plantas podría atraer a todos los pájaros en 100 metros a la redonda.';
  if (d === 9) return 'El hechizo tiene un beneficio secundario mayor. Por ejemplo, un hechizo que te transforme en lobo podría permitirte hablar con todas las bestias mientras estés transformado.';
  return 'El hechizo tiene un defecto fatal. Por ejemplo, un hechizo de invisibilidad te haría brillar.';
}
/* Efecto modificado: dado simple + riesgo */
function modificado(v) {
  if (v <= 3) return 'El hechizo o el efecto se reduce en alcance, duración, objetivo o potencia.';
  if (v <= 6) return 'El alcance, la duración, el objetivo o la potencia del hechizo o del efecto se incrementa.';
  if (v <= 8) return 'El uso del hechizo o del efecto queda restringido. Por ejemplo, podría no funcionar en circunstancias especiales, como cuando está lloviendo.';
  if (v <= 10) return 'El efecto actual de tu experimentación se ve modificado. Por ejemplo, un hechizo como La Maldición de Circe (página 201), transformaría al objetivo en cabra en vez de en cerdo.';
  return 'El efecto actual de tu experimentación cambia completamente, sin que cambien la Técnica y la Forma, y manteniendo un nivel similar.';
}
/* Descubrimiento: dado simple + riesgo */
function descubrimiento(v) {
  if (v <= 4) return 'Ganas 15 puntos de experiencia en Teoría Mágica.';
  if (v <= 6) return 'Ganas 15 puntos de experiencia en alguna Habilidad relacionada con la experimentación.';
  if (v <= 8) return 'Ganas 3 puntos de experiencia en una de las Artes utilizadas en la experimentación.';
  if (v === 9) return 'Ganas los suficientes puntos de experiencia para aumentar una de las Artes relacionadas con la experimentación hasta su siguiente nivel (o 3 puntos de experiencia, lo que sea más beneficioso para el personaje).';
  return 'Tira dos veces, y vuelve a tirar por este resultado si sale de nuevo.';
}
const TEXTO_FILA = {
  nada: 'Sin Efectos Extraordinarios: Tu experimentación funciona sin producir efectos no deseados.',
  sinben: 'Sin Beneficios: Tu experimentación no produce resultados. Pierdes los beneficios por el dado simple y el modificador de riesgo; calcula nuevamente tu Total de Laboratorio sin estos modificadores. Si tu nuevo Total de Laboratorio es demasiado bajo para realizar el proyecto, tendrá que ser abandonado.',
  fracaso: 'Completo Fracaso: No obtienes nada de tus esfuerzos y pierdes la estación. Si estabas trabajando en un familiar o en un objeto encantado, tendrás que tirar un dado simple. Si sacas un 0, se destruye.',
  especial: 'Resultado Especial o Relato Asociado: O bien ocurre algún efecto distinto a los aquí recogidos o, a discreción del narrador, se producirá un suceso como resultado de tu trabajo que involucrará a toda la alianza.' };
const REINVENTAR = 'Si tu hechizo resultara defectuoso o difícil de lanzar debido a la tirada en la tabla de Resultados Extraordinarios, te quedan dos opciones: vivir con la anomalía o reinventar el hechizo. Si lo reinventas, utiliza las reglas normales para inventar hechizos. Sin embargo, después de haber aprendido algo de tu casi exitosa experimentación, tendrás como bono tu puntuación en Teoría Mágica (la puntuación que tuvieras cuando experimentaste) para realizar tu invención. Por lo tanto, tu puntuación en Teoría Mágica se aplicará dos veces a tu Total de Laboratorio cuando hagas la reinvención. Este proceso tendrá que acometerse en otra estación, en la que no tienes por qué experimentar.';

export { COSTE_LAZO, FAMILIAR_EN_JUEGO, LAZOS, REINVENTAR, TEXTO_FILA, ayudaDe, bonoLongevidad, bonoVinculo, buscaAprendiz, copiaPropios, copiaTraducidos, costeFamiliar, costeLazos, costeLongevidad,
  descubrimiento, desastre, extraccion, filaExtra, fortalecerVis, introduceAprendiz, investiga, limiteVis, maxAyudantes, modificado, nivelFamiliar, penDistraccion, revisaProfesor, secundario };
