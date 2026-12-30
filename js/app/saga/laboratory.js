/* El laboratorio de cada magus (Alianzas, sección 9: «Laboratorio»). Cada laboratorio es un documento laboratorios/{id} con su
   dueño (el id del personaje, o vacío si está libre): un magus tiene uno, y puede pasar a otro o quedarse libre en la alianza.

   El laboratorio tiene ocho Características (Tamaño, Perfeccionamiento, Calidad General, Mantenimiento, Seguridad, Informidad,
   Salubridad, Estética), Virtudes y Defectos (Mayores 3 puntos, Menores 1, Gratuitos 0) que las cambian y dan Especializaciones,
   y Especializaciones (como mucho dos de actividades y cuatro de Artes, de ellas dos Técnicas). Las reglas:
   - puntos de Virtudes − puntos de Defectos ≤ Tamaño + Perfeccionamiento; Tamaño ocupado = ese neto − Perfeccionamiento;
   - Seguridad de partida = Perfeccionamiento − Tamaño ocupado (si es positivo); las demás, 0; luego, lo de cada Virtud y Defecto;
   - la Calidad General se suma a todos los Totales de Laboratorio (no a enseñar ni a escribir); una Especialización de Arte, a los
     que usan ese Arte; una de actividad, a esa actividad (Hechizos al inventar, Textos al aprender de textos o traducirlos…).
   Las Virtudes, Defectos, Distintivos y laboratorios de ejemplo salen del libro (data/laboratorio.json, de
   herramientas/laboratorio_alianzas.py). El cálculo se guarda con el laboratorio (calc), y de ahí lo leen los Totales de
   Laboratorio de la ficha y de las estaciones (saga/rules.js: labDe, labBonos). */
import { h, R } from '../base.js';
import { conIcono } from '../estandarte.js';
import { S } from './state.js';
import { confirmButton, dbWrite, falta, field, inp, localPut, openModal, sagaChanged, sel, shrinkImage, stamp, toast } from './core.js';
import { zoomImg } from '../blocks.js';
import { puede, SIN_PERMISO, canWrite, labDe, numv, sgn } from './rules.js';
import { openGenerarLab } from './generadores.js';
import { openObjeto } from '../objetos.js';
import { dibujoForma, selectorForma } from './formaobjeto.js';
import { openLabAsist } from './labasist.js';
import { sanctumSec } from './sanctum.js';
import { LAB_EJ_OBJ } from './laboratoriolibro.js';
import { anotaInformidad } from './informidad.js';
import { ampliable, campoImg, conFoto, guardaFoto, guardaImagen, miniatura } from './imagenes.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { ASPECTOS } from './labaspectos.js';
import * as LP from './labplano.js';
import * as LC from './labplanocas.js';
import { conHechizos, conIconos, deArmeria, dibujo, dibujoVd, eligeCamara, eligeTam, hechizosDe, openLabArmeria, openLabElementos, openLabHechizos, openLabVd, openLabVdObj } from './labmenus.js';
import { casillasLab } from './labcasillas.js';
import { enCasillas, pestanasLab } from './labvistas.js';
import { conCaja, ocultaDescripcion } from './hechizotip.js';

let LD = null, LD_P = null;
/* las reglas del libro: se piden la primera vez que hacen falta; al llegar, se vuelve a pintar */
function labData() {
  if (!LD_P) LD_P = fetch('data/laboratorio.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { LD = d; sagaChanged(); }).catch(() => { LD_P = null; });
  return LD;
}

const PTS = { Mayor: 3, Menor: 1 };
const tipoTxt = d => d.clase + ' ' + (d.valor || '').toLowerCase() + ' de ' + d.cat.toLowerCase().replace('sobrenatural', 'lo sobrenatural');
const artesDe = D => D.tecnicas.concat(D.formas);
// the box over a Virtue or Flaw of a laboratory (hechizotip.js): what it is, what it changes and the book's text
const conTextoVd = (el, d) => conCaja(el, () => [h('b', { text: d.n }), h('div', { class: 'hz-pop-h' }, [h('span', { class: 'info-lv', text: tipoTxt(d) }), efectoTxt(d) ? h('span', { class: 'hz-pop-r', text: efectoTxt(d) }) : null]),
  ...String(d.txt || '').split(/\n+/).filter(p => p.trim()).map(p => h('p', { text: p.trim() }))]);
/* los ajustes que dependen de algo («+(Inteligencia + Teoría Mágica del ayudante) Calidad General»): [[texto, Característica]] */
const variables = d => (d.var || []).map(t => /^\+\((.+)\) (Calidad General|Seguridad)$/.exec(t)).filter(Boolean).map(m => [m[1], m[2]]);
/* Calefacción Mágica e Iluminación Mágica funcionan como la de Calidad o la Excesiva (x.alt), sin su Mantenimiento ni su sitio */
const COMO = { 'Calefacción Mágica': ['Calefacción de Calidad', 'Calefacción Excesiva'], 'Iluminación Mágica': ['Iluminación de Calidad', 'Iluminación Excesiva'] };
const comoDe = x => COMO[x.n].includes(x.alt) ? x.alt : COMO[x.n][0];
function efectivo(d, x, D) {
  const b = COMO[d.n] && D.vd.find(v => v.n === comoDe(x));
  if (!b) return d;
  const mods = Object.assign({}, b.mods);
  delete mods['Mantenimiento'];
  return Object.assign({}, d, { mods: mods, esp: b.esp || [], var: [] });
}

/* qué Especializaciones puede elegir una Virtud o Defecto para su punto o puntos */
function opciones(g, x, d, lab, D) {
  const todas = D.actividades.concat(artesDe(D));
  const expande = L => [].concat(...L.map(e => e === 'Técnica' ? D.tecnicas : [e]));
  if (/^Distintivo/.test(d.n) && x.dist) {
    const di = D.distintivos.find(z => z.n === x.dist);
    if (di) return expande(di.de);
  }
  if (g.libre === 'Distintivo') {
    const L = (lab.vd || []).filter(y => /^Distintivo/.test(y.n) && y.dist).map(y => D.distintivos.find(z => z.n === y.dist)).filter(Boolean);
    return L.length ? [...new Set(expande([].concat(...L.map(z => z.de))))] : todas;
  }
  if (g.de && g.de.length) return expande(g.de);
  return g.libre === 'Arte' ? artesDe(D) : g.libre === 'Forma' ? D.formas : g.libre === 'Técnica' ? D.tecnicas : g.libre === 'Actividad' ? D.actividades : todas;
}

/* las Especializaciones que da una Virtud o Defecto (d, ya con efectivo) con lo elegido en x: { L: [[cuál, puntos]], falta: si queda alguna por elegir } */
function espDe(d, x) {
  const L = [];
  let si = 0, falta = false;
  (d.esp || []).forEach(g => {
    if (!g.libre && g.de && g.de.length === 1) { L.push([g.de[0], g.v]); return; }
    const n = g.libre ? g.v : 1, v = g.libre ? 1 : g.v;
    for (let k = 0; k < n; k++) { const s = (x.sel || [])[si++]; if (s) L.push([s, v]); else falta = true; }
  });
  return { L: L, falta: falta };
}

/* las actividades que no se pueden hacer por un «Equipamiento Faltante» (x): las elegidas o, en los laboratorios de antes, las que diga su nota.
   Objetos, Hechizos y Textos van solas; de las otras se eligen dos */
const SOLAS = ['Objetos', 'Hechizos', 'Textos'];
const dichas = (x, D) => D.actividades.filter(a => (x.sel || []).includes(a) || (x.nota || '').toLowerCase().includes(a.toLowerCase()));
// («Elemental»: todas menos la suya)
const sinActs = (x, D) => { const L = dichas(x, D); return x.n !== 'Elemental' ? L : L.length ? D.actividades.filter(a => a !== L[0]) : []; };

/* el cálculo: Características, puntos, Especializaciones (las que cuentan y las que sobran) y avisos */
function labCalc(lab, D) {
  const car = {};
  D.car.forEach(k => { car[k] = 0; });
  const perf = Math.round(numv(lab.perf));
  const items = (lab.vd || []).map(x => { const d = D.vd.find(v => v.n === x.n); return { x: x, d: d && efectivo(d, x, D) }; }).filter(o => o.d);
  // el Tamaño, con lo que le sumen sus Virtudes (Regio: +3), da el sitio para Virtudes
  const tam = Math.round(numv(lab.tam)) + items.reduce((s, o) => s + (o.d.mods['Tamaño'] || 0), 0);
  let pv = 0, pd = 0;
  items.forEach(({ x, d }) => { if (x.por) return; const p = PTS[d.valor] || 0; if (d.clase === 'Virtud') pv += p; else pd += p; });   // lo que da un objeto no ocupa sitio
  const neto = pv - pd, limite = tam + perf, ocupado = neto - perf;
  car['Tamaño'] = tam; car['Perfeccionamiento'] = perf; car['Seguridad'] = perf - Math.max(0, ocupado);
  let tope = null, mitad = false;
  items.forEach(({ x, d }) => {
    let mods = Object.assign({}, d.mods);
    delete mods['Tamaño'];
    if (d.n === 'Restricción' && x.alt) mods = { 'Mantenimiento': 2 };
    if (d.n === 'Vacío') { if (x.alt === 'Salubridad') mods['Salubridad'] = -1; else mods['Mantenimiento'] = 1; }
    if (d.n === 'Estudio') mods['Estética'] = Math.max(1, Math.min(3, Math.round(numv(x.val)) || 1));
    Object.keys(mods).forEach(k => { car[k] = (car[k] || 0) + mods[k]; });
    variables(d).forEach(([, k], i) => { car[k] += Math.round(numv(i ? (x.vals || [])[i] : x.val)); });
    if (d.n === 'Sin Iluminación') tope = -1;
    if (d.n === 'Invisible' || d.n === 'Velado') mitad = true;
  });
  Object.keys(lab.ajuste || {}).forEach(k => { if (k in car) car[k] += Math.round(numv(lab.ajuste[k])); });
  // objetos mágicos y hechizos: sus puntos y, por cada hechizo no Ritual que se lance con regularidad, +1 Informidad o −1 Seguridad
  const objs = (lab.obj || []).filter(o => o && (o.n || Object.keys(o.car || {}).length || Object.keys(o.esp || {}).length));
  objs.forEach(o => {
    Object.keys(o.car || {}).forEach(k => { if (k in car && k !== 'Tamaño' && k !== 'Perfeccionamiento') car[k] += Math.round(numv(o.car[k])); });
    if (o.tipo === 'hechizo') { if (o.pena === 'Seguridad') car['Seguridad'] -= 1; else car['Informidad'] += 1; }
  });
  if (mitad) car['Estética'] = Math.floor(car['Estética'] / 2);   // la mitad, después de lo demás
  if (tope != null) car['Estética'] = Math.min(car['Estética'], tope);
  // Especializaciones
  const esp = {}, sinElegir = [];
  const suma = (k, v) => { if (k) esp[k] = (esp[k] || 0) + v; };
  items.forEach(({ x, d }) => {
    const e = espDe(d, x);
    e.L.forEach(([k, v]) => suma(k, v));
    if (e.falta && !sinElegir.includes(d.n)) sinElegir.push(d.n);
  });
  Object.keys(lab.espAjuste || {}).forEach(k => suma(k, Math.round(numv(lab.espAjuste[k]))));
  const avisosObj = [];
  objs.forEach(o => {
    const propias = o.tipo === 'hechizo' ? artesDeDiseno(o.artes, D) : [];
    Object.keys(o.esp || {}).forEach(k => {
      if (propias.includes(k)) { avisosObj.push('«' + (o.n || 'Hechizo') + '» no puede sumar a la Especialización de ' + k + ': un hechizo no Ritual nunca da un bono con las mismas Artes con que se lanza (no cuenta).'); return; }
      suma(k, Math.round(numv(o.esp[k])));
    });
    const coste = objCoste(o), nivel = Math.round(numv(o.nivel));
    if (coste && nivel && coste > nivel) avisosObj.push('«' + (o.n || 'Objeto') + '» da ' + coste + ' niveles de bonos (10 por punto de Especialización, 20 por punto de Característica) y su efecto es de nivel ' + nivel + '.');
    if (coste && !nivel) avisosObj.push('Falta el nivel del efecto de «' + (o.n || 'objeto') + '» (cada 10 niveles, 1 punto de Especialización; cada 20, 1 de Característica).');
    if (propias.length && Number(numv((o.car || {})['Calidad General'])) > 0) avisosObj.push('La Calidad General de «' + (o.n || 'Hechizo') + '» no se suma a los Totales de Laboratorio que usen ' + propias.join(' o ') + '.');
  });
  items.filter(o => o.d.n === 'Sin Decorar').forEach(({ x }) => {   // resta 1 a una Especialización de 2 o más
    const k = (x.sel || [])[0] && esp[(x.sel || [])[0]] >= 2 ? x.sel[0] : Object.keys(esp).filter(e => esp[e] >= 2).sort((a, b) => esp[b] - esp[a])[0];
    if (k) esp[k] -= 1;
  });
  // como mucho 2 de actividades y 4 de Artes (2 Técnicas): las que el jugador descarta, fuera; luego, las de más puntos
  const desc = new Set(lab.descartes || []);
  const positivas = Object.keys(esp).filter(k => esp[k] > 0), orden = (a, b) => esp[b] - esp[a];
  const acts = positivas.filter(k => D.actividades.includes(k) && !desc.has(k)).sort(orden).slice(0, 2);
  const tecs = positivas.filter(k => D.tecnicas.includes(k) && !desc.has(k)).sort(orden).slice(0, 2);
  const formas = positivas.filter(k => D.formas.includes(k) && !desc.has(k));
  const artes = tecs.concat(formas).sort(orden).slice(0, 4);
  const cuenta = {};
  acts.concat(artes).forEach(k => { cuenta[k] = esp[k]; });
  Object.keys(esp).filter(k => esp[k] < 0).forEach(k => { cuenta[k] = esp[k]; });   // las negativas cuentan siempre
  const sobran = positivas.filter(k => !(k in cuenta));
  const avisos = [];
  if (neto > limite) avisos.push('Las Virtudes menos los Defectos suman ' + neto + ' puntos y el laboratorio solo tiene sitio para ' + limite + ' (Tamaño + Perfeccionamiento): quita alguna Virtud, añade un Defecto o sube el Tamaño o el Perfeccionamiento.');
  if (sinElegir.length) avisos.push('Falta elegir la Especialización de: ' + sinElegir.join(', ') + '.');
  const faltan = items.filter(o => o.d.n === 'Equipamiento Faltante').map(o => sinActs(o.x, D));
  if (faltan.some(A => !A.length)) avisos.push('Falta elegir qué actividad deja sin hacer «Equipamiento Faltante».');
  if (faltan.some(A => A.length === 1 && !SOLAS.includes(A[0]))) avisos.push('«Equipamiento Faltante» deja vacías dos casillas, salvo si es la de Objetos, Hechizos o Textos: falta elegir la segunda.');
  if (items.some(o => o.d.n === 'Elemental' && !dichas(o.x, D).length)) avisos.push('Falta elegir la única actividad que se puede hacer en un laboratorio «Elemental».');
  if (faltan.length > 2) avisos.push('«Equipamiento Faltante» no se puede elegir más de dos veces.');
  avisos.push(...avisosObj);
  if (sobran.length) avisos.push('Tiene más Especializaciones de las permitidas (dos de actividades y cuatro de Artes, dos de ellas Técnicas): no cuentan ' + sobran.join(', ') + '.');
  return { car: car, esp: cuenta, todas: esp, sobran: sobran, puntos: { virtudes: pv, defectos: pd, neto: neto, limite: limite, ocupado: ocupado }, avisos: avisos };
}

/* objetos mágicos y hechizos del laboratorio (págs. 164–165): lab.obj = [{id, n, tipo: objeto|ritual|hechizo, nivel, artes, car, esp, pena, nota}] */
const objCoste = o => Object.keys(o.esp || {}).reduce((s, k) => s + 10 * Math.abs(Math.round(numv(o.esp[k]))), 0)
  + Object.keys(o.car || {}).reduce((s, k) => s + 20 * Math.abs(Math.round(numv(o.car[k]))), 0);
/* las Artes de un diseño («Cr(In, Mu, Re)Me 50», «ReHe», «Creo Imaginem») */
function artesDeDiseno(t, D) {
  const s = String(t || '');
  return artesDe(D).filter(a => s.includes(a.slice(0, 2)));
}
/* «Calidad General +1, Seguridad +1» ⇄ {Calidad General: 1, Seguridad: 1} */
function leeMods(v, claves) {
  const o = {};
  String(v || '').split(',').forEach(t => { const m = /^\s*(.+?)\s*([+\-−]?\d+)\s*$/.exec(t); if (m) { const k = claves.find(e => e.toLowerCase() === m[1].toLowerCase()); if (k) o[k] = numv(m[2].replace('−', '-')); } });
  return o;
}
const modsTxt = o => Object.keys(o || {}).map(k => k + ' ' + sgn(numv(o[k]))).join(', ');
/* el texto de lo que hace una Virtud o Defecto: «+2 Seguridad, +1 Estética; +1 Enseñanza» */
function efectoTxt(d) {
  const a = Object.keys(d.mods || {}).map(k => sgn(d.mods[k]) + ' ' + k);
  const b = (d.esp || []).map(g => g.libre ? g.v + (g.v === 1 ? ' punto' : ' puntos') + ' de Especialización' + (g.de && g.de.length ? ' (' + g.de.join(', ') + ')' : g.libre === 'Arte' ? ' de Arte' : g.libre === 'Forma' ? ' de Forma' : g.libre === 'Actividad' ? ' de actividad' : g.libre === 'Distintivo' ? ' del Distintivo' : '')
    : sgn(g.v) + ' ' + g.de.join(' o '));
  return [a.join(', '), b.join(', ')].filter(Boolean).join('; ') + ((d.var || []).length ? (a.length || b.length ? '; ' : '') + d.var.join('; ') : '');
}

const fmt = v => v > 0 ? '+' + v : v < 0 ? '−' + Math.abs(v) : '0';
const espTxt = esp => Object.keys(esp).sort((a, b) => esp[b] - esp[a]).map(k => k + ' ' + esp[k]).join(', ');

/* ---------- la barra de Características: lo que hace cada una sale al pasar el ratón (o con el teclado) por su casilla */
const PUNTOS_TXT = p => p ? 'Virtudes ' + p.virtudes + ' − Defectos ' + p.defectos + ' = ' + p.neto + ' puntos, de ' + p.limite + ' que caben (Tamaño + Perfeccionamiento).' : 'Sumados al otro (Tamaño + Perfeccionamiento) dan los puntos de Virtudes y Defectos que caben.';
function explicaCar(k, v, puntos) {
  const a = Math.abs(v);
  if (k === 'Tamaño' || k === 'Perfeccionamiento') return [PUNTOS_TXT(puntos), k === 'Tamaño' && puntos && puntos.ocupado !== v ? 'Entre paréntesis, el Tamaño ocupado.' : ''];
  if (k === 'Calidad General') return ['Se suma a todos sus Totales de Laboratorio (no al enseñar ni al escribir).'];
  if (k === 'Mantenimiento') return ['Su coste de construcción y anual cambia con él (Alianzas, sección 5: Riqueza y Pobreza).'];
  if (k === 'Seguridad') return [v > 0 ? v + ' dado(s) de pifia menos en el laboratorio.' : v < 0 ? 'Laboratorio inseguro: cada estación, un dado simple ≤ ' + a + ' puede ser un accidente, y tira ' + a + ' dado(s) de pifia más.'
    : 'Positiva, quita dados de pifia en el laboratorio. Negativa, lo hace inseguro: accidentes y más dados de pifia.'];
  if (k === 'Informidad') return [v > 0 ? 'Cada estación, un dado simple ≤ ' + v + ' tuerce lo que salga de su trabajo (efecto secundario o modificado).' : 'Por encima de 0, cada estación puede torcer lo que salga de su trabajo (efecto secundario o modificado).'];
  if (k === 'Salubridad') return [fmt(v) + ' a las tiradas de recuperación de heridas, y ' + fmt(Math.floor(v / 2)) + ' a las Condiciones de Vida si pasa allí medio año.'];
  if (k === 'Estética') return [v ? a * 5 + ' puntos de experiencia en una Reputación apropiada.' : 'Cada punto, positivo o negativo, da 5 puntos de experiencia en una Reputación apropiada.'];
  return [];
}
const conAyuda = (el, titulo, valor, textos) => {
  el.tabIndex = 0;
  return conCaja(el, () => [h('b', { text: titulo }), valor ? h('div', { class: 'hz-pop-h' }, [h('span', { class: 'info-lv', text: valor })]) : null, ...textos.filter(Boolean).map(t => h('p', { text: t }))].filter(Boolean));
};
/* barra y, debajo, las Especializaciones; ocupado: el Tamaño ocupado, si se enseña entre paréntesis */
function barraLab(claves, car, esp, puntos, ocupado) {
  const barra = conIconos(R.stats({ items: claves.map(k => ({ l: k, v: fmt(numv(car[k])) + (k === 'Tamaño' && ocupado != null ? ' (' + fmt(ocupado) + ')' : '') })) }));
  barra.querySelectorAll('.stat').forEach((el, i) => conAyuda(el, claves[i], fmt(numv(car[claves[i]])), explicaCar(claves[i], numv(car[claves[i]]), puntos)));
  const ks = Object.keys(esp).sort((a, b) => esp[b] - esp[a]);
  const caja = h('div', { class: 'lab-esp' }, [h('span', { class: 'lab-esp-l', text: 'Especializaciones' })].concat(ks.length ? ks.map(k => h('span', { class: 'lab-esp-c' }, [k + ' ', h('b', { text: fmt(numv(esp[k])) })])) : [h('span', { class: 'fh', text: 'ninguna' })]));
  conAyuda(caja, 'Especializaciones', ks.length ? espTxt(esp) : '', ['Las de un Arte se suman a los Totales de Laboratorio con ese Arte (no a los de avance).', 'Las de una actividad se suman cuando se hace esa actividad.']);
  return [barra, caja];
}

/* ---------- el plano del laboratorio: una imagen subida con la saga (lab.plano = { id }), como las de la crónica;
   va en la hoja de Laboratorio del libro (pág. 181), y la que ningún otro laboratorio usa se borra con él */
const PLANO_MAX = 1600, SUBIDOS = {};
// (an upload of this session is kept until the saga's copy arrives, then let go)
const planoSrc = l => {
  if (!l || !l.plano || !l.plano.id) return null;
  const u = window.EM_WEB.blobUrl && window.EM_WEB.blobUrl(l.plano.id);
  if (u) { delete SUBIDOS[l.plano.id]; return u; }
  return SUBIDOS[l.plano.id] || null;
};
const planoLibre = (id, sin) => !!id && !Object.keys(S.lab || {}).some(k => k !== sin && S.lab[k] && S.lab[k].plano && S.lab[k].plano.id === id);
async function subirPlano(file) {
  const small = await shrinkImage(file, PLANO_MAX);
  const up = () => (small ? S.assets.upload(small, { type: 'image/jpeg' }) : S.assets.upload(file));
  let r;
  try { r = await up(); } catch (e) { if (e && e.code === 'store_unavailable') r = await up(); else throw e; }
  SUBIDOS[r.id] = r.url;
  return { id: r.id };
}
// p: { file, quitar } lo elegido en el editor; d: el laboratorio
function planoField(d, p) {
  const prev = h('div', { class: 'cro-prev' }), fi = h('input', { type: 'file', accept: 'image/*', 'aria-label': 'Plano del laboratorio' });
  const quitar = h('button', { type: 'button', class: 'lnk' }, 'Quitar el plano');
  let url = null;
  function draw() {
    if (url) { URL.revokeObjectURL(url); url = null; }
    const src = p.file ? (url = URL.createObjectURL(p.file)) : p.quitar ? null : planoSrc(d);
    prev.replaceChildren(...(src ? [(img => { zoomImg(img, src); return img; })(h('img', { src: src, alt: 'Plano del laboratorio' }))] : []));
    quitar.hidden = !src;
  }
  fi.addEventListener('change', () => { const f = fi.files && fi.files[0]; if (f) { p.file = f; p.quitar = false; } fi.value = ''; draw(); });
  quitar.addEventListener('click', () => { p.file = null; p.quitar = true; draw(); });
  draw();
  return h('div', { class: 'fld cro-imgf' }, [h('span', { class: 'fl', text: 'Plano del laboratorio' }), prev, h('div', { class: 'cro-imgc' }, [fi, quitar]),
    h('span', { class: 'fh', text: 'Una imagen (JPG o PNG) del plano o un boceto. Se reduce a ' + PLANO_MAX + ' píxeles, se guarda con la saga y sale en la hoja de laboratorio para imprimir.' })]);
}

/* el esquema de la planta, con lo que el laboratorio tiene, en una de sus dos pestañas (labvistas.js): el plano (labplano.js) o las casillas
   (labplanocas.js); sin laboratorio, el estándar */
function esquemaSec(content, lab, D, pj) {
  if (!D) return;
  const zona = h('div', {});
  const pinta = () => { const e = (enCasillas() ? LC : LP).esquemaLab(); zona.replaceChildren(e.el); e.update({ lab: lab, D: D, sc: pj && pj.sanctum }); };
  content.append(h('h2', { class: 'sh-h', text: lab ? 'Esquema del laboratorio' : 'Esquema de un laboratorio estándar' }), pestanasLab(pinta), zona);
  pinta();
}

/* ---------- la pestaña «Laboratorio» de la ficha, en las tres columnas de la ficha (.sheet, css): a la izquierda, los valores del
   laboratorio y el sanctum (quién puede pasar); en el centro, la matriz (matriz: el elemento, de characters.js) y el dibujo; a la
   derecha, las Virtudes y Defectos y los objetos. Los textos del libro están en Ayudas de juego, «Guía del laboratorio» */
function pjLab(content, id, pj, matriz) {
  const D = labData(), lab = labDe(id), mio = puede('laboratorios', lab || { dueno: id });
  // the enchanted-item generator, with this magus's Lab Totals (objetos.js)
  const disenar = conIcono(h('button', { type: 'button', class: 'btn ghost', onclick: () => openObjeto({ pjId: id }) }, 'Diseñar un objeto mágico'), 'anillo'), asist = h('button', { type: 'button', class: 'btn ghost', onclick: () => openLabAsist(id) }, 'Asistentes de laboratorio');
  const imprimir = h('button', { type: 'button', class: 'btn ghost', title: 'Las dos hojas de Laboratorio de «Alianzas», rellenas con su laboratorio y su sanctum, en una pestaña nueva', onclick: () => import('./hojasimp.js').then(m => m.imprimirLab(id)) }, 'Imprimir la hoja de laboratorio');
  const guia = h('a', { class: 'btn ghost', href: '#guia-laboratorio', title: 'El texto de «Alianzas» sobre el laboratorio y el sanctum, en Ayudas de juego' }, 'Guía del laboratorio');
  if (mio) content.appendChild(h('div', { class: 'actions lab-acts' }, [
    lab ? h('button', { type: 'button', class: 'btn', onclick: () => openLabEditor(lab._id, id) }, 'Editar el laboratorio') : null,
    h('button', { type: 'button', class: 'btn', onclick: () => openLabEditor(null, id) }, 'Crear un laboratorio'),
    h('button', { type: 'button', class: 'btn', onclick: () => openLabChooser(id) }, 'Elegir un laboratorio'),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => openGenerarLab(id) }, 'Generar un laboratorio'), disenar, asist, imprimir, guia]));
  else content.appendChild(h('div', { class: 'actions lab-acts' }, [disenar, asist, imprimir, guia]));
  const izq = h('div', { class: 'sheet-rail' }), centro = h('div', { class: 'sheet-main' }), der = h('div', { class: 'sheet-rail sheet-rail-r' });
  const sec = (col, cls, titulo, nodos) => { const s = h('section', { class: 'lb-sec ' + cls }, [titulo ? h('h2', { class: 'sh-h', text: titulo }) : null].concat(nodos || [])); col.appendChild(s); return s; };
  const c = (lab && lab.calc) || {}, car = c.car || {}, esp = c.esp || {}, claves = D ? D.car : Object.keys(car);
  // izquierda: los valores
  const val = sec(izq, 'lb-val', lab ? lab.n || 'Laboratorio' : 'Laboratorio estándar');
  if (lab) {
    const f = ampliable(miniatura(lab.img || null, 'laboratorio', 'img-l', 'Imagen del laboratorio'), lab.n || 'Laboratorio');
    val.appendChild(h('div', { class: 'lab-foto' }, mio ? conFoto(f, lab.n || 'el laboratorio', lab.img, 'laboratorio', guardaFoto('laboratorios', 'lab', lab._id)) : f));
    if (lab.ejemplo) val.appendChild(h('p', { class: 'fh', text: 'Copiado del laboratorio de ejemplo «' + lab.ejemplo + '» de Alianzas.' }));
  } else val.appendChild(h('p', { class: 'note', text: (pj.nombre || 'Este magus') + ' no tiene laboratorio asignado: sus Totales de Laboratorio son los de uno estándar (todo a 0). ' +
    (mio ? 'Crea uno a su medida o elige uno de la alianza o de los ejemplos del libro.' : '') }));
  if (claves.length) val.append(...barraLab(claves, car, esp, c.puntos, c.puntos && c.puntos.ocupado !== numv(lab.tam) ? c.puntos.ocupado : null));
  if (c.puntos) val.appendChild(h('p', { class: 'fh', text: 'Virtudes ' + c.puntos.virtudes + ' − Defectos ' + c.puntos.defectos + ' = ' + c.puntos.neto + ' puntos, de ' + c.puntos.limite + ' que caben (Tamaño + Perfeccionamiento). Entre paréntesis, el Tamaño ocupado.' }));
  if (lab) {
    // lo que no sale de la lista (lo que una ficha tenga distinto del libro)
    const ajustes = [lab.ajuste, lab.espAjuste].map(o => Object.keys(o || {}).filter(k => numv(o[k])).map(k => k + ' ' + fmt(numv(o[k])))).flat();
    if (ajustes.length) val.appendChild(h('p', { class: 'fh', text: 'Ajustes que no salen de la lista: ' + ajustes.join(', ') + '.' }));
    if (mio) val.appendChild(h('div', { class: 'actions' }, confirmButton('Dejar el laboratorio', 'Pulsa otra vez: quedará libre en la alianza', () => asignar(lab._id, '', 'Laboratorio libre'))));
  }
  sanctumSec(sec(izq, 'lb-sanc'), id, pj);
  // centro: la matriz y el dibujo
  if (matriz) sec(centro, 'lb-mat', '', [matriz]);
  const dib = sec(centro, 'lb-dib');
  esquemaSec(dib, lab, D, pj);
  if (lab) {
    { const src = planoSrc(lab); if (src) { const img = h('img', { src: src, alt: 'Plano de ' + (lab.n || 'el laboratorio'), loading: 'lazy' }); zoomImg(img, src); dib.appendChild(h('h2', { class: 'sh-h', text: 'Plano del laboratorio' })); dib.appendChild(h('figure', { class: 'cro-img' }, img)); } }
    if (lab.desc) sec(centro, 'lb-desc', 'Descripción', String(lab.desc).split(/\n{2,}/).map(p => h('p', { text: p })));
  }
  // derecha: virtudes y defectos
  const secVd = sec(der, 'lb-vd', 'Virtudes y defectos');
  if (lab && (lab.vd || []).length) {
    secVd.appendChild(h('ul', { class: 'lab-vd-l' }, lab.vd.map(x => {
      const d = D && D.vd.find(v => v.n === x.n) && efectivo(D.vd.find(v => v.n === x.n), x, D);
      const o = x.por && (lab.obj || []).find(z => z.id === x.por);
      const extra = [o ? 'Por ' + (o.n || 'un objeto') + ', sin ocupar sitio' : '', COMO[x.n] ? 'Como ' + comoDe(x) + ', sin Mantenimiento' : '', x.dist ? 'Distintivo: ' + x.dist : '', (x.sel || []).filter(Boolean).length ? 'Especialización: ' + x.sel.filter(Boolean).join(', ') : '', x.nota || ''].filter(Boolean).join(' · ');
      const li = h('li', { class: d && d.clase === 'Defecto' ? 'def' : null, tabindex: d ? '0' : null }, [dibujoVd(x.n), h('b', { text: x.n }), d ? h('span', { class: 'vtag', text: tipoTxt(d) }) : null, d ? h('span', { class: 'lab-ef', text: efectoTxt(d) }) : null, extra ? h('span', { class: 'fh', text: extra }) : null]);
      return d ? conTextoVd(li, d) : li;
    })));
  } else secVd.appendChild(h('p', { class: 'note', text: 'Ninguno: un laboratorio estándar.' }));
  if (lab) {
    // objetos mágicos y hechizos
    const objs = (lab.obj || []).filter(o => o && o.n);
    if (objs.length) {
      const TIPO = { objeto: 'Objeto mágico', ritual: 'Hechizo Ritual', hechizo: 'Hechizo no Ritual' };
      sec(der, 'lb-vd', 'Objetos mágicos y hechizos', [h('ul', { class: 'lab-vd-l' }, objs.map(o => h('li', null, [(o.tipo || 'objeto') === 'objeto' ? dibujoForma(o) : null, h('b', { text: o.n }), h('span', { class: 'vtag', text: TIPO[o.tipo] || TIPO.objeto }),
        h('span', { class: 'lab-ef', text: [o.vd ? 'Da ' + o.vd : '', modsTxt(o.car), modsTxt(o.esp), o.tipo === 'hechizo' ? (o.pena === 'Seguridad' ? '−1 Seguridad' : '+1 Informidad') + ' por lanzarlo a menudo' : ''].filter(Boolean).join('; ') }),
        [o.artes, o.nota].filter(Boolean).length ? h('span', { class: 'fh', text: [o.artes, o.nota].filter(Boolean).join(' · ') }) : null])))]);
    }
    if (lab.rasgos) sec(der, 'lb-vd', 'Rasgos de personalidad', [h('p', { text: lab.rasgos })]);
    if (lab.foco) sec(der, 'lb-vd', 'Distintivos y foco', [h('p', { text: lab.foco })]);
  }
  content.appendChild(h('div', { class: 'sheet sheet-labo' }, h('div', { class: 'sheet-in' }, [izq, centro, der])));
}
/* La Corona de Hermes («Alianzas», pág. 164): su laboratorio imaginario y la Informidad de usarla, para el magus id («Elegir un laboratorio»).
   Los textos del libro están en Ayudas de juego, «Guía del laboratorio» (data/ayudas.json) */
function coronaFila(id, hecho) {
  const e = LAB_EJ_OBJ.find(x => /Corona de Hermes/.test(x.n));
  const b = h('button', { type: 'button', class: 'btn ghost' }, 'Anotar 1 punto de Informidad');
  b.addEventListener('click', async () => { b.disabled = true; if (!(await anotaInformidad(id, 1, 'La Corona de Hermes'))) b.disabled = false; });
  return h('li', null, h('div', null, [h('b', { text: 'Laboratorio imaginario (La Corona de Hermes)' }), h('div', { class: 'lab-ej-t', text: 'Pasa a ser el suyo; el de ahora queda libre.' }),
    h('div', { class: 'lab-add' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => { hecho(); openLabEditor(null, id, { n: 'Laboratorio imaginario (La Corona de Hermes)', vd: [{ n: 'Construcción Mental', nota: 'La Corona de Hermes' }], desc: e.txt }); } }, 'Crear el laboratorio imaginario'), b])]));
}

/* ---------- guardar: un laboratorio para un magus (el que tenía queda libre) */
async function guardar(id, doc, pjId, msg, borrar) {
  const batch = S.db && S.db.batch();
  if (!batch) { toast('La saga en curso no está disponible en esta vista.'); return null; }
  const nuevo = !id;
  id = id || ('lab' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
  const out = stamp(doc, nuevo);
  if (!nuevo && S.lab[id] && S.lab[id].creado) out.creado = S.lab[id].creado;
  batch.set('laboratorios/' + id, out);
  (borrar || []).forEach(x => batch.delete(x));
  const libres = [];
  if (pjId) Object.keys(S.lab).forEach(k => { if (k !== id && S.lab[k].dueno === pjId) { const o = Object.assign({}, S.lab[k], { dueno: '', previo: pjId }); batch.set('laboratorios/' + k, o); libres.push([k, o]); } });
  const ok = await dbWrite(() => batch.commit(), msg === null ? null : msg || 'Laboratorio guardado');   // (null: no message, as it saves itself)
  if (!ok) return null;
  libres.forEach(([k, o]) => localPut('lab', k, o));
  localPut('lab', id, out);
  return id;
}
function asignar(labId, pjId, msg) {
  const lab = S.lab[labId];
  if (!lab) return;
  // quién lo tenía antes: si tiene Perfeccionamiento, el nuevo dueño ha de adueñarse de él («Alianzas», pág. 148; mejoralab.js)
  const previo = lab.dueno && lab.dueno !== pjId ? lab.dueno : lab.previo || '';
  return guardar(labId, Object.assign({}, lab, { dueno: pjId, previo: previo }), pjId, msg).then(ok => {
    if (ok && pjId && previo && previo !== pjId && numv(lab.perf) > 0) toast('Tiene Perfeccionamiento ' + numv(lab.perf) + ' y lo usaba ' + ((S.pj[previo] || {}).nombre || 'otro magus') + ': antes de trabajar en él hay que pasar una estación «Laboratorio: mejorar el laboratorio» para adueñarse de él.');
    return ok;
  });
}

/* ---------- crear o editar: a la izquierda lo que se elige (forma y tamaño, Virtudes y Defectos, objetos y hechizos, habitaciones y otros
   elementos) y a la derecha cómo queda, con el esquema al momento. Lo que se elige de una lista se abre en su ventana (labmenus.js) */
function openLabEditor(labId, pjId, base, alGuardar, como) {
  const D = labData();
  if (!D) { toast('Cargando las reglas del laboratorio… vuelve a pulsar en un momento.'); return; }
  const ex = labId ? S.lab[labId] : null;
  if (canWrite() && !(ex ? puede('laboratorios', ex) : puede('laboratorios', { dueno: pjId }) || puede('laboratorios'))) { toast(SIN_PERMISO); return; }
  const pj = S.pj[pjId] || {};
  const d = JSON.parse(JSON.stringify(Object.assign({ n: '', tam: 0, perf: 0, vd: [], obj: [], ajuste: {}, espAjuste: {}, descartes: [], rasgos: '', foco: '', desc: '' }, base || ex || {})));
  if (!d.n) d.n = pjId ? 'Laboratorio de ' + (pj.nombre || 'magus') : 'Laboratorio de la alianza';
  if (!Array.isArray(d.vd)) d.vd = [];
  if (!Array.isArray(d.obj)) d.obj = [];
  if (!Array.isArray(d.extras)) d.extras = [];
  const plano = { file: null, quitar: false };
  let casillas = null;
  const res = h('div', { class: 'lab-res' });
  const objLista = h('div', { class: 'lab-objs' }), lista = h('div', { class: 'lab-vds' }), zonaAnadir = h('div', {});
  // the two ways of making it (labvistas.js), over the same laboratory: with lists and the plan, or with slots
  const pl = () => (enCasillas() ? LC : LP);
  const soloDe = { plano: [], casillas: [] };
  const bloque = k => (...L) => { const b = h('div', { class: 'lab-ed-v' }, L); soloDe[k].push(b); return b; };
  const porPlano = bloque('plano'), porCasillas = bloque('casillas');
  function drawListas() {
    lista.replaceChildren(...(d.vd.length ? d.vd.map(filaVd) : [h('p', { class: 'note', text: 'Ninguna: un laboratorio estándar.' })]));
    objLista.replaceChildren(...(d.obj.length ? d.obj.map(filaObj) : [h('p', { class: 'note', text: 'Ninguno.' })]));
    zonaAnadir.replaceChildren(anadir);
  }
  const draw = () => { ocultaDescripcion(); if (enCasillas()) casillas.draw(); else drawListas(); drawHab(); drawExtras(); drawRes(); };
  // the other tab: its blocks, its shapes and its plan
  function ponVista() {
    const c = enCasillas();
    soloDe.plano.forEach(b => { b.hidden = c; });
    soloDe.casillas.forEach(b => { b.hidden = !c; });
    if (c) { lista.replaceChildren(); objLista.replaceChildren(); }
    esq = pl().esquemaLab(); zonaEsq.replaceChildren(esq.el);
    drawFormas(); drawAspectos(); drawTipos(); draw();
  }
  // the card of a Virtue or a Flaw, with what is chosen in it (it opens under the slots, labcasillas.js)
  function filaVd(x) {
      const dd = D.vd.find(v => v.n === x.n);
      const quita = () => { d.vd = d.vd.filter(y => y !== x); draw(); };
      if (!dd) return h('div', { class: 'lab-vd' }, [h('div', { class: 'lab-vd-h' }, [h('b', { text: x.n }), h('span', { class: 'fh', text: 'No está en la lista del libro.' }), h('button', { type: 'button', class: 'lnk', onclick: quita }, 'Quitar')])]);
      const ctl = [];
      if (/^Distintivo/.test(dd.n)) ctl.push(field('Distintivo', sel([['', '— cuál —']].concat(D.distintivos.map(z => [z.n, z.n + ' (' + z.de.join(', ') + ')'])), x.dist || '', v => { x.dist = v; const ops = opciones(dd.esp[0], x, dd, d, D); x.sel = (x.sel || []).filter(s => ops.includes(s)); draw(); })));
      if (COMO[dd.n]) ctl.push(field('Funciona como', sel(COMO[dd.n].map(v => [v, v + ' (sin Mantenimiento)']), comoDe(x), v => { x.alt = v; draw(); })));
      let si = 0;
      (efectivo(dd, x, D).esp || []).forEach(g => {
        if (!g.libre && g.de && g.de.length === 1) return;
        const ops = opciones(g, x, dd, d, D), n = g.libre ? g.v : 1;
        for (let k = 0; k < n; k++) {
          const idx = si++;
          ctl.push(field(g.libre ? 'Especialización (' + (k + 1) + ' de ' + n + ')' : 'Especialización (' + sgn(g.v) + ')', sel([['', '— elige —']].concat(ops), (x.sel || [])[idx] || '', v => { x.sel = x.sel || []; x.sel[idx] = v; drawRes(); })));
        }
      });
      variables(dd).forEach(([txt, k], j) => ctl.push(field(k + ' + (' + txt + ')', inp(j ? (x.vals || [])[j] || '' : x.val == null ? '' : x.val, v => { if (j) { x.vals = x.vals || []; x.vals[j] = v; } else x.val = v; drawRes(); }, { type: 'number', step: '1', inputmode: 'numeric' }))));
      if (dd.n === 'Elemental') ctl.push(field('La única actividad que se puede hacer', sel([['', '— elige —']].concat(D.actividades), dichas(x, D)[0] || '', v => { x.sel = v ? [v] : []; draw(); }), null, 'req'));
      if (dd.n === 'Restricción') ctl.push(field('Actividad que prohíbe', sel([['', 'Ninguna: exige prácticas o rituales']].concat(D.actividades), (x.sel || [])[0] || '', v => { x.sel = v ? [v] : []; draw(); })));
      if (dd.n === 'Restricción') ctl.push(field('Penalización', sel([['', '−1 Calidad General'], ['1', '+2 Mantenimiento']], x.alt ? '1' : '', v => { x.alt = !!v; drawRes(); })));
      if (dd.n === 'Vacío') ctl.push(field('A elegir', sel([['Mantenimiento', '+1 Mantenimiento'], ['Salubridad', '−1 Salubridad']], x.alt || 'Mantenimiento', v => { x.alt = v; drawRes(); })));
      if (dd.n === 'Estudio') ctl.push(field('Estética', sel([['1', '+1'], ['2', '+2'], ['3', '+3']], String(x.val || 1), v => { x.val = Number(v); drawRes(); })));
      if (dd.n === 'Equipamiento Faltante') {
        const A = sinActs(x, D), pon = L => { x.sel = L.filter(Boolean); draw(); }, dos = D.actividades.filter(a => !SOLAS.includes(a) && a !== A[0]);
        ctl.push(field('Actividad que no se puede hacer', sel([['', '— elige —']].concat(D.actividades), A[0] || '', v => pon(SOLAS.includes(v) || !v ? [v] : [v, A[1] !== v ? A[1] : '']))));
        if (A[0] && !SOLAS.includes(A[0])) ctl.push(field('Y también', sel([['', '— elige —']].concat(dos), A[1] || '', v => pon([A[0], v]))));
      }
      if (dd.n === 'Sin Decorar') ctl.push(field('Pierde 1 punto', sel([['', '— la más alta —']].concat(D.actividades.concat(artesDe(D))), (x.sel || [])[0] || '', v => { x.sel = [v]; drawRes(); })));
      ctl.push(field('Nota', inp(x.nota || '', v => { x.nota = v; }, { placeholder: 'Detalle: de qué es, dónde…' })));
      const fila = h('div', { class: 'lab-vd' }, [
        h('div', { class: 'lab-vd-h' }, [dibujoVd(dd.n), h('b', { text: dd.n }), h('span', { class: 'vtag', text: tipoTxt(dd) }), h('span', { class: 'lab-ef', text: efectoTxt(dd) }),
          x.por ? h('span', { class: 'vtag', text: 'por ' + ((d.obj.find(o => o.id === x.por) || {}).n || 'un objeto') + ', sin ocupar sitio' })
            : h('button', { type: 'button', class: 'lnk', onclick: quita }, 'Quitar')]),
        h('div', { class: 'lab-vd-c' }, ctl)]);
      conTextoVd(fila.firstChild, efectivo(dd, x, D));
      return fila;
  }
  const CARS = D.car.filter(k => k !== 'Tamaño' && k !== 'Perfeccionamiento'), ESPS = D.actividades.concat(artesDe(D));
  const TIPOS = [['objeto', 'Objeto mágico o encantamiento'], ['ritual', 'Hechizo Ritual (efecto permanente)'], ['hechizo', 'Hechizo no Ritual, lanzado con regularidad']];
  function filaObj(o) {
      const gasto = h('span', { class: 'fh' });
      const pinta = () => { const c = objCoste(o), n = Math.round(numv(o.nivel)); gasto.textContent = o.vd ? 'Da la Virtud o Defecto: no gasta niveles.' : c ? 'Los bonos usan ' + c + (n ? ' de ' + n : '') + ' niveles.' : ''; };
      pinta();
      // what it gives: chosen in the big window, with its picture
      const da = o.vd && D.vd.find(v => v.n === o.vd);
      const elige = v => { d.vd = d.vd.filter(x => x.por !== o.id); o.vd = v; if (v) d.vd.push({ n: v, por: o.id }); };
      const otorga = h('div', { class: 'fld lab-da' }, [h('span', { class: 'fl', text: 'Virtud o Defecto que otorga' }), h('div', { class: 'lab-da-f' }, [
        h('button', { type: 'button', class: 'lab-da-b' + (o.vd ? '' : ' vacio'), onclick: () => openLabVdObj(o, d, D, elige, draw) }, da ? [dibujoVd(da.n), h('span', { class: 'lab-da-t' }, [h('b', { text: da.n }), h('span', { class: 'vtag', text: tipoTxt(da) }), h('span', { class: 'lab-ef', text: efectoTxt(da) })])] : [h('span', { text: o.vd || 'Elegir virtud o defecto' })]),
        o.vd ? h('button', { type: 'button', class: 'lnk', onclick: () => { elige(''); draw(); } }, 'Quitarla') : null])]);
      // what it is, for its drawing: by its name, or the one chosen
      const tit = h('b', { text: o.n || 'Sin nombre' });
      const cosa = (o.tipo || 'objeto') === 'objeto' ? selectorForma({ objeto: () => o, vacio: true, forma: v => { if (v) o.dib = v; else delete o.dib; cosa.ve(); drawRes(); }, material: i => { if (i == null) delete o.mat; else o.mat = i; cosa.ve(); drawRes(); } }) : null;
      const ctl = [
        field('Nombre', inp(o.n || '', v => { o.n = v; tit.textContent = v || 'Sin nombre'; delete o.mats; if (cosa) cosa.ve(); drawRes(); }, { placeholder: 'El Facistol de Hespera' })),
        field('Qué es', sel(TIPOS, o.tipo || 'objeto', v => { o.tipo = v; draw(); })),
        field('Nivel del efecto', inp(o.nivel == null ? '' : o.nivel, v => { o.nivel = v; pinta(); drawRes(); }, { type: 'number', step: '5', inputmode: 'numeric' })),
        field('Diseño (Artes)', inp(o.artes || '', v => { o.artes = v; drawRes(); }, { placeholder: 'ReHe 15 (Base 10, +1 Concentración)' })),
        cosa ? h('div', { class: 'fld lab-cosa' }, [h('span', { class: 'fl', text: 'Qué objeto es' }), cosa.el]) : null,
        otorga,
        field('Características', inp(modsTxt(o.car), v => { o.car = leeMods(v, CARS); pinta(); drawRes(); }, { placeholder: 'Calidad General +1, Seguridad +1' })),
        field('Especializaciones', inp(modsTxt(o.esp), v => { o.esp = leeMods(v, ESPS); pinta(); drawRes(); }, { placeholder: 'Herbam +2, Experimentación +1' }))];
      if (o.tipo === 'hechizo') ctl.push(field('Lo que cuesta lanzarlo a menudo', sel([['Informidad', '+1 Informidad'], ['Seguridad', '−1 Seguridad']], o.pena || 'Informidad', v => { o.pena = v; drawRes(); })));
      ctl.push(field('Nota', inp(o.nota || '', v => { o.nota = v; }, { placeholder: 'Qué hace, dónde está…' })));
      return h('div', { class: 'lab-vd' }, [
        h('div', { class: 'lab-vd-h' }, [tit, h('span', { class: 'vtag', text: (TIPOS.find(t => t[0] === (o.tipo || 'objeto')) || TIPOS[0])[1] }), gasto,
          h('button', { type: 'button', class: 'lnk', onclick: () => { quitaObj(o); draw(); } }, 'Quitar')]),
        h('div', { class: 'lab-vd-c' }, ctl)]);
  }
  const meteObj = o => { d.obj.push(Object.assign({ id: 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: '', tipo: 'objeto', car: {}, esp: {} }, o)); };
  const nuevoObj = o => { meteObj(o); if (enCasillas()) casillas.elige(d.obj[d.obj.length - 1]); draw(); };
  const quitaObj = o => { d.vd = d.vd.filter(x => x.por !== o.id); d.obj = d.obj.filter(x => x !== o); };
  // whether something more fits: with it (x: what changes of the laboratory) nothing else is left out of the plan
  const sinSitio = x => pl().faltaSitio(Object.assign({}, d, x), D, pj.sanctum);
  const cabe = x => sinSitio(x) <= sinSitio({});
  // a number that takes up space (m², how many): what is written or, if it does not fit, the most that does, and why
  const conSitio = (de, a, prueba) => { if (a <= de || prueba(a)) return a; let lo = de, hi = a; while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); if (prueba(m)) lo = m; else hi = m; } return lo; };
  const NO_CABE = 'Quita antes otra cosa o una habitación, o sube el Tamaño o el Perfeccionamiento.';
  // the rooms: those the plan would draw by itself, until one is added, changed or taken away; then they are the laboratory's own
  const habs = h('div', { class: 'lab-habs' });
  const misHab = () => { if (!Array.isArray(d.camaras)) d.camaras = pl().camarasDe(d, D, pj.sanctum); return d.camaras; };
  // the rooms that are a Virtue: which one each is, and what to say of one whose Virtue or Flaw does not match
  const HAB_DICE = { dormitorio: ['Vivienda', 'Dormir en el propio laboratorio es la Virtud Vivienda, y no la tiene.'], galeria: ['Estudio', 'Un cuarto para exponer sus posesiones es la Virtud Estudio, y no la tiene.'] };
  const diceHab = (x, i, V) => {
    const v = V.find(q => q.i === i), f = HAB_DICE[x.t];
    if (v) return h('p', { class: 'note lab-hab-n', text: 'Es la Virtud ' + v.vd + (v.t === 'almacen' && numv(x.sup) < v.sup ? ': ocupa ' + v.sup + ' m² como poco.' : v.vd === 'Estudio' ? ': no le quita sitio al laboratorio.' : '.') });
    if (x.t === 'almacen' && d.vd.some(q => q.n === 'Sin Almacenes')) return h('p', { class: 'note lab-hab-n', text: 'Tiene el Defecto Sin Almacenes: no sale en el esquema.' });
    if (!f || V.some(q => q.vd === f[0])) return null;
    return h('p', { class: 'note lab-hab-n' }, [f[1] + ' ', h('button', { type: 'button', class: 'lnk', onclick: () => { d.vd.push({ n: f[0] }); draw(); } }, 'Añadir ' + f[0])]);
  };
  function drawHab() {
    const L = Array.isArray(d.camaras) ? d.camaras : pl().camarasDe(d, D, pj.sanctum), V = pl().habitacionesVd(d, D, pj.sanctum);
    const deVd = V.filter(v => v.i < 0).map(v => { const t = LP.TIPOS_CAMARA.find(q => q[0] === v.t); return h('div', { class: 'lab-hab lab-hab-v' }, [h('span', { class: 'lab-hab-q' }, [dibujo(t[2]), v.t === 'almacen' ? v.vd : t[1]]),
      h('span', { text: 'Por la Virtud ' + v.vd }), h('span', { text: v.sup ? Math.round(v.sup) + ' m²' : '—' }), h('span', { text: v.sup ? (v.vd === 'Estudio' ? 'No le quita sitio al laboratorio' : '') : 'Con este Tamaño, una cama y un armario en la propia sala' })]); });
    habs.replaceChildren(...(L.length || deVd.length ? [h('div', { class: 'lab-hab lab-hab-h', 'aria-hidden': 'true' }, ['Qué es', 'Nombre', 'm²', 'Descripción', ''].map(t => h('span', { text: t })))] : [h('p', { class: 'note', text: 'Ninguna: solo la sala del laboratorio y su entrada.' })]).concat(deVd, L.map((x, i) => {
      const cambia = (k, v) => { misHab()[i][k] = v; drawRes(); }, de = 'Habitación ' + (i + 1) + ': ';
      const tipo = eligeCamara(x.t, de, v => {
          const antes = LP.TIPOS_CAMARA.find(t => t[0] === x.t), t = LP.TIPOS_CAMARA.find(q => q[0] === v), y = misHab()[i];
          // (a name or a size nobody has written goes with the kind)
          if (!y.n || (antes && y.n === antes[1])) y.n = v === 'otra' ? '' : t[1];
          if (antes && numv(y.sup) === antes[3] && (t[3] <= antes[3] || cabe({ camaras: d.camaras.map(z => (z === y ? Object.assign({}, y, { sup: t[3] }) : z)) }))) y.sup = t[3];
          y.t = v; drawHab(); drawRes();
          habs.querySelectorAll('.lab-cam')[i].focus({ preventScroll: true });
      });
      return h('div', { class: 'lab-hab' }, [tipo.boton,
        inp(x.n, v => cambia('n', v), { 'aria-label': de + 'nombre', placeholder: 'Nombre' }),
        h('input', { type: 'number', value: x.sup, min: '2', max: '60', step: '1', inputmode: 'numeric', 'aria-label': de + 'metros cuadrados', placeholder: 'm²', onchange: ev => {
          const M = Array.isArray(d.camaras) ? d.camaras : L, pide = Math.min(60, Math.max(2, Math.round(numv(ev.target.value)) || 2)), hay = Math.max(2, Math.round(numv(M[i].sup)) || 2);
          const va = conSitio(hay, pide, n => cabe({ camaras: M.map((z, j) => (j === i ? Object.assign({}, z, { sup: n }) : z)) }));
          ev.target.value = va; cambia('sup', va);
          if (va < pide) falta(ev.target, 'No caben ' + pide + ' m²: como mucho, ' + va + '. ' + NO_CABE);
        } }),
        inp(x.d, v => cambia('d', v), { 'aria-label': de + 'descripción', placeholder: 'Descripción' }),
        h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar ' + (x.n || 'la habitación'), onclick: () => { misHab().splice(i, 1); drawHab(); drawRes(); } }, '×'), diceHab(x, i, V), tipo.panel]);
    })));
    deSerie.hidden = !Array.isArray(d.camaras);
  }
  // the size a new room may have (0: none fits)
  const cabeHab = () => { if (sinSitio({})) return 0; const L = Array.isArray(d.camaras) ? d.camaras : pl().camarasDe(d, D, pj.sanctum); return [6, 4, 2].find(n => cabe({ camaras: L.concat({ n: '', t: 'otra', sup: n, d: '' }) })) || 0; };
  const noHab = h('p', { class: 'fh', hidden: true, text: 'No cabe otra habitación. ' + NO_CABE });
  const masHab = h('button', { type: 'button', class: 'btn ghost', onclick: () => {
    const m2 = cabeHab();
    if (!m2) { falta(masHab, 'No cabe otra habitación. ' + NO_CABE); return; }
    misHab().push({ n: '', t: 'otra', sup: m2, d: '' }); drawHab(); drawRes();
    const F = habs.querySelectorAll('.lab-hab .lab-cam'); if (F.length) F[F.length - 1].focus();
  } }, 'Añadir una habitación');
  const deSerie = h('button', { type: 'button', class: 'lnk', onclick: () => { delete d.camaras; drawHab(); drawRes(); masHab.focus(); } }, (pj.sanctum && (pj.sanctum.camaras || []).length) ? 'Volver a las de su sanctum' : 'Quitarlas todas');
  // the other elements: furniture for the plan
  const extras = h('div', { class: 'lab-exs' });
  function drawExtras() {
    extras.replaceChildren(...(d.extras.length ? d.extras.map(x => h('div', { class: 'lab-ex' }, [dibujo(x.t), 
      inp(x.n, v => { x.n = v; drawRes(); }, { 'aria-label': 'Nombre', placeholder: 'Nombre' }),
      h('input', { type: 'number', value: x.q || 1, min: '1', max: '12', step: '1', inputmode: 'numeric', 'aria-label': 'Cuántos: ' + (x.n || 'elemento'), onchange: ev => {
        const pide = Math.min(12, Math.max(1, Math.round(numv(ev.target.value)) || 1));
        const va = conSitio(Math.max(1, Math.round(numv(x.q)) || 1), pide, n => cabe({ extras: d.extras.map(z => (z === x ? Object.assign({}, x, { q: n }) : z)) }));
        ev.target.value = x.q = va; drawRes();
        if (va < pide) falta(ev.target, 'No caben ' + pide + ': como mucho, ' + va + '. ' + NO_CABE);
      } }),
      inp(x.nota || '', v => { x.nota = v; drawRes(); }, { 'aria-label': 'Nota de ' + (x.n || 'elemento'), placeholder: 'Nota' }),
      h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar ' + (x.n || 'el elemento'), onclick: () => { d.extras = d.extras.filter(y => y !== x); drawExtras(); drawRes(); } }, '×')])) : [h('p', { class: 'note', text: 'Ninguno.' })]));
  }
  // the shape of the room: its outline in each button
  const formas = h('div', { class: 'lab-formas', role: 'group', 'aria-label': 'Forma del laboratorio' });
  const contorno = f => { let t = ''; for (let g = 0; g < 360; g += 3) t += (g ? 'L' : 'M') + (f(g) * Math.cos(g * Math.PI / 180)).toFixed(2) + ' ' + (f(g) * Math.sin(g * Math.PI / 180)).toFixed(2); return '<svg viewBox="-1.7 -1.15 3.4 2.3" aria-hidden="true"><path d="' + t + 'Z"/></svg>'; };
  const drawFormas = () => formas.replaceChildren(...[['', 'Automática', null]].concat(pl().FORMAS_SALA).map(([k, n, f]) => h('button', { type: 'button', class: 'lab-forma', 'aria-pressed': String((d.forma || '') === k), title: k ? null : 'La de su aspecto, o la que digan sus Virtudes y Defectos',
    onclick: () => { if (k) d.forma = k; else delete d.forma; drawFormas(); drawRes(); formas.querySelector('[aria-pressed="true"]').focus(); } }, [h('span', { class: 'lab-forma-d', 'aria-hidden': 'true', html: f ? contorno(f) : '<svg viewBox="-1.7 -1.15 3.4 2.3"><path d="M1 0A1 1 0 11-1 0A1 1 0 111 0Z" stroke-dasharray=".22 .16"/></svg>' }), h('span', { text: n })])));
  drawFormas();
  // what it looks like: a stone room, a cabin, a ship… (only the drawing)
  const aspectos = h('div', { class: 'lab-formas', role: 'group', 'aria-label': 'Aspecto del laboratorio' });
  const drawAspectos = () => aspectos.replaceChildren(...ASPECTOS.map(a => h('button', { type: 'button', class: 'lab-forma', 'data-k': a.k, 'aria-pressed': String(LC.aspectoLab(d, D).k === a.k),
    onclick: () => { d.aspecto = a.k; drawAspectos(); drawHab(); drawRes(); aspectos.querySelector('[aria-pressed="true"]').focus(); } }, [h('span', { class: 'lab-forma-d', 'aria-hidden': 'true', html: a.ico }), h('span', { text: a.n })])));
  drawAspectos();
  // what it is made of: only its looks; a Virtue or Flaw that says it (Al Raso, Volador…) has the last word
  const tipos = h('div', { class: 'lab-formas', role: 'group', 'aria-label': 'Tipo de laboratorio' }), dTipo = t => '<svg class="lab-tipo-d" viewBox="0 0 48 44" aria-hidden="true">' + t + '</svg>';
  const drawTipos = () => { const a = LP.tipoLab(Object.assign({}, d, { tipo: '' }), pj.sanctum); tipos.replaceChildren(...[['', a.fijo ? a.n : 'Automático', 0, '<circle cx="24" cy="22" r="16" stroke-dasharray="5 4"/>']].concat(a.fijo ? [] : LP.TIPOS_LAB).map(([k, n, , t]) => h('button', { type: 'button', class: 'lab-forma', 'data-k': k, 'aria-pressed': String((a.fijo ? '' : d.tipo || '') === k), title: k ? null : a.fijo ? 'Lo dicen sus Virtudes y Defectos' : 'El que digan sus Virtudes, sus Defectos y su sanctum: ' + a.n,
    onclick: () => { if (k) d.tipo = k; else if (!a.fijo) delete d.tipo; drawTipos(); drawRes(); tipos.querySelector('[aria-pressed="true"]').focus(); } }, [h('span', { class: 'lab-forma-d', 'aria-hidden': 'true', html: dTipo(t) }), h('span', { text: n })]))); };
  drawTipos();
  const tamano = eligeTam(d.tam, n => { d.tam = n; drawHab(); drawRes(); });
  // the plan, drawn again a moment after the last change (d: what is in the editor)
  const zonaEsq = h('div', {});
  let esq = null;
  let tEsq = 0, tipoAntes = '';
  // (drawn again only when its Virtues and Flaws change what it is)
  const drawTiposSi = () => { const a = LP.tipoLab(Object.assign({}, d, { tipo: '' }), pj.sanctum).n; if (a !== tipoAntes) { tipoAntes = a; if (!tipos.contains(document.activeElement)) drawTipos(); } };
  const pintaEsq = () => { drawTiposSi(); esq.update({ lab: d, D: D, sc: pj.sanctum }); masHab.disabled = !cabeHab(); noHab.hidden = !masHab.disabled; };
  function drawRes() {
    if (enCasillas()) casillas.pinta();
    clearTimeout(tEsq); tEsq = setTimeout(pintaEsq, tEsq ? 250 : 0);
    res.innerHTML = '';
    const c = labCalc(d, D);
    res.append(...barraLab(D.car, c.car, c.esp, c.puntos));
    res.appendChild(h('p', { class: 'fh', text: 'Puntos: Virtudes ' + c.puntos.virtudes + ' − Defectos ' + c.puntos.defectos + ' = ' + c.puntos.neto + ' de ' + c.puntos.limite + ' (Tamaño + Perfeccionamiento). Tamaño ocupado ' + fmt(c.puntos.ocupado) + '.' }));
    if (Object.keys(c.todas).filter(k => c.todas[k] > 0).length > Object.keys(c.esp).filter(k => c.esp[k] > 0).length || (d.descartes || []).length) {
      res.appendChild(h('div', { class: 'lab-desc' }, [h('span', { class: 'fh', text: 'Las que cuentan, si sobran (pulsa para descartar o recuperar): ' })].concat(Object.keys(c.todas).filter(k => c.todas[k] > 0).map(k => {
        const fuera = (d.descartes || []).includes(k) || c.sobran.includes(k);
        return h('button', { type: 'button', class: 'hb-tog', 'aria-pressed': fuera ? 'false' : 'true', onclick: () => {
          const s = new Set(d.descartes || []);
          if (s.has(k)) s.delete(k); else s.add(k);
          d.descartes = [...s]; drawRes();
        } }, [h('span', { class: 'hb-tog-i', 'aria-hidden': 'true', text: fuera ? '+' : '✓' }), h('b', { text: k + ' ' + c.todas[k] })]);
      }))));
    }
    c.avisos.forEach(t => res.appendChild(h('p', { class: 'warn', text: t })));
  }
  const hayArm = deArmeria().length, hayHz = pjId ? hechizosDe(pjId).length : conHechizos().length;
  const abre = (t, f, no) => h('button', { type: 'button', class: 'btn ghost', disabled: no ? true : null, title: no || null, onclick: f }, t);
  const bArm = abre('Objetos de la saga', () => openLabArmeria(d, meteObj, quitaObj, draw), hayArm ? '' : 'No hay objetos mágicos en la armería de la saga.');
  const bHz = abre(pjId ? 'Hechizos de ' + (pj.nombre || 'su magus') : 'Hechizos de un magus', () => openLabHechizos(d, pjId, meteObj, quitaObj, draw), hayHz ? '' : pjId ? 'No tiene hechizos en su ficha.' : 'Nadie tiene hechizos en su ficha.');
  const faltan = [hayArm ? '' : 'No hay objetos mágicos en la armería de la saga.', hayHz ? '' : pjId ? (pj.nombre || 'El magus') + ' no tiene hechizos en su ficha.' : 'Nadie tiene hechizos en su ficha.'].filter(Boolean).join(' ');
  // ajustes que no salen de la lista (objetos mágicos, Lugar de Leyenda…)
  const ajuste = h('details', { class: 'lab-aj' }, [h('summary', { text: 'Otros ajustes' }),
    h('div', { class: 'lab-aj-g' }, D.car.filter(k => k !== 'Tamaño' && k !== 'Perfeccionamiento').map(k => field(k, inp(d.ajuste[k] || '', v => { d.ajuste[k] = v; drawRes(); }, { type: 'number', step: '1', inputmode: 'numeric' })))),
    field('Especializaciones de más', inp(Object.keys(d.espAjuste || {}).map(k => k + ' ' + sgn(numv(d.espAjuste[k]))).join(', '), v => {
      d.espAjuste = {};
      v.split(',').forEach(t => { const m = /^\s*(.+?)\s*([+\-−]?\d+)\s*$/.exec(t); if (m) { const k = D.actividades.concat(artesDe(D)).find(e => e.toLowerCase() === m[1].toLowerCase()); if (k) d.espAjuste[k] = numv(m[2].replace('−', '-')); } });
      drawRes();
    }, { placeholder: 'Hechizos +1, Herbam +2' }))]);
  const anadir = h('div', {}, [h('div', { class: 'lab-add' }, [bArm, bHz, h('button', { type: 'button', class: 'btn ghost', onclick: () => nuevoObj({}) }, 'Escribir un objeto'), h('button', { type: 'button', class: 'btn ghost', onclick: () => nuevoObj({ tipo: 'hechizo' }) }, 'Escribir un hechizo')]),
    faltan ? h('p', { class: 'fh', text: faltan }) : null]);
  casillas = casillasLab({ d: d, D: D, filaVd: filaVd, filaObj: filaObj, cambia: draw, camaras: () => (Array.isArray(d.camaras) ? d.camaras : pl().camarasDe(d, D, pj.sanctum)), anadir: anadir });
  const nIn = inp(d.n, v => { d.n = v; });
  const sub = t => h('h3', { class: 'lab-sub', text: t }), fila = L => h('div', { class: 'lab-add' }, L);
  const izq = h('div', { class: 'lab-ed-f' }, [
    field('Nombre del laboratorio', nIn, null, 'req'),
    porPlano(sub('Tipo de laboratorio'), tipos),
    porCasillas(sub('Aspecto'), aspectos, h('p', { class: 'fh', text: 'Solo cambia el dibujo, no los puntos ni las Características. Con la forma «Automática», la sala toma la de su aspecto.' })),
    sub('Forma y tamaño'), formas,
    h('div', { class: 'fld-row lab-tam-f' }, [
      h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Tamaño base' }), tamano.boton]),
      field('Perfeccionamiento', inp(d.perf, v => { d.perf = v; if (!enCasillas()) drawListas(); drawHab(); drawRes(); }, { type: 'number', step: '1', inputmode: 'numeric' }))]), tamano.panel,
    porPlano(sub('Virtudes y defectos'), lista, fila([h('button', { type: 'button', class: 'btn', onclick: () => openLabVd(d, D, draw) }, 'Elegir virtudes y defectos')]),
      sub('Objetos mágicos y hechizos'), objLista, zonaAnadir),
    porCasillas(sub('Casillas básicas'), casillas.fijas,
      sub('Inventario'), casillas.bolsa, fila([h('button', { type: 'button', class: 'btn', onclick: () => openLabVd(d, D, draw) }, 'Ver todas las virtudes y defectos')])),
    sub('Habitaciones'), habs, fila([masHab, deSerie]), noHab,
    sub('Otros elementos'), extras, fila([h('button', { type: 'button', class: 'btn ghost', onclick: () => openLabElementos(d, draw, { cabe: L => cabe({ extras: L }), espacio: () => pl().modeloLab(d, D, pj.sanctum).espacio, no: NO_CABE }) }, 'Añadir elementos')]),
    sub('Descripción'),
    field('Rasgos de personalidad', inp(d.rasgos, v => { d.rasgos = v; }, { placeholder: 'Extravagante +1…' })),
    field('Distintivos y foco', inp(d.foco, v => { d.foco = v; }, { placeholder: 'Un gran caldero de cobre en el centro…' })),
    field('Descripción', h('textarea', { rows: 4, oninput: ev => { d.desc = ev.target.value; } }, d.desc || '')), campoImg(d, 'laboratorio', 'Imagen del laboratorio'), planoField(d, plano), ajuste]);
  const body = [pestanasLab(ponVista), h('div', { class: 'lab-ed' }, [conIconos(izq), h('div', { class: 'lab-ed-r' }, [sub('Cómo queda'), res, zonaEsq])])];
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  // one that exists (not a copy of another) saves each change as it is made (autoguardado.js); a new one is made with «Guardar»
  const editar = !!ex && !base;
  let auto = null;
  const actions = editar ? [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')] : [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')];
  if (ex) actions.push(confirmButton('Borrar', 'Pulsa otra vez para borrar el laboratorio', async () => {
    if (auto) await auto.apaga();   // (nothing pending may bring it back: a save under way ends first)
    const cur = S.lab[labId] || ex, old = cur.plano && cur.plano.id;
    if (await dbWrite(() => { const b = S.db.batch(); b.delete('laboratorios/' + labId); if (planoLibre(old, labId)) b.delete(old); return b.commit(); }, 'Laboratorio borrado')) { const o = Object.assign({}, S.lab); delete o[labId]; S.lab = o; sagaChanged(); close(); }
    else if (auto) { close(); openLabEditor(labId, pjId, base, alGuardar); }
  }));
  const close = openModal(ex ? 'Laboratorio' : 'Crear un laboratorio', body, actions, () => (auto ? auto.alCerrar() : ''));
  [...document.querySelectorAll('.modal')].pop().classList.add('lab-crea');
  ponVista();
  if (editar) {
    const caja = [...document.querySelectorAll('.modal')].pop();
    const fich = f => (f ? [f.name, f.size, f.lastModified] : null);
    const foto = () => JSON.stringify([Object.assign({}, d, { _imgFile: fich(d._imgFile) }), fich(plano.file), plano.quitar]);
    const valida = () => (String(d.n || '').trim() ? null : [nIn, 'Ponle un nombre al laboratorio.']);
    const guardarYa = async () => {
      // the plan and the picture first: uploaded, they go into d (the plan it no longer has goes away in the same write, gate.js, and «Deshacer» brings it back)
      // (another plan or picture chosen, or «Quitar», while one went up stays for the next save)
      if (plano.file) {
        const pf = plano.file;
        try { toast('Subiendo el plano…'); const up = await subirPlano(pf); if (plano.file === pf) { d.plano = up; plano.file = null; } }
        catch (e) { toast(e && (e.code === 'unsupported_type' || e.code === 'invalid_request') ? 'Ese formato de imagen no se admite; prueba con JPG o PNG.' : 'No se ha podido subir el plano.'); return false; }
      } else if (plano.quitar) { delete d.plano; plano.quitar = false; }
      if (!(await guardaImagen(d))) return false;
      if (!auto.vivo()) return false;   // (deleted or closed while the images went up)
      const cur = S.lab[labId];
      if (!cur) { auto.apaga(); close(); toast('Otra persona lo ha borrado.'); return false; }
      // what is written, taken before writing: nothing pending (a picture or plan chosen meanwhile, or a «Quitar», is still to save)
      const snap = JSON.stringify([Object.assign({}, d, { _imgFile: null, _imgQuitar: d._imgQuitar ? undefined : d._imgQuitar }), null, false]), c = labCalc(d, D);
      // (the owner is not this editor's: the one it has now, so a lab just given to someone else elsewhere stays theirs)
      const doc = Object.assign({}, d, { n: String(d.n || '').trim(), tam: Math.round(numv(d.tam)), perf: Math.round(numv(d.perf)), dueno: cur.dueno || '', calc: { car: c.car, esp: c.esp, puntos: c.puntos } });
      if (cur.previo != null) doc.previo = cur.previo; else delete doc.previo;
      delete doc._imgFile; delete doc._imgQuitar;
      return (await guardar(labId, doc, null, null, [])) ? snap : false;
    };
    const recargar = k => { close(); if (S.lab[labId]) openLabEditor(labId, pjId, null, alGuardar, k); };
    auto = autoGuardado({ caja: caja, foto: foto, guardar: guardarYa, valida: valida, rutas: ['laboratorios/' + labId], recargar: recargar, cierra: () => close() });
    if (como) restaura(caja, como);
    return;
  }
  save.addEventListener('click', async () => {
    const n = String(d.n || '').trim();
    if (!n) { falta(nIn, 'Ponle un nombre al laboratorio.'); return; }
    const c = labCalc(d, D), viejo = d.plano && d.plano.id;
    if (plano.file) {
      save.disabled = true;
      try { toast('Subiendo el plano…'); d.plano = await subirPlano(plano.file); }
      catch (e) { save.disabled = false; toast(e && (e.code === 'unsupported_type' || e.code === 'invalid_request') ? 'Ese formato de imagen no se admite; prueba con JPG o PNG.' : 'No se ha podido subir el plano.'); return; }
    } else if (plano.quitar) delete d.plano;
    if (!await guardaImagen(d)) return;
    delete d._imgFile; delete d._imgQuitar;
    // the plan it had, when it changes and no other laboratory uses it (a copy of a lab keeps the same image)
    const borrar = viejo && (!d.plano || d.plano.id !== viejo) && planoLibre(viejo, ex && !base ? labId : null) ? [viejo] : [];
    const doc = Object.assign({}, d, { n: n, tam: Math.round(numv(d.tam)), perf: Math.round(numv(d.perf)), dueno: ex && !base ? (ex.dueno || '') : pjId,
      calc: { car: c.car, esp: c.esp, puntos: c.puntos } });
    save.disabled = true;
    const ok = await guardar(ex && !base ? labId : null, doc, doc.dueno, ex ? 'Laboratorio guardado' : pjId ? 'Laboratorio creado para ' + (pj.nombre || 'el magus') : 'Laboratorio creado', borrar);
    save.disabled = false;
    if (ok) { close(); if (alGuardar) alGuardar(ok); }
  });
}

/* ---------- elegir: uno de la alianza (libre o de otro magus) o uno de ejemplo del libro */
function openLabChooser(pjId) {
  const D = labData();
  if (!D) { toast('Cargando las reglas del laboratorio… vuelve a pulsar en un momento.'); return; }
  const pj = S.pj[pjId] || {};
  const resumen = c => {
    const car = (c && c.car) || {}, esp = (c && c.esp) || {};
    return ['Tamaño ' + fmt(numv(car['Tamaño'])), 'Calidad ' + fmt(numv(car['Calidad General'])), 'Seguridad ' + fmt(numv(car['Seguridad']))].join(' · ') + (Object.keys(esp).length ? ' · ' + espTxt(esp) : '');
  };
  const body = [];
  const propios = Object.keys(S.lab).map(k => Object.assign({ _id: k }, S.lab[k])).sort((a, b) => (a.dueno ? 1 : 0) - (b.dueno ? 1 : 0) || String(a.n).localeCompare(String(b.n), 'es'));
  body.push(h('h3', { class: 'lab-sub', text: 'Laboratorios de la alianza' }));
  if (!propios.length) body.push(h('p', { class: 'note', text: 'Todavía no hay ninguno en la saga: crea uno o elige uno de ejemplo.' }));
  else body.push(h('ul', { class: 'lab-ch' }, propios.map(l => {
    const de = l.dueno ? (S.pj[l.dueno] ? S.pj[l.dueno].nombre : 'otro magus') : '';
    const suyo = l.dueno === pjId;
    const btn = suyo ? h('span', { class: 'fh', text: 'Ya es el suyo' })
      : l.dueno && !puede('laboratorios', l) ? h('button', { type: 'button', class: 'btn ghost', disabled: true, title: SIN_PERMISO }, 'Elegir')
      : l.dueno ? confirmButton('Elegir', 'Pulsa otra vez: deja de ser de ' + de, async () => { if (await asignar(l._id, pjId, 'Laboratorio de ' + (pj.nombre || 'el magus'))) close(); })
        : h('button', { type: 'button', class: 'btn ghost', onclick: async () => { if (await asignar(l._id, pjId, 'Laboratorio de ' + (pj.nombre || 'el magus'))) close(); } }, 'Elegir');
    const prev = l.dueno || l.previo, ajeno = prev && prev !== pjId && numv(l.perf) > 0;
    return h('li', null, [h('div', null, [h('b', { text: l.n || 'Laboratorio' }), h('span', { class: 'vtag', text: l.dueno ? 'de ' + de : 'libre' }), h('div', { class: 'fh', text: resumen(l.calc) }),
      ajeno ? h('div', { class: 'fh', text: 'Perfeccionamiento ' + numv(l.perf) + ': quien no lo montó ha de pasar una estación para adueñarse de él («Laboratorio: mejorar el laboratorio»).' }) : null]), btn]);
  })));
  body.push(h('h3', { class: 'lab-sub', text: 'Laboratorios de ejemplo (Alianzas)' }));
  body.push(h('p', { class: 'fh', text: 'Se copian a la saga como laboratorio de ' + (pj.nombre || 'este magus') + ', con sus Virtudes, Defectos y Características tal como las da el libro; luego se pueden cambiar.' }));
  const ejemplos = [{ n: 'Laboratorio estándar', txt: 'Un laboratorio Hermético estándar: una sala de unos cincuenta metros cuadrados, Tamaño 0 y Perfeccionamiento 0, sin Virtudes ni Defectos.', lab: { tam: 0, perf: 0, vd: [] }, car: {}, esp: {} }].concat(D.ejemplos);
  body.push(h('ul', { class: 'lab-ch' }, ejemplos.map(e => {
    const base = desdeEjemplo(e, D, pj);
    return h('li', null, [h('div', null, [h('b', { text: e.n }), h('div', { class: 'fh', text: resumen(base.calc) }), e.txt ? h('div', { class: 'lab-ej-t', text: e.txt.length > 260 ? e.txt.slice(0, 257).replace(/\s\S*$/, '') + '…' : e.txt }) : null]),
      h('button', { type: 'button', class: 'btn ghost', onclick: async () => { if (await guardar(null, Object.assign({}, base, { dueno: pjId }), pjId, 'Laboratorio de ' + (pj.nombre || 'el magus'))) close(); } }, 'Elegir')]);
  })));
  if (canWrite()) body.push(h('ul', { class: 'lab-ch' }, coronaFila(pjId, () => close())));
  const close = openModal('Elegir un laboratorio', body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* un laboratorio de ejemplo como laboratorio de la saga: el cálculo, con los ajustes que hagan falta para que quede como en el libro
   (las Especializaciones que el libro descarta, fuera) */
function desdeEjemplo(e, D, pj) {
  const lab = JSON.parse(JSON.stringify(Object.assign({ vd: [], ajuste: {}, espAjuste: {}, descartes: [] }, e.lab || {})));
  lab.n = /^(La |El |Laboratorio)/.test(e.n) ? e.n : 'Laboratorio como el de ' + e.n;
  if (e.n !== 'Laboratorio estándar') lab.ejemplo = e.n;
  lab.rasgos = e.rasgos || '';
  lab.desc = e.txt || '';
  let c = labCalc(lab, D);
  // «Sin Decorar» quita 1 a la Especialización más alta: se fija ahora, para que los ajustes de abajo no la cambien de sitio
  lab.vd.forEach(x => { if (x.n === 'Sin Decorar' && !(x.sel || [])[0]) { const k = Object.keys(c.todas).filter(t => c.todas[t] >= 2).sort((a, b) => c.todas[b] - c.todas[a])[0]; if (k) x.sel = [k]; } });
  c = labCalc(lab, D);
  if (e.esp && Object.keys(e.esp).length) {
    lab.descartes = Object.keys(c.todas).filter(k => c.todas[k] > 0 && !(k in e.esp));
    c = labCalc(lab, D);
    Object.keys(e.esp).forEach(k => { const dif = e.esp[k] - (c.esp[k] || 0); if (dif) lab.espAjuste[k] = (lab.espAjuste[k] || 0) + dif; });
  }
  D.car.forEach(k => { if (k in (e.car || {}) && k !== 'Tamaño' && k !== 'Perfeccionamiento') { const dif = e.car[k] - c.car[k]; if (dif) lab.ajuste[k] = (numv(lab.ajuste[k]) || 0) + dif; } });
  c = labCalc(lab, D);
  lab.calc = { car: c.car, esp: c.esp, puntos: c.puntos };
  return lab;
}

export { conTextoVd, espDe, sinActs, SOLAS, guardar as guardarLab, desdeEjemplo, efectivo, efectoTxt, labCalc, labData, modsTxt, openLabChooser, openLabEditor, opciones, pjLab, planoSrc, PTS, tipoTxt };
