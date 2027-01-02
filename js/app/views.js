/* Las páginas de los documentos y la de inicio. */
import { ABBR, artOf, artVar, DATA, DOCS, esc, h, ICON, IMG, scrollHint } from './base.js';
import { conIcono } from './estandarte.js';
import { PATH } from './tree.js';
import { LIBROS_TEXTO } from './librostexto.js';
import { monta } from './buscador.js';
import { disponibles } from './secciones.js';
import { seguirEn } from './favoritos.js';
import { cargada, cargaSaga } from './carga.js';

/* ---------------------------------------------------------------- views */
const page = document.getElementById('page');
let pendingFocus = null;
// the block to scroll to when its page is drawn (saga/reglas.js)
function enfoca(k) { pendingFocus = k; }

function crumbs(docId) {
  const trail = PATH[docId] || [];
  const inSaga = trail[0] && trail[0].saga;
  const c = h('div', { class: 'crumbs' }, [h('a', { href: inSaga ? '#saga' : '#inicio', text: inSaga ? 'La saga' : DATA.root.short })]);
  (inSaga ? trail.slice(1) : trail).forEach(f => { c.appendChild(h('span', { class: 'sep', text: '/' })); c.appendChild(f.f === 'Ayudas de juego' ? h('a', { href: '#ayudas', text: f.f }) : h('span', { text: f.f })); });
  return c;
}

function viewDoc(doc, sheetId, anchor, keepY) {
  const sheet = doc.sheets.find(s => s.id === sheetId) || doc.sheets[0];
  page.innerHTML = '';
  page.appendChild(crumbs(doc.id));
  page.appendChild(h('h1', { class: 'doc-title', text: doc.title }));
  const meta = h('div', { class: 'doc-meta' }, [
    doc.web || doc.file ? h('span', { text: doc.web ? 'Se lleva desde la web' : 'Hoja de cálculo «' + doc.file + '»' }) : null,
    h('span', { text: doc.sheets.length === 1 ? '1 pestaña' : doc.sheets.length + ' pestañas' })
  ]);
  page.appendChild(meta);
  if (doc.blurb) page.appendChild(h('p', { class: 'doc-blurb', text: doc.blurb }));
  // the item guide opens the enchanted-item generator (loaded on demand: objetos.js)
  if (doc.id === 'guia-creacion-objetos') page.appendChild(h('div', { class: 'actions' }, [conIcono(h('button', { type: 'button', class: 'btn', onclick: () => import('./objetos.js').then(m => m.openObjeto({})) }, 'Diseñar un objeto mágico'), 'anillo')]));
  if (doc.sheets.length > 1) {
    const tabs = h('div', { class: 'tabs', role: 'navigation', 'aria-label': 'Pestañas de ' + doc.title });
    doc.sheets.forEach(s => {
      const a = h('a', { class: 'tab', href: '#' + doc.id + '--' + s.id, 'aria-current': s === sheet ? 'page' : null });
      if (s.art) a.appendChild(h('span', { class: 'dot art-' + ABBR[s.art].toLowerCase(), style: '--art:' + artVar(s.art) }));
      a.appendChild(document.createTextNode(s.title));
      tabs.appendChild(a);
    });
    page.appendChild(h('div', { class: 'tabs-wrap' }, tabs));
    scrollHint(tabs, tabs.querySelector('[aria-current="page"]'));
    requestAnimationFrame(() => { const cur = tabs.querySelector('[aria-current]'); if (cur) tabs.scrollLeft = Math.max(0, cur.offsetLeft - 40); });
  } else {
    page.appendChild(h('div', { style: 'height:22px' }));
  }
  const content = h('div', { class: 'content' });
  if (doc.sheets.length > 1) content.appendChild(h('h2', { class: 'sheet-h', text: sheet.title }));
  const secs = sheet.blocks.filter(b => b.t === 'sec');
  if (secs.length > 1) {
    content.appendChild(h('nav', { class: 'toc', 'aria-label': 'Secciones' }, secs.map(s => h('a', { class: 'chip', href: '#' + doc.id + '--' + sheet.id + '--' + s.id, html: (artOf(s.a) ? '<span class="dot art-' + ABBR[artOf(s.a)].toLowerCase() + '" style="--art:' + artVar(artOf(s.a)) + '"></span>' : '') + esc(s.a) }))));
  }
  content.appendChild(cargada().blocks.renderBlocks(sheet.blocks, { doc: doc, sheet: sheet }));
  page.appendChild(content);
  document.title = doc.title + (doc.sheets.length > 1 ? ' · ' + sheet.title : '') + ' — Europa Mítica';
  // focus handling
  requestAnimationFrame(() => {
    if (keepY != null) { window.scrollTo(0, keepY); return; } // live data re-render: stay put
    let target = null;
    if (pendingFocus) { target = page.querySelector('[data-k="' + CSS.escape(pendingFocus) + '"]'); pendingFocus = null; }
    else if (anchor) target = document.getElementById('a-' + anchor);
    if (target) {
      openDetails(target);
      target.scrollIntoView({ block: anchor ? 'start' : 'center' });
      if (!anchor) { target.classList.add('flash'); setTimeout(() => target.classList.remove('flash'), 2400); }
    } else window.scrollTo(0, 0);
  });
}

function docCard(d, path) {
  const ns = d.sheets.length;
  const cover = d.cover && IMG[d.cover];
  const a = h('a', { class: 'dcard' + (cover ? ' cov' : ''), href: '#' + d.id });
  if (cover) a.appendChild(h('img', { src: cover, alt: '' }));
  const inner = h('div', { class: 'in' }, [
    path ? h('div', { class: 'dp', html: ICON.folder + esc(path) }) : null,
    h('div', { class: 'dt1', text: d.title }), h('div', { class: 'db', text: d.blurb || '' }),
    h('div', { class: 'dm', text: (ns === 1 ? '1 pestaña' : ns + ' pestañas') })]);
  a.appendChild(inner);
  return a;
}

/* the book's Bestiary: a card like a document's, that opens its window (tree.js) */
function bestiarioCard() {
  return h('a', { class: 'dcard', href: '#bestiario' }, h('div', { class: 'in' }, [
    h('div', { class: 'dt1', text: 'Bestiario del libro' }),
    h('div', { class: 'db', text: 'Las criaturas del libro básico y de «Reinos de Poder», por reinos (mágico, mundano, feérico, divino e infernal), listas para añadir a la saga; Cualidades de los animales, armas naturales, crear bestias, cambiar el Tamaño y guía para crear criaturas.' }),
    h('div', { class: 'dm', text: 'Una pestaña por reino' })]));
}

/* sheets in another format, brought with an AI (saga/traspasoia.js) */
function traspasoCard() {
  return h('a', { class: 'dcard', href: '#traspaso' }, h('div', { class: 'in' }, [
    h('div', { class: 'dt1', text: 'Traer fichas con una IA' }),
    h('div', { class: 'db', text: 'El archivo de instrucciones para ChatGPT, Gemini, Claude, Copilot u otra IA: lee tus fichas en PDF, foto, Excel, Word o una carpeta de Drive y devuelve un JSON que se importa aquí.' }),
    h('div', { class: 'dm', text: 'Oficiales o de aficionados' })]));
}
/* every spell of the web (saga/hechizossaga.js) */
function hechizosCard() {
  return h('a', { class: 'dcard', href: '#hechizos' }, h('div', { class: 'in' }, [
    h('div', { class: 'dt1', text: 'Hechizos' }),
    h('div', { class: 'db', text: 'Todos los hechizos del libro básico, de los demás libros y del homebrew activado, con buscador y filtros. Dice qué magos de la saga tienen cada uno y permite marcarlos como objetivo de un mago.' }),
    h('div', { class: 'dm', text: 'Más de mil hechizos' })]));
}

/* «Reglas» (saga/librosreglas.js): the text of the books */
function reglasCard() {
  return h('a', { class: 'dcard', href: '#reglas' }, h('div', { class: 'in' }, [
    h('div', { class: 'dt1', text: 'Reglas' }),
    h('div', { class: 'db', text: 'Los libros que ya tienen su texto en la web, para leerlos seguidos, y las calculadoras de personalidad, Confianza, Resistencia Mágica y Penetración, Reinos y pifias.' }),
    h('div', { class: 'dm', text: 'Por libros y capítulos' })]));
}

/* the non-Hermetic traditions of the books, by Tribunal (saga/nohermetica.js) */
function noHermeticaCard() {
  return h('a', { class: 'dcard', href: '#nohermetica' }, h('div', { class: 'in' }, [
    h('div', { class: 'dt1', text: 'Magia no hermética' }),
    h('div', { class: 'db', text: 'Las tradiciones mágicas no herméticas de los libros, por Tribunal: en Iberia, los distaurnanja, los hechiceros astrales de Córdoba, los riadiines, los tiryāqi, los saḥirs y los yinn y los tempestiarios; en Provenza, las sorginak y los cátaros gorgiásticos. Con su texto, sus tablas y calculadoras de sus tiradas.' }),
    h('div', { class: 'dm', text: 'Por Tribunal' })]));
}

/* the Houses of the Order of Hermes (saga/orden.js), grouped in Castas, Societates and Mystery Cults */
function ordenCard() {
  return h('a', { class: 'dcard', href: '#orden' }, h('div', { class: 'in' }, [
    h('div', { class: 'dt1', text: 'Orden de Hermes' }),
    h('div', { class: 'db', text: 'Las Casas de los magi, agrupadas en Castas (Bonisagus, Guernicus, Mercere y Tremere, con sus reglas de «Casas de Hermes: Castas»), Societates y Cultos Mistéricos, con un botón para ir a cada una.' }),
    h('div', { class: 'dm', text: 'Un botón por Casa' })]));
}

/* «El Reino del Poder Mágico» (saga/reino-magico.js) and «Señores de Hombres» (saga/lords-of-men.js) */
function reinoMagicoCard() {
  return h('a', { class: 'dcard', href: '#reino-magico' }, h('div', { class: 'in' }, [
    h('div', { class: 'dt1', text: 'El Reino del Poder Mágico' }),
    h('div', { class: 'db', text: 'El libro «Reinos de Poder: La Magia» con su texto y calculadoras: las auras mágicas y el Reino Mágico, los personajes y animales mágicos, los espíritus y humanos mágicos, y la vis, los objetos y los elementales.' }),
    h('div', { class: 'dm', text: 'Una pestaña por tema' })]));
}
function reinoInfernalCard() {
  return h('a', { class: 'dcard', href: '#reino-infernal' }, h('div', { class: 'in' }, [
    h('div', { class: 'dt1', text: 'El Reino Infernal' }),
    h('div', { class: 'db', text: 'El libro «Realms of Power: The Infernal» (en inglés) con calculadoras: auras, regiones y vis infernales, pecado y tentación, el Diablo y los demonios, los personajes infernales, los maleficia, el Ars Goetia, la magia negra y las tradiciones infernales.' }),
    h('div', { class: 'dm', text: 'Una pestaña por tema' })]));
}
/* the books read whole in the common viewer (librostexto.js) */
const librosTextoCards = () => Object.keys(LIBROS_TEXTO).map(r => h('a', { class: 'dcard', href: '#' + r }, h('div', { class: 'in' }, [
  h('div', { class: 'dt1', text: LIBROS_TEXTO[r].t }), h('div', { class: 'db', text: LIBROS_TEXTO[r].blurb }), h('div', { class: 'dm', text: 'Una pestaña por tema' })])));
function reinoDivinoCard() {
  return h('a', { class: 'dcard', href: '#reino-divino' }, h('div', { class: 'in' }, [
    h('div', { class: 'dt1', text: 'El Reino Divino' }),
    h('div', { class: 'db', text: 'El libro «Realms of Power: The Divine» (en inglés) con calculadoras: auras y regiones divinas, los ángeles, las Virtudes y métodos de los bendecidos, la Fe verdadera, las reliquias y los santos, y el cristianismo, el islam y el judaísmo míticos.' }),
    h('div', { class: 'dm', text: 'Una pestaña por tema' })]));
}
function artAcademeCard() {
  return h('a', { class: 'dcard', href: '#art-academe' }, h('div', { class: 'in' }, [
    h('div', { class: 'dt1', text: 'Arte y Academia' }),
    h('div', { class: 'db', text: 'El libro «Art & Academe» (en inglés) con calculadoras: artes liberales y filosofía, medicina, filosofía experimental (fórmulas, reactivos y triacas), escuelas y universidades, y los artistas.' }),
    h('div', { class: 'dm', text: 'Una pestaña por tema' })]));
}
function lordsOfMenCard() {
  return h('a', { class: 'dcard', href: '#lords-of-men' }, h('div', { class: 'in' }, [
    h('div', { class: 'dt1', text: 'Señores de Hombres' }),
    h('div', { class: 'db', text: 'El libro «Lords of Men» (en inglés) con calculadoras: política y títulos de la nobleza, ocio noble (caza, caballos, torneos), señoríos y campesinos, combate de masas y asedios, reglas de combate opcionales y armas y armaduras.' }),
    h('div', { class: 'dm', text: 'Una pestaña por tema' })]));
}

/* the cards of one folder of the tree (its documents and those of its subfolders); sinTitulo: the page is already named after it */
function folderSection(top, sinTitulo) {
  const s = h('section', { class: 'folder-sec' });
  if (!sinTitulo) s.appendChild(h('div', { class: 'folder-h' }, [h('h2', { text: top.f }), top.about ? h('span', { class: 'path', text: top.about }) : null]));
  if (top.glance && top.glance.length) {
    const hueco = s.appendChild(h('div'));
    const pon = m => hueco.replaceWith(m.home.glanceNode(top.glance));
    if (cargada()) pon(cargada()); else cargaSaga().then(pon, () => null);
  }
  const grid = h('div', { class: 'docs' });
  (function walk(node, trail) {
    (node.children || []).forEach(c => { if (c.d) grid.appendChild(docCard(DOCS[c.d], trail.join(' / '))); });
    (node.children || []).forEach(c => { if (!c.d) walk(c, trail.concat([c.f])); });
  })(top, []);
  if (grid.children.length) s.appendChild(grid);
  return s;
}

/* el panel lateral del invitado (también lo usa saga/home.js) */
function ladoInvitado() {
  const box = document.getElementById('sagaside'), mbox = document.getElementById('masterside');
  if (!box) return;
  box.innerHTML = '';
  if (mbox) mbox.innerHTML = '';
  box.appendChild(h('div', { class: 'guest-side' }, [h('p', { text: 'Estás como invitado: ves las ayudas públicas. Entra para abrir tu saga, tus personajes y las estaciones.' }),
    h('button', { type: 'button', class: 'btn', onclick: () => window.EM_WEB.entrar() }, 'Entrar o crear cuenta')]));
}

/* the saga's own page: what belongs to this saga only (season, characters, its vis and treasury, its spreadsheets) */
function viewSaga() {
  page.innerHTML = '';
  const saga = DATA.tree.find(n => n.saga);
  const name = (window.EM_WEB && window.EM_WEB.saga && window.EM_WEB.saga.nombre) || (saga && saga.f) || 'La saga';
  page.appendChild(h('div', { class: 'crumbs' }, [h('a', { href: '#inicio', text: DATA.root.short }), h('span', { class: 'sep', text: '/' }), h('span', { text: 'La saga' })]));
  page.appendChild(h('header', { class: 'home-hero saga-hero' }, h('div', null, [
    h('div', { class: 'k', text: 'Tu saga' }), h('h1', { text: name }), h('p', { class: 'lead', text: DATA.sagaLead || '' })])));
  page.appendChild(cargada().home.homeSaga());
  if (saga) {
    const sec = folderSection(Object.assign({}, saga, { f: 'Documentos de la saga', about: 'Solo los ve esta saga' }));
    if (sec.querySelector('.dcard') || sec.querySelector('.glance')) page.appendChild(sec);
  }
  document.title = name + ' — Europa Mítica';
  window.scrollTo(0, 0);
}

/* the page of the game aids: the same for every saga and for guests */
function viewAyudas() {
  page.innerHTML = '';
  page.appendChild(h('div', { class: 'crumbs' }, [h('a', { href: '#inicio', text: DATA.root.short }), h('span', { class: 'sep', text: '/' }), h('span', { text: 'Ayudas de juego' })]));
  page.appendChild(h('header', { class: 'home-hero saga-hero' }, h('div', null, [h('h1', { text: 'Ayudas de juego' }),
    h('p', { class: 'lead', text: 'Material de consulta compartido por todas las sagas: guías para diseñar hechizos, maleficios y ritos feéricos, el compendio de virtudes y defectos, la pantalla del jugador, las tablas de artesanía y el Bestiario del libro.' })])));
  DATA.tree.filter(n => !n.saga).forEach(top => {
    const aids = top.f === 'Ayudas de juego', sec = folderSection(top, aids), grid = sec.querySelector('.docs');
    if (aids) { (grid || sec).insertBefore(reglasCard(), grid ? grid.firstChild : null); (grid || sec).appendChild(hechizosCard()); (grid || sec).appendChild(bestiarioCard()); (grid || sec).appendChild(noHermeticaCard()); (grid || sec).appendChild(ordenCard()); (grid || sec).appendChild(reinoMagicoCard()); (grid || sec).appendChild(lordsOfMenCard()); (grid || sec).appendChild(artAcademeCard()); (grid || sec).appendChild(reinoInfernalCard()); (grid || sec).appendChild(reinoDivinoCard()); (grid || sec).append(...librosTextoCards()); (grid || sec).appendChild(traspasoCard()); }
    page.appendChild(sec);
  });
  document.title = 'Ayudas de juego — Europa Mítica';
  window.scrollTo(0, 0);
}

/* the start page: the search, «Seguir en…» and a big card for each section */
function viewHome(q) {
  page.innerHTML = '';
  const hero = h('header', { class: 'home-hero' });
  hero.appendChild(h('div', null, [
    h('div', { class: 'k', text: 'Ars Magica · Quinta edición' }),
    h('h1', { text: 'Europa Mítica' }),
    h('p', { class: 'lead', text: DATA.lead })
  ]));
  const hs = h('div', { class: 'home-search' });
  hs.appendChild(h('label', { for: 'homeq', text: 'Buscar en toda la web' }));
  const sw = h('div', { class: 'search', html: ICON.search });
  const input = h('input', { type: 'search', id: 'homeq', placeholder: 'Un hechizo, una virtud, un libro, un habitante…', autocomplete: 'off' });
  sw.appendChild(input);
  hs.appendChild(sw);
  hs.appendChild(h('div', { class: 'hint', text: 'Prueba «Perdo Corpus», «Sangre Feérica», «Ordesa» o «summa».' }));
  hero.appendChild(hs);
  page.appendChild(hero);
  const results = h('div', { class: 'results', 'aria-live': 'polite' });
  page.appendChild(results);
  const secciones = h('div');
  page.appendChild(secciones);
  const W = window.EM_WEB.saga;
  if (window.EM_WEB.guest) {
    secciones.appendChild(h('div', { class: 'saga-banner' }, [
      h('div', null, [h('div', { class: 'k', text: 'Invitado' }), h('div', { class: 'sb-t', text: '¿Juegas en una saga?' }), h('div', { class: 'sb-s', text: 'Entra con tu cuenta para abrir tu saga: personajes, estaciones, vis y tesorería.' })]),
      h('button', { type: 'button', class: 'btn', onclick: () => window.EM_WEB.entrar() }, 'Entrar o crear cuenta')]));
  }
  // (filled again by favoritos.js when the saga arrives)
  secciones.appendChild(h('div', { id: 'seguirhueco' }, seguirEn()));
  secciones.appendChild(h('nav', { class: 'sec-cards', 'aria-label': 'Secciones de la web' }, disponibles().map(s =>
    h('a', { class: 'sec-card', href: s.href }, [h('span', { class: 'sec-ico', html: s.ico }), h('span', { class: 'sec-n', text: s.n }),
      h('span', { class: 'sec-d', text: s.k === 'saga' && W ? W.nombre : s.d })]))));
  if (q) input.value = q;
  monta(input, results, { alCambiar: t => { secciones.hidden = !!t; } });
  document.title = 'Europa Mítica';
  window.scrollTo(0, 0);
  return input;
}

/* a search hit inside a closed «details» (the English original…): open it, or there is nothing to scroll to */
function openDetails(el) { for (let d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true; }
function focusPending() {
  requestAnimationFrame(() => {
    if (!pendingFocus) return;
    const t = page.querySelector('[data-k="' + CSS.escape(pendingFocus) + '"]');
    pendingFocus = null;
    if (t) { openDetails(t); t.scrollIntoView({ block: 'center' }); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 2400); }
  });
}

export { enfoca, focusPending, ladoInvitado, page, pendingFocus, viewAyudas, viewDoc, viewHome, viewSaga };
