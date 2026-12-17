/* La biblioteca y los Puntos de Construcción de las demás alianzas de los Tribunales (covenant.js): las que añade el máster
   (alianzas/{id}) y las de los libros de Tribunal (data/alianzas.json), que los guardan en un documento alianzas/{id} con su nombre
   (el mismo con el que covenant.js une una alianza del máster con la del libro); si no lo tienen, se crea al generar.
   Todo va dentro de ese documento, en rec, y no toca la biblioteca de la alianza de la saga (libros/, textos/):
   rec = { nivel: 'debil' | 'media' | 'poderosa', poder, anio, pc: [[categoría, concepto, puntos, clave]], libros: [libro], textos: [texto] }
   - «Generar»: el máster elige los recursos del libro básico (alianza.js, PAQUETES: débil 200, media 800 o poderosa 2000 Puntos de
     Construcción). Los libros y los textos de laboratorio salen al azar como en la alianza pregenerada (alianzaazar.js,
     recursosAlAzar; títulos y autores de librosnombres.js, solo obras ya escritas en el año de la saga). Una fila por libro y por
     texto (su clave k los une); la vis y los objetos encantados, como los da el libro.
   - Biblioteca: summae, tractatus, libros mundanos y textos de laboratorio; el máster puede quitar uno (y su fila de puntos). */
import { ABBR, artOf, h } from '../base.js';
import { S } from './state.js';
import { confirmButton, dbWrite, falta, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { esPlan } from './alianzaviabilidad.js';
import { canWrite, curSeason } from './rules.js';
import { libroLabel, libroPts } from './libros.js';
import { cargarNombres } from './librosnombres.js';
import { recursosAlAzar } from './alianzaazar.js';
import { PAQUETES } from './alianza.js';

const PESTANAS = [['biblioteca', 'Biblioteca'], ['recursos', 'Puntos de Construcción']];
const normName = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const esMaster = () => S.owner === true && canWrite();
const tefo = t => (ABBR[artOf(t.tec)] || '?') + (ABBR[artOf(t.forma)] || '?');
const ptsTexto = t => Math.ceil((Number(t.nivel) || 0) / 5);
let clave = 0;
const nuevaClave = () => 'k' + Date.now().toString(36) + (clave++).toString(36);

/* the document of a covenant: c = { id (alianzas/{id}, if it is the master's), n, trib } → its id, or '' if it has none yet */
function docId(c) {
  if (c.id && S.al[c.id]) return c.id;
  return Object.keys(S.al).find(id => normName(S.al[id].n) === normName(c.n)) || '';
}
const recDe = c => { const id = docId(c); return (id && S.al[id].rec) || null; };

async function guardaRec(c, rec, msg) {
  const id = docId(c);
  if (id) {
    const ok = await dbWrite(() => S.db.doc('alianzas/' + id).update(stamp({ rec: rec })), msg);
    if (ok) localPut('al', id, Object.assign({}, S.al[id], { rec: rec }));
    return ok;
  }
  // a Tribunal book's covenant: its document, with its name, is made now
  const out = { n: c.n, tribunal: c.trib, fundada: '', estacion: '', notas: '', rec: rec };
  const ref = S.db.collection('alianzas').doc();
  const ok = await dbWrite(() => ref.set(stamp(out, true)), msg);
  if (ok) localPut('al', ref.id, out);
  return ok;
}

/* the covenant's resources at random, with the book's package of Build Points */
async function generar(c, nivel) {
  const paq = PAQUETES[nivel];
  if (!paq) return false;
  try { await cargarNombres(); } catch (e) { toast('No se han podido cargar los nombres de los libros: prueba otra vez.'); return false; }
  const r = recursosAlAzar(paq.pc.map(x => x.slice()), 'Recursos de ' + c.n + ' (al azar).');
  const libros = r.libros.map(l => Object.assign({ k: nuevaClave() }, l));
  const textos = r.textos.map(t => ({ k: nuevaClave(), n: t.n, tec: t.tec, forma: t.forma, nivel: t.nivel, alc: t.alc || '', dur: t.dur || '', obj: t.obj || '' }));
  const pc = libros.map(l => ['Biblioteca', libroLabel(l) + ': «' + l.n + '»', String(libroPts(l)), l.k])
    .concat(textos.map(t => ['Textos de laboratorio', t.n + ' (' + tefo(t) + ' ' + t.nivel + ')', String(ptsTexto(t)), t.k]), r.resto.map(x => x.slice(0, 3)));
  const rec = { nivel: nivel, poder: paq.poder, anio: Number(curSeason()[0]) || '', pc: pc, libros: libros, textos: textos };
  return guardaRec(c, rec, 'Recursos de ' + c.n + ': ' + libros.length + ' libros y ' + textos.length + ' textos de laboratorio');
}
/* a new covenant with resources: their rows of Build Points as the book gives them, and no books yet (the library is made apart, with
   «Generar la biblioteca al azar…», when the master wants it) */
async function ponFilas(c, nivel) {
  const paq = PAQUETES[nivel];
  if (!paq) return false;
  const rec = { nivel: nivel, poder: paq.poder, anio: Number(curSeason()[0]) || '', pc: paq.pc.map(r => r.slice(0, 3)), libros: [], textos: [] };
  return guardaRec(c, rec, 'Recursos de ' + c.n + ': ' + paq.n.toLowerCase() + ', sin biblioteca todavía');
}
const conLibros = rec => !!(rec && ((rec.libros || []).length || (rec.textos || []).length));
function openGenerar(c, hecho) {   // hecho(): what to redraw once they are made
  const o = { nivel: (recDe(c) || {}).nivel || 'media' };
  const body = [h('p', { class: 'fh', text: 'Los recursos de partida del libro básico para una alianza débil, media o poderosa. Los libros (summae y tractatus de Artes y Habilidades) y los textos de laboratorio salen al azar, con títulos y autores de la base de datos de libros (solo obras ya escritas en el año de la saga). Se guardan en esta alianza; la biblioteca de la vuestra no cambia.' }),
    field('Recursos', sel(Object.entries(PAQUETES).map(([k, p]) => [k, p.n]), o.nivel, v => { o.nivel = v; }))];
  if (conLibros(recDe(c))) body.push(h('p', { class: 'note warn', text: 'Ya tiene biblioteca: se cambia por la nueva (y sus filas de Puntos de Construcción).' }));
  const go = h('button', { type: 'button', class: 'btn' }, 'Generar');
  const close = openModal('Generar los recursos de ' + c.n, body, [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', async () => {
    go.disabled = true;
    const ok = await generar(c, o.nivel);
    go.disabled = false;
    if (ok) { close(); if (hecho) hecho(); }
  });
}
// a book or a text out of the library, with its row of Build Points
async function quitar(c, que, k) {
  const rec = recDe(c);
  if (!rec) return;
  const n = Object.assign({}, rec, { [que]: (rec[que] || []).filter(x => x.k !== k), pc: (rec.pc || []).filter(r => r[3] !== k) });
  await guardaRec(c, n, 'Quitado de la biblioteca');
}

const tabla = (cols, filas) => h('div', { class: 'tw' }, h('table', { class: 'mini' }, [h('thead', null, h('tr', null, cols.map(t => h('th', { scope: 'col', text: t })))), h('tbody', null, filas)]));
function botonGenerar(c, rec) {
  return esMaster() ? h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn' + (conLibros(rec) ? ' ghost' : ''), onclick: () => openGenerar(c) }, conLibros(rec) ? 'Generar otra vez…' : rec ? 'Generar la biblioteca al azar…' : 'Generar los recursos…')) : null;
}
const sinRec = () => h('p', { class: 'note', text: esMaster() ? 'Todavía no tiene recursos: genéralos con el botón (libros, textos de laboratorio, vis y objetos encantados, con los Puntos de Construcción del libro básico).' : 'Todavía no tiene recursos: los genera el máster.' });

function viewBiblioteca(content, c) {
  const rec = recDe(c);
  const top = botonGenerar(c, rec);
  if (top) content.appendChild(top);
  if (!rec) { content.appendChild(sinRec()); return; }
  const L = rec.libros || [], T = rec.textos || [];
  const quita = (que, x) => esMaster() ? h('td', null, confirmButton('Quitar', 'Pulsa otra vez', () => quitar(c, que, x.k))) : null;
  const nombre = l => h('td', null, [h('b', { text: l.n }), h('div', { class: 'fh', text: [l.autor, l.idioma].filter(Boolean).join(' · ') }),
    /Obra real/.test(l.nota || '') ? h('div', { class: 'fh', text: String(l.nota).replace(/^.*?(Obra real)/, '$1') }) : null]);
  const ord = (a, b) => String(a.tema).localeCompare(String(b.tema), 'es') || String(a.n).localeCompare(String(b.n), 'es');
  const summae = L.filter(l => l.tipo !== 'Tractatus' && !l.mundano).sort(ord), tract = L.filter(l => l.tipo === 'Tractatus' && !l.mundano).sort(ord),
    mund = L.filter(l => l.mundano).sort(ord);
  const m = esMaster() ? [''] : [];
  content.appendChild(h('p', { class: 'fh', text: L.length + ' libros (' + summae.length + ' summae, ' + tract.length + ' tractatus, ' + mund.length + ' mundanos) y ' + T.length + ' textos de laboratorio' + (rec.anio ? ', generados en ' + rec.anio : '') + '.' }));
  if (summae.length) {
    content.appendChild(h('h3', { class: 'bal-sh', text: 'Summae' }));
    content.appendChild(tabla(['Libro', 'Arte o Habilidad', 'Nivel', 'Calidad'].concat(m), summae.map(l => h('tr', null, [nombre(l), h('td', { text: l.tema }), h('td', { class: 'num', text: String(l.nivel) }), h('td', { class: 'num', text: String(l.calidad) }), quita('libros', l)]))));
  }
  if (tract.length) {
    content.appendChild(h('h3', { class: 'bal-sh', text: 'Tractatus' }));
    content.appendChild(tabla(['Libro', 'Arte o Habilidad', 'Calidad'].concat(m), tract.map(l => h('tr', null, [nombre(l), h('td', { text: l.tema }), h('td', { class: 'num', text: String(l.calidad) }), quita('libros', l)]))));
  }
  if (mund.length) {
    content.appendChild(h('h3', { class: 'bal-sh', text: 'Libros mundanos' }));
    content.appendChild(tabla(['Libro', 'Habilidad', 'Tipo', 'Nivel', 'Calidad'].concat(m), mund.map(l => h('tr', null, [nombre(l), h('td', { text: l.tema }), h('td', { text: l.tipo }), h('td', { class: 'num', text: l.tipo === 'Tractatus' ? '—' : String(l.nivel) }), h('td', { class: 'num', text: String(l.calidad) }), quita('libros', l)]))));
  }
  if (T.length) {
    content.appendChild(h('h3', { class: 'bal-sh', text: 'Textos de laboratorio' }));
    const ordT = (a, b) => tefo(a).localeCompare(tefo(b)) || a.nivel - b.nivel || String(a.n).localeCompare(String(b.n), 'es');
    content.appendChild(tabla(['Efecto', 'Arte', 'Nivel', 'Alcance', 'Duración', 'Objetivo'].concat(m), T.slice().sort(ordT).map(t => h('tr', null, [h('td', { text: t.n }), h('td', { text: tefo(t) }), h('td', { class: 'num', text: String(t.nivel) }), h('td', { text: t.alc || '' }), h('td', { text: t.dur || '' }), h('td', { text: t.obj || '' }), quita('textos', t)]))));
  }
  if (!L.length && !T.length) content.appendChild(h('p', { class: 'note', text: 'La biblioteca está vacía.' }));
}

/* a row of the template («Fuentes de vis: 4 peones al año») made real: the master writes what it is, and it counts as distributed */
function openConcretar(c, i) {
  const rec = recDe(c), r = rec && rec.pc[i];
  if (!r) return;
  const o = { t: r[1] };
  const tIn = inp(o.t, v => { o.t = v; }, { placeholder: 'Fuente de vis del lago helado: 4 peones de Aquam al año…', maxlength: '200' });
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  const close = openModal('Concretar: ' + r[0], [h('p', { class: 'fh', text: 'Esta fila es la de la plantilla de recursos (' + r[2] + ' puntos): escribe qué es en esta alianza. Mientras no se concreta, el contador la cuenta como «sin concretar».' }),
    field('Qué es', tIn, null, 'req')], [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  save.addEventListener('click', async () => {
    const t = String(o.t || '').trim();
    if (!t || t === String(r[1]).trim()) { falta(tIn, 'Escribe qué es en esta alianza (distinto del texto de la plantilla).'); return; }
    const pc = rec.pc.map((x, k) => (k === i ? [x[0], t, x[2]].concat(x.slice(3)) : x));
    save.disabled = true;
    if (await guardaRec(c, Object.assign({}, rec, { pc: pc }), 'Fila concretada')) close(); else save.disabled = false;
  });
}

function viewPuntos(content, c) {
  const rec = recDe(c);
  const top = botonGenerar(c, rec);
  if (top) content.appendChild(top);
  if (!rec) { content.appendChild(sinRec()); return; }
  const pc = rec.pc || [], total = pc.reduce((s, r) => s + (Number(r[2]) || 0), 0), paq = PAQUETES[rec.nivel];
  const dl = h('dl', { class: 'kv' });
  [['Recursos', paq ? paq.n : rec.nivel], ['Nivel de poder', rec.poder || '—'], ['Puntos de Construcción', String(total)], rec.anio ? ['Generados en', String(rec.anio)] : null].filter(Boolean)
    .forEach(([k, v]) => { dl.appendChild(h('dt', { text: k })); dl.appendChild(h('dd', { text: v })); });
  content.appendChild(dl);
  // by category, in the order of the sheet, with its subtotal
  const cats = [...new Set(pc.map(r => r[0]))];
  cats.forEach(cat => {
    const F = pc.filter(r => r[0] === cat), sub = F.reduce((s, r) => s + (Number(r[2]) || 0), 0);
    content.appendChild(h('h3', { class: 'bal-sh', text: cat + ' · ' + sub + ' puntos' }));
    const hay = new Set((rec.libros || []).concat(rec.textos || []).map(x => x.k));
    content.appendChild(tabla(['Concepto', 'Puntos'], F.map(r => h('tr', null, [h('td', null, [document.createTextNode(r[1] + ' '),
      esPlan(r, hay.has(r[3])) ? h('small', { class: 'fh', text: '· sin concretar ' }) : null,
      esPlan(r, hay.has(r[3])) && esMaster() && !['Biblioteca', 'Textos de laboratorio'].includes(r[0]) ? h('button', { type: 'button', class: 'lnk', onclick: () => openConcretar(c, pc.indexOf(r)) }, 'Concretar…') : null]),
      h('td', { class: 'num', text: String(r[2]) })]))));
  });
}

/* the tab k of covenant c in content (covenant.js) */
function viewRecursos(content, k, c) {
  if (k === 'biblioteca') viewBiblioteca(content, c);
  else viewPuntos(content, c);
}

export { guardaRec, generar as generarRecursos, openGenerar as openGenerarRecursos, ponFilas, PESTANAS as PESTANAS_RECURSOS, viewRecursos };
