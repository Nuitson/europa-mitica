/* Calculadoras de «Aprendices», grupo d (cap. 5, Adolescentia, pp. 37-48): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   La ayuda en el laboratorio, el juego de guerra, la pérdida del Don y el Desafío del Aprendiz. */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';
import { simple } from './labasist.js';
import { anotaTirada } from './registrotiradas.js';

const pos = n => Math.max(0, Math.floor(n));
const tirada = (base, fd, si, no) => ({ base, pifia: 1, res: t => (t >= fd ? si : no), lineas: [linea('Sin el dado:', (sg(base) || '0') + ' contra ' + fd + '.')] });
const dado0 = () => simple() % 10; // dado del 0 al 9

/* método opcional para un aprendiz del director en una estación estresante (p. 44) */
function pierdeElDon() {
  const campo = h('input', { type: 'number', inputmode: 'numeric', value: '45', min: '0', style: 'width:5em', 'aria-label': 'Total de Laboratorio del parens' });
  const out = h('p', { 'aria-live': 'polite' });
  const boton = h('button', { type: 'button', class: 'btn', onclick: () => {
    const n = Math.min(100, Math.ceil(Math.max(0, Number(campo.value) || 0) / 10)), d = dado0();
    const extra = d ? [] : Array.from({ length: n }, dado0), pierde = extra.includes(0);
    anotaTirada({ n: 'Pérdida del Don', tipo: 'simple', dados: [d, ...extra], total: d });
    out.textContent = d ? 'Dado: ' + d + '. Conserva el Don.'
      : 'Dado: 0. Dados de pifia (' + n + '): ' + (extra.join(', ') || 'ninguno') + '. ' + (pierde ? 'Pierde el Don.' : 'Conserva el Don.');
  } }, 'Tirar');
  return h('section', null, [h('h3', { class: 'm-sub', text: 'Pérdida del Don, opcional (p. 44)' }),
    h('p', { class: 'fh', text: 'Solo aprendices del director, en cada estación estresante de laboratorio. Dados de pifia: Total de Laboratorio / 10, hacia arriba.' }),
    h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, ['Total de Laboratorio del parens', campo]), h('div', { class: 'actions' }, boton), out]);
}

export const CALC = {
  'd-alianza': () => [
    calc('Ayuda del aprendiz en el laboratorio (pp. 41-42)', [
      { k: 'i', l: 'Inteligencia del aprendiz', v: 3 }, { k: 't', l: 'Teoría Mágica', v: 2, min: 0 }, { k: 'o', l: 'Virtudes y Defectos de laboratorio', v: 0 },
      { k: 'd', l: 'Días que falta en la estación', v: 11, min: 0 }, { k: 'x', l: 'Turbulencia incontrolada (mitad de la ayuda)', chk: true }], v => {
      const plena = v.i + v.t + v.o, falta = Math.max(0, pos(v.d) - 10);
      let ayuda = falta ? Math.max(0, plena - 10 * falta) : plena;
      if (v.x && ayuda > 0) ayuda = Math.floor(ayuda / 2);
      return { base: null, lineas: [linea('Suma al Total del parens:', sg(ayuda) || '0'),
        ...(falta ? [linea('Ausencia:', '−' + 10 * falta + ' a su ayuda (10 por cada día después del décimo).')] : [])] };
    }, 'Ejemplo (p. 41): 3 + 2, once días fuera: no aporta nada.'),
    calc('Abrir un objeto para encantarlo (p. 42)', [{ k: 'p', l: 'Peones de vis para abrirlo', v: 6, min: 0 }, { k: 't', l: 'Teoría Mágica del aprendiz', v: 3, min: 0 }], v => {
      const hace = Math.ceil(Math.max(0, v.p) / 2);
      return { base: null, lineas: [linea('Teoría Mágica necesaria:', hace + (v.t >= hace ? ': la tiene.' : ': no llega.'))] };
    }, 'La mitad de los peones; aquí, hacia arriba.'),
  ],
  'd-guerra': () => [
    calc('Asalto del juego Ager Belli (p. 43)', [{ k: 'i', l: 'Inteligencia', v: 1 }, { k: 'p', l: 'Precisión', v: 1, min: 0 }], v =>
      ({ base: v.i + v.p, pifia: 1, lineas: [linea('Sin el dado:', sg(v.i + v.p) || '0')] }), 'El total más alto gana el asalto; gana el juego quien llegue a cinco.'),
    calc('Mantener el Ager Belli y lanzar otro hechizo (p. 43)', [{ k: 's', l: 'Vitalidad', v: 1 }, { k: 'c', l: 'Concentración', v: 2, min: 0 }],
      v => tirada(v.s + v.c, 15, 'Mantiene el juego y lanza el segundo hechizo.', 'Pierde la concentración y el juego.')),
    pierdeElDon(),
  ],
  'd-desafio': () => [
    calc('Desafío del Aprendiz sin aventura (p. 46)', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 'h', l: 'Habilidad de la casa', v: 3, min: 0 }],
      v => tirada(v.i + v.h, 9, 'Supera el Desafío.', 'Un año más con su maestro (una pifia: algo terrible).')),
    calc('Aprendiz retenido demasiado tiempo (p. 45)', [{ k: 'a', l: 'Años de aprendizaje', v: 18, min: 0 }], v => {
      const a = pos(v.a), x = Math.max(0, a - 15);
      return { base: null, lineas: a > 20 ? [linea('Delito menor en muchos Tribunales:', 'declararlo mago y pagarle ' + dec(x) + ' torres de vis.')]
        : [linea('Sin castigo:', 'no pasa de 20 años.' + (x ? ' Si se castigara, serían ' + x + ' torres.' : ''))] };
    }, 'Una torre por cada año que pase de 15.'),
  ],
};
