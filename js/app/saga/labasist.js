/* Laboratorio en la mesa (libro básico, cap. VIII): los asistentes de laboratorio de la ficha de un magus (pestaña Laboratorio).
   Total y ayuda, vis, experimentación arcana, familiar, ritual de longevidad, investigar un encantamiento, hechizos de un profesor,
   aprendices, talismán y copia de textos. Las reglas y tablas están en labregla.js; los totales salen de rules.js (labTotal), con el
   laboratorio del magus. Lo que se guarda va a la ficha: pj.familiar, pj.talisman, pj.env.rit y pj.hechizos. */
import { selectorTextos } from './tarjetalibro.js';
import { h, fmt } from '../base.js';
import { ARTS_F, ARTS_T } from '../base.js';
import { S } from './state.js';
import { dbWrite, falta, inp, localPut, openModal, pjsSorted, sel, stamp, toast } from './core.js';
import { abLvl, artLvl, auraLab, calc, canWrite, curSeason, entriesOf, habLevel, labTotal, labTxt, manaArt, numv, pjCar, sgn, veloAura } from './rules.js';
import { estres } from './combate.js';
import { edadEn, envDe } from './envejecimiento.js';
import { anotaInformidad } from './informidad.js';
import { FORMA_MATERIAL, MATERIALES, REF_BASICO, TAMANOS } from '../formamaterial.js';
import * as L from './labregla.js';
import { txLabel, txList } from './library.js';
import { ERRORES_TXT } from './bibliotecalibro.js';
import { anotaTirada } from './registrotiradas.js';

const simple = () => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % 10 + 1; };
const nota = t => h('p', { class: 'fh', text: t });
const notas = (...t) => t.map(nota);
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
    ['prof', 'Aprender de un profesor', pProf], ['apr', 'Aprendices', pApr], ['tal', 'Talismán y textos', pTal], ['err', 'Textos con errores', pErr]];
  const area = h('div', { class: 'mg-panel' });
  const tabs = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Asistente de laboratorio' });
  function show(k) {
    tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k ? 'true' : 'false'));
    area.replaceChildren((PAN.find(p => p[0] === k) || PAN[0])[2](ctx));
  }
  PAN.forEach(p => tabs.appendChild(h('button', { type: 'button', class: 'seg', 'data-k': p[0], onclick: () => show(p[0]) }, p[1])));
  const pie = h('p', { class: 'fh', text: 'Texto de «Ars Magica» 5.ª edición, cap. VIII «Laboratorio» (Atlas Games; edición española de Holocubierta), licencia CC BY-SA 4.0. Los totales de esta web incluyen el laboratorio asignado al magus.' });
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
    out.textContent = pen === null ? 'Si pierdes más de veinte días, pierdes la sincronización con los ciclos celestes y no puedes realizar ninguna actividad de laboratorio.'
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
  dado.addEventListener('click', () => { st.dado = simple(); anotaTirada({ n: 'Dado simple (laboratorio)', pj: ctx.id, tipo: 'simple', dados: [st.dado], total: st.dado }); dado.textContent = 'Dado simple: ' + st.dado; draw2(); });
  root.append(...notas('Cualquiera que tenga El Don y una puntuación del al menos uno en Teoría Mágica puede ayudarte para realizar cualquier actividad que utilice tu Teoría Mágica. Si estás recibiendo ayuda para realizar cualquier actividad que utilice tu Teoría Mágica, suma la Inteligencia + Teoría Mágica del que te ayude a tu Total de Laboratorio durante esa estación. Si el total es negativo, el «ayudante» estará penalizando tu Total de Laboratorio. Si el ayudante tuviera alguna Virtud apropiada, como Genio Inventivo, contribuirá a los esfuerzos del investigador principal sumándose a sus puntuaciones en el laboratorio.', 'Por lo general, no puedes tener a la vez a más de un ayudante en el laboratorio, pues es complicado hacer que se coordinen entre ellos y contigo. Sin embargo, si son gente excepcionalmente bien organizada y cooperativa, podrían trabajar juntos en grupos mayores, sumando cada uno sus puntuaciones de Teoría Mágica e Inteligencia a la puntuación del investigador principal. El número total de ayudantes que puede dirigir el investigador principal en una estación está limitado por su puntuación en Liderazgo (aunque siempre podrá tener al menos uno). La excepción es que un magus con un familiar siempre puede tener al menos un ayudante, además de su familiar, en el laboratorio.', 'Los ayudantes de laboratorio ganan puntos por exposición, normalmente en Teoría Mágica, pero no consiguen nada más aparte de la experiencia.'),
    h('div', { class: 'fld-row' }, [par.el]), h('p', { class: 'fl', text: 'Ayudantes' }), lista, h('div', { class: 'fld-row' }, [add, man]),
    h('div', { class: 'fld-row' }, [num('Días perdidos en la estación', 0, v => { st.dias = Math.max(0, numv(v)); draw2(); }).el,
      h('label', { class: 'chk' }, [h('input', { type: 'checkbox', onchange: ev => { st.exp = ev.target.checked; draw2(); } }), h('span', { text: 'Experimenta' })]),
      h('label', { class: 'fh' }, ['riesgo ', sel([[0, '0'], [1, '+1'], [2, '+2'], [3, '+3']], 0, v => { st.riesgo = numv(v); draw2(); }, { 'aria-label': 'Modificador de riesgo' })]), dado]),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Niveles de varias actividades, separados por comas ', inp('', v => { st.niv = v; draw2(); }, { placeholder: 'p. ej. 5, 10, 15', style: 'width:11em' })])]), out,
    ...notas('Puedes perder hasta diez días en cualquier actividad de laboratorio, y recuperar el tiempo perdido trabajando duro durante el resto de la estación. Si lo haces no tendrás ninguna penalización. Sin embargo, si pierdes once días o más, tu Total de Laboratorio se reducirá en 10 puntos, más dos puntos por cada día que pierdas por encima de diez, hasta una penalización máxima de 30 cuando hayas perdido veinte días. Si pierdes más de veinte días, pierdes la sincronización con los ciclos celestes y no puedes realizar ninguna actividad de laboratorio.', 'A veces querrás realizar actividades de laboratorio que, aunque provechosas, estarán muy por debajo de tus capacidades, por lo que cada una de ellas por separado no necesitará de una estación completa de esfuerzo. En estos casos, puedes elegir realizar actividades múltiples en una misma estación, dividiendo tu tiempo entre todas ellas. Todas las actividades que realices en una misma estación tendrán que ser del mismo tipo (inventar hechizos, encantar poderes es un objeto imbuido, crear pociones) y tendrán que utilizar la misma Técnica y Forma. Para realizar actividades múltiples, lo único que tienes que hacer es sumar los niveles de todas las actividades que vayas a realizar y aplicar tu Total de Laboratorio al resultado de dicha suma.', 'Si realizas una experimentación arcana, suma el dado simple + el modificador de riesgo a tu Total de Laboratorio, aunque cualquier resultado que salga en la tabla de Resultados Extraordinarios se aplicará a todas las actividades llevadas a cabo en la estación.'));
  draw();
  return root;
}

/* =================================================================== Vis */
function pVis(ctx) {
  const { c } = ctx, root = h('div'), tm = habLevel(c, 'Teoría Mágica');
  const T = totalDe(ctx, 'Creo', 'Vim', ['Extracción de vis']), lim = L.limiteVis(tm);
  const mat = { m: 0, t: 0 }, cap = h('p', { class: 'note', 'aria-live': 'polite' });
  const dibuja = () => { const pt = MATERIALES[mat.m][1], mu = TAMANOS[mat.t][1]; cap.textContent = MATERIALES[mat.m][0] + ' ' + TAMANOS[mat.t][0].toLowerCase() + ': caben ' + pt * mu + ' peones (' + pt + ' × ' + mu + ').'; };
  root.append(h('h4', { class: 'sh-rub', text: 'Extracción de vis' }),
    nota('Puedes extraer vis en bruto de un ambiente mágico (que es cualquier lugar con un aura mágica), concentrando la energía en una forma física. Por cada estación que pases extrayendo vis del entorno, calcula tu Total de Laboratorio de Creo Vim. Por cada diez puntos o fracción, se obtiene un peón de vis Vim.'),
    h('p', { class: 'note', text: 'Total de Laboratorio de Creo Vim (' + labTxt(T) + '): ' + L.extraccion(T.total) + ' ' + (L.extraccion(T.total) === 1 ? 'peón' : 'peones') + ' de vis Vim por estación.' }),
    h('h4', { class: 'sh-rub', text: 'Fijar una Conexión Arcana' }),
    nota('Un magus que posea una Conexión Arcana activa (ver página 135) puede hacerla permanente empleando una estación de trabajo en el laboratorio y gastando un peón de vis Vim. La conexión debe estar activa al principio de la estación, sin que sea necesario que permanezca activa durante todo ese tiempo.'),
    h('h4', { class: 'sh-rub', text: 'Transferencia de vis' }),
    ...notas('Un magus en su laboratorio puede fácilmente transferir la vis en bruto de un material a otro. Esto lleva un día (desde el amanecer hasta el siguiente amanecer) y puede hacerse mientras el magus está ocupado en otras tareas de laboratorio.', 'La cantidad máxima de vis que puede contener un objeto está determinada por la tabla de Material y Tamaño de la página 155. Cuando se transfiere vis en bruto a un objeto, a diferencia de cuando se prepara un objeto para encantarlo, un magus puede transferir tantos peones de vis como la capacidad máxima del objeto.', 'Un objeto que haya sido abierto para ser encantado (ver página 154), no puede contener vis en bruto transferida por estos medios.', 'Ten en cuenta que este hecho solo cambia la forma física del contenedor de la vis, no el Arte Hermético al que está ligada la vis.'),
    h('div', { class: 'fld-row' }, [sel(MATERIALES.map((m, i) => [i, m[0] + ' (' + m[1] + ')']), 0, v => { mat.m = Number(v); dibuja(); }, { 'aria-label': 'Material' }), sel(TAMANOS.map((m, i) => [i, m[0] + ' ×' + m[1] + ' (' + m[2] + ')']), 0, v => { mat.t = Number(v); dibuja(); }, { 'aria-label': 'Tamaño' })]), cap,
    h('h4', { class: 'sh-rub', text: 'Uso de vis en el laboratorio' }),
    nota('La cantidad de vis en bruto que un magus puede utilizar en sus actividades de laboratorio durante una estación está limitado al doble de su puntuación en Teoría Mágica. Superado este límite, ya no puede emplear más hasta la siguiente estación. En muchas sagas, la vis es tan rara que este límite no llega a utilizarse.'),
    h('p', { class: 'note', text: 'Con Teoría Mágica ' + tm + ': ' + lim + ' peones por estación.' }));
  dibuja();
  return root;
}

/* =================================================================== Experimentación arcana */
/* una tirada en la tabla de Resultados Extraordinarios (con sus tiradas encadenadas): sin pantalla, para el panel y para la casilla «Experimentar» de la estación.
   o: { riesgo, aura, per }. Devuelve { lineas: [{ txt, z }] (z: puntos de Informidad), k, n: la fila de la primera tirada } */
function tiraExtraordinaria(o) {
  const riesgo = numv(o.riesgo), aura = Math.max(0, numv(o.aura)), per = numv(o.per), lineas = [], linea = (txt, z) => lineas.push({ txt: txt, z: z || 0 });
  let primera = null;
  const todas = [];   // (cada tirada: la usa la Investigación Original)
  function tira(prof) {
    const dados = 1 + riesgo + aura, d = estres(Math.max(1, dados)), tir = d.pifia ? null : d.v + riesgo, f = L.filaExtra(tir, d.pifia);
    anotaTirada({ n: 'Resultados Extraordinarios: ' + f.n, pj: o.pj, d: d, total: tir || 0 });
    if (!primera) primera = f;
    todas.push({ v: d.pifia ? null : d.v, pifia: !!d.pifia });
    const cab = 'Dado ' + d.txt + (riesgo ? ' + riesgo ' + riesgo : '') + (tir != null ? ' = ' + tir : '') + ' → ' + f.n + '. ';
    if (f.k === 'pifia') { const v = simple() + riesgo - per, z = ceros(d); linea(cab + 'Desastre (dado simple ' + (v + per - riesgo) + ' + riesgo ' + riesgo + ' − Percepción ' + per + ' = ' + v + '): ' + L.desastre(v) + (v >= 9 && v <= 10 ? ' Ceros de la pifia: ' + z + '.' : ''), v >= 9 && v <= 10 ? z : 0); if (v >= 11 && prof < 3) { tira(prof + 1); tira(prof + 1); } }
    else if (f.k === 'sec') linea(cab + L.secundario(simple()));
    else if (f.k === 'mod') linea(cab + L.modificado(simple() + riesgo));
    else if (f.k === 'desc' && o.original) linea(cab);   // (la Investigación Original no usa la subtabla)
    else if (f.k === 'desc') { const v = simple() + riesgo; linea(cab + 'Descubrimiento (' + v + '): ' + L.descubrimiento(v)); if (v >= 10 && prof < 3) { const v1 = simple() + riesgo, v2 = simple() + riesgo; linea('  Y dos descubrimientos más: ' + L.descubrimiento(v1) + ' / ' + L.descubrimiento(v2)); } }
    else if (f.k === 'dos') { linea(cab + 'Tira dos veces más.'); if (prof < 3) { tira(prof + 1); tira(prof + 1); } else linea('  (Basta de tiradas: que el narrador decida.)'); }
    else linea(cab + (L.TEXTO_FILA[f.k] || ''));
  }
  tira(0);
  return { lineas: lineas, k: primera.k, n: primera.n, todas: todas };
}

function pExp(ctx) {
  const { pj, c, id } = ctx, root = h('div'), per = numv(pjCar(pj)['Percepción']);
  const st = { riesgo: 0, aura: Math.max(0, numv(auraLab(c, id).v)), nivel: 0, hist: [] }, log = h('ul', { class: 'ef-list', 'aria-live': 'polite' }), b = h('button', { type: 'button', class: 'btn' }, 'Tirar en la tabla de Resultados Extraordinarios');
  const linea = (t, z) => {
    const li = h('li', { text: t });
    if (z && ctx.can && id) { const a = h('button', { type: 'button', class: 'btn ghost' }, 'Anotar ' + z + (z === 1 ? ' punto' : ' puntos') + ' de Informidad'); a.addEventListener('click', async () => { a.disabled = true; if (!(await anotaInformidad(id, z, 'Experimentación arcana'))) a.disabled = false; }); li.appendChild(a); }
    log.appendChild(li);
  };
  function tira() { tiraExtraordinaria({ riesgo: st.riesgo, aura: st.aura, per: per }).lineas.forEach(x => linea(x.txt, x.z)); }
  b.addEventListener('click', () => tira());
  const clr = h('button', { type: 'button', class: 'btn ghost' }, 'Empezar de nuevo');
  clr.addEventListener('click', () => log.replaceChildren());
  root.append(...notas('En el comienzo de cada estación, podrás plantearte el proyecto en el que quieres trabajar y decidir si quieres experimentar con él. Si experimentas, suma un dado simple a tu Total del Laboratorio. Este bono representa el fruto de los riesgos que has asumido. Sin embargo, también tendrás que tirar un dado de estrés en la tabla de Resultados Extraordinarios durante cada estación que dure el proyecto. Si experimentas en varias estaciones inventando el mismo hechizo o imbuyendo el mismo poder en un objeto, el resultado de la tabla en cada una de las estaciones se acumulará y se aplicará a todo el proyecto.', 'Puedes elegir forzar aún más tus límites, sumando a la tirada de dado desde un +1 hasta un +3 (a tu elección); este bono se denomina tu “modificador de riesgo”. Cuando hagas esto, sumarás el modificador de riesgo a todas las tiradas que hagas en la tabla de Resultados Extraordinarios, y obtendrás en tus tiradas un número de dados de pifia extra igual al valor del bono.', 'Cuando te remitas a la tabla de Resultado Extraordinarios, tira un dado de estrés y súmale tu modificador de riesgo (si lo hubiera). Si sacas un 0, tira un dado de pifia más el número de dados de pifia igual a tu modificador de riesgo. Además, tirarás otro dado de pifia más por cada punto de tu aura mágica.'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Modificador de riesgo ', sel([[0, '0'], [1, '+1'], [2, '+2'], [3, '+3']], 0, v => { st.riesgo = numv(v); }, { 'aria-label': 'Modificador de riesgo' })]), veloAura(true).campo(num('Aura mágica', st.aura, v => { st.aura = Math.max(0, numv(v)); }).el), num('Nivel del hechizo o efecto', 0, v => { st.nivel = numv(v); }).el]),
    botones(b, clr), log,
    ...notas(L.TEXTO_FILA.sinben, L.TEXTO_FILA.fracaso, L.REINVENTAR),
    h('details', { class: 'vdr' }, [h('summary', { text: 'Según la actividad' }), h('ul', null, [
      'Inventar Hechizos Mediante Experimentación: Los puntos del dado simple, sumados a tu Total de Laboratorio, podrían permitirte terminar un hechizo más rápido o incluso inventar uno que, de otra forma, estaría más allá de tus capacidades. ' + L.REINVENTAR + ' Si tu Total de Laboratorio sigue siendo inferior al nivel del hechizo incluso con la ayuda del dado simple, no podrás inventarlo y tendrás que seguir tirando en la tabla de Resultados Extraordinarios. A pesar de que tu experimentación haya fallado, el resultado podrá tener consecuencias desastrosas para ti. Aunque no hayas podido inventar el hechizo, podrás seguir intentándolo en la siguiente estación, en las que podrás volver a experimentar. Sin embargo no ganarás tu puntuación en Teoría Mágica como bono, ya que ni siquiera has estado cerca de conseguirlo.',
      'Crear Objetos Mágicos Mediante Experimentación: Puede que, incluso con la ayuda del bono del dado simple, tu Total de Laboratorio no sea suficiente para imbuir el nivel del efecto que quieras. En ese caso, perderás toda la vis involucrada y todavía tendrás que tirar en la tabla de Resultados Extraordinarios. A pesar de esto, podrás volver a intentarlo en la siguiente estación y podrás volver a experimentar. Si tu Total de Laboratorio es lo suficientemente elevado como para imbuir el efecto pero el efecto resulta defectuoso (según lo haya determinado la tirada en la tabla), seguirá “ocupando espacio” en tu objeto, como si se tratara de un efecto normal. Así, si te arriesgas experimentando y cometes un error, podrás limitar permanentemente la efectividad de tu objeto mágico.',
      'Rituales de Longevidad Mediante Experimentación: Puedes experimentar con los Rituales de Longevidad sumando el dado simple a tu Total de Laboratorio. Este bono aumentará la potencia de tu ritual, otorgándote una mayor resistencia contra los efectos del envejecimiento. Si tu ritual resultara defectuoso debido a una tirada en la tabla de Resultados Extraordinarios, podrías realizar un segundo ritual que sobrescribiría los efectos del ritual defectuoso, pero tendrías que invertir otra estación.',
      'Investigar un Objeto Encantado Mediante Experimentación: El dado simple se suma a todas las tiradas que hagas para descubrir los poderes imbuidos en un objeto. Aunque no consigas que tu Total de Laboratorio sea lo suficientemente alto como para descubrir los poderes de un objeto, tendrás que seguir tirando en la tabla de Resultados Extraordinarios. Cuando investigues un objeto encantado mediante experimentación, correrás un riesgo que en otras condiciones no tendrías que afrontar, por lo que el objeto mágico podría ser dañado o incluso destruido. Cualquier resultado en la tabla que implique daños o cambios en el proyecto en el que estés trabajando se aplicará al objeto mágico o a uno de sus poderes. Ten en cuenta que las protecciones del objeto mágico (si las tiene) quizás puedan preservarlo de los peligros de tus experimentaciones. Si el nivel del poder que protege el objeto (como su Resistencia Mágica o un hechizo apropiado) supera tu Total de Laboratorio (incluyendo cualquier bono por experimentación), el objeto resistirá cualquier efecto dañino que resulte de tirar en la tabla.',
      'Encantar un Familiar Mediante Experimentación: Un magus tendría que estar loco para experimentar al encantar su familiar, ya que un error en cualquier estación en la que se le esté vinculando o imbuyendo poderes sobre él podría corromper su vínculo más profundo. Ahora bien, hay que tener en cuenta que algunos magi realmente están locos. Experimentar en esta actividad añade el dado simple (y el modificador de riesgo, si procede), al Total de Laboratorio.'].map(t => h('li', { text: t })))]));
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
    out.textoArtes = 'Total de Laboratorio de ' + f.tec + ' ' + f.forma + ': ' + labTxt(T) + (f.extra ? ' ' + sgn(f.extra) + ' = ' + tot : '') + '. Nivel del encantamiento: 25 + Poder ' + f.poder + ' + 5 × Tamaño ' + f.tam + ' = ' + niv + '. '
      + (tot >= niv ? 'Lo vincula en una estación, con ' + vis + (vis === 1 ? ' peón' : ' peones') + ' de ' + f.tec + ' o ' + f.forma + ' (un peón por cada 5 puntos del Total).' : 'No llega: su Total no alcanza el nivel.');
    lz.textContent = 'Lazos: oro ' + f.lazos.oro + ', plata ' + f.lazos.plata + ', bronce ' + f.lazos.bronce + ' cuestan ' + cl + ' de los ' + tot + ' puntos del Total' + (cl > tot ? ': se pasa.' : ', le quedan ' + (tot - cl) + '.')
      + ' Fortalecerlos después (una estación) cuesta ' + L.fortalecerVis(tot, f.vis || vis) + ' peones más de los ' + (f.vis || vis) + ' gastados al vincularlo.';
    pod.replaceChildren(...f.poderes.map((p, i) => h('div', { class: 'fld-row' }, [h('b', { text: p.n || 'Poder' }), h('small', { class: 'fh', text: (p.tec || '') + ' ' + (p.forma || '') + ', nivel ' + p.nivel + ': +' + L.bonoVinculo(f.tec, f.forma, p.tec, p.forma) + ' al Total al imbuirlo' }),
      h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar el poder', onclick: () => { f.poderes.splice(i, 1); draw(); } }, '×')])));
  }
  const lazo = k => h('label', { class: 'fh' }, ['Lazo de ' + k + ' ', sel([0, 1, 2, 3, 4, 5].map(n => [n, '+' + n + ' (' + L.COSTE_LAZO[n] + ')']), f.lazos[k], v => { f.lazos[k] = Number(v); draw(); }, { 'aria-label': 'Lazo de ' + k })]);
  const np = { n: '', tec: 'Muto', forma: 'Animal', nivel: '' };
  const npIn = inp('', v => { np.n = v; }, { placeholder: 'Poder (comunicación mental…)', style: 'width:12em', 'aria-label': 'Poder' });
  const addP = h('button', { type: 'button', class: 'btn ghost' }, 'Añadir el poder');
  addP.addEventListener('click', () => { if (!np.n.trim()) { falta(npIn, 'Escribe qué poder es.'); return; } f.poderes.push({ n: np.n.trim(), tec: np.tec, forma: np.forma, nivel: numv(np.nivel) }); draw(); });
  const guardar = h('button', { type: 'button', class: 'btn' }, 'Guardar el familiar en la ficha');
  guardar.addEventListener('click', async () => {
    guardar.disabled = true;
    const tot = totalDe(ctx, f.tec, f.forma, ['Familiar']).total + f.extra;
    await guarda(ctx, { familiar: { n: f.n.trim(), poder: f.poder, tam: f.tam, tec: f.tec, forma: f.forma, lazos: f.lazos, vis: f.vis || L.costeFamiliar(tot), poderes: f.poderes } }, 'Familiar guardado');
    guardar.disabled = false;
  });
  root.append(...notas('Un familiar es una bestia que trabó amistad con un magus y con la que se vinculó mágicamente, imbuyendo a la bestia con poderes mágicos en el proceso y utilizando la magia para fusionar sus poderes y habilidades con los del magus.', 'El primer paso para conseguir un familiar es encontrar un animal inherentemente mágico. Siendo así, es probable que la bestia tenga una puntuación de Poder Mágico, que se podrá asignar en base a la comparación de las puntuaciones de otras criaturas mágicas.', 'Una vez que se haya encontrado, habrá que ganarse su amistad. Tendrás que admirar sinceramente, incluso amar, al animal en cuestión; y este tendrá que confiar en ti libremente, no bajo coerciones, ni mágicas ni mundanas. El animal podrá percibir parte de tu naturaleza cuando estéis en contacto. Si vuestras naturalezas chocan, te rechazará.', 'El Total de Laboratorio para vincular al familiar es (eligiendo las Artes apropiadas para cada familiar): Técnica + Forma + Int + Teoría Mágica + Aura. Se pueden sumar las Mañas en Artes y los foci que se tengan. Se consideran Artes apropiadas aquellas que tengan relación con el animal o con sus poderes. Por lo que Animal y Vim siempre serán apropiadas para vincular animales mágicos; Aquam para animales acuáticos; y Auram para las aves o criaturas que puedan controlar el aire o el clima. La Forma de Corpus se aplica a animales que puedan adoptar forma humana, o con poderes para curar o transformar gente. Herbam podría ser apropiada para criaturas arbóreas, o para bestias que controlen plantas. Se contemplaría Ignem para criaturas luminosas o capaces de escupir fuego, e Imaginem para aquellas que cambien de apariencia. Mentem encajaría con animales que puedan pensar o que puedan afectar la mente de la gente, mientras que Terram sería apropiada para animales cavadores o criaturas con poderes que afecten a la tierra, la piedra o el metal. Las técnicas deberían corresponderse con las habilidades del animal. Aquellos constructores, como castores, se corresponden con Creo, mientras que los que destruyen, como las serpientes, estarían relacionadas con Perdo. Las criaturas capaces de transformarse, como las mariposas, encajan con Muto, y aquellas que controlan a otras, como los líderes de las manadas, con Rego. Sería apropiado para Intellego, relacionarla con animales con sentidos agudos, como águilas o murciélagos. Cualquier magus debería ser capaz de encontrar un animal que pueda vincular con sus mejores Artes, y así el animal estará automáticamente en armonía con la magia del magus.'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Nombre ', inp(f.n, v => { f.n = v; }, { style: 'width:10em', 'aria-label': 'Nombre del familiar' })]), num('Poder Mágico', f.poder, v => { f.poder = numv(v); draw(); }).el, num('Tamaño', f.tam, v => { f.tam = numv(v); draw(); }).el, num('otros bonos al Total', 0, v => { f.extra = numv(v); draw(); }).el]),
    h('div', { class: 'fld-row' }, [par.el]), out, h('div', { class: 'fld-row' }, [lazo('oro'), lazo('plata'), lazo('bronce')]), lz,
    nota('El magus tiene que forjar tres lazos místicos como parte del proceso para vincular al familiar. Un lazo de oro conecta las habilidades mágicas del magus y del familiar, un lazo de plata conecta sus mentes, y uno de bronce conecta sus cuerpos. Cualquiera que posea la Virtud Clarividencia puede ver estos lazos, siendo de otra manera imperceptibles.'),
    nota('La fuerza de cada uno de estos lazos se puntúa de 0 a +5. Para determinar las puntuaciones de todos los lazos, reparte los puntos del Total de Laboratorio entre ellos como quieras, y utiliza los puntos que has repartido en cada lazo para comprar las puntuaciones de lazos. Un lazo de fuerza 0 no cuesta nada, si tiene fuerza +1 cuesta 5 puntos, un +2 cuesta 15, un +3 cuesta 30, una puntuación de +4 cuesta 50 puntos, y una de +5 (el máximo) cuesta 75 puntos. El coste total de los lazos no puede superar el Total de Laboratorio del magus.'),
    nota('El efecto de cada lazo variará en función de lo bien que se forje (los efectos se describen a continuación). Estos beneficios también se aplican al familiar.'),
    h('ul', null, Object.keys(L.LAZOS).map(k => h('li', { text: L.LAZOS[k] }))),
    h('h4', { class: 'sh-rub', text: 'Poderes imbuidos en el vínculo' }),
    ...notas('Un magus puede, en cualquier momento, imbuir poderes en el vínculo del familiar. Esta es una actividad de laboratorio, y las reglas son las mismas que para imbuir un objeto que ya posea algún poder, si bien hay que tener en cuenta cinco excepciones. Primera, no hay límite en el número de poderes que pueden ser imbuidos en un familiar. Segunda, el magus no obtiene bonificaciones al Total de Laboratorio por efectos ya imbuidos en el familiar. En vez de eso, obtiene un +5 si el efecto comparte una Técnica o Forma usada para vincular al familiar, o un +10 si ambas Artes son las mismas. Tercera, el magus puede imbuir cualquier número de poderes en una estación si son todos de la misma Técnica y de la misma Forma, y si la suma de sus niveles es menor o igual a la mitad de su Total de Laboratorio. Cuarta, el objetivo del efecto de los poderes está limitado al magus, al familiar o a ambos. Quinta y última, los beneficios del Misterio Verditius no se suman al Total de Laboratorio. El Misterio no tiene nada que ver con los familiares.', 'Imbuir un poder en un vínculo cuesta lo mismo que hacerlo en un objeto encantado: un peón de vis por cada diez niveles o fracción. Esta vis debe ser de la Técnica o Forma del efecto que se vaya a imbuir.'),
    pod, h('div', { class: 'fld-row' }, [npIn, sel(ARTS_T, np.tec, v => { np.tec = v; }, { 'aria-label': 'Técnica del poder' }), sel(ARTS_F, np.forma, v => { np.forma = v; }, { 'aria-label': 'Forma del poder' }), num('nivel', '', v => { np.nivel = v; }).el, addP]),
    h('details', { class: 'vdr' }, [h('summary', { text: 'Ejemplos de Poderes' }), h('ul', null, [
      'Comunicación Verbal: Otorgar a un animal la habilidad del habla humana es Muto Animal, con un nivel base de 5 (un cambio menor que hace antinatural al animal). La duración tiene que ser Concentración, mantenida por el vínculo, y el alcance se tiene que incrementar a Toque. Esto hace un nivel total de 20. El magus tiene que mantener la habilidad al amanecer y al anochecer, pero puede reactivarla una vez al día si lo «olvida».',
      'Comunicación Mental: Son dos efectos, para permitir la comunicación entre el magus y el familiar en ambos sentidos. El efecto es Creo Mentem, porque para dicha comunicación se han de crear símbolos en la mente del otro. Si solo se pueden transmitir palabras, el nivel base es de 3, más una magnitud por alcance Toque, más diez niveles por ser de uso ilimitado, lo que hace un total de 14. Para poder transmitir pensamientos más complejos, como imágenes y emociones, el nivel base es de 4, más una magnitud por alcance Toque, más diez niveles por ser de uso ilimitado, para conseguir un nivel total de 15.',
      'Cambiaformas: La forma más eficiente para poder controlar los cambios es establecer la duración del hechizo a Concentración, y entonces potenciar el efecto para que el vínculo pueda mantenerla. Para transformar al familiar en humano, el efecto es Muto Animal con requisito de Corpus, y el nivel de base es 10. Suma una magnitud por alcance Toque y otra magnitud para duración Concentración, y cinco niveles para que el objeto (el vínculo) mantenga la concentración. El nivel final es 25 si puede transformarse una vez al día. El nivel necesario para que el magus se transforme en la especie de su familiar varía. Siempre que se imbuyan los poderes apropiados, el familiar y el magus se podrán transformar en otras cosas.',
      'Sentidos Compartidos: Ver a través de los ojos del otro, o escuchar a través de sus oídos, es un efecto de Intellego Mentem. El nivel de base para compartir un único sentido es quince (por analogía con la guía), más cinco por alcance Toque y cinco por duración Concentración. Otros cinco niveles permiten al vínculo mantener el efecto, haciendo un nivel total de 30, con un uso al día. Ten en cuenta que esto solo funciona en un sentido; si quieres que ambos puedan ver, oír, etc., lo que el otro, se deberá imbuir un segundo poder.',
      'Localización: El nivel de base para encontrar al compañero es de 3, que tiene que ampliarse una magnitud, a 4, para alcance Toque. Para encontrar al magus se necesita Intellego Corpus, e Intellego Animal para el familiar.',
      'Aura de Fuego: Rodea al magus o al familiar de fuego, sin que se queme, pero quemando todo aquello con lo que se encuentre. Este efecto crea llamas con una forma artificial, así que el fuego hará un punto de daño por cada nivel que añada al nivel total. Las Artes necesarias son Creo Ignem, con requisito de Rego. Al nivel total se suman 5 niveles para subir la duración a Diámetro, +5 niveles para alcance Toque, +5 por el requisito de Rego, y +10 por usos ilimitados. El nivel final será 25 + daño.',
      'Garras de Acero Afiladas como Cuchillas: El nivel de base es 5, para crear un metal. Suma cinco niveles para alcance Toque, y diez más por duración Concentración y que sea mantenida por el vínculo. Debido a que las garras están afiladas mágicamente, suma cinco niveles al total. Para que el efecto se pueda activar a voluntad, suma diez niveles, haciendo un nivel final de 35.'].map(t => h('li', { text: t })))]),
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
      + (st.para !== 'propio' && tot < 30 ? 'Para hacerlo para otro hace falta un Total de Creo Corpus de 30 y no llega. ' : '') + 'Resta ' + b + ' a las tiradas de envejecimiento (' + (mundano ? 'uno por cada 10 puntos, por ser un mundano' : 'uno por cada 5 puntos') + ') hasta la próxima crisis por la edad. Vis: ' + vis + (vis === 1 ? ' peón' : ' peones') + ' (' + Math.ceil(st.edad / 5) + ' por los ' + st.edad + ' años' + (st.extra ? ' y ' + st.extra + ' de más' : '') + ').'
      + (st.para !== 'propio' ? ' Para apuntárselo a quien lo recibe, en su ficha: pestaña Avance → «Poner un ritual de longevidad».' : '');
    apunta.disabled = !ctx.can || st.para !== 'propio';
    apunta._b = b;
  }
  const apunta = h('button', { type: 'button', class: 'btn' }, 'Apuntar el ritual en su envejecimiento');
  apunta.addEventListener('click', async () => { apunta.disabled = true; if (await guarda(ctx, { env: Object.assign({}, envDe(pj), { rit: Object.assign({}, envDe(pj).rit, { mod: apunta._b }) }) }, 'Ritual de Longevidad apuntado: −' + apunta._b + ' al envejecer')) draw(); else apunta.disabled = false; });
  const dado = h('button', { type: 'button', class: 'btn ghost' }, 'Experimentar: dado simple');
  dado.addEventListener('click', () => { st.dado = simple(); anotaTirada({ n: 'Experimentación', pj: ctx.id, tipo: 'simple', dados: [st.dado], total: st.dado }); dado.textContent = 'Experimentación: +' + st.dado; draw(); });
  root.append(...notas('El Ritual de Longevidad crea una áncora mágica que mantiene la fuerza vital del magus, por lo normal, afectando directamente a los tejidos de su cuerpo. Sin embargo, esta áncora impedirá que el magus pueda emplear su fuerza vital como los demás humanos, y como consecuencia se quedará estéril permanentemente. Se tarda una estación en completar el ritual, y a su término se consigue un tipo de producto apropiado para el magus que lo haya realizado. El producto más habitual es una poción que el magus tendrá que beber para completar el ritual, pero también podría ser un bautismo, un ritual en el que el magus tenga que inhalar el humo de un incienso especial o incluso un fuego mágico donde el magus permanecerá de pie para así quemar las impurezas que causan el envejecimiento. Dicho producto tiene que ser algo que pueda ser repetido, y que no requiera de su búsqueda continuada ni de la posesión de un objeto.', 'El Ritual de Longevidad se completa en una estación, y el sujeto del ritual debe estar presente en todo momento durante su elaboración. Si se quiere, el destinatario puede ayudar al magus que elabora el ritual en su trabajo de laboratorio (ver página 163).', 'Normalmente, en un Ritual de Longevidad solo se podrá utilizar vis Creo, Corpus y Vim. Sin embargo, como este ritual es una creación muy personal, y por tanto, está estrechamente ligado a tus habilidades mágicas, podrás, con la aprobación del grupo o del narrador, sustituir estas Artes por cualquier tipo de vis con la que tus capacidades mágicas estén fuertemente relacionadas.', 'El efecto de un Ritual de Longevidad dura hasta que tu personaje sufra una crisis por la edad (ver “Envejecimiento” en la página 251). Una vez falla, el ritual pierde su efectividad y tendrás que repetir el producto del ritual. Puedes inventar un ritual nuevo (siguiendo las reglas normales para hacerlo), o realizarlo a partir del anterior. Si haces esto, solo requiere que gastes vis (la cantidad está determinada por tu edad actual), pero no requiere tiempo adicional. Además debes tener el Texto de Laboratorio (ver la sección a continuación) del ritual original, y este será el único beneficio que obtendrás de este Texto de Laboratorio. Si tu Ritual de Longevidad falla, y haces tiradas de envejecimiento antes de que hayas realizado uno nuevo, sufrirás por completo los efectos de la edad. Además, cuando realices un nuevo ritual, no perderás aquellos Puntos de Envejecimiento o de Decrepitud ganados cuando no estabas bajo sus efectos.', 'Cuando creas un Ritual de Longevidad por primera vez, puedes incrementar su potencia añadiendo vis adicional en la ceremonia. Esta vis se añade al coste de vis debido a tu edad actual. Por cada peón sumas 1 a tu Total de Laboratorio. Esta vis la emplearás cuando crees el ritual por primera vez, pero también tendrás que utilizar esa misma cantidad cada vez que repitas el producto del ritual con el mismo Texto de Laboratorio después de que el ritual haya fallado. Si reinventas el ritual, porque hayas incrementado tus puntuaciones en las Artes, puedes elegir no utilizar vis adicional.', 'Puedes realizar Rituales de Longevidad para otros, incluso para no magi. Para hacerlo, necesitas un Total de Laboratorio de Creo Corpus de al menos 30. Un Ritual de Longevidad hecho para otro magus, o para un personaje con Habilidades Sobrenaturales, funciona de la misma forma que como si fuera para ti (–1 a las tiradas de envejecimiento por cada 5 puntos de tu Total de Laboratorio). La gente no mágica, sin embargo, no es tan resistente como los magi. Los rituales creados para mundanos solo restan uno a las tiradas de envejecimiento por cada 10 puntos (redondeando hacia arriba) que tengas en tu Total de Laboratorio.'),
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
    if (!niveles.length) { out.textContent = 'Escribe los niveles de los poderes del objeto (el narrador los sabe).'; return; }
    const partes = [];
    let hallados = 0, fin = '';
    for (let i = 0; i < niveles.length; i++) {
      const d = estres(1), ex = st.exp ? simple() : 0, t = d.pifia ? 0 : T.total + d.v + ex;
      anotaTirada({ n: 'Investigar un poder', pj: ctx.id, d: d, total: t, fd: niveles[i], exito: t > niveles[i] });
      if (d.pifia) { fin = 'Pifia en la investigación (' + d.txt + '): Podrías haber malinterpretado un poder, al pensar que hace algo distinto de lo que realmente hace; podrías haberte equivocado con el mecanismo de activación del poder, convirtiendo el objeto en algo inútil para ti; o podrías haber perturbado de algún modo el objeto encantado, activando sus poderes. Si sobrevives a una pifia de investigación, la estación acabará en ese momento. Sin embargo, podrás ponerte con el objeto de nuevo en la próxima estación para identificar correctamente el poder que te confundió.'; partes.push('poder de nivel ' + niveles[i] + ': pifia'); break; }
      partes.push('poder de nivel ' + niveles[i] + ': ' + T.total + ' + dado ' + d.v + (ex ? ' + ' + ex : '') + ' = ' + t + (t > niveles[i] ? ' → lo descubres' : ' → no'));
      if (t > niveles[i]) hallados++; else { fin = 'Cuando tires y no encuentres nada más, querrá decir que, o bien no hay más poderes en el encantamiento, o que no has logrado una tirada lo suficientemente elevada como para encontrar el siguiente. Cada vez que no logres descubrir un poder no podrás volver a tirar en esa estación, y no podrás hacer nada más el resto de la estación.'; break; }
    }
    out.textContent = 'Total de Laboratorio de Intellego Vim: ' + labTxt(T) + '. ' + partes.join('; ') + '. Descubres ' + hallados + ' de ' + niveles.length + '. ' + fin;
  });
  root.append(...notas('Si deseas conocer los poderes de los encantamientos de otros, tendrás que investigarlos en tu laboratorio. Tendrás que inspeccionar la construcción física del objeto, investigar la Forma y Técnica con magia de Intellego y realizar ensayos para ver cómo se comporta el encantamiento ante otros tipos de magia. Todo esto te resolverá cómo fue creado el objeto, cuáles son sus poderes y cómo desencadenarlos.', 'Descubres los poderes de un objeto encantado en orden creciente de poder, del más débil al más poderoso, es decir, del poder cuyo efecto tenga menor nivel hasta el que tenga mayor nivel (un objeto que funcione como un talismán será tratado como si fuera un poder de nivel 20). Cuando investigues un encantamiento por primera vez, tendrás que emplear una estación y sumar un dado de estrés a tu Total de Laboratorio de Intellego Vim para comparar el resultado con el nivel del poder más débil imbuido en el encantamiento. Si consigues averiguar este poder, podrás tirar en la misma estación para averiguar el efecto que le sigue en poder.', 'Mientras consigas ir descubriendo los poderes, podrás seguir tirando para encontrar más en esa misma estación. Cuando tires y no encuentres nada más, querrá decir que, o bien no hay más poderes en el encantamiento, o que no has logrado una tirada lo suficientemente elevada como para encontrar el siguiente. Solo el narrador lo sabrá con certeza. En cualquier caso, podrás seguir intentándolo cuantas veces quieras, pero cada vez que no logres descubrir un poder no podrás volver a tirar en esa estación, y no podrás hacer nada más el resto de la estación.', 'Los magi a veces usan la variante de Vestir el Hechizo (ver página 241), Centinela, para proteger sus objetos encantados. Lo normal es que el hechizo en letargo se libere sobre cualquiera que examine mágicamente el objeto. Vestir el Hechizo no está imbuido en el objeto, sino lanzado sobre él para su protección. Por ello no podrás detectar este hechizo en las investigaciones preliminares que hagas sobre ningún objeto. Si no lanzas un hechizo para detectar Vestir el Hechizo, acabarás detectándolo cuando lo actives. Ten cuidado.'),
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
    if (!nuevos.length) { falta(listaE, 'Pon el nombre y el nivel de al menos un hechizo.'); return; }
    pasa.disabled = true;
    if (await guarda(ctx, { hechizos: (pj.hechizos || []).concat(nuevos) }, nuevos.length + (nuevos.length === 1 ? ' hechizo añadido' : ' hechizos añadidos'))) { st.filas = [{ n: '', tec: 'Creo', forma: 'Ignem', nivel: '' }]; draw(); }
    pasa.disabled = false;
  });
  root.append(...notas('Puedes aprender hechizos de otro magus que quiera pasar una estación enseñándotelos. Estos hechizos pueden ser de diferentes Técnicas y Formas, por lo que un magus te puede enseñar un hechizo de Creo Ignem y uno de Perdo Terram en la misma estación.', 'El número de niveles de hechizos que puedes aprender en una estación es igual al Total de Laboratorio más alto aplicable del profesor. Por ejemplo, si el profesor tuviera un Total de Laboratorio de Creo Ignem de 50 y un Total de Laboratorio de Perdo Terram de 35, podría enseñarte un total de 50 niveles de hechizos. El máximo de niveles de hechizos que pueden enseñarse durante una estación de una Técnica y Forma concretas es igual al Total de Laboratorio del profesor en dicha combinación.', 'El máximo nivel de un hechizo individual que puedes aprender está determinado por tu Total de Laboratorio con dicha Técnica y Forma. Por tanto, si tuvieras un Total de Laboratorio de Creo Ignem de 30 y un Total de Laboratorio de Perdo Terram de 25, y te estuviera enseñando el profesor anteriormente citado, podrías aprender un hechizo de CrIg 25 y uno de PeTe 25; o uno de CrIg 20, otro de CrIg 10, otro de PeTe 15 y un último de PeTe 5; o cualquier otra combinación hasta llegar a cincuenta niveles de hechizos (el Total de Laboratorio de Creo Ignem del profesor), mientras que no haya más de 35 niveles de hechizos de Perdo Terram (el Total de Laboratorio del profesor en Perdo Terram), con ningún hechizo de Creo Ignem superior a nivel 30, ni hechizos de Perdo Terram de más de nivel 25 (tu Total de Laboratorio en las Técnicas y Formas implicadas).', 'Incluso cuando aprendes hechizos de un profesor, es tu Impronta la que se manifiesta en tu versión del hechizo, ya que eres tú el que está inventando el hechizo, solo que con la guía de un profesor.'), nota('(Para aprender de un texto de la biblioteca, usa el reparto de la estación.)'),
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
    anotaTirada({ n: 'Buscar un aprendiz', pj: ctx.id, d: d, total: t });
    bus.textContent = 'Dado ' + d.txt + ' + Percepción ' + sgn(per) + ' = ' + t + ': ' + (d.pifia ? 'pifia: creerás haber encontrado un muchacho que sirva para el aprendizaje, pero de algún modo, o tu impresión era errónea o algún poder rival se llevó al chico antes que tú y te ha burlado dejándote con uno de sus siervos.' : t >= 12 ? 'encuentras uno.' : 'no encuentras a nadie esta estación.');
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
    intro.textoArtes = 'Total de Laboratorio de Intellego Vim: ' + labTxt(T) + '. ' + r.txt + (bajas.length ? ' Tiene menos de 5 en ' + bajas.join(', ') + '. Si tienes una puntuación de menos de cinco en cualquier Arte cuando introduces en las Artes a tu aprendiz, este gana automáticamente una Deficiencia (ver página 91) en dicho Arte. Permitir que tu aprendiz gane Deficiencias de esta forma se considera un delito menor por los Tribunales de la Orden, y acarrea un gran rechazo social.' : ' Tiene 5 o más en todas las Artes.');
  }
  const addP = h('button', { type: 'button', class: 'btn ghost' }, 'El aprendiz tiene un poder sobrenatural no hermético');
  addP.addEventListener('click', () => { pw.push({ hab: 0, mayor: false }); dibuja(); });
  root.append(h('h4', { class: 'sh-rub', text: 'Encontrar un aprendiz' }), ...notas('Por cada estación que pases buscando un candidato, tira un dado de estrés y suma tu Percepción. Si el resultado es 12+, encontrarás uno. Si pifias, creerás haber encontrado un muchacho que sirva para el aprendizaje, pero de algún modo, o tu impresión era errónea o algún poder rival se llevó al chico antes que tú y te ha burlado dejándote con uno de sus siervos.', 'Tu estudiante debería tener al menos siete años, ya que los muchachos más pequeños raras veces poseen las habilidades necesarias para comenzar con el entrenamiento Hermético. Es también extraño para los aprendices Herméticos comenzar sus estudios con más de veinte años, aunque puede ser posible. La mayoría de la gente con El Don han aprendido otras habilidades sobrenaturales a esa edad, lo que dificulta su enseñanza (ver abajo).'), botones(b1), bus,
    h('h4', { class: 'sh-rub', text: 'Introducirlo en las Artes' }),
    ...notas('Un magus reclama como suyo a un aprendiz al principio de la estación en la que le introduce en las Artes. Un magus debe enseñarle personalmente durante al menos una estación al año a lo largo de todo su aprendizaje, y la estación empleada para introducirle en las Artes cuenta como la primera de ellas.', 'Una de tus estaciones dedicadas a la enseñanza debe ser empleada para el entrenamiento del aprendiz en las bases de la Magia Hermética, y no puedes enseñar nada más durante dicha estación. Así, durante ese periodo, el aprendiz gana una puntuación de 0 en las quince Artes Herméticas, pero no aprende nada más. Esto se denomina “introducirlo en las Artes”.', 'Puedes enseñar Teoría Mágica antes de introducirle a las Artes, pero no podrás enseñarle Artes o hechizos. Si tu aprendiz ya tiene alguna Habilidad Sobrenatural que no sea Hermética, solo podrás introducirlo a las Artes si tu Total de Laboratorio de Intellego Vim iguala o supera cinco veces la puntuación del aprendiz en dicha Habilidad, y además tendrá que ser de al menos 10 si la Habilidad deriva de una Virtud Menor y 30 si viene de una Mayor. Para poderes sobrenaturales sin una Habilidad relacionada, necesitas un Total de Laboratorio de 10 para Virtudes Menores y de 30 para las Mayores. Si el aprendiz tiene múltiples Habilidades Sobrenaturales, suma todos los niveles para determinar si puedes introducirlo a las Artes. Si tu Total de Laboratorio de Intellego Vim iguala o supera por poco el nivel, las Habilidades Sobrenaturales se pierden. Si tu Total de Laboratorio duplica el nivel necesario, puedes, o bien conservar la Habilidad, o convertirla en una Virtud Hermética. Si la Habilidad original estaba relacionada con una Virtud Mayor, dicha Virtud debería serlo también; de la misma manera que si fuera Menor, la Virtud también lo sería.'),
    lst, botones(addP), intro,
    h('h4', { class: 'sh-rub', text: 'Durante el aprendizaje' }),
    ...notas('Aunque el magus tiene que dedicar personalmente un mínimo de una estación al año, puede permitir que otros enseñen a su aprendiz durante otras estaciones o que estudie con libros.', 'Puesto que un aprendiz sin Parma Magica sufriría una penalización de –3 a todos sus totales debido al efecto del Don, la Orden ha juzgado como una falta a los requerimientos apropiados del aprendizaje el no extender tu Parma Magica a tu aprendiz. Si tu puntuación en Parma Magica es de tres o menos, no te dará ninguna bonificación a tu Resistencia Mágica mientras la compartas, pero seguirá amortiguando los efectos del Don.', 'El beneficio básico que te proporcionará un aprendiz será la suma de sus puntuaciones de Inteligencia y Teoría Mágica a tu Total de Laboratorio (ver página 150).', 'Un miembro de la Casa Bonisagus puede reclamar el aprendiz de otro magus en cualquier momento, pero otros miembros de la Orden no podrán interferir entre un maestro y su aprendiz. Herir al aprendiz de otro magus se considera una grave afrenta a su maestro, y se puede castigar.', 'De hecho, un magus que mantenga a alguien con El Don como un simple ayudante de laboratorio será convocado tarde o temprano por el Tribunal, que lo apremiará para que comience con su entrenamiento o lo entregue a otro magus que quiera formarlo.'),
    h('h4', { class: 'sh-rub', text: 'El Desafío del aprendiz' }),
    ...notas('El aprendizaje finaliza con el “Desafío del Aprendiz”, que por lo normal acontece pasados quince años. El Desafío es establecido por el maestro, e intenta demostrar que el aprendiz merece convertirse en todo un magus. Si el aprendiz no consigue superar el Desafío, seguirá como tal, tradicionalmente durante otro año. Si un aprendiz fracasa en tres Desafíos, los Quaesitores establecen el cuarto y los consecutivos para asegurarse de que el maestro no está sometiéndole a Desafíos imposibles con la intención de seguir manteniendo sus servicios. Un aprendiz que fracase repetidas veces los Desafíos Quaesitoriales ganará una reputación de incompetente, incluso si finalmente consigue superarlos, pero no tiene otras consecuencias. Los Quaesitores tienden a realizar Desafíos más sencillos que los que hacen los maestros, examinando únicamente las competencias básicas, así, incluso aquellos aprendices entrenados por maestros con el Defecto Ininteligible pueden aprobar.'));
  dibuja();
  return root;
}

/* =================================================================== Textos con errores deliberados («Alianzas», pág. 135) */
function pErr(ctx) {
  const { pj, c, id } = ctx, root = h('div'), log = h('ul', { class: 'ef-list', 'aria-live': 'polite' });
  const intl = numv(pjCar(pj).Inteligencia), tm = habLevel(c, 'Teoría Mágica'), per = numv(pjCar(pj)['Percepción']);
  const web = txList().filter(t => t.src === 'web').sort((a, b) => (b.errores ? 1 : 0) - (a.errores ? 1 : 0) || String(a.n).localeCompare(String(b.n), 'es'));
  const st = { tx: (web.find(t => t.errores) || {}).doc || '', aura: Math.max(0, numv(auraLab(c, id).v)), mod: 0 };
  const velo = veloAura(true);
  const linea = (t, z) => {
    const li = h('li', { text: t });
    if (z && ctx.can && id) { const a = h('button', { type: 'button', class: 'btn ghost' }, 'Anotar ' + z + (z === 1 ? ' punto' : ' puntos') + ' de Informidad'); a.addEventListener('click', async () => { a.disabled = true; if (!(await anotaInformidad(id, z, 'Texto de laboratorio con errores'))) a.disabled = false; }); li.appendChild(a); }
    log.appendChild(li);
  };
  // the botch of an experiment: the Disaster table (simple die − Perception); 9–10 gives a Warping point for each zero on the botch dice
  function desastre(prof) {
    const v = simple() - per;
    let z = 0;
    if (v >= 9 && v <= 10) { const n = 1 + st.aura; for (let i = 0; i < n; i++) if (simple() === 10) z++; }
    linea('Desastre (dado simple ' + (v + per) + ' − Percepción ' + per + ' = ' + v + '): ' + L.desastre(v) + (v >= 9 && v <= 10 ? ' Dados de pifia (1 + aura ' + velo.n(st.aura) + '): ' + z + (z === 1 ? ' cero.' : ' ceros.') : ''), v >= 9 && v <= 10 ? z : 0);
    if (v >= 11 && prof < 3) { desastre(prof + 1); desastre(prof + 1); }
  }
  const tot = h('p', { class: 'note' });
  const pinta = () => { tot.textContent = 'Inteligencia ' + sgn(intl) + ' + Teoría Mágica ' + tm + (st.mod ? ' + otros ' + sgn(st.mod) : '') + ' = ' + (intl + tm + st.mod) + ' + dado simple, contra 12.'; };
  const b = h('button', { type: 'button', class: 'btn' }, 'Tirar Inteligencia + Teoría Mágica');
  b.addEventListener('click', () => {
    const t = web.find(x => x.doc === st.tx), dd = simple(), r = intl + tm + st.mod + dd;
    anotaTirada({ n: 'Descubrir errores', pj: ctx.id, tipo: 'simple', dados: [dd], total: r, fd: 12, exito: r >= 12 });
    linea((t ? t.n + ': ' : '') + 'dado simple ' + dd + ' + ' + (intl + tm + st.mod) + ' = ' + r + ' contra 12: ' + (r >= 12 ? 'descubre los errores y los evita.' : 'no los descubre: tira como si hubiera pifiado una experimentación.'));
    if (r < 12) desastre(0);
  });
  const corr = h('button', { type: 'button', class: 'btn ghost' }, 'Marcar el texto como corregido');
  corr.addEventListener('click', async () => {
    const t = web.find(x => x.doc === st.tx); if (!t || !S.tx[t.doc]) { if (txSel) falta(txSel, 'Elige un texto de la biblioteca.'); else toast('No hay textos de la biblioteca que elegir.'); return; }
    const out = Object.assign({}, S.tx[t.doc]); delete out.errores;
    corr.disabled = true;
    const ok = await dbWrite(() => S.db.doc('textos/' + t.doc).set(stamp(out, false)), 'Texto corregido: ya no tiene errores deliberados');
    corr.disabled = false;
    if (ok) { localPut('tx', t.doc, out); t.errores = false; }
  });
  const txSel = web.length ? h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Texto' }), selectorTextos(web, st.tx || '', v => { st.tx = v; }, { id: t => t.doc, rotulo: 'Elegir un texto', vacio: 'Otro texto: elige uno de la biblioteca para ver su tarjeta.', titulo: 'Elige el texto de laboratorio' })]) : nota('La biblioteca no tiene textos de laboratorio de la web; la tirada se puede hacer igual.');
  root.append(...notas(...ERRORES_TXT), txSel,
    h('div', { class: 'fld-row' }, [velo.campo(num('Aura mágica (dados de pifia)', st.aura, v => { st.aura = Math.max(0, numv(v)); }).el), num('Otros modificadores', 0, v => { st.mod = numv(v); pinta(); }).el]),
    tot, botones(b, ctx.can && web.length ? corr : null), log);
  pinta();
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
  const opcs = () => entradas().map((e, i) => h('option', { value: String(i), text: '+' + e[0] + ' ' + e[1] + ' · ' + (e[2] || REF_BASICO) }));
  const efectos = h('select', { 'aria-label': 'Sintonización' }, opcs());
  efectos.addEventListener('change', () => { el.i = Number(efectos.value); });
  const add = h('button', { type: 'button', class: 'btn ghost' }, 'Añadir la sintonización');
  add.addEventListener('click', () => { const e = entradas()[el.i]; if (!e) return; tal.sint.push({ b: e[0], para: e[1], obj: FORMA_MATERIAL[el.o][0] }); draw(); });
  const guardar = h('button', { type: 'button', class: 'btn' }, 'Guardar el talismán');
  guardar.addEventListener('click', async () => { guardar.disabled = true; await guarda(ctx, { talisman: { n: tal.n.trim(), sint: tal.sint } }, 'Talismán guardado'); guardar.disabled = false; });
  const lat = habLevel(c, 'Latín'), esc = habLevel(c, 'Profesión: Escriba');
  const tec = Math.max(...ARTS_T.map(a => artLvl(c.arts[a]) + manaArt(c, a))), fo = Math.max(...ARTS_F.map(a => artLvl(c.arts[a]) + manaArt(c, a)));
  root.append(h('h4', { class: 'sh-rub', text: 'Talismán' }),
    ...notas('Solo podrás armonizar un objeto como tu talismán si fuiste tú quien lo preparó para ser encantado. Se tarda una estación en armonizar un objeto, y puede hacerse independientemente de tu Total de Laboratorio. Un magus solo puede tener un talismán a la vez, y si quiere crear uno nuevo, primero tiene que destruir completamente el anterior. Esto significa perder la vis y el tiempo invertidos en el primer talismán. Un magus no puede hacer un talismán para otros.',
      'Un magus puede armonizar un objeto con efectos imbuidos para que sea su talismán siempre que estos hayan sido imbuidos exclusivamente por él. Por lo tanto, un objeto en el que hayan trabajado varios magi no podrá ser armonizado como un talismán. Sin embargo, sí se puede armonizar un objeto encantado cuando un investigador principal ha recibido ayuda en el laboratorio de un asistente con El Don (ver «Ayuda en el Laboratorio», página 163).',
      'Armonizar un objeto como tu talismán tiene muchos efectos.',
      'Primero, tu talismán se considerará una parte de ti mientras lo estés tocando. Los hechizos con alcance Personal podrán afectar a tu talismán, los efectos con alcance Personal imbuidos en tu talismán podrán afectarte, y cualquier cosa que toque el talismán contará como si la estuvieras tocando tú, por lo que si tu talismán es una vara, tu alcance se prolongará significativamente. Esto también significa que siempre que estés tocando tu talismán, tu Resistencia Mágica lo protegerá.',
      'Segundo, siempre tendrás una Conexión Arcana con tu talismán, haciendo que sea sencillo encontrarlo si se pierde (pero también convertirlo en una amenaza si cae en manos enemigas).',
      'Tercero, incluso cuando no estés tocando tu talismán, este recibirá la Resistencia Mágica que ofrecen las puntuaciones de tus Formas.',
      'Por último, encantar un talismán resulta muy sencillo, y su capacidad para ser encantado se verá muy incrementada. La capacidad de un talismán es independiente de su forma y material, en vez de eso, depende del poder del magus al que está armonizado. El número máximo de peones de vis Vim que un magus puede utilizar para preparar un talismán es igual a la suma de su Técnica y su Forma más altas. A diferencia de otros objetos, la capacidad de un talismán puede ser abierta poco a poco cuando lo preparas. Un magus podría utilizar para ello un peón cada estación si quisiera, aunque fuera ineficiente.',
      'Cuando un magus imbuye efectos en un talismán, obtiene un bono de +5 a su Total de Laboratorio, por el hecho de guardar una estrecha relación con el objeto. Sin embargo, es imposible para otros magi imbuir efectos en él.'),
    h('p', { class: 'note', text: 'Tu mejor Técnica + tu mejor Forma (' + tec + ' + ' + fo + ') = ' + (tec + fo) + ' peones de vis Vim.' }),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Nombre del talismán ', inp(tal.n, v => { tal.n = v; }, { style: 'width:12em', 'aria-label': 'Nombre del talismán' })])]),
    h('p', { class: 'fl', text: 'Sintonizaciones' }),
    ...notas('Además de los poderes básicos de un talismán, podrás sintonizarlo con un tipo de magia, basándote en la forma y el material del talismán, cada vez que lo prepares para ser encantado o imbuyas en él un efecto. Utiliza la tabla de Bonos por Forma y Material para determinar qué sintonizaciones son posibles. Puede que tu talismán acepte más de una sintonización y sea capaz de sintonizarse más de una vez, pero solo podrás hacerlo una vez por estación. Por ejemplo, un magus podrá mejorar su vara talismán sintonizándola a hechizos que controlen cosas a distancia. Por tanto, tendrá un bono de +4 a las tiradas de hechizos que controlen cosas a distancia (ya que es el bono que aparece en la tabla de bonos por Forma y Material). Además, podría seguir mejorándola para ganar un +3 con rayos y proyectiles (por ejemplo), pero esto tendría que hacerlo mientras estuviera imbuyendo otro efecto.', 'Los bonos por sintonización solo se aplicarán cuando el magus esté tocando el talismán, y solo se aplicará el que sea mayor. Estos bonos modifican las Puntuaciones de Lanzamiento de la Magia Ritual, Formulaica y Espontánea, pero no se aplican a la Resistencia Mágica ni a las actividades de laboratorio. No hay límite de sintonizaciones que un talismán puede tener a la vez, aunque recuerda que solo podrás añadir una por estación. No necesitas hacer tiradas para que tu talismán tenga un bono por sintonización.'),
    lst, h('div', { class: 'fld-row' }, [tipos, efectos, add]), ctx.can ? botones(guardar) : null,
    h('h4', { class: 'sh-rub', text: 'Copiar textos de laboratorio' }),
    nota('Produces un Texto de Laboratorio cuando creas un efecto, sin que esto requiera tiempo adicional. Sin embargo, estos Textos de Laboratorio no son inmediatamente útiles para otros, ya que incluyen todo tipo de abreviaturas personales y siglas que otros no pueden entender (recuerda que en la Edad Media todo se escribe a mano). Si quieres copiar uno de tus Textos de Laboratorio para que otros puedan utilizarlo con facilidad, puedes emplear una estación para copiar un total de niveles de Textos de Laboratorio igual a tu Latín x 20. Además, en una estación puedes copiar un total de niveles de Textos de Laboratorio igual a tu Profesión: Escriba x 60 que hayan sido previamente traducidos. Ten en cuenta que copiar es una competencia diferente que escribir desde cero. Es completamente posible para un escritor experimentado ser más rápido escribiendo que copiando.'),
    h('p', { class: 'note', text: 'Latín ' + lat + ' × 20 = ' + L.copiaPropios(lat) + ' niveles. Profesión: Escriba ' + esc + ' × 60 = ' + L.copiaTraducidos(esc) + ' niveles.' }),
    ...notas('Un magus que tenga un Texto de Laboratorio de un efecto en particular, puede reproducirlo en una única estación si su Total de Laboratorio supera el nivel del efecto. Si su Total de Laboratorio es menor que el nivel del efecto, no podrá utilizar el Texto de Laboratorio hasta que su Total de Laboratorio incremente hasta ser al menos igual a dicho nivel. Un magus podrá reproducir efectos múltiples si son de la misma Técnica y Forma, y si la suma de sus niveles es menor que el Total de Laboratorio del magus. El Total de Laboratorio se calcula de la misma forma, tanto si trabajas con un Texto de Laboratorio, como si no.', 'Esto reproduce de forma casi exacta el efecto original. No se pueden cambiar las características de un hechizo o de un objeto encantado, y en el caso de estos últimos, deben tener la misma forma y utilizar el mismo material que se describen en el texto. Sin embargo, sí es posible emplear un texto derivado de imbuir un efecto concreto en un objeto con muchos poderes para imbuir solamente ese efecto. No es posible usar un Texto de Laboratorio escrito para un objeto con un encantamiento menor para imbuir poderes a un objeto mayor, ni viceversa. Los magi tampoco podrán utilizar Textos de Laboratorio ajenos que tengan que ver con imbuir poderes en talismanes. La principal diferencia entre los efectos del texto y tu resultado es tu impronta, que suplanta a la del magus que realizó el Texto de Laboratorio.', 'Si el Texto de Laboratorio es de un objeto con cargas, el magus produce un objeto con un número de cargas igual a un quinto de su Total de Laboratorio, redondeando hacia arriba.', 'El Texto de Laboratorio para un Ritual de Longevidad solo permite al magus reproducir el ritual final sin necesidad de emplear una estación en el proceso.'));
  draw();
  return root;
}

export { openLabAsist, simple, tiraExtraordinaria };
