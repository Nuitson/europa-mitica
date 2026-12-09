/* Los libros de la alianza: summae y tractatus del juego (libros/{id}), con su título, su tema, su nivel y su calidad. Son los que
   reparte la ficha de la alianza en sus Puntos de Construcción (saga/pcedit.js) y los que luego estudian los personajes.
   Summa de un Arte: nivel + calidad; de una Habilidad: 3 × nivel + calidad; tractatus: su calidad («Alianzas», sección 3).
   {n, tipo, tema, nivel, calidad, autor, idioma, nota} */
import { ARTS, artOf, h } from '../base.js';
import { page } from '../views.js';
import { ABIL_STD, S, tkey } from './state.js';
import { confirmButton, datalist, dbWrite, field, inp, localDel, localPut, openModal, sagaCrumbs, sel, stamp, statusNote, toast } from './core.js';
import { canWrite, numv } from './rules.js';
import { openGenerarLibros } from './generadores.js';

const LIBRO_TIPOS = ['Summa', 'Tractatus'];
const IDIOMAS = ['Latín', 'Griego', 'Árabe', 'Hebreo'];
const TEMAS = () => ARTS.concat([].concat(...Object.values(ABIL_STD)));
const esArte = tema => !!artOf(tema);
/* the Build Points a book costs */
function libroPts(l) {
  const n = Math.max(0, numv(l.nivel)), c = Math.max(0, numv(l.calidad));
  if (l.tipo === 'Tractatus') return c;
  return esArte(l.tema) ? n + c : 3 * n + c;
}
const libroLabel = l => (l.tipo === 'Tractatus' ? 'Tractatus' : 'Summa') + ' de ' + (l.tema || '?') + (l.tipo === 'Tractatus' ? '' : ', nivel ' + (l.nivel || '?')) + ', calidad ' + (l.calidad || '?') + (l.excepcional ? ' (Volumen Excepcional)' : '');
const libros = () => Object.keys(S.li || {}).map(id => Object.assign({ _id: id }, S.li[id]))
  .sort((a, b) => String(a.tema || '').localeCompare(String(b.tema || ''), 'es') || String(a.n || '').localeCompare(String(b.n || ''), 'es'));

/* the problems of a book against the book's limits (summa of an Art: level up to 20, quality up to 11 + 1 for each level under 20 and never more than 22;
   of an Ability: level up to 8, quality up to 11 + 3 for each level under 8; tractatus: quality up to 11) */
function libroProblemas(l) {
  const out = [], n = numv(l.nivel), c = numv(l.calidad);
  if (!String(l.tema || '').trim()) out.push('Falta el tema: un Arte o una Habilidad.');
  if (!(c > 0)) out.push('Falta la calidad.');
  // the covenant's Exceptional Volume («Alianzas», p. 30): the best summa ever written of an Art, with its own limits
  if (l.excepcional) {
    if (l.tipo === 'Tractatus' || !esArte(l.tema)) out.push('El Volumen Excepcional es una summa de un Arte.');
    else if (n + c !== 35 || c > 25 || n > 20) out.push('Volumen Excepcional: el Nivel + Calidad del libro es igual a 35, con una Calidad máxima de 25 y un Nivel máximo de 20.');
    return out;
  }
  if (l.tipo === 'Tractatus') { if (c > 11) out.push('La calidad de un tractatus llega a 11 como mucho.'); return out; }
  if (!(n > 0)) out.push('Falta el nivel de la summa.');
  if (esArte(l.tema)) {
    if (n > 20) out.push('Una summa de un Arte llega a nivel 20 como mucho.');
    else if (c > Math.min(22, 11 + (20 - n))) out.push('A nivel ' + n + ', la calidad de una summa de un Arte llega a ' + Math.min(22, 11 + (20 - n)) + ' como mucho.');
  } else {
    if (n > 8) out.push('Una summa de una Habilidad llega a nivel 8 como mucho.');
    else if (c > Math.min(22, 11 + 3 * (8 - n))) out.push('A nivel ' + n + ', la calidad de una summa de una Habilidad llega a ' + Math.min(22, 11 + 3 * (8 - n)) + ' como mucho.');
  }
  return out;
}

/* the fields of a book, to put in a window or inside another form; d is edited in place and onChange runs after each change */
function libroCampos(d, onChange) {
  const ch = () => { if (onChange) onChange(); };
  const nivel = inp(d.nivel, v => { d.nivel = v; ch(); }, { type: 'number', min: '1', inputmode: 'numeric', 'aria-label': 'Nivel' });
  const nivelF = field('Nivel', nivel);
  const exc = h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d.excepcional ? true : null, onchange: ev => { if (ev.target.checked) d.excepcional = true; else delete d.excepcional; ch(); } }),
    h('span', { text: 'Volumen Excepcional: la mejor summa nunca escrita de un Arte (Ventaja de la alianza; Nivel + Calidad 35, Calidad 25 y Nivel 20 como mucho)' })]);
  const showNivel = () => { nivelF.hidden = d.tipo === 'Tractatus'; exc.hidden = d.tipo === 'Tractatus'; };
  const body = [
    field('Título', inp(d.n, v => { d.n = v; ch(); }, { placeholder: 'Summa sobre Vim, De Rerum Corporis…', maxlength: '120' })),
    h('div', { class: 'fld-row tri' }, [field('Tipo', sel(LIBRO_TIPOS, d.tipo, v => { d.tipo = v; showNivel(); ch(); })),
      field('Tema', inp(d.tema, v => { d.tema = v; ch(); }, { list: datalist('dl-lib-tema', TEMAS()), autocomplete: 'off', placeholder: 'Vim, Latín, Teoría Mágica…' })), nivelF]),
    h('div', { class: 'fld-row tri' }, [field('Calidad', inp(d.calidad, v => { d.calidad = v; ch(); }, { type: 'number', min: '1', inputmode: 'numeric', 'aria-label': 'Calidad' })),
      field('Autor', inp(d.autor, v => { d.autor = v; ch(); }, { placeholder: 'Quién lo escribió' })),
      field('Idioma', inp(d.idioma, v => { d.idioma = v; ch(); }, { list: datalist('dl-lib-idioma', IDIOMAS), autocomplete: 'off' }))]),
    field('Nota', inp(d.nota, v => { d.nota = v; ch(); }, { placeholder: 'De dónde viene, en qué estado está…' }))];
  body.push(exc);
  showNivel();
  return body;
}
const libroVacio = () => ({ n: '', tipo: 'Summa', tema: '', nivel: '', calidad: '', autor: '', idioma: 'Latín', nota: '' });
/* the clean document of a book, or { error } */
function libroDoc(d) {
  const tema = String(d.tema || '').trim(), n = String(d.n || '').trim() || (d.tipo === 'Tractatus' ? 'Tractatus' : 'Summa') + ' de ' + tema;
  const out = { n: n, tipo: d.tipo === 'Tractatus' ? 'Tractatus' : 'Summa', tema: artOf(tema) || tema, calidad: Math.round(numv(d.calidad)), autor: String(d.autor || '').trim(),
    idioma: String(d.idioma || '').trim() || 'Latín', nota: String(d.nota || '').trim() };
  if (out.tipo === 'Summa') out.nivel = Math.round(numv(d.nivel));
  if (out.tipo === 'Summa' && d.excepcional) out.excepcional = true;
  const p = libroProblemas(out);
  return p.length ? { error: p[0] } : out;
}
/* saves a new book and returns its id (or null) */
async function crearLibro(d) {
  const out = libroDoc(d);
  if (out.error) { toast(out.error); return null; }
  const ref = S.db.collection('libros').doc();
  const ok = await dbWrite(() => ref.set(stamp(out, true)), 'Libro guardado en la biblioteca');
  if (!ok) return null;
  localPut('li', ref.id, out);
  return ref.id;
}

function openLibroEditor(id) {
  const ex = id ? S.li[id] : null;
  const d = Object.assign(libroVacio(), ex || {});
  const info = h('p', { class: 'fh lib-pts', 'aria-live': 'polite' });
  const upd = () => { const p = libroProblemas(d); info.textContent = libroPts(d) + ' Puntos de Construcción' + (p.length ? ' · ' + p[0] : ''); info.classList.toggle('bad', !!p.length); };
  const body = libroCampos(d, upd).concat([info]);
  upd();
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  const actions = [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')];
  if (ex) actions.push(confirmButton('Borrar', 'Pulsa otra vez para borrar', async () => { if (await dbWrite(() => S.db.doc('libros/' + id).delete(), 'Libro borrado')) { localDel('li', id); close(); } }));
  const close = openModal(ex ? 'Libro' : 'Nuevo libro', body, actions);
  save.addEventListener('click', async () => {
    const out = libroDoc(d);
    if (out.error) { toast(out.error); return; }
    if (ex && ex.creado) out.creado = ex.creado;
    const ref = ex ? S.db.doc('libros/' + id) : S.db.collection('libros').doc();
    save.disabled = true;
    const ok = await dbWrite(() => ref.set(stamp(out, !ex)), 'Libro guardado');
    save.disabled = false;
    if (ok) { localPut('li', ref.id, out); close(); }
  });
}

function viewLibros() {
  page.innerHTML = '';
  page.appendChild(sagaCrumbs([['Alianza', null], ['Libros', null]]));
  page.appendChild(h('h1', { class: 'doc-title', text: 'Libros' }));
  document.title = 'Libros — Europa Mítica';
  page.appendChild(h('p', { class: 'doc-blurb', text: 'Las summae y los tractatus de la alianza. Los de la ficha de la alianza (Puntos de Construcción) salen de aquí, y los personajes los estudian en las estaciones.' }));
  if (canWrite()) page.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => openLibroEditor(null) }, 'Añadir un libro'),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => openGenerarLibros() }, 'Generar libros')]));
  const content = h('div', { class: 'content', style: 'margin-top:18px' });
  const note = statusNote(); if (note) content.appendChild(note);
  const L = libros();
  if (!L.length) content.appendChild(h('p', { class: 'note', text: 'La biblioteca no tiene libros todavía. Se añaden aquí o desde «Puntos de construcción» en la ficha de la alianza.' }));
  else {
    const tb = h('tbody');
    L.forEach(x => tb.appendChild(h('tr', { 'data-k': 'li.' + x._id }, [
      h('td', null, [h('b', { text: x.n }), x.nota ? h('div', { class: 'note', text: x.nota }) : null]),
      h('td', { text: x.tipo || '' }), h('td', { text: x.tema || '' }), h('td', { class: 'num', text: x.tipo === 'Tractatus' ? '—' : String(x.nivel || '') }),
      h('td', { class: 'num', text: String(x.calidad || '') }), h('td', { text: [x.autor, x.idioma].filter(Boolean).join(' · ') }), h('td', { class: 'num', text: String(libroPts(x)) }),
      canWrite() ? h('td', { class: 'act' }, h('button', { type: 'button', class: 'lnk', onclick: () => openLibroEditor(x._id) }, 'Editar')) : null])));
    content.appendChild(h('div', { class: 'tw' }, h('table', { class: 'mini' }, [
      h('thead', null, h('tr', null, ['Libro', 'Tipo', 'Tema', 'Nivel', 'Calidad', 'Autor e idioma', 'Puntos'].concat(canWrite() ? [''] : []).map(t => h('th', { scope: 'col', text: t })))), tb])));
    content.appendChild(h('p', { class: 'fh', text: L.length + (L.length === 1 ? ' libro' : ' libros') + ' · ' + L.reduce((s, x) => s + libroPts(x), 0) + ' Puntos de Construcción en total' }));
  }
  page.appendChild(content);
}

export { crearLibro, IDIOMAS, libroCampos, libroDoc, libroLabel, libroPts, libroProblemas, libros, libroVacio, openLibroEditor, viewLibros };
