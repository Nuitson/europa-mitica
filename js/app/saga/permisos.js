/* «Opciones» › «Permisos» (solo el máster): qué pueden hacer a mano los jugadores en cada sección (saga/estado.permisos; rules.js, puede). */
import { h } from '../base.js';
import { S } from './state.js';
import { canWrite, nivelPermiso, PERMISOS_SERIE } from './rules.js';
import { writeEstado } from './seasons.js';
import { ICONOS } from './iconos.js';
import { plegable } from './sobreui.js';

const TXT = { todo: 'Todo', suyo: 'Solo lo suyo', no: 'Solo el máster' };
const TRES = ['todo', 'suyo', 'no'], DOS = ['todo', 'no'];
const GRUPOS = [
  ['Saga', [['cronica', 'Crónica', 'pergamino', TRES], ['alianzas', 'Otras alianzas', 'mapa', DOS]]],
  ['Alianza', [['ficha', 'Ficha de la alianza', 'bandera', DOS], ['biblioteca', 'Biblioteca', 'libro', TRES], ['armeria', 'Armería', 'escudo', TRES],
    ['vis', 'Vis', 'gota', TRES], ['fuentes', 'Fuentes de vis', 'olas', DOS], ['tesoreria', 'Tesorería', 'monedas', TRES]]],
  ['Personajes', [['laboratorios', 'Laboratorios', 'matraz', TRES], ['virtudes', 'Virtudes y Defectos propios', 'estrella4', TRES]]]
];

function fila(sec, nombre, icono, niveles) {
  const ahora = nivelPermiso(sec);
  const botones = niveles.map(n => h('button', { type: 'button', class: 'seg', 'aria-pressed': String(n === ahora), disabled: canWrite() ? null : true, text: TXT[n], onclick: async ev => {
    if (n === nivelPermiso(sec)) return;
    ev.target.disabled = true;
    const p = Object.assign({}, (S.estado && S.estado.permisos) || {}, { [sec]: n });
    if (await writeEstado({ permisos: p }, nombre + ': ' + TXT[n].toLowerCase())) botones.forEach((b, i) => b.setAttribute('aria-pressed', String(niveles[i] === n)));
    ev.target.disabled = false;
  } }));
  return h('div', { class: 'perm-f' }, [h('span', { class: 'perm-n' }, [h('span', { class: 'perm-ic', 'aria-hidden': 'true', html: ICONOS[icono] || '' }), nombre]),
    h('div', { class: 'perm-s', role: 'group', 'aria-label': nombre }, botones)]);
}

function permisosSec() {
  const sec = h('section', { class: 'm-sec perm' }, [h('h2', { class: 'm-h', text: 'Permisos de los jugadores' }),
    h('p', { class: 'doc-blurb', text: 'Lo que sale de las estaciones de cada jugador se guarda siempre.' })]);
  GRUPOS.forEach(([g, filas]) => sec.appendChild(plegable(h('section', { class: 'sh-sec perm-g' }, [h('h3', { class: 'sh-h', text: g })].concat(filas.map(f => fila(...f)))),
    'opciones', 'perm-' + g, '.sh-h', true)));
  const cambiados = Object.keys((S.estado && S.estado.permisos) || {}).some(k => nivelPermiso(k) !== PERMISOS_SERIE[k]);
  if (cambiados && canWrite()) sec.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => writeEstado({ permisos: {} }, 'Permisos como al principio') }, 'Como al principio')));
  return sec;
}

export { permisosSec };
