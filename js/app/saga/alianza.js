/* La ficha de la alianza de la saga y su creación (libro básico, «Personalizar la creación de la alianza», y «Alianzas»,
   capítulo II): sus datos, el nivel de poder, las Ventajas y Trabas, que se compensan, y el reparto de los Puntos de
   Construcción. Se guarda en saga/estado → ficha; la rellena y la cambia el máster, y la ven todos.
   Las Ventajas y Trabas salen de data/alianza.json: cada una con un resumen propio, el texto completo del libro (bajo
   licencia CC BY-SA 4.0, que pide decir de quién es allí donde se enseña) y su página del PDF. Una saga con ficha en su archivo (la «Ficha de Arazas») la tiene hecha con esos datos hasta
   que el máster guarda la suya; la del archivo sigue ahí para compararlas. */
import { ARTS, h, LIBROS, norm, R, scrollHint } from '../base.js';
import { page } from '../views.js';
import { coordsDe, coordsTxt } from '../astro.js';
import { S, SEASONS } from './state.js';
import { confirmButton, datalist, dbWrite, field, fusiona, inp, localPut, openModal, sagaChanged, sagaCrumbs, sel, stamp, statusNote, toast } from './core.js';
import { AURA_TIPOS, puede, SIN_PERMISO, calendarioAlianza, canWrite, curSeason, ID_TIEMPO, numv, reservaVis, sname, TXT_CALENDARIO, tiempoAlianza, visAnual } from './rules.js';
import { writeEstado } from './seasons.js';
import { fichaArchivo, sagaCov, sagaTrib, TRIBUNALES, tribName, tribTitle } from './covenant.js';
import { auraCtx as sagaAura, ctxId, docAjena, enCtx, esAjena, sedeCtx, usaAjena, auraTapada, regioTxt } from './alianzactx.js';
import { basico, calcFin, calcHab, generar, graficoHabitantes, hojasDe, movimientos, nivelVida, hojasDesdeArchivo, limpiaHojas, normalizaHojas, viewHoja } from './alianzahojas.js';
import { detalleSituacion } from '../situacion.js';
import { veAl } from './visitas.js';
import { FONDOS, fondoDe, pcCapacidad, pcEditor, pcFila, pcFondos, pcProblemas, pcTotal } from './pcedit.js';
import { hbActive, hbPregen, hbPregenData } from './homebrew.js';
import { imprimirFicha } from './hojasimp.js';
import { ampliable, conFoto, galeria, miniatura, miniFila, tarjetaImg, tipoTierra } from './imagenes.js';
import { armeria, avisosNodos, biblioteca, fuentesIngresos, galeriaFiltrada, graficoVis, laboratorios, tarjetasVis } from './fichaalianza.js';
import { panelViabilidad } from './alianzaviabilidad.js';
import { imgVt } from './imagenvt.js';
import { AEGIS_NIVEL, creaTextoAegis, nivelAegis, textoDelAegis } from './aegis.js';
import { auraVis, DESCONOCIDA } from './auravis.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { hayReglas, panelReglas } from './reglaspanel.js';

/* ---------- the book's data, fetched the first time it is needed */
let DAT = null, DAT_P = null;
// the link to a part of a sheet already gone to (viewFicha): leaving it, it can be gone to again
let IDO = '';
window.addEventListener('hashchange', () => { if (location.hash !== IDO) IDO = ''; });
function cargar() {
  if (!DAT_P) DAT_P = fetch('data/alianza.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { d.byId = new Map(d.vt.map(x => [x.id, x])); DAT = d; sagaChanged(); return d; })
    .catch(e => { DAT_P = null; throw e; });
  return DAT_P;
}
function datos() { if (!DAT) cargar().catch(() => null); return DAT; }
/* the blog covenants (data/homebrew/alianzas-pregeneradas.json, loaded by homebrew.js), in the format of the book's situations:
   they are offered in «Alianza pregenerada» when the master has switched on one of the homebrew groups they come from (hb) */
const cargarHb = hbPregen;
const hbAlianzasOn = () => hbActive().some(g => g.tipo === 'Alianzas');
const hbAlianzas = () => { const on = new Set(hbActive().map(g => g.k)); return (hbPregenData() || []).filter(a => (a.hb || []).some(k => on.has(k))); };
/* the covenants of the Tribunal books as the generator starts them, made from each one's text (data/alianzas/gen-<libro>.json: place,
   summary and Boons and Hooks with notes), in the format of the situations: «Empezar desde» one of them, as «lib:<id>».
   One file per book, fetched the first time (a book without one starts with the data of its box only) */
const LIBG = {}, LIBG_P = {};
function cargarLibGen(f) {
  if (!f) return Promise.resolve({});
  if (!LIBG_P[f]) LIBG_P[f] = fetch('data/alianzas/gen-' + f + '.json').then(r => (r.ok ? r.json() : {})).catch(() => ({}))
    .then(d => { Object.assign(LIBG, d); return d; });
  return LIBG_P[f];
}
const libGen = id => LIBG[id] || null;
// a situation by its key: the book's by its index, the homebrew ones as «hb:<k>», a Tribunal book's covenant as «lib:<id>»
const situacion = k => {
  if (k === '' || k == null) return null;
  k = String(k);
  if (k.startsWith('hb:')) return hbAlianzas().find(a => 'hb:' + a.k === k) || null;
  if (k.startsWith('lib:')) { const g = libGen(k.slice(4)); return g ? Object.assign({ lib: true }, g) : null; }
  return (DAT.situaciones[Number(k)] || null);
};

const PTS = { Mayor: 3, Menor: 1, Gratuita: 0 };
// the power levels (core book, «Niveles de poder accesibles»): name, most Build Points, highest level of one lab text or of
// one effect of an enchanted item (null: no limit), and the covenant's minimum age
const PODER = [['Bajo', 300, 25, 0], ['Medio', 1250, 40, 10], ['Alto', 2500, null, 50], ['Legendario', Infinity, null, 100]];
/* the core book's ready-made resources («Recursos de partida de una alianza»): a weak, a medium and a powerful covenant,
   each row with its Build Points by the book's costs. (The Spanish book says «Setenta summae de Artes» for the powerful
   one, but its own list adds up to seventeen, and that is what makes its 2000 points.) */
const summaA = (n, nivel, cal) => ['Biblioteca', (n > 1 ? n + ' summae' : 'Summa') + ' de un Arte, nivel ' + nivel + ', calidad ' + cal, String(n * (nivel + cal))];
const summaH = (n, nivel, cal) => ['Biblioteca', (n > 1 ? n + ' summae' : 'Summa') + ' de una Habilidad, nivel ' + nivel + ', calidad ' + cal, String(n * (3 * nivel + cal))];
const tract = (n, cal) => ['Biblioteca', (n > 1 ? n + ' tractatus' : 'Tractatus') + ' de calidad ' + cal, String(n * cal)];
/* the four example covenants of the core book («Estaciones de las Alianzas», pp. 111-114): each with its season, its resources and the
   situation of the book it uses */
const EJEMPLOS = [
  { n: 'Vernus (Primavera)', est: 'Primavera', nivel: 'debil', sit: 'Superviviente', p: 111,
    d: 'Acaba de nacer: tiendas de campaña junto a un megalito, en un claro de un bosque feérico, en una regio mágica de aura 2 en el nivel base y 5 donde está. Lo que más les preocupa son los recursos mundanos (ni siquiera tienen comida regular: quieren una aldea de campesinos y ingresos con viñedos o una mina de plata). Su única fuente de vis está en disputa con las hadas que la guardan, y la disputa nunca se resuelve con un simple combate.' },
  { n: 'Aestas (Verano)', est: 'Verano', nivel: 'media', sit: 'Señor Mundano', p: 112,
    d: 'Un gran castillo con las murallas algo descuidadas; cada magus vive en una torre y la torre del homenaje guarda la biblioteca, la sala de concilios y el refectorio. Son los señores mundanos del pueblo. Un magus con el Don Silencioso hace de enlace con el mundo exterior; han logrado mantenerse neutrales con favores y amenazas, pero eso no durará, así que buscan un noble «manso». Discretos en la política Hermética, generosos con los Boinas Rojas y con quien quiera estudiar o copiar sus libros: los Quaesitores los dejan en paz mientras no se metan más en política mundana.' },
  { n: 'Autumnus (Otoño)', est: 'Otoño', nivel: 'poderosa', sit: 'Poder Otoñal', p: 113,
    d: 'Una única construcción enorme en la cima de una montaña, mantenida cálida por la magia; opulenta, con objetos mágicos menores por todas partes. Más de una docena de magi, y un concilio de los cuatro más ancianos, los únicos con acceso libre a los recursos; los jóvenes obedecen sus órdenes, razonables, a cambio de recursos increíbles. Tiene otra alianza más pequeña bajo su protección en otro Tribunal (a los jóvenes se les manda a ayudarla) y una alianza rival igual de poderosa: se boicotean sin salirse del Código… por ahora.' },
  { n: 'Hiems (Invierno)', est: 'Invierno', nivel: 'media', sit: 'Ruinas Invernales', p: 114,
    d: 'Cavernas, túneles y torres en un bosque mágico, casi todo deshabitado: quedan seis magi donde hubo más de una docena. Los caminos entre las residencias y los edificios principales están cuidados; otros lugares llevan años sin pisarse. Un antiguo laboratorio está en la guarida de un dragón y parece que ha vuelto: hay desapariciones. Tuvo muchas fuentes de vis y apenas puede recolectarlas, y otras alianzas intentan quitárselas. Aún quedan muchos recursos perdidos entre las ruinas.' }
];
/* the starting point of every covenant (p. 115) */
const PUNTO_PARTIDA = [
  'Se parte de un edificio de piedra con habitaciones para los magi y los demás habitantes, en un aura mágica de nivel 3, apartado de la sociedad mundana (una torre en una colina, edificios en el claro de un bosque, un complejo de cavernas…).',
  'Sin recursos mágicos, pero con los mundanos suficientes para que los magi no se preocupen del día a día.',
  'Aproximadamente, un grog (guerrero) y otros dos habitantes (sirvientes o artesanos: herreros, carpinteros, quizás encuadernadores; nada más raro) por cada magus.',
  'Es difícil asaltarla, pero no aguantaría un asalto militar a gran escala sin magia.',
  'El modificador por defecto a las Condiciones de Vida de la alianza es 0.'
];
// (each line of the book with a short title of what it is about)
const PUNTO_PARTIDA_T = ['Edificio y aura', 'Recursos', 'Habitantes', 'Defensa', 'Condiciones de vida'];
// nueva: in the window that creates a covenant, what the web has already put of it
const puntoPartida = (siempre, nueva) => h('details', { class: 'vdr pp-box' }, [h('summary', { text: siempre ? 'Punto de partida de cualquier alianza (libro básico): se pone siempre, con o sin plantilla' : 'Cómo empieza cualquier alianza (libro básico)' }),
  h('p', { class: 'fh', text: 'Lo que tiene antes de repartir los Puntos de Construcción y elegir las Ventajas y Trabas:' }),
  h('ul', { class: 'pp-l' }, PUNTO_PARTIDA.map((t, i) => h('li', null, [h('b', { text: PUNTO_PARTIDA_T[i] || '' }), h('span', { text: t })]))),
  nueva ? h('p', { class: 'fh', text: 'Ya está puesto en la alianza nueva: el edificio de piedra (en «Construcciones»), el aura 3 y Condiciones de Vida 0; cada magus que añadas llega con un grog guerrero, un sirviente y un artesano. Lo que no quieras, bórralo.' }) : null]);
const PAQUETES = {
  debil: { n: 'Débil (200 puntos)', poder: 'Bajo', pc: [summaA(1, 15, 12), summaA(1, 12, 12), summaA(1, 6, 21), summaH(1, 4, 10), tract(1, 11), tract(2, 10), tract(1, 9),
    ['Textos de laboratorio', '200 niveles de hechizos (ninguno por encima de 25)', '40'], ['Vis', 'Fuentes de vis: 4 peones al año', '20']] },
  media: { n: 'Media (800 puntos)', poder: 'Medio', pc: [summaA(3, 16, 15), summaA(5, 6, 21), summaH(1, 5, 20), summaH(2, 6, 15), tract(2, 11), tract(4, 10), tract(1, 9),
    ['Textos de laboratorio', '1000 niveles de hechizos (ninguno por encima de 40)', '200'], ['Vis', 'Tres fuentes de vis, cada una de un Arte: 20 peones al año', '100'],
    ['Vis', 'Reservas de vis: 100 peones', '20'], ['Objetos encantados', '200 niveles de efectos (hasta nivel 40; al menos 100 en encantamientos menores de nivel 20 o menos)', '80']] },
  poderosa: { n: 'Poderosa (2000 puntos)', poder: 'Alto', pc: [summaA(1, 20, 11), summaA(1, 18, 13), summaA(5, 16, 15), summaA(10, 6, 21), summaH(3, 6, 17), summaH(3, 5, 20),
    tract(12, 11), tract(9, 10), tract(9, 9), ['Textos de laboratorio', '2500 niveles de hechizos (sin límite de nivel)', '500'],
    ['Vis', 'Cinco fuentes de vis, cada una de un Arte: 50 peones al año', '250'], ['Vis', 'Reservas de vis: 250 peones', '50'],
    ['Objetos encantados', '500 niveles de efectos (hasta nivel 40, al menos uno por encima de 30; al menos 100 en encantamientos menores)', '200']] }
};
const PREGEN_KEY = 'em:crear';
// the books and the spells of the resources: made by the master or at random (alianzaazar.js); also in js/cuenta.js, «Saga nueva»
const LIBROS_OP = [['', '— Elige —'], ['crear', 'Los creo yo'], ['azar', 'Al azar']];
const TXT_LIBROS_OP = 'Los creo yo: quedan las filas de los recursos (summae, tractatus, niveles de hechizos) para crear o elegir cada libro y cada texto en la ficha. Al azar: la web crea los libros con Artes y Habilidades al azar y elige hechizos del catálogo hasta sumar los niveles, y los pone en la biblioteca.';
// what an entry needs («requiere …» in the book), as any of these
const SOLDADOS = ['armas-de-proyectiles-v1', 'ballesteros-v1', 'caballeria-pesada-v3', 'criminales-v1', 'guerreros-veteranos-v1', 'jinetes-v1', 'campesinos-g0', 'cazadores-o-marineros-g0'];
const REQ = {
  Castillo: { t: 'la Traba Castillo (salvo que no haya vecinos mundanos en unos quince kilómetros)', ids: ['castillo-t3'] },
  'Murallas y Torres': { t: 'Murallas y Torres', ids: ['murallas-y-torres-v3'] },
  Regio: { t: 'una regio', ids: ['regio-t3', 'regio-t1', 'regio-v3', 'regio-v1', 'regio-con-accesos-inesperados-t1'] },
  'cualquier otro tipo de soldado': { t: 'otro tipo de soldados', ids: SOLDADOS }
};
// what the book says cannot go together
const EXCL = [['aislamiento-v1', ['via-t3', 'via-t1', 'urbana-t3', 'urbana-t1']], ['pobreza-t1', ['fuente-de-ingresos-extra-v1', 'riquezas-v3', 'riquezas-v1']]];
const REGLAS = [
  'Cada Ventaja o Traba Mayor vale 3 puntos y cada Menor, 1. Las Elecciones Gratuitas no cuentan.',
  'La alianza de los personajes jugadores tiene que estar compensada: los puntos de Trabas y los de Ventajas, iguales. Las Ventajas no se compran con Puntos de Construcción.',
  'Trabas Desconocidas: a un jugador se le asigna una Traba Menor que pueda sorprender a los demás; cuenta como Mayor para compensar. Solo tienen sentido en la interpretación en grupo.',
  'Como guía, no más Trabas de las que se puedan usar en seis meses de juego; las que van juntas en un relato cuentan como una.',
  'Con el juego se ganan y se pierden Ventajas y Trabas: solo se compensan al crear la alianza. Las alianzas que no son de los jugadores no tienen por qué estar compensadas.'];

/* ---------- the sheet: saga/estado → ficha (v: 2) */
/* enJuego: the year the covenant's first change in play happened (from then on its Boons and Hooks need not balance); vtHist: those
   changes, [{a: year, e: season 1-4, q: 'gana'|'pierde', n: name, tipo, valor, nota}] */
const vacia = () => ({ v: 2, lugar: '', coords: '', mapa: '', fundada: '', estacion: '', aegis: '', perm: [], notas: '', poder: '', presupuesto: '', vt: [], reputaciones: [], tierras: [], pc: [], enJuego: '', vtHist: [], tiempo: null, cal: { aegis: '', concilio: [], otros: [] } });
const TXT_EN_JUEGO = 'Lo que sucede en el juego puede hacer que la alianza consiga Ventajas o Trabas. Si se gana una Ventaja, la alianza tiene que ganar una Traba como respuesta a su cambio de fortuna. Si por el contrario pierden una Ventaja, los personajes deberían tener las suficientes oportunidades en sus relatos para volver a conseguirla (por lo tanto, acaba convirtiéndose en una Traba). Las Trabas se pueden ganar y perder como parte del desarrollo normal de la saga, aunque es verdad que no todas las Trabas se pueden perder; por lo general, la resolución de una Traba lleva asociados varios relatos.';
const ent = p => (p && p.id && DAT && DAT.byId.get(p.id)) || null;
const tipoDe = p => p.tipo || (ent(p) || {}).tipo || 'Ventaja';
const valorDe = p => p.valor || (ent(p) || {}).valor || 'Menor';
const nombreDe = p => (ent(p) || {}).n || p.n || 'Sin nombre';
// an Unknown Hook counts as a Major one
const ptsDe = p => (tipoDe(p) === 'Traba' && p.desc ? 3 : PTS[valorDe(p)] || 0);
const plural = (n, una, varias) => n + ' ' + (n === 1 ? una : varias);
/* the Unknown Hook («Alianzas», p. 8): which one it is goes in secretos/desconocida ({para: the user name of the player it is
   assigned to, vt: the entry, or null while that player has not chosen it}), that the server only gives to the masters and to
   that player; the sheet everyone sees keeps a «Traba Desconocida» in its place, that counts as a Major one */
const SEC = 'desconocida';
const OCULTA = () => ({ oculta: true, n: 'Traba Desconocida', tipo: 'Traba', valor: 'Menor', desc: true });
const esOculta = p => !!(p && p.oculta);
const secreto = () => (S.sec && S.sec[SEC]) || null;
const yo = () => String(((window.EM_WEB || {}).user || {}).usuario || '');
const TXT_DESC = 'La Traba “Desconocida” es un caso especial, ya que modifica el valor de otras Trabas. Cuando se crea la alianza, se asigna la Traba Desconocida a uno de los jugadores. A continuación, ese jugador elige otra Traba Menor que pueda sorprender a los demás jugadores y a sus personajes, y la utiliza para desarrollar sus relatos cuando le toque ser narrador. La Traba Desconocida se considera Mayor a la hora de compensarla con Ventajas. No es apropiado utilizar Trabas Desconocidas si no se utiliza el estilo de interpretación grupal. Las Trabas que pueden ser Desconocidas están señaladas en el texto.';
// the real Unknown Hook of the sheet (not the placeholder)
const descReal = vt => (esAjena() ? null : vt.find(p => !esOculta(p) && p.desc && tipoDe(p) === 'Traba') || null);
// the placeholder, where the secret is seen, gives way to the real one; f._descPara: whom it is assigned to
function conSecreto(f) {
  if (esAjena()) { f._descPara = ''; return f; }
  const s = secreto();
  f._descPara = s ? String(s.para || '') : '';
  const i = f.vt.findIndex(esOculta);
  if (s && i >= 0 && s.vt && (s.vt.id || s.vt.n)) f.vt[i] = Object.assign({}, s.vt, { desc: true, _sec: true });
  // the rows bought with the Unknown Hook's fund (Recursos Ilusorios or Defectuosos): the sheet has them without it, and its budget with their points
  const fs = s && s.vt && fondoDeVT(s.vt.id);
  if (fs && Array.isArray(s.pc) && s.pc.length) {
    const quedan = s.pc.map(r => JSON.stringify(r.slice(0, 5)));
    f.pc.forEach(r => { const j = quedan.indexOf(JSON.stringify(pcClave(r))); if (j >= 0 && !r[5]) { quedan.splice(j, 1); while (r.length < 5) r.push(''); r[5] = fs; } });
    if (numv(f.presupuesto) > 0 && numv(s.extra) > 0) f.presupuesto = Math.max(0, numv(f.presupuesto) - numv(s.extra));
  }
  return f;
}
// the fund a Boon or Hook gives (Recursos Secretos, Defectuosos, Ilusorios)
const fondoDeVT = id => (FONDOS.find(x => x.id === id) || {}).k || '';
const k = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim();

// a Boon or a Hook by its name, as an old sheet writes it: «Refugiado (Siv)» is Refugiado, for Siv; «Aura +1» is Aura
const ALIAS = { 'soldados veteranos': 'guerreros veteranos', 'casas senoriales': 'casa senorial', 'regio cercano': 'regio', 'regio cercana': 'regio',
  'frontera disputada': 'frontera del tribunal', 'aura 1': 'aura' };
function buscaEnt(nombre, tipo, pts) {
  const m = String(nombre || '').match(/^(.*?)\s*\((.+)\)\s*$/);
  const base = (m ? m[1] : String(nombre || '')).trim(), nota = m ? m[2].trim() : '';
  const val = pts === '' || pts == null || !isFinite(Number(pts)) ? null : ({ 3: 'Mayor', 1: 'Menor', 0: 'Gratuita' })[Number(pts)] || null;
  const kk = ALIAS[k(base)] || k(base);
  const L = DAT ? DAT.vt.filter(e => k(e.n) === kk) : [];
  const e = L.find(x => x.tipo === tipo && (!val || x.valor === val)) || L.find(x => x.tipo === tipo) || L.find(x => x.tipo === 'Gratuita') || L[0];
  if (!e) return Object.assign({ n: base, tipo: val === 'Gratuita' ? 'Gratuita' : tipo, valor: val || (tipo === 'Gratuita' ? 'Gratuita' : 'Menor') }, nota ? { nota: nota } : {});
  const p = { id: e.id };
  if (nota) p.nota = nota;
  if (val && val !== e.valor) { p.valor = val; p.tipo = val === 'Gratuita' ? 'Gratuita' : e.tipo === 'Gratuita' ? tipo : e.tipo; }
  return p;
}
// the sheet of the archive (the «Ficha de Arazas»): its data, Boons and Hooks, government, Reputations, lands and Build Points
function desdeArchivo(doc) {
  const f = vacia();
  const hoja = id => ((doc.sheets || []).find(s => s.id === id || k(s.title) === k(id)) || { blocks: [] }).blocks;
  // the blocks in order, the columns' too
  const plano = (bl, out) => { (bl || []).forEach(b => { if (b && b.t === 'cols') (b.items || []).forEach(c => plano(c, out)); else if (b) out.push(b); }); return out; };
  const filas = b => (b.body || []).filter(r => r && String(r[0] || '').trim() && k(r[0]) !== 'total');
  let tit = '';
  plano(hoja('ficha'), []).forEach(b => {
    if (b.t === 'h3' || b.t === 'h4') { tit = k(b.x); return; }
    if (b.t === 'kv') (b.items || []).forEach(([kk, v]) => {
      const x = k(kk);
      if (x.includes('fundacion')) f.fundada = parseInt(v, 10) || '';
      else if (x === 'lugar') f.lugar = String(v || '');
      else if (x.startsWith('aegis')) f.aegis = String(v || '');
    });
    if (b.t !== 'grid') return;
    if (/^(don|ventaja)/.test(tit)) filas(b).forEach(r => f.vt.push(buscaEnt(r[0], 'Ventaja', r[1])));
    else if (/^(gancho|traba)/.test(tit)) filas(b).forEach(r => f.vt.push(buscaEnt(r[0], 'Traba', r[1])));
    else if (tit.startsWith('reputacion')) f.reputaciones = filas(b).map(r => [String(r[0]), String(r[1] == null ? '' : r[1])]);
    else if (tit.startsWith('tierras')) f.tierras = filas(b).map(r => [0, 1, 2, 3].map(i => String(r[i] == null ? '' : r[i])));
  });
  // the government is an Elección Gratuita, in its «Habitantes»
  plano(hoja('habitantes'), []).forEach(b => {
    if (b.t === 'kv') (b.items || []).forEach(([kk, v]) => { if (k(kk).includes('gobierno') && String(v || '').trim()) f.vt.push(buscaEnt(v, 'Gratuita', 0)); });
  });
  // the Build Points: each heading with its rows
  tit = '';
  plano(hoja('puntos-de-construccion'), []).forEach(b => {
    if (b.t === 'h3' || b.t === 'h4') { tit = String(b.x || ''); return; }
    if (b.t === 'grid') filas(b).forEach(r => f.pc.push([tit, String(r[0]), String(r[1] == null ? '' : r[1])]));
  });
  // and its other sheets: inhabitants, aura, finances and treasury (saga/alianzahojas.js)
  return hojasDesdeArchivo(doc, normalizaHojas(f));
}
// a sheet saved before Boons and Hooks came from the book (Dones, Ganchos)
function deVieja(o) {
  const f = Object.assign(vacia(), o, { v: 2, vt: [] });
  (o.dones || []).forEach(r => f.vt.push(buscaEnt(r[0], 'Ventaja', r[1])));
  (o.ganchos || []).forEach(r => f.vt.push(buscaEnt(r[0], 'Traba', r[1])));
  delete f.dones; delete f.ganchos;
  return f;
}
function normaliza(f) {
  const out = Object.assign(vacia(), f);
  ['vt', 'reputaciones', 'tierras', 'pc', 'vtHist', 'perm'].forEach(x => { if (!Array.isArray(out[x])) out[x] = []; });
  out.cal = Object.assign({ aegis: '', concilio: [], otros: [] }, out.cal || {});
  ['concilio', 'otros'].forEach(x => { if (!Array.isArray(out.cal[x])) out.cal[x] = []; });
  out.vt = out.vt.map(p => (esOculta(p) ? OCULTA() : p));
  return normalizaHojas(out);
}
/* the box of the coordinates (f.coords, optional): what they are understood as, while they are written. They set where the
   sky of the master's screen is seen from (astro.js, lugarDe) */
function coordsFld(f) {
  const hint = h('span', { class: 'fh', 'aria-live': 'polite' });
  const pinta = () => {
    const v = String(f.coords || '').trim(), co = coordsDe(v);
    // (only when they cannot be read: the placeholder already shows how they go)
    hint.textContent = !v || co ? '' : 'No se entienden: escribe la latitud y la longitud, por ejemplo 42.6409, -0.0306.';
  };
  const input = inp(f.coords, v => { f.coords = v; pinta(); }, { placeholder: '42.6409, -0.0306', maxlength: '80', autocomplete: 'off', inputmode: 'decimal' });
  pinta();
  return h('label', { class: 'fld' }, [h('span', { class: 'fl', text: 'Coordenadas' }), input, hint]);
}
/* where the covenant is, in Google Maps (f.mapa, optional): coordinates («42.6409, -0.0306», «42°38′N 0°02′W») or a Google Maps
   link. The link always goes to Google Maps: a typed address elsewhere is searched there, never opened */
function mapaUrl(v) {
  const t = String(v || '').trim();
  if (!t) return '';
  try {
    const u = new URL(t);
    if (/^https?:$/.test(u.protocol) && /(^|\.)(google\.[a-z]{2,3}(\.[a-z]{2})?|goo\.gl)$/i.test(u.hostname) && (/^\/maps/.test(u.pathname) || /^maps\./.test(u.hostname) || u.hostname === 'goo.gl')) return u.href;
  } catch (e) { /* not a link: coordinates or a place */ }
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(t);
}
// the sheet as it is now: the saved one; else, the archive's (once the book's data is here); else, an empty one
function fichaAjena() {
  const d = docAjena() || {}, st = d.ficha;
  // a covenant made before it had a sheet: its few data go in an empty one
  const f = st ? normaliza(st.v === 2 ? JSON.parse(JSON.stringify(st)) : deVieja(JSON.parse(JSON.stringify(st))))
    : normaliza(Object.assign(vacia(), { fundada: d.fundada || '', estacion: d.estacion || '', notas: d.notas || '' }));
  return conSecreto(f);
}
// cid: the covenant (null: the saga's own; a string: that one; undefined: the one the page shows)
function fichaDe(cid) {
  if (cid !== undefined) return enCtx(cid, () => fichaDe());
  if (esAjena()) return fichaAjena();
  const st = S.estado && S.estado.ficha;
  const doc = fichaArchivo();
  if (st) {
    const f = normaliza(st.v === 2 ? JSON.parse(JSON.stringify(st)) : deVieja(JSON.parse(JSON.stringify(st))));
    // saved before it had the other sheets: those, from the archive's
    if (!st.hab && doc && DAT) hojasDesdeArchivo(doc, f);
    return conSecreto(f);
  }
  if (doc && DAT) return conSecreto(normaliza(desdeArchivo(doc)));
  return conSecreto(normaliza(vacia()));
}
const guardada = () => (esAjena() ? !!(docAjena() || {}).ficha : !!(S.estado && S.estado.ficha));
// what is saved: without empty notes nor what the book already says
const tt = v => String(v == null ? '' : v).trim();
// a row of the distribution as it is saved, without its fund: [category, concept, points, link, data]
function pcClave(r) { const x = pcFila(r), o = [tt(r[0]), tt(r[1]), tt(x.ligado || tt(r[4]) !== '' ? x.pts : r[2])]; if (tt(r[3]) || tt(r[4])) o.push(tt(r[3]), tt(r[4])); return o; }
// the fund of the Unknown Hook, that only the secret says; and the rows it pays
const fondoOculto = f => { const d = descReal(f.vt); return d ? fondoDeVT(d.id) : ''; };
const filasOcultas = f => { const fo = fondoOculto(f); return fo ? f.pc.filter(r => String(r[5] || '') === fo) : []; };
// one Boon or Hook as it is saved: without what the book already says
function vtLimpio(p) {
  const e = ent(p), o = e ? { id: e.id } : { n: tt(p.n), tipo: p.tipo || 'Ventaja', valor: p.valor || 'Menor' };
  if (!e && tt(p.d)) o.d = tt(p.d);
  if (e && p.tipo && p.valor && (p.tipo !== e.tipo || p.valor !== e.valor)) { o.tipo = p.tipo; o.valor = p.valor; }
  if (tt(p.nota)) o.nota = tt(p.nota);
  return o;
}
function limpia(f) {
  const t = tt;
  // the Unknown Hook goes to the secret: the sheet keeps its placeholder (one, also while its player has not chosen it)
  const real = descReal(f.vt);
  let ocultas = 0;
  return {
    v: 2, lugar: t(f.lugar), coords: t(f.coords), mapa: t(f.mapa), fundada: parseInt(f.fundada, 10) || '', estacion: f.estacion || '', aegis: t(f.aegis), perm: (f.perm || []).filter(x => x && t(x.n) && numv(x.nivel) > 0).map(x => ({ n: t(x.n), nivel: Math.round(numv(x.nivel)), tec: x.tec || '', forma: x.forma || '' })), notas: t(f.notas), poder: f.poder || '',
    presupuesto: numv(f.presupuesto) > 0 ? numv(f.presupuesto) + filasOcultas(f).reduce((a, r) => a + pcFila(r).pts, 0) : '',
    vt: f.vt.map(p => {
      if (p === real || esOculta(p)) return (real && p !== real) || ocultas++ ? null : { oculta: true };
      const o = vtLimpio(p);
      if (p.desc && tipoDe(o) === 'Traba') o.desc = true;
      return o;
    }).filter(o => o && (o.id || o.n || o.oculta)),
    enJuego: parseInt(f.enJuego, 10) || '',
    cal: { aegis: Math.min(4, Math.max(0, parseInt((f.cal || {}).aegis, 10) || 0)) || '', concilio: [...new Set(((f.cal || {}).concilio || []).map(x => parseInt(x, 10)).filter(x => x >= 1 && x <= 4))].sort(),
      otros: ((f.cal || {}).otros || []).filter(x => x && t(x.n)).map(x => ({ n: t(x.n), est: Math.min(4, Math.max(1, parseInt(x.est, 10) || 1)) })) },
    tiempo: f.tiempo && (f.tiempo.tipo === 'expansion' || f.tiempo.tipo === 'contraccion') ? Object.assign({ tipo: f.tiempo.tipo }, t(f.tiempo.cuanto) ? { cuanto: t(f.tiempo.cuanto) } : {}) : null,
    vtHist: f.vtHist.filter(x => x && t(x.n)).map(x => Object.assign({ a: parseInt(x.a, 10) || '', e: Math.min(4, Math.max(1, parseInt(x.e, 10) || 1)), q: x.q === 'pierde' ? 'pierde' : 'gana', n: t(x.n), tipo: x.tipo === 'Traba' ? 'Traba' : 'Ventaja', valor: x.valor === 'Mayor' ? 'Mayor' : 'Menor' }, t(x.nota) ? { nota: t(x.nota) } : {})),
    reputaciones: f.reputaciones.map(r => r.map(t)).filter(r => r[0]),
    tierras: f.tierras.map(r => r.map(t)).filter(r => r[0]),
    pc: f.pc.map(r => { const o = pcClave(r), fo = t(r[5]); if (fo && fo !== fondoOculto(f)) { while (o.length < 5) o.push(''); o.push(fo); } return o; }).filter(r => r[1] || r[2] || r[3]),
    ...limpiaHojas(f)
  };
}
/* the secret that goes with the sheet: the Unknown Hook and whom it is for; [] when it does not change */
function opsSecreto(f) {
  const real = descReal(f.vt), hay = !!real || f.vt.some(esOculta), s = secreto(), para = String(f._descPara || '');
  let d = null;
  if (real) {
    d = { para: para, vt: vtLimpio(real) };
    const fo = filasOcultas(f);
    if (fo.length) { d.pc = fo.map(pcClave); d.extra = numv(f.presupuesto) > 0 ? fo.reduce((a, r) => a + pcFila(r).pts, 0) : 0; }
  }
  else if (hay && (s || para)) d = { para: para, vt: s && s.vt && String(s.para || '') === para ? s.vt : null };  // given to another player, they choose it again
  else if (!S.seen.sec) return [];
  const mismo = (a, b) => { const c = x => JSON.stringify({ para: (x || {}).para || '', vt: (x || {}).vt || null, pc: (x || {}).pc || [], extra: (x || {}).extra || 0 }); return c(a) === c(b); };
  // (a player only changes their own: the server refuses anything else, and the whole save with it)
  if (S.owner !== true && (!d || !s)) return [];
  if (!d) return s ? [['secretos/' + SEC, null]] : [];
  return s && mismo(s, d) ? [] : [['secretos/' + SEC, d]];
}
/* saving a sheet made from the one this page had: if someone saved it meanwhile (another master, another tab), the server refuses it, the
   page reads it again and this change goes over theirs part by part (core.js, fusiona): their changes stay, unless both changed the same
   part (then this one stays, and the user is told) */
const PARTE = { tierras: 'las tierras y posesiones', pc: 'el reparto de Puntos de Construcción', vt: 'las Ventajas y Trabas', reputaciones: 'las reputaciones',
  hab: 'los habitantes', fin: 'las finanzas', tes: 'la tesorería', aura: 'el aura', perm: 'los hechizos permanentes', imgs: 'las imágenes', notas: 'las notas', lugar: 'el lugar' };
function avisaChoques(choques) {
  const L = [...new Set(choques.map(c => PARTE[c.split('.')[0]] || c.split('.')[0]))];
  if (L.length) toast('Otra persona también acaba de cambiar ' + new Intl.ListFormat('es').format(L) + ': se queda lo que has hecho tú.');
}
/* another covenant's sheet: in its own document (alianzas/{id}), with the data the lists of covenants read kept beside it */
async function guardaAjena(f, extra, msg, id) {
  if (!S.al[id]) { toast('Esta alianza ya no está en la saga.'); return false; }
  if (!puede('alianzas')) { toast(SIN_PERMISO); return false; }
  // (always in this covenant's context, whatever the page shows meanwhile)
  const base = enCtx(id, () => limpia(fichaDe())), mio = enCtx(id, () => limpia(f)), choques = [];
  let patch = null, ok;
  for (let i = 0; ; i++) {
    const ficha = i ? enCtx(id, () => fusiona(base, mio, limpia(fichaDe()), choques)) : mio;
    patch = Object.assign({ ficha: ficha, fundada: ficha.fundada, estacion: ficha.estacion, notas: ficha.notas }, extra || {});
    ok = await dbWrite(() => S.db.doc('alianzas/' + id).update(stamp(patch), { si: true }), msg, { conflicto: i < 3 });
    if (ok !== 'conflicto') break;
    try { await S.db._poll(true); } catch (e) { /* tried again with what there is */ }
  }
  if (ok) { localPut('al', id, Object.assign({}, S.al[id], patch)); avisaChoques(choques); }
  return ok;
}
/* cid: the covenant the sheet is of (null: the saga's own; a string: that one; undefined: the one the page shows now). A window or
   a view passes the one it was opened for, so a late save never goes into another covenant */
async function guarda(f, extra, msg, cid) {
  const id = cid === undefined ? ctxId() : cid || null;
  if (id) return guardaAjena(f, extra, msg, id);
  const base = enCtx(null, () => limpia(fichaDe())), mio = enCtx(null, () => limpia(f)), choques = [];
  let vez = 0;
  const ok = await writeEstado(() => enCtx(null, () => Object.assign({ ficha: vez++ ? fusiona(base, mio, limpia(fichaDe()), choques) : mio }, extra || {})), msg, enCtx(null, () => opsSecreto(f)));
  if (ok) avisaChoques(choques);
  return ok;
}


/* ---------- another covenant's data: how it matters to the saga (alianzas/{id}: relacion, porque, estadoAl, etiquetas, nmagi, magi, notasM) */
const RELACIONES = [['', '— Sin definir —'], ['aliada', 'Aliada'], ['rival', 'Rival'], ['vasalla', 'Vasalla'], ['protectora', 'Protectora'], ['enemiga', 'Enemiga'], ['neutral', 'Neutral'], ['desconocida', 'Desconocida']];
const ESTADOS_AL = [['activa', 'Activa'], ['declive', 'En declive'], ['ruinas', 'En ruinas'], ['desaparecida', 'Desaparecida']];
const relTxt = k => (RELACIONES.find(x => x[0] === k && k) || [])[1] || '';
function datosAjena(d, can, gente) {   // gente: whether its inhabitants are seen
  const est = (ESTADOS_AL.find(x => x[0] === (d.estadoAl || 'activa')) || [])[1];
  // the magi of its sheet of inhabitants (the editor's tab «Habitantes») and the old list, without repeating
  const deHoja = (gente ? ((d.ficha || {}).hab || {}).personas || [] : []).filter(p => p && p.g === 'consejo' && String(p.n || '').trim()).map(p => [p.n, String(p.ocu || '').replace(/^Magus( de )?/, '')]);
  const magi = deHoja.concat((d.magi || []).filter(m => m && m[0] && !deHoja.some(x => norm(x[0]) === norm(m[0]))));
  // its rows go in the data of the head of the sheet; the text on why it matters, under the title; the master's notes, with the notes
  return { filas: [['Relación con la saga', relTxt(d.relacion)], ['Estado', d.estadoAl && d.estadoAl !== 'activa' ? est : ''], ['Magi', d.nmagi ? 'Unos ' + d.nmagi : ''],
      ['Magi que importan', magi.map(m => m[0] + (m[1] ? ' (' + m[1] + ')' : '')).join(', ')]].filter(x => x[1]),
    porque: String(d.porque || '').trim(), notasM: can ? String(d.notasM || '').trim() : '' };
}
const fichaVacia = () => normaliza(vacia());

/* ---------- the balance and what does not fit */
function balance(vt) {
  let t = 0, v = 0;
  vt.forEach(p => { const x = tipoDe(p); if (x === 'Traba') t += ptsDe(p); else if (x === 'Ventaja') v += ptsDe(p); });
  return { t: t, v: v };
}
function avisos(vt) {
  if (!DAT) return [];
  const out = [], ids = new Set(vt.map(p => p.id).filter(Boolean)), cuenta = new Map();
  vt.forEach(p => { if (p.id) cuenta.set(p.id, (cuenta.get(p.id) || 0) + 1); });
  const visto = new Set();
  vt.forEach(p => {
    const e = ent(p), r = e && e.req && REQ[e.req];
    if (r && !r.ids.some(i => ids.has(i)) && !visto.has(e.id)) { visto.add(e.id); out.push(e.n + ' requiere ' + r.t + '.'); }
  });
  cuenta.forEach((n, id) => { const e = DAT.byId.get(id); if (e && e.max > 0 && n > e.max) out.push(e.n + ' está ' + n + ' veces: se puede coger hasta ' + e.max + '.'); });
  EXCL.forEach(([a, l]) => { if (ids.has(a)) l.filter(x => ids.has(x)).forEach(x => out.push(DAT.byId.get(a).n + ' no se puede coger con ' + DAT.byId.get(x).n + '.')); });
  const desc = vt.filter(p => p.desc && tipoDe(p) === 'Traba');
  if (desc.length > 1) out.push('Solo una Traba puede ser Desconocida, y hay ' + desc.length + '.');
  desc.filter(p => { const e = ent(p); return e && (!e.desc || e.valor !== 'Menor'); }).forEach(p => out.push(nombreDe(p) + ': el libro no la da como Traba Menor que pueda ser Desconocida.'));
  return out;
}
/* the missing Boons or Hooks, at random: when the Hooks outweigh the Boons it adds Boons (and the other way round) until the points are equal,
   with entries of the book not chosen yet that need nothing more and break no rule (avisos does not grow). It changes vt; returns the names */
function completaVT(vt) {
  if (!DAT) return [];
  const out = [], b = balance(vt);
  let falta = Math.abs(b.t - b.v);
  const tipo = b.t > b.v ? 'Ventaja' : 'Traba';
  for (let n = 0; falta > 0 && n < 60; n++) {
    const base = avisos(vt).length;
    const cand = DAT.vt.filter(e => e.tipo === tipo && PTS[e.valor] > 0 && PTS[e.valor] <= falta && !vt.some(p => p.id === e.id) && avisos(vt.concat([{ id: e.id }])).length <= base);
    if (!cand.length) break;
    const e = cand[Math.floor(Math.random() * cand.length)];
    vt.push({ id: e.id }); out.push(e.n); falta -= PTS[e.valor];
  }
  return out;
}
/* the review of the whole sheet: what the book does not allow (errores: a change that adds one is not saved) and what is left to do (avisos) */
function revisa(f) {
  const errores = avisos(f.vt).slice(), pend = [];
  if (f.vt.length && !f.enJuego) {
    const b = balance(f.vt), d = b.t - b.v;
    if (d > 0) pend.push('Las Trabas pasan de las Ventajas en ' + plural(d, 'punto', 'puntos') + ': la alianza de los personajes tiene que estar compensada.');
    else if (d < 0) pend.push('Las Ventajas pasan de las Trabas en ' + plural(-d, 'punto', 'puntos') + ': la alianza de los personajes tiene que estar compensada.');
  }
  if (f.pc.length || f.poder) {
    const n = nivelDe(f);
    const pp = pcProblemas(f.pc, n.n, f.vt.map(p => p.id).filter(Boolean));
    pp.errores.forEach(t => errores.push(t)); pp.avisos.forEach(t => pend.push(t));
    // the players do not see the fund of the Unknown Hook: its rows count for them as the covenant's, so the totals are the master's business
    if (n.pasa && S.owner === true) errores.push('Se reparten ' + n.tot + ' Puntos de Construcción y el nivel ' + n.n[0].toLowerCase() + ' llega a ' + n.n[1] + '.');
    const pres = numv(f.presupuesto);
    if (pres > 0 && n.tot > pres && S.owner === true) errores.push('Se reparten ' + n.tot + ' Puntos de Construcción y la alianza solo tiene ' + pres + '.');
    else if (pres > 0 && n.tot < pres) pend.push('Quedan ' + plural(pres - n.tot, 'Punto de Construcción', 'Puntos de Construcción') + ' sin repartir (de ' + pres + ').');
    else if (!(pres > 0) && n.elegido && isFinite(n.n[1])) {
      // no budget given: the most the chosen power level allows
      if (n.tot < n.n[1]) pend.push('Quedan ' + plural(n.n[1] - n.tot, 'Punto de Construcción', 'Puntos de Construcción') + ' sin repartir (de ' + n.n[1] + ', el máximo del nivel ' + n.n[0].toLowerCase() + '). Indica cuántos tiene la alianza si son menos.');
    } else if (!(pres > 0) && f.pc.length) pend.push('Indica cuántos Puntos de Construcción tiene la alianza (o elige su nivel de poder) para saber si falta repartir alguno.');
  } else if (f.vt.length) pend.push('Todavía no se han repartido los Puntos de Construcción.');
  return { errores: errores, avisos: pend };
}
const revisaEl = r => (r.errores.length || r.avisos.length ? h('div', { class: 'cov-rev', role: 'status' }, [
  r.errores.length ? h('div', { class: 'cov-rev-e' }, [h('b', { text: 'Contra las reglas' }), h('ul', null, r.errores.map(t => h('li', { text: t })))]) : null,
  r.avisos.length ? h('div', { class: 'cov-rev-a' }, [h('b', { text: 'Por hacer' }), h('ul', null, r.avisos.map(t => h('li', { text: t })))]) : null]) : null);
/* what a change adds: the errors the new sheet has and the old one did not (one that was already wrong is not stopped from being fixed) */
const erroresNuevos = (antes, despues) => { const a = new Set(revisa(antes).errores); return revisa(despues).errores.filter(t => !a.has(t)); };
// a window of the sheet saves as it changes (autoguardado.js): always into the covenant it was opened for, with no message
const rutasFicha = cid => (cid ? ['alianzas/' + cid] : ['saga/estado', 'secretos/' + SEC]);
const guardaEn = (cid, f) => guarda(f, null, null, cid || null);
// the covenant a window works on: op.cid if it is given (null: the saga's own), else the one the page shows now
const cidDe = op => (op && op.cid !== undefined ? op.cid || null : ctxId());
/* op.despues: called once the window caja is closed for good (not when it is drawn again: the new one takes it over). Returns the
   function that lets it go (for recargar) */
function trasCerrar(caja, op) {
  const fn = op && op.despues;
  if (!fn || !caja) return () => {};
  let suelto = false;
  const mo = new MutationObserver(() => { if (!caja.isConnected) { mo.disconnect(); if (!suelto) fn(); } });
  mo.observe(document.body, { childList: true });
  return () => { suelto = true; mo.disconnect(); };
}

const ultimaCaja = () => [...document.querySelectorAll('.modal')].pop();

function balanceEl(vt) {
  const b = balance(vt), d = b.t - b.v;
  const [cls, msg] = d === 0 ? ['ok', 'Compensadas'] : d < 0 ? ['over', 'Las Ventajas pasan de las Trabas en ' + plural(-d, 'punto', 'puntos')]
    : ['under', 'Las Trabas pasan de las Ventajas en ' + plural(d, 'punto', 'puntos')];
  return h('div', { class: 'vdt-bal cov-bal ' + cls, 'aria-live': 'polite' }, [
    h('span', { class: 'vdt-bal-n' }, [h('small', { text: 'Trabas' }), h('b', { text: String(b.t) })]),
    h('span', { class: 'vdt-bal-n' }, [h('small', { text: 'Ventajas' }), h('b', { text: String(b.v) })]),
    h('span', { class: 'vdt-bal-st', text: msg })]);
}
const libro = p => {
  const url = LIBROS.libros.Cov && LIBROS.libros.Cov.es, t = 'En el PDF: «Alianzas», página ' + p;
  return url ? h('a', { class: 'cov-src-a', href: url + '#page=' + p, target: '_blank', rel: 'noopener', text: t }) : h('span', { text: t });
};
// the book's whole text of an entry, folded under its summary
const textoCompleto = e => (e.t && e.t.length ? h('details', { class: 'cov-t' }, [h('summary', { text: 'Texto completo del libro' }), ...e.t.map(x => h('p', { text: x }))]) : null);
// whose text it is and under which licence (CC BY-SA 4.0 asks for it wherever the text is shown)
const licencia = () => (DAT && DAT.licencia ? h('p', { class: 'fh cov-lic' }, [document.createTextNode(DAT.licencia.t + ' '),
  h('a', { href: DAT.licencia.url, target: '_blank', rel: 'noopener license', text: 'Ver la licencia' }), document.createTextNode('.')]) : null);
const valorTxt = p => (tipoDe(p) === 'Gratuita' ? 'Gratuita' : valorDe(p)) + (p.desc && tipoDe(p) === 'Traba' ? ' · Desconocida (cuenta como Mayor)' : '');
// «el libro: Traba Menor», when the sheet gives it another value
// a Boon or Hook for the other sheets (alianzahojas.js): desc, whether it is the Unknown Hook (they do not give it away)
const vtDe = p => ({ id: p.id, tipo: tipoDe(p), valor: valorDe(p), cat: (ent(p) || {}).cat, desc: !!(p.desc && tipoDe(p) === 'Traba') });
const otroValor = p => { const e = ent(p); return e && (p.tipo || p.valor) && (tipoDe(p) !== e.tipo || valorDe(p) !== e.valor) ? 'En el libro, ' + (e.tipo === 'Gratuita' ? 'Elección Gratuita' : e.tipo + ' ' + e.valor) : ''; };

/* ---------- the power level and the Build Points */
const totalPC = f => pcTotal(f.pc);
function nivelDe(f) {
  const tot = totalPC(f), auto = PODER.find(n => tot <= n[1]);
  const elegido = f.poder ? PODER.find(n => n[0] === f.poder) || null : null;
  return { tot: tot, n: elegido || auto, elegido: !!elegido, pasa: !!elegido && tot > elegido[1] };
}
const poderTxt = n => (n[3] ? 'Edad mínima de la alianza, ' + n[3] + ' años' : 'Sin edad mínima') + ' · ' + (n[2] ? 'textos de laboratorio y efectos de objetos hasta nivel ' + n[2] : 'textos de laboratorio y objetos sin límite de nivel');
const rango = n => { const i = PODER.indexOf(n), de = i ? PODER[i - 1][1] : 0; return isFinite(n[1]) ? de + '–' + n[1] : 'más de ' + de; };
function pcGrupos(f) {
  const g = new Map();
  f.pc.forEach(r => { const c = String(r[0] || '').trim() || 'Otros'; if (!g.has(c)) g.set(c, []); g.get(c).push(r); });
  return g;
}

/* ---------- the page */
/* the sheet of the saga's covenant (id: none or «propia») or of another one (id of alianzas/{id}); ext: for another covenant, the tabs
   that go after the sheets ({ tabs: [[key, title]], render(content, key) }) */
function viewFicha(tab, id, ext) {
  // (the links to the vis and to the aura, in the index, the front page and Estaciones, open «Sobrenatural» at their part)
  const parte = { vis: 'vis', aura: 'aura', fvis: 'fuentes' }[tab] || '';
  tab = { aura: 'sob', vis: 'sob', fvis: 'sob', recur: 'tesoreria', ingresos: 'tesoreria', labs: 'tierras' }[tab] || tab;   // (the old tabs of the aura, the vis and the resources are in «Sobrenatural» and «Fuentes de ingresos»)
  usaAjena(id && id !== 'propia' ? id : null);
  const AJ = esAjena(), dA = docAjena(), base = '#alianza--' + (AJ ? id : 'propia');
  const D = datos();
  if (!AJ) pregenPendiente();
  const c = AJ ? { n: dA.n } : sagaCov(), can = puede(AJ ? 'alianzas' : 'ficha'), doc = AJ ? null : fichaArchivo(), trib = AJ ? dA.tribunal : sagaTrib();
  const f = fichaDe();
  // another covenant keeps its Build Points in its resources (alianzarecursos.js): those are what counts, as in the editor
  const recA = AJ ? (S.al[id] || {}).rec || {} : null;
  // (its power level and its points, those of the package it was made from, when its sheet has none)
  const fR = AJ ? Object.assign({}, f, { pc: (recA.pc || []).map(r => r.slice(0, 3)), poder: f.poder || recA.poder || '', presupuesto: f.presupuesto || { debil: 200, media: 800, poderosa: 2000 }[recA.nivel] || '' }) : f, niv = nivelDe(fR);
  if (tab === 'finanzas') tab = 'tesoreria';   // the old sheet of Finanzas is now part of «Tesorería»
  // what a player does not see of another covenant (visitas.js): its tab is not there, nor its data in the head; the Build Points, never
  const vela = AJ && S.owner !== true, ve = k => !vela || veAl(id, k);
  const HJ = hojasDe().concat((ext && ext.tabs) || [], !AJ && hayReglas('alianza') ? [['senorio', 'Señorío']] : [])   // «Señorío»: the optional rules switched on that a covenant with lands uses
    .filter(([k]) => !vela || k === 'ficha' || k === 'interacciones' || (k === 'sob' ? ve('sob') || ve('aura') : k === 'vt' ? ve('ventajas') || ve('trabas') : k !== 'recursos' && ve(k)));
  // («Ventajas» and «Trabas» are revealed apart: with only one, its sheet is only of that kind)
  const solo = !vela ? '' : ve('ventajas') && !ve('trabas') ? 'Ventaja' : ve('trabas') && !ve('ventajas') ? 'Traba' : '';
  const tituloVT = solo ? solo + 's' : 'Ventajas y Trabas';
  const cur = HJ.some(x => x[0] === tab) ? tab : 'ficha', curT = cur === 'vt' ? tituloVT : HJ.find(x => x[0] === cur)[1];
  const tiempoDe = () => (AJ ? f.tiempo : tiempoAlianza());
  page.appendChild(sagaCrumbs((AJ ? [['Otras alianzas', '#otras-alianzas'], [c.n, cur === 'ficha' ? null : base]] : [['Alianza Principal', null], ['Ficha', cur === 'ficha' ? null : base]]).concat(cur === 'ficha' ? [] : [[curT, null]])));
  // the editor's button, the main one of the page: at the right of the title, in every sheet
  page.appendChild(h('div', { class: 'doc-titulo' }, [h('h1', { class: 'doc-title', text: c.n }),
    can ? h('button', { type: 'button', class: 'btn doc-editar', title: 'Abre el editor de la alianza', onclick: () => import('./creadoralianza.js').then(m => m.abrirCreador({ id: AJ ? id : 'propia' })) }, 'Editar la alianza') : null].filter(Boolean)));
  document.title = (cur === 'ficha' ? (AJ ? 'Ficha de ' + c.n : 'Ficha') : curT + ' de ' + c.n) + ' — Europa Mítica';
  page.appendChild(h('div', { class: 'doc-meta' }, [h('span', { text: tribTitle(trib) }), f.fundada ? h('span', { text: 'Fundada en ' + f.fundada }) : null,
    f.estacion ? h('span', { text: 'Estación de ' + f.estacion.toLowerCase() }) : null, !vela && (fR.pc.length || f.poder) ? h('span', { text: 'Poder ' + niv.n[0].toLowerCase() }) : null]));
  const tabs = h('div', { class: 'tabs tabs-filas', role: 'navigation', 'aria-label': 'Hojas de la ficha de ' + c.n },
    HJ.map(([k, t]) => h('a', { class: 'tab', href: base + (k === 'ficha' ? '' : '--' + k), 'aria-current': k === cur ? 'page' : null, text: k === 'vt' ? tituloVT : t })));
  page.appendChild(h('div', { class: 'tabs-wrap' }, tabs));
  // (the sheets go in rows, not in a line that scrolls sideways)
  // what the editor shows of the covenant, here as well: the warnings of each part, its characters, laboratories, sources, spells and charts, and its library
  const ctxF = { AJ: AJ, id: id, can: can, propia: !AJ, niv: niv, balance: balance, pres: numv(fR.presupuesto) || (niv.elegido && isFinite(niv.n[1]) ? niv.n[1] : 0),
    abre: pestana => import('./creadoralianza.js').then(m => m.abrirCreador({ id: AJ ? id : 'propia', _paso: pestana })) };
  const secVT = content => {
  // Ventajas y Trabas
  content.appendChild(h('h2', { class: 'sheet-h hoja-h', text: tituloVT }));
  if (!D) content.appendChild(h('p', { class: 'note', text: 'Cargando las Ventajas y Trabas de «Alianzas»…' }));
  else if (!f.vt.length) content.appendChild(h('p', { class: 'note', text: solo ? 'Sin ' + tituloVT + '.' : can ? 'Sin Ventajas ni Trabas todavía: elígelas con «Ventajas y Trabas».' : 'El máster aún no ha elegido las Ventajas y Trabas de la alianza.' }));
  else {
    vtVista(f, { solo: solo }).forEach(e => content.appendChild(e));
    content.appendChild(h('p', { class: 'fh', text: 'Pulsa una para leer su resumen y, debajo, el texto completo del libro.' }));
    if (f.enJuego) content.appendChild(h('p', { class: 'fh', text: 'Desde ' + f.enJuego + ' la alianza gana y pierde Ventajas y Trabas con el juego: solo tenían que estar compensadas al crearla.' }));
    const lic = licencia(); if (lic) content.appendChild(lic);
  }

  // what play has changed
  if (f.vtHist.length) {
    content.appendChild(h('h3', { text: 'Cambios en juego' }));
    const H = f.vtHist.slice().sort((x, y) => (numv(x.a) - numv(y.a)) || (numv(x.e) - numv(y.e)));
    content.appendChild(R.grid({ head: ['Cuándo', 'Qué pasa', solo || 'Ventaja o Traba', 'Nota'], body: H.map(x => [sname(numv(x.a), numv(x.e) || 1), x.q === 'pierde' ? 'La pierde' : 'La gana', x.n + ' (' + x.tipo + ' ' + x.valor + ')', x.nota || '']) }));
  }
  };
  const secPC = content => {
  // Puntos de construcción (another covenant's are in its own tab)
  if (!AJ) {
  content.appendChild(h('h2', { class: 'sheet-h hoja-h', text: 'Puntos de construcción' }));
  // the editor's panel, always: the Build Points, the bar and what each kind of points takes, and the checks (an empty sheet shows it at zero)
  content.appendChild(panelViabilidad(() => fR).el);
  if (!f.pc.length && !f.poder) content.appendChild(h('p', { class: 'note', text: can ? 'Sin repartir todavía: elige el nivel de poder y reparte los puntos con «Puntos de construcción».' : 'El máster aún no ha repartido los Puntos de Construcción.' }));
  else {
    content.appendChild(h('p', { class: 'fh', text: poderTxt(niv.n) + '.' }));
    { const cap = pcCapacidad(f.vt.map(p => p.id).filter(Boolean)), gasto = pcFondos(f.pc);
      const L = FONDOS.filter(x => (cap[x.k] && !(x.k === 'ventaja' && !gasto[x.k])) || gasto[x.k]).map(x => x.n + ': ' + (gasto[x.k] || 0) + ' de ' + (cap[x.k] || 0)
        + (x.k === 'volumen' ? (cap[x.k] === 1 ? ' libro' : ' libros') : x.libre ? ' (uno por cada Ventaja)' : ' puntos') + ' (' + x.d + ')');
      if (L.length) content.appendChild(h('p', { class: 'fh', text: 'Aparte de los de la alianza: ' + L.join(' · ') + '.' })); }
    if (niv.pasa) content.appendChild(h('p', { class: 'note warn', text: 'Se reparten ' + niv.tot + ' puntos: pasan de los ' + niv.n[1] + ' del nivel ' + niv.n[0].toLowerCase() + '.' }));
    const g = pcGrupos(f);
    if (g.size) {
      const items = [...g.entries()].map(([cat, rows]) => [{ t: 'h3', x: cat }, { t: 'grid', head: ['Concepto', 'Puntos'], body: rows.map(r => { const x = pcFila(r), fo = fondoDe(x.fondo); return [(x.falta ? r[1] + ' (ya no existe)' : x.texto) + (fo ? ' · ' + fo.n + ': ' + fo.d : ''), String(x.pts)]; }).concat([['Total', String(rows.reduce((s, r) => s + pcFila(r).pts, 0))]]), cls: 'narrow total' }]);
      for (let i = 0; i < items.length; i += 3) content.appendChild(R.cols({ items: items.slice(i, i + 3) }));
    }
  }

  }
  };
  const secTierras = content => {
  // (each one with its picture, or the one of its kind)
  if (f.tierras.length) {
    content.appendChild(h('h2', { class: 'sheet-h hoja-h', text: 'Tierras y posesiones' }));
    content.appendChild(h('div', { class: 'gal-tierras' }, galeriaFiltrada(f.tierras.map(r => ({ v: { Nombre: String(r[0] || ''), Tipo: tipoTierra(r) === 'tierra' ? 'Tierra' : 'Posesión', Habitantes: numv(r[2]) || '' }, card: tarjetaImg(miniatura(r[4], tipoTierra(r), 'img-l', ''), String(r[0] || ''),
      [r[1], numv(r[2]) ? numv(r[2]) + (numv(r[2]) === 1 ? ' habitante' : ' habitantes') : ''].filter(Boolean).join(' · '), r[3] || '') })),
      [{ k: 'Nombre', t: 'texto' }, { k: 'Tipo', t: 'lista' }, { k: 'Habitantes', t: 'num' }])));
  }
  };
  const secRecur = (content, quien) => {
  // the covenant's resources, by kind, with their pictures (the books, texts, items and laboratories of the web keep theirs; the rest, the sheet)
  {
    const rec = AJ ? ((S.al[id] || {}).rec || {}) : {}, filasR = (AJ ? rec.pc || [] : f.pc).filter(r => !/^sinlab:/.test(String(r[3] || '')) && (AJ || !/^(Biblioteca|Textos de laboratorio)$/.test(String(r[0] || '').trim())));   // (the library has its own section, below)
    if (filasR.length) {
      const ctx = { imgs: f.imgs || {}, rec: rec }, grupos = new Map();
      filasR.forEach(r => { const c = String(r[0] || '').trim() || 'Otros'; if (!quien(c)) return; if (!grupos.has(c)) grupos.set(c, []); grupos.get(c).push(r); });
      if (!grupos.size) return;
      content.appendChild(h('h2', { class: 'sheet-h hoja-h', text: 'Recursos de la alianza' }));
      grupos.forEach((rows, c) => {
        content.appendChild(R.h3({ x: c }));
        content.appendChild(galeriaFiltrada(rows.map(r => {
          const x = AJ ? { texto: String(r[1] || ''), pts: numv(r[2]) } : pcFila(r), txt = x.falta ? String(r[1] || c) + ' (ya no existe)' : x.texto || String(r[1] || c), b = x.libro || null;
          return { v: { Nombre: txt, Puntos: vela ? '' : x.coste != null ? x.coste : x.pts || 0, Tema: b ? b.tema : '', Nivel: b ? b.nivel : x.nivel || '', Calidad: b ? b.calidad : '' },
            card: tarjetaImg(miniFila(r, ctx, 'img-l'), txt, vela ? '' : x.coste != null ? 'no cuesta puntos' : (x.pts || 0) + (x.pts === 1 ? ' punto' : ' puntos'), null, AJ || x.falta ? '' : c === 'Vis' ? (/^f/.test(String(r[4] || '')) ? '#vis--fuentes' : '#vis') : x.href) };
        }), [{ k: 'Nombre', t: 'texto' }, { k: 'Tema', l: 'Arte o habilidad', t: 'lista' }, { k: 'Nivel', t: 'num' }, { k: 'Calidad', t: 'num' }].concat(vela ? [] : [{ k: 'Puntos', t: 'num' }])));
      });
    }
  }
  };
  const nodos = fn => content => fn().forEach(n => { if (n) content.appendChild(n); });
  // each part of the covenant in its own tab: its section, or a line saying there is nothing yet
  // «Sobrenatural», as in the editor: the aura, the vis, the sources of vis and the spells that last, and the enchanted items
  // (the sheets of this view always save into the covenant it shows, whatever the page shows by the time they save)
  const vistaCid = AJ ? id : null;
  const GH = can ? (ff, msg, extra) => guarda(ff, extra, msg, vistaCid) : null;
  const secSob = caja => {
    const vtS = f.vt.map(vtDe), ir = pestana => (can ? h('button', { type: 'button', class: 'lnk cov-edita', title: 'Abre el editor de la alianza en «' + pestana + '»', onclick: () => ctxF.abre(pestana) }, 'Editar «' + pestana + '»') : null);
    const sec = (t, kids, id) => { const bloque = h('section', { class: 'sob-sec' }, [h('h2', { class: 'sheet-h hoja-h', text: t })].concat(kids.filter(Boolean))); bloque.dataset.sob = id; return bloque; };
    // each part into its own box, so that a chip of the top can go to it
    const caAura = h('div'), caVis = h('div'), caHeb = h('div');
    viewHoja('aura', caAura, f, can, vtS, GH, c.n);
    const grafVis = graficoVis(fR, ctxF);
    // (the saga's own covenant has its vis in its own page: vispagina.js)
    let masVis = h('p', { class: 'fh' }, h('a', { href: '#vis', text: 'Abrir el vis de la alianza' }));
    if (AJ) { const hoja = h('div'); viewHoja('vis', hoja, f, can, vtS, GH, c.n); masVis = h('details', { class: 'sob-mas' }, [h('summary', { text: 'Hoja de vis completa: reserva por Arte y fuentes' }), hoja]); }
    const secciones = (ve('aura') ? [sec('Aura y regio', [caAura], 'aura')] : []).concat(ve('sob') ? [
      sec('Vis', [grafVis || h('p', { class: 'note', text: 'Sin vis todavía.' }), masVis], 'vis'),
      sec('Fuentes de vis y hechizos permanentes', [tarjetasVis(fR, ctxF)], 'fuentes')] : []);
    const rb = h('div'); if (ve('sob')) secRecur(rb, k => /^(Vis|Objetos encantados)$/.test(k));
    const hr = rb.querySelector('h2'); if (hr) hr.remove();
    if (rb.children.length) { const b = sec('Vis en bruto y objetos encantados', [rb], 'objetos'); secciones.push(b); }
    // the way to each part
    caja.appendChild(h('nav', { class: 'sob-nav', 'aria-label': 'Partes de lo sobrenatural' }, secciones.map(b => h('button', { type: 'button', class: 'sob-chip', onclick: () => b.scrollIntoView({ behavior: 'smooth', block: 'start' }), text: b.querySelector('h2').textContent })).concat(ir('Sobrenatural') || [])));
    secciones.forEach(b => caja.appendChild(b));
    if (parte) {
      const b = secciones.find(x => x.dataset.sob === parte), det = b && parte === 'vis' ? b.querySelector('details.sob-mas') : null;
      if (det) det.open = true;
      // (once on arriving, not each time the page is drawn again)
      if (b && S.status === 'ready' && IDO !== location.hash) { IDO = location.hash; setTimeout(() => { if (b.isConnected) b.scrollIntoView({ block: 'start' }); }, 60); }
    }
  };
  const secIngresos = caja => { nodos(() => fuentesIngresos(fR, ctxF))(caja); secRecur(caja, k => /^Dinero$/.test(k)); };
  const SECC = { vt: secVT, pc: secPC, tierras: caja => { secTierras(caja); nodos(() => laboratorios(fR, ctxF))(caja); }, bib: nodos(() => biblioteca(fR, ctxF)), arm: nodos(() => armeria(fR, ctxF)),
    sob: secSob };
  const DONDE = { pc: 'Puntos de construcción', tierras: 'Construcciones', bib: 'Biblioteca', arm: 'Sobrenatural', tesoreria: 'Tesorería', sob: 'Sobrenatural', vt: 'Ventajas y Trabas' };
  if (cur !== 'ficha') {
    const content = h('div', { class: 'content' });
    const note = statusNote(); if (note) content.appendChild(note);
    if (doc && !guardada() && D) content.appendChild(h('p', { class: 'note cov-origen', text: 'Hecha con los datos de «' + doc.title + '», la ficha del archivo, que sigue en el índice para compararlas. Al guardar cualquier cambio queda guardada en la web.' }));
    if (doc && !D) content.appendChild(h('p', { class: 'note', text: 'Cargando los datos para hacer la ficha con «' + doc.title + '»…' }));
    if (SECC[cur]) {
      const caja = h('div');
      SECC[cur](caja);
      if (!caja.querySelector('h2')) {
        content.appendChild(h('h2', { class: 'sheet-h', text: curT }));
        content.appendChild(h('p', { class: 'note', text: cur === 'pc' && AJ ? 'Los Puntos de Construcción de otra alianza están en su pestaña propia.' : 'Nada todavía.' }));
        if (can) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => ctxF.abre(DONDE[cur]) }, 'Editar «' + DONDE[cur] + '»')));
      } else content.appendChild(caja);
      page.appendChild(content);
      return;
    }
    content.appendChild(h('h2', { class: 'sheet-h', text: curT }));
    if (cur === 'tesoreria') secIngresos(content);   // as the editor's «Tesorería»: the sources of income and the money
    const vtE = f.vt.map(vtDe);
    if (cur === 'senorio') content.appendChild(panelReglas('alianza'));
    else if (ext && ext.tabs && ext.tabs.some(x => x[0] === cur)) ext.render(content, cur, f, GH);
    else viewHoja(cur, content, f, can, vtE, GH, c.n);
    if (cur === 'tesoreria') secRecur(content, k => /^(Otros|Construcción)$/.test(k));   // the editor's card «Otros recursos»

    page.appendChild(content);
    return;
  }
  const acts = []
    .concat(!can && !AJ && secreto() && secreto().para && secreto().para === yo() ? [h('button', { type: 'button', class: 'btn', onclick: () => openMiDesc() }, 'Tu Traba Desconocida')] : [])
    .concat(doc ? [h('a', { class: 'btn ghost', href: '#' + doc.id, text: doc.title + ' (archivo)' })] : [])
    .concat(AJ ? [] : [h('button', { type: 'button', class: 'btn ghost', title: 'Las cuatro hojas de la Ficha de la Alianza de «Alianzas», rellenas, en una pestaña nueva', onclick: () => imprimirFicha() }, 'Imprimir la ficha')]);
  const content = h('div', { class: 'content' });
  const note = statusNote(); if (note) content.appendChild(note);
  if (doc && !guardada()) content.appendChild(h('p', { class: 'note cov-origen', text: D
    ? 'Esta ficha está hecha con los datos de «' + doc.title + '», la ficha del archivo, que sigue en el índice para compararlas. ' + (can ? 'Al guardar cualquier cambio (con los botones de arriba), queda guardada en la web.' : 'Cuando el máster la guarde, quedará guardada en la web.')
    : 'Cargando las Ventajas y Trabas de «Alianzas» para hacer la ficha con los datos de «' + doc.title + '»…' }));
  const [a, e] = curSeason();
  // the head of the sheet, as the printed one: the aura, the regio and the Aegis, and the data and the modifiers of the covenant
  const hab = calcHab(f), vida = nivelVida(f), sg = n => (n > 0 ? '+' : '') + n;
  const big = (l, v) => h('div', null, [h('span', { class: 'lab', text: l }), h('b', { text: v })]);
  // where it is: the place, its coordinates (they set the sky of the master's screen, master.js) and the Google Maps link
  const co = coordsDe(f.coords) || coordsDe(f.mapa), url = mapaUrl(f.mapa) || (co ? mapaUrl(co.lat + ',' + co.lon) : '');
  const mapa = url ? h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', class: 'cov-mapa', text: 'Ver en Google Maps' }) : null;
  const aj = AJ ? datosAjena(dA, can, ve('habitantes')) : { filas: [], porque: '', notasM: '' };
  const dl = [['Año actual', sname(a, e)], ['Fundada', f.fundada ? String(f.fundada) : ''], ['Estación de la fundación', f.estacion || ''], ['Lugar', f.lugar || mapa ? [f.lugar || '', f.lugar && mapa ? ' · ' : '', mapa] : ''],
    ['Asentada en', sedeCtx().lugar], ['Coordenadas', co ? coordsTxt(co) : ''], ['Tribunal', tribName(trib).replace(/^(el|los) /, '')],
    ['Condiciones de vida', 'Magi ' + sg(vida.magi.mod) + ' · Compañeros ' + sg(vida.comp.mod) + ' · Grogs ' + sg(vida.grogs.mod)],
    ['Lealtad predominante', hab.consejo ? sg(hab.pred) : ''],
    ['Tiempo', tiempoDe() ? (tiempoDe().tipo === 'expansion' ? 'Expansión temporal' : 'Contracción temporal') + (tiempoDe().cuanto ? ': ' + tiempoDe().cuanto : '') : ''],
    ['Recursos de partida', AJ && PAQUETES[(recA || {}).nivel] ? PAQUETES[recA.nivel].n : ''],
    ['Nivel de poder', fR.pc.length || f.poder ? niv.n[0] + (f.poder ? '' : ' (según los puntos repartidos)') : ''],
    ['Puntos de Construcción', fR.pc.length || numv(fR.presupuesto) ? niv.tot + (numv(fR.presupuesto) ? ' de ' + numv(fR.presupuesto) : '') : ''],
    ['Etiquetas', AJ ? (dA.etiquetas || []).join(', ') : '']].concat(aj.filas).filter(x => Array.isArray(x[1]) || String(x[1]).trim())
    .filter(([k]) => !vela || !(/^(Recursos de partida|Nivel de poder|Puntos de Construcción)$/.test(k) || (k === 'Condiciones de vida' && !(ve('habitantes') && ve('tesoreria'))) || (k === 'Lealtad predominante' && !ve('habitantes')) || (k === 'Asentada en' && !ve('aura'))));
  if (vela && !(dA.ve || []).length) content.appendChild(h('p', { class: 'note', text: 'De esta alianza solo sabéis esto.' }));
  if (acts.length) content.appendChild(h('div', { class: 'hoja-strip' }, h('div', { class: 'actions' }, acts)));
  if (aj.porque) content.appendChild(h('p', { class: 'doc-blurb', text: aj.porque }));
  content.appendChild(h('div', { class: 'hoja-head con-img aura-glow', style: '--aura:' + (auraTapada() ? 0 : 1) * Math.max(0, Math.min(10, sagaAura())) }, [
    h('div', { class: 'hoja-img' }, (() => {
      const nodo = ampliable(miniatura((f.imgs || {}).alianza || null, 'alianza', 'img-l', 'Imagen de la alianza')), cid = AJ ? id : null;
      return !can ? nodo : conFoto(nodo, c.n || 'la alianza', (f.imgs || {}).alianza || null, 'alianza', async img => {
        const g = enCtx(cid, () => fichaDe());
        g.imgs = Object.assign({}, g.imgs);
        if (img) g.imgs.alianza = img.id; else delete g.imgs.alianza;
        return guarda(g, null, img ? 'Foto cambiada' : 'Foto quitada', cid);
      });
    })()),
    h('div', { class: 'hoja-mods' }, [big('Aura', auraTapada() ? '?' : AURA_TIPOS.find(x => x[0] === sedeCtx().tipo)[1] + ' ' + sagaAura()), big('Regio', ve('aura') ? regioTxt(f.aura.regio) || '—' : '?'), big('Aegis', f.aegis || (ve('sob') ? '—' : '?'))]),
    h('div', { class: 'hoja-datos' }, [h('dl', { class: 'hoja-dl' }, [].concat(...dl.map(([x, v]) => [h('dt', { class: 'lab', text: x }), Array.isArray(v) ? h('dd', null, v.filter(Boolean)) : h('dd', { text: v })]))),
      h('div', { class: 'hoja-aura' }, (() => { if (auraTapada()) return h('div', { class: 'av', html: DESCONOCIDA }); const g = auraVis(); g.update({ nivel: sagaAura(), tipo: f.aura.tipo || 'magica', enRegio: !!f.aura.enRegio, regiones: f.aura.regiones || [] }); return g.el; })())])]));
  // the warnings, all in one style (the ones of the editor, with the button that mends them); to those, what the rules of the Boons and Hooks and of the
  // Build Points say that they do not (the balance and the points left are already there)
  if (!vela) { const r = revisa(fR), dup = /^(Las (Trabas|Ventajas) pasan de|Quedan .* sin repartir|Se reparten .* solo tiene)/;
    const extra = r.errores.filter(t => !dup.test(t)).map(t => ({ n: 'error', tit: 'Contra las reglas', txt: t, sec: null }))
      .concat(r.avisos.filter(t => !dup.test(t)).map(t => ({ n: 'aviso', tit: 'Por hacer', txt: t, sec: null })));
    const av = avisosNodos(fR, ctxF, extra); if (av) content.appendChild(av); }

  // Reputaciones, tierras y notas
  const rc = [];
  if (f.reputaciones.length) rc.push([{ t: 'h3', x: 'Reputaciones' }, { t: 'grid', head: ['Reputación', 'Nivel'], body: f.reputaciones, cls: 'narrow' }]);
  if (rc.length) { content.appendChild(h('h2', { class: 'sheet-h hoja-h', text: 'Reputaciones' })); content.appendChild(R.cols({ items: rc.map(x => x.slice(1)) })); }
  const notasP = String(f.notas || '').split(/\n{2,}/).filter(p => p.trim());
  if (notasP.length || aj.notasM) {
    content.appendChild(h('h2', { class: 'sheet-h hoja-h', text: 'Notas' }));
    notasP.forEach(p => content.appendChild(h('p', { text: p.trim() })));
    if (aj.notasM) content.appendChild(h('div', { class: 'note' }, [h('b', { text: 'Notas del máster (los jugadores no las ven en la web): ' }), document.createTextNode(aj.notasM)]));
  }
  // the covenant's year (the saga's)
  if (!AJ) { content.appendChild(h('h2', { class: 'sheet-h hoja-h', text: 'Calendario de la alianza' }));
  { const L = calendarioAlianza(), [, ce] = curSeason();
    content.appendChild(h('div', { class: 'cal-alz' }, SEASONS.map((n, i) => h('div', { class: 'hoja-res' + (i + 1 === ce ? ' on' : '') }, [h('span', { class: 'lab', text: n + (i + 1 === ce ? ' (ahora)' : '') }),
      h('ul', null, L[i].length ? L[i].map(t => h('li', { text: t })) : [h('li', { class: 'fh', text: 'Nada apuntado' })])]))));
    content.appendChild(h('p', { class: 'fh', text: TXT_CALENDARIO }));
    if (can) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => openCalendario() }, 'Editar el calendario')));
    else content.appendChild(h('p', { class: 'fh', text: 'Las fuentes de vis salen de la hoja de Finanzas; lo demás lo apunta el máster.' })); } }

  page.appendChild(content);
}
// one Boon or Hook on the sheet: its name and value; opened, its summary and the way to its page in the book
function itemVista(p) {
  if (esOculta(p)) {
    const para = (secreto() || {}).para || '';
    const txt = S.owner === true ? (para ? 'La lleva ' + para + ', que todavía no la ha elegido.' : 'No se ha asignado a ningún jugador: asígnala en «Ventajas y Trabas».')
      : para && para === yo() ? 'Es tuya: elígela con «Tu Traba Desconocida». Solo la veréis tú y el máster.' : 'Solo la conocen el máster y el jugador que la lleva, que la usa en sus relatos cuando le toca ser narrador.';
    return h('details', { class: 'cov-i tr' }, [h('summary', null, [imgVt('Traba Desconocida', '', 'Traba'), h('b', { text: 'Traba Desconocida' }), h('span', { class: 'cov-tag', text: 'Desconocida (cuenta como Mayor)' })]),
      h('p', { class: 'cov-r', text: txt }), h('p', { class: 'cov-src' }, [h('span', { text: 'Ventajas y Trabas · ' }), libro(9)])]);
  }
  const e = ent(p), otro = otroValor(p);
  return h('details', { class: 'cov-i' + (tipoDe(p) === 'Traba' ? ' tr' : '') }, [
    h('summary', null, [imgVt(e ? e.n : nombreDe(p), e ? e.cat : p.cat, tipoDe(p)), h('b', { text: nombreDe(p) }), p.nota ? h('span', { class: 'cov-nota', text: p.nota }) : null, h('span', { class: 'cov-tag', text: valorTxt(p) })]),
    e ? h('p', { class: 'cov-r', text: e.r }) : p.d ? h('p', { class: 'cov-r', text: p.d }) : h('p', { class: 'cov-r none', text: 'Propia de la saga: no está en el libro y no tiene descripción.' }),
    !e && p.d ? h('p', { class: 'cov-src', text: 'Propia de la saga: no está en el libro.' }) : null,
    e ? textoCompleto(e) : null,
    e ? h('p', { class: 'cov-src' }, [h('span', { text: e.cat + (e.req ? ' · requiere ' + e.req : '') + ' · ' }), libro(e.p)]) : null,
    otro ? h('p', { class: 'cov-src', text: otro + '.' }) : null,
    e && e.nota ? h('p', { class: 'cov-src', text: e.nota }) : null,
    p.desc && tipoDe(p) === 'Traba' ? h('p', { class: 'cov-src', text: 'Desconocida: los demás ven «Traba Desconocida». La conocen el máster' + ((secreto() || {}).para ? ' y ' + ((secreto() || {}).para === yo() ? 'tú' : secreto().para) : '') + '.' }) : null]);
}

/* ---------- «Editar la ficha»: the data, the Reputations, the lands and the notes */
function filas(rows, cols, add) {
  const box = h('div', { class: 'fa-rows' });
  const draw = () => {
    box.innerHTML = '';
    rows.forEach((r, i) => box.appendChild(h('div', { class: 'fa-row' }, cols.map(([l, ph, cl, attrs], j) => inp(r[j] == null ? '' : r[j], v => { r[j] = v; if (cols.onChange) cols.onChange(); }, Object.assign({ placeholder: ph || '', 'aria-label': l, class: cl || null }, attrs || {})))
      .concat(h('button', { type: 'button', class: 'lnk', onclick: () => { rows.splice(i, 1); draw(); if (cols.onChange) cols.onChange(); } }, 'Quitar')))));
    box.appendChild(h('button', { type: 'button', class: 'btn ghost', onclick: () => { rows.push(cols.map(() => '')); draw(); const x = box.querySelectorAll('.fa-row'); if (x.length) x[x.length - 1].querySelector('input').focus(); } }, add));
  };
  draw();
  return box;
}
/* ---------- «Puntos de construcción»: the power level and the rows of the distribution */
async function openPC(re, op) {
  if (!puede(cidDe(op) ? 'alianzas' : 'ficha')) return;
  const cid = cidDe(op);
  try { await cargar(); } catch (e) { /* not needed here */ }
  const f = fichaDe(cid), f0 = fichaDe(cid);
  const tot = h('p', { class: 'cov-pc-tot', 'aria-live': 'polite' });
  const errBox = h('div', { class: 'cov-rev-box', role: 'alert' });
  function drawTot() {
    const n = nivelDe(f);
    const pres = numv(f.presupuesto);
    tot.textContent = 'Repartidos ' + n.tot + (pres > 0 ? ' de ' + pres : '') + ' Puntos de Construcción' + (pres > 0 ? (n.tot < pres ? ': quedan ' + (pres - n.tot) + ' por repartir' : n.tot > pres ? ': te pasas en ' + (n.tot - pres) : ': todos repartidos') : '')
      + '. Nivel ' + n.n[0].toLowerCase() + (n.elegido ? '' : ' (por los puntos)') + '. ' + poderTxt(n.n) + '.' + (n.pasa ? ' Pasan de los ' + n.n[1] + ' del nivel elegido.' : '');
    tot.classList.toggle('bad', n.pasa || (pres > 0 && n.tot > pres));
  }
  const body = [
    field('Nivel de poder', sel([['', 'Según los puntos repartidos']].concat(PODER.map(n => [n[0], n[0] + ' (' + rango(n) + ' puntos)'])), f.poder, v => { f.poder = v; drawTot(); }),
      'Lo que tienen a mano los personajes: en una alianza de Otoño con mucha jerarquía puede ser bajo aunque la alianza sea rica.'),
    field('Puntos de Construcción de la alianza', inp(f.presupuesto, v => { f.presupuesto = v; drawTot(); }, { type: 'number', min: '0', inputmode: 'numeric', placeholder: '200, 800, 2000…' }), 'Cuántos tiene para repartir (débil: 200, media: 800, poderosa: 2000 en el libro básico). La ficha avisa si faltan por repartir o si te pasas.'),
    tot, errBox,
    h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Reparto' }), pcEditor(f, drawTot)]),
    h('details', { class: 'vdr cov-costes' }, [h('summary', { text: 'Lo que cuesta cada cosa (libro básico)' }), h('ul', null, [
      'Summa de un Arte: nivel + calidad. Nivel 20 como mucho; calidad hasta 11 + 1 por cada punto de nivel por debajo de 20, y nunca más de 22.',
      'Summa de una Habilidad: 3 × nivel + calidad. Nivel 8 como mucho; calidad hasta 11 + 3 por cada punto de nivel por debajo de 8, y nunca más de 22.',
      'Tractatus: su calidad (11 como mucho).',
      'Textos de laboratorio: 1 punto por cada 5 niveles.',
      'Fuente de vis: 5 puntos por cada peón al año. Reserva de vis: 1 punto por cada 5 peones.',
      'Objetos encantados: 2 puntos por cada 5 niveles de efectos.',
      'Profesor: Comunicación + Enseñanza + su mejor Habilidad. Otros especialistas: su mejor Habilidad.',
      'Dinero: 1 punto por cada 10 libras de plata.'].map(t => h('li', { text: t })))])];
  drawTot();
  let auto = null;
  if (re) re.antes();
  const close = openModal('Puntos de construcción', body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  const caja = ultimaCaja(), suelta = trasCerrar(caja, op);
  if (re) restaura(caja, re.como);
  // saved as it changes, unless it goes against the rules
  const valida = () => {
    const nuevos = erroresNuevos(f0, f);
    errBox.replaceChildren(...(nuevos.length ? [h('p', { class: 'note warn', text: 'No se puede guardar así: va contra las reglas.' }), h('ul', { class: 'cov-av' }, nuevos.map(t => h('li', { text: t })))] : []));
    return nuevos.length ? [errBox, 'va contra las reglas'] : null;
  };
  auto = autoGuardado({ caja: caja, foto: () => JSON.stringify([f.pc, f.poder, f.presupuesto]), guardar: () => guardaEn(cid, f), valida: valida, rutas: rutasFicha(cid),
    recargar: como => { suelta(); openPC({ antes: () => close(), como: como }, Object.assign({}, op, { cid: cid })); }, cierra: () => close() });
}

/* ---------- «Ventajas y Trabas»: the book's list, with a search and filters, the balance on top and the chosen ones */
const VT_ST = { q: '', tipo: '', cat: '', valor: '', solo: false };
const TV = [['Ventaja|Mayor', 'Ventaja Mayor (3)'], ['Ventaja|Menor', 'Ventaja Menor (1)'], ['Traba|Mayor', 'Traba Mayor (3)'], ['Traba|Menor', 'Traba Menor (1)'], ['Gratuita|Gratuita', 'Elección Gratuita']];
async function openVT(tipo, re, op) {
  if (!puede(cidDe(op) ? 'alianzas' : 'ficha')) return;
  if (tipo) Object.assign(VT_ST, { q: '', tipo: tipo, cat: '', valor: '', solo: false });   // from a column's button: only that kind
  const cid = cidDe(op);
  try { await cargar(); } catch (e) { toast('No se han podido cargar las Ventajas y Trabas del libro: prueba otra vez.'); return; }
  const f = fichaDe(cid), f0 = fichaDe(cid), vt = f.vt.map(p => Object.assign({}, p)), st = VT_ST;
  const errBox = h('div', { class: 'cov-rev-box', role: 'alert' });
  const ORD_T = { Ventaja: 0, Traba: 1, Gratuita: 2 };
  const LIST = DAT.vt.slice().sort((a, b) => ORD_T[a.tipo] - ORD_T[b.tipo] || DAT.cats.indexOf(a.cat) - DAT.cats.indexOf(b.cat) || a.n.localeCompare(b.n, 'es'));
  const balBox = h('div', { class: 'cov-bal-box' });
  const sum = h('span', { class: 'vdt-sum', 'aria-live': 'polite' });
  // the Unknown Hook: the one marked, or, assigned to a player who has not chosen it yet, its placeholder
  function syncOculta() {
    const real = descReal(vt);
    for (let i = vt.length - 1; i >= 0; i--) if (esOculta(vt[i]) && (real || !f._descPara || vt.slice(0, i).some(esOculta))) vt.splice(i, 1);
    if (!real && f._descPara && !vt.some(esOculta)) vt.push(OCULTA());
    drawDesc();
  }
  function drawBal() {
    syncOculta();
    balBox.replaceChildren(balanceEl(vt));
    const av = avisos(vt);
    if (av.length) balBox.appendChild(h('ul', { class: 'cov-av' }, av.map(t => h('li', { text: t }))));
    sum.textContent = plural(vt.length, 'elegida', 'elegidas');
  }
  const ul = h('ul', { class: 'vdt-list cov-list' });
  const count = h('p', { class: 'vdt-count', 'aria-live': 'polite' });
  const picksOf = e => vt.filter(p => p.id === e.id);
  // the rows of one entry on the sheet: a note, its value if it is not the book's, Unknown, and «Quitar»
  function pickRow(p, e, redraw) {
    const val = sel(TV, tipoDe(p) + '|' + valorDe(p), v => {
      const [t, x] = v.split('|');
      if (t === e.tipo && x === e.valor) { delete p.tipo; delete p.valor; } else { p.tipo = t; p.valor = x; }
      if (tipoDe(p) !== 'Traba') delete p.desc;
      redraw(); drawBal();
    }, { 'aria-label': 'Valor de ' + e.n + ' en esta alianza' });
    const desc = tipoDe(p) === 'Traba' && valorDe(p) === 'Menor' && e.desc && S.owner === true ? h('label', { class: 'chk cov-desc' }, [
      h('input', { type: 'checkbox', checked: p.desc ? true : null, onchange: ev => { if (ev.target.checked) p.desc = true; else delete p.desc; drawBal(); } }), h('span', { text: 'Desconocida' })]) : null;
    return h('div', { class: 'cov-pick' }, [inp(p.nota || '', v => { p.nota = v; }, { placeholder: 'Nota: cuál, quién, dónde…', 'aria-label': 'Nota de ' + e.n }), val, desc,
      h('button', { type: 'button', class: 'lnk', onclick: () => { vt.splice(vt.indexOf(p), 1); redraw(); drawBal(); } }, 'Quitar')]);
  }
  // «Leer el texto completo»: the book's text under the summary, and folded again; it stays open while the card is redrawn
  const abiertos = new Set();
  function leer(e) {
    if (!e.t || !e.t.length) return null;
    const box = h('div', { class: 'cov-tx' }, e.t.map(x => h('p', { text: x })));
    const b = h('button', { type: 'button', class: 'lnk cov-leer', 'aria-expanded': 'false' });
    const pon = () => { const on = abiertos.has(e.id); box.hidden = !on; b.textContent = on ? 'Ocultar el texto completo' : 'Leer el texto completo'; b.setAttribute('aria-expanded', String(on)); };
    b.addEventListener('click', () => { if (abiertos.has(e.id)) abiertos.delete(e.id); else abiertos.add(e.id); pon(); });
    pon();
    return h('div', { class: 'cov-leer-b' }, [b, box]);
  }
  function card(e) {
    const li = h('li', { class: 'vdt-it' + (e.tipo === 'Traba' ? ' tr' : '') });
    function redraw() {
      const L = picksOf(e), on = L.length > 0;
      li.classList.toggle('on', on);
      const cb = h('input', { type: 'checkbox', class: 'vdt-cb', checked: on ? true : null, 'aria-label': (on ? 'Quitar ' : 'Elegir ') + e.n });
      cb.addEventListener('change', () => {
        if (cb.checked) vt.push({ id: e.id }); else for (let i = vt.length - 1; i >= 0; i--) if (vt[i].id === e.id) vt.splice(i, 1);
        redraw(); drawBal();
      });
      const meta = [h('span', { class: 'k', text: e.tipo === 'Gratuita' ? 'Elección Gratuita' : e.tipo + ' · ' + e.valor }), h('span', { text: e.cat }),
        e.req ? h('span', { text: 'Requiere ' + e.req }) : null, e.desc ? h('span', { text: 'Puede ser Desconocida' }) : null,
        e.max > 0 ? h('span', { text: 'Hasta ' + e.max + ' veces' }) : e.max === 0 ? h('span', { text: 'Varias veces' }) : null];
      const otra = on && !(e.max > 0 && L.length >= e.max) ? h('button', { type: 'button', class: 'lnk cov-otra', onclick: () => { vt.push({ id: e.id }); redraw(); drawBal(); } }, 'Otra vez') : null;
      li.replaceChildren(cb, h('div', { class: 'vdt-b' }, [
        h('div', { class: 'vdt-h' }, [imgVt(e.n, e.cat, e.tipo), h('b', { text: e.n }), L.length > 1 ? h('i', { text: '× ' + L.length }) : null]),
        h('div', { class: 'vdt-m' }, meta),
        h('p', { class: 'vdt-d', text: e.r }),
        leer(e),
        e.nota ? h('p', { class: 'vdt-lock', text: e.nota }) : null,
        h('p', { class: 'cov-src' }, libro(e.p)),
        ...L.map(p => pickRow(p, e, redraw)), otra]));
    }
    redraw();
    return li;
  }
  function draw() {
    const terms = norm(st.q).split(/\s+/).filter(t => t.length > 1);
    const hits = LIST.filter(e => (!st.tipo || e.tipo === st.tipo) && (!st.cat || e.cat === st.cat) && (!st.valor || e.valor === st.valor)
      && (!st.solo || vt.some(p => p.id === e.id)) && terms.every(t => (e._k || (e._k = norm(e.n + ' ' + e.r + ' ' + e.cat + ' ' + (e.t || []).join(' ')))).includes(t)));
    const first = terms[0] || '';
    if (first) hits.sort((a, b) => norm(b.n).includes(first) - norm(a.n).includes(first));
    ul.replaceChildren(...hits.map(card));
    // «Monstruo del Foso: ver Aliado Local»
    const ver = terms.length ? DAT.ver.filter(x => terms.every(t => norm(x.n).includes(t))) : [];
    count.textContent = (hits.length ? plural(hits.length, 'resultado', 'resultados') : 'Nada coincide con la búsqueda') + (ver.length ? ' · ' + ver.map(x => '«' + x.n + '»: en el libro, ver ' + x.ver).join(' · ') : '') + '.';
    clear.hidden = !(st.q || st.tipo || st.cat || st.valor || st.solo);
  }
  const q = h('input', { type: 'search', value: st.q, placeholder: 'Buscar por nombre o en el texto…', autocomplete: 'off', 'aria-label': 'Buscar Ventaja o Traba' });
  let tm = null;
  q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { st.q = q.value; draw(); }, 120); });
  const fTipo = sel([['', 'Ventajas, Trabas y Gratuitas'], ['Ventaja', 'Solo Ventajas'], ['Traba', 'Solo Trabas'], ['Gratuita', 'Solo Elecciones Gratuitas']], st.tipo, v => { st.tipo = v; draw(); }, { 'aria-label': 'Ventajas o Trabas' });
  const fCat = sel([['', 'Todas las categorías']].concat(DAT.cats.map(c => [c, c])), st.cat, v => { st.cat = v; draw(); }, { 'aria-label': 'Categoría' });
  const fValor = sel([['', 'Cualquier valor'], ['Mayor', 'Mayor (3)'], ['Menor', 'Menor (1)']], st.valor, v => { st.valor = v; draw(); }, { 'aria-label': 'Valor' });
  const fSolo = h('input', { type: 'checkbox', id: 'cov-solo', checked: st.solo ? true : null });
  fSolo.addEventListener('change', () => { st.solo = fSolo.checked; draw(); });
  const clear = h('button', { type: 'button', class: 'lnk', onclick: () => {
    Object.assign(st, { q: '', tipo: '', cat: '', valor: '', solo: false });
    q.value = ''; fTipo.value = ''; fCat.value = ''; fValor.value = ''; fSolo.checked = false;
    draw(); q.focus();
  } }, 'Quitar filtros');
  const fbar = h('div', { class: 'vdt-f' }, [balBox, q, fTipo, fCat, fValor, h('label', { class: 'chk', for: 'cov-solo' }, [fSolo, h('span', { text: 'Solo las elegidas' })]), clear,
    h('div', { class: 'vdt-cnt' }, [count])]);

  // the book's example covenants: one replaces what is chosen
  const sit = { i: '' };
  const sitTxt = h('p', { class: 'fh' });
  const sitSel = sel([['', 'Elige una situación']].concat(DAT.situaciones.map((s, i) => [String(i), s.n])), '', v => { sit.i = v; drawSit(); }, { 'aria-label': 'Situación del libro' });
  function drawSit() {
    const s = DAT.situaciones[Number(sit.i)];
    if (sit.i === '' || !s) { sitTxt.textContent = 'Conjuntos de Ventajas y Trabas del libro para empezar rápido; luego se ajustan a la saga.'; usar.hidden = true; return; }
    const tmp = s.vt.flatMap(x => Array.from({ length: x.x || 1 }, () => x)), b = balance(tmp);
    sitTxt.textContent = s.d + ' Trabas ' + b.t + ', Ventajas ' + b.v + (b.t === b.v ? '.' : ' (así viene en el libro).');
    sitTxt.appendChild(document.createTextNode(' '));
    sitTxt.appendChild(libro(s.p));
    usar.hidden = false;
  }
  const usar = confirmButton('Usar esta situación', 'Pulsa otra vez: sustituye las elegidas', () => {
    const s = DAT.situaciones[Number(sit.i)];
    if (!s) return;
    vt.splice(0, vt.length);
    s.vt.forEach(x => { for (let i = 0; i < (x.x || 1); i++) vt.push(Object.assign({ id: x.id }, x.nota ? { nota: x.nota } : {}, x.tipo ? { tipo: x.tipo, valor: x.valor } : {})); });
    drawBal(); drawOwn(); draw();
    toast('Situación «' + s.n + '»: ' + plural(vt.length, 'elección', 'elecciones') + '. «Deshacer» vuelve a las de antes.');
  });
  usar.classList.remove('danger');
  usar.classList.add('ghost');
  const sitBox = h('details', { class: 'vdr cov-sit' }, [h('summary', { text: 'Partir de una situación del libro' }), h('div', { class: 'cov-sit-b' }, [sitSel, usar]), sitTxt]);
  drawSit();
  const rules = h('details', { class: 'vdr' }, [h('summary', { text: 'Reglas de las Ventajas y Trabas' }), h('ul', null, REGLAS.map(t => h('li', { text: t })))]);

  // the Unknown Hook: to which player it goes (they choose it, or the master marks one above)
  const descBox = h('section', { class: 'cov-own', 'aria-label': 'Traba Desconocida' });
  let jugadores = null;
  const W = window.EM_WEB;
  if (W && W.api) W.api('miembros').then(r => { jugadores = (r.miembros || []).filter(m => m.rol !== 'master'); drawDesc(); }, () => { jugadores = []; drawDesc(); });
  function drawDesc() {
    const real = descReal(vt), para = f._descPara || '';
    const L = (jugadores || []).map(m => [m.usuario, (m.nombre || m.usuario) + ' (' + m.usuario + ')']);
    if (para && !L.some(x => x[0] === para)) L.unshift([para, para]);
    const quien = sel([['', jugadores ? 'Nadie' : 'Cargando los jugadores…']].concat(L), para, v => { f._descPara = v; drawBal(); }, { 'aria-label': 'Jugador que lleva la Traba Desconocida' });
    const s = secreto();
    const estado = real ? 'Es ' + nombreDe(real) + (para ? '; la conocéis tú y ' + para + '.' : ': solo la conoces tú. Asígnala a un jugador para que la use cuando le toque narrar.')
      : para ? (s && s.vt && s.para === para ? 'La ha elegido ' + para + ': ' + nombreDe(s.vt) + '.' : 'La elegirá ' + para + ' (en la ficha, «Tu Traba Desconocida»). Hasta entonces cuenta como una Traba Desconocida, Mayor para compensar.')
        : 'No hay Traba Desconocida. Asígnala a un jugador para que la elija, o marca «Desconocida» en una Traba Menor de las que pueden serlo.';
    descBox.replaceChildren(h('h3', { text: 'Traba Desconocida' }), h('p', { class: 'fh', text: TXT_DESC }), field('La lleva', quien), h('p', { class: 'fh', text: estado }),
      h('p', { class: 'fh', text: 'Los demás jugadores solo ven «Traba Desconocida»: el servidor no les manda cuál es.' }));
  }

  // the saga's own, not in the book: a name and a value
  const ownBox = h('section', { class: 'cov-own', 'aria-label': 'Propias de la saga' });
  function drawOwn() {
    const L = vt.filter(p => !p.id && !esOculta(p));
    const nIn = h('input', { type: 'text', placeholder: 'Nombre', 'aria-label': 'Nombre de la Ventaja o Traba propia', maxlength: '80' });
    const dIn = h('textarea', { rows: 2, placeholder: 'Descripción: qué es y qué efecto tiene', 'aria-label': 'Descripción de la Ventaja o Traba propia', maxlength: '2000' });
    let tv = 'Ventaja|Menor';
    const tvSel = sel(TV, tv, v => { tv = v; }, { 'aria-label': 'Valor de la propia' });
    const add = h('button', { type: 'button', class: 'btn ghost', onclick: () => {
      const n = nIn.value.trim();
      if (!n) { nIn.focus(); return; }
      const [t, x] = tv.split('|');
      vt.push(Object.assign({ n: n, tipo: t, valor: x }, dIn.value.trim() ? { d: dIn.value.trim() } : {}));
      drawOwn(); drawBal();
    } }, 'Añadir');
    ownBox.replaceChildren(h('h3', { text: 'Propias de la saga' }), h('p', { class: 'fh', text: 'Las que no están en el libro: un nombre, su valor y una descripción para que se sepa qué hacen.' }),
      ...L.map(p => h('div', { class: 'cov-own-i' }, [h('div', { class: 'cov-pick' }, [inp(p.n || '', v => { p.n = v; }, { 'aria-label': 'Nombre' }),
        sel(TV, tipoDe(p) + '|' + valorDe(p), v => { const [t, x] = v.split('|'); p.tipo = t; p.valor = x; if (t !== 'Traba') delete p.desc; drawBal(); }, { 'aria-label': 'Valor' }),
        inp(p.nota || '', v => { p.nota = v; }, { placeholder: 'Nota', 'aria-label': 'Nota' }),
        h('button', { type: 'button', class: 'lnk', onclick: () => { vt.splice(vt.indexOf(p), 1); drawOwn(); drawBal(); } }, 'Quitar')]),
        h('textarea', { rows: 2, class: 'cov-own-d', placeholder: 'Descripción: qué es y qué efecto tiene', 'aria-label': 'Descripción de ' + (p.n || 'la propia'), oninput: ev => { p.d = ev.target.value; } }, p.d || '')])),
      h('div', { class: 'cov-pick' }, [nIn, tvSel]), dIn, h('div', { class: 'actions' }, [add]));
  }
  drawOwn();

  let auto = null;
  const cancel = h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar');
  if (re) re.antes();
  const close = openModal('Ventajas y Trabas de ' + (cid ? (S.al[cid] || {}).n || 'la alianza' : sagaCov().n), [fbar, errBox, h('p', { class: 'fh vdt-help', text: 'Marca la casilla para elegirla y desmárcala para quitarla. Debajo de cada elegida se le pone una nota (a quién, cuál…) o se cambia su valor si la saga la usa de otra forma. Cada una tiene su resumen y, con «Leer el texto completo», el texto del libro.' }),
    rules, puntoPartida(), sitBox, ul, cid ? null : descBox, ownBox, licencia()].filter(Boolean), [sum, cancel], () => (auto ? auto.alCerrar() : ''));
  const box = document.body.lastElementChild;
  if (box && box.classList.contains('modal')) box.classList.add('vd-tab');
  drawBal();
  draw();
  const caja = ultimaCaja(), suelta = trasCerrar(caja, op);
  if (re) restaura(caja, re.como);
  // saved as it changes, unless it goes against the book's rules
  const valida = () => {
    f.vt = vt;
    const nuevos = erroresNuevos(f0, f);
    errBox.replaceChildren(...(nuevos.length ? [h('p', { class: 'note warn', text: 'No se puede guardar así: va contra las reglas del libro.' }), h('ul', { class: 'cov-av' }, nuevos.map(t => h('li', { text: t })))] : []));
    return nuevos.length ? [errBox, 'va contra las reglas del libro'] : null;
  };
  auto = autoGuardado({ caja: caja, foto: () => JSON.stringify([vt, f._descPara || '']), guardar: () => { f.vt = vt; return guardaEn(cid, f); }, valida: valida, rutas: rutasFicha(cid),
    recargar: como => { suelta(); openVT(null, { antes: () => close(), como: como }, Object.assign({}, op, { cid: cid })); }, cierra: () => close() });
}

/* ---------- «Editar el calendario»: the season of the Aegis, the council's meetings and the master's own events (the ageing rolls and
   the vis sources come by themselves) */
function openCalendario(re, op) {
  if (!puede(cidDe(op) ? 'alianzas' : 'ficha')) return;
  const cid = cidDe(op), f = fichaDe(cid), c = f.cal;
  const EST = SEASONS.map((n, i) => [String(i + 1), n]);
  const otros = c.otros.map(x => [x.n, String(x.est)]);
  const conc = h('div', { class: 'fld-row' }, SEASONS.map((n, i) => h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: c.concilio.includes(i + 1) ? true : null,
    onchange: ev => { c.concilio = c.concilio.filter(x => x !== i + 1).concat(ev.target.checked ? [i + 1] : []); } }), h('span', { text: n })])));
  const body = [h('p', { class: 'fh', text: TXT_CALENDARIO }),
    field('Lanzamiento anual del Aegis de la Alianza', sel([['', '— Sin apuntar —']].concat(EST), c.aegis ? String(c.aegis) : '', v => { c.aegis = v ? Number(v) : ''; })),
    h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Reuniones del concilio' }), conc]),
    h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Otros sucesos del año' }), filas(otros, [['Suceso', 'Feria de San Juan, visita del Boina Roja…'], ['Estación (1 primavera … 4 invierno)', '1', 'fa-n', { type: 'number', min: '1', max: '4' }]], 'Añadir un suceso')]),
    h('p', { class: 'fh', text: 'Las tiradas de Envejecimiento (en invierno) y la recolección de las fuentes de vis (con la estación que tienen en Finanzas) salen solas.' })];
  let auto = null;
  if (re) re.antes();
  const close = openModal('Calendario de la alianza', body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  const caja = ultimaCaja(), suelta = trasCerrar(caja, op);
  if (re) restaura(caja, re.como);
  const otrosDe = () => otros.filter(r => String(r[0] || '').trim()).map(r => ({ n: String(r[0]).trim(), est: Math.min(4, Math.max(1, parseInt(r[1], 10) || 1)) }));
  auto = autoGuardado({ caja: caja, foto: () => JSON.stringify([c.aegis, c.concilio, otrosDe()]), guardar: () => { c.otros = otrosDe(); return guardaEn(cid, f); }, rutas: rutasFicha(cid),
    recargar: como => { suelta(); openCalendario({ antes: () => close(), como: como }, Object.assign({}, op, { cid: cid })); }, cierra: () => close() });
}

/* ---------- «Cambio en juego» («Alianzas», p. 7): what happens in play gives or takes Boons and Hooks; a Boon gained brings a Hook
   with it, and a Boon lost becomes a Hook while the characters try to get it back */
async function openCambio(op) {
  if (!puede(cidDe(op) ? 'alianzas' : 'ficha')) return;
  const cid = cidDe(op);
  try { await cargar(); } catch (e) { toast('No se han podido cargar las Ventajas y Trabas del libro: prueba otra vez.'); return; }
  const f = fichaDe(cid), [ca, ce] = curSeason();
  const d = { a: ca, e: ce, q: 'gv', id: '', trabaId: '', quita: '', nota: '', comoTraba: true };
  const libroDe = tipo => DAT.vt.filter(e => e.tipo === tipo).sort((a, b) => a.n.localeCompare(b.n, 'es')).map(e => [e.id, e.n + ' (' + e.valor + ')']);
  const opts = { Ventaja: libroDe('Ventaja'), Traba: libroDe('Traba') };
  const box = h('div');
  const msg = h('p', { class: 'fh', 'aria-live': 'polite' });
  function draw() {
    const gana = d.q[0] === 'g', tipo = d.q[1] === 'v' ? 'Ventaja' : 'Traba';
    const kids = [];
    if (gana) {
      kids.push(field(tipo === 'Ventaja' ? 'Ventaja que gana' : 'Traba que gana', sel([['', '— Elige una —']].concat(opts[tipo]), d.id, v => { d.id = v; })));
      if (tipo === 'Ventaja') kids.push(field('Traba que gana a cambio', sel([['', '— Elige una —']].concat(opts.Traba), d.trabaId, v => { d.trabaId = v; }), 'Si se gana una Ventaja, la alianza tiene que ganar una Traba como respuesta a su cambio de fortuna.'));
    } else {
      const L = f.vt.map((p, i) => [p, i]).filter(([p]) => tipoDe(p) === tipo && !esOculta(p) && !p.desc).map(([p, i]) => [String(i), nombreDe(p) + ' (' + valorDe(p) + ')' + (p.nota ? ' · ' + p.nota : '')]);
      kids.push(field(tipo === 'Ventaja' ? 'Ventaja que pierde' : 'Traba que pierde', sel([['', L.length ? '— Elige una —' : 'La alianza no tiene ninguna']].concat(L), d.quita, v => { d.quita = v; })));
      if (tipo === 'Ventaja') kids.push(h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d.comoTraba ? true : null, onchange: ev => { d.comoTraba = ev.target.checked; } }),
        h('span', { text: 'Apuntarla como Traba mientras no la recuperan (los personajes deberían tener oportunidades en sus relatos para volver a conseguirla)' })]));
    }
    box.replaceChildren(...kids);
  }
  const body = [h('p', { class: 'fh', text: TXT_EN_JUEGO }), h('p', { class: 'cov-src' }, libro(8)),
    h('div', { class: 'fld-row tri' }, [field('Año', inp(d.a, v => { d.a = v; }, { type: 'number', inputmode: 'numeric' })), field('Estación', sel(SEASONS.map((n, i) => [String(i + 1), n]), String(d.e), v => { d.e = Number(v); })),
      field('Qué pasa', sel([['gv', 'Gana una Ventaja'], ['gt', 'Gana una Traba'], ['pv', 'Pierde una Ventaja'], ['pt', 'Pierde una Traba']], d.q, v => { d.q = v; d.id = ''; d.trabaId = ''; d.quita = ''; draw(); }))]),
    box, field('Nota', inp(d.nota, v => { d.nota = v; }, { placeholder: 'Qué ha pasado: el relato, quién…', maxlength: '300' })), msg];
  draw();
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  const close = openModal('Cambio en juego', body, [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  const caja = ultimaCaja();
  trasCerrar(caja, op);
  save.addEventListener('click', async () => {
    const a = parseInt(d.a, 10), tipo = d.q[1] === 'v' ? 'Ventaja' : 'Traba', nota = String(d.nota || '').trim();
    if (!(a > 0)) { msg.textContent = 'Indica el año.'; return; }
    // (on copies: the sheet only changes once it is saved, so trying again does not add it twice)
    const vt = f.vt.slice(), vh = f.vtHist.slice();
    const hist = (p, q) => vh.push(Object.assign({ a: a, e: d.e, q: q, n: nombreDe(p), tipo: tipoDe(p), valor: valorDe(p) }, nota ? { nota: nota } : {}));
    if (d.q[0] === 'g') {
      if (!d.id || (tipo === 'Ventaja' && !d.trabaId)) { msg.textContent = tipo === 'Ventaja' ? 'Elige la Ventaja y la Traba que gana a cambio.' : 'Elige la Traba.'; return; }
      [d.id].concat(tipo === 'Ventaja' ? [d.trabaId] : []).forEach(id => { const p = Object.assign({ id: id }, nota ? { nota: nota } : {}); vt.push(p); hist(p, 'gana'); });
    } else {
      const p = f.vt[Number(d.quita)];
      if (d.quita === '' || !p) { msg.textContent = 'Elige cuál pierde.'; return; }
      vt.splice(Number(d.quita), 1); hist(p, 'pierde');
      if (tipo === 'Ventaja' && d.comoTraba) {
        const t = { n: 'Perdida: ' + nombreDe(p), tipo: 'Traba', valor: valorDe(p), d: 'La alianza perdió ' + nombreDe(p) + ' (' + sname(a, d.e) + '). Los personajes deberían tener las suficientes oportunidades en sus relatos para volver a conseguirla.' };
        vt.push(t); hist(t, 'gana');
      }
    }
    const g = Object.assign({}, f, { vt: vt, vtHist: vh, enJuego: f.enJuego || a });
    save.disabled = true;
    const ok = await guarda(g, null, 'Cambio en juego guardado', cid);
    save.disabled = false;
    if (ok) { Object.assign(f, { vt: vt, vtHist: vh, enJuego: g.enJuego }); close(); }
  });
}

/* ---------- «Tu Traba Desconocida»: the player it is assigned to chooses it among the Minor Hooks that can be Unknown */
async function openMiDesc(re) {
  const s = secreto();
  if (!s || s.para !== yo()) { if (re) re.antes(); return; }
  try { await cargar(); } catch (e) { toast('No se han podido cargar las Trabas del libro: prueba otra vez.'); return; }
  const d = { id: (s.vt && s.vt.id) || '', nota: (s.vt && s.vt.nota) || '' };
  const L = DAT.vt.filter(e => e.tipo === 'Traba' && e.valor === 'Menor' && e.desc).sort((a, b) => a.n.localeCompare(b.n, 'es'));
  const ul = h('ul', { class: 'vdt-list cov-list' }, L.map(e => h('li', { class: 'vdt-it tr' }, [
    h('input', { type: 'radio', name: 'mi-desc', class: 'vdt-cb', checked: d.id === e.id ? true : null, 'aria-label': 'Elegir ' + e.n, onchange: () => { d.id = e.id; } }),
    h('div', { class: 'vdt-b' }, [h('div', { class: 'vdt-h' }, [h('b', { text: e.n })]), h('div', { class: 'vdt-m' }, [h('span', { text: e.cat })]), h('p', { class: 'vdt-d', text: e.r }), textoCompleto(e), h('p', { class: 'cov-src' }, libro(e.p))])])));
  const body = [h('p', { class: 'fh', text: TXT_DESC }), h('p', { class: 'fh', text: 'Solo la veréis tú y el máster: los demás ven «Traba Desconocida».' }),
    field('Nota', inp(d.nota, v => { d.nota = v; }, { placeholder: 'Cuál, quién, dónde…', maxlength: '200' })), ul, licencia()].filter(Boolean);
  let auto = null;
  if (re) re.antes();
  const close = openModal('Tu Traba Desconocida', body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  const caja = ultimaCaja();
  if (re) restaura(caja, re.como);
  const out = () => ({ para: yo(), vt: Object.assign({ id: d.id }, String(d.nota).trim() ? { nota: String(d.nota).trim() } : {}) });
  auto = autoGuardado({ caja: caja, foto: () => JSON.stringify(out()), valida: () => (d.id ? null : [ul, 'Elige una Traba de la lista.']),
    // (over the secret as it is now: its rows and points paid by the Hook's fund, that only the master writes, stay)
    guardar: async () => {
      const cur = secreto();
      // (no longer theirs to choose: not written again)
      if (!cur || cur.para !== yo()) { auto.apaga(); close(); toast('Otra persona lo ha cambiado.'); return false; }
      const o = Object.assign({}, cur, out()), ok = await dbWrite(() => S.db.doc('secretos/' + SEC).set(stamp(o)), null);
      if (ok) localPut('sec', SEC, o);
      return !!ok;
    },


    rutas: ['secretos/' + SEC], recargar: como => openMiDesc({ antes: () => close(), como: como }), cierra: () => close() });
}

/* ---------- a ready-made covenant: one of the book's example situations (its Boons and Hooks) or, if the master switched
   them on, one of the blogs' (homebrew), the core book's resources for a weak, medium or powerful covenant (its Build
   Points) and the season; then the other sheets are generated as with «Generar desde la creación» (inhabitants, aura,
   finances, treasury) */
const autoresHb = s => new Intl.ListFormat('es').format([...new Set((s.fuentes || []).map(x => x.a))]);
async function aplicaPregen(o) {
  // (the covenant it is for, taken now: o.cid, else the one the page shows)
  const cid = o.cid !== undefined ? o.cid || null : ctxId(), AJ = !!cid;
  await cargar();
  if (String(o.sit || '').startsWith('hb:')) await cargarHb();
  const f = fichaDe(cid), sit = situacion(o.sit), paq = PAQUETES[o.nivel] || null;
  // one without Boons or Hooks (some blog covenants) leaves the sheet's as they are
  if (sit && sit.vt.length) {
    f.vt = [];
    sit.vt.forEach(x => { for (let i = 0; i < (x.x || 1); i++) f.vt.push(Object.assign({ id: x.id }, x.nota ? { nota: x.nota } : {}, x.tipo ? { tipo: x.tipo, valor: x.valor } : {})); });
  }
  if (sit && !String(f.notas || '').trim()) f.notas = (sit.hb ? 'Alianza homebrew: ' + sit.n + ' (' + sit.serie + ', de ' + autoresHb(sit) + '). '
    : sit.lib ? 'De «' + sit.libro + '»' + (sit.p ? ', pág. ' + sit.p : '') + ': ' : 'Situación del libro: ' + sit.n + '. ') + sit.d;
  if (sit && (sit.hb || sit.lib)) {
    if (!String(f.lugar || '').trim() && sit.lugar) f.lugar = sit.lugar;
    if (!f.fundada && sit.fundada) f.fundada = sit.fundada;
  }
  if (paq && !AJ) { f.pc = paq.pc.map(r => r.slice()); f.poder = paq.poder; f.presupuesto = f.pc.reduce((s, r) => s + (numv(r[2]) || 0), 0); }
  else if (paq) f.poder = paq.poder;   // another covenant's resources are made apart (alianzarecursos.js), with its library
  if (o.estacion) f.estacion = o.estacion;
  // the Aegis of the Covenant: its level (the one asked, the sheet's or the template's) and its lab text in the library, made now (the
  // template's lab texts give up the same levels, so the Build Points stay the same)
  let aegisTxt = '';
  const nAeg = Math.round(numv(o.aegis)) > 0 ? Math.round(numv(o.aegis)) : nivelAegis(f) || (paq ? AEGIS_NIVEL[o.nivel] || 0 : 0);
  if (nAeg > 0 && !AJ) {
    f.aegis = 'Nivel ' + nAeg;
    if (!textoDelAegis(f)) {
      const fila = await creaTextoAegis(nAeg);
      if (!fila) { toast('No se ha podido crear el texto del Aegis: la alianza no se ha creado.'); return false; }
      const i = f.pc.findIndex(r => r[0] === 'Textos de laboratorio' && /(\d+) niveles de hechizos/.test(String(r[1] || '')));
      if (paq && i >= 0) {
        const r = f.pc[i], resto = Number(/(\d+) niveles de hechizos/.exec(r[1])[1]) - nAeg;
        if (resto > 0) { r[1] = String(r[1]).replace(/\d+ niveles de hechizos/, resto + ' niveles de hechizos'); r[2] = String(Math.max(0, numv(r[2]) - Math.ceil(nAeg / 5))); } else f.pc.splice(i, 1);
      }
      f.pc.push(fila);
      aegisTxt = 'el Aegis de nivel ' + nAeg;
    }
  }
  // the books and spells of the resources: rows for the master to link by hand (crear) or made now at random (alianzaazar.js)
  let azarTxt = '';
  if (paq && o.libros === 'azar' && !AJ) {
    const r = await (await import('./alianzaazar.js')).librosAlAzar(f);
    if (!r) { toast('No se han podido crear los libros y los textos al azar: la alianza no se ha creado.'); return false; }
    azarTxt = r.libros + ' libros, ' + r.textos + ' textos de laboratorio, ' + r.objetos + ' objetos encantados y ' + r.vis + ' filas de vis al azar';
  }
  const vtE = f.vt.map(vtDe);
  const que = { hab: true, aura: true, fin: true, tes: true };
  if (sit && sit.lib && o.aura !== '' && o.aura != null && !isNaN(Number(o.aura))) que.base = Number(o.aura);   // (the book's aura)
  const hecho = enCtx(cid, () => generar(f, vtE, que).concat(basico(f)));   // (and the core book's start that is missing)
  const extra = que._aura != null && que._aura !== enCtx(cid, () => sagaAura()) ? { aura: que._aura } : null;
  return guarda(f, extra, 'Alianza pregenerada' + (sit ? ': ' + sit.n : '') + (paq ? ', recursos ' + paq.n.toLowerCase() : '') + (hecho.concat(azarTxt ? [azarTxt] : [], aegisTxt ? [aegisTxt] : []).length ? ' (' + hecho.concat(azarTxt ? [azarTxt] : [], aegisTxt ? [aegisTxt] : []).join(', ') + ')' : ''), cid);
}
/* the chosen Boons and Hooks as the sheet shows them: the balance, the warnings and the columns (each one opens its summary and the
   book's text); also the covenant editor's tab «Recursos» */
/* opts.anade(tipo): the editor's version: the three columns always, each with its own button at the end to choose more of that kind */
function vtVista(f, opts) {
  // (a player who only sees one kind of another covenant: nothing that hints at the other, opts.solo)
  const solo = opts && opts.solo;
  const out = solo ? [] : [balanceEl(f.vt)];
  const av = solo ? [] : avisos(f.vt);
  if (av.length) out.push(h('ul', { class: 'cov-av' }, av.map(t => h('li', { text: t }))));
  const cols = h('div', { class: 'cov-cols' });
  const anade = opts && opts.anade;
  const quita = opts && opts.quita;   // (a button on each one that takes it away: quita(p))
  [['Traba', 'Trabas', 'Añadir Traba…'], ['Ventaja', 'Ventajas', 'Añadir Ventaja…'], ['Gratuita', 'Elecciones gratuitas', 'Añadir elección gratuita…']].forEach(([x, t, bt]) => {
    const L = f.vt.filter(p => tipoDe(p) === x);
    if (!L.length && !anade) return;
    const pts = L.reduce((s, p) => s + ptsDe(p), 0);
    cols.appendChild(h('div', { class: 'cov-g' }, [h('h3', null, [document.createTextNode(t), x !== 'Gratuita' ? h('small', { text: plural(pts, 'punto', 'puntos') }) : null]),
      h('ul', { class: 'cov-l' }, L.map(p => quita ? h('li', { class: 'cov-li-q' }, [itemVista(p), h('button', { type: 'button', class: 'x-quita', title: 'Quitar ' + nombreDe(p), 'aria-label': 'Quitar ' + nombreDe(p), onclick: () => quita(p) }, '×')]) : h('li', null, itemVista(p))).concat(anade ? [h('li', null, h('button', { type: 'button', class: 'cov-i cov-add' + (x === 'Traba' ? ' tr' : ''), 'aria-label': bt.replace('…', ''), title: bt.replace('…', '') + ': abre la lista de Ventajas y Trabas con «' + t + '» ya elegido', onclick: () => anade(x), text: '+' }))] : []))]));
  });
  out.push(cols);
  return out;
}
/* a saga just made (js/cuenta.js, «Saga nueva») asks the master for the covenant's template and resources: the creator opens, once, on the sheet */
function pregenPendiente() {
  let o = null;
  try { o = JSON.parse(sessionStorage.getItem(PREGEN_KEY) || 'null'); } catch (e) { o = null; }
  const W = window.EM_WEB;
  if (!o || !W || !W.saga || o.saga !== W.saga.id || S.owner !== true || !S.seen.estado || !S.db) return;
  try { sessionStorage.removeItem(PREGEN_KEY); } catch (e) { /* nothing to remove */ }
  if (guardada()) return;
  import('./creadoralianza.js').then(m => m.abrirCreador({ id: 'propia' }));
}

/* the year's accounts of the covenant from its saved sheet: calcFin's result and the sheet, or null while there is none */
/* the saga's own covenant, whichever other covenant's sheet is open (alianzactx.js): what the season change and the printed sheets read */
function conPropia(fn) { const antes = ctxId(); usaAjena(null); try { return fn(); } finally { usaAjena(antes); } }
// the sheet of the saga's covenant, with its Boons and Hooks and how it is saved, for the page of its vis (vispagina.js)
const fichaPropia = () => conPropia(() => { const f = fichaDe(); return { f: f, vt: f.vt.map(vtDe), guarda: (g, msg, extra) => guarda(g, extra, msg, null) }; });
/* new sources of vis for the saga's covenant, from the master or any player: only added at the end of the list, over the sheet as it is
   saved at that moment, so nothing else of it changes. A saga with no sheet saved yet keeps the one the page shows (the archive's) */
async function anadeFuentesVis(filas) {
  if (!puede('fuentes')) { toast(SIN_PERMISO); return false; }
  if (!guardadaPropia() && fichaArchivo()) { try { await cargar(); } catch (e) { toast('No se han podido cargar los datos de la alianza: prueba otra vez.'); return false; } }
  return writeEstado(() => conPropia(() => {
    const st = S.estado && S.estado.ficha, g = st && st.v === 2 && st.hab ? JSON.parse(JSON.stringify(st)) : limpia(fichaDe());
    g.fin = Object.assign({}, g.fin);
    g.fin.visf = (Array.isArray(g.fin.visf) ? g.fin.visf : []).concat(filas);
    return { ficha: g };
  }), 'Fuente de vis añadida: ' + filas.map(x => x.n).join(', '), null, true);
}
const guardadaPropia = () => !!(S.estado && S.estado.ficha);
function finDeAlianza() {
  if (!(S.estado && S.estado.ficha)) return null;
  return conPropia(() => { const f = fichaDe(), vtE = f.vt.map(vtDe); return { f: f, fin: calcFin(f, calcHab(f), vtE) }; });
}
/* what the printable covenant sheet needs (hojasimp.js): the sheet, its Boons and Hooks by name (the Unknown Hook, as the page
   shows it) and the Build Points by category */
async function fichaImprimir() {
  try { await cargar(); } catch (e) { /* without the book's data: the names the sheet keeps */ }
  return conPropia(() => fichaImprimirDe());
}
function fichaImprimirDe() {
  const f = fichaDe();
  const vt = f.vt.map(p => (esOculta(p) ? { n: 'Traba Desconocida', tipo: 'Traba Desconocida (cuenta como Mayor)', nota: '' }
    : { n: nombreDe(p), tipo: tipoDe(p) === 'Gratuita' ? 'Elección gratuita' : tipoDe(p) + ' ' + valorTxt(p).toLowerCase(), nota: String(p.nota || '') }));
  const pc = [...pcGrupos(f)].map(([cat, rows]) => ({ cat: cat, pts: rows.reduce((t, r) => t + pcFila(r).pts, 0), L: rows.map(r => pcFila(r).texto).filter(Boolean) }));
  return { f: f, niv: nivelDe(f), vt: vt, vtE: f.vt.map(vtDe), pc: pc };
}

export { limpia, anadeFuentesVis, fichaPropia, completaVT, revisa, aplicaPregen, vtVista, balance, cargar, cargarHb, cargarLibGen, coordsFld, datos, desdeArchivo, EJEMPLOS, ESTADOS_AL, fichaDe, fichaImprimir, fichaVacia, filas, finDeAlianza, guarda, hbAlianzas, hbAlianzasOn, libGen, LIBROS_OP, nivelDe, openCalendario, openCambio, openPC, openVT, PAQUETES, PODER, PREGEN_KEY, puntoPartida, RELACIONES, situacion, TXT_LIBROS_OP, viewFicha };
