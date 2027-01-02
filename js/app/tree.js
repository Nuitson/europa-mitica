/* El árbol de carpetas de la barra lateral. */
import { DATA, DOCS, esc, h, ICON } from './base.js';
import { LIBROS_TEXTO } from './librostexto.js';
import { monta } from './secciones.js';
import { pliegue, ponPliegue } from './prefs.js';
import { abreCronologia, conCasa } from './saga/casas.js';

/* ---------------------------------------------------------------- tree / paths */
const PATH = {}; // doc id -> [folder nodes]
(function walk(nodes, trail) {
  nodes.forEach(n => {
    if (n.d) PATH[n.d] = trail.slice();
    else walk(n.children || [], trail.concat([n]));
  });
})(DATA.tree, []);

/* a folder of the side panel that folds: the arrow before its name opens or closes it, and it is remembered (prefs.js).
   key: what it is remembered by; label: the name (a link or a plain heading); list: the <ul> inside; open0: open at first */
function foldLi(key, label, list, open0) {
  const v = pliegue(key);
  let open = v == null ? open0 !== false : v === '1';
  const name = label.textContent.trim();
  const btn = h('button', { type: 'button', class: 't-fold' });
  const li = h('li', { class: 't-fl' }, [h('div', { class: 't-row' }, [btn, label]), list]);
  const set = () => {
    list.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', (open ? 'Contraer ' : 'Expandir ') + name);
    li.classList.toggle('shut', !open);
  };
  btn.addEventListener('click', () => { open = !open; ponPliegue(key, open); set(); });
  li._abre = () => { open = true; set(); };   // (to show the page being read: nothing is remembered)
  set();
  return li;
}
const folderLabel = (name, icon) => h('div', { class: 't-folder', html: (icon || ICON.folder) + '<span>' + esc(name) + '</span>' });

/* the book's Bestiary (saga/bestiarioasist.js) is one of the game aids, a page of its own rather than a spreadsheet: its entry in the side
   panel and its card on the start page (views.js) link to #bestiario, and main.js shows it (#bestiario--<tab> opens a tab) */
const abreBestiario = k => import('./saga/bestiarioasist.js').then(m => m.viewBestiario(k));
const PATA = '<svg viewBox="0 0 16 16" fill="currentColor"><ellipse cx="3.6" cy="7" rx="1.4" ry="1.9"/><ellipse cx="6.4" cy="4.3" rx="1.4" ry="1.9"/><ellipse cx="9.6" cy="4.3" rx="1.4" ry="1.9"/><ellipse cx="12.4" cy="7" rx="1.4" ry="1.9"/><path d="M8 7.8c2 0 3.9 2.3 3.9 4 0 1.3-.9 1.9-2 1.9-.8 0-1.2-.4-1.9-.4s-1.1.4-1.9.4c-1.1 0-2-.6-2-1.9 0-1.7 1.9-4 3.9-4z"/></svg>';
function bestiarioLi() {
  return h('li', null, h('a', { class: 't-doc', href: '#bestiario', html: PATA + '<span>Bestiario del libro</span>' }));
}
/* every spell of the web (saga/hechizossaga.js): a page too, #hechizos */
const abreHechizos = () => import('./saga/hechizossaga.js').then(m => m.viewHechizos());
/* sheets in another format, brought with an AI (saga/traspasoia.js): a page too, #traspaso */
const abreTraspaso = () => import('./saga/traspasoia.js').then(m => m.viewTraspaso());
function traspasoLi() {
  return h('li', null, h('a', { class: 't-doc', href: '#traspaso', html: ICON.sheet + '<span>Traer fichas con una IA</span>' }));
}
function hechizosLi() {
  return h('li', null, h('a', { class: 't-doc', href: '#hechizos', html: ESTRELLA + '<span>Hechizos</span>' }));
}
/* the magical traditions and places of power of «El Tribunal de Iberia» (saga/tradiciones.js): a page too, #tradiciones (#tradiciones--<tradition>) */
const abreTradiciones = k => import('./saga/tradiciones.js').then(m => m.viewTradiciones(k));
/* the non-Hermetic traditions of «Faith & Flame: The Provençal Tribunal» (saga/magiaprovenza.js): a page too, #magiaprovenza (#magiaprovenza--<tradition>) */
const abreMagiaProvenza = k => import('./saga/magiaprovenza.js').then(m => m.viewMagiaProvenza(k));
const ESTRELLA = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 1l1.6 4.4L14 6l-3.5 2.9L11.6 14 8 11.3 4.4 14l1.1-5.1L2 6l4.4-.6z"/></svg>';
/* the House Bonisagus rules of «Casas de Hermes: Castas» (saga/bonisagus.js): a page too, #bonisagus (#bonisagus--<topic>) */
const abreBonisagus = k => conCasa('Bonisagus', import('./saga/bonisagus.js').then(m => m.viewBonisagus(k)));
/* the House Guernicus rules of «Casas de Hermes: Castas» (saga/guernicus.js): a page too, #guernicus (#guernicus--<topic>) */
const abreGuernicus = k => conCasa('Guernicus', import('./saga/guernicus.js').then(m => m.viewGuernicus(k)));
/* the House Tremere rules of «Casas de Hermes: Castas» (saga/tremere.js): a page too, #tremere (#tremere--<topic>) */
const abreTremere = k => conCasa('Tremere', import('./saga/tremere.js').then(m => m.viewTremere(k)));
/* #cronologia, the old page of the Castas' timeline, now opens the Crónica (saga/casas.js abreCronologia); each House page has a button
   to its history there (conCasa) */
/* the House Flambeau chapter of «Casas de Hermes: Societates» (saga/flambeau.js): a page too, #flambeau (#flambeau--<topic>), reached from the Order page */
const abreReinoInfernal = k => import('./saga/reino-infernal.js').then(m => m.viewReinoInfernal(k));
const abreReinoDivino = k => import('./saga/reino-divino.js').then(m => m.viewReinoDivino(k));
const abreArtAcademe = k => import('./saga/art-academe.js').then(m => m.viewArtAcademe(k));
const abreLordsOfMen = k => import('./saga/lords-of-men.js').then(m => m.viewLordsOfMen(k));
const abreCitiesGuilds = k => import('./saga/cities-guilds.js').then(m => m.viewCitiesGuilds(k));
const abreReinoMagico = k => import('./saga/reino-magico.js').then(m => m.viewReinoMagico(k));
const abreFlambeau = k => conCasa('Flambeau', import('./saga/flambeau.js').then(m => m.viewFlambeau(k)));
/* the Mystery Cults book (saga/misterios.js, bjornaer.js, criamon.js, merinita.js, verditius.js): pages too, #misterios, #bjornaer, #criamon, #merinita, #verditius */
const abreMisterios = k => import('./saga/misterios.js').then(m => m.viewMisterios(k));
const abreBjornaer = k => conCasa('Bjornaer', import('./saga/bjornaer.js').then(m => m.viewBjornaer(k)));
const abreCriamon = k => conCasa('Criamon', import('./saga/criamon.js').then(m => m.viewCriamon(k)));
const abreMerinita = k => conCasa('Merinita', import('./saga/merinita.js').then(m => m.viewMerinita(k)));
const abreVerditius = k => conCasa('Verditius', import('./saga/verditius.js').then(m => m.viewVerditius(k)));
/* the other Societates chapters (saga/jerbiton.js, tytalus.js, exmiscellanea.js, agencias.js): pages too, #jerbiton, #tytalus, #exmiscellanea, #agencias */
const abreJerbiton = k => conCasa('Jerbiton', import('./saga/jerbiton.js').then(m => m.viewJerbiton(k)));
const abreTytalus = k => conCasa('Tytalus', import('./saga/tytalus.js').then(m => m.viewTytalus(k)));
const abreExMiscellanea = k => conCasa('Ex Miscellanea', import('./saga/exmiscellanea.js').then(m => m.viewExMiscellanea(k)));
const abreAgencias = k => import('./saga/agencias.js').then(m => m.viewAgencias(k));
/* the House Mercere rules of «Casas de Hermes: Castas» (saga/mercere.js): a page too, #mercere (#mercere--<topic>) */
const abreMercere = k => conCasa('Mercere', import('./saga/mercere.js').then(m => m.viewMercere(k)));
/* the Houses of the Order (saga/orden.js): one page, #orden, with a button for each House, grouped in Castas, Societates and Mystery Cults */
const abreOrden = () => import('./saga/orden.js').then(m => m.viewOrden());
function ordenLi() {
  return h('li', null, h('a', { class: 't-doc', href: '#orden', html: ESTRELLA + '<span>Orden de Hermes</span>' }));
}
/* the books on the Realm of Magic and on the nobility (saga/reino-magico.js, saga/lords-of-men.js): pages too, #reino-magico and #lords-of-men */
function reinoMagicoLi() {
  return h('li', null, h('a', { class: 't-doc', href: '#reino-magico', html: ESTRELLA + '<span>El Reino del Poder Mágico</span>' }));
}
function reinoInfernalLi() {
  return h('li', null, h('a', { class: 't-doc', href: '#reino-infernal', html: ESTRELLA + '<span>El Reino Infernal</span>' }));
}
function reinoDivinoLi() {
  return h('li', null, h('a', { class: 't-doc', href: '#reino-divino', html: ESTRELLA + '<span>El Reino Divino</span>' }));
}
function artAcademeLi() {
  return h('li', null, h('a', { class: 't-doc', href: '#art-academe', html: ESTRELLA + '<span>Arte y Academia</span>' }));
}
function lordsOfMenLi() {
  return h('li', null, h('a', { class: 't-doc', href: '#lords-of-men', html: ESTRELLA + '<span>Señores de Hombres</span>' }));
}
/* the books read whole in the common viewer (librostexto.js, saga/librotexto.js) */
const abreLibroTexto = (ruta, k) => import('./saga/librotexto.js').then(m => m.viewLibroTexto(ruta, k));
const librosTextoLi = () => Object.keys(LIBROS_TEXTO).map(r => h('li', null, h('a', { class: 't-doc', href: '#' + r, html: ESTRELLA + '<span>' + esc(LIBROS_TEXTO[r].t) + '</span>' })));
function citiesGuildsLi() {
  return h('li', null, h('a', { class: 't-doc', href: '#cities-guilds', html: ESTRELLA + '<span>Ciudades y Gremios</span>' }));
}
/* the non-Hermetic traditions of the books, by Tribunal (saga/nohermetica.js): a page, #nohermetica, that leads to each Tribunal's (Magia de Iberia…) */
const abreNoHermetica = k => import('./saga/nohermetica.js').then(m => m.viewNoHermetica(k));
/* the text of the books, chapter by chapter, and the rules windows worked out with a character (saga/librosreglas.js): #reglas (#reglas--<book>--<chapter>) */
const abreReglas = (...p) => import('./saga/librosreglas.js').then(m => m.viewReglas(...p));
function reglasLi() {
  return h('li', null, h('a', { class: 't-doc', href: '#reglas', html: ICON.sheet + '<span>Reglas</span>' }));
}
function noHermeticaLi() {
  return h('li', null, h('a', { class: 't-doc', href: '#nohermetica', html: ESTRELLA + '<span>Magia no hermética</span>' }));
}

const librosUl = () => h('ul', null, [reinoMagicoLi(), lordsOfMenLi(), citiesGuildsLi(), artAcademeLi(), reinoInfernalLi(), reinoDivinoLi()].concat(librosTextoLi()));

/* the shared aids (game aids…), the entries of their section (secciones.js); the saga's own folder goes in its section (saga/home.js) */
function renderTree() {
  const root = document.getElementById('tree');
  const docLi = id => {
    const d = DOCS[id];
    return h('li', null, h('a', { class: 't-doc', href: '#' + d.id, 'data-doc': d.id, html: ICON.sheet + '<span>' + esc(d.title) + '</span>' }));
  };
  const carpeta = (name, key, dentro) => foldLi('t:' + key, folderLabel(name), dentro);
  const ul = (nodes, trail) => h('ul', null, nodes.map(n => n.d ? docLi(n.d) : carpeta(n.f, trail.concat(n.f).join('/'), ul(n.children || [], trail.concat(n.f)))));
  const pares = [];   // [key, <li>]
  DATA.tree.filter(n => !n.saga).forEach(top => {
    // «Ayudas de juego» is the section itself: its content goes straight in (another folder of the tree would be one entry)
    if (top.f !== 'Ayudas de juego') { pares.push(['f:' + top.f, carpeta(top.f, top.f, ul(top.children || [], [top.f]))]); return; }
    const key = top.f, hijos = top.children || [], esGuia = c => c.d && /^Guía/.test(DOCS[c.d].title);
    // the guides (the documents named «Guía…») and the books with a page of their own go in folders of their own, which fold too
    pares.push(['reglas', reglasLi()]);
    pares.push(['guias', carpeta('Guías', key + '/Guías', ul(hijos.filter(esGuia), [key, 'Guías']))]);
    pares.push(['libros', carpeta('Libros', key + '/Libros', librosUl())]);
    hijos.filter(c => !esGuia(c)).forEach(c => pares.push(c.d ? ['doc:' + c.d, docLi(c.d)] : ['f:' + c.f, carpeta(c.f, key + '/' + c.f, ul(c.children || [], [key, c.f]))]));
    pares.push(['hechizos', hechizosLi()], ['bestiario', bestiarioLi()], ['nohermetica', noHermeticaLi()], ['orden', ordenLi()], ['traspaso', traspasoLi()]);
  });
  root.replaceChildren(monta('ayudas', pares));
}

export { abreTraspaso, abreReinoDivino, abreReinoInfernal, abreArtAcademe, abreLordsOfMen, abreCitiesGuilds, abreReinoMagico, abreLibroTexto, abreBestiario, abreBonisagus, abreCronologia, abreFlambeau, abreMisterios, abreBjornaer, abreCriamon, abreMerinita, abreVerditius, abreJerbiton, abreTytalus, abreExMiscellanea, abreAgencias, abreNoHermetica, abreOrden, abreGuernicus, abreMercere, abreTremere, abreTradiciones, abreMagiaProvenza, abreReglas, foldLi, folderLabel, PATH, renderTree, abreHechizos };
