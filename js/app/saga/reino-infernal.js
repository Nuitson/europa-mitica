/* «El Reino Infernal» («Realms of Power: The Infernal»): la página #reino-infernal (#reino-infernal--<id>), con el libro entero en pestañas agrupadas:
   la introducción y el reino infernal (auras, regiones, vis); pecado, el Diablo y los demonios; los demonios en la saga; los personajes infernales;
   los maleficia, el Ars Goetia y la magia negra; y las tradiciones infernales. El texto está en data/ri-a.json … ri-f.json (lo hacen herramientas/ri_a.py …
   ri_f.py) y las calculadoras en ricalc_a.js … ricalc_f.js (cada una exporta CALC: {id de pestaña: () => [nodos]}). Solo hay PDF en inglés: el texto va en
   inglés, literal; las fichas de los demonios ya están, traducidas, en el Bestiario (reino infernal). «Realms of Power: The Infernal» (Atlas Games, 2006;
   © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { destino, enLibro, fetchLibro } from '../libroguia.js';
import { page } from '../views.js';
import { tablaDe } from './tradiciones.js';
import { CALC as CA } from './ricalc_a.js';
import { CALC as CB } from './ricalc_b.js';
import { CALC as CC } from './ricalc_c.js';
import { CALC as CD } from './ricalc_d.js';
import { CALC as CE } from './ricalc_e.js';
import { CALC as CF } from './ricalc_f.js';
import { resaltarDudosos } from '../dudosos.js';

const GRUPOS = [['a', 'El reino infernal: auras, regiones y vis (introducción y cap. 1)', CA], ['b', 'Pecado, el Diablo y los demonios (caps. 2 a 4)', CB], ['c', 'Los demonios en la saga y las bestias corruptas (caps. 5 a 8)', CC], ['d', 'Personajes infernales (cap. 9)', CD], ['e', 'Maleficia, Ars Goetia y magia negra (caps. 10 a 12)', CE], ['f', 'Tradiciones infernales (cap. 13)', CF]];
let DATOS = null;
const cargar = () => DATOS || (DATOS = Promise.all(GRUPOS.map(g => fetchLibro('data/ri-' + g[0] + '.json')))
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

function viewReinoInfernal(k) {
  const va = destino('ri', k); // una pestaña que se fue a las guías: su enlace viejo lleva allí
  if (va) { location.replace('#' + va); return Promise.resolve(); }
  page.innerHTML = '';
  document.title = 'El Reino Infernal — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'El Reino Infernal' }),
    h('p', { class: 'doc-blurb', id: 'libro-blurb', text: 'El libro «Realms of Power: The Infernal», con su texto (en inglés, literal) y calculadoras: las auras, regiones y vis infernales, el pecado y la tentación, el Diablo y los demonios, los demonios en la saga, los personajes infernales, los maleficia, el Ars Goetia, la magia negra y las tradiciones infernales. Las fichas de los demonios están en el Bestiario (reino infernal); sus hechizos, en el catálogo; y sus Virtudes y Defectos, en el compendio.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(Ds => {
    const bl = document.getElementById('libro-blurb'); if (bl && Ds.every(D => D.es)) bl.textContent = bl.textContent.replace('(en inglés, literal)', '(traducido al castellano)'); resaltarDudosos(area, 'ri');
    const L = [];
    Ds.forEach((D, i) => (D.sec || []).map(t => enLibro('ri', t)).filter(Boolean).forEach(t => L.push({ t, g: GRUPOS[i], D }))); // sin lo que se fue a las guías (libroguia.js)
    if (!L.length) { area.replaceChildren(h('p', { class: 'note', text: 'Todavía no hay pestañas.' })); return; }
    const grupo = h('div', { role: 'group', 'aria-label': 'Temas del libro' }), panel = h('div');
    GRUPOS.forEach(g => {
      const mine = L.filter(x => x.g === g);
      if (!mine.length) return;
      grupo.append(h('p', { class: 'fh', style: 'margin:8px 0 2px' }, h('b', { text: g[1] })),
        h('div', { class: 'cg-tools' }, mine.map(x => h('button', { type: 'button', class: 'seg', 'data-k': x.t.id, onclick: () => show(x.t.id) }, x.t.n))));
    });
    const show = (id, inicio) => {
      const x = L.find(y => y.t.id === id) || L[0], t = x.t, c = x.g[2][t.id] ? x.g[2][t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Realms of Power: The Infernal, pp. ' + String(t.pags).replace('-', '–') + '.' }),
        ...(c && c.length ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t));
      if (!inicio) history.replaceState(null, '', '#reino-infernal--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + Ds[0].fuente + '.' }));
    show(L.some(x => x.t.id === k) ? k : L[0].t.id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto del libro (data/ri-a.json … ri-f.json).' })); });
}

export { viewReinoInfernal };
