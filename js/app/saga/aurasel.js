/* El aura con la que se lanza, en «Propiedades de lanzamiento»: dibujada como en el editor de alianzas (auravis.js), con su reino y su nivel.
   Siempre dice de dónde sale: la que ha puesto el máster en la escena, la de la alianza (si el máster no ha puesto ninguna) o la que ha
   elegido quien mira la ficha, que puede volver a la otra.
   auraSel(pj, c, elegida, onChange(elegida|null)) da { el, mod(), txt() }; elegida: { tipo, nivel } o null. */
import { h } from '../base.js';
import { AURA_TIPOS, auraNow, magiaAura, magiaAuraTxt, sgn } from './rules.js';
import { auraVis } from './auravis.js';

const LADO = 104;   // the side of the drawing, in px (styles.css, .au-sel .av-svg)
function auraSel(pj, c, elegida, onChange) {
  let mia = elegida;
  const dada = auraNow();
  const actual = () => mia || { tipo: dada.tipo, nivel: dada.nivel };
  const res = () => magiaAura(pj, c, mia || dada);
  const vis = auraVis();
  const tipo = h('select', { 'aria-label': 'Reino del aura' }, AURA_TIPOS.map(([k, n]) => h('option', { value: k, text: n })));
  const nivel = h('input', { type: 'number', min: '0', max: '10', step: '1', inputmode: 'numeric', class: 'aura-in', 'aria-label': 'Nivel del aura' });
  const paso = d => h('button', { type: 'button', class: 'au-paso', 'aria-label': d < 0 ? 'Bajar el aura' : 'Subir el aura', onclick: () => pon(actual().tipo, actual().nivel + d) }, d < 0 ? '−' : '+');
  const origen = h('span', { class: 'au-origen' }), vuelve = h('button', { type: 'button', class: 'lnk', onclick: () => { mia = null; pinta(); onChange(mia); } });
  const suma = h('small', { class: 'fh' });
  function pinta() {
    const a = actual(), r = res();
    vis.update({ nivel: a.nivel, tipo: a.tipo, enRegio: false, regiones: [] });
    // the drawing fills its small box: less of the empty margin around the star (the stronger the aura, the wider the view)
    const svg = vis.el.querySelector('svg'), medio = 80 + 70 * Math.min(1, a.nivel / 10);
    svg.setAttribute('viewBox', [150 - medio, 150 - medio, 2 * medio, 2 * medio].join(' '));
    svg.querySelector('.av-num').style.fontSize = Math.round(30 * 2 * medio / LADO) + 'px';   // (30 px on screen)
    tipo.value = a.tipo;
    if (document.activeElement !== nivel) nivel.value = String(a.nivel);
    const de = mia ? 'mia' : dada.escena ? 'master' : 'alianza';
    origen.dataset.de = de;
    origen.textContent = mia ? 'Elegida por ti' : dada.escena ? 'Puesta por el máster' + (dada.lugar ? ': ' + dada.lugar : '') : 'La de la alianza (el máster no ha puesto otra)';
    vuelve.hidden = !mia;
    vuelve.textContent = 'Volver a la ' + (dada.escena ? 'del máster' : 'de la alianza') + ' (' + dada.nivel + ')';
    suma.textContent = (r.lore || r.afin || r.reino !== 'magica' ? magiaAuraTxt(r) : sgn(r.mod)) + ' a sus totales' + (r.botch ? ' · ' + r.botch + ' dados de pifia más' : '');
  }
  // the same as the one given is not a choice of one's own
  function pon(t, n) {
    n = Math.max(0, Math.min(10, Math.round(Number(n) || 0)));
    mia = t === dada.tipo && n === dada.nivel ? null : { tipo: t, nivel: n };
    pinta(); onChange(mia);
  }
  tipo.addEventListener('change', () => pon(tipo.value, actual().nivel));
  nivel.addEventListener('input', () => { if (nivel.value !== '') pon(actual().tipo, nivel.value); });
  nivel.addEventListener('blur', () => { nivel.value = String(actual().nivel); });
  const el = h('div', { class: 'au-sel' }, [vis.el, h('div', { class: 'au-datos' }, [origen,
    h('div', { class: 'au-ctl' }, [tipo, paso(-1), nivel, paso(1)]), suma, vuelve])]);
  pinta();
  return { el: el, mod: () => res().mod, txt: () => (!mia && dada.escena && dada.lugar ? dada.lugar + ', ' : '') + magiaAuraTxt(res()) + (mia ? ', elegida por ti' : '') };
}

export { auraSel };
