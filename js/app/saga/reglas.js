/* La pestaña «Reglas» de una partida (saga/partidas.js): el listado de todas las reglas de la web, por apartados, con un buscador
   (en los títulos y en el texto) y filtros. Salen de los documentos de las guías (data/ayudas.json), los capítulos de las Casas y la
   magia no hermética (sus JSON: cada tema lleva a su página), las habilidades y las fórmulas de los libros. Solo lo que se usa en
   la mesa: lo de entre partidas (FUERA) no sale. Lo que no tiene página propia se despliega aquí mismo. Los JSON se piden la primera vez que se abre;
   lo buscado, los filtros y lo desplegado se recuerdan al volver. */
import { DATA, h, norm } from '../base.js';
import { blockTexts, highlight } from '../search.js';
import { enfoca } from '../views.js';

const CATS = [['', 'Todas'], ['guias', 'Guías de juego'], ['formulas', 'Fórmulas'], ['hab', 'Habilidades'], ['magia', 'Magia no hermética'],
  ['casas', 'Casas de Hermes']];
/* the list's order, what is looked up most at the table first; the Houses, always at the end. An apartado not named here goes before them */
const ORDEN = ['Pantalla del jugador', 'Fórmulas: Habilidades y otras tiradas', 'Fórmulas: Combate, heridas y salud', 'Fórmulas: Lanzamiento de hechizos',
  'Guías de hechizos', 'Habilidades', 'Virtudes y Defectos', 'Fórmulas: Criaturas, reinos y auras', 'Fórmulas: Social, mundano y viajes',
  'Fórmulas: Crepúsculo e Informidad', 'Fórmulas: Certamen', 'Guías de maleficios', 'Guías de milagros', 'Guías de hechicería feérica', 'Alcances y duraciones',
  'Fórmulas: Misterios e iniciación', 'Fórmulas: Otras', 'Magia de Iberia', 'Magia de Provenza'];
const puesto = e => { if (e.cat === 'casas') return ORDEN.length + 1; const i = ORDEN.indexOf(e.g); return i < 0 ? ORDEN.length : i; };
/* never used while playing: these guides (by document) and these topics of the formulas */
const FUERA_GUIAS = ['guia-laboratorio', 'virtudes-defectos-laboratorio', 'guia-creacion-objetos', 'tiempos-creacion-objetos'];
const FUERA_FORMULAS = ['laboratorio', 'estudio', 'envejecimiento'];
/* [data/{file}.json and its page #{file}, its name in the list] */
const CASAS = [['bonisagus', 'Casa Bonisagus'], ['guernicus', 'Casa Guernicus'], ['mercere', 'Casa Mercere'], ['tremere', 'Casa Tremere'],
  ['exmiscellanea', 'Casa Ex Miscellanea'], ['flambeau', 'Casa Flambeau'], ['jerbiton', 'Casa Jerbiton'], ['tytalus', 'Casa Tytalus'],
  ['bjornaer', 'Casa Bjornaer'], ['criamon', 'Casa Criamon'], ['merinita', 'Casa Merinita'], ['verditius', 'Casa Verditius'],
  ['misterios', 'Los Misterios'], ['agencias', 'Agencias']];
const MAGIA = [['tradiciones', 'tradiciones', 'Magia de Iberia'], ['provenza', 'magiaprovenza', 'Magia de Provenza']];   // [json, page, name]

/* every string inside a chapter's blocks (their shapes differ; the text is what counts) */
function textos(x, out) {
  if (typeof x === 'string') { if (x.length > 1) out.push(x); } else if (x && typeof x === 'object') Object.values(x).forEach(v => textos(v, out));
  return out;
}
const pags = p => (p ? 'pp. ' + String(p).replace('-', '–') : '');

/* ---------- the list: { cat, g (apartado), t, sub, href | formula | (inline) , txt: [] } */
function guias() {
  const out = [];
  DATA.docs.filter(d => !FUERA_GUIAS.includes(d.id)).forEach(d => d.sheets.forEach(s => {
    const txt = [], claves = [];   // claves: each text's block, to open the page at it
    s.blocks.forEach(b => blockTexts(b, (k, t) => { if (t) { txt.push(t); claves.push(k); } }));
    out.push({ cat: 'guias', g: d.title, t: d.sheets.length > 1 ? s.title : d.title, sub: '', href: '#' + d.id + '--' + s.id, txt: txt, claves: claves });
  }));
  return out;
}
const pide = f => fetch('data/' + f + '.json').then(r => { if (!r.ok) throw new Error(f + ': ' + r.status); return r.json(); });
const FUENTES = CASAS.map(([f, g]) => () => pide(f).then(D => D.sec.map(s => ({ cat: 'casas', g: g, t: s.n, sub: pags(s.pags), href: '#' + f + '--' + s.id, txt: textos(s.bloques, []) }))))
  .concat(MAGIA.map(([f, pagina, g]) => () => pide(f).then(D => D.trad.map(s => ({ cat: 'magia', g: g, t: s.n, sub: pags(s.pags), href: '#' + pagina + '--' + s.id, txt: textos(s.bloques, []) })))),
    [() => pide('habilidades').then(D => D.hab.map(x => ({ cat: 'hab', g: 'Habilidades', t: x.n, sub: x.tipo || '', txt: String(x.desc || '').split(/\n+/).filter(Boolean) }))),
      () => pide('formulas').then(D => {
        const nombres = Object.fromEntries(D.temas);
        return D.f.filter(x => !FUERA_FORMULAS.includes(x.tema)).map(x => ({ cat: 'formulas', g: 'Fórmulas: ' + (nombres[x.tema] || x.tema), t: x.n, sub: x.refs.map(r => r[0] + ' p. ' + (r[2] != null ? r[2] : r[1])).join(' · '), formula: x.f, txt: [x.f] }))
          .sort((a, b) => a.g.localeCompare(b.g, 'es') || a.t.localeCompare(b.t, 'es'));
      })]);

let LISTA = null, pendiente = null, fallos = 0;
function cargar() {
  if (LISTA && !fallos) return Promise.resolve(LISTA);
  if (!pendiente) {
    fallos = 0;
    pendiente = Promise.all(FUENTES.map(f => f().catch(() => { fallos++; return []; }))).then(partes => {
      LISTA = guias().concat(...partes).sort((a, b) => puesto(a) - puesto(b));   // stable: inside an apartado, as they come
      LISTA.forEach(e => { e.kt = norm(e.t); e.k = norm([e.t, e.g, e.sub].concat(e.txt).join(' ')); });
      pendiente = null;
      return LISTA;
    });
  }
  return pendiente;
}

/* ---------- the tab */
const EST = { q: '', cat: '', g: '', abiertos: new Set(), y: 0 };

function entrada(e, terms, q) {
  // the first text with all the words or, failing that, with one of them
  let i = -1;
  if (terms.length) {
    const ns = e.txt.map(norm);
    i = ns.findIndex(n => terms.every(w => n.includes(w)));
    if (i < 0) i = ns.findIndex(n => terms.some(w => n.includes(w)));
  }
  const fuera = () => { EST.y = window.scrollY; if (i >= 0 && e.claves) enfoca(e.claves[i]); };
  const frag = () => (i >= 0 ? h('span', { class: 'rg-frag', html: highlight(e.txt[i], q) }) : null);
  const cab = [h('b', { text: e.t }), e.sub ? h('small', { class: 'rg-sub', text: e.sub }) : null];
  if (e.formula != null) return h('li', { class: 'rg-i' }, cab.concat(h('span', { class: 'rg-formula', text: e.formula })));
  if (e.href) return h('li', { class: 'rg-i' }, [h('a', { class: 'rg-a', href: e.href, onclick: fuera }, cab), frag()]);
  const d = h('details', { class: 'rg-d' }, [h('summary', null, cab), frag()]);
  let lleno = false;
  d.addEventListener('toggle', () => { if (d.open && !lleno) { lleno = true; d.append(...e.txt.map(x => h('p', { text: x }))); } });
  return h('li', { class: 'rg-i' }, d);
}

function viewReglas(content) {
  const sec = h('section', { class: 'rg-sec', 'aria-label': 'Reglas' });
  const q = h('input', { type: 'search', class: 'fo-q', placeholder: 'Buscar una regla: penetración, aturdir, parens, certamen…', 'aria-label': 'Buscar reglas', value: EST.q });
  const sel = h('select', { class: 'fo-idi', 'aria-label': 'Apartado' });
  const n = h('span', { class: 'fo-n', 'aria-live': 'polite' });
  const chips = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Tipo de regla' }, CATS.map(([k, t]) => h('button', { type: 'button', class: 'seg', 'data-k': k, onclick: () => { EST.cat = k; EST.g = ''; draw(); } }, t)));
  const box = h('div', { class: 'rg-box' }, h('p', { class: 'note', text: 'Cargando las reglas…' }));
  sec.append(h('div', { class: 'fo-bar' }, [q]), chips, h('div', { class: 'fo-bar' }, [sel, n]), box);
  content.appendChild(sec);
  let L = null;
  function draw() {
    chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === EST.cat ? 'true' : 'false'));
    if (!L) return;
    const enCat = L.filter(e => !EST.cat || e.cat === EST.cat);
    const apartados = [...new Set(enCat.map(e => e.g))];
    if (!apartados.includes(EST.g)) EST.g = '';
    sel.replaceChildren(...[['', 'Todos los apartados']].concat(apartados.map(g => [g, g])).map(([v, t]) => h('option', { value: v, selected: v === EST.g ? true : null }, t)));
    const terms = norm(EST.q).split(/\s+/).filter(Boolean);
    const vale = enCat.filter(e => (!EST.g || e.g === EST.g) && terms.every(w => e.k.includes(w)));
    n.textContent = vale.length + (vale.length === 1 ? ' regla' : ' reglas');
    const grupos = new Map();
    vale.forEach(e => { if (!grupos.has(e.g)) grupos.set(e.g, []); grupos.get(e.g).push(e); });
    // the ones with the words in their title first
    const enTitulo = e => (terms.length && terms.every(w => e.kt.includes(w)) ? 0 : 1);
    const abre = terms.length ? vale.length <= 60 : grupos.size === 1;
    box.replaceChildren(...[...grupos].map(([g, lista]) => {
      if (terms.length) lista.sort((a, b) => enTitulo(a) - enTitulo(b));
      const d = h('details', { class: 'rg-grupo' }, h('summary', null, [h('b', { text: g }), h('small', { text: String(lista.length) })]));
      let lleno = false;
      const llena = () => { if (!lleno) { lleno = true; d.appendChild(h('ul', { class: 'rg-l' }, lista.map(e => entrada(e, terms, EST.q)))); } };
      d.addEventListener('toggle', () => { if (d.open) llena(); if (!terms.length) { if (d.open) EST.abiertos.add(g); else EST.abiertos.delete(g); } });
      if (abre || (!terms.length && EST.abiertos.has(g))) { llena(); d.open = true; }
      return d;
    }));
    if (!vale.length) box.appendChild(h('p', { class: 'note', text: 'Ninguna regla con eso.' }));
    if (fallos) box.appendChild(h('p', { class: 'note warn', text: 'No se ha podido cargar una parte de las reglas; vuelve a abrir la pestaña con conexión.' }));
  }
  let tm = null;
  q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { EST.q = q.value.trim(); draw(); }, 180); });
  sel.addEventListener('change', () => { EST.g = sel.value; draw(); });
  draw();
  cargar().then(lista => {
    L = lista; draw();
    // back from a rule's page: where the list was
    if (EST.y) { const y = EST.y; EST.y = 0; requestAnimationFrame(() => window.scrollTo(0, y)); }
  });
}

export { viewReglas };
