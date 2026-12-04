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
  divina: 'Casi todo el aura divina viene de fieles. Dios las pone donde quiere; esta es la pauta que parece seguir.',
  magica: 'Sale del paisaje y de la actividad mágica: una criatura de Poder 30 o más y los hechizos constantes dan un aura débil con los años.',
  infernal: 'Un pecado cotidiano no deja huella; solo los graves o los repetidos. Los poderes infernales la suben.',
  feerica: 'Crece con las historias y las hadas, y suele ser mayor que otras auras. Aparece en sitios remotos y salvajes, no en ciudades llenas de gente.'
};

/* onUse(tipo, nivel, lugar) */
function auraReferencia(onUse) {
  const box = h('details', { class: 'aura-ref' }, [h('summary', { text: 'Referencia: auras habituales y tabla de reinos' })]);
  box.appendChild(h('p', { class: 'fh', text: 'La mayoría de las auras van de 1 a 5, las muy intensas de 6 a 9, y un 10 suele ser la puerta al reino. Muchas zonas no tienen aura (son mundanas).' }));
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
  box.appendChild(h('p', { class: 'fh', text: 'Los medios se redondean hacia arriba. En un aura de otro reino se tira un dado de pifia más por punto de aura (el reino Divino no se resiente de otras auras). Ejemplo: aura divina 3 y magia hermética = ' + realmMod('divina', 3, 'magica') + '.' }));
  return box;
}

/* Vis contaminada (pp. 275-276): la vis de un aura que no es mágica puede venir manchada por ella. Un movimiento de vis lleva su origen
   (v.reino); lo que queda en la reserva de cada reino es lo que entró menos lo que salió con ese mismo origen. */
const VIS_REINOS = [['', 'Mágica (limpia)'], ['feerica', 'Feérica'], ['divina', 'Divina'], ['infernal', 'Infernal']];
const VIS_NOM = { feerica: 'feérica', divina: 'divina', infernal: 'infernal' };
const VIS_AVISO = {
  feerica: 'Suele ser segura para los magi, aunque a veces tiene extraños efectos secundarios; no suele distorsionar los hechizos ni dañar a quien la usa.',
  divina: 'Pone nerviosos a la mayoría de los magi: recolectarla puede molestar a la Iglesia y emplearla es casi un sacrilegio que puede atraer un castigo divino.',
  infernal: 'Todo magus sensato la evita: tuerce los logros hacia el mal y corrompe la personalidad. Como poco, duplica los dados de pifia al lanzar hechizos y obliga a tirar en la tabla de Resultados Extraordinarios al usarla en objetos encantados.'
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
