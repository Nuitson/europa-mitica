/* «Biblioteca» (#libros): la de la alianza principal de la saga, sea cual sea, en pestañas:
   - Inicio (#libros): su nombre y su foto (los pone el máster; se guardan en saga/estado → biblioteca, y la foto, como las de
     la crónica), cuántas summae, tractatus, textos de laboratorio (hechizos y encantamientos) y libros mundanos tiene, las
     herramientas (añadir, precio, investigar, generar, Iberia, imprimir) y, si el archivo de la saga trae una hoja de biblioteca
     (en Arazas, la Biblioteca de Duxmollis) que aún no se ha traído, el botón que la pasa a la web.
   - Summas, Tractatus y Libros mundanos (#libros--summas…): los libros de libros/{id} (saga/libros.js); los mundanos llevan
     mundano: true.
   - Encantamientos (#libros--encantamientos): textos de laboratorio de objetos encantados (textos/{id} con clase 'enc').
   - Hechizos (#libros--hechizos): los textos de laboratorio de hechizos, con lo que hacen las estaciones (saga/library.js).
   Lo que se trae de la hoja guarda en hoja el id que tenía cada fila, para que lo que dicen las estaciones de ella siga valiendo. */
import { campoImagen, dibujoTexto, guardaImagen } from './imagenlibro.js';
import { zoomImg } from '../blocks.js';
import { ARTS_F, ARTS_T, artOf, DOCS, h, IMG, R, scrollHint } from '../base.js';
import { page } from '../views.js';
import { archivoDe, S } from './state.js';
import { confirmButton, datalist, dbWrite, falta, field, inp, localDel, localPut, openModal, sagaCrumbs, sagaChanged, sel, shrinkImage, stamp, statusNote, toast } from './core.js';
import { puede, SIN_PERMISO, canWrite, numv } from './rules.js';
import { writeEstado } from './seasons.js';
import { CONOCIMIENTO_TXT } from './bibliotecalibro.js';
import { openGenerarLibros } from './generadores.js';
import { LIBRO_TIPOS, libroPts, libros, openInvestigacion, openLibroEditor, openPrecioLibro } from './libros.js';
import { esEnc, hojaRows, names, openTextEditor, txList } from './library.js';
import { abreLibro, abreTexto, cuadricula, libroTarjeta, textoTarjeta } from './tarjetalibro.js';
import { conMas } from './anadir.js';
import { MATERIALES, TAMANOS } from '../formamaterial.js';
import { selectorFym } from '../fymselector.js';
import { objetoTexto } from './textoobjeto.js';
import { autoGuardado, restaura } from './autoguardado.js';

const TABS = [['inicio', 'Inicio'], ['summas', 'Summas'], ['tractatus', 'Tractatus'], ['encantamientos', 'Encantamientos'], ['hechizos', 'Hechizos'], ['mundanos', 'Libros mundanos']];
const IMG_MAX = 1600;
const SUBIDAS = {};
const conf = () => (S.estado && S.estado.biblioteca) || {};
const nombreDe = () => String(conf().n || '').trim() || 'Biblioteca de ' + ((window.EM_WEB.saga && window.EM_WEB.saga.alianza) || 'la alianza');
// (an upload of this session is kept until the server's copy arrives, then let go)
const srcDe = img => {
  if (!img || !img.id) return null;
  const u = window.EM_WEB.blobUrl(img.id);
  if (u) { delete SUBIDAS[img.id]; return u; }
  return SUBIDAS[img.id] || null;
};
const fotoDe = () => srcDe(conf().img);
const lista = v => (Array.isArray(v) ? v.join(', ') : String(v || ''));
// the saga archive's library sheet (kind «biblioteca»), if it has one
const hojaBib = () => archivoDe('bib') ? null : Object.values(DOCS).find(d => d && d.saga && d.kind === 'biblioteca') || null;

/* ---------- what there is */
const summas = () => libros().filter(l => l.tipo === 'Summa' && !l.mundano);
const tractatus = () => libros().filter(l => l.tipo === 'Tractatus' && !l.mundano);
const mundanos = () => libros().filter(l => l.mundano);
const otros = () => libros().filter(l => !['Summa', 'Tractatus'].includes(l.tipo));
const encantamientos = () => Object.keys(S.tx || {}).filter(id => esEnc(S.tx[id])).map(id => Object.assign({ _id: id }, S.tx[id]))
  .sort((a, b) => String(a.n || '').localeCompare(String(b.n || ''), 'es'));
const hechizos = () => txList();
/* a card of the lists, with its «+» (anadir.js) */
const tarjetaDe = (t, x) => conMas(t === 'li' ? libroTarjeta(x, { onClick: () => abreLibro(x) }) : textoTarjeta(x, { onClick: () => abreTexto(x) }), t, x);

/* ---------- the page */
function viewBiblioteca(tab) {
  const cur = TABS.some(t => t[0] === tab) ? tab : 'inicio';
  page.innerHTML = '';
  const nom = 'Biblioteca';   // (the page is the same for any covenant; the name the master gives the library is in Inicio)
  page.appendChild(sagaCrumbs([['Alianza Principal', null], ['Biblioteca', cur === 'inicio' ? null : '#libros']].concat(cur === 'inicio' ? [] : [[TABS.find(t => t[0] === cur)[1], null]])));
  page.appendChild(h('h1', { class: 'doc-title', text: nom }));
  document.title = (cur === 'inicio' ? nom : TABS.find(t => t[0] === cur)[1] + ' · ' + nom) + ' — Europa Mítica';
  const n = { summas: summas().length, tractatus: tractatus().length, encantamientos: encantamientos().length, hechizos: hechizos().length, mundanos: mundanos().length };
  const tabs = h('div', { class: 'tabs', role: 'navigation', 'aria-label': 'Pestañas de la biblioteca' }, TABS.map(([k, t]) => h('a', { class: 'tab', href: k === 'inicio' ? '#libros' : '#libros--' + k,
    'aria-current': k === cur ? 'page' : null, text: t + (n[k] ? ' · ' + n[k] : '') })));
  page.appendChild(h('div', { class: 'tabs-wrap' }, tabs));
  scrollHint(tabs, tabs.querySelector('[aria-current="page"]'));
  const content = h('div', { class: 'content bib', style: 'margin-top:18px' });
  const note = statusNote(); if (note) content.appendChild(note);
  if (cur === 'inicio') inicio(content, n);
  else if (cur === 'summas') tablaLibros(content, summas(), 'summas');
  else if (cur === 'tractatus') tablaLibros(content, tractatus(), 'tractatus');
  else if (cur === 'mundanos') tablaLibros(content, mundanos(), 'mundanos');
  else if (cur === 'encantamientos') tablaEnc(content);
  else tablaHech(content);
  page.appendChild(content);
}

/* ---------- Inicio */
function inicio(content, n) {
  const c = conf(), foto = fotoDe(), master = S.owner === true;
  const fig = foto ? zoomImg(h('img', { src: foto, alt: 'La biblioteca' }), foto) : h('div', { class: 'bib-sinfoto', text: master ? 'Sin foto: ponla con «Nombre y foto»' : 'Sin foto' });
  content.appendChild(h('section', { class: 'bib-hero' }, [h('figure', { class: 'bib-foto' }, fig), h('div', { class: 'bib-hero-t' }, [
    h('h2', { class: 'sh-h', text: nombreDe() }), c.d ? h('p', { class: 'doc-blurb', text: c.d }) : null,
    master ? h('button', { type: 'button', class: 'btn ghost', onclick: () => openConf() }, 'Nombre y foto') : null].filter(Boolean))]));
  content.appendChild(R.stats({ items: [
    { l: 'Summas', v: String(n.summas) },
    { l: 'Tractatus', v: String(n.tractatus) },
    { l: 'Textos de laboratorio', v: String(n.hechizos + n.encantamientos), s: n.hechizos + (n.hechizos === 1 ? ' hechizo' : ' hechizos') + ' · ' + n.encantamientos + (n.encantamientos === 1 ? ' encantamiento' : ' encantamientos') },
    { l: 'Libros mundanos', v: String(n.mundanos) }] }));
  // the archive's sheet, brought into the web once
  const hb = hojaBib();
  if (hb && master && c.importada !== hb.id) content.appendChild(cajaImportar(hb));
  if (hb) content.appendChild(h('p', { class: 'fh' }, ['La hoja del archivo: ', h('a', { href: '#' + hb.id, text: hb.title }), '.']));
  // tablets, realia and pictorial works, which have no tab of their own
  const ot = otros();
  if (ot.length) content.appendChild(h('section', { class: 'eq-sec' }, [h('h3', { class: 'sh-h', text: 'Otros fondos' }),
    h('ul', { class: 'bib-otros' }, ot.map(x => h('li', null, [puede('biblioteca', x) ? h('button', { type: 'button', class: 'lnk', onclick: () => openLibroEditor(x._id) }, x.n) : h('b', { text: x.n }),
      ' · ' + (LIBRO_TIPOS.find(t => t[0] === x.tipo) || [0, x.tipo])[1] + (x.tema ? ' de ' + x.tema : '')])))]));
  if (canWrite()) content.appendChild(h('div', { class: 'actions' }, [puede('biblioteca') ? h('button', { type: 'button', class: 'btn', onclick: () => openLibroEditor(null) }, 'Añadir un libro') : null,
    h('button', { type: 'button', class: 'btn ghost', onclick: () => openPrecioLibro() }, 'Precio de un libro'),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => openInvestigacion() }, 'Investigar en la biblioteca'),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => openGenerarLibros() }, 'Generar libros'),
    h('button', { type: 'button', class: 'btn ghost', title: 'Los autores de Iberia y sus obras, de «El Tribunal de Iberia»', onclick: () => import('./bibliotecaiberia.js').then(m => m.openLibrosIberia()) }, 'Libros de Iberia')]));
  content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', title: 'Las tres hojas de la Biblioteca de «Alianzas» (libros mágicos, textos de laboratorio y libros mundanos), rellenas, en una pestaña nueva', onclick: () => import('./hojasimp.js').then(m => m.imprimirBiblioteca()) }, 'Imprimir la biblioteca')));
  content.appendChild(h('details', { class: 'lib-con' }, [h('summary', { text: 'Bibliotecas de conocimiento: las que enseñan («Alianzas», pág. 139)' })].concat(CONOCIMIENTO_TXT.map(t => h('p', { class: 'fh', text: t })),
    [h('p', { class: 'fh', text: 'En la web, quien enseña así (un fantasma, un espíritu, un familiar…) se apunta como un personaje o un PNJ y se estudia con él como «Enseñanza» en el reparto de PX de la estación.' })])));
}

/* the name and the photo, by the master: each change is saved as it is made (autoguardado.js) */
function openConf(como) {
  const c = conf(), d = { n: c.n || nombreDe(), d: c.d || '', img: c.img && c.img.id ? { id: c.img.id } : null, file: null, quitar: false };
  const prev = h('div', { class: 'cro-prev' }), fi = h('input', { type: 'file', accept: 'image/*' }), quitar = h('button', { type: 'button', class: 'lnk' }, 'Quitar la foto');
  let url = null;
  const draw = () => {
    prev.innerHTML = '';
    if (url) { URL.revokeObjectURL(url); url = null; }
    const src = d.file ? (url = URL.createObjectURL(d.file)) : d.quitar ? null : srcDe(d.img);
    if (src) prev.appendChild(zoomImg(h('img', { src: src, alt: 'La foto de la biblioteca' }), src));
    quitar.hidden = !src;
  };
  fi.addEventListener('change', () => { const f = fi.files && fi.files[0]; if (f) { d.file = f; d.quitar = false; } fi.value = ''; draw(); });
  quitar.addEventListener('click', () => { d.file = null; d.quitar = true; draw(); });
  draw();
  let auto = null;
  const close = openModal('La biblioteca', [field('Nombre', inp(d.n, v => { d.n = v; }, { maxlength: '80' })),
    field('Descripción', inp(d.d, v => { d.d = v; }, { maxlength: '200', placeholder: 'Dónde está, cómo es…' })),
    h('div', { class: 'fld cro-imgf' }, [h('span', { class: 'fl', text: 'Foto' }), prev, h('div', { class: 'cro-imgc' }, [fi, quitar]), h('span', { class: 'fh', text: 'JPG o PNG; se reduce a ' + IMG_MAX + ' píxeles.' })])],
  [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  const caja = [...document.querySelectorAll('.modal')].pop();
  const foto = () => JSON.stringify({ n: d.n, d: d.d, img: d.img, file: fichImg(d.file), quitar: d.quitar });
  const guardar = async () => {
    // (the photo first: uploaded, it becomes d.img; another one chosen (or «Quitar») while it went up stays for the next save)
    if (d.file) {
      const f = d.file;
      try { toast('Subiendo la foto…'); const img = await subir(f); if (d.file === f) { d.img = img; d.file = null; } } catch (e) { toast('No se ha podido subir la foto.'); return false; }
    } else if (d.quitar) { d.img = null; d.quitar = false; }
    if (!auto.vivo()) return false;
    // (what is written: no picture pending, so one chosen meanwhile is still to save)
    const snap = JSON.stringify({ n: d.n, d: d.d, img: d.img, file: null, quitar: false });
    const out = Object.assign({}, conf(), { n: String(d.n || '').trim(), d: String(d.d || '').trim() });
    if (d.img) out.img = { id: d.img.id }; else delete out.img;
    draw();
    return (await writeEstado({ biblioteca: out }, null)) ? snap : false;
  };
  auto = autoGuardado({ caja: caja, foto: foto, guardar: guardar, rutas: ['saga/estado'], recargar: k => { close(); openConf(k); }, cierra: () => close() });
  if (como) restaura(caja, como);
}
async function subir(file) {
  const small = await shrinkImage(file, IMG_MAX);
  const up = () => (small ? S.assets.upload(small, { type: 'image/jpeg' }) : S.assets.upload(file));
  let r;
  try { r = await up(); } catch (e) { if (e && e.code === 'store_unavailable') r = await up(); else throw e; }
  SUBIDAS[r.id] = r.url;
  return { id: r.id };
}

/* a list as cards or as a table, as the reader chooses (it is remembered in this browser) */
const vistaDe = clave => (localStorage.getItem(clave) === 'tabla' ? 'tabla' : 'tarjetas');
function conVista(content, tabla, tarjetas, clave) {
  const K = clave || 'em:bibvista';   // (the armoury keeps its own: armeria.js)
  const holder = h('div');
  const bT = h('button', { type: 'button', class: 'btn ghost' }, 'Tarjetas'), bB = h('button', { type: 'button', class: 'btn ghost' }, 'Tabla');
  const draw = () => {
    const v = vistaDe(K);
    bT.setAttribute('aria-pressed', v === 'tarjetas' ? 'true' : 'false'); bB.setAttribute('aria-pressed', v === 'tabla' ? 'true' : 'false');
    holder.replaceChildren(v === 'tabla' ? tabla() : tarjetas());
  };
  const pon = v => () => { try { localStorage.setItem(K, v); } catch (e) { /* private mode */ } draw(); };
  bT.addEventListener('click', pon('tarjetas')); bB.addEventListener('click', pon('tabla'));
  content.appendChild(h('div', { class: 'actions bk-vista', role: 'group', 'aria-label': 'Cómo ver la lista' }, [bT, bB]));
  content.appendChild(holder);
  draw();
}

/* ---------- the tabs of books */
const COLS_L = {
  summas: [['Libro', x => x.n], ['Autor', x => x.autor], ['Idioma', x => x.idioma], ['Arte o Habilidad', x => x.tema], ['Nivel', x => String(x.nivel || '')], ['Calidad', x => String(x.calidad || '')], ['Propietario', x => x.prop], ['Agotado por', x => lista(x.agotado)], ['Notas', x => x.nota]],
  tractatus: [['Libro', x => x.n], ['Autor', x => x.autor], ['Idioma', x => x.idioma], ['Arte o Habilidad', x => x.tema], ['Calidad', x => String(x.calidad || '')], ['Propietario', x => x.prop], ['Agotado por', x => lista(x.agotado)], ['Notas', x => x.nota]],
  mundanos: [['Libro', x => x.n], ['Tipo', x => x.tipo], ['Autor', x => x.autor], ['Idioma', x => x.idioma], ['Habilidad', x => x.tema], ['Nivel', x => x.tipo === 'Summa' ? String(x.nivel || '') : ''], ['Calidad', x => String(x.calidad || '')], ['Propietario', x => x.prop], ['Agotado por', x => lista(x.agotado)], ['Notas', x => x.nota]]
};
const VACIO = { summas: 'No hay summae todavía.', tractatus: 'No hay tractatus todavía.', mundanos: 'No hay libros mundanos todavía.' };
const NUEVO = { summas: ['Añadir una summa', { tipo: 'Summa' }], tractatus: ['Añadir un tractatus', { tipo: 'Tractatus' }], mundanos: ['Añadir un libro mundano', { tipo: 'Summa', mundano: true }] };
function tablaLibros(content, L, k) {
  if (puede('biblioteca')) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', onclick: () => openLibroEditor(null, Object.assign({}, NUEVO[k][1])) }, NUEVO[k][0])));
  if (!L.length) { content.appendChild(h('p', { class: 'note', text: VACIO[k] })); return; }
  const C = COLS_L[k], ci = n => C.findIndex(c => c[0] === n);
  const rows = L.map(x => C.map(c => String(c[1](x) == null ? '' : c[1](x))));
  conVista(content, () => R.table({ id: 'bib-' + k, _k: 'bib' + k, cols: C.map(c => c[0]), rows: rows, filters: [ci('Arte o Habilidad'), ci('Habilidad'), ci('Tipo'), ci('Idioma')].filter(i => i >= 0),
    num: [ci('Nivel'), ci('Calidad')].filter(i => i >= 0), art: k === 'mundanos' ? [] : [ci('Arte o Habilidad')], long: [ci('Notas')], search: true,
    info: i => abreLibro(L[i]) }),
    () => cuadricula(L, l => tarjetaDe('li', l), { clave: k }));
  content.appendChild(h('p', { class: 'fh', text: L.length + (L.length === 1 ? ' libro' : ' libros') + '. Pulsa un libro para verlo' + (canWrite() ? ' y editarlo.' : '.') + (k === 'mundanos' ? '' : ' ' + L.reduce((s, x) => s + libroPts(x), 0) + ' Puntos de Construcción si se cuentan en la ficha de la alianza.') }));
}

/* ---------- Hechizos: the lab texts of spells */
function tablaHech(content) {
  const L = hechizos();
  if (puede('biblioteca')) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', onclick: () => openTextEditor(null) }, 'Añadir un texto de hechizo')));
  if (!L.length) { content.appendChild(h('p', { class: 'note', text: 'No hay textos de laboratorio de hechizos todavía.' })); return; }
  const rows = L.map(t => [t.n || '', t.tec || '', t.forma || '', String(t.nivel || ''), t.alc || '', t.dur || '', t.obj || '', t.idioma || '', t.autor || '', t.prop || '', lista(t.agotado), t.ritual ? 'Sí' : '', t.pag || '', t.nota || t.traducido && 'Traducido al latín en ' + t.traducido + ' (es otro texto)' || '']);
  conVista(content, () => R.table({ id: 'bib-hech', _k: 'bibhech', cols: ['Efecto', 'Técnica', 'Forma', 'Nivel', 'Alcance', 'Duración', 'Objetivo', 'Idioma', 'Autor', 'Propietario', 'Agotado por', 'Ritual', 'Página', 'Notas'],
    rows: rows, filters: [1, 2, 7, 11], num: [3], art: [1, 2], long: [13], search: true,
    info: i => abreTexto(L[i]) }),
    () => cuadricula(L, t => tarjetaDe('tx', t), { clave: 'hech' }));
  const niv = L.reduce((s, t) => s + numv(t.nivel), 0);
  content.appendChild(h('p', { class: 'fh', text: L.length + (L.length === 1 ? ' texto' : ' textos') + ', ' + niv + ' niveles en total. Las estaciones de la web añaden quién agota cada texto, las traducciones al latín y los hechizos inventados.' }));
}

/* ---------- Encantamientos: lab texts of enchanted items (textos/{id}, clase 'enc') */
const ENC_TIPOS = ['Encantamiento Menor', 'Encantamiento Mayor', 'Objeto con Cargas', 'Poción o ungüento', 'Talismán', 'Familiar'];
function tablaEnc(content) {
  const L = encantamientos();
  if (puede('biblioteca')) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', onclick: () => openEncEditor(null) }, 'Añadir un encantamiento')));
  if (!L.length) { content.appendChild(h('p', { class: 'note', text: 'No hay textos de encantamientos todavía.' })); return; }
  const rows = L.map(t => [t.n || '', t.tipo || '', t.tec || '', t.forma || '', String(t.base || ''), t.alc || '', t.dur || '', t.obj || '', t.extra || '', t.usos || '', String(t.nivel || ''), t.autor || '', t.prop || '', t.nota || '']);
  conVista(content, () => R.table({ id: 'bib-enc', _k: 'bibenc', cols: ['Efecto', 'Tipo', 'Técnica', 'Forma', 'Base', 'Alcance', 'Duración', 'Objetivo', 'Extra', 'Usos al día', 'Nivel', 'Autor', 'Propietario', 'Notas'],
    rows: rows, filters: [1, 2, 3], num: [4, 10], art: [2, 3], long: [13], search: true, info: i => abreTexto(L[i]) }),
    () => cuadricula(L, t => tarjetaDe('tx', t), { clave: 'enc' }));
  content.appendChild(h('p', { class: 'fh', text: L.length + (L.length === 1 ? ' texto' : ' textos') + ' de objetos encantados.' }));
}
function openEncEditor(id, como) {
  const ex = id ? S.tx[id] : null;
  if (canWrite() && !puede('biblioteca', ex)) { toast(SIN_PERMISO); return; }
  const d = Object.assign({ n: '', tipo: 'Encantamiento Menor', tec: '', forma: '', base: '', alc: '', dur: '', obj: '', extra: '', usos: '', nivel: '', autor: '', prop: 'Alianza', nota: '' }, ex || {});
  // (the item: its own fields or, until they are saved, those of the group's sheet)
  { const o = objetoTexto(d); Object.assign(d, { cosa: o.cosa, mat: o.mat < 0 ? '' : MATERIALES[o.mat][0], tam: o.tam < 0 ? '' : TAMANOS[o.tam][0], cap: o.cap, fym: o.fym }); }
  const f = (k, l, o, cls) => field(l, inp(d[k] == null ? '' : String(d[k]), v => { d[k] = v; }, o || {}), null, cls);
  const body = [f('n', 'Efecto', { placeholder: 'El nombre del objeto o del efecto' }, 'req'),
    h('div', { class: 'fld-row tri' }, [f('tipo', 'Tipo', { list: datalist('dl-enc-tipo', ENC_TIPOS), autocomplete: 'off' }),
      field('Técnica', sel([['', '—']].concat(ARTS_T), d.tec, v => { d.tec = v; })), field('Forma', sel([['', '—']].concat(ARTS_F), d.forma, v => { d.forma = v; }))]),
    h('div', { class: 'fld-row tri' }, [f('base', 'Base', { type: 'number', inputmode: 'numeric' }), f('nivel', 'Nivel', { type: 'number', inputmode: 'numeric' }), f('usos', 'Usos al día', { placeholder: '1, 24, Ilimitado…' })]),
    h('div', { class: 'fld-row tri' }, [f('alc', 'Alcance'), f('dur', 'Duración'), f('obj', 'Objetivo')]),
    f('extra', 'Extra', { placeholder: 'Penetración, control de objeto, efecto ambiental…' }),
    h('div', { class: 'fld-row tri' }, [f('cosa', 'Qué objeto es', { placeholder: 'Pico de bronce, varita de tejo…' }), field('Material', sel([['', '—']].concat(MATERIALES.map(m => m[0])), d.mat, v => { d.mat = v; })), field('Tamaño', sel([['', '—']].concat(TAMANOS.map(t => [t[0], t[0] + ': ' + t[2]])), d.tam, v => { d.tam = v; }))]),
    h('details', { class: 'ob-bonos', open: d.fym.length ? true : null }, [h('summary', { text: 'Bonos por forma y material' }), selectorFym({ lista: () => d.fym, tope: () => null, objeto: () => d.cosa, cambia: () => {} }).el]),
    campoImagen(d, () => dibujoTexto(d.tec, d.forma, 'Enc')),
    h('div', { class: 'fld-row' }, [f('autor', 'Autor o escriba'), f('prop', 'Propietario')]), f('nota', 'Notas')];
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  const valida = () => (String(d.n || '').trim() ? null : [body[0], 'Escribe el efecto.']);
  const salida = () => {
    const out = { clase: 'enc', n: String(d.n || '').trim(), cosa: String(d.cosa || '').trim() };
    if (numv(d.cap)) out.cap = numv(d.cap);
    if (d.fym.length) out.fym = d.fym;
    if (d.img && d.img.id) out.img = { id: d.img.id };
    ['tipo', 'mat', 'tam', 'alc', 'dur', 'obj', 'extra', 'usos', 'autor', 'prop', 'nota', 'hoja'].forEach(k => { const v = String(d[k] == null ? '' : d[k]).trim(); if (v) out[k] = v; });
    if (artOf(d.tec)) out.tec = artOf(d.tec);
    if (artOf(d.forma)) out.forma = artOf(d.forma);
    ['base', 'nivel'].forEach(k => { if (String(d[k] == null ? '' : d[k]).trim() !== '') out[k] = numv(d[k]); });
    if (ex && S.tx[id] && S.tx[id].encargo) out.encargo = S.tx[id].encargo;   // (a project of the covenant: anadir.js)
    if (ex && ex.creado) out.creado = ex.creado;
    return out;
  };
  // one that exists saves each change as it is made (autoguardado.js); a new one is made with «Crear»
  let auto = null;
  const actions = ex ? [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')] : [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')];
  if (ex) actions.push(confirmButton('Borrar', 'Pulsa otra vez para borrar', async () => {
    if (auto) await auto.apaga();   // (nothing pending may bring it back: a save under way ends first)
    if (await dbWrite(() => S.db.doc('textos/' + id).delete(), 'Texto borrado')) { localDel('tx', id); close(); }
    else { close(); openEncEditor(id); }
  }));
  const close = openModal(ex ? 'Encantamiento' : 'Nuevo encantamiento', body, actions, () => (auto ? auto.alCerrar() : ''));
  if (ex) {
    const caja = [...document.querySelectorAll('.modal')].pop();
    const foto = () => JSON.stringify(Object.assign({}, d, { _imgFile: fichImg(d._imgFile) }));
    const guardar = async () => {
      if (!(await guardaImagen(d))) return false;
      if (!auto.vivo()) return false;   // (deleted or closed while the image went up)
      const snap = foto(), out = salida();
      if (!(await dbWrite(() => S.db.doc('textos/' + id).set(stamp(out, false)), null))) return false;
      localPut('tx', id, out);
      return snap;
    };
    const recargar = k => { close(); if (S.tx[id]) openEncEditor(id, k); };
    auto = autoGuardado({ caja: caja, foto: foto, guardar: guardar, valida: valida, rutas: ['textos/' + id], recargar: recargar, cierra: () => close() });
    if (como) restaura(caja, como);
    return;
  }
  save.addEventListener('click', async () => {
    const err = valida();
    if (err) { falta(err[0], err[1]); return; }
    save.disabled = true;
    if (!(await guardaImagen(d))) { save.disabled = false; return; }
    const out = salida();
    const ref = S.db.collection('textos').doc();
    const ok = await dbWrite(() => ref.set(stamp(out, true)), 'Encantamiento guardado');
    save.disabled = false;
    if (ok) { localPut('tx', ref.id, out); close(); }
  });
}
// a picture chosen and not yet uploaded, as something JSON can compare
const fichImg = f => (f ? [f.name, f.size, f.lastModified] : null);

/* ---------- bringing the archive's library sheet into the web */
const tablaDe = (doc, re) => { const sh = doc.sheets.find(s => re.test(s.title || s.id || '')); return sh ? sh.blocks.find(b => b.t === 'table' && Array.isArray(b.cols)) || null : null; };
const celda = (b, r, ...ns) => { for (const n of ns) { const i = b.cols.indexOf(n); if (i >= 0) return String(r[i] == null ? '' : r[i]).trim(); } return ''; };
const entero = v => { const x = parseInt(String(v).replace(/[^\d-]/g, ''), 10); return isFinite(x) ? x : 0; };
const limpio = o => { Object.keys(o).forEach(k => { if (o[k] === '' || o[k] == null) delete o[k]; }); return o; };
/* the documents the sheet gives: [[ruta, datos]] */
function desdeHoja(doc) {
  const out = [], origen = doc.id;
  const libro = (b, r, base) => limpio(Object.assign({ n: celda(b, r, 'Libro'), autor: celda(b, r, 'Autor/Escriba'), idioma: celda(b, r, 'Idioma'), tema: artOf(celda(b, r, 'Arte/Habilidad', 'Habilidad')) || celda(b, r, 'Arte/Habilidad', 'Habilidad'),
    prop: celda(b, r, 'Propietario'), agotado: celda(b, r, 'Agotado por'), nota: celda(b, r, 'Notas'), hoja: origen }, base));
  const bs = tablaDe(doc, /summa/i), bt = tablaDe(doc, /tractat/i), bm = tablaDe(doc, /mundan/i), be = tablaDe(doc, /encant/i);
  if (bs) bs.rows.forEach((r, i) => { if (celda(bs, r, 'Libro')) out.push(['libros/' + origen + '-s' + i, libro(bs, r, { tipo: 'Summa', nivel: entero(celda(bs, r, 'Nivel')), calidad: entero(celda(bs, r, 'Calidad')) })]); });
  if (bt) bt.rows.forEach((r, i) => {
    if (!celda(bt, r, 'Libro')) return;
    const cal = celda(bt, r, 'Calidad'), x = libro(bt, r, { tipo: 'Tractatus', calidad: entero(cal) });
    if (!/\d/.test(cal)) x.nota = [x.nota, 'La hoja no da su calidad.'].filter(Boolean).join(' ');
    out.push(['libros/' + origen + '-t' + i, x]);
  });
  if (bm) bm.rows.forEach((r, i) => {
    if (!celda(bm, r, 'Libro')) return;
    const nv = celda(bm, r, 'Nivel'), summa = /\d/.test(nv) && !/tractat/i.test(nv);
    out.push(['libros/' + origen + '-m' + i, libro(bm, r, summa ? { tipo: 'Summa', nivel: entero(nv), calidad: entero(celda(bm, r, 'Calidad')), mundano: true } : { tipo: 'Tractatus', calidad: entero(celda(bm, r, 'Calidad')), mundano: true })]);
  });
  if (be) be.rows.forEach((r, i) => {
    const n = celda(be, r, 'Efecto');
    if (!n) return;
    const x = limpio({ clase: 'enc', n: n, autor: celda(be, r, 'Autor/Escriba'), tipo: celda(be, r, 'Tipo'), tec: artOf(celda(be, r, 'Técnica')) || '', forma: artOf(celda(be, r, 'Forma')) || '',
      alc: celda(be, r, 'Alcance'), dur: celda(be, r, 'Duración'), obj: celda(be, r, 'Objetivo'), extra: celda(be, r, 'Extra'), usos: celda(be, r, 'Usos/día'), prop: celda(be, r, 'Propietario'), nota: celda(be, r, 'Notas'), hoja: origen });
    if (/\d/.test(celda(be, r, 'Base'))) x.base = entero(celda(be, r, 'Base'));
    if (/\d/.test(celda(be, r, 'Nivel'))) x.nivel = entero(celda(be, r, 'Nivel'));
    out.push(['textos/' + origen + '-e' + i, x]);
  });
  // the lab texts of spells: the same rows the web already reads (saga/library.js), each with the id it had
  hojaRows().forEach((t, i) => out.push(['textos/' + origen + '-h' + i, limpio({ n: t.n, tec: artOf(t.tec) || t.tec, forma: artOf(t.forma) || t.forma, nivel: numv(t.nivel), alc: t.alc, dur: t.dur, obj: t.obj,
    idioma: t.idioma, autor: t.autor, prop: t.prop, pag: t.pag, agotado: names(t.agotado).join(', '), ritual: t.ritual || '', req: t.req, hoja: t._id })]));
  return out;
}
function cajaImportar(doc) {
  const ops = desdeHoja(doc);
  const cuenta = re => ops.filter(([r, x]) => re(r, x)).length;
  const ns = cuenta((r, x) => r.startsWith('libros/') && x.tipo === 'Summa' && !x.mundano), nt = cuenta((r, x) => r.startsWith('libros/') && x.tipo === 'Tractatus' && !x.mundano),
    nm = cuenta((r, x) => x.mundano), ne = cuenta((r, x) => x.clase === 'enc'), nh = cuenta((r, x) => r.startsWith('textos/') && x.clase !== 'enc');
  const btn = h('button', { type: 'button', class: 'btn' }, 'Pasar a esta biblioteca');
  btn.addEventListener('click', async () => {
    if (!btn.dataset.ok) { btn.dataset.ok = '1'; btn.textContent = 'Pulsa otra vez para pasar ' + ops.length + ' libros y textos'; return; }
    btn.disabled = true;
    const ok = await importar(doc, ops);
    btn.disabled = false;
    if (ok) toast('Biblioteca pasada: ' + ops.length + ' libros y textos.');
  });
  return h('section', { class: 'eq-sec bib-imp' }, [h('h3', { class: 'sh-h', text: 'Traer «' + doc.title + '»' }),
    h('p', null, 'El archivo de la saga tiene la hoja «' + doc.title + '». Se puede pasar aquí: ' + ns + ' summas, ' + nt + ' tractatus, ' + nh + ' textos de hechizos, ' + ne + ' encantamientos y ' + nm + ' libros mundanos, con su nombre y su foto. Después se editan desde estas pestañas; la hoja del archivo no cambia.'),
    h('div', { class: 'actions' }, btn)]);
}
// a picture of the archive (a data: URL) as a Blob: the page's rules do not let fetch() read data: URLs
function dataBlob(src) {
  const m = /^data:([^;,]+)(;base64)?,(.*)$/.exec(String(src));
  if (!m) throw new Error('no es una imagen');
  const raw = m[2] ? atob(m[3]) : decodeURIComponent(m[3]), u = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i);
  return new Blob([u], { type: m[1] });
}
async function importar(doc, ops) {
  if (S.owner !== true) { toast('Solo el máster puede pasar la biblioteca.'); return false; }
  for (let i = 0; i < ops.length; i += 200) {
    const parte = ops.slice(i, i + 200).map(([r, x]) => [r, stamp(Object.assign({}, x), true)]);
    toast('Pasando la biblioteca… ' + Math.min(ops.length, i + 200) + ' de ' + ops.length);
    const ok = await dbWrite(() => { const b = S.db.batch(); parte.forEach(([r, x]) => b.set(r, x)); return b.commit(); }, null);
    if (!ok) return false;
    parte.forEach(([r, x]) => { const [col, id] = r.split('/'); S[col === 'libros' ? 'li' : 'tx'] = Object.assign({}, S[col === 'libros' ? 'li' : 'tx'], { [id]: x }); });
    sagaChanged();
  }
  // its name, its description and its picture (the sheet's cover), unless the master has already set them
  const hero = ((doc.sheets[0] || {}).blocks || []).find(b => b.t === 'hero') || {};
  const out = Object.assign({}, conf(), { importada: doc.id });
  if (!out.n) out.n = hero.title || doc.title;
  if (!out.d && hero.sub) out.d = hero.sub;
  const src = IMG[hero.src || doc.cover];
  if (!out.img && src) { try { out.img = await subir(dataBlob(src)); } catch (e) { /* without the picture */ } }
  return writeEstado({ biblioteca: out }, null);
}

export { conVista, openEncEditor, viewBiblioteca };
