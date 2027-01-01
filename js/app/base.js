/* Datos de la página, artes y utilidades comunes (h, esc, números, almacenamiento local). */
import { anadeGuias } from './guiasalianzas.js';

// js/gate.js loads data/*.json, joins the saga's own folder and leaves it all in window.EM_DATA before starting the page
const DATA = window.EM_DATA.data;
const LIBROS = window.EM_DATA.libros || { libros: {}, es: {} }; // PDFs of the books (libros/…) and the Spanish page of each entry
const IMG = window.EM_DATA.img;
const DOCS = {};
anadeGuias(DATA.docs);   // las «Nuevas Guías» de «Alianzas» en las guías de hechizos
DATA.docs.forEach(d => { DOCS[d.id] = d; });
const ARTS_T = ['Creo', 'Intellego', 'Muto', 'Perdo', 'Rego'];
const ARTS_F = ['Animal', 'Aquam', 'Auram', 'Corpus', 'Herbam', 'Ignem', 'Imaginem', 'Mentem', 'Terram', 'Vim'];
const ARTS = ARTS_T.concat(ARTS_F);
const ABBR = { Creo: 'Cr', Intellego: 'In', Muto: 'Mu', Perdo: 'Pe', Rego: 'Re', Animal: 'An', Aquam: 'Aq', Auram: 'Au',
  Corpus: 'Co', Herbam: 'He', Ignem: 'Ig', Imaginem: 'Im', Mentem: 'Me', Terram: 'Te', Vim: 'Vi' };
const ICON = {
  folder: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M1.5 3.5A1 1 0 0 1 2.5 2.5h3.6l1.5 1.6h5.9a1 1 0 0 1 1 1v7.4a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z"/></svg>',
  sheet: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="2.5" y="1.5" width="11" height="13" rx="1.5"/><path d="M2.5 5.5h11M2.5 9h11M2.5 12h11M6.5 5.5v9"/></svg>',
  ext: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 2H2v8h8V7M7 1.5h3.5V5M10.5 1.5 5.5 6.5"/></svg>',
  cube: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M10 2 17 6v8l-7 4-7-4V6z M3 6l7 4 7-4 M10 10v8"/></svg>',
  search: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="7" cy="7" r="5"/><path d="M11 11l3.5 3.5"/></svg>'
};

/* ---------------------------------------------------------------- helpers */
/* The Arts named in a text take their symbol and their colour, on the whole site: h() and br() pass every text through here.
   «PeVi», always; the full names («Creo Ignem», «vis de Vim»), only in short texts (not in the prose of the books). «Creo», «Animal»
   and «Corpus» are also ordinary words: not when an ordinary word follows (nor in «Empatía Animal», an Ability). The text itself does not change (textContent is the same). */
const RE_TEFO = /\b(Cr|In|Mu|Pe|Re)(An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi)\b/;
const RE_ARTES = new RegExp(RE_TEFO.source + '|\\b(?:(Creo|Animal|Corpus)(?! (?!(?:y|e|o|u|con|' + ARTS.join('|') + ')\\b)[A-Za-zÁÉÍÓÚÑáéíóúñ])|(' + ARTS.filter(a => !/^(Creo|Animal|Corpus)$/.test(a)).join('|') + '))\\b', 'g');
const RE_TEFOS = new RegExp(RE_TEFO.source, 'g'), LARGO = 160;
// (translated pages look for each text whole: there, only a text that is just an Art)
const TRADUCE = () => !!(window.EM_I18N && window.EM_I18N.modo !== 'hibrido');
const unArte = (k, t) => '<art-i class="art-' + k.toLowerCase() + '">' + t + '</art-i>';
function artesHtml(html) {
  if (TRADUCE()) return ABBR[html] ? unArte(ABBR[html], html) : html;
  return html.replace(html.length > LARGO ? RE_TEFOS : RE_ARTES, (m, t, f, a, b, i, s) => (a === 'Animal' && /empat[íi]a $/i.test(s.slice(0, i)) ? m : t ? unArte(t, t) + unArte(f, f) : unArte(ABBR[a || b], m)));
}
const SIN_ARTES = /^(option|optgroup|select|textarea|title|style|script|art-i)$/i;
// the text as an element, or null when it names no Art (or its place has the symbol already: the class of an Art)
function conArtes(txt, tag, cls) {
  if (txt.length < 3 || SIN_ARTES.test(tag) || /(^|\s)art-(ic|[a-z]{2})(\s|$)/.test(cls || '')) return null;
  const e = esc(txt), r = artesHtml(e);
  if (r === e) return null;
  const n = document.createElement('art-t'); n.innerHTML = r; return n;
}
/* el.textoArtes = '…': as el.textContent = '…', with the symbols (for a text that is written again and again) */
Object.defineProperty(HTMLElement.prototype, 'textoArtes', { configurable: true, set(v) {
  const t = String(v == null ? '' : v), n = conArtes(t, this.tagName, this.className);
  if (n) this.replaceChildren(n); else this.textContent = t;
} });
function h(tag, attrs, kids) {
  const n = document.createElement(tag);
  // (an image is fetched when it is about to be seen, not when it is made: before its src)
  if (tag === 'img' && !(attrs && attrs.loading)) n.loading = 'lazy';
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k === 'text') { const x = conArtes(String(v), tag, attrs.class); if (x) n.replaceChildren(x); else n.textContent = v; }
    else if (k === 'style') n.setAttribute('style', v);
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  if (kids != null) (Array.isArray(kids) ? kids : [kids]).forEach(c => {
    if (c == null || c === false) return;
    n.appendChild(typeof c === 'string' ? conArtes(c, tag, attrs && attrs.class) || document.createTextNode(c) : typeof c === 'number' ? document.createTextNode(String(c)) : c);
  });
  return n;
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function br(s) { return artesHtml(esc(s)).replace(/\n/g, '<br>'); }
function norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
function artOf(s) {
  if (!s) return null;
  const k = norm(s).trim();
  for (const a of ARTS) if (norm(a) === k) return a;
  if (k === 'imagem' || k === 'imaggen' || k === 'imagen') return 'Imaginem';
  return null;
}
function artVar(a) { return a ? 'var(--' + ABBR[a].toLowerCase() + ')' : 'var(--ink-3)'; }
/* where the guides explain an Art: its Form has a sheet of its own; a Technique is explained in the combinations, so the guides' main sheet */
function artHref(a) {
  const c = artOf(a);
  return c ? '#guias-hechizos' + (ARTS_F.includes(c) ? '--' + norm(c) : '') : null;
}
function artChip(a, label) {
  const c = artOf(a);
  return h(c ? 'a' : 'span', { class: 'art' + (c ? ' art-' + ABBR[c].toLowerCase() : ''), style: '--a:' + artVar(c), href: c ? artHref(c) : null, title: c ? a + ': ver en las guías de hechizos' : a }, label != null ? label : a);
}
function toNum(s) {
  if (s == null || s === '') return NaN;
  const t = String(s).replace(/\s/g, '').replace('−', '-').replace(',', '.');
  return /^[-+]?\d+(\.\d+)?$/.test(t) ? parseFloat(t) : NaN;
}
function fmt(n) {
  if (!isFinite(n)) return '';
  const r = Math.round(n * 100) / 100;
  return String(r).replace('.', ',');
}
function signed(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n)); }
function opify(s) {
  return esc(s).replace(/(\s)(\+|–|-|×|x|\/|vs\.)(\s)/g, '$1<span class="op">$2</span>$3').replace(/\n/g, '<br>');
}
function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } }
function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

/* a row that scrolls sideways (tabs, the editor's budget chips): fade the edge that has more, since phones hide the
   scrollbar, and bring the current tab into view */
function scrollHint(el, current) {
  const set = () => {
    el.classList.toggle('more-l', el.scrollLeft > 2);
    el.classList.toggle('more-r', el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  };
  el.addEventListener('scroll', set, { passive: true });
  new ResizeObserver(set).observe(el);
  requestAnimationFrame(() => {
    if (current && current.offsetLeft + current.offsetWidth > el.clientWidth) el.scrollLeft = current.offsetLeft - 24;
    set();
  });
  return el;
}

/* a dialog on top of the page: everything else is inert (no focus, hidden from screen readers) until it closes,
   except the status messages (#toast), which must still be announced, and the way back from «Ver como jugador» (gate.js);
   returns the function that undoes it */
function inertOthers(top) {
  const set = [...document.body.children].filter(el => el !== top && el.id !== 'toast' && !el.classList.contains('vista-jugador') && !el.inert);
  set.forEach(el => { el.inert = true; });
  return () => set.forEach(el => { el.inert = false; });
}

/* block renderers by type (R.p, R.table, …): js/app/blocks.js fills most, saga/home.js the live ones */
const R = {};

/* a button that cannot be used now says why: off, with the reason in its title and in a line right after it (removed when it can be used).
   motivo: the text, or '' / null when it can be pressed */
function apaga(btn, motivo) {
  if (!btn) return;
  btn.disabled = !!motivo;
  btn.title = motivo || '';
  let m = btn._motivo;
  if (!motivo || btn.hidden) { if (m) m.remove(); return; }
  if (!m) { m = btn._motivo = h('span', { class: 'btn-motivo', 'aria-live': 'polite' }); }
  m.textContent = motivo;
  const pon = () => { if (btn._motivo === m && btn.disabled && !btn.hidden && btn.parentNode && m.previousSibling !== btn) btn.after(m); };
  pon();
  if (!btn.parentNode) queueMicrotask(pon);   // (a button that is still being built: once it is in its place)
}

/* a character just created in a frame of the covenant editor (?embed=…, saga/creadoralianza.js): it tells the window that opened
   it, which adds it to the covenant and closes the frame. True when it is in that frame (the page then does not go anywhere) */
function avisaEmbed(pid, doc) {
  if (!/[?&]embed=/.test(location.search) || window.parent === window) return false;
  window.parent.postMessage({ em: 'pj-creado', pid: pid, doc: JSON.parse(JSON.stringify(doc)) }, location.origin);
  return true;
}
// «Cancelar» of the creator in that frame: it tells the window that opened it, which closes the frame (true when it is in it)
function cancelaEmbed() {
  if (!/[?&]embed=/.test(location.search) || window.parent === window) return false;
  window.parent.postMessage({ em: 'cancelar' }, location.origin);
  return true;
}
/* tooltip of the charts: every element with data-tip (an HTML text, already escaped) inside box shows it, next to the pointer, when it is
   over it (or it has the focus, or it is touched); the box is made the reference of its position. op: { clase: a class of its own;
   bajo: under the pointer when it does not fit over it (a long text) } */
function tipOn(box, op) {
  if (!box.style.position) box.style.position = 'relative';
  const tip = document.createElement('div');
  tip.className = 'g-tip' + (op && op.clase ? ' ' + op.clase : ''); tip.setAttribute('role', 'status'); tip.hidden = true;
  box.appendChild(tip);
  const pon = (el, x, y) => {
    const r = box.getBoundingClientRect();
    tip.innerHTML = el.getAttribute('data-tip'); tip.hidden = false;
    tip.style.left = Math.min(Math.max(0, x - r.left + 12), Math.max(0, r.width - tip.offsetWidth)) + 'px';
    const alto = y - r.top - tip.offsetHeight - 8, cabe = alto >= 0 && y - tip.offsetHeight - 8 >= 0;
    tip.style.top = (cabe || !(op && op.bajo) ? Math.max(0, alto) : y - r.top + 20) + 'px';
  };
  const mueve = ev => { const el = ev.target.closest && ev.target.closest('[data-tip]'); if (el && box.contains(el)) pon(el, ev.clientX, ev.clientY); else tip.hidden = true; };
  box.addEventListener('pointerover', mueve); box.addEventListener('pointermove', mueve); box.addEventListener('pointerleave', () => { tip.hidden = true; });
  box.addEventListener('focusin', ev => { const el = ev.target.closest && ev.target.closest('[data-tip]'); if (el) { const q = el.getBoundingClientRect(); pon(el, q.left + q.width / 2, q.top); } });
  box.addEventListener('focusout', () => { tip.hidden = true; });
  return box;
}
export { tipOn, avisaEmbed, cancelaEmbed, apaga, artHref, LIBROS, inertOthers, scrollHint, ABBR, artChip, artOf, ARTS, ARTS_F, ARTS_T, artVar, br, DATA, DOCS, esc, fmt, h, ICON, IMG, load, norm, opify, R, signed, store, toNum };
