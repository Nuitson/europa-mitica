/* «Ciudades y Gremios» («Cities and Guilds»): la página #cities-guilds (#cities-guilds--<id>), con el libro entero en pestañas agrupadas:
   introducción y ciudades, trabajo y gremios, artesanos, viajes, ferias y comercio, y bienes y precios. El texto está en data/cg-a.json … cg-f.json
   (lo hacen herramientas/cg_a.py … cg_f.py) y las calculadoras en cgcalc_b.js y cgcalc_e.js (cada una exporta CALC: {id de pestaña: () => [nodos]}).
   Solo hay PDF en inglés: el texto va en inglés, literal. «Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { destino, enLibro, fetchLibro } from '../libroguia.js';
import { page } from '../views.js';
import { tablaDe } from './tradiciones.js';
import { CALC as CB } from './cgcalc_b.js';
import { CALC as CE } from './cgcalc_e.js';
import { resaltarDudosos } from '../dudosos.js';

const GRUPOS = [['a', 'Introducción y ciudades (cap. I)', {}], ['b', 'Trabajo y gremios (caps. II y III)', CB], ['c', 'Artesanos (cap. IV)', {}],
  ['d', 'Viajes y navegación (cap. V)', {}], ['e', 'Ferias, mercaderes y comercio (caps. VI y VII)', CE], ['f', 'Bienes y precios (cap. VIII y apéndice)', {}]];
let DATOS = null;
const cargar = () => DATOS || (DATOS = Promise.all(GRUPOS.map(g => fetchLibro('data/cg-' + g[0] + '.json')))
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

function viewCitiesGuilds(k) {
  const va = destino('cg', k);
  if (va) { location.replace('#' + va); return Promise.resolve(); }
  page.innerHTML = '';
  document.title = 'Ciudades y Gremios — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'Ciudades y Gremios' }),
    h('p', { class: 'doc-blurb', id: 'libro-blurb', text: 'El libro «Cities and Guilds», con su texto (en inglés, literal) y calculadoras: las ciudades y sus cartas, el trabajo y los gremios, los artesanos y su producción, los viajes y la navegación, las ferias y el comercio, y los bienes y precios. Sus fichas de PNJ de gremio están en el Bestiario; y sus Virtudes y Defectos, en el compendio.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(Ds => {
    const bl = document.getElementById('libro-blurb'); if (bl && Ds.every(D => D.es)) bl.textContent = bl.textContent.replace('(en inglés, literal)', '(traducido al castellano)'); resaltarDudosos(area, 'cg');
    const L = [];
    Ds.forEach((D, i) => (D.sec || []).map(t => enLibro('cg', t)).filter(Boolean).forEach(t => L.push({ t, g: GRUPOS[i], D })));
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
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Cities and Guilds, pp. ' + String(t.pags).replace('-', '–') + '.' }),
        ...(c && c.length ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t));
      if (!inicio) history.replaceState(null, '', '#cities-guilds--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + Ds[0].fuente + '.' }));
    show(L.some(x => x.t.id === k) ? k : L[0].t.id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto del libro (data/cg-a.json … cg-f.json).' })); });
}

export { viewCitiesGuilds };
