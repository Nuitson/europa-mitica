/* El Paso del Tiempo en la mesa (libro básico, cap. X): «Libros y enseñanza» en la ficha de un personaje.
   Escribir una summa o un tractatus (nivel, calidad y estaciones) y enseñar a varios alumnos (calidad y Ganancia Límite).
   Las reglas están en pasoregla.js. */
import { h, ARTS } from '../base.js';
import { S } from './state.js';
import { inp, openModal, sel } from './core.js';
import { calc, docLevel, entriesOf, habLevel, manaDocTxt, numv, pjCar, traitLevel } from './rules.js';
import * as P from './pasoregla.js';

const nota = (...ts) => h('div', null, [].concat(...ts).map(t => h('p', { class: 'fh', text: t })));
/* Texto literal de «Ars Magica» 5.ª edición, cap. X «El Paso del Tiempo» (Escribir Libros, Copiar Libros, Copias Corruptas, Enseñanza) */
const LIB_REQ = 'Un personaje debe tener una puntuación de al menos cinco en un Arte o dos en una Habilidad antes de poder escribir un libro que resulte útil. Además, debe tener una puntuación de al menos cinco en el lenguaje en el que quiera escribir el libro.';
const LIB_SUMMA = [
  'Las summae vienen definidas por dos factores: su nivel, que representa cuánto conocimiento guarda, y su calidad, que representa lo bien que está escrita.',
  'Cuando se comienza una summa, se determina el nivel del libro terminado. El autor puede escoger libremente el nivel, siendo como máximo la mitad de su puntuación en el Arte o la Habilidad en cuestión. La calidad de la summa es igual a la Comunicación del autor + 6.',
  'Si el autor elige establecer el nivel de la summa por debajo de la mitad de su puntuación, obtiene una bonificación a la calidad. Para las Artes, la bonificación es de un punto por cada nivel que la summa haya disminuido. Para las Habilidades, la bonificación es de tres puntos por cada nivel perdido. Este bono no puede exceder la calidad base de la summa, de forma que la calidad final no puede ser mayor que el doble de la Comunicación del autor + bonificaciones por Virtudes + 6.',
  'Una vez se ha determinado el nivel, se comienza a escribir. Por cada estación empleada en la escritura, el personaje acumula un número de puntos igual a su Comunicación + Lenguaje. Cuando el total de puntos iguala o supera el nivel de la summa para las Artes, o iguala o supera cinco veces el nivel de la summa para las Habilidades, se completa la summa. El nivel del libro no puede ser cambiado a mitad del proceso de escritura (por ejemplo, si el personaje mejora en ese tiempo el Arte o la Habilidad). Una vez se ha comenzado, o se termina el libro según su nivel inicial o simplemente no se termina.'];
const LIB_TRACT = [
  'Escribir un tractatus lleva una estación. La calidad de un tractatus es igual a la Comunicación del autor + 6.',
  'Un personaje solo puede escribir un número total de tractatus igual a la mitad de su puntuación en una Habilidad o a un quinto de su puntuación en un Arte, redondeando hacia arriba en ambos casos.'];
const LIB_COPIAR = [
  'Un personaje puede copiar libros de forma detallada o de forma rápida. Copiar un tractatus al detalle lleva una estación. Cada estación que el personaje invierta en copiar una summa al detalle, acumula un total de puntos igual a 6 + su puntuación en Profesión: Escriba. La copia termina cuando ha acumulado tantos puntos como el nivel de la summa. Una copia detallada tiene la misma calidad que el libro original.',
  'Un personaje puede copiar libros rápidamente, y lo hace tres veces más rápido que cuando copia al detalle. De esta forma puede hacer tres copias de un tractatus (o una copia de tres tractatus, etc.) en una estación, o acumular un total de puntos de 18 + 3 veces su puntuación en Profesión: Escriba para copiar una summa. Los libros copiados con rapidez tienen un punto menos de calidad que el libro original.',
  'Un personaje debe ser capaz de leer y escribir el lenguaje en el que está escrito el libro para copiarlo sin corromperlo. Sin embargo, una puntuación de 3 en el lenguaje es suficiente para lograr una copia exacta.',
  'Un personaje debe tener una puntuación de al menos 1 en Teoría Mágica para poder copiar un libro de Artes Herméticas o Parma Magica sin corromperlo.'];
const ENS_NOTA = [
  'Un personaje debe tener una puntuación de al menos dos en una Habilidad o cinco en un Arte antes de que pueda enseñar a otros. El profesor y el estudiante deben hablar el mismo idioma. El profesor debe tener una puntuación mayor en el Arte o la Habilidad que el estudiante.',
  'Un personaje puede enseñar a varios estudiantes. El número máximo de estudiantes es igual a cinco veces la Habilidad de Enseñanza del profesor. Si el profesor tiene una puntuación de cero en Enseñanza, solo puede tener un único estudiante. Un profesor con un único alumno obtiene un bono de +6 a la Calidad de la Fuente, tanto para una Habilidad como para un Arte. Si tiene dos estudiantes, el bono es de +3. A partir de tres alumnos ya no hay bonificación.',
  'Un profesor puede ganar puntos por Exposición en Enseñanza o en el idioma en el que impartió las clases, pero no puede hacer nada más en la estación en la que enseña.',
  'Las Artes Herméticas se pueden enseñar, pero solamente a un alumno, aplicándose el bono de +6 por tener un único estudiante.'];

const salida = () => h('p', { class: 'note', 'aria-live': 'polite' });
const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
function num(label, val, on, attrs) {
  const i = inp(val == null ? '' : String(val), v => on(v), Object.assign({ type: 'number', inputmode: 'numeric', style: 'width:5.5em', 'aria-label': label }, attrs || {}));
  return h('label', { class: 'fh' }, [label + ' ', i]);
}

function openPasoAsist(pjId, panel) {
  const pj = S.pj[pjId];
  if (!pj) return;
  const c = calc(pj, entriesOf(pjId)), ctx = { pj: pj, c: c, com: numv(pjCar(pj).Comunicación) };
  ctx.temas = ARTS.filter(a => traitLevel(c, a).lv > 0).concat((c.hab || []).filter(x => x.xp > 0 && x.cat !== 'Reputaciones').map(x => x.n));
  ctx.temas.sort((x, y) => docLevel(c, y) - docLevel(c, x));
  ctx.idiomas = (c.hab || []).filter(x => /^(Idiomas|Lenguas)/.test(x.cat || '') && x.xp > 0).map(x => x.n);
  const PAN = [['lib', 'Escribir un libro', pLibro], ['ens', 'Enseñar', pEnsena]];
  const area = h('div', { class: 'mg-panel' }), tabs = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Libros y enseñanza' });
  const show = k => { tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k ? 'true' : 'false')); area.replaceChildren((PAN.find(p => p[0] === k) || PAN[0])[2](ctx)); };
  PAN.forEach(p => tabs.appendChild(h('button', { type: 'button', class: 'seg', 'data-k': p[0], onclick: () => show(p[0]) }, p[1])));
  const pie = h('p', { class: 'fh', text: 'Texto de «Ars Magica» 5.ª edición, cap. X «El Paso del Tiempo» (Atlas Games; edición española de Holocubierta), licencia CC BY-SA 4.0.' });
  const close = openModal('Libros y enseñanza · ' + pj.nombre, [tabs, area, pie], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  show(PAN.some(p => p[0] === panel) ? panel : 'lib');
}

function temaSel(ctx, st, on) {
  return sel(ctx.temas.length ? ctx.temas : [''], st.tema, v => { st.tema = v; on(); }, { 'aria-label': 'Arte o Habilidad' });
}

/* =================================================================== Escribir un libro */
function pLibro(ctx) {
  const { c, com } = ctx, root = h('div'), out = salida(), tr = salida();
  const st = { tema: ctx.temas[0] || '', nivel: '', bono: 0, idioma: ctx.idiomas.includes('Latín') ? 'Latín' : (ctx.idiomas[0] || 'Latín') };
  function draw() {
    const t = st.tema, arte = ARTS.includes(t), lv = t ? docLevel(c, t) : 0, len = habLevel(c, st.idioma);
    const max = Math.floor(lv / 2), niv = st.nivel === '' ? max : numv(st.nivel), s = P.summa(lv, com, len, arte, niv, st.bono);
    if (!t) { out.textContent = 'Este personaje no tiene Artes ni Habilidades con puntuación.'; tr.textContent = ''; return; }
    const ok = P.puedeEscribir(lv, arte, len);
    out.textContent = (ok ? '' : 'Todavía no puede escribir un libro útil: hace falta ' + (arte ? '5 en el Arte' : '2 en la Habilidad') + ' y 5 en el idioma (tiene ' + lv + ' y ' + len + '). ')
      + 'Summa de ' + t + ': nivel ' + s.nivel + ' (como máximo ' + s.max + ', la mitad de ' + lv + '); calidad ' + s.base + (s.extra ? ' + ' + s.extra + ' por bajar el nivel = ' + s.calidad : '') + ' (tope ' + s.tope + '). '
      + (s.estaciones ? 'Acumula Comunicación ' + com + ' + ' + st.idioma + ' ' + len + ' = ' + s.pts + ' por estación hasta ' + s.total + (arte ? '' : ' (5 veces el nivel)') + ': ' + plural(s.estaciones, 'estación', 'estaciones') + '.' : 'Con ' + s.pts + ' puntos por estación no avanza.');
    tr.textContent = 'Tractatus de ' + t + ': una estación, calidad ' + P.calidadTractatus(com, st.bono) + '; puede escribir ' + P.maxTractatus(lv, arte) + ' en total. ' + manaDocTxt(c, t);
  }
  root.append(nota(LIB_REQ, LIB_SUMMA),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Tema ', temaSel(ctx, st, draw)]), h('label', { class: 'fh' }, ['Idioma ', sel(ctx.idiomas.length ? ctx.idiomas : ['Latín'], st.idioma, v => { st.idioma = v; draw(); }, { 'aria-label': 'Idioma' })]),
      num('Nivel de la summa (vacío: el máximo)', '', v => { st.nivel = v; draw(); }, { min: '0', style: 'width:6.5em' }), num('Bonos de Virtudes a la calidad', 0, v => { st.bono = numv(v); draw(); })]), out, tr,
    nota(LIB_TRACT, LIB_COPIAR));
  draw();
  return root;
}

/* =================================================================== Enseñar */
function pEnsena(ctx) {
  const { c, com } = ctx, root = h('div'), out = salida(), st = { tema: ctx.temas[0] || '', alumnos: 1, bono: 0 };
  function draw() {
    const t = st.tema, arte = ARTS.includes(t), lv = t ? docLevel(c, t) : 0, ens = habLevel(c, 'Enseñanza'), r = P.ensenanza(com, ens, lv, st.alumnos, arte, st.bono);
    if (!t) { out.textContent = 'Este personaje no tiene Artes ni Habilidades con puntuación.'; return; }
    out.textContent = 'Calidad de la Fuente: Comunicación ' + com + ' + Enseñanza ' + ens + ' + 3' + (r.bono ? ' + ' + r.bono + ' (' + (st.alumnos === 1 ? 'un solo alumno' : 'dos alumnos') + ')' : '') + (st.bono ? ' + ' + st.bono : '') + ' = ' + r.calidad
      + '. Ganancia Límite: ' + r.limite + ' (su puntuación en ' + t + '). Número máximo de alumnos: ' + r.max + '. ' + [manaDocTxt(c, t)].concat(r.av).filter(Boolean).join(' ');
  }
  root.append(nota(ENS_NOTA),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Materia ', temaSel(ctx, st, draw)]), num('Alumnos', 1, v => { st.alumnos = Math.max(1, numv(v)); draw(); }, { min: '1', style: 'width:4.5em' }), num('Otros bonos', 0, v => { st.bono = numv(v); draw(); })]), out);
  draw();
  return root;
}

export { ENS_NOTA, LIB_COPIAR, LIB_REQ, LIB_SUMMA, LIB_TRACT, openPasoAsist };
