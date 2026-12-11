/* La Casa Criamon: la página (#criamon, #criamon--<id>) con el capítulo III de «Casas de Hermes: Cultos Mistéricos» (pp. 87-136):
   una pestaña por tema (la Casa, la cosmología, prácticas y creencias, estigmas, el Reposo y las adulteraciones, la Caverna de las
   Sombras Danzantes, las Sendas y cada una de las cinco Sendas con sus vías e hitos, y los apéndices), con su texto entero y
   calculadoras de los acertijos, de los hitos, de los recuerdos del microcosmos y del Total para Franquear la Impostura.
   El texto está en data/criamon.json (lo hace herramientas/criamon_cultos.py). Las Nuevas Virtudes y Defectos de la Casa están
   en el compendio de Virtudes y Defectos.
   Texto de «Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { page } from '../views.js';
import { calc, linea } from './tradiciones.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/criamon.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const nota = t => h('p', { class: 'fh', text: t });
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

const CALC = {
  practicas: () => [
    calc('Acertijo con una tirada de Habilidad', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 's', l: 'Sabiduría Enigmática', v: 3 }, { k: 'f', l: 'Factor de Dificultad (3 a 25)', v: 12 }], v => {
      const b = v.i + v.s, f = Math.max(3, Math.min(25, v.f)), falta = f - b;
      return { base: null, lineas: [linea('Bono:', sg(b) + ' (Inteligencia ' + sg(v.i) + ' y Sabiduría Enigmática ' + sg(v.s) + ').'),
        linea('Para superar el Factor de Dificultad ' + f + ':', falta <= 0 ? 'basta con la tirada (el dado simple da el mínimo de 1, y ya se supera).' : falta > 10 ? 'hace falta un ' + falta + ' en el dado simple: no se puede superar sin una Habilidad mayor.' : 'hace falta sacar ' + falta + ' o más en el dado simple.'),
        nota('Tirada de Inteligencia + Sabiduría Enigmática contra un Factor de Dificultad entre 3 y 25, según la complejidad del acertijo. Quien lo plantea lo imagina al instante; quien lo responde conoce la respuesta trivial al instante y comprende la profunda tras reflexionar un año.')] };
    })],
  sendas: () => [
    calc('Hitos: Conocimiento de la Casa Criamon que hace falta', [{ k: 'n', l: 'Hito de la Senda (1 a 5)', v: 1 }, { k: 'p', l: 'Presencia del guía', v: 1 }, { k: 'c', l: 'Conocimiento de la Casa Criamon del guía', v: 5 }, { k: 'g', l: 'El guía es un fantasma de la Caverna', chk: true }], v => {
      const n = Math.max(1, Math.min(5, v.n)), g = v.g ? 9 + v.p : v.p + v.c;
      return { base: null, lineas: [linea('Conocimiento de la Casa Criamon del magus:', (n + 1) + ' o más (supera en un punto la posición del hito); para el quinto hito, 6.'),
        linea('Presencia + Conocimiento de la Casa Criamon del guía:', g + (v.g ? ' (un fantasma tiene 9 en Conocimiento y la Presencia que tenía en vida).' : ' (los Guiones del libro asumen 6).')),
        nota('Además hace falta una prueba o ritual de investidura y una mayor comprensión a través de un relato. Los Guiones de Iniciación que siguen aparecen en cada Senda.')] };
    })],
  cuerpo: () => [
    calc('Microcosmos: recordar un lugar', [{ k: 'f', l: 'Trato con el lugar', op: [[0, 'Muy familiar o de gran gesta (sin tirada)'], [6, 'Lo visita con regularidad (FD 6)'], [9, 'Lo visita cada año (FD 9)'], [12, 'No lo visita desde hace mucho (FD 12)']] },
      { k: 'b', l: 'Bonificación por un recuerdo (souvenir, tatuaje, cicatriz; 0 a 3)', v: 0 }, { k: 'i', l: 'Inteligencia', v: 2 }], v => {
      const b = Math.max(0, Math.min(3, v.b));
      return { base: null, lineas: [v.f == 0 ? linea('Tirada:', 'ninguna, si el grupo de juego está de acuerdo.') : linea('Tirada de estrés de Inteligencia:', 'dado de estrés ' + sg(v.i) + sg(b) + ' contra un Factor de Dificultad de ' + v.f + '; hace falta sacar ' + Math.max(1, v.f - v.i - b) + ' o más con el dado.'),
        nota('Pifiar la tirada implica que el magus se ha equivocado al recordar el lugar y no es consciente de su error.')] };
    })],
  impostura: () => [
    calc('Total para Franquear la Impostura', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 's', l: 'Sabiduría Enigmática', v: 3 }, { k: 'a', l: 'Aura mágica de destino', v: 3 }, { k: 'd', l: 'Destino', op: [[0, 'La Caverna de las Sombras Danzantes (siempre)'], [6, 'Un lugar muy familiar o de su alianza (6)'], [12, 'Un lugar que ha visitado (12)'], [15, 'Un lugar que no conoce (15)'], [18, 'Un lugar extraño, como Arcadia (18)']] }], v => {
      const b = v.i + v.s + v.a;
      return { base: null, lineas: [linea('Total:', 'dado simple ' + sg(b) + ' (Inteligencia + Sabiduría Enigmática + aura mágica de destino).'),
        v.d == 0 ? linea('Destino:', 'siempre puede encontrarlo (es el centro del mundo para los viajeros espirituales).') : linea('Hace falta:', v.d + ' o más, o sea ' + Math.max(1, v.d - b) + ' o más en el dado.'),
        nota('El viaje dura alrededor de una hora. Quien falla deambula perdido una hora y luego puede volver a su cuerpo o tirar de nuevo con +1 por cada hora o intento fallido.')] };
    })]
};

function texto(S) {
  return S.bloques.map(b => {
    if (b.h) return h('h3', { class: 'm-sub', text: b.h });
    if (b.c) return h('h4', { class: 'm-sub4', text: b.c });
    if (b.f) return h('p', { style: 'border-left:3px solid var(--rule);padding:4px 10px;margin:8px 0' }, h('b', { text: b.f }));
    if (b.n) return h('p', { class: 'fh', text: b.n });
    if (b.l) return h('ul', { class: 'ef-list' }, b.l.map(x => h('li', { text: x })));
    if (b.caja != null) return h('aside', { class: 'cr-card', style: 'margin:10px 0' }, [b.caja ? h('p', null, h('b', { text: b.caja })) : null, ...b.p.map(x => h('p', { text: x }))]);
    return h('p', { text: b.p });
  });
}

function viewCriamon(k) {
  page.innerHTML = '';
  document.title = 'La Casa Criamon — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'La Casa Criamon' }),
    h('p', { class: 'doc-blurb', text: 'El capítulo III de «Casas de Hermes: Cultos Mistéricos», con su texto: la Casa y su credo, la cosmología, las prácticas (acertijos, estigmas, alteración corporal), el Reposo y las adulteraciones, la Caverna de las Sombras Danzantes, las cinco Sendas con sus vías e hitos y los apéndices; con calculadoras de los acertijos, los hitos, los recuerdos del microcosmos y el Total para Franquear la Impostura.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(D => {
    const L = D.sec;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Temas de la Casa Criamon' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0], c = CALC[t.id] ? CALC[t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Casas de Hermes: Cultos Mistéricos, pp. ' + t.pags.replace('-', '–') + '.' }),
        ...(c ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t));
      if (!inicio) history.replaceState(null, '', '#criamon--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + D.fuente + '. Las Nuevas Virtudes y Defectos de la Casa están en el compendio de Virtudes y Defectos.' }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de la Casa Criamon (data/criamon.json).' })); });
}

export { viewCriamon };
