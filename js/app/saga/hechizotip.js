/* Un hechizo en las listas de una estación (labwork.js):
   - chipsTefo(t): los símbolos de su Técnica y su Forma, con el color de cada Arte (sin enlace: van dentro de una casilla que se pulsa).
   - filtroArtes(rotulo, artes, valor, onChange): los botones para filtrar por Técnica o por Forma, con su símbolo y su color.
   - conDescripcion(el, t): al pasar el ratón por el (o al llegar con el teclado) sale la descripción del hechizo; ocultaDescripcion() la quita. */
import { ABBR, artOf, artVar, h } from '../base.js';
import { spellCat } from '../info.js';

const clase = a => 'art art-' + ABBR[a].toLowerCase();
const chip = (a, txt) => h('span', { class: clase(a), style: '--a:' + artVar(a), title: a }, txt || a);
const chipsTefo = t => h('span', { class: 'hz-artes' }, [artOf(t.tec), artOf(t.forma)].filter(Boolean).map(a => chip(a)));

/* one of those buttons ('' is «Todas») */
const botonArte = (a, puesto, fn) => h('button', { type: 'button', class: a ? clase(a) + ' fil-b' : 'art fil-b', style: a ? '--a:' + artVar(a) : '--a:var(--ink-2)', 'aria-pressed': puesto ? 'true' : 'false', onclick: fn }, a || 'Todas');
function filtroArtes(rotulo, artes, valor, onChange) {
  // (pressing the one that is on goes back to all of them)
  const botones = [''].concat(artes).map(a => botonArte(a, a === valor, () => { valor = a === valor ? '' : a; botones.forEach(b => b.setAttribute('aria-pressed', b._a === valor ? 'true' : 'false')); onChange(valor); }));
  botones.forEach((b, i) => { b._a = i ? artes[i - 1] : ''; });
  return h('div', { class: 'fld' }, [h('span', { class: 'fl', text: rotulo }), h('div', { class: 'art-fila', role: 'group', 'aria-label': 'Filtrar por ' + rotulo }, botones)]);
}

/* the text of a spell: its own or the catalogue's (paragraphs), and what the text of the library leaves unsaid ('' if nobody has it) */
function descripcionDe(t) {
  const cat = spellCat(t), propia = String(t.desc || '').trim();
  return { txt: propia || String((cat && cat.desc) || '').trim(), base: !propia && cat && cat.base ? String(cat.base) : '', cat: cat };
}

/* ---------- the box with the description: one for the page, over the windows, next to what it describes */
let POP = null, DE = null;
function ocultaDescripcion() { if (POP) POP.hidden = true; DE = null; }
function contenido(t) {
  const cat = spellCat(t), propia = String(t.desc || '').trim(), nota = String(t.nota || '').trim(), dato = k => t[k] || (cat && cat[k]) || '';
  const desc = propia || String((cat && cat.desc) || '').trim(), rdt = [dato('alc'), dato('dur'), dato('obj')].filter(Boolean).join(' · ');
  const parrafos = s => s.split(/\n+/).filter(x => x.trim()).map(x => h('p', { text: x.trim() }));
  return [h('b', { text: t.n || 'Sin nombre' }),
    h('div', { class: 'hz-pop-h' }, [chipsTefo(t), h('span', { class: 'info-lv', text: 'nivel ' + (t.nivel || '?') }), rdt ? h('span', { class: 'hz-pop-r', text: rdt }) : null, t.ritual || (cat && cat.rit) ? h('span', { class: 'hz-pop-r', text: 'ritual' }) : null]),
    ...(desc ? parrafos(desc) : [h('p', { class: 'fh', text: 'Este hechizo no está en el catálogo y su texto no trae descripción.' })]),
    ...(t.dominio ? [h('p', { class: 'fh', text: 'Dominado: ' + t.dominio })] : []),
    ...(nota && nota !== desc ? [h('p', { class: 'fh', text: 'Nota: ' + nota })] : [])];
}
function muestra(el, pinta) {
  if (DE === el) return;
  if (!POP) {
    POP = h('div', { class: 'hz-pop', id: 'hz-pop', role: 'tooltip', hidden: true });
    // what moves or closes what it describes takes it away
    ['scroll', 'resize', 'hashchange'].forEach(ev => window.addEventListener(ev, ocultaDescripcion, true));
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape') ocultaDescripcion(); });
  }
  document.body.appendChild(POP);
  DE = el;
  POP.replaceChildren(...pinta());
  POP.classList.toggle('larga', POP.textContent.length > 900);
  POP.hidden = false;
  const r = el.getBoundingClientRect(), w = POP.offsetWidth, alto = POP.offsetHeight, W = window.innerWidth, H = window.innerHeight;
  // under it; if it does not fit, above; if neither, where it is seen whole
  const y = r.bottom + 6 + alto <= H - 8 ? r.bottom + 6 : r.top - 6 - alto >= 8 ? r.top - 6 - alto : Math.max(8, H - 8 - alto);
  POP.style.left = Math.max(8, Math.min(r.left + 28, W - w - 8)) + 'px';
  POP.style.top = y + 'px';
}
// the same box for anything else: pinta() gives what it says
function conCaja(el, pinta) {
  el.addEventListener('pointerenter', ev => { if (ev.pointerType !== 'touch') muestra(el, pinta); });
  el.addEventListener('pointerleave', () => { if (DE === el) ocultaDescripcion(); });
  // (only with the keyboard: a click also gives the focus)
  el.addEventListener('focusin', ev => { if (ev.target.matches(':focus-visible')) muestra(el, pinta); });
  el.addEventListener('focusout', () => { if (DE === el) ocultaDescripcion(); });
  const foco = el.querySelector('input, button');
  if (foco) foco.setAttribute('aria-describedby', 'hz-pop');
  return el;
}
const conDescripcion = (el, t) => conCaja(el, () => contenido(t));

export { botonArte, conCaja, chipsTefo, conDescripcion, descripcionDe, filtroArtes, ocultaDescripcion };
