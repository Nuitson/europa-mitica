/* El dibujo de cada reino de aura (mágica, feérica, divina, infernal), en toda la web. Todo desplegable cuyas opciones son reinos se
   cambia solo por uno con dibujos (seldibujo.js): el <select> sigue ahí, escondido, con su valor y sus avisos de cambio, así que ninguna
   pantalla tiene que saber nada. Donde ya manda desplegable.js (.con-dd), los pone él. iconoReino(k) da el dibujo suelto, para un botón. */
import { h } from '../base.js';
import { selDibujo } from './seldibujo.js';

const SV = d => '<svg viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
const DIBUJOS = {
  // una estrella de poder en su círculo de rombos
  magica: SV('<path d="M24 6q2 12 14 14-12 2-14 14-2-12-14-14 12-2 14-14z"/><circle cx="24" cy="20" r="2.500" fill="currentColor"/><path d="M37 7l2 3-2 3-2-3zM11 27l2 3-2 3-2-3z"/>'),
  // una flor con su hoja
  feerica: SV('<circle cx="24" cy="16" r="3"/><path d="M24 13c-4-9 4-11 4-4M27 15c8-6 12 2 4 4M26 19c7 6 0 12-3 4M22 19c-7 6-12-1-4-4M21 15c-8-5-2-12 3-3M24 24v14M24 34c4-7 9-6 11-5-1 5-6 7-11 5"/>'),
  // una cruz con su halo y sus rayos
  divina: SV('<ellipse cx="24" cy="7" rx="8" ry="3"/><path d="M24 13v24M16 21h16M12 13l-4-3M36 13l4-3M10 24H5M38 24h5"/>'),
  // una llama con cuernos
  infernal: SV('<path d="M24 37c-8 0-11-6-9-12 1-3 3-4 4-7 1 3 2 4 3 4-1-6 2-10 5-13 0 6 3 8 5 12 1-1 2-2 2-4 3 4 3 9 1 13-2 5-6 7-11 7z"/><path d="M12 14Q6 11 7 3q3 7 9 7M36 14q6-3 5-11-3 7-9 7"/>'),
  '': SV('<circle cx="24" cy="20" r="12" stroke-dasharray="3 4"/>')
};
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
