/* Los generadores de la alianza: una biblioteca (libros) y un laboratorio.
   - Biblioteca: con unos Puntos de Construcción (por omisión, los de las filas «Biblioteca» escritas a mano en la ficha de la alianza)
     reparte summae y tractatus entre los Artes y las Habilidades: más los que el máster destaca y los que más faltan a los magos de
     la saga. Respeta los límites de nivel y calidad de «Alianzas» (libros.js, libroProblemas) y el coste de cada libro (libroPts).
     Los títulos y los autores son de la Europa medieval. Se ve la lista antes de guardar y se desmarca lo que no guste.
   - Laboratorio: para un magus (piensa en la actividad a la que se dedica y en sus Artes más altas) o genérico (para una actividad
     o un Arte que se elige): elige las Virtudes y Defectos del libro (data/laboratorio.json) que más le valen dentro del sitio que
     dan el Tamaño y el Perfeccionamiento, con sus Especializaciones, y abre el editor del laboratorio para repasarlo antes de
     guardarlo (laboratory.js, labCalc). Cómo valora cada cosa: más abajo, en «laboratorio». */
import { ARTS, ARTS_F, ARTS_T, ABBR, artOf, h } from '../base.js';
import { S } from './state.js';
import { dbWrite, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { artLvl, calc, canWrite, entriesOf, numv } from './rules.js';
import { libroPts, libroProblemas } from './libros.js';
import { efectivo, labCalc, labData, openLabEditor, opciones, PTS } from './laboratory.js';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = L => L[Math.floor(Math.random() * L.length)];
const esMago = p => /^(Magus|Maga)$/.test(p.tipo || '');
const magos = () => Object.keys(S.pj).filter(id => esMago(S.pj[id])).map(id => ({ id: id, pj: S.pj[id], c: calc(S.pj[id], entriesOf(id)) }));

/* ================================================================== biblioteca */
const HABILIDADES = ['Teoría Mágica', 'Filosofía', 'Artes Liberales', 'Medicina', 'Teología', 'Ley civil y canónica', 'Penetración', 'Concentración', 'Parma Mágica', 'Con. mágico', 'Derecho Hermético', 'Latín', 'Griego', 'Cirugía', 'Enseñanza', 'Liderazgo'];
const NIVEL_HAB = { 'Latín': 'Latin', 'Griego': 'Griego' };
const DE_TEMA = {
  Creo: 'la creación', Intellego: 'el entendimiento', Muto: 'la transformación', Perdo: 'la destrucción', Rego: 'el gobierno de las cosas',
  Animal: 'las bestias', Aquam: 'las aguas', Auram: 'los aires', Corpus: 'el cuerpo', Herbam: 'las plantas', Ignem: 'el fuego', Imaginem: 'las imágenes', Mentem: 'la mente', Terram: 'la tierra', Vim: 'la fuerza oculta'
};
const PREF = ['Summa de', 'Liber de', 'Speculum de', 'Compendio de', 'Lumen de', 'Doctrina de', 'Principios de', 'Instituciones de', 'Las cuestiones sobre', 'Observaciones sobre', 'Ars de', 'Fundamentos de'];
const PREF_T = ['Breve tratado sobre', 'Tractatus de', 'Opúsculo sobre', 'Notas sobre', 'Apuntes de', 'Glosas a', 'Epístola sobre', 'Disputación sobre'];
const NOMBRES = ['Alberto', 'Gerberto', 'Hildegarda', 'Isidoro', 'Adelardo', 'Roberto', 'Guillermo', 'Teodora', 'Gilberto', 'Bernardo', 'Alfredo', 'Hugo', 'Esteban', 'Pedro', 'Juan', 'Miguel', 'Rodrigo', 'Tomás', 'Eloísa', 'Ricardo', 'Anselmo', 'Odón', 'Matilde', 'Ramón', 'Domingo', 'Lorenzo', 'Walafrido', 'Beda', 'Notker', 'Berengario'];
const LUGARES = ['de Chartres', 'el Inglés', 'de Toledo', 'de Salerno', 'de Córdoba', 'el Anciano', 'de Bolonia', 'de Colonia', 'el Sabio', 'de Alejandría', 'de Praga', 'de Oxford', 'de Montpellier', 'de Reims', 'de Lieja', 'de Ravena', 'de Burgos', 'de Cluny', 'el Cartujo', 'de Sevilla'];
const ARABES = [['Ibn Yabir', 'de Basora'], ['Al-Razi', ''], ['Ibn Rushd', 'de Córdoba'], ['Abu Bakr', 'el Médico'], ['Al-Kindi', ''], ['Ibn Sina', ''], ['Al-Farabi', '']];
const HEBREOS = [['Rabí Abraham', 'ben Meir'], ['Rabí Yehudá', 'ha-Leví'], ['Rabí Moshé', 'de Gerona'], ['Rabí Isaac', 'el Ciego'], ['Rabí Salomón', 'de Troyes']];
const GRIEGOS = [['Teófilo', 'el Monje'], ['Demetrio', 'de Constantinopla'], ['Nicéforo', 'Blemides'], ['Miguel', 'Psellos'], ['Focio', 'el Patriarca']];

function nombreAutor() {
  const r = Math.random();
  if (r < .1) { const [a, b] = pick(ARABES); return { n: [a, b].filter(Boolean).join(' '), idioma: 'Árabe' }; }
  if (r < .17) { const [a, b] = pick(HEBREOS); return { n: a + ' ' + b, idioma: 'Hebreo' }; }
  if (r < .24) { const [a, b] = pick(GRIEGOS); return { n: a + ' ' + b, idioma: 'Griego' }; }
  return { n: pick(NOMBRES) + ' ' + pick(LUGARES), idioma: 'Latín' };
}
const temaTxt = t => DE_TEMA[t] || t.toLowerCase();

/* o: { puntos, tract (0–1), enfasis: Set, magos } → [libro] (puntos gastados ≤ puntos) */
function generaLibros(o) {
  const temas = ARTS.map(t => ({ t: t, arte: true })).concat(HABILIDADES.map(t => ({ t: t, arte: false })));
  const nivMago = (m, t) => { const a = artOf(t.t); return a ? artLvl(m.c.arts[a]) : (() => { const x = m.c.hab.find(y => y.n === t.t); return x ? Math.floor((Math.sqrt(1 + 8 * x.xp / 5) - 1) / 2) : 0; })(); };
  const peso = t => {
    let w = t.arte ? 1.4 : 0.6;
    if (o.enfasis.has(t.t)) w += 5;
    o.magos.forEach(m => { const l = nivMago(m, t); w += t.arte ? (l < 14 ? 0.35 : 0) : (l < 4 ? 0.3 : 0); });
    return w;
  };
  const pesos = temas.map(peso), suma = pesos.reduce((a, b) => a + b, 0);
  const eligeTema = () => { let r = Math.random() * suma; for (let i = 0; i < temas.length; i++) { r -= pesos[i]; if (r <= 0) return temas[i]; } return temas[0]; };
  const nivelTipico = t => { const L = o.magos.map(m => nivMago(m, t)); return L.length ? Math.round(L.reduce((a, b) => a + b, 0) / L.length) : (t.arte ? 6 : 2); };
  const libros = [], titulos = new Set(), autores = [];
  let resto = o.puntos, intentos = 0;
  while (resto >= 4 && intentos++ < 200) {
    const t = eligeTema();
    let l = null;
    if (Math.random() < o.tract || resto < 6) {
      const c = Math.min(resto, 11, rnd(5, 11));
      if (c < 2) continue;
      l = { tipo: 'Tractatus', tema: t.t, calidad: c };
    } else if (t.arte) {
      const hi = Math.min(20, resto - 2), lo = Math.min(hi, Math.max(3, nivelTipico(t) + rnd(1, 5)));
      if (hi < 2) continue;
      const n = Math.min(hi, rnd(lo, Math.min(20, lo + 5)));
      const maxQ = Math.min(22, 11 + (20 - n), resto - n);
      if (maxQ < 1) continue;
      l = { tipo: 'Summa', tema: t.t, nivel: n, calidad: Math.max(1, Math.min(maxQ, rnd(6, 12))) };
    } else {
      const hi = Math.min(8, Math.floor((resto - 1) / 3));
      if (hi < 1) continue;
      const n = rnd(1, Math.min(hi, Math.max(2, nivelTipico(t) + 2)));
      const maxQ = Math.min(22, 11 + 3 * (8 - n), resto - 3 * n);
      if (maxQ < 1) continue;
      l = { tipo: 'Summa', tema: t.t, nivel: n, calidad: Math.max(1, Math.min(maxQ, rnd(6, 12))) };
    }
    let au = autores.length && Math.random() < .2 ? pick(autores) : nombreAutor();
    if (!autores.includes(au)) autores.push(au);
    const tx = (NIVEL_HAB[t.t] ? t.t : null) || temaTxt(t.t);
    let n = (l.tipo === 'Tractatus' ? pick(PREF_T) : pick(PREF)) + ' ' + tx, k = 2;
    while (titulos.has(n)) n = (l.tipo === 'Tractatus' ? pick(PREF_T) : pick(PREF)) + ' ' + tx + (k++ > 6 ? ' (' + k + ')' : '');
    titulos.add(n);
    Object.assign(l, { n: n, autor: au.n, idioma: au.idioma, nota: 'Generado para la biblioteca.' });
    if (libroProblemas(l).length || libroPts(l) > resto) continue;
    libros.push(l);
    resto -= libroPts(l);
  }
  return libros.sort((a, b) => a.tema.localeCompare(b.tema, 'es') || String(a.n).localeCompare(String(b.n), 'es'));
}
/* the points of the sheet's hand-written Library rows */
function puntosBiblioteca() {
  const f = S.estado && S.estado.ficha, pc = (f && f.pc) || [];
  return Math.round(pc.filter(r => r && r[0] === 'Biblioteca' && !r[3]).reduce((s, r) => s + (numv(r[2]) || 0), 0));
}

function openGenerarLibros() {
  if (!canWrite()) { toast('Solo quien puede cambiar la saga genera libros.'); return; }
  const M = magos();
  const st = { puntos: puntosBiblioteca() || 60, tract: 0.35, enfasis: new Set(), lista: [], on: new Set() };
  const total = () => st.lista.reduce((s, l, i) => s + (st.on.has(i) ? libroPts(l) : 0), 0);
  const res = h('div', { class: 'gb-res' }), info = h('p', { class: 'fh', 'aria-live': 'polite' });
  const gen = h('button', { type: 'button', class: 'btn' }, 'Generar');
  const guarda = h('button', { type: 'button', class: 'btn', disabled: true }, 'Guardar los marcados');
  const chips = h('div', { class: 'gn-gr', role: 'group', 'aria-label': 'Temas que se destacan' });
  ARTS.concat(['Teoría Mágica', 'Filosofía', 'Medicina', 'Latín', 'Penetración']).forEach(t => {
    const b = h('button', { type: 'button', class: 'etq', 'aria-pressed': 'false', text: t });
    b.addEventListener('click', () => { if (st.enfasis.has(t)) st.enfasis.delete(t); else st.enfasis.add(t); b.classList.toggle('on', st.enfasis.has(t)); b.setAttribute('aria-pressed', String(st.enfasis.has(t))); });
    chips.appendChild(b);
  });
  const draw = () => {
    res.replaceChildren();
    if (!st.lista.length) { info.textContent = ''; guarda.disabled = true; return; }
    const tb = h('tbody');
    st.lista.forEach((l, i) => {
      const cb = h('input', { type: 'checkbox', checked: st.on.has(i) ? true : null, 'aria-label': 'Guardar ' + l.n });
      cb.addEventListener('change', () => { if (cb.checked) st.on.add(i); else st.on.delete(i); draw(); });
      tb.appendChild(h('tr', null, [h('td', null, cb), h('td', null, [h('b', { text: l.n }), h('div', { class: 'fh', text: l.autor + ' · ' + l.idioma })]), h('td', { text: l.tipo }), h('td', { text: l.tema }),
        h('td', { class: 'num', text: l.tipo === 'Tractatus' ? '—' : String(l.nivel) }), h('td', { class: 'num', text: String(l.calidad) }), h('td', { class: 'num', text: String(libroPts(l)) })]));
    });
    res.appendChild(h('div', { class: 'tw' }, h('table', { class: 'mini' }, [h('thead', null, h('tr', null, ['', 'Libro', 'Tipo', 'Tema', 'Nivel', 'Calidad', 'Puntos'].map(t => h('th', { scope: 'col', text: t })))), tb])));
    info.textContent = st.on.size + ' libros marcados · ' + total() + ' de ' + st.puntos + ' Puntos de Construcción.';
    guarda.disabled = !st.on.size;
  };
  gen.addEventListener('click', () => {
    st.lista = generaLibros({ puntos: st.puntos, tract: st.tract, enfasis: st.enfasis, magos: M });
    st.on = new Set(st.lista.map((_, i) => i));
    gen.textContent = 'Generar otra vez';
    draw();
  });
  guarda.addEventListener('click', async () => {
    const L = st.lista.filter((_, i) => st.on.has(i));
    const batch = S.db && S.db.batch();
    if (!batch) { toast('La saga en curso no está disponible en esta vista.'); return; }
    const docs = L.map(l => { const id = 'lib' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); return [id, stamp(Object.assign({}, l), true)]; });
    docs.forEach(([id, d]) => batch.set('libros/' + id, d));
    guarda.disabled = true;
    const ok = await dbWrite(() => batch.commit(), docs.length + ' libros guardados en la biblioteca');
    if (ok) { docs.forEach(([id, d]) => localPut('li', id, d)); close(); } else guarda.disabled = false;
  });
  const body = [h('p', { class: 'fh', text: 'Reparte los puntos entre summae y tractatus con los límites de «Alianzas»: favorece los temas que destacas y los que más faltan a los ' + M.length + (M.length === 1 ? ' mago' : ' magos') + ' de la saga. Los libros que ya hay no cuentan aquí.' }),
    h('div', { class: 'fld-row' }, [field('Puntos de Construcción', inp(st.puntos, v => { st.puntos = Math.max(2, Math.round(numv(v)) || 2); }, { type: 'number', min: '2', inputmode: 'numeric' }), puntosBiblioteca() ? 'Por omisión, las filas «Biblioteca» escritas a mano de la ficha.' : 'Se pone 60; cámbialo.'),
      field('Tractatus', sel([['0.2', 'Pocos'], ['0.35', 'Equilibrado'], ['0.55', 'Muchos']], '0.35', v => { st.tract = Number(v); }))]),
    h('p', { class: 'fl', text: 'Temas que destacas (opcional)' }), chips, gen, info, res];
  const close = openModal('Generar libros', body, [guarda, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* ================================================================== laboratorio
   Cómo decide, pensando en quien lo va a usar (Alianzas, «Laboratorios»):
   - Cada Virtud y Defecto vale por lo que cambia (VALOR_CAR): la Calidad General suma en todos los Totales de Laboratorio; una
     Especialización, solo en los de su Arte o actividad, y vale según lo que la use (el peso de su foco: la actividad a la que se
     dedica el magus y sus Técnicas y Formas más altas, o lo que se elige); la Salubridad cuenta al envejecer (en un magus, la mitad
     va a sus Condiciones de Vida) y la Seguridad al experimentar; la Informidad es mala y el Mantenimiento lo paga la alianza.
   - Cada candidata se prueba en el laboratorio con el cálculo de verdad (labCalc): cuenta cuánto lo mejora de hecho (una
     Especialización por encima del límite no cuenta). El Mantenimiento que paga la alianza tiene un tope según la dotación
     (modesto 1, medio 3, rico 5), porque en Finanzas cada punto cuesta más que el anterior.
   - Defectos: los que menos daño le hacen (o los que, además, le dan una Especialización que le sirve); los gratuitos, solo si le
     suman. Virtudes de pago: la que más lo mejora por punto, una y otra vez mientras quepa. Gratuitas: hasta tres, las que más suman.
   - Especializaciones y variantes (Distintivo, Calefacción e Iluminación Mágica, Restricción, Vacío): las que más le sirven. Entre
     iguales decide el azar, así que dos laboratorios generados no tienen por qué ser iguales. */
const ACTIVIDADES = ['Hechizos', 'Objetos', 'Textos', 'Extracción de vis', 'Enseñanza', 'Experimentación', 'Familiar', 'Rituales de longevidad'];
// the ones that are only «whatever adjustment is appropriate»: they have no figures of their own to choose; and the ones whose worth
// is a real being's (the Intelligence and Magic Theory of a helper or of the familiar): added by hand in the editor, with its figures
const LIBRES = ['Encantamiento', 'Objeto Mágico', 'Lugar de Leyenda', 'Maldito', 'Ayudante', 'Familiar'];
const NOMBRES_LAB = ['El sótano', 'La torre', 'El claustro', 'La cripta', 'El taller del ala norte', 'La buhardilla', 'El invernadero', 'La bodega'];
// mantMax: the Upkeep the covenant pays for it, at most (in Finanzas each point costs more than the last: 10 a year at 0, 60 at 3, 150 at 5)
const DOTACION = { modesto: { tam: 0, perf: 0, defectos: 1, mantMax: 1 }, medio: { tam: 1, perf: 1, defectos: 0, mantMax: 3 }, rico: { tam: 2, perf: 2, defectos: 0, mantMax: 5 } };
const VALOR_CAR = { 'Calidad General': 3, 'Salubridad': 1, 'Seguridad': 0.8, 'Estética': 0.3, 'Mantenimiento': -0.6, 'Informidad': -3 };

/* o: { tam, perf, defectos, foco: [[Arte o actividad, peso]] (o solo los nombres, peso 2), nombre, para } → un laboratorio
   (como los que guarda laboratory.js) */
function generaLab(D, o) {
  const peso = new Map();
  (o.foco || []).forEach(f => { const [e, w] = Array.isArray(f) ? f : [f, 2]; if (e) peso.set(e, Math.max(peso.get(e) || 0, w)); });
  // with nothing in mind, a Specialization is worth a little in anything (someone will use it)
  const BASE = peso.size ? 0 : 0.6;
  const pesoDe = e => peso.get(e) || BASE;
  const lab = { n: o.nombre, tam: o.tam, perf: o.perf, vd: [], ajuste: {}, espAjuste: {}, descartes: [], rasgos: '', foco: '', desc: '' };
  const todas = D.actividades.concat(D.tecnicas, D.formas);
  const jit = () => Math.random() * 0.25;   // only breaks ties
  const expande = L => [].concat(...L.map(e => e === 'Técnica' ? D.tecnicas : [e]));
  const mejor = L => { const max = Math.max(...L.map(pesoDe)); const top = L.filter(e => pesoDe(e) === max); return pick(top.length ? top : L); };
  // a Distinctive feature: the one whose Specializations it will use most
  const sumaTop = (L, n) => L.map(pesoDe).sort((a, b) => b - a).slice(0, n).reduce((s, w) => s + w, 0);
  const mejorDist = n => D.distintivos.map(z => [z, sumaTop([...new Set(expande(z.de))], n) + jit()]).sort((a, b) => b[1] - a[1])[0][0];
  // what a Virtue or Flaw is worth here (with its variant, if it has one): its characteristics and its Specializations on their best choice
  function valor(v, x) {
    const ef = efectivo(v, x || { n: v.n }, D);
    let s = Object.entries(ef.mods || {}).reduce((t, [k, n]) => t + (VALOR_CAR[k] || 0) * numv(n), 0);
    if (v.n === 'Restricción' && x) s = x.alt ? 2 * VALOR_CAR['Mantenimiento'] : -VALOR_CAR['Calidad General'];
    if (v.n === 'Vacío' && x) s += x.alt === 'Salubridad' ? -VALOR_CAR['Salubridad'] : VALOR_CAR['Mantenimiento'];
    (ef.esp || []).forEach(g => {
      const n = numv(g.v) || 1;
      const ops = /^Distintivo/.test(v.n) || g.libre === 'Distintivo' ? [...new Set(expande(mejorDist(g.libre ? n : 1).de))] : opciones(g, x || { n: v.n }, v, lab, D);
      if (ops.length) s += g.libre ? sumaTop(ops, n) : n * Math.max(...ops.map(pesoDe));
    });
    return s;
  }
  const elige = (g, x, dd, used) => { const ops = opciones(g, x, dd, lab, D).filter(e => !used.has(e)); return mejor(ops.length ? ops : todas.filter(e => !used.has(e))); };
  const completa = (x, dd) => {
    if (/^Distintivo/.test(dd.n)) x.dist = mejorDist((((dd.esp || [])[0] || {}).v) || 1).n;
    x.sel = [];
    // the ones that ask for a figure (the Intelligence of a servant or of a guardian creature): a modest one, to be set in the editor
    (dd.var || []).map(t => /^\+\((.+)\) (Calidad General|Seguridad)$/.exec(t)).filter(Boolean).forEach((m, i) => {
      const v = m[2] === 'Seguridad' ? 1 : 2;
      if (i) { x.vals = x.vals || []; x.vals[i] = v; } else x.val = v;
    });
    // the variant that harms least (+2 Upkeep rather than −1 General Quality; +1 Upkeep rather than −1 Health) or serves most
    if (dd.n === 'Restricción') x.alt = true;
    if (dd.n === 'Vacío') x.alt = 'Mantenimiento';
    if (dd.n === 'Estudio') x.val = rnd(1, 3);
    const comoMejor = (a, b) => (valor(dd, { n: dd.n, alt: a }) + jit() >= valor(dd, { n: dd.n, alt: b }) ? a : b);
    if (dd.n === 'Calefacción Mágica') x.alt = comoMejor('Calefacción de Calidad', 'Calefacción Excesiva');
    if (dd.n === 'Iluminación Mágica') x.alt = comoMejor('Iluminación de Calidad', 'Iluminación Excesiva');
    const used = new Set();
    (efectivo(dd, x, D).esp || []).forEach(g => {
      if (!g.libre && g.de && g.de.length === 1) return;
      const n = g.libre ? g.v : 1;
      for (let k = 0; k < n; k++) { const e = elige(g, x, dd, used); used.add(e); x.sel.push(e); }
    });
  };
  const sinVar = v => !LIBRES.includes(v.n);
  // the laboratory as a whole, with the real calculation (laboratory.js, labCalc): its characteristics and the Specializations that
  // count (the ones over the limit do not), each on what it is worth to whoever uses it
  const puntua = c => Object.keys(VALOR_CAR).reduce((s, k) => s + VALOR_CAR[k] * numv(c.car[k]), 0) + Object.entries(c.esp || {}).reduce((s, [e, n]) => s + pesoDe(e) * numv(n), 0);
  const mantMax = o.mantMax != null ? o.mantMax : Infinity;
  const cabe = c => !c.avisos.length && c.puntos.neto <= c.puntos.limite && numv(c.car['Mantenimiento']) <= mantMax;
  // of a list, the one that improves the laboratory most (per point, for the paid Virtues): { x, g } with its choices made, or null
  const mejorDe = (L, porPunto) => {
    const s0 = puntua(labCalc(lab, D));
    let best = null;
    L.forEach(v => {
      if (!v.multi && lab.vd.some(y => y.n === v.n)) return;
      const x = { n: v.n };
      completa(x, v);
      lab.vd.push(x);
      const c = labCalc(lab, D);
      lab.vd.pop();
      if (!cabe(c)) return;
      const g = (puntua(c) - s0) / (porPunto ? PTS[v.valor] : 1) + jit();
      if (!best || g > best.g) best = { x: x, g: g };
    });
    return best;
  };
  // the Flaws first (they make room): the ones that harm least; in a modest laboratory, also a free one, but only if it adds
  const defs = D.vd.filter(v => v.clase === 'Defecto' && v.valor === 'Menor' && sinVar(v) && !['Pequeño Foco', 'Al Raso', 'Diminuto'].includes(v.n));
  for (let i = 0; i < o.defectos; i++) { const b = mejorDe(defs, false); if (!b) break; lab.vd.push(b.x); }
  if (o.defectos) for (let i = 0; i < 2; i++) { const b = mejorDe(D.vd.filter(v => v.clase === 'Defecto' && !PTS[v.valor] && sinVar(v)), false); if (!b || b.g <= 0.5) break; lab.vd.push(b.x); }
  // then the paid Virtues, the one that improves it most per point, again and again while one fits and improves it (a second
  // Distinctive or more specimens count too); then up to three free ones, the ones that improve it most
  const pagas = D.vd.filter(v => v.clase === 'Virtud' && PTS[v.valor] && sinVar(v));
  for (let i = 0; i < 20; i++) { const b = mejorDe(pagas, true); if (!b || b.g <= 0.3) break; lab.vd.push(b.x); }
  const gratis = D.vd.filter(v => v.clase === 'Virtud' && !PTS[v.valor] && sinVar(v) && !/^Distintivo/.test(v.n));
  for (let i = 0; i < 3; i++) { const b = mejorDe(gratis, false); if (!b || b.g <= 0.5) break; lab.vd.push(b.x); }
  const c = labCalc(lab, D);
  lab.desc = 'Generado para ' + (o.para || 'la alianza') + (o.focoTxt ? ', pensando en ' + o.focoTxt : '') + '. Virtudes y Defectos: ' + lab.vd.map(x => x.n + (x.sel && x.sel.length ? ' (' + x.sel.join(', ') + ')' : '')).join('; ') + '.';
  lab.calc = { car: c.car, esp: c.esp, puntos: c.puntos };
  return lab;
}

/* what a magus does in the laboratory: his seasons there (inventing → Hechizos; learning, deciphering, translating → Textos) and,
   counting double, what his open objectives ask for (a spell, an item, a familiar…); Hechizos if there is nothing yet */
const ACT_LAB = { inventar: [['Hechizos', 1]], aprender: [['Textos', 1], ['Hechizos', 0.5]], descifrar: [['Textos', 1]], traducir: [['Textos', 1]] };
const ACT_OBJ = { hechizo: 'Hechizos', objeto: 'Objetos', familiar: 'Familiar', investigar: 'Experimentación', vis: 'Extracción de vis', aprendiz: 'Enseñanza' };
function actividadDe(pjId, pj) {
  const n = {};
  const suma = (a, k) => { if (a) n[a] = (n[a] || 0) + k; };
  entriesOf(pjId).forEach(e => { if (e.lab) (ACT_LAB[e.lab.tipo] || []).forEach(([a, k]) => suma(a, k)); });
  ((pj && pj.objetivos) || []).filter(o => o && o.tipo && !o.hecho).forEach(o => suma(ACT_OBJ[o.tipo], 2));
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 'Hechizos';
}

/* a magus: [[Arte o actividad, peso]]: his activity, his best Technique and Form, and the second ones (less) */
function focoDe(pjId) {
  const m = magos().find(x => x.id === pjId);
  if (!m) return [];
  const top = L => L.map(a => [a, artLvl(m.c.arts[a] || 0)]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  const [t1, t2] = top(ARTS_T), [f1, f2] = top(ARTS_F);
  return [[actividadDe(pjId, m.pj), 2.5], [t1, 2.2], [f1, 2.2], [t2, 1.6], [f2, 1.6]];
}

function openGenerarLab(pjId) {
  const D = labData();
  if (!D) { toast('Cargando las reglas del laboratorio… vuelve a pulsar en un momento.'); return; }
  if (!canWrite()) { toast('Solo quien puede cambiar la saga genera laboratorios.'); return; }
  const pj = S.pj[pjId];
  const st = { para: pj ? 'mago' : 'generico', nivel: 'medio', act: '', arte: '' };
  const resume = h('p', { class: 'fh' });
  const sPara = sel(pj ? [['mago', 'Para ' + (pj.nombre || 'este magus') + ' (según sus Artes)'], ['generico', 'Genérico (queda libre en la alianza)']] : [['generico', 'Genérico (queda libre en la alianza)']], st.para, v => { st.para = v; upd(); });
  const sNiv = sel([['modesto', 'Modesto: Tamaño 0, Perfeccionamiento 0, un Defecto, Mantenimiento hasta 1'], ['medio', 'Medio: Tamaño 1, Perfeccionamiento 1, Mantenimiento hasta 3'], ['rico', 'Rico: Tamaño 2, Perfeccionamiento 2, Mantenimiento hasta 5']], st.nivel, v => { st.nivel = v; upd(); });
  const sAct = sel([['', 'Equilibrada']].concat(ACTIVIDADES.map(a => [a, a])), '', v => { st.act = v; });
  const sArte = sel([['', 'Ninguno']].concat(ARTS.map(a => [a, a])), '', v => { st.arte = v; });
  const fm = pj ? focoDe(pjId) : [];
  const upd = () => { resume.textContent = st.para === 'mago' && fm.length ? 'Piensa en lo que más usará ' + (pj.nombre || 'el magus') + ': ' + fm[0][0].toLowerCase() + ' (de sus estaciones y objetivos), ' + fm[1][0] + ' y ' + fm[2][0] + ', y algo menos ' + fm[3][0] + ' y ' + fm[4][0] + '. Lo que elijas abajo pesa tanto como lo primero.' : 'Sin un magus en mente: se inclina a lo que elijas abajo, o es equilibrado.'; };
  upd();
  const go = h('button', { type: 'button', class: 'btn' }, 'Generar y revisar');
  const body = [h('p', { class: 'fh', text: 'Elige las Virtudes y Defectos del libro que más le valen a quien lo use (la Calidad General suma en todo; una Especialización, en lo suyo), dentro del sitio que dan el Tamaño y el Perfeccionamiento y del Mantenimiento que admite la dotación, y abre el editor para repasarlo antes de guardarlo. Los ayudantes y el familiar se añaden a mano en el editor, con sus cifras.' }),
    field('Para', sPara), field('Dotación', sNiv), resume, field('Actividad que favorece', sAct), field('Arte que favorece', sArte)];
  const close = openModal('Generar un laboratorio', body, [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', () => {
    const dot = DOTACION[st.nivel];
    const foco = (st.para === 'mago' ? fm : []).concat(st.act ? [[st.act, 2.5]] : [], st.arte ? [[st.arte, 2.5]] : []);
    const nombre = st.para === 'mago' ? 'Laboratorio de ' + (pj.nombre || 'magus') : pick(NOMBRES_LAB) + ' de la alianza';
    const focoTxt = [...new Set(foco.map(f => f[0]))].join(', ');
    const lab = generaLab(D, { tam: dot.tam, perf: dot.perf, defectos: dot.defectos, mantMax: dot.mantMax, foco: foco, focoTxt: focoTxt, nombre: nombre, para: st.para === 'mago' ? pj.nombre : 'la alianza' });
    close();
    openLabEditor(null, st.para === 'mago' ? pjId : '', lab);
  });
}

export { generaLab, generaLibros, openGenerarLab, openGenerarLibros };
