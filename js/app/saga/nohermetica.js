/* Magia no hermética: la página (#nohermetica) de Ayudas de juego que reúne las tradiciones mágicas no herméticas de los libros,
   separadas por Tribunal. Cada Tribunal tiene un botón a su página (con el texto, las tablas y las calculadoras) y uno por cada
   tradición, que abre su pestaña. Cuando un libro traiga tradiciones no herméticas nuevas, se añaden aquí, en el Tribunal del libro:
   una entrada más en TRIBUNALES_NH, con su página y el JSON de sus tradiciones ({ trad: [{ id, n }] }). */
import { h } from '../base.js';
import { page } from '../views.js';
import { TRIBUNALES } from '../tribunales.js';

/* [Tribunal (tribunales.js), su página, el libro, el JSON con sus tradiciones, la ruta de cada pestaña] */
const TRIBUNALES_NH = [
  ['provenza', { t: 'Magia de Provenza', href: '#magiaprovenza', libro: '«Faith & Flame: The Provençal Tribunal» (en inglés; aquí, traducido), pp. 30-31 y 89-98', datos: 'data/provenza.json', tab: id => '#magiaprovenza--' + id }],
  ['iberia', { t: 'Magia de Iberia', href: '#tradiciones', libro: '«El Tribunal de Iberia», pp. 275-314', datos: 'data/tradiciones.json', tab: id => '#tradiciones--' + id }],
];
const tribTitulo = k => { const t = TRIBUNALES.find(x => x[0] === k), n = t ? t[1] : k; return 'Tribunal ' + (/^(el|los) /.test(n) ? n.replace(/^el /, 'del ').replace(/^los /, 'de los ') : 'de ' + n); };

function viewNoHermetica() {
  page.innerHTML = '';
  document.title = 'Magia no hermética — Europa Mítica';
  page.append(h('h1', { class: 'doc-title', text: 'Magia no hermética' }),
    h('p', { class: 'doc-blurb', text: 'Las tradiciones mágicas que no son de la Orden de Hermes, de los libros de cada Tribunal: su texto, sus tablas y calculadoras de sus tiradas.' }));
  // in the order of the Tribunals of the Order
  TRIBUNALES.filter(([k]) => TRIBUNALES_NH.some(x => x[0] === k)).forEach(([k]) => {
    const x = TRIBUNALES_NH.find(y => y[0] === k)[1];
    const botones = h('div', { class: 'cg-tools', role: 'group', 'aria-label': tribTitulo(k) }, [h('a', { class: 'btn', href: x.href }, x.t)]);
    page.append(h('h2', { class: 'm-h', text: tribTitulo(k) }), h('p', { class: 'fh', text: 'De ' + x.libro + '.' }), botones);
    // a button for each tradition (not the places of power or the Tribunal's customs, which are on the Tribunal's page: «aparte»)
    fetch(x.datos).then(r => r.json()).then(d => (d.trad || []).filter(t => t.id !== 'lugares' && !t.aparte).forEach(t => botones.appendChild(h('a', { class: 'btn ghost', href: x.tab(t.id) }, t.n)))).catch(() => {});
  });
}

export { viewNoHermetica };
