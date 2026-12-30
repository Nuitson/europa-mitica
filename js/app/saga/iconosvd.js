/* El dibujito de cada Virtud y Defecto allí donde sale su nombre, en toda la web: los «Efectos en juego», las condiciones de una actividad, los
   avisos, las reglas… Los dibujos son los de imagenvd.js. Como en iconosdatos.js, no se pone pantalla a pantalla: se mira lo que se dibuja, y una
   pantalla nueva los tiene sin hacer nada.
   - Se ponen a los nombres del compendio y a los propios de la saga, en rótulos y dentro de un texto.
   - Un nombre de una sola palabra, o que también es otra cosa («Caballero», «Aprendiz», «El Don»…), solo lo lleva donde seguro que es la Virtud: en
     EFECTOS, entre «», tras «Virtud» o «Defecto», en una lista con otras, o como rótulo en la ficha de quien la tiene.
   - No se toca lo que ya lleva el dibujo grande al lado, ni las listas desplegables (no admiten dibujos). */
import { DOCS, norm } from '../base.js';
import { vdIndex, vdLabel } from '../creation/rules.js';
import { GEN_F } from '../creation/generos.js';
import { imgVd } from '../imagenvd.js';
import { S } from './state.js';

const NO = 'script,style,option,select,textarea,svg,nav,[contenteditable="true"],.sin-ico,.vdt-list,.vd-tabla,.m-name,.name,.sp-desc,.pj-meta,.vm-rol,.cab-l1,.cab-l2,.crumbs';
const EFECTOS = '.ef-virtud,.ef-defecto,.ef-auto,.ef-bonos,.cd';
// more than one word, but also the name of something else (a job, a kind of being, a spell): as those of one word
const DUDOSO = /^(el don|aura |aprendiz |maestr[oa] |decano |empleado |jefe |hechicer[oa] |mago |habitante de la alianza|mal de ojo|el mal de ojo|(animal|humano|espiritu|inanime|monstruo|amigo|campeon) magico|aire magico|magistrado |gran noble|musica |objetos magicos|adivinacion|invocacion)/;

/* the names: { name without accents: { e: its entry, seguro } } and the expression that finds them; done again when the saga's own change */
let IDX = null, NOMBRES = null, RE = null;
// the name without what follows in brackets; one can begin with them: «(Reino) estigmático»
const corta = s => String(s || '').trim().replace(/(?<=\S)\s*[([].*$/s, '').trim();
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function prepara() {
  const idx = vdIndex();
  if (idx === IDX) return !!RE;
  IDX = idx; NOMBRES = new Map(); RE = null;
  const pon = (n, e) => {
    const base = corta(n), k = norm(base);
    if (k.length < 4) return;
    if (!NOMBRES.has(k)) NOMBRES.set(k, { t: base, e: {}, seguro: /\s/.test(k) && !DUDOSO.test(k) });
    const x = NOMBRES.get(k).e;
    if (!x[e.clase]) x[e.clase] = e;
  };
  idx.list.forEach(e => {
    pon(e.n, e);
    [].concat(GEN_F[e.n] || []).forEach(n => pon(n, e));   // «Compasiva»
  });
  const L = [...NOMBRES.values()].map(x => x.t).sort((a, b) => b.length - a.length);
  if (L.length) RE = new RegExp('(?<![\\p{L}\\d])(?:' + L.map(esc).join('|') + ')(?![\\p{L}\\d])', 'giu');
  return !!RE;
}
// the Virtues and Flaws of the character whose sheet is open: { name: class }
let duenoDe = null, suyas = new Map();
function propias() {
  const m = location.hash.split('--'), pj = m[0] === '#pj' && S.pj ? S.pj[m[1]] || null : null;
  if (pj === duenoDe) return suyas;
  duenoDe = pj; suyas = new Map();
  if (pj) [['virtudes', 'virtud'], ['defectos', 'defecto']].forEach(([k, c]) => (Array.isArray(pj[k]) ? pj[k] : []).forEach(x => { if (x && x.n) [x.n, vdLabel(x, pj.genero)].forEach(n => suyas.set(norm(corta(n)), c)); }));
  return suyas;
}
const SEPARA = /^\s*(?:\([^)]*\))?\s*(?:[+−-]\d+)?\s*(?:,|;|\/|·|o|y|u|e|, o|, y)\s*$/;
/* where the names are in a text: [{ i, e, clase }] */
function busca(s, el) {
  RE.lastIndex = 0;
  const L = [];
  let m;
  while ((m = RE.exec(s))) if (/^\(?\p{Lu}/u.test(m[0])) L.push({ i: m.index, f: m.index + m[0].length, k: norm(m[0]) });
  if (!L.length) return L;
  const mias = propias(), fiable = !!el.closest(EFECTOS), malo = !!el.closest('.ef-defecto');
  L.forEach(x => {
    const antes = s.slice(0, x.i), luego = s.slice(x.f), d = NOMBRES.get(x.k);
    const rotulo = !antes.trim() && /^\s*(?:$|[:(·×]|[+−-]?\d)/.test(luego), cita = /«\s*$/.test(antes) && /^(?:\s*\([^)]*\))?\s*»/.test(luego);
    const dicha = /(?:virtud|defecto)(?:es|s)?\s*(?:mayor|menor|gratuit[ao])?\s*(?:de\s+)?[:«]?\s*$/i.test(antes);
    const otra = /(?:plantilla|hechizos?|libro|pestaña|bot[oó]n|secci[oó]n|cap[ií]tulo|efecto)s?\s*[«“]?\s*$/i.test(antes) || /[“"]\s*$/.test(antes);
    x.ok = !otra && (d.seguro || dicha || cita || (fiable && (rotulo || /[(,]\s*$/.test(antes))) || (rotulo && mias.has(x.k)));
    x.clase = malo ? 'defecto' : mias.get(x.k) || (/defectos?\s*[:«]?\s*$/i.test(antes) && d.e.defecto ? 'defecto' : d.e.virtud ? 'virtud' : 'defecto');
    x.e = d.e[x.clase] || d.e.virtud || d.e.defecto;
  });
  // in a list with others that surely are: «Grande, Pequeño, Enano o Sangre de Gigantes»
  const junta = (a, b) => SEPARA.test(s.slice(a.f, b.i));
  for (let i = 1; i < L.length; i++) if (!L[i].ok && L[i - 1].ok && junta(L[i - 1], L[i])) L[i].ok = true;
  for (let i = L.length - 2; i >= 0; i--) if (!L[i].ok && L[i + 1].ok && junta(L[i], L[i + 1])) L[i].ok = true;
  return L.filter(x => x.ok);
}
const icono = x => { const i = imgVd(x.e, x.clase); i.classList.add('vd-ico'); i.setAttribute('aria-hidden', 'true'); return i; };
const esIcono = n => !!n && n.nodeType === 1 && n.classList.contains('vd-ico');
// its row already has the big one, and this is its name
const yaTiene = el => { const f = el.closest('.vd-card,li,tr,label,.info-head,.vd-sel,.lrow,.con-dib,.m-vd-h,.modal-h'); return !!(f && f.querySelector('.img-vd:not(.vd-ico),.labt-ico')); };

function marca(t) {
  const el = t.parentElement;
  if (!el || t.data.length < 4 || esIcono(t.previousSibling) || el.closest(NO)) return;
  const L = busca(t.data, el);
  // one of its own that the compendium has by another name
  const nom = !L.length && el.closest(EFECTOS) ? corta(t.data.replace(/\s*(?::|[+−-]\d).*$/s, '')) : '', rot = norm(nom);
  if (rot && propias().has(rot)) L.push({ i: 0, e: { n: nom }, clase: suyas.get(rot) });
  if (!L.length || yaTiene(el)) return;
  // once for each effect: «Presuntuoso: Presuntuoso: confía…»
  const fila = el.closest('.ef-virtud,.ef-defecto,.ef-auto,.ef-bonos label');
  if (fila) { const ya = new Set([...fila.querySelectorAll('.vd-ico')].map(i => i.src)); if (ya.size && L.every(x => ya.has(icono(x).src))) return; }
  // in a flex or grid box each piece would be a cell: they go together in a span
  if (/flex|grid/.test(getComputedStyle(el).display)) {
    const w = document.createElement('span');
    el.insertBefore(w, t); w.append(t);
  }
  for (let i = L.length - 1; i >= 0; i--) { const r = L[i].i ? t.splitText(L[i].i) : t; r.parentNode.insertBefore(icono(L[i]), r); }
}
function recorre(n) {
  if (!n.isConnected) return;
  if (n.nodeType === 3) { marca(n); return; }
  if (n.nodeType !== 1 || n.closest(NO)) return;
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), L = [];
  while (w.nextNode()) if (w.currentNode.data.trim().length > 3) L.push(w.currentNode);
  L.forEach(marca);
}
new MutationObserver(ms => {
  if (!DOCS['virtudes-defectos'] || !prepara()) return;
  ms.forEach(m => { if (m.type === 'characterData') recorre(m.target); else m.addedNodes.forEach(recorre); });
}).observe(document.body, { childList: true, subtree: true, characterData: true });
if (DOCS['virtudes-defectos'] && prepara()) recorre(document.body);
