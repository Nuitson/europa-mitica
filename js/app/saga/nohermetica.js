/* Magia no hermética: la página (#nohermetica) de Ayudas de juego que reúne las tradiciones mágicas no herméticas de los libros,
   con una pestaña por Tribunal (#nohermetica--{tribunal}) y su escudo. En cada una, un botón a la página de su libro (con el texto,
   las tablas y las calculadoras) y uno por cada tradición, que abre su pestaña. Cuando un libro traiga tradiciones no herméticas
   nuevas, se añade aquí: una entrada en TRIBUNALES_NH, con su página y el JSON de sus tradiciones ({ trad: [{ id, n }] }), y, si su
   Tribunal aún no tiene pestaña, su escudo en ESCUDOS. */
import { h, scrollHint } from '../base.js';
import { page } from '../views.js';
import { TRIBUNALES } from '../tribunales.js';

/* [Tribunal (tribunales.js), su página, el libro, el JSON con sus tradiciones, la ruta de cada pestaña] */
const TRIBUNALES_NH = [
  ['provenza', { t: 'Magia de Provenza', href: '#magiaprovenza', libro: '«Faith & Flame: The Provençal Tribunal» (en inglés; aquí, traducido), pp. 30-31 y 89-98', datos: 'data/provenza.json', tab: id => '#magiaprovenza--' + id }],
  ['iberia', { t: 'Magia de Iberia', href: '#tradiciones', libro: '«El Tribunal de Iberia», pp. 275-314', datos: 'data/tradiciones.json', tab: id => '#tradiciones--' + id }],
];

/* the books give the Tribunals no arms: these are from the heraldry of the time. { Tribunal: [what it is, the drawing] } */
const FORMA = 'M2 2H38V24C38 35 30 41 20 45C10 41 2 35 2 24Z', ORO = '#e0ad2c', GULES = '#9e2a1f';
const svg = dentro => '<svg viewBox="0 0 40 47" aria-hidden="true" focusable="false">' + dentro +
  '<path d="' + FORMA + '" fill="none" stroke="#3a2a12" stroke-width="1.6"/></svg>';
const pinta = (d, color) => '<path d="' + d + '" fill="' + color + '"/>';
// the Occitan cross: one arm, hollow, with its three balls, turned four times
const brazo = a => '<g transform="rotate(' + a + ' 20 21)" fill="' + ORO + '"><path d="M18 19L13 10L20 6L27 10L22 19Z" fill="none" stroke="' + ORO +
  '" stroke-width="2" stroke-linejoin="round"/><circle cx="13" cy="10" r="1.9"/><circle cx="20" cy="6" r="1.9"/><circle cx="27" cy="10" r="1.9"/></g>';
const castillo = donde => '<path transform="' + donde + '" fill="' + ORO + '" d="M0 0H2.5V4H3.75V-2H6.25V4H7.5V0H10V10H0Z"/>';
const barras = xs => xs.map(([x, y, alto]) => '<rect x="' + x + '" y="' + y + '" width="2" height="' + alto + '" fill="' + GULES + '"/>').join('');
const ESCUDOS = {
  provenza: ['la cruz occitana (o de Tolosa)', svg(pinta(FORMA, GULES) + [0, 90, 180, 270].map(brazo).join(''))],
  iberia: ['el castillo de Castilla y las barras de Aragón', svg(
    pinta('M2 2H20V22H2Z', GULES) + pinta('M20 2H38V22H20Z', ORO) + pinta('M2 22H20V45C10 41 2 35 2 24Z', ORO) + pinta('M20 22H38V24C38 35 30 41 20 45Z', GULES) +
    castillo('translate(6 8)') + castillo('translate(24 27) scale(.85)') +
    barras([[22, 2, 20], [26, 2, 20], [30, 2, 20], [34, 2, 20], [4.2, 22, 10], [8.2, 22, 15], [12.2, 22, 18.5], [16.2, 22, 21]]))]
};
const escudo = k => h('span', { class: 'nh-emb', html: ESCUDOS[k] ? ESCUDOS[k][1] : '' });
const tribTitulo = k => { const t = TRIBUNALES.find(x => x[0] === k), n = t ? t[1] : k; return 'Tribunal ' + (/^(el|los) /.test(n) ? n.replace(/^el /, 'del ').replace(/^los /, 'de los ') : 'de ' + n); };

/* sub: the Tribunal's tab; without one, the first */
function viewNoHermetica(sub) {
  page.innerHTML = '';
  document.title = 'Magia no hermética — Europa Mítica';
  page.append(h('h1', { class: 'doc-title', text: 'Magia no hermética' }),
    h('p', { class: 'doc-blurb', text: 'Las tradiciones mágicas que no son de la Orden de Hermes, de los libros de cada Tribunal: su texto, sus tablas y calculadoras de sus tiradas.' }));
  // in the order of the Tribunals of the Order
  const con = TRIBUNALES.map(t => t[0]).filter(k => TRIBUNALES_NH.some(x => x[0] === k));
  const cur = con.includes(sub) ? sub : con[0];
  const tabs = h('div', { class: 'tabs', role: 'navigation', 'aria-label': 'Tribunales' },
    con.map(k => h('a', { class: 'tab nh-tab', href: '#nohermetica--' + k, 'aria-current': k === cur ? 'page' : null }, [escudo(k), h('span', { text: tribTitulo(k) })])));
  page.append(h('div', { class: 'tabs-wrap' }, tabs));
  scrollHint(tabs, tabs.querySelector('[aria-current="page"]'));
  page.append(h('div', { class: 'nh-head' }, [escudo(cur), h('div', null, [h('h2', { class: 'm-h', text: tribTitulo(cur) }),
    ESCUDOS[cur] ? h('p', { class: 'fh', text: 'Su escudo aquí: ' + ESCUDOS[cur][0] + ', de la heráldica de la época (los libros no le dan ninguno).' }) : null])]));
  TRIBUNALES_NH.filter(x => x[0] === cur).forEach(([, x]) => {
    const botones = h('div', { class: 'cg-tools', role: 'group', 'aria-label': x.t }, [h('a', { class: 'btn', href: x.href }, x.t)]);
    page.append(h('p', { class: 'fh', text: 'De ' + x.libro + '.' }), botones);
    // a button for each tradition (not the places of power or the Tribunal's customs, which are on the Tribunal's page: «aparte»)
    fetch(x.datos).then(r => r.json()).then(d => (d.trad || []).filter(t => t.id !== 'lugares' && !t.aparte).forEach(t => botones.appendChild(h('a', { class: 'btn ghost', href: x.tab(t.id) }, t.n)))).catch(() => {});
  });
}

export { viewNoHermetica };
