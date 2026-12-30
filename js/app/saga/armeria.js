/* La armería de la alianza (#armeria), con el esquema de la biblioteca (saga/biblioteca.js), en pestañas:
   - Inicio (#armeria): cuánto hay de cada clase, las herramientas y todos los objetos.
   - Armas mágicas y encantadas, Armaduras mágicas y encantadas, Conexiones Arcanas, Objetos mágicos, Objetos singulares y Equipo
     mundano (#armeria--armas…; ARM_CLASES en rules.js): los de armeria/{id} de cada clase, con su botón de añadir.
   Cada objeto es una tarjeta como la de un libro (tarjetalibro.js): su imagen o un dibujo de su clase (de un objeto encantado, con el
   color de su Arte), qué es, su nota y quién lo lleva; al pulsarla se abre grande, con sus datos y el botón de editarlo. La lista se puede
   ver también como tabla. Un arma, un escudo o una armadura dice cuál es de las mundanas (base) y sus valores (st), los básicos o
   mejorados: los que tiene quien la equipa (equipo.js, conArsenal). */
import { ABBR, artOf, ARTS_F, ARTS_T, artVar, h, R, scrollHint } from '../base.js';
import { page } from '../views.js';
import { S } from './state.js';
import { confirmButton, datalist, dbWrite, falta, field, inp, localDel, localPut, openModal, pjsSorted, sagaCrumbs, sel, stamp, statusNote, toast } from './core.js';
import { puede, SIN_PERMISO, ARM_CLASES, ARM_TIPOS, canWrite, claseArm, esMagico, esMio, numv, quedaArm } from './rules.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { campoImagen, guardaImagen } from './imagenlibro.js';
import { cuadricula, filas, tarjeta } from './tarjetalibro.js';
import { cambiaImg, guardaFoto } from './imagenes.js';
import { conVista } from './biblioteca.js';
import { dibujoForma, guardaAspecto, selectorForma } from './formaobjeto.js';
import { cambiaUso } from './actividades.js';
import { stDe } from './equipo.js';
import { chipsTefo } from './hechizotip.js';
import { campoValores, guardaValores, stTxt } from './valoresarma.js';

// (read when it is drawn, not on loading: rules.js and this one import each other in a circle)
const pestanas = () => [['inicio', 'Inicio']].concat(ARM_CLASES);
const VACIO = { armas: 'No hay armas ni escudos mágicos todavía.', armaduras: 'No hay armaduras mágicas todavía.', conexiones: 'No hay Conexiones Arcanas todavía.', objetos: 'No hay objetos mágicos todavía.',
  singulares: 'No hay objetos singulares todavía.', mundano: 'No hay equipo mundano todavía: las armas, armaduras y cosas sin magia.' };
const DEPASO = ' que los magos crean en sus estaciones: entran solas al pasar la estación, de uso común o en secreto.';
const AYUDA = { armas: 'Las armas y los escudos' + DEPASO.replace('solas', 'solos'), armaduras: 'Las armaduras' + DEPASO, conexiones: 'Las Conexiones Arcanas que los magos fijan en sus estaciones: entran solas al pasar la estación, de uso común o en secreto.',
  objetos: 'Los demás objetos' + DEPASO.replace('solas', 'solos'), singulares: 'Los objetos que se encuentran en las aventuras: reliquias, artefactos y otras piezas únicas.', mundano: 'Las armas, armaduras y cosas sin magia.' };
const tabDe = x => claseArm(x)[0];
// how many there are: a missing figure counts as one; what has 0 is not shown (quedaArm), only in «Ver los que no se muestran»
const cantOf = x => x.cant === '' || x.cant == null ? 1 : numv(x.cant);
const objetos = agotados => Object.keys(S.arm).filter(id => quedaArm(S.arm[id]) === !agotados).map(id => Object.assign({ _id: id }, S.arm[id]))
  .sort((a, b) => ARM_TIPOS.indexOf(a.tipo) - ARM_TIPOS.indexOf(b.tipo) || String(a.n || '').localeCompare(String(b.n || ''), 'es'));

/* ---------- the card of an object */
// (fixed, so that the emblem reads the same on a light or a dark page)
const COLOR = { 'Arma mágica': '#7a1a3a', 'Escudo mágico': '#7a1a3a', 'Armadura mágica': '#1f4d63', 'Objeto singular': '#7a5a12', Arma: '#7d1f14', Armadura: '#4d5560', Escudo: '#6b5320', 'Munición': '#5c4a2a', 'Objeto mágico': '#3f3b78', 'Conexión Arcana': '#4a3568', Equipo: '#4c6135' };
const DIBUJO = {
  Arma: '<path d="M54 100V52l6-13 6 13v48z"/><path d="M60 52v44M43 101h34M60 102v17"/><circle cx="60" cy="123" r="4"/>',
  Armadura: '<path d="M42 50l10-6c4 7 12 7 16 0l10 6 5 17-7 4v37c-10 8-22 8-32 0V71l-7-4z"/><path d="M60 56v56M46 84h28"/>',
  Escudo: '<path d="M60 42c8 6 18 8 27 8 0 34-9 54-27 67-18-13-27-33-27-67 9 0 19-2 27-8z"/><path d="M60 43v73M35 72h50"/>',
  'Munición': '<path d="M42 118l28-66M70 52l-11 7M70 52l3 13M42 118l-2-12M42 118l10-7M78 118L50 52M50 52l11 7M50 52l-3 13M78 118l2-12M78 118l-10-7"/>',
  'Objeto mágico': '<circle cx="60" cy="96" r="22"/><circle cx="60" cy="96" r="16"/><path d="M48 66l12-17 12 17-12 9zM48 66h24M60 34v7M38 42l5 5M82 42l-5 5"/>',
  'Conexión Arcana': '<circle cx="47" cy="80" r="19"/><circle cx="73" cy="80" r="19"/>',
  Equipo: '<path d="M44 62h32l8 45c0 8-9 11-24 11s-24-3-24-11z"/><path d="M50 62c0-17 20-17 20 0M41 86h38M55 86v10h10V86"/>',
  'Objeto singular': '<path d="M46 48h28v22c0 20-28 20-28 0zM46 54H36c0 14 4 18 12 19M74 54h10c0 14-4 18-12 19M60 85v18M46 112h28M50 112c0-9 20-9 20 0"/><path d="M60 55l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z"/>',
  Otro: '<path d="M36 72c0-17 48-17 48 0v38H36zM36 80h48"/><rect x="55" y="75" width="10" height="13" rx="2"/>'
};
DIBUJO['Arma mágica'] = DIBUJO.Arma; DIBUJO['Escudo mágico'] = DIBUJO.Escudo; DIBUJO['Armadura mágica'] = DIBUJO.Armadura;
/* a plate with its emblem, as the drawn cover of a book: in the colour of its kind */
function dibujoObjeto(color, tipo) {
  return h('div', { class: 'bk-dibujo', style: 'color:' + color, html: '<svg viewBox="0 0 120 160" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' +
    '<rect x="8" y="10" width="104" height="140" rx="8" fill="currentColor"/><rect x="8" y="84" width="104" height="66" rx="8" fill="#000" opacity=".12"/>' +
    '<rect x="16" y="18" width="88" height="124" rx="5" fill="none" stroke="#f1dc9a" stroke-width="1.6" opacity=".8"/><rect x="20" y="22" width="80" height="116" rx="3" fill="none" stroke="#f1dc9a" stroke-width=".8" opacity=".55"/>' +
    '<g fill="none" stroke="#f6e7b4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + (DIBUJO[tipo] || DIBUJO.Otro) + '</g></svg>' });
}
/* a magic item: its own drawing, by its shape and its material, on the same plate */
function dibujoMagico(x) {
  const el = dibujoObjeto(colorDe(x), x.tipo), g = el.querySelector('g');
  if (g) g.remove();
  el.classList.add('bk-forma'); el.appendChild(dibujoForma(Object.assign({ clase: x.tipo }, x), true));
  return el;
}
/* the Technique and the Form an enchanted object's note says («ReMe 20», «Creo Ignem 10») */
const deAbbr = (L, t) => L.find(a => ABBR[a].toLowerCase() === t.toLowerCase() || a.toLowerCase() === t.toLowerCase()) || '';
const RE_TF = new RegExp('(?:^|[^\\wáéíóúñ])(' + ARTS_T.map(a => ABBR[a] + '|' + a).join('|') + ')\\s?(' + ARTS_F.map(a => ABBR[a] + '|' + a).join('|') + ')(?![\\wáéíóúñ])');
function artesDe(x) {
  const m = esMagico(x) ? String(x.nota || '').match(RE_TF) : null;
  return m ? { t: deAbbr(ARTS_T, m[1]), f: deAbbr(ARTS_F, m[2]) } : null;
}
const colorDe = x => { const a = artesDe(x); return a && artOf(a.f) ? artVar(a.f) : COLOR[x.tipo] || '#5a4a3a'; };
const conCargas = x => esMagico(x) && x.cargas != null && String(x.cargas).trim() !== '';
const cargasTxt = n => (n ? n + (n === 1 ? ' carga' : ' cargas') : 'Sin cargas');
const ptsDe = x => (esMagico(x) && numv(x.nivel) > 0 ? 2 * Math.ceil(numv(x.nivel) / 5) : 0);
function datosObjeto(x) {
  const magico = esMagico(x), a = artesDe(x), n = cantOf(x), tipo = x.tipo || 'Otro';
  return { img: x.img, color: colorDe(x), dibujo: () => (magico ? dibujoMagico(x) : dibujoObjeto(colorDe(x), tipo)), insignia: tipo, artes: a ? chipsTefo({ tec: a.t, forma: a.f }) : null,
    cifra: magico && numv(x.nivel) ? numv(x.nivel) : '', cifraTxt: 'Nivel', marcas: (n === 1 ? [] : [{ t: n ? '× ' + n : 'No queda', mal: !n }]).concat(conCargas(x) ? [{ t: cargasTxt(numv(x.cargas)), mal: !numv(x.cargas) }] : []).concat(x.uso === 'secreto' ? [{ t: 'Secreto', mal: true, title: 'Solo lo ven su jugador y el máster' }] : []),
    titulo: String(x.n || '').trim() || 'Sin nombre', desc: String(x.nota || '').trim(), autor: String(x.donde || '').trim() || 'Sin asignar', sub: n === 1 ? '1 pieza' : n + ' piezas' };
}
function objetoTarjeta(x, o) { const el = tarjeta(datosObjeto(x), o); if (x._id) el.dataset.k = 'arm.' + x._id; return el; }
function abreObjeto(x) {
  const pts = ptsDe(x), a = artesDe(x);
  const cuerpo = [objetoTarjeta(x, { grande: true }), filas([['Tipo', x.tipo], ['Cantidad', String(cantOf(x))], ['Quién lo lleva o dónde está', x.donde], ['Uso', x.uso === 'secreto' ? 'En secreto: solo lo ven su jugador y el máster' : x.uso ? 'De uso común' : ''], ['Técnica y Forma', a ? a.t + ' ' + a.f : ''],
    ['Versión mundana', stDe(x) && x.base ? x.base + (x.cob ? ' (' + x.cob.toLowerCase() + ')' : '') : ''], ['Al equiparlo', stTxt(x)],
    ['Cargas', conCargas(x) ? (numv(x.cargas) ? String(numv(x.cargas)) : 'Ninguna: está gastado') : ''], ['Nivel de los efectos', esMagico(x) ? x.nivel || '' : ''], ['Puntos de Construcción', pts ? pts + ' PC, si se cuentan en la alianza' : '']])];
  const edit = x._id && puede('armeria', x) ? h('button', { type: 'button', class: 'btn', onclick: () => { close(); openArmEditor(x._id); } }, 'Editar') : null;
  const foto = x._id && puede('armeria', x) && S.assets ? h('button', { type: 'button', class: 'btn ghost', onclick: () => cambiaImg('Foto de «' + (String(x.n || '').trim() || 'el objeto') + '»', x.img, 'objeto', guardaFoto('armeria', 'arm', x._id, y => { close(); abreObjeto(Object.assign({}, y, { _id: x._id })); })) }, 'Cambiar la foto') : null;
  const gasta = x._id && puede('armeria', x) && conCargas(x) && numv(x.cargas) > 0 ? h('button', { type: 'button', class: 'btn ghost', onclick: async ev => {
    const y = S.arm[x._id], q = Math.max(0, numv((y || {}).cargas) - 1);
    ev.target.disabled = true;
    if (y && await dbWrite(() => S.db.doc('armeria/' + x._id).update(stamp({ cargas: q }, false)), 'Una carga menos: ' + (q ? (q === 1 ? 'queda 1' : 'quedan ' + q) : 'ya no quedan') + '.')) { localPut('arm', x._id, Object.assign({}, y, { cargas: q })); close(); abreObjeto(Object.assign({ _id: x._id }, S.arm[x._id])); } else ev.target.disabled = false;
  } }, 'Gastar una carga') : null;
  // (what a magus made in a season may pass from common use to secret and back: only its player and the masters)
  const uso = canWrite() && /^(obj|ca)-/.test(String(x.auto || '')) && esMio(x.pj || String(x.auto).replace(/^(obj|ca)-|--[^-]*-\d$/g, ''))
    ? h('button', { type: 'button', class: 'btn ghost', onclick: async ev => { ev.target.disabled = true; if (await cambiaUso(x._id, x.uso === 'secreto' ? 'comun' : 'secreto')) close(); else ev.target.disabled = false; } }, x.uso === 'secreto' ? 'Hacerlo de uso común' : 'Mantenerlo en secreto') : null;
  const close = openModal(String(x.n || '').trim() || 'Objeto', cuerpo, [edit, foto, gasta, uso, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')].filter(Boolean));
}

/* what has a quantity of 0, for who may write: its editor gives it a quantity again, or deletes it */
function abreAgotados() {
  const L = objetos(true);
  const close = openModal('Objetos con cantidad 0', [h('p', { class: 'fh', text: 'No se muestran en la armería. Pulsa uno para cambiarle la cantidad, y volverá a su pestaña, o para borrarlo.' }),
    h('ul', { class: 'clean' }, L.map(x => h('li', null, [h('button', { type: 'button', class: 'btn ghost', onclick: () => { close(); openArmEditor(x._id); } }, String(x.n || '').trim() || 'Sin nombre'), h('span', { class: 'fh', text: ' · ' + [x.tipo, x.donde].filter(Boolean).join(', ') })])))],
    [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* ---------- the page */
function viewArmeria(tab) {
  const TABS = pestanas(), T = TABS.find(t => t[0] === tab) || TABS[0], cur = T[0], L = objetos();
  page.innerHTML = '';
  page.appendChild(sagaCrumbs([['Alianza Principal', null], ['Armería', cur === 'inicio' ? null : '#armeria']].concat(cur === 'inicio' ? [] : [[T[1], null]])));
  page.appendChild(h('h1', { class: 'doc-title', text: 'Armería' }));
  document.title = (cur === 'inicio' ? 'Armería' : T[1] + ' · Armería') + ' — Europa Mítica';
  const n = {}; L.forEach(x => { n[tabDe(x)] = (n[tabDe(x)] || 0) + 1; });
  const tabs = h('div', { class: 'tabs tabs-filas', role: 'navigation', 'aria-label': 'Pestañas de la armería' }, TABS.map(([k, t]) => h('a', { class: 'tab', href: k === 'inicio' ? '#armeria' : '#armeria--' + k,
    'aria-current': k === cur ? 'page' : null, text: t + (n[k] ? ' · ' + n[k] : '') })));
  page.appendChild(h('div', { class: 'tabs-wrap' }, tabs));
  scrollHint(tabs, tabs.querySelector('[aria-current="page"]'));
  const content = h('div', { class: 'content bib', style: 'margin-top:18px' });
  const note = statusNote(); if (note) content.appendChild(note);
  const ejemplos = () => h('button', { type: 'button', class: 'btn ghost', title: 'Los objetos encantados de «Alianzas» que hacen el trabajo de un habitante: se abren en el generador de objetos, que los guarda aquí', onclick: () => import('../objetos.js').then(m => m.openEjemplos({})) }, 'Objetos encantados de «Alianzas»');
  if (cur === 'inicio') {
    content.appendChild(h('p', { class: 'doc-blurb', text: 'Las armas, armaduras y objetos de la alianza, mágicos y mundanos, y quién los lleva.' }));
    content.appendChild(R.stats({ items: TABS.slice(1).map(([k, t]) => ({ l: t, v: String(n[k] || 0) })) }));
    if (puede('armeria')) content.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => openArmEditor(null) }, 'Añadir a la armería'), ejemplos()]));
    lista(content, L, 'La armería está vacía.');
    const n0 = canWrite() ? objetos(true).length : 0;
    if (n0) content.appendChild(h('p', { class: 'fh' }, [n0 === 1 ? 'Hay 1 objeto con cantidad 0, que no se muestra. ' : 'Hay ' + n0 + ' objetos con cantidad 0, que no se muestran. ', h('button', { type: 'button', class: 'btn ghost', onclick: abreAgotados }, n0 === 1 ? 'Verlo' : 'Verlos')]));
  } else {
    content.appendChild(h('p', { class: 'doc-blurb', text: AYUDA[cur] }));
    if (puede('armeria')) content.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => openArmEditor(null, { tipo: T[2] ? T[2][0] : 'Arma' }) }, T[3])].concat(cur === 'objetos' ? [ejemplos()] : [])));
    lista(content, L.filter(x => tabDe(x) === cur), VACIO[cur], cur);
  }
  page.appendChild(content);
}
function lista(content, L, vacio, k) {
  if (!L.length) { content.appendChild(h('p', { class: 'note', text: vacio })); return; }
  const mag = L.some(esMagico), C = [['Objeto', x => x.n], ['Tipo', x => x.tipo], ['Cantidad', x => cantOf(x)], ['Quién lo lleva o dónde está', x => x.donde]].concat(mag ? [['Nivel', x => x.nivel || '']] : [], [['Notas', x => x.nota]]);
  const ci = t => C.findIndex(c => c[0] === t);
  conVista(content, () => R.table({ id: 'arm-' + (k || 'inicio'), _k: 'armt' + (k || ''), cols: C.map(c => c[0]), rows: L.map(x => C.map(c => String(c[1](x) == null ? '' : c[1](x)))), filters: [ci('Tipo'), ci('Quién lo lleva o dónde está')],
    num: [ci('Cantidad'), ci('Nivel')].filter(i => i >= 0), art: [], long: [ci('Notas')], search: true, info: i => abreObjeto(L[i]) }),
    () => cuadricula(L, x => objetoTarjeta(x, { onClick: () => abreObjeto(x) }), { buscarTxt: 'Buscar por nombre, tipo, quién lo lleva…' }), 'em:armvista');
  const p = L.reduce((s, x) => s + cantOf(x), 0);
  content.appendChild(h('p', { class: 'fh', text: p + (p === 1 ? ' pieza' : ' piezas') + ' en ' + L.length + (L.length === 1 ? ' entrada' : ' entradas') + '. Pulsa un objeto para verlo' + (canWrite() ? ' y editarlo.' : '.') }));
}

/* ---------- its editor (pre: what a new one starts with) */
function openArmEditor(id, pre, alGuardar) {
  const ex = id ? S.arm[id] : null;
  if (canWrite() && !puede('armeria', ex)) { toast(SIN_PERMISO); return; }
  const d = Object.assign({ n: '', tipo: 'Objeto mágico', cant: 1, donde: '', nota: '' }, pre || {}, ex || {});
  d.st = stDe(d);   // (a copy: null if it has no figures or its kind does not carry them)
  const dl = datalist('dl-arm-donde', ['En la armería'].concat(pjsSorted(true).map(p => p.nombre)));
  // (what its bonuses say it is made of stays while it keeps its name)
  const n0 = d.n, asp = () => Object.assign({}, d, { clase: d.tipo, mats: d.n === n0 && d.mats ? d.mats : null });
  const nIn = inp(d.n, v => { d.n = v; verForma(); }, { placeholder: 'Espada larga, cota de malla, ballesta…' });
  // (the level of a magic item's effects: the covenant's Build Points follow it, saga/pcedit.js)
  const nivF = field('Nivel de los efectos', inp(d.nivel || '', v => { d.nivel = v; }, { type: 'number', min: '0', inputmode: 'numeric' }), 'Si cuenta en los Puntos de Construcción de la alianza: 2 puntos por cada 5 niveles.');
  const carF = field('Cargas que le quedan', inp(d.cargas == null ? '' : d.cargas, v => { d.cargas = v; }, { type: 'number', min: '0', inputmode: 'numeric' }), 'Solo si es un objeto con cargas: entre todas las piezas.');
  const img = campoImagen(d, () => (esMagico(d) ? dibujoMagico(asp()) : dibujoObjeto(colorDe(d), d.tipo)), 'Si no pones ninguna, la tarjeta lleva el dibujo de su tipo.');
  const forma = selectorForma({ objeto: asp, vacio: true, forma: k => { d.dib = k; verForma(); }, material: i => { d.mat = i; verForma(); } }), formaF = h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Forma y material' }), forma.el]);
  const verForma = () => { forma.ve(); if (esMagico(d) && !d.img) img.redibuja(); };
  // (the name follows the choice while nobody writes another)
  let puesto = '';
  const val = campoValores(d, n => { if (String(d.n || '').trim() && d.n !== puesto) return; puesto = n; d.n = n; nIn.value = n; verForma(); });
  if (!ex && pre && pre.n) val.deNombre(pre.n);
  const verNiv = () => { nivF.style.display = carF.style.display = formaF.style.display = esMagico(d) ? '' : 'none'; };
  const body = [field('Objeto', nIn, null, 'req'),
    h('div', { class: 'fld-row tri' }, [field('Tipo', sel(ARM_TIPOS, d.tipo, v => { d.tipo = v; verNiv(); val.ve(); forma.ve(); img.redibuja(); })), field('Cantidad', inp(d.cant, v => { d.cant = v; }, { type: 'number', min: '0', inputmode: 'numeric' })),
      field('Quién lo lleva', inp(d.donde, v => { d.donde = v; }, { list: dl, autocomplete: 'off' }))]),
    formaF, val, h('div', { class: 'fld-row' }, [nivF, carF]), field('Nota', inp(d.nota, v => { d.nota = v; }, { placeholder: 'Calidad, estado, en qué aventura se encontró…' })), img];
  verNiv();
  const valida = () => (String(d.n || '').trim() ? null : [nIn, 'Escribe qué es.']);
  // (img: null takes away the one it had)
  const doc = () => Object.assign({ n: String(d.n || '').trim(), tipo: d.tipo, cant: d.cant === '' || d.cant == null ? 1 : Math.max(0, parseInt(d.cant, 10) || 0), donde: String(d.donde || '').trim(), nota: String(d.nota || '').trim() },
    stDe(d) ? Object.assign(ex && ex.cob ? { cob: '' } : {}, guardaValores(d)) : ex && ex.st ? { base: '', st: null, cob: '' } : {},
    numv(d.nivel) > 0 ? { nivel: Math.round(numv(d.nivel)) } : ex && ex.nivel ? { nivel: 0 } : {}, conCargas(d) ? { cargas: Math.max(0, Math.round(numv(d.cargas))) } : ex && ex.cargas != null ? { cargas: null } : {}, d.img && d.img.id ? { img: { id: d.img.id } } : ex && ex.img ? { img: null } : {}, ex && ex.auto ? { auto: ex.auto } : {},
    esMagico(d) ? Object.assign(ex ? Object.fromEntries(['dib', 'mat', 'mats'].filter(k => ex[k] != null).map(k => [k, null])) : {}, guardaAspecto(asp()), d.n === n0 && d.mats ? { mats: d.mats } : {}) : {});
  saveModal(ex ? 'Armería' : 'Añadir a la armería', 'armeria', 'arm', id, ex, body, () => {
    const e = valida();
    if (e) { falta(e[0], e[1]); return null; }
    return doc();
  }, alGuardar || null, { valida: valida, doc: doc, antes: () => guardaImagen(d), foto: () => [d._imgFile ? [d._imgFile.name, d._imgFile.size, d._imgFile.lastModified] : null, !!d._imgQuitar], recargar: () => openArmEditor(id) });
}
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
    // (the picture chosen and not yet uploaded counts as a change: ed.foto; ed.antes uploads it)
    const foto = () => JSON.stringify([out(), ed.foto ? ed.foto() : null]);
    auto = autoGuardado({ caja: [...document.querySelectorAll('.modal')].pop(), foto: foto, valida: ed.valida, rutas: [col + '/' + id], cierra: () => close(),
      guardar: async () => {
        if (!(S[key] && S[key][id])) { auto.apaga(); close(); toast('Otra persona lo ha borrado.'); return false; }
        if (ed.antes && !(await ed.antes())) return false;
        if (!auto.vivo()) return false;   // (deleted or closed while the picture went up)
        const snap = foto(), o = sobre(out()), ok = await dbWrite(() => S.db.doc(col + '/' + id).set(stamp(o, false)), null);
        if (ok) localPut(key, id, o);
        return ok ? snap : false;
      },
      recargar: como => { close(); if (S[key] && S[key][id]) { ed.recargar(); restaura([...document.querySelectorAll('.modal')].pop(), como); } } });
    return;
  }
  save.addEventListener('click', async () => {
    if (!build()) return;
    save.disabled = true;
    if (ed && ed.antes && !(await ed.antes())) { save.disabled = false; return; }
    const out = build();
    if (ex && ex.creado) out.creado = ex.creado;
    if (ex && !(S[key] && S[key][id])) { close(); toast('Otra persona lo ha borrado.'); return; }
    const ref = ex ? S.db.doc(col + '/' + id) : S.db.collection(col).doc(), o = ex ? sobre(out) : out;
    save.disabled = true;
    const ok = await dbWrite(() => ref.set(stamp(o, !ex)), 'Guardado');
    save.disabled = false;
    if (ok) { localPut(key, ref.id, o); close(); if (onSaved) onSaved(ref.id); }

  });
}

export { openArmEditor, viewArmeria };
