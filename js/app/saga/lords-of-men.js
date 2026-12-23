/* «Señores de Hombres» («Lords of Men»): la página #lords-of-men (#lords-of-men--<id>), con el libro entero en pestañas agrupadas:
   política y títulos, ocio noble, señorío y campesinos, combate de masas y asedios, reglas de combate opcionales y armas y armaduras.
   El texto está en data/lom-a.json … lom-f.json (lo hacen herramientas/lom_a.py … lom_f.py) y las calculadoras en lomcalc_a.js … lomcalc_f.js
   (cada una exporta CALC: {id de pestaña: () => [nodos]}). Solo hay PDF en inglés: el texto va en inglés, literal. «Lords of Men»
   (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { destino, enLibro, fetchLibro } from '../libroguia.js';
import { page } from '../views.js';
import { tablaDe } from './tradiciones.js';
import { CALC as CA } from './lomcalc_a.js';
import { CALC as CB } from './lomcalc_b.js';
import { CALC as CC } from './lomcalc_c.js';
import { CALC as CD } from './lomcalc_d.js';
import { CALC as CE } from './lomcalc_e.js';
import { CALC as CF } from './lomcalc_f.js';
import { resaltarDudosos } from '../dudosos.js';

const GRUPOS = [['a', 'Política y títulos (caps. II a IV)', CA], ['b', 'Ocio noble: caza, caballos, torneos (cap. V)', CB], ['c', 'Señoríos y campesinos (caps. VI y VII)', CC], ['d', 'Combate de masas y asedios (cap. VIII)', CD], ['e', 'Reglas de combate opcionales (cap. IX)', CE], ['f', 'Armas y armaduras (suplemento)', CF]];
let DATOS = null;
const cargar = () => DATOS || (DATOS = Promise.all(GRUPOS.map(g => fetchLibro('data/lom-' + g[0] + '.json')))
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

function viewLordsOfMen(k) {
  const va = destino('lom', k); // una pestaña que se fue a las guías: su enlace viejo lleva allí
  if (va) { location.replace('#' + va); return Promise.resolve(); }
  page.innerHTML = '';
  document.title = 'Señores de Hombres — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'Señores de Hombres' }),
    h('p', { class: 'doc-blurb', id: 'lom-blurb', text: 'El libro «Lords of Men», con su texto (en inglés, literal) y calculadoras: la política y los títulos de la nobleza, el ocio noble (caza, caballos, torneos), los señoríos y los campesinos, el combate de masas y los asedios, las reglas de combate opcionales y las armas y armaduras. Sus fichas de animales están en el Bestiario; sus hechizos, en el catálogo; y sus Virtudes y Defectos, en el compendio.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(Ds => {
    const bl = document.getElementById('lom-blurb'); if (bl && Ds.every(D => D.es)) bl.textContent = bl.textContent.replace('(en inglés, literal)', '(traducido al castellano)'); resaltarDudosos(area, 'lom');
    const L = [];
    Ds.forEach((D, i) => (D.sec || []).map(t => enLibro('lom', t)).filter(Boolean).forEach(t => L.push({ t, g: GRUPOS[i], D }))); // sin lo que se fue a las guías (libroguia.js)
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
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Lords of Men, pp. ' + String(t.pags).replace('-', '–') + '.' }),
        ...(c && c.length ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t));
      if (!inicio) history.replaceState(null, '', '#lords-of-men--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + Ds[0].fuente + '.' }));
    show(L.some(x => x.t.id === k) ? k : L[0].t.id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto del libro (data/lom-a.json … lom-f.json).' })); });
}

export { viewLordsOfMen };
