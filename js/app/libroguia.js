/* Lo que se sacó de las páginas de los libros (El Reino Infernal, El Reino Divino, Señores de Hombres) para ponerlo en las guías de Ayudas de juego
   (data/ayudas.json): los maleficia y el Ars Goetia en «Guías de maleficios», los milagros en «Guías de milagros» y los alcances, duraciones y objetivos
   nuevos en «Alcances y duraciones». El texto sigue en data/ri-*.json, rd-*.json y lom-*.json (lo hacen las herramientas de cada libro); MOVIDAS dice qué
   pestañas, o qué trozo de una pestaña, ya no salen en la página del libro, y el bloque {t: 'libro', l, s} de una guía (blocks.js) las pinta aquí con su
   texto literal y sus calculadoras. */
import { h } from './base.js';
import { tablaDe } from './saga/tradiciones.js';
import { resaltarDudosos } from './dudosos.js';

const LIBROS = {
  ri: { fuente: 'Realms of Power: The Infernal', pagina: 'reino-infernal', datos: g => 'data/ri-' + g + '.json', calc: g => import('./saga/ricalc_' + g + '.js') },
  rd: { fuente: 'Realms of Power: The Divine', pagina: 'reino-divino', datos: g => 'data/rd-' + g + '.json', calc: g => import('./saga/rdcalc_' + g + '.js') },
  lom: { fuente: 'Lords of Men', pagina: 'lords-of-men', datos: g => 'data/lom-' + g + '.json', calc: g => import('./saga/lomcalc_' + g + '.js') },
};
/* libro -> id de la pestaña -> adónde fue (la guía, con su hoja); con desde/hasta (el texto de un encabezado) solo se va ese trozo de la pestaña,
   desde el bloque «desde» hasta el anterior a «hasta» */
const MOVIDAS = {
  ri: {
    'e-maleficium': 'guias-maleficios', 'e-metodos': 'guias-maleficios', 'e-potentes': 'guias-maleficios',
    'e-parametros': 'alcances-duraciones--infernal',
    'e-consumicion': 'guias-maleficios--consumicion', 'e-diableria': 'guias-maleficios--diabolismo', 'e-efusion': 'guias-maleficios--efusion',
    'e-maldicion': 'guias-maleficios--maldicion', 'e-fantasma': 'guias-maleficios--fantasma', 'e-psicomaquia': 'guias-maleficios--psicomania',
    'e-goetia': 'guias-maleficios--ars-goetia', 'e-invocar': 'guias-maleficios--invocar', 'e-ablacion': 'guias-maleficios--ablacion',
    'e-atadura': 'guias-maleficios--atadura', 'e-mandar': 'guias-maleficios--mando',
  },
  rd: {
    'c-milagros': 'guias-milagros', 'd-milagros': 'guias-milagros--santos', 'd-invocar': 'guias-milagros--invocar',
    'c-rangos': 'alcances-duraciones--santa',
    'b-efectos': 'guias-milagros--efectos', 'b-metodos': 'guias-milagros--metodos', 'b-poderes': 'guias-milagros--poderes',
    'b-abjuracion': 'guias-milagros--abjuracion', 'b-bendicion': 'guias-milagros--bendicion', 'b-maldicion': 'guias-milagros--maldicion',
    'b-intervencion': 'guias-milagros--intervencion', 'b-trascendencia': 'guias-milagros--trascendencia', 'b-comprension': 'guias-milagros--comprension',
    'b-maravillas': 'guias-milagros--maravillas', 'c-magia': 'guias-milagros--magia-santa', 'c-beneficios': 'guias-milagros--magia-santa',
    'b-habilidades': { a: 'guias-milagros--ceremonia', desde: 'Ceremony*', hasta: 'Cursing*', calc: true },
  },
  lom: {
    'd-magia': { a: 'alcances-duraciones--senores-de-hombres', desde: 'Target: Group', hasta: 'Example Battle' },
  },
};

const titulo = b => b.h || b.c || '';
/* [i, j): el trozo de la pestaña que se fue a una guía */
function trozo(S, m) {
  const i = S.bloques.findIndex(b => titulo(b) === m.desde), j = S.bloques.findIndex((b, k) => k > i && titulo(b) === m.hasta);
  return i < 0 ? null : [i, j < 0 ? S.bloques.length : j];
}
/* la pestaña tal como sale en la página del libro: null si se fue entera a una guía; sin el trozo que se fue, si solo se fue un trozo */
function enLibro(l, S) {
  const m = (MOVIDAS[l] || {})[S.id];
  if (!m) return S;
  if (typeof m === 'string') return null;
  const r = trozo(S, m);
  return r ? Object.assign({}, S, { bloques: S.bloques.slice(0, r[0]).concat(S.bloques.slice(r[1])), sinCalc: !!m.calc }) : S;
}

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

const CARGADOS = {};
const cargar = url => CARGADOS[url] || (CARGADOS[url] = fetchLibro(url).catch(e => { delete CARGADOS[url]; throw e; }));

/* el bloque {t: 'libro', l: 'ri', s: 'e-consumicion'} de una guía: la pestaña del libro (o el trozo que se movió), con sus calculadoras si se movió entera */
function pinta(n, b) {
  const L = LIBROS[b.l], g = String(b.s || '').charAt(0), m = (MOVIDAS[b.l] || {})[b.s];
  if (!L || !g) { n.replaceChildren(h('p', { class: 'warn', text: 'Falta el texto del libro.' })); return; }
  Promise.all([cargar(L.datos(g)), m && (typeof m === 'string' || m.calc) ? L.calc(g).catch(() => null) : null]).then(([D, C]) => {
    const S = (D.sec || []).find(x => x.id === b.s);
    if (!S) { n.replaceChildren(h('p', { class: 'warn', text: 'No está la pestaña ' + b.s + ' del libro.' })); return; }
    let T = S;
    if (m && typeof m === 'object') { const r = trozo(S, m); if (r) T = Object.assign({}, S, { bloques: S.bloques.slice(r[0], r[1]) }); }
    const c = C && C.CALC && C.CALC[S.id] ? C.CALC[S.id](S) : null;
    n.replaceChildren(h('h3', { class: 'm-h', text: S.n }),
      h('p', { class: 'fh', text: L.fuente + ', p' + (/[-,]/.test(String(S.pags)) ? 'p' : '') + '. ' + String(S.pags).replace('-', '–') + ' (texto del libro, en inglés).' }),
      ...(c && c.length ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []),
      ...texto(T));
    resaltarDudosos(n, b.l, false);
  }).catch(() => n.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto del libro (' + L.datos(g) + ').' })));
}

/* el enlace viejo a una pestaña que se fue entera a una guía: adónde lleva ahora */
const destino = (l, id) => { const m = (MOVIDAS[l] || {})[id]; return typeof m === 'string' ? m : null; };

export { destino, enLibro, MOVIDAS, pinta };

/* El texto de un libro que solo está en inglés (data/<libro>-x.json): con el idioma «Castellano» (EM_I18N.modo === 'es') se carga su traducción,
   data/es/<libro>-x.json (misma estructura, con "es": true), y si no existe todavía, el original en inglés. */
export const fetchLibro = ruta => {
  const dame = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  return window.EM_I18N && window.EM_I18N.modo === 'es' ? dame(ruta.replace(/^data\//, 'data/es/')).catch(() => dame(ruta)) : dame(ruta);
};
