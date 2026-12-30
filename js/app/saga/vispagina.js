/* El vis de la alianza de la saga (#vis), con su propia página, como la biblioteca (#libros), en pestañas:
   - Reserva (#vis): los peones por Arte (la reserva del archivo, si la saga lo tiene, más los movimientos de la web), cuánto vis hay en
     la saga y los botones para apuntar movimientos y añadir fuentes.
   - Fuentes (#vis--fuentes): las fuentes de vis de la ficha de la alianza (saga/estado → ficha.fin.visf). Las añade cualquiera de la saga
     (anadeFuentesVis, alianza.js); cambiarlas, quitarlas y dejarlas automáticas es del máster.
   - Movimientos (#vis--movimientos): todos los de vis/{id} (y los del libro del archivo), con sus filtros, y «Repartir la vis» entre los magos (repartovis.js), del máster.
   - Hechizos permanentes (#vis--permanentes): el Aegis y los demás, con lo que gastan al año.
   - Balance (#vis--balance): los gráficos (graficasalianza.js).
   La ficha de la alianza («Sobrenatural») enlaza aquí. */
import { ARTS, artOf, h, R, scrollHint } from '../base.js';
import { page } from '../views.js';
import { S, SEASONS } from './state.js';
import { falta, field, inp, openModal, sagaChanged, sagaCrumbs, sel, statusNote, toast } from './core.js';
import { puede, SIN_PERMISO, canWrite, curSeason, numv, reservaVis, VIS_PRODS, visAnual, visNivel, visNivelTxt, VIS_PROD } from './rules.js';
import { openVisEditor, openVisPlata } from './seasons.js';
import { VIS_AVISO, VIS_NOM, visContaminada } from './auras.js';
import { visPermanentes } from './aegis.js';
import { editFinanzas, fuentesVis, openVisLibro, reservaPorArte } from './alianzahojas.js';
import { anadeFuentesVis, cargar, datos, fichaPropia } from './alianza.js';
import { permanentesNodos } from './fichaalianza.js';
import { nodosVis } from './graficasalianza.js';

const TABS = [['reserva', 'Reserva'], ['fuentes', 'Fuentes de vis'], ['movimientos', 'Movimientos'], ['permanentes', 'Hechizos permanentes'], ['balance', 'Balance']];
const peones = n => n + (n === 1 ? ' peón' : ' peones');
const boton = (t, fn, cls, title) => h('button', { type: 'button', class: cls || 'btn ghost', title: title || null, onclick: fn }, t);

function viewVisAlianza(tab) {
  const cur = TABS.some(t => t[0] === tab) ? tab : 'reserva', curT = TABS.find(t => t[0] === cur)[1];
  // (the sheet made from the archive's needs the book's data: it is drawn again when they come)
  if (!datos()) cargar().catch(() => null);
  const { f, vt, guarda } = fichaPropia(), V = reservaVis(), nom = 'Vis de la alianza';
  page.innerHTML = '';
  page.appendChild(sagaCrumbs([['Alianza Principal', null], ['Vis', cur === 'reserva' ? null : '#vis']].concat(cur === 'reserva' ? [] : [[curT, null]])));
  page.appendChild(h('h1', { class: 'doc-title', text: nom }));
  document.title = (cur === 'reserva' ? nom : curT + ' · ' + nom) + ' — Europa Mítica';
  const n = { reserva: V.total, fuentes: f.fin.visf.length };
  const tabs = h('div', { class: 'tabs', role: 'navigation', 'aria-label': 'Pestañas del vis' }, TABS.map(([k, t]) => h('a', { class: 'tab', href: k === 'reserva' ? '#vis' : '#vis--' + k,
    'aria-current': k === cur ? 'page' : null, text: t + (n[k] ? ' · ' + n[k] : '') })));
  page.appendChild(h('div', { class: 'tabs-wrap' }, tabs));
  scrollHint(tabs, tabs.querySelector('[aria-current="page"]'));
  const content = h('div', { class: 'content', style: 'margin-top:18px' });
  const note = statusNote(); if (note) content.appendChild(note);
  if (cur === 'reserva') reserva(content, f, V);
  else if (cur === 'fuentes') fuentes(content, f, vt, guarda);
  else if (cur === 'movimientos') movimientos(content, V);
  else if (cur === 'permanentes') permanentes(content, f);
  else content.appendChild(h('div', { class: 'cov-graf' }, nodosVis(f, true)));
  page.appendChild(content);
}

// a source of the book comes without its productivity: the moderate one, until the master changes it (a player could not, and it would give no vis)
const delLibro = filas => anadeFuentesVis(filas.map(x => Object.assign({}, x, { prod: x.prod || 'moderada' })));
const acciones = (content, L) => { const l = L.filter(Boolean); if (l.length) content.appendChild(h('div', { class: 'actions' }, l)); };
const botonFuente = () => boton('Añadir una fuente de vis', () => openFuenteVis(), 'btn');
function reserva(content, f, V) {
  const perm = visPermanentes(f), anual = f.fin.visf.reduce((t, x) => t + visAnual(x, f.fin), 0), [ca, ce] = curSeason();
  content.appendChild(R.stats({ items: [{ l: 'Vis en reserva', v: String(V.total), s: 'peones' }, { l: 'Técnicas', v: String(V.tec) }, { l: 'Formas', v: String(V.forma) },
    { l: 'Fuentes de vis', v: String(anual), s: 'peones al año' }].concat(perm ? [{ l: 'Hechizos permanentes', v: String(perm), s: 'peones al año (el Aegis y los demás)' }] : []) }));
  content.appendChild(h('p', { class: 'fh' }, [h('b', { text: 'Vis de la saga: ' + visNivelTxt(f.fin).toLowerCase() + '. ' }),
    S.owner === true ? h('a', { href: '#opciones--contabilidad', text: 'Se cambia en «Opciones»' }) : document.createTextNode('La elige el máster.'),
    document.createTextNode(V.archivo ? ' La reserva suma la del archivo («' + V.archivo.doc.title + '») y los movimientos apuntados en la web.' : '')]));
  const con = visContaminada();
  Object.keys(con).forEach(k => content.appendChild(h('p', { class: 'note vis-con' }, [h('b', { text: 'Vis ' + VIS_NOM[k] + ' en la reserva: ' + peones(con[k]) + '. ' }), VIS_AVISO[k]])));
  acciones(content, [puede('fuentes') && botonFuente(), puede('vis') && boton('Añadir movimiento de vis', () => openVisEditor(null, ca, ce)), puede('vis') && puede('tesoreria') && boton('Vender o comprar vis por plata', () => openVisPlata(ca, ce))]);
  content.appendChild(h('h2', { class: 'sheet-h', text: 'Reserva por Arte' }));
  content.appendChild(reservaPorArte(V.arte, { simbolo: true }));
}
function fuentes(content, f, vt, guarda) {
  acciones(content, [puede('fuentes') && botonFuente(), puede('ficha') && f.fin.visf.length && boton('Editar las fuentes de vis', () => editFinanzas(f, guarda, vt, 'visf'))]);
  fuentesVis(content, f, puede('ficha') ? guarda : null, puede('fuentes') ? delLibro : null);
}
function movimientos(content, V) {
  const A = V.archivo, [ca, ce] = curSeason();
  acciones(content, [puede('vis') && boton('Añadir movimiento de vis', () => openVisEditor(null, ca, ce), 'btn'), S.owner === true && boton('Repartir la vis', () => import('./repartovis.js').then(m => m.openRepartoVis())), puede('vis') && puede('tesoreria') && boton('Vender o comprar vis por plata', () => openVisPlata(ca, ce))]);
  // the archive's ledger, which the web's movements follow, or only the web's
  content.appendChild(R.visledger(A && A.ledger ? Object.assign({}, A.ledger, { live: true }) : { id: 'vis-alianza', live: true, rows: [] }));
  if (A) content.appendChild(h('p', { class: 'fh' }, ['La hoja del archivo: ', h('a', { href: '#' + A.doc.id + '--' + A.sheet.id, text: A.doc.title + ' · ' + A.sheet.title }), '.']));
}
function permanentes(content, f) {
  const L = permanentesNodos(f, { propia: true, can: puede('ficha'), abre: p => import('./creadoralianza.js').then(m => m.abrirCreador({ id: 'propia', _paso: p })) });
  L.forEach(x => content.appendChild(x));
  // (the ledger only has what is written in it, so nothing is counted twice)
  content.appendChild(L.length ? h('p', { class: 'fh', text: 'No se restan solos de la reserva: apunta cada año el movimiento cuando se lancen.' })
    : h('p', { class: 'note', text: 'Sin hechizos permanentes. El Aegis de la Alianza y los demás se ponen en el editor de la alianza, en «Sobrenatural».' }));
}

/* a new source of vis, by the master or any player: saved at the end of the covenant's list (the movements of the seasons know each
   source by its place in it). It costs no Build Points: those are chosen in the covenant's editor */
function openFuenteVis() {
  if (!puede('fuentes')) { toast(SIN_PERMISO); return; }
  const x = { n: '', arte: '', prod: 'moderada', peones: '', est: '3' };
  const nIn = inp('', v => { x.n = v; }, { placeholder: 'El roble del claro, la fuente helada…', maxlength: '80' });
  const aS = sel([['', '—']].concat(ARTS), '', v => { x.arte = v; }), niv = VIS_PROD[visNivel(fichaPropia().f.fin)];
  const pS = sel([['', '—']].concat(VIS_PRODS.map(([k, t]) => [k, t + ' (' + niv[k] + ' al año)'])), x.prod, v => { x.prod = v; });
  const pIn = inp('', v => { x.peones = v; }, { type: 'number', min: '1', inputmode: 'numeric', placeholder: 'los de la productividad' });
  const eS = sel(SEASONS.map((s, i) => [String(i + 1), s]).concat([['0', 'Cada estación']]), x.est, v => { x.est = v; });
  const ok = h('button', { type: 'button', class: 'btn' }, 'Añadir a la alianza');
  const close = openModal('Añadir una fuente de vis', [field('Nombre', nIn, 'Dónde está o de dónde sale.', 'req'),
    h('div', { class: 'fld-row' }, [field('Arte', aS, null, 'req'), field('Se recoge en', eS)]),
    h('div', { class: 'fld-row' }, [field('Productividad', pS), field('Peones al año', pIn, 'Solo si no son los de su productividad.')]),
    h('p', { class: 'fh', text: 'Al pasar a la estación en que se recoge, la web propone el movimiento de vis. No gasta Puntos de Construcción.' }),
    h('div', { class: 'actions' }, boton('Elegir una de «Alianzas»', () => { close(); openVisLibro(fichaPropia().f.fin.visf, delLibro); }))],
  [ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  ok.addEventListener('click', async () => {
    const p = Math.round(numv(x.peones)), escrito = String(x.peones).trim() !== '';
    if (!String(x.n).trim()) { falta(nIn, 'Escribe cómo se llama la fuente.'); return; }
    if (!artOf(x.arte)) { falta(aS, 'Elige el Arte del vis.'); return; }
    if (escrito && !(p > 0)) { falta(pIn, 'Indica cuántos peones da al año.'); return; }
    if (!escrito && !x.prod) { falta(pS, 'Elige su productividad o escribe sus peones al año.'); return; }
    ok.disabled = true;
    const hecho = await anadeFuentesVis([{ n: String(x.n).trim(), arte: artOf(x.arte), peones: escrito ? String(p) : '', prod: x.prod, est: x.est }]);
    ok.disabled = false;
    if (hecho) { close(); sagaChanged(); }
  });
}

export { openFuenteVis, viewVisAlianza };
