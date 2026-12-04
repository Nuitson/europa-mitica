/* Referencia de auras (Reglas básicas, «Reinos», pp. 268-275): qué nivel de aura tiene cada tipo de lugar, por reino, y la tabla
   de interacción de reinos entera. Cada lugar tipo tiene un botón «Usar» que lo pone en la escena del máster (se le pasa onUse). */
import { h } from '../base.js';
import { AURA_TIPOS, AURA_X, numv, realmMod } from './rules.js';
import { S } from './state.js';

const LUGARES = {
  divina: [
    [1, 'Campos alrededor de un pueblo'], [2, 'Un pueblo'], [3, 'Una ciudad (menos donde abundan el pecado y la corrupción)'], [4, 'Lugar de culto corriente'],
    [5, 'Catedral, mezquita importante o capilla de un gran monasterio'], [6, 'Capilla con las reliquias de un santo muy importante'], [7, 'Reliquias de Cristo o de la Virgen María'],
    [8, 'Lugar de martirio de un santo'], [9, 'Lugar de martirio de un apóstol'], [10, 'Donde Dios intervino directamente: Santo Sepulcro, la Kaaba, capilla de Glastonbury']],
  magica: [
    [1, 'Paraje excepcional: montaña perfecta, bosque antiguo, volcán activo (1 o 2)'], [2, 'Lugar mundano tras un evento mágico espectacular (2 o 3)'],
    [4, 'Valle costero con tormentas y amaneceres de verano: localización más astros favorables'], [5, 'Máximo natural; una alianza lo sube con los decenios, hasta 7'],
    [7, 'Máximo de una alianza sobre un aura natural de 5'], [10, 'Portal al reino mágico']],
  infernal: [
    [1, 'Asesinato cruel y premeditado en un lugar sin aura'], [1, 'Profanación de una iglesia: sustituye el aura divina'], [2, 'Pecados repetidos en el mismo sitio, durante mucho tiempo'],
    [5, 'Sacrificios humanos rituales durante decenios']],
  feerica: [
    [1, 'Bosque o lugar remoto donde se cuentan historias y nadie las desmiente'], [3, 'Lugar de hadas poderosas que inspiran más historias'], [10, 'Portal a Arcadia']]
};
const NOTAS = {
  divina: 'Puede que algunas auras Divinas se aparten de estas guías, ya que Dios las hace donde quiere y como quiere. Sin embargo, las guías que aparecen aquí son aquellas que Él parece seguir. Aunque podría retirar el aura Divina de una catedral, casi nunca lo hace.',
  magica: 'Las auras Mágicas también pueden alzarse por la actividad mágica. Si una criatura mágica de poder moderado (de Poder treinta o más) reside en un lugar, este adquirirá en el transcurso de los años un aura Mágica débil. De la misma forma, un lugar donde los hechiceros están utilizando magia constantemente irá adquiriendo lentamente un aura, si es que no tenía una antes. Criaturas y eventos mágicos más poderosos crean auras más fuertes, pero generalmente nunca por encima del nivel cinco.',
  infernal: 'Las auras Infernales surgen de actividades pecaminosas y por las acciones de los demonios y diabolistas. Afortunadamente, los pequeños pecados, aquellos que la gente comete todos los días, no crean auras Infernales. Solo aquellos más graves, como los asesinatos más depravados y las elaboradas conspiraciones para corromper a alguien, pueden dejar huella. Un pecado solamente crea un aura si es especialmente infame.',
  feerica: 'Las auras Feéricas pueden surgir por la presencia de hadas o por el uso de poderes feéricos, igual que para las auras Mágicas e Infernales. Las auras Feéricas también aparecen cuando se cuentan historias sobre un lugar. La fuerza del aura depende de la fama y del número de historias, pero también de lo que ya hay en el lugar. Por ejemplo, muchas personas en la Europa Mítica occidental cuentan historias maravillosas acerca de Constantinopla, pero como la ciudad está llena de gente y de iglesias, las historias no han creado un aura Feérica allí. Por otro lado, las historias acerca de seres extraños que viven en las entrañas de los bosques suelen crear auras, ya que nadie vive en el bosque para rebatirlo. La combinación de estos efectos hace que las auras Feéricas aparezcan en lugares remotos y salvajes, incluso aunque las hadas dependan, en cierto modo, de los hombres.'
};

/* onUse(tipo, nivel, lugar) */
function auraReferencia(onUse) {
  const box = h('details', { class: 'aura-ref' }, [h('summary', { text: 'Referencia: auras habituales y tabla de reinos' })]);
  box.appendChild(h('p', { class: 'fh', text: 'La mayoría de las auras tienen una puntuación entre el 1 y el 5, pero las auras muy intensas pueden tener una fuerza de 6 a 9. Un aura con una puntuación de 10 normalmente es un pórtico al reino afín. La puntuación del aura de un área dada normalmente actúa como un modificador a las actividades sobrenaturales que tienen lugar en ella. Muchas zonas del mundo no tienen alineación con ningún reino y, por tanto, tampoco tienen aura. Estos lugares son mundanos.' }));
  AURA_TIPOS.forEach(([k, t]) => {
    box.appendChild(h('h4', { text: 'Aura ' + t.toLowerCase() }));
    box.appendChild(h('p', { class: 'fh', text: NOTAS[k] }));
    const ul = h('ul', { class: 'aura-ul' });
    LUGARES[k].forEach(([n, txt]) => ul.appendChild(h('li', null, [h('b', { text: String(n) + ' ' }), txt + ' ',
      onUse ? h('button', { type: 'button', class: 'lnk', onclick: () => onUse(k, n, txt.split(':')[0].split(' (')[0].split(',')[0]) }, 'Usar') : null])));
    box.appendChild(ul);
  });
  box.appendChild(h('h4', { text: 'Interacción de reinos (modificador con aura de nivel 1)' }));
  const cab = h('tr', null, [h('th', { scope: 'col', text: 'Aura \\ poder' })].concat(AURA_TIPOS.map(([k, t]) => h('th', { scope: 'col', text: t }))));
  const filas = AURA_TIPOS.map(([a, t]) => h('tr', null, [h('th', { scope: 'row', text: t })].concat(AURA_TIPOS.map(([p]) => {
    const x = AURA_X[a][p];
    return h('td', { class: 'num', text: x === 0 ? '0' : x === 1 ? '+aura' : x === 0.5 ? '+½ aura' : x === -1 ? '−aura' : '−' + (-x) + '× aura' });
  }))));
  box.appendChild(h('div', { class: 'tw' }, h('table', { class: 'mini' }, [h('thead', null, cab), h('tbody', null, filas)])));
  box.appendChild(h('p', { class: 'fh', text: 'Las auras también afectan al número de dados de pifia por el intento de una acción sobrenatural en un reino extraño. Por cada punto del nivel del aura tiras un dado extra de pifia. Usa la puntuación del nivel original del aura, no el nivel obtenido tras multiplicarlo por un factor de la tabla de Interacción de Reinos. El reino Divino no se ve obstaculizado por auras de otros tipos. Ejemplo: aura divina 3 y magia hermética = ' + realmMod('divina', 3, 'magica') + '.' }));
  return box;
}

/* Vis contaminada (pp. 275-276): la vis de un aura que no es mágica puede venir manchada por ella. Un movimiento de vis lleva su origen
   (v.reino); lo que queda en la reserva de cada reino es lo que entró menos lo que salió con ese mismo origen. */
const VIS_REINOS = [['', 'Mágica (limpia)'], ['feerica', 'Feérica'], ['divina', 'Divina'], ['infernal', 'Infernal']];
const VIS_NOM = { feerica: 'feérica', divina: 'divina', infernal: 'infernal' };
const VIS_AVISO = {
  feerica: 'La vis Feérica suele ser segura para los magi, aunque a veces puede tener extraños efectos secundarios. Sin embargo, esta no suele distorsionar los hechizos o tener efectos nocivos para los magi que la utilicen.',
  divina: 'La vis Divina pone nerviosos a la mayoría de los magi. Primero, porque al recolectarla es posible que se moleste a la Iglesia. Segundo, emplearla en la magia es algo así como un sacrilegio para muchos magi que prefieren no provocar un castigo Divino.',
  infernal: 'Todos los magi sensatos evitan la vis Infernal. Suele tornar cualquier logro en algo maligno, y a menudo corrompe la personalidad del magus mientras trabaja con ella. Como poco, utilizar vis Infernal duplica el número de dados de pifia cuando se lanzan hechizos, y obliga a tirar en la tabla de Resultados Extraordinarios cuando se utiliza en objetos encantados. Los magi deberán ser muy precavidos con los descubrimientos que hagan mientras trabajan con vis Infernal.'
};
const visPeones = v => Object.values(v.v || {}).reduce((s, x) => s + numv(x), 0);
/* peones of each non-magic origin still held: { feerica, divina, infernal } (only those above zero) */
function visContaminada() {
  const o = {};
  Object.values(S.vis || {}).forEach(v => { if (VIS_NOM[v.reino]) o[v.reino] = (o[v.reino] || 0) + visPeones(v); });
  Object.keys(o).forEach(k => { if (o[k] <= 0) delete o[k]; });
  return o;
}
export { auraReferencia, VIS_AVISO, VIS_NOM, VIS_REINOS, visContaminada };
