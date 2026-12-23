/* «Arte y Academia» («Art & Academe»): la página #art-academe (#art-academe--<id>), con el libro entero en pestañas agrupadas:
   introducción, artes liberales y filosofía; medicina; filosofía experimental (fórmulas, inceptiones astrológicas, reactivos alquímicos y triacas);
   educación institucional; universidades; y artistas, con sus apéndices. El texto está en data/aa-a.json … aa-f.json (lo hacen herramientas/aa_a.py …
   aa_f.py) y las calculadoras en aacalc_a.js … aacalc_f.js (cada una exporta CALC: {id de pestaña: () => [nodos]}). Solo hay PDF en inglés: el texto
   va en inglés, literal. «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { fetchLibro } from '../libroguia.js';
import { page } from '../views.js';
import { tablaDe } from './tradiciones.js';
import { CALC as CA } from './aacalc_a.js';
import { CALC as CB } from './aacalc_b.js';
import { CALC as CC } from './aacalc_c.js';
import { CALC as CD } from './aacalc_d.js';
import { CALC as CE } from './aacalc_e.js';
import { CALC as CF } from './aacalc_f.js';
import { resaltarDudosos } from '../dudosos.js';

const GRUPOS = [['a', 'Introducción, artes liberales y filosofía (caps. I a III)', CA], ['b', 'Medicina (cap. IV)', CB], ['c', 'Filosofía experimental: fórmulas, reactivos y triacas (cap. V)', CC], ['d', 'Educación institucional (cap. VI)', CD], ['e', 'Universidades (cap. VII)', CE], ['f', 'Artistas y apéndices (cap. VIII)', CF]];
let DATOS = null;
const cargar = () => DATOS || (DATOS = Promise.all(GRUPOS.map(g => fetchLibro('data/aa-' + g[0] + '.json')))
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

function viewArtAcademe(k) {
  page.innerHTML = '';
  document.title = 'Arte y Academia — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'Arte y Academia' }),
    h('p', { class: 'doc-blurb', id: 'libro-blurb', text: 'El libro «Art & Academe», con su texto (en inglés, literal) y calculadoras: el trasfondo intelectual, las artes liberales y la filosofía, la medicina, la filosofía experimental (fórmulas, inceptiones astrológicas, reactivos alquímicos y triacas), la educación institucional, las universidades y los artistas. Sus fichas, en el Bestiario; sus hechizos, en el catálogo y en las guías de Artes; y sus Virtudes y Defectos, en el compendio.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(Ds => {
    const bl = document.getElementById('libro-blurb'); if (bl && Ds.every(D => D.es)) bl.textContent = bl.textContent.replace('(en inglés, literal)', '(traducido al castellano)'); resaltarDudosos(area, 'aa');
    const L = [];
    Ds.forEach((D, i) => (D.sec || []).forEach(t => L.push({ t, g: GRUPOS[i], D })));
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
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Art & Academe, pp. ' + String(t.pags).replace('-', '–') + '.' }),
        ...(c && c.length ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t));
      if (!inicio) history.replaceState(null, '', '#art-academe--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + Ds[0].fuente + '.' }));
    show(L.some(x => x.t.id === k) ? k : L[0].t.id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto del libro (data/aa-a.json … aa-f.json).' })); });
}

export { viewArtAcademe };
