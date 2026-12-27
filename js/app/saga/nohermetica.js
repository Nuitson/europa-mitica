/* Magia no hermética: la página (#nohermetica) de Ayudas de juego que reúne las tradiciones mágicas no herméticas de los libros,
   con una pestaña por Tribunal (#nohermetica--{tribunal}) y su escudo. En cada una, un botón a la página de su libro (con el texto,
   las tablas y las calculadoras) y uno por cada tradición, que abre su pestaña. Cuando un libro traiga tradiciones no herméticas
   nuevas, se añade aquí: una entrada en TRIBUNALES_NH, con su página y el JSON de sus tradiciones ({ trad: [{ id, n }] }) o, si es un
   libro entero (librostexto.js), en DE_LIBROS, y, si su Tribunal aún no tiene pestaña, su escudo en ESCUDOS. */
import { h, scrollHint } from '../base.js';
import { page } from '../views.js';
import { TRIBUNALES } from '../tribunales.js';

/* [Tribunal (tribunales.js), su página, el libro, el JSON con sus tradiciones, la ruta de cada pestaña] */
const TRIBUNALES_NH = [
  ['provenza', { t: 'Magia de Provenza', href: '#magiaprovenza', libro: '«Faith & Flame: The Provençal Tribunal» (en inglés; aquí, traducido), pp. 30-31 y 89-98', datos: 'data/provenza.json', tab: id => '#magiaprovenza--' + id }],
  ['iberia', { t: 'Magia de Iberia', href: '#tradiciones', libro: '«El Tribunal de Iberia», pp. 275-314', datos: 'data/tradiciones.json', tab: id => '#tradiciones--' + id }],
];

/* the traditions of the books that are read whole: [Tribunal ('varios': in several, or outside the Order's lands), its name, the page,
   the book and its pages, where the book puts it] */
const DE_LIBROS = [
  ['loch-leglean', 'Gruagachan', '#magia-limitrofe--c-gruagachan', '«Magia Limítrofe», pp. 62-88', 'Sobre todo en Loch Leglean; también en Stonehenge e Hibernia.'],
  ['rin', 'Vitkir', '#magia-limitrofe--f-vitkir', '«Magia Limítrofe», pp. 135-158', 'En Escandinavia y otras tierras del norte, en los límites de la Europa Mítica.'],
  ['rin', 'Muspelli', '#magia-rival--c-muspelli', '«Magia Rival», pp. 70-101', 'En las montañas de Escandinavia, los pantanos de Dinamarca y los valles del Báltico.'],
  ['rin', 'Magia rúnica', '#magia-antigua--i-odin', '«Magia Antigua», pp. 133-143', 'La de la «Orden de Odín», en el Norte. Se busca y se integra en la teoría hermética.'],
  ['roma', 'Hermandad de Augusto', '#magia-rival--b-hermandad', '«Magia Rival», pp. 44-69', 'En el sur de Italia, entre Nápoles y la corte de Palermo.'],
  ['tebas', 'Magia Defixio', '#magia-antigua--c-defixio', '«Magia Antigua», pp. 41-53', 'De las penínsulas griega e italiana; su santuario de ejemplo está en Tebas. Se busca y se integra en la teoría hermética.'],
  ['levante', 'Necromancia cananea', '#magia-antigua--b-necromancia', '«Magia Antigua», pp. 30-40', 'De los antiguos cananeos. Se busca y se integra en la teoría hermética.'],
  ['novgorod', 'Magia hiperbórea', '#magia-antigua--h-himnos', '«Magia Antigua», pp. 103-132', 'Hiperbórea está en el extremo norte de Nóvgorod; quedan reliquias en Delos y otros lugares. Se busca y se integra en la teoría hermética.'],
  ['varios', 'Elementalistas', '#magia-limitrofe--a-elementalistas', '«Magia Limítrofe», pp. 6-37', 'Raros, en cualquier lugar; con más influencia en el Mediterráneo oriental, entre Levante y Tebas.'],
  ['varios', 'Brujas rurales', '#magia-limitrofe--b-brujas', '«Magia Limítrofe», pp. 38-61', 'Por toda la Europa Mítica.'],
  ['varios', 'Brujos ilustrados', '#magia-limitrofe--d-brujos', '«Magia Limítrofe», pp. 89-115', 'En escuelas y ciudades de toda la Europa Mítica.'],
  ['varios', 'Caminantes nocturnos', '#magia-limitrofe--e-caminantes', '«Magia Limítrofe», pp. 116-134', 'Con nombre y costumbres propias en cada región.'],
  ['varios', 'Amazonas', '#magia-rival--a-amazonas', '«Magia Rival», pp. 6-43', 'En la isla Amazonia y en enclaves de los mares Negro y Caspio.'],
  ['varios', 'Hechiceros de Soqotra', '#magia-rival--d-soqotra', '«Magia Rival», pp. 102-130', 'En la isla de Soqotra, más allá del Tribunal de Levante.'],
  ['varios', 'Lenguaje de Adán', '#magia-antigua--a-adan', '«Magia Antigua», pp. 5-28', 'La lengua del Edén. Se busca y se integra en la teoría hermética.'],
  ['varios', 'Magia de la fertilidad', '#magia-antigua--d-culto', '«Magia Antigua», pp. 54-64', 'En cuevas pintadas de toda la Europa Mítica. Se busca y se integra en la teoría hermética.'],
  ['varios', 'Magia Grigori', '#magia-antigua--e-grigori', '«Magia Antigua», pp. 65-74', 'La que enseñaron los Vigilantes antes del Diluvio. Se busca y se integra en la teoría hermética.'],
  ['varios', 'Mecánica de Herón', '#magia-antigua--f-heron', '«Magia Antigua», pp. 75-88', 'De Alejandría. Se busca y se integra en la teoría hermética.'],
  ['varios', 'Las Hespérides', '#magia-antigua--g-hesperides', '«Magia Antigua», pp. 89-102', 'En las Islas Canarias (las «Islas Púrpuras»): coordenadas mágicas, que no hace falta integrar.']
];

/* the books give the Tribunals no arms: these are composed from the heraldry of the time, each drawn apart (img/escudo-{tribunal}.svg).
   { Tribunal: [what it shows, the drawing] } */
const ESCUDOS = {
  provenza: ['la cruz occitana (o de Tolosa), de oro sobre gules', '<img src="img/escudo-provenza.svg" alt="">'],
  'loch-leglean': ['el león rampante de Escocia, de gules sobre oro, dentro de su doble trechor florlisado', '<img src="img/escudo-loch-leglean.svg" alt="">'],
  rin: ['el águila negra del Imperio sobre oro', '<img src="img/escudo-rin.svg" alt="">'],
  roma: ['las llaves de San Pedro, de oro y plata, sobre gules', '<img src="img/escudo-roma.svg" alt="">'],
  tebas: ['la cruz de Constantinopla, de oro sobre gules, con sus cuatro letras beta', '<img src="img/escudo-tebas.svg" alt="">'],
  levante: ['la cruz de Jerusalén, de oro sobre plata', '<img src="img/escudo-levante.svg" alt="">'],
  novgorod: ['el tridente de los Rúrikidas, los príncipes de la Rus, de oro sobre azur', '<img src="img/escudo-novgorod.svg" alt="">'],
  iberia: ['sobre el ajedrezado almohade, el castillo de Castilla, el león rampante coronado de León, la cruz sobre la carrasca de Sobrarbe (por Aragón), las quinas de Portugal y el cáliz con las cruces de Galicia, con las cadenas de Navarra por los lados', '<img src="img/escudo-iberia.svg" alt="">']
};
const escudo = k => h('span', { class: 'nh-emb', html: ESCUDOS[k] ? ESCUDOS[k][1] : '' });
const tribTitulo = k => { if (k === 'varios') return 'En varios Tribunales'; const t = TRIBUNALES.find(x => x[0] === k), n = t ? t[1] : k; return 'Tribunal ' + (/^(el|los) /.test(n) ? n.replace(/^el /, 'del ').replace(/^los /, 'de los ') : 'de ' + n); };

/* sub: the Tribunal's tab; without one, the first */
function viewNoHermetica(sub) {
  page.innerHTML = '';
  document.title = 'Magia no hermética — Europa Mítica';
  page.append(h('h1', { class: 'doc-title', text: 'Magia no hermética' }),
    h('p', { class: 'doc-blurb', text: 'Las tradiciones mágicas que no son de la Orden de Hermes, por Tribunales: su texto, sus tablas y calculadoras de sus tiradas.' }));
  // in the order of the Tribunals of the Order
  const con = TRIBUNALES.map(t => t[0]).concat('varios').filter(k => TRIBUNALES_NH.concat(DE_LIBROS).some(x => x[0] === k));
  const cur = con.includes(sub) ? sub : con[0];
  const tabs = h('div', { class: 'tabs', role: 'navigation', 'aria-label': 'Tribunales' },
    con.map(k => h('a', { class: 'tab nh-tab', href: '#nohermetica--' + k, 'aria-current': k === cur ? 'page' : null }, [escudo(k), h('span', { text: tribTitulo(k) })])));
  page.append(h('div', { class: 'tabs-wrap' }, tabs));
  scrollHint(tabs, tabs.querySelector('[aria-current="page"]'));
  page.append(h('div', { class: 'nh-head' }, [escudo(cur), h('div', null, [h('h2', { class: 'm-h', text: tribTitulo(cur) }),
    ESCUDOS[cur] ? h('p', { class: 'fh', text: 'Su escudo aquí, compuesto para la web con heráldica medieval (los libros no le dan ninguno): ' + ESCUDOS[cur][0] + '.' }) : null])]));
  TRIBUNALES_NH.filter(x => x[0] === cur).forEach(([, x]) => {
    const botones = h('div', { class: 'cg-tools', role: 'group', 'aria-label': x.t }, [h('a', { class: 'btn', href: x.href }, x.t)]);
    page.append(h('p', { class: 'fh', text: 'De ' + x.libro + '.' }), botones);
    // a button for each tradition (not the places of power or the Tribunal's customs, which are on the Tribunal's page: «aparte»)
    fetch(x.datos).then(r => r.json()).then(d => (d.trad || []).filter(t => t.id !== 'lugares' && !t.aparte).forEach(t => botones.appendChild(h('a', { class: 'btn ghost', href: x.tab(t.id) }, t.n)))).catch(() => {});
  });
  const suyas = DE_LIBROS.filter(x => x[0] === cur);
  if (suyas.length) page.append(h('div', { class: 'docs' }, suyas.map(([, n, href, libro, donde]) => h('a', { class: 'dcard', href }, h('div', { class: 'in' }, [
    h('div', { class: 'dt1', text: n }), h('div', { class: 'db', text: donde }), h('div', { class: 'dm', text: libro })])))));
}

export { viewNoHermetica };
