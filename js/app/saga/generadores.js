/* Los generadores de la alianza: una biblioteca (libros) y un laboratorio.
   - Biblioteca: con unos Puntos de Construcción (por omisión, los de las filas «Biblioteca» escritas a mano en la ficha de la alianza)
     reparte summae y tractatus entre los Artes y las Habilidades: más los que el máster destaca y los que más faltan a los magos de
     la saga. Respeta los límites de nivel y calidad de «Alianzas» (libros.js, libroProblemas) y el coste de cada libro (libroPts).
     Los títulos y los autores son de la Europa medieval. Se ve la lista antes de guardar y se desmarca lo que no guste.
   - Laboratorio: para un magus (se inclina a sus Artes más altas) o genérico (para una actividad o un Arte que se elige): reparte
     las Virtudes y Defectos del libro (data/laboratorio.json) dentro del sitio que dan el Tamaño y el Perfeccionamiento, con sus
     Especializaciones elegidas, y abre el editor del laboratorio para repasarlo antes de guardarlo (laboratory.js, labCalc). */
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

/* ================================================================== laboratorio */
const ACTIVIDADES = ['Hechizos', 'Objetos', 'Textos', 'Extracción de vis', 'Enseñanza', 'Experimentación', 'Familiar', 'Rituales de longevidad'];
// the ones that are only «whatever adjustment is appropriate»: they have no figures of their own to choose
const LIBRES = ['Encantamiento', 'Objeto Mágico', 'Lugar de Leyenda', 'Maldito'];
const NOMBRES_LAB = ['El sótano', 'La torre', 'El claustro', 'La cripta', 'El taller del ala norte', 'La buhardilla', 'El invernadero', 'La bodega'];
const DOTACION = { modesto: { tam: 0, perf: 0, defectos: 1 }, medio: { tam: 1, perf: 1, defectos: 0 }, rico: { tam: 2, perf: 2, defectos: 0 } };

/* o: { tam, perf, defectos, foco: [Arte o actividad], nombre } → un laboratorio (como los que guarda laboratory.js) */
function generaLab(D, o) {
  const pref = new Set(o.foco);
  const lab = { n: o.nombre, tam: o.tam, perf: o.perf, vd: [], ajuste: {}, espAjuste: {}, descartes: [], rasgos: '', foco: '', desc: '' };
  const todas = D.actividades.concat(D.tecnicas, D.formas);
  const elige = (g, x, dd) => {
    const ops = opciones(g, x, dd, lab, D);
    const buenas = ops.filter(e => pref.has(e));
    return buenas.length ? pick(buenas) : pick(ops.length ? ops : todas);
  };
  const completa = (x, dd) => {
    if (/^Distintivo/.test(dd.n)) {
      const bien = D.distintivos.filter(z => z.de.some(e => pref.has(e) || (e === 'Técnica' && D.tecnicas.some(t => pref.has(t)))));
      x.dist = (bien.length ? pick(bien) : pick(D.distintivos)).n;
    }
    x.sel = [];
    // the ones that ask for a figure or a choice: the Ability of a helper, the Intelligence of a guard, a restriction, an empty room…
    (dd.var || []).map(t => /^\+\((.+)\) (Calidad General|Seguridad)$/.exec(t)).filter(Boolean).forEach((m, i) => {
      const v = m[2] === 'Seguridad' ? rnd(1, 4) : rnd(2, 5);
      if (i) { x.vals = x.vals || []; x.vals[i] = v; } else x.val = v;
    });
    if (dd.n === 'Restricción') x.alt = Math.random() < .5;
    if (dd.n === 'Vacío') x.alt = pick(['Mantenimiento', 'Salubridad']);
    if (dd.n === 'Estudio') x.val = rnd(1, 3);
    if (dd.n === 'Calefacción Mágica') x.alt = pick(['Calefacción de Calidad', 'Calefacción Excesiva']);
    if (dd.n === 'Iluminación Mágica') x.alt = pick(['Iluminación de Calidad', 'Iluminación Excesiva']);
    const used = new Set();
    (efectivo(dd, x, D).esp || []).forEach(g => {
      if (!g.libre && g.de && g.de.length === 1) return;
      const n = g.libre ? g.v : 1;
      for (let k = 0; k < n; k++) { let e = elige(g, x, dd), t = 0; while (used.has(e) && t++ < 6) e = elige(g, x, dd); used.add(e); x.sel.push(e); }
    });
  };
  const puntaje = v => {
    let s = Math.random() * 2;
    (v.esp || []).forEach(g => { if (g.de && g.de.some(e => pref.has(e))) s += 3 * g.v; else if (g.libre) s += 1; });
    return s;
  };
  const sinVar = v => !LIBRES.includes(v.n);
  const prueba = (v) => {
    if (!v.multi && lab.vd.some(y => y.n === v.n)) return false;
    const x = { n: v.n };
    completa(x, v);
    lab.vd.push(x);
    const c = labCalc(lab, D);
    if (c.avisos.length || c.puntos.neto > c.puntos.limite) { lab.vd.pop(); return false; }
    return true;
  };
  // the defects first (they make room), then the paid virtues, then some free ones
  const defs = D.vd.filter(v => v.clase === 'Defecto' && v.valor === 'Menor' && sinVar(v) && !['Pequeño Foco', 'Al Raso', 'Diminuto'].includes(v.n)).sort(() => Math.random() - .5);
  for (let i = 0; i < o.defectos && i < defs.length; i++) prueba(defs[i]);
  // and, in a modest laboratory, a free Flaw now and then (an empty room, a restriction…)
  if (o.defectos) D.vd.filter(v => v.clase === 'Defecto' && !PTS[v.valor] && sinVar(v)).sort(() => Math.random() - .5).slice(0, rnd(0, 2)).forEach(v => prueba(v));
  const pagas = D.vd.filter(v => v.clase === 'Virtud' && PTS[v.valor] && sinVar(v)).sort((a, b) => puntaje(b) - puntaje(a));
  pagas.forEach(v => prueba(v));
  const libres = D.vd.filter(v => v.clase === 'Virtud' && !PTS[v.valor] && sinVar(v) && !/^Distintivo/.test(v.n)).sort(() => Math.random() - .5);
  libres.slice(0, rnd(1, 3)).forEach(v => prueba(v));
  const c = labCalc(lab, D);
  lab.desc = 'Generado para ' + (o.para || 'la alianza') + '. Virtudes y Defectos: ' + lab.vd.map(x => x.n + (x.sel && x.sel.length ? ' (' + x.sel.join(', ') + ')' : '')).join('; ') + '.';
  lab.calc = { car: c.car, esp: c.esp, puntos: c.puntos };
  return lab;
}

/* un magus: sus dos Técnicas y Formas más altas, y una actividad por lo que le falta */
function focoDe(pjId) {
  const m = magos().find(x => x.id === pjId);
  if (!m) return [];
  const top = L => L.map(a => [a, artLvl(m.c.arts[a])]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  return top(ARTS_T).concat(top(ARTS_F), [pick(['Hechizos', 'Hechizos', 'Objetos', 'Textos'])]);
}

function openGenerarLab(pjId) {
  const D = labData();
  if (!D) { toast('Cargando las reglas del laboratorio… vuelve a pulsar en un momento.'); return; }
  if (!canWrite()) { toast('Solo quien puede cambiar la saga genera laboratorios.'); return; }
  const pj = S.pj[pjId];
  const st = { para: pj ? 'mago' : 'generico', nivel: 'medio', act: '', arte: '' };
  const resume = h('p', { class: 'fh' });
  const sPara = sel(pj ? [['mago', 'Para ' + (pj.nombre || 'este magus') + ' (según sus Artes)'], ['generico', 'Genérico (queda libre en la alianza)']] : [['generico', 'Genérico (queda libre en la alianza)']], st.para, v => { st.para = v; upd(); });
  const sNiv = sel([['modesto', 'Modesto: Tamaño 0, Perfeccionamiento 0, algún Defecto'], ['medio', 'Medio: Tamaño 1, Perfeccionamiento 1'], ['rico', 'Rico: Tamaño 2, Perfeccionamiento 2']], st.nivel, v => { st.nivel = v; upd(); });
  const sAct = sel([['', 'Equilibrada']].concat(ACTIVIDADES.map(a => [a, a])), '', v => { st.act = v; });
  const sArte = sel([['', 'Ninguno']].concat(ARTS.map(a => [a, a])), '', v => { st.arte = v; });
  const upd = () => { resume.textContent = st.para === 'mago' ? 'Se inclina a las Técnicas y Formas más altas de ' + (pj && pj.nombre) + ' (lo que elijas abajo se suma).' : 'Sin un magus en mente: se inclina a lo que elijas abajo, o es equilibrado.'; };
  upd();
  const go = h('button', { type: 'button', class: 'btn' }, 'Generar y revisar');
  const body = [h('p', { class: 'fh', text: 'Elige las Virtudes y Defectos del libro que caben en el sitio que dan el Tamaño y el Perfeccionamiento, con sus Especializaciones, y abre el editor para repasarlo antes de guardarlo.' }),
    field('Para', sPara), field('Dotación', sNiv), resume, field('Actividad que favorece', sAct), field('Arte que favorece', sArte)];
  const close = openModal('Generar un laboratorio', body, [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', () => {
    const dot = DOTACION[st.nivel];
    const foco = (st.para === 'mago' ? focoDe(pjId) : []).concat(st.act ? [st.act] : [], st.arte ? [st.arte] : []);
    const nombre = st.para === 'mago' ? 'Laboratorio de ' + (pj.nombre || 'magus') : pick(NOMBRES_LAB) + ' de la alianza';
    const lab = generaLab(D, { tam: dot.tam, perf: dot.perf, defectos: dot.defectos, foco: foco, nombre: nombre, para: st.para === 'mago' ? pj.nombre : 'la alianza' });
    close();
    openLabEditor(null, st.para === 'mago' ? pjId : '', lab);
  });
}

export { generaLab, generaLibros, openGenerarLab, openGenerarLibros };
