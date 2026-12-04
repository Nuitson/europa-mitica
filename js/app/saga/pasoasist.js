/* El Paso del Tiempo en la mesa (libro básico, cap. X): «Libros y enseñanza» en la ficha de un personaje.
   Escribir una summa o un tractatus (nivel, calidad y estaciones) y enseñar a varios alumnos (calidad y Ganancia Límite).
   Las reglas están en pasoregla.js. */
import { h, ARTS } from '../base.js';
import { S } from './state.js';
import { inp, openModal, sel } from './core.js';
import { calc, entriesOf, numv, pjCar, traitLevel } from './rules.js';
import * as P from './pasoregla.js';

const nota = t => h('p', { class: 'fh', text: t });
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
  ctx.temas.sort((x, y) => traitLevel(c, y).lv - traitLevel(c, x).lv);
  ctx.idiomas = (c.hab || []).filter(x => /^(Idiomas|Lenguas)/.test(x.cat || '') && x.xp > 0).map(x => x.n);
  const PAN = [['lib', 'Escribir un libro', pLibro], ['ens', 'Enseñar', pEnsena]];
  const area = h('div', { class: 'mg-panel' }), tabs = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Libros y enseñanza' });
  const show = k => { tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k ? 'true' : 'false')); area.replaceChildren((PAN.find(p => p[0] === k) || PAN[0])[2](ctx)); };
  PAN.forEach(p => tabs.appendChild(h('button', { type: 'button', class: 'seg', 'data-k': p[0], onclick: () => show(p[0]) }, p[1])));
  const pie = h('p', { class: 'fh', text: 'Resumen propio de «Ars Magica» 5.ª edición, cap. X «El Paso del Tiempo» (Atlas Games; edición española de Holocubierta), licencia CC BY-SA 4.0.' });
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
    const t = st.tema, arte = ARTS.includes(t), lv = t ? traitLevel(c, t).lv : 0, len = traitLevel(c, st.idioma).lv;
    const max = Math.floor(lv / 2), niv = st.nivel === '' ? max : numv(st.nivel), s = P.summa(lv, com, len, arte, niv, st.bono);
    if (!t) { out.textContent = 'Este personaje no tiene Artes ni Habilidades con puntuación.'; tr.textContent = ''; return; }
    const ok = P.puedeEscribir(lv, arte, len);
    out.textContent = (ok ? '' : 'Todavía no puede escribir un libro útil: hace falta ' + (arte ? '5 en el Arte' : '2 en la Habilidad') + ' y 5 en el idioma (tiene ' + lv + ' y ' + len + '). ')
      + 'Summa de ' + t + ': nivel ' + s.nivel + ' (como máximo ' + s.max + ', la mitad de ' + lv + '); calidad ' + s.base + (s.extra ? ' + ' + s.extra + ' por bajar el nivel = ' + s.calidad : '') + ' (tope ' + s.tope + '). '
      + (s.estaciones ? 'Acumula Comunicación ' + com + ' + ' + st.idioma + ' ' + len + ' = ' + s.pts + ' por estación hasta ' + s.total + (arte ? '' : ' (5 veces el nivel)') + ': ' + plural(s.estaciones, 'estación', 'estaciones') + '.' : 'Con ' + s.pts + ' puntos por estación no avanza.')
      + (s.nivel < s.max ? ' El nivel no puede cambiarse a mitad: o se termina con el nivel elegido o no se termina.' : '');
    tr.textContent = 'Tractatus de ' + t + ': una estación, calidad ' + P.calidadTractatus(com, st.bono) + '; puede escribir ' + P.maxTractatus(lv, arte) + ' en total.';
  }
  root.append(nota('Una summa tiene nivel (cuánto conocimiento guarda) y calidad (lo bien escrita que está). El nivel lo elige el autor, hasta la mitad de su puntuación. La calidad es Comunicación + 6; si baja el nivel, gana un punto por cada nivel bajado en un Arte o tres en una Habilidad, sin pasar de la calidad base. Cada estación suma Comunicación + idioma hasta el nivel (cinco veces el nivel en una Habilidad).'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Tema ', temaSel(ctx, st, draw)]), h('label', { class: 'fh' }, ['Idioma ', sel(ctx.idiomas.length ? ctx.idiomas : ['Latín'], st.idioma, v => { st.idioma = v; draw(); }, { 'aria-label': 'Idioma' })]),
      num('Nivel de la summa (vacío: el máximo)', '', v => { st.nivel = v; draw(); }, { min: '0', style: 'width:6.5em' }), num('Bonos de Virtudes a la calidad', 0, v => { st.bono = numv(v); draw(); })]), out, tr,
    nota('Copiar: una copia detallada de un tractatus lleva una estación, y de una summa 6 + Profesión: Escriba puntos por estación hasta su nivel; la rápida es tres veces más veloz con un punto menos de calidad. El copista necesita 3 en el idioma (y Teoría Mágica 1 para libros de Artes) o la copia sale corrupta.'));
  draw();
  return root;
}

/* =================================================================== Enseñar */
function pEnsena(ctx) {
  const { c, com } = ctx, root = h('div'), out = salida(), st = { tema: ctx.temas[0] || '', alumnos: 1, bono: 0 };
  function draw() {
    const t = st.tema, arte = ARTS.includes(t), lv = t ? traitLevel(c, t).lv : 0, ens = traitLevel(c, 'Enseñanza').lv, r = P.ensenanza(com, ens, lv, st.alumnos, arte, st.bono);
    if (!t) { out.textContent = 'Este personaje no tiene Artes ni Habilidades con puntuación.'; return; }
    out.textContent = 'Calidad de la Fuente: Comunicación ' + com + ' + Enseñanza ' + ens + ' + 3' + (r.bono ? ' + ' + r.bono + ' (' + (st.alumnos === 1 ? 'un solo alumno' : 'dos alumnos') + ')' : '') + (st.bono ? ' + ' + st.bono : '') + ' = ' + r.calidad
      + '. Ganancia Límite: ' + r.limite + ' (su puntuación en ' + t + '). Número máximo de alumnos: ' + r.max + '. ' + r.av.join(' ')
      + ' Cada alumno gana esos puntos de experiencia (sin pasar de ' + r.limite + ' ni de su propio nivel), tiene que hablar su idioma y tener menos puntuación que el profesor. El profesor no puede hacer otra cosa esa estación; gana Exposición en Enseñanza o en el idioma.';
  }
  root.append(nota('Para enseñar hace falta 2 en la Habilidad o 5 en el Arte. Un profesor puede tener hasta cinco veces su Enseñanza en alumnos (uno si tiene 0). Con un solo alumno, +6 a la calidad; con dos, +3; desde tres, nada. Las Artes Herméticas se pueden enseñar, pero a un solo alumno.'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Materia ', temaSel(ctx, st, draw)]), num('Alumnos', 1, v => { st.alumnos = Math.max(1, numv(v)); draw(); }, { min: '1', style: 'width:4.5em' }), num('Otros bonos', 0, v => { st.bono = numv(v); draw(); })]), out);
  draw();
  return root;
}

export { openPasoAsist };
