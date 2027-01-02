/* El editor de personajes: por pestañas (pestanas.js; al crear, por pasos), con los puntos siempre arriba, cada aviso en su pestaña con el
   botón que lo arregla, y las Virtudes, los Defectos y los hechizos plegados en una línea que se abre al pulsarla. */
import { imgVd } from '../imagenvd.js';
import { ABBR, ARTS, ARTS_F, ARTS_T, artOf, artVar, avisaEmbed, cancelaEmbed, fmt, h, load, norm, scrollHint, store } from '../base.js';
import { page } from '../views.js';
import { conAvances } from '../saga/avances.js';
import { gruposMisterio, misteriosDe } from '../saga/rdomisterio.js';
import { ABIL_CATS, ABIL_STD, CASAS, CAT_OF, CHARS, claveOficio, filaHab, S, TIPOS, tkey, usoOficio } from '../saga/state.js';
import { CHAR_DESC, TAM_DESC } from '../saga/state.js';
import { retratoPj } from '../saga/imagenes.js';
import { allSeen, cell, confirmButton, datalist, dbWrite, falta, field, inp, localPut, monogram, pasos, sagaCrumbs, sel, shrinkImage, stamp, statusNote, toast } from '../saga/core.js';
import { borrarPj } from '../saga/pjfile.js';
import { ESPECIALES } from '../saga/magiaregla.js';
import { abCost, abLvl, maeIni, acelerada, costeHab, nivelHab, afHab, afXp, artCost, artLvl, calc, canWrite, catHab, clone, curSeason, entriesOf, esMio, fichaCerrada, guessCat, seccionPj, isRitual, manaHab, multNum, multPx, multTxt, newId, numv, puede, sgn, TXT_RESERVA } from '../saga/rules.js';
import { tieneDon, esHermetica, rasgosDeDefectos, LISTAS_DETALLE, detalleOptsHtml, spellCap, pideNota, sobGranted, vdBloqueo, abilityCap, accessOf, ageOf, catOf, CLASE, CLASE_TXT, casaVariantes, creationCheck, DRAFT_KEY, ensureGift, ensureHouse, FX_OBJ, G_HOW, G_RESTR, G_TXT, GENERO, grpOf, isMagic, objOptionsHtml, PRESETS, SLOT_TXT, vdEvolve, vdGen, valorOf, vdEffects, vdEffTxt, REINO_POW, vdReinoFijo, vdSobHab, vdEntry, vdFind, vdFx, vdGrantOf, vdGrantSync, vdIndex, vdLabel, vdNest, vdNormalize, vdNota, vdOptionsHtml, vdRef, vdSlots, vdTarget } from './rules.js';
import { hechCat, spellCat, spellDiseno } from '../info.js';
import { openVdTab } from './vdtab.js';
import { formasDeVirtudes } from '../saga/cambiaformas.js';
import { efectosDe } from '../saga/virtudesjuego.js';
import { openSpellTab } from './sptab.js';
import { openGenerador } from '../generador.js';
import { openPlantillas, tomaPlantilla } from '../saga/plantillas.js';
import { grupoDe, openNuevo, tomaEleccion } from '../saga/nuevo.js';
import { autoGuardado } from '../saga/autoguardado.js';
import { lista } from '../saga/filtros.js';
import { dejaEn, montaPestanas } from './pestanas.js';
import { desplegables } from '../saga/desplegable.js';
import { eligeTamano } from '../saga/tamanos.js';
import { iconoCat, iconoHab } from '../saga/iconos.js';
import { alEmbebida, alianzaDe, alianzas, ESTATUS, nombrePrincipal, nombresLugares, selAlianza, sitioDe } from '../saga/pnjlugar.js';
import { catDe, claveRol, DIBUJO, enAlianza, ES_GROG, guardaRoles, opciones, rolSugerido, rolTxt } from '../saga/asignaroles.js';
import { feDe } from '../saga/fe.js';

/* ---------- editor */
let EDITOR = null; // {d, isNew} of the form on screen
function blankPj(tipo) {
  const car = {}; CHARS.forEach(n => { car[n] = 0; });
  const artes = {}; ARTS.forEach(a => { artes[a] = 0; });
  const [ca] = curSeason();
  const d = { nombre: '', sub: '', tipo: tipo || 'Magus', casa: '', jugador: '', nacimiento: ca - 25, activo: true, concepto: '', car: car, virtudes: [], defectos: [], hab: [], artes: artes,
    informidad: 0, confianza: 1, hechizos: [], notas: '', personalidad: [{ n: '', v: 0 }, { n: '', v: 0 }, { n: '', v: 0 }],
    creacion: { lengua: '', tierra: '', infancia: '', edadAprendizaje: 10, infAplicada: [], nativaAuto: false } };
  ensureGift(d);
  return d;
}
function loadDraft() {
  try { const o = JSON.parse(load(DRAFT_KEY) || 'null'); return o && typeof o === 'object' && !Array.isArray(o) && o.car ? o : null; } catch (e) { return null; }
}
function draftHasContent(d) {
  return !!(String(d.nombre || '').trim() || (d.hab || []).length || (d.defectos || []).some(x => String(x.n || '').trim()) || (d.virtudes || []).some(x => String(x.n || '').trim() && vdFx(x, 'virtud') !== 'don') || (d.hechizos || []).length || String(d.concepto || '').trim());
}
// a noble virtue or flaw (Noble Menor, Noble Hacendado, Gran Noble, Caballero, Bastardo, in any gender): it has a noble house
const NOBLE_RE = /^(noble-menor|noble-hacendad|gran-noble|caballer|bastard)/;
const esNoble = d => (d.virtudes || []).concat(d.defectos || []).some(x => NOBLE_RE.test(tkey(x.n || '')));
const cleanVd = l => (l || []).filter(x => x && String(x.n || '').trim()).map(x => { const o = Object.assign({}, x); delete o._otra; o.n = String(o.n).trim(); if (!String(o.obj || '').trim()) delete o.obj; if (!String(o.obj2 || '').trim()) delete o.obj2; if (!(o.sinOtorgar || []).length) delete o.sinOtorgar; if (!String(o.detalle || '').trim()) delete o.detalle; else o.detalle = String(o.detalle).trim(); if (!o.por) { delete o.por; delete o.og; } return o; });
/* opts.pnj: a new non-player character, from the PNJ section (it starts blank, saved as pnj and unpublished). A new one comes from the
   window of «Nuevo personaje» / «Nuevo PNJ» (saga/nuevo.js) with its type; reached without it (a link), that window opens first */
function viewEditor(id, override, opts) {
  const orig = id ? S.pj[id] : null;
  const esPnj = orig ? !!orig.pnj : !!(opts && opts.pnj), seccion = esPnj ? ['PNJ', '#pnj'] : seccionPj(orig), nuevoTxt = esPnj ? 'Nuevo PNJ' : 'Nuevo personaje';
  page.innerHTML = '';
  page.appendChild(sagaCrumbs(orig ? [seccion, [orig.nombre, '#pj--' + id], ['Editar', null]] : [seccion, [nuevoTxt, null]]));
  if (id && !orig) { page.appendChild(h('h1', { class: 'doc-title', text: S.status === 'ready' || allSeen() ? 'Personaje no encontrado' : 'Cargando…' })); const n = statusNote(); if (n) page.appendChild(n); return; }
  if (!canWrite()) { page.appendChild(h('h1', { class: 'doc-title', text: orig ? orig.nombre : nuevoTxt })); page.appendChild(statusNote() || h('p', { class: 'note', text: 'No tienes permiso para guardar cambios.' })); return; }
  // a player does not change a character that is not theirs, nor the base sheet once it is closed (the character is finished: what changes
  // comes from the seasons); the master always can, and reopens it from the sheet («Reabrir la ficha»)
  if (orig && !S.owner && (!esMio(id) || fichaCerrada(orig))) {
    page.appendChild(h('h1', { class: 'doc-title', text: orig.nombre }));
    page.appendChild(h('p', { class: 'note', text: !esMio(id) ? 'Solo cambias tus personajes: este es de otra persona.' : 'La ficha está cerrada: el personaje está terminado y lo que cambia le llega desde Estaciones (actividad de cada estación). Si hace falta cambiar algo de la ficha base, pídeselo al máster: puede reabrirla.' }));
    page.appendChild(h('p', null, h('a', { class: 'btn', href: '#pj--' + id, text: 'Volver a la ficha' })));
    return;
  }
  let restored = false;
  const elec = !orig && !override ? tomaEleccion(esPnj) : null;
  let d = override ? clone(override) : (!orig ? tomaPlantilla() : null);
  const dePlantilla = !!d && !override;
  // the one left half done comes back, unless another kind was chosen (a grog, when the draft is a magus)
  if (!d && !orig && !esPnj) { d = loadDraft(); restored = !!(d && draftHasContent(d)) && !(elec && grupoDe(d.tipo) !== elec.papel); if (!restored) d = null; }
  if (!d) d = orig ? clone(orig) : blankPj(elec && elec.tipo);
  if (esPnj) d.pnj = true;
  // a new one starts in the covenant of the frame that asked for it (&al=) or in the saga's own ('' = none); a draft keeps its own, and
  // a PNJ waits to know whether a game asked for it (below)
  const alMarco = orig ? null : alEmbebida();
  if (alMarco != null) d.lugar = alMarco;
  else if (!orig && !esPnj && (d.lugar === undefined || dePlantilla)) d.lugar = nombrePrincipal();
  ['virtudes', 'defectos', 'hab', 'hechizos', 'personalidad'].forEach(k => { d[k] = Array.isArray(d[k]) ? d[k].filter(x => x && typeof x === 'object') : []; });
  d.virtudes = d.virtudes.map(vdNormalize);
  // El Don is always free, and its row is locked for magi: one saved without a value gets it here
  d.virtudes.forEach(x => { if (!x.valor && vdFx(x, 'virtud') === 'don') x.valor = 'Gratuita'; });
  // one row per ability (older forms allowed the same name twice): their px add up
  d.hab = d.hab.filter(x => x && typeof x === 'object').reduce((acc, x) => {
    const o = acc.find(y => String(x.n || '').trim() && tkey(y.n) === tkey(x.n));
    if (o) { o.base = numv(o.base) + numv(x.base); if (numv(x.aj)) o.aj = numv(o.aj) + numv(x.aj); if (!o.esp && x.esp) o.esp = x.esp; } else acc.push(x);
    return acc;
  }, []);
  d.car = d.car || {}; d.artes = d.artes || {};
  // Personality Flaws: when one is chosen it comes out by itself as a Personality Trait (+1 Minor, +3 Major; the player can change it); persBase: the ones already there
  // when the form opened, or whose trait the player took over or removed (they are not made again)
  const persBase = new Set(rasgosDeDefectos(d.defectos, d.genero).map(w => w.k));
  let persSyncFn = null, persOfertas = new Map();
  const vdFilas = new Map();   // each Flaw → its row, to put the question under it
  const persSuelta = t => { if (t.auto === 'vd') { persBase.add(t.vd); delete t.auto; delete t.vd; } };
  d.creacion = Object.assign({ lengua: '', tierra: '', infancia: '', edadAprendizaje: 10, infAplicada: [], nativaAuto: false }, d.creacion || {});
  if (!Array.isArray(d.creacion.infAplicada)) d.creacion.infAplicada = [];
  const entries = id ? entriesOf(id) : [];
  const conEst = entries.length > 0, showRules = !orig || !conEst;
  // (without what was added or taken by hand, which this form changes)
  const now = calc(Object.assign({}, d, { artesAj: null, hab: d.hab.map(x => Object.assign({}, x, { aj: 0 })) }), entries);
  now.hab.filter(x => x.implicit).forEach(x => d.hab.push({ n: x.n, cat: x.cat, esp: '', base: 0 }));
  // what the seasons added on top of the starting px (fixed while the form is open)
  const artExtra = {};
  ARTS.forEach(a => { artExtra[a] = now.arts[a] - afXp(numv(d.artes[a]), now.fx.af.art.has(a)); });
  // (the seasons alone: the Mastery of each spell and the Informidad they gave)
  const deEst = calc({ hechizos: [], hab: [], virtudes: [], defectos: [] }, entries);
  let impFld = null;
  const conImpronta = () => /^(Magus|Maga|Aprendiz)$/.test(d.tipo || '') || !!String(d.impronta || '').trim();
  EDITOR = { d: d, isNew: !orig };
  const [ca] = curSeason();
  page.appendChild(h('h1', { class: 'doc-title', text: orig ? 'Editar ' + orig.nombre : nuevoTxt }));
  if (!entries.length) page.appendChild(h('p', { class: 'doc-blurb', text: 'Rellena la ficha con las reglas de creación de Ars Magica: la página va comprobando los puntos mientras escribes. Lo que se gane después se reparte en cada estación.' }));
  if (restored) page.appendChild(h('p', { class: 'note draft-note' }, ['Se ha recuperado el personaje que dejaste a medias. ',
    h('button', { type: 'button', class: 'lnk', onclick: () => { store(DRAFT_KEY, null); viewEditor(null, blankPj()); } }, 'Empezar de cero')]));
  // a new one can start from one of the book's characters (saga/plantillas.js); what is written already gives way to it
  // only those of its kind: the group of the type chosen (or changed afterwards in Tipo)
  if (!orig) page.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => openPlantillas({ destino: esPnj ? '#pnj-nuevo' : '#pj-nuevo', sustituye: draftHasContent(EDITOR.d), grupo: grupoDe(EDITOR.d.tipo) }) }, 'Empezar desde una plantilla'),
    h('span', { class: 'fh', text: 'Las del libro básico y las de la saga del mismo tipo: grogs, compañeros o un magus de cada Casa.' })]));
  // reached by a link, without choosing what to create: the window of the two buttons opens over the page («Cancelar» goes back)
  if (!orig && !override && !elec && !dePlantilla && !restored) queueMicrotask(() => openNuevo({ pnj: esPnj, alCancelar: () => (history.length > 1 ? history.back() : (location.hash = seccion[1])) }));
  const f = desplegables(h('form', { class: 'pj-form fx', id: 'pj-form', novalidate: true }));   // (every drop-down in it, with its pictures: data-dd says of what)
  f.addEventListener('submit', ev => ev.preventDefault());
  // a PNJ asked for from a game goes into it when it is saved (saga/partidas.js)
  if (!orig && esPnj) import('../saga/partidas.js').then(m => {
    const par = m.partidaDelPnj();
    if (!f.isConnected) return;
    if (!par) {
      if (d.lugar !== undefined) return;
      d.lugar = nombrePrincipal();
      const li = f.querySelector('#pj-lugar'); if (li) li.value = d.lugar;
      alAntes = d.lugar; pintaRol();
      return;
    }
    // the sheet of a PNJ the game already had by its name: that name goes in (also over a template's empty one)
    const suNombre = m.nombreDelPnj();
    if (suNombre && !String(d.nombre || '').trim()) { d.nombre = suNombre; const ni = f.querySelector('#pj-nombre'); if (ni) ni.value = suNombre; }
    const nota = h('p', { class: 'note' }, [(suNombre ? 'Es la ficha de «' + suNombre + '»: al guardarla, queda unida a él' : 'Al guardarlo, entra') + ' en la partida «' + (S.par[par].n || 'Sin título') + '». ',
      h('button', { type: 'button', class: 'lnk', onclick: () => { m.olvidaPnjPartida(); nota.remove(); } }, 'No añadirlo a la partida')]);
    f.before(nota);
  });
  const meta = {};
  // the rules of a section, folded: they are there for whoever needs them
  const regla = t => h('details', { class: 'regla' }, [h('summary', { text: 'Ver la regla' }), h('p', { class: 'fh', text: t })]);
  const sec = (t, kids, key) => { const m = key ? h('span', { class: 'sec-meta', id: 'sm-' + key }) : null; if (m) meta[key] = m; return h('section', { class: 'fs', id: key ? 'fs-' + key : null }, [h('h3', null, [document.createTextNode(t), m])].concat(kids)); };
  // datos
  const casaDl = datalist('dl-casas', CASAS);
  let artSec = null, eaField = null, anioField = null, syncAnio = () => {}, syncCasa = () => {};
  const ageNote = h('span', { class: 'fh' });
  const drawAge = () => { const a = ageOf(d); ageNote.textContent = a != null ? a + ' años en ' + ca : ''; };
  drawAge();
  // the House's variant (branch, lineage, school or tradition): it decides the free virtue
  const linSel = h('select', { id: 'pj-linaje', 'data-dd': 'variante' });
  const linFld = field('Variante de la casa', linSel, 'Rama, linaje, escuela o tradición: cada una da su virtud gratuita.', 'w2');
  const drawLin = () => {
    const vars = casaVariantes(d);
    linFld.hidden = vars.length < 2;
    linSel.innerHTML = '';
    // Jerbiton picks a virtue, not a branch: grouped by what it is about (study, the arts, mundane interaction)
    const jerb = vars.some(v => v.g);
    const fl = linFld.querySelector('.fl'), fh = linFld.querySelector('.fh');
    if (fl) fl.textContent = jerb ? 'Virtud de la casa' : 'Variante de la casa';
    if (fh) fh.textContent = jerb ? 'Una virtud menor gratuita de estudio, de las artes o de la interacción mundana (por las etiquetas del compendio).' : 'Rama, linaje, escuela o tradición: cada una da su virtud gratuita.';
    linSel.appendChild(h('option', { value: '' }, jerb ? '— Elige la virtud —' : '— Elige la variante —'));
    const opt = v => h('option', { value: v.k }, (v.n ? v.n + ': ' : '') + v.txt);
    if (jerb) [...new Set(vars.map(v => v.g))].forEach(g => linSel.appendChild(h('optgroup', { label: g }, vars.filter(v => v.g === g).map(opt))));
    else vars.forEach(v => linSel.appendChild(opt(v)));
    linSel.value = vars.some(v => v.k === d.linaje) ? d.linaje : '';
    linSel.classList.toggle('need', !linSel.value);
  };
  linSel.addEventListener('change', () => { d.linaje = linSel.value; ensureHouse(d); drawLin(); drawVd(); drawHab(); });
  drawLin();
  // the House: a magus's or an apprentice's Hermetic House; a companion or a grog has none, unless a noble virtue or flaw
  // (Noble Menor, Noble Hacendado, Gran Noble, Caballero, Bastardo): then it is the noble house he belongs to
  const casaIn = inp(d.casa, v => { d.casa = v; const ch = ensureHouse(d); drawLin(); if (ch) { drawVd(); drawHab(); } }, { list: casaDl, autocomplete: 'off', id: 'pj-casa', 'data-dd': 'casa' });
  const casaFld = field('Casa', casaIn, 'Un mago recibe gratis la virtud de su casa.');
  syncCasa = () => {
    const herm = ['Magus', 'Aprendiz'].includes(d.tipo), noble = !herm && esNoble(d);
    casaFld.hidden = !herm && !noble;
    const fl = casaFld.querySelector('.fl'), fh = casaFld.querySelector('.fh');
    if (fl) fl.textContent = herm ? 'Casa' : 'Casa nobiliaria';
    if (fh) fh.textContent = herm ? 'Un mago recibe gratis la virtud de su casa.' : 'Su linaje o casa noble, por su virtud o defecto de nobleza.';
    if (herm) casaIn.setAttribute('list', 'dl-casas'); else { casaIn.removeAttribute('list'); delete casaIn.dataset.lista; }
    casaIn.placeholder = herm ? '' : 'Los Abarca, la casa de Urgel…';
  };
  syncCasa();
  // where the PNJ goes by itself (its covenant's «Habitantes»), and its standing there
  const sitioAuto = esPnj ? { n: sitioDe(id, { tipo: d.tipo, pnj: true }).n, est: sitioDe(id, { tipo: d.tipo, lugar: d.lugar, pnj: true }).est } : null;
  // «Alianzas», pág. 58: a grog of the covenant that any player may take (Personajes de Reserva, ArM5 pág. 320)
  const resFld = field('De reserva', h('span', { class: 'chk' }, [h('input', { type: 'checkbox', id: 'pj-reserva', checked: d.reserva ? true : null, onchange: ev => { if (ev.target.checked) d.reserva = true; else delete d.reserva; } }), h('span', { text: 'Grog de reserva: lo puede llevar cualquier jugador' })]), 'Personajes de Reserva (ArM5, pág. 320; «Alianzas», pág. 58). «Jugador» queda como quien suele llevarlo.');
  resFld.title = TXT_RESERVA;
  resFld.hidden = d.tipo !== 'Grog';
  // «Alianza»: which covenant a PJ belongs to, or the place or covenant of a PNJ. Of one that exists nothing is written until it is
  // changed; changing it takes it out of the «Habitantes» of the one it leaves (asignaroles.js)
  let alAntes = esPnj || !orig ? d.lugar || '' : (alianzaDe(id, d) || {}).n || '';
  const dejaAlianza = async v => !orig || (await import('../saga/asignaroles.js')).cambiaDeAlianza(id, v);
  let campoAl = null;
  if (!esPnj) {
    const s = selAlianza(alAntes, async v => {
      if (await dejaAlianza(v)) d.lugar = alAntes = v; else s.value = alAntes;
      pintaRol();
    }, Object.assign({ id: 'pj-alianza' }, alMarco != null ? { disabled: true } : {}));
    campoAl = field('Alianza', s);
  } else {
    const inpAl = inp(d.lugar || '', v => { const t = String(v).trim(); if (t) d.lugar = t; else delete d.lugar; }, { id: 'pj-lugar', 'data-dd': 'lugar', list: datalist('dl-lugares', nombresLugares()), autocomplete: 'off', placeholder: sitioAuto.n || 'Arazas, Zaragoza…', readonly: alMarco != null ? true : null });
    inpAl.addEventListener('change', async () => {
      const t = inpAl.value.trim(), otra = alianzas().some(a => tkey(a.n) === tkey(t)) && tkey(t) !== tkey(alAntes);
      if (!otra || await dejaAlianza(t)) { alAntes = t; pintaRol(); return; }
      inpAl.value = alAntes;
      if (alAntes) d.lugar = alAntes; else delete d.lugar;
    });
    campoAl = field('Lugar o alianza', inpAl, sitioAuto.n ? 'Vacío, sale en ' + sitioAuto.n + ', que lo tiene en su hoja de Habitantes.' : 'El índice y la página de PNJ los agrupan por lugar o alianza.');
  }
  // a PNJ belongs to a place or covenant, with a standing there: the side panel and the PNJ page group them by both (pnjlugar.js)
  const estSel = esPnj ? sel([['', 'Automático (' + ESTATUS.find(x => x[0] === sitioAuto.est)[1] + ')']].concat(ESTATUS), d.estatus || '', v => { if (v) d.estatus = v; else delete d.estatus; }, { 'data-dd': 'estatus' }) : null;
  const pintaEstatus = () => { if (estSel) estSel.options[0].textContent = 'Automático (' + ESTATUS.find(x => x[0] === sitioDe(id, { tipo: d.tipo, lugar: d.lugar, pnj: true }).est)[1] + ')'; };
  /* «Rol en la alianza»: the character's line in the «Habitantes» of the covenant of the field above, for who may change that covenant. Of one
     that exists it is written as it is chosen; of a new one, once it is created (it is never part of its sheet nor of the draft) */
  let rolNuevo = '', cola = Promise.resolve();
  const rolSel = h('select', { id: 'pj-rol', 'data-dd': 'rol-al' });
  const rolAyuda = h('span', { class: 'fh', text: 'Su nombre se verá en Habitantes.' });
  const rolFld = field('Rol en la alianza', rolSel);
  rolFld.appendChild(rolAyuda);
  const alDelRol = () => {
    if (alEmbebida() != null) return null;   // (the window outside the frame adds it)
    // (a PNJ with the field empty is where the covenant that has it in «Habitantes» is)
    const a = alAntes ? alianzas().find(x => tkey(x.n) === tkey(alAntes)) : orig && esPnj ? alianzaDe(id, { pnj: true }) : null;
    return a && puede(a.id ? 'alianzas' : 'ficha') ? a : null;
  };
  // (an unpublished PNJ: the players read the sheet of inhabitants)
  const pintaAyuda = () => { rolAyuda.hidden = !(esPnj && rolSel.value && (!orig || (S.pj[id] || orig).publicado === false)); };
  // with «Sin asignar», the role suggested says so in the list (never chosen by itself)
  let pcEsp = null;
  const pintaSugerido = () => {
    const s = rolSel.value ? null : rolSugerido(d, pcEsp), v = s ? claveRol(s.g, s.rol) : '';
    [...rolSel.options].forEach(o => { if (v && o.value === v) o.dataset.sub = 'Sugerido'; else delete o.dataset.sub; });
  };
  import('../saga/generapj.js').then(m => { pcEsp = m.pcEspecialista; pintaSugerido(); }).catch(() => null);
  function pintaRol() {
    const a = alDelRol();
    rolFld.hidden = !a;
    if (!a) return;
    const fila = orig ? enAlianza(a, id, S.pj[id] || orig).fila : null, cat = catDe(null, { tipo: d.tipo });
    const ops = opciones(cat, { tipo: d.tipo }).map(([g, rol, t, dib]) => ({ v: claveRol(g, rol), t: t, dib: dib }));
    const g = fila && (fila.g === 'artesanos' ? 'especialistas' : fila.g), actual = fila ? claveRol(g, g === 'companeros' ? fila.rol : '') : '';
    // the one it has, if its type does not offer it (another group of the sheet)
    if (actual && !ops.some(o => o.v === actual)) ops.push({ v: actual, t: rolTxt(fila) + (ES_GROG.has(g) && cat !== 'turba' ? ' (grog)' : ''), dib: DIBUJO[g] });
    if (!ops.some(o => o.v === rolNuevo)) rolNuevo = '';
    rolSel.replaceChildren(h('option', { value: '', disabled: fila ? true : null }, fila ? 'Sin asignar — se quita en Habitantes' : 'Sin asignar'),
      ...ops.map(o => h('option', { value: o.v, 'data-dib': o.dib }, o.t)));
    rolSel.value = orig ? actual : rolNuevo;
    pintaAyuda();
    pintaSugerido();
  }
  const ponRol = (a, pid, v) => { const [g, rol] = v.split(':'); return guardaRoles({ cid: a.id, roles: [[pid, { g: g, rol: rol || '' }]] }); };
  rolSel.addEventListener('change', () => {
    const v = rolSel.value, a = alDelRol();
    if (!orig) { rolNuevo = v; pintaAyuda(); pintaSugerido(); return; }
    if (!a || !v) return;
    // (one after another; drawn again from the sheet: if it was not saved, the field goes back)
    cola = cola.then(() => ponRol(a, id, v)).catch(e => console.error(e)).then(() => { if (f.isConnected) { pintaRol(); pintaEstatus(); } });
  });
  pintaRol();
  f.appendChild(sec('Datos', [h('p', { class: 'fh' }, ['Los campos con ', h('span', { class: 'req-m', text: '*' }), ' son obligatorios.']), h('div', { class: 'fgrid' }, [
    field('Nombre', inp(d.nombre, v => { d.nombre = v; }, { required: true, placeholder: 'Nombre ex Casa', id: 'pj-nombre', autocomplete: 'off' }), null, 'w2 req'),
    field('Epíteto o apodo', inp(d.sub, v => { d.sub = v; }, { placeholder: 'fili de…' })),
    field('Tipo', sel(TIPOS, d.tipo, v => { d.tipo = v; resFld.hidden = v !== 'Grog'; if (impFld) impFld.hidden = !conImpronta(); syncCasa(); ensureGift(d); syncAnio(); drawLin(); drawVd(); drawHab(); pintaRol(); if (artSec) artSec.hidden = !showArts(); if (eaField) eaField.hidden = !isMagic(CLASE[d.tipo]); }, { id: 'pj-tipo', 'data-dd': 'tipo' })),
    // the gender of the names of the virtues and flaws on the sheet: «Compasivo», «Compasiva», «Compasive»
    // (hombre or mujer is asked for every character: the inhabitants of a covenant are counted by it; the names of the virtues and flaws follow it)
    field('Género', sel([['', 'Elige…'], ['m', 'Hombre'], ['f', 'Mujer'], ['n', 'Neutro']], d.genero || '', v => { d.genero = v; drawVd(); const e = document.getElementById('pj-genero'); if (e) e.removeAttribute('aria-invalid'); }, { id: 'pj-genero', 'data-dd': 'genero' }), 'Hombre o mujer. También pone en masculino o femenino los nombres de las virtudes y los defectos (el neutro, en -e).', 'req'),
    casaFld,
    linFld,
    field('Jugador', inp(d.jugador, v => { d.jugador = v; })),
    esPnj ? null : campoAl,
    esPnj ? null : rolFld,
    resFld,
    h('label', { class: 'fld req' }, [h('span', { class: 'fl' }, ['Año de nacimiento', h('abbr', { class: 'req-m', title: 'Obligatorio' }, ' *')]), inp(d.nacimiento, v => { d.nacimiento = parseInt(v, 10) || ''; drawAge(); drawHab(); }, { type: 'number', inputmode: 'numeric', id: 'pj-nac', 'aria-required': 'true' }), ageNote]),
    field('En juego', h('span', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d.activo !== false ? true : null, onchange: ev => { d.activo = ev.target.checked; } }), h('span', { text: 'Activo en la saga' })])),
    esPnj ? campoAl : null,
    esPnj ? rolFld : null,
    esPnj ? field('Estatus', estSel, 'Su grupo dentro de ese lugar. En automático, el de la hoja de Habitantes de su alianza o, si no está en ella, el de su tipo.') : null,
    field('Concepto', h('textarea', { rows: 2, oninput: ev => { d.concepto = ev.target.value; } }, d.concepto || ''), null, 'w3')])], 'datos'));
  // creation rules
  const panel = h('div', { class: 'cc-panel', id: 'cc-panel' });
  if (showRules) {
    const cr = d.creacion;
    const presets = PRESETS();
    const lenIn = inp(cr.lengua, () => {}, { placeholder: 'Aragonés, occitano, vasco…', id: 'cr-lengua' });
    lenIn.addEventListener('change', () => { renameSlot(d, 'lengua', cr.lengua, lenIn.value.trim()); cr.lengua = lenIn.value.trim(); drawHab(); });
    const tieIn = inp(cr.tierra, () => {}, { placeholder: 'Sobrarbe, Ribagorza, Jaca…', id: 'cr-tierra' });
    tieIn.addEventListener('change', () => { renameSlot(d, 'tierra', cr.tierra, tieIn.value.trim()); cr.tierra = tieIn.value.trim(); drawHab(); });
    const preSel = sel([['', '— Ninguno —']].concat(presets.map(p => [p.n, p.n + ' · ' + p.resumen])), cr.infancia, v => { applyPreset(d, v); drawHab(); }, { id: 'cr-infancia', 'data-dd': 'infancia' });
    // one made from a template already has its childhood in its abilities: no childhood package
    if (cr.plantilla) { preSel.disabled = true; preSel.title = 'Hecho desde una plantilla: no lleva paquete de infancia'; }
    eaField = field('Edad al empezar el aprendizaje', inp(cr.edadAprendizaje, v => { cr.edadAprendizaje = parseInt(v, 10) || 10; syncAnio(); refresh(); }, { type: 'number', min: '5', max: '30', inputmode: 'numeric', id: 'cr-ea' }), 'Magos y aprendices; el aprendizaje dura 15 años.');
    eaField.hidden = !isMagic(CLASE[d.tipo]);
    // an apprentice: the year of the apprenticeship he is in; his px are those of the years completed, and his age follows
    const anioIn = pasos(cr.anioAprendizaje || 1, n => {
      cr.anioAprendizaje = n;
      d.nacimiento = ca - ((parseInt(cr.edadAprendizaje, 10) || 10) + cr.anioAprendizaje - 1);
      const nac = document.getElementById('pj-nac'); if (nac) nac.value = String(d.nacimiento);
      drawAge(); drawHab();
    }, { min: 1, max: 15, txt: n => n + '.º año', rotulo: 'Año del aprendizaje', id: 'cr-anio' });
    // with no year written, the one his age says (and the first for a new one)
    syncAnio = () => {
      anioField.hidden = d.tipo !== 'Aprendiz';
      if (d.tipo !== 'Aprendiz') return;
      if (!(parseInt(cr.anioAprendizaje, 10) >= 1)) {
        const a = ageOf(d), ea = parseInt(cr.edadAprendizaje, 10) || 10;
        // a new one starts in the first year (the default age is a magus's); one already made, where his age says
        if (!orig) { cr.anioAprendizaje = 1; d.nacimiento = ca - ea; const nac = document.getElementById('pj-nac'); if (nac) nac.value = String(d.nacimiento); drawAge(); }
        else cr.anioAprendizaje = a != null ? Math.max(1, Math.min(15, a - ea + 1)) : 1;
      }
      anioIn.pon(Math.min(15, cr.anioAprendizaje));
    };
    anioField = field('Año del aprendizaje', anioIn.el, 'En qué año está: le cuentan los px de los años ya cumplidos. Al cambiarlo, cambia su año de nacimiento.');
    syncAnio();
    f.appendChild(sec('Creación', [
      h('div', { class: 'fgrid' }, [field('Lengua materna', lenIn, 'Se empieza con ella a 5; sus 75 px van aparte.'), field('Tierra natal', tieIn, 'Su conocimiento de área.'),
        field('Paquete de infancia', preSel, cr.plantilla ? 'Hecho desde la plantilla «' + cr.plantilla + '»: su infancia ya está en sus Habilidades, así que no lleva paquete de infancia.' : 'Los de tu Excel de creación: reparten la infancia (y la lengua materna).', 'w2'), eaField, anioField]),
      panel], 'cr'));
  }
  // portrait
  const prev = h('div', { class: 'ret-prev' });
  // the framing: drag the picture (or the two sliders) to choose which part of it shows; it is kept in retratoPos {x, y}
  const posDe = () => (d.retratoPos && Number.isFinite(+d.retratoPos.x) ? { x: +d.retratoPos.x, y: +d.retratoPos.y } : { x: 50, y: 20 });
  const rango = (label, k) => { const r = h('input', { type: 'range', min: '0', max: '100', step: '1', 'aria-label': label }); r.addEventListener('input', () => { const p = posDe(); p[k] = Number(r.value); ponPos(p); }); return r; };
  const rx = rango('Encuadre horizontal del retrato', 'x'), ry = rango('Encuadre vertical del retrato', 'y');
  const encuadre = h('div', { class: 'ret-encuadre' }, [h('span', { class: 'fl', text: 'Encuadre' }), h('label', { class: 'fh' }, ['Izquierda – derecha ', rx]), h('label', { class: 'fh' }, ['Arriba – abajo ', ry]),
    h('button', { type: 'button', class: 'lnk', onclick: () => ponPos({ x: 50, y: 50 }) }, 'Centrar'),
    h('span', { class: 'fh', text: 'También puedes arrastrar la foto.' })]);
  function ponPos(p) {
    d.retratoPos = { x: Math.max(0, Math.min(100, Math.round(p.x))), y: Math.max(0, Math.min(100, Math.round(p.y))) };
    const img = prev.querySelector('img:not(.img-mini)');
    if (img) img.style.objectPosition = d.retratoPos.x + '% ' + d.retratoPos.y + '%';
    rx.value = String(d.retratoPos.x); ry.value = String(d.retratoPos.y);
    refresh();
  }
  // dragging moves the picture under the frame: dragging right shows more of its left side
  let arrastre = null;
  prev.addEventListener('pointerdown', ev => { if (!prev.querySelector('img:not(.img-mini)')) return; ev.preventDefault(); arrastre = { x: ev.clientX, y: ev.clientY, p: posDe() }; prev.setPointerCapture(ev.pointerId); });
  prev.addEventListener('pointermove', ev => {
    if (!arrastre) return;
    const r = prev.getBoundingClientRect();
    ponPos({ x: arrastre.p.x - (ev.clientX - arrastre.x) / Math.max(1, r.width) * 100, y: arrastre.p.y - (ev.clientY - arrastre.y) / Math.max(1, r.height) * 100 });
  });
  ['pointerup', 'pointercancel'].forEach(t => prev.addEventListener(t, () => { arrastre = null; }));
  const drawPrev = () => {
    prev.innerHTML = ''; prev.appendChild(retratoPj(d, 'pj-portrait'));   // (without a portrait, the figure of its kind: it cannot be moved)
    const hay = !!prev.querySelector('img:not(.img-mini)');
    prev.classList.toggle('ret-mueve', hay); encuadre.hidden = !hay;
    const p = posDe(); rx.value = String(p.x); ry.value = String(p.y);
  };
  drawPrev();
  const retKids = [prev, encuadre];
  if (S.assets) {
    const fi = h('input', { type: 'file', accept: 'image/*', id: 'pj-retrato' });
    const rm = h('button', { type: 'button', class: 'lnk', hidden: !(d.retrato || d.retratoStatic), onclick: () => { delete d.retrato; delete d.retratoStatic; delete d._retUrl; delete d.retratoPos; rm.hidden = true; drawPrev(); refresh(); } }, 'Quitar retrato');
    fi.addEventListener('change', async () => {
      const file = fi.files && fi.files[0];
      if (!file) return;
      toast('Subiendo el retrato…');
      const small = await shrinkImage(file, 720);
      const up = () => small ? S.assets.upload(small, { type: 'image/jpeg' }) : S.assets.upload(file);
      try {
        let r;
        try { r = await up(); } catch (e) { if (e && e.code === 'store_unavailable') r = await up(); else throw e; }
        d.retrato = { id: r.id }; d._retUrl = r.url; delete d.retratoStatic; delete d.retratoPos; rm.hidden = false; drawPrev(); refresh();
        toast(orig ? 'Retrato cambiado.' : 'Retrato subido. Guarda la ficha para conservarlo.');
      } catch (e) { toast(e && (e.code === 'unsupported_type' || e.code === 'invalid_request') ? 'Ese formato de imagen no se admite; prueba con JPG o PNG.' : 'No se ha podido subir la imagen.'); }
      fi.value = '';
    });
    retKids.push(h('div', { class: 'ret-ctl' }, [field('Subir retrato', fi, 'JPG o PNG; se reduce y se guarda con la página.'), rm]));
  } else retKids.push(h('p', { class: 'fh', text: 'Solo quien puede editar la página sube retratos.' }));
  f.appendChild(sec('Retrato', [h('div', { class: 'ret-row' }, retKids)], 'ret'));
  // characteristics (the value shown is the final one; Característica Notable/Mediocre move it by one and are not paid)
  const carIns = {}, carHints = {};
  const tamHint = h('span', { class: 'fh car-adj' });
  /* Grande, Pequeño, Enano and Sangre de Gigantes (saga/virtudesjuego.js) are not written in these boxes: the sheet adds them (Size, and
     Strength and Stamina up to ±6), so here each box says what it will be */
  const drawCarHints = () => {
    const adj = vdEffects(d).car, ef = efectosDe({ tipo: d.tipo, virtudes: d.virtudes, defectos: d.defectos });   // only the Virtues and Flaws, not the magical effects
    CHARS.forEach(n => {
      const a = adj[n] || 0, v = ef.car[n] || 0, fin = Math.max(-6, Math.min(6, numv(d.car[n]) + v));
      carHints[n].textContent = [a ? (a > 0 ? 'Notable' : 'Mediocre') + ' ' + sgn(a) + ' · cuesta como ' + sgn(numv(d.car[n]) - a) : '',
        v ? (ef.carPor[n] || []).join(', ') + ' ' + sgn(v) + ': en la ficha ' + sgn(fin) : ''].filter(Boolean).join(' · ');
    });
    const t = ef.tam || 0, tf = (numv(d.tam) || 0) + t;
    tamHint.textContent = t ? ef.tamPor.join(', ') + ' ' + sgn(t) + ': en la ficha, Tamaño ' + sgn(tf) + ' (heridas de ' + Math.max(1, 5 + tf) + ' en ' + Math.max(1, 5 + tf) + ' puntos).' : '';
  };
  f.appendChild(sec('Características', [
    showRules ? regla('7 puntos: +1 cuesta 1, +2 cuesta 3 y +3 cuesta 6; −1 da 1 punto, −2 da 3 y −3 da 6. Característica Notable y Mediocre suben o bajan un punto más sin coste.') : null,
    h('p', { class: 'fh', text: TAM_DESC + ' Pasa el ratón (o mantén pulsado) sobre una Característica para ver qué mide.' }),
    h('label', { class: 'fld fld-tam' }, [h('span', { class: 'fl', text: 'Tamaño' }), eligeTamano(d.tam, v => { d.tam = v; drawCarHints(); }), h('span', { class: 'fh', text: 'Normal 0. Se suma al que dan Grande, Pequeño, Enano o Sangre de Gigantes. Las heridas son de 5 + Tamaño.' }), tamHint]),
    h('div', { class: 'fgrid chars-in' }, CHARS.map(n => {
      carIns[n] = inp(d.car[n] != null ? d.car[n] : 0, v => { d.car[n] = parseInt(v, 10) || 0; drawCarHints(); }, { type: 'number', min: '-6', max: '6', inputmode: 'numeric', 'data-car': n });
      carHints[n] = h('span', { class: 'fh car-adj' });
      return h('label', { class: 'fld', title: CHAR_DESC[n] || null }, [h('span', { class: 'fl', text: n }), carIns[n], carHints[n]]);
    }))], 'car'));
  drawCarHints();
  // personality
  const persBox = h('div', { class: 'rowlist' });
  const drawPers = focusLast => {
    persBox.innerHTML = '';
    d.personalidad.forEach((t, i) => {
      const nameIn = inp(t.n, v => { persSuelta(t); t.n = v; }, { 'aria-label': 'Rasgo', placeholder: i === 0 ? 'Valiente, leal, curiosa…' : 'Rasgo' });
      persBox.appendChild(h('div', { class: 'lrow pers' }, [cell('Rasgo', nameIn),
        cell('Valor', pasos(t.v || 0, v => { persSuelta(t); t.v = v; }, { min: -3, max: 6, txt: sgn, rotulo: 'Valor del rasgo' }).el),
        h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar rasgo', onclick: () => { persSuelta(d.personalidad[i]); d.personalidad.splice(i, 1); drawPers(); refresh(); } }, '×')]));
      if (focusLast && i === d.personalidad.length - 1) setTimeout(() => nameIn.focus(), 0);
    });
    if (d.personalidad.length < 6) persBox.appendChild(h('button', { type: 'button', class: 'lnk', onclick: () => { d.personalidad.push({ n: '', v: 0 }); drawPers(true); } }, '+ Añadir rasgo'));
  };
  drawPers();
  function persSync() {
    const want = rasgosDeDefectos(d.defectos, d.genero), ks = new Set(want.map(w => w.k));
    persBase.forEach(k => { if (!ks.has(k)) persBase.delete(k); });
    let cambio = false;
    // the traits made for a flaw that is gone (and that the player has not touched) go with it
    for (let i = d.personalidad.length - 1; i >= 0; i--) { const t = d.personalidad[i]; if (t.auto === 'vd' && !ks.has(t.vd)) { d.personalidad.splice(i, 1); cambio = true; } }
    persOfertas = new Map();
    want.forEach(w => {
      const mio = d.personalidad.find(t => t.auto === 'vd' && t.vd === w.k);
      if (mio) { if (mio.n !== w.n || numv(mio.v) !== w.min) { mio.n = w.n; mio.v = w.min; cambio = true; } return; }   // one the player accepted: it follows the flaw
      if (persBase.has(w.k)) return;
      const igual = d.personalidad.find(t => tkey(t.n) === tkey(w.n));
      if (igual && numv(igual.v) >= w.min) return;
      persOfertas.set(w.k, w);
    });
    if (cambio) drawPers();
    pintaPreguntas();
  }
  // «¿Añadir «Compulsión (bebida)» +3 a los Rasgos de Personalidad?»: Añadir / No, under the Flaw (it does not block anything)
  function persAnade(w) {
    const igual = d.personalidad.find(t => tkey(t.n) === tkey(w.n));
    if (igual) igual.v = Math.max(numv(igual.v), w.min);   // a trait with that name: raised to the minimum, never lowered
    else {
      const vacio = d.personalidad.find(t => !String(t.n || '').trim() && !numv(t.v) && !t.auto);   // an empty row is filled before another is added
      if (vacio) Object.assign(vacio, { n: w.n, v: w.min, auto: 'vd', vd: w.k }); else d.personalidad.push({ n: w.n, v: w.min, auto: 'vd', vd: w.k });
    }
    drawPers(); persSync(); refresh();
  }
  function pintaPreguntas() {
    vdBox.querySelectorAll('.vd-pers').forEach(q => { if (!persOfertas.has(q.dataset.k) || vdFilas.get((persOfertas.get(q.dataset.k) || {}).x) !== q.parentNode) q.remove(); });
    persOfertas.forEach(w => {
      const row = vdFilas.get(w.x);
      if (!row || !row.isConnected) return;
      let q = row.querySelector(':scope > .vd-pers');
      if (!q) {
        q = h('div', { class: 'vd-pers', role: 'group' }, [h('span', { class: 'vd-pers-t' }),
          h('button', { type: 'button', class: 'btn', onclick: () => { const o = persOfertas.get(q.dataset.k); if (o) persAnade(o); } }, 'Añadir'),
          h('button', { type: 'button', class: 'btn ghost', onclick: () => { persBase.add(q.dataset.k); persSync(); } }, 'No')]);
        row.appendChild(q);
      }
      q.dataset.k = w.k;
      q.querySelector('.vd-pers-t').textContent = '¿Añadir «' + w.n + '» ' + (w.min > 0 ? '+' : '') + w.min + ' a los Rasgos de Personalidad?';
    });
  }
  persSyncFn = persSync;
  f.appendChild(sec('Personalidad', [regla('Tres rasgos que lo definan, de −3 a +3. Al elegir un Defecto de Personalidad se pregunta si añadirlo aquí: +1 si es Menor, +3 si es Mayor; después se puede cambiar a mano.'), persBox], 'per'));
  // virtues & flaws: drop-downs from the compendium that fill the row and apply what the page knows of them
  const vdBox = h('div', { class: 'vd-cols' });
  /* keep the characteristics in step with Característica Notable/Mediocre */
  function vdCarSync(before) {
    const after = vdEffects(d).car;
    CHARS.forEach(n => { const dl = (after[n] || 0) - (before[n] || 0); if (dl) { d.car[n] = numv(d.car[n]) + dl; carIns[n].value = String(d.car[n]); } });
    drawCarHints();
  }
  function vdMutate(fn) { const before = vdEffects(d).car; fn(); vdCarSync(before); }
  function afterVd(focus) { drawVd(focus); drawHab(); drawArts(); }
  function vdRow(k, clase, x, i, focus) {
    const idx = vdIndex();
    const fxk = vdFx(x, clase), kind = FX_OBJ[fxk];
    // the other brackets the player fills in: «(Reino) estigmático», «Vulnerable a (Forma)»…
    const slots = kind ? [] : vdSlots(x, clase);
    const locked = clase === 'virtud' && fxk === 'don' && isMagic(CLASE[d.tipo]);
    const named = !!String(x.n || '').trim();
    const e = named ? vdEntry(x, clase) : null;
    const canon = e ? (idx.canon.get(e.dk) || e) : null;
    const manual = !canon && (named || !!x._otra);
    const auto = canon ? vdNota(canon) : '';
    const tipo = canon ? canon.cat : (x.cat || '');
    // given by another virtue or flaw at no cost: its name is fixed, or one of a few
    const gr = vdGrantOf(d, x);
    const fixedName = !!gr && gr.opts.length === 1;
    // type: narrows the list of names
    const tipoSel = h('select', { 'aria-label': 'Tipo', 'data-dd': 'tipo-' + clase, disabled: locked || (gr && gr.opts.length) ? true : null }, [h('option', { value: '' }, 'Todos los tipos')].concat(idx.cats[clase].map(c => h('option', { value: c }, c))));
    if (tipo && !idx.cats[clase].includes(tipo)) tipoSel.appendChild(h('option', { value: tipo }, tipo));
    tipoSel.value = tipo;
    tipoSel.addEventListener('change', () => {
      const t = tipoSel.value;
      if (canon && !t) { nameSel.innerHTML = vdOptionsHtml(clase, ''); nameSel.value = String(canon.i); bloquea(nameSel); return; } // just widen the list
      if (canon && canon.cat !== t) vdMutate(() => { x.n = ''; delete x.en; delete x.obj; delete x._otra; x.valor = ''; if (x.nota === auto) x.nota = ''; x.cat = t; });
      else x.cat = t;
      afterVd({ k: k, i: i, el: 'name' });
    });
    // name: the compendium's entries, or one typed by hand
    const nameSel = h('select', { 'aria-label': 'Nombre', 'data-dd': clase, disabled: locked || fixedName ? true : null });
    if (gr && gr.opts.length > 1) {
      // one of the few the grant allows
      nameSel.appendChild(h('option', { value: '' }, '— Elige ' + (clase === 'virtud' ? 'la virtud' : 'el defecto') + ' —'));
      gr.opts.forEach(o => nameSel.appendChild(h('option', { value: String(o.i) }, vdGen(o.n, d.genero))));
      const cur = e && gr.opts.find(o => o.dk === e.dk || tkey(o.en || o.n) === tkey(e.en || e.n));
      nameSel.value = cur ? String(cur.i) : '';
      nameSel.classList.toggle('need', !cur);
    } else {
      nameSel.innerHTML = vdOptionsHtml(clase, tipo);
      nameSel.value = canon ? String(canon.i) : manual ? '__otra' : '';
      if (canon && nameSel.value !== String(canon.i)) { nameSel.innerHTML = vdOptionsHtml(clase, ''); nameSel.value = String(canon.i); }
      bloquea(nameSel);
    }
    nameSel.addEventListener('change', () => {
      const v = nameSel.value;
      let need = false;
      vdMutate(() => {
        delete x._otra;
        if (v === '__otra') { x.n = ''; delete x.en; delete x.obj; delete x.obj2; x._otra = true; x.valor = x.valor || 'Menor'; if (x.nota === auto) x.nota = ''; }
        else if (!v) { x.n = ''; delete x.en; delete x.obj; delete x.obj2; x.valor = ''; if (x.nota === auto) x.nota = ''; }
        else {
          const ne = idx.list[Number(v)];
          Object.assign(x, { n: ne.n, en: ne.en, cat: ne.cat, valor: x.og != null ? 'Gratuita' : ne.valor });
          if (!x.nota || x.nota === auto) x.nota = vdNota(ne);
          const nk = FX_OBJ[vdFx(x, clase)];
          const ns = nk ? [] : vdSlots(x, clase);
          // another kind of choice (an Ability instead of a realm…): the old one no longer applies
          if (nk !== kind || ns.map(s => s.k).join() !== slots.map(s => s.k).join()) { delete x.obj; delete x.obj2; }
          need = (!!nk || ns.length > 0) && !x.obj;
        }
      });
      afterVd({ k: k, i: i, el: v === '__otra' ? 'other' : need ? 'obj' : 'name' });
    });
    let before = null;
    const other = inp(manual ? x.n : '', v => { x.n = v; delete x.en; }, { 'aria-label': 'Nombre escrito a mano', placeholder: 'Escribe el nombre', class: 'vd-other', autocomplete: 'off' });
    other.hidden = !manual;
    other.addEventListener('focus', () => { before = vdEffects(d).car; });
    other.addEventListener('change', () => {
      // a name typed by hand that is in the compendium becomes that entry
      const e2 = vdEntry(x, clase);
      if (e2) { x.en = e2.en; x.cat = e2.cat; if (!x.valor) x.valor = e2.valor; delete x._otra; }
      if (before) vdCarSync(before);
      before = null;
      if (e2 || vdFx(x, clase)) afterVd({ k: k, i: i, el: 'name' }); else { drawHab(); drawArts(); }
    });
    // what it applies to (Maña, Afinidad, Característica Notable/Mediocre)
    let objCell;
    if (kind) {
      const objSel = h('select', { 'aria-label': 'Se aplica a', 'data-dd': kind === 'hab' ? 'hab' : null, class: vdTarget(x, fxk) ? null : 'need' });
      objSel.innerHTML = objOptionsHtml(kind, d);
      const cur = vdTarget(x, fxk);
      if (cur && ![...objSel.options].some(o => o.value === cur)) objSel.appendChild(h('option', { value: cur }, cur));
      objSel.value = cur || '';
      objSel.addEventListener('change', () => {
        vdMutate(() => { x.obj = objSel.value; });
        objSel.classList.toggle('need', !objSel.value);
        if (kind === 'hab' && x.obj && !filaHab(d.hab, x.obj)) d.hab.push({ n: x.obj, cat: guessCat(x.obj), esp: '', base: 0 });
        drawHab(); drawArts(); refresh();
      });
      objCell = h('label', { class: 'cell vd-o', 'data-l': 'Se aplica a' }, objSel);
      if (focus && focus.el === 'obj') setTimeout(() => objSel.focus(), 0);
    } else if (slots.length) {
      // a list for the realm, the Form, the Technique…; a word to type for the beings, the land, the guild…
      const ctl = slots.map((s, j) => {
        const key = j ? 'obj2' : 'obj', cur = String(x[key] || '').trim();
        const lbl = 'Elige ' + (SLOT_TXT[s.k] || s.w.toLowerCase());
        if (s.k === 'lista') {
          // a list with its sources, and «Otra…» to write it by hand (Compulsión: Bebida, Juego, Avaricia…)
          const L = LISTAS_DETALLE[s.lista], enLista = L.grupos.some(([, l]) => l.some(([v]) => v === cur));
          const sl = h('select', { 'aria-label': lbl, title: lbl, 'data-dd': 'detalle', class: cur ? null : 'need' });
          sl.innerHTML = detalleOptsHtml(s.lista);
          if (L.cerrada) {
            // (a value from another list counts as not chosen, and stays until one is chosen)
            sl.value = ([...sl.options].find(o => tkey(o.value) === tkey(cur)) || sl.options[0]).value;
            sl.classList.toggle('need', !sl.value);
            sl.addEventListener('change', () => { x[key] = sl.value; afterVd({ k: k, i: i, el: 'obj' }); });
            return sl;
          }
          const ti = inp(enLista ? '' : cur, v => { x[key] = v.trim(); ti.classList.toggle('need', !v.trim()); }, { 'aria-label': 'Otra: ' + s.w, placeholder: 'Escríbela', autocomplete: 'off', class: 'vd-otra' + (cur && !enLista ? '' : ' need') });
          ti.hidden = !(cur && !enLista);
          sl.value = !cur ? '' : enLista ? cur : '__otra';
          ti.addEventListener('change', () => refresh());
          sl.addEventListener('change', () => {
            const otra = sl.value === '__otra';
            ti.hidden = !otra;
            x[key] = otra ? ti.value.trim() : sl.value;
            sl.classList.toggle('need', !sl.value);
            if (otra) ti.focus();
            refresh();
          });
          return h('span', { class: 'vd-lista' }, [sl, ti]);
        }
        if (s.k === 'txt') {
          const ti = inp(cur, v => { x[key] = v.trim(); ti.classList.toggle('need', !v.trim()); }, { 'aria-label': lbl, title: lbl, placeholder: s.w, autocomplete: 'off', class: cur ? null : 'need' });
          ti.addEventListener('change', () => refresh());
          return ti;
        }
        const sl = h('select', { 'aria-label': lbl, title: lbl, 'data-dd': s.k === 'hab' ? 'hab' : null, class: cur ? null : 'need' });
        sl.innerHTML = objOptionsHtml(s.k, d);
        if (cur && ![...sl.options].some(o => o.value === cur)) sl.appendChild(h('option', { value: cur }, cur));
        sl.value = cur;
        sl.addEventListener('change', () => { x[key] = sl.value; sl.classList.toggle('need', !sl.value); refresh(); });
        return sl;
      });
      objCell = h('div', { class: 'cell vd-o' + (ctl.length > 1 ? ' two' : ''), 'data-l': 'Se aplica a' }, ctl);
      if (focus && focus.el === 'obj') setTimeout(() => ctl[0].focus(), 0);
    } else objCell = h('span', { class: 'cell vd-o none', 'aria-hidden': 'true' });
    // a virtue that grants a supernatural Ability: the realm it belongs to (the aura adds to or takes from its rolls)
    // (not when the virtue's own rule fixes it: Magia Sagrada is Divine)
    const sobHab = vdReinoFijo(x) ? '' : vdSobHab(x, clase);
    if (sobHab) {
      const rs = sel([['', '— Elige el reino —']].concat(REINO_POW), x.reino || '', v => { if (v) x.reino = v; else delete x.reino; rs.classList.toggle('need', !v); refresh(); },
        { 'aria-label': 'Reino de ' + sobHab, title: 'Reino de la habilidad sobrenatural ' + sobHab + ': el aura le suma o le resta según él', class: x.reino ? null : 'need' });
      if (objCell.classList.contains('none')) objCell = h('label', { class: 'cell vd-o', 'data-l': 'Reino' }, rs);
      else { objCell.classList.add('two'); objCell.appendChild(rs); }
    }
    // value: the compendium's, or another (a House's free virtue); the same name may exist as major and minor
    const valSel = sel([['', '—'], ['Mayor', 'Mayor (3)'], ['Menor', 'Menor (1)'], ['Gratuita', 'Gratuita'], ['Especial', 'Especial']], x.valor || '', v => {
      const alt = canon ? vdFind(canon.en || canon.n, clase, v) : null;
      const altC = alt && alt.valor === v ? (idx.canon.get(alt.dk) || alt) : null;
      if (altC && altC !== canon) {
        vdMutate(() => { Object.assign(x, { n: altC.n, en: altC.en, cat: altC.cat, valor: v }); if (!x.nota || x.nota === auto) x.nota = vdNota(altC); });
        afterVd({ k: k, i: i, el: 'valor' });
      } else {
        const was = x.valor;
        x.valor = v;
        // free or not changes whether «Otorgada por» shows
        if ((was === 'Gratuita') !== (v === 'Gratuita')) afterVd({ k: k, i: i, el: 'valor' }); else { refresh(); }
      }
    }, { 'aria-label': 'Valor', 'data-dd': 'valor', disabled: locked ? true : null });
    const notaIn = inp(x.nota, v => { x.nota = v; }, { 'aria-label': 'Nota', placeholder: 'Nota o página' });
    const eff = named ? vdEffTxt(x, clase, fxk) : '';
    // the name as the sheet will show it in the character's gender («Compasiva»), when it changes
    const shown = named && d.genero && d.genero !== 'm' ? vdLabel(x, d.genero) : '';
    const asTxt = shown && shown !== vdLabel(x) ? 'En la ficha: «' + shown + '». ' : '';
    // a status that grows into another: «Aprendiz» → «Magus Hermético» when the Gauntlet is passed
    const evo = vdEvolve(x, clase);
    const evoBtn = evo ? h('button', { type: 'button', class: 'lnk vd-evo', title: vdLabel(x, d.genero) + ' → ' + vdGen(evo.to.n, d.genero), onclick: () => {
      vdMutate(() => {
        Object.assign(x, { n: evo.to.n, en: evo.to.en, cat: evo.to.cat, valor: evo.to.valor });
        delete x._otra; delete x.obj; delete x.obj2;
        x.nota = evo.nota + (vdNota(evo.to) ? ' · ' + vdNota(evo.to) : '');
      });
      // an apprentice who becomes a magus is a Magus from now on
      if (evo.magus && d.tipo === 'Aprendiz') { const t = document.getElementById('pj-tipo'); if (t) { t.value = 'Magus'; t.dispatchEvent(new Event('change')); } }
      afterVd({ k: k, i: i, el: 'name' });
      toast(evo.nota + ': ahora es ' + vdGen(evo.to.n, d.genero) + (orig ? '.' : '. Guarda la ficha para conservarlo.'));
    } }, evo.label + ' → ' + vdGen(evo.to.n, d.genero)) : null;
    // what gives it: the grant of the compendium, or one marked by hand (a free virtue of a variant the saga made up)
    let porCtl = null;
    if (gr) porCtl = h('span', { class: 'vd-por', text: 'Otorgada por «' + vdLabel(gr.parent.x, d.genero) + '»' + (gr.g.opc ? ' (opcional)' : '') });
    else if (x.casaGratis) porCtl = h('span', { class: 'vd-por', text: 'Gratuita por la casa ' + String(d.casa || '').trim() });
    // (only for one that is free here but costs in the book: El Don or a free status need no one to give them)
    else if (named && (x.por || (x.valor === 'Gratuita' && fxk !== 'don' && !(canon && canon.valor === 'Gratuita')))) {
      const myRef = vdRef(x, clase);
      const others = [];
      [['virtudes', 'virtud'], ['defectos', 'defecto']].forEach(([k2, cl2]) => d[k2].forEach(y => {
        if (y === x || !y || !String(y.n || '').trim()) return;
        const r = vdRef(y, cl2);
        if (y.por === myRef || others.some(o => o[0] === r)) return; // not what it gives itself
        others.push([r, vdLabel(y, d.genero)]);
      }));
      if (x.por && !others.some(o => o[0] === x.por)) others.push([x.por, x.por.replace(/^[^:]*:/, '')]);
      porCtl = h('label', { class: 'vd-por' }, ['Otorgada por ', sel([['', '— ninguna —']].concat(others), x.por || '', v => {
        if (v) x.por = v; else delete x.por;
        delete x.og;
        afterVd({ k: k, i: d[k].indexOf(x), el: 'name' });
      }, { 'aria-label': 'Otorgada por', 'data-dd': 'por' })]);
    }
    // what this one gives that the player took out
    const lost = (x.sinOtorgar || []).length ? h('button', { type: 'button', class: 'lnk vd-evo', onclick: () => { delete x.sinOtorgar; afterVd(); } }, 'Volver a añadir lo que otorga') : null;
    const full = canon ? (canon.resumen || canon.desc || '') : '';
    const desc = full.length > 220 ? full.slice(0, 218) + '…' : full;
    // the player's note (x.detalle): which condition, which creature, which place… It shows under its name on the sheet and
    // first in its description. One whose text asks to say which has it open, marked until it is written
    const falta = named && pideNota(x, clase), tieneDet = !!String(x.detalle || '').trim();
    const detTa = h('textarea', { rows: 2, maxlength: '600', 'aria-label': 'Nota de ' + (vdLabel(x) || 'esta fila'),
      placeholder: falta ? 'Esta pide que digas cuál: la acción, la criatura, el lugar…' : 'Lo que concreta en este personaje' }, x.detalle || '');
    const detBox = h('label', { class: 'vd-detalle', hidden: tieneDet || falta ? null : true }, [h('span', { text: 'Nota' }), detTa]);
    const detBtn = named ? h('button', { type: 'button', class: 'lnk vd-detbtn' + (falta ? ' warn' : ''), 'aria-expanded': String(!detBox.hidden) }, tieneDet ? 'Nota' : falta ? 'Falta la nota' : '+ nota') : null;
    detTa.addEventListener('input', () => { x.detalle = detTa.value; if (detBtn) { const ok = !!detTa.value.trim(); detBtn.textContent = ok ? 'Nota' : pideNota(Object.assign({}, x, { detalle: '' }), clase) ? 'Falta la nota' : '+ nota'; detBtn.classList.toggle('warn', !ok && detBtn.textContent === 'Falta la nota'); } });
    if (detBtn) detBtn.addEventListener('click', () => { detBox.hidden = !detBox.hidden; detBtn.setAttribute('aria-expanded', String(!detBox.hidden)); if (!detBox.hidden) detTa.focus(); });
    const row = h('div', { class: 'lrow vd' + (kind || slots.length || sobHab ? '' : ' noobj') }, [
      h('label', { class: 'cell vd-t', 'data-l': 'Tipo' }, tipoSel),
      h('div', { class: 'cell vd-n', 'data-l': clase === 'virtud' ? 'Virtud' : 'Defecto' }, [nameSel, other, evoBtn, lost, porCtl, detBtn]),
      objCell,
      h('label', { class: 'cell vd-v', 'data-l': 'Valor' }, valSel),
      h('label', { class: 'cell vd-nota', 'data-l': 'Nota' }, notaIn),
      desc || eff || asTxt ? h('p', { class: 'vd-desc', title: full.length > 220 ? full : null }, [asTxt ? h('i', { text: asTxt }) : null, desc ? document.createTextNode(desc + (eff ? ' ' : '')) : null, eff ? h('b', { text: eff }) : null]) : null,
      named ? detBox : null]);
    if (focus && focus.el !== 'obj') setTimeout(() => { const t = focus.el === 'other' ? other : focus.el === 'valor' ? valSel : nameSel; if (t && !t.disabled) t.focus(); }, 0);
    return row;
  }
  /* each one in a line: what it is, what it costs and what it does. Pressed, it opens its fields (vdRow), made only then; one that still
     lacks something (its name, what it applies to, its realm) comes open */
  const vdAbre = new WeakMap();
  const incompleta = (x, clase) => {
    if (!String(x.n || '').trim()) return true;
    const fxk = vdFx(x, clase);
    if (FX_OBJ[fxk] ? !vdTarget(x, fxk) : vdSlots(x, clase).some((sl, j) => !String((j ? x.obj2 : x.obj) || '').trim())) return true;
    return !vdReinoFijo(x) && !!vdSobHab(x, clase) && !x.reino;
  };
  function vdCard(it, seccion, focus) {
    const x = it.x, clase = it.clase, k = clase === 'virtud' ? 'virtudes' : 'defectos';
    const fila = () => d[k].indexOf(x);
    const locked = clase === 'virtud' && vdFx(x, 'virtud') === 'don' && isMagic(CLASE[d.tipo]);
    if (focus) vdAbre.set(x, true); else if (!vdAbre.has(x) && incompleta(x, clase)) vdAbre.set(x, true);
    const cab = h('button', { type: 'button', class: 'pl-cab' }), cuerpo = h('div', { class: 'pl-cuerpo' });
    const card = h('div', { class: 'pl vd-card' + (it.depth ? ' sub' : '') + (locked ? ' locked' : '') }, [h('div', { class: 'pl-top' }, [cab,
      locked ? h('span', { class: 'lock', title: 'Obligatorio para los magos', text: 'oblig.' })
        : h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar ' + (vdLabel(x) || 'fila'), onclick: () => { vdMutate(() => { dropGranted(x); d[k].splice(fila(), 1); }); afterVd(); } }, '×')]), cuerpo]);
    const pintaCab = () => {
      const named = !!String(x.n || '').trim(), v = valorOf(x, clase), gr = vdGrantOf(d, x), e = named ? vdEntry(x, clase) : null, canon = e ? vdIndex().canon.get(e.dk) || e : null;
      const eff = named ? vdEffTxt(x, clase, vdFx(x, clase)) : '', desc = canon ? canon.resumen || canon.desc || '' : '';
      const por = gr ? 'Otorgada por «' + vdLabel(gr.parent.x, d.genero) + '»' : x.casaGratis ? 'Gratuita por la casa ' + String(d.casa || '').trim() : '';
      const mal = !named ? 'Sin elegir' : incompleta(x, clase) ? 'Falta elegir a qué se aplica' : pideNota(x, clase) && !String(x.detalle || '').trim() ? 'Falta la nota' : '';
      cab.replaceChildren(named ? imgVd(x, clase) : h('span'), h('span', { class: 'pl-n' }, [h('b', { text: named ? vdLabel(x, d.genero) : clase === 'virtud' ? 'Virtud nueva' : 'Defecto nuevo' }),
        clase !== seccion ? h('small', { class: 'vtag', text: clase === 'virtud' ? 'Virtud' : 'Defecto' }) : null, mal ? h('small', { class: 'vtag warn', text: mal }) : null,
        h('span', { class: 'pl-d', text: [por, String(x.detalle || '').trim(), eff || desc].filter(Boolean).join(' · ') })]),
        h('span', { class: 'pl-v', text: v === 'Mayor' ? 'Mayor · 3' : v === 'Menor' ? 'Menor · 1' : v || '—' }));
    };
    const pinta = () => {
      const si = vdAbre.get(x) === true;
      card.classList.toggle('abierta', si); cab.setAttribute('aria-expanded', String(si)); cuerpo.hidden = !si;
      if (si && !cuerpo.firstChild) cuerpo.appendChild(vdRow(k, clase, x, fila(), focus || null));
    };
    cab.addEventListener('click', () => { vdAbre.set(x, vdAbre.get(x) !== true); pinta(); });
    ['input', 'change'].forEach(ev => cuerpo.addEventListener(ev, pintaCab));
    pintaCab(); pinta();
    vdFilas.set(x, card);
    return card;
  }
  /* a granted one taken out by hand stays out (the one that grants it remembers it) */
  function dropGranted(y) {
    const gr = vdGrantOf(d, y);
    if (gr) gr.parent.x.sinOtorgar = [...new Set((gr.parent.x.sinOtorgar || []).concat([y.og]))];
  }
  function drawVd(focus) {
    // what the virtues and flaws grant comes with them, and goes with them
    vdFilas.clear();
    const beforeCar = vdEffects(d).car;
    if (vdGrantSync(d)) vdCarSync(beforeCar);
    drawCarHints();   // a virtue of size or of Strength and Stamina may have come or gone
    vdBox.innerHTML = '';
    const tree = vdNest(d, true);
    [['virtudes', 'Virtudes', 'virtud'], ['defectos', 'Defectos', 'defecto']].forEach(([k, t, clase]) => {
      const n = d[k].filter(x => String(x.n || '').trim()).length;
      const list = h('div', { class: 'rowlist' }, [h('h4', { text: t + (n ? ' · ' + n : '') })]);
      // each one with what it grants after it, even a flaw under a virtue (it still counts as a flaw)
      if (tree[clase].length) list.appendChild(h('div', { class: 'vd-cards' }, tree[clase].map(it => {
        const k2 = it.clase === 'virtud' ? 'virtudes' : 'defectos';
        return vdCard(it, clase, focus && focus.k === k2 && focus.i === d[k2].indexOf(it.x) ? focus : null);
      })));
      list.appendChild(h('button', { type: 'button', class: 'lnk', onclick: () => { d[k].push({ n: '', cat: '', valor: '', nota: '' }); drawVd({ k: k, i: d[k].length - 1, el: 'name' }); } }, clase === 'virtud' ? '+ Añadir virtud' : '+ Añadir defecto'));
      vdBox.appendChild(list);
    });
    refresh();
  }
  // the compendium tab (vdtab.js): a box per entry adds it to the sheet or takes it out; the rows below keep the rest
  const vdKind = clase => clase === 'virtud' ? 'virtudes' : 'defectos';
  const sameVd = (x, e) => { const xe = String(x.n || '').trim() ? vdEntry(x, e.clase) : null; return !!xe && xe.dk === e.dk; };
  // the names this character cannot choose (Hermetic without the Gift, Heroic or Mystery without their requirements): greyed out, saying why; the chosen one stays
  function bloquea(s) {
    const idx = vdIndex();
    [...s.options].forEach(op => {
      if (!/^\d+$/.test(op.value) || op.value === s.value) return;
      const e = idx.list[Number(op.value)];
      if (!e) return;
      const r = vdBloqueo(e, d, S.owner === true);
      if (r) { op.disabled = true; op.textContent += ' — ' + r.replace(/\.$/, ''); }
    });
  }
  const vdTab = {
    pjId: id || null, // to tell this character apart from the saved ones that also have a virtue of the saga
    genero: () => d.genero,
    clase: () => CLASE[d.tipo] || 'otro',
    chosen: e => d[vdKind(e.clase)].some(x => sameVd(x, e)),
    locked: e => e.clase === 'virtud' && vdFx({ n: e.n, en: e.en, valor: e.valor }, 'virtud') === 'don' && isMagic(CLASE[d.tipo]),
    // Heroic and Mystery virtues: only with their requirements (creation/rules.js, vdBloqueo)
    bloqueo: e => vdBloqueo(e, d, S.owner === true),
    // the Hermetic ones are not even listed for whoever lacks the Gift (the «Hermética» type filter still shows them, greyed out)
    oculta: e => esHermetica(e) && !tieneDon(d),
    toggle(e, on) {
      const kind = vdKind(e.clase);
      if (on) {
        if (vdTab.chosen(e)) return;
        const blq = vdTab.bloqueo(e);
        if (blq) { toast(e.n + ': ' + blq); return; }
        if (d[kind].some(x => tkey(x.n) === tkey(e.n))) { toast(e.n + ' ya está en la ficha con otro valor.'); return; }
        vdMutate(() => { d[kind].push({ n: e.n, en: e.en, cat: e.cat, valor: e.valor, nota: vdNota(e) }); });
      } else {
        if (vdTab.locked(e)) return;
        vdMutate(() => { d[kind].filter(x => sameVd(x, e)).forEach(dropGranted); d[kind] = d[kind].filter(x => !sameVd(x, e)); });
      }
      afterVd();
    },
    // the same rule as the check of the budget (creation/rules.js): flaws give points, virtues spend them
    balance() {
      const cls = CLASE[d.tipo] || 'otro';
      const pts = (k, clase) => d[k].filter(x => x && String(x.n || '').trim()).reduce((s, x) => { const v = valorOf(x, clase); return s + (v === 'Mayor' ? 3 : v === 'Menor' ? 1 : 0); }, 0);
      return { pv: pts('virtudes', 'virtud'), pd: pts('defectos', 'defecto'), cap: cls === 'grog' ? 3 : cls === 'otro' ? null : 10 };
    },
    summary() {
      const named = k => d[k].filter(x => String(x.n || '').trim());
      const pts = (k, clase) => named(k).reduce((s, x) => { const v = valorOf(x, clase); return s + (v === 'Mayor' ? 3 : v === 'Menor' ? 1 : 0); }, 0);
      const nv = named('virtudes').length, nd = named('defectos').length;
      return (nv === 1 ? '1 virtud' : nv + ' virtudes') + ' (' + pts('virtudes', 'virtud') + ' pts) · ' + (nd === 1 ? '1 defecto' : nd + ' defectos') + ' (' + pts('defectos', 'defecto') + ' pts)';
    }
  };
  const vdOpen = h('div', { class: 'actions vd-open' }, h('button', { type: 'button', class: 'btn', id: 'vd-open', onclick: () => openVdTab(vdTab) }, 'Elegir virtudes y defectos'));
  f.appendChild(sec('Virtudes y defectos', [regla((showRules ? 'Se empieza con 0 puntos: cada defecto mayor da 3 y cada menor 1; cada virtud mayor cuesta 3 y cada menor 1. Magos y compañeros, hasta 10 puntos de defectos; grogs, hasta 3. El Don es gratuito y obligatorio para los magos. ' : '') +
    '«Elegir virtudes y defectos» abre el compendio con buscador y filtros: marca la casilla de cada una para añadirla. Aquí, pulsa una para elegir a qué se aplica, cambiar el valor o escribir notas; el valor y la página se rellenan solos, y lo que da experiencia se aplica a la ficha.'),
    vdOpen, vdBox], 'vd'));
  // abilities: every standard Ability plus this character's own, in balanced columns. Only the px are typed;
  // the level and the px missing for the next one follow (Affinity: the px count ×1.5; Puissant: +2 on the level)
  const habGrid = h('div', { class: 'hab-grid' + (conEst ? ' con-est' : ''), id: 'hab-grid', lang: 'es' });
  const abDl = datalist('dl-hab', Object.values(ABIL_STD).flat().concat(...Object.values(S.pj).map(p => (p.hab || []).map(x => x.n))));
  const rowOf = n => filaHab(d.hab, n);
  /* a character with seasons: its px in boxes, the starting ones, the seasons', what is added or taken by hand and the ones it has now. Writing the
     last changes the adjustment. o: { n, est, u ('puntos', if they are not px), m (Affinity), ini(), ponIni(v), aj(), ponAj(v), nivel(px), coste(nivel), mana, luego(eff) }
     → { menos, lv, mas, cajas: [iniciales, estaciones, ajuste, actuales, faltan], upd() } */
  const COLS = [['Iniciales', 'Los px con los que empezó, antes de las estaciones'], ['Estaciones', 'Los px ganados en las estaciones ya pasadas'], ['Ajuste', 'Los que añades o quitas a mano: 5 los añade, −5 los quita'], ['Actuales', 'Los px que tiene ahora: iniciales, estaciones y ajuste'], ['Faltan', 'Los px que faltan para el siguiente nivel']];
  function pxCajas(o) {
    const num = (rot, min) => h('input', { type: 'number', step: '1', min: min, inputmode: 'numeric', class: 'hg-px', placeholder: '0', 'aria-label': rot + ' de ' + o.n });
    const u = o.u || 'px', U = o.u ? 'Puntos' : 'PX';
    const ini = num(U + ' iniciales', '0'), aj = num('Ajuste de ' + u, null), act = num(U + ' actuales', '0');
    const est = h('output', { class: 'hg-fa', 'aria-label': U + ' de estaciones de ' + o.n }), fa = h('output', { class: 'hg-fa', 'aria-label': U + ' que faltan para el siguiente nivel de ' + o.n }), lv = h('output', { class: 'hg-lv', 'aria-label': 'Nivel de ' + o.n });
    const sin = () => afXp(Math.max(0, numv(o.ini())), o.m) + o.est, total = () => Math.max(0, sin() + numv(o.aj()));
    const a = v => { o.ponAj(Math.max(-sin(), v)); upd(); refresh(); };
    const salta = n => { const L = o.nivel(total()) + n; a((L <= 0 ? 0 : o.coste(L)) - sin()); };
    const bot = n => h('button', { type: 'button', class: 'hg-b', 'aria-label': (n < 0 ? 'Bajar un nivel ' : 'Subir un nivel ') + o.n, title: n < 0 ? 'Bajar un nivel' : 'Subir un nivel', onclick: () => salta(n) }, n < 0 ? '−' : '+');
    const menos = bot(-1), mas = bot(1);
    function upd() {
      const eff = total(), L = o.nivel(eff), v = numv(o.aj()), pon = (c, x) => { if (document.activeElement !== c) c.value = x ? String(x) : ''; };
      est.textContent = fmt(o.est); pon(ini, numv(o.ini())); pon(aj, v); pon(act, eff);
      lv.textContent = String(L + o.mana); fa.textContent = fmt(o.coste(L + 1) - eff); menos.disabled = eff <= 0;
      lv.title = act.title = fmt(eff) + ' ' + u + ': ' + fmt(numv(o.ini())) + ' iniciales' + (o.m > 1 || o.m === true ? ' (' + multTxt(o.m === true ? 1.5 : o.m) + ')' : '') + ' + ' + fmt(o.est) + ' de estaciones' + (v ? ' ' + (v > 0 ? '+ ' : '− ') + fmt(Math.abs(v)) + ' de ajuste' : '') + (o.mana ? ' · nivel ' + L + ' + ' + o.mana + ' de Maña' : '');
      aj.classList.toggle('mas', v > 0); aj.classList.toggle('menos', v < 0); est.classList.toggle('nada', !o.est);
      o.luego(eff);
    }
    ini.addEventListener('input', () => { o.ponIni(Math.max(0, numv(ini.value))); upd(); });
    aj.addEventListener('input', () => a(numv(aj.value)));
    act.addEventListener('input', () => { if (act.value.trim()) a(Math.max(0, numv(act.value)) - sin()); });
    [ini, aj, act].forEach(c => c.addEventListener('blur', () => setTimeout(upd, 0)));
    return { menos, lv, mas, cajas: [ini, est, aj, act, fa], upd };
  }
  /* the same boxes on their own, each with its label (a spell's Mastery, the Informidad) */
  function pxFicha(titulo, c) {
    return h('div', { class: 'px-ficha con-est', role: 'group', 'aria-label': titulo }, [
      h('div', { class: 'px-cab' }, [h('span', { class: 'fl', text: titulo }), c.menos, c.lv, c.mas]),
      h('div', { class: 'px-celdas' }, c.cajas.map((el, i) => h('label', null, [h('i', { text: ['Iniciales', 'Estaciones', 'Ajuste', 'Actuales', 'Faltan'][i] }), el])))]);
  }
  // the Mastery of a spell today: with its seasons and its adjustment
  const maeEst = x => deEst.dom[tkey(x.n || '')] || 0;
  const maeNiv = x => abLvl(Math.max(0, maeIni(x) + maeEst(x) + numv(x.maestriaAj)));
  /* the boxes of a spell's Mastery. Without seasons there is no adjustment: − and + change the starting px */
  function maePx(x, luego) {
    const ponIni = v => { const L = abLvl(v), q = v - abCost(L); if (L) x.maestria = L; else delete x.maestria; if (q) x.maestriaMas = q; else delete x.maestriaMas; };
    return pxCajas({ n: 'Maestría de ' + (x.n || 'el hechizo'), get est() { return maeEst(x); }, m: 1, mana: 0, nivel: abLvl, coste: abCost, luego: luego, ini: () => maeIni(x), ponIni: ponIni, aj: () => (conEst ? x.maestriaAj : 0),
      ponAj: v => { if (!conEst) ponIni(Math.max(0, maeIni(x) + v)); else if (v) x.maestriaAj = v; else delete x.maestriaAj; } });
  }
  /* the special abilities of a mastered spell, one for each level of its Mastery (Magia Hermética): in its card and under its row in «Habilidades» */
  function dominio(x, luego) {
    const tiene = () => (Array.isArray(x.domEsp) ? x.domEsp : []), veces = k => tiene().filter(y => y === k).length;
    const cnt = h('small', { class: 'fh' });
    const bots = ESPECIALES.flatMap(e => (e.dos ? [[e, 1, e.n], [e, 2, e.n + ' (2.ª vez)']] : [[e, 1, e.n]])).map(([e, n, rot]) => ({ e, n, el: h('button', { type: 'button', class: 'chip dom-b', onclick: () => {
      const v = veces(e.k) >= n ? n - 1 : n;
      x.domEsp = tiene().filter(y => y !== e.k).concat(Array.from({ length: v }, () => e.k)); pinta(); refresh(); if (luego) luego(); } }, rot) }));
    const lista = h('div', { class: 'dom-l' }, bots.map(b => b.el));
    const el = h('div', { class: 'dom-esp', role: 'group', 'aria-label': 'Habilidades de dominio de ' + (x.n || 'el hechizo') }, [h('span', { class: 'fl', text: 'Habilidades de dominio' }), cnt, lista]);
    function pinta() {
      const m = maeNiv(x), t = tiene().length;
      cnt.textContent = !m && !t ? 'Con Maestría 1 se elige la primera.' : t + ' de ' + m + (t > m ? ' (más de las que da la Maestría)' : t < m ? ': falta' + (m - t > 1 ? 'n ' : ' ') + (m - t) + ' por elegir' : '');
      lista.hidden = !m && !t;
      bots.forEach(b => {
        const si = veces(b.e.k) >= b.n, no = si ? '' : b.n > 1 && veces(b.e.k) < b.n - 1 ? 'Antes, la primera vez' : t >= m ? 'Ya tiene las ' + m + ' que da su Maestría: quita una o sube de nivel' : '';
        b.el.setAttribute('aria-pressed', String(si)); b.el.disabled = !!no; b.el.title = b.e.t + (no ? ' — ' + no + '.' : '');
      });
    }
    pinta();
    return { el, pinta };
  }
  const seasonXp = n => { const live = filaHab(now.hab, n); return live ? live.xp - live.base : 0; };
  // the bar over them: a search, and only the ones the character has
  let habQ = '', habMias = false;
  const habBusca = h('input', { type: 'search', id: 'hab-q', placeholder: 'Buscar una habilidad…', 'aria-label': 'Buscar una habilidad', autocomplete: 'off', oninput: ev => { habQ = ev.target.value; drawHab(); } });
  const habSolo = h('label', { class: 'chk' }, [h('input', { type: 'checkbox', id: 'hab-mias', onchange: ev => { habMias = ev.target.checked; drawHab(); } }), h('span', { text: 'Solo las que tengo' })]);
  const habVe = a => { const q = norm(habQ).split(/\s+/).filter(Boolean), t = norm(a.n), x = rowOf(a.n); return q.every(w => t.includes(w)) && (!habMias || !!(x && (numv(x.base) > 0 || numv(x.aj) > 0 || !a.std)) || seasonXp(a.n) > 0); };
  const verOficios = new Set();   // the sections of trades that are shown whole
  /* the abilities on screen, by category: the standard list always, then the character's own (languages, lores, crafts…) */
  function habList() {
    const groups = new Map(ABIL_CATS.map(c => [c, []]));
    const seen = new Set();
    // the supernatural Abilities: only those a virtue of the sheet grants (or that already have px)
    const sob = sobGranted(d);
    const conPx = n => { const r = rowOf(n); return !!(r && (numv(r.base) > 0 || numv(r.aj) > 0)) || seasonXp(n) > 0; };
    // (a trade the sheet has, written any way, goes by the sheet's name)
    const mios = new Set(d.hab.filter(x => x.cat !== 'Reputaciones').map(x => claveOficio(x.n)).filter(Boolean));
    Object.keys(ABIL_STD).forEach(c => ABIL_STD[c].forEach(n => {
      if (c === 'Sobrenaturales' && !sob.has(n) && !conPx(n)) return;
      const of = claveOficio(n);
      if (of && mios.has(of)) return;
      seen.add(tkey(n)); groups.get(c).push({ n: n, std: true, oficio: !!of });
    }));
    sob.names.forEach(n => { if (!seen.has(tkey(n)) && !ABIL_STD.Sobrenaturales.some(s => sob.has(s) && tkey(s) === tkey(n))) { seen.add(tkey(n)); groups.get('Sobrenaturales').push({ n: n, std: false, cat: 'Sobrenaturales' }); } });
    const own = [];
    d.hab.forEach(x => {
      const n = String(x.n || '').trim(), k = tkey(n);
      if (!n || seen.has(k)) return;
      seen.add(k);
      own.push({ n: n, std: false, cat: catHab(n, ABIL_CATS.includes(x.cat) ? x.cat : '') });
    });
    own.sort((a, b) => a.n.localeCompare(b.n, 'es')).forEach(a => groups.get(a.cat).push(a));
    return groups;
  }
  function habCell(a, F, cap, cat) {
    const k = tkey(a.n), extra = seasonXp(a.n);
    const on = afHab(F, a.n), m = multPx(F, a.n, cat), b = manaHab({ fx: F }, a.n);
    const r0 = rowOf(a.n);
    const lv = h('output', { class: 'hg-lv', 'aria-label': 'Nivel de ' + a.n });
    const fa = h('output', { class: 'hg-fa', 'aria-label': 'PX que faltan para el siguiente nivel de ' + a.n });
    const px = h('input', { type: 'number', min: '0', step: '1', inputmode: 'numeric', class: 'hg-px', placeholder: '0', 'aria-label': 'PX de ' + a.n, value: r0 && numv(r0.base) ? String(numv(r0.base)) : '' });
    const row = h('div', { class: 'hg-row', 'data-k': k });
    const pon = v => {
      let r = rowOf(a.n);
      if (!r && v) { r = { n: a.n, cat: a.std ? (CAT_OF[k] || guessCat(a.n)) : cat, esp: '', base: 0 }; d.hab.push(r); }
      if (r) r.base = v;
      upd();
    };
    // the px to write for a total: what the seasons gave counts already, and with Affinity each one is worth more
    const pxPara = total => { let p = Math.max(0, Math.floor((total - extra - 1) / m) + 1); while (afXp(p, m) + extra < total) p++; return total <= extra ? 0 : p; };
    const salta = n => {
      const r = rowOf(a.n), L = nivelHab(a.n, afXp(r ? Math.max(0, numv(r.base)) : 0, m) + extra, d.hab) + n;
      const v = L <= 0 ? 0 : pxPara(costeHab(a.n, L, d.hab));
      px.value = v ? String(v) : ''; pon(v); refresh();
    };
    const menos = h('button', { type: 'button', class: 'hg-b', 'aria-label': 'Bajar un nivel ' + a.n, title: 'Bajar un nivel', onclick: () => salta(-1) }, '−');
    const mas = h('button', { type: 'button', class: 'hg-b', 'aria-label': 'Subir un nivel ' + a.n, title: 'Subir un nivel', onclick: () => salta(1) }, '+');
    // its speciality, in the same row once it has px. One the saved sheet already has is fixed: only the master changes it
    const g0 = orig && S.pj[id] && (S.pj[id].hab || []).find(x => tkey(x.n) === k), fija = !!(g0 && String(g0.esp || '').trim()) && S.owner !== true;
    const esp = inp((r0 || {}).esp, v => { let r = rowOf(a.n); if (!r) { r = { n: a.n, cat: CAT_OF[k] || guessCat(a.n), esp: '', base: 0 }; d.hab.push(r); } r.esp = v; },
      { class: 'hg-esp', placeholder: 'Especialidad', 'aria-label': 'Especialidad de ' + a.n, readonly: fija ? true : null, title: fija ? 'Solo el máster puede cambiarla' : null });
    const upd = () => {
      const r = rowOf(a.n), paid = r ? Math.max(0, numv(r.base)) : 0;
      const eff = afXp(paid, m) + extra, L = nivelHab(a.n, eff, d.hab), next = costeHab(a.n, L + 1, d.hab);
      // what is still to be typed in this box for the next level (with Affinity or Lingüista, in px before they are multiplied)
      const need = m > 1 ? Math.max(1, Math.floor((next - extra - 1) / m) + 1 - paid) : next - eff;
      lv.textContent = String(L + b);
      fa.textContent = fmt(need);
      lv.title = (b ? L + ' + ' + b + ' de Maña · ' : '') + fmt(eff) + ' px' + (m > 1 && paid ? ' (' + fmt(paid) + ' ' + multNum(m) + (extra ? ' + ' + fmt(extra) + ' de estaciones' : '') + ')' : extra ? ' (' + fmt(paid) + ' iniciales + ' + fmt(extra) + ' de estaciones)' : '');
      fa.title = 'Faltan ' + fmt(need) + ' px para el nivel ' + (L + 1);
      const over = showRules && !acelerada(a.n) && L > cap + (on ? 2 : 0);
      lv.classList.toggle('over', over);
      if (over) lv.title += ' · pasa del límite por edad (' + (cap + (on ? 2 : 0)) + ')';
      row.classList.toggle('zero', !eff && !b);
      menos.disabled = !paid;
      esp.hidden = !(paid || extra || String((r || {}).esp || '').trim());
    };
    px.addEventListener('input', () => pon(Math.max(0, numv(px.value))));
    upd();
    const fila = () => { let r = rowOf(a.n); if (!r) { r = { n: a.n, cat: a.std ? (CAT_OF[k] || guessCat(a.n)) : cat, esp: '', base: 0 }; d.hab.push(r); } return r; };
    const cajas = conEst ? pxCajas({ n: a.n, est: extra, m: m, mana: b, ini: () => (rowOf(a.n) || {}).base, ponIni: v => { if (v || rowOf(a.n)) fila().base = v; }, aj: () => (rowOf(a.n) || {}).aj, ponAj: v => { if (v) fila().aj = v; else if (rowOf(a.n)) delete rowOf(a.n).aj; },
      nivel: x => nivelHab(a.n, x, d.hab), coste: L => costeHab(a.n, L, d.hab), luego: eff => { row.classList.toggle('zero', !eff && !b); esp.hidden = !(eff || String((rowOf(a.n) || {}).esp || '').trim()); } }) : null;
    if (cajas) cajas.upd();
    const tags = [m > 1 ? h('small', { class: 'vtag', text: multNum(m), title: multTxt(m) + ': los px de ' + a.n + ' cuentan ' + multNum(m) }) : null, b ? h('small', { class: 'vtag', text: '+' + b, title: 'Maña con ' + a.n + ': +' + b + ' al nivel' }) : null];
    const rm = !a.std && !extra ? h('button', { type: 'button', class: 'hg-x', title: 'Quitar', 'aria-label': 'Quitar ' + a.n, onclick: () => { d.hab = d.hab.filter(x => tkey(x.n) !== k); drawHab(); } }, '×') : null;
    row.appendChild(h('span', { class: 'hg-n' }, [h('span', { class: 'hg-nt', title: usoOficio(a.n) || null }, [iconoHab(a.n, a.cat), a.n])].concat(tags, [rm])));
    if (cajas) row.append(cajas.menos, cajas.lv, cajas.mas, ...cajas.cajas, esp); else row.append(menos, lv, mas, fa, px, esp);
    return row;
  }
  /* the Mastery of the spells is an Ability too: its own section, after the others. The spells without it are folded away */
  let verSinMae = false;
  function drawMae() {
    habGrid.querySelectorAll('[data-mae]').forEach(e => e.remove());
    const q = norm(habQ).split(/\s+/).filter(Boolean), con = x => maeIni(x) + maeEst(x) > 0 || numv(x.maestriaAj) > 0 || (Array.isArray(x.domEsp) && x.domEsp.length > 0);
    const todos = d.hechizos.filter(x => String(x.n || '').trim() && q.every(w => norm('Maestría de hechizos: ' + x.n).includes(w)) && (!habMias || con(x)));
    if (!todos.length) return 0;
    const pon = (el) => { el.dataset.mae = '1'; habGrid.appendChild(el); }, sin = q.length ? [] : todos.filter(x => !con(x));
    pon(h('div', { class: 'hg-h' }, [h('span', { class: 'hg-t' }, [iconoCat('Arcanas'), 'Maestría de hechizos']), h('i', { text: 'Nivel' }), ...(conEst ? COLS.map(([t, x]) => h('i', { text: t, title: x })) : [h('i', { text: 'Faltan' }), h('i', { text: 'PX' })])]));
    todos.filter(x => verSinMae || !sin.includes(x)).sort((a, b) => a.n.localeCompare(b.n, 'es')).forEach(x => {
      const avisa = () => { const p = spPinta.get(x); if (p) p(); }, dom = dominio(x, avisa), row = h('div', { class: 'hg-row' });
      let ya = false;
      const c = maePx(x, eff => { row.classList.toggle('zero', !eff); dom.pinta(); dom.el.hidden = !maeNiv(x) && !(x.domEsp || []).length; if (ya) avisa(); });
      row.append(h('span', { class: 'hg-n' }, h('span', { class: 'hg-nt' }, [artOf(x.forma) ? h('span', { class: 'ab-ico', 'aria-hidden': 'true' }, h('i', { class: 'er-a art-' + ABBR[artOf(x.forma)].toLowerCase(), style: '--a:' + artVar(artOf(x.forma)) })) : iconoCat('Arcanas'), x.n])),
        c.menos, c.lv, c.mas, ...(conEst ? c.cajas : [c.cajas[4], c.cajas[0]]), dom.el);
      c.upd(); ya = true;
      pon(row);
    });
    if (sin.length) pon(h('button', { type: 'button', class: 'btn ghost', 'aria-expanded': String(verSinMae), onclick: () => { verSinMae = !verSinMae; drawMae(); } }, verSinMae ? 'Ocultar los hechizos sin Maestría' : 'Ver los hechizos sin Maestría (' + sin.length + ')'));
    return todos.length;
  }
  function drawHab(focusKey) {
    const F = vdEffects(d), cap = abilityCap(ageOf(d)), ax = accessOf(d);
    const sup = (d.virtudes || []).some(x => x && String(x.n || '').trim() && norm(catOf(x, 'virtud')) === 'sobrenatural');
    habGrid.innerHTML = '';
    let hay = 0;
    habList().forEach((todas, cat) => {
      const list = todas.filter(habVe);
      if (!list.length) return;
      hay += list.length;
      const g = grpOf(cat);
      const cerrado = ax && !ax.libre.has(g) && G_RESTR.includes(g) && !ax.acc.has(g), algunas = cerrado ? list.filter(a => ax.hab.has(tkey(a.n))).map(a => a.n) : [];
      const warn = cat === 'Sobrenaturales' ? (!sup ? 'necesita su virtud' : '') : algunas.length ? 'solo algunas' : cerrado ? 'necesita virtud' : '';
      habGrid.appendChild(h('div', { class: 'hg-h' }, [h('span', { class: 'hg-t' }, [iconoCat(cat), cat]), h('i', { text: 'Nivel' }), ...(conEst ? COLS.map(([t, x]) => h('i', { text: t, title: x })) : [h('i', { text: 'Faltan' }), h('i', { text: 'PX' })]),
        warn ? h('small', { class: 'vtag warn hg-warn', text: warn, title: cat === 'Sobrenaturales' ? 'Cada habilidad sobrenatural necesita su virtud.' : 'Para ' + CLASE_TXT[ax.cls] + ', las habilidades ' + G_TXT[g] + ' necesitan una virtud: ' + G_HOW[g] + '.' + (algunas.length ? ' Las suyas permiten solo: ' + algunas.join(', ') + '.' : '') }) : null]));
      // the trades nobody has are folded away
      const vacio = a => !habQ.trim() && a.oficio && !seasonXp(a.n), ver = verOficios.has(cat), n = list.filter(vacio).length;
      list.filter(a => ver || !vacio(a)).forEach(a => habGrid.appendChild(habCell(a, F, cap, cat)));
      if (n) habGrid.appendChild(h('button', { type: 'button', class: 'btn ghost', 'aria-expanded': ver ? 'true' : 'false', onclick: () => { if (ver) verOficios.delete(cat); else verOficios.add(cat); drawHab(); } }, ver ? 'Ocultar los oficios' : 'Ver los oficios (' + n + ')'));
    });
    hay += drawMae();
    if (!hay) {
      const q = habQ.trim();
      habGrid.appendChild(h('p', { class: 'fh', text: q ? 'Ninguna habilidad se llama así.' : 'Todavía no tiene ninguna habilidad.' }));
      if (q && !habMias) habGrid.appendChild(h('button', { type: 'button', class: 'btn ghost', onclick: () => { addName.value = q; const c = guessCat(q); if (c !== 'Otras') addCat.value = c; addName.focus(); } }, 'Añadir «' + q + '»'));
    }
    if (focusKey) { const t = habGrid.querySelector('.hg-row[data-k="' + focusKey + '"] .hg-px'); if (t) setTimeout(() => t.focus(), 0); }
    refresh();
  }
  // add an ability of one's own: a language, a homeland, a craft…
  const addName = h('input', { type: 'text', list: abDl, 'data-dd': 'hab', id: 'hab-new', placeholder: 'Idioma, tierra, oficio…', 'aria-label': 'Nueva habilidad', autocomplete: 'off' });
  const addCat = sel(ABIL_CATS, 'Idiomas vivos', () => {}, { id: 'hab-new-cat', 'data-dd': 'cat-hab', 'aria-label': 'Categoría de la nueva habilidad' });
  addName.addEventListener('input', () => { const g = guessCat(addName.value); if (g !== 'Otras') addCat.value = g; });
  const doAdd = () => {
    const n = addName.value.trim();
    if (!n) { addName.focus(); return; }
    const k = tkey(n);
    const ya = rowOf(n);
    if (ya && !CAT_OF[k]) ya.cat = addCat.value;   // (one it already has: it moves to the section chosen)
    else if (!ya && !CAT_OF[k]) d.hab.push({ n: n, cat: addCat.value, esp: '', base: 0 });
    addName.value = '';
    habQ = ''; habBusca.value = ''; habMias = false; habSolo.querySelector('input').checked = false;   // (the new one, in sight)
    const r = rowOf(n);
    verOficios.add(r ? r.cat : guessCat(n));
    drawHab(tkey(r ? r.n : n));
  };
  addName.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); doAdd(); } });
  const addRow = h('div', { class: 'hab-add' }, [addName, addCat, h('button', { type: 'button', class: 'btn ghost', id: 'hab-add', onclick: doAdd }, 'Añadir habilidad')]);
  f.appendChild(sec('Habilidades', [regla('Escribe los PX de cada habilidad: el nivel y lo que falta para el siguiente salen solos (nivel L = 5·L·(L+1)/2 px: 1 = 5, 2 = 15, 3 = 30, 4 = 50, 5 = 75). Con Afinidad los PX cuentan ×1,5 y la Maña suma +2 al nivel.' + (entries.length ? ' «Actuales» suma los iniciales, los de las estaciones y el ajuste; − y + cambian el ajuste.' : '')),
    h('div', { class: 'hab-bar' }, [habBusca, habSolo]), habGrid, addRow,
    h('p', { class: 'fh', text: 'La especialidad sale bajo cada habilidad con px. Una vez guardada, solo la puede cambiar el máster.' })], 'hab'));
  // arts
  const showArts = () => isMagic(CLASE[d.tipo]) || ARTS.some(a => numv(d.artes[a]) > 0 || now.arts[a] > 0);
  const artBox = h('div', { class: 'arts-in' + (conEst ? ' con-est' : '') });
  function drawArts() {
    const F = vdEffects(d);
    artBox.innerHTML = '';
    [['Técnicas', ARTS_T], ['Formas', ARTS_F]].forEach(([t, list]) => {
      const g = h('div', { class: 'ag' }, [h('h4', { text: t }), h('div', { class: 'arow head', 'aria-hidden': 'true' }, [h('span')].concat((conEst ? [['Nivel']].concat(COLS) : [['Nivel'], ['PX ini.'], ['Actual']]).map(([t, x]) => h('span', { text: t, title: x || null }))))]);
      list.forEach(a => {
        const on = F.af.art.has(a), b = F.mana.art[a] || 0;
        const act = h('span', { class: 'act-lv' + (b ? ' boost' : '') });
        const lv = h('input', { type: 'number', min: '0', max: '60', inputmode: 'numeric', value: String(artLvl(afXp(numv(d.artes[a]), on))), 'aria-label': 'Nivel inicial de ' + a });
        const px = h('input', { type: 'number', min: '0', inputmode: 'numeric', value: String(numv(d.artes[a])), 'aria-label': 'PX iniciales de ' + a });
        const updAct = () => { const eff = afXp(numv(d.artes[a]), on), L = artLvl(eff + artExtra[a]); act.textContent = String(L + b); act.title = fmt(eff + artExtra[a]) + ' px' + (artExtra[a] ? ' con las estaciones' : '') + (b ? ' · ' + L + ' + ' + b + ' de Maña' : ''); };
        lv.addEventListener('input', () => { const L = Math.max(0, parseInt(lv.value, 10) || 0); d.artes[a] = on ? Math.max(0, Math.ceil((artCost(L) - 0.5) / 1.5)) : artCost(L); px.value = String(d.artes[a]); updAct(); });
        px.addEventListener('input', () => { d.artes[a] = Math.max(0, numv(px.value)); lv.value = String(artLvl(afXp(d.artes[a], on))); updAct(); });
        updAct();
        const tg = [on ? h('small', { class: 'vtag', text: '×1,5', title: 'Afinidad: los px cuentan ×1,5' }) : null, b ? h('small', { class: 'vtag', text: '+' + b, title: 'Maña con ' + a }) : null];
        if (conEst) {
          const c = pxCajas({ n: a, est: artExtra[a], m: on, mana: b, ini: () => d.artes[a], ponIni: v => { d.artes[a] = v; }, aj: () => (d.artesAj || {})[a], nivel: artLvl, coste: artCost, luego: () => {},
            ponAj: v => { const A = Object.assign({}, d.artesAj); if (v) A[a] = v; else delete A[a]; if (Object.keys(A).length) d.artesAj = A; else delete d.artesAj; } });
          c.upd();
          g.appendChild(h('div', { class: 'arow', style: '--a:' + artVar(a) }, [h('span', { class: 'an' }, [a].concat(tg)), c.menos, c.lv, c.mas, ...c.cajas]));
          return;
        }
        g.appendChild(h('div', { class: 'arow', style: '--a:' + artVar(a) }, [h('span', { class: 'an' }, [a].concat(tg)), lv, px, act]));
      });
      artBox.appendChild(g);
    });
  }
  artSec = sec('Artes', [regla('Nivel y PX iniciales: el nivel L de un Arte cuesta L·(L+1)/2 px (5 = 15, 10 = 55, 15 = 120). Con Afinidad los PX cuentan ×1,5 y la Maña suma +3 en «Actual».'), artBox], 'art');
  artSec.hidden = !showArts();
  f.appendChild(artSec);
  // spells
  const dlAlc = datalist('dl-alc', ['Personal', 'Toque', 'Ojo', 'Voz', 'Vista', 'Conexión Arcana'].concat(conAvances([], 'alc').map(y => y[0])));
  const dlDur = datalist('dl-dur', ['Momentáneo', 'Concentración', 'Diámetro', 'Sol', 'Anillo', 'Luna', 'Año'].concat(conAvances([], 'dur').map(y => y[0])));
  const dlObj = datalist('dl-obj', ['Individuo', 'Círculo', 'Parte', 'Grupo', 'Habitación', 'Estructura', 'Límite'].concat(conAvances([], 'obj').map(y => y[0])));
  // and those of the Mysteries and Virtues the sheet has now (rdomisterio.js)
  const ponMisterios = () => { const M = misteriosDe(d); [['dl-alc', 'alc'], ['dl-dur', 'dur'], ['dl-obj', 'obj']].forEach(([id, k]) => { const dl = document.getElementById(id); if (!dl) return;
    dl.querySelectorAll('[data-mist]').forEach(o => o.remove());
    gruposMisterio(M, k).forEach(([o, ps]) => ps.forEach(p => dl.appendChild(h('option', { value: p.n, label: p.n + ' · ' + o.n, 'data-mist': '1' })))); }); };
  // the names to pick from as one writes: not the rituals (they are in the spell window, behind «Mostrar rituales»)
  const dlHech = hechCat().list.length ? datalist('dl-hech', hechCat().list.filter(x => !x.rit).map(x => x.n)) : null;
  /* a name picked from the catalogue fills in what the row is missing */
  function fromCat(x, name) {
    const e = (hechCat().byKey.get(tkey(name)) || [])[0];
    if (!e) return false;
    x.cat = e.id;
    if (!x.tec) x.tec = e.tec;
    if (!x.forma) x.forma = e.forma;
    if ((x.nivel == null || x.nivel === '') && String(e.nivel) !== 'Gen') x.nivel = e.nivel;
    ['alc', 'dur', 'obj'].forEach(k => { if (!x[k]) x[k] = e[k] || ''; });
    if (e.rit && !isRitual(x)) x.ritual = true;
    return true;
  }
/* each spell in a line; pressed, it opens its fields, made only then. The bar over them searches, sorts and filters (saga/filtros.js) */
  const spAbre = new WeakSet(), spPinta = new WeakMap();
  const spLista = lista([{ k: 'Nombre', t: 'texto' }, { k: 'Técnica', t: 'lista' }, { k: 'Forma', t: 'lista' }, { k: 'Nivel', t: 'num' }, { k: 'Maestría', t: 'num' }]);
  function spCampos(x, cuerpo) {
    const nameIn = inp(x.n, v => { x.n = v; if (x.cat && x.cat !== '-') delete x.cat; }, { 'aria-label': 'Hechizo', placeholder: dlHech ? 'Nombre (o elige del catálogo)' : 'Nombre del hechizo', list: dlHech, 'data-dd': 'hechizo' });
    nameIn.addEventListener('change', () => { if (fromCat(x, nameIn.value)) drawSp(); });
    // how its level is made (info.js, spellDiseno): Base + the magnitudes of Range, Duration, Target and complexity.
    // The catalogue gives the base and the complexity; for a spell of one's own (or to correct them) they are written here
    const dzOut = h('span', { class: 'sp-dz-t', 'aria-live': 'polite' });
    const drawDz = () => {
      const dz = spellDiseno(x), nv = String(x.nivel == null ? '' : x.nivel).trim();
      dzOut.textContent = '';
      if (dz.base == null) { dzOut.textContent = String(x.n || '').trim() ? 'Escribe la base de su guía para ver de dónde sale el nivel.' : ''; return; }
      const falta = [[dz.a, 'alcance'], [dz.d, 'duración'], [dz.o, 'objetivo']].filter(([v]) => v == null).map(([, t]) => t);
      if (falta.length) { dzOut.textContent = 'Base ' + dz.base + '; no sé las magnitudes de su ' + falta.join(', ') + '.'; return; }
      const pz = [[x.alc, dz.a], [x.dur, dz.d], [x.obj, dz.o]].map(([t, v]) => (t || '—') + ' +' + v).concat(dz.comp ? ['complejidad ' + sgn(dz.comp) + (dz.compTxt ? ' (' + dz.compTxt + ')' : '')] : []);
      dzOut.append('Base ' + dz.base + ' + ' + dz.mags + (dz.mags === 1 ? ' magnitud' : ' magnitudes') + ' (' + pz.join(', ') + ') = nivel ' + dz.nivel + (nv && Number(nv) !== dz.nivel ? '; en la ficha pone ' + nv + '. ' : '.'));
      if (Number(nv) !== dz.nivel) dzOut.append(h('button', { type: 'button', class: 'lnk', onclick: () => { x.nivel = dz.nivel; drawSp(); } }, 'Poner nivel ' + dz.nivel));
    };
    const cat0 = spellDiseno(Object.assign({}, x, { base: '', comp: '' }));
    const bIn = inp(x.base == null ? '' : x.base, v => { x.base = v; drawDz(); }, { type: 'number', min: '1', inputmode: 'numeric', class: 'sp-dz-n', style: 'width:5.5em;flex:none', 'aria-label': 'Base de ' + (x.n || 'el hechizo'), placeholder: cat0.base != null ? String(cat0.base) : '' });
    const cIn = inp(x.comp == null ? '' : x.comp, v => { x.comp = v; drawDz(); }, { type: 'number', inputmode: 'numeric', class: 'sp-dz-n', style: 'width:5.5em;flex:none', 'aria-label': 'Magnitudes de complejidad de ' + (x.n || 'el hechizo'), placeholder: cat0.base != null ? String(cat0.comp) : '0' });
    cuerpo.appendChild(h('div', { class: 'lrow sp' + (conEst ? ' sin-mae' : '') }, [
      cell('Hechizo', nameIn),
      cell('Técnica', sel([['', '—']].concat(ARTS_T), x.tec, v => { x.tec = v; }, { 'aria-label': 'Técnica' })),
      cell('Forma', sel([['', '—']].concat(ARTS_F), x.forma, v => { x.forma = v; }, { 'aria-label': 'Forma' })),
      cell('Nivel', inp(x.nivel, v => { x.nivel = v; drawDz(); }, { type: 'number', inputmode: 'numeric', 'aria-label': 'Nivel' })),
      conEst ? null : cell('Maestría', inp(x.maestria || '', v => { x.maestria = v; }, { type: 'number', min: '0', max: '10', inputmode: 'numeric', 'aria-label': 'Maestría', placeholder: '0' })),
      cell('Alcance', inp(x.alc, v => { x.alc = v; drawDz(); }, { 'aria-label': 'Alcance', list: dlAlc, 'data-dd': 'alcance' })),
      cell('Duración', inp(x.dur, v => { x.dur = v; drawDz(); }, { 'aria-label': 'Duración', list: dlDur, 'data-dd': 'duracion' })),
      cell('Objetivo', inp(x.obj, v => { x.obj = v; drawDz(); }, { 'aria-label': 'Objetivo', list: dlObj, 'data-dd': 'objetivo' })),
      cell('Notas', inp(x.nota, v => { x.nota = v; }, { 'aria-label': 'Notas' }))].filter(Boolean)));
    // with seasons, its Mastery goes by px, like an Ability
    const mae = conEst ? maePx(x, () => {}) : null;
    if (mae) { cuerpo.appendChild(pxFicha('Maestría', mae)); nameIn.addEventListener('input', mae.upd); mae.upd(); }
    const dom = dominio(x);
    cuerpo.appendChild(dom.el);
    ['input', 'change', 'click'].forEach(ev => cuerpo.addEventListener(ev, dom.pinta));
    cuerpo.appendChild(h('div', { class: 'sp-dz' }, [h('label', null, [h('span', { text: 'Base' }), bIn]), h('label', null, [h('span', { text: 'Complejidad' }), cIn]), dzOut]));
    drawDz();
    // requirements of the spell (Hermetic Spells): the lowest Art of each kind counts
    const reqLista = () => (Array.isArray(x.req) ? x.req : []);
    const reqBox = h('div', { class: 'actions' });
    const drawReq = () => {
      reqBox.replaceChildren(...reqLista().map(a => h('button', { type: 'button', class: 'chip', title: 'Quitar el requisito de ' + a, onclick: () => { x.req = reqLista().filter(y => y !== a); drawReq(); } }, a + ' ×')),
        sel([['', 'Añadir un requisito…']].concat(ARTS_T.concat(ARTS_F).filter(a => !reqLista().includes(a) && a !== x.tec && a !== x.forma)), '', v => { if (v) { x.req = reqLista().concat([v]); drawReq(); } }, { 'data-dd': 'requisito', 'aria-label': 'Añadir un requisito a ' + (x.n || 'el hechizo') }));
    };
    drawReq();
    cuerpo.appendChild(h('details', { class: 'sp-desc', open: reqLista().length ? true : null }, [h('summary', { text: 'Requisitos' + (reqLista().length ? ' (' + reqLista().join(', ') + ')' : '') }), h('p', { class: 'fh', text: 'La mayoría de los hechizos utilizan una combinación de dos Artes: una Forma y una Técnica. Sin embargo, algunos hechizos utilizan más de dos. Debes utilizar el Arte que tenga menor puntuación respecto al requisito, teniendo en cuenta que si el requisito es una Forma solo se comparan las Formas, y si es una Técnica solo se comparan las Técnicas. Los requisitos que aparecen en las estadísticas del hechizo se aplicarán cuando aprendas, inventes o lances el hechizo, pero no se aplicará para determinar la Resistencia Mágica del defensor.' }), reqBox]));
    const catE = spellCat(x);
    const ta = h('textarea', { rows: '3', 'aria-label': 'Descripción de ' + (x.n || 'el hechizo'), placeholder: catE ? 'Se muestra la del manual; escribe aquí solo si en vuestra saga funciona distinto.' : 'Qué hace el hechizo: hace falta si es inventado o de un libro que no está en el catálogo.' });
    ta.value = x.desc || '';
    ta.addEventListener('input', () => { x.desc = ta.value; });
    cuerpo.appendChild(h('details', { class: 'sp-desc', open: String(x.desc || '').trim() ? true : null }, [
      h('summary', { text: String(x.desc || '').trim() ? 'Descripción propia' : catE ? 'Descripción: la del manual, «' + catE.n + '»' : 'Añadir una descripción' }), ta]));
    // a ritual a player picked: waiting for the master, who approves it here (or removes it with ×)
    if (x.pendiente) cuerpo.appendChild(h('p', { class: 'sp-pend' }, [h('span', { text: 'Ritual pendiente de aprobar por el máster.' }),
      S.owner === true ? h('button', { type: 'button', class: 'lnk', onclick: () => { delete x.pendiente; drawSp(); } }, 'Aprobarlo') : null]));
    return nameIn;
  }
  function spCard(x, foco) {
    if (foco) spAbre.add(x);
    const cab = h('button', { type: 'button', class: 'pl-cab' }), cuerpo = h('div', { class: 'pl-cuerpo' });
    const card = h('div', { class: 'pl sp-card' }, [h('div', { class: 'pl-top' }, [cab,
      h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar ' + (x.n || 'hechizo'), onclick: () => { d.hechizos.splice(d.hechizos.indexOf(x), 1); drawSp(); } }, '×')]), cuerpo]);
    const pintaCab = () => {
      const arte = a => (a ? h('span', { class: 'pl-arte', style: '--a:' + artVar(a), text: a }) : null), m = maeNiv(x);
      const mal = !String(x.n || '').trim() ? 'Sin nombre' : !x.tec || !x.forma ? 'Falta la Técnica o la Forma' : '';
      cab.replaceChildren(h('span', { class: 'pl-n' }, [h('b', { text: String(x.n || '').trim() || 'Hechizo nuevo' }), m > 0 ? h('small', { class: 'vtag', text: 'Maestría ' + m }) : null,
        x.pendiente ? h('small', { class: 'vtag warn', text: 'Ritual pendiente' }) : null, mal ? h('small', { class: 'vtag warn', text: mal }) : null,
        h('span', { class: 'pl-d' }, [arte(x.tec), arte(x.forma), h('span', { text: [x.alc, x.dur, x.obj].filter(Boolean).join(' · ') })])]),
        h('span', { class: 'pl-v', text: String(x.nivel == null ? '' : x.nivel).trim() ? 'Nivel ' + x.nivel : '—' }));
    };
    const pinta = () => {
      const si = spAbre.has(x);
      card.classList.toggle('abierta', si); cab.setAttribute('aria-expanded', String(si)); cuerpo.hidden = !si;
      if (si && !cuerpo.firstChild) { const n = spCampos(x, cuerpo); if (foco) setTimeout(() => n.focus(), 0); }
    };
    cab.addEventListener('click', () => { if (spAbre.has(x)) spAbre.delete(x); else spAbre.add(x); pinta(); });
    ['input', 'change', 'click'].forEach(ev => cuerpo.addEventListener(ev, pintaCab));
    ['input', 'change', 'click'].forEach(ev => cuerpo.addEventListener(ev, drawMae));
    spPinta.set(x, () => { foco = false; pintaCab(); cuerpo.replaceChildren(); pinta(); });   // (its Mastery changed in «Habilidades»)
    pintaCab(); pinta();
    return card;
  }
  function drawSp(focusLast) {
    if (focusLast) spLista.limpia();   // (the new one, in sight)
    spLista.pon(d.hechizos.map((x, i) => ({ el: spCard(x, focusLast && i === d.hechizos.length - 1),
      v: { get Nombre() { return x.n; }, get Técnica() { return x.tec; }, get Forma() { return x.forma; }, get Nivel() { return x.nivel; }, get Maestría() { return maeNiv(x) || ''; } } })), 'Todavía no tiene hechizos.');
    drawMae();
    refresh();
  }
  const spBots = h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => (hechCat().list.length ? openSpells() : aMano()) }, 'Elegir hechizos'),
      h('button', { type: 'button', class: 'btn ghost', onclick: () => openGenerador({ master: S.owner === true, pj: d, textoAnadir: 'Añadir a la ficha', alAnadir: x => { d.hechizos.push(x); drawSp(); return true; } }) }, '+ Diseñar un hechizo nuevo')]);
  const aMano = () => { d.hechizos.push({ n: '', tec: '', forma: '', nivel: '', alc: '', dur: '', obj: '', nota: '' }); drawSp(true); };
  /* the window with the whole catalogue: what is ticked there goes onto the sheet at once */
  const isCatOf = (x, e) => x.cat === e.id || (!x.cat && spellCat(x) === e);
  function openSpells() {
    const { teo, cap } = spellCap(d, entries);
    const budget = showRules && isMagic(CLASE[d.tipo]) ? creationCheck(d).spBudget : null;
    openSpellTab({
      list: hechCat().list, teo: teo, cap: cap, budget: budget, aMano: aMano, master: S.owner === true,
      chosen: e => d.hechizos.some(x => isCatOf(x, e)),
      spent: () => d.hechizos.filter(x => String(x.n || '').trim()).reduce((s, x) => s + Math.max(0, numv(x.nivel)), 0),
      toggle: (e, on) => {
        if (on) {
          const x = { n: e.n, tec: e.tec, forma: e.forma, nivel: String(e.nivel) === 'Gen' ? '' : e.nivel, alc: e.alc || '', dur: e.dur || '', obj: e.obj || '', nota: '', cat: e.id };
          if (e.rit) { x.ritual = true; if (S.owner !== true) x.pendiente = true; }   // a player's ritual waits for the master
          d.hechizos.push(x);
        } else {
          const i = d.hechizos.findIndex(x => isCatOf(x, e));
          if (i >= 0) d.hechizos.splice(i, 1);
        }
        drawSp();
      }
    });
  }
  f.appendChild(sec('Hechizos', [showRules ? regla('Magos: 120 niveles al acabar el aprendizaje, y ninguno por encima de Técnica + Forma + Inteligencia + Teoría Mágica + 3. La maestría se paga como una habilidad (1 = 5 px, 2 = 15, 3 = 30); Hechizos dominados da 50 px para ella.') : null, spBots, spLista.el], 'hz'));
  // the rest
  // the wizard's sigil (Magia Hermética, «Improntas»): the same text as in the «Magia» tab of the sheet
  impFld = field('Impronta', h('textarea', { rows: 2, id: 'pj-impronta', placeholder: 'El olor de las flores de azahar, un escalofrío, todo en blanco…', oninput: ev => { d.impronta = ev.target.value; } }, d.impronta || ''),
    '«Todos los hechizos que el magus lanza tienen algo en común, algo que deja claro, para aquellos que lo conozcan, que él fue el lanzador.» Sale en la pestaña Magia de la ficha.', 'w3');
  impFld.hidden = !conImpronta();
  const infCajas = conEst ? pxCajas({ n: 'Informidad', u: 'puntos', est: deEst.inf, m: 1, mana: 0, nivel: abLvl, coste: abCost, luego: () => {},
    ini: () => d.informidad, ponIni: v => { d.informidad = v; }, aj: () => d.informidadAj, ponAj: v => { if (v) d.informidadAj = v; else delete d.informidadAj; } }) : null;
  if (infCajas) infCajas.upd();
  f.appendChild(sec('Otros', [h('div', { class: 'fgrid' }, [
    infCajas ? h('div', { class: 'w3' }, pxFicha('Informidad (puntos)', infCajas)) : field('Informidad (puntos iniciales)', inp(d.informidad || 0, v => { d.informidad = numv(v); }, { type: 'number', id: 'pj-inf', min: '0', inputmode: 'numeric' })),
    field('Puntuación de Confianza', inp(d.confianza != null ? d.confianza : 1, v => { d.confianza = numv(v); }, { type: 'number', min: '0', inputmode: 'numeric' }), 'Normalmente 1. Los grogs no tienen Confianza.'),
    field('Puntos de Confianza', inp(d.confPts != null ? d.confPts : 3, v => { d.confPts = numv(v); }, { type: 'number', min: '0', inputmode: 'numeric' }), 'Se empieza con 3; se gastan para +3 a una tirada.'),
    field('Puntos de Fe', inp(feDe(d).propia, v => { d.fe = numv(v); }, { type: 'number', min: '0', inputmode: 'numeric' }), 'Con la Virtud Fe Verdadera se empieza con 1.'),
    /^(Magus|Maga)$/.test(d.tipo || '') || String(d.cicatrices || '').trim() ? field(/^(Magus|Maga)$/.test(d.tipo || '') ? 'Cicatrices del Crepúsculo' : 'Cicatrices', h('textarea', { rows: 3, oninput: ev => { d.cicatrices = ev.target.value; } }, d.cicatrices || ''), 'Efectos permanentes de un Crepúsculo del mago (como una Virtud o Defecto menor), si los hay.') : null,
    impFld,
    field('Notas: historia, familia, equipo…', h('textarea', { rows: 6, oninput: ev => { d.notas = ev.target.value; } }, d.notas || ''), null, 'w3')])], 'otros'));
  const puntos = showRules ? scrollHint(h('div', { class: 'pj-puntos', 'aria-live': 'polite' })) : null;
  const save = h('button', { type: 'button', class: 'btn', id: 'pj-save' }, orig ? 'Guardar cambios' : 'Crear personaje');
  // a sheet that exists saves itself as it goes (autoGuardado, below): «Cerrar» goes back to it, with what is pending saved first
  let auto = null;
  const salir = ev => {
    if (cancelaEmbed()) { ev.preventDefault(); return; }
    if (!auto) return;
    const m = auto.alCerrar();
    if (m) { ev.preventDefault(); const e = faltaDato(); if (e) { tabs.ir('datos'); falta(e[0], e[1]); } else toast(m); }
  };
  /* what the sheet cannot be saved without: [the field, the reason, its name], or null */
  const faltaDato = () => (!String(d.nombre || '').trim() ? [f.querySelector('#pj-nombre'), 'El personaje necesita un nombre.', 'el nombre'] : !d.genero ? [f.querySelector('#pj-genero'), 'Elige si es hombre o mujer.', 'el género']
    : !(parseInt(d.nacimiento, 10) > 0) ? [f.querySelector('#pj-nac'), 'Escribe su año de nacimiento: de él sale la edad.', 'el año de nacimiento'] : null);
  const motivo = h('button', { type: 'button', class: 'lnk form-motivo', hidden: true, onclick: () => { const e = faltaDato(); if (e) { tabs.ir('datos'); falta(e[0], e[1]); } } });
  let creando = false;
  const pintaCrear = () => { if (orig) return; const e = faltaDato(); save.disabled = !!e || creando; motivo.hidden = !e; motivo.textContent = e ? 'Para crearlo falta ' + e[2] : ''; };
  // the parts, as tabs (steps for a new one), each with its warnings on top
  const PARTES = [['datos', 'Datos', ['datos', 'ret']], ['cr', 'Creación', ['cr']], ['car', 'Características', ['car', 'per']], ['vd', 'Virtudes y defectos', ['vd']], ['hab', 'Habilidades', ['hab']], ['art', 'Artes', ['art']], ['hz', 'Hechizos', ['hz']], ['otros', 'Otros', ['otros']]].filter(p => p[0] !== 'cr' || showRules);
  const cajaAv = {};
  const oculta = { art: () => artSec.hidden, hz: () => !isMagic(CLASE[d.tipo]) && !d.hechizos.length && !tieneDon(d) && !!CLASE[d.tipo] };
  const tabs = montaPestanas({ form: f, pasos: !orig, cabecera: puntos, valida: k => (k === 'datos' ? faltaDato() : null), partes: PARTES.map(([k, t, L]) => {
    cajaAv[k] = h('div', { class: 'cov-avisos' });
    const els = L.map(x => f.querySelector('#fs-' + x)); els[0].querySelector('h3').after(cajaAv[k]);
    return { k: k, t: t, els: els, oculta: oculta[k] };
  }) });
  // the compendium, showing only one type (with the name it gives it)
  const abreVd = (clase, tipo) => openVdTab(Object.assign({}, vdTab, { filtro: { clase: clase, tipo: vdIndex().cats[clase].find(c => norm(c) === tipo) || '' } }));
  const habDe = k => Object.values(ABIL_STD).flat().find(n => tkey(n) === k);
  /* what mends each warning (creation/rules.js, creationCheck: items[].fix): [the button, what it does] */
  const ARREGLOS = {
    don: () => ['Añadir El Don', () => { vdMutate(() => ensureGift(d)); afterVd(); }],
    defherm: () => ['Elegir un defecto hermético', () => abreVd('defecto', 'hermetica')],
    estatus: () => {
      const e = d.tipo === 'Magus' ? vdFind('Hermetic Magus', 'virtud') || vdFind('Magus Hermético', 'virtud') : null;
      return e ? ['Poner ' + vdGen(e.n, d.genero), () => vdTab.toggle(e, true)] : ['Elegir su estatus', () => abreVd('virtud', 'estatus social')];
    },
    aplica: () => ['Elegirlo', () => { d.virtudes.concat(d.defectos).forEach(x => { if (incompleta(x, d.virtudes.includes(x) ? 'virtud' : 'defecto')) vdAbre.set(x, true); }); drawVd(); tabs.ir('vd', () => vdBox.querySelector('.need')); }],
    variante: () => ['Elegir la variante', () => tabs.ir('datos', linSel)],
    lengua: () => { const l = String(d.creacion.lengua || '').trim(); return l ? ['Poner ' + l + ' a 5', () => { const x = rowOf(l); addXp(d, l, 'Idiomas vivos', Math.max(0, 75 - (x ? numv(x.base) : 0))); drawHab(); }] : ['Escribir su lengua', () => tabs.ir('cr', f.querySelector('#cr-lengua'))]; },
    rasgos: () => ['Escribir un rasgo', () => { if (!d.personalidad.length) { d.personalidad.push({ n: '', v: 0 }); drawPers(); } tabs.ir('car', persBox.querySelector('input')); }],
    minimos: () => ['Subirlas a 1', () => { ['parma-magica', 'teoria-magica', 'latin'].map(habDe).filter(Boolean).forEach(n => { const x = rowOf(n); if (!x || numv(x.base) < 5) addXp(d, n, CAT_OF[tkey(n)] || guessCat(n), 5 - (x ? numv(x.base) : 0)); }); drawHab(); }],
    informidad: () => ['Poner 1 punto', () => { d.informidad = 1; const i = f.querySelector('#pj-inf'); if (i) i.value = '1'; refresh(); }]
  };
  const ICO_AV = { error: '✖', aviso: '!' };
  let avAntes = '';
  function pintaAvisos(items) {
    const ks = PARTES.map(p => p[0]).filter(k => !(oculta[k] && oculta[k]())), por = {}, cuenta = {};
    items.forEach(i => { const k = ks.includes(i.k) ? i.k : 'datos'; (por[k] = por[k] || []).push(i); });
    ks.forEach(k => { if (por[k]) cuenta[k] = { n: por[k].length, mal: por[k].some(i => i.n === 'error') }; });
    tabs.avisos(cuenta);
    // (drawn again only when they change: this runs at every key)
    const ahora = JSON.stringify([por, d.tipo, d.genero, d.creacion.lengua]);
    if (ahora === avAntes) return;
    avAntes = ahora;
    Object.keys(cajaAv).forEach(k => cajaAv[k].replaceChildren(...(por[k] || []).sort((a, b) => (a.n === 'error' ? 0 : 1) - (b.n === 'error' ? 0 : 1)).map(i => {
      const fx = i.fix && ARREGLOS[i.fix] ? ARREGLOS[i.fix]() : null;
      return h('div', { class: 'cov-aviso cv-' + i.n }, [h('span', { class: 'cv-ico', 'aria-hidden': 'true', text: ICO_AV[i.n] }), h('div', null, h('p', { text: i.t })), fx ? h('button', { type: 'button', class: 'btn', onclick: fx[1] }, fx[0]) : null]);
    })));
  }
  /* the points, always in sight under the tabs: each one a bar that takes to its part, and how many warnings there are */
  function pintaPuntos(r) {
    const A = { px: 'cr', post: 'cr', ms: 'hz' }, n = r.errors.length, m = r.avisos.length;
    puntos.replaceChildren(...r.lines.map(l => h('button', { type: 'button', class: 'pj-pt st-' + l.st, title: l.l + ': ' + l.txt, onclick: () => tabs.ir(A[l.k] || l.k) }, [h('span', { class: 'pj-pt-l' }, [h('b', { text: l.s }), ' ' + l.short]),
      h('span', { class: 'cv-bar' + (l.st === 'over' ? ' bad' : ''), 'aria-hidden': 'true' }, h('span', { class: 'cv-bar-h', style: 'width:' + (l.m > 0 ? Math.max(0, Math.min(100, l.n / l.m * 100)) : l.n > 0 ? 100 : 0) + '%' }))])),
      n || m ? h('button', { type: 'button', class: 'cc-chip st-' + (n ? 'over' : 'warn'), title: 'Ir al primero', onclick: () => { const p = r.items.find(i => i.n === 'error') || r.items[0]; tabs.ir(p.k, null); } },
        [n ? n + (n === 1 ? ' error' : ' errores') : '', m ? m + (m === 1 ? ' aviso' : ' avisos') : ''].filter(Boolean).join(' · ')) : h('span', { class: 'cc-chip st-ok', text: '✔ Todo cuadra' }));
  }
  const bar = h('div', { class: 'form-bar' }, [...tabs.botones, save, motivo, h('a', { class: 'btn ghost', href: orig ? '#pj--' + id : seccion[1], text: orig ? 'Cerrar' : 'Cancelar', onclick: salir })]);
  // (deleting, away from the bar: at the end of the last part)
  if (orig) f.querySelector('#fs-otros').appendChild(h('div', { class: 'pj-borrar' }, confirmButton('Borrar personaje', entries.length ? 'Pulsa otra vez: se borra con ' + (entries.length === 1 ? 'su estación' : 'sus ' + entries.length + ' estaciones') : 'Pulsa otra vez para borrar', async () => {
    // (no saving in the middle: a save after the delete would bring the sheet back)
    if (auto) { await auto.ya(); await auto.apaga(); auto.estado.remove(); auto.deshacer.remove(); auto = null; }
    if (await borrarPj(id)) location.hash = seccion[1];
    else arranca();
  })));
  f.appendChild(bar);
  // live check
  let rt = null;
  function refresh() { if (persSyncFn) persSyncFn(); clearTimeout(rt); rt = setTimeout(doRefresh, 90); }
  function doRefresh() {
    if (!f.isConnected) return;
    syncCasa();
    pintaSugerido();   // (it follows the concept and the Abilities)
    ponMisterios();
    tabs.pinta();
    pintaCrear();
    if (!orig && !esPnj) { try { const o = clone(d); delete o._retUrl; store(DRAFT_KEY, JSON.stringify(o)); } catch (e) { /* storage unavailable */ } }
    if (!showRules) return;
    const r = creationCheck(d);
    drawPanel(panel, r);
    pintaPuntos(r); pintaAvisos(r.items);
    const byK = {}; r.lines.forEach(l => { byK[l.k] = l; });
    const setMeta = (k, l) => { if (meta[k]) { meta[k].textContent = l ? l.txt : ''; meta[k].className = 'sec-meta' + (l ? ' st-' + l.st : ''); } };
    setMeta('car', byK.car); setMeta('vd', byK.vd); setMeta('hab', byK.px); setMeta('art', byK.px); setMeta('hz', byK.hz);
  }
  f.addEventListener('input', refresh);
  f.addEventListener('change', refresh);
  // the virtues and flaws as stored: what they grant is added on the first drawing, and that is a change to save
  const vd0 = orig ? clone({ virtudes: d.virtudes, defectos: d.defectos }) : null;
  drawVd(); drawHab(); drawArts(); drawSp();
  // the sheet as this form opened it: on save, what the form did not change is taken from the latest copy instead
  // (after each automatic save, the sheet as it was saved)
  let start = orig ? Object.assign(clone(d), vd0) : null;
  // the sheet to store, from the form
  function salida(pid, name) {
    const out = clone(d);
    delete out._retUrl;
    if (!out.lugar && esPnj) delete out.lugar;   // (a PJ's '' is «Sin alianza», chosen)
    out.nombre = name;
    // abilities without px or specialty are not stored when the sheet lists them anyway (standard ones, or learnt in a season)
    out.hab = out.hab.filter(x => String(x.n || '').trim()).map(x => ({ n: String(x.n).trim(), cat: catHab(x.n, x.cat), esp: String(x.esp || '').trim(), base: numv(x.base), ...(numv(x.aj) ? { aj: numv(x.aj) } : {}) }))
      .filter(x => x.base > 0 || x.aj || x.esp || x.cat !== guessCat(x.n) || !(CAT_OF[tkey(x.n)] || now.hab.some(y => y.implicit && tkey(y.n) === tkey(x.n))));
    out.hechizos = out.hechizos.filter(x => String(x.n || '').trim()).map(x => { const m = Math.max(0, Math.round(numv(x.maestria))); const o = Object.assign({}, x); if (Array.isArray(o.req) && !o.req.length) delete o.req; if (m) o.maestria = m; else delete o.maestria; ['maestriaMas', 'maestriaAj'].forEach(k => { if (!numv(o[k])) delete o[k]; }); if (Array.isArray(o.domEsp) && o.domEsp.length && maeNiv(x)) o.domEsp = o.domEsp.slice(); else delete o.domEsp; if (String(o.desc || '').trim()) o.desc = String(o.desc).trim(); else delete o.desc; return o; });
    if (out.impronta != null) out.impronta = String(out.impronta).trim();
    out.virtudes = cleanVd(out.virtudes);
    out.defectos = cleanVd(out.defectos);
    out.personalidad = (out.personalidad || []).filter(t => String(t.n || '').trim()).map(t => (t.auto === 'vd' ? { n: String(t.n).trim(), v: numv(t.v), auto: 'vd', vd: t.vd } : { n: String(t.n).trim(), v: numv(t.v) }));   // (auto: the trait a Personality Flaw made)
    out.tam = numv(out.tam);
    ARTS.forEach(a => { out.artes[a] = numv(out.artes[a]); });
    CHARS.forEach(n => { out.car[n] = numv(out.car[n]); });
    // others may have written to this sheet while the form was open (wounds and fatigue, the shape, a spell from the
    // catalogue): keep their changes in every field this form left as it found it
    const live = orig && S.pj[pid];
    if (live) {
      const same = k => JSON.stringify(d[k]) === JSON.stringify(start[k]);
      Object.keys(Object.assign({}, live, start)).forEach(k => {
        if (k === 'actualizado' || k === 'por' || !same(k)) return;
        if (k in live) out[k] = clone(live[k]); else delete out[k];
      });
      // a ritual already saved that is no longer in the latest copy was removed by someone else (the master rejected it):
      // it does not come back because this form also touched the spells
      if (!same('hechizos')) {
        const kr = s => s.cat || tkey(s.n || ''), had = new Set((start.hechizos || []).filter(s => s && isRitual(s)).map(kr)), now2 = new Set((live.hechizos || []).filter(Boolean).map(kr));
        out.hechizos = (out.hechizos || []).filter(s => !(s && isRitual(s) && had.has(kr(s)) && !now2.has(kr(s))));
      }
    }
    // El Don without a value (older sheets): always free, also when the rest of the virtues come from the live copy
    (out.virtudes || []).forEach(x => { if (x && !x.valor && vdFx(x, 'virtud') === 'don') x.valor = 'Gratuita'; });
    // a player's new character starts unpublished: only they and the master see it until they publish it (api/lib.php, leer)
    if (!orig && S.owner !== true) out.publicado = false;
    // a new PNJ is the master's: only they see it until they publish it from its sheet
    if (!orig && esPnj) out.publicado = false;
    // a ritual a player adds (from the window, the catalogue or by hand) waits for the master's approval (saga/rituales.js);
    // the ones the sheet already had, approved, stay as they were
    if (S.owner !== true) {
      const prev = ((orig && S.pj[pid]) || {}).hechizos || [], k = s => s.cat || tkey(s.n || '');
      (out.hechizos || []).forEach(s => {
        if (!s || !isRitual(s)) return;
        const p = prev.find(y => y && k(y) === k(s));
        if (!p || p.pendiente) s.pendiente = true;
      });
    }
    return out;
  }
  save.addEventListener('click', async () => {
    const name = String(d.nombre || '').trim();
    const err = faltaDato();
    if (err) { tabs.ir('datos'); falta(err[0], err[1]); return; }
    const pid = id || newId(name);
    const out = salida(pid, name);
    const sinForma = await formasDeVirtudes(out);   // (the animal of a Cambiapieles has its form: saga/cambiaformas.js)
    creando = true; save.disabled = true;
    const ok = await dbWrite(() => S.db.doc('personajes/' + pid).set(stamp(out, !orig)), orig ? 'Ficha guardada' : esPnj ? 'PNJ creado: solo lo ves tú hasta que lo publiques' : out.publicado === false ? 'Personaje creado: solo lo veis tú y el máster hasta que lo publiques' : 'Personaje creado');
    creando = false; save.disabled = false;
    if (ok && sinForma.length) toast('«' + sinForma.join('», «') + '» no está en el Bestiario: su forma solo lleva el nombre; el máster puede completar su Tamaño, Características y armas.');
    if (ok) {
      if (!orig && !esPnj) store(DRAFT_KEY, null);
      localPut('pj', pid, out);
      // the role chosen for a new one, now that it exists
      const a = !orig && rolNuevo ? alDelRol() : null;
      if (a) {
        creando = true; save.disabled = true;
        if (!(await ponRol(a, pid, rolNuevo))) toast('El personaje se ha creado, pero no se ha podido asignar su rol: prueba en «Asignar personajes».');
        creando = false; save.disabled = false;
      }
      if (!orig && avisaEmbed(pid, out)) return;   // (created in the covenant editor's frame: it goes into the covenant)
      // a PNJ asked for from a game goes into it, and the master goes back to the game (saga/partidas.js)
      if (!orig && esPnj) {
        const m = await import('../saga/partidas.js'), par = m.partidaDelPnj();
        if (par && await m.pnjEnPartida(par, pid, out, true)) { location.hash = '#master--galeria--' + par; return; }
      }
      location.hash = '#pj--' + pid;
    }
  });
  page.appendChild(f);
  // a sheet that exists: each change is saved a moment after it is made, on the same document, with no message each time
  // (a new one is still made with «Crear personaje», and its draft stays in this browser until then)
  function arranca() {
    if (!orig) return;
    auto = autoGuardado({
      caja: f,
      // (_retUrl and _otra are only for the form: left out, with no copy of the sheet each time)
      foto: () => JSON.stringify(d, (k, v) => (k === '_retUrl' || k === '_otra' ? undefined : v)),
      valida: faltaDato,
      guardar: async () => {
        // someone else deleted the sheet meanwhile: it is not made again
        if (!S.pj[id]) { if (auto) auto.apaga(); toast('Otra persona lo ha borrado.'); location.hash = seccion[1]; return false; }
        const hecho = clone(d), out = salida(id, String(d.nombre || '').trim());
        const sinForma = await formasDeVirtudes(out);
        if (sinForma.length) toast('«' + sinForma.join('», «') + '» no está en el Bestiario: su forma solo lleva el nombre; el máster puede completar su Tamaño, Características y armas.');
        if (!(await dbWrite(() => S.db.doc('personajes/' + id).set(stamp(out, false)), null))) return false;
        localPut('pj', id, out);
        start = hecho;
        return true;
      },
      rutas: ['personajes/' + id],
      // drawn again from what is saved (after «Deshacer»): the same scroll and field
      recargar: () => {
        const y = window.scrollY, L = [...f.querySelectorAll('input, select, textarea, button')], i = L.indexOf(document.activeElement);
        dejaEn(tabs.actual());
        viewEditor(id);
        window.scrollTo(0, y);
        const nf = document.getElementById('pj-form'), L2 = nf ? [...nf.querySelectorAll('input, select, textarea, button')] : [];
        if (i >= 0 && L2[i]) L2[i].focus({ preventScroll: true });
      },
      cierra: () => { location.hash = '#pj--' + id; },
      boton: save
    });
    // (the page has no window footer: how it goes is said in the bar at the bottom)
    bar.append(auto.deshacer, auto.estado);
  }
  arranca();
  document.title = (orig ? 'Editar ' + orig.nombre : nuevoTxt) + ' — Europa Mítica';
}
function drawPanel(panel, r) {
  const det = panel.querySelector('details'), abierto = !det || det.open;   // (it stays as the user left it)
  panel.innerHTML = '';
  panel.appendChild(h('div', { class: 'cc-lines' }, r.lines.map(l => h('div', { class: 'cc-line st-' + l.st }, [h('span', { class: 'l', text: l.l }), h('span', { class: 'v', text: l.txt }),
    h('span', { class: 'm', text: l.st === 'over' ? 'te pasas' : l.st === 'under' ? 'sin gastar del todo' : 'justo' })]))));
  // each source of experience, its rule, how much of it is used and on what; and what no source may pay for
  const rep = (r.reparto || []).map(p => h('li', { class: 'cc-src' + (p.used < p.px ? (p.regla ? ' left' : ' free') : '') }, [
    h('div', { class: 'cc-src-h' }, [h('b', { text: p.n }), h('span', { class: 'cc-src-n', text: p.used + ' / ' + p.px + ' px' })]),
    h('small', { text: p.regla ? 'Solo para ' + p.regla + '.' : 'Sin restricción: Artes y habilidades.' }),
    p.items.length ? h('span', { class: 'cc-src-i', text: p.items.map(([n, px]) => n + ' ' + px).join(' · ') }) : null]));
  if (r.sinOrigen && r.sinOrigen.length) rep.push(h('li', { class: 'cc-src over' }, [h('div', { class: 'cc-src-h' }, [h('b', { text: 'Sin origen válido' }),
    h('span', { class: 'cc-src-n', text: r.sinOrigen.reduce((s, t) => s + t.px, 0) + ' px' })]),
    h('small', { text: 'Ninguna fuente de experiencia puede pagar estos px con sus reglas: quítalos o cámbialos de sitio.' }),
    h('span', { class: 'cc-src-i', text: r.sinOrigen.map(t => t.n + ' ' + t.px).join(' · ') })]));
  panel.appendChild(h('details', { class: 'cc-more', open: abierto ? true : null }, [h('summary', { text: 'De dónde sale cada px' }),
    h('ul', { class: 'cc-srcs' }, rep),
    h('ul', null, (r.spBudget ? [h('li', { text: 'Hechizos: ' + r.spBudget + ' niveles' })] : []).concat(r.shared ? [h('li', { text: 'Años tras el Guantelete: ' + r.shared + ' puntos para PX o niveles de hechizo (30 por año)' })] : [],
      r.msBonus ? [h('li', { text: 'Hechizos dominados: ' + r.msBonus + ' px para maestría de hechizos' })] : [],
      [h('li', { text: 'Límite de habilidad por edad: ' + r.cap + (r.age != null ? ' (' + r.age + ' años)' : '') + '; ' + (r.cap + 2) + ' con Afinidad' })])),
    h('p', { class: 'fh', text: 'Los px de la ficha se reparten solos entre las fuentes, primero las que tienen regla: así cada fuente solo paga lo que sus reglas permiten.' }),
    h('p', { class: 'fh', text: 'Reglas de creación de Ars Magica 5.ª edición (capítulos 3 y 4) y, para aprendices, del suplemento Apprentices. Los paquetes de infancia salen de tu Excel.' })]));
}
/* childhood packages from the saga's Excel: slots resolve to this character's language and homeland */
function slotName(d, slot) {
  const cr = d.creacion;
  return slot === 'lengua' ? (cr.lengua || 'Lengua materna') : slot === 'lengua2' ? 'Segundo idioma' : slot === 'tierra' ? (cr.tierra || 'Tierra natal') : slot === 'tierra2' ? 'Región vecina' : '';
}
function addXp(d, n, cat, px) {
  let row = d.hab.find(x => tkey(x.n) === tkey(n));
  if (!row) { row = { n: n, cat: cat, esp: '', base: 0 }; d.hab.push(row); }
  row.base = Math.max(0, numv(row.base) + px);
  return row;
}
function dropEmpty(d, names) {
  const ks = names.map(tkey);
  d.hab = d.hab.filter(x => !(numv(x.base) <= 0 && !numv(x.aj) && !String(x.esp || '').trim() && ks.includes(tkey(x.n))));
}
function applyPreset(d, name) {
  const cr = d.creacion;
  const old = cr.infAplicada || [];
  old.forEach(it => addXp(d, it.n, 'Otras', -it.px));
  dropEmpty(d, old.map(it => it.n));
  cr.infAplicada = [];
  cr.infancia = name || '';
  const p = PRESETS().find(x => x.n === name);
  const natName = cr.lengua || 'Lengua materna';
  if (p) {
    if (cr.nativaAuto) { addXp(d, natName, 'Idiomas vivos', -75); dropEmpty(d, [natName]); cr.nativaAuto = false; }
    p.items.forEach(it => {
      const n = it.slot ? slotName(d, it.slot) : it.n;
      addXp(d, n, it.cat, it.px);
      cr.infAplicada.push({ n: n, px: it.px, slot: it.slot || '' });
    });
  } else if (cr.lengua && !cr.nativaAuto) { addXp(d, natName, 'Idiomas vivos', 75); cr.nativaAuto = true; }
}
function renameSlot(d, slot, oldVal, newVal) {
  const cr = d.creacion;
  const def = slot === 'lengua' ? 'Lengua materna' : 'Tierra natal';
  const from = oldVal || def, to = newVal || def;
  if (tkey(from) !== tkey(to)) {
    const row = d.hab.find(x => tkey(x.n) === tkey(from)), dest = d.hab.find(x => tkey(x.n) === tkey(to));
    // the new name is already on the sheet: its row takes this one's px, so the package's px stay where it will look for them
    if (row && dest && row !== dest) { dest.base = numv(dest.base) + numv(row.base); if (numv(row.aj)) dest.aj = numv(dest.aj) + numv(row.aj); if (!dest.esp && row.esp) dest.esp = row.esp; d.hab.splice(d.hab.indexOf(row), 1); }
    else if (row) row.n = to;
    (cr.infAplicada || []).forEach(it => { if (it.slot === slot) it.n = to; });
  }
  if (slot === 'lengua' && newVal && !cr.infancia && !cr.nativaAuto && !d.hab.some(x => tkey(x.n) === tkey(newVal))) { addXp(d, newVal, 'Idiomas vivos', 75); cr.nativaAuto = true; }
  // the homeland's Area Lore shows among the abilities, ready for its px
  if (slot === 'tierra' && newVal && !d.hab.some(x => tkey(x.n) === tkey(newVal))) d.hab.push({ n: newVal, cat: 'Conocimientos de área', esp: '', base: 0 });
}
export { viewEditor };
