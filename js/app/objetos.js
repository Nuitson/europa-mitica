/* El generador de objetos mágicos (Ars Magica, libro básico, «Laboratorio», «Encantamientos», págs. 153–158; las tablas están en
   formamaterial.js). Diseña un objeto encantado y calcula cuánto cuesta hacerlo. Puede empezar desde uno de los objetos de «Alianzas»
   (objetosalianzas.js) y guardarse en la armería de la alianza:
   - Tipo. Objeto imbuido: se prepara en una estación con peones de vis Vim = puntos del material × multiplicador del tamaño (no se
     puede si pasa de Teoría Mágica × 2); admite varios efectos, con tantos peones de efectos como se usaron al prepararlo. Un
     talismán cabe la Técnica más alta + la Forma más alta del mago, se puede preparar poco a poco y da +5 al encantarlo.
     Encantamiento menor: un solo efecto, sin preparar, en una estación (el Total de Laboratorio tiene que doblar el nivel); el vis
     del efecto no puede pasar de lo que cabe en el objeto. Objeto con cargas: sin vis, una estación; una carga por cada 5 puntos o
     fracción que el Total supera al nivel (una si es igual); sin usos al día; sirve cualquier material.
   - El efecto se diseña como un hechizo con las guías (base + magnitudes de Alcance, Duración, Objetivo y complejidad); no puede
     imitar un ritual por su Duración (Año) ni su Objetivo (Límite). Se le suman las modificaciones: usos al día, Penetración (+1
     nivel por cada +2), mantener la concentración (+5), restricción de uso (+3), activación ambiental (+3) y mecanismo de activación
     vinculado (+3). Efecto constante: duración Sol, 2 usos al día y activación ambiental. Efecto temporal (solo imbuidos): multiplica
     los puntos por estación (1 año ×10, 7 años ×5, 70 años ×2).
   - Total de Laboratorio: Técnica + Forma + Inteligencia + Teoría Mágica + aura + laboratorio (con su especialización en Objetos)
     + bonos por forma y material (como mucho la Teoría Mágica) + magnitud del hechizo similar que conoce + 5 si es su talismán + 1
     por cada efecto ya imbuido que comparte Técnica o Forma + otros bonos. Imbuir suma por estación lo que el Total supera al nivel.
   - Vis de un efecto: un peón por cada 10 niveles o fracción, de su Técnica o su Forma; no más de Teoría Mágica × 2 por estación.
   «Añadir a los proyectos del mago» lo guarda como objetivo «Crear un objeto encantado» del mago, con el diseño (saga/proyectos.js).
   o: { pjId (el mago que sale elegido), tec, forma }. Sin saga o sin magos, el Total de Laboratorio y la Teoría Mágica se escriben. */
import { destello } from './efectos.js';
import { ABBR, apaga, ARTS_F, ARTS_T, h, load, norm, store } from './base.js';
import { openModal, toast } from './saga/core.js';
import { conAvances, ritualAvance } from './saga/avances.js';
import { ALCANCES as ALC_L, DURACIONES as DUR_L, guiaDe, nivelDe, OBJETIVOS as OBJ_L, SOLO_RITUAL } from './guias.js';
import { baseTxt, fichasDeEfectos } from './generador.js';
import { anadirProyecto, contextoMago, magosProyecto } from './saga/proyectos.js';
import { formaElegida, guardaAspecto, matDeNombre, selectorForma } from './saga/formaobjeto.js';
import { FRECUENCIAS, FUENTE, MATERIALES, TAMANOS, TEMPORALES } from './formamaterial.js';
import { fymDe, fymTxt, selectorFym } from './fymselector.js';
import { EJEMPLOS_ALIANZAS } from './objetosalianzas.js';
import { S } from './saga/state.js';
import { canWrite, cifraParte } from './saga/rules.js';

const TIPOS = [['imbuido', 'Objeto imbuido', 'Se prepara con vis Vim y admite varios efectos. Puede llevar varias estaciones.'],
  ['menor', 'Encantamiento menor', 'Un solo efecto, sin prepararlo, en una estación: el Total de Laboratorio tiene que doblar el nivel.'],
  ['cargas', 'Objeto con cargas', 'Sin vis y en una estación, pero con usos limitados: una carga por cada 5 puntos que el Total supera al nivel.']];
const PASOS = ['Tipo y objeto', 'Efecto', 'Modificaciones', 'Laboratorio', 'Nombre y descripción'];
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const mag = (lista, v) => { const x = lista.find(y => y[0] === v); return x ? x[1] : 0; };
const sg = n => (n < 0 ? '−' : '+') + Math.abs(n);
const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
const sinRitual = lista => lista.filter(x => !SOLO_RITUAL.has(x[0]) && !ritualAvance(x[0]));

/* the examples of «Alianzas»: pick one and the generator opens with it filled in (o: what openObjeto got) */
function openEjemplos(o) {
  o = o || {};
  const body = [h('p', { class: 'fh', text: 'Los objetos encantados de «Alianzas» (sección 4, «Alternativas Mágicas a los Habitantes de la Alianza»), que hacen el trabajo de un habitante. Elige uno y se abre el generador con su diseño: el libro no dice de qué material ni de qué tamaño son, así que vienen propuestos y se pueden cambiar.' })];
  body.push(h('div', { class: 'ob-ejs' }, EJEMPLOS_ALIANZAS.map(e => h('button', { type: 'button', class: 'btn ghost', title: e.desc[0] || '', onclick: () => { close(); openObjeto(Object.assign({}, o, { ejemplo: e.id })); } },
    e.n + ' · ' + e.arte + ' ' + e.nivel))));
  const close = openModal('Objetos encantados de «Alianzas»', body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
}
function openObjeto(o) {
  o = o || {};
  const ej = o.ejemplo ? EJEMPLOS_ALIANZAS.find(e => e.id === o.ejemplo) : null;
  const magos = magosProyecto();
  const g = { tipo: 'imbuido', objeto: '', mat: 1, tam: 1, talisman: false, comps: [], compSuma: false, abierto: false, usados: 0, previos: 0,
    tec: o.tec || '', forma: o.forma || '', base: null, guia: '', alc: 'Toque', dur: 'Momentáneo', obj: 'Individuo', comp: 0, compTxt: '',
    usos: 0, pen: 0, conc: false, restr: false, amb: false, vinc: false, temporal: 0, activacion: '',
    fym: [], similar: '', simMan: 0, otros: 0, ltMan: '', mtMan: '', n: '', desc: '',
    mago: magos.some(m => m[0] === o.pjId) ? o.pjId : (magos[0] ? magos[0][0] : '') };
  if (ej) Object.assign(g, { objeto: ej.n, n: ej.n, desc: ej.desc.concat(ej.notas).join('\n\n'), comp: 0, compTxt: '', usos: 0, pen: 0, conc: false, amb: false }, ej.g);
  g.fym = fymDe(g.fym);
  let ctx = g.mago ? contextoMago(g.mago) : null;
  let modo = load('obj:modo') === 'formulario' ? 'formulario' : 'pasos', paso = 0;

  /* ---------------------------------------------------------------- the numbers */
  const cargas = () => g.tipo === 'cargas';
  const imbuido = () => g.tipo === 'imbuido';
  const ALCANCES = conAvances(ALC_L, 'alc'), DURACIONES = conAvances(DUR_L, 'dur'), OBJETIVOS = conAvances(OBJ_L, 'obj');   // (with those the saga has discovered)
  const magsTot = () => mag(ALCANCES, g.alc) + mag(DURACIONES, g.dur) + mag(OBJETIVOS, g.obj) + g.comp;
  const nivelEf = () => (g.base == null ? null : nivelDe(g.base, magsTot()));
  const mods = () => {
    const l = [], f = FRECUENCIAS[g.usos];
    if (!cargas() && f[1]) l.push([f[0].toLowerCase(), f[1]]);
    const pn = Math.ceil(Math.max(0, g.pen) / 2);
    if (pn) l.push(['Penetración ' + pn * 2, pn]);
    if (g.conc) l.push(['mantiene la concentración', 5]);
    if (g.restr) l.push(['restricción de uso', 3]);
    if (g.amb) l.push(['activación ambiental', 3]);
    if (g.vinc) l.push(['mecanismo vinculado', 3]);
    return l;
  };
  const nivel = () => { const b = nivelEf(); return b == null ? null : b + mods().reduce((s, x) => s + x[1], 0); };
  const mt = () => (ctx ? ctx.mt : String(g.mtMan).trim() === '' ? null : num(g.mtMan));
  // (a compound item: opened with the sum of its parts or with the highest of them)
  const partes = () => [[g.mat, g.tam]].concat(imbuido() ? g.comps : []).map(([m, t]) => MATERIALES[m][1] * TAMANOS[t][1]);
  const compuesto = () => imbuido() && !g.talisman && g.comps.length > 0;
  const capacidad = () => (imbuido() && g.talisman && ctx ? ctx.tecMax + ctx.formaMax : g.compSuma ? partes().reduce((s, x) => s + x, 0) : Math.max(...partes()));
  const matTxt = () => (compuesto() ? 'compuesto: ' + [[g.mat, g.tam]].concat(g.comps).map(([m, t]) => MATERIALES[m][0].toLowerCase() + ' ' + TAMANOS[t][0].toLowerCase()).join(' + ') : MATERIALES[g.mat][0].toLowerCase() + ', ' + TAMANOS[g.tam][0].toLowerCase());
  const similares = () => (ctx ? ctx.hechizos.filter(s => s.tec === g.tec && s.forma === g.forma) : []);
  /* the Lab Total: { total, parts: [[label, value]] } */
  function lt() {
    const parts = [];
    if (ctx && g.tec && g.forma) ctx.lab(g.tec, g.forma).parts.forEach(p => parts.push(p));
    else if (!ctx && String(g.ltMan).trim() !== '') parts.push(['Total de Laboratorio escrito', num(g.ltMan)]);
    const fs = g.fym.reduce((s, x) => s + x.b, 0), tope = mt();
    if (fs) parts.push(['forma y material' + (tope != null && fs > tope ? ' (' + fs + ', hasta su Teoría Mágica)' : ''), tope != null ? Math.min(fs, tope) : fs]);
    const sim = ctx ? similares().find(s => s.n === g.similar) : null, simM = sim ? Math.ceil(sim.nivel / 5) : ctx ? 0 : num(g.simMan);
    if (simM) parts.push(['hechizo similar' + (sim ? ' (' + sim.n + ')' : ''), simM]);
    if (imbuido() && g.talisman) parts.push(['su talismán', 5]);
    if (imbuido() && g.previos) parts.push(['efectos que comparten Técnica o Forma', g.previos]);
    if (g.otros) parts.push(['otros bonos', g.otros]);
    return { total: parts.reduce((s, x) => s + x[1], 0), parts: parts, hay: !!(ctx ? g.tec && g.forma : String(g.ltMan).trim() !== '') };
  }
  /* what it costs: { lineas, avisos, vis, estaciones, cargas } */
  function coste() {
    const L = nivel(), T = lt(), out = { lineas: [], avisos: [], vis: 0, estaciones: 0, cargas: 0 };
    if (L == null || !T.hay) return out;
    const vis = Math.max(1, Math.ceil(L / 10)), tope = mt(), maxVis = tope != null ? tope * 2 : null, cap = capacidad(), fo = g.tec + ' o ' + g.forma;
    if (g.tipo === 'cargas') {
      if (g.vinc) out.avisos.push('El mecanismo vinculado depende de otro efecto del mismo objeto, y uno con cargas solo tiene uno: hace falta un objeto imbuido.');
      if (T.total < L) out.avisos.push('El Total de Laboratorio (' + T.total + ') tiene que llegar al nivel del efecto (' + L + ').');
      else {
        out.cargas = Math.max(1, Math.ceil((T.total - L) / 5)); out.estaciones = 1;
        out.lineas.push('Una estación, sin vis: ' + plural(out.cargas, 'carga', 'cargas') + ' (una por cada 5 puntos o fracción que el Total supera al nivel). Se pueden repartir entre objetos idénticos, o hacer menos.');
      }
      return out;
    }
    out.vis = vis;
    if (g.vinc && g.tipo === 'menor') out.avisos.push('El mecanismo vinculado depende de otro efecto del mismo objeto, y un encantamiento menor solo tiene uno: hace falta un objeto imbuido.');
    if (maxVis != null && vis > maxVis) out.avisos.push('El efecto pide ' + plural(vis, 'peón', 'peones') + ' de vis y en una estación solo puede usar ' + maxVis + ' (Teoría Mágica × 2).');
    if (g.tipo === 'menor') {
      if (vis > cap) out.avisos.push('El efecto pide ' + plural(vis, 'peón', 'peones') + ' de vis y en este objeto solo caben ' + cap + ' (' + MATERIALES[g.mat][0].toLowerCase() + ', ' + TAMANOS[g.tam][0].toLowerCase() + ').');
      if (T.total < 2 * L) out.avisos.push('Un encantamiento menor se hace en una estación: el Total de Laboratorio (' + T.total + ') tiene que llegar al doble del nivel (' + 2 * L + '). Con este Total, el efecto más alto es de nivel ' + Math.floor(T.total / 2) + '.');
      out.estaciones = 1;
      out.lineas.push('No hace falta prepararlo. Una estación y ' + plural(vis, 'peón', 'peones') + ' de vis de ' + fo + '.');
      return out;
    }
    // invested device: prepare it (unless it already is), then instil the effect
    const libre = cap - g.usados;
    if (!g.abierto) {
      if (g.talisman && ctx) out.lineas.push('Prepararlo como talismán: hasta ' + cap + ' peones de vis Vim (su Técnica más alta, ' + ctx.tecMax + ', + su Forma más alta, ' + ctx.formaMax + '); se puede preparar poco a poco, ' + (maxVis != null ? 'como mucho ' + maxVis + ' por estación' : 'por estaciones') + '. Armonizarlo como talismán es otra estación, con cualquier Total.');
      else {
        out.lineas.push('Prepararlo: una estación y ' + cap + ' peones de vis Vim (' + (compuesto() ? matTxt() + ': ' + (g.compSuma ? 'la suma de ' : 'el más alto de ') + partes().join(' y ') : MATERIALES[g.mat][0].toLowerCase() + ', ' + MATERIALES[g.mat][1] + ' × ' + TAMANOS[g.tam][0].toLowerCase() + ', ' + TAMANOS[g.tam][1]) + ').');
        if (compuesto() && tope != null && g.comps.length + 1 > tope) out.avisos.push('Un objeto compuesto no puede tener más partes que la Teoría Mágica de quien lo prepara (' + tope + ').');
        if (maxVis != null && cap > maxVis) out.avisos.push('Prepararlo cuesta ' + cap + ' peones de Vim y en una estación solo puede usar ' + maxVis + ' (Teoría Mágica × 2): no puede prepararlo.');
      }
    }
    if (vis > libre) out.avisos.push('El efecto pide ' + plural(vis, 'peón', 'peones') + ' y al objeto le ' + (libre === 1 ? 'cabe 1 más' : 'caben ' + Math.max(0, libre) + ' más') + '.');
    if (T.total <= L) { out.avisos.push('El Total de Laboratorio (' + T.total + ') tiene que superar el nivel del efecto (' + L + ').'); return out; }
    const mult = TEMPORALES[g.temporal][1], pts = (T.total - L) * mult, est = Math.ceil(L / pts);
    const prep = g.abierto ? 0 : g.talisman && ctx ? (maxVis ? Math.ceil(cap / maxVis) : 1) + 1 : 1;
    out.estaciones = prep + est;
    out.lineas.push('Imbuir el efecto: ' + pts + ' puntos por estación (' + T.total + ' − ' + L + (mult > 1 ? ', × ' + mult + ' por ser temporal' : '') + '), ' + plural(est, 'estación', 'estaciones') + ' y ' + plural(vis, 'peón', 'peones') + ' de vis de ' + fo + ' (se gastan la primera).');
    out.lineas.push((prep ? 'En total, ' + plural(out.estaciones, 'estación', 'estaciones') + '. ' : '') + 'Le quedan ' + plural(Math.max(0, libre - vis), 'peón', 'peones') + ' de capacidad para otros efectos.');
    return out;
  }

  /* ---------------------------------------------------------------- 1 Tipo y objeto */
  const radio = (name, val, txt, sub, cur, on) => {
    const i = h('input', { type: 'radio', name: name, value: val, checked: cur === val ? true : null });
    i.addEventListener('change', () => { if (i.checked) on(val); });
    return h('label', { class: 'chk ob-tipo' }, [i, h('span', null, [h('b', { text: txt }), sub ? h('small', { class: 'fh', text: ' ' + sub }) : null])]);
  };
  const tipoBox = h('div', { class: 'ob-tipos', role: 'radiogroup', 'aria-label': 'Tipo de objeto' });
  TIPOS.forEach(([k, t, s]) => tipoBox.appendChild(radio('ob-tipo', k, t, s, g.tipo, v => { g.tipo = v; vistaTipo(); drawRes(); })));
  const objIn = h('input', { type: 'text', maxlength: '80', placeholder: 'Varita de pino, anillo de plata, capa…', 'aria-label': 'El objeto', autocomplete: 'off' });
  // its shape and what it is made of, with its drawing; the material its name says goes in until another is chosen
  const aspG = () => ({ n: g.objeto, dib: g.dib, mat: cargas() ? g.matC : g.mat, tam: cargas() ? null : g.tam, fym: g.fym, comps: imbuido() ? g.comps.map(c => c[0]) : [] });
  const forma = selectorForma({ objeto: aspG, nota: i => MATERIALES[i][1] + (MATERIALES[i][1] === 1 ? ' punto' : ' puntos'), forma: k => { g.dib = k; forma.ve(); }, material: i => { g.mat = g.matC = i; g.matT = true; drawRes(); } });
  objIn.addEventListener('input', () => { g.objeto = objIn.value; const m = g.matT || ej ? -1 : matDeNombre(g.objeto); if (m >= 0) g.mat = m; drawRes(); });
  const tamS = h('select', { 'aria-label': 'Tamaño' }, TAMANOS.map(([n, m, ej], i) => h('option', { value: String(i), text: n + ' (×' + m + '): ' + ej, selected: i === g.tam ? true : null })));
  tamS.addEventListener('change', () => { g.tam = num(tamS.value); drawRes(); });
  const talIn = h('input', { type: 'checkbox', id: 'ob-tal' });
  talIn.addEventListener('change', () => { g.talisman = talIn.checked; drawRes(); });
  const abIn = h('input', { type: 'checkbox', id: 'ob-ab' });
  abIn.addEventListener('change', () => { g.abierto = abIn.checked; drawRes(); });
  const usIn = h('input', { type: 'number', min: '0', inputmode: 'numeric', value: '0', style: 'width:6em', 'aria-label': 'Peones que ya ocupan otros efectos' });
  usIn.addEventListener('input', () => { g.usados = Math.max(0, num(usIn.value)); drawRes(); });
  const prIn = h('input', { type: 'number', min: '0', inputmode: 'numeric', value: '0', style: 'width:6em', 'aria-label': 'Efectos ya imbuidos que comparten Técnica o Forma' });
  prIn.addEventListener('input', () => { g.previos = Math.max(0, num(prIn.value)); drawRes(); });
  const capTxt = h('p', { class: 'fh' });
  // its other parts, in a compound item
  const compBox = h('div');
  function drawComps() {
    const opM = MATERIALES.map(([n, p], i) => [String(i), n + ' (' + p + ')']), opT = TAMANOS.map(([n, m], i) => [String(i), n + ' (×' + m + ')']);
    const s = (L, v, on, l) => { const x = h('select', { 'aria-label': l }, L.map(([k, t]) => h('option', { value: k, text: t, selected: k === String(v) ? true : null }))); x.addEventListener('change', () => { on(num(x.value)); drawRes(); }); return x; };
    const suma = h('input', { type: 'checkbox', checked: g.compSuma ? true : null });
    suma.addEventListener('change', () => { g.compSuma = suma.checked; drawRes(); });
    compBox.replaceChildren(...g.comps.map((c, i) => h('div', { class: 'gn-fila' }, [s(opM, c[0], v => { c[0] = v; }, 'Material de la parte ' + (i + 2)), s(opT, c[1], v => { c[1] = v; }, 'Tamaño de la parte ' + (i + 2)),
      h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar la parte ' + (i + 2), onclick: () => { g.comps.splice(i, 1); if (!g.comps.length) g.compSuma = false; drawComps(); drawRes(); } }, '×')])),
      h('button', { type: 'button', class: 'btn ghost', title: 'Una vara de madera con regatón de hierro y un cuarzo en la punta: todas sus partes dan sus bonos', onclick: () => { g.comps.push([4, 0]); drawComps(); drawRes(); } }, 'Añadir otra parte (objeto compuesto)'),
      ...(g.comps.length ? [h('label', { class: 'chk' }, [suma, h('span', { text: 'Prepararlo con la suma de sus partes (si no, con la más alta). Se elige al prepararlo y no se cambia.' })])] : []));
  }
  drawComps();
  const soloImb = h('div', { class: 'fx' }, [compBox,
    h('div', { class: 'gn-fila' }, [h('label', { class: 'chk', for: 'ob-tal' }, [talIn, h('span', { text: 'Es su talismán (+5 al encantarlo; cabe su Técnica más alta + su Forma más alta)' })])]),
    h('div', { class: 'gn-fila' }, [h('label', { class: 'chk', for: 'ob-ab' }, [abIn, h('span', { text: 'Ya está preparado (se le añade otro efecto)' })])]),
    h('div', { class: 'gn-fila' }, [h('label', null, [h('span', { class: 'fl', text: 'Peones que ya ocupan sus efectos' }), usIn]), h('label', null, [h('span', { class: 'fl', text: 'Efectos con la misma Técnica o Forma' }), prIn])])]);
  objIn.value = g.objeto;
  const ejBtn = h('button', { type: 'button', class: 'btn ghost', onclick: () => { if (sinGuardar() && !confirm('Lo que llevas de este objeto se pierde. ¿Empezar desde un ejemplo?')) return; cerrando = true; close(); openEjemplos({ pjId: o.pjId }); } }, 'Empezar desde un ejemplo de «Alianzas»');
  const ejNota = ej ? h('div', { class: 'note ob-ej' }, [h('p', null, [h('b', { text: ej.n + ' · ' + ej.arte + ' ' + ej.nivel }), ' («Alianzas», pág. ' + ej.pag + ')']),
    h('p', { class: 'fh', text: ej.pen + ' · ' + ej.adc }), h('p', { class: 'fh', text: ej.diseno }),
    h('p', { class: 'fh', text: 'El libro no dice el material ni el tamaño: los de abajo son una propuesta.' + (ej.id === 'conservador-viandas' ? ' El libro pone «D: Concentración», pero su diseño suma +2 Solar, y así sale el nivel 19.' : '') })]) : null;
  const sTipo = h('section', { class: 'gn-s' }, [h('h3', { text: 'Tipo y objeto' }), h('div', { class: 'actions' }, [ejBtn]), ejNota, tipoBox,
    h('label', null, [h('span', { class: 'fl', text: 'El objeto' }), objIn]),
    h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Forma y material' }), forma.el]),
    h('label', null, [h('span', { class: 'fl', text: 'Tamaño' }), tamS]),
    capTxt, soloImb]);

  /* ---------------------------------------------------------------- 2 Efecto */
  const optsArt = (arr, v, vacio) => [h('option', { value: '', text: vacio })].concat(arr.map(a => h('option', { value: a, text: a, selected: a === v ? true : null })));
  const tecS = h('select', { 'aria-label': 'Técnica' }, optsArt(ARTS_T, g.tec, 'Elige la Técnica'));
  const formaS = h('select', { 'aria-label': 'Forma' }, optsArt(ARTS_F, g.forma, 'Elige la Forma'));
  const efQ = h('input', { type: 'search', placeholder: 'Buscar un efecto…', 'aria-label': 'Buscar un efecto de la guía' });
  const efBox = h('div');
  const baseIn = h('input', { type: 'number', min: '1', inputmode: 'numeric', 'aria-label': 'Base a mano', style: 'width:6em' });
  const efInfo = h('p', { class: 'fh' });
  const selRDO = (lab, lista, k) => {
    const s = h('select', { 'aria-label': lab }, sinRitual(lista).map(([n, m]) => h('option', { value: n, text: n + ' (+' + m + ')', selected: n === g[k] ? true : null })));
    s.addEventListener('change', () => { g[k] = s.value; drawRes(); });
    return { s: s, l: h('label', null, [h('span', { class: 'fl', text: lab }), s]) };
  };
  const rA = selRDO('Alcance', ALCANCES, 'alc'), rD = selRDO('Duración', DURACIONES, 'dur'), rO = selRDO('Objetivo', OBJETIVOS, 'obj');
  const compIn = h('input', { type: 'number', inputmode: 'numeric', value: '0', style: 'width:6em', 'aria-label': 'Magnitudes de complejidad' });
  const compT = h('input', { type: 'text', placeholder: 'Tamaño, requisito de otra Arte…', maxlength: '80', 'aria-label': 'Qué añade complejidad' });
  compIn.addEventListener('input', () => { g.comp = Math.max(0, num(compIn.value)); drawRes(); });
  compT.addEventListener('input', () => { g.compTxt = compT.value; });
  const sEfecto = h('section', { class: 'gn-s' }, [h('h3', { text: 'Efecto' }),
    h('p', { class: 'fh', text: 'Se diseña como un hechizo, con las guías, aunque el mago no lo conozca. El alcance se mide desde el objeto: con Toque, el objeto tiene que tocar al objetivo.' }),
    h('div', { class: 'gn-fila' }, [h('label', null, [h('span', { class: 'fl', text: 'Técnica' }), tecS]), h('label', null, [h('span', { class: 'fl', text: 'Forma' }), formaS])]),
    efInfo, h('div', { class: 'gl-tools' }, [efQ]), efBox,
    h('div', { class: 'gn-mano' }, [h('label', null, [h('span', { class: 'fl', text: '¿No está en la guía? Escribe su base a mano' }), baseIn])]),
    h('div', { class: 'gn-fila' }, [rA.l, rD.l, rO.l]),
    h('p', { class: 'fh', text: 'Sin Año ni Límite: un objeto no puede imitar un ritual por su Duración o su Objetivo (sí por pasar del nivel 50).' }),
    h('div', { class: 'gn-fila' }, [h('label', null, [h('span', { class: 'fl', text: 'Magnitudes de complejidad' }), compIn]), h('label', { class: 'gn-ancho' }, [h('span', { class: 'fl', text: 'Qué las añade' }), compT])])]);
  const sele = (e, c) => g.guia && g.base === e.num && g.guia === (c.nombre ? c.nombre + ': ' : '') + (c.lead ? c.lead + ' ' : '') + e.txt;
  function drawEfecto() {
    const gd = guiaDe(g.tec, g.forma), bs = baseTxt(g.forma);
    efInfo.textoArtes = !g.tec || !g.forma ? 'Elige la Técnica y la Forma.' : gd ? 'El efecto que elijas da la base.' + (bs ? ' ' + bs : '') : 'No hay guía de ' + g.tec + ' ' + g.forma + ' en las hojas; escribe la base a mano.';
    const w = norm(efQ.value).split(/\s+/).filter(Boolean);
    efBox.replaceChildren(fichasDeEfectos(gd, null, (e, c) => { g.base = e.num; g.guia = (c.nombre ? c.nombre + ': ' : '') + (c.lead ? c.lead + ' ' : '') + e.txt; baseIn.value = ''; drawEfecto(); drawRes(); }, sele));
    efBox.querySelectorAll('.gl-c').forEach(c => {
      let vis = 0;
      c.querySelectorAll('.gl-l li').forEach(li => { const ok = w.every(x => norm(li.textContent + ' ' + (li.dataset.e || '')).includes(x)); li.hidden = !ok; if (ok) vis++; });
      c.hidden = !vis;
    });
    efQ.hidden = !gd;
  }
  efQ.addEventListener('input', drawEfecto);
  baseIn.addEventListener('input', () => { const v = parseInt(baseIn.value, 10); g.base = v > 0 ? v : null; g.guia = ''; efBox.querySelectorAll('.on').forEach(x => x.classList.remove('on')); drawRes(); });
  const cambiaArte = () => { g.tec = tecS.value; g.forma = formaS.value; g.base = null; g.guia = ''; g.similar = ''; baseIn.value = ''; drawEfecto(); drawLab(); drawRes(); };
  tecS.addEventListener('change', cambiaArte); formaS.addEventListener('change', cambiaArte);
  if (g.base != null && !g.guia) baseIn.value = String(g.base);
  compIn.value = String(g.comp); compT.value = g.compTxt;

  /* ---------------------------------------------------------------- 3 Modificaciones */
  const usosS = h('select', { 'aria-label': 'Usos al día' }, FRECUENCIAS.map(([n, v], i) => h('option', { value: String(i), text: n + (v ? ' (+' + v + ')' : ''), selected: i === g.usos ? true : null })));
  usosS.addEventListener('change', () => { g.usos = num(usosS.value); drawRes(); });
  const penIn = h('input', { type: 'number', min: '0', step: '2', inputmode: 'numeric', value: '0', style: 'width:6em', 'aria-label': 'Penetración' });
  penIn.addEventListener('input', () => { g.pen = Math.max(0, num(penIn.value)); drawRes(); });
  const chk = (id, k, txt) => { const i = h('input', { type: 'checkbox', id: id }); i.addEventListener('change', () => { g[k] = i.checked; drawRes(); }); return { i: i, l: h('label', { class: 'chk', for: id }, [i, h('span', { text: txt })]) }; };
  const cConc = chk('ob-conc', 'conc', 'Mantiene la concentración por el portador (+5)'), cRestr = chk('ob-restr', 'restr', 'Restricción de uso a unas personas concretas (+3)');
  const cAmb = chk('ob-amb', 'amb', 'Activación ambiental: amanecer, anochecer, la luna, cambios del aura (+3)'), cVinc = chk('ob-vinc', 'vinc', 'Mecanismo de activación vinculado a otro efecto del objeto (+3)');
  const tempS = h('select', { 'aria-label': 'Efecto temporal' }, TEMPORALES.map(([n, m, t], i) => h('option', { value: String(i), text: t || n + ' (×' + m + ')', selected: i === g.temporal ? true : null })));
  tempS.addEventListener('change', () => { g.temporal = num(tempS.value); drawRes(); });
  const actIn = h('input', { type: 'text', maxlength: '120', placeholder: 'Una palabra de mando, apuntar con la varita, ponérselo…', 'aria-label': 'Cómo se activa' });
  actIn.addEventListener('input', () => { g.activacion = actIn.value; });
  penIn.value = String(g.pen); cConc.i.checked = g.conc; cAmb.i.checked = g.amb; cRestr.i.checked = g.restr; actIn.value = g.activacion;
  const constante = h('button', { type: 'button', class: 'btn ghost' }, 'Hacerlo constante');
  constante.addEventListener('click', () => {
    g.dur = 'Sol'; rD.s.value = 'Sol'; g.usos = 1; usosS.value = '1'; g.amb = true; cAmb.i.checked = true; drawRes();
    toast('Efecto constante: duración Sol, 2 usos al día y activación ambiental (al amanecer y al anochecer).');
  });
  const usosL = h('label', null, [h('span', { class: 'fl', text: 'Usos al día' }), usosS]);
  const tempL = h('label', null, [h('span', { class: 'fl', text: 'Efecto temporal (solo imbuidos)' }), tempS]);
  const sMods = h('section', { class: 'gn-s' }, [h('h3', { text: 'Modificaciones' }),
    h('p', { class: 'fh', text: 'Suman niveles al efecto. Sin ellas, el efecto se usa una vez al día, con Penetración 0, y lo activa cualquiera que conozca su activación.' }),
    h('div', { class: 'gn-fila' }, [usosL, h('label', null, [h('span', { class: 'fl', text: 'Penetración (+1 nivel por cada 2)' }), penIn]), tempL]),
    cConc.l, cRestr.l, cAmb.l, cVinc.l,
    h('div', { class: 'gn-fila' }, [constante, h('span', { class: 'fh', text: 'Duración Sol, 2 usos al día y activación ambiental: funciona sin parar.' })]),
    h('label', null, [h('span', { class: 'fl', text: 'Cómo se activa' }), actIn])]);

  /* ---------------------------------------------------------------- 4 Laboratorio */
  const magoS = magos.length ? h('select', { 'aria-label': 'Mago que lo encanta' }, [h('option', { value: '', text: 'Ninguno: escribo el Total a mano' })].concat(magos.map(([id, n]) => h('option', { value: id, text: n, selected: id === g.mago ? true : null })))) : null;
  if (magoS) magoS.addEventListener('change', () => { g.mago = magoS.value; ctx = g.mago ? contextoMago(g.mago) : null; g.similar = ''; drawLab(); drawRes(); });
  const ltIn = h('input', { type: 'number', inputmode: 'numeric', style: 'width:7em', 'aria-label': 'Total de Laboratorio' });
  ltIn.addEventListener('input', () => { g.ltMan = ltIn.value; drawRes(); });
  const mtIn = h('input', { type: 'number', min: '0', inputmode: 'numeric', style: 'width:6em', 'aria-label': 'Teoría Mágica' });
  mtIn.addEventListener('input', () => { g.mtMan = mtIn.value; drawRes(); });
  const simS = h('select', { 'aria-label': 'Hechizo similar que conoce' });
  simS.addEventListener('change', () => { g.similar = simS.value; drawRes(); });
  const simIn = h('input', { type: 'number', min: '0', inputmode: 'numeric', value: '0', style: 'width:6em', 'aria-label': 'Magnitud del hechizo similar' });
  simIn.addEventListener('input', () => { g.simMan = Math.max(0, num(simIn.value)); drawRes(); });
  const otIn = h('input', { type: 'number', inputmode: 'numeric', value: '0', style: 'width:6em', 'aria-label': 'Otros bonos' });
  otIn.addEventListener('input', () => { g.otros = num(otIn.value); drawRes(); });
  const manual = h('div', { class: 'gn-fila' }, [h('label', null, [h('span', { class: 'fl', text: 'Total de Laboratorio' }), ltIn]), h('label', null, [h('span', { class: 'fl', text: 'Teoría Mágica' }), mtIn])]);
  const manualNota = h('p', { class: 'fh', text: 'Técnica + Forma + Inteligencia + Teoría Mágica + aura + el laboratorio (y su especialización en Objetos). Lo de abajo se suma aparte.' });
  const simConMago = h('label', null, [h('span', { class: 'fl', text: 'Hechizo similar que conoce (suma su magnitud)' }), simS]);
  const simSinMago = h('label', null, [h('span', { class: 'fl', text: 'Magnitud del hechizo similar que conoce' }), simIn]);
  // shape and material: a search over the table and a checkbox for each bonus that suits the effect
  const fymS = selectorFym({ lista: () => g.fym, tope: mt, objeto: () => g.objeto, cambia: () => drawRes() });
  const sLab = h('section', { class: 'gn-s' }, [h('h3', { text: 'Laboratorio' }),
    magoS ? h('label', null, [h('span', { class: 'fl', text: 'Mago que lo encanta' }), magoS]) : h('p', { class: 'fh', text: 'Sin una saga abierta con magos, escribe su Total de Laboratorio y su Teoría Mágica.' }),
    manual, manualNota,
    h('span', { class: 'fl', text: 'Bonos por forma y material' }), fymS.el,
    h('div', { class: 'gn-fila' }, [simConMago, simSinMago, h('label', null, [h('span', { class: 'fl', text: 'Otros bonos' }), otIn])]),
    h('p', { class: 'fh', text: 'Otros bonos: familiar, virtudes, ayudantes, la artesanía de un Verditius que lo fabrica, especialidad de Teoría Mágica… Si el efecto imita un hechizo con requisitos, súmalos aquí.' })]);
  function drawLab() {
    manual.hidden = manualNota.hidden = !!ctx;
    simConMago.hidden = !ctx; simSinMago.hidden = !!ctx;
    const L = similares();
    simS.replaceChildren(...[h('option', { value: '', text: L.length ? 'Ninguno' : ctx ? 'No conoce hechizos de ' + (g.tec && g.forma ? ABBR[g.tec] + ABBR[g.forma] : 'esa Técnica y Forma') : '—' })]
      .concat(L.map(s => h('option', { value: s.n, text: s.n + ' (' + ABBR[s.tec] + ABBR[s.forma] + ' ' + s.nivel + ', +' + Math.ceil(s.nivel / 5) + ')', selected: s.n === g.similar ? true : null }))));
    fymS.draw();
  }

  /* ---------------------------------------------------------------- 5 Nombre y descripción */
  const nIn = h('input', { type: 'text', maxlength: '80', placeholder: 'Nombre del efecto (como un hechizo)', 'aria-label': 'Nombre del efecto', autocomplete: 'off' });
  const dIn = h('textarea', { rows: '4', 'aria-label': 'Descripción', placeholder: 'Qué hace el objeto, cómo es, quién puede usarlo…' });
  nIn.value = g.n; dIn.value = g.desc;
  nIn.addEventListener('input', () => { g.n = nIn.value; });
  dIn.addEventListener('input', () => { g.desc = dIn.value; });
  const sNombre = h('section', { class: 'gn-s' }, [h('h3', { text: 'Nombre y descripción' }),
    h('label', null, [h('span', { class: 'fl', text: 'Nombre del efecto' }), nIn]), h('label', null, [h('span', { class: 'fl', text: 'Descripción' }), dIn]),
    h('p', { class: 'fh', text: FUENTE })]);

  function vistaTipo() {
    soloImb.hidden = !imbuido(); tempL.hidden = !imbuido(); usosL.hidden = cargas(); constante.hidden = cargas();
    if (!imbuido()) g.temporal = 0, tempS.value = '0';
  }

  /* ---------------------------------------------------------------- the summary, always in sight */
  const res = h('div', { class: 'gn-res', 'aria-live': 'polite' });
  function drawRes() {
    forma.ve();
    const cap = capacidad();
    capTxt.textContent = cargas() ? 'Un objeto con cargas no guarda vis: sirve cualquier material y tamaño (su forma y material siguen dando bonos).'
      : imbuido() && g.talisman && ctx ? 'Como talismán, le caben ' + cap + ' peones (su Técnica más alta + su Forma más alta), sea cual sea el material.'
        : 'Le caben ' + cap + ' peones de vis (' + (compuesto() ? (g.compSuma ? 'la suma de ' : 'el más alto de ') + partes().join(' y ') : MATERIALES[g.mat][1] + ' × ' + TAMANOS[g.tam][1]) + ')' + (imbuido() ? ', que es lo que cuesta prepararlo, en vis Vim.' : ': el vis del efecto no puede pasar de ahí.');
    res.replaceChildren();
    if (!g.tec || !g.forma) { res.appendChild(h('p', { class: 'fh', text: 'Elige el tipo de objeto, la Técnica y la Forma del efecto para empezar.' })); ok(); return; }
    const b = nivelEf(), L = nivel(), M = mods();
    res.appendChild(h('div', { class: 'gn-niv' }, [h('span', { class: 'fl', text: ABBR[g.tec] + ABBR[g.forma] + ' · ' + TIPOS.find(t => t[0] === g.tipo)[1] }), h('b', { text: L == null ? '—' : 'Nivel ' + L })]));
    if (b == null) { res.appendChild(h('p', { class: 'gn-calc', text: 'Elige un efecto de la guía (o escribe su base) para ver el nivel.' })); ok(); return; }
    res.appendChild(h('p', { class: 'gn-calc', text: 'Base ' + g.base + (magsTot() ? ' + ' + plural(magsTot(), 'magnitud', 'magnitudes') : '') + ' = ' + b + (M.length ? ' · ' + M.map(([t, v]) => t + ' +' + v).join(', ') + ' = ' + L : '') }));
    const T = lt();
    if (T.hay) res.appendChild(h('p', { class: 'fh', text: 'Total de Laboratorio: ' + T.parts.map(([t, v], i) => (i ? (v < 0 ? ' − ' : ' + ') : '') + t + ' ' + cifraParte(t, v)).join('') + ' = ' + T.total + '.' }));
    else res.appendChild(h('p', { class: 'fh', text: ctx ? '' : 'Escribe el Total de Laboratorio (paso «Laboratorio») para ver lo que cuesta.' }));
    const c = coste();
    c.lineas.forEach(t => res.appendChild(h('p', { class: 'lab-ok', text: t })));
    if (c.avisos.length) res.appendChild(h('ul', { class: 'lab-warn' }, c.avisos.map(t => h('li', { text: t }))));
    ok();
  }

  /* ---------------------------------------------------------------- what goes to the projects and to the clipboard */
  function resumenTxt() {
    const L = nivel(), c = coste(), t = TIPOS.find(x => x[0] === g.tipo)[1];
    const ef = ABBR[g.tec] + ABBR[g.forma] + (L != null ? ' ' + L : '') + (!cargas() && FRECUENCIAS[g.usos][1] ? ', ' + FRECUENCIAS[g.usos][0].toLowerCase() : '');
    const mat = cargas() ? '' : (imbuido() && g.talisman ? 'talismán' : matTxt());
    const cuesta = cargas() ? (c.cargas ? plural(c.cargas, 'carga', 'cargas') + ', sin vis' : '') : [c.estaciones ? plural(c.estaciones, 'estación', 'estaciones') : '', imbuido() && !g.abierto ? (g.talisman && ctx ? 'hasta ' : '') + capacidad() + ' peones de Vim para prepararlo' : '', c.vis ? plural(c.vis, 'peón', 'peones') + ' de ' + g.tec + ' o ' + g.forma : ''].filter(Boolean).join(', ');
    return [t, mat, ef + (g.n.trim() ? ' (' + g.n.trim() + ')' : ''), cuesta].filter(Boolean).join(' · ');
  }
  function diseno() {
    const L = nivel(), c = coste(), T = lt();
    const x = { n: g.objeto.trim(), tipo: g.tipo, capacidad: cargas() ? 0 : capacidad(),
      efecto: { n: g.n.trim(), tec: g.tec, forma: g.forma, base: g.base, alc: g.alc, dur: g.dur, obj: g.obj, comp: g.comp, nivel: L, mods: mods().map(([t, v]) => t + ' +' + v) },
      lt: T.hay ? T.total : null, vis: c.vis, estaciones: c.estaciones, resumen: resumenTxt() };
    if (!cargas()) { x.material = MATERIALES[g.mat][0]; x.tamano = TAMANOS[g.tam][0]; }
    if (imbuido() && g.talisman) x.talisman = true;
    if (formaElegida(aspG())) x.dib = g.dib;
    if (cargas() && c.cargas) x.cargas = c.cargas;
    if (g.compTxt.trim()) x.efecto.nota = g.compTxt.trim();
    if (g.guia) x.efecto.guia = g.guia;
    if (g.activacion.trim()) x.efecto.activacion = g.activacion.trim();
    if (imbuido() && TEMPORALES[g.temporal][1] > 1) x.efecto.temporal = TEMPORALES[g.temporal][0];
    if (compuesto()) x.compuesto = matTxt();
    if (g.fym.length) x.fym = g.fym.map(fymTxt);
    if (g.desc.trim()) x.desc = g.desc.trim();
    if (c.avisos.length) x.avisos = c.avisos;
    return x;
  }

  /* ---------------------------------------------------------------- the dialog */
  const secs = [sTipo, sEfecto, sMods, sLab, sNombre];
  const body = h('div', { class: 'gn' });
  const modoS = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Cómo rellenarlo' });
  [['pasos', 'Paso a paso'], ['formulario', 'Formulario']].forEach(([k, t]) => modoS.appendChild(h('button', { type: 'button', class: 'seg', 'data-m': k, 'aria-pressed': String(modo === k), onclick: () => { modo = k; store('obj:modo', k); vista(); } }, t)));
  const pasoT = h('p', { class: 'gn-paso' });
  body.append(modoS, pasoT, ...secs, res);
  const atras = h('button', { type: 'button', class: 'btn ghost' }, 'Atrás');
  const sigue = h('button', { type: 'button', class: 'btn' }, 'Siguiente');
  const copia = h('button', { type: 'button', class: 'btn ghost' }, 'Copiar');
  const proy = magos.length ? h('button', { type: 'button', class: 'btn' }, 'Añadir a los proyectos del mago') : null;
  // the finished item, straight to the covenant's armoury (a saga open and who can write in it)
  const arm = S.db && canWrite() ? h('button', { type: 'button', class: 'btn ghost', title: 'Abre el editor de la armería con el objeto puesto: allí se dice si es un arma, un escudo o una armadura, y sus valores' }, 'Añadir a la armería') : null;
  const valido = () => !!(g.objeto.trim() && g.tec && g.forma && g.base != null);
  const pasoOk = i => (i === 0 ? !!g.objeto.trim() : i === 1 ? !!(g.tec && g.forma && g.base != null) : true);
  function ok() {
    atras.hidden = modo !== 'pasos' || paso === 0;
    sigue.hidden = modo !== 'pasos' || paso === secs.length - 1;
    apaga(sigue, pasoOk(paso) ? '' : paso === 0 ? 'Escribe qué objeto es para seguir.' : 'Elige la Técnica, la Forma y el efecto base para seguir.');
    copia.hidden = modo === 'pasos' && paso < secs.length - 1;
    apaga(copia, valido() ? '' : 'Falta ' + [!g.objeto.trim() && 'el objeto', !g.tec && 'la Técnica', !g.forma && 'la Forma', g.base == null && 'el efecto base'].filter(Boolean).join(', ') + '.');
    if (proy) { proy.hidden = copia.hidden; proy.disabled = !valido() || !g.mago; proy.title = g.mago ? '' : 'Elige el mago en el paso «Laboratorio»'; }
    if (arm) { arm.hidden = copia.hidden; arm.disabled = !valido(); arm.title = copia.title; }
  }
  function vista() {
    modoS.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === modo)));
    secs.forEach((s, i) => { s.hidden = modo === 'pasos' && i !== paso; });
    pasoT.hidden = modo !== 'pasos';
    pasoT.textContent = 'Paso ' + (paso + 1) + ' de ' + secs.length + ' · ' + PASOS[paso];
    ok();
  }
  atras.addEventListener('click', () => { paso = Math.max(0, paso - 1); vista(); });
  sigue.addEventListener('click', () => { if (pasoOk(paso)) { paso = Math.min(secs.length - 1, paso + 1); vista(); const f = secs[paso].querySelector('input,select,textarea'); if (f) f.focus(); } });
  if (proy) proy.addEventListener('click', async () => {
    if (!valido() || !g.mago) return;
    proy.disabled = true;
    const r = await anadirProyecto(g.mago, 'objeto', diseno());
    if (!r) { proy.disabled = false; return; }
    destello(proy, 'hechizo');
    cerrando = true;
    close();
  });
  if (arm) arm.addEventListener('click', async () => {
    if (!valido()) return;
    const x = diseno(), e = x.efecto;
    const nota = [(e.n && e.n !== x.n ? e.n + ': ' : '') + e.tec + ' ' + e.forma + ' ' + e.nivel + ' · Alcance ' + e.alc + ' · Duración ' + e.dur + ' · Objetivo ' + e.obj + (e.mods.length ? ' · ' + e.mods.join(', ') : '') + '.',
      ej ? '«Alianzas», pág. ' + ej.pag + '.' : '', (x.desc || '').split('\n')[0]].filter(Boolean).join(' ');
    // (its editor, already filled in: whether it is a weapon, a shield or an armour, and its figures, are said there)
    const [{ openArmEditor }, { claseDeNombre }] = await Promise.all([import('./saga/armeria.js'), import('./saga/actividades.js')]);
    openArmEditor(null, Object.assign({ n: x.n, tipo: claseDeNombre(x.n), cant: 1, donde: 'En la armería', nota: nota.slice(0, 1500), nivel: e.nivel || 0 }, guardaAspecto(aspG()), x.cargas ? { cargas: x.cargas } : {}), () => { arm.disabled = true; arm.title = 'Ya está en la armería'; destello(arm, 'hechizo'); });
  });
  copia.addEventListener('click', async () => {
    const x = diseno(), e = x.efecto;
    const t = [x.n + ' · ' + TIPOS.find(y => y[0] === x.tipo)[1] + (x.material ? ' (' + x.material.toLowerCase() + ', ' + x.tamano.toLowerCase() + ')' : ''),
      (e.n ? e.n + ': ' : '') + e.tec + ' ' + e.forma + ' ' + e.nivel + ' · Alcance ' + e.alc + ' · Duración ' + e.dur + ' · Objetivo ' + e.obj + (e.mods.length ? ' · ' + e.mods.join(', ') : ''),
      e.activacion ? 'Se activa: ' + e.activacion : '', x.fym ? 'Forma y material: ' + x.fym.join('; ') : '', x.resumen, x.desc || ''].filter(Boolean).join('\n');
    try { await navigator.clipboard.writeText(t); toast('Copiado.'); } catch (err) { toast('No se pudo copiar.'); }
  });
  let cerrando = false;
  const sinGuardar = () => (g.objeto.trim() || g.n.trim() || g.desc.trim() || g.base != null) && !cerrando ? 'Hay un objeto a medias: si cierras, se pierde.' : '';
  const close = openModal('Diseñar un objeto mágico', [body], [atras, sigue, copia, arm, proy].filter(Boolean), sinGuardar);
  const card = document.querySelector('.modal-card');
  if (card) card.classList.add('gn-card');
  vistaTipo(); drawEfecto(); drawLab(); drawRes(); vista();
}

export { openEjemplos, openObjeto };
