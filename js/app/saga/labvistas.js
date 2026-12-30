/* Las dos maneras de ver y hacer un laboratorio, en la ficha y en su editor (laboratory.js): «Plano» (labplano.js, en 2D y 3D, con sus
   listas) y «Casillas» (labplanocas.js y labcasillas.js, como un inventario). El laboratorio es el mismo: solo cambia cómo se enseña.
   La elegida se recuerda en este navegador. */
import { h, load, store } from '../base.js';
import { KEYP } from './state.js';

const CLAVE = KEYP + 'lab-vista', VISTAS = [['plano', 'Plano'], ['casillas', 'Casillas']];
const enCasillas = () => load(CLAVE) === 'casillas';
/* las pestañas; alCambiar: volver a pintar lo que depende de ellas */
function pestanasLab(alCambiar) {
  const el = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Cómo ver el laboratorio' });
  const pinta = () => el.replaceChildren(...VISTAS.map(([k, t]) => { const si = (k === 'casillas') === enCasillas();
    return h('button', { type: 'button', class: 'tab', role: 'tab', 'data-k': k, 'aria-selected': String(si), 'aria-current': si ? 'page' : null, onclick: () => { if (si) return; store(CLAVE, k); pinta(); el.querySelector('[data-k="' + k + '"]').focus(); alCambiar(); } }, t); }));
  pinta();
  return h('div', { class: 'tabs-wrap lab-vistas' }, [el]);
}

export { enCasillas, pestanasLab };
