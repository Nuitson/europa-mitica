/* La biblioteca y los Puntos de Construcción de las demás alianzas de los Tribunales (covenant.js): las que añade el máster
   (alianzas/{id}) y las de los libros de Tribunal (data/alianzas.json), que los guardan en un documento alianzas/{id} con su nombre
   (el mismo con el que covenant.js une una alianza del máster con la del libro); si no lo tienen, se crea al generar.
   Todo va dentro de ese documento, en rec, y no toca la biblioteca de la alianza de la saga (libros/, textos/):
   rec = { nivel: 'debil' | 'media' | 'poderosa', poder, anio, pc: [[categoría, concepto, puntos, clave]], libros: [libro], textos: [texto] }
   - «Generar»: el máster elige los recursos del libro básico (alianza.js, PAQUETES: débil 200, media 800 o poderosa 2000 Puntos de
     Construcción). Los libros y los textos de laboratorio salen al azar como en la alianza pregenerada (alianzaazar.js,
     recursosAlAzar; títulos y autores de librosnombres.js, solo obras ya escritas en el año de la saga). Una fila por libro y por
     texto (su clave k los une); la vis y los objetos encantados, como los da el libro.
   - A un jugador nunca se le enseñan los Puntos de Construcción (ni el servidor se los manda): sin la pestaña y sin puntos en la biblioteca.
   - Biblioteca: summae, tractatus, libros mundanos y textos de laboratorio; el máster puede quitar uno (y su fila de puntos). */
import { ABBR, ARTS, artOf, artVar, h, R } from '../base.js';
import { S } from './state.js';
import { confirmButton, dbWrite, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { esPlan, panelViabilidad } from './alianzaviabilidad.js';
import { lista } from './filtros.js';
import { miniFila } from './imagenes.js';
import { puede, canWrite, curSeason, numv } from './rules.js';
import { libroLabel, libroPts } from './libros.js';
import { cargarNombres } from './librosnombres.js';
import { recursosAlAzar } from './alianzaazar.js';
import { fichaDe, guarda, PAQUETES } from './alianza.js';
import { autoGuardado, restaura } from './autoguardado.js';

const PESTANAS = [['biblioteca', 'Biblioteca'], ['recursos', 'Puntos de Construcción']];
const normName = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// whoever may change another covenant: the master, and a player with the permission «alianzas»
const esMaster = () => puede('alianzas');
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

/* the covenant's resources at random, with the book's package of Build Points; hojas: also put its sources and stock of vis into its sheet
   (Finanzas and the stock by Art), as the editor does when it saves a row of vis */
async function generar(c, nivel, hojas) {
  const paq = PAQUETES[nivel];
  if (!paq) return false;
  try { await cargarNombres(); } catch (e) { toast('No se han podido cargar los nombres de los libros: prueba otra vez.'); return false; }
  const r = recursosAlAzar(paq.pc.map(x => x.slice()), 'Recursos de ' + c.n + ' (al azar).');
  const libros = r.libros.map(l => Object.assign({ k: nuevaClave() }, l));
  const textos = r.textos.map(t => ({ k: nuevaClave(), n: t.n, tec: t.tec, forma: t.forma, nivel: t.nivel, alc: t.alc || '', dur: t.dur || '', obj: t.obj || '' }));
  // vis: a row for each source or stock, with the key the editor gives them («hoja:…:f4:Creo»); items: a row each (this covenant has no armory)
  const vis = r.vis.map(x => ({ x: x, key: 'hoja:' + nuevaClave() + ':' + x.t + x.n + ':' + x.arte }));
  const pc = libros.map(l => ['Biblioteca', libroLabel(l) + ': «' + l.n + '»', String(libroPts(l)), l.k])
    .concat(textos.map(t => ['Textos de laboratorio', t.n + ' (' + tefo(t) + ' ' + t.nivel + ')', String(ptsTexto(t)), t.k]),
      vis.map(({ x, key }) => ['Vis', x.arte + ' · ' + (x.t === 'f' ? 'Fuente de ' + x.n + (x.n === 1 ? ' peón' : ' peones') + ' al año' : 'Reserva de ' + x.n + (x.n === 1 ? ' peón' : ' peones')), String(x.t === 'f' ? 5 * x.n : Math.ceil(x.n / 5)), key]),
      r.objetos.map(o => ['Objetos encantados', o.n + ' (efectos de nivel ' + o.nivel + ')', String(2 * Math.ceil(o.nivel / 5)), 'fija:' + nuevaClave()]), r.resto.map(x => x.slice(0, 3)));
  const rec = { nivel: nivel, poder: paq.poder, anio: Number(curSeason()[0]) || '', pc: pc, libros: libros, textos: textos };
  const ok = await guardaRec(c, rec, 'Recursos de ' + c.n + ': ' + libros.length + ' libros, ' + textos.length + ' textos de laboratorio, ' + r.objetos.length + ' objetos encantados y ' + vis.length + ' filas de vis');
  // (into this covenant's sheet, named: not the one the page happens to show)
  const cid = ok && hojas && vis.length ? docId(c) : '';
  if (cid) {
    const f = fichaDe(cid);
    vis.forEach(({ x, key }) => {
      if (x.t === 'f') f.fin.visf.push({ n: 'Fuente de vis de ' + x.arte, arte: x.arte, peones: x.n, prod: '', est: '', pc: key });
      else { f.visres[x.arte] = numv(f.visres[x.arte]) + x.n; f.visPc.push(key); }
    });
    await guarda(f, null, 'Vis de los recursos en la ficha de ' + c.n, cid);
  }
  return ok;
}
/* a new covenant with resources: its library and its laboratory texts are made now, at random, as the book's rows say (each summa and
   tractatus a book of its own, the spells of the catalogue until they add up to the levels); the web only keeps the plain rows when
   the names of the books cannot be loaded */
async function ponFilas(c, nivel) {
  const paq = PAQUETES[nivel];
  if (!paq) return false;
  if (await generar(c, nivel, true)) return true;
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
const sinRec = () => h('p', { class: 'note', text: S.owner !== true && !esMaster() ? 'Todavía no tiene recursos: los genera el máster.' : S.owner !== true ? 'Todavía no tiene recursos.' : esMaster() ? 'Todavía no tiene recursos: genéralos con el botón (libros, textos de laboratorio, vis y objetos encantados, con los Puntos de Construcción del libro básico).' : 'Todavía no tiene recursos: los genera el máster.' });

/* charts in a carousel, two at a time: the arrows and the dots change the page */
function carrusel(graf) {
  const POR = 2, n = Math.ceil(graf.length / POR);
  let pg = 0;
  const pista = h('div', { class: 'bib-car-p' }), pts = h('div', { class: 'bib-car-d', role: 'tablist' });
  const ant = h('button', { type: 'button', class: 'btn ghost bib-car-b', 'aria-label': 'Gráficos anteriores', onclick: () => ir(pg - 1) }, '‹'), sig = h('button', { type: 'button', class: 'btn ghost bib-car-b', 'aria-label': 'Gráficos siguientes', onclick: () => ir(pg + 1) }, '›');
  const ir = i => {
    pg = Math.max(0, Math.min(n - 1, i));
    pista.replaceChildren(...graf.slice(pg * POR, pg * POR + POR));
    pts.replaceChildren(...Array.from({ length: n }, (_, k) => h('button', { type: 'button', role: 'tab', class: 'bib-car-o', 'aria-label': 'Gráficos ' + (k + 1) + ' de ' + n, 'aria-selected': k === pg ? 'true' : 'false', onclick: () => ir(k) })));
    ant.disabled = pg === 0; sig.disabled = pg === n - 1;
  };
  ir(0);
  return h('div', { class: 'bib-car' }, [pista, n > 1 ? h('div', { class: 'bib-car-c' }, [ant, pts, sig]) : null].filter(Boolean));
}
function viewBiblioteca(content, c) {
  const rec = recDe(c);
  if (!rec) { content.appendChild(sinRec()); return; }
  const L = rec.libros || [], T = rec.textos || [], pc = rec.pc || [];
  if (!L.length && !T.length) { content.appendChild(h('p', { class: 'note', text: 'La biblioteca está vacía.' })); return; }
  const ctx = { imgs: {}, rec: rec }, sinPts = S.owner !== true;   // (a player: no Build Points anywhere)
  const summae = L.filter(l => l.tipo !== 'Tractatus' && !l.mundano), tract = L.filter(l => l.tipo === 'Tractatus' && !l.mundano), mund = L.filter(l => l.mundano);
  // charts, in a carousel two at a time: what the library holds, its books by Art, language and quality, its spells by Technique and Form
  const cuenta = (L, f) => { const m = new Map(); L.forEach(x => { const k = f(x); if (k != null && k !== '') m.set(k, (m.get(k) || 0) + 1); }); return m; };
  const PAL = ['#c0392b', '#2e86ab', '#6a994e', '#c79a1d', '#8e5ea2', '#d9822b', '#3d8f8f', '#a14d6f', '#7a7a52', '#4f6fb0'];
  const tartaN = (m, cap, unit, color) => R.pie({ items: [...m.entries()].sort((a, z) => z[1] - a[1]).map(([n, v], i) => ({ n: n, v: v, c: color ? color(n) : PAL[i % PAL.length] })), unit: unit, cap: cap });
  const barras = (xs, vs, cap, y, col) => R.chart({ kind: 'bars', x: xs, series: [{ n: y, v: vs, c: xs.map((x, i) => (col ? col(x, i) : PAL[i % PAL.length])) }], y: y, cap: cap, w: 380, h: 250 });
  const porArte = new Map(), niv = new Map(), nivS = new Map(); let otras = 0;
  L.forEach(l => { if (ARTS.includes(l.tema)) porArte.set(l.tema, (porArte.get(l.tema) || 0) + 1); else otras++; });
  T.forEach(t => { [t.tec, t.forma].forEach(a => { if (ARTS.includes(a)) niv.set(a, (niv.get(a) || 0) + (numv(t.nivel) || 0)); }); });
  summae.forEach(l => { if (ARTS.includes(l.tema)) nivS.set(l.tema, (nivS.get(l.tema) || 0) + (numv(l.nivel) || 0)); });
  const arts = m => ARTS.filter(a => m.has(a));
  const pts = k => pc.filter(r => r[0] === k).reduce((n, r) => n + (numv(r[2]) || 0), 0);
  const calid = cuenta(L, l => numv(l.calidad) || ''), cx = [...calid.keys()].sort((a, z) => a - z);
  const graf = [barras(['Summae', 'Tractatus', 'Mundanos', 'Textos'], [summae.length, tract.length, mund.length, T.length], 'Contenido', 'Cantidad')];
  if (porArte.size || otras) graf.push(R.pie({ items: arts(porArte).map(a => ({ n: a, v: porArte.get(a), c: artVar(a) })).concat(otras ? [{ n: 'Habilidades', v: otras, c: 'var(--ink-2)' }] : []), unit: 'libros', cap: 'Libros por Arte' }));
  if (niv.size) graf.push(barras(arts(niv), arts(niv).map(a => niv.get(a)), 'Niveles de hechizos', 'Niveles', artVar));
  if (nivS.size) graf.push(barras(arts(nivS), arts(nivS).map(a => nivS.get(a)), 'Niveles de las summae', 'Niveles', artVar));
  if (cx.length) graf.push(barras(cx.map(String), cx.map(k => calid.get(k)), 'Calidad de los libros', 'Libros'));
  const idi = cuenta(L, l => l.idioma);
  if (idi.size) graf.push(tartaN(idi, 'Idiomas', 'libros'));
  const tecs = cuenta(T, t => t.tec), formas = cuenta(T, t => t.forma);
  if (tecs.size) graf.push(tartaN(tecs, 'Textos por Técnica', 'textos', artVar));
  if (formas.size) graf.push(tartaN(formas, 'Textos por Forma', 'textos', artVar));
  const lv = [['1–10', 1, 10], ['11–20', 11, 20], ['21–30', 21, 30], ['31–40', 31, 40], ['41 o más', 41, 1e9]].map(([n, a, z]) => [n, T.filter(t => numv(t.nivel) >= a && numv(t.nivel) <= z).length]).filter(x => x[1]);
  if (lv.length) graf.push(barras(lv.map(x => x[0]), lv.map(x => x[1]), 'Textos por nivel', 'Textos'));
  const pL = L.reduce((n, l) => n + (numv((pc.find(r => r[3] === l.k) || [])[2]) || 0), 0);
  if (!sinPts && (pL || pts('Textos de laboratorio'))) graf.push(barras(['Libros', 'Textos'], [pL, pts('Textos de laboratorio')], 'Puntos de Construcción', 'Puntos'));
  content.appendChild(carrusel(graf));
  // each kind in a gallery with its pictures, that can be searched, sorted and filtered (as in the editor); the master can take one out
  const fila = (k, que, v, sub, simb, nombre) => {
    const r = pc.find(x => x[3] === k) || ['Biblioteca', nombre, 0, k], pts = numv(r[2]) || 0;
    return { v: Object.assign({ Nombre: nombre, Puntos: sinPts ? '' : pts }, v), el: h('div', { class: 'bib-row' }, [miniFila(r, ctx, 'img-m'),
      h('div', { class: 'bib-t' }, [h('div', { class: 'bib-n' }, [simb, h('b', { text: nombre })].filter(Boolean)), sub ? h('div', { class: 'bib-s', text: sub }) : null].filter(Boolean)),
      sinPts ? null : h('span', { class: 'bib-p', text: pts + (pts === 1 ? ' punto' : ' puntos') }),
      esMaster() ? confirmButton('Quitar', 'Pulsa otra vez', () => quitar(c, que, k)) : null].filter(Boolean)) };
  };
  const simb = a => (artOf(a) ? h('span', { class: 'art-ic bib-ic art-' + ABBR[artOf(a)].toLowerCase(), style: 'color:' + artVar(artOf(a)), 'aria-hidden': 'true', title: artOf(a) }) : null);
  const libro = l => fila(l.k, 'libros', { Tema: l.tema, Nivel: l.nivel, Calidad: l.calidad, Autor: l.autor }, [l.tema, l.tipo === 'Tractatus' || !l.nivel ? '' : 'nivel ' + l.nivel, l.calidad ? 'calidad ' + l.calidad : '', l.autor ? 'de ' + l.autor : ''].filter(Boolean).join(', '), simb(l.tema), l.n);
  const texto = t => fila(t.k, 'textos', { Técnica: t.tec, Forma: t.forma, Nivel: t.nivel }, [t.tec && t.forma ? t.tec + ' + ' + t.forma : '', t.nivel ? 'nivel ' + t.nivel : '', t.alcance, t.duracion, t.objetivo].filter(Boolean).join(', '), h('span', { class: 'bib-ics' }, [simb(t.tec), simb(t.forma)].filter(Boolean)), t.n);
  const N = { k: 'Nombre', t: 'texto' }, P = { k: 'Puntos', t: 'num' }, TEMA = { k: 'Tema', l: 'Arte o Habilidad', t: 'lista' }, NIV = { k: 'Nivel', t: 'num' }, CAL = { k: 'Calidad', t: 'num' }, AUT = { k: 'Autor', t: 'lista' };
  const caja = (t, items, cols) => {
    if (!items.length) return;
    const fl = lista(sinPts ? cols.filter(x => x !== P) : cols); fl.pon(items, 'Ninguno.');
    const pts = items.reduce((n, i) => n + (numv(i.v.Puntos) || 0), 0);
    content.appendChild(h('div', { class: 'cov-pj' }, [h('h3', null, [t, h('span', { class: 'cov-pj-n', text: String(items.length) })]), sinPts ? null : h('p', { class: 'fh', text: pts + (pts === 1 ? ' punto' : ' puntos') + ' de Construcción' }), fl.el].filter(Boolean)));
  };
  caja('Summae', summae.map(libro), [N, TEMA, NIV, CAL, AUT, P]);
  caja('Tractatus', tract.map(libro), [N, TEMA, CAL, AUT, P]);
  caja('Libros mundanos', mund.map(libro), [N, TEMA, NIV, CAL, AUT, P]);
  caja('Textos de laboratorio', T.map(texto), [N, { k: 'Técnica', t: 'lista' }, { k: 'Forma', t: 'lista' }, NIV, P]);
}

/* a row of the template («Fuentes de vis: 4 peones al año») made real: the master writes what it is, and it counts as distributed */
function openConcretar(c, i) {
  const rec = recDe(c), r = rec && rec.pc[i];
  if (!r) return;
  const o = { t: r[1] };
  const tIn = inp(o.t, v => { o.t = v; }, { placeholder: 'Fuente de vis del lago helado: 4 peones de Aquam al año…', maxlength: '200' });
  let auto = null;
  const close = openModal('Concretar: ' + r[0], [h('p', { class: 'fh', text: 'Esta fila es la de la plantilla de recursos (' + r[2] + ' puntos): escribe qué es en esta alianza. Mientras no se concreta, el contador la cuenta como «sin concretar».' }),
    field('Qué es', tIn, null, 'req')], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  // saved as it is written, over the resources as they are now (the same row)
  const tx = () => String(o.t || '').trim();
  /* the row is found in the resources as they are now, not by its place: by its key if it has one, else by its category, text and points
     (the text it has after this window's last save) */
  let fila = r.slice();
  const esLa = x => !!x && (fila[3] ? x[3] === fila[3] : !x[3] && x[0] === fila[0] && String(x[1]) === String(fila[1]) && String(x[2]) === String(fila[2]));
  const donde = () => ((recDe(c) || {}).pc || []).findIndex(esLa);
  auto = autoGuardado({ caja: [...document.querySelectorAll('.modal')].pop(), foto: () => JSON.stringify(tx()), rutas: () => [docId(c) ? 'alianzas/' + docId(c) : ''], cierra: () => close(),
    // (after «Deshacer» or someone else's change: open again with the row as it is saved now)
    recargar: como => { close(); const j = donde(); if (j >= 0) { openConcretar(c, j); restaura([...document.querySelectorAll('.modal')].pop(), como); } },
    valida: () => (!tx() || tx() === String(r[1]).trim() ? [tIn, 'Escribe qué es en esta alianza (distinto del texto de la plantilla).'] : null),
    guardar: async () => {
      const now = recDe(c), t = tx(), j = donde();
      if (!now || j < 0) { auto.apaga(); close(); toast('Otra persona ha cambiado o quitado esta fila.'); return false; }
      const nueva = [now.pc[j][0], t, now.pc[j][2]].concat(now.pc[j].slice(3));
      const ok = !!(await guardaRec(c, Object.assign({}, now, { pc: now.pc.map((x, k) => (k === j ? nueva : x)) }), null));
      if (ok) fila = nueva;
      return ok;
    } });

}

function viewPuntos(content, c) {
  const rec = recDe(c);
  // with no resources yet: the button that makes them; with them: the editor's panel (the Build Points, what each kind takes and the checks)
  if (!rec) { const top = botonGenerar(c, rec); if (top) content.appendChild(top); content.appendChild(sinRec()); return; }
  const id = docId(c), pc = rec.pc || [];
  content.appendChild(panelViabilidad(() => {
    const g = Object.assign({}, fichaDe(id)), r = (recDe(c) || rec).pc || [];
    g.pc = r.map(x => x.slice(0, 3));
    g._filas = r.map(x => ({ cat: String(x[0] || '').trim() || 'Otros', pts: Number(x[2]) || 0, plan: false }));
    if (!g.poder && rec.poder) g.poder = rec.poder;
    return g;
  }).el);
  const paq = PAQUETES[rec.nivel];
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
  else if (S.owner === true) viewPuntos(content, c);
}

export { guardaRec, generar as generarRecursos, openGenerar as openGenerarRecursos, ponFilas, PESTANAS as PESTANAS_RECURSOS, viewRecursos };
