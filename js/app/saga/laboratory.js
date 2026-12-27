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
import { canWrite, labDe, numv, sgn } from './rules.js';
import { openGenerarLab } from './generadores.js';
import { openObjeto } from '../objetos.js';
import { openLabAsist } from './labasist.js';
import { sanctumSec } from './sanctum.js';
import { LAB_COMUNES, LAB_DISPOSICION, LAB_EJ_OBJ, LAB_ESTANDAR, LAB_HECHIZOS, LAB_INTRO, LAB_OBJETOS, LAB_PRINCIPIOS, LAB_VIDA } from './laboratoriolibro.js';
import { anotaInformidad } from './informidad.js';
import { ampliable, campoImg, conFoto, guardaFoto, guardaImagen, miniatura } from './imagenes.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { camarasDe, esquemaLab, FORMAS_SALA, TIPOS_CAMARA } from './labplano.js';
import { conHechizos, conIconos, deArmeria, dibujo, dibujoVd, eligeCamara, eligeTam, hechizosDe, openLabArmeria, openLabElementos, openLabHechizos, openLabVd, openLabVdObj } from './labmenus.js';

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
    let si = 0;
    (d.esp || []).forEach(g => {
      if (!g.libre && g.de && g.de.length === 1) { suma(g.de[0], g.v); return; }
      const n = g.libre ? g.v : 1, v = g.libre ? 1 : g.v;
      for (let k = 0; k < n; k++) { const s = (x.sel || [])[si++]; if (s) suma(s, v); else if (!sinElegir.includes(d.n)) sinElegir.push(d.n); }
    });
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

/* el esquema de la planta, con lo que el laboratorio tiene (labplano.js); sin laboratorio, el estándar */
function esquemaSec(content, lab, D, pj) {
  if (!D) return;
  const e = esquemaLab();
  e.update({ lab: lab, D: D, sc: pj && pj.sanctum });
  content.append(h('h3', { text: lab ? 'Esquema del laboratorio' : 'Esquema de un laboratorio estándar' }), e.el);
}

/* ---------- la pestaña «Laboratorio» de la ficha */
function pjLab(content, id, pj) {
  const D = labData(), lab = labDe(id), mio = canWrite();
  // the enchanted-item generator, with this magus's Lab Totals (objetos.js)
  const disenar = conIcono(h('button', { type: 'button', class: 'btn ghost', onclick: () => openObjeto({ pjId: id }) }, 'Diseñar un objeto mágico'), 'anillo'), asist = h('button', { type: 'button', class: 'btn ghost', onclick: () => openLabAsist(id) }, 'Asistentes de laboratorio');
  const imprimir = h('button', { type: 'button', class: 'btn ghost', title: 'Las dos hojas de Laboratorio de «Alianzas», rellenas con su laboratorio y su sanctum, en una pestaña nueva', onclick: () => import('./hojasimp.js').then(m => m.imprimirLab(id)) }, 'Imprimir la hoja de laboratorio');
  if (mio) content.appendChild(h('div', { class: 'actions lab-acts' }, [
    h('button', { type: 'button', class: 'btn', onclick: () => openLabEditor(null, id) }, 'Crear un laboratorio'),
    h('button', { type: 'button', class: 'btn', onclick: () => openLabChooser(id) }, 'Elegir un laboratorio'),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => openGenerarLab(id) }, 'Generar un laboratorio'), disenar, asist, imprimir]));
  else content.appendChild(h('div', { class: 'actions lab-acts' }, [disenar, asist, imprimir]));
  if (!lab) {
    content.appendChild(h('p', { class: 'note', text: (pj.nombre || 'Este magus') + ' no tiene laboratorio asignado: sus Totales de Laboratorio son los de uno estándar (todo a 0). ' +
      (mio ? 'Crea uno a su medida o elige uno de la alianza o de los ejemplos del libro.' : '') }));
    content.appendChild(h('p', { class: 'fh', text: 'Las reglas son las de Alianzas, sección 9 (Laboratorio).' }));
    esquemaSec(content, null, D, pj);
    sanctumSec(content, id, pj);
    content.appendChild(labTextos(id));
    return;
  }
  const c = lab.calc || {}, car = c.car || {}, esp = c.esp || {};
  content.appendChild(h('h2', { class: 'lab-n', text: lab.n || 'Laboratorio' }));
  { const f = ampliable(miniatura(lab.img || null, 'laboratorio', 'img-l', 'Imagen del laboratorio'), lab.n || 'Laboratorio');
    content.appendChild(h('div', { class: 'lab-foto' }, mio ? conFoto(f, lab.n || 'el laboratorio', lab.img, 'laboratorio', guardaFoto('laboratorios', 'lab', lab._id)) : f)); }
  if (lab.ejemplo) content.appendChild(h('p', { class: 'fh', text: 'Copiado del laboratorio de ejemplo «' + lab.ejemplo + '» de Alianzas.' }));
  content.appendChild(conIconos(R.stats({ items: (D ? D.car : Object.keys(car)).map(k => ({ l: k, v: k === 'Tamaño' && c.puntos && c.puntos.ocupado !== numv(lab.tam) ? fmt(numv(car[k])) + ' (' + fmt(c.puntos.ocupado) + ')' : fmt(numv(car[k])) })) })));
  if (c.puntos) content.appendChild(h('p', { class: 'fh', text: 'Virtudes ' + c.puntos.virtudes + ' − Defectos ' + c.puntos.defectos + ' = ' + c.puntos.neto + ' puntos, de ' + c.puntos.limite + ' que caben (Tamaño + Perfeccionamiento). Entre paréntesis, el Tamaño ocupado.' }));
  esquemaSec(content, lab, D, pj);
  // lo que hace en sus totales
  const efectos = [];
  if (numv(car['Calidad General'])) efectos.push('Calidad General ' + fmt(numv(car['Calidad General'])) + ' a todos sus Totales de Laboratorio (no al enseñar ni al escribir).');
  const ks = Object.keys(esp);
  if (ks.length) efectos.push('Especializaciones: ' + espTxt(esp) + '. Las de un Arte se suman a los Totales de Laboratorio con ese Arte (no a los de avance); las de una actividad, cuando se hace esa actividad.');
  if (numv(car['Seguridad'])) efectos.push(numv(car['Seguridad']) > 0 ? 'Seguridad ' + fmt(numv(car['Seguridad'])) + ': ' + numv(car['Seguridad']) + ' dado(s) de pifia menos en el laboratorio.' : 'Seguridad ' + fmt(numv(car['Seguridad'])) + ': laboratorio inseguro; cada estación, un dado simple ≤ ' + Math.abs(numv(car['Seguridad'])) + ' puede ser un accidente, y tira ' + Math.abs(numv(car['Seguridad'])) + ' dado(s) de pifia más.');
  if (numv(car['Salubridad'])) efectos.push('Salubridad ' + fmt(numv(car['Salubridad'])) + ' a las tiradas de recuperación de heridas, y ' + fmt(Math.floor(numv(car['Salubridad']) / 2)) + ' a las Condiciones de Vida si pasa allí medio año.');
  if (numv(car['Informidad']) > 0) efectos.push('Informidad ' + fmt(numv(car['Informidad'])) + ': cada estación, un dado simple ≤ ' + numv(car['Informidad']) + ' tuerce lo que salga de su trabajo (efecto secundario o modificado).');
  if (numv(car['Estética'])) efectos.push('Estética ' + fmt(numv(car['Estética'])) + ': ' + Math.abs(numv(car['Estética'])) * 5 + ' puntos de experiencia en una Reputación apropiada.');
  if (numv(car['Mantenimiento'])) efectos.push('Mantenimiento ' + fmt(numv(car['Mantenimiento'])) + ': su coste de construcción y anual cambia (Alianzas, sección 5: Riqueza y Pobreza).');
  if (efectos.length) { content.appendChild(h('h3', { text: 'Lo que hace en su trabajo' })); content.appendChild(h('ul', { class: 'lab-ef-l' }, efectos.map(t => h('li', { text: t })))); }
  // virtudes y defectos
  content.appendChild(h('h3', { text: 'Virtudes y defectos' }));
  if ((lab.vd || []).length) {
    content.appendChild(h('ul', { class: 'lab-vd-l' }, lab.vd.map(x => {
      const d = D && D.vd.find(v => v.n === x.n) && efectivo(D.vd.find(v => v.n === x.n), x, D);
      const o = x.por && (lab.obj || []).find(z => z.id === x.por);
      const extra = [o ? 'Por ' + (o.n || 'un objeto') + ', sin ocupar sitio' : '', COMO[x.n] ? 'Como ' + comoDe(x) + ', sin Mantenimiento' : '', x.dist ? 'Distintivo: ' + x.dist : '', (x.sel || []).filter(Boolean).length ? 'Especialización: ' + x.sel.filter(Boolean).join(', ') : '', x.nota || ''].filter(Boolean).join(' · ');
      return h('li', { class: d && d.clase === 'Defecto' ? 'def' : null }, [dibujoVd(x.n), h('b', { text: x.n }), d ? h('span', { class: 'vtag', text: tipoTxt(d) }) : null, d ? h('span', { class: 'lab-ef', text: efectoTxt(d) }) : null, extra ? h('span', { class: 'fh', text: extra }) : null]);
    })));
  } else content.appendChild(h('p', { class: 'note', text: 'Ninguno: un laboratorio estándar.' }));
  // objetos mágicos y hechizos
  const objs = (lab.obj || []).filter(o => o && o.n);
  if (objs.length) {
    const TIPO = { objeto: 'Objeto mágico', ritual: 'Hechizo Ritual', hechizo: 'Hechizo no Ritual' };
    content.appendChild(h('h3', { text: 'Objetos mágicos y hechizos' }));
    content.appendChild(h('ul', { class: 'lab-vd-l' }, objs.map(o => h('li', null, [h('b', { text: o.n }), h('span', { class: 'vtag', text: TIPO[o.tipo] || TIPO.objeto }),
      h('span', { class: 'lab-ef', text: [o.vd ? 'Da ' + o.vd : '', modsTxt(o.car), modsTxt(o.esp), o.tipo === 'hechizo' ? (o.pena === 'Seguridad' ? '−1 Seguridad' : '+1 Informidad') + ' por lanzarlo a menudo' : ''].filter(Boolean).join('; ') }),
      [o.artes, o.nota].filter(Boolean).length ? h('span', { class: 'fh', text: [o.artes, o.nota].filter(Boolean).join(' · ') }) : null]))));
  }
  // lo que no sale de la lista (lo que una ficha tenga distinto del libro)
  const ajustes = [lab.ajuste, lab.espAjuste].map(o => Object.keys(o || {}).filter(k => numv(o[k])).map(k => k + ' ' + fmt(numv(o[k])))).flat();
  if (ajustes.length) content.appendChild(h('p', { class: 'fh', text: 'Ajustes que no salen de la lista: ' + ajustes.join(', ') + '.' }));
  if (lab.rasgos) { content.appendChild(h('h3', { text: 'Rasgos de personalidad' })); content.appendChild(h('p', { text: lab.rasgos })); }
  if (lab.foco) { content.appendChild(h('h3', { text: 'Distintivos y foco' })); content.appendChild(h('p', { text: lab.foco })); }
  if (lab.desc) { content.appendChild(h('h3', { text: 'Descripción' })); String(lab.desc).split(/\n{2,}/).forEach(p => content.appendChild(h('p', { text: p }))); }
  { const src = planoSrc(lab); if (src) { const img = h('img', { src: src, alt: 'Plano de ' + (lab.n || 'el laboratorio'), loading: 'lazy' }); zoomImg(img, src); content.appendChild(h('h3', { text: 'Plano del laboratorio' })); content.appendChild(h('figure', { class: 'cro-img' }, img)); } }
  if (mio) content.appendChild(h('div', { class: 'actions' }, [
    h('button', { type: 'button', class: 'btn ghost', onclick: () => openLabEditor(lab._id, id) }, 'Editar el laboratorio'),
    confirmButton('Dejar el laboratorio', 'Pulsa otra vez: quedará libre en la alianza', () => asignar(lab._id, '', 'Laboratorio libre'))]));
  sanctumSec(content, id, pj);
  content.appendChild(labTextos(id));
}
/* the book's chapter on the standard laboratory, its layout, its principles and the life in it, and the magic items and
   spells for it («Alianzas», págs. 143–146 y 164–165). id: the magus, who may take La Corona de Hermes from here */
function labTextos(id) {
  const p = t => t.length < 40 && !/[.:]$/.test(t) ? h('p', {}, h('b', { text: t })) : h('p', { class: 'fh', text: t });
  const sec = (t, ps) => h('details', {}, [h('summary', { text: t })].concat(ps.map(p)));
  const corona = e => {
    const b = h('button', { type: 'button', class: 'btn ghost' }, 'Anotar 1 punto de Informidad');
    b.addEventListener('click', async () => { b.disabled = true; if (!(await anotaInformidad(id, 1, 'La Corona de Hermes'))) b.disabled = false; });
    return h('div', { class: 'lab-add' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => openLabEditor(null, id, { n: 'Laboratorio imaginario (La Corona de Hermes)', vd: [{ n: 'Construcción Mental', nota: 'La Corona de Hermes' }], desc: e.txt }) }, 'Crear el laboratorio imaginario (pasa a ser el suyo; el de ahora queda libre)'), b]);
  };
  const ejemplos = h('details', {}, [h('summary', { text: 'Objetos mágicos de ejemplo (págs. 164–165)' })].concat(LAB_EJ_OBJ.map(e => h('div', { class: 'lab-ej-obj' }, [h('p', { class: 'fh' }, [h('b', { text: e.n + '. ' }), document.createTextNode(e.txt)]), h('p', { class: 'fh', text: e.dis }),
    /Corona de Hermes/.test(e.n) && canWrite() ? corona(e) : null]))));
  return h('div', { class: 'lab-libro' }, [h('h3', { text: 'El laboratorio en «Alianzas»' }),
    sec('Introducción y el laboratorio Hermético estándar (págs. 143–144)', LAB_INTRO.concat(LAB_ESTANDAR)), sec('Disposición espacial (pág. 144)', LAB_DISPOSICION),
    sec('Los principios del trabajo de laboratorio (págs. 144–145)', LAB_PRINCIPIOS), sec('La vida en el laboratorio (pág. 146)', LAB_VIDA),
    sec('Objetos mágicos y hechizos para el laboratorio (págs. 164–165)', ['Objetos mágicos'].concat(LAB_OBJETOS, ['Objetos comunes'], LAB_COMUNES, ['Hechizos'], LAB_HECHIZOS)), ejemplos]);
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
  const pj = S.pj[pjId] || {};
  const d = JSON.parse(JSON.stringify(Object.assign({ n: '', tam: 0, perf: 0, vd: [], obj: [], ajuste: {}, espAjuste: {}, descartes: [], rasgos: '', foco: '', desc: '' }, base || ex || {})));
  if (!d.n) d.n = pjId ? 'Laboratorio de ' + (pj.nombre || 'magus') : 'Laboratorio de la alianza';
  if (!Array.isArray(d.vd)) d.vd = [];
  if (!Array.isArray(d.obj)) d.obj = [];
  if (!Array.isArray(d.extras)) d.extras = [];
  const plano = { file: null, quitar: false };
  const objLista = h('div', { class: 'lab-objs' });
  const lista = h('div', { class: 'lab-vds' }), res = h('div', { class: 'lab-res' });
  const draw = () => { drawList(); drawObjs(); drawHab(); drawExtras(); drawRes(); };
  function drawList() {
    lista.innerHTML = '';
    if (!d.vd.length) { lista.appendChild(h('p', { class: 'note', text: 'Ninguna: un laboratorio estándar.' })); return; }
    d.vd.forEach((x, i) => {
      const dd = D.vd.find(v => v.n === x.n);
      if (!dd) { lista.appendChild(h('div', { class: 'lab-vd' }, [h('b', { text: x.n }), h('span', { class: 'fh', text: 'No está en la lista del libro.' })])); return; }
      const ctl = [];
      if (/^Distintivo/.test(dd.n)) ctl.push(field('Distintivo', sel([['', '— cuál —']].concat(D.distintivos.map(z => [z.n, z.n + ' (' + z.de.join(', ') + ')'])), x.dist || '', v => { x.dist = v; x.sel = []; draw(); })));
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
      if (dd.n === 'Restricción') ctl.push(field('Penalización', sel([['', '−1 Calidad General'], ['1', '+2 Mantenimiento']], x.alt ? '1' : '', v => { x.alt = !!v; drawRes(); })));
      if (dd.n === 'Vacío') ctl.push(field('A elegir', sel([['Mantenimiento', '+1 Mantenimiento'], ['Salubridad', '−1 Salubridad']], x.alt || 'Mantenimiento', v => { x.alt = v; drawRes(); })));
      if (dd.n === 'Estudio') ctl.push(field('Estética', sel([['1', '+1'], ['2', '+2'], ['3', '+3']], String(x.val || 1), v => { x.val = Number(v); drawRes(); })));
      if (dd.n === 'Sin Decorar') ctl.push(field('Pierde 1 punto', sel([['', '— la más alta —']].concat(D.actividades.concat(artesDe(D))), (x.sel || [])[0] || '', v => { x.sel = [v]; drawRes(); })));
      ctl.push(field('Nota', inp(x.nota || '', v => { x.nota = v; }, { placeholder: 'Detalle: de qué es, dónde…' })));
      lista.appendChild(h('div', { class: 'lab-vd' }, [
        h('div', { class: 'lab-vd-h' }, [dibujoVd(dd.n), h('b', { text: dd.n }), h('span', { class: 'vtag', text: tipoTxt(dd) }), h('span', { class: 'lab-ef', text: efectoTxt(dd) }),
          x.por ? h('span', { class: 'vtag', text: 'por ' + ((d.obj.find(o => o.id === x.por) || {}).n || 'un objeto') + ', sin ocupar sitio' })
            : h('button', { type: 'button', class: 'lnk', onclick: () => { d.vd.splice(i, 1); draw(); } }, 'Quitar')]),
        h('div', { class: 'lab-vd-c' }, ctl)]));
    });
  }
  const CARS = D.car.filter(k => k !== 'Tamaño' && k !== 'Perfeccionamiento'), ESPS = D.actividades.concat(artesDe(D));
  const TIPOS = [['objeto', 'Objeto mágico o encantamiento'], ['ritual', 'Hechizo Ritual (efecto permanente)'], ['hechizo', 'Hechizo no Ritual, lanzado con regularidad']];
  function drawObjs() {
    objLista.innerHTML = '';
    if (!d.obj.length) { objLista.appendChild(h('p', { class: 'note', text: 'Ninguno.' })); return; }
    d.obj.forEach(o => {
      const gasto = h('span', { class: 'fh' });
      const pinta = () => { const c = objCoste(o), n = Math.round(numv(o.nivel)); gasto.textContent = o.vd ? 'Da la Virtud o Defecto: no gasta niveles.' : c ? 'Los bonos usan ' + c + (n ? ' de ' + n : '') + ' niveles.' : ''; };
      pinta();
      // what it gives: chosen in the big window, with its picture
      const da = o.vd && D.vd.find(v => v.n === o.vd);
      const elige = v => { d.vd = d.vd.filter(x => x.por !== o.id); o.vd = v; if (v) d.vd.push({ n: v, por: o.id }); };
      const otorga = h('div', { class: 'fld lab-da' }, [h('span', { class: 'fl', text: 'Virtud o Defecto que otorga' }), h('div', { class: 'lab-da-f' }, [
        h('button', { type: 'button', class: 'lab-da-b' + (o.vd ? '' : ' vacio'), onclick: () => openLabVdObj(o, d, D, elige, draw) }, da ? [dibujoVd(da.n), h('span', { class: 'lab-da-t' }, [h('b', { text: da.n }), h('span', { class: 'vtag', text: tipoTxt(da) }), h('span', { class: 'lab-ef', text: efectoTxt(da) })])] : [h('span', { text: o.vd || 'Elegir virtud o defecto' })]),
        o.vd ? h('button', { type: 'button', class: 'lnk', onclick: () => { elige(''); draw(); } }, 'Quitarla') : null])]);
      const ctl = [
        field('Nombre', inp(o.n || '', v => { o.n = v; }, { placeholder: 'El Facistol de Hespera' })),
        field('Qué es', sel(TIPOS, o.tipo || 'objeto', v => { o.tipo = v; draw(); })),
        field('Nivel del efecto', inp(o.nivel == null ? '' : o.nivel, v => { o.nivel = v; pinta(); drawRes(); }, { type: 'number', step: '5', inputmode: 'numeric' })),
        field('Diseño (Artes)', inp(o.artes || '', v => { o.artes = v; drawRes(); }, { placeholder: 'ReHe 15 (Base 10, +1 Concentración)' })),
        otorga,
        field('Características', inp(modsTxt(o.car), v => { o.car = leeMods(v, CARS); pinta(); drawRes(); }, { placeholder: 'Calidad General +1, Seguridad +1' })),
        field('Especializaciones', inp(modsTxt(o.esp), v => { o.esp = leeMods(v, ESPS); pinta(); drawRes(); }, { placeholder: 'Herbam +2, Experimentación +1' }))];
      if (o.tipo === 'hechizo') ctl.push(field('Lo que cuesta lanzarlo a menudo', sel([['Informidad', '+1 Informidad'], ['Seguridad', '−1 Seguridad']], o.pena || 'Informidad', v => { o.pena = v; drawRes(); })));
      ctl.push(field('Nota', inp(o.nota || '', v => { o.nota = v; }, { placeholder: 'Qué hace, dónde está…' })));
      objLista.appendChild(h('div', { class: 'lab-vd' }, [
        h('div', { class: 'lab-vd-h' }, [h('b', { text: o.n || 'Sin nombre' }), h('span', { class: 'vtag', text: (TIPOS.find(t => t[0] === (o.tipo || 'objeto')) || TIPOS[0])[1] }), gasto,
          h('button', { type: 'button', class: 'lnk', onclick: () => { quitaObj(o); draw(); } }, 'Quitar')]),
        h('div', { class: 'lab-vd-c' }, ctl)]));
    });
  }
  const meteObj = o => { d.obj.push(Object.assign({ id: 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), n: '', tipo: 'objeto', car: {}, esp: {} }, o)); };
  const nuevoObj = o => { meteObj(o); draw(); };
  const quitaObj = o => { d.vd = d.vd.filter(x => x.por !== o.id); d.obj = d.obj.filter(x => x !== o); };
  // the rooms: those the plan would draw by itself, until one is added, changed or taken away; then they are the laboratory's own
  const habs = h('div', { class: 'lab-habs' });
  const misHab = () => { if (!Array.isArray(d.camaras)) d.camaras = camarasDe(d, D, pj.sanctum); return d.camaras; };
  function drawHab() {
    const L = Array.isArray(d.camaras) ? d.camaras : camarasDe(d, D, pj.sanctum);
    habs.replaceChildren(...(L.length ? [h('div', { class: 'lab-hab lab-hab-h', 'aria-hidden': 'true' }, ['Qué es', 'Nombre', 'm²', 'Descripción', ''].map(t => h('span', { text: t })))] : [h('p', { class: 'note', text: 'Ninguna: solo la sala del laboratorio y su entrada.' })]).concat(L.map((x, i) => {
      const cambia = (k, v) => { misHab()[i][k] = v; drawRes(); }, de = 'Habitación ' + (i + 1) + ': ';
      const tipo = eligeCamara(x.t, de, v => {
          const antes = TIPOS_CAMARA.find(t => t[0] === x.t), t = TIPOS_CAMARA.find(q => q[0] === v), y = misHab()[i];
          // (a name or a size nobody has written goes with the kind)
          if (!y.n || (antes && y.n === antes[1])) y.n = v === 'otra' ? '' : t[1];
          if (antes && numv(y.sup) === antes[3]) y.sup = t[3];
          y.t = v; drawHab(); drawRes();
          habs.querySelectorAll('.lab-cam')[i].focus({ preventScroll: true });
      });
      return h('div', { class: 'lab-hab' }, [tipo.boton,
        inp(x.n, v => cambia('n', v), { 'aria-label': de + 'nombre', placeholder: 'Nombre' }),
        inp(x.sup, v => cambia('sup', v), { type: 'number', min: '1', max: '60', step: '1', inputmode: 'numeric', 'aria-label': de + 'metros cuadrados', placeholder: 'm²' }),
        inp(x.d, v => cambia('d', v), { 'aria-label': de + 'descripción', placeholder: 'Descripción' }),
        h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar ' + (x.n || 'la habitación'), onclick: () => { misHab().splice(i, 1); drawHab(); drawRes(); } }, '×'), tipo.panel]);
    })));
    deSerie.hidden = !Array.isArray(d.camaras);
  }
  const masHab = h('button', { type: 'button', class: 'btn ghost', onclick: () => {
    misHab().push({ n: '', t: 'otra', sup: 6, d: '' }); drawHab(); drawRes();
    const F = habs.querySelectorAll('.lab-hab .lab-cam'); if (F.length) F[F.length - 1].focus();
  } }, 'Añadir una habitación');
  const deSerie = h('button', { type: 'button', class: 'lnk', onclick: () => { delete d.camaras; drawHab(); drawRes(); masHab.focus(); } }, (pj.sanctum && (pj.sanctum.camaras || []).length) ? 'Volver a las de su sanctum' : 'Volver a las de siempre');
  // the other elements: furniture for the plan
  const extras = h('div', { class: 'lab-exs' });
  function drawExtras() {
    extras.replaceChildren(...(d.extras.length ? d.extras.map(x => h('div', { class: 'lab-ex' }, [dibujo(x.t), 
      inp(x.n, v => { x.n = v; drawRes(); }, { 'aria-label': 'Nombre', placeholder: 'Nombre' }),
      inp(x.q || 1, v => { x.q = v; drawRes(); }, { type: 'number', min: '1', max: '12', step: '1', inputmode: 'numeric', 'aria-label': 'Cuántos: ' + (x.n || 'elemento') }),
      inp(x.nota || '', v => { x.nota = v; drawRes(); }, { 'aria-label': 'Nota de ' + (x.n || 'elemento'), placeholder: 'Nota' }),
      h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar ' + (x.n || 'el elemento'), onclick: () => { d.extras = d.extras.filter(y => y !== x); drawExtras(); drawRes(); } }, '×')])) : [h('p', { class: 'note', text: 'Ninguno.' })]));
  }
  // the shape of the room: its outline in each button
  const formas = h('div', { class: 'lab-formas', role: 'group', 'aria-label': 'Forma del laboratorio' });
  const contorno = f => { let t = ''; for (let g = 0; g < 360; g += 3) t += (g ? 'L' : 'M') + (f(g) * Math.cos(g * Math.PI / 180)).toFixed(2) + ' ' + (f(g) * Math.sin(g * Math.PI / 180)).toFixed(2); return '<svg viewBox="-1.7 -1.15 3.4 2.3" aria-hidden="true"><path d="' + t + 'Z"/></svg>'; };
  const drawFormas = () => formas.replaceChildren(...[['', 'Automática', null]].concat(FORMAS_SALA).map(([k, n, f]) => h('button', { type: 'button', class: 'lab-forma', 'aria-pressed': String((d.forma || '') === k), title: k ? null : 'Circular, o la que digan sus Virtudes y Defectos',
    onclick: () => { if (k) d.forma = k; else delete d.forma; drawFormas(); drawRes(); formas.querySelector('[aria-pressed="true"]').focus(); } }, [h('span', { class: 'lab-forma-d', 'aria-hidden': 'true', html: f ? contorno(f) : '<svg viewBox="-1.7 -1.15 3.4 2.3"><path d="M1 0A1 1 0 11-1 0A1 1 0 111 0Z" stroke-dasharray=".22 .16"/></svg>' }), h('span', { text: n })])));
  drawFormas();
  const tamano = eligeTam(d.tam, n => { d.tam = n; drawHab(); drawRes(); });
  // the plan, drawn again a moment after the last change (d: what is in the editor)
  const esq = esquemaLab();
  let tEsq = 0;
  const pintaEsq = () => esq.update({ lab: d, D: D, sc: pj.sanctum });
  function drawRes() {
    clearTimeout(tEsq); tEsq = setTimeout(pintaEsq, tEsq ? 250 : 0);
    res.innerHTML = '';
    const c = labCalc(d, D);
    res.appendChild(conIconos(R.stats({ items: D.car.map(k => ({ l: k, v: fmt(c.car[k]) })) })));
    res.appendChild(h('p', { class: 'fh', text: 'Puntos: Virtudes ' + c.puntos.virtudes + ' − Defectos ' + c.puntos.defectos + ' = ' + c.puntos.neto + ' de ' + c.puntos.limite + ' (Tamaño + Perfeccionamiento). Tamaño ocupado ' + fmt(c.puntos.ocupado) + '.' }));
    res.appendChild(h('p', null, [h('b', { text: 'Especializaciones: ' }), document.createTextNode(Object.keys(c.esp).length ? espTxt(c.esp) : 'ninguna')]));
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
  const nIn = inp(d.n, v => { d.n = v; });
  const sub = t => h('h3', { class: 'lab-sub', text: t }), fila = L => h('div', { class: 'lab-add' }, L);
  const izq = h('div', { class: 'lab-ed-f' }, [
    field('Nombre del laboratorio', nIn, null, 'req'),
    sub('Forma y tamaño'), formas,
    h('div', { class: 'fld-row lab-tam-f' }, [
      h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Tamaño base' }), tamano.boton]),
      field('Perfeccionamiento', inp(d.perf, v => { d.perf = v; drawList(); drawRes(); }, { type: 'number', step: '1', inputmode: 'numeric' }))]), tamano.panel,
    sub('Virtudes y defectos'), lista, fila([h('button', { type: 'button', class: 'btn', onclick: () => openLabVd(d, D, draw) }, 'Elegir virtudes y defectos')]),
    sub('Objetos mágicos y hechizos'), objLista,
    fila([bArm, bHz, h('button', { type: 'button', class: 'btn ghost', onclick: () => nuevoObj({}) }, 'Escribir un objeto'), h('button', { type: 'button', class: 'btn ghost', onclick: () => nuevoObj({ tipo: 'hechizo' }) }, 'Escribir un hechizo')]),
    faltan ? h('p', { class: 'fh', text: faltan }) : null,
    sub('Habitaciones'), habs, fila([masHab, deSerie]),
    sub('Otros elementos'), extras, fila([h('button', { type: 'button', class: 'btn ghost', onclick: () => openLabElementos(d, draw) }, 'Añadir elementos')]),
    sub('Descripción'),
    field('Rasgos de personalidad', inp(d.rasgos, v => { d.rasgos = v; }, { placeholder: 'Extravagante +1…' })),
    field('Distintivos y foco', inp(d.foco, v => { d.foco = v; }, { placeholder: 'Un gran caldero de cobre en el centro…' })),
    field('Descripción', h('textarea', { rows: 4, oninput: ev => { d.desc = ev.target.value; } }, d.desc || '')), campoImg(d, 'laboratorio', 'Imagen del laboratorio'), planoField(d, plano), ajuste]);
  const body = [h('div', { class: 'lab-ed' }, [conIconos(izq), h('div', { class: 'lab-ed-r' }, [sub('Cómo queda'), res, esq.el])])];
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
  draw();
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

export { guardar as guardarLab, desdeEjemplo, efectivo, efectoTxt, labCalc, labData, modsTxt, openLabChooser, openLabEditor, opciones, pjLab, planoSrc, PTS, tipoTxt };
