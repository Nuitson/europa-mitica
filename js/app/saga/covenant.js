/* La alianza y la Orden en la web: la armería (armeria/{id}) y las demás alianzas de
   cada Tribunal (alianzas/{id}), que añade el máster. Los Tribunales son los trece de la Orden en 1220 (ArM5 cap. 1); la
   alianza de la saga está en el suyo (saga/estado → tribunal; Arazas, en Iberia) y el máster puede ocultar los que no use
   (saga/estado → tribOcultos). */
import { DOCS, h, LIBROS, scrollHint } from '../base.js';
import { page } from '../views.js';
import { S } from './state.js';
import { confirmButton, datalist, dbWrite, falta, field, inp, localDel, localPut, openModal, pjsSorted, sagaChanged, sagaCrumbs, sel, stamp, statusNote, toast } from './core.js';
import { canWrite, numv } from './rules.js';
import { writeEstado } from './seasons.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { openCombate, openPeligros } from './combate.js';
import { cargar as cargarVT, cargarLibGen, datos as datosVT, libGen, viewFicha } from './alianza.js';
import { detalleSituacion } from '../situacion.js';
import { TRIBUNALES } from '../tribunales.js';
import { PESTANAS_RECURSOS, viewRecursos } from './alianzarecursos.js';
import { miniatura } from './imagenes.js';
import { viewInteracciones } from './interacciones.js';

const tribName = k => { const t = TRIBUNALES.find(x => x[0] === k); return t ? t[1] : k; };
const tribTitle = k => { const n = tribName(k); return 'Tribunal ' + (/^(el|los) /.test(n) ? n.replace(/^el /, 'del ').replace(/^los /, 'de los ') : 'de ' + n); };
const sagaTrib = () => (S.estado && S.estado.tribunal) || 'iberia';
const tribHidden = () => new Set((S.estado && Array.isArray(S.estado.tribOcultos)) ? S.estado.tribOcultos : []);
/* the covenant's sheet in the saga's archive (Arazas: «Ficha de Arazas»), if it has one */
function fichaArchivo() { return Object.values(DOCS).find(d => d.saga && d.kind === 'alianza' && /ficha/i.test(d.id + ' ' + d.title)) || null; }
/* the saga's own covenant: its name and its sheet in the web (saga/alianza.js); the archive's, when there is one, is linked from it */
function sagaCov() {
  const W = window.EM_WEB, n = (W.saga && W.saga.alianza) || 'La alianza de la saga';
  return { _id: 'propia', n: n, href: '#alianza--propia', propia: true };
}
/* the covenants of the Tribunal books (data/alianzas.json, made by herramientas/alianzas_libros.py): with their magi and, when the
   book has it, each magus's sheet. Loaded once, the first time the Tribunals are drawn; then everything is redrawn. */
let BOOK = null, BOOK_P = null;
const normName = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function bookCovs() {
  if (!BOOK_P) BOOK_P = fetch('data/alianzas.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { BOOK = d; sagaChanged(); }).catch(() => { BOOK_P = null; });
  return BOOK ? BOOK.alianzas : [];
}
const bookOf = n => bookCovs().find(b => normName(b.n) === normName(n)) || null;
/* the blazon of a covenant: the picture its Tribunal book gives it (img/blasones/{id of data/alianzas.json}.webp, the ones in BLASONES;
   F&F and ToH:R have none) */
const BLASONES = new Set(["atd-coeris", "atd-evredika", "atd-histria", "atd-kezdo-valasz", "atd-laniena", "atd-lycaneon", "atd-scholomance", "atd-seuthopolis", "atd-tablinum", "gotf-dankmar", "gotf-durenmar", "gotf-fengheld", "gotf-heorot", "gotf-irencillia", "gotf-roznov", "gotf-triamore", "gotf-waddenzee", "l-l-confluensis", "l-l-cunfin", "l-l-exspectatio", "l-l-fudarus", "l-l-montverte", "l-l-nidi", "l-l-requies-aeterna", "l-l-spiders-palace", "tdi-aedes-saturni-casa-mercer-de-yubal", "tdi-ajabeba", "tdi-al-minzar", "tdi-al-qussas", "tdi-al-zahra", "tdi-alif", "tdi-alma-mater", "tdi-barda", "tdi-barzaj", "tdi-beit-midrash", "tdi-brigantia", "tdi-caium", "tdi-campus-stellae", "tdi-chazair", "tdi-durato", "tdi-duresca", "tdi-harra", "tdi-inverneira", "tdi-issah", "tdi-izaro", "tdi-jusjasun", "tdi-laminium", "tdi-lucis", "tdi-mare-iacum", "tdi-mons-niger", "tdi-olam-wa-ed", "tdi-pallantia-studium-generale", "tdi-pico-sacro", "tdi-porta-pandere", "tdi-posada-de-occelum-durii-casa-mercer", "tdi-praesidium-abditus", "tdi-prima", "tdi-qasr-dar-al-muchaddad", "tdi-salionca", "tdi-secunda", "tdi-serra-da-lousa", "tdi-tertia", "tdi-tremebriga", "tdi-victrix", "tdi-zaloquia", "tse-aegaea", "tse-epidauros", "tse-erebos", "tse-favonius", "tse-gigas", "tse-hedyosmos", "tse-ingasia", "tse-michaels-tabula", "tse-moeros-garden", "tse-oikos-tou-eleous", "tse-polyaigos", "tse-the-covenant-of-alexandria", "tse-xylinites"]);
const blasonDe = c => { const b = c && bookOf(c.n); return b && BLASONES.has(b.id) ? 'img/blasones/' + b.id + '.webp' : ''; };
/* the small pictures of a covenant in the lists: its own (the sheet's imgs.alianza), else its blazon of the Tribunal book, else the one of every covenant;
   and its tribunal as a map */
function imgAlianzaDe(c, cls) {
  const ficha = c.propia ? (S.estado || {}).ficha : (S.al[c._id] || {}).ficha, id = ficha && ficha.imgs && ficha.imgs.alianza || null, el = miniatura(id, 'alianza', cls || 'img-s', '');
  const bl = !id && blasonDe(c);
  if (bl) { el.src = bl; el.addEventListener('error', () => { el.src = 'img/defecto/alianza.svg'; }, { once: true }); }
  return el;
}
const imgTribDe = k => h('img', { class: 'img-mini img-s', src: 'img/tribunales/' + k + '.svg', alt: '', title: tribName(k), loading: 'lazy', decoding: 'async' });
/* the covenants of a Tribunal: the saga's own first, then the master's and the books', by name (one added by the master with a
   book covenant's name is that one, with the book's magi) */
function covenantsOf(k) {
  const L = Object.keys(S.al).map(id => Object.assign({ _id: id, href: '#alianza--' + id }, S.al[id])).filter(a => a.tribunal === k);
  const own = new Set(L.map(a => normName(a.n)).concat(sagaTrib() === k ? [normName(sagaCov().n)] : []));
  bookCovs().filter(b => b.trib === k && !own.has(normName(b.n))).forEach(b => L.push({ _id: 'l-' + b.id, href: '#alianza--l-' + b.id, n: b.n, libro: b.ab, ruinas: !!b.estado }));
  L.sort((a, b) => String(a.n || '').localeCompare(String(b.n || ''), 'es'));
  return (sagaTrib() === k ? [sagaCov()] : []).concat(L);
}

/* ---------- other covenants relevant to the saga: «Otras alianzas» (the master picks them from the ones in the web or creates one;
   saga/estado → otrasAlianzas, a list of covenant ids: «l-…» for a book's, the document's id for the master's) */
const otrasIds = () => (S.estado && Array.isArray(S.estado.otrasAlianzas)) ? S.estado.otrasAlianzas : [];
// the master can hide each one from the players (saga/estado → otrasOcultas, a list of ids)
const otrasOcultas = () => new Set((S.estado && Array.isArray(S.estado.otrasOcultas)) ? S.estado.otrasOcultas : []);
function allCovs() {
  const out = [];
  TRIBUNALES.forEach(([k]) => covenantsOf(k).filter(c => !c.propia).forEach(c => out.push(Object.assign({ trib: k }, c))));
  return out;
}
// the saga's other covenants; a player gets only the ones the master has not hidden
function otrasList() {
  const todas = allCovs(), oc = otrasOcultas(), dueno = S.owner === true;
  return otrasIds().map(id => todas.find(c => c._id === id)).filter(Boolean).map(c => Object.assign({}, c, { oculta: oc.has(c._id) })).filter(c => dueno || !c.oculta);
}
/* las alianzas aliadas: de las otras alianzas de la saga, las que tienen la relación «Aliada» (en su documento alianzas/{id}, o el que lleva su nombre si es la de un
   libro de Tribunal). El acceso a su biblioteca se da en Estaciones (bibaliada.js) */
const docDeCov = c => S.al[c._id] || Object.values(S.al).find(a => normName(a.n) === normName(c.n)) || null;
const aliadas = () => otrasList().filter(c => { const d = docDeCov(c); return d && d.relacion === 'aliada'; });
function visToggle(c) {
  const on = !c.oculta;
  const b = h('button', { type: 'button', class: 'hb-tog', 'aria-pressed': on ? 'true' : 'false', title: on ? 'Los jugadores la ven. Pulsa para ocultarla.' : 'Los jugadores no la ven. Pulsa para mostrarla.' },
    [h('span', { class: 'hb-tog-i', 'aria-hidden': 'true', text: on ? '✓' : '+' }), h('b', { text: on ? 'La ven' : 'Oculta' })]);
  b.addEventListener('click', async () => {
    b.disabled = true;
    const next = otrasOcultas();
    if (on) next.add(c._id); else next.delete(c._id);
    if (!await writeEstado({ otrasOcultas: [...next] }, 'Otras alianzas: ' + c.n + (on ? ' oculta a los jugadores' : ' visible para los jugadores'))) b.disabled = false;
  });
  return b;
}
const PICK = { open: false, q: '', trib: '' };   // the picker of «Otras alianzas» keeps its state while the page is redrawn
function viewOtras() {
  page.innerHTML = '';
  page.appendChild(sagaCrumbs([['Otras alianzas', null]]));
  page.appendChild(h('h1', { class: 'doc-title', text: 'Otras alianzas' }));
  document.title = 'Otras alianzas — Europa Mítica';
  page.appendChild(h('p', { class: 'doc-blurb', text: 'Las alianzas que importan para la saga, además de la propia. Cada una se abre con su ficha, sus magi y sus notas.' }));
  const content = h('div', { class: 'content', style: 'margin-top:18px' });
  const note = statusNote(); if (note) content.appendChild(note);
  const can = canWrite() && S.owner === true;
  const L = otrasList();
  const guardar = (ids, msg) => writeEstado({ otrasAlianzas: ids }, msg);
  if (can) {
    const panel = h('div', { class: 'otras-pick' });
    const toggle = h('button', { type: 'button', class: 'btn', 'aria-expanded': String(PICK.open) }, PICK.open ? 'Cerrar el buscador' : 'Añadir una alianza que ya existe');
    toggle.addEventListener('click', () => { PICK.open = !PICK.open; viewOtras(); });
    content.appendChild(h('div', { class: 'actions' }, [toggle,
      h('button', { type: 'button', class: 'btn ghost', onclick: () => openAlEditor(null, null, id => guardar(otrasIds().concat(id), 'Otras alianzas: alianza nueva')) }, 'Crear una alianza nueva')]));
    if (PICK.open) {
      const res = h('ul', { class: 'otras-res', style: 'list-style:none;margin:10px 0 0;padding:0;max-height:340px;overflow:auto;border:1px solid var(--line, #3a312b);border-radius:8px' });
      const nota = h('p', { class: 'fh' });
      const pinta = () => {
        const q = normName(PICK.q), ya = new Set(otrasIds());
        const L2 = allCovs().filter(c => !ya.has(c._id) && (!PICK.trib || c.trib === PICK.trib) && (!q || normName(c.n).includes(q)));
        res.innerHTML = '';
        L2.slice(0, 80).forEach(c => {
          const b = h('button', { type: 'button', class: 'btn ghost', style: 'flex:none' }, 'Añadir');
          // a covenant of a Tribunal book is made whole: the creator opens with it as its template (its data, its sheet for the generator, its magi)
          b.addEventListener('click', async () => {
            if (c.libro && c._id.startsWith('l-')) { openAlEditor(null, c.trib, nid => guardar(otrasIds().concat(nid), 'Otras alianzas: añadida ' + c.n), c._id.slice(2)); return; }
            b.disabled = true; if (!await guardar(otrasIds().concat(c._id), 'Otras alianzas: añadida ' + c.n)) { b.disabled = false; return; }
            // one of the saga's own, still empty, with the name of a book covenant (made and then taken off the list): the creator opens on it with the book's as template
            const fi = (S.al[c._id] || {}).ficha, lb = bookCovs().find(x => x.trib === c.trib && normName(x.n) === normName(c.n));
            if (lb && !(fi && ((fi.vt || []).length || String(fi.notas || '').trim() || String(fi.lugar || '').trim()))) openAlEditor(c._id, c.trib, null, lb.id);
          });
          res.appendChild(h('li', { style: 'display:flex;align-items:center;gap:12px;padding:8px 12px;border-bottom:1px solid var(--line, #3a312b)' }, [
            imgAlianzaDe(c), imgTribDe(c.trib),
            h('div', { style: 'flex:1;min-width:0' }, [h('b', { text: c.n }), h('div', { class: 'note', text: tribName(c.trib).replace(/^(el|los) /, '').replace(/^./, m => m.toUpperCase()) + (c.libro ? ' · ' + c.libro : '') + (c.ruinas ? ' · en ruinas' : '') })]), b]));
        });
        nota.textContent = L2.length ? (L2.length > 80 ? 'Mostrando 80 de ' + L2.length + ': escribe para afinar.' : L2.length + (L2.length === 1 ? ' alianza' : ' alianzas')) : 'Ninguna coincide.';
      };
      const q = h('input', { type: 'search', class: 'inp', placeholder: 'Buscar por nombre…', value: PICK.q, 'aria-label': 'Buscar alianza', style: 'flex:1;min-width:180px' });
      q.addEventListener('input', () => { PICK.q = q.value; pinta(); });
      const tr = h('select', { class: 'inp', 'aria-label': 'Filtrar por Tribunal' }, [h('option', { value: '', text: 'Todos los Tribunales' })].concat(TRIBUNALES.map(([k, n]) => h('option', { value: k, text: n.replace(/^(el|los) /, '').replace(/^./, m => m.toUpperCase()) }))));
      tr.value = PICK.trib;
      tr.addEventListener('change', () => { PICK.trib = tr.value; pinta(); });
      panel.appendChild(h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;margin-top:12px' }, [q, tr]));
      panel.appendChild(nota); panel.appendChild(res);
      pinta();
      content.appendChild(panel);
    }
  }
  if (!L.length) content.appendChild(h('p', { class: 'note', text: can ? 'Todavía no hay ninguna. Añade una de las que ya existen o crea una nueva.' : 'El máster todavía no ha añadido ninguna.' }));
  else {
    const tb = h('tbody');
    L.forEach(c => tb.appendChild(h('tr', null, [
      h('td', null, h('div', { class: 'cov-cel' }, [imgAlianzaDe(c), h('a', { class: 'lnk', href: c.href, text: c.n })])),
      h('td', null, h('div', { class: 'cov-cel' }, [imgTribDe(c.trib), h('span', { text: tribTitle(c.trib) + (c.libro ? ' · ' + c.libro : '') })])),
      can ? h('td', null, visToggle(c)) : null,
      can ? h('td', { class: 'act' }, [c.libro ? null : h('button', { type: 'button', class: 'lnk', onclick: () => openAlEditor(c._id) }, 'Editar '), h('button', { type: 'button', class: 'lnk', onclick: () => writeEstado({ otrasAlianzas: otrasIds().filter(x => x !== c._id), otrasOcultas: [...otrasOcultas()].filter(x => x !== c._id) }, 'Otras alianzas: quitada ' + c.n) }, 'Quitar')]) : null])));
    content.appendChild(h('div', { class: 'tw' }, h('table', { class: 'mini' }, [
      h('thead', null, h('tr', null, ['Alianza', 'Tribunal'].concat(can ? ['Jugadores', ''] : []).map(t => h('th', { scope: 'col', text: t })))), tb])));
  }
  page.appendChild(content);
}

/* ---------- armoury */
const ARM_TIPOS = ['Arma', 'Armadura', 'Escudo', 'Munición', 'Objeto mágico', 'Conexión Arcana', 'Equipo', 'Otro'];
// how many there are: 0 is kept (spent, lost or lent), a missing figure counts as one
const cantOf = x => x.cant === '' || x.cant == null ? 1 : numv(x.cant);
function viewArmeria() {
  page.innerHTML = '';
  page.appendChild(sagaCrumbs([['Alianza Principal', null], ['Armería', null]]));
  page.appendChild(h('h1', { class: 'doc-title', text: 'Armería' }));
  document.title = 'Armería — Europa Mítica';
  page.appendChild(h('p', { class: 'doc-blurb', text: 'Las armas, armaduras y el equipo de la alianza, y quién los lleva.' }));
  page.appendChild(h('div', { class: 'actions' }, [canWrite() ? h('button', { type: 'button', class: 'btn', onclick: () => openArmEditor(null) }, 'Añadir a la armería') : null,
    canWrite() ? h('button', { type: 'button', class: 'btn ghost', title: 'Los objetos encantados de «Alianzas» que hacen el trabajo de un habitante: se abren en el generador de objetos, que los guarda aquí', onclick: () => import('../objetos.js').then(m => m.openEjemplos({})) }, 'Objetos encantados de «Alianzas»') : null,
    S.owner === true ? h('button', { type: 'button', class: 'btn ghost', onclick: () => openCombate() }, 'Asistente de combate') : null,
    h('button', { type: 'button', class: 'btn ghost', onclick: () => openPeligros() }, 'Peligros y viajes')]));
  const content = h('div', { class: 'content', style: 'margin-top:18px' });
  const note = statusNote(); if (note) content.appendChild(note);
  const L = Object.keys(S.arm).map(id => Object.assign({ _id: id }, S.arm[id]))
    .sort((a, b) => ARM_TIPOS.indexOf(a.tipo) - ARM_TIPOS.indexOf(b.tipo) || String(a.n || '').localeCompare(String(b.n || ''), 'es'));
  if (!L.length) content.appendChild(h('p', { class: 'note', text: 'La armería está vacía.' }));
  else {
    content.appendChild(h('p', { class: 'fh', text: L.reduce((s, x) => s + cantOf(x), 0) + ' piezas en ' + L.length + (L.length === 1 ? ' entrada' : ' entradas') }));
    const tb = h('tbody');
    L.forEach(x => tb.appendChild(h('tr', { 'data-k': 'arm.' + x._id }, [
      h('td', null, [h('b', { text: x.n }), x.nota ? h('div', { class: 'note', text: x.nota }) : null]),
      h('td', { text: x.tipo || '' }), h('td', { class: 'num', text: String(cantOf(x)) }), h('td', { text: x.donde || '' }),
      canWrite() ? h('td', { class: 'act' }, h('button', { type: 'button', class: 'lnk', onclick: () => openArmEditor(x._id) }, 'Editar')) : null])));
    content.appendChild(h('div', { class: 'tw' }, h('table', { class: 'mini' }, [
      h('thead', null, h('tr', null, ['Objeto', 'Tipo', 'Cantidad', 'Quién lo lleva o dónde está'].concat(canWrite() ? [''] : []).map(t => h('th', { scope: 'col', text: t })))), tb])));
  }
  page.appendChild(content);
}
function openArmEditor(id) {
  const ex = id ? S.arm[id] : null;
  const d = Object.assign({ n: '', tipo: 'Arma', cant: 1, donde: '', nota: '' }, ex || {});
  const dl = datalist('dl-arm-donde', ['En la armería'].concat(pjsSorted(true).map(p => p.nombre)));
  const nIn = inp(d.n, v => { d.n = v; }, { placeholder: 'Espada larga, cota de malla, ballesta…' });
  const body = [field('Objeto', nIn, null, 'req'),
    h('div', { class: 'fld-row tri' }, [field('Tipo', sel(ARM_TIPOS, d.tipo, v => { d.tipo = v; })), field('Cantidad', inp(d.cant, v => { d.cant = v; }, { type: 'number', min: '0', inputmode: 'numeric' })),
      field('Quién lo lleva', inp(d.donde, v => { d.donde = v; }, { list: dl, autocomplete: 'off' }))]),
    field('Nota', inp(d.nota, v => { d.nota = v; }, { placeholder: 'Calidad, estado, de dónde viene…' }))];
  const valida = () => (String(d.n || '').trim() ? null : [nIn, 'Escribe qué es.']);
  const doc = () => Object.assign({ n: String(d.n || '').trim(), tipo: d.tipo, cant: d.cant === '' || d.cant == null ? 1 : Math.max(0, parseInt(d.cant, 10) || 0), donde: String(d.donde || '').trim(), nota: String(d.nota || '').trim() },
    ex && ex.nivel ? { nivel: ex.nivel } : {}, ex && ex.auto ? { auto: ex.auto } : {});   // the level of the effects of a magic item, when the covenant's sheet put it there (saga/pcedit.js)
  saveModal(ex ? 'Armería' : 'Añadir a la armería', 'armeria', 'arm', id, ex, body, () => {
    const e = valida();
    if (e) { falta(e[0], e[1]); return null; }
    return doc();
  }, null, { valida: valida, doc: doc, recargar: () => openArmEditor(id) });
}

/* ---------- other covenants */
function viewAlianza(id, tab) {
  page.innerHTML = '';
  if (id === 'propia') { viewFicha(tab); return; }
  if (String(id).startsWith('l-')) { viewBookCov(id.slice(2), tab); return; }
  const a = S.al[id];
  if (a) {
    // another covenant: the same sheet as the saga's (alianza.js), with its library and Build Points after the sheets
    // and «Interacciones»: the players' characters there and «Comerciante» (interacciones.js)
    viewFicha(tab, id, { tabs: PESTANAS_RECURSOS.concat([['interacciones', 'Interacciones']]), render: (content, k, f, guarda) => (k === 'interacciones'
      ? viewInteracciones(content, { id: id, n: a.n, trib: a.tribunal }, f, guarda, (sagaCov() || {}).n) : viewRecursos(content, k, { id: id, n: a.n, trib: a.tribunal })) });
    return;
  }
  page.appendChild(sagaCrumbs([['Otras alianzas', '#otras-alianzas'], ['Alianza', null]]));
  page.appendChild(h('h1', { class: 'doc-title', text: 'Alianza' }));
  page.appendChild(h('div', { class: 'content' }, statusNote() || h('p', { class: 'note', text: 'Esta alianza ya no está en la saga.' })));
}

/* a covenant of a Tribunal book (data/alianzas.json): the tabs Ficha (what the book says of it: its box in Iberia and Rome, what its
   text says in the others), Descripción (its text in the book) and Magi (each with its text and its sheet). The texts are one file per
   book (data/alianzas/<libro>.json), fetched the first time one of its covenants is opened. */
const TEXTOS = {}, TEXTOS_P = {};
function bookTexts(ab) {
  const f = BOOK && BOOK.libros[ab] && BOOK.libros[ab].f;
  if (!f) return null;
  if (!TEXTOS_P[ab]) TEXTOS_P[ab] = fetch('data/alianzas/' + f + '.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { TEXTOS[ab] = d; sagaChanged(); }).catch(() => { TEXTOS_P[ab] = null; });
  return TEXTOS[ab] || null;
}
const libroTit = ab => ((BOOK && BOOK.libros[ab]) || { t: ab }).t;
// the file name of a book's data (data/alianzas/<f>.json and the generator's sheets, gen-<f>.json)
const libroF = ab => (BOOK && BOOK.libros[ab] && BOOK.libros[ab].f) || '';
const ESCANEADO = new Set(['ToH:R']);   // tercera edición, escaneada: el texto tiene errores de reconocimiento
function bookRef(ab, p, text) {
  const bk = LIBROS.libros[ab], info = (BOOK && BOOK.libros[ab]) || { t: ab, idi: 'en' };
  const url = bk && (info.idi === 'es' ? bk.es : bk.en);
  return url ? h('a', { class: 'ref-a', href: url + '#page=' + p, target: '_blank', rel: 'noopener', title: 'Abrir «' + info.t + '» en la página ' + p + ' del PDF', text: text })
    : h('span', { text: text });
}
const paginas = b => b.pf && b.pf !== b.p ? 'páginas ' + b.p + '–' + b.pf : 'página ' + b.p;
function textoLibro(bls) {
  const out = [];
  (bls || []).forEach(([hd, ps]) => {
    if (hd) out.push(h('h3', { class: 'bal-sh', text: hd }));
    ps.forEach(p => out.push(h('p', { text: p })));
  });
  return out;
}
/* what the covenant generator takes from the book's text (data/alianzas/gen-<libro>.json, alianza.js): place, summary and Boons and
   Hooks, under the book's box; each file is fetched the first time and the page is drawn again */
function fichaGenerador(content, b) {
  const g = libGen(b.id), D = datosVT();
  if (!g || !D) {
    cargarLibGen(libroF(b.ab)).then(d => { if (d && d[b.id] && datosVT()) sagaChanged(); });
    if (!D) cargarVT().catch(() => null);
    return;
  }
  content.appendChild(h('h2', { class: 'sheet-h', text: 'Para el generador de alianzas' }));
  const dl = h('dl', { class: 'kv' }, [h('dt', { text: 'Lugar' }), h('dd', { text: g.lugar })].concat((g.aprendices || []).length ? [h('dt', { text: 'Aprendices' }),
    h('dd', { text: g.aprendices.map(a => a.n + (a.maestro ? ', de ' + a.maestro : '') + (a.casa ? ' (' + a.casa + ')' : '')).join('; ') })] : []));
  content.appendChild(dl);
  content.appendChild(detalleSituacion(Object.assign({ lib: true }, g), D));
  content.appendChild(h('p', { class: 'note bal-nota', text: 'Sacado de su texto en el libro; las Ventajas y Trabas no están compensadas, son las que cuenta. '
    + 'Para tenerla en la saga con su ficha entera (habitantes, aura, finanzas…), en «Otras alianzas» → «Crear una alianza nueva» → «Empezar desde» elige esta alianza.' }));
}
function viewBookCov(id, tab) {
  bookCovs();
  const b = BOOK && BOOK.alianzas.find(x => x.id === id);
  page.appendChild(sagaCrumbs([['Alianzas', canWrite() && S.owner === true ? '#master--tribunales' : null], [b ? b.n : 'Alianza', null]]));
  const content = h('div', { class: 'content' });
  if (!b) {
    page.appendChild(h('h1', { class: 'doc-title', text: 'Alianza' }));
    content.appendChild(h('p', { class: 'note', text: BOOK ? 'Esta alianza no está en los libros.' : 'Cargando las alianzas de los libros…' }));
    page.appendChild(content);
    return;
  }
  const sheets = [['ficha', 'Ficha'], ['descripcion', 'Descripción']].concat(b.magos.length ? [['magi', 'Magi · ' + b.magos.length]] : [], PESTANAS_RECURSOS);
  const cur = sheets.some(s => s[0] === tab) ? tab : 'ficha';
  const curT = sheets.find(s => s[0] === cur)[1];
  page.appendChild(h('h1', { class: 'doc-title', text: b.n }));
  document.title = b.n + (cur !== 'ficha' ? ' · ' + curT.replace(/ · \d+$/, '') : '') + ' — Europa Mítica';
  page.appendChild(h('div', { class: 'doc-meta' }, [h('span', { text: tribTitle(b.trib) }), h('span', { text: libroTit(b.ab) }), b.estado ? h('span', { text: 'En ruinas' }) : null]));
  const tabs = h('div', { class: 'tabs', role: 'navigation', 'aria-label': 'Pestañas de ' + b.n },
    sheets.map(([k, t]) => h('a', { class: 'tab', href: '#alianza--l-' + b.id + (k === 'ficha' ? '' : '--' + k), 'aria-current': k === cur ? 'page' : null, text: t })));
  page.appendChild(h('div', { class: 'tabs-wrap' }, tabs));
  scrollHint(tabs, tabs.querySelector('[aria-current="page"]'));
  page.appendChild(content);
  content.appendChild(h('h2', { class: 'sheet-h', text: curT.replace(/ · \d+$/, '') }));
  // its library and Build Points, kept by the saga in a document with its name (alianzarecursos.js)
  if (PESTANAS_RECURSOS.some(x => x[0] === cur)) { viewRecursos(content, cur, { n: b.n, trib: b.trib }); return; }
  const T = bookTexts(b.ab), t = T && T[b.id];
  const fuente = ['De ', h('i', { text: libroTit(b.ab) }), ', ', bookRef(b.ab, b.p, paginas(b) + ' del PDF'), '.'];
  if (cur === 'ficha') {
    const dl = h('dl', { class: 'kv' });
    b.ficha.forEach(([k, v]) => { dl.appendChild(h('dt', { text: k })); dl.appendChild(h('dd', { text: v })); });
    dl.appendChild(h('dt', { text: 'Libro' }));
    dl.appendChild(h('dd', null, [h('i', { text: libroTit(b.ab) }), ', ', bookRef(b.ab, b.p, paginas(b) + ' del PDF')]));
    content.appendChild(dl);
    content.appendChild(h('p', { class: 'note bal-nota', text: b.ab === 'TdI' ? 'La ficha es el recuadro de la alianza en el libro.'
      : ESCANEADO.has(b.ab) ? 'La ficha es el recuadro de la alianza en el libro (tercera edición, escaneada: puede tener errores de reconocimiento).'
      : 'La estación, el año de fundación, el aura, la domus magna y el espíritu patrón salen del texto del libro cuando lo dice; si falta alguno, el libro no lo da de forma explícita.' }));
    fichaGenerador(content, b);
    return;
  }
  if (!t) { content.appendChild(h('p', { class: 'note', text: TEXTOS_P[b.ab] ? 'Cargando los textos del libro…' : 'No se han podido cargar los textos del libro.' })); return; }
  if (ESCANEADO.has(b.ab)) content.appendChild(h('p', { class: 'note bal-nota', text: 'Texto del escaneado de la tercera edición: tiene errores de reconocimiento y algún párrafo de la columna de al lado. Ante la duda, abre el PDF.' }));
  if (cur === 'descripcion') {
    content.appendChild(h('p', { class: 'bal-src' }, fuente));
    const ps = textoLibro(t.desc);
    if (ps.length) ps.forEach(n => content.appendChild(n));
    else content.appendChild(h('p', { class: 'note', text: 'Sin texto: mira la página del libro.' }));
    return;
  }
  // magi: cada uno con su texto y su ficha
  content.appendChild(h('p', { class: 'bal-src' }, fuente));
  b.magos.forEach((m, i) => {
    const x = t.magos[i] || { t: [], f: '' };
    const sec = h('section', { class: 'bal-mago' }, [
      h('div', { class: 'bal-mh' }, [h('h3', { class: 'bal-n', text: m.n }), m.casa ? h('span', { class: 'vtag', text: m.casa }) : null,
        m.cargo ? h('span', { class: 'bal-c', text: m.cargo }) : null, m.p ? h('span', { class: 'bal-p' }, bookRef(b.ab, m.p, 'p. ' + m.p)) : null])]);
    textoLibro(x.t).forEach(n => sec.appendChild(n));
    if (x.f) sec.appendChild(h('details', { class: 'bal-fd', open: !x.t.length ? true : null }, [h('summary', { text: 'Ficha' }), h('div', { class: 'bal-ficha', text: x.f })]));
    if (!x.t.length && !x.f) sec.appendChild(h('p', { class: 'note', text: 'El libro solo lo nombra aquí: mira su página.' }));
    content.appendChild(sec);
  });
}
// create or edit a covenant of the Tribunals: the one creator of alianzas (creadoralianza.js)
function openAlEditor(id, trib, onSaved, libro) { import('./creadoralianza.js').then(m => m.abrirCreador({ id: id || null, trib: trib, onSaved: onSaved, libro: libro })); }

/* a modal that saves one document of a collection: col (server path), key (in S), build() → the document or null. With ed
   ({ valida() → [field, reason] or null, doc() → the document, recargar() → the same editor again }), one that exists saves as it
   changes (autoguardado.js); a new one is still made with its button */
function saveModal(title, col, key, id, ex, body, build, onSaved, ed) {
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  const vivo = !!(ex && ed);
  let auto = null;
  const actions = [vivo ? null : save, h('button', { type: 'button', class: 'btn ghost', onclick: () => (vivo ? close.ask() : close()) }, vivo ? 'Cerrar' : 'Cancelar')].filter(Boolean);
  // (the saving stops first, and whatever was saving ends; if it cannot be deleted, the editor opens again, saving as it changes)
  if (ex) actions.push(confirmButton('Borrar', 'Pulsa otra vez para borrar', async () => {
    if (auto) await auto.apaga();
    if (await dbWrite(() => S.db.doc(col + '/' + id).delete(), 'Borrado')) { localDel(key, id); close(); }
    else if (vivo) { close(); if (S[key] && S[key][id]) ed.recargar(); }
  }));
  const close = openModal(title, body, actions, () => (auto ? auto.alCerrar() : ''));
  // the document as it is now with the form's fields over it: what the form does not know (its picture, the marks of the sheet…) stays
  const sobre = o => Object.assign({}, S[key] && S[key][id], o);
  if (vivo) {
    const out = () => Object.assign(ed.doc(), ex.creado ? { creado: ex.creado } : {});
    auto = autoGuardado({ caja: [...document.querySelectorAll('.modal')].pop(), foto: () => JSON.stringify(out()), valida: ed.valida, rutas: [col + '/' + id], cierra: () => close(),
      guardar: async () => {
        if (!(S[key] && S[key][id])) { auto.apaga(); close(); toast('Otra persona lo ha borrado.'); return false; }
        const o = sobre(out()), ok = await dbWrite(() => S.db.doc(col + '/' + id).set(stamp(o, false)), null);
        if (ok) localPut(key, id, o);
        return !!ok;
      },
      recargar: como => { close(); if (S[key] && S[key][id]) { ed.recargar(); restaura([...document.querySelectorAll('.modal')].pop(), como); } } });
    return;
  }
  save.addEventListener('click', async () => {
    const out = build();
    if (!out) return;
    if (ex && ex.creado) out.creado = ex.creado;
    if (ex && !(S[key] && S[key][id])) { close(); toast('Otra persona lo ha borrado.'); return; }
    const ref = ex ? S.db.doc(col + '/' + id) : S.db.collection(col).doc(), o = ex ? sobre(out) : out;
    save.disabled = true;
    const ok = await dbWrite(() => ref.set(stamp(o, !ex)), 'Guardado');
    save.disabled = false;
    if (ok) { localPut(key, ref.id, o); close(); if (onSaved) onSaved(ref.id); }

  });
}

/* ---------- the master's screen: the Tribunals in the side panel and the covenants in each */
function masterTribunales() {
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-tr-h' });
  sec.appendChild(h('h2', { class: 'm-h', id: 'm-tr-h', text: 'Tribunales y alianzas' }));
  sec.appendChild(h('p', { class: 'doc-blurb', text: 'Los Tribunales salen en el índice, en la sección del máster, con sus alianzas dentro: las de los libros de Tribunales (con sus magi y sus fichas) y las que añadas. Oculta los que no uses en la saga.' }));
  const hidden = tribHidden(), can = canWrite();
  sec.appendChild(field('Tribunal de la alianza de la saga', sel(TRIBUNALES, sagaTrib(), v => { writeEstado({ tribunal: v }, sagaCov().n + ': ' + tribTitle(v)); }, { disabled: can ? null : true, style: 'max-width:320px' })));
  const row = h('div', { class: 'hb-row m-trib', role: 'group', 'aria-label': 'Tribunales que salen en el índice' });
  TRIBUNALES.forEach(([k, n]) => {
    const on = !hidden.has(k), cnt = covenantsOf(k).length;
    const b = h('button', { type: 'button', class: 'hb-tog', 'aria-pressed': on ? 'true' : 'false', disabled: can ? null : true, title: (on ? 'Ocultar en el índice: ' : 'Mostrar en el índice: ') + tribTitle(k) },
      [h('span', { class: 'hb-tog-i', 'aria-hidden': 'true', text: on ? '✓' : '+' }), h('b', { text: n.replace(/^(el|los) /, '') }), h('small', { text: cnt ? cnt + (cnt === 1 ? ' alianza' : ' alianzas') : 'sin alianzas' })]);
    b.addEventListener('click', async () => {
      b.disabled = true;
      const next = new Set(tribHidden());
      if (on) next.add(k); else next.delete(k);
      if (!await writeEstado({ tribOcultos: [...next] }, (on ? 'Oculto: ' : 'Visible: ') + tribTitle(k))) b.disabled = !can;
    });
    row.appendChild(b);
  });
  sec.appendChild(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Tribunales en el índice' }), row]));
  if (can) sec.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', onclick: () => openAlEditor(null) }, 'Añadir alianza')));
  const list = h('div', { class: 'm-covs' });
  TRIBUNALES.forEach(([k]) => {
    const L = covenantsOf(k);
    if (!L.length) return;
    list.appendChild(h('h3', { class: 'm-sub con-img' }, [imgTribDe(k), h('span', { text: tribTitle(k) + (hidden.has(k) ? ' · oculto en el índice' : '') })]));
    const li = a => h('li', { class: 'm-cov-i' }, [imgAlianzaDe(a), h('a', { class: 'lnk', href: a.href, text: a.n }), a.propia ? h('small', { text: ' · la alianza de la saga' })
      : a.libro ? h('small', { text: ' · ' + a.libro }) : can ? h('button', { type: 'button', class: 'lnk', onclick: () => openAlEditor(a._id) }, ' Editar') : null]);
    list.appendChild(h('ul', { class: 'm-cov-l' }, L.filter(a => !a.ruinas).map(li)));
    const R = L.filter(a => a.ruinas);
    if (R.length) list.appendChild(h('details', { class: 'm-ruinas' }, [h('summary', { text: 'En ruinas o desaparecidas · ' + R.length }), h('ul', { class: 'm-cov-l' }, R.map(li))]));
  });
  sec.appendChild(list);
  return sec;
}

export { aliadas, blasonDe, imgAlianzaDe, bookCovs, docDeCov, covenantsOf, fichaArchivo, libroF, masterTribunales, sagaCov, sagaTrib, TRIBUNALES, tribHidden, tribName, tribTitle, viewAlianza, viewArmeria, otrasList, viewOtras };
