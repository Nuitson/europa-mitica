/* Tablas de consulta del máster (Reglas básicas, cap. 1, p. 9): Riesgo de pifia por número de dados y Factores de Dificultad.
   Es una pestaña de la pantalla del máster (#master--tablas). El riesgo se calcula con la regla del libro: hay que sacar primero un cero
   en el dado de estrés (10 %) y después al menos un cero en los dados de pifia: 10 % × (1 − 0,9^dados). */
import { h } from '../base.js';
import { PERS_DF, REP_DF } from './tiradas.js';

const PIFIA = [
  [1, 'Buenas condiciones: es el número de dados por defecto.'],
  [2, 'Correr a través de maleza.'],
  [3, 'Escalar con un fuerte viento un acantilado que se desmorona.'],
  [4, 'Luchar bajo un aguacero mientras la corriente de agua te llega por los tobillos.'],
  [5, 'Traducir las negociaciones entre el Papa, un señor feérico que solo habla egipcio antiguo y un espíritu elemental que no conoce ninguna lengua humana.'],
  [6, 'Luchar en una ventisca contra copias feéricas tuyas y de tus compañeros, en un iceberg a la deriva mientras se está resquebrajando.'],
  [7, 'Escalar una pared lisa de hielo con ventisca (el Factor de Dificultad debería ser muy elevado, probablemente 21).'],
  [8, 'Luchar contra copias feéricas, tuyas y de tus compañeros, en un bosque feérico donde las plantas interfieren de forma muy activa.'],
  [9, 'Hacer malabares con cinco copas de vino llenas, mientras cuatro osos danzarines hacen cabriolas a tu alrededor.'],
  [10, 'Lanzar un hechizo en la iglesia del Santo Sepulcro de Jerusalén.']
];
const DIFICULTAD = [
  [0, 'Trivial', 'Un personaje tiene que tener muchas cosas en contra para tener alguna posibilidad de fracaso. Casi nunca merece la pena tirar por esta dificultad.'],
  [3, 'Sencillo', 'Los personajes normales sin entrenamiento lo consiguen alrededor del 70 % de las veces. Solo se tira si el fallo puede ser muy significativo; de otra forma se asume el éxito.'],
  [6, 'Fácil', 'Los personajes normales con algo de entrenamiento lo consiguen alrededor del 70 % de las veces, y los entrenados o con talento casi nunca fallan.'],
  [9, 'Medio', 'Los personajes con talento o entrenados lo consiguen alrededor del 70 % de las veces; los que no tienen entrenamiento tienen pocas probabilidades, y los que tienen algo de entrenamiento, alrededor del 50 %.'],
  [12, 'Difícil', 'Los personajes sin entrenamiento siempre fallan, y los que tienen algo de entrenamiento generalmente también, a menos que tengan mucho talento. Los entrenados fallan aproximadamente la mitad de las veces.'],
  [15, 'Muy difícil', 'Incluso quienes tienen algo de entrenamiento apenas tienen posibilidades. Los entrenados o con talento fracasan alrededor de la mitad de las veces; los muy entrenados o con gran talento lo consiguen cerca del 70 %.'],
  [18, 'Impresionante', 'Quienes están en la cima del conocimiento lo consiguen la mitad de las veces, aproximadamente. Los de menores capacidades están cerca de no conseguirlo nunca.'],
  [21, 'Extraordinario', 'Los personajes muy entrenados o con mucho talento solo lo consiguen de vez en cuando.'],
  [24, 'Casi imposible', 'Solo los más grandes maestros logran estas hazañas, y solo cuando tienen suerte. (24 o más.)']
];
/* chance of botching with n botch dice, in percent */
const riesgo = n => 10 * (1 - Math.pow(0.9, n));
const pct = x => x.toFixed(1).replace('.', ',') + ' %';

function tabla(cab, filas, cls) {
  return h('div', { class: 'tw' }, h('table', { class: 'mini ' + (cls || '') }, [h('thead', null, h('tr', null, cab.map(t => h('th', { scope: 'col', text: t })))), h('tbody', null, filas)]));
}

/* the two tables, to put inside a section or a dialog */
function tablasNodos(sec) {

  // botch dice: pick a number and read the risk and what it means
  const quin = h('input', { type: 'number', min: '0', max: '20', step: '1', inputmode: 'numeric', value: '1', 'aria-label': 'Dados de pifia', style: 'width:5em' });
  const dado = h('p', { class: 'note', 'aria-live': 'polite' });
  const pinta = () => {
    const n = Math.max(0, Math.min(20, parseInt(quin.value, 10) || 0));
    dado.textContent = n ? n + (n === 1 ? ' dado' : ' dados') + ' de pifia: ' + pct(riesgo(n)) + ' de pifiar (nunca pasa del 10 %, porque antes hay que sacar un cero en el dado de estrés).' : 'Sin dados de pifia no se pifia: la acción no puede salir catastrófica.';
  };
  quin.addEventListener('input', pinta); pinta();
  sec.appendChild(h('h3', { text: 'Riesgo de pifia' }));
  sec.appendChild(h('div', { class: 'fld-row m-row' }, [h('label', { class: 'fh' }, ['Dados de pifia ', quin]), dado]));
  sec.appendChild(tabla(['Dados de pifia', 'Riesgo', 'Situación de ejemplo'], PIFIA.map(([n, t]) => h('tr', null, [h('td', { class: 'num', text: String(n) }), h('td', { class: 'num', text: pct(riesgo(n)) }), h('td', { text: t })]))));
  sec.appendChild(h('p', { class: 'fh', text: 'La base de casi todas las situaciones es un dado; lo que hace más probable el desastre suma dados (un viento fuerte, una superficie quebradiza). Hay casos donde no se debería tirar, si no se puede salir muy mal, por ejemplo cuando se actúa sin prisa y se puede reintentar. Uno o dos ceros indican que las cosas han salido realmente mal; tres o más, de la peor forma posible: las consecuencias dependen de lo que hacía el personaje (cuanto más ceros, más grave: un cero cae al empezar el ascenso, tres cuando casi llegaba a la cima).' }));

  sec.appendChild(h('h3', { text: 'Factores de Dificultad' }));
  sec.appendChild(tabla(['Factor', 'Dificultad', 'Qué significa'], DIFICULTAD.map(([f, n, t]) => h('tr', null, [h('td', { class: 'num', text: f === 24 ? '24+' : String(f) }), h('td', { text: n }), h('td', { text: t })]))));
  sec.appendChild(h('p', { class: 'fh', text: 'Un personaje normal tiene 0 en la Característica apropiada, y uno con gran talento +3. «Algo de entrenamiento» es una puntuación de 3 en la Habilidad, «Entrenado» 6 y «Muy entrenado» 9.' }));
  sec.appendChild(h('h3', { text: 'Tiradas de Personalidad' }));
  sec.appendChild(tabla(['Factor', 'Valiente', 'Leal', 'Otro rasgo'], PERS_DF.map(r => h('tr', null, [h('td', { class: 'num', text: String(r[0]) }), h('td', { text: r[1] }), h('td', { text: r[2] }), h('td', { text: r[3] })]))));
  sec.appendChild(h('p', { class: 'fh', text: 'Se tira un dado de estrés y se suma solo la puntuación del rasgo. Todos los grogs deberían tener Leal, y los guerreros Valiente.' }));
  sec.appendChild(h('h3', { text: 'Factores de Dificultad de las Reputaciones' }));
  sec.appendChild(tabla(['Factor', 'Local', 'Eclesiástica', 'Hermética', 'Qué se sabe'], REP_DF.map(r => h('tr', null, [h('td', { class: 'num', text: String(r[0]) }), h('td', { text: r[1] }), h('td', { text: r[2] }), h('td', { text: r[3] }), h('td', { text: r[4] })]))));
  sec.appendChild(h('p', { class: 'fh', text: 'Alguien ha oído hablar del personaje si su dado de estrés más la Reputación iguala o supera el Factor. Cuanto más pasa, más ha oído. Los Factores de las filas intermedias están leídos de una tabla del libro que se extrae con las celdas mezcladas: conviene comprobarlos (p. 27).' }));
  return sec;
}
function masterTablas() {
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-tab-h' });
  sec.appendChild(h('h2', { class: 'm-h', id: 'm-tab-h', text: 'Tablas de consulta' }));
  sec.appendChild(h('p', { class: 'doc-blurb', text: 'De las Reglas básicas (capítulo 1, «Dados de pifia» y «Factores de Dificultad»), para tenerlas a mano en la mesa.' }));
  return tablasNodos(sec);
}
/* a folding block with both tables, for the combat assistant: it stays closed until pressed */
function tablasDesplegable() {
  return tablasNodos(h('details', { class: 'aura-ref' }, [h('summary', { text: 'Tablas: pifias, Dificultades, personalidad y reputaciones' })]));
}
export { DIFICULTAD, masterTablas, PIFIA, riesgo, tablasDesplegable };
