/* El buscador general de la web: una ventana (botón de la lupa, Ctrl+K o «/», y la casilla del índice) y la casilla de la portada.
   Busca en la saga en curso, las páginas, los hechizos, las virtudes y defectos, las habilidades, el bestiario, las reglas y ayudas, las fórmulas,
   los libros, las alianzas de los Tribunales y la historia. Lo que ya está en memoria se busca al momento; lo de data/*.json se pide la primera vez
   que se abre y va entrando según llega. Cada resultado lleva a su sitio y señala el texto encontrado, o abre su ventana (hechizos, virtudes…).
   Solo sale lo que cada uno puede ver: la saga es la que manda el servidor, y las alianzas y páginas del máster, solo para él. */
import { disponibles } from './secciones.js';
import { DATA, h, ICON, norm } from './base.js';
import { blockTexts, highlight, versionIndice } from './search.js';
import { enfoca, focusPending, page } from './views.js';
import { S, tkey } from './saga/state.js';
import { cargada, cargaSaga } from './carga.js';
import { LIBROS_TEXTO } from './librostexto.js';

// lo de la saga (saga/todo.js) llega al usar el buscador; aquí, lo ya cargado
const M = () => cargada();
const conSaga = f => cargaSaga().then(f, () => null);

/* ---------- the groups, in the order they come out when they are equally good */
const GRUPOS = [['saga', 'Tu saga'], ['paginas', 'Páginas'], ['hechizos', 'Hechizos'], ['vd', 'Virtudes y Defectos'], ['hab', 'Habilidades'], ['bestiario', 'Bestiario'],
  ['reglas', 'Reglas y ayudas'], ['formulas', 'Fórmulas'], ['alianzas', 'Alianzas'], ['libros', 'Libros'], ['historia', 'Historia']];
const EXTRA = { saga: 8, paginas: 8, hechizos: 5, vd: 5, hab: 5, bestiario: 4, alianzas: 3, reglas: 2, formulas: 1 };
const invitado = () => !!(window.EM_WEB && window.EM_WEB.guest);

/* ---------- the entries: { g, n (name), alt (its other name), sub, txt: [texts], and where it goes: href (+ claves: the block of each text, or it points
   at the text itself) or fn (opens a window) } */
const pide = f => fetch('data/' + f + '.json').then(r => { if (!r.ok) throw new Error(f + ': ' + r.status); return r.json(); });
const pags = p => (p ? 'p. ' + String(p).replace('-', '–') : '');

/* what is in memory: made again when the saga changes */
function deSaga() {
  const out = [], L = x => out.push(Object.assign({ g: 'saga', txt: [] }, x));
  if (invitado() || !M()) return out;
  const { nivelHab, claseArm, quedaArm, sname } = M().reglas, { sagaIndex } = M().characters;
  Object.keys(S.pj).forEach(id => {
    const p = S.pj[id];
    L({ n: p.nombre || 'Sin nombre', sub: (p.pnj ? 'PNJ' : 'Personaje') + (p.tipo ? ' · ' + p.tipo : '') + (p.casa ? ' · ' + p.casa : ''), href: '#pj--' + id, sinFoco: true,
      txt: [[p.sub, p.jugador, p.concepto].filter(Boolean).join(' · ')].concat([].concat(p.virtudes || [], p.defectos || []).map(v => [v.n, v.obj].filter(Boolean).join(': ')),
        (p.hab || []).map(x => x.n + ' ' + nivelHab(x.n, x.xp, p.hab) + (x.esp ? ' (' + x.esp + ')' : ''))).filter(Boolean) });
  });
  // the spells on the sheets and the seasons (the season has its own place on the Avance tab)
  sagaIndex(e => { if (e.focus) L({ n: e.t, sub: e.sub, href: e.href, foco: e.focus }); else if (/--hechizos$/.test(e.href)) { const n = e.t.split(' · '); L({ n: n[0], sub: e.sub, href: e.href, txt: [n.slice(1).join(' · ')], busca: n[0] }); } });
  Object.values(S.li).forEach(x => L({ n: x.n || 'Libro sin título', sub: 'Biblioteca · ' + [x.tipo, x.tema].filter(Boolean).join(' de '), href: '#libros--' + (x.tipo === 'Summa' ? 'summas' : x.tipo === 'Tractatus' ? 'tractatus' : 'mundanos'), txt: [[x.autor, x.idioma, x.nivel ? 'nivel ' + x.nivel : '', x.calidad ? 'calidad ' + x.calidad : ''].filter(Boolean).join(' · ')], busca: x.n }));
  Object.values(S.tx).forEach(x => L({ n: x.n || 'Texto sin título', sub: 'Biblioteca · ' + (x.clase === 'enc' ? 'Encantamiento' : 'Texto de laboratorio'), href: '#libros--' + (x.clase === 'enc' ? 'encantamientos' : 'hechizos'), txt: [[x.tec, x.forma, x.nivel ? 'nivel ' + x.nivel : '', x.autor].filter(Boolean).join(' · ')], busca: x.n }));
  Object.values(S.arm).filter(quedaArm).forEach(x => L({ n: x.n || 'Objeto', sub: 'Armería · ' + (x.tipo || 'Objeto'), href: '#armeria--' + claseArm(x)[0], txt: [x.donde, x.nota].filter(Boolean), busca: x.n }));
  Object.values(S.cro).forEach(x => L({ n: x.titulo || sname(x.anio, x.est), sub: 'Crónica · ' + sname(x.anio, x.est), href: '#cronica--saga', txt: String(x.texto || '').split(/\n+/).filter(Boolean), busca: x.titulo || sname(x.anio, x.est) }));
  Object.values(S.lab).forEach(x => { if (x.dueno && S.pj[x.dueno]) L({ n: x.n || 'Laboratorio de ' + S.pj[x.dueno].nombre, sub: 'Laboratorio · ' + S.pj[x.dueno].nombre, href: '#pj--' + x.dueno + '--laboratorio', sinFoco: true }); });
  const gente = (f, de, href) => (((f || {}).hab || {}).personas || []).forEach(p => { if (p && p.n && !(p.pj && S.pj[p.pj])) L({ n: p.n, sub: 'Habitante de ' + de, href: href + '--habitantes', txt: [p.ocu, p.nota].filter(Boolean), busca: p.n }); });
  gente((S.estado || {}).ficha, (window.EM_WEB.saga || {}).alianza || 'la alianza', '#alianza--propia');
  if (S.owner === true) Object.keys(S.al).forEach(id => gente(S.al[id].ficha, S.al[id].n, '#alianza--' + id));
  return out;
}
/* every page of the side panel (each one sees the ones on theirs) */
function dePaginas() {
  const vistos = new Set(), out = [];
  disponibles().forEach(s => { vistos.add(s.href); out.push({ g: 'paginas', n: s.n, sub: 'Página', txt: [], href: s.href, sinFoco: true }); });
  document.querySelectorAll(['#perfilside', '#sagaside', '#tree', '#masterside'].map(c => c + ' a[href^="#"]:not(.t-ocultas)').join(', ')).forEach(a => {
    const href = a.getAttribute('href');
    if (vistos.has(href) || /^#(pj|alianza)--(?!propia)/.test(href)) return;
    vistos.add(href);
    const s = a.querySelector('span') || a, c = s.cloneNode(true);
    c.querySelectorAll('small').forEach(x => x.remove());
    out.push({ g: 'paginas', n: c.textContent.replace(/ · \d+$/, '').trim(), sub: 'Página', txt: [], href: href, sinFoco: true });
  });
  return out;
}
const deHechizos = () => (M() ? M().info.hechCat().list : []).map(x => ({ g: 'hechizos', n: x.n, alt: x.en, sub: [[x.tec, x.forma].filter(Boolean).join(' '), x.nivel != null && x.nivel !== '' ? 'nivel ' + x.nivel : ''].filter(Boolean).join(' · '), txt: x.desc ? [x.desc] : [], fn: () => M().info.catInfo(x) }));
function deVirtudes() {
  const vistas = new Set();
  if (!M()) return [];
  const { vdIndex, vdNota } = M().creacion;
  return vdIndex().list.filter(e => { if (vistas.has(e.dk)) return false; vistas.add(e.dk); return true; }).map(e => ({ g: 'vd', n: e.n, alt: e.en,
    sub: [e.clase === 'defecto' ? 'Defecto' : 'Virtud', e.valor, e.cat, vdNota(e)].filter(Boolean).join(' · '), txt: [e.desc || e.resumen].filter(Boolean), fn: () => M().info.vdInfo({ n: e.n, en: e.en, valor: e.valor, cat: e.cat }, e.clase) }));
}
/* the guides and the saga's spreadsheets; the compendium of virtues comes out on its own (deVirtudes) */
function deReglas() {
  const out = [];
  DATA.docs.forEach(d => d.sheets.forEach(s => {
    if (d.id === 'virtudes-defectos' && /^(virtudes|defectos)$/.test(s.id)) return;
    const txt = [], claves = [];
    s.blocks.forEach(b => blockTexts(b, (k, t) => { if (t) { txt.push(String(t)); claves.push(k); } }));
    out.push({ g: 'reglas', n: d.sheets.length > 1 ? s.title : d.title, alt: d.title + ' ' + s.title, sub: d.title, href: '#' + d.id + '--' + s.id, txt: txt, claves: claves });
  }));
  return out;
}

/* what comes from data/*.json: each one is asked for once */
/* the texts of a book's tab: a paragraph, a heading or a row of a table each */
function parrafos(x, out) {
  if (typeof x === 'string') { if (x.trim().length > 1) out.push(x); } else if (Array.isArray(x)) x.forEach(v => parrafos(v, out));
  else if (x && typeof x === 'object') {
    if (x.tabla) { parrafos(x.tabla.t, out); [x.tabla.cab].concat(x.tabla.filas || []).forEach(f => { if (Array.isArray(f)) out.push(f.filter(Boolean).join(' · ')); }); parrafos(x.tabla.nota, out); } else Object.values(x).forEach(v => parrafos(v, out));
  }
  return out;
}
const LIBROS = [['bonisagus', 'Casa Bonisagus'], ['guernicus', 'Casa Guernicus'], ['mercere', 'Casa Mercere'], ['tremere', 'Casa Tremere'], ['exmiscellanea', 'Casa Ex Miscellanea'],
  ['flambeau', 'Casa Flambeau'], ['jerbiton', 'Casa Jerbiton'], ['tytalus', 'Casa Tytalus'], ['bjornaer', 'Casa Bjornaer'], ['criamon', 'Casa Criamon'], ['merinita', 'Casa Merinita'],
  ['verditius', 'Casa Verditius'], ['misterios', 'Los Misterios'], ['agencias', 'Agencias'], ['tradiciones', 'Magia de Iberia'], ['magiaprovenza', 'Magia de Provenza', ['provenza']],
  ['reino-magico', 'El Reino del Poder Mágico', ['rm-a', 'rm-b', 'rm-c', 'rm-d', 'rm-e']], ['lords-of-men', 'Señores de Hombres', 'lom'], ['cities-guilds', 'Ciudades y Gremios', 'cg'],
  ['art-academe', 'Arte y Academia', 'aa'], ['reino-infernal', 'El Reino Infernal', 'ri'], ['reino-divino', 'El Reino Divino', 'rd']]
  .concat(Object.keys(LIBROS_TEXTO).map(r => [r, LIBROS_TEXTO[r].t, LIBROS_TEXTO[r].pre, LIBROS_TEXTO[r].grupos.map(g => g[0])]));
const PARTES = ['a', 'b', 'c', 'd', 'e', 'f'];
const deLibro = ([pagina, nombre, f, partes]) => {
  const pre = typeof f === 'string' ? f : '', fs = pre ? (partes || PARTES).map(l => pre + '-' + l) : f || [pagina];
  return cargaSaga().then(m => Promise.all(fs.map(x => (pre ? m.libroguia.fetchLibro('data/' + x + '.json') : pide(x))))).then(Ds => [{ g: 'libros', n: nombre, sub: 'Libro', mas: 14, txt: [], href: '#' + pagina, sinFoco: true }].concat(...Ds.map(D => (D.sec || D.trad || []).map(s => {
    // (a tab that moved to a guide opens there: libroguia.js)
    const m = (M().libroguia.MOVIDAS[pre] || {})[s.id];
    return { g: 'libros', n: s.n, sub: [nombre, pags(s.pags)].filter(Boolean).join(' · '), href: '#' + (typeof m === 'string' ? m : pagina + '--' + s.id), txt: parrafos(s.bloques, []) };
  }))));
};
function deFormulas(D) {
  const temas = Object.fromEntries(D.temas);
  return D.f.map(x => {
    const refs = x.refs.map(r => r[0] + ' p. ' + (r[2] != null ? r[2] : r[1])).join(' · ');
    return { g: 'formulas', n: x.n, sub: [temas[x.tema] || x.tema, refs].filter(Boolean).join(' · '), txt: [x.f], fn: () => conSaga(m => m.core.openModal(x.n, [h('p', { class: 'bus-formula', text: x.f }), h('p', { class: 'fh', text: refs })], [])) };
  });
}
function deAlianzas(D) {
  const out = [], master = S.owner === true, nombres = new Set();
  if (invitado() || !M()) return out;
  const { otrasIds, otrasOcultas, tribHidden, tribName } = M().covenant;
  const ocultas = tribHidden(), mias = new Set(otrasIds().filter(id => !otrasOcultas().has(id)));
  Object.keys(S.al).forEach(id => {
    const a = S.al[id];
    if (!a.n || !(master || mias.has(id))) return;
    nombres.add(tkey(a.n));
    out.push({ g: 'alianzas', n: a.n, sub: 'Alianza · ' + (tribName(a.tribunal) || ''), href: '#alianza--' + id, txt: master && a.notas ? [a.notas] : [], sinFoco: true });
  });
  D.alianzas.forEach(b => {
    if (nombres.has(tkey(b.n)) || !(mias.has('l-' + b.id) || (master && !ocultas.has(b.trib)))) return;
    out.push({ g: 'alianzas', n: b.n, sub: 'Alianza · ' + (tribName(b.trib) || '') + ' · ' + b.ab + ' p. ' + b.p, href: '#alianza--l-' + b.id, sinFoco: true, txt: master ? (b.ficha || []).map(f => f.join(': ')).concat((b.magos || []).map(m => [m.n, m.casa].filter(Boolean).join(' · '))) : [] });
  });
  return out;
}
const PEDIDAS = [
  () => pide('habilidades').then(D => D.hab.map(x => ({ g: 'hab', n: x.n, alt: x.web !== x.n ? x.web : '', sub: 'Habilidad · ' + (x.tipo || '') + (x.lib ? ' · ' + x.lib : ''), txt: String(x.desc || '').split(/\n+/).concat((x.esp || []).join(', ')).filter(Boolean), fn: () => conSaga(m => m.habilidades.openHabilidad(x.web || x.n, {})) }))),
  () => pide('formulas').then(deFormulas),
  () => cargaSaga().then(() => import('./saga/bestiarioasist.js')).then(m => m.indiceBestiario().map(x => ({ g: 'bestiario', n: x.n, sub: x.sub, href: '#bestiario--' + x.k, txt: x.txt, busca: x.n }))),
  () => pide('historia').then(D => (invitado() ? [] : D.ev.map(x => ({ g: 'historia', n: x.t, sub: [x.a, (x.c || []).join(', ')].filter(Boolean).join(' · '), href: '#cronica--' + (x.k === 'historia' ? 'historia' : 'orden'), txt: x.d ? [String(x.d)] : [], busca: x.t })))),
].concat(LIBROS.map(l => () => deLibro(l)));

/* ---------- the index */
const prepara = l => l.map(e => Object.assign(e, { n: String(e.n || ''), kn: norm(e.n), ka: norm(e.alt), ks: norm(e.sub), kt: e.txt.map(norm) }));
let MEMORIA = null, MEM_V = -1, FIJO = [], ALIANZAS = null, pendientes = 0, fallos = 0, pedido = false;
const oyentes = new Set();
function memoria() {
  if (!MEMORIA || MEM_V !== versionIndice()) {
    MEM_V = versionIndice();
    MEMORIA = prepara([].concat(deSaga(), dePaginas(), deHechizos(), deVirtudes(), deReglas(), ALIANZAS ? deAlianzas(ALIANZAS) : []));
  }
  return MEMORIA;
}
function pideTodo() {
  if (pedido) return;
  pedido = true; fallos = 0;
  const una = p => { pendientes++; p.catch(() => { fallos++; }).then(() => { pendientes--; if (!pendientes && fallos) pedido = false; oyentes.forEach(f => f()); }); };
  if (!M()) una(cargaSaga().then(() => { MEMORIA = null; }));
  if (!ALIANZAS) una(pide('alianzas').then(D => { ALIANZAS = D; MEMORIA = null; }));
  PEDIDAS.forEach((f, i) => { if (!f.hecha) una(f().then(l => { f.hecha = true; FIJO.push(...prepara(l)); })); });
}

/* ---------- the search. Small words do not count if there are others */
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'un', 'una', 'en', 'con', 'por', 'para', 'al', 'the', 'of', 'and']);
function terminos(q) {
  const t = norm(q).split(/[^a-z0-9ß-ɏͰ-Ͽ+'-]+/).filter(x => x.length > 1), u = t.filter(x => !VACIAS.has(x));
  return u.length ? u : t;
}
const alPrincipio = (s, t) => { for (let i = s.indexOf(t); i >= 0; i = s.indexOf(t, i + 1)) if (!i || !/[a-z0-9]/.test(s[i - 1])) return true; return false; };
/* how good an entry is (0, it is not) and which of its texts has the words */
function nota(e, frase, T) {
  const nombre = k => (!k ? 0 : k === frase ? 100 : k.startsWith(frase) ? 80 : alPrincipio(k, frase) ? 66 : T.every(t => alPrincipio(k, t)) ? 56 : T.every(t => k.includes(t)) ? 40 : 0);
  const p = Math.max(nombre(e.kn), nombre(e.ka) - 3);
  if (p > 0) return { p: p - Math.min(9, e.kn.length / 12), i: -1 };
  if (T.every(t => e.kn.includes(t) || e.ks.includes(t) || e.ka.includes(t))) return { p: 32, i: -1 };
  let mejor = 0, cual = -1, veces = 0;
  e.kt.forEach((k, i) => {
    if (!T.every(t => k.includes(t))) return;
    veces++;
    const v = alPrincipio(k, frase) ? 24 : T.every(t => alPrincipio(k, t)) ? 18 : 11;
    if (v > mejor) { mejor = v; cual = i; }
  });
  if (cual >= 0) return { p: mejor + Math.min(4, veces / 3), i: cual, veces: veces };
  // some words in the name and the rest in a text
  const resto = T.filter(t => !e.kn.includes(t) && !e.ks.includes(t));
  if (resto.length < T.length) { const i = e.kt.findIndex(k => resto.every(t => k.includes(t))); if (i >= 0) return { p: 14, i: i, veces: 1 }; }
  // the words, each in one place or another of the same page: it points at the text that has the most of them
  if (T.length > 1 && T.every(t => e.kn.includes(t) || e.kt.some(k => k.includes(t)))) {
    let max = 0, i = 0;
    e.kt.forEach((k, j) => { const c = T.filter(t => k.includes(t)).length; if (c > max) { max = c; i = j; } });
    return { p: 5, i: i, veces: 1 };
  }
  return null;
}
function busca(q) {
  const T = terminos(q), frase = norm(q).trim().replace(/\s+/g, ' ');
  if (!T.length) return [];
  const out = [];
  memoria().concat(FIJO).forEach(e => { const r = nota(e, frase, T); if (r) out.push({ e: e, p: r.p + (EXTRA[e.g] || 0) + (e.mas || 0), i: r.i, veces: r.veces || 0 }); });
  return out.sort((a, b) => b.p - a.p || a.e.n.localeCompare(b.e.n, 'es'));
}

/* ---------- going to a result: its page and, there, the text it was found by (the page may take a while to come) */
let IDA = 0;
function senala(texto) {
  const mia = ++IDA, k = norm(texto).replace(/\s+/g, ' ').trim().slice(0, 90), limpio = s => norm(s).replace(/\s+/g, ' '), t0 = Date.now(), y0 = location.hash.split('--')[0];
  if (k.length < 2) return;
  const mira = () => {
    if (mia !== IDA || location.hash.split('--')[0] !== y0) return;
    const el = [...page.querySelectorAll('p, li, td, h2, h3, h4, summary, b, figcaption, .dt1, button, a')].filter(x => limpio(x.textContent).includes(k)).sort((a, b) => a.textContent.length - b.textContent.length)[0];
    if (!el) { if (Date.now() - t0 < 9000) setTimeout(mira, 200); return; }
    for (let d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
    setTimeout(() => { if (mia !== IDA) return; el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2400); }, 150);   // (after the page has gone to its top)
  };
  setTimeout(mira, 60);
}
function ve(r) {
  const e = r.e, foco = e.foco || (e.claves && r.i >= 0 ? e.claves[r.i] : null);
  if (foco) enfoca(foco);
  if (location.hash === e.href) { if (foco) focusPending(); } else location.hash = e.href;
  if (foco || e.sinFoco) { IDA++; return; }
  // a row of a table: by its longest cell
  const t = r.i >= 0 && !e.busca ? e.txt[r.i] : e.busca;
  if (t) senala(t.includes(' · ') && r.i >= 0 && !e.busca ? t.split(' · ').sort((a, b) => b.length - a.length)[0] : t); else IDA++;
}

/* ---------- the results under a search box: in the window and on the start page. alIr(): before leaving for a page */
function monta(input, caja, opts) {
  const o = opts || {}, chips = h('div', { class: 'cg-tools bus-chips', role: 'group', 'aria-label': 'Dónde buscar' }), lista = h('div', { class: 'results' }), pie = h('p', { class: 'fh bus-pie', 'aria-live': 'polite' });
  let filtro = '', cuantos = 40, tm = null, ultima = '';
  caja.append(chips, pie, lista);
  const fila = (r, q) => {
    const e = r.e, dentro = [h('div', { class: 'rs', text: e.sub }), h('div', { class: 'rt', html: highlight(e.n, q) })];
    if (r.i >= 0) dentro.push(h('div', { class: 'bus-frag', html: highlight(e.txt[r.i], q) + (r.veces > 1 ? ' <small>(' + r.veces + ' veces)</small>' : '') }));
    if (e.fn) return h('button', { type: 'button', class: 'bus-r', onclick: () => e.fn() }, dentro);
    return h('a', { class: 'bus-r', href: e.href, onclick: ev => { if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); if (o.alIr) o.alIr(); ve(r); } }, dentro);
  };
  function dibuja() {
    const q = input.value.trim();
    if (q !== ultima) { ultima = q; cuantos = 40; }
    if (o.alCambiar) o.alCambiar(q);
    const T = terminos(q), marca = T.join(' ');
    if (!T.length) { chips.replaceChildren(); lista.replaceChildren(); pie.textContent = ''; return; }
    const R = busca(q), porGrupo = new Map();
    R.forEach(r => { if (!porGrupo.has(r.e.g)) porGrupo.set(r.e.g, []); porGrupo.get(r.e.g).push(r); });
    if (filtro && !porGrupo.has(filtro) && !pendientes) filtro = '';
    const chip = (k, t, n) => h('button', { type: 'button', class: 'seg', 'aria-pressed': k === filtro ? 'true' : 'false', onclick: () => { filtro = k; cuantos = 40; dibuja(); input.focus({ preventScroll: true }); } }, t + ' · ' + n);
    chips.replaceChildren(...(porGrupo.size > 1 || filtro ? [chip('', 'Todo', R.length)].concat(GRUPOS.filter(([k]) => porGrupo.has(k)).map(([k, t]) => chip(k, t, porGrupo.get(k).length))) : []));
    pie.textContent = (R.length ? R.length + (R.length === 1 ? ' resultado' : ' resultados') : pendientes ? '' : 'Nada coincide con «' + q + '».') + (pendientes ? (R.length ? ' · ' : '') + 'Cargando los libros…' : fallos ? (R.length ? ' · ' : ' ') + 'No se ha podido cargar una parte; vuelve a abrir el buscador con conexión.' : '');
    const nodos = [];
    if (filtro) {
      const L = porGrupo.get(filtro) || [];
      L.slice(0, cuantos).forEach(r => nodos.push(fila(r, marca)));
      if (L.length > cuantos) nodos.push(h('button', { type: 'button', class: 'btn ghost bus-mas', onclick: () => { cuantos += 60; dibuja(); } }, 'Ver más (' + (L.length - cuantos) + ')'));
    } else {
      // the groups by their best result; those with several show the first ones
      [...porGrupo].sort((a, b) => b[1][0].p - a[1][0].p).forEach(([g, L]) => {
        const nom = GRUPOS.find(x => x[0] === g)[1], n = porGrupo.size === 1 ? 20 : 5;
        nodos.push(h('div', { class: 'rh', text: nom + ' · ' + L.length }));
        L.slice(0, n).forEach(r => nodos.push(fila(r, marca)));
        if (L.length > n) nodos.push(h('button', { type: 'button', class: 'btn ghost bus-mas', onclick: () => { filtro = g; cuantos = 40; dibuja(); caja.scrollIntoView({ block: 'nearest' }); } }, 'Ver los ' + L.length + ' de ' + nom));
      });
    }
    lista.replaceChildren(...nodos);
  }
  const alLlegar = () => { if (!input.isConnected) { oyentes.delete(alLlegar); return; } clearTimeout(tm); tm = setTimeout(dibuja, 120); };
  oyentes.add(alLlegar);
  input.addEventListener('focus', pideTodo);
  input.addEventListener('input', () => { pideTodo(); clearTimeout(tm); tm = setTimeout(dibuja, 90); });
  // the arrows go through the results; Enter opens the first one
  const filas = () => [...lista.querySelectorAll('.bus-r')];
  input.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown') { const f = filas()[0]; if (f) { ev.preventDefault(); f.focus(); } }
    if (ev.key === 'Enter') { ev.preventDefault(); clearTimeout(tm); dibuja(); const f = filas()[0]; if (f) f.click(); }
  });
  lista.addEventListener('keydown', ev => {
    if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
    const L = filas(), i = L.indexOf(document.activeElement);
    if (i < 0) return;
    ev.preventDefault();
    if (ev.key === 'ArrowUp' && !i) input.focus(); else { const f = L[i + (ev.key === 'ArrowDown' ? 1 : -1)]; if (f) f.focus(); }
  });
  if (input.value) { pideTodo(); dibuja(); }
  return dibuja;
}

/* ---------- the window */
let porAbrir = null;   // (lo tecleado mientras llega lo de la saga)
function abreBuscador(q) {
  if (!M()) {
    if (porAbrir !== null) { porAbrir += q || ''; return; }
    porAbrir = q || '';
    const nota = h('div', { class: 'aviso-version', role: 'status', text: 'Cargando el buscador…' });
    document.body.appendChild(nota);
    cargaSaga().then(() => { const t = porAbrir; porAbrir = null; nota.remove(); abreBuscador(t); }, () => { porAbrir = null; nota.remove(); });
    return;
  }
  const ya = document.querySelector('.modal.bus input[type="search"]');
  if (ya) { ya.focus(); ya.select(); return; }
  const input = h('input', { type: 'search', placeholder: 'Un hechizo, una virtud, un personaje, una regla…', 'aria-label': 'Buscar en toda la web', autocomplete: 'off', value: q || '' });
  const caja = h('div'), pista = h('p', { class: 'fh', text: 'Busca en tu saga, los hechizos, las virtudes, las habilidades, el bestiario, las reglas y los libros. Con las flechas se pasa de un resultado a otro. Se abre también con Ctrl + K o con «/».' });
  const close = M().core.openModal('Buscar', [h('div', { class: 'search bus-q', html: ICON.search }, null), pista, caja], []);
  const box = [...document.querySelectorAll('.modal')].pop();
  box.classList.add('bus');
  box.querySelector('.bus-q').appendChild(input);
  monta(input, caja, { alIr: close, alCambiar: t => { pista.hidden = !!t; } });
  pideTodo();
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
}
/* the button of the magnifying glass, the keys and the box of the side panel (main.js) */
function iniciaBuscador() {
  const boton = cls => h('button', { type: 'button', class: cls, title: 'Buscar en toda la web (Ctrl + K)', 'aria-label': 'Buscar en toda la web', html: ICON.search, onclick: () => abreBuscador() });
  document.body.appendChild(boton('bus-btn'));
  const barra = document.querySelector('.topbar');
  if (barra) barra.appendChild(boton('bus-tb'));
  const lado = document.getElementById('sideq');
  const pasa = () => { const v = lado.value; lado.value = ''; document.body.classList.remove('nav-open'); abreBuscador(v); };
  lado.addEventListener('click', pasa);
  lado.addEventListener('input', () => { if (lado.value) pasa(); });
  lado.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); pasa(); } });
  document.addEventListener('keydown', ev => {
    const escribe = /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) || ev.target.isContentEditable;
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && !ev.shiftKey && ev.key.toLowerCase() === 'k') { ev.preventDefault(); if (!document.querySelector('.modal:not(.bus)')) abreBuscador(); } else if (ev.key === '/' && !ev.ctrlKey && !ev.metaKey && !escribe && !document.querySelector('.modal')) { ev.preventDefault(); abreBuscador(); }
  });
}

export { abreBuscador, iniciaBuscador, monta };
