/* La matriz de Totales de Laboratorio (Técnica × Forma) dentro de la actividad de una estación (labwork.js, actividades.js),
   con el mismo aspecto que la de la ficha, y una barra de niveles usados y restantes.
   - matrizLab(pj, c, pjId, o): o.opts, lo que se pasa a labTotal (mod, ajeno, inventar, rut, horas, act); o.usado: Map
     'Técnica|Forma' → niveles que se gastan en esa casilla (se restan y se pinta lo que queda); o.marca: Set de casillas a
     resaltar; o.pick(tec, forma): pulsar una casilla; o.titulo. Devuelve el elemento.
   - barraNiveles(usado, total, txt): la barra de lo gastado sobre el total, en rojo si se pasa. */
import { ABBR, artVar, h } from '../base.js';
import { ARTS_F, ARTS_T } from '../base.js';
import { artLvl, labTotal, manaArt } from './rules.js';

const clave = (t, f) => t + '|' + f;

function matrizLab(pj, c, pjId, o) {
  o = o || {};
  const usado = o.usado || new Map(), marca = o.marca || new Set();
  const lvA = a => artLvl(c.arts[a]) + manaArt(c, a);
  const th = (a, scope, cls) => h('th', { scope: scope, class: cls + ([...marca].some(k => k.split('|').includes(a)) ? ' hl' : ''), style: '--a:' + artVar(a), title: a + ' ' + lvA(a) }, [
    h('span', { class: 'mx-n' }, [h('span', { class: 'mx-full', text: a }), h('span', { class: 'mx-ab', 'aria-hidden': 'true', text: ABBR[a] })]), h('b', { class: 'mx-lv', text: String(lvA(a)) })]);
  const vals = ARTS_F.map(f => ARTS_T.map(t => labTotal(pj, c, t, f, Object.assign({ pjId: pjId }, o.opts || {})).total));
  const all = [].concat(...vals), max = Math.max(...all), min = Math.min(...all);
  const table = h('table', { class: 'mx mx-lab', 'aria-label': (o.titulo || 'Totales de Laboratorio') + ' por Técnica y Forma' }, [
    h('colgroup', null, [h('col', { class: 'mx-c0' })].concat(ARTS_T.map(() => h('col')))),
    h('thead', null, h('tr', null, [h('td', { class: 'mx-corner' })].concat(ARTS_T.map(t => th(t, 'col', 'mx-t'))))),
    h('tbody', null, ARTS_F.map((f, i) => h('tr', null, [th(f, 'row', 'mx-f')].concat(vals[i].map((v, j) => {
      const t = ARTS_T[j], k = clave(t, f), u = usado.get(k) || 0, resto = v - u;
      const td = h('td', { class: [marca.has(k) ? 'hl' : '', u ? 'mx-uso' + (resto < 0 ? ' mx-mal' : '') : '', o.pick ? 'mx-go' : ''].filter(Boolean).join(' ') || null,
        style: '--k:' + Math.round(4 + (max > min ? (v - min) / (max - min) : 0) * 24) + '%',
        title: t + ' ' + f + ': Total de Laboratorio ' + v + (u ? ' − ' + u + ' niveles = quedan ' + resto : '') },
        u ? [h('span', { class: 'mx-tot', text: String(v) }), h('small', { class: 'mx-rest', text: '−' + u + ' → ' + resto })] : String(v));
      if (o.pick) td.addEventListener('click', () => o.pick(t, f));
      return td;
    })))))]);
  return h('div', { class: 'mx-frame mx-lab-frame' }, [o.titulo ? h('p', { class: 'fl', text: o.titulo }) : null, table]);
}

function barraNiveles(usado, total, txt) {
  const pct = total > 0 ? Math.min(100, Math.round(usado / total * 100)) : (usado ? 100 : 0), mal = usado > total;
  return h('div', { class: 'lv-bar' + (mal ? ' mal' : ''), role: 'img', 'aria-label': (txt || 'Niveles') + ': ' + usado + ' de ' + total }, [
    h('div', { class: 'lv-bar-t' }, [h('span', { text: txt || 'Niveles' }), h('b', { text: usado + ' de ' + total + (mal ? ' · se pasa ' + (usado - total) : ' · quedan ' + (total - usado)) })]),
    h('div', { class: 'lv-bar-f' }, h('span', { style: 'width:' + pct + '%' }))]);
}

export { barraNiveles, clave, matrizLab };
