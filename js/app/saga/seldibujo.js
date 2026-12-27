/* Los desplegables de Voz y de Gestos al lanzar un hechizo, con un dibujo de cada tipo (una lista del navegador no admite dibujos).
   selDibujo(rótulo, [[valor, texto]…], dibujos en el mismo orden, valor, onChange(valor), colores?). Da el elemento; su pon(valor) lo cambia. Usa el aspecto de «.tema-*». */
import { h } from '../base.js';

const SV = d => '<svg viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
// una cabeza de perfil: lo que cambia es la boca y lo que sale de ella
const CABEZA = '<path d="M11 37v-7C6 28 3 23 3 17 3 9 9 4 16 4s12 5 12 11l3 6h-3v1M28 29c-1 2-3 2-6 2v6"/>';
const BOCA_ABIERTA = '<path d="M28 22l-6 3.500 6 4z" fill="currentColor"/>';
const BOCA = '<path d="M28 25.500h-5"/>';
const VOCES = [
  SV(CABEZA + BOCA_ABIERTA + '<path d="M33 20q3 5.500 0 11M37.500 16q5.500 9.500 0 19M42 12q8 13.500 0 27"/>'),   // atronadora
  SV(CABEZA + BOCA_ABIERTA + '<path d="M33 20q3 5.500 0 11M37.500 17q5 8.500 0 17"/>'),   // firme
  SV(CABEZA + BOCA + '<path d="M33 22q2 3.500 0 7" stroke-dasharray="1.500 3"/>'),   // tenue
  SV(CABEZA + BOCA + '<path d="M34 20l10 11M44 20L34 31"/>')   // sin voz
];
// una figura de frente: lo que cambia son los brazos
const CUERPO = '<circle cx="24" cy="9" r="4.500"/><path d="M24 14v13M24 27l-6 11M24 27l6 11"/>';
const GESTOS_D = [
  SV(CUERPO + '<path d="M24 18l-9-3-5-11M24 18l9-3 5-11M5 7q-3 6 0 12M43 7q3 6 0 12M9 1l-3 1M39 1l3 1"/>'),   // vigorosos
  SV(CUERPO + '<path d="M24 18l-9 3-3-10M24 18l9 3 3-10M7 14q-2 4 0 8M41 14q2 4 0 8"/>'),   // vehementes
  SV(CUERPO + '<path d="M24 18l-6 9M24 18l7 5 5-3M39 17q2 2 1 5" />'),   // sutiles
  SV(CUERPO + '<path d="M24 17l-5 4v8M24 17l5 4v8M36 4l8 8M44 4l-8 8"/>')   // sin gestos
];

function selDibujo(rotulo, lista, dibujos, valor, onChange, colores) {
  let actual = valor, ops = [];
  const foto = i => h('span', { class: 'vg-ic', 'aria-hidden': 'true', style: colores ? 'color:' + colores[i] : null, html: dibujos[i] });
  const btn = h('button', { type: 'button', class: 'tema-b vg-b', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', onclick: () => (menu.hidden ? abre() : cierra(true)) });
  const menu = h('div', { class: 'tema-m vg-m', role: 'listbox', 'aria-label': rotulo, popover: 'manual', hidden: true });
  const el = h('div', { class: 'vg-sel' }, [btn, menu]);
  const cara = () => {
    const i = Math.max(0, lista.findIndex(([v]) => v === actual));
    btn.replaceChildren(foto(i), h('span', { class: 'tema-n', text: lista[i][1] }));
    btn.setAttribute('aria-label', rotulo + ': ' + lista[i][1]);
  };
  // debajo del botón; si no cabe, encima
  const sitio = () => {
    const r = btn.getBoundingClientRect(), ab = innerHeight - r.bottom - 12, ar = r.top - 12, sube = ab < 240 && ar > ab, w = Math.max(r.width, 250);
    Object.assign(menu.style, { width: w + 'px', left: Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px', maxHeight: (sube ? ar : ab) + 'px',
      top: sube ? 'auto' : r.bottom + 4 + 'px', bottom: sube ? innerHeight - r.top + 4 + 'px' : 'auto' });
  };
  const fuera = e => { if (!el.isConnected || !el.contains(e.target)) cierra(false); };
  const mueve = e => { if (!el.isConnected || !menu.contains(e.target)) cierra(false); };
  function abre() {
    ops = lista.map(([v, t], i) => h('button', { type: 'button', role: 'option', tabindex: '-1', class: 'tema-o', 'aria-selected': String(v === actual),
      onclick: () => { cierra(true); if (v !== actual) { actual = v; cara(); onChange(v); } } }, [foto(i), h('span', { class: 'tema-n', text: t })]));
    menu.replaceChildren(...ops);
    menu.hidden = false; if (menu.showPopover) menu.showPopover(); sitio(); btn.setAttribute('aria-expanded', 'true');
    (ops.find(b => b.getAttribute('aria-selected') === 'true') || ops[0]).focus();
    document.addEventListener('mousedown', fuera, true); document.addEventListener('scroll', mueve, true); window.addEventListener('resize', mueve);
  }
  function cierra(foco) {
    if (menu.hidden) return;
    if (menu.hidePopover && menu.isConnected) menu.hidePopover();
    menu.hidden = true; btn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('mousedown', fuera, true); document.removeEventListener('scroll', mueve, true); window.removeEventListener('resize', mueve);
    if (foco) btn.focus();
  }
  el.addEventListener('keydown', e => {
    if (menu.hidden) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); abre(); } return; }
    const i = ops.indexOf(document.activeElement), va = { ArrowDown: Math.min(ops.length - 1, i + 1), ArrowUp: Math.max(0, i - 1), Home: 0, End: ops.length - 1 }[e.key];
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cierra(true); }
    else if (e.key === 'Tab') cierra(true);
    else if (va != null) { e.preventDefault(); ops[va].focus(); }
  });
  el.pon = v => { actual = v; cara(); };
  cara();
  return el;
}

export { GESTOS_D, VOCES, selDibujo };
