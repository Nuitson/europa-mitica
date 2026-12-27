/* Calculadoras de «Reinos de Poder: Feérico», grupo d (cap. 7, contar historias feéricas, pp. 136-143): CALC[id de pestaña] = () => [nodos].
   Solo hay algo que calcular en la trama: sacar al azar una de las treinta y seis situaciones dramáticas (data/rf-d.json). */
import { h } from '../base.js';

/* un número del 0 a n-1 al azar, sin sesgo */
function azar(n) {
  const a = new Uint32Array(1), tope = Math.floor(4294967296 / n) * n;
  do crypto.getRandomValues(a); while (a[0] >= tope);
  return a[0] % n;
}

function situacion() {
  const out = h('div', { 'aria-live': 'polite' });
  const boton = h('button', { type: 'button', class: 'btn', onclick: async () => {
    let filas;
    try {
      const d = await (await fetch('data/rf-d.json')).json();
      filas = d.sec.find(s => s.id === 'd-trama').bloques.find(b => b.tabla).tabla.filas;
    } catch (e) { out.replaceChildren(h('p', { text: 'No se pudo cargar la tabla.' })); return; }
    const f = filas[azar(filas.length)];
    out.replaceChildren(h('p', null, [h('b', { text: f[0] + ': ' }), f[1]]));
  } }, 'Sacar una situación al azar');
  return h('section', null, [h('h3', { class: 'm-sub', text: 'Situación dramática al azar (p. 140)' }), h('div', { class: 'actions' }, boton), out]);
}

export const CALC = {
  'd-trama': () => [situacion()],
};
