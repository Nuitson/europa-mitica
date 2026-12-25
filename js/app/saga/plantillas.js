/* Plantillas de personajes (Reglas básicas, cap. «Personajes»: grogs, compañeros y magi de las doce Casas; y los habitantes de la
   alianza de «Alianzas», sección 4, págs. 59–76: libro 'Alianzas' y entorno, agrupados como en el libro).
   «Empezar desde una plantilla», dentro del personaje nuevo (y del PNJ nuevo), vuelve a abrir el editor con la plantilla ya rellena;
   luego se personaliza como cualquier ficha. Las criaturas tienen las suyas, del Bestiario (saga/bestiarioasist.js).
   Plantillas de la saga (plantillas/{id}, solo las suben los másteres): un personaje de la saga guardado como plantilla, o un archivo
   .json subido a mano: un personaje exportado («Exportar personaje»), o plantillas con el formato del libro (el «ejemplo» que se descarga). */
import { ARTS, h } from '../base.js';
import { CHARS, S, tkey } from './state.js';
import { canWrite, clone, curSeason, guessCat, newId } from './rules.js';
import { dbWrite, falta, localDel, localPut, openModal, pjsSorted, stamp, toast } from './core.js';
import { casaVariantes, ensureHouse, tipoSangreDe, vdEntry, vdNormalize, vdNota, vdSlots } from '../creation/rules.js';
import { efectosDe } from './virtudesjuego.js';

let CACHE = null;
async function cargar() {
  if (CACHE) return CACHE;
  const r = await fetch('data/plantillas.json');
  if (!r.ok) throw new Error('plantillas');
  CACHE = await r.json();
  return CACHE;
}
const TIPO = { grog: 'Grog', companero: 'Compañero', magus: 'Magus' };
const GRUPOS = [['grog', 'Grogs'], ['companero', 'Compañeros'], ['magus', 'Magi (una plantilla por Casa)']];
/* the sections of «Alianzas» (sección 4) where its templates are */
const ENTORNOS = [['torre', 'Una torre aislada'], ['senorio', 'Un señorío feudal'], ['castillo', 'Un castillo grande'], ['magico', 'Un entorno mágico'],
  ['interesantes', 'Hacer interesantes a los habitantes de la alianza'], ['tematicos', 'Habitantes de la alianza temáticos']];
const TXT_ALIANZAS = 'Los personajes de esta sección son para utilizarlos como plantillas para grogs, como ampliación a los que vienen en las páginas 29 a 35 de ArM5. Al igual que aquellos, estos se pueden (y se deben) ajustar y personalizar para introducirlos en tu saga.';

/* a template → the editor's draft; virtues/flaws are sorted by the compendium (what it doesn't know goes to the notes) */
function aBorrador(t) {
  const [ca] = curSeason();
  const car = Object.assign({}, t.car), artes = {};
  Object.keys(t.artes || {}).forEach(a => { const v = Number(t.artes[a].v) || 0; artes[a] = v * (v + 1) / 2; });   // (the book gives levels; the sheet keeps px)
  const virtudes = [], defectos = [], sinResolver = [];
  (t.vd || []).forEach(x => {
    for (let i = 0; i < (x.veces || 1); i++) {
      const o = vdNormalize({ n: x.n });
      if (x.tipo) o.tipo = x.tipo;
      if (x.detalle) o.detalle = x.detalle;
      if (x.valor) o.valor = x.valor;
      if (x.estrella) o.estrella = true;
      if (x.gratis) { o.valor = 'Gratuita'; o.nota = 'Gratuita por la casa ' + (t.casa || ''); }   // a House gift the page cannot tell (a tradition of its own)
      // «Característica Notable» + Destreza, «Negado con (Tipo Habilidad)» + Habilidades Marciales: the note fills the name's choice
      if (!o.obj && o.detalle) {
        const clase = vdEntry(o, 'virtud') ? 'virtud' : 'defecto', s = (vdSlots(o, clase) || [])[0];
        const pick = s && (s.k === 'car' ? CHARS.find(c => c.toLowerCase() === o.detalle.toLowerCase()) : s.k === 'art' || s.k === 'forma' || s.k === 'tec' ? ARTS.find(a => a.toLowerCase() === o.detalle.toLowerCase()) : s.k === 'lista' ? (tipoSangreDe(o.detalle) || o.detalle) : s.k ? o.detalle : '');
        if (pick) { o.obj = pick; delete o.detalle; }
      }
      if (vdEntry(o, 'virtud')) virtudes.push(o);
      else if (vdEntry(o, 'defecto')) defectos.push(o);
      else sinResolver.push(o);
    }
  });
  // what the compendium doesn't name the same way (Característica Notable, Deficiencia…): sorted by its name; the editor lets the player pick the exact one
  // (the «Alianzas» ones say what each is: estatus or virtud go with the virtues, defecto with the flaws)
  sinResolver.forEach(o => (o.tipo === 'defecto' || (!o.tipo && /^(deficiencia|enemigo|negado|atormentado|voto|comunicaci[oó]n mediocre)/i.test(o.n)) ? defectos : virtudes).push(o));
  virtudes.concat(defectos).forEach(o => { delete o.tipo; });
  // its kind, its value and its page, as when it is picked in the editor (the book's template only has the name)
  [[virtudes, 'virtud'], [defectos, 'defecto']].forEach(([L, cl]) => L.forEach(o => {
    const e = vdEntry(o, cl);
    if (!e) return;
    if (!o.en && e.en) o.en = e.en;
    if (!o.cat) o.cat = e.cat;
    if (!o.valor) o.valor = e.valor;
    if (!o.nota && vdNota(e)) o.nota = vdNota(e);
  }));
  const d = {
    nombre: '', sub: '', tipo: TIPO[t.grupo] || 'Magus', casa: t.casa || '', jugador: '', nacimiento: ca - (t.edad || 25), activo: true,
    concepto: t.nombre || t.n, car: car, tam: t.tam || 0, virtudes: virtudes, defectos: defectos,
    hab: (t.hab || []).map(x => ({ n: x.n, cat: guessCat(x.n), esp: x.esp || '', base: 5 * x.v * (x.v + 1) / 2 }))
      .concat((t.rep || []).map(r => ({ n: r.n, cat: 'Reputaciones', esp: r.tipo || '', base: 5 * r.v * (r.v + 1) / 2 }))),
    artes: artes, informidad: t.informidad || 0, confianza: t.confianza != null ? t.confianza : 1,
    hechizos: (t.hechizos || []).map(s => ({ n: s.n, tec: s.tec, forma: s.forma, nivel: String(s.nivel), alc: '', dur: '', obj: '', nota: '' })),
    notas: ['Plantilla «' + t.n + '» ' + (t.libro ? 'de «' + t.libro + '»' : 'del libro básico') + '.' + (t.combate ? ' Combate: ' + t.combate + (/[.)]$/.test(t.combate) ? '' : '.') : ''),
      t.decrepitud && t.decrepitud !== '0' ? 'Decrepitud: ' + t.decrepitud : '', t.equipo ? 'Equipo: ' + t.equipo : '', t.libro && t.carga ? 'Carga: ' + t.carga : '',
      t.notas ? (t.libro ? 'Notas para su personalización: ' : '') + t.notas : ''].filter(Boolean).join('\n'),
    personalidad: (t.pers || []).map(x => ({ n: x.n, v: x.v })),
    // made from a template: its childhood is already in its abilities, so it takes no childhood package (creation/editor.js)
    creacion: { lengua: '', tierra: '', infancia: '', edadAprendizaje: 10, infAplicada: [], nativaAuto: false, plantilla: t.n }
  };
  // the book's figures already include what Grande, Enano or Sangre de Gigantes give; the sheet adds it again, so it is taken off here
  const ef = efectosDe(d);
  d.tam = (t.tam || 0) - (ef.tam || 0);
  Object.keys(ef.car).forEach(k => { d.car[k] = (Number(d.car[k]) || 0) - ef.car[k]; });
  if (t.cicatrices) d.cicatrices = t.cicatrices;
  // what a person of the Bestiary has (bestiarioasist.js): the apparent age, Decrepitude (points), and the Confidence points
  if (t.aparenta) d.aparenta = String(t.aparenta);
  if (t.env) d.env = clone(t.env);
  if (t.confPts != null && t.confPts !== '') d.confPts = Number(t.confPts);
  casaGratis(d);
  return d;
}
/* the book's magi list their House's virtue (and Ex Miscellanea's flaw) with the rest: that copy is the free one, not a paid
   one (else the editor charges it and adds another). Each variant of the House is tried: the one whose gifts are those the book marks
   with a star (Jerbiton: Maña con Música, not Creatividad), or else the first whose gifts are all there. */
function casaGratis(d) {
  if (d.virtudes.concat(d.defectos).some(x => x.valor === 'Gratuita' && /^Gratuita por la casa/.test(x.nota || ''))) { if (casaVariantes(d).some(v => v.k === 'otra')) d.linaje = 'otra'; return; }
  const key = (x, cl) => tkey(((vdEntry(x, cl) || {}).en) || x.n);
  let mejor = null;
  for (const v of casaVariantes(d)) {
    const probe = { tipo: d.tipo, casa: d.casa, linaje: v.k, virtudes: [], defectos: [], hab: [] };
    ensureHouse(probe);
    const dones = [['virtudes', 'virtud'], ['defectos', 'defecto']].flatMap(([lk, cl]) => probe[lk].filter(x => x.casaGratis).map(g => ({ g, lk, cl })));
    if (!dones.length) continue;
    const usados = new Set();
    const hits = dones.map(({ g, lk, cl }) => d[lk].find(x => !usados.has(x) && key(x, cl) === key(g, cl) && (!g.obj || tkey(x.obj) === tkey(g.obj)) && usados.add(x)));
    if (hits.some(x => !x)) continue;
    const estrella = hits.every(x => x.estrella);
    if (!mejor || estrella) mejor = { v, hits, dones };
    if (estrella) break;
  }
  if (!mejor) return;
  mejor.hits.forEach((x, i) => Object.assign(x, { valor: 'Gratuita', casaGratis: mejor.dones[i].g.casaGratis, nota: mejor.dones[i].g.nota }));
  d.linaje = mejor.v.k;
}

/* ---------- the saga's own templates */
const FORMATO = 'europa-mitica/plantillas/1';
const MAX_BYTES = 2 * 1024 * 1024, MAX_N = 60;
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const grupoDe = tipo => (['Magus', 'Aprendiz'].includes(tipo) ? 'magus' : tipo === 'Grog' ? 'grog' : 'companero');
const deSaga = () => Object.keys(S.pla || {}).map(id => Object.assign({ _id: id }, S.pla[id])).filter(t => t.n && (isObj(t.d) || isObj(t.car)))
  .sort((a, b) => String(a.n).localeCompare(String(b.n), 'es'));
// a character's sheet as a template: without who it is (name, player, portrait), its wounds or whether it is published
const QUITA = ['nombre', 'jugador', 'retrato', 'publicado', 'porElegir', 'pnj', 'heridas', 'fatiga', 'actualizado', 'por', 'creado', '_id', 'asignado', 'dueno'];
function deFicha(p, n) {
  const d = clone(p);
  QUITA.forEach(k => { delete d[k]; });
  const [ca] = curSeason();
  const edad = Number(p.nacimiento) ? Math.max(0, ca - Number(p.nacimiento)) : 25;
  return { n: String(n || p.nombre || 'Plantilla').slice(0, 80), grupo: grupoDe(p.tipo), nombre: String(p.concepto || '').slice(0, 120), edad: edad, d: d };
}
// one saved as a sheet → the editor's draft (a book-format one goes through aBorrador)
function borradorDe(t) {
  if (!isObj(t.d)) return aBorrador(t);
  const d = clone(t.d), [ca] = curSeason();
  d.nombre = ''; d.jugador = ''; d.activo = true; d.nacimiento = ca - (Number(t.edad) || 25);
  d.creacion = Object.assign({}, d.creacion, { plantilla: t.n });
  d.notas = ['Plantilla «' + t.n + '» de la saga.', d.notas || ''].filter(Boolean).join('\n');
  return d;
}
/* what a file brings: an exported character, our own list of templates, or one / a list in the book's format */
function leerArchivo(x) {
  if (isObj(x) && typeof x.formato === 'string' && x.formato.startsWith('europa-mitica/personaje/')) {
    if (!isObj(x.personaje)) throw new Error('Al personaje del archivo le falta la ficha.');
    return [deFicha(x.personaje)];
  }
  if (isObj(x) && x.formato === 'europa-mitica/1') throw new Error('Ese archivo es la copia de una saga entera, no una plantilla.');
  const L = isObj(x) && Array.isArray(x.plantillas) ? x.plantillas : Array.isArray(x) ? x : [x];
  const out = L.filter(isObj).map(t => {
    const n = String(t.n || t.nombre || '').trim();
    if (!n) throw new Error('A una plantilla del archivo le falta el nombre («n»).');
    if (isObj(t.d)) return { n: n.slice(0, 80), grupo: ['grog', 'companero', 'magus'].includes(t.grupo) ? t.grupo : grupoDe(t.d.tipo), nombre: String(t.nombre || '').slice(0, 120), edad: Number(t.edad) || 25, d: t.d };
    if (!isObj(t.car)) throw new Error('«' + n + '» no tiene Características («car»): no parece una plantilla.');
    const c = clone(t);
    c.n = n.slice(0, 80);
    if (!['grog', 'companero', 'magus'].includes(c.grupo)) c.grupo = c.casa ? 'magus' : 'companero';
    ['vd', 'hab', 'rep', 'pers', 'hechizos'].forEach(k => { if (k in c && !Array.isArray(c[k])) delete c[k]; });
    if ('artes' in c && !isObj(c.artes)) delete c.artes;
    delete c._id; delete c.actualizado; delete c.por; delete c.creado;
    return c;
  });
  if (!out.length) throw new Error('El archivo no trae ninguna plantilla.');
  if (out.length > MAX_N) throw new Error('Son demasiadas plantillas de una vez (como mucho ' + MAX_N + ').');
  return out;
}
async function guardar(ts) {
  const ops = ts.map(t => ['plantillas/' + newId(t.n), stamp(Object.assign({}, t), true)]);
  const ok = await dbWrite(() => { const b = S.db.batch(); ops.forEach(([r, d]) => b.set(r, d)); return b.commit(); },
    ts.length === 1 ? 'Plantilla «' + ts[0].n + '» guardada en la saga.' : ts.length + ' plantillas guardadas en la saga.');
  if (ok) ops.forEach(([r, d]) => localPut('pla', r.slice(11), d));
  return ok;
}
function descargar(nombre, obj) {
  const blob = new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: nombre });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* opts.destino: the editor that takes it (#pj-nuevo, or #pnj-nuevo for a non-player character); opts.sustituye: something is written
   in the form already, and the template takes its place; opts.alElegir: called with the template chosen, before the editor opens */
async function openPlantillas(opts) {
  if (!canWrite()) return;
  opts = opts || {};
  const destino = opts.destino || '#pj-nuevo';
  let lista;
  try { lista = await cargar(); } catch (e) { toast('No se pudieron cargar las plantillas.'); return; }
  const master = S.owner === true;
  // opts.grupo ('grog', 'companero' o 'magus'): only those of the kind chosen in «Nuevo personaje»
  const grupos = opts.grupo ? GRUPOS.filter(g => g[0] === opts.grupo) : GRUPOS;
  const body = [h('p', { class: 'fh', text: 'Personajes ya hechos: los del libro básico, los habitantes de la alianza de «Alianzas» y los que ha subido el máster' + (opts.grupo ? ' (solo ' + { grog: 'grogs', companero: 'compañeros', magus: 'magi' }[opts.grupo] + ', como el personaje que estás creando)' : '') + '. Elige uno y se abre el editor con todo rellenado: ponle nombre y cámbialo a tu gusto (la página comprueba los puntos).' })];
  if (opts.sustituye) body.push(h('p', { class: 'warn', text: 'Lo que ya has rellenado en este personaje nuevo se sustituye por la plantilla.' }));
  const todas = deSaga(), propias = todas.filter(t => grupos.some(g => g[0] === t.grupo));
  if (propias.length || master) {
    body.push(h('h4', { text: 'Plantillas de la saga' }));
    grupos.forEach(([g, tit]) => {
      const ts = propias.filter(t => t.grupo === g);
      if (!ts.length) return;
      body.push(h('p', { class: 'fl', text: tit.replace(/ \(.*\)$/, '') }));
      body.push(h('div', { class: 'actions' }, ts.map(t => h('span', { class: 'pla-propia' }, [
        h('button', { type: 'button', class: 'btn ghost', title: t.nombre || t.n, onclick: () => elegir(t) }, t.n),
        master ? h('button', { type: 'button', class: 'btn ghost pla-x', title: 'Quitar la plantilla «' + t.n + '» de la saga', 'aria-label': 'Quitar la plantilla ' + t.n, onclick: () => quitar(t) }, '×') : null]))));
    });
    if (!propias.length) body.push(h('p', { class: 'fh', text: opts.grupo ? 'La saga todavía no tiene plantillas propias de este tipo.' : 'Todavía no hay plantillas propias en la saga.' }));
    if (master) body.push(anadir());
  }
  body.push(h('h4', { text: 'Del libro básico' }));
  grupos.forEach(([g, tit]) => {
    const ts = lista.filter(t => t.grupo === g && !t.libro);
    if (!ts.length) return;
    body.push(h('p', { class: 'fl', text: tit }));
    body.push(h('div', { class: 'actions' }, ts.map(t => h('button', { type: 'button', class: 'btn ghost', title: t.nombre || t.n, onclick: () => elegir(t) }, t.n))));
  });
  const deAlianzas = lista.filter(t => t.libro === 'Alianzas' && grupos.some(g => g[0] === t.grupo));
  if (deAlianzas.length) {
    body.push(h('h4', { text: 'De «Alianzas» (Habitantes de la Alianza)' }), h('p', { class: 'fh', text: TXT_ALIANZAS }));
    ENTORNOS.forEach(([k, tit]) => {
      const ts = deAlianzas.filter(t => t.entorno === k);
      if (!ts.length) return;
      body.push(h('p', { class: 'fl', text: tit }));
      body.push(h('div', { class: 'actions' }, ts.map(t => h('button', { type: 'button', class: 'btn ghost', title: t.nombre || t.n, onclick: () => elegir(t) }, t.n))));
    });
  }
  const close = openModal('Empezar desde una plantilla', body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  // the master's box: save a character of the saga as a template, upload a .json file, or download an example to fill in by hand
  function anadir() {
    const pjs = pjsSorted(true);
    const selPj = h('select', { 'aria-label': 'Personaje que se guarda como plantilla' }, [h('option', { value: '', text: 'Elige un personaje…' })].concat(pjs.map(p => h('option', { value: p._id, text: p.nombre + (p.pnj ? ' (PNJ)' : '') }))));
    const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, 'aria-label': 'Archivo de plantillas' });
    file.addEventListener('change', async () => {
      const f = file.files && file.files[0];
      file.value = '';
      if (!f) return;
      if (f.size > MAX_BYTES) { toast('El archivo es demasiado grande para ser una plantilla.'); return; }
      let ts;
      try {
        let x;
        try { x = JSON.parse(await f.text()); } catch (e) { throw new Error('Ese archivo no es un .json válido: ábrelo con el Bloc de notas y revisa comas y comillas.'); }
        ts = leerArchivo(x);
      } catch (e) { toast(e.message); return; }
      if (await guardar(ts)) reabrir();
    });
    return h('div', { class: 'pla-anadir' }, [
      h('p', { class: 'fl', text: 'Añadir plantillas (solo el máster)' }),
      h('div', { class: 'actions' }, [selPj, h('button', { type: 'button', class: 'btn ghost', onclick: async () => {
        const p = selPj.value && S.pj[selPj.value];
        if (!p) { falta(selPj, 'Elige primero el personaje.'); return; }
        const n = (prompt('Nombre de la plantilla:', p.concepto || p.nombre) || '').trim();
        if (n && await guardar([deFicha(p, n)])) reabrir();
      } }, 'Guardar como plantilla')]),
      h('div', { class: 'actions' }, [
        h('button', { type: 'button', class: 'btn ghost', onclick: () => file.click() }, 'Subir archivo .json'), file,
        h('button', { type: 'button', class: 'btn ghost', onclick: () => descargar('plantilla-ejemplo.json', { formato: FORMATO, plantillas: [lista.find(t => t.grupo === 'grog') || lista[0]] }) }, 'Descargar ejemplo'),
        todas.length ? h('button', { type: 'button', class: 'btn ghost', onclick: () => descargar('plantillas-de-la-saga.json', { formato: FORMATO, plantillas: todas.map(t => { const c = Object.assign({}, t); ['_id', 'actualizado', 'por', 'creado'].forEach(k => { delete c[k]; }); return c; }) }) }, 'Descargar las de la saga') : null]),
      h('p', { class: 'fh', text: 'El archivo puede ser un personaje exportado («Exportar personaje» en su ficha) o una lista de plantillas como la del ejemplo, escrita a mano. Varias plantillas van en el mismo archivo, separadas por comas dentro de «plantillas».' })]);
  }
  function reabrir() { close(); openPlantillas(opts); }
  async function quitar(t) {
    if (!confirm('¿Quitar la plantilla «' + t.n + '» de la saga? Los personajes hechos con ella no cambian.')) return;
    const ok = await dbWrite(() => S.db.doc('plantillas/' + t._id).delete(), 'Plantilla quitada.');
    if (ok) { localDel('pla', t._id); reabrir(); }
  }
  function elegir(t) {
    const d = borradorDe(t);
    try { sessionStorage.setItem('em-plantilla', JSON.stringify(d)); } catch (e) { toast('No se pudo preparar la plantilla.'); return; }
    close();
    if (opts.alElegir) opts.alElegir(t);
    location.hash === destino ? window.dispatchEvent(new HashChangeEvent('hashchange')) : (location.hash = destino);
  }
}
/* the draft left by «elegir», read once by the editor */
function tomaPlantilla() {
  try { const s = sessionStorage.getItem('em-plantilla'); if (!s) return null; sessionStorage.removeItem('em-plantilla'); return JSON.parse(s); } catch (e) { return null; }
}
export { aBorrador, cargar as cargarPlantillas, openPlantillas, tomaPlantilla };
