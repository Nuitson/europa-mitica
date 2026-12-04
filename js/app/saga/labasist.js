/* Laboratorio en la mesa (libro básico, cap. VIII): los asistentes de laboratorio de la ficha de un magus (pestaña Laboratorio).
   Total y ayuda, vis, experimentación arcana, familiar, ritual de longevidad, investigar un encantamiento, hechizos de un profesor,
   aprendices, talismán y copia de textos. Las reglas y tablas están en labregla.js; los totales salen de rules.js (labTotal), con el
   laboratorio del magus. Lo que se guarda va a la ficha: pj.familiar, pj.talisman, pj.env.rit y pj.hechizos. */
import { h, fmt } from '../base.js';
import { ARTS_F, ARTS_T } from '../base.js';
import { S } from './state.js';
import { dbWrite, inp, localPut, openModal, pjsSorted, sel, stamp, toast } from './core.js';
import { abLvl, artLvl, calc, canWrite, curSeason, entriesOf, habLevel, labTotal, labTxt, manaArt, numv, pjCar, sagaAura, sgn } from './rules.js';
import { estres } from './combate.js';
import { edadEn, envDe } from './envejecimiento.js';
import { anotaInformidad } from './informidad.js';
import { FORMA_MATERIAL, MATERIALES, TAMANOS } from '../formamaterial.js';
import * as L from './labregla.js';

const simple = () => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % 10 + 1; };
const nota = t => h('p', { class: 'fh', text: t });
const salida = () => h('p', { class: 'note', 'aria-live': 'polite' });
function num(label, val, on, attrs) {
  const i = inp(val == null ? '' : String(val), v => on(v), Object.assign({ type: 'number', inputmode: 'numeric', style: 'width:5.5em', 'aria-label': label }, attrs || {}));
  return { el: h('label', { class: 'fh' }, [label + ' ', i]), i: i };
}
const ceros = d => (d.pifia ? (d.dados || []).filter(n => n === 0).length : 0);
const totalDe = (ctx, tec, forma, act) => labTotal(ctx.pj, ctx.c, tec, forma, { pjId: ctx.id, act: act });
/* un par de listas de Técnica y Forma que avisan de lo que cambie */
function tf(def, on) {
  const st = { tec: def[0], forma: def[1] };
  return { st: st, el: h('span', null, [h('label', { class: 'fh' }, ['Técnica ', sel(ARTS_T, st.tec, v => { st.tec = v; on(); }, { 'aria-label': 'Técnica' })]), ' ',
    h('label', { class: 'fh' }, ['Forma ', sel(ARTS_F, st.forma, v => { st.forma = v; on(); }, { 'aria-label': 'Forma' })])]) };
}
async function guarda(ctx, patch, msg) {
  if (!ctx.can || !ctx.id) { toast('Solo quien puede editar la saga guarda esto.'); return false; }
  const ok = await dbWrite(() => S.db.doc('personajes/' + ctx.id).update(stamp(patch)), msg);
  if (ok) { localPut('pj', ctx.id, Object.assign({}, S.pj[ctx.id], patch)); Object.assign(ctx.pj, patch); } else toast('No se pudo guardar.');
  return ok;
}
const botones = (...b) => h('div', { class: 'actions' }, b.filter(Boolean));

/* =================================================================== el hub */
function openLabAsist(pjId, panel) {
  const pj = S.pj[pjId];
  if (!pj) return;
  const ctx = { id: pjId, pj: pj, c: calc(pj, entriesOf(pjId)), can: canWrite() };
  const PAN = [['total', 'Total y ayuda', pTotal], ['vis', 'Vis', pVis], ['exp', 'Experimentación', pExp], ['fam', 'Familiar', pFam], ['long', 'Longevidad', pLong], ['inv', 'Investigar un objeto', pInv],
    ['prof', 'Aprender de un profesor', pProf], ['apr', 'Aprendices', pApr], ['tal', 'Talismán y textos', pTal]];
  const area = h('div', { class: 'mg-panel' });
  const tabs = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Asistente de laboratorio' });
  function show(k) {
    tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k ? 'true' : 'false'));
    area.replaceChildren((PAN.find(p => p[0] === k) || PAN[0])[2](ctx));
  }
  PAN.forEach(p => tabs.appendChild(h('button', { type: 'button', class: 'seg', 'data-k': p[0], onclick: () => show(p[0]) }, p[1])));
  const pie = h('p', { class: 'fh', text: 'Resumen propio de «Ars Magica» 5.ª edición, cap. VIII «Laboratorio» (Atlas Games; edición española de Holocubierta), licencia CC BY-SA 4.0. Los totales incluyen el laboratorio asignado al magus.' });
  const close = openModal('Laboratorio · ' + pj.nombre, [tabs, area, pie], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  show(PAN.some(p => p[0] === panel) ? panel : 'total');
}

/* =================================================================== Total y ayuda */
function pTotal(ctx) {
  const { pj, c } = ctx, root = h('div'), out = salida();
  const st = { ay: [], dias: 0, exp: false, riesgo: 0, dado: 0, niv: '' }, par = tf(['Creo', 'Vim'], draw);
  const lid = habLevel(c, 'Liderazgo');
  const lista = h('div'), pjsSel = pjsSorted(false).filter(p => p._id !== ctx.id);
  function draw() {
    lista.replaceChildren(...st.ay.map((a, i) => h('div', { class: 'fld-row' }, [h('b', { text: a.n }), num('Inteligencia', a.int, v => { a.int = numv(v); draw2(); }).el, num('Teoría Mágica', a.tm, v => { a.tm = numv(v); draw2(); }).el,
      h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar a ' + a.n, onclick: () => { st.ay.splice(i, 1); draw(); } }, '×')])));
    draw2();
  }
  function draw2() {
    const T = totalDe(ctx, par.st.tec, par.st.forma, ['Hechizos', 'Objetos', 'Textos']), ayuda = st.ay.reduce((s, a) => s + L.ayudaDe(a.int, a.tm), 0);
    const pen = L.penDistraccion(st.dias), ex = st.exp ? st.dado + st.riesgo : 0;
    const fin = T.total + ayuda + (pen || 0) * -1 + ex, otros = ayuda - (pen || 0) + ex, niv = st.niv.split(/[,+\s]+/).map(Number).filter(n => n > 0), suma = niv.reduce((s, n) => s + n, 0);
    out.textContent = pen === null ? 'Más de 20 días perdidos: pierde la sincronía con los ciclos celestes y no puede hacer ninguna actividad de laboratorio esta estación.'
      : 'Total de Laboratorio de ' + par.st.tec + ' ' + par.st.forma + ': ' + labTxt(T) + (ayuda ? '; ayudantes ' + sgn(ayuda) : '') + (pen ? '; distracciones −' + pen : '') + (ex ? '; experimentación ' + sgn(ex) : '') + ' = ' + fin + '. Para el reparto de la estación, apunta en «Otros bonos»: ' + sgn(otros) + '.'
        + (st.ay.length > Math.max(1, lid) ? ' Tiene más ayudantes (' + st.ay.length + ') de los que su Liderazgo (' + lid + ') le deja dirigir (' + L.maxAyudantes(lid) + ').' : '')
        + (suma ? ' Varias actividades en la estación (mismo tipo, misma Técnica y Forma): ' + suma + ' niveles en total' + (suma > fin ? ', más de lo que le da el Total.' : ': el Total llega.') : '');
  }
  const add = sel([['', 'Añadir un ayudante de la saga…']].concat(pjsSel.map(p => [p._id, p.nombre + (p.tipo ? ' (' + p.tipo + ')' : '')])), '', v => {
    const p = S.pj[v]; if (!p) return; const cc = calc(p, entriesOf(v));
    st.ay.push({ n: p.nombre, int: numv(pjCar(p).Inteligencia), tm: habLevel(cc, 'Teoría Mágica') }); draw();
  }, { 'aria-label': 'Ayudante' });
  const man = h('button', { type: 'button', class: 'btn ghost' }, 'Ayudante a mano');
  man.addEventListener('click', () => { st.ay.push({ n: 'Ayudante', int: 0, tm: 1 }); draw(); });
  const dado = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar el dado simple');
  dado.addEventListener('click', () => { st.dado = simple(); dado.textContent = 'Dado simple: ' + st.dado; draw2(); });
  root.append(nota('Cualquiera con El Don y Teoría Mágica 1 o más puede ayudar en una actividad que use la Teoría Mágica: suma su Inteligencia + Teoría Mágica (si es negativo, estorba). Un ayudante con una Virtud apropiada (Genio Inventivo…) también suma lo suyo. Más de un ayudante solo si el magus tiene Liderazgo (tantos como su puntuación; con un familiar, uno más). Los aprendices están obligados a ayudar. Los ayudantes ganan puntos de exposición, normalmente en Teoría Mágica.'),
    h('div', { class: 'fld-row' }, [par.el]), h('p', { class: 'fl', text: 'Ayudantes' }), lista, h('div', { class: 'fld-row' }, [add, man]),
    h('div', { class: 'fld-row' }, [num('Días perdidos en la estación', 0, v => { st.dias = Math.max(0, numv(v)); draw2(); }).el,
      h('label', { class: 'chk' }, [h('input', { type: 'checkbox', onchange: ev => { st.exp = ev.target.checked; draw2(); } }), h('span', { text: 'Experimenta' })]),
      h('label', { class: 'fh' }, ['riesgo ', sel([[0, '0'], [1, '+1'], [2, '+2'], [3, '+3']], 0, v => { st.riesgo = numv(v); draw2(); }, { 'aria-label': 'Modificador de riesgo' })]), dado]),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Niveles de varias actividades, separados por comas ', inp('', v => { st.niv = v; draw2(); }, { placeholder: 'p. ej. 5, 10, 15', style: 'width:11em' })])]), out,
    nota('Hasta 10 días perdidos en la estación no cuestan nada (se recuperan trabajando más). Desde 11, −10 al Total más 2 por cada día de más (tope −30 con 20 días); con más de 20 no se puede hacer nada. Varias actividades en una estación han de ser del mismo tipo y de la misma Técnica y Forma: se suman sus niveles y se aplica el Total a la suma. Si experimenta, el dado simple y el modificador de riesgo se suman al Total.'));
  draw();
  return root;
}

/* =================================================================== Vis */
function pVis(ctx) {
  const { c } = ctx, root = h('div'), tm = habLevel(c, 'Teoría Mágica');
  const T = totalDe(ctx, 'Creo', 'Vim', ['Extracción de vis']), lim = L.limiteVis(tm);
  const mat = { m: 0, t: 0 }, cap = h('p', { class: 'note', 'aria-live': 'polite' });
  const dibuja = () => { const pt = MATERIALES[mat.m][1], mu = TAMANOS[mat.t][1]; cap.textContent = MATERIALES[mat.m][0] + ' ' + TAMANOS[mat.t][0].toLowerCase() + ': caben ' + pt * mu + ' peones (' + pt + ' × ' + mu + '). Para prepararlo para encantarlo, los mismos peones, de Vim.'; };
  root.append(h('h4', { class: 'sh-rub', text: 'Extracción de vis' }),
    h('p', { class: 'note', text: 'En un aura mágica, una estación extrayendo vis da un peón de Vim por cada 10 puntos o fracción del Total de Laboratorio de Creo Vim (' + labTxt(T) + '): ' + L.extraccion(T.total) + ' ' + (L.extraccion(T.total) === 1 ? 'peón' : 'peones') + '.' }),
    h('h4', { class: 'sh-rub', text: 'Fijar una Conexión Arcana' }),
    nota('Una Conexión Arcana activa al empezar la estación se hace permanente con una estación de trabajo y un peón de vis Vim (no hace falta que siga activa durante la estación). Sirve para el multiplicador de Penetración (imperecedera: +4).'),
    h('h4', { class: 'sh-rub', text: 'Transferencia de vis' }),
    nota('Cambia la vis en bruto de un material a otro en un día (de amanecer a amanecer), mientras hace otras tareas de laboratorio. Solo cambia el contenedor, no el Arte de la vis. Un objeto abierto para encantar no puede contener vis transferida. La capacidad máxima es la de la tabla de Material y Tamaño:'),
    h('div', { class: 'fld-row' }, [sel(MATERIALES.map((m, i) => [i, m[0] + ' (' + m[1] + ')']), 0, v => { mat.m = Number(v); dibuja(); }, { 'aria-label': 'Material' }), sel(TAMANOS.map((m, i) => [i, m[0] + ' ×' + m[1] + ' (' + m[2] + ')']), 0, v => { mat.t = Number(v); dibuja(); }, { 'aria-label': 'Tamaño' })]), cap,
    h('h4', { class: 'sh-rub', text: 'Uso de vis en el laboratorio' }),
    h('p', { class: 'note', text: 'Con Teoría Mágica ' + tm + ', no puede usar más de ' + lim + ' peones de vis por estación en sus actividades de laboratorio (preparar objetos, imbuir efectos, vincular familiares…). Pasado el límite, hasta la estación siguiente.' }));
  dibuja();
  return root;
}

/* =================================================================== Experimentación arcana */
function pExp(ctx) {
  const { pj, c, id } = ctx, root = h('div'), per = numv(pjCar(pj)['Percepción']);
  const st = { riesgo: 0, aura: Math.max(0, numv(sagaAura())), nivel: 0, hist: [] }, log = h('ul', { class: 'ef-list', 'aria-live': 'polite' }), b = h('button', { type: 'button', class: 'btn' }, 'Tirar en la tabla de Resultados Extraordinarios');
  const linea = (t, z) => {
    const li = h('li', { text: t });
    if (z && ctx.can && id) { const a = h('button', { type: 'button', class: 'btn ghost' }, 'Anotar ' + z + (z === 1 ? ' punto' : ' puntos') + ' de Informidad'); a.addEventListener('click', async () => { a.disabled = true; if (!(await anotaInformidad(id, z, 'Experimentación arcana'))) a.disabled = false; }); li.appendChild(a); }
    log.appendChild(li);
  };
  function tira(prof) {
    const dados = 1 + st.riesgo + st.aura, d = estres(Math.max(1, dados)), tir = d.pifia ? null : d.v + st.riesgo, f = L.filaExtra(tir, d.pifia);
    const cab = 'Dado ' + d.txt + (st.riesgo ? ' + riesgo ' + st.riesgo : '') + (tir != null ? ' = ' + tir : '') + ' → ' + f.n + '. ';
    if (f.k === 'pifia') { const v = simple() + st.riesgo - per, z = ceros(d); linea(cab + 'Desastre (dado simple ' + (v + per - st.riesgo) + ' + riesgo ' + st.riesgo + ' − Percepción ' + per + ' = ' + v + '): ' + L.desastre(v) + (v >= 9 && v <= 10 ? ' Ceros de la pifia: ' + z + '.' : ''), v >= 9 && v <= 10 ? z : 0); if (v >= 11 && prof < 3) { tira(prof + 1); tira(prof + 1); } }
    else if (f.k === 'sec') linea(cab + L.secundario(simple()));
    else if (f.k === 'mod') linea(cab + L.modificado(simple() + st.riesgo));
    else if (f.k === 'desc') { const v = simple() + st.riesgo; linea(cab + 'Descubrimiento (' + v + '): ' + L.descubrimiento(v)); if (v >= 10 && prof < 3) { const v1 = simple() + st.riesgo, v2 = simple() + st.riesgo; linea('  Y dos descubrimientos más: ' + L.descubrimiento(v1) + ' / ' + L.descubrimiento(v2)); } }
    else if (f.k === 'dos') { linea(cab + 'Tira dos veces más.'); if (prof < 3) { tira(prof + 1); tira(prof + 1); } else linea('  (Basta de tiradas: que el narrador decida.)'); }
    else linea(cab + (L.TEXTO_FILA[f.k] || ''));
  }
  b.addEventListener('click', () => tira(0));
  const clr = h('button', { type: 'button', class: 'btn ghost' }, 'Empezar de nuevo');
  clr.addEventListener('click', () => log.replaceChildren());
  root.append(nota('Al empezar la estación puedes experimentar: sumas un dado simple al Total de Laboratorio (más el modificador de riesgo, de +1 a +3, si fuerzas los límites) y tiras un dado de estrés en la tabla de Resultados Extraordinarios en cada estación del proyecto. El modificador de riesgo se suma a todas las tiradas de la tabla y da tantos dados de pifia extra; además, un dado de pifia más por cada punto de aura mágica. Si el proyecto dura varias estaciones, los resultados se acumulan y se aplican a todo él.'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Modificador de riesgo ', sel([[0, '0'], [1, '+1'], [2, '+2'], [3, '+3']], 0, v => { st.riesgo = numv(v); }, { 'aria-label': 'Modificador de riesgo' })]), num('Aura mágica', st.aura, v => { st.aura = Math.max(0, numv(v)); }).el, num('Nivel del hechizo o efecto', 0, v => { st.nivel = numv(v); }).el]),
    botones(b, clr), log,
    nota('Sin beneficios: calcula de nuevo el Total sin el dado ni el riesgo; si ya no llega, el proyecto se abandona. Completo fracaso: pierdes la estación (con un familiar u objeto, dado simple: un 0 lo destruye). ' + L.REINVENTAR),
    h('details', { class: 'vdr' }, [h('summary', { text: 'Según la actividad' }), h('ul', null, [
      'Inventar un hechizo: si con el dado simple el Total no supera el nivel, no se inventa y se sigue tirando en la tabla; puedes volver a intentarlo la estación siguiente.',
      'Objetos mágicos: si el Total no basta, pierdes toda la vis y sigues tirando en la tabla. Un efecto defectuoso sigue «ocupando espacio» en el objeto.',
      'Ritual de Longevidad: el dado simple aumenta su potencia; si sale defectuoso, un segundo ritual lo sobrescribe (otra estación).',
      'Investigar un objeto: el dado simple se suma a todas las tiradas; aunque no llegue, tiras en la tabla. El objeto puede dañarse o destruirse, salvo que el poder que lo protege (su Resistencia Mágica o un hechizo) supere tu Total.',
      'Familiar: un magus tendría que estar loco para experimentar al vincularlo: un error puede corromper el vínculo.'].map(t => h('li', { text: t })))]));
  return root;
}

/* =================================================================== Familiar */
function pFam(ctx) {
  const { pj, c } = ctx, root = h('div'), f0 = pj.familiar || {};
  const f = { n: f0.n || '', poder: numv(f0.poder), tam: numv(f0.tam), tec: f0.tec || 'Rego', forma: f0.forma || 'Animal', lazos: Object.assign({ oro: 0, plata: 0, bronce: 0 }, f0.lazos || {}), vis: numv(f0.vis), poderes: (f0.poderes || []).map(x => Object.assign({}, x)), extra: 0 };
  const out = salida(), lz = salida(), pod = h('div'), par = tf([f.tec, f.forma], () => { f.tec = par.st.tec; f.forma = par.st.forma; draw(); });
  function draw() {
    f.tec = par.st.tec; f.forma = par.st.forma;
    const T = totalDe(ctx, f.tec, f.forma, ['Familiar']), tot = T.total + f.extra, niv = L.nivelFamiliar(f.poder, f.tam), vis = L.costeFamiliar(tot), cl = L.costeLazos(f.lazos);
    out.textContent = 'Total de Laboratorio de ' + f.tec + ' ' + f.forma + ': ' + labTxt(T) + (f.extra ? ' ' + sgn(f.extra) + ' = ' + tot : '') + '. Nivel del encantamiento: 25 + Poder ' + f.poder + ' + 5 × Tamaño ' + f.tam + ' = ' + niv + '. '
      + (tot >= niv ? 'Lo vincula en una estación, con ' + vis + (vis === 1 ? ' peón' : ' peones') + ' de ' + f.tec + ' o ' + f.forma + ' (un peón por cada 5 puntos del Total).' : 'No llega: su Total no alcanza el nivel.');
    lz.textContent = 'Lazos: oro ' + f.lazos.oro + ', plata ' + f.lazos.plata + ', bronce ' + f.lazos.bronce + ' cuestan ' + cl + ' de los ' + tot + ' puntos del Total' + (cl > tot ? ': se pasa.' : ', le quedan ' + (tot - cl) + '.')
      + ' Fortalecerlos después (una estación) cuesta ' + L.fortalecerVis(tot, f.vis || vis) + ' peones más de los ' + (f.vis || vis) + ' gastados al vincularlo.';
    pod.replaceChildren(...f.poderes.map((p, i) => h('div', { class: 'fld-row' }, [h('b', { text: p.n || 'Poder' }), h('small', { class: 'fh', text: (p.tec || '') + ' ' + (p.forma || '') + ', nivel ' + p.nivel + ': +' + L.bonoVinculo(f.tec, f.forma, p.tec, p.forma) + ' al Total al imbuirlo' }),
      h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar el poder', onclick: () => { f.poderes.splice(i, 1); draw(); } }, '×')])));
  }
  const lazo = k => h('label', { class: 'fh' }, ['Lazo de ' + k + ' ', sel([0, 1, 2, 3, 4, 5].map(n => [n, '+' + n + ' (' + L.COSTE_LAZO[n] + ')']), f.lazos[k], v => { f.lazos[k] = Number(v); draw(); }, { 'aria-label': 'Lazo de ' + k })]);
  const np = { n: '', tec: 'Muto', forma: 'Animal', nivel: '' };
  const addP = h('button', { type: 'button', class: 'btn ghost' }, 'Añadir el poder');
  addP.addEventListener('click', () => { if (!np.n.trim()) { toast('Escribe qué poder es.'); return; } f.poderes.push({ n: np.n.trim(), tec: np.tec, forma: np.forma, nivel: numv(np.nivel) }); draw(); });
  const guardar = h('button', { type: 'button', class: 'btn' }, 'Guardar el familiar en la ficha');
  guardar.addEventListener('click', async () => {
    guardar.disabled = true;
    const tot = totalDe(ctx, f.tec, f.forma, ['Familiar']).total + f.extra;
    await guarda(ctx, { familiar: { n: f.n.trim(), poder: f.poder, tam: f.tam, tec: f.tec, forma: f.forma, lazos: f.lazos, vis: f.vis || L.costeFamiliar(tot), poderes: f.poderes } }, 'Familiar guardado');
    guardar.disabled = false;
  });
  root.append(nota('Un familiar es una bestia inherentemente mágica que ha trabado amistad con el magus. Hace falta que se admiren y confíen de verdad (no vale coaccionarlo); si sus naturalezas chocan, lo rechaza. Se elige Técnica y Forma que casen con el animal (Animal y Vim valen siempre; Aquam para los acuáticos, Auram para las aves…). Solo se puede tener uno.'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Nombre ', inp(f.n, v => { f.n = v; }, { style: 'width:10em', 'aria-label': 'Nombre del familiar' })]), num('Poder Mágico', f.poder, v => { f.poder = numv(v); draw(); }).el, num('Tamaño', f.tam, v => { f.tam = numv(v); draw(); }).el, num('otros bonos al Total', 0, v => { f.extra = numv(v); draw(); }).el]),
    h('div', { class: 'fld-row' }, [par.el]), out, h('div', { class: 'fld-row' }, [lazo('oro'), lazo('plata'), lazo('bronce')]), lz,
    h('ul', null, Object.keys(L.LAZOS).map(k => h('li', { text: L.LAZOS[k] }))),
    h('h4', { class: 'sh-rub', text: 'Poderes imbuidos en el vínculo' }),
    nota('Es una actividad de laboratorio como imbuir un objeto, con cinco excepciones: no hay límite de poderes; no se suman los efectos ya imbuidos, sino +5 si el efecto comparte una Técnica o Forma del vínculo (+10 si las dos); varios poderes de la misma Técnica y Forma en una estación si suman la mitad del Total; el objetivo es el magus, el familiar o ambos; y el Misterio Verditius no suma. Cuesta un peón por cada 10 niveles, de la Técnica o la Forma del efecto.'),
    pod, h('div', { class: 'fld-row' }, [inp('', v => { np.n = v; }, { placeholder: 'Poder (comunicación mental…)', style: 'width:12em', 'aria-label': 'Poder' }), sel(ARTS_T, np.tec, v => { np.tec = v; }, { 'aria-label': 'Técnica del poder' }), sel(ARTS_F, np.forma, v => { np.forma = v; }, { 'aria-label': 'Forma del poder' }), num('nivel', '', v => { np.nivel = v; }).el, addP]),
    nota('Ejemplos del libro: comunicación verbal (Muto Animal, nivel 20), mental (Creo Mentem, 14 o 15), cambiaformas (25), sentidos compartidos (Intellego Mentem, 30), localización (4), aura de fuego (25 + daño), garras de acero (35).'),
    nota(L.FAMILIAR_EN_JUEGO), ctx.can ? botones(guardar) : null);
  draw();
  return root;
}

/* =================================================================== Ritual de Longevidad */
function pLong(ctx) {
  const { pj, c } = ctx, root = h('div'), out = salida(), anio = numv(S.estado && S.estado.anio);
  const st = { para: 'propio', extra: 0, dado: 0, bonus: 0, edad: edadEn(pj, anio) || 35 };
  function draw() {
    const T = totalDe(ctx, 'Creo', 'Corpus', ['Longevidad']), tot = T.total + st.extra + st.dado + st.bonus, mundano = st.para === 'mundano';
    const b = L.bonoLongevidad(tot, mundano), vis = L.costeLongevidad(st.edad, st.extra);
    out.textContent = 'Total de Laboratorio de Creo Corpus: ' + labTxt(T) + (st.extra ? ' + ' + st.extra + ' (vis extra)' : '') + (st.dado ? ' + ' + st.dado + ' (experimentación)' : '') + (st.bonus ? ' ' + sgn(st.bonus) : '') + ' = ' + tot + '. '
      + (st.para !== 'propio' && tot < 30 ? 'Para hacerlo para otro hace falta un Total de Creo Corpus de 30 y no llega. ' : '') + 'Resta ' + b + ' a las tiradas de envejecimiento (' + (mundano ? 'uno por cada 10 puntos, por ser un mundano' : 'uno por cada 5 puntos') + ') hasta la próxima crisis por la edad. Vis: ' + vis + (vis === 1 ? ' peón' : ' peones') + ' (' + Math.ceil(st.edad / 5) + ' por los ' + st.edad + ' años' + (st.extra ? ' y ' + st.extra + ' de más' : '') + ').';
    apunta.disabled = !ctx.can || st.para !== 'propio';
    apunta._b = b;
  }
  const apunta = h('button', { type: 'button', class: 'btn' }, 'Apuntar el ritual en su envejecimiento');
  apunta.addEventListener('click', async () => { apunta.disabled = true; if (await guarda(ctx, { env: Object.assign({}, envDe(pj), { rit: { mod: apunta._b } }) }, 'Ritual de Longevidad apuntado: −' + apunta._b + ' al envejecer')) draw(); else apunta.disabled = false; });
  const dado = h('button', { type: 'button', class: 'btn ghost' }, 'Experimentar: dado simple');
  dado.addEventListener('click', () => { st.dado = simple(); dado.textContent = 'Experimentación: +' + st.dado; draw(); });
  root.append(nota('Una estación, con el destinatario presente (puede ayudar en el laboratorio). Deja un producto repetible (una poción, un bautismo, un humo, un fuego) y al magus estéril. Dura hasta que sufra una crisis por la edad; entonces se repite el producto con el Texto de Laboratorio (solo cuesta la vis, no tiempo), o se reinventa. Si el ritual falla y envejece antes de hacer otro, sufre todos los efectos de la edad y no pierde los Puntos de Envejecimiento ni la Decrepitud ganados. Vis normal: Creo, Corpus y Vim (con permiso del narrador, la vis con la que sus capacidades estén muy ligadas).'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Para ', sel([['propio', 'sí mismo'], ['magus', 'otro magus o personaje con Habilidades sobrenaturales'], ['mundano', 'un mundano']], 'propio', v => { st.para = v; draw(); }, { 'aria-label': 'Destinatario' })]),
      num('Edad del destinatario', st.edad, v => { st.edad = Math.max(0, numv(v)); draw(); }).el, num('Vis extra (+1 al Total cada peón; la primera vez)', 0, v => { st.extra = Math.max(0, numv(v)); draw(); }, { style: 'width:4.5em' }).el, num('Otros bonos', 0, v => { st.bonus = numv(v); draw(); }).el, dado]),
    out, botones(ctx.can ? apunta : null));
  draw();
  return root;
}

/* =================================================================== Investigar un encantamiento */
function pInv(ctx) {
  const { c } = ctx, root = h('div'), out = salida();
  const st = { niv: '', exp: false };
  const b = h('button', { type: 'button', class: 'btn' }, 'Investigar (una estación)');
  b.addEventListener('click', () => {
    const niveles = st.niv.split(/[,\s]+/).map(Number).filter(n => n > 0).sort((a, z) => a - z), T = totalDe(ctx, 'Intellego', 'Vim', ['Hechizos']);
    if (!niveles.length) { out.textContent = 'Escribe los niveles de los poderes del objeto (el narrador los sabe). Un objeto que funciona como talismán cuenta como nivel 20.'; return; }
    const partes = [];
    let hallados = 0, fin = '';
    for (let i = 0; i < niveles.length; i++) {
      const d = estres(1), ex = st.exp ? simple() : 0, t = d.pifia ? 0 : T.total + d.v + ex;
      if (d.pifia) { fin = 'Pifia en la investigación (' + d.txt + '): puedes haber malinterpretado un poder, equivocado su activación o perturbado el objeto y activado sus poderes. Si sobrevives, la estación termina; lo identificas bien la siguiente.'; partes.push('poder de nivel ' + niveles[i] + ': pifia'); break; }
      partes.push('poder de nivel ' + niveles[i] + ': ' + T.total + ' + dado ' + d.v + (ex ? ' + ' + ex : '') + ' = ' + t + (t > niveles[i] ? ' → lo descubres' : ' → no'));
      if (t > niveles[i]) hallados++; else { fin = 'No encuentras más: o no hay más poderes, o tu Total no llega al siguiente. No puedes volver a tirar esta estación.'; break; }
    }
    out.textContent = 'Total de Laboratorio de Intellego Vim: ' + labTxt(T) + '. ' + partes.join('; ') + '. Descubres ' + hallados + ' de ' + niveles.length + '. ' + fin;
  });
  root.append(nota('Investigar un encantamiento ajeno lleva una estación: se inspecciona el objeto, se estudian su Forma y Técnica con Intellego y se prueba cómo se comporta con otra magia. Se descubren los poderes del más débil al más fuerte: tiras el Total de Laboratorio de Intellego Vim más un dado de estrés contra el nivel del más débil (con todas sus modificaciones); si lo superas, tiras para el siguiente, y así mientras aciertes. Con Vestir el Hechizo (Centinela) un magus protege el objeto: no se detecta en el estudio preliminar.'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Niveles de los poderes ', inp('', v => { st.niv = v; }, { placeholder: 'p. ej. 10, 20, 30', style: 'width:11em' })]),
      h('label', { class: 'chk' }, [h('input', { type: 'checkbox', onchange: ev => { st.exp = ev.target.checked; } }), h('span', { text: 'Experimenta (suma un dado simple a cada tirada; ve a la pestaña Experimentación para la tabla)' })])]), botones(b), out);
  return root;
}

/* =================================================================== Aprender hechizos de un profesor */
function pProf(ctx) {
  const { pj, c, id } = ctx, root = h('div'), out = salida(), listaE = h('div');
  const magos = pjsSorted(false).filter(p => p._id !== id && /^(Magus|Maga|Aprendiz)$/.test(p.tipo || ''));
  const st = { prof: '', filas: [{ n: '', tec: 'Creo', forma: 'Ignem', nivel: '' }] };
  const tAl = (t, f) => totalDe(ctx, t, f, ['Hechizos']).total;
  const tProf = (t, f) => { const p = S.pj[st.prof]; return p ? labTotal(p, calc(p, entriesOf(st.prof)), t, f, { pjId: st.prof, act: ['Hechizos'] }).total : 0; };
  function draw() {
    listaE.replaceChildren(...st.filas.map((r, i) => h('div', { class: 'fld-row' }, [inp(r.n, v => { r.n = v; upd(); }, { placeholder: 'Hechizo', style: 'width:11em', 'aria-label': 'Hechizo' }), sel(ARTS_T, r.tec, v => { r.tec = v; upd(); }, { 'aria-label': 'Técnica' }), sel(ARTS_F, r.forma, v => { r.forma = v; upd(); }, { 'aria-label': 'Forma' }),
      num('nivel', r.nivel, v => { r.nivel = v; upd(); }, { style: 'width:4.5em' }).el, h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar el hechizo', onclick: () => { st.filas.splice(i, 1); draw(); } }, '×')])));
    upd();
  }
  function upd() {
    if (!st.prof) { out.textContent = 'Elige al profesor.'; return; }
    const filas = st.filas.map(r => ({ nom: r.n, tec: r.tec, forma: r.forma, nivel: numv(r.nivel) })), rv = L.revisaProfesor(filas, tProf, tAl);
    out.textContent = 'Niveles esta estación: ' + rv.total + ' (máximo: el Total más alto aplicable del profesor, ' + rv.mejor + '). ' + (rv.av.length ? rv.av.join(' ') : 'Todo cuadra: lo aprende en una estación.');
  }
  const add = h('button', { type: 'button', class: 'btn ghost' }, 'Otro hechizo');
  add.addEventListener('click', () => { st.filas.push({ n: '', tec: 'Creo', forma: 'Ignem', nivel: '' }); draw(); });
  const pasa = h('button', { type: 'button', class: 'btn' }, 'Añadir los hechizos a su ficha');
  pasa.addEventListener('click', async () => {
    const nuevos = st.filas.filter(r => r.n.trim() && numv(r.nivel) > 0).map(r => ({ n: r.n.trim(), tec: r.tec, forma: r.forma, nivel: String(numv(r.nivel)) }));
    if (!nuevos.length) { toast('Pon el nombre y el nivel de cada hechizo.'); return; }
    pasa.disabled = true;
    if (await guarda(ctx, { hechizos: (pj.hechizos || []).concat(nuevos) }, nuevos.length + (nuevos.length === 1 ? ' hechizo añadido' : ' hechizos añadidos'))) { st.filas = [{ n: '', tec: 'Creo', forma: 'Ignem', nivel: '' }]; draw(); }
    pasa.disabled = false;
  });
  root.append(nota('Un magus que dedique una estación a enseñar puede darte tantos niveles de hechizos como su Total de Laboratorio más alto aplicable; de una Técnica y Forma, como mucho su Total en esa combinación. Ningún hechizo puede pasar de tu Total de Laboratorio en su Técnica y Forma. Aunque te guíe un profesor, es tu Impronta la que sale en tu versión. (Para aprender de un texto de la biblioteca, usa el reparto de la estación.)'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Profesor ', sel([['', 'Elige…']].concat(magos.map(p => [p._id, p.nombre])), '', v => { st.prof = v; upd(); }, { 'aria-label': 'Profesor' })])]), listaE, botones(add), out, botones(ctx.can ? pasa : null));
  draw();
  return root;
}

/* =================================================================== Aprendices */
function pApr(ctx) {
  const { pj, c } = ctx, root = h('div'), bus = salida(), intro = salida();
  const per = numv(pjCar(pj)['Percepción']);
  const b1 = h('button', { type: 'button', class: 'btn' }, 'Buscar un aprendiz (una estación)');
  b1.addEventListener('click', () => {
    const d = estres(1), t = d.pifia ? 0 : d.v + per;
    bus.textContent = 'Dado ' + d.txt + ' + Percepción ' + sgn(per) + ' = ' + t + ': ' + (d.pifia ? 'pifia: crees haber encontrado un buen candidato, pero te equivocas o un poder rival se lo ha llevado y te deja a uno de sus siervos.' : t >= 12 ? 'encuentras un candidato (con El Don, de siete años o más y, por lo general, menos de veinte).' : 'no encuentras a nadie esta estación.');
  });
  const arts = ARTS_T.concat(ARTS_F), bajas = arts.filter(a => artLvl(ctx.c.arts[a]) + manaArt(ctx.c, a) < 5);
  const pw = [], T = totalDe(ctx, 'Intellego', 'Vim', ['Hechizos']), lst = h('div');
  function dibuja() {
    lst.replaceChildren(...pw.map((p, i) => h('div', { class: 'fld-row' }, [num('Puntuación de la Habilidad (0 si no tiene)', p.hab, v => { p.hab = numv(v); eval1(); }).el,
      h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: p.mayor ? true : null, onchange: ev => { p.mayor = ev.target.checked; eval1(); } }), h('span', { text: 'Viene de una Virtud Mayor' })]),
      h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar', onclick: () => { pw.splice(i, 1); dibuja(); } }, '×')])));
    eval1();
  }
  function eval1() {
    const r = L.introduceAprendiz(T.total, pw);
    intro.textContent = 'Total de Laboratorio de Intellego Vim: ' + labTxt(T) + '. ' + r.txt + (bajas.length ? ' Atención: tiene menos de 5 en ' + bajas.join(', ') + ': el aprendiz gana una Deficiencia en cada una (delito menor ante el Tribunal y gran rechazo social).' : ' Tiene 5 o más en todas las Artes: no hay Deficiencias por su culpa.');
  }
  const addP = h('button', { type: 'button', class: 'btn ghost' }, 'El aprendiz tiene un poder sobrenatural no hermético');
  addP.addEventListener('click', () => { pw.push({ hab: 0, mayor: false }); dibuja(); });
  root.append(h('h4', { class: 'sh-rub', text: 'Encontrar un aprendiz' }), nota('Cada estación buscando: Percepción + dado de estrés, 12 o más. Con pifia, te equivocas o te lo quita un rival. Debe tener El Don, siete años como poco y casi siempre menos de veinte.'), botones(b1), bus,
    h('h4', { class: 'sh-rub', text: 'Introducirlo en las Artes' }),
    nota('El magus lo reclama al empezar la estación en que lo introduce en las Artes (cuenta como la primera de su enseñanza obligatoria de una estación al año). Esa estación no enseña nada más: el aprendiz gana 0 en las quince Artes. Antes solo se puede enseñar Teoría Mágica y otras Habilidades. Si el aprendiz ya tiene Habilidades o poderes sobrenaturales no herméticos, hace falta un Total de Intellego Vim suficiente (5 × la puntuación, y al menos 10 si es de una Virtud Menor o 30 si es de una Mayor; sin Habilidad, 10 o 30). Con el Total igual o algo mayor, esas Habilidades se pierden; con el doble, se conservan o se convierten en una Virtud Hermética.'),
    lst, botones(addP), intro,
    h('h4', { class: 'sh-rub', text: 'Durante el aprendizaje' }),
    nota('Debe dedicarle al menos una estación al año de enseñanza directa; puede dejar que otros le enseñen o que estudie con libros. Debe extenderle su Parma Magica (sin ella, −3 a todo por el Don; con Parma 3 o menos, no le da Resistencia pero amortigua el Don). Su Inteligencia + Teoría Mágica se suman a tu Total de Laboratorio como ayudante (panel «Total y ayuda»). Un Bonisagus puede reclamar el aprendiz de otro; herirlo es una grave afrenta a su maestro. Si lo mantienes solo como ayudante sin enseñarle, el Tribunal te lo reclamará.'),
    h('h4', { class: 'sh-rub', text: 'El Desafío del aprendiz' }),
    nota('Al final, por lo normal, a los quince años. Lo establece el maestro para demostrar que merece ser magus. Si fracasa sigue como aprendiz, tradicionalmente un año más. Tras tres fracasos, los Quaesitores fijan el cuarto y los siguientes (más sencillos, solo competencias básicas); fracasar repetidas veces da fama de incompetente.'));
  dibuja();
  return root;
}

/* =================================================================== Talismán y copia de textos */
function pTal(ctx) {
  const { pj, c } = ctx, root = h('div'), t0 = pj.talisman || {}, tal = { n: t0.n || '', sint: (t0.sint || []).map(x => Object.assign({}, x)) }, lst = h('div');
  const el = { o: 0, i: 0 };
  function draw() {
    lst.replaceChildren(...tal.sint.map((s, i) => h('div', { class: 'fld-row' }, [h('b', { text: '+' + s.b }), h('span', { text: s.para + ' (' + s.obj + ')' }),
      h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar la sintonización', onclick: () => { tal.sint.splice(i, 1); draw(); } }, '×')])));
    if (!tal.sint.length) lst.appendChild(nota('Sin sintonizaciones todavía.'));
  }
  const entradas = () => FORMA_MATERIAL[el.o][1];
  const tipos = sel(FORMA_MATERIAL.map((x, i) => [i, x[0]]), 0, v => { el.o = Number(v); el.i = 0; efectos.replaceChildren(...opcs()); }, { 'aria-label': 'Forma o material del talismán' });
  const opcs = () => entradas().map((e, i) => h('option', { value: String(i), text: '+' + e[0] + ' ' + e[1] }));
  const efectos = h('select', { 'aria-label': 'Sintonización' }, opcs());
  efectos.addEventListener('change', () => { el.i = Number(efectos.value); });
  const add = h('button', { type: 'button', class: 'btn ghost' }, 'Añadir la sintonización');
  add.addEventListener('click', () => { const e = entradas()[el.i]; if (!e) return; tal.sint.push({ b: e[0], para: e[1], obj: FORMA_MATERIAL[el.o][0] }); draw(); });
  const guardar = h('button', { type: 'button', class: 'btn' }, 'Guardar el talismán');
  guardar.addEventListener('click', async () => { guardar.disabled = true; await guarda(ctx, { talisman: { n: tal.n.trim(), sint: tal.sint } }, 'Talismán guardado'); guardar.disabled = false; });
  const lat = habLevel(c, 'Latín'), esc = habLevel(c, 'Profesión: Escriba');
  const tec = Math.max(...ARTS_T.map(a => artLvl(c.arts[a]) + manaArt(c, a))), fo = Math.max(...ARTS_F.map(a => artLvl(c.arts[a]) + manaArt(c, a)));
  root.append(h('h4', { class: 'sh-rub', text: 'Talismán' }),
    nota('Armonizar un objeto como talismán lleva una estación, con cualquier Total. Solo vale el que preparaste tú, con efectos imbuidos solo por ti (o con un ayudante con El Don). Solo uno a la vez; para hacer otro hay que destruir el anterior. Mientras lo toques, es parte de ti: los hechizos Personales y los efectos Personales imbuidos valen para los dos, tu Resistencia Mágica lo protege y lo que lo toca cuenta como tocado por ti. Siempre tienes una Conexión Arcana con él, y aun sin tocarlo recibe la Resistencia de tus Formas. Capacidad: tu mejor Técnica + tu mejor Forma (' + tec + ' + ' + fo + ' = ' + (tec + fo) + ' peones de Vim), que se pueden abrir poco a poco. Al imbuir efectos en él, +5 al Total; los demás magos no pueden imbuirle efectos.'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Nombre del talismán ', inp(tal.n, v => { tal.n = v; }, { style: 'width:12em', 'aria-label': 'Nombre del talismán' })])]),
    h('p', { class: 'fl', text: 'Sintonizaciones' }),
    nota('Cada vez que lo preparas o imbuyes un efecto en él, puedes sintonizarlo con un tipo de magia según su forma y material (tabla de Bonos por Forma y Material), una vez por estación. El bono solo vale mientras lo tocas, solo se aplica el mayor, y sube la puntuación de lanzamiento (ritual, formulaica y espontánea), no la Resistencia Mágica ni el laboratorio. En «Lanzar el hechizo» se elige cuál vale para ese hechizo.'),
    lst, h('div', { class: 'fld-row' }, [tipos, efectos, add]), ctx.can ? botones(guardar) : null,
    h('h4', { class: 'sh-rub', text: 'Copiar textos de laboratorio' }),
    h('p', { class: 'note', text: 'Producir un Texto de Laboratorio al crear un efecto no cuesta tiempo, pero lleva abreviaturas propias. Pasar en limpio los propios en una estación: Latín ' + lat + ' × 20 = ' + L.copiaPropios(lat) + ' niveles. Copiar textos ya traducidos: Profesión: Escriba ' + esc + ' × 60 = ' + L.copiaTraducidos(esc) + ' niveles. Copiar es otra competencia que escribir: un escritor puede ser más rápido escribiendo.' }),
    nota('Un Texto de Laboratorio reproduce un efecto en una estación si tu Total supera su nivel; varios efectos de la misma Técnica y Forma si suman menos que tu Total. No se pueden cambiar sus características (un objeto, con la misma forma y material). Con cargas, produce un quinto de tu Total en cargas. No sirve para talismanes ajenos ni pasar de un encantamiento menor a un objeto mayor. Hacen falta Textos de Laboratorio para repetir un Ritual de Longevidad.'));
  draw();
  return root;
}

export { openLabAsist };
