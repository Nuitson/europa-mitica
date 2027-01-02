/* Reglas caseras (homebrew): reglas fanmade que el máster activa para toda la saga en la pestaña «Homebrew» de su pantalla.
   Cada regla es una entrada de HOMEBREW:
     { k: 'clave-unica', n: 'Nombre', desc: 'Qué cambia', fuente: 'De dónde sale (opcional)' }
   y el código que la aplica pregunta homebrewOn('clave-unica'). El estado se guarda en saga/estado, en homebrew: { clave: true }.
   Además, el material de blogs (magos, aprendices, alianzas, objetos mágicos, hechizos) por tipo y autor: data/homebrew/,
   hecho con herramientas/homebrew_csv.py. Cada grupo se activa igual, con la clave «c:<grupo>»; activo, sale en la barra
   lateral (Homebrew) y sus hechizos entran en el catálogo. */
import { S } from './state.js';

/* Lanzamiento con atributos afines: cada Técnica suma su Característica en lugar de Vitalidad */
const CAST_CAR = { Creo: 'Comunicación', Muto: 'Destreza', Intellego: 'Percepción', Rego: 'Presencia', Perdo: 'Fuerza' };

const HOMEBREW = [
  { k: 'lanzamiento-atributos', n: 'Lanzamiento con atributos afines',
    desc: 'Al lanzar hechizos (formulaicos, espontáneos, ceremoniales y rituales) no se suma Vitalidad, sino la Característica afín a la Técnica: Creo, Comunicación; Muto, Destreza; Intellego, Percepción; Rego, Presencia; Perdo, Fuerza. El laboratorio no cambia.',
    fuente: 'Homebrew de la saga' },
  { k: 'aprender-artes-menores', n: 'Aprender hechizos de distintas Artes',
    desc: 'En una estación se pueden aprender de textos de laboratorio hechizos de distintas Técnicas y Formas. Todos los niveles se suman contra un solo Total de Laboratorio: el de la Técnica más baja y la Forma más baja de entre los textos elegidos (sin esta regla, solo se aprende una Técnica y Forma por estación). No cambia lo que se aprende de un maestro.',
    fuente: 'Homebrew de la saga' },
  { k: 'mana-ensenar', n: 'La Maña cuenta al enseñar, entrenar y escribir',
    desc: 'La puntuación hasta la que puede enseñar o entrenar un personaje, y la que limita sus libros, lleva su Maña: +2 en una Habilidad y +3 en un Arte. Sin esta regla, como en el libro básico (pág. 82), la Maña no se suma ahí. La Maña con Enseñanza o con el idioma en que escribe cuenta siempre: esas Habilidades sí se usan.',
    fuente: 'Homebrew de la saga' },
  { k: 'tamano-magico', n: 'El Tamaño por magia cambia Fuerza y Rapidez',
    desc: 'Cuando un hechizo cambia el Tamaño de alguien (Crecimiento y encogimiento sobrenaturales y los que diseñéis), con +1 o −1 no se tocan sus Características. Desde +2 o −2, cada punto de más da +2 de Fuerza y −1 de Rapidez, y cada punto de menos, −2 de Fuerza y +1 de Rapidez (con +2, Fuerza +2 y Rapidez −1; con +3, Fuerza +4 y Rapidez −2). Repetir el hechizo, o lanzar otro de Tamaño, no suma más: cuenta el más fuerte. Los hechizos de animales «Bestia de tamaño descomunal» y «Bestia de proporciones minúsculas» siguen su propio texto, desde el primer punto. Sin esta regla, solo cambian el Tamaño y el intervalo de las heridas. El Tamaño propio del personaje (Grande, Pequeño…) no cambia nada.',
    fuente: 'Homebrew de la saga' },
  { k: 'viaje-espias', n: 'Desplazamiento de los espías',
    desc: 'Cuando mandas a un agente a otra alianza, el viaje de ida y vuelta cuesta días y libras según la ruta (a pie, 30 km por jornada; a caballo, 45; cambian con la estación, el terreno y el mar). Las libras se suman al pago. Si el viaje pasa de una estación (91 días), la información no llega hasta la estación en que vuelve. Apagada, nada cambia.',
    fuente: 'Homebrew de la saga; distancias, velocidades y precios, de la calculadora de viaje' }
];

const homebrewOf = () => { const o = S.estado && S.estado.homebrew; return o && typeof o === 'object' ? o : {}; };
const homebrewOn = k => homebrewOf()[k] === true;
/* the Characteristic a spell of Technique t adds to its casting total */
const castCar = t => (homebrewOn('lanzamiento-atributos') && CAST_CAR[t]) || 'Vitalidad';
/* for the notes under the totals: «Vitalidad» or the rule in short */
const castCarTxt = () => homebrewOn('lanzamiento-atributos') ? 'Característica afín a la Técnica (Cr Comunicación, In Percepción, Mu Destreza, Pe Fuerza, Re Presencia; regla casera)' : 'Vitalidad';

/* ---------- material from blogs, by type and author (data/homebrew/index.json lists the groups; each one is its own file) */
const HB_KEY = k => 'c:' + k;
const hbGroups = () => { const d = window.EM_DATA && window.EM_DATA.hb; return d && Array.isArray(d.grupos) ? d.grupos : []; };
const hbGroup = k => hbGroups().find(g => g.k === k) || null;
const hbOn = k => homebrewOn(HB_KEY(k));
const hbActive = () => hbGroups().filter(g => hbOn(g.k));
const hbTitle = g => g.autor + ' · ' + g.tipo;
const HBD = {}; // group → its data, or the promise while it loads
const hbData = k => HBD[k] && typeof HBD[k].then !== 'function' ? HBD[k] : null;
function hbLoad(k) {
  if (HBD[k]) return Promise.resolve(HBD[k]);
  HBD[k] = fetch('data/homebrew/' + encodeURIComponent(k) + '.json')
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { HBD[k] = d; return d; }, e => { delete HBD[k]; throw e; });
  return HBD[k];
}
/* fetch the groups switched on that are not here yet; then() runs once they arrive (to draw again) */
function hbSync(then) {
  const miss = hbActive().filter(g => !HBD[g.k]);
  if (miss.length) Promise.all(miss.map(g => hbLoad(g.k).catch(() => null))).then(() => then && then());
}
/* the blog covenants in the format of the book's situations (data/homebrew/alianzas-pregeneradas.json): «Alianza pregenerada»
   offers them, and their sources (fuentes: {p, n, a, b, url}) name every blog a covenant's parts come from, also the ones
   whose texts are not in the groups (Arcaneum), for the thanks */
let HBP = null, HBP_P = null;
const hbPregenData = () => HBP;
function hbPregen() {
  if (HBP) return Promise.resolve(HBP);
  if (!HBP_P) HBP_P = fetch('data/homebrew/alianzas-pregeneradas.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { HBP = Array.isArray(d.alianzas) ? d.alianzas : []; return HBP; })
    .catch(e => { HBP_P = null; throw e; });
  return HBP_P;
}
// a name as a key: «Strażnicy Zmarłych» and «straznicy zmarlych» are the same covenant (the ł does not decompose)
const hbNameKey = s => String(s || '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');
/* the blog covenant called n, once the file is here */
const hbPregenDe = n => (HBP || []).find(a => hbNameKey(a.n) === hbNameKey(n)) || null;
/* the people to thank for the blog covenants that come from the groups in the list ks (their keys) */
const hbPregenAutores = ks => {
  const on = new Set(ks);
  return (HBP || []).filter(a => (a.hb || []).some(k => on.has(k))).flatMap(a => (a.fuentes || []).map(x => ({ autor: x.a, blog: x.b, url: x.url })));
};
/* the spells of the active groups, for the catalogue; the signature changes when a group comes or goes */
let hbSpellMemo = { sig: null, list: [] };
const hbSpellSig = () => hbActive().filter(g => g.hechizos && hbData(g.k)).map(g => g.k).join('|');
function hbSpells() {
  const sig = hbSpellSig();
  if (sig !== hbSpellMemo.sig) {
    const list = [];
    hbActive().forEach(g => { const d = hbData(g.k); if (d) (d.hechizos || []).forEach(s => list.push(Object.assign({ hb: g.k, autor: g.autor, blog: (g.blogs || [])[0] || '' }, s))); });
    hbSpellMemo = { sig: sig, list: list };
  }
  return hbSpellMemo.list;
}

export { CAST_CAR, castCar, castCarTxt, HB_KEY, hbActive, hbData, hbGroup, hbGroups, hbLoad, hbOn, hbPregen, hbPregenAutores, hbPregenData, hbPregenDe, hbSpells, hbSpellSig, hbSync, hbTitle, HOMEBREW, homebrewOf, homebrewOn };
