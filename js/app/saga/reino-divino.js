/* «El Reino Divino» («Realms of Power: The Divine»): la página #reino-divino (#reino-divino--<id>), con el libro entero en pestañas agrupadas: el reino divino, el cielo y los ángeles;
   los bendecidos por Dios (Virtudes, reliquias, métodos y poderes, Fe verdadera, deformación, magia santa); y el cristianismo, el islam y el judaísmo míticos. El texto está en
   data/rd-a.json … rd-f.json (lo hacen herramientas/rd_a.py … rd_f.py) y las calculadoras en rdcalc_a.js … rdcalc_f.js (cada una exporta CALC: {id de pestaña: () => [nodos]}).
   Solo hay PDF en inglés: el texto va en inglés, literal; las fichas de los ángeles ya están, traducidas, en el Bestiario (reino divino). «Realms of Power: The Divine»
   (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { destino, enLibro, fetchLibro } from '../libroguia.js';
import { page } from '../views.js';
import { tablaDe } from './tradiciones.js';
import { CALC as CA } from './rdcalc_a.js';
import { CALC as CB } from './rdcalc_b.js';
import { CALC as CC } from './rdcalc_c.js';
import { CALC as CD } from './rdcalc_d.js';
import { CALC as CE } from './rdcalc_e.js';
import { CALC as CF } from './rdcalc_f.js';
import { resaltarDudosos } from '../dudosos.js';

const GRUPOS = [['a', 'El reino divino, el cielo y los ángeles (caps. 1 y 2)', CA], ['b', 'Bendecidos por Dios: Virtudes, reliquias y métodos (cap. 3, primera parte)', CB], ['c', 'Bendecidos por Dios: Fe verdadera, deformación y magia santa (cap. 3, segunda parte)', CC], ['d', 'Cristianismo mítico (cap. 4)', CD], ['e', 'Islam mítico (cap. 5)', CE], ['f', 'Judaísmo mítico (cap. 6)', CF]];
let DATOS = null;
const cargar = () => DATOS || (DATOS = Promise.all(GRUPOS.map(g => fetchLibro('data/rd-' + g[0] + '.json')))
  .catch(e => { DATOS = null; throw e; }));

function texto(S) {
  return S.bloques.map(b => {
    if (b.h) return h('h3', { class: 'm-sub', text: b.h });
    if (b.c) return h('h4', { class: 'm-sub4', text: b.c });
    if (b.f) return h('p', { style: 'border-left:3px solid var(--rule);padding:4px 10px;margin:8px 0' }, h('b', { text: b.f }));
    if (b.n) return h('p', { class: 'fh', text: b.n });
    if (b.l) return h('ul', { class: 'ef-list' }, b.l.map(x => h('li', { text: x })));
    if (b.caja != null) return h('aside', { class: 'cr-card', style: 'margin:10px 0' }, [b.caja ? h('p', null, h('b', { text: b.caja })) : null, ...b.p.map(x => h('p', { text: x }))]);
    if (b.tabla) return tablaDe(b.tabla.t, b.tabla.cab, b.tabla.filas, b.tabla.nota);
    return h('p', { text: b.p });
  });
}

function viewReinoDivino(k) {
  const va = destino('rd', k); // una pestaña que se fue a las guías: su enlace viejo lleva allí
  if (va) { location.replace('#' + va); return Promise.resolve(); }
  page.innerHTML = '';
  document.title = 'El Reino Divino — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'El Reino Divino' }),
    h('p', { class: 'doc-blurb', id: 'libro-blurb', text: 'El libro «Realms of Power: The Divine», con su texto (en inglés, literal) y calculadoras: auras y regiones divinas, los ángeles, las Virtudes y los métodos de los bendecidos, la Fe verdadera, las reliquias, los santos, y el cristianismo, el islam y el judaísmo míticos.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(Ds => {
    const bl = document.getElementById('libro-blurb'); if (bl && Ds.every(D => D.es)) bl.textContent = bl.textContent.replace('(en inglés, literal)', '(traducido al castellano)'); resaltarDudosos(area, 'rd');
    const L = [];
    Ds.forEach((D, i) => (D.sec || []).map(t => enLibro('rd', t)).filter(Boolean).forEach(t => L.push({ t, g: GRUPOS[i], D }))); // sin lo que se fue a las guías (libroguia.js)
    if (!L.length) { area.replaceChildren(h('p', { class: 'note', text: 'Todavía no hay pestañas.' })); return; }
    const grupo = h('div', { role: 'group', 'aria-label': 'Temas del libro' }), panel = h('div');
    GRUPOS.forEach(g => {
      const mine = L.filter(x => x.g === g);
      if (!mine.length) return;
      grupo.append(h('p', { class: 'fh', style: 'margin:8px 0 2px' }, h('b', { text: g[1] })),
        h('div', { class: 'cg-tools' }, mine.map(x => h('button', { type: 'button', class: 'seg', 'data-k': x.t.id, onclick: () => show(x.t.id) }, x.t.n))));
    });
    const show = (id, inicio) => {
      const x = L.find(y => y.t.id === id) || L[0], t = x.t, c = !t.sinCalc && x.g[2][t.id] ? x.g[2][t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Realms of Power: The Divine, pp. ' + String(t.pags).replace('-', '–') + '.' }),
        ...(c && c.length ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t));
      if (!inicio) history.replaceState(null, '', '#reino-divino--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + Ds[0].fuente + '.' }));
    show(L.some(x => x.t.id === k) ? k : L[0].t.id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto del libro (data/rd-a.json … rd-f.json).' })); });
}

export { viewReinoDivino };
