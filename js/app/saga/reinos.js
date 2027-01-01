/* El dibujo de cada reino de aura (mágica, feérica, divina, infernal), en toda la web. Todo desplegable cuyas opciones son reinos se
   cambia solo por uno con dibujos (seldibujo.js): el <select> sigue ahí, escondido, con su valor y sus avisos de cambio, así que ninguna
   pantalla tiene que saber nada. Donde ya manda desplegable.js (.con-dd), los pone él. iconoReino(k) da el dibujo suelto, para un botón. */
import { h } from '../base.js';
import { selDibujo } from './seldibujo.js';

const SV = d => '<svg viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
const DIBUJOS = {
  '': SV('<circle cx="24" cy="20" r="12" stroke-dasharray="3 4"/>')
};
'magica feerica divina infernal'.split(' ').forEach(k => {
  DIBUJOS[k] = '<svg viewBox="0 0 480 480" aria-hidden="true" focusable="false"><use href="img/iconos-ui.svg#' + 'r-' + k + '"/></svg>';
});
const COLOR = { magica: '#5b8be0', feerica: '#3fae72', divina: '#c79a1d', infernal: '#d0493d', '': 'var(--ink-3)' };

function iconoReino(k) {
  return h('span', { class: 'rn-ico', 'aria-hidden': 'true', style: 'color:' + COLOR[k || ''], html: DIBUJOS[k || ''] });
}

// ¿sus opciones son reinos? (dos o más, y aparte como mucho las de «ninguno»)
const deReinos = s => { const v = [...s.options].map(o => o.value).filter(Boolean); return v.length >= 2 && v.every(k => DIBUJOS[k]); };
const nativo = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
const HECHOS = new WeakMap();   // select → su desplegable

function pinta(s) {
  const viejo = HECHOS.get(s);
  const ops = [...s.options].map(o => [o.value, o.textContent]);
  const rotulo = s.getAttribute('aria-label') || ((s.closest('label, .fld') || {}).firstChild || {}).textContent || 'Reino';
  const dd = selDibujo(String(rotulo).trim(), ops, ops.map(([v]) => DIBUJOS[v]), nativo.get.call(s), v => {
    nativo.set.call(s, v);
    s.dispatchEvent(new Event('input', { bubbles: true }));
    s.dispatchEvent(new Event('change', { bubbles: true }));
  }, ops.map(([v]) => COLOR[v]));
  dd.classList.add('rn-sel');
  if (viejo) viejo.replaceWith(dd); else s.before(dd);
  HECHOS.set(s, dd);
  estado(s);
}
const estado = s => { const dd = HECHOS.get(s); if (dd) { dd.hidden = s.hidden; dd.firstChild.disabled = s.disabled; } };
function mejora(s) {
  if (HECHOS.has(s) || s.multiple || !s.parentNode || s.closest('.con-dd') || !deReinos(s)) return;
  // a value set from the code shows in the drawing too
  Object.defineProperty(s, 'value', { configurable: true, get() { return nativo.get.call(this); }, set(v) { nativo.set.call(this, v); const dd = HECHOS.get(this); if (dd) dd.pon(nativo.get.call(this)); } });
  s.classList.add('rn-oculto');
  if (s.previousElementSibling && s.previousElementSibling.classList.contains('rn-sel')) s.previousElementSibling.remove();   // (a copied select brings the old drawing)
  pinta(s);
  new MutationObserver(ms => { if (ms.some(m => m.type === 'childList')) pinta(s); else estado(s); }).observe(s, { childList: true, attributes: true, attributeFilter: ['hidden', 'disabled'] });
}
const recorre = n => { if (n.nodeType !== 1) return; if (n.tagName === 'SELECT') mejora(n); else n.querySelectorAll('select').forEach(mejora); };
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(recorre))).observe(document.body, { childList: true, subtree: true });
recorre(document.body);

export { iconoReino };
