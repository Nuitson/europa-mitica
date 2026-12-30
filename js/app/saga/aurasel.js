/* El aura con la que se lanza, en «Propiedades de lanzamiento»: dibujada como en el editor de alianzas (auravis.js), con su reino y su nivel.
   Siempre dice de dónde sale: la que ha puesto el máster en la escena, la de la alianza (si el máster no ha puesto ninguna) o la que ha
   elegido quien mira la ficha, que puede volver a la otra. Los controles para cambiarla se abren y se cierran con «Editar» / «Listo».
   Cuál es el aura solo lo ve el máster (saberlo pide un hechizo) mientras no la revele (auraOculta, rules.js): los jugadores ven un
   astro gris con «?», salvo la que elijan ellos.
   auraSel(pj, c, elegida, onChange(elegida|null)) da { el, mod(), txt(), secreta() }; elegida: { tipo, nivel } o null. */
import { h } from '../base.js';
import { AURA_TIPOS, auraNow, auraOculta, magiaAura, magiaAuraTxt } from './rules.js';
import { auraVis, DESCONOCIDA } from './auravis.js';

const LADO = 104;   // the side of the drawing, in px (styles.css, .au-sel .av-svg)
function auraSel(pj, c, elegida, onChange) {
  let mia = elegida;
  const dada = auraNow();
  const actual = () => mia || { tipo: dada.tipo, nivel: dada.nivel };
  const res = () => magiaAura(pj, c, mia || dada);
  const sabe = !auraOculta(), secreta = () => !sabe && !mia;
  const vis = auraVis(), oculta = h('div', { class: 'av', html: DESCONOCIDA });
  const tipo = h('select', { 'aria-label': 'Reino del aura' }, (sabe ? [] : [['', 'Sin saber']]).concat(AURA_TIPOS).map(([k, n]) => h('option', { value: k, text: n })));
  const nivel = h('input', { type: 'number', min: '0', max: '10', step: '1', inputmode: 'numeric', class: 'aura-in', 'aria-label': 'Nivel del aura' });
  const paso = d => h('button', { type: 'button', class: 'au-paso', 'aria-label': d < 0 ? 'Bajar el aura' : 'Subir el aura', onclick: () => pon(base().tipo, base().nivel + d) }, d < 0 ? '−' : '+');
  // what the controls start from: never the aura that is not known
  const base = () => (secreta() ? { tipo: 'magica', nivel: 0 } : actual());
  const origen = h('span', { class: 'au-origen' }), vuelve = h('button', { type: 'button', class: 'lnk', onclick: () => { mia = null; pinta(); onChange(mia); } });
  // the controls stay behind «Editar».
  let abierto = false;
  const editar = h('button', { type: 'button', class: 'btn ghost au-editar', onclick: () => { abierto = !abierto; pinta(); } });
  function ponDibujo(a) {
    vis.update({ nivel: a.nivel, tipo: a.tipo, enRegio: false, regiones: [] });
    // the drawing fills its small box: less of the empty margin around the star (the stronger the aura, the wider the view)
    const svg = vis.el.querySelector('svg'), medio = 80 + 70 * Math.min(1, a.nivel / 10);
    svg.setAttribute('viewBox', [150 - medio, 150 - medio, 2 * medio, 2 * medio].join(' '));
    svg.querySelector('.av-num').style.fontSize = Math.round(30 * 2 * medio / LADO) + 'px';   // (30 px on screen)
  }
  function pinta() {
    const a = actual(), sec = secreta();
    vis.el.hidden = sec; oculta.hidden = !sec;
    if (!sec) ponDibujo(a);
    tipo.value = sec ? '' : a.tipo;
    nivel.placeholder = sec ? '?' : '';
    if (document.activeElement !== nivel) nivel.value = sec ? '' : String(a.nivel);
    const de = mia ? 'mia' : dada.escena ? 'master' : 'alianza';
    origen.dataset.de = de;
    origen.textContent = mia ? 'Elegida por ti' : dada.escena ? 'Puesta por el máster' + (dada.lugar ? ': ' + dada.lugar : '') : 'La de la alianza (el máster no ha puesto otra)';
    ctl.hidden = !abierto;
    editar.textContent = abierto ? 'Listo' : 'Editar';
    editar.setAttribute('aria-label', abierto ? 'Listo: cerrar los controles del aura' : 'Editar el aura');
    editar.setAttribute('aria-expanded', String(abierto));
    vuelve.hidden = !mia || !abierto;
    vuelve.textContent = 'Volver a la ' + (dada.escena ? 'del máster' : 'de la alianza') + (sabe ? ' (' + dada.nivel + ')' : '');
  }
  // the same as the one given is not a choice of one's own
  function pon(t, n) {
    n = Math.max(0, Math.min(10, Math.round(Number(n) || 0)));
    // (if it is not known, it always is: saying that it is the same would give it away)
    mia = !t || (sabe && t === dada.tipo && n === dada.nivel) ? null : { tipo: t, nivel: n };
    pinta(); onChange(mia);
  }
  tipo.addEventListener('change', () => pon(tipo.value, base().nivel));
  nivel.addEventListener('input', () => { if (nivel.value !== '') pon(base().tipo, nivel.value); });
  nivel.addEventListener('blur', () => { nivel.value = secreta() ? '' : String(actual().nivel); });
  const ctl = h('div', { class: 'au-ctl' }, [tipo, paso(-1), nivel, paso(1)]);
  const el = h('div', { class: 'au-sel' }, [vis.el, oculta, h('div', { class: 'au-datos' }, [origen, ctl, vuelve]), editar]);
  pinta();
  return { el: el, mod: () => res().mod, secreta: secreta, txt: () => secreta() ? 'la sabe el máster' : (!mia && dada.escena && dada.lugar ? dada.lugar + ', ' : '') + magiaAuraTxt(res()) + (mia ? ', elegida por ti' : '') };
}

export { auraSel };
