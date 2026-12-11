/* La Casa Verditius: la página (#verditius, #verditius--<id>) con el capítulo V de «Casas de Hermes: Cultos Mistéricos» (pp. 195-234):
   una pestaña por tema (los magi, el Culto Mistérico, la Hibris, las Ordalías, las cofradías, los ocho Misterios Interiores, los objetos
   de los apéndices y los bonos por Forma y Material), con su texto entero y calculadoras del precio de los encantamientos, los compañeros
   de forja, el Total de Iniciación, la Hibris, las herramientas de lanzamiento, los objetos de calidad, la reforja, las runas antiguas
   y los autómatas. El texto está en data/verditius.json (lo hace herramientas/verditius_cultos.py).
   Texto de «Casas de Hermes: Cultos Mistéricos» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { page } from '../views.js';
import { calc, dec, linea, tablaDe } from './tradiciones.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/verditius.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const nota = t => h('p', { class: 'fh', text: t });
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

/* ---------- los bonos de los Guiones de Iniciación Verditius (p. 201) */
const GUIONES = [
  ['viaje', 'El Iniciado viaja a una de las Fraguas de Hefesto o a otro lugar específico', 3], ['busq', 'El Iniciado realiza una Búsqueda específica', 3], ['unica', 'El Iniciado realiza una Búsqueda única', 6],
  ['ordMen', 'Ordalía con un Defecto Menor durante la Iniciación', 3], ['ordMay', 'Ordalía con un Defecto Mayor específico durante la Iniciación', 9],
  ['tiempoI', 'El Iniciado Sacrifica su tiempo (una vez por Iniciación)', 1], ['objMen', 'El Iniciado Sacrifica un objeto encantado menor (al menos una cuarta magnitud)', 3],
  ['talisman', 'El Iniciado Sacrifica su talismán o un objeto mayor (al menos una séptima magnitud)', 6], ['tiempoM', 'El Mistagogo Sacrifica su tiempo', 3],
  ['riquezas', 'El Mistagogo Sacrifica riquezas materiales (una vez por Iniciación)', 1], ['exterior', 'El Iniciado aprende el Misterio Exterior al tiempo que las Artes Herméticas', 6]];

/* ---------- la tabla «Aumentar la Hibris» (p. 203) */
const HIBRIS = [
  ['Vender o fabricar para otro un objeto con cargas o un objeto de calidad a cambio de dinero o vis', 1], ['Reparar o reforjar un objeto para otro por dinero', 1],
  ['Vender o fabricar para otro un encantamiento menor', 1], ['Vender o fabricar para otro un objeto imbuido', 3], ['Vender o fabricar para otro un objeto armónico', 6],
  ['Vender un autómata (1 por magnitud del Poder)', 'p'], ['Ganar el Concurso en la categoría de aprendiz', 1], ['Ganar el Concurso en la categoría de oficial', 3],
  ['Ganar el Concurso en la categoría de maestro', 6], ['Aprender un nuevo Misterio Interior Menor de la Casa', 1], ['Aprender un nuevo Misterio Interior Mayor de la Casa', 3],
  ['Declarar una vendetta', 1], ['Ganar una vendetta', 3]];

/* las magnitudes de un nivel (de 1 a 5, una; de 6 a 10, dos…) */
const magn = n => Math.max(0, Math.ceil(n / 5));

/* ---------- las calculadoras de cada sección */
const CALC = {
  magi: () => [
    calc('El precio de un encantamiento', [{ k: 'v', l: 'Peones de vis usados en el objeto', v: 10 }, { k: 'p', l: 'Libras Míticas que vale un peón de vis en tu saga', v: 10 },
      { k: 'e', l: 'Si no usa vis: vis que habría extraído en ese tiempo', v: 0 }], v => {
      const vis = v.v > 0 ? v.v : v.e;
      return { base: null, lineas: [
        linea('Entre magi:', (2 * vis) + ' peones de vis (el doble de la vis necesaria' + (v.v > 0 ? ' para construirlo, además de la vis necesaria para el proyecto' : ', que es la que podría haber extraído en ese tiempo') + '), más los ingredientes que haga falta.'),
        linea('A mundanos (precio de la Casa):', dec(15 * vis) + ' Libras Míticas (quince Libras Míticas por peón de vis); con tu peón a ' + v.p + ' Libras, el precio oficial es de 1,5 veces el valor del peón por peón: ' + dec(1.5 * v.p * vis) + ' Libras.'),
        nota('Los precios fluctúan con la oferta, la demanda y la inflación; cobrar de más o de menos sobre el precio actual despierta la ira de la Casa y suele acabar en una vendetta. El resto de magi pueden cobrar lo que quieran.')] };
    }),
    calc('Los compañeros de forja', [{ k: 'l', l: 'Liderazgo del magus', v: 3 }, { k: 'n', l: 'Compañeros de forja que tiene', v: 3 }, { k: 'm', l: 'Habilidad de Manufactura de cada compañero', v: 5 }], v => {
      const u = Math.min(v.n, v.l);
      return { base: null, lineas: [linea('Compañeros que cuentan:', u + ' (el máximo es el Liderazgo, ' + v.l + '; los aprendices no cuentan).'),
        linea('Bono al Total de Laboratorio:', sg(u * Math.floor(v.m / 5)) + ' (+1 por cada 5 niveles de Manufactura de cada compañero que cuente).'),
        nota('Los compañeros deben tener la misma Habilidad de Manufactura que el magus y este tiene que utilizarla durante la estación para beneficiarse del bono.')] };
    })
  ],
  culto: () => [
    calc('Total de Iniciación', [{ k: 'p', l: 'Presencia del Mistagogo', v: 1 }, { k: 'c', l: 'Conocimiento del Culto de Verditius del Mistagogo', v: 4 }, { k: 'o', l: 'Otros bonos del Guion (la Introducción del libro)', v: 0 },
      { k: 'n', l: 'Nivel Objetivo de la Iniciación', v: 15 }, ...GUIONES.map(g => ({ k: g[0], l: sg(g[2]) + ' ' + g[1], chk: false }))], v => {
      const b = GUIONES.reduce((s, g) => s + (v[g[0]] ? g[2] : 0), 0) + v.o, t = v.p + v.c + b;
      return { base: null, lineas: [linea('Bono del Guion:', sg(b) + '.'), linea('Total de Iniciación:', t + ' (Presencia ' + sg(v.p) + ' + Conocimiento del Culto ' + v.c + ' + Bono del Guion ' + sg(b) + ').'),
        linea('Frente al Nivel Objetivo ' + v.n + ':', t >= v.n ? 'lo iguala o supera: la Iniciación sale bien (margen ' + (t - v.n) + ').' : 'no llega (faltan ' + (v.n - t) + '): hacen falta más bonos del Guion.'),
        nota('El Misterio Exterior: Nivel Objetivo 15, el Mistagogo con Presencia + Conocimiento del Culto de 3 y un Guion de +14. El Total y el Nivel Objetivo siguen la Introducción del libro (Iniciación).')] };
    })
  ],
  hibris: () => [
    calc('Puntos de experiencia de Hibris', [{ k: 'a', l: 'Acción', op: HIBRIS.map((x, i) => [i, x[0]]) }, { k: 'p', l: 'Poder del autómata vendido (magnitud del Poder)', v: 3 }, { k: 'x', l: 'Veces', v: 1 },
      { k: 'h', l: 'Hibris actual', v: 1 }, { k: 'e', l: 'Puntos de experiencia ya reunidos hacia la siguiente', v: 0 }], v => {
      const x = HIBRIS[v.a][1], por = x === 'p' ? v.p : x, ganados = por * v.x;
      let s = v.h, e = v.e + ganados;
      while (e >= 5 * (s + 1)) { e -= 5 * (s + 1); s++; }
      return { base: null, lineas: [linea('Ganas:', ganados + ' puntos de experiencia' + (v.x > 1 ? ' (' + por + ' × ' + v.x + ')' : '') + '.'),
        linea('Hibris resultante:', s + (s !== v.h ? ' (sube ' + (s - v.h) + ')' : '') + ', con ' + e + ' puntos hacia la siguiente (cuesta ' + 5 * (s + 1) + ').'),
        nota('La Hibris sube como una Habilidad: el nivel N cuesta 5 × N puntos de experiencia. Es un Rasgo de Personalidad, pero los jugadores no pueden modificarla a voluntad. Los personajes con Soberbia Menor suman 1 a la Hibris y con la versión Mayor, 3.')] };
    }),
    calc('Resistirse a una vendetta', [{ k: 'a', l: 'Tu Hibris', v: 4 }, { k: 'b', l: 'Hibris de quien te reta', v: 5 }, { k: 'r', l: 'Rasgo de Personalidad adecuado (o tu Inteligencia)', v: 2 }], v => ({
      base: v.r, pifia: 1, res: t => (t >= v.a + v.b ? 'Supera el Factor de Dificultad: la vendetta se deja de lado.' : 'No llega: has de aceptar la vendetta (rechazarla da la Reputación de Deshonroso 4 en la Casa).'),
      lineas: [linea('Factor de Dificultad:', (v.a + v.b) + ' (tu Hibris más la de quien te reta).'), linea('Tirada de estrés:', 'Rasgo de Personalidad adecuado (o Inteligencia) ' + sg(v.r) + ' + dado de estrés.')] }))
  ],
  herramientas: () => [
    calc('Encantar herramientas de lanzamiento', [{ k: 'n', l: 'Nivel del hechizo', v: 10 }, { k: 'te', l: 'Técnica', v: 12 }, { k: 'fo', l: 'Forma', v: 14 }, { k: 'in', l: 'Inteligencia', v: 3 }, { k: 'tm', l: 'Teoría Mágica', v: 5 },
      { k: 'au', l: 'Aura', v: 3 }, { k: 'ph', l: 'Philosophiae', v: 4 }, { k: 'hi', l: 'Hibris', v: 3 }, { k: 'ma', l: 'Manufactura (si es aplicable)', v: 4 },
      { k: 'ra', l: 'Lanzamiento Rápido (+2)', chk: false }, { k: 'mu', l: 'Lanzamientos Múltiples (+2 cada uno)', v: 0 }, { k: 'si', l: 'Lanzamiento Silencioso (veces, hasta 2; +2 cada una)', v: 0 },
      { k: 'x', l: 'Bono al lanzamiento (+X)', v: 0 }, { k: 'co', l: 'Convoca la herramienta (+10)', chk: false }, { k: 'de', l: 'Hace desaparecer la herramienta (+10)', chk: false }], v => {
      const niv = v.n + (v.ra ? 2 : 0) + 2 * v.mu + 2 * Math.min(2, v.si) + v.x + (v.co ? 10 : 0) + (v.de ? 10 : 0), mag = magn(v.n);
      const tot = v.te + v.fo + v.in + v.tm + v.au + v.ph + v.hi + v.ma + mag;
      return { base: null, lineas: [linea('Nivel final del efecto:', niv + '.'), linea('Total de Laboratorio:', tot + ' (incluye ' + mag + ' por conocer el hechizo, su magnitud).'),
        linea('Para una estación:', tot >= 2 * niv ? 'basta (el Total, ' + tot + ', es al menos el doble del nivel, ' + 2 * niv + ').' : 'no basta: el Total tiene que ser al menos ' + 2 * niv + ' (el doble del nivel) para hacerlo en una estación.'),
        linea('Vis:', Math.ceil(niv / 10) + (Math.ceil(niv / 10) === 1 ? ' peón' : ' peones') + ' de la Técnica o la Forma (uno por cada 10 niveles, redondeando hacia arriba).'),
        nota('Ojo: en el ejemplo del libro (nivel 10, Lanzamiento Múltiple y un bono de +6) el nivel total es de 24, y la tabla daría 10 + 2 + 6 = 18. Comprueba con la narradora qué incremento usáis.')] };
    })
  ],
  calidad: () => [
    calc('Objeto de calidad', [{ k: 'b', l: 'Bono del objeto en la tabla de Bonos por Forma y Material', v: 4 }, { k: 'p', l: 'Philosophiae del magus al crearlo', v: 3 }], v => ({ base: null, lineas: [
      linea('Bono que recibe quien lo usa:', sg(Math.min(v.b, v.p)) + (v.b > v.p ? ' (el bono de la tabla, ' + sg(v.b) + ', queda limitado por la Philosophiae).' : ' (el bono de la tabla; no pasa de la Philosophiae).')),
      linea('Coste:', 'una estación y un peón de vis Vim; el éxito está garantizado. Para investigarlo cuenta como un Total de Laboratorio de 10.'),
      nota('El bono se suma a cualquier tirada simple o de estrés en la que se utilice el poder. Un objeto con más de un bono solo puede sacar a la superficie uno.')] }))
  ],
  reforja: () => [
    calc('Reforjar: cada poder del objeto', [{ k: 'l', l: 'Total de Laboratorio de Rego Vim', v: 35 }, { k: 'n', l: 'Nivel del poder que se compara (del más débil al más fuerte)', v: 25 }], v => ({
      base: v.l, pifia: 1, res: t => (t >= v.n ? 'Supera este poder: tira contra el siguiente, del más débil al más fuerte.' : t < v.n - 10 ? 'Falla por más de diez: se estropea el objeto, arruinando su encantamiento más poderoso.' : 'No lo supera: el objeto se queda tal y como era antes.'),
      lineas: [linea('Se compara con:', 'el Total de Laboratorio de Rego Vim (' + v.l + ') + un dado de estrés contra el nivel del poder (' + v.n + ').'),
        nota('Si se pifia, el objeto se destruye y el magus gana Puntos de Informidad igual a la magnitud total de los efectos de los hechizos contenidos.')] })),
    calc('Reforjar: lo que cuesta y lo que da', [{ k: 'p', l: 'Philosophiae del magus', v: 4 }], v => ({ base: null, lineas: [
      linea('Vis:', v.p + ' peones de vis Vim.'), linea('Peones de vis que podrá contener de más:', '+' + v.p + ' (la Philosophiae del magus).'),
      linea('Reforjar antes de imbuir poderes:', 'el nivel final de los efectos imbuidos después aumenta en ' + 5 * v.p + ' (cinco veces la Philosophiae), así que cada reforja complica las siguientes.')] })),
    calc('Reparar un objeto', [{ k: 'l', l: 'Total de Laboratorio de Creo Vim', v: 30 }, { k: 'n', l: 'Nivel del efecto del poder', v: 25 }], v => ({
      base: v.l, pifia: 1, res: t => (t >= v.n ? 'El objeto queda reparado y vuelve a funcionar como antes.' : 'No tiene éxito.'),
      lineas: [linea('Se compara con:', 'el Total de Laboratorio de Creo Vim (' + v.l + ') + un dado de estrés contra el nivel del efecto (' + v.n + ').'),
        nota('Si pifia, gana Puntos de Informidad igual a la magnitud del poder que intentaba reparar (' + magn(v.n) + ' en este caso). Antes hay que investigar el poder.')] }))
  ],
  runas: () => [
    calc('Runas antiguas', [{ k: 'n', l: 'Nivel final del efecto sin runas', v: 30 }, { k: 'rt', l: 'Runa de la Técnica', chk: true, v: true }, { k: 'rf', l: 'Runa de la Forma', chk: false }, { k: 'at', l: 'Arte de la Técnica', v: 8 },
      { k: 'af', l: 'Arte de la Forma', v: 12 }, { k: 'fo', l: 'Ya tiene un Focus que cubre esa Arte', chk: false }, { k: 'ar', l: 'Objeto de la madera de la runa (+2 por runa)', chk: false },
      { k: 'tm', l: 'Teoría Mágica', v: 5 }, { k: 'ph', l: 'Philosophiae', v: 4 }], v => {
      const r = (v.rt ? 1 : 0) + (v.rf ? 1 : 0), ex = (a, on) => (on ? a * (v.fo ? 2 : 1) + (v.ar ? 2 : 0) : 0), bono = ex(v.at, v.rt) + ex(v.af, v.rf);
      return { base: null, lineas: [linea('Nivel final del efecto:', (v.n + 5 * r) + (r ? ' (' + v.n + ' + 5 por cada runa).' : '.')),
        linea('Bono al Total de Laboratorio:', sg(bono) + (v.rt || v.rf ? ' (duplica el Arte de la runa' + (v.fo ? ', que con el Focus se triplica' : '') + (v.ar ? ', y +2 por cada runa en su madera' : '') + ').' : ' (sin runas).')),
        linea('Vis de las runas:', r + (r === 1 ? ' peón' : ' peones') + ' del Arte de cada runa (cuenta para el máximo que cabe en el objeto).'),
        linea('Vis por estación:', v.tm * v.ph + ' peones (Teoría Mágica × Philosophiae).')] };
    })
  ],
  automatas: () => [
    calc('El Poder Mágico de un autómata', [{ k: 't', l: 'Tamaño', v: -4 }, { k: 'm', l: 'Puntos Base del Material', v: 5 }, { k: 'v', l: 'Libras Míticas que vale un peón de vis', v: 10 }, { k: 'tm', l: 'Teoría Mágica', v: 5 }, { k: 'ph', l: 'Philosophiae', v: 4 }], v => {
      const pm = 10 + v.t + v.m;
      return { base: null, lineas: [linea('Poder Mágico:', pm + ' (10 + Tamaño ' + sg(v.t) + ' + material ' + sg(v.m) + '); es también su Resistencia Mágica y el Factor de Dificultad para construirlo.'),
        linea('Coste de construirlo:', dec(pm * v.v) + ' Libras Míticas (el precio del peón por el Poder Mágico), por intento.'),
        linea('Prepararlo para encantarlo:', pm + ' peones de vis Vim, en una estación (con Runas Antiguas caben ' + v.tm * v.ph + ' peones por estación).'),
        linea('Enlazar los Hilos Mágicos:', 'de nivel ' + (pm + 15) + ' o más (el Poder Mágico + 15).')] };
    }),
    calc('Construir un autómata', [{ k: 'i', l: 'Inteligencia', v: 3 }, { k: 'c', l: 'Crear Autómatas', v: 2 }, { k: 'f', l: 'Estaciones falladas antes (+1 cada una)', v: 0 }, { k: 'p', l: 'Poder Mágico del autómata', v: 11 }], v => ({
      base: v.i + v.c + v.f, pifia: 1, res: t => (t >= v.p ? 'Construido: el armazón queda listo.' : 'No llega al Poder Mágico: hay que volver a intentarlo la estación siguiente.'),
      lineas: [linea('Se compara con:', 'Inteligencia + Crear Autómatas ' + (v.f ? '+ ' + v.f + ' por las estaciones falladas ' : '') + '+ dado de estrés = ' + (v.i + v.c + v.f) + ' + dado, contra el Poder Mágico ' + v.p + '.'),
        nota('Si pifia, el autómata queda inservible y hay que empezar de nuevo; los magi Verditius pueden inscribir runas menores y sumar su Philosophiae a esta tirada.')] }))
  ]
};

/* ---------- el texto del libro */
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

const INTERIORES = [['herramientas', 'Menor', 'Encantar Herramientas de Lanzamiento'], ['calidad', 'Menor', 'Objetos de Calidad'], ['reforja', 'Menor', 'Reforjar Objetos Encantados'], ['runas', 'Menor', 'Runas Antiguas Verditius'],
  ['automatas', 'Mayor', 'Autómatas'], ['maldiciones', 'Mayor', 'Vincular Maldiciones'], ['criaturas', 'Mayor', 'Vincular Criaturas Mágicas'], ['armonicos', 'Mayor', 'Objetos Armónicos']];

function viewVerditius(k) {
  page.innerHTML = '';
  document.title = 'La Casa Verditius — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'La Casa Verditius' }),
    h('p', { class: 'doc-blurb', text: 'El capítulo V de «Casas de Hermes: Cultos Mistéricos», con su texto y calculadoras: los magi Verditius (aprendizaje, compañeros de forja, precios, vendettas y Concurso), el Culto Mistérico (Iniciación, Hibris, Ordalías y cofradías), los ocho Misterios Interiores (herramientas de lanzamiento, objetos de calidad, reforja, runas antiguas, autómatas, maldiciones, criaturas mágicas y objetos armónicos) y los apéndices de objetos y de bonos por Forma y Material.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(D => {
    const L = D.sec;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Temas de la Casa Verditius' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0], c = CALC[t.id] ? CALC[t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      const extra = t.id === 'interiores' ? [h('p', { class: 'fh', text: 'Los ocho Misterios Interiores:' }), h('ul', { class: 'ef-list' }, INTERIORES.map(m => h('li', null, [h('a', { href: '#verditius--' + m[0], onclick: e => { e.preventDefault(); show(m[0]); window.scrollTo(0, 0); }, text: m[2] }), ' (Misterio ' + m[1] + ')'])))]
        : t.id === 'objetos' ? [h('p', { class: 'fh' }, ['Las dos personalidades del apéndice I, Lana y Stouritus (el Primus), están en el ', h('a', { href: '#bestiario--magos', text: 'Bestiario' }), '; sus hechizos nuevos, en el catálogo de hechizos.'])] : [];
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Casas de Hermes: Cultos Mistéricos, ' + (/[-–]/.test(t.pags) ? 'pp. ' : 'p. ') + t.pags.replace('-', '–') + '.' }),
        ...(c ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t), ...extra);
      if (!inicio) history.replaceState(null, '', '#verditius--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + D.fuente + '. La historia de la Casa (pp. 190–195) y las Virtudes y los Defectos (que están en el compendio) no están aquí: solo sus reglas.' }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de la Casa Verditius (data/verditius.json).' })); });
}

export { viewVerditius };
