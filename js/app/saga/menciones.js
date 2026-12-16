/* El selector que sale al escribir un signo en un texto, como al nombrar a alguien en WhatsApp (las escenas de una partida,
   saga/escenas.js): @ personaje, + lugar, * imagen, $ mapa. Se elige con un toque o con las flechas e Intro (Tab también);
   Escape lo cierra. El signo y lo escrito se cambian por el nombre elegido.

   menciones(textarea, opciones) → { caja, inserta(signo) }. opciones(signo, buscado) → [{ t, nota, nuevo, elige() → nombre }].
   caja es lo que hay que poner en la página (lleva dentro el textarea). */
import { h } from '../base.js';

const SIGNOS = '@+*$';

/* what is being typed after a sign: { desde, signo, q } or null. A sign counts when it starts a word, and what follows is a
   name: it begins with a letter (so «+3» or «3 * 2» open nothing), has no punctuation and no more than six words */
function escrito(ta) {
  const a = ta.selectionStart;
  if (a !== ta.selectionEnd) return null;
  const s = ta.value.slice(0, a);
  const i = Math.max(...[...SIGNOS].map(c => s.lastIndexOf(c)));
  if (i < 0 || (i > 0 && !/[\s(«“"'¿¡—]/.test(s[i - 1]))) return null;
  const q = s.slice(i + 1);
  if (q.length > 60 || /[\n.,;:!?)»]/.test(q) || (q && !/^\p{L}/u.test(q)) || q.trim().split(/\s+/).length > 6) return null;
  return { desde: i, signo: s[i], q: q };
}

/* where the character at i is, inside the textarea's box: a copy of the text with the same shape, measured */
const COPIA = ['boxSizing', 'width', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth',
  'borderLeftWidth', 'borderStyle', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'textTransform', 'wordSpacing', 'textIndent', 'tabSize'];
function sitio(ta, i) {
  const cs = window.getComputedStyle(ta), d = h('div', { 'aria-hidden': 'true' });
  COPIA.forEach(k => { d.style[k] = cs[k]; });
  Object.assign(d.style, { position: 'absolute', visibility: 'hidden', top: '0', left: '0', whiteSpace: 'pre-wrap', overflowWrap: 'break-word' });
  d.textContent = ta.value.slice(0, i);
  const m = h('span', { text: ta.value.slice(i, i + 1) || '.' });
  d.appendChild(m);
  ta.parentNode.appendChild(d);
  const r = { x: m.offsetLeft, y: m.offsetTop - ta.scrollTop, alto: m.offsetHeight };
  d.remove();
  return r;
}

let cuenta = 0;
function menciones(ta, opciones) {
  const lid = 'men-' + (++cuenta);
  const lista = h('ul', { class: 'men-lista', id: lid, role: 'listbox', 'aria-label': 'Apuntar en la escena', hidden: true });
  const caja = h('div', { class: 'men-caja' }, [ta, lista]);
  ta.setAttribute('aria-controls', lid);
  let t = null, items = [], sel = 0, cerrado = -1;   // cerrado: the sign Escape closed, not to open it again

  const cierra = () => { lista.hidden = true; t = null; items = []; ta.removeAttribute('aria-activedescendant'); };
  const marca = () => {
    [...lista.querySelectorAll('[role="option"]')].forEach((li, i) => li.setAttribute('aria-selected', i === sel ? 'true' : 'false'));
    const li = lista.querySelector('[aria-selected="true"]');
    if (li) { ta.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); }
  };
  function elige(i) {
    const o = items[i], m = t;
    if (!o || !m) return;
    const nombre = o.elige(), sigue = ta.value.slice(ta.selectionStart);
    ta.setRangeText(nombre + (/^[\s.,;:!?)»]/.test(sigue) ? '' : ' '), m.desde, ta.selectionStart, 'end');
    cierra();
    ta.focus();
  }
  function mira() {
    const m = escrito(ta);
    if (!m || m.desde === cerrado) { cierra(); if (!m) cerrado = -1; return; }
    const antes = t && t.desde === m.desde && t.q === m.q;
    t = m;
    items = opciones(m.signo, m.q.trim());
    if (!antes) sel = 0;
    sel = Math.min(sel, Math.max(0, items.length - 1));
    lista.replaceChildren(...(items.length ? items.map((o, i) => h('li', { id: lid + '-' + i, role: 'option', class: 'men-op' + (o.nuevo ? ' nuevo' : ''),
      onmousedown: e => e.preventDefault(), onclick: () => elige(i) }, [h('b', { text: o.t }), o.nota ? h('small', { text: o.nota }) : null]))
      : [h('li', { class: 'men-vacio', text: 'Escribe el nombre para añadirlo.' })]));
    lista.hidden = false;
    // under the line being written; above it when there is no room below in the box
    const p = sitio(ta, m.desde), bajo = p.y + p.alto + 4;
    lista.style.left = Math.max(0, Math.min(p.x, caja.clientWidth - lista.offsetWidth)) + 'px';
    lista.style.top = (bajo + lista.offsetHeight > ta.offsetHeight && p.y - lista.offsetHeight - 4 > -40 ? p.y - lista.offsetHeight - 4 : bajo) + 'px';
    marca();
  }
  ta.addEventListener('input', mira);
  ta.addEventListener('click', mira);
  ta.addEventListener('keyup', e => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) mira(); });
  ta.addEventListener('blur', cierra);
  ta.addEventListener('keydown', e => {
    if (lista.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrado = t.desde; cierra(); return; }   // not the window's
    if (!items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length; marca(); return; }
    if ((e.key === 'Enter' && !e.shiftKey) || (e.key === 'Tab' && !e.shiftKey)) { e.preventDefault(); elige(sel); }
  });

  // for the buttons over the text: the sign at the cursor, with its space, and the list open
  function inserta(signo) {
    const a = ta.selectionStart, pre = ta.value.slice(0, a);
    ta.focus();
    ta.setRangeText((pre && !/\s$/.test(pre) ? ' ' : '') + signo, a, ta.selectionEnd, 'end');
    cerrado = -1;
    mira();
  }
  return { caja: caja, inserta: inserta };
}

export { menciones };
