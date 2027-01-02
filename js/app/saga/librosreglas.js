/* «Reglas» (#reglas), en Ayudas de juego: los libros que ya tienen su texto pasado a la web, con el texto puro (sin calculadoras), y las ventanas de
   reglas que se calculan con un personaje y no están en su ficha (personalidad y reputación, Confianza, Resistencia Mágica y Penetración, Reinos, libros
   y enseñanza, pifias, hechizos dominados, el Don, impronta, vis en bruto, Límites y Misterios): se elige el personaje y se abre la misma ventana de siempre.
   #reglas es el índice; #reglas--<libro>--<capítulo>, el capítulo entero y seguido; #reglas--<libro>--<capítulo>--<apartado> baja hasta el apartado.
   El texto es el de data/*.json, el mismo de las páginas de cada libro (que siguen teniendo sus calculadoras). Un libro nuevo se añade en LIBROS. */
import { h, load, store } from '../base.js';
import { pliegue, ponPliegue } from '../prefs.js';
import { fetchLibro } from '../libroguia.js';
import { resaltarDudosos } from '../dudosos.js';
import { page } from '../views.js';
import { S } from './state.js';
import { pjsSorted } from './core.js';
import { calc, entriesOf, esGrog, esMio, porElegir } from './rules.js';
import { tabla, tablaDe } from './tradiciones.js';
import { ritual } from './guernicus.js';
import { conConfianza, openConfianza } from './confianza.js';
import { openResistencia } from './resistencia.js';
import { openReinos } from './reinosasist.js';
import { openReglaMagia, usaMagia } from './magiaasist.js';
import { openPasoAsist } from './pasoasist.js';
import { openTiradasPers } from './tiradas.js';

/* ---------- the books: { id, n, or (the original title), en (its text is in English: data/es has the translation), pagina, caps: [[id, título, archivo]] } */
const partes = (pre, L) => L.map(([l, n]) => [l, n, pre + '-' + l]);
const mismo = L => L.map(([k, n]) => [k, n, k]);
const LIBROS = [
  ['Casas de Hermes', [
    { id: 'castas', n: 'Casas de Hermes: Castas', caps: mismo([['bonisagus', 'La Casa Bonisagus'], ['guernicus', 'La Casa Guernicus'], ['mercere', 'La Casa Mercere'], ['tremere', 'La Casa Tremere'], ['cronologia', 'Apéndice: cronología']]) },
    { id: 'societates', n: 'Casas de Hermes: Societates', caps: mismo([['flambeau', 'La Casa Flambeau'], ['jerbiton', 'La Casa Jerbiton'], ['tytalus', 'La Casa Tytalus'], ['exmiscellanea', 'La Casa Ex Miscellanea'], ['agencias', 'Apéndice: Agencias']]) },
    { id: 'cultos', n: 'Casas de Hermes: Cultos Mistéricos', caps: mismo([['misterios', 'Los Misterios'], ['bjornaer', 'La Casa Bjornaer'], ['criamon', 'La Casa Criamon'], ['merinita', 'La Casa Merinita'], ['verditius', 'La Casa Verditius']]) }]],
  ['Reinos de Poder', [
    { id: 'magia', n: 'Reinos de Poder: La Magia', caps: partes('rm', [['a', 'Lugares mágicos (cap. I)'], ['b', 'Personajes mágicos (cap. IV)'], ['d', 'Animales mágicos (cap. V)'], ['c', 'Espíritus y humanos mágicos (caps. VI y VII)'], ['e', 'Vis, objetos y elementales (cap. VIII)']]) },
    { id: 'divino', n: 'El Reino Divino', or: 'Realms of Power: The Divine', en: true, dud: 'rd', caps: partes('rd', [['a', 'El reino divino, el cielo y los ángeles (caps. 1 y 2)'], ['b', 'Bendecidos por Dios: Virtudes, reliquias y métodos (cap. 3, primera parte)'],
      ['c', 'Bendecidos por Dios: Fe verdadera, deformación y magia santa (cap. 3, segunda parte)'], ['d', 'Cristianismo mítico (cap. 4)'], ['e', 'Islam mítico (cap. 5)'], ['f', 'Judaísmo mítico (cap. 6)']]) },
    { id: 'infernal', n: 'El Reino Infernal', or: 'Realms of Power: The Infernal', en: true, dud: 'ri', caps: partes('ri', [['a', 'El reino infernal: auras, regiones y vis (introducción y cap. 1)'], ['b', 'Pecado, el Diablo y los demonios (caps. 2 a 4)'],
      ['c', 'Los demonios en la saga y las bestias corruptas (caps. 5 a 8)'], ['d', 'Personajes infernales (cap. 9)'], ['e', 'Maleficia, Ars Goetia y magia negra (caps. 10 a 12)'], ['f', 'Tradiciones infernales (cap. 13)']]) }]],
  ['Tribunales', [
    { id: 'iberia', n: 'El Tribunal de Iberia: Finis Terrae', parcial: true, caps: [['tradiciones', 'Tradiciones no herméticas y lugares de poder', 'tradiciones'], ['biblioteca', 'Apéndice I: biblioteca mundana', 'biblioteca-iberia']] },
    { id: 'provenza', n: 'El Tribunal de Provenza', or: 'Faith & Flame: The Provençal Tribunal', trad: true, parcial: true, caps: [['provenza', 'Tradiciones no herméticas, costumbres, cultos y lugares', 'provenza']] }]],
  ['La sociedad de la Europa Mítica', [
    { id: 'senores', n: 'Señores de Hombres', or: 'Lords of Men', en: true, dud: 'lom', caps: partes('lom', [['a', 'Política y títulos (caps. II a IV)'], ['b', 'Ocio noble: caza, caballos, torneos (cap. V)'], ['c', 'Señoríos y campesinos (caps. VI y VII)'],
      ['d', 'Combate de masas y asedios (cap. VIII)'], ['e', 'Reglas de combate opcionales (cap. IX)'], ['f', 'Armas y armaduras (suplemento)']]) },
    { id: 'ciudades', n: 'Ciudades y Gremios', or: 'Cities and Guilds', en: true, dud: 'cg', caps: partes('cg', [['a', 'Introducción y ciudades (cap. I)'], ['b', 'Trabajo y gremios (caps. II y III)'], ['c', 'Artesanos (cap. IV)'],
      ['d', 'Viajes y navegación (cap. V)'], ['e', 'Ferias, mercaderes y comercio (caps. VI y VII)'], ['f', 'Bienes y precios (cap. VIII y apéndice)']]) },
    { id: 'academia', n: 'Arte y Academia', or: 'Art & Academe', en: true, dud: 'aa', caps: partes('aa', [['a', 'Introducción, artes liberales y filosofía (caps. I a III)'], ['b', 'Medicina (cap. IV)'], ['c', 'Filosofía experimental: fórmulas, reactivos y triacas (cap. V)'],
      ['d', 'Educación institucional (cap. VI)'], ['e', 'Universidades (cap. VII)'], ['f', 'Artistas y apéndices (cap. VIII)']]) }]]];
const TODOS = LIBROS.flatMap(g => g[1]);
const enEs = () => !!(window.EM_I18N && window.EM_I18N.modo === 'es');
/* what to know of its text: its original title, its language and whether it is only a part of the book */
const seña = L => [L.or ? '«' + L.or + '»' : '', L.en ? (enEs() ? 'traducido al castellano' : 'texto en inglés') : L.trad ? 'traducido' : '', L.parcial ? 'solo estos capítulos' : ''].filter(Boolean).join(' · ');
const pp = p => (p ? (/[-,y]/.test(String(p)) ? 'pp. ' : 'p. ') + String(p).replace(/-/g, '–') : '');

/* ---------- the text: every kind of block the files have */
function bloque(b, I) {
  if (b.h) return h('h3', { class: 'm-sub', text: b.h });
  if (b.c) return h('h4', { class: 'm-sub4', text: b.c });
  if (b.s) return h('p', { class: 'fh' }, h('b', { text: b.s }));
  if (b.f) return h('p', { class: 'lr-f' }, h('b', { text: b.f }));
  if (b.n) return h('p', { class: 'fh', text: b.n });
  if (b.l) return h('ul', { class: 'ef-list' }, b.l.map(x => h('li', { text: x })));
  if (b.rit) return ritual(b.rit);
  if (b.caja != null) return h('aside', { class: 'cr-card lr-caja' }, [b.caja ? h('p', null, h('b', { text: b.caja })) : null].concat(b.b ? b.b.map(x => bloque(x, I)) : b.p.map(x => h('p', { text: x }))));
  if (b.tabla) return typeof b.tabla === 'string' ? tabla(b.tabla, I) : tablaDe(b.tabla.t, b.tabla.cab, b.tabla.filas, b.tabla.nota);
  return h('p', { text: b.p });
}
/* the two files that are lists and not text (the Castas' chronology and Iberia's mundane library), as sections of a chapter */
const libroTxt = l => (l.tipo || 'Libro') + (l.tema ? ' de ' + l.tema : '') + (l.esp ? ' (' + l.esp + ')' : '') + [['nivel', l.nivel], ['calidad', l.calidad]].filter(x => x[1] != null).map(x => ', ' + x[0] + ' ' + x[1]).join('');
const COMO = {
  cronologia: D => [{ id: 'fechas', n: 'Cronología de las Castas', pags: D.pags, bloques: [{ p: D.intro }].concat(D.epocas.map((e, i) => {
    const fin = D.epocas[i + 1] ? D.epocas[i + 1].a : Infinity;
    return { tabla: { t: e.n, cab: ['Año', 'Suceso'], filas: D.fechas.filter(f => f.a >= e.a && f.a < fin).map(f => [String(f.a), f.t]) } };
  })) }],
  'biblioteca-iberia': D => D.periodos.map((p, i) => ({ id: 'periodo-' + (i + 1), n: p.n, bloques: (i ? [] : [{ p: D.intro }]).concat(p.txt ? [].concat(p.txt).map(x => ({ p: x })) : [], ...p.autores.map(a => (a.n ? [{ h: a.n }] : []).concat(a.bio ? [{ p: a.bio }] : [],
    (a.obras || []).length ? [{ l: a.obras.map(o => o.t + (o.desc ? ': ' + o.desc.replace(/[.\s]+$/, '') : '') + '.' + ((o.libros || []).length ? ' ' + o.libros.map(libroTxt).join('; ') + '.' : '')) }] : []))) })),
};
const pide = f => fetch('data/' + f + '.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const CARGADOS = {};
const carga = (L, f) => CARGADOS[f] || (CARGADOS[f] = Promise.all([L.en ? fetchLibro('data/' + f + '.json') : pide(f), f === 'tradiciones' ? pide('iberia') : null])
  .then(([D, I]) => ({ sec: COMO[f] ? COMO[f](D) : D.sec || D.trad || [], fuente: D.fuente || '', I })).catch(e => { delete CARGADOS[f]; throw e; }));

/* ---------- the windows that work out of a character */
const K_PJ = 'em:reglas-pj';
const regla = (k, n) => [n, (pj, m) => m, id => openReglaMagia(id, k, n)];
/* [group, [[name, (character, uses Hermetic magic) → is it for them, opens it]]] */
const VENTANAS = [
  ['El personaje', [
    ['Tiradas de personalidad y reputación', () => true, id => openTiradasPers(id)],
    ['Puntos de Confianza', pj => conConfianza(pj), id => openConfianza(id)],
    ['Resistencia Mágica y Penetración', () => true, id => openResistencia(id)],
    ['Reinos: regiones, Fe Verdadera y fuentes de vis', (pj, m) => m, id => openReinos(id)],
    ['Libros y enseñanza', (pj, m) => m, id => openPasoAsist(id)]]],
  ['Magia Hermética', [regla('pifias', 'Pifias de hechizo'), regla('dominado', 'Habilidad del hechizo dominado'), regla('don', 'El Don'), regla('impronta', 'Impronta y voto sigil'),
    regla('vis', 'Vis en bruto'), regla('limites', 'Los Límites de la Magia Hermética'), regla('misterios', 'Misterios de las Casas')]]];
function calculadoras() {
  const caja = h('section', { class: 'lr-calc', 'data-rehace': '' });
  const pinta = () => {
    const gente = pjsSorted(true).filter(p => esMio(p._id) && !porElegir(p));
    const cab = [h('h2', { class: 'm-h', text: 'Calculadoras con un personaje' })];
    if (!gente.length) { caja.replaceChildren(...cab, h('p', { class: 'note', text: 'Aquí salen tus personajes de la saga: no hay ninguno todavía.' })); return; }
    const grupo = (n, L) => (L.length ? h('optgroup', { label: n }, L.map(p => h('option', { value: p._id }, p.nombre || 'Sin nombre'))) : null);
    const s = h('select', { id: 'lr-pj' }, [grupo('Personajes', gente.filter(p => !p.pnj && !esGrog(p))), grupo('Grogs', gente.filter(p => !p.pnj && esGrog(p))), grupo('PNJ', gente.filter(p => p.pnj))].filter(Boolean));
    const antes = load(K_PJ);
    if (gente.some(p => p._id === antes)) s.value = antes;
    const lista = h('div');
    const botones = () => {
      const id = s.value, pj = S.pj[id];
      if (!pj) return;
      const m = usaMagia(pj, calc(pj, entriesOf(id)));
      lista.replaceChildren(...VENTANAS.map(([g, L]) => [g, L.filter(v => v[1](pj, m))]).filter(x => x[1].length).map(([g, L]) => h('div', { class: 'reglas-sec' }, [h('h3', { class: 'reglas-h', text: g }),
        h('ul', { class: 'reglas-l' }, L.map(([n, , abre]) => h('li', null, h('button', { type: 'button', class: 'reglas-b', onclick: () => abre(id) }, n))))])));
    };
    s.addEventListener('change', () => { store(K_PJ, s.value); botones(); });
    botones();
    caja.replaceChildren(...cab, h('label', { class: 'lr-quien', for: 'lr-pj' }, ['Se calcula con la ficha de ', s]), lista);
  };
  caja._rehace = pinta;   // (core.js applySagaChange: the saga's data have come or changed)
  pinta();
  return caja;
}

/* ---------- the pages */
function indice() {
  document.title = 'Reglas — Europa Mítica';
  page.append(h('h1', { class: 'doc-title', text: 'Reglas' }), h('p', { class: 'doc-blurb', text: 'Los libros que ya tienen su texto en la web, para leerlos seguidos, capítulo a capítulo.' }));
  if (!(window.EM_WEB && window.EM_WEB.guest)) page.appendChild(calculadoras());
  page.appendChild(h('h2', { class: 'm-h', text: 'Libros' }));
  LIBROS.forEach(([g, L]) => page.appendChild(h('section', { class: 'reglas-sec' }, [h('h3', { class: 'reglas-h', text: g })].concat(L.map(x => {
    const k = 'reglas/' + x.id;
    const d = h('details', { class: 'cr-card lr-libro', open: pliegue(k) === '1' ? true : null }, [
      h('summary', null, [h('b', { text: x.n }), seña(x) ? h('span', { class: 'fh', text: seña(x) }) : null]),
      h('ul', { class: 'reglas-l' }, x.caps.map(c => h('li', null, h('a', { class: 'reglas-b', href: '#reglas--' + x.id + '--' + c[0], text: c[1] }))))]);
    d.addEventListener('toggle', () => { if ((pliegue(k) === '1') !== d.open) ponPliegue(k, d.open); });
    return d;
  })))));
  page.appendChild(h('p', { class: 'fh', text: 'Textos de «Ars Magica» 5.ª edición (Atlas Games; ediciones españolas de Holocubierta), con licencia CC BY-SA 4.0.' }));
  return Promise.resolve(null);
}
function capitulo(L, i, sec) {
  const c = L.caps[i], area = h('div', { class: 'lr-texto' }, h('p', { class: 'note', text: 'Cargando…' }));
  document.title = c[1] + ' — ' + L.n + ' — Europa Mítica';
  const ir = j => L.caps[j] && h('a', { class: 'btn ghost', href: '#reglas--' + L.id + '--' + L.caps[j][0] }, (j < i ? '← ' : '') + L.caps[j][1] + (j > i ? ' →' : ''));
  page.append(h('div', { class: 'crumbs' }, [h('a', { href: '#reglas', text: 'Reglas' }), h('span', { class: 'sep', text: '/' }), h('span', { text: L.n })]),
    h('h1', { class: 'doc-title', text: c[1] }), h('p', { class: 'doc-blurb', text: [L.n, seña(L)].filter(Boolean).join(' · ') + '.' }), area);
  return carga(L, c[2]).then(D => {
    const T = D.sec.map(t => ({ t, el: h('section', { class: 'lr-sec', id: 'lr-' + t.id }, [h('h2', { class: 'm-h', text: t.n }), t.pags ? h('p', { class: 'fh', text: pp(t.pags) }) : null].concat(t.bloques.map(b => bloque(b, D.I)))) }));
    // to a section without drawing the chapter again: the address says where one is
    const baja = x => e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); history.replaceState(null, '', e.currentTarget.getAttribute('href')); x.el.scrollIntoView({ block: 'start' }); };
    area.replaceChildren(...[T.length > 1 ? h('details', { class: 'cr-card lr-ind', open: true }, [h('summary', null, h('b', { text: 'En este capítulo' })),
      h('ul', null, T.map(x => h('li', null, h('a', { href: '#reglas--' + L.id + '--' + c[0] + '--' + x.t.id, onclick: baja(x), text: x.t.n }))))]) : null,
      ...T.map(x => x.el), h('nav', { class: 'lr-sig', 'aria-label': 'Capítulos' }, [ir(i - 1), ir(i + 1)].filter(Boolean)), h('p', { class: 'fh', text: 'Texto de ' + D.fuente.replace(/\.$/, '') + '.' })].filter(Boolean));
    if (L.dud) resaltarDudosos(area, L.dud);
    const x = sec && T.find(y => y.t.id === sec);
    return x ? x.el : null;
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto del libro (data/' + c[2] + '.json).' })); return null; });
}
/* resolves to the section to scroll to, or null */
function viewReglas(libro, cap, sec) {
  page.innerHTML = '';
  const L = TODOS.find(x => x.id === libro);
  return L ? capitulo(L, Math.max(0, L.caps.findIndex(c => c[0] === cap)), sec) : indice();
}

export { viewReglas };
