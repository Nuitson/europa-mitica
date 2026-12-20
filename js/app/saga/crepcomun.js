/* Las piezas comunes de los asistentes de Crepúsculo: el de los magi (magiaasist.js) y los de las demás magias (crepusculos.js): los dados (con los «dados de verdad»
   que se apuntan a mano), las casillas numéricas, el aviso de un error de dados y el botón que anota los Puntos de Informidad. */
import { h } from '../base.js';
import { inp, toast } from './core.js';
import { estres } from './combate.js';
import { anotaInformidad } from './informidad.js';
import { canWrite } from './rules.js';

export const simple = () => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % 10 + 1; };
export const caras = d => d.caras.join(' → ') + (d.caras.length > 1 ? ' = ' + d.v : '');
export const ceros = d => (d.pifia ? (d.dados || []).filter(n => n === 0).length : 0);
export const nota = t => h('p', { class: 'fh', text: t });
export const salida = () => h('p', { class: 'note', 'aria-live': 'polite' });
/* un dado de estrés con pifia y n dados de pifia (0 o menos: no puede pifiar) */
export function estresN(n) { const d = estres(Math.max(1, n)); if (n < 1 && d.pifia) { d.pifia = false; d.txt += ' (sin dados de pifia)'; } return d; }
/* los dados de verdad: las caras que has sacado, en orden («1 1 6»: dos unos y un 6 = 24). Vacío: null (tira la web). Si sale 0 en un dado de
   estrés, los que siguen son los dados de pifia («0 3 0»). plano: el dado del rival (sin pifia: el 0 vale 10). Si algo no cuadra, lanza un Error con lo que falta. */
export function dadosDe(txt, plano) {
  const t = String(txt || '').trim();
  if (!t) return null;
  const n = t.split(/[^0-9]+/).filter(Boolean).map(Number);
  if (!n.length) throw new Error('Escribe las caras de los dados o el resultado final.');
  // un solo número de más de 10 es el resultado final del dado de estrés (con los dobles puede llegar a 20, 48, 96…): vale tal cual
  if (n.length === 1 && n[0] > 10) return { v: n[0], caras: [n[0]], pifia: false, txt: String(n[0]) };
  if (n.some(x => x > 10)) throw new Error('Las caras van de 0 a 10: «' + t + '» no vale. Si ya tienes el resultado final del dado (24, 96…), escribe solo ese número.');
  if (n[0] === 0 && !plano) {
    const pif = n.slice(1);
    if (!pif.length) throw new Error('Salió un 0: apunta también los dados de pifia («0 3 0»).');
    return { v: 0, caras: [0], pifia: pif.some(x => x === 0), dados: pif, txt: '0' + (pif.some(x => x === 0) ? ' · pifia (' + pif.join(', ') + ')' : ' · sin pifia (' + pif.join(', ') + ')') };
  }
  let x = 1, i = 0, r = n[0];
  const caras = [r];
  while (r === 1) {
    x *= 2;
    if (++i >= n.length) throw new Error('Salió un 1: se dobla y se tira otra vez; apunta el dado siguiente («1 6»).');
    r = n[i]; caras.push(r);
    if (r === 0) r = 10;
  }
  if (i < n.length - 1) throw new Error('Sobran dados: solo se sigue tirando mientras sale 1.');
  return { v: x * (r === 0 ? 10 : r), caras: caras, pifia: false, txt: caras.join(' → ') + (caras.length > 1 ? ' = ' + x * (r === 0 ? 10 : r) : '') };
}
export const simpleDe = txt => {
  const t = String(txt || '').trim();
  if (!t) return null;
  const v = Number(t);
  if (!Number.isInteger(v) || v < 0 || v > 10) throw new Error('El dado simple va de 1 a 10 (el 0 vale 10).');
  return v || 10;
};
/* una casilla numérica con su rótulo */
export function num(label, val, on, attrs) {
  const i = inp(val == null ? '' : String(val), v => on(v), Object.assign({ type: 'number', inputmode: 'numeric', style: 'width:5.5em', 'aria-label': label }, attrs || {}));
  return { el: h('label', { class: 'fh' }, [label + ' ', i]), i: i };
}

/* lo que sale mal al leer los dados de verdad se dice con un aviso y no sigue (false) */
export const lee = fn => { try { return fn(); } catch (e) { toast(e.message); return false; } };
/* la casilla de texto de un dado de verdad: F[k] guarda lo que se escribe */
export const cajaDado = (F, k, label, ph) => h('label', { class: 'fh' }, [label + ' ', inp(F[k] == null ? '' : F[k], v => { F[k] = v; }, { style: 'width:8.5em', placeholder: ph, 'aria-label': label })]);
/* el bloque «Dados de verdad» con sus casillas */
export const dadosVerdad = cajas => h('details', { class: 'vdr', open: true }, [h('summary', { text: 'Dados de verdad (opcional)' }),
  h('p', { class: 'fh', text: 'Si tiras dados físicos, apunta aquí las caras en orden (con espacios): «1 1 6» son dos unos y un 6 (= 24); si sale 0, apunta después los dados de pifia («0 3 0»). Si ya tienes el resultado final del dado de estrés (puede pasar de 10: 24, 48, 96…), escribe solo ese número. Lo que dejes vacío lo tira la web.' }),
  h('div', { class: 'fld-row' }, cajas)]);
/* «Anotar N puntos de Informidad» (a la estación en curso); no sale sin permiso o sin puntos */
export function botonInformidad(id, n, nota, texto) {
  if (!canWrite() || !id || !(n > 0)) return null;
  const b = h('button', { type: 'button', class: 'btn ghost' }, texto || 'Anotar ' + n + (n === 1 ? ' punto' : ' puntos') + ' de Informidad');
  b.addEventListener('click', async () => { b.disabled = true; if (!(await anotaInformidad(id, n, nota))) b.disabled = false; });
  return b;
}
