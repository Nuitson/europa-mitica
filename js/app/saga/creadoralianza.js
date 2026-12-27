/* El creador y editor de alianzas, uno solo: la de la saga (saga/estado → ficha) y las demás (alianzas/{id}), crear y editar.
   Una ventana ancha con pestañas (una alianza nueva, por pasos): «Plantilla» (ejemplos del libro básico, situaciones de «Alianzas»,
   homebrew o una alianza de un libro de Tribunal; pregunta antes de borrar nada), «Principal» (nombre, Tribunal, relación con la
   saga, recursos de partida, Puntos de Construcción y nivel de poder), «Datos» (fundación, lugar, aura, reputaciones, tierras,
   notas), «Habitantes» (magi, compañeros, grogs y seres mágicos, en su hoja de Habitantes, con lo que cuesta cada uno, y las filas de
   Especialistas y Personal), «Recursos» (Ventajas y Trabas), «Biblioteca» (summae, tractatus y textos de laboratorio), «Vis y objetos
   encantados», «Tesorería» (dinero, construcción y otros) y las notas del máster: el reparto de los Puntos de Construcción, por partes. Los editores grandes (Ventajas y Trabas, Puntos de construcción, cambio en juego,
   calendario) se abren encima, ya sobre la alianza que se edita (alianzactx.js). */
import { lista } from './filtros.js';
import { arteDeTexto } from './imagenarte.js';
import { ABBR, apaga, artOf, artVar, ARTS, ARTS_F, ARTS_T, h, norm, R } from '../base.js';
import { S } from './state.js';
import { AURA_TIPOS, canWrite, curSeason, esMagico as objMagico, isRitual, newId, numv, puede, reservaVis, visAnual } from './rules.js';
import { confirmButton, confirmar, dbWrite, falta, field as campo, inp, localDel, localPut, openModal, sel, stamp, toast } from './core.js';
import { detalleSituacion } from '../situacion.js';
import { auraCtx, usaAjena } from './alianzactx.js';
import { calcFin, calcHab, graficoHabitantes, movimientos, normalizaHojas, personaDe, reservaPorArte } from './alianzahojas.js';
import { PC_CATS, pcFila } from './pcedit.js';
import { nodosDinero, nodosVis } from './graficasalianza.js';
import { edificiosEsperados, esTierraFila, faltanGrogsDe, fuentesEsperadas, ingresosPendientes, CAT_FUENTE, ROL_ESP, ROLES_VT, rolesFaltan, VIS_VT } from './reglasalianza.js';
import { auraVis } from './auravis.js';
import { asientoDe } from './aura.js';
import { mezclaTxt, zonaDe } from './nombreslengua.js';
import { AEGIS_NIVEL, compruebaAegis, creaTextoAegis, esAegis, magnitudDe, nivelAegis, permanentes, visPermanentes } from './aegis.js';
import { botonImg, campoImg, guardaImagen, imgFila, miniatura, miniFila, retratoDe } from './imagenes.js';
import { panelViabilidad } from './alianzaviabilidad.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { writeEstado } from './seasons.js';
import { bookCovs, covenantsOf, libroF, sagaCov, sagaTrib, TRIBUNALES, tribName } from './covenant.js';
import { aplicaPregen, balance, completaVT, cargar, cargarHb, cargarLibGen, coordsFld, datos, EJEMPLOS, ESTADOS_AL, fichaDe, fichaVacia, filas, guarda, hbAlianzas, hbAlianzasOn, libGen, nivelDe,
  openCalendario, openCambio, openVT, PAQUETES, PODER, puntoPartida, RELACIONES, situacion, vtVista } from './alianza.js';

const ESTACIONES = ['Primavera', 'Verano', 'Otoño', 'Invierno'];
// the tab «Habitantes»: [group of the sheet of inhabitants, title, button]
// a magus of the old «Magi que importan» or of a Tribunal book, as a row of the sheet of inhabitants; an apprentice (apr: its master) goes to «Aprendices»
const personaLegado = m => {
  const n = String(m[0] || '').trim(), casa = String(m[1] || '').trim();
  if (m.apr != null) return { g: 'aprendices', n: n, ocu: 'Aprendiz' + (m.apr ? ' de ' + m.apr : '') + (casa ? ' (' + casa + ')' : '') };
  return { g: 'consejo', n: n, ocu: 'Magus' + (casa ? ' de ' + casa : '') };
};
const GRUPOS_PJ = [['consejo', 'Magos'], ['companeros', 'Compañeros'], ['turba', 'Grogs'], ['animales', 'Seres mágicos']];
/* the role of a grog is its group in the sheet of inhabitants (a servant counts with the servants…); a companion keeps its group and
   its role (rol) only counts it with the grogs, servants or carters the covenant needs (calcHab) */
// (a craftsman is a specialist: the old group «artesanos» of the sheet shows as one)
const ROL_GROG = [['turba', 'Guerrero'], ['sirvientes', 'Sirviente'], ['transportistas', 'Transportista'], ['jornaleros', 'Jornalero'], ['especialistas', 'Especialista']];
const ES_GROG = new Set(ROL_GROG.map(r => r[0]).concat(['artesanos']));
const ROL_COMP = [['', 'Sin rol'], ['turba', 'Guerrero'], ['sirvientes', 'Sirviente'], ['transportistas', 'Transportista'], ['especialistas', 'Especialista']];
// only a specialist costs Build Points («Alianzas», p. 57: the characters made as grogs or companions are not bought with them)
const esEsp = p => p.g === 'especialistas' || p.g === 'artesanos' || (p.g === 'companeros' && p.rol === 'especialistas');
// what the character creator (saga/nuevo.js) starts with for each group: [role, being, the words of the window]; a PNJ for another covenant
const CREA = { consejo: ['magus', 'humano', 'un mago'], companeros: ['companero', 'humano', 'un compañero'], turba: ['grog', 'humano', 'un grog'], animales: ['companero', 'magica', 'un ser mágico'] };
// the core book's building, on every covenant from its start (a row of «Tierras y posesiones»; the master deletes it if not)
const EDIFICIO = ['Edificio de piedra de la alianza', '', '', 'Con habitaciones para los magi y los demás habitantes, apartado de la sociedad mundana. Es difícil asaltarlo, pero no aguantaría un asalto militar a gran escala sin magia.'];
// the fields of the editor go without the line of help under them (the master asked for it: the label says enough)
const field = (label, ctl, hint, cls) => campo(label, ctl, null, cls);
const sec = (titulo, abierta, nodos) => h('details', { class: 'vdr cov-sec', open: abierta ? true : null }, [h('summary', { text: titulo }), h('div', { class: 'cov-sec-b' }, nodos.filter(Boolean))]);
const tribCorto = k => tribName(k).replace(/^(el|los) /, '').replace(/^./, m => m.toUpperCase());
const sinTilde = s => norm(String(s || '')).replace(/[^a-z0-9]+/g, ' ').trim();

/* the covenants of the Tribunal books, for «Empezar desde» and for the warning of a name that is already there */
const deLibros = () => bookCovs().slice().sort((a, b) => String(a.n).localeCompare(String(b.n), 'es'));
// what a book's box says of a covenant, for the form: the Tribunal, the aura, the year and the season, when it gives them
function datosDeLibro(b) {
  const ficha = Object.fromEntries((b.ficha || []).map(([k, v]) => [sinTilde(k), String(v)]));
  const num = v => { const m = /\d+/.exec(v || ''); return m ? Number(m[0]) : ''; };
  const est = ESTACIONES.find(e => new RegExp(e, 'i').test(Object.entries(ficha).filter(([k]) => /estacion|fundacion/.test(k)).map(x => x[1]).join(' '))) || '';
  const fund = Object.entries(ficha).filter(([k]) => /fundacion|fundada|ano/.test(k)).map(([, v]) => num(v.replace(/(Primavera|Verano|Otoño|Invierno)/i, ''))).find(Boolean) || '';
  // «Magi inferiores (Tribunal de Iberia) 3; Traicioneros (Flambeau de Iberia) 2» → rows [reputation, level]
  const reps = String(ficha.reputaciones || '').split(/;\s*/).map(t => /^(.*\S)\s+(\d+)$/.exec(t.trim())).filter(Boolean).map(m => [m[1], m[2]]);
  const magi = (b.magos || []).filter(m => m && m.n).map(m => [m.n, m.casa || '']);
  // (its sheet for the generator, when it has one, gives what the box does not: the season, the year, or the Magic aura where the box gives another)
  const g = libGen(b.id) || {};
  return { n: b.n, trib: b.trib, aura: g.aura != null ? g.aura : num(ficha.aura), fundada: fund || g.fundada || '', estacion: est || g.estacion || '', ruinas: !!b.estado, reps: reps, magi: magi };
}

/* opts: id = 'propia' (the saga's covenant), the id of another one (to edit it) or none (a new one); trib: the Tribunal a new one
   starts with; onSaved(id): what to do with a new one (the lists of «Otras alianzas» add it) */
async function abrirCreador(opts) {
  opts = opts || {};
  if (!(opts.id === 'propia' ? puede('ficha') : puede('alianzas', opts.id ? Object.assign({ _id: opts.id }, S.al[opts.id]) : null))) { toast('El máster no deja cambiar las alianzas.'); return; }
  const propia = opts.id === 'propia', nueva = !opts.id, id = propia || nueva ? null : opts.id;
  if (id && !S.al[id]) { toast('Esta alianza ya no está en la saga.'); return; }
  try { await cargar(); } catch (e) { toast('No se han podido cargar los datos de «Alianzas»: salen solo los campos básicos.'); }
  if (hbAlianzasOn()) try { await cargarHb(); } catch (e) { /* only the book's */ }
  for (let i = 0; i < 15 && !bookCovs().length; i++) await new Promise(r => setTimeout(r, 100));   // the books of the Tribunals load the first time
  usaAjena(id);
  const D = datos(), hbL = hbAlianzas(), anio = Number(curSeason()[0]) || 0;
  // the working copies: the sheet and the data of the covenant that are not in the sheet
  const f = nueva ? fichaVacia() : fichaDe(id);
  const ex = id ? S.al[id] : {};
  const d = Object.assign({ n: propia ? sagaCov().n : '', tribunal: propia ? sagaTrib() : (opts.trib || sagaTrib()), relacion: '', porque: '', estadoAl: 'activa', etiquetas: [], nmagi: '', magi: [], notasM: '', aura: '' }, ex);
  d.magi = (d.magi || []).map(m => [m[0] || '', m[1] || '']); d.etiquetas = (d.etiquetas || []).slice();
  // a new covenant starts as the core book says, already in the form: its building and an aura of 3 (the master deletes what he does not want)
  if (nueva) { f.tierras.push(EDIFICIO.slice()); if (d.aura === '' || d.aura == null) d.aura = 3; }
  else { usaAjena(id); d.aura = auraCtx(); }   // (its aura now: the last year of its history, as the sheets use it)
  // (the books and texts of the resources are not made with the covenant: rows to link by hand, or «Generar la biblioteca al azar…» later)
  const tpl = { origen: '', sit: '', nivel: '', estacion: '', libros: 'azar', desdeLibro: null };
  // (a covenant that exists saves itself as it goes: autoGuardado, at the end; what is pending is saved as the window closes)
  let auto = null, plantillaYa = null;
  const guard = () => (auto ? auto.alCerrar() : '');
  let recPc = null, recTocado = false;   // another covenant's reparto as it is in the tab «Biblioteca» and the others (below)
  let recNuevos = { libros: [], textos: [] };   // the books and texts added to another covenant, saved with its reparto
  const body = [];

  // ----- the counter of Build Points and the viability check: on the saved sheet (the big editors save apart) or, for a new one, the draft
  const viab = panelViabilidad(() => {
    // (the saved sheet comes as a fresh copy: viabilidad does not copy it again)
    const g = nueva ? Object.assign({}, f) : Object.assign((usaAjena(id), fichaDe(id)), { _copia: true });
    if (f.poder) g.poder = f.poder;
    if (PAQUETES[tpl.nivel]) {
      // resources chosen but not saved yet: their rows, still to make (nothing spent), and their total
      const paq = PAQUETES[tpl.nivel];
      g.pc = paq.pc.map(r => r.slice(0, 3));
      g._filas = g.pc.map(r => ({ cat: r[0], pts: numv(r[2]) || 0, plan: false }));
      g.presupuesto = totalPaq(tpl.nivel);
    } else if (propia) g.pc = f.pc;   // (the rows as they are in the tab «Recursos»)
    else if (id) {
      // another covenant keeps its rows in its resources (alianzarecursos.js), here as they are in the tab «Recursos»: a row of a book or
      // text counts once it is made (its key)
      const rec = S.al[id] && S.al[id].rec, filas = recPc || ((rec || {}).pc || []);
      g.pc = filas.map(r => r.slice(0, 3));
      g._filas = filas.map(r => ({ cat: String(r[0] || '').trim() || 'Otros', pts: numv(r[2]) || 0, plan: false }));
    }
    if (!propia && numv(f.presupuesto) > 0) g.presupuesto = f.presupuesto;
    return g;
  });
  body.push(viab.el);

  // ----- Plantilla ('Empezar desde' in a new one)
  const detTpl = h('div', { class: 'sit-box', 'aria-live': 'polite' }), notaTpl = h('div', { class: 'tpl-trae', 'aria-live': 'polite' });
  const estSel = sel([['', '—']].concat(ESTACIONES), f.estacion || '', v => { f.estacion = v; tpl.estacion = v; });
  const fundIn = inp(f.fundada, v => { f.fundada = v; avisoPoder(); }, { type: 'number', inputmode: 'numeric' });
  let auraTocada = false, regioTocada = false;
  const auraIn = inp(d.aura, v => { d.aura = v; auraTocada = true; }, { type: 'number', min: '0', inputmode: 'numeric', placeholder: '3' });
  const nameIn = inp(d.n, v => { d.n = v; avisoDup(); }, { placeholder: 'Jaferia, Barcelona…', maxlength: '80', disabled: propia ? true : null });
  const tribImg = h('img', { class: 'trib-img', alt: '', width: '120', height: '120' });   // (the tribunal as a map, with its outline)
  const pintaTribImg = () => { tribImg.src = 'img/tribunales/' + d.tribunal + '.svg'; tribImg.alt = 'Mapa del tribunal'; };
  const tribSel = sel(TRIBUNALES, d.tribunal, v => { d.tribunal = v; pintaTribImg(); pintaGente(); });
  pintaTribImg();
  /* the Build Points the covenant has (f.presupuesto): a new one needs them, from its resources (which put their total) or written by hand */
  const totalPaq = k => PAQUETES[k].pc.reduce((t, r) => t + (numv(r[2]) || 0), 0);
  const presIn = inp(f.presupuesto, v => { f.presupuesto = v; viab.pinta(); }, { type: 'number', min: '1', inputmode: 'numeric', placeholder: '200, 800, 2000…' });
  const presFld = propia ? null : field('Puntos de Construcción', presIn, null, nueva ? 'req' : '');
  // what the chosen template will put when the covenant is saved, as a short list
  function pintaTpl() {
    if (PAQUETES[tpl.nivel] && !propia) { f.presupuesto = totalPaq(tpl.nivel); presIn.value = f.presupuesto; presIn.dispatchEvent(new Event('change')); }
    if (PAQUETES[tpl.nivel] && !aegisTocado && !propia && (nueva || !nivelAegis(f))) { f.aegis = 'Nivel ' + AEGIS_NIVEL[tpl.nivel]; aegisIn.value = String(AEGIS_NIVEL[tpl.nivel]); pintaAegisVis(); }
    if (PAQUETES[tpl.nivel]) { f.poder = PAQUETES[tpl.nivel].poder; poderSel.value = f.poder; avisoPoder(); }   // (the resources bring their level of power)
    const s = situacion(tpl.sit), paq = PAQUETES[tpl.nivel];
    detTpl.replaceChildren(...(s && D ? [detalleSituacion(s, D)] : []));
    // what the template has to spend, in its own box, under its description (what else it puts the box already shows)
    const det = detTpl.querySelector('.sit-det'), dsc = det && det.querySelector('.sit-d');
    if (det && paq) det.insertBefore(h('div', { class: 'sit-col sit-pc' }, [h('b', { text: 'Puntos de Construcción · ' + totalPaq(tpl.nivel) }),
      h('p', { text: 'Recursos de partida ' + paq.n.replace(/ \(.*\)$/, '').toLowerCase() + ', nivel de poder ' + paq.poder.toLowerCase() + '.' })]), dsc ? dsc.nextSibling : det.firstChild);
    notaTpl.replaceChildren();   // (no warning: the box of the template already shows what it puts)
    viab.pinta();
  }
  // what a template would set, without touching anything yet
  function planDe(valor) {
    const [k, v] = String(valor || '').split(/:(.*)/);
    const p = { origen: valor, sit: '', nivel: '', estacion: '', libro: null, b: null };
    if (k === 'ej') {
      const x = EJEMPLOS[Number(v)], i = D ? D.situaciones.findIndex(s => s.n === x.sit) : -1;
      p.sit = i >= 0 ? String(i) : ''; p.nivel = x.nivel; p.estacion = x.est;
    } else if (k === 'sit') {
      p.sit = v; const s = situacion(v); if (s && s.estacion) p.estacion = s.estacion;
    } else if (k === 'hb') {
      p.sit = 'hb:' + v; const s = situacion(p.sit); if (s && s.estacion) p.estacion = s.estacion;
    } else if (k === 'libro') {
      p.b = deLibros().find(x => x.id === v) || null; p.libro = p.b && datosDeLibro(p.b);
      if (p.libro && p.libro.estacion) p.estacion = p.libro.estacion;
      if (p.b && libGen(p.b.id)) p.sit = 'lib:' + p.b.id;   // (its sheet made from the book's text, when there is one)
    }
    return p;
  }
  /* what a template or a level of resources would delete or change of what the covenant already has (saved or written in this window):
     a list for the window that asks first */
  function perdidas(p) {
    const out = [], vacio = v => String(v == null ? '' : v).trim() === '';
    let actual = null;
    if (!nueva) { usaAjena(id); actual = fichaDe(id); }
    const s = situacion(p.sit), paq = PAQUETES[p.nivel];
    if (actual && s && s.vt.length && actual.vt.length) out.push('Sus ' + actual.vt.length + ' Ventajas y Trabas se cambian por las de la plantilla.');
    if (paq && actual) {
      if (propia) {
        const n = actual.pc.filter(r => !vacio(r[1]) || numv(r[2])).length, enl = actual.pc.filter(r => r[3]).length;
        if (n) out.push('Se borra su reparto de Puntos de Construcción: ' + n + (n === 1 ? ' fila' : ' filas') + (enl ? ', ' + enl + ' enlazadas a libros, textos u objetos (que se quedan en la saga, sin enlazar)' : '') + '.');
      } else {
        const rec = S.al[id].rec, L = rec ? (rec.libros || []).length : 0, T = rec ? (rec.textos || []).length : 0;
        if (rec && (rec.pc || []).length) out.push('Se borra su reparto de Puntos de Construcción (' + rec.pc.length + ' filas)' + (L || T ? ' y su biblioteca: ' + L + ' libros y ' + T + ' textos de laboratorio' : '') + '.');
      }
    }
    if (paq && !propia && numv(f.presupuesto) > 0 && numv(f.presupuesto) !== totalPaq(p.nivel)) out.push('Puntos de Construcción: ' + f.presupuesto + ' pasan a ' + totalPaq(p.nivel) + '.');
    if (p.libro) {
      [['Nombre', d.n, p.libro.n], ['Tribunal', d.tribunal && tribName(d.tribunal), p.libro.trib && tribName(p.libro.trib)], ['Año de fundación', f.fundada, p.libro.fundada], ['Aura', d.aura, p.libro.aura]]
        .filter(([, a, b]) => !vacio(a) && !vacio(b) && String(a) !== String(b)).forEach(([t, a, b]) => out.push(t + ': «' + a + '» pasa a «' + b + '».'));
    }
    if (p.estacion && f.estacion && f.estacion !== p.estacion) out.push('Estación: ' + f.estacion.toLowerCase() + ' pasa a ' + p.estacion.toLowerCase() + '.');
    return out;
  }
  const preguntaSi = async p => {
    const l = perdidas(p);
    return !l.length || confirmar('¿Cambiar la plantilla?', (nueva ? 'Si sigues, al crear la alianza se pierde esto:' : 'Si sigues, se aplica ya y se pierde esto («Deshacer» lo recupera):'), l, 'Sí, cambiarla');
  };
  const nivSel = sel([['', '— Sin recursos —']].concat(Object.entries(PAQUETES).map(([k, p]) => [k, p.n])), tpl.nivel, async v => {
    if (v && !(await preguntaSi({ nivel: v }))) { nivSel.value = tpl.nivel; return; }
    tpl.nivel = v; pintaTpl();
    if (v && plantillaYa) plantillaYa();   // (a covenant that exists: applied now)
  });
  const origenSel = h('select', { 'aria-label': 'Plantilla' }, [h('option', { value: '' }, '— En blanco —'),
    h('optgroup', { label: 'Alianzas de ejemplo del libro básico' }, EJEMPLOS.map((x, i) => h('option', { value: 'ej:' + i }, x.n))),
    D ? h('optgroup', { label: 'Situaciones de «Alianzas»' }, D.situaciones.map((x, i) => h('option', { value: 'sit:' + i }, x.n))) : null,
    hbL.length ? h('optgroup', { label: 'Homebrew de blogs (activado por el máster)' }, hbL.map(a => h('option', { value: 'hb:' + a.k }, '✦ ' + a.n))) : null,
    !propia ? h('optgroup', { label: 'Una alianza de los libros de Tribunal (copia sus datos)' }, deLibros().map(b => h('option', { value: 'libro:' + b.id }, b.n + ' · ' + b.ab))) : null].filter(Boolean));
  let sinPreguntar = false;   // (the book covenant chosen in «Otras alianzas»: a new covenant has nothing to lose)
  origenSel.addEventListener('change', async () => {
    if (origenSel.value.startsWith('libro:')) { const b0 = deLibros().find(x => 'libro:' + x.id === origenSel.value); if (b0) await cargarLibGen(libroF(b0.ab)); }
    const p = planDe(origenSel.value);
    if (!sinPreguntar && !(await preguntaSi(p))) { origenSel.value = tpl.origen; return; }
    sinPreguntar = false;
    Object.assign(tpl, { origen: p.origen, sit: p.sit, nivel: p.nivel, estacion: p.estacion, desdeLibro: null });
    if (p.estacion) { f.estacion = p.estacion; estSel.value = p.estacion; }
    const s = situacion(p.sit);
    if (s && s.hb) { if (s.fundada && !f.fundada) { f.fundada = s.fundada; fundIn.value = s.fundada; } if (s.lugar && !f.lugar) f.lugar = s.lugar; }
    const x = p.libro, b = p.b;
    // the magi of the book covenant chosen before go away with it
    for (let i = legado.length - 1; i >= 0; i--) if (legado[i].deLibro) legado.splice(i, 1);
    if (x) {
      tpl.desdeLibro = b;
      d.n = x.n; nameIn.value = x.n; d.tribunal = x.trib; tribSel.value = x.trib;
      if (x.fundada) { f.fundada = x.fundada; fundIn.value = x.fundada; }
      if (x.aura !== '') { d.aura = x.aura; auraIn.value = x.aura; }
      if (x.ruinas) { d.estadoAl = 'ruinas'; estadoSel.value = 'ruinas'; }
      if (!String(d.porque || '').trim()) { d.porque = 'Del libro «' + b.ab + '».'; porqueIn.value = d.porque; }
      if (s && s.lib && s.lugar && !String(f.lugar || '').trim()) { f.lugar = s.lugar; lugarIn.value = s.lugar; pintaGente(); }
      if (x.reps.length && !f.reputaciones.some(r => String(r[0] || '').trim())) { f.reputaciones.splice(0, f.reputaciones.length, ...x.reps.map(r => r.slice())); pintaReps(); }
      // its magi go into «Habitantes» when the covenant is saved, as the old «Magi que importan» (unless one is there already)
      // (and its apprentices, as its text tells them: to the sheet's «Aprendices», with their master; not counted as magi)
      const aprs = (s && s.lib && s.aprendices) || [], esApr = n => aprs.some(a => sinTilde(a.n) === sinTilde(n));
      const magiL = x.magi.filter(m => !esApr(m[0]));
      if (!propia) {
        magiL.forEach(m => { if (!legado.some(l => sinTilde(l[0]) === sinTilde(m[0]))) { const l = m.slice(); l.deLibro = true; legado.push(l); } });
        aprs.forEach(a => { if (!legado.some(l => sinTilde(l[0]) === sinTilde(a.n))) { const l = [a.n, a.casa || '']; l.apr = a.maestro || ''; l.deLibro = true; legado.push(l); } });
      }
      if (!propia && magiL.length && !String(d.nmagi || '').trim()) { d.nmagi = String(magiL.length); nmagiIn.value = d.nmagi; }
      pintaPjs();
    }
    nivSel.value = tpl.nivel; pintaTpl(); avisoDup();
    if ((tpl.sit || tpl.nivel) && plantillaYa) plantillaYa();   // (a covenant that exists: applied now)
  });
  body.push(sec(nueva ? 'Empezar desde' : 'Plantilla', false, [
    
    field('Plantilla', origenSel), notaTpl, detTpl]));

  // ----- Principal
  const dupBox = h('div', { 'aria-live': 'polite' });
  let forzar = false;
  function avisoDup() {
    dupBox.innerHTML = '';
    if (propia || id || forzar || !String(d.n || '').trim() || tpl.desdeLibro) return;
    const dup = TRIBUNALES.flatMap(([k]) => covenantsOf(k)).find(c => c.libro && sinTilde(c.n) === sinTilde(d.n));
    if (!dup) return;
    const usar = h('button', { type: 'button', class: 'btn' }, 'Usar la del libro');
    usar.addEventListener('click', () => { cierra(); if (opts.onSaved) opts.onSaved(dup._id); else location.hash = dup.href; });
    dupBox.appendChild(h('div', { class: 'note warn' }, [h('p', { text: '«' + dup.n + '» ya está en «' + dup.libro + '», con su ficha y sus magi.' }),
      h('div', { class: 'actions' }, [usar, h('button', { type: 'button', class: 'btn ghost', onclick: () => { forzar = true; avisoDup(); } }, 'Crear otra de todas formas')])]));
  }
  const relSel = sel(RELACIONES, d.relacion, v => { d.relacion = v; });
  const estadoSel = sel(ESTADOS_AL, d.estadoAl || 'activa', v => { d.estadoAl = v; });
  const porqueIn = h('textarea', { rows: 2, maxlength: '300', placeholder: 'Por qué importa a la saga: su favor, su amenaza, su vis…', 'aria-label': 'Por qué importa', oninput: ev => { d.porque = ev.target.value; } }, d.porque || '');
  const avisoP = h('p', { class: 'note warn', 'aria-live': 'polite', hidden: true });
  function avisoPoder() {
    const n = PODER.find(x => x[0] === f.poder), edad = anio && numv(f.fundada) ? anio - numv(f.fundada) : null;
    const falta = n && n[3] && edad != null && edad < n[3];
    avisoP.hidden = !(falta || (numv(f.fundada) > anio && anio));
    avisoP.textContent = numv(f.fundada) > anio && anio ? 'Fundada en ' + f.fundada + ': la saga va por ' + anio + '.' : falta ? 'Un nivel de poder ' + n[0].toLowerCase() + ' pide una alianza de al menos ' + n[3] + ' años (el libro básico) y esta tiene ' + edad + '.' : '';
  }
  // the level of the Aegis of the Covenant, chosen at the start: the template proposes its own (weak 20, medium 30, powerful 40) until it is written
  let aegisTocado = false;
  // (it is written in the line of the Aegis of «Hechizos permanentes», in «Sobrenatural»: always there, at level 0 when it has none)
  const aegisVis = h('span', { class: 'rp-ptx' }), permTot = h('p', { class: 'fh' });
  let visOtrosPerm = 0;   // (what the other permanent spells spend, from the last time the card was drawn)
  const pintaAegisVis = () => {
    const n = nivelAegis(f), v = n > 0 ? magnitudDe(n) : 0;
    aegisVis.textContent = v ? plural(v, 'peón', 'peones') + ' de vis al año' : 'Nivel 0: no gasta vis';
    permTot.textContent = 'En total, ' + plural(v + visOtrosPerm, 'peón', 'peones') + ' de vis al año.';
  };
  const aegisIn = inp(String(nivelAegis(f) || 0), v => { aegisTocado = true; f.aegis = numv(v) > 0 ? 'Nivel ' + Math.round(numv(v)) : ''; pintaAegisVis(); viab.pinta(); },
    { type: 'number', min: '0', step: '5', inputmode: 'numeric', class: 'rp-pts', 'aria-label': 'Nivel del Aegis de la Alianza', title: 'Ritual anual que protege a la alianza («Ars Magica», pág. 239): gasta 1 peón de vis por cada 5 niveles. Las plantillas proponen 20 (débil), 30 (media) o 40 (poderosa).' });
  const poderSel = sel([['', 'Según los puntos repartidos']].concat(PODER.map(n => [n[0], n[0]])), f.poder, v => { f.poder = v; avisoPoder(); viab.pinta(); });
  /* the covenant's aura: its level (d.aura, in the sheet as a row of the history of this year) and its type, and the regio: if it is in
     one and the levels of it, each with its own aura and type (the sheet's aura: tipo, enRegio, regiones). Level 1 is the outside of the regio */
  const a0 = f.aura || {}, regioTxt = String(a0.regio || '');
  const au = { tipo: a0.tipo || 'magica', enRegio: !!a0.enRegio || (!(a0.regiones || []).length && /regio/i.test(regioTxt) && !/cerca/i.test(regioTxt)), regiones: (a0.regiones || []).map(x => ({ n: x.n || '', aura: x.aura == null ? '' : x.aura, tipo: x.tipo || 'magica' })) };
  const tipoNom = t => (AURA_TIPOS.find(x => x[0] === t) || [, 'Mágica'])[1];
  // the aura and the regio drawn (auravis.js): three views to choose from, redrawn as the fields change
  const av = auraVis();
  const pintaAuraVis = () => av.update({ nivel: d.aura, tipo: au.tipo, enRegio: au.enRegio, regiones: au.regiones, hist: (f.aura && f.aura.hist) || [] });
  const regiosBox = h('div', { class: 'cov-regio', 'aria-live': 'polite' });
  const pintaRegio = () => {
    const filasR = au.regiones.map((r, i) => h('div', { class: 'cov-regio-n' }, [h('b', { class: 'cov-regio-t', text: 'Nivel ' + (i + 1) }),
      field('Nombre (opcional)', inp(r.n, v => { r.n = v; regioTocada = true; }, { placeholder: i ? 'Más adentro…' : 'La entrada, el bosque…', maxlength: '80' })),
      field('Aura', inp(r.aura, v => { r.aura = v; regioTocada = true; }, { type: 'number', min: '0', inputmode: 'numeric', placeholder: '0' })),
      field('Tipo', sel(AURA_TIPOS, r.tipo, v => { r.tipo = v; regioTocada = true; })),
      h('button', { type: 'button', class: 'lnk', onclick: () => { au.regiones.splice(i, 1); regioTocada = true; pintaRegio(); } }, 'Quitar')]));
    regiosBox.replaceChildren(...(au.enRegio ? []
      .concat(filasR.length ? filasR : [h('p', { class: 'fh', text: 'Sin niveles todavía: añade el primero.' })],
        h('button', { type: 'button', class: 'btn ghost', onclick: () => { au.regiones.push({ n: '', aura: '', tipo: au.tipo }); regioTocada = true; pintaRegio(); } }, 'Añadir un nivel de la regio')) : []));
    pintaAuraVis();
  };
  const regioChk = h('input', { type: 'checkbox', checked: au.enRegio ? true : null, onchange: ev => { au.enRegio = ev.target.checked; regioTocada = true; if (au.enRegio && !au.regiones.length) au.regiones.push({ n: '', aura: '', tipo: au.tipo }); pintaRegio(); } });
  pintaRegio();
  const auraSec = [h('div', { class: 'cov-aura-nt' }, [field('Aura', auraIn), field('Tipo', sel(AURA_TIPOS, au.tipo, v => { au.tipo = v; }))]),
    h('label', { class: 'cov-chk' }, [regioChk, document.createTextNode(' La alianza está en una regio')]), regiosBox];
  const auraFld = h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Aura y regio' }), h('div', { class: 'cov-aura' }, [h('div', { class: 'cov-aura-f' }, auraSec), av.el])]);
  ['input', 'change'].forEach(ev => auraFld.addEventListener(ev, pintaAuraVis));
  // (the sheet as it is saved: the type and the regio, and the level as a row of this year when it was changed)
  const guardaAura = (g, anioAct) => {
    const a = g.aura = Object.assign({ area: '', regio: '', tipo: '', enRegio: false, regiones: [], hist: [] }, g.aura || {});
    a.tipo = au.tipo;
    if (regioTocada) {
      const R = au.regiones.filter(r => String(r.aura).trim() !== '' || String(r.n).trim());
      a.enRegio = au.enRegio; a.regiones = R.map(r => Object.assign({}, r));
      a.regio = !au.enRegio ? '' : R.length ? R.map((r, i) => 'Nivel ' + (i + 1) + (r.n ? ' (' + r.n + ')' : '') + ': aura ' + tipoNom(r.tipo).toLowerCase() + ' ' + (numv(r.aura) || 0)).join('; ') : 'La alianza está en una regio';
    }
    if (auraTocada && String(d.aura).trim() !== '') {
      const n = Math.max(0, parseInt(d.aura, 10) || 0), y = anioAct || parseInt(f.fundada, 10) || 0, fila = a.hist.filter(x => numv(x.a) === y).pop();
      if (fila) { fila.act = n; if (fila.base === '' || fila.base == null) fila.base = n; } else a.hist.push(Object.assign({ a: y, base: n, act: n, res: 'Cambiado a mano en la ficha' }, asientoDe(a.hist)));
    }
    return g;
  };
  // the covenant's own picture (f.imgs.alianza: the file in the saga's assets); without one, the default drawing of a covenant. The picture is
  // a button that opens the window to choose another one or go back to the default
  const imgAl = h('div', { class: 'fld img-fld' });
  const pintaImgAl = () => {
    const id = (f.imgs || {}).alianza || null, nom = d.n || 'la alianza';
    imgAl.replaceChildren(h('span', { class: 'fl', text: 'Imagen de la alianza' }), h('div', { class: 'img-fld-b' }, [
      botonImg(miniatura(id, 'alianza', 'img-m'), nom, id, 'alianza', async img => { f.imgs = Object.assign({}, f.imgs); if (img) f.imgs.alianza = img.id; else delete f.imgs.alianza; pintaImgAl(); return true; }),
      h('p', { class: 'fh', text: id ? 'Pulsa la imagen para cambiarla o volver a la de siempre. Sale en la ficha de la alianza.' : 'La imagen de siempre de una alianza. Pulsa para subir otra: sale en la ficha de la alianza.' })]));
  };
  pintaImgAl();
  body.push(sec('Principal', true, [
    propia ? field('Alianza', nameIn) : field('Nombre', nameIn, null, 'req'), dupBox,
    h('div', { class: 'cov-trib' }, [tribImg, h('div', { class: 'fld-row' }, [field('Tribunal', tribSel), propia ? null : field('Estado', estadoSel)].filter(Boolean))]),
    imgAl,
    propia ? null : h('div', { class: 'fld-row' }, [field('Relación con la saga', relSel)]),
    propia ? null : field('Por qué importa', porqueIn),
    h('div', { class: 'fld-row' }, [field('Recursos de partida', nivSel), presFld].filter(Boolean)),
    field('Nivel de poder', poderSel), avisoP]));

  // ----- Datos
  // (the languages of the place around 1200, from which its people take their names: nombreslengua.js)
  const lugarGente = () => ({ coords: f.coords, mapa: f.mapa, lugar: f.lugar, trib: d.tribunal });
  const genteOut = h('p', { class: 'fh', 'aria-live': 'polite' });
  const pintaGente = () => { const z = zonaDe(lugarGente()); genteOut.textContent = z ? 'Su gente: ' + z.n + ', hacia 1200 (aproximado): ' + mezclaTxt(z) + '. De ahí salen los nombres de sus grogs.' : 'Con las coordenadas o un lugar conocido, los nombres de sus grogs salen de las lenguas de allí hacia 1200; sin ellos, de todo su Tribunal.'; };
  pintaGente();
  const lugarIn = inp(f.lugar, v => { f.lugar = v; }, { placeholder: 'Al pie de las Tres Sorores…' });
  const nmagiIn = inp(d.nmagi, v => { d.nmagi = v; }, { type: 'number', min: '0', inputmode: 'numeric' });
  // the reputations (drawn again when a book covenant brings its own)
  const repsFld = h('div', { class: 'fld' });
  function pintaReps() { repsFld.replaceChildren(h('span', { class: 'fl', text: 'Reputaciones' }), filas(f.reputaciones, [['Reputación', 'Hechiceros…'], ['Nivel', '1', 'fa-n']], 'Añadir una reputación')); }
  pintaReps();
  const etiquetasIn = inp(d.etiquetas.join(', '), v => { d.etiquetas = v.split(',').map(x => x.trim()).filter(Boolean); }, { placeholder: 'comercio, vis, parentesco…' });
  body.push(sec('Datos de la alianza', false, [
    h('div', { class: 'fld-row tri' }, [field('Fundada en', fundIn), field('Estación', estSel)].filter(Boolean)),
    h('div', { class: 'fld-row', oninput: () => pintaGente() }, [field('Lugar', lugarIn), coordsFld(f)]), genteOut,
    // (the number of magi is not asked: they are the ones of «Habitantes»; the level of the Aegis is in «Sobrenatural»)
    h('div', { class: 'fld-row' }, [field('Enlace de Google Maps (opcional)', inp(f.mapa, v => { f.mapa = v; }, { placeholder: 'https://maps.app.goo.gl/…', maxlength: '300', autocomplete: 'off' })),
      propia ? null : field('Etiquetas', etiquetasIn)].filter(Boolean)),
    nueva ? null : repsFld,   // (a new covenant: its Reputations, later, when it is edited)
    field('Notas', h('textarea', { rows: 5, oninput: ev => { f.notas = ev.target.value; } }, f.notas || ''))]));

  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = L => L[Math.floor(Math.random() * L.length)];
  // ----- Construcciones: its lands and possessions (f.tierras: [name, area, inhabitants, notes]), to edit in place or to add with a window or at random
  const tierrasBox = h('div', { class: 'cov-tierras' }), posesBox = h('div', { class: 'cov-tierras' }), cntT = h('span', { class: 'cov-pj-n' }), cntP = h('span', { class: 'cov-pj-n' });
  const COLS_T = [['Tierra o posesión', 'Valle de Ordesa, la torre del puente…'], ['Área', '4,5 km², 3 pisos…', 'fa-m'], ['Habitantes', '70', 'fa-n'], ['Notas', 'Notas']];
  /* the sheet keeps one table of «Tierras y posesiones»: a row made here is told apart by its button; the others (the template's, the sheet's)
     by what they say: an area in km², hectares… or a name of terrain (valley, forest, pastures…) is a land; the rest, a possession */
  const sonTierra = new WeakSet(), sonPosesion = new WeakSet();
  const esTierra = r => sonTierra.has(r) || (!sonPosesion.has(r) && (/\b(km|hect[aá]reas?|ha|acres?|leguas?|fanegas?|jornales?)\b|km²/i.test(String(r[1] || '')) || /^(el |la |los |las )?(valles?|bosques?|pastos?|vega|tierras?|prados?|campos?|monte|sierra|r[ií]o|lago|dehesa|selva|huertas?|vi[nñ]edos?|marjal|ribera)\b/i.test(String(r[0] || '').trim())));
  // (each row's picture, its 5th column: the id of the file; pressed, it changes; it is saved with the row)
  // (the list of a box that is repainted: it keeps its filters)
  const flDe = (box, cols) => { if (!box._fl) { box._fl = lista(cols); box.replaceChildren(box._fl.el); } return box._fl; };
  const pintaTierras = () => {
    const caja = (box, cnt, L, vacio, tipo) => {
      cnt.textContent = String(L.length);
      const fl = flDe(box, [{ k: 'Nombre', t: 'texto' }, { k: 'Área', t: 'lista' }, { k: 'Habitantes', t: 'num' }]);
      fl.pon(L.map(r => ({ v: { Nombre: r[0], Área: r[1], Habitantes: r[2] }, el: h('div', { class: 'fa-row con-img' }, [botonImg(miniatura(r[4], tipo, 'img-s'), r[0] || (tipo === 'tierra' ? 'la tierra' : 'la posesión'), r[4] || null, tipo, img => { r[4] = img ? img.id : ''; pintaTierras(); })]
        .concat(COLS_T.map(([l, ph, cl], j) => inp(r[j] == null ? '' : r[j], v => { r[j] = v; }, { placeholder: ph, 'aria-label': l, class: cl || null })),
          h('button', { type: 'button', class: 'lnk', onclick: () => { f.tierras.splice(f.tierras.indexOf(r), 1); pintaTierras(); } }, 'Quitar'))) })), vacio);
    };
    caja(tierrasBox, cntT, f.tierras.filter(esTierra), 'Ninguna todavía: añádelas con los botones de abajo.', 'tierra');
    caja(posesBox, cntP, f.tierras.filter(r => !esTierra(r)), 'Ninguna todavía: añádelas con los botones de abajo.', 'posesion');
  };
  const T_TIERRAS = [['El valle de', ['Ordesa', 'Añisclo', 'Pineta', 'Tena', 'Hecho', 'Ansó', 'Benasque', 'Broto']], ['El bosque de', ['robles', 'hayas', 'abetos', 'la Peña', 'los lobos', 'San Juan']],
    ['Los pastos de', ['la sierra', 'Gabardito', 'la Collada', 'Aísa', 'Linza']], ['La vega del río', ['Aragón', 'Gállego', 'Cinca', 'Ara', 'Ésera', 'Isábena']], ['Las tierras de labor de', ['Jaca', 'Sasal', 'Fanlo', 'Bielsa', 'Laspuña']]];
  const T_POSES = [['La torre de vigía', '3 pisos', '4'], ['El molino', '', '2'], ['La herrería', '', '3'], ['Los establos', 'para 20 caballos', '2'], ['La capilla', '', '1'], ['El puente fortificado', '', '6'],
    ['La casa de baños', '', '1'], ['El granero', '', ''], ['La muralla exterior', '400 pasos de perímetro', ''], ['Las bodegas excavadas en la roca', '', ''], ['El scriptorium', '', '2'], ['La granja', '', '8']];
  function nuevaTierra(posesion, alAzar) {
    const sale = () => (posesion ? (p => [p[0], p[1], p[2], ''])(pick(T_POSES)) : (t => [t[0] + ' ' + pick(t[1]), (rnd(5, 90) / 10).toLocaleString('es-ES') + ' km²', String(pick([0, 0, 10, 20, 35, 60, 90])), ''])(pick(T_TIERRAS)));
    const r = alAzar ? sale() : ['', '', '', ''], im = {};
    const ins = COLS_T.map(([l, ph], j) => inp(r[j], v => { r[j] = v; }, { placeholder: ph, 'aria-label': l, maxlength: j === 3 ? '400' : '120', type: j === 2 ? 'number' : 'text', min: j === 2 ? '0' : null }));
    const otra = alAzar ? h('button', { type: 'button', class: 'btn ghost', onclick: () => { sale().forEach((v, j) => { r[j] = v; ins[j].value = v; }); } }, 'Otra al azar') : null;
    const ok = h('button', { type: 'button', class: 'btn' }, 'Añadir a la alianza');
    const close = openModal((alAzar ? 'Añadir al azar ' : 'Añadir ') + (posesion ? 'una posesión' : 'una tierra'), [h('p', { class: 'fh', text: (alAzar ? '«Otra al azar» la vuelve a sacar; puedes cambiar lo que quieras. ' : '') + (posesion ? 'Un edificio o una propiedad de la alianza.' : 'Un terreno de la alianza: valle, bosque, pastos, tierras de labor…') + (nueva ? ' Se guarda al crear la alianza.' : '') }),
      field(posesion ? 'Posesión' : 'Tierra', ins[0], null, 'req'), h('div', { class: 'fld-row' }, [field(posesion ? 'Dimensiones o pisos' : 'Área', ins[1]), field('Habitantes', ins[2])]), field('Notas', ins[3]), campoImg(im, posesion ? 'posesion' : 'tierra', 'Imagen')],
      [ok].concat(otra ? [otra] : [], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]));
    ok.addEventListener('click', async () => {
      if (!String(r[0] || '').trim()) { falta(ins[0], posesion ? 'Escribe qué posesión es.' : 'Escribe el nombre de la tierra.'); return; }
      ok.disabled = true;
      const subida = await guardaImagen(im);
      ok.disabled = false;
      if (!subida) return;
      const fila = r.map(v => String(v == null ? '' : v).trim());
      if (im.img && im.img.id) fila[4] = im.img.id;
      (posesion ? sonPosesion : sonTierra).add(fila); f.tierras.push(fila);
      pintaTierras(); close();
      toast((posesion ? 'Posesión' : 'Tierra') + ' añadida: ' + r[0]);
    });
  }
  // the covenant's laboratories: the rows «lab:…» (a laboratory of the web) and «sinlab:…» (a magus with none) of its Build Points, shown here
  const labAcc = {}, labBox = h('div', { class: 'cov-tierras' });
  const cntL = h('span', { class: 'cov-pj-n' });
  const pintaLabs = () => {
    const L = filasPc(), rs = L.filter(r => /^(lab|sinlab):/.test(String(r[3] || '')));
    cntL.textContent = String(rs.length);
    flDe(labBox, [{ k: 'Nombre', t: 'texto' }, { k: 'Puntos', t: 'num' }]).pon(rs.map(r => ({ v: { Nombre: String(r[1] || ''), Puntos: numv(r[2]) }, el: h('div', { class: 'rp-row sc con-img' }, [fotoFila(r, String(r[1] || '')), h('span', { class: 'rp-lig', text: String(r[1] || '') }),
      h('span', { class: 'rp-ptx', text: plural(numv(r[2]), 'punto', 'puntos') }),
      h('button', { type: 'button', class: 'lnk', onclick: () => { L.splice(L.indexOf(r), 1); if (!propia) recTocado = true; viab.pinta(); pintaReparto(); } }, 'Quitar')]) })), 'Ninguno todavía: añádelos con los botones de abajo.');
  };
  pintaTierras();
  /* a category of a tab, like each group of «Habitantes»: its title with how many, what it has and its own buttons [[text, function, hint]…] */
  const tarjeta = (titulo, cnt, ayuda, cuerpo, bots) => h('div', { class: 'cov-pj' }, [h('h3', null, [titulo, cnt]), ayuda ? h('p', { class: 'fh', text: ayuda }) : null, cuerpo,
    h('div', { class: 'actions' }, bots.map(([x, fn, tip]) => h('button', { type: 'button', class: 'btn ghost', title: tip, onclick: fn }, x)))].filter(Boolean));
  const avCon = h('div', { class: 'cov-avisos' });
  body.push(sec('Construcciones', false, [avCon,
    h('div', { class: 'cov-cats' }, [
      tarjeta('Tierras', cntT, null, tierrasBox, [['Crear', () => nuevaTierra(false, false), 'Un terreno: valle, bosque, pastos…'], ['Al azar', () => nuevaTierra(false, true), 'Una tierra del Pirineo al azar']]),
      tarjeta('Posesiones', cntP, null, posesBox, [['Crear', () => nuevaTierra(true, false), 'Un edificio o una propiedad'], ['Al azar', () => nuevaTierra(true, true), 'Un edificio al azar']]),
      tarjeta('Laboratorios', cntL, null, labBox,
        [['Crear', () => labAcc.crea && labAcc.crea(), 'Uno nuevo, escribiendo sus datos'], ['Asignar', () => labAcc.asigna && labAcc.asigna(), 'Uno que ya está en la web, o un magus sin laboratorio'], ['Al azar', () => labAcc.azar && labAcc.azar(), 'Un laboratorio más, estándar o más grande']])])]));

  // ----- Personajes: the covenant's magi, companions, grogs and magical animals, in its sheet of inhabitants (they are saved at once,
  // like the big editors); the old «Magi que importan» of another covenant are shown with them and go into the sheet when it is saved
  // the warnings of each section, with a button that mends them (pintaAvisos)
  const avPj = h('div', { class: 'cov-avisos' }), avVT = h('div', { class: 'cov-avisos' }), avIng = h('div', { class: 'cov-avisos' }), avPC = h('div', { class: 'cov-avisos' }), avVis = h('div', { class: 'cov-avisos' }), ganchos = {};
  const legado = propia ? [] : d.magi.filter(m => String(m[0]).trim()), legado0 = legado.length > 0;
  const flPj = {}, COLS_PER = [{ k: 'Nombre', t: 'texto' }, { k: 'Rol', t: 'lista' }, { k: 'Ocupación', t: 'lista' }, { k: 'Función', t: 'lista' }, { k: 'PC', t: 'num' }];
  const listaPj = h('div', { class: 'cov-pjs', 'aria-live': 'polite' }), grafPj = h('div', { class: 'cov-pj-graf' });   // (the chart of who lives there, by kind)
  /* the reparto of Build Points goes by parts, each in its tab (pintaReparto); the rows of the characters (Especialistas or Personal, key
     «pj:id» or «hab:name») are written in each one's line of «Habitantes» */
  // the properties each card can be searched, sorted and filtered by
  const C_N = { k: 'Nombre', t: 'texto' }, C_P = { k: 'Puntos', t: 'num' }, C_NIV = { k: 'Nivel', t: 'num' }, C_AUT = { k: 'Autor', t: 'lista' };
  const C_TEMA = { k: 'Tema', l: 'Arte o habilidad', t: 'lista' }, C_CAL = { k: 'Calidad', t: 'num' };
  const COLS = {
    summa: [C_N, C_TEMA, C_NIV, C_CAL, C_AUT, C_P], tractatus: [C_N, C_TEMA, C_CAL, C_AUT, C_P],
    texto: [C_N, { k: 'Técnica', t: 'lista' }, { k: 'Forma', t: 'lista' }, C_NIV, C_P],
    vis: [C_N, { k: 'Arte', t: 'lista' }, { k: 'Peones', t: 'num' }, C_P], objeto: [C_N, C_NIV, C_P], dinero: [C_N, { k: 'Libras', t: 'num' }, C_P],
    otros: [C_N, { k: 'Categoría', t: 'lista' }, C_P]
  };
  const COLS_PC = COLS.otros, COLS_TIT = { 'Summae': COLS.summa, 'Tractatus': COLS.tractatus, 'Libros mundanos': COLS.summa, 'Textos de laboratorio': COLS.texto, 'Vis en bruto': COLS.vis, 'Fuentes de vis': COLS.vis, 'Objetos encantados': COLS.objeto, 'Dinero': COLS.dinero, 'Otros recursos': COLS.otros };
  const REPS = [], rep = (cats, otras, oculta, mas, sinFila) => { const o = { box: h('div', { class: 'pc-ed rp-ed' }), cats: cats, otras: otras, oculta: oculta, mas: mas, sinFila: sinFila }; REPS.push(o); return o.box; };
  const esDePj = r => /^(pj|hab):/.test(String(r[3] || ''));
  const filasPc = () => (propia ? f.pc : recPc) || [];
  const clavePj = p => (p.pj ? 'pj:' + p.pj : 'hab:' + p.n);
  const catPj = () => 'Especialistas';
  const filaPj = p => filasPc().find(r => r[3] === clavePj(p));
  function ponPcPj(p, v) {
    const L = filasPc(), r = filaPj(p), n = numv(v);
    if (!(n > 0)) { if (r) L.splice(L.indexOf(r), 1); }
    else if (r) { r[0] = catPj(p); r[1] = p.n; r[2] = String(n); }
    else L.push([catPj(p), p.n, String(n), clavePj(p)].concat(propia ? [''] : []));
    if (!propia) recTocado = true;
    viab.pinta();
  }
  const esMagico = p => /m[aá]gic/i.test(String(p.ocu || ''));
  function pintaPjs() {
    if (nueva) return;
    usaAjena(id);
    const P = (fichaDe(id).hab || {}).personas || [];
    grafPj.replaceChildren(graficoHabitantes(P));
    const viejos = legado.map(m => Object.assign(personaLegado(m), { viejo: m })).filter(v => !P.some(p => p.g === v.g && sinTilde(p.n) === sinTilde(v.n)));
    listaPj.replaceChildren(...GRUPOS_PJ.map(([k, t]) => {
      // (the apprentices go with the magi, «Aprendiz de …»)
      const enGrupo = p => (k === 'turba' ? ES_GROG.has(p.g) : k === 'consejo' ? p.g === 'consejo' || p.g === 'aprendices' : p.g === k);
      const gente = P.concat(k === 'consejo' ? viejos : []).filter(p => p && enGrupo(p) && String(p.n || '').trim() && (k !== 'animales' || esMagico(p)));
      return h('div', { class: 'cov-pj' }, [h('h3', null, [t, h('span', { class: 'cov-pj-n', text: String(gente.length) })]),
        (() => { const fl = (flPj[k] || (flPj[k] = lista(COLS_PER, { tag: 'ul', cls: 'cov-pj-l' })));
          fl.pon(gente.map(p => ({ el: h('li', null, [h('span', { class: 'cov-pj-nom' }, [retratoDe(p, 'img-xs'), p.pj && S.pj[p.pj] ? h('a', { href: '#pj--' + p.pj, text: p.n }) : document.createTextNode(p.n),
          p.ocu && !/^(Magus|Compañero|Grog|Animal mágico|Ser mágico)$/.test(p.ocu) ? h('span', { class: 'fh', text: ' · ' + String(p.ocu).replace(/^Magus de /, '') }) : null]),
          k === 'turba' || k === 'companeros' ? sel(k === 'turba' ? ROL_GROG : ROL_COMP, k === 'turba' ? (p.g === 'artesanos' ? 'especialistas' : p.g) : p.rol || '', v => cambiaRol(p, v), { class: 'cov-rol', 'aria-label': 'Rol de ' + p.n, title: 'Su papel en la alianza: cuenta para los grogs, sirvientes y transportistas que hacen falta' }) : null,
          rolesDeLaAlianza().length && !p.viejo ? sel([['', 'Sin función especial']].concat(rolesDeLaAlianza().map(k => [k, ROLES_VT[k][0]])), p.vtRol || '', v => cambiaFn(p, v), { class: 'cov-fn', 'aria-label': 'Función de ' + p.n, title: 'Lo que cumple en la alianza por sus Ventajas y Trabas' }) : null,
          esEsp(p) && !p.viejo ? inp((filaPj(p) || [])[2] || '', v => ponPcPj(p, v), { type: 'number', min: '0', inputmode: 'numeric', class: 'cov-pc', placeholder: 'PC', 'aria-label': 'Puntos de Construcción de ' + p.n, title: 'Lo que cuesta como especialista: su Habilidad de especialista (un profesor, Comunicación + Enseñanza + esa Habilidad); vacío, nada.' }) : null,
          h('button', { type: 'button', class: 'x-quita', title: 'Quitar a ' + p.n + ' de la alianza', 'aria-label': 'Quitar a ' + p.n + ' de la alianza', onclick: () => quitaPj(p) }, '×')]), v: { Nombre: p.n, Rol: p.rol || (k === 'turba' ? p.g : ''), Ocupación: String(p.ocu || '').replace(/^Magus de /, ''), Función: p.vtRol && ROLES_VT[p.vtRol] ? ROLES_VT[p.vtRol][0] : '', PC: esEsp(p) && !p.viejo ? numv((filaPj(p) || [])[2]) || '' : '' } })), 'Ninguno todavía.'); return fl.el; })(),
        h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', title: 'Uno nuevo, con el creador de personajes', onclick: () => crearPj(k) }, 'Crear'),
          h('button', { type: 'button', class: 'btn ghost', title: 'Uno que ya está en la saga', onclick: () => openDeSaga(k, t) }, 'Asignar'),
          h('button', { type: 'button', class: 'btn ghost', title: 'Uno al azar, eligiendo solo lo que importa', onclick: () => alAzar(k) }, 'Al azar'),
          k === 'turba' ? botRellena(P) : null].filter(Boolean))]);
    }));
  }
  /* the grogs the covenant lacks: a warrior for each magus in the turba (the core book: «aproximadamente, un grog (guerrero) y otros dos
     habitantes… por cada magus») and the servants and carters its inhabitants need («Alianzas», section 4: calcHab). Each one added
     raises the points of inhabitants, and with them the servants and carters needed: they are counted one by one until nothing is missing */
  const faltanGrogs = personas => { usaAjena(id); return faltanGrogsDe(fichaDe(id), personas); };
  const botRellena = P => {
    const b = h('button', { type: 'button', class: 'btn ghost', title: 'Crea ya los guerreros, sirvientes y transportistas que le faltan a la alianza', onclick: () => rellenaGrogs(b) }, 'Rellenar al azar');
    if (!faltanGrogs(P).length) apaga(b, 'No falta ninguno: hay un guerrero por magus y los sirvientes y transportistas que piden sus habitantes.');
    return b;
  };
  // makes the grogs, servants and carters the covenant lacks as complete characters (name, age, abilities…: generapj.js), saved as PNJ of
  // the saga and added to its sheet of inhabitants; returns the text of what was made, or '' if nothing was lacking
  async function completaGente() {
    usaAjena(id);
    const esps = faltanGrogs(fichaDe(id).hab.personas);
    if (!esps.length) return '';
    const L = await (await import('./generapj.js')).grogsAlAzar(esps, { pnj: !propia, lugar: lugarGente() });
    if (!L) return null;
    const g = fichaDe(id);
    L.forEach(([pid, doc, grupo]) => g.hab.personas.push(personaDe(grupo, pid, doc)));
    const n = k => esps.filter(x => x === k).length, txt = [[n('guerrero'), 'guerrero', 'guerreros'], [n('sirviente'), 'sirviente', 'sirvientes'], [n('transportista'), 'transportista', 'transportistas']]
      .filter(x => x[0]).map(x => x[0] + ' ' + (x[0] === 1 ? x[1] : x[2]));
    const t = new Intl.ListFormat('es').format(txt);
    return (await guarda(g, null, 'Habitantes al azar: ' + t, id)) ? t : null;
  }
  async function rellenaGrogs(b) {
    b.disabled = true;
    const t = await completaGente();
    b.disabled = false;
    if (t) { pintaPjs(); viab.pinta(); }
  }
  // one at random, choosing only what matters (generapj.js): saved as a PNJ (a character of the saga, in the saga's covenant) and added
  async function alAzar(k) {
    const m = await import('./generapj.js');
    m.openGenerarPj(k, { pnj: !propia, lugar: lugarGente(), para: d.n || 'la alianza', alCrear: (pid, doc, rol, pc) => anade(k, [[pid, doc]], (doc.nombre || 'El personaje') + ' creado al azar y añadido a ' + (d.n || 'la alianza'), rol, pc) });
  }
  // the role of a grog (its group) or of a companion, saved at once
  async function cambiaRol(p, v) {
    usaAjena(id);
    const g = fichaDe(id), x = g.hab.personas.find(q => q.g === p.g && q.n === p.n && (q.pj || '') === (p.pj || ''));
    if (!x) { pintaPjs(); return; }
    if (x.g === 'companeros') { if (v) x.rol = v; else delete x.rol; } else x.g = v;
    // a specialist costs Build Points (worked out from its sheet, when it has one); out of that role, it costs none
    const fr = filaPj(x);
    if (!esEsp(x)) { if (fr) ponPcPj(x, ''); }
    else if (!fr && x.pj && S.pj[x.pj]) { const c = (await import('./generapj.js')).pcEspecialista(S.pj[x.pj]); if (c.pts) ponPcPj(x, c.pts); }
    const nom = ((x.g === 'companeros' ? ROL_COMP : ROL_GROG).find(r => r[0] === v) || ['', v])[1];
    if (await guarda(g, null, p.n + ': ' + nom.toLowerCase(), id)) { pintaPjs(); viab.pinta(); }
  }
  // the roles that the covenant's Boons and Hooks ask for, once each (the same Boon taken twice asks twice: see rolesFaltan)
  const rolesDeLaAlianza = () => { usaAjena(id); return [...new Set((fichaDe(id).vt || []).map(p => p.id).filter(k => ROLES_VT[k]))]; };
  async function cambiaFn(p, v) {
    usaAjena(id);
    const g = fichaDe(id), x = g.hab.personas.find(q => q.g === p.g && q.n === p.n && (q.pj || '') === (p.pj || ''));
    if (!x) { pintaPjs(); return; }
    if (v) x.vtRol = v; else delete x.vtRol;
    if (await guarda(g, null, p.n + (v ? ': ' + ROLES_VT[v][0].toLowerCase() : ': sin función especial'), id)) { pintaPjs(); viab.pinta(); }
  }
  // assigns each missing role to someone of the right group who has none, or makes a new character at random for it
  async function cumpleRoles(b) {
    b.disabled = true;
    usaAjena(id);
    const g = fichaDe(id), nuevos = [], hechos = [];
    rolesFaltan(g).forEach(k => {
      const [n, grupo] = ROLES_VT[k], x = g.hab.personas.find(p => !p.vtRol && (grupo === 'turba' ? p.g === 'turba' : p.g === 'companeros'));
      if (x) { x.vtRol = k; hechos.push(x.n + ': ' + n.toLowerCase()); } else nuevos.push(k);
    });
    if (nuevos.length) {
      const L = await (await import('./generapj.js')).grogsAlAzar(nuevos.map(k => ({ k: ROLES_VT[k][1], esp: ROLES_VT[k][2] })), { pnj: !propia, lugar: lugarGente() });
      if (!L) { b.disabled = false; return; }
      const g2 = fichaDe(id);
      // (the sheet may have changed while the characters were made: the assigned ones are written again on it)
      hechos.length && g.hab.personas.forEach(p => { const y = g2.hab.personas.find(q => q.g === p.g && q.n === p.n && (q.pj || '') === (p.pj || '')); if (y && p.vtRol) y.vtRol = p.vtRol; });
      L.forEach(([pid, doc, grupo], i) => { const p = personaDe(grupo, pid, doc); p.vtRol = nuevos[i]; g2.hab.personas.push(p); hechos.push(p.n + ' (nuevo): ' + ROLES_VT[nuevos[i]][0].toLowerCase()); });
      b.disabled = false;
      if (await guarda(g2, null, 'Funciones por las Ventajas y Trabas: ' + hechos.join(', '), id)) { pintaPjs(); viab.pinta(); }
      return;
    }
    b.disabled = false;
    if (hechos.length && await guarda(g, null, 'Funciones por las Ventajas y Trabas: ' + hechos.join(', '), id)) { pintaPjs(); viab.pinta(); }
  }
  // out of the covenant (its sheet of inhabitants); the character's own sheet stays in the saga
  async function quitaPj(p) {
    if (!(await confirmar('¿Quitar a ' + p.n + '?', 'Deja de estar en ' + (d.n || 'la alianza') + ': sale de su hoja de Habitantes.', [p.pj ? 'Su ficha de personaje sigue en la saga.' : 'No tiene ficha de personaje: se pierde su fila.'], 'Sí, quitarlo'))) return;
    if (p.viejo) { legado.splice(legado.indexOf(p.viejo), 1); pintaPjs(); return; }
    usaAjena(id);
    const g = fichaDe(id), i = g.hab.personas.findIndex(x => x.g === p.g && x.n === p.n && (x.pj || '') === (p.pj || ''));
    if (i < 0) { pintaPjs(); return; }
    g.hab.personas.splice(i, 1);
    const fr = filaPj(p);
    if (fr) { filasPc().splice(filasPc().indexOf(fr), 1); if (!propia) recTocado = true; }
    if (await guarda(g, null, p.n + ' ya no está en la alianza', id)) { pintaPjs(); viab.pinta(); }
  }
  // characters of the saga into the covenant; a new magus brings the inhabitants that the rules ask for (a warrior for each magus and the
  // servants and carters the points of inhabitants need), made as complete characters with their names
  async function anade(k, lista, msg, rol, pc) {
    usaAjena(id);
    const g = fichaDe(id);
    lista.forEach(([pid, pj]) => {
      const p = personaDe(k === 'turba' && ES_GROG.has(rol) ? rol : k === 'consejo' && pj.tipo === 'Aprendiz' ? 'aprendices' : k, pid, pj);
      if (k === 'companeros' && rol) p.rol = rol;
      g.hab.personas.push(p);
      if (numv(pc) > 0 && esEsp(p)) ponPcPj(p, pc);   // (a specialist at random, with what it costs)
    });
    const ok = await guarda(g, null, msg, id);
    if (ok) {
      pintaPjs(); viab.pinta();
      if (k === 'consejo' && lista.some(([, pj]) => pj.tipo !== 'Aprendiz')) { const t = await completaGente(); if (t) { pintaPjs(); viab.pinta(); toast('Con el nuevo magus llegan: ' + t + '.'); } }
    }
    return ok;
  }
  // which characters of the saga fit each group: by their type (the apprentices, with the magi), and a creature by its role (a magical animal: any creature)
  const encaja = (k, p) => {
    const t = String(p.tipo || ''), papel = (p.criatura || {}).papel;
    return k === 'consejo' ? /^(Magus|Maga|Aprendiz)$/.test(t) || (t === 'Criatura' && papel === 'magus') : k === 'companeros' ? t === 'Compañero' || t === 'Otro' || (t === 'Criatura' && papel === 'companero')
      : k === 'turba' ? t === 'Grog' || (t === 'Criatura' && papel === 'grog') : t === 'Criatura';
  };
  function openDeSaga(k, t) {
    usaAjena(id);
    const P = (fichaDe(id).hab || {}).personas || [];
    const ya = i => P.some(x => x.pj === i || sinTilde(x.n) === sinTilde(S.pj[i].nombre));
    const cand = Object.keys(S.pj).filter(i => S.pj[i] && String(S.pj[i].nombre || '').trim() && encaja(k, S.pj[i]) && !ya(i))
      .sort((a, b) => String(S.pj[a].nombre).localeCompare(String(S.pj[b].nombre), 'es'));
    const marcados = new Set();
    const grupo = h('div', { class: 'pj-elige', role: 'group', 'aria-label': 'Personajes de la saga' }, cand.map(i => {
      const pj = S.pj[i], c = h('input', { type: 'checkbox', onchange: ev => { if (ev.target.checked) marcados.add(i); else marcados.delete(i); } });
      return h('label', null, [c, h('span', null, [h('b', { text: pj.nombre }), h('span', { class: 'fh', text: ' · ' + [pj.tipo === 'Criatura' ? pj.concepto || 'Criatura' : pj.tipo, pj.casa, pj.pnj ? 'PNJ' : ''].filter(Boolean).join(', ') })])]);
    }));
    const ok = h('button', { type: 'button', class: 'btn' }, 'Añadir a la alianza');
    if (!cand.length) apaga(ok, 'No hay ' + t.toLowerCase() + ' en la saga que no estén ya en esta alianza.');
    const close = openModal('Asignar ' + t.toLowerCase() + ' de la saga', [h('p', { class: 'fh', text: 'Los personajes y PNJ ya creados en la web. Marca los que viven en ' + (d.n || 'esta alianza') + ': se añaden a su hoja de Habitantes, enlazados a su ficha.' }),
      cand.length ? grupo : h('p', { class: 'note', text: 'No hay ninguno que encaje: créalo con «Crear» o «Al azar».' })], [ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
    ok.addEventListener('click', async () => {
      if (!marcados.size) { falta(grupo, 'Marca al menos un personaje.'); return; }
      ok.disabled = true;
      const hecho = await anade(k, [...marcados].map(i => [i, S.pj[i]]), marcados.size === 1 ? S.pj[[...marcados][0]].nombre + ' añadido a la alianza' : marcados.size + ' personajes añadidos a la alianza');
      ok.disabled = false;
      if (hecho) close();
    });
  }
  /* a whole new character, with the saga's creator (the editor of characters, or the creation page of a creature) in a window over this
     one: the page in a frame (?embed=…, without its index); when it is saved it tells this window (base.js, avisaEmbed), the frame
     closes and the character goes into the covenant. A PNJ for another covenant */
  function crearPj(k) {
    const [papel, ser, que] = CREA[k];
    const q = '?embed=alianza' + (ser === 'humano' ? '&papel=' + papel : '') + (propia ? '' : '&pnj=1');
    const fr = h('iframe', { class: 'pj-frame', src: location.pathname + q + (propia ? '#pj-nuevo' : '#pnj-nuevo') + (ser === 'humano' ? '' : '--' + ser), title: 'Crear ' + que });
    const onMsg = async ev => {
      if (!fr.isConnected) { window.removeEventListener('message', onMsg); return; }
      if (ev.origin !== location.origin || ev.source !== fr.contentWindow || !ev.data) return;
      if (ev.data.em === 'cancelar') { window.removeEventListener('message', onMsg); close(); return; }   // («Cancelar» of the creator)
      if (ev.data.em !== 'pj-creado') return;
      window.removeEventListener('message', onMsg);
      const pid = ev.data.pid, doc = ev.data.doc || {};
      localPut('pj', pid, doc);
      close();
      await anade(k, [[pid, doc]], (doc.nombre || 'El personaje') + ' creado y añadido a ' + (d.n || 'la alianza'));
    };
    window.addEventListener('message', onMsg);
    const close = openModal('Crear ' + que + ' para ' + (d.n || 'la alianza'), [fr], [h('span', { class: 'modal-hint', text: 'Al guardar el personaje, esta ventana se cierra y se añade a la alianza.' }), h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cancelar')],
      () => 'Si cierras, el personaje sin guardar se queda como borrador en «Nuevo personaje».');
    const caja = [...document.querySelectorAll('.modal')].pop();
    if (caja) caja.classList.add('pj-crea');
  }
  if (!nueva) {
    const hojas = id ? '#alianza--' + id : '#alianza--propia';
    body.push(sec('Habitantes', false, [
      avPj, grafPj, listaPj, h('div', { class: 'actions' }, [h('a', { class: 'btn ghost', href: hojas + '--habitantes', text: 'Hoja de Habitantes' })])]));
  }

  // ----- Recursos: the chosen Boons and Hooks in sight (the button adds or takes them away) and the reparto of Build Points to change
  // here: the saga's covenant with the sheet's editor of rows (linked to its books, texts and objects); another one, its rows (alianzarecursos.js)
  const vtBox = h('div', { class: 'cov-vt-ed', 'aria-live': 'polite' });
  const pintaVT = () => {
    const ff = id || propia ? (usaAjena(id), fichaDe(id)) : f;
    vtBox.replaceChildren(...(nueva ? (ff.vt.length ? vtVista(ff, { quita: p => quitaVT(p) }) : [h('p', { class: 'fh', text: 'Sin Ventajas ni Trabas.' })]) : vtVista(ff, { anade: tipo => abre(o => openVT(tipo, null, o))(), quita: p => quitaVT(p) })));
  };
  // the button × of each Boon or Hook: takes it away (a new covenant: from the form; the others: from the sheet, saved at once)
  const mismaVT = (x, p) => x.id === p.id && (x.n || '') === (p.n || '') && (x.nota || '') === (p.nota || '') && (x.tipo || '') === (p.tipo || '') && (x.valor || '') === (p.valor || '');
  async function quitaVT(p) {
    if (nueva) { const i = f.vt.findIndex(x => x === p); if (i >= 0) f.vt.splice(i, 1); pintaVT(); viab.pinta(); return; }
    usaAjena(id);
    const g = fichaDe(id), i = g.vt.findIndex(x => mismaVT(x, p));
    if (i < 0) { pintaVT(); return; }
    g.vt.splice(i, 1);
    if (p.oculta || p.desc) g._descPara = '';   // (the Unknown Hook: taken away with whom it was assigned to, and its secret goes with it)
    if (await guarda(g, null, 'Ventaja o Traba quitada de la alianza', id)) { pintaVT(); viab.pinta(); }
  }
  /* a window of the sheet (alianza.js) for this covenant: those return as soon as it is open, so the creator is drawn again when it closes
     (despues), not before */
  const abre = fn => () => { usaAjena(id); return fn({ cid: id, despues: () => { if (caja && caja.isConnected) { pintaVT(); viab.pinta(); } } }); };

  const botVT = (txt, fn, tip) => h('button', { type: 'button', class: 'btn ghost', title: tip, disabled: nueva ? true : null, onclick: abre(fn) }, txt);
  // the rows of another covenant, a copy that is saved as it changes; a row of a book or text already made keeps its book (and goes with it)
  const recActual = () => (id && S.al[id] && S.al[id].rec) || null;
  recPc = ((recActual() || {}).pc || []).map(r => r.slice(0, 4));
  /* the reparto, by parts (one tab each): each row says what it is and what it costs, without its category (the button that made it
     says it; the counter only needs the points). A row worked out (a book, a text, an item, vis, money, something of the web) is shown
     as it is; a row written by hand (the template's ones) is edited here. The saga's covenant: f.pc, the sheet's rows (pcedit.js);
     another covenant: recPc, the rows of its resources ([category, what, points, key]) */
  function pintaReparto() {
    if (nueva) return;
    REPS.forEach(pintaUno);
    pintaLabs();
  }
  /* the pictures of the rows: a book, a text, an item or a laboratory of the web keeps it in its document (saved at once); another
     covenant's new book or text, in its resources; the rest that has a key, in the sheet (f.imgs, saved as it changes). A character's
     portrait is changed in its sheet, and a row written by hand has the picture of its kind */
  const ctxImg = () => ({ imgs: f.imgs || {}, rec: { libros: ((recActual() || {}).libros || []).concat(recNuevos.libros), textos: ((recActual() || {}).textos || []).concat(recNuevos.textos) } });
  async function imgDoc(col, did, img) {
    const key = { libros: 'li', textos: 'tx', armeria: 'arm', laboratorios: 'lab' }[col], o = S[key] && S[key][did];
    if (!o) { toast('Ya no está en la web.'); return false; }
    if (!await dbWrite(() => S.db.doc(col + '/' + did).update(stamp({ img: img || null })), 'Imagen guardada')) return false;
    localPut(key, did, Object.assign({}, o, { img: img || null }));
    return true;
  }
  function fotoFila(r, titulo) {
    const ctx = ctxImg(), ref = String(r[3] || ''), x = imgFila(r, ctx), nodo = miniFila(r, ctx, 'img-s');
    if (x.pj || !ref || /^(sinlab|hab):/.test(ref)) return nodo;
    const pre = ref.slice(0, ref.indexOf(':')), did = ref.slice(ref.indexOf(':') + 1);
    const col = { libros: 'libros', textos: 'textos', armeria: 'armeria', lab: 'laboratorios' }[pre];
    const it = col ? null : ctx.rec.libros.concat(ctx.rec.textos).find(y => y.k === ref);
    return botonImg(nodo, titulo || 'la fila', x.img || null, x.tipo, async img => {
      if (col) { if (!await imgDoc(col, did, img)) return false; }
      else if (it) { if (img) it.img = img; else delete it.img; recTocado = true; }
      else { f.imgs = Object.assign({}, f.imgs); if (img) f.imgs[ref] = img.id; else delete f.imgs[ref]; if (!propia) recTocado = true; }
      pintaReparto(); pintaLabs();
      return true;
    });
  }
  function pintaUno(o) {
    const L = filasPc();
    const toca = () => { if (!propia) recTocado = true; viab.pinta(); };
    const ve = r => { const c = String(r[0] || '').trim() || 'Otros'; return !(o.oculta && o.oculta(r)) && (o.cats.includes(c) || (o.otras && !PC_CATS.includes(c)) || !!(o.mas && o.mas(r))); };
    if (!o.fl) { o.fl = lista(o.cols || COLS_PC); o.box.replaceChildren(o.fl.el); }
    const filas = L.filter(ve).map(r => {
      const cat = String(r[0] || '').trim() || 'Otros';
      let fijo, texto, pts, v = { Categoría: cat };
      if (propia) {
        const x = pcFila(r), calc = /^(Dinero|Vis)$/.test(cat) && String(r[4] == null ? '' : r[4]) !== '';
        fijo = !!String(r[3] || '') || calc;
        texto = x.ligado ? (x.falta ? 'Ya no existe: ' + (r[1] || cat) : x.texto) : calc ? [r[1], x.texto].filter(Boolean).join(' · ') : String(r[1] || '');
        pts = x.coste != null ? 'no cuesta puntos' : plural(x.pts, 'punto', 'puntos');
        v.Puntos = x.coste != null ? x.coste : x.pts;
        if (x.libro) { const b = x.libro; Object.assign(v, { Tipo: b.tipo || 'Summa', Tema: b.tema, Nivel: b.nivel, Calidad: b.calidad, Autor: b.autor }); }
        else if (x.ligado && !x.falta && String(r[3]).indexOf('textos:') === 0) { const t = (S.tx || {})[String(r[3]).slice(7)] || {}; Object.assign(v, { Técnica: t.tec, Forma: t.forma, Nivel: t.nivel }); }
        else if (x.nivel) v.Nivel = x.nivel;
      } else {
        fijo = !!String(r[3] || ''); texto = String(r[1] || ''); pts = plural(numv(r[2]), 'punto', 'puntos'); v.Puntos = numv(r[2]);
        const ref = String(r[3] || ''), rec = recActual() || {}, b = (rec.libros || []).concat(recNuevos.libros).find(z => z.k === ref), t = (rec.textos || []).concat(recNuevos.textos).find(z => z.k === ref);
        if (b) Object.assign(v, { Tema: b.tema, Nivel: b.nivel, Calidad: b.calidad, Autor: b.autor });
        else if (t) Object.assign(v, { Técnica: t.tec, Forma: t.forma, Nivel: t.nivel });
      }
      const dato = String(r[4] == null ? '' : r[4]), vm = /^[fr](\d+(?:[.,]\d+)?)$/.exec(dato);
      if (cat === 'Vis') { v.Arte = arteDeTexto(r[1]); if (vm) v.Peones = numv(vm[1]); }
      if (cat === 'Dinero' && dato !== '') v.Libras = numv(dato);
      v.Nombre = texto;
      Object.keys(v).forEach(k => { if (v[k] === undefined || v[k] === null || v[k] === '') delete v[k]; });
      const quitar = h('button', { type: 'button', class: 'lnk', onclick: () => { L.splice(L.indexOf(r), 1); toca(); pintaUno(o); } }, 'Quitar');
      const el = h('div', { class: 'rp-row sc con-img' }, fijo ? [fotoFila(r, texto), h('span', { class: 'rp-lig', text: texto }), h('span', { class: 'rp-ptx', text: pts }), quitar]
        : [fotoFila(r, texto), inp(r[1], val => { r[1] = val; toca(); }, { 'aria-label': 'Qué es', placeholder: 'Qué es' }),
          inp(r[2], val => { r[2] = val; toca(); }, { type: 'number', min: '0', inputmode: 'numeric', 'aria-label': 'Puntos', placeholder: 'Puntos', class: 'rp-pts' }), quitar]);
      return { el: el, v: v };
    });
    if (o.cnt) o.cnt.textContent = String(filas.length);
    o.fl.pon(filas, 'Nada todavía: añádelo con los botones de abajo.');
  }
  const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
  body.push(sec('Ventajas y Trabas', false, [
    h('div', { class: 'fld' }, [avVT, vtBox,
      h('div', { class: 'actions' }, [propia ? botVT('Cambio en juego…', o => openCambio(o)) : null, propia ? botVT('Calendario…', o => openCalendario(null, o)) : null
].filter(Boolean))].filter(Boolean))]));
  if (!nueva) {
    // the buttons of a tab: [[text, function, hint]…] for «Añadir», «Asignar de la web» and «Al azar»
    const grupoBot = (t, L) => h('div', { class: 'cov-bots' }, [h('span', { class: 'cov-bots-t', text: t }), h('div', { class: 'actions' }, L.map(([x, fn, tip]) => h('button', { type: 'button', class: 'btn ghost', title: tip, onclick: fn }, x)))]);
    const botones = (anadir, asignar, alAzar) => [grupoBot('Añadir', anadir), grupoBot('Asignar de la web', asignar), grupoBot('Al azar', alAzar)];
    // a book row says its type: the web's book (libros:id) or the covenant's own (its key in the new ones); a hand-written one, in its words
    const tipoLibro = r => {
      const ref = String(r[3] || ''), b = propia ? (ref.indexOf('libros:') === 0 ? (S.li || {})[ref.slice(7)] : null) : ((recActual() || {}).libros || []).concat(recNuevos.libros).find(x => x.k === ref);
      return b && b.mundano ? 'Mundano' : b && b.tipo ? b.tipo : /tractatus/i.test(String(r[1] || '')) ? 'Tractatus' : 'Summa';
    };
    // each category of the library has its own card, like the groups of «Habitantes»
    const cat = (titulo, mkRep, bots, cols) => { const box = mkRep(), o = REPS[REPS.length - 1]; o.cols = cols || COLS_TIT[titulo]; o.cnt = h('span', { class: 'cov-pj-n' }); return tarjeta(titulo, o.cnt, null, box, bots); };
    body.push(sec('Biblioteca', false, [avPC, 
      h('div', { class: 'cov-cats' }, [
        cat('Summae', () => rep(['Biblioteca'], false, r => tipoLibro(r) !== 'Summa'), [['Crear', () => nuevoLibro('Summa'), 'Una nueva, escribiendo sus datos'], ['Asignar', () => asignaLibro('Summa'), 'Una que ya está en la biblioteca de la web'],
          ['Al azar', () => azar('summa'), 'De un Arte o una Habilidad, con un título de la base de datos de libros']]),
        cat('Tractatus', () => rep(['Biblioteca'], false, r => tipoLibro(r) !== 'Tractatus'), [['Crear', () => nuevoLibro('Tractatus'), 'Uno nuevo, escribiendo sus datos'], ['Asignar', () => asignaLibro('Tractatus'), 'Uno que ya está en la biblioteca de la web'],
          ['Al azar', () => azar('tractatus'), 'De un Arte o una Habilidad']]),
        cat('Libros mundanos', () => rep(['Biblioteca'], false, r => tipoLibro(r) !== 'Mundano'), [['Crear', () => nuevoLibro('Summa', true), 'Uno nuevo, de una Habilidad que no es mágica'], ['Asignar', () => asignaLibro('Summa', true), 'Uno que ya está en la biblioteca de la web como libro mundano'],
          ['Al azar', () => azar('mundano'), 'De una Habilidad mundana (lenguas, Generales, Académicas…), con un título de la base de datos de libros']]),
        cat('Textos de laboratorio', () => rep(['Textos de laboratorio']), [['Crear', () => nuevoTexto(), 'Uno nuevo, escribiendo sus datos'], ['Asignar', () => asignaTexto(), 'Uno que ya está en los textos de laboratorio de la web'],
          ['Al azar', () => azar('texto'), 'Un hechizo del catálogo, hasta el nivel que permite el poder de la alianza']])]),
      h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Toda la biblioteca al azar' }),
        
        h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => generaBiblioteca() }, 'Generar la biblioteca al azar…')])])]));
    // a row of vis says if it is a source (f…) or raw vis (r…): in its data, in its key or, in another covenant's, in its words
    const esFuente = r => { const ref = String(r[3] || ''); return /^f/.test(String(r[4] || '')) || /^visf:/.test(ref) || (/^hoja:/.test(ref) && /^f/.test(ref.split(':')[2] || '')) || (!propia && /fuente/i.test(String(r[1] || ''))); };
    // the vis of the covenant in charts: what its sources give a year, what is used a year (the saga's own covenant: the movements of its
    // vis ledger that take vis out, on average), what is left over and what there is in the stock, by Art, and how the stock goes in five
    // years if nothing changes; it is drawn again when the viability panel is
    const grafVis = h('div', { class: 'cov-graf', 'aria-live': 'polite' });
    // the stock of each Art with its symbol (Techniques and Forms, as in «Ars Magica»): the colour of the Art and how many pawns
    const stockArtes = (v, o) => reservaPorArte(v, Object.assign({ simbolo: true }, o));
    // the share of each Art in a pie (the colour of the Art)
    const tarta = (v, cap) => R.pie({ items: ARTS.map(a => ({ n: a, v: numv(v[a]), c: artVar(a) })), unit: 'peones', cap: cap });
    const pintaGrafVis = () => { usaAjena(id); grafVis.replaceChildren(...nodosVis(fichaDe(id), propia)); };
    { const pintaV1 = viab.pinta; viab.pinta = (...a) => { const r = pintaV1.apply(viab, a); pintaGrafVis(); return r; }; }
    pintaGrafVis();
    // the permanent spells (the Aegis of the Covenant and the others that are cast every year): a pawn of vis for each magnitude, every year
    const permBox = h('div', { class: 'cov-tierras', 'aria-live': 'polite' }), cntPm = h('span', { class: 'cov-pj-n' });
    /* the first line is always the Aegis of the Covenant, with its level written in it (at 0 when it has none; it is saved as it changes);
       the others are the sheet's, saved at once */
    const pintaPerm = () => {
      usaAjena(id);
      const g = fichaDe(id), L = permanentes(g).filter(s => !s.aegis);
      cntPm.textContent = String(L.length + 1);
      visOtrosPerm = L.reduce((t, s) => t + magnitudDe(s.nivel), 0);
      pintaAegisVis();
      if (!permBox._fl) { permBox._fl = lista([{ k: 'Nombre', t: 'texto' }, { k: 'Nivel', t: 'num' }, { k: 'Técnica', t: 'lista' }, { k: 'Forma', t: 'lista' }, { k: 'Peones', t: 'num' }]); permBox._aeg = h('div', { class: 'rp-row sc perm-aegis' }, [h('span', { class: 'rp-lig', text: 'Aegis de la Alianza (ReVi) · nivel' }), aegisIn, aegisVis]); permBox.replaceChildren(permBox._aeg, permBox._fl.el, permTot); }
      permBox._fl.pon(L.map(s => ({ v: { Nombre: s.n, Nivel: s.nivel, Técnica: artOf(s.tec) ? s.tec : '', Forma: artOf(s.forma) ? s.forma : '', Peones: magnitudDe(s.nivel) }, el: h('div', { class: 'rp-row sc' }, [h('span', { class: 'rp-lig', text: s.n + ' · nivel ' + s.nivel + (artOf(s.tec) && artOf(s.forma) ? ' (' + ABBR[artOf(s.tec)] + ABBR[artOf(s.forma)] + ')' : '') }),
          h('span', { class: 'rp-ptx', text: plural(magnitudDe(s.nivel), 'peón', 'peones') + ' de vis al año' }),
          h('button', { type: 'button', class: 'lnk', onclick: () => quitaPerm(s) }, 'Quitar')]) })), 'Ningún otro hechizo permanente todavía.');
    };
    async function quitaPerm(s) {
      usaAjena(id);
      const g = fichaDe(id), i = (g.perm || []).findIndex(x => x.n === s.n && Number(x.nivel) === s.nivel);
      if (i < 0) return;
      g.perm.splice(i, 1);
      if (await guarda(g, null, s.n + ' ya no es un hechizo permanente', id)) { pintaPerm(); viab.pinta(); }
    }
    function nuevoPerm() {
      const v = { n: '', nivel: '', tec: '', forma: '' }, info = h('p', { class: 'fh', 'aria-live': 'polite' });
      const nIn = inp('', x => { v.n = x; }, { placeholder: 'Protección del arroyo, Ojo de la torre…', maxlength: '80' });
      const nvIn = inp('', x => { v.nivel = x; info.textContent = numv(x) > 0 ? plural(magnitudDe(x), 'peón', 'peones') + ' de vis al año (1 por cada 5 niveles).' : ''; }, { type: 'number', min: '5', step: '5', inputmode: 'numeric' });
      const tS = sel([['', '—']].concat(ARTS_T), '', x => { v.tec = x; }), fS = sel([['', '—']].concat(ARTS_F), '', x => { v.forma = x; });
      ventana('Añadir un hechizo permanente', [field('Hechizo', nIn, 'Un ritual que se lanza cada año para mantenerlo, como el Aegis.', 'req'), h('div', { class: 'fld-row' }, [field('Nivel', nvIn, null, 'req'), field('Técnica', tS), field('Forma', fS)]), info], async () => {
        if (!String(v.n || '').trim()) { falta(nIn, 'Escribe el nombre del hechizo.'); return false; }
        if (!(numv(v.nivel) > 0)) { falta(nvIn, 'Indica su nivel.'); return false; }
        usaAjena(id);
        const g = fichaDe(id);
        g.perm = (g.perm || []).concat([{ n: String(v.n).trim(), nivel: Math.round(numv(v.nivel)), tec: v.tec, forma: v.forma }]);
        if (!(await guarda(g, null, 'Hechizo permanente añadido: ' + v.n.trim(), id))) return false;
        pintaPerm(); viab.pinta();
        return true;
      });
    }
    // adds permanent spells ([{ n, nivel, tec, forma }]) to the sheet, without repeating a name or the Aegis (its own level is in its line)
    async function ponPerm(L, msg) {
      usaAjena(id);
      const g = fichaDe(id), hay = new Set(permanentes(g).map(s => norm(s.n)));
      const nuevos = L.filter(x => x.n && !esAegis(x.n) && !hay.has(norm(x.n)) && (hay.add(norm(x.n)), true));
      if (!nuevos.length) { toast('Ya están: el Aegis tiene su nivel en su línea y los demás no se repiten.'); return false; }
      g.perm = (g.perm || []).concat(nuevos);
      if (!(await guarda(g, null, msg || 'Hechizos permanentes: ' + nuevos.map(x => x.n).join(', '), id))) return false;
      pintaPerm(); viab.pinta();
      return true;
    }
    // the rituals of the saga's library (lab texts) and of the covenant's magi: any of them can be one that is cast every year
    function asignaPerm() {
      const mapa = {}, cand = [];
      const ya = new Set(permanentes((usaAjena(id), fichaDe(id))).map(s => norm(s.n)));
      const mete = (k, s, de) => { if (s && String(s.n || '').trim() && numv(s.nivel) > 0 && !esAegis(s.n) && !ya.has(norm(s.n)) && isRitual(s) && !Object.values(mapa).some(x => norm(x.n) === norm(s.n))) { mapa[k] = { n: String(s.n).trim(), nivel: Math.round(numv(s.nivel)), tec: artOf(s.tec) || '', forma: artOf(s.forma) || '' }; cand.push([k, mapa[k].n, 'nivel ' + mapa[k].nivel + ' · ' + plural(magnitudDe(mapa[k].nivel), 'peón', 'peones') + ' al año · ' + de]); } };
      Object.keys(S.tx || {}).forEach(i => mete('tx:' + i, S.tx[i], 'texto de la biblioteca'));
      Object.keys(S.pj || {}).forEach(i => (Array.isArray(S.pj[i].hechizos) ? S.pj[i].hechizos : []).forEach((x, j) => mete('pj:' + i + ':' + j, x, 'hechizo de ' + (S.pj[i].nombre || 'un magus'))));
      eligeVarios('Asignar hechizos permanentes de la web', 'Los hechizos rituales de la biblioteca de la saga y de sus personajes. Cada uno gasta 1 peón de vis por cada 5 niveles al año.', cand,
        'No hay hechizos rituales en la biblioteca ni en los personajes que no estén ya (o que sean el Aegis).', ids => ponPerm(ids.map(k => mapa[k])));
    }
    // a ritual of the catalogue at random, up to the level the covenant's power allows
    async function azarPerm() {
      let lista;
      try { lista = (await import('../info.js')).hechCat().list; } catch (e) { toast('No se ha podido cargar el catálogo de hechizos: prueba otra vez.'); return; }
      usaAjena(id);
      const ya = new Set(permanentes(fichaDe(id)).map(s => norm(s.n)));
      const L = lista.filter(s => s && s.n && s.rit && artOf(s.tec) && artOf(s.forma) && numv(s.nivel) > 0 && numv(s.nivel) <= tope() && !/moment/i.test(String(s.dur || '')) && !esAegis(s.n) && !ya.has(norm(s.n)));
      if (!L.length) { toast('No he encontrado ningún ritual del catálogo que añadir.'); return; }
      let x = null;
      const gen = () => { const s = pick(L); x = { n: s.n, nivel: Math.round(numv(s.nivel)), tec: artOf(s.tec), forma: artOf(s.forma) }; return x; };
      const vista = s => s.n + ' · nivel ' + s.nivel + ' (' + ABBR[s.tec] + ABBR[s.forma] + ') · ' + plural(magnitudDe(s.nivel), 'peón', 'peones') + ' de vis al año';
      gen();
      const caja = h('p', { class: 'gen-vista', 'aria-live': 'polite', text: vista(x) });
      const otro = h('button', { type: 'button', class: 'btn ghost', onclick: () => { caja.textContent = vista(gen()); } }, 'Otro al azar');
      const ok = h('button', { type: 'button', class: 'btn' }, 'Añadir a la alianza');
      const close = openModal('Añadir un hechizo permanente al azar', [h('p', { class: 'fh', text: '«Otro al azar» lo vuelve a sacar. Un ritual del catálogo, hasta el nivel que permite el poder de la alianza. ' + dondeVa }), caja], [ok, otro, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
      ok.addEventListener('click', async () => { ok.disabled = true; const hecho = await ponPerm([x]); ok.disabled = false; if (hecho) close(); });
    }
    pintaPerm(); ganchos.perm = pintaPerm;
    body.push(sec('Sobrenatural', false, [auraFld, avVis, grafVis,
      h('div', { class: 'cov-cats' }, [
        cat('Vis en bruto', () => rep(['Vis'], false, esFuente), [['Crear', () => nuevoVis('r'), 'Una reserva: peones de un Arte (1 punto por cada 5)'], ['Asignar', () => asignaVis(), 'El vis que hay en la reserva de la saga'], ['Al azar', () => azar('vis'), 'De un Arte al azar']]),
        cat('Fuentes de vis', () => rep(['Vis'], false, r => !esFuente(r)), [['Crear', () => nuevoVis('f'), 'Peones de un Arte cada año (5 puntos por peón)'], ['Asignar', () => asignaFuente(), 'Las fuentes de vis de la hoja de Finanzas'], ['Al azar', () => azar('fuente'), 'De un Arte al azar']]),
        tarjeta('Hechizos permanentes', cntPm, null, permBox, [['Crear', () => nuevoPerm(), 'Un hechizo ritual de la alianza, con su nivel'], ['Asignar', () => asignaPerm(), 'Los rituales de la biblioteca y de los personajes de la saga'], ['Al azar', () => azarPerm(), 'Un ritual del catálogo, hasta el nivel que permite el poder de la alianza']]),
        cat('Objetos encantados', () => rep(['Objetos encantados']), [['Crear', () => nuevoObjeto(), '2 puntos por cada 5 niveles de efectos'], ['Asignar', () => asignaObjeto(), 'Los objetos mágicos de la armería'],
          ['Al azar', () => azar('objeto'), 'Con un efecto del catálogo de hechizos, hasta el nivel que permite el poder de la alianza']])])]));
    /* the sources of income are in the sheet of Finanzas (fin.fuentes: name, category, pounds a year, what it is); they are shown from there and
       saved at once, like the characters. Their pounds are what the viability panel counts as income */
    const CAT_ING = [['Exigua', 40], ['Normal', 100], ['Abundante', 250], ['Legendaria', 1000]];
    const fuentesBox = h('div', { class: 'cov-tierras', 'aria-live': 'polite' }), cntF = h('span', { class: 'cov-pj-n' }), fuentesTot = h('p', { class: 'fh' });
    const pintaFuentes = () => {
      usaAjena(id);
      const L = (fichaDe(id).fin || {}).fuentes || [], total = L.reduce((t, x) => t + (numv(x.libras) || 0), 0);
      cntF.textContent = String(L.length);
      flDe(fuentesBox, [{ k: 'Nombre', t: 'texto' }, { k: 'Tipo', t: 'lista' }, { k: 'Libras', t: 'num' }]).pon(L.map(x => ({ v: { Nombre: x.n, Tipo: x.tipo, Libras: numv(x.libras) || 0 }, el: h('div', { class: 'rp-row sc' }, [h('span', { class: 'rp-lig', text: [x.n, x.tipo].filter(Boolean).join(' · ') + (x.det ? ' (' + x.det + ')' : '') }),
        h('span', { class: 'rp-ptx', text: plural(numv(x.libras) || 0, 'libra', 'libras') + ' al año' }),
        h('button', { type: 'button', class: 'lnk', onclick: () => quitaFuente(x) }, 'Quitar')]) })), 'Ninguna todavía: añádelas con los botones de abajo.');
      if (!fuentesTot.parentNode) fuentesBox.append(fuentesTot);
      fuentesTot.textContent = L.length ? 'Ingresan ' + plural(total, 'libra', 'libras') + ' al año.' : '';
    };
    async function guardaFuentes(cambia, msg) {
      usaAjena(id);
      const g = fichaDe(id);
      cambia(g.fin.fuentes);
      if (await guarda(g, null, msg, id)) { pintaFuentes(); viab.pinta(); return true; }
      return false;
    }
    async function quitaFuente(x) {
      if (!(await confirmar('¿Quitar «' + x.n + '»?', 'Deja de ingresar ' + plural(numv(x.libras) || 0, 'libra', 'libras') + ' al año. Se guarda en su hoja de Finanzas.', []))) return;
      guardaFuentes(L => { const i = L.findIndex(y => y.n === x.n && y.tipo === x.tipo && String(y.libras) === String(x.libras)); if (i >= 0) L.splice(i, 1); }, x.n + ' ya no es una fuente de ingresos');
    }
    const libras = c => (CAT_ING.find(y => y[0] === c) || [0, 100])[1];
    function nuevaFuente() {
      const o = { n: '', tipo: 'Normal', libras: '100', det: '' };
      const nIn = inp('', v => { o.n = v; }, { placeholder: 'Agricultura, peaje del puente…', maxlength: '120' }), lIn = inp('100', v => { o.libras = v; }, { type: 'number', min: '0', inputmode: 'numeric' }),
        cS = sel(CAT_ING.map(([c, n]) => [c, c + ' (' + n + ' libras)']), 'Normal', v => { o.tipo = v; o.libras = String(libras(v)); lIn.value = o.libras; }), dIn = inp('', v => { o.det = v; }, { placeholder: 'Opcional', maxlength: '200' });
      const ok = h('button', { type: 'button', class: 'btn' }, 'Añadir a la alianza');
      const close = openModal('Añadir una fuente de ingresos', [h('p', { class: 'fh', text: 'Va a la hoja de Finanzas de ' + (d.n || 'la alianza') + ' y cuenta en sus ingresos anuales.' }), field('Fuente', nIn, null, 'req'),
        h('div', { class: 'fld-row' }, [field('Categoría', cS, 'Exigua 40, Normal 100, Abundante 250, Legendaria 1000 libras al año'), field('Libras al año', lIn)]), field('Detalle', dIn)],
        [ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
      ok.addEventListener('click', async () => {
        if (!String(o.n).trim()) { falta(nIn, 'Escribe qué fuente es.'); return; }
        if (!(numv(o.libras) >= 0) || String(o.libras).trim() === '') { falta(lIn, 'Escribe las libras al año.'); return; }
        ok.disabled = true;
        const fin = await guardaFuentes(L => L.push({ n: String(o.n).trim(), tipo: o.tipo, libras: Math.round(numv(o.libras) * 100) / 100, det: String(o.det).trim() }), 'Fuente de ingresos añadida: ' + o.n);
        ok.disabled = false; if (fin) close();
      });
    }
    async function asignaFuenteIng() {
      const { FUENTES_LIBRO } = await import('./finanzaslibro.js');
      usaAjena(id);
      const tiene = new Set(((fichaDe(id).fin || {}).fuentes || []).map(x => x.clase).filter(Boolean));
      const cand = FUENTES_LIBRO.filter(x => !tiene.has(x.k)).map(x => [x.k, x.n, 'Normal, 100 libras al año']);
      eligeVarios('Asignar fuentes de ingresos del libro', 'Las fuentes de ingresos de «Alianzas» (cap. VII). Entran como Normales (100 libras al año); cambia la categoría o las libras en «Finanzas».', cand,
        'Ya están todas las fuentes del libro en esta alianza: añade otra con «Crear».',
        ids => guardaFuentes(L => ids.forEach(k => { const x = FUENTES_LIBRO.find(y => y.k === k); L.push({ n: x.n, tipo: 'Normal', clase: x.k, libras: 100 }); }), 'Fuentes de ingresos añadidas'));
    }
    async function azarFuente() {
      const { FUENTES_LIBRO } = await import('./finanzaslibro.js');
      usaAjena(id);
      const tiene = new Set(((fichaDe(id).fin || {}).fuentes || []).map(x => x.clase).filter(Boolean));
      const libres = FUENTES_LIBRO.filter(y => !tiene.has(y.k)), x = libres.length ? pick(libres) : null, c = pick(['Exigua', 'Normal', 'Normal', 'Normal', 'Abundante']);
      if (!x) { toast('Ya están todas las fuentes del libro.'); return; }
      guardaFuentes(L => L.push({ n: x.n, tipo: c, clase: x.k, libras: libras(c) }), 'Fuente de ingresos al azar: ' + x.n + ' (' + c + ', ' + libras(c) + ' libras al año)');
    }
    // (the laboratories and the characters' rows have their own place, in «Construcciones» and «Habitantes»)
    const nada = r => /^(Especialistas|Personal)$/.test(String(r[0] || '').trim()) && !esDePj(r) || /^(lab|sinlab):/.test(String(r[3] || ''));
    // the money of the covenant in a chart: what comes in and goes out a year, what is left over and what there is saved (the treasury of
    // its sheet), and how the reserve goes if everything stays as it is; it is drawn again when the viability panel is
    const grafBox = h('div', { class: 'cov-graf', 'aria-live': 'polite' });
    const pintaGraf = () => { usaAjena(id); grafBox.replaceChildren(...nodosDinero(fichaDe(id))); };
    const pintaV0 = viab.pinta;
    viab.pinta = (...a) => { const r = pintaV0.apply(viab, a); pintaGraf(); return r; };
    pintaGraf();
    body.push(sec('Tesorería', false, [avIng, grafBox,
      h('div', { class: 'cov-cats' }, [
        tarjeta('Fuentes de ingresos', cntF, null, fuentesBox, [['Crear', () => nuevaFuente(), 'Una nueva, con su categoría y sus libras al año'], ['Asignar', () => asignaFuenteIng(), 'Las fuentes de ingresos del libro'], ['Al azar', () => azarFuente(), 'Una del libro con una categoría al azar']]),
        cat('Dinero', () => rep(['Dinero']), [['Crear', () => nuevoLibre('Dinero'), 'Libras de plata (1 punto por cada 10)'], ['Asignar', () => asignaDinero(), 'Lo que hay en la tesorería de la saga'], ['Al azar', () => azar('dinero'), 'Unas libras de plata al azar']]),
        cat('Otros recursos', () => rep(['Otros', 'Construcción'], true, nada), [['Crear', () => nuevoLibre('Otros'), 'Cualquier otro recurso, con sus puntos']])])]));
    pintaFuentes(); ganchos.fuentes = pintaFuentes;
  }
  // a new covenant: only its aura and its regio (the vis and the objects need the covenant saved)
  if (nueva) body.push(sec('Sobrenatural', false, [auraFld]));
  /* what each button adds. The saga's covenant: a row of its sheet (a book, a text or an item of the web is linked: «libros:id»…; the
     rest keeps its data: [category, name, points, key, data]); another covenant: a row of its resources with what it is and its points,
     and its own copy of a book or a text (saved with its reparto). The key of a row of something of the web says where it came from */
  let clave = 0;
  const nuevaClave = () => 'k' + Date.now().toString(36) + (clave++).toString(36);
  /* vis and money made here go into the sheets too, when saved (pasaAHojas): a source into Finanzas, raw vis into the stock, money into
     the treasury. The row's key says what it is («hoja:k…:f3:Creo», «hoja:k…:r12:Ignem», «hoja:k…:d250»), so it is known after
     reloading, and what it put in the sheets carries it (pc): taking the row away takes that away when saved */
  const nomHoja = {};
  const refHoja = (cat, o) => { const k = 'hoja:' + nuevaClave() + ':' + (cat === 'Dinero' ? 'd' + o.dato : o.dato + ':' + (o.arte || '')); nomHoja[k] = String(o.n == null ? o.nombre || '' : o.n).trim(); return k; };
  const deHoja = k => { const [, , q, arte] = String(k).split(':'); return { t: (q || '')[0], n: Math.round(numv((q || '').slice(1))), arte: arte || '' }; };
  function pasaAHojas(g) {
    const hay = new Set(filasPc().map(r => String(r[3] || '')).filter(k => k.startsWith('hoja:'))), mov = [];
    g.fin.visf = g.fin.visf.filter(x => !x.pc || hay.has(x.pc));
    g.tes.hist = g.tes.hist.filter(x => !x.pc || hay.has(x.pc));
    const antes = g.visPc || [];
    if (!propia) antes.filter(k => !hay.has(k)).forEach(k => { const x = deHoja(k); if (ARTS.includes(x.arte)) g.visres[x.arte] = Math.max(0, numv(g.visres[x.arte]) - x.n); });
    g.visPc = antes.filter(k => hay.has(k));
    hay.forEach(k => {
      const x = deHoja(k), nom = nomHoja[k] || '';
      if (!(x.n > 0)) return;
      if (x.t === 'f' && !g.fin.visf.some(y => y.pc === k)) g.fin.visf.push({ n: nom || 'Fuente de vis' + (x.arte ? ' de ' + x.arte : ''), arte: x.arte, peones: x.n, prod: '', est: '', pc: k });
      else if (x.t === 'd' && !g.tes.hist.some(y => y.pc === k)) g.tes.hist.push({ n: nom || 'Dinero de los Puntos de Construcción', libras: x.n, a: anio || '', pc: k });
      else if (x.t === 'r' && ARTS.includes(x.arte)) {
        // the saga's stock is its movements of vis: one for it; another covenant's is written in its sheet
        if (propia) { if (!Object.values(S.vis || {}).some(m => m && m.pc === k)) mov.push({ k: k, x: x, nom: nom }); }
        else if (!g.visPc.includes(k)) { g.visres[x.arte] = numv(g.visres[x.arte]) + x.n; g.visPc.push(k); }
      }
    });
    if (propia) Object.keys(S.vis || {}).forEach(i => { const m = S.vis[i]; if (m && String(m.pc || '').startsWith('hoja:') && !hay.has(m.pc)) mov.push({ quita: i }); });
    return mov;
  }
  async function movimientosVis(mov) {
    const [a, e] = curSeason();
    for (const m of mov) {
      if (m.quita) { if (await dbWrite(() => S.db.doc('vis/' + m.quita).delete())) localDel('vis', m.quita); continue; }
      const ref = S.db.collection('vis').doc(), out = stamp({ anio: Number(a), est: Number(e), tipo: 'Puntos de Construcción', nota: m.nom || 'Vis en bruto de los recursos de la alianza', v: { [m.x.arte]: m.x.n }, pc: m.k }, true);
      if (await dbWrite(() => ref.set(out))) localPut('vis', ref.id, out);
    }
  }
  const tefo = t => (ABBR[artOf(t.tec)] || '?') + (ABBR[artOf(t.forma)] || '?');
  const nomLib = { Summa: ['una summa', 'summae'], Tractatus: ['un tractatus', 'tractatus'] };
  const COL_REF = /^(libros|textos|armeria):/;
  // o: { ref, dato, nombre, pts, texto } (texto and pts: another covenant's row when it is not worked out from dato)
  // (o.img: { id } of a picture chosen for it; a row that is not a document keeps it in the sheet, by its key: one is given to it if it has none)
  function ponFila(cat, o) {
    if (!o.ref && o.dato && (cat === 'Vis' || cat === 'Dinero')) o.ref = refHoja(cat, o);
    if (o.img && o.img.id && !o.ref) o.ref = (propia ? 'fila:' : 'fija:') + nuevaClave();
    if (o.img && o.img.id && !COL_REF.test(o.ref)) f.imgs = Object.assign({}, f.imgs, { [o.ref]: o.img.id });
    if (propia) f.pc.push([cat, o.nombre || '', (o.ref && COL_REF.test(o.ref)) || o.dato ? '' : String(o.pts == null ? '' : o.pts), o.ref || '', o.dato || '']);
    else {
      const x = o.texto != null ? { texto: o.texto, pts: o.pts } : pcFila([cat, '', String(o.pts == null ? '' : o.pts), '', o.dato || '']);
      recPc.push([cat, o.texto != null ? o.texto : [o.nombre, x.texto].filter(Boolean).join(' · '), String(x.pts), o.ref || 'fija:' + nuevaClave()]);
      recTocado = true;
    }
    pintaReparto(); viab.pinta();
  }
  const filaLibro = (L, b, de) => {
    if (propia) { ponFila('Biblioteca', { ref: 'libros:' + de }); return; }
    const k = nuevaClave(), o = Object.assign({ k: k }, b);
    delete o._id;
    if (de) o.de = de;
    recNuevos.libros.push(o);
    ponFila('Biblioteca', { ref: k, texto: L.libroLabel(o) + ': «' + o.n + '»', pts: L.libroPts(o) });
  };
  const filaTexto = (t, de) => {
    if (propia) { ponFila('Textos de laboratorio', { ref: 'textos:' + de }); return; }
    const k = nuevaClave(), o = { k: k, n: t.n, tec: artOf(t.tec), forma: artOf(t.forma), nivel: numv(t.nivel), alc: t.alc || '', dur: t.dur || '', obj: t.obj || '' };
    if (de) o.de = de;
    if (t.img && t.img.id) o.img = { id: t.img.id };
    recNuevos.textos.push(o);
    ponFila('Textos de laboratorio', { ref: k, texto: o.n + ' (' + tefo(o) + ' ' + o.nivel + ')', pts: Math.ceil(o.nivel / 5) });
  };
  const ptsObj = n => 2 * Math.ceil(Math.max(0, numv(n)) / 5);
  async function filaObjeto(ob, de) {
    if (propia && !de) {
      const doc = { n: ob.n, tipo: 'Objeto mágico', cant: 1, donde: 'En la armería', nota: ob.nota || '', nivel: numv(ob.nivel) };
      if (ob.img && ob.img.id) doc.img = { id: ob.img.id };
      const ref = S.db.collection('armeria').doc();
      if (!await dbWrite(() => ref.set(stamp(doc, true)), 'Objeto guardado en la armería')) return false;
      localPut('arm', ref.id, doc);
      de = ref.id;
    }
    if (propia) ponFila('Objetos encantados', { ref: 'armeria:' + de, dato: String(numv(ob.nivel)) });
    else ponFila('Objetos encantados', { ref: de ? 'armeria:' + de : '', texto: ob.n + ' (efectos de nivel ' + numv(ob.nivel) + ')', pts: ptsObj(ob.nivel), img: ob.img });
    return true;
  }
  const dondeVa = propia ? 'Cuenta en el reparto de la alianza (un libro, un texto o un objeto nuevo se guarda en la biblioteca o la armería de la saga).' : 'Va a los recursos de ' + (d.n || 'la alianza') + ' y cuenta en su reparto.';
  // a small window of a form: its fields, and the function that checks them and adds (returns true when done)
  /* (tipo: the kind of its picture, to choose one; anadir gets sube(), which uploads it once the form is right: { id }, null with none,
     or false when it could not) */
  let ultimaImg = null;   // (the picture field of the last window: the Art chosen in it changes its default picture)
  function ventana(titulo, nodos, anadir, tipo, arteFn) {
    const im = {}, sube = async () => ((await guardaImagen(im)) ? (im.img && im.img.id ? { id: im.img.id } : null) : false);
    const ok = h('button', { type: 'button', class: 'btn' }, 'Añadir a la alianza');
    const close = openModal(titulo, [h('p', { class: 'fh', text: dondeVa })].concat(nodos, (ultimaImg = tipo ? campoImg(im, tipo, 'Imagen', arteFn) : null) ? [ultimaImg] : []), [ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
    ok.addEventListener('click', async () => { ok.disabled = true; const hecho = await anadir(sube); ok.disabled = false; if (hecho) close(); });
    return close;
  }
  async function nuevoLibro(tipo, mundano) {
    const L = await import('./libros.js');
    const b = L.libroVacio();
    b.tipo = tipo;
    if (mundano) b.mundano = true;
    const info = h('p', { class: 'fh lib-pts', 'aria-live': 'polite' });
    const upd = () => { const p = L.libroProblemas(b); info.textContent = L.libroPts(b) + ' Puntos de Construcción' + (p.length ? ' · ' + p[0] : ''); info.classList.toggle('bad', !!p.length); };
    ventana('Añadir ' + (mundano ? 'un libro mundano' : nomLib[tipo][0]), L.libroCampos(b, upd).concat([info]), async sube => {
      let out = L.libroDoc(b);
      if (out.error) { falta(info, out.error); return false; }
      const img = await sube();
      if (img === false) return false;
      if (img) { b.img = img; out = L.libroDoc(b); }
      if (!propia) { filaLibro(L, out, ''); return true; }
      const lid = await L.crearLibro(b);
      if (lid) filaLibro(L, out, lid);
      return !!lid;
    }, tipo === 'Summa' ? 'summa' : 'tractatus');
    upd();
  }
  function nuevoTexto() {
    const t = { n: '', tec: '', forma: '', nivel: '' }, info = h('p', { class: 'fh lib-pts', 'aria-live': 'polite' });
    const upd = () => { info.textContent = Math.ceil(Math.max(0, numv(t.nivel)) / 5) + ' Puntos de Construcción (1 por cada 5 niveles)'; };
    const nIn = inp('', v => { t.n = v; }, { placeholder: 'Nombre del hechizo', maxlength: '120' }), tecS = sel([['', '—']].concat(ARTS_T), '', v => { t.tec = v; }), forS = sel([['', '—']].concat(ARTS_F), '', v => { t.forma = v; });
    const nivI = inp('', v => { t.nivel = v; upd(); }, { type: 'number', min: '1', inputmode: 'numeric' });
    ventana('Añadir un texto de laboratorio', [field('Efecto', nIn, null, 'req'), h('div', { class: 'fld-row tri' }, [field('Técnica', tecS, null, 'req'), field('Forma', forS, null, 'req'), field('Nivel', nivI, null, 'req')]), info], async sube => {
      const n = String(t.n || '').trim(), nivel = parseInt(t.nivel, 10);
      if (!n) { falta(nIn, 'Escribe el efecto (el nombre del hechizo).'); return false; }
      if (!artOf(t.tec)) { falta(tecS, 'Elige la Técnica.'); return false; }
      if (!artOf(t.forma)) { falta(forS, 'Elige la Forma.'); return false; }
      if (!(nivel > 0)) { falta(nivI, 'Indica el nivel del hechizo.'); return false; }
      const img = await sube();
      if (img === false) return false;
      return guardaTexto(Object.assign({ n: n, tec: artOf(t.tec), forma: artOf(t.forma), nivel: nivel }, img ? { img: img } : {}));
    }, 'texto');
    upd();
  }
  async function guardaTexto(out) {
    if (!propia) { filaTexto(out, ''); return true; }
    const doc = Object.assign({ alc: '', dur: '', obj: '', idioma: 'Latín', autor: '', prop: 'Alianza', nota: 'Puntos de Construcción de la alianza' }, out);
    const ref = S.db.collection('textos').doc();
    if (!await dbWrite(() => ref.set(stamp(doc, true)), 'Texto guardado en la biblioteca')) return false;
    localPut('tx', ref.id, doc);
    filaTexto(doc, ref.id);
    return true;
  }
  // vis: «r» a reserve (raw vis) or «f» a source; dato «r12», «f3» (pcedit.js works out its points)
  function nuevoVis(tipo) {
    const v = { n: '', arte: '', peones: '' }, info = h('p', { class: 'fh lib-pts', 'aria-live': 'polite' });
    const upd = () => { const p = Math.max(0, numv(v.peones)); info.textContent = (tipo === 'f' ? 5 * p : Math.ceil(p / 5)) + ' Puntos de Construcción (' + (tipo === 'f' ? '5 por cada peón al año' : '1 por cada 5 peones') + ')'; };
    const nIn = inp('', x => { v.n = x; }, { placeholder: 'El roble del claro, la fuente helada…', maxlength: '80' });
    const aS = sel([['', '—']].concat(ARTS), '', x => { v.arte = x; if (ultimaImg) ultimaImg.redibuja(); }), pIn = inp('', x => { v.peones = x; upd(); }, { type: 'number', min: '1', inputmode: 'numeric' });
    ventana(tipo === 'f' ? 'Añadir una fuente de vis' : 'Añadir vis en bruto', [tipo === 'f' ? field('Nombre', nIn, 'Dónde está o de dónde sale.') : null,
      h('div', { class: 'fld-row' }, [field('Arte', aS, null, 'req'), field(tipo === 'f' ? 'Peones al año' : 'Peones', pIn, null, 'req')]), info].filter(Boolean), async sube => {
      const p = Math.round(numv(v.peones));
      if (!artOf(v.arte)) { falta(aS, 'Elige el Arte del vis.'); return false; }
      if (!(p > 0)) { falta(pIn, 'Indica cuántos peones.'); return false; }
      const img = await sube();
      if (img === false) return false;
      ponFila('Vis', { nombre: [String(v.n || '').trim(), artOf(v.arte)].filter(Boolean).join(', '), dato: tipo + p, arte: artOf(v.arte), n: String(v.n || '').trim(), img: img });
      return true;
    }, tipo === 'f' ? 'fuente' : 'vis', () => (artOf(v.arte) ? { a: artOf(v.arte) } : null));
    upd();
  }
  function nuevoObjeto() {
    const o = { n: '', nivel: '', nota: '' }, info = h('p', { class: 'fh lib-pts', 'aria-live': 'polite' });
    const upd = () => { info.textContent = ptsObj(o.nivel) + ' Puntos de Construcción (2 por cada 5 niveles de efectos)'; };
    const oIn = inp('', x => { o.n = x; }, { placeholder: 'Anillo de…, bastón de…', maxlength: '120' }), nIn = inp('', x => { o.nivel = x; upd(); }, { type: 'number', min: '1', inputmode: 'numeric' });
    ventana('Añadir un objeto encantado', [field('Objeto', oIn, null, 'req'), field('Nivel de los efectos', nIn, null, 'req'), field('Nota', inp('', x => { o.nota = x; }, { placeholder: 'Qué hace' })), info], async sube => {
      if (!String(o.n || '').trim()) { falta(oIn, 'Escribe qué objeto es.'); return false; }
      if (!(numv(o.nivel) > 0)) { falta(nIn, 'Indica el nivel de los efectos.'); return false; }
      const img = await sube();
      if (img === false) return false;
      return filaObjeto({ n: String(o.n).trim(), nivel: Math.round(numv(o.nivel)), nota: String(o.nota || '').trim(), img: img }, '');
    }, 'objeto');
    upd();
  }
  // money (its pounds: 1 point for each 10), a building or anything else (its points written by hand)
  function nuevoLibre(cat) {
    const o = { n: '', pts: '' }, dinero = cat === 'Dinero';
    const nIn = inp('', x => { o.n = x; }, { placeholder: dinero ? 'Opcional: el cofre del tesorero…' : cat === 'Construcción' ? 'Un laboratorio más, una torre…' : 'Qué es', maxlength: '120' });
    const pIn = inp('', x => { o.pts = x; }, { type: 'number', min: '1', inputmode: 'numeric' });
    ventana('Añadir ' + (dinero ? 'dinero' : cat === 'Construcción' ? 'una construcción' : 'otro recurso'), [field(dinero ? 'Concepto' : 'Qué es', nIn, null, dinero ? '' : 'req'),
      field(dinero ? 'Libras de plata' : 'Puntos de Construcción', pIn, dinero ? '1 punto por cada 10 libras.' : cat === 'Construcción' ? 'Cada laboratorio más, 50; uno no estándar, 50 + Tamaño × 20 (Virtud Mayor +20, Menor +10; Defecto Mayor −20, Menor −10; nunca menos de 0).' : null, 'req')], async sube => {
      if (!dinero && !String(o.n || '').trim()) { falta(nIn, 'Escribe qué es.'); return false; }
      if (!(numv(o.pts) > 0)) { falta(pIn, dinero ? 'Indica las libras.' : 'Indica los puntos.'); return false; }
      const img = await sube();
      if (img === false) return false;
      ponFila(cat, dinero ? { nombre: String(o.n || '').trim(), dato: String(Math.round(numv(o.pts))), img: img } : { nombre: String(o.n).trim(), texto: propia ? null : String(o.n).trim(), pts: Math.round(numv(o.pts)), img: img });
      return true;
    }, dinero ? 'dinero' : cat === 'Construcción' ? 'posesion' : 'otros');
  }
  // the ones of the web that are not in the covenant yet, to mark: [[key, title, detail]]
  function eligeVarios(titulo, intro, cand, vacio, hecho) {
    const marcados = new Set();
    const grupo = h('div', { class: 'pj-elige', role: 'group', 'aria-label': titulo }, cand.map(([i, t, s]) => h('label', null, [h('input', { type: 'checkbox', onchange: ev => { if (ev.target.checked) marcados.add(i); else marcados.delete(i); } }),
      h('span', null, [h('b', { text: t }), s ? h('span', { class: 'fh', text: ' · ' + s }) : null])])));
    const ok = h('button', { type: 'button', class: 'btn' }, 'Añadir a la alianza');
    if (!cand.length) apaga(ok, vacio);
    const close = openModal(titulo, [h('p', { class: 'fh', text: intro + ' ' + dondeVa }), cand.length ? grupo : h('p', { class: 'note', text: vacio })], [ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
    ok.addEventListener('click', () => {
      if (!marcados.size) { falta(grupo, 'Marca al menos uno.'); return; }
      hecho([...marcados]);
      close();
      toast(marcados.size === 1 ? 'Añadido a ' + (d.n || 'la alianza') : marcados.size + ' añadidos a ' + (d.n || 'la alianza'));
    });
  }
  // (already in the covenant: a row has its key, or the copy of a book or text says where it came from)
  const tieneRef = ref => filasPc().some(r => r[3] === ref);
  const yaEsta = (col, i) => (propia ? tieneRef(col + ':' + i) : ((recActual() || {})[col] || []).concat(recNuevos[col]).some(x => x.de === i && recPc.some(r => r[3] === x.k)));
  async function asignaLibro(tipo, mundano) {
    const L = await import('./libros.js');
    const cand = L.libros().filter(l => (mundano ? !!l.mundano : !l.mundano && (l.tipo || 'Summa') === tipo) && !yaEsta('libros', l._id))
      .map(l => [l._id, l.n || 'Sin título', [L.libroLabel(l), L.libroPts(l) + ' puntos'].join(', ')]);
    const nom = mundano ? 'libros mundanos' : nomLib[tipo][1];
    eligeVarios('Asignar ' + nom + ' de la web', 'Los ' + (mundano ? 'libros mundanos' : tipo === 'Summa' ? 'libros (summae)' : 'tractatus') + ' de la biblioteca de la web que aún no están en esta alianza.', cand,
      'No hay ' + nom + ' en la biblioteca de la web que no estén ya en esta alianza: añade ' + (mundano || tipo !== 'Summa' ? 'uno' : 'una') + ' con «Crear».', ids => ids.forEach(i => filaLibro(L, S.li[i], i)));
  }
  function asignaTexto() {
    const cand = Object.keys(S.tx || {}).filter(i => S.tx[i] && !yaEsta('textos', i)).map(i => [i, S.tx[i].n || 'Sin nombre', tefo(S.tx[i]) + ' ' + (S.tx[i].nivel || '?') + ', ' + Math.ceil(numv(S.tx[i].nivel) / 5) + ' puntos'])
      .sort((a, b) => a[2].localeCompare(b[2]) || a[1].localeCompare(b[1], 'es'));
    eligeVarios('Asignar textos de laboratorio de la web', 'Los textos de laboratorio de la web que aún no están en esta alianza.', cand,
      'No hay textos de laboratorio en la web que no estén ya en esta alianza: añade uno con «Añadir».', ids => ids.forEach(i => filaTexto(S.tx[i], i)));
  }
  // the raw vis of the saga's stock (the movements of vis), by Art
  function asignaVis() {
    const hay = {};
    Object.values(S.vis || {}).forEach(m => Object.entries((m && m.v) || {}).forEach(([a, n]) => { hay[a] = (hay[a] || 0) + numv(n); }));
    const cand = ARTS.filter(a => hay[a] > 0 && !tieneRef('vis:' + a)).map(a => [a, a, plural(Math.round(hay[a]), 'peón', 'peones') + ', ' + Math.ceil(Math.round(hay[a]) / 5) + ' puntos']);
    eligeVarios('Asignar vis en bruto de la web', 'El vis que hay en la reserva de la saga, por Arte (todo el de cada Arte que marques).', cand, 'No hay vis en la reserva de la saga que no esté ya en esta alianza.',
      ids => ids.forEach(a => ponFila('Vis', { ref: 'vis:' + a, nombre: a, dato: 'r' + Math.round(hay[a]) })));
  }
  // the vis sources of the sheets of Finanzas (the saga's covenant, and this one)
  function asignaFuente() {
    const fuentes = [];
    const de = (g, quien) => (((g || {}).fin || {}).visf || []).forEach(x => { if (x && String(x.n || '').trim() && numv(x.peones) > 0) fuentes.push([quien + ':' + x.n, x, quien]); });
    de(fichaDe(null), 'saga');
    if (!propia) de(fichaDe(id), 'esta');
    const cand = fuentes.filter(([k]) => !tieneRef('visf:' + k)).map(([k, x, q]) => [k, x.n, [x.arte, plural(Math.round(numv(x.peones)), 'peón', 'peones') + ' al año', 5 * Math.round(numv(x.peones)) + ' puntos', q === 'saga' && !propia ? 'de la alianza de la saga' : ''].filter(Boolean).join(', ')]);
    eligeVarios('Asignar fuentes de vis de la web', 'Las fuentes de vis de la hoja de Finanzas con sus peones al año escritos.', cand, 'No hay fuentes de vis con peones en las hojas de Finanzas que no estén ya en esta alianza.',
      ids => ids.forEach(k => { const x = fuentes.find(y => y[0] === k)[1]; ponFila('Vis', { ref: 'visf:' + k, nombre: [x.n, x.arte].filter(Boolean).join(', '), dato: 'f' + Math.round(numv(x.peones)) }); }));
  }
  function asignaObjeto() {
    const cand = Object.keys(S.arm || {}).filter(i => objMagico(S.arm[i]) && !tieneRef('armeria:' + i))
      .map(i => [i, S.arm[i].n || 'Sin nombre', numv(S.arm[i].nivel) ? 'efectos de nivel ' + numv(S.arm[i].nivel) + ', ' + ptsObj(S.arm[i].nivel) + ' puntos' : 'sin nivel de efectos (0 puntos)']);
    eligeVarios('Asignar objetos encantados de la web', 'Los objetos mágicos de la armería de la web.', cand, 'No hay objetos mágicos en la armería que no estén ya en esta alianza.',
      ids => ids.forEach(i => filaObjeto({ n: S.arm[i].n, nivel: numv(S.arm[i].nivel) }, i)));
  }
  function asignaDinero() {
    const lb = Math.round(Object.values(S.tes || {}).reduce((t, m) => t + numv((m || {}).libras), 0));
    const cand = lb > 0 && !tieneRef('tes') ? [['tes', 'La tesorería de la saga', plural(lb, 'libra', 'libras') + ', ' + Math.round(lb / 10) + ' puntos']] : [];
    eligeVarios('Asignar dinero de la web', 'Las libras que hay en la tesorería de la saga.', cand, lb > 0 ? 'La tesorería de la saga ya está en esta alianza.' : 'La tesorería de la saga está vacía.',
      () => ponFila('Dinero', { ref: 'tes', nombre: 'Tesorería de la saga', dato: String(lb) }));
  }
  // «Alianzas» (pág. 153): 50 + Tamaño × 20 (el Tamaño puede ser negativo), Virtud Mayor +20, Menor +10, Defecto Mayor −20, Menor −10 (las gratuitas, 0); nunca menos de 0
  const ptsLab = (l, D) => {
    const extra = (l.vd || []).reduce((t, x) => {
      if (x.por) return t;   // lo que da un objeto no se paga
      const d = ((D && D.vd) || []).find(v => v.n === x.n), p = d ? ({ Mayor: 20, Menor: 10 }[d.valor] || 0) : 0;
      return t + (d && d.clase === 'Virtud' ? p : -p);
    }, 0);
    return Math.max(0, 50 + 20 * Math.round(numv(l.tam)) + extra);
  };
  async function asignaLab() {
    const D = (await import('./laboratory.js')).labData() || await fetch('data/laboratorio.json').then(r => r.json()).catch(() => null);
    const cand = Object.keys(S.lab || {}).filter(i => S.lab[i] && !tieneRef('lab:' + i)).map(i => [i, S.lab[i].n || 'Laboratorio', (numv(S.lab[i].tam) ? 'Tamaño ' + numv(S.lab[i].tam) + ', ' : '') + ptsLab(S.lab[i], D) + ' puntos']);
    // a magus of the covenant with no laboratory gives 50 points back (the standard one he would have had)
    const sin = !propia ? [] : (fichaDe(id).hab.personas || []).filter(p => p.g === 'consejo' && p.pj && S.pj[p.pj] && !tieneRef('sinlab:' + p.pj)
      && !Object.keys(S.lab || {}).some(k => S.lab[k] && S.lab[k].dueno === p.pj)).map(p => ['sin:' + p.pj, 'Sin laboratorio: ' + (S.pj[p.pj].nombre || p.n), 'da 50 puntos (le toca uno estándar y no lo tiene)']);
    eligeVarios('Asignar laboratorios de la web', 'Los laboratorios de la web, como laboratorios de más (50 puntos; con otro Tamaño, 50 + Tamaño × 20; Virtud Mayor +20, Menor +10; Defecto Mayor −20, Menor −10; nunca menos de 0; cada magus ya tiene uno estándar sin coste). Un magus de la alianza sin laboratorio da 50 puntos.', cand.concat(sin),
      'No hay laboratorios en la web que no estén ya en esta alianza, ni magi sin laboratorio.', ids => ids.forEach(i => {
        if (String(i).startsWith('sin:')) { const pj = i.slice(4); ponFila('Construcción', { ref: 'sinlab:' + pj, nombre: 'Sin laboratorio: ' + (S.pj[pj].nombre || 'magus'), pts: -50 }); return; }
        const n = 'Laboratorio «' + (S.lab[i].n || 'sin nombre') + '»'; ponFila('Construcción', { ref: 'lab:' + i, nombre: n, texto: propia ? null : n, pts: ptsLab(S.lab[i], D) });
      }));
  }
  labAcc.asigna = asignaLab; labAcc.azar = () => azar('lab'); labAcc.pinta = pintaLabs;
  import('./laboratory.js').then(m => m.labData());
  labAcc.crea = async () => {
    const m = await import('./laboratory.js'), D = m.labData();
    if (!D) { toast('Cargando las reglas del laboratorio… vuelve a pulsar en un momento.'); return; }
    m.openLabEditor(null, '', null, id => { const l = S.lab[id]; if (l) ponFila('Construcción', { ref: 'lab:' + id, nombre: 'Laboratorio «' + (l.n || 'sin nombre') + '»', texto: propia ? null : 'Laboratorio «' + (l.n || 'sin nombre') + '»', pts: ptsLab(l, D) }); });
  };
  /* one at random: a preview, «Otro al azar» and «Añadir a la alianza». The levels of texts and items, up to the covenant's power */
  const tope = () => (PODER.find(n => n[0] === f.poder) || [])[2] || 50;
  const OBJETOS = ['Anillo', 'Bastón', 'Amuleto', 'Espejo', 'Cáliz', 'Capa', 'Daga', 'Broche', 'Vara', 'Talismán', 'Cinturón', 'Yelmo', 'Collar', 'Cuerno', 'Lámpara'];
  const LUGARES = ['El roble hueco', 'La fuente helada', 'La cueva de los murciélagos', 'El círculo de piedras', 'El nido del águila', 'El prado de las setas', 'El pozo antiguo', 'La cascada', 'El árbol del rayo', 'La ermita en ruinas'];
  const TIT = { summa: 'una summa', tractatus: 'un tractatus', mundano: 'un libro mundano', texto: 'un texto de laboratorio', vis: 'vis en bruto', fuente: 'una fuente de vis', objeto: 'un objeto encantado', dinero: 'dinero', lab: 'una construcción' };
  /* the random ones: the modules they need, loaded once, and one of a kind (cap: the most points it can cost; null when none fits) */
  const AZ = { T: null, L: null, nombres: false, spells: null };
  async function cargaAzar(que) {
    if (!AZ.T) [AZ.T, AZ.L] = await Promise.all([import('./alianzaazar.js'), import('./libros.js')]);
    if ((que === 'summa' || que === 'tractatus' || que === 'mundano' || que === 'lote') && !AZ.nombres) { await (await import('./librosnombres.js')).cargarNombres(); AZ.nombres = true; }
    if (que === 'objeto' && !AZ.spells) AZ.spells = (await import('../info.js')).hechCat().list.filter(s => s && s.n && artOf(s.tec) && artOf(s.forma) && numv(s.nivel) > 0);
  }
  function genUno(que, cap) {
    const lim = cap == null ? Infinity : cap, T = AZ.T;
    if (que === 'summa') {
      for (let i = 0; i < 25; i++) {
        const arte = Math.random() < 2 / 3, nivel = arte ? rnd(5, 20) : rnd(1, 8), max = Math.min(22, arte ? 11 + (20 - nivel) : 11 + 3 * (8 - nivel)), cal = rnd(Math.max(4, max - 8), max);
        if ((arte ? nivel : 3 * nivel) + cal <= lim) return T.recursosAlAzar([['Biblioteca', 'Summa de ' + (arte ? 'un Arte' : 'una Habilidad') + ', nivel ' + nivel + ', calidad ' + cal, '']], 'Al azar.').libros[0];
      }
      return null;
    }
    if (que === 'tractatus') { const hi = Math.min(11, lim); return hi < 3 ? null : T.recursosAlAzar([['Biblioteca', 'Tractatus de calidad ' + rnd(Math.min(6, hi), hi), '']], 'Al azar.').libros[0]; }
    if (que === 'mundano') {
      // a summa or a tractatus of an Ability that is not magical (the title decides it: it comes back marked «mundano»)
      for (let i = 0; i < 60; i++) {
        const sum = Math.random() < 0.7, nivel = rnd(1, 8), cal = rnd(4, Math.min(22, 11 + 3 * (8 - nivel)));
        if (sum ? 3 * nivel + cal > lim : cal > lim) continue;
        const x = T.recursosAlAzar([['Biblioteca', sum ? 'Summa de una Habilidad, nivel ' + nivel + ', calidad ' + cal : 'Tractatus de calidad ' + cal, '']], 'Al azar.').libros[0];
        if (x && x.mundano && AZ.L.libroPts(x) <= lim) return x;
      }
      return null;
    }
    if (que === 'texto') { const t = Math.min(tope(), lim * 5); return t < 1 ? null : T.recursosAlAzar([['Textos de laboratorio', t + ' niveles de hechizos (ninguno por encima de ' + t + ')', '']], 'Al azar.').textos[0] || null; }
    if (que === 'vis') return { arte: pick(ARTS), peones: rnd(3, 30) };
    if (que === 'fuente') return { n: pick(LUGARES), arte: pick(ARTS), peones: rnd(1, 5) };
    if (que === 'objeto') { const s = pick(AZ.spells.filter(x => numv(x.nivel) <= tope())); return s ? { n: pick(OBJETOS) + ' de «' + s.n + '»', nivel: numv(s.nivel), nota: s.n + ' (' + tefo(s) + ' ' + numv(s.nivel) + ')' } : null; }
    if (que === 'dinero') return { libras: rnd(5, 60) * 10 };
    const tam = pick([0, 0, 1, 2, 3]);
    return { n: 'Laboratorio ' + pick(['del sótano', 'de la torre', 'del ala norte', 'de la cripta', 'del claustro', 'de la buhardilla', 'de la cueva']) + (tam ? ' (Tamaño ' + tam + ')' : ''), tam: tam, pts: 50 + 20 * tam };
  }
  const costeLib = (q, x) => (q === 'texto' ? Math.ceil(numv(x.nivel) / 5) : AZ.L.libroPts(x));
  // books and texts at random until the points run out (summae and tractatus more often; the texts fill what is left)
  function loteAzar(P) {
    const out = [];
    let r = P;
    for (let i = 0; i < 500 && r >= 1; i++) {
      const u = Math.random(), q = r < 3 ? 'texto' : u < 0.4 ? 'summa' : u < 0.75 ? 'tractatus' : 'texto';
      const x = genUno(q, r);
      if (!x) continue;
      const c = costeLib(q, x);
      if (!(c >= 1) || c > r) continue;
      out.push({ q: q, x: x, c: c });
      r -= c;
    }
    return out;
  }
  /* the library at random: the master says how many Build Points (at most the ones still to distribute), sees what comes out and adds it */
  async function generaBiblioteca() {
    const quedan = viab.datos().pc.quedan;
    try { await cargaAzar('lote'); } catch (e) { toast('No se han podido cargar los títulos de los libros: prueba otra vez.'); return; }
    const pIn = inp(quedan > 0 ? String(quedan) : '', () => { lote = []; pinta(); }, { type: 'number', min: '1', max: quedan > 0 ? String(quedan) : null, inputmode: 'numeric' });
    const caja = h('div', { class: 'gen-lote', 'aria-live': 'polite' });
    const sacar = h('button', { type: 'button', class: 'btn ghost' }, 'Sacar al azar');
    const ok = h('button', { type: 'button', class: 'btn' }, 'Añadir a la alianza');
    let lote = [];
    const pinta = () => {
      sacar.textContent = lote.length ? 'Otra al azar' : 'Sacar al azar';
      if (!lote.length) { caja.replaceChildren(); apaga(ok, 'Primero pulsa «Sacar al azar».'); return; }
      ok.disabled = false; ok.title = '';
      const nl = lote.filter(y => y.q !== 'texto').length, nt = lote.length - nl, tot = lote.reduce((t, y) => t + y.c, 0);
      caja.replaceChildren(h('p', null, h('b', { text: plural(nl, 'libro', 'libros') + ' y ' + plural(nt, 'texto de laboratorio', 'textos de laboratorio') + ': ' + tot + ' de ' + Math.round(numv(pIn.value)) + ' puntos' })),
        h('ul', { class: 'gen-lote-l' }, lote.map(y => h('li', { text: (y.q === 'texto' ? y.x.n + ' (' + tefo(y.x) + ' ' + y.x.nivel + ')' : AZ.L.libroLabel(y.x) + ': «' + y.x.n + '»' + (y.x.mundano ? ' (mundano)' : '')) + ' · ' + plural(y.c, 'punto', 'puntos') }))));
    };
    const sinSitio = !(quedan > 0) ? (quedan == null ? (propia ? 'La alianza no tiene Puntos de Construcción: elige su nivel de poder en «Principal» (da los que tiene).' : 'La alianza no tiene Puntos de Construcción: escríbelos en «Principal».') : 'No quedan Puntos de Construcción por repartir.') : '';
    const close = openModal('Generar la biblioteca al azar', [h('p', { class: 'fh', text: 'Summae, tractatus y textos de laboratorio al azar (títulos de la base de datos de libros; hechizos del catálogo hasta el nivel que permite el poder de la alianza) hasta gastar los puntos que digas. ' + dondeVa }),
      field('Puntos de Construcción que gastar', pIn, quedan > 0 ? 'Como mucho ' + quedan + ': los que quedan por repartir.' : sinSitio, 'req'), h('div', { class: 'actions' }, [sacar]), caja],
      [ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
    if (sinSitio) { apaga(sacar, sinSitio); pIn.disabled = true; }
    pinta();
    sacar.addEventListener('click', () => {
      const P = Math.round(numv(pIn.value));
      if (!(P > 0)) { falta(pIn, 'Indica cuántos Puntos de Construcción gastar.'); return; }
      if (P > quedan) { falta(pIn, 'Como mucho ' + quedan + ': son los que quedan por repartir.'); return; }
      lote = loteAzar(P);
      if (!lote.length) { falta(pIn, 'Con tan pocos puntos no sale nada: prueba con más.'); return; }
      pinta();
    });
    ok.addEventListener('click', async () => {
      if (!lote.length) { falta(sacar, 'Primero pulsa «Sacar al azar».'); return; }
      ok.disabled = true;
      const hecho = await anadeLote(lote);
      ok.disabled = false;
      if (hecho) { close(); toast(plural(lote.length, 'libro o texto añadido', 'libros y textos añadidos') + ' a ' + (d.n || 'la alianza')); }
    });
  }
  // the saga's covenant: the books and texts go to the saga's library at once (in batches, like alianzaazar.js); another covenant: its copies
  async function anadeLote(lote) {
    if (!propia) { lote.forEach(y => (y.q === 'texto' ? filaTexto(y.x, '') : filaLibro(AZ.L, y.x, ''))); return true; }
    const ops = lote.map(y => {
      const doc = y.q === 'texto' ? Object.assign({ idioma: 'Latín', autor: '', prop: 'Alianza' }, y.x) : y.x;
      return [y.q === 'texto' ? 'tx' : 'li', (y.q === 'texto' ? 'textos/' : 'libros/') + newId((y.q === 'texto' ? 'texto ' : 'libro ') + (doc.tema || doc.n || '')), doc, y.q];
    });
    for (let i = 0; i < ops.length; i += 250) {
      const part = ops.slice(i, i + 250);
      if (!await dbWrite(() => { const b = S.db.batch(); part.forEach(([, ruta, doc]) => b.set(ruta, stamp(doc, true))); return b.commit(); }, null)) return false;
      part.forEach(([key, ruta, doc, q]) => { const did = ruta.slice(ruta.indexOf('/') + 1); localPut(key, did, doc); f.pc.push(q === 'texto' ? ['Textos de laboratorio', '', '', 'textos:' + did, ''] : ['Biblioteca', '', '', 'libros:' + did, '']); });
    }
    pintaReparto(); viab.pinta();
    return true;
  }
  async function azar(que) {
    const libro = que === 'summa' || que === 'tractatus' || que === 'mundano', L = libro ? (await import('./libros.js')) : null;
    try { await cargaAzar(que); } catch (e) { toast('No se han podido cargar los títulos de los libros: prueba otra vez.'); return; }
    const gen = () => genUno(que, null);
    const vista = x => {
      if (!x) return 'No ha salido nada: prueba otra vez.';
      if (libro) return L.libroLabel(x) + ': «' + x.n + '»' + (x.autor ? ', de ' + x.autor : '') + (x.mundano ? ' (libro mundano)' : '') + ' · ' + L.libroPts(x) + ' Puntos de Construcción';
      if (que === 'texto') return x.n + ' (' + tefo(x) + ' ' + x.nivel + ') · ' + Math.ceil(x.nivel / 5) + ' Puntos de Construcción';
      if (que === 'vis') return plural(x.peones, 'peón', 'peones') + ' de vis de ' + x.arte + ' · ' + Math.ceil(x.peones / 5) + ' Puntos de Construcción';
      if (que === 'fuente') return x.n + ': ' + plural(x.peones, 'peón', 'peones') + ' de ' + x.arte + ' al año · ' + 5 * x.peones + ' Puntos de Construcción';
      if (que === 'objeto') return x.n + ', efectos de nivel ' + x.nivel + ' · ' + ptsObj(x.nivel) + ' Puntos de Construcción';
      if (que === 'dinero') return x.libras + ' libras de plata · ' + Math.round(x.libras / 10) + ' Puntos de Construcción';
      return x.n + ' · ' + x.pts + ' Puntos de Construcción';
    };
    const anade = async x => {
      if (libro) {
        if (!propia) { filaLibro(L, x, ''); return true; }
        const lid = await L.crearLibro(x);
        if (lid) filaLibro(L, x, lid);
        return !!lid;
      }
      if (que === 'texto') return guardaTexto(x);
      if (que === 'vis' || que === 'fuente') { ponFila('Vis', { nombre: [x.n, x.arte].filter(Boolean).join(', '), dato: (que === 'fuente' ? 'f' : 'r') + x.peones, arte: x.arte, n: x.n || '', img: x.img }); return true; }
      if (que === 'objeto') return filaObjeto(x, '');
      if (que === 'dinero') { ponFila('Dinero', { dato: String(x.libras), img: x.img }); return true; }
      if (que === 'lab') {
        const m = await import('./laboratory.js'), D = m.labData();
        if (!D) { toast('Cargando las reglas del laboratorio… vuelve a pulsar en un momento.'); return false; }
        const doc = { n: x.n, tam: x.tam, perf: 0, vd: [], obj: [], ajuste: {}, espAjuste: {}, descartes: [], rasgos: '', foco: '', desc: '', dueno: '' }, c = m.labCalc(doc, D);
        if (x.img) doc.img = x.img;
        doc.calc = { car: c.car, esp: c.esp, puntos: c.puntos };
        const lid = await m.guardarLab(null, doc, '', 'Laboratorio creado');
        if (!lid) return false;
        const nom = 'Laboratorio «' + doc.n + '»';
        ponFila('Construcción', { ref: 'lab:' + lid, nombre: nom, texto: propia ? null : nom, pts: ptsLab(S.lab[lid] || doc, D) });
        return true;
      }
      ponFila('Construcción', { nombre: x.n, texto: propia ? null : x.n, pts: x.pts, img: x.img });
      return true;
    };
    const im = {}, tipoImg = { summa: 'summa', tractatus: 'tractatus', texto: 'texto', vis: 'vis', fuente: 'fuente', objeto: 'objeto', dinero: 'dinero', lab: 'laboratorio' }[que] || 'otros';
    let x = gen(), imFld = null;
    const caja = h('p', { class: 'gen-vista', 'aria-live': 'polite', text: vista(x) });
    const otro = h('button', { type: 'button', class: 'btn ghost', onclick: () => { x = gen(); caja.textContent = vista(x); if (imFld) imFld.redibuja(); } }, 'Otro al azar');
    const ok = h('button', { type: 'button', class: 'btn' }, 'Añadir a la alianza');
    const close = openModal('Añadir ' + TIT[que] + ' al azar', [h('p', { class: 'fh', text: '«Otro al azar» lo vuelve a sacar. ' + dondeVa }), caja, imFld = campoImg(im, tipoImg, 'Imagen', () => (que === 'vis' || que === 'fuente') && x && x.arte ? { a: x.arte } : null)], [ok, otro, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
    ok.addEventListener('click', async () => {
      if (!x) { falta(otro, 'No ha salido nada: pulsa «Otro al azar».'); return; }
      ok.disabled = true;
      if (!await guardaImagen(im)) { ok.disabled = false; return; }
      if (im.img && im.img.id) x.img = { id: im.img.id }; else delete x.img;
      const hecho = await anade(x);
      ok.disabled = false;
      if (hecho) { close(); toast('Añadido a ' + (d.n || 'la alianza')); }
    });
  }
  /* the warnings inside each section, each with a button that mends it: the grogs, servants and carters that are missing (the
     characters are made at random), the Boons and Hooks that do not balance (entries of the book are added at random until they do),
     the income that does not cover the expenses (sources of the book) and the Build Points not yet distributed (the library at random) */
  const avisoEl = (n, tit, txt, bot, fn) => h('div', { class: 'cov-aviso cv-' + n, role: 'status' }, [h('span', { class: 'cv-ico', 'aria-hidden': 'true', text: n === 'error' ? '✖' : n === 'ok' ? '✔' : '!' }),
    h('div', null, [h('b', { text: tit }), h('p', { text: txt })]),
    bot ? h('button', { type: 'button', class: 'btn', onclick: ev => fn(ev.currentTarget) }, bot) : null]);
  async function completaVTAlAzar(b) {
    b.disabled = true;
    try { await cargar(); } catch (e) { b.disabled = false; toast('No se han podido cargar las Ventajas y Trabas del libro: prueba otra vez.'); return; }
    usaAjena(id);
    const g = fichaDe(id), nuevas = completaVT(g.vt);
    b.disabled = false;
    if (!nuevas.length) { toast('No he encontrado ninguna del libro que cuadre sin romper una regla: añádelas a mano.'); return; }
    if (await guarda(g, null, 'Ventajas y Trabas al azar: ' + nuevas.join(', '), id)) { pintaVT(); viab.pinta(); }
  }
  // the lab text of the Aegis, made and put among the library's rows (it costs a Build Point for each 5 levels)
  async function creaTextoDelAegis(b) {
    usaAjena(id);
    const g = fichaDe(id), n = nivelAegis(g);
    if (!(n > 0)) return;
    b.disabled = true;
    const fila = await creaTextoAegis(n);
    b.disabled = false;
    if (!fila) return;
    g.pc.push(fila);
    if (await guarda(g, null, 'Texto del Aegis de la Alianza creado (nivel ' + n + ')', id)) { pintaReparto(); viab.pinta(); }
  }
  async function anadeEdificios(b) {
    b.disabled = true;
    const faltan = edificiosEsperados(fichaDe(id)).slice(f.tierras.filter(r => !esTierra(r)).length);
    faltan.forEach(n => { const fila = [n, '', '', 'Por sus Ventajas y Trabas', '']; sonPosesion.add(fila); f.tierras.push(fila); });
    pintaTierras(); viab.pinta();
    b.disabled = false;
    if (faltan.length) toast('Posesiones añadidas: ' + faltan.join(', ') + '.');
  }
  async function arreglaIngresosVT(b) {
    b.disabled = true;
    usaAjena(id);
    const g = fichaDe(id), r = ingresosPendientes(g), msg = [];
    r.faltan.forEach(x => { g.fin.fuentes.push(Object.assign({}, x, { vt: undefined })); msg.push(x.n + ' (' + x.tipo.toLowerCase() + ', ' + x.libras + ' libras)'); });
    if (r.catMal) { const x = g.fin.fuentes[0]; x.tipo = r.catMal; x.libras = CAT_FUENTE[r.catMal]; msg.push('«' + (x.n || 'la principal') + '» pasa a ' + r.catMal.toLowerCase()); }
    b.disabled = false;
    if (!msg.length) return;
    if (await guarda(g, null, 'Fuentes de ingresos según las Ventajas y Trabas: ' + msg.join(', '), id)) { if (ganchos.fuentes) ganchos.fuentes(); viab.pinta(); }
  }
  async function arreglaIngresos(b) {
    b.disabled = true;
    const { FUENTES_LIBRO } = await import('./finanzaslibro.js');
    usaAjena(id);
    const g = fichaDe(id), CATS = [['Exigua', 40], ['Normal', 100], ['Abundante', 250], ['Legendaria', 1000]];
    const finDe = () => { const gg = normalizaHojas(JSON.parse(JSON.stringify(g))); return calcFin(gg, calcHab(gg), gg.vt); };
    const usadas = new Set(g.fin.fuentes.map(x => x.clase).filter(Boolean)), nuevas = [];
    for (let fin = finDe(), i = 0; i < 12 && fin.total > 0 && fin.balance < fin.total * 0.1; fin = finDe(), i++) {
      const falta = fin.total * 1.1 - fin.ingresos, c = CATS.find(y => y[1] >= falta) || CATS[2], libres = FUENTES_LIBRO.filter(y => !usadas.has(y.k)), x = libres.length ? pick(libres) : null;
      g.fin.fuentes.push(Object.assign({ n: x ? x.n : 'Otra fuente de ingresos', tipo: c[0], libras: c[1] }, x ? { clase: x.k } : {}));
      if (x) usadas.add(x.k);
      nuevas.push((x ? x.n : 'Otra fuente') + ' (' + c[0].toLowerCase() + ', ' + c[1] + ' libras)');
    }
    b.disabled = false;
    if (!nuevas.length) return;
    if (await guarda(g, null, 'Fuentes de ingresos al azar: ' + nuevas.join(', '), id)) { if (ganchos.fuentes) ganchos.fuentes(); viab.pinta(); }
  }
  function pintaAvisos() {
    if (nueva) return;
    usaAjena(id);
    const g = fichaDe(id), P = (g.hab || {}).personas || [], aPj = [], aVT = [], aIng = [], aPC = [], aVisVT = [];
    if (!P.some(p => p.g === 'consejo')) aPj.push(['aviso', 'Consejo vacío', 'Añade los magi de la alianza: de ellos salen los grogs, sirvientes y transportistas que hacen falta.', 'Asignar magi', () => openDeSaga('consejo', 'Magos')]);
    const fg = faltanGrogs(P);
    if (fg.length) {
      const n = k => fg.filter(x => x === k).length, txt = [[n('guerrero'), 'guerrero', 'guerreros'], [n('sirviente'), 'sirviente', 'sirvientes'], [n('transportista'), 'transportista', 'transportistas']].filter(x => x[0]).map(x => plural(x[0], x[1], x[2]));
      aPj.push(['error', 'Faltan ' + new Intl.ListFormat('es').format(txt), 'Hace falta un guerrero por magus y los sirvientes y transportistas que piden los habitantes. «Rellenar» crea al azar los que faltan.', 'Rellenar al azar', b => rellenaGrogs(b)]);
    }
    if (g.vt.length && !g.enJuego) {
      const b = balance(g.vt), dd = b.t - b.v;
      if (dd) aVT.push(['aviso', dd > 0 ? 'Faltan Ventajas' : 'Faltan Trabas', 'Las ' + (dd > 0 ? 'Trabas pasan de las Ventajas' : 'Ventajas pasan de las Trabas') + ' en ' + plural(Math.abs(dd), 'punto', 'puntos') + ': la alianza de los personajes tiene que estar compensada.', dd > 0 ? 'Añadir Ventajas al azar' : 'Añadir Trabas al azar', completaVTAlAzar]);
    }
    try {
      const gg = normalizaHojas(JSON.parse(JSON.stringify(g))), fin = calcFin(gg, calcHab(gg), gg.vt), lb = x => plural(Math.round(x * 10) / 10, 'libra', 'libras');
      if (!gg.fin.fuentes.length && fin.total > 0) aIng.push(['error', 'Sin ingresos', 'Gasta ' + lb(fin.total) + ' al año y no tiene ninguna fuente de ingresos.', 'Añadir ingresos al azar', arreglaIngresos]);
      else if (fin.balance < 0) aIng.push(['error', 'No se sostiene', 'Ingresa ' + lb(fin.ingresos) + ' y gasta ' + lb(fin.total) + ' al año: le faltan ' + lb(-fin.balance) + '.', 'Añadir ingresos al azar', arreglaIngresos]);
      else if (fin.total > 0 && fin.balance < fin.total * 0.1) aIng.push(['aviso', 'Se sostiene por poco', 'Ingresa ' + lb(fin.ingresos) + ', gasta ' + lb(fin.total) + ' y le sobran ' + lb(fin.balance) + '.', 'Añadir ingresos al azar', arreglaIngresos]);
    } catch (e) { /* the accounts cannot be worked out yet */ }
    // the Boons and Hooks against the sources of income of the treasury
    try {
      const r = ingresosPendientes(g);
      if (r.faltan.length) aIng.push(['aviso', r.faltan.length === 1 ? 'Falta una fuente de ingresos' : 'Faltan ' + r.faltan.length + ' fuentes de ingresos', 'Por sus Ventajas y Trabas la alianza tiene ' + plural(r.esp.length, 'fuente', 'fuentes') + ' de ingresos (' + r.esp.map(x => x.n.toLowerCase() + ': ' + x.tipo.toLowerCase()).join(', ') + ') y en Tesorería hay ' + (g.fin.fuentes.length || 'ninguna') + '.', 'Añadir las que faltan', arreglaIngresosVT]);
      else if (r.catMal) aIng.push(['aviso', 'La fuente principal no es ' + r.catMal.toLowerCase(), 'Por sus Ventajas y Trabas la fuente principal es ' + r.catMal.toLowerCase() + ' (' + CAT_FUENTE[r.catMal] + ' libras al año) y en Tesorería no hay ninguna de esa categoría.', 'Poner la principal como ' + r.catMal.toLowerCase(), arreglaIngresosVT]);
    } catch (e) { /* the sheet cannot be read yet */ }
    try {
      const rf = rolesFaltan(g);
      if (rf.length) {
        const nom = new Intl.ListFormat('es').format(rf.map(k => ROLES_VT[k][0].toLowerCase()));
        aPj.push(['aviso', rf.length === 1 ? 'Falta una función' : 'Faltan ' + rf.length + ' funciones', 'Por sus Ventajas y Trabas la alianza tiene ' + nom + ', y ningún habitante tiene esa función (se le da a cada uno en su fila).', 'Asignar o crear al azar', cumpleRoles]);
      }
    } catch (e) { /* the sheet cannot be read yet */ }
    // buildings and vis the Boons and Hooks give
    const aCon = [];
    try {
      const ed = edificiosEsperados(g), pos = f.tierras.filter(r => !esTierra(r)).length;
      if (ed.length > pos) aCon.push(['aviso', ed.length - pos === 1 ? 'Falta una posesión' : 'Faltan ' + (ed.length - pos) + ' posesiones', 'Por sus Ventajas y Trabas la alianza tiene ' + plural(ed.length, 'edificio', 'edificios') + ' (' + ed.map(x => x.toLowerCase()).join(', ') + ') y aquí hay ' + (pos || 'ninguna') + ' posesión' + (pos === 1 ? '' : 'es') + '.', 'Añadir las que faltan', anadeEdificios]);
    } catch (e) { /* the buildings cannot be worked out yet */ }
    try {
      const vv = (g.vt || []).map(p => p.id).filter(k => VIS_VT[k]);
      if (vv.length && !((g.fin || {}).visf || []).length) aVisVT.push(['aviso', 'Sin fuentes de vis', 'Por ' + new Intl.ListFormat('es').format([...new Set(vv)].map(k => VIS_VT[k])) + ' la alianza tiene vis, y no hay ninguna fuente de vis en la hoja de Finanzas.', 'Añadir una fuente al azar…', () => azar('fuente')]);
    } catch (e) { /* the sheet cannot be read yet */ }
    try {
      const pc = viab.datos().pc;
      if (pc.pres && pc.quedan > 0) aPC.push(['aviso', 'Puntos sin repartir', 'Quedan ' + plural(pc.quedan, 'Punto de Construcción', 'Puntos de Construcción') + ' sin repartir (de ' + pc.pres + ').', 'Repartir al azar…', () => generaBiblioteca()]);
      else if (pc.pres && pc.quedan < 0) aPC.push(['error', 'Te pasas de puntos', 'Se reparten ' + plural(-pc.quedan, 'Punto de Construcción', 'Puntos de Construcción') + ' de más: quita alguno de las filas.']);
    } catch (e) { /* the counter cannot be worked out yet */ }
    // the Aegis: its lab text in the library and a magus who can cast it (alone or with the Wizard's Communion); the vis the permanent spells take
    const aVis = [];
    if (propia) {
      try {
        const r = compruebaAegis(g);
        r.items.forEach(i => aVis.push([i.n, i.tit, i.t, i.fix === 'texto' ? 'Crear el texto' : null, i.fix === 'texto' ? creaTextoDelAegis : null]));
        if (r.ok) aVis.push(['ok', 'El Aegis se puede lanzar', r.ok.quien + (r.ok.via === 'solo' ? ' lo lanza él solo (total ' + r.ok.total + ' contra nivel ' + r.ok.nivel + ')' : ' lo lanza con la Comunión de Hechiceros junto a ' + r.ok.grupo.filter(x => x !== r.ok.quien).join(', ') + ' (a nivel ' + r.ok.nivel + ' cada uno, total ' + r.ok.total + ')') + ' y gasta ' + plural(r.ok.mag, 'peón', 'peones') + ' de vis al año.']);
      } catch (e) { console.error(e); }
    }
    try {
      const perm = visPermanentes(g), fuentes = ((g.fin || {}).visf || []).reduce((t, x) => t + visAnual(x, g.fin), 0);
      if (perm > 0 && fuentes < perm) aVis.push(['aviso', 'Las fuentes de vis no cubren los hechizos permanentes', 'Gastan ' + plural(perm, 'peón', 'peones') + ' de vis al año y las fuentes dan ' + fuentes + '.', 'Añadir una fuente al azar…', () => azar('fuente')]);
    } catch (e) { /* the sources cannot be worked out yet */ }
    [[avPj, aPj], [avVT, aVT], [avIng, aIng], [avPC, aPC], [avVis, aVisVT.concat(aVis)], [avCon, aCon]].forEach(([box, L]) => box.replaceChildren(...L.map(a => avisoEl(...a))));
  }
  { const pinta0 = viab.pinta; viab.pinta = () => { pinta0(); pintaAvisos(); }; }
  pintaVT(); avisoPoder(); pintaTpl(); pintaPjs(); pintaReparto(); pintaAvisos();

  // ----- Notas del máster
  if (!propia && S.owner === true) body.push(sec('Notas del máster', false, [field('Solo las ves tú en la web', h('textarea', { rows: 4, oninput: ev => { d.notasM = ev.target.value; } }, d.notasM || ''))]));

  // ----- the guided steps: a new covenant goes through the template, the essentials and the data and is then opened again (now saved)
  // for its Boons and Hooks, Build Points and inhabitants; «Editar» keeps all the sections at once
  const asistente = nueva || !!opts.asistente;
  const navBtns = [];
  // («Crear» a new one; one that exists saves itself: in the steps, the last one ends with «Terminar», that closes it)
  const save = h('button', { type: 'button', class: 'btn' }, nueva ? 'Crear' : 'Terminar');
  let irA = null;
  /* what is missing or wrong in each part of the form: [the control, the message] or null. The steps do not go on and the covenant is
     not saved until it is right */
  const VALIDA = {
    'Principal': () => (!propia && !String(d.n || '').trim() ? [nameIn, 'Escribe el nombre de la alianza.']
      : nueva && !(numv(f.presupuesto) > 0) ? [presIn, 'Indica cuántos Puntos de Construcción tiene la alianza: elige unos recursos de partida (débil, media o poderosa) o escribe el número.'] : null),
    'Datos de la alianza': () => (String(f.fundada || '').trim() !== '' && !(numv(f.fundada) > 0) ? [fundIn, 'El año de fundación tiene que ser un número de año, como 1150.']
      : anio && numv(f.fundada) > anio ? [fundIn, 'Fundada en ' + f.fundada + ', pero la saga va por ' + anio + ': pon un año igual o anterior.'] : null)
  };
  const errorDe = t => (VALIDA[t] ? VALIDA[t]() : null);
  if (asistente) {
    const por = t => body.find(e => e.querySelector && e.querySelector('summary') && e.querySelector('summary').textContent === t);
    const orden = nueva ? ['Empezar desde', 'Principal', 'Datos de la alianza', 'Sobrenatural'] : ['Construcciones', 'Ventajas y Trabas', 'Habitantes', 'Biblioteca', 'Sobrenatural', 'Tesorería', 'Notas del máster'];
    const pasos = orden.map(por).filter(Boolean);
    if (!nueva) { const dat = por('Datos de la alianza'); if (dat) pasos.unshift(dat); }
    const ind = h('ol', { class: 'cov-pasos', 'aria-label': 'Pasos' });
    let pi = 0;
    const ant = h('button', { type: 'button', class: 'btn ghost' }, '← Anterior'), sig = h('button', { type: 'button', class: 'btn ghost' }, 'Siguiente →');
    const titulo = e => e.querySelector('summary').textContent;
    const malos = new Set();
    // going forward checks every step on the way: the first one with a problem stops it, says what and puts the cursor there
    const ir = i => {
      i = Math.max(0, Math.min(pasos.length - 1, i));
      for (let k = pi; k < i; k++) {
        const err = errorDe(titulo(pasos[k]));
        if (err) { malos.add(k); ir(k); falta(err[0], err[1]); return false; }
        malos.delete(k);
      }
      pi = i;
      pasos.forEach((e, k) => { e.hidden = k !== pi; e.open = true; });
      ind.replaceChildren(...pasos.map((e, k) => h('li', { class: (k === pi ? 'on' : k < pi ? 'hecho' : '') + (malos.has(k) && k !== pi ? ' mal' : '') }, [h('button', { type: 'button', class: 'lnk', onclick: () => ir(k), text: (k + 1) + '. ' + e.querySelector('summary').textContent })])));
      // only the buttons that do something: no «Anterior» on the first step; on the last, «Crear» (or «Terminar») instead of «Siguiente»
      ant.hidden = pi === 0; sig.hidden = pi === pasos.length - 1; save.hidden = pi !== pasos.length - 1;
      viab.el.hidden = nueva;
      viab.pinta();
      return true;
    };
    ant.addEventListener('click', () => ir(pi - 1)); sig.addEventListener('click', () => ir(pi + 1));
    pasos.forEach(e => e.classList.add('cov-paso'));
    body.length = 0; body.push(ind, viab.el, ...pasos);
    ir(0);
    irA = t => { const i = pasos.findIndex(e => titulo(e) === t); if (i >= 0) { pi = Math.min(pi, i); ir(i); } };
    navBtns.push(ant, sig);
  } else {
    // «Editar»: the same parts as tabs, one at a time (the first one shown is the one that used to start open)
    save.hidden = true;   // (no «Guardar»: it saves itself)
    const secs = body.filter(e => e.matches && e.matches('details.cov-sec'));
    const titulo = e => e.querySelector('summary').textContent;
    const tabsEl = h('div', { class: 'tabs cov-tabs', role: 'tablist', 'aria-label': 'Partes de la alianza' });
    const pon = i => {
      secs.forEach((e, k) => { e.hidden = k !== i; e.open = true; });
      tabsEl.replaceChildren(...secs.map((e, k) => h('button', { type: 'button', class: 'tab', role: 'tab', 'aria-selected': String(k === i), 'aria-current': k === i ? 'page' : null, onclick: () => pon(k) }, titulo(e))));
    };
    secs.forEach(e => e.classList.add('cov-paso'));
    const ini = Math.max(0, secs.findIndex(e => e.open));
    body.length = 0; body.push(h('div', { class: 'tabs-wrap cov-tabs-w' }, [tabsEl]), viab.el, ...secs);
    pon(ini);
    irA = t => { const i = secs.findIndex(e => titulo(e) === t); if (i >= 0) pon(i); };
  }

  /* the panel of Build Points and viability (and the charts that hang from it) is redrawn a moment after the last change, not on every key:
     it reads and checks the whole sheet. Once the window is closed, it is not redrawn */
  let abierta = false;
  { const ya = viab.pinta; let t = null; viab.pinta = () => { clearTimeout(t); t = setTimeout(() => { if (!abierta || viab.el.isConnected) ya(); }, 200); }; }
  // ----- Save
  const actions = [save].concat(navBtns, [h('button', { type: 'button', class: 'btn ghost', onclick: () => cierra.ask() }, nueva ? 'Cancelar' : 'Cerrar')]);
  // (the saving stops first, and whatever was saving ends; if it cannot be deleted, the editor opens again, saving as it changes)
  if (id) actions.push(confirmButton('Borrar', 'Pulsa otra vez para borrar', async () => {
    if (auto) await auto.apaga();
    if (await dbWrite(() => S.db.doc('alianzas/' + id).delete(), 'Alianza borrada')) { localDel('al', id); cierra(); if (opts.onDeleted) opts.onDeleted(id); }
    else if (auto) { cierra(); abrirCreador(Object.assign({}, opts, { libro: null, _antes: null, _como: null })); }
  }));
  if (opts._antes) opts._antes();   // (drawn again from what is saved: the old window goes away just now, with no gap)
  const cierra = (() => { const c = openModal(propia ? 'Ficha de ' + sagaCov().n : nueva ? 'Nueva alianza' : d.n || 'Alianza', body, actions, guard); const f2 = () => c(); f2.ask = c.ask; return f2; })();
  const caja = [...document.querySelectorAll('.modal')].pop();
  abierta = true;
  if (caja) caja.classList.add('cov-ancha');   // a wide window: the editor has a lot to show

  if (opts._paso && irA) irA(opts._paso);
  if (opts._como) restaura(caja, opts._como);
  avisoDup();
  if (opts.libro && [...origenSel.options].some(o => o.value === 'libro:' + opts.libro)) { origenSel.value = 'libro:' + opts.libro; sinPreguntar = nueva; origenSel.dispatchEvent(new Event('change')); }
  save.addEventListener('click', async () => {
    if (!nueva) { cierra.ask(); return; }   // «Terminar»: it is all saved already
    const nombre = String(d.n || '').trim();
    for (const t of Object.keys(VALIDA)) {
      const err = errorDe(t);
      if (!err || !err[0] || !err[0].isConnected) continue;   // (a part that is not in this window: it was checked when it was saved)
      if (irA) irA(t); else { const s = err[0].closest('details'); if (s) s.open = true; }
      falta(err[0], err[1] + (irA ? '' : ' (sección «' + t + '»)'));
      return;
    }
    save.disabled = true;
    try {
      const ok = propia ? await guardaPropia() : await guardaAjena(nombre);
      if (ok) cierra();
    } finally { save.disabled = false; }
  });

  // the sheet's own fields of the form go over the sheet as it is saved now (the big editors save theirs apart)
  const copiaForm = (g, soloLlenos) => {
    const p = (k, v) => { if (!soloLlenos || String(v == null ? '' : v).trim() !== '') g[k] = v; };
    ['lugar', 'coords', 'mapa', 'aegis', 'fundada', 'estacion', 'notas'].concat(propia ? [] : ['presupuesto']).forEach(k => p(k, f[k]));
    guardaAura(g, anio);
    g.reputaciones = f.reputaciones; g.tierras = f.tierras; g.imgs = f.imgs || {};
    if (!propia || !soloLlenos) g.poder = f.poder || g.poder;
    if (propia && !PAQUETES[tpl.nivel]) g.pc = f.pc;   // the reparto of the tab «Recursos» (resources chosen now put theirs)
    return g;
  };
  async function aplicaPlantilla() {
    if (!(tpl.sit || tpl.nivel)) return true;
    return aplicaPregen({ sit: tpl.sit, nivel: tpl.nivel, estacion: f.estacion || '', libros: propia ? tpl.libros : '', aegis: nivelAegis(f) || '', cid: null });
  }
  async function guardaPropia() {
    if (!(await aplicaPlantilla())) return false;
    const g = copiaForm(fichaDe(null), !!(tpl.sit || tpl.nivel)), mov = PAQUETES[tpl.nivel] ? [] : pasaAHojas(g);
    if (!(await guarda(g, { tribunal: d.tribunal }, 'Ficha de la alianza guardada', id))) return false;
    await movimientosVis(mov);
    return true;
  }
  async function guardaAjena(nombre) {
    const doc = { n: nombre, tribunal: d.tribunal, relacion: d.relacion || '', porque: String(d.porque || '').trim(), estadoAl: d.estadoAl || 'activa', ruinas: d.estadoAl === 'ruinas' || d.estadoAl === 'desaparecida',
      etiquetas: d.etiquetas, nmagi: parseInt(d.nmagi, 10) || '', notasM: String(d.notasM || '').trim(),
      aura: d.aura === '' || d.aura == null ? '' : Math.max(0, parseInt(d.aura, 10) || 0), fundada: parseInt(f.fundada, 10) || '', estacion: f.estacion || '', notas: String(f.notas || '').trim() };
    let nid = id;
    if (nueva) {
      const ref = S.db.collection('alianzas').doc();
      if (!await dbWrite(() => ref.set(stamp(doc, true)), 'Alianza creada: ' + nombre)) return false;
      localPut('al', ref.id, doc); nid = ref.id;
    } else {
      const antes = S.al[id];
      if (!await dbWrite(() => S.db.doc('alianzas/' + id).update(stamp(doc)), 'Alianza guardada: ' + nombre)) return false;
      localPut('al', id, Object.assign({}, antes, doc));
    }
    // (into the new covenant, named: nothing here depends on the covenant the page shows)
    if (tpl.sit || tpl.nivel) await aplicaPregen({ sit: tpl.sit, nivel: tpl.nivel, estacion: f.estacion || '', libros: '', aura: d.aura, aegis: nivelAegis(f) || '', cid: nid });
    // the old «Magi que importan» go into its sheet of inhabitants, with the rest of its characters (the tab «Habitantes»)
    const g = copiaForm(fichaDe(nid), !!(tpl.sit || tpl.nivel));
    // (a covenant made without a template starts with its source of income, as the book says)
    if (nueva && !tpl.sit && !tpl.nivel) { normalizaHojas(g); if (!g.fin.fuentes.length) fuentesEsperadas(g).forEach(x => g.fin.fuentes.push(x)); }
    if (!tpl.nivel && !nueva) pasaAHojas(g);
    legado.forEach(m => { const v = personaLegado(m); if (!g.hab.personas.some(p => p.g === v.g && sinTilde(p.n) === sinTilde(v.n))) g.hab.personas.push(Object.assign(v, { don: 'Estándar' })); });
    if (!await guarda(g, legado0 ? { magi: [] } : {}, 'Ficha de ' + nombre + ' guardada', nid)) return false;
    // its library and Build Points, at random (alianzarecursos.js)
    const rec = tpl.nivel || '';
    if (rec) { const m = await import('./alianzarecursos.js'); await m.ponFilas({ id: nid, n: nombre, trib: d.tribunal }, rec); }
    else if (recTocado && !nueva) {
      // the reparto changed in the tab «Recursos»: its rows, and the books and texts of the rows that are left
      const m = await import('./alianzarecursos.js'), r0 = S.al[nid].rec || { nivel: '', anio: anio || '', libros: [], textos: [] };
      const pc = recPc.filter(r => String(r[1] || '').trim() || numv(r[2])).map(r => r.slice(0, 4)), k = new Set(pc.map(r => r[3]).filter(Boolean));
      if (!await m.guardaRec({ id: nid, n: nombre, trib: d.tribunal }, Object.assign({}, r0, { pc: pc, libros: (r0.libros || []).concat(recNuevos.libros).filter(x => k.has(x.k)), textos: (r0.textos || []).concat(recNuevos.textos).filter(x => k.has(x.k)) }), 'Reparto de ' + nombre + ' guardado')) return false;
    }
    if (nueva) {
      if (opts.onSaved) opts.onSaved(nid); else location.hash = '#alianza--' + nid;
      // now it is saved: its steps of Boons and Hooks, Build Points and inhabitants, once the page has settled
      setTimeout(() => abrirCreador({ id: nid, asistente: true }), 300);
    }
    return true;
  }

  /* ----- a covenant that exists saves itself as it goes (autoguardado.js): each part of the form that changes (its own fields, the aura,
     the lands, the reparto, another covenant's data…) is saved a moment after; the big parts (characters, Boons and Hooks, books…)
     already save themselves as they are made. A template is applied as soon as it is chosen (and asked first if it deletes anything) */
  if (!nueva && caja) {
    const FICHA = ['lugar', 'coords', 'mapa', 'aegis', 'fundada', 'estacion', 'notas', 'poder', 'reputaciones', 'tierras', 'imgs', 'aura'].concat(propia ? ['pc'] : ['presupuesto']);
    const META = propia ? ['tribunal'] : ['n', 'tribunal', 'relacion', 'porque', 'estadoAl', 'etiquetas', 'nmagi', 'notasM', 'aura'];
    const claves = [...new Set(FICHA.concat(META, propia ? [] : ['legado', 'rec']))];
    const valor = k => (k === 'aura' ? [au, d.aura, auraTocada, regioTocada] : k === 'legado' ? legado.map(m => [m[0], m[1], m.apr || ''])
      : k === 'rec' ? (recTocado ? [recPc, recNuevos.libros.map(x => x.k), recNuevos.textos.map(x => x.k)] : null) : META.includes(k) ? d[k] : f[k]);
    const foto = () => JSON.stringify(Object.fromEntries(claves.map(k => [k, valor(k)])));
    const valida = () => (!propia && errorDe('Principal')) || errorDe('Datos de la alianza');
    // what changed of another covenant's own data, as its document keeps it
    const metaDe = ks => {
      const o = {};
      ks.forEach(k => {
        if (k === 'n') o.n = String(d.n || '').trim();
        else if (k === 'porque' || k === 'notasM') o[k] = String(d[k] || '').trim();
        else if (k === 'estadoAl') { o.estadoAl = d.estadoAl || 'activa'; o.ruinas = o.estadoAl === 'ruinas' || o.estadoAl === 'desaparecida'; }
        else if (k === 'nmagi') o.nmagi = parseInt(d.nmagi, 10) || '';
        else if (k === 'aura') o.aura = d.aura === '' || d.aura == null ? '' : Math.max(0, parseInt(d.aura, 10) || 0);
        else if (k === 'relacion') o.relacion = d.relacion || '';
        else o[k] = d[k];
      });
      return o;
    };
    // the parts of the form that changed, over the sheet as it is saved now
    const aplica = (g, ks) => {
      ks.forEach(k => { if (k === 'aura') guardaAura(g, anio); else if (k === 'poder') g.poder = f.poder || g.poder; else if (k === 'imgs') g.imgs = f.imgs || {}; else g[k] = f[k]; });
      return g;
    };
    const guardaPartes = async (antes, ahora) => {
      const A = JSON.parse(antes), N = JSON.parse(ahora), ks = claves.filter(k => JSON.stringify(A[k]) !== JSON.stringify(N[k]));
      const enFicha = ks.filter(k => FICHA.includes(k)), enMeta = ks.filter(k => META.includes(k));
      if (propia) {
        if (enFicha.length) {
          const g = aplica(fichaDe(null), enFicha), mov = enFicha.includes('pc') ? pasaAHojas(g) : [];
          if (!(await guarda(g, enMeta.length ? { tribunal: d.tribunal } : {}, null, id))) return false;
          if (mov.length) await movimientosVis(mov);
          return true;
        }
        return enMeta.length ? !!(await writeEstado({ tribunal: d.tribunal }, null)) : true;
      }
      if (enMeta.length) {
        const patch = metaDe(enMeta);
        if (!(await dbWrite(() => S.db.doc('alianzas/' + id).update(stamp(patch))))) return false;
        localPut('al', id, Object.assign({}, S.al[id], patch));
      }
      if (enFicha.length || ks.includes('legado') || ks.includes('rec')) {
        const g = aplica(fichaDe(id), enFicha);
        if (ks.includes('rec')) pasaAHojas(g);
        // (the old «Magi que importan» go into its sheet of inhabitants, with the rest of its characters)
        legado.forEach(m => { const v = personaLegado(m); if (!g.hab.personas.some(p => p.g === v.g && sinTilde(p.n) === sinTilde(v.n))) g.hab.personas.push(Object.assign(v, { don: 'Estándar' })); });
        if (!(await guarda(g, legado0 ? { magi: [] } : {}, null, id))) return false;
      }
      if (ks.includes('rec')) {
        /* its reparto: its rows, and the books and texts of the rows that are left. Only the new books and texts the photo of this save
           has go into it (and only those leave recNuevos): one added while it saves is saved the next time */
        const enFoto = new Set(N.rec ? N.rec[1].concat(N.rec[2]) : []);
        const nl = recNuevos.libros.filter(x => enFoto.has(x.k)), nt = recNuevos.textos.filter(x => enFoto.has(x.k));
        const m = await import('./alianzarecursos.js');
        if (!S.al[id]) return false;
        const r0 = S.al[id].rec || { nivel: '', anio: anio || '', libros: [], textos: [] };
        const pc = recPc.filter(r => String(r[1] || '').trim() || numv(r[2])).map(r => r.slice(0, 4)), k = new Set(pc.map(r => r[3]).filter(Boolean));
        if (!(await m.guardaRec({ id: id, n: String(d.n || '').trim(), trib: d.tribunal }, Object.assign({}, r0, { pc: pc, libros: (r0.libros || []).concat(nl).filter(x => k.has(x.k)), textos: (r0.textos || []).concat(nt).filter(x => k.has(x.k)) }), null))) return false;
        recNuevos = { libros: recNuevos.libros.filter(x => !enFoto.has(x.k)), textos: recNuevos.textos.filter(x => !enFoto.has(x.k)) };
        // what is saved: the photo taken before writing, with its new books and texts already in the resources (no longer pending)
        if (N.rec) N.rec = [N.rec[0], [], []];
        return JSON.stringify(N);
      }

      return true;
    };
    // drawn again from what is saved: the same window, step or tab, scroll and field
    const recargar = como => {
      const v = caja.querySelector('details.cov-paso:not([hidden]) > summary');
      abrirCreador(Object.assign({}, opts, { libro: null, _como: como, _paso: v ? v.textContent : '', _antes: () => cierra() }));
    };
    auto = autoGuardado({ caja: caja, foto: foto, guardar: guardaPartes, valida: valida, rutas: [propia ? 'saga/estado' : 'alianzas/' + id], recargar: recargar, cierra: () => cierra() });
    plantillaYa = async () => {
      await auto.ya();
      auto.estado.textContent = 'Aplicando la plantilla…';
      const ok = propia ? await guardaPropia() : await guardaAjena(String(d.n || '').trim());
      Object.assign(tpl, { origen: '', sit: '', nivel: '', desdeLibro: null });
      if (ok) { toast('Plantilla aplicada. «Deshacer» la quita.'); auto.apaga(); recargar({}); } else auto.estado.textContent = 'No se ha podido aplicar la plantilla';
    };
  }
}

export { abrirCreador };
