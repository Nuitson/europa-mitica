/* Traer fichas hechas fuera de la web: lee el JSON que devuelve una IA con las instrucciones de data/traspaso.txt (la página #traspaso,
   saga/traspasoia.js) y lo convierte en personajes de la saga. La IA solo copia lo que pone la ficha; aquí se hace lo que tiene regla:
   - de la puntuación y los px sueltos (o el total) a la experiencia de creación, sin la Afinidad ni lo ganado en las estaciones que traiga;
   - los nombres de Virtudes, Defectos, Habilidades, Artes y hechizos, en español o en inglés, a los del compendio;
   - y se comprueba que la ficha creada da las mismas puntuaciones que la original.
   Lo que no casa no se cambia: se avisa y, si hay parecidos, se elige en la revisión.
   leeFichas(texto) → { fichas: [ficha], error }; ficha: { x: lo que crea pjfile.js (p, estaciones…), dudas, avisos, sinCasar: [{ que, n, cand, pon }], fuente } */
import { artOf, ARTS, h, norm } from '../base.js';
import { hechCat } from '../info.js';
import { vdEntry, vdFx, vdIndex, vdNormalize } from '../creation/rules.js';
import { ABIL_STD, CASAS, CHARS, claveHab, claveOficio, S, tkey } from './state.js';
import { costeHab, nivelHab, abCost, artCost, artLvl, calc, catHab, curSeason, habCanon, multPx, numv } from './rules.js';
import { cargar as cargaHab } from './habilidades.js';
import { equipoDeLibro } from './equipo.js';
import { nombreCanon } from './hechizoregla.js';
import { desplegables } from './desplegable.js';
import { field } from './core.js';
import { nombrePrincipal, selAlianza } from './pnjlugar.js';

export const FORMATO_IA = 'europa-mitica/traspaso/1';
const FORMATO_PJ = 'europa-mitica/personaje/1';
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const lista = v => (Array.isArray(v) ? v : v == null || v === '' ? [] : [v]);
const NADA = /^(?:-+|—|\?+|n\/?a|null|none|ningun[oa]|no consta|desconocid[oa]|sin datos)$/i;
const txt = v => { const s = isObj(v) || Array.isArray(v) ? '' : String(v == null ? '' : v).trim(); return NADA.test(s) ? '' : s; };
// «+2», «−1», «3 (5)», «1,5»: el número con que empieza; null si no lo hay
const num = v => { if (typeof v === 'number') return isFinite(v) ? v : null; const m = /^\s*([+\-−–]?)\s*(\d+(?:[.,]\d+)?)/.exec(String(v == null ? '' : v)); return m ? (m[1] && m[1] !== '+' ? -1 : 1) * Number(m[2].replace(',', '.')) : null; };
// el primer campo que esté, por cualquiera de sus nombres (las IA a veces cambian «v» por «puntuacion» o «score»)
const de = (o, ...ks) => { for (const k of ks) if (isObj(o) && o[k] != null && o[k] !== '') return o[k]; return undefined; };
const NOM = ['n', 'nombre', 'name'], VAL = ['v', 'punt', 'puntuacion', 'puntuación', 'nivel', 'score', 'level', 'valor', 'value'], PX = ['px', 'pts', 'puntos', 'xp', 'exp', 'points'], TOT = ['pxTotal', 'px_total', 'pxtotal', 'total', 'totalPx', 'xpTotal'];

/* ---------- el texto: un JSON, varios seguidos, o metido entre las explicaciones de la IA */
// recorre el texto sabiendo qué está entre comillas: quita comentarios y comas de más, y los saltos de línea dentro de un texto
function limpiaJson(t) {
  let out = '', dentro = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (dentro) {
      if (c === '\\') { out += c + (t[++i] || ''); continue; }
      if (c === '"') dentro = false;
      out += c === '\n' ? '\\n' : c === '\r' ? '' : c === '\t' ? '\\t' : c;
      continue;
    }
    if (c === '"') { dentro = true; out += c; continue; }
    if (c === '/' && t[i + 1] === '/') { while (i < t.length && t[i] !== '\n') i++; continue; }
    if (c === '/' && t[i + 1] === '*') { i = t.indexOf('*/', i + 2); if (i < 0) break; i++; continue; }
    if (c === ',') { const m = /^[\s,]*(?=[}\]])/.exec(t.slice(i + 1, i + 200)); if (m) { i += m[0].length; continue; } }
    out += c === '\u00a0' || c === '\ufeff' ? ' ' : c;
  }
  return out;
}
// los trozos {…} o […] completos desde una posición; «cortado» si el último no se cierra
function trozos(t, desde) {
  const L = [];
  let hondo = 0, ini = -1, dentro = false;
  for (let i = desde || 0; i < t.length; i++) {
    const c = t[i];
    if (dentro) { if (c === '\\') i++; else if (c === '"') dentro = false; continue; }
    if (c === '"' && hondo) dentro = true;
    else if (c === '{' || c === '[') { if (!hondo++) ini = i; }
    else if ((c === '}' || c === ']') && hondo) { if (!--hondo) L.push(t.slice(ini, i + 1)); }
  }
  return { L, cortado: hondo > 0, ini: ini };
}
const prueba = t => { try { return JSON.parse(t); } catch (e) { try { return JSON.parse(limpiaJson(t)); } catch (e2) { return undefined; } } };
export function leeJson(texto) {
  let t = String(texto || '').replace(/^\ufeff/, '').trim();
  if (!t) return { docs: [], error: 'No hay nada que leer.' };
  const entero = prueba(t);
  if (isObj(entero) || Array.isArray(entero)) return { docs: [entero], error: '' };
  if (/[{,]\s*[“”]/.test(t)) t = t.replace(/[“”]/g, '"');
  const r = trozos(t), docs = r.L.map(prueba).filter(d => isObj(d) || (Array.isArray(d) && d.some(isObj)));
  if (!r.cortado) return { docs, error: docs.length ? '' : /[{[]/.test(t) ? 'El JSON tiene un error que no se puede arreglar solo. Pide a la IA: «Revisa el JSON y dámelo válido».' : 'Ahí no hay ningún JSON. Copia la respuesta entera de la IA o el archivo que te ha dado.' };
  // cortado a medias: los personajes que sí están enteros
  const k = t.indexOf('"personajes"', r.ini), a = k < 0 ? -1 : t.indexOf('[', k);
  const sueltos = a < 0 ? [] : trozos(t, a + 1).L.map(prueba).filter(isObj);
  if (sueltos.length) docs.push({ formato: FORMATO_IA, personajes: sueltos });
  return { docs, error: 'El JSON está cortado' + (sueltos.length ? ': solo se ' + (sueltos.length === 1 ? 'ha podido leer 1 personaje' : 'han podido leer ' + sueltos.length + ' personajes') + '.' : '.') + ' Pide a la IA que te dé los que faltan en otro JSON.' };
}

/* ---------- nombres */
const CAR_DE = {};
[['Inteligencia', 'int intelligence intel inteligencia'], ['Percepción', 'per perception perc percepcion'], ['Fuerza', 'fue str strength fza fuerza'], ['Vitalidad', 'vit sta stamina res resistencia constitucion vitalidad'], ['Presencia', 'pre presence pres presencia'],
  ['Comunicación', 'com communication comunicacion'], ['Destreza', 'des dex dexterity destreza'], ['Rapidez', 'rap qik qui quickness quick rapidez']].forEach(([n, a]) => a.split(' ').forEach(k => { CAR_DE[k] = n; }));
const carDe = s => CAR_DE[tkey(s)] || '';
const ART_COR = { cr: 'Creo', in: 'Intellego', mu: 'Muto', pe: 'Perdo', re: 'Rego', an: 'Animal', aq: 'Aquam', au: 'Auram', co: 'Corpus', he: 'Herbam', ig: 'Ignem', im: 'Imaginem', me: 'Mentem', te: 'Terram', vi: 'Vim' };
const arteDe = s => { const k = tkey(s); return artOf(s) || ART_COR[k] || (k.length >= 3 && ARTS.find(a => tkey(a).startsWith(k))) || ''; };
const CLASES = [[/^(mag[ao]s?|magus|magi|wizard|hechicer[ao])\b/, 'Magus'], [/^(aprendi|apprent)/, 'Aprendiz'], [/^(compan|consors)/, 'Compañero'], [/^(grog|turba|covenfolk|sirvient|custos)/, 'Grog'], [/^(criatur|creatur|animal|bestia|beast|being|drag|hada|faer|demon|espirit|spirit)/, 'Criatura']];
const claseDe = s => (CLASES.find(([re]) => re.test(norm(s))) || [0, 'Otro'])[1];
const casaDe = s => { const k = tkey(String(s || '').replace(/^\s*(casa|house|domus|ex)\s+/i, '')); return !k ? '' : CASAS.find(c => tkey(c) === k || tkey(c) === 'ex-' + k) || (/^miscel/.test(k) ? 'Ex Miscellanea' : /^quaesitor/.test(k) ? 'Guernicus' : String(s).trim()); };

// las Habilidades en inglés (y otras formas de decirlas) → como las guarda la web
const HAB_EN = {};
const pon = (es, en) => en.split(',').forEach(k => { HAB_EN[k.trim()] = es; });
[['Ajedrez', 'chess'], ['Atención', 'awareness,alerta,consciencia'], ['Atletismo', 'athletics'], ['Cazar', 'hunt,hunting,caza'], ['Cirugía', 'chirurgy,surgery'], ['Concentración', 'concentration'], ['Don de gentes', 'folk-ken'], ['Embaucar', 'guile,enganar'],
  ['Encanto', 'charm'], ['Enseñanza', 'teaching,ensenar'], ['Etiqueta', 'etiquette'], ['Intriga', 'intrigue'], ['Liderazgo', 'leadership'], ['Manejo de animales', 'animal-handling,trato-con-animales'], ['Montar', 'ride,riding,equitacion'], ['Música', 'music'],
  ['Nadar', 'swim,swimming,natacion'], ['Pelea', 'brawl,brawling'], ['Prestidigitación', 'legerdemain'], ['Regatear', 'bargain,bargaining,regateo'], ['Sigilo', 'stealth'], ['Socializar', 'carouse,carousing'], ['Supervivencia', 'survival'],
  ['Un arma', 'single-weapon,arma-simple,armas-de-una-mano,arma-de-una-mano,single'], ['Arma grande', 'great-weapon,great,arma-a-dos-manos,arma-de-dos-manos'], ['Arco', 'bows,bow,arcos'], ['Arrojadiza', 'thrown-weapon,thrown-weapons,thrown,armas-arrojadizas,arma-arrojadiza'],
  ['Artes Liberales', 'artes-liberales,liberal-arts'], ['Filosofía', 'philosophiae,philosophy,philosophia'], ['Ley civil y canónica', 'civil-and-canon-law,canon-law,civil-law,derecho-canonico,derecho-civil'], ['Ley común', 'common-law'], ['Medicina', 'medicine'], ['Teología', 'theology'],
  ['Con. divino', 'dominion-lore,divine-lore,con-divino'], ['Con. feérico', 'faerie-lore,fairy-lore,fae-lore'], ['Con. infernal', 'infernal-lore'], ['Con. mágico', 'magic-lore'], ['Derecho Hermético', 'code-of-hermes,hermes-code,hermetic-law,hermetic-code,codigo-de-hermes,codigo-hermetico'],
  ['Parma Mágica', 'parma,parma-magica'], ['Penetración', 'penetration'], ['Precisión', 'finesse'], ['Sab. Enigmática', 'enigmatic-wisdom'], ['Teoría Mágica', 'magic-theory,magical-theory,teoria-de-la-magia'],
  ['Augurios', 'premonitions,premonicion'], ['Segunda vista', 'second-sight'], ['Sentir lo santo y lo profano', 'sense-holiness-and-unholiness,sense-holiness-unholiness'], ['Zahorí', 'dowsing,zahori'], ['Cambiaformas', 'shapeshifter,shapeshifting'],
  ['Conexión con la Naturaleza', 'wilderness-sense'], ['Empatía Animal', 'animal-ken'], ['Fascinación', 'entrancement'], ['Música Encantada', 'enchanting-music'], ['Sensibilidad a la Magia', 'magic-sensitivity'], ['Bestia Interior', 'heartbeast'], ['Magia Feérica', 'faerie-magic,magia-faerica'],
  ['Orden de Hermes', 'order-of-hermes,order-of-hermes-lore,hermes-lore'], ['Iglesia', 'church,church-lore,the-church'],
  ['Latin', 'latin'], ['Griego', 'greek,ancient-greek,classical-greek'], ['Hebreo', 'hebrew'], ['Árabe', 'arabic'], ['Aragonés', 'aragonese'], ['Castellano', 'castilian,spanish'], ['Catalán', 'catalan'], ['Occitano', 'occitan'], ['Francés', 'french,langue-d-oil'], ['Provenzal', 'provencal'],
  ['Portugués', 'portuguese'], ['Italiano', 'italian'], ['Alemán', 'german'], ['Alto alemán', 'high-german'], ['Bajo alemán', 'low-german'], ['Inglés', 'english,middle-english'], ['Anglosajón', 'anglo-saxon,old-english'], ['Galés', 'welsh'], ['Gaélico', 'gaelic,irish,scots-gaelic'], ['Bretón', 'breton'],
  ['Córnico', 'cornish'], ['Vasco', 'basque,euskera'], ['Nórdico', 'norse,old-norse'], ['Danés', 'danish'], ['Sueco', 'swedish'], ['Noruego', 'norwegian'], ['Islandés', 'icelandic'], ['Neerlandés', 'dutch'], ['Flamenco', 'flemish'], ['Polaco', 'polish'], ['Checo', 'czech'], ['Húngaro', 'hungarian,magyar'],
  ['Ruso', 'russian'], ['Eslavo', 'slavonic,slavic'], ['Romaico', 'romaic'], ['Turco', 'turkish'], ['Persa', 'persian'], ['Normando', 'norman'], ['Gótico', 'gothic']].forEach(([es, en]) => pon(es, en));
const CAT_EN = [[/^gener/, 'Generales'], [/^(marcial|martial)/, 'Marciales'], [/^acad/, 'Académicas'], [/^arcan/, 'Arcanas'], [/^(sobrenat|supernat)/, 'Sobrenaturales'], [/^(idiomas? viv|lenguas? viv|living)/, 'Idiomas vivos'], [/^(lenguas? muert|idiomas? muert|dead)/, 'Lenguas muertas'],
  [/(area|lugar)/, 'Conocimientos de área'], [/organi/, 'Conocimientos de Organización'], [/^(manufact|craft|artesan)/, 'Manufacturas'], [/^(profes)/, 'Profesiones'], [/^reput/, 'Reputaciones']];
const catDe = s => { const e = CAT_EN.find(([re]) => re.test(norm(s))); return e ? e[1] : ''; };
let WEB_HAB = null;   // nombres del libro → como los guarda la web (data/habilidades.json)
export async function prepara() {
  if (WEB_HAB) return;
  const m = new Map();
  try { const D = await cargaHab(); ((D && D.hab) || []).forEach(x => { if (x && x.n && !/^\(|\((?:tipo|área|organización|forma)\)/i.test(x.n)) m.set(tkey(x.n), x.web || x.n); }); } catch (e) { /* sin las descripciones, los nombres de siempre */ }
  WEB_HAB = m;
}
const STD = new Map();
Object.keys(ABIL_STD).forEach(c => ABIL_STD[c].forEach(n => STD.set(claveHab(n), n)));
// el nombre de una Habilidad como lo guarda la web, y si lo conoce
function habDe(nombre, cat) {
  let n = txt(nombre).replace(/\s+/g, ' ').replace(/\s*[*†]+$/, '');
  const conoce = s => { const c = habCanon(s), k = tkey(c); return STD.get(claveHab(c)) || HAB_EN[k] || (WEB_HAB && WEB_HAB.get(k)) || ''; };
  let r = conoce(n);
  if (r) return { n: r, sabida: true };
  // «Area Lore: Provence», «Provence Lore», «Conocimiento de (Provenza)», «Living Language (Occitan)», «Lengua muerta: Latín»
  const m = /^(?:area lore|organi[sz]ation lore|living language|dead language|language|lengua(?: muerta| viva)?|idioma|conocimiento de(?:l)? (?:área|area|organizaci[oó]n)|(?:con\.|conocimiento) (?:de(?:l)?(?: la| los| las)? )?)\s*[:(\-–]?\s*(.+?)\)?$/i.exec(n) || /^(.+?)\s+lore$/i.exec(n);
  if (m && m[1]) {
    const d = m[1].trim(), r2 = conoce(d);
    if (r2) return { n: r2, sabida: true };
    if (/área|organi|idioma|lengua/i.test(cat || '') || /^(area|organi|living|dead|language|idioma|lengua)/i.test(n) || /lore$/i.test(n) || /conocimiento de(?:l)? (área|area|organi)/i.test(n))
      return { n: d, sabida: true, cat: cat || (/^(area)|área|area/i.test(n) || /lore$/i.test(n) ? 'Conocimientos de área' : /organi/i.test(n) ? 'Conocimientos de Organización' : /dead|muert/i.test(n) ? 'Lenguas muertas' : 'Idiomas vivos') };
  }
  return { n, sabida: !!claveOficio(n) || /^(Conocimientos|Idiomas|Lenguas|Manufacturas|Profesiones)/.test(cat || '') };
}
const temaDe = s => arteDe(s) && (artOf(s) || tkey(s).length > 3) ? arteDe(s) : habDe(s).n;

// parecido entre dos nombres, de 0 a 1 (parejas de letras en común)
const pares = s => { const t = tkey(s).replace(/-/g, ''), m = new Map(); for (let i = 0; i < t.length - 1; i++) { const p = t.slice(i, i + 2); m.set(p, (m.get(p) || 0) + 1); } return [m, Math.max(0, t.length - 1)]; };
function parecido(a, b) { const [A, na] = pares(a), [B, nb] = pares(b); let c = 0; A.forEach((v, k) => { c += Math.min(v, B.get(k) || 0); }); return na + nb ? 2 * c / (na + nb) : 0; }
const mejores = (n, L, nombres, min) => L.map(e => [e, Math.max(...nombres(e).filter(Boolean).map(x => parecido(n, x)), 0)]).filter(x => x[1] >= min).sort((a, b) => b[1] - a[1]);

/* ---------- Virtudes y Defectos */
const VALOR = [[/^(menor|minor|m$|[+-]?1$)/, 'Menor'], [/^(mayor|major|[+-]?3$)/, 'Mayor'], [/^(gratui|free|gratis|0$)/, 'Gratuita'], [/^(especial|special)/, 'Especial']];
const valorDe = s => { const e = VALOR.find(([re]) => re.test(norm(String(s == null ? '' : s).replace(/−/g, '-')).trim())); return e ? e[1] : ''; };
const PAREJA = { 'Affinity with Art': 'Affinity with Ability', 'Affinity with Ability': 'Affinity with Art', 'Puissant Art': 'Puissant (Ability)', 'Puissant (Ability)': 'Puissant Art' };
const sinPar = s => String(s || '').replace(/\s*\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
let CAB = null, CAB_DE = null;   // los nombres del compendio sin lo que va entre paréntesis («Vulnerable a (Forma)»)
function cabezas() {
  const I = vdIndex();
  if (CAB_DE !== I) {
    CAB_DE = I; CAB = new Map();
    I.list.forEach(e => [e.n, e.en].forEach(n => { const k = tkey(sinPar(n)); if (k) { const kk = k + '|' + e.clase; if (!CAB.has(kk)) CAB.set(kk, []); CAB.get(kk).push(e); } }));
  }
  return CAB;
}
const elige = (L, valor) => (L && L.length ? (valor && L.find(e => e.valor === valor && e.core)) || (valor && L.find(e => e.valor === valor)) || L.find(e => e.core) || L[0] : null);
const buscaVd = (n, clase, valor) => { const x = vdNormalize({ n, valor }), e = vdEntry(x, clase); return e ? { e, obj: x.obj || '' } : null; };
/* { e: la entrada, obj } o null */
function entradaVd(n, clase, valor, sobre) {
  let r = buscaVd(n, clase, valor);
  if (r) return r;
  // en inglés, con aquello a lo que se aplica dentro del nombre
  let m = /^(?:(?:major|minor)\s+)?(affinity\s+(?:with|in|for)|puissant)\s+\(?(.+?)\)?$/i.exec(n);
  if (m) { const af = /^aff/i.test(m[1]), o = m[2], art = !/^(art|ability)$/i.test(o) && arteDe(o); r = buscaVd(af ? (art ? 'Affinity with Art' : 'Affinity with Ability') : art ? 'Puissant Art' : 'Puissant (Ability)', clase); if (r) return { e: r.e, obj: /^(art|ability)$/i.test(o) ? '' : o }; }
  m = /^(great|poor|gran|grande|escas[ao]|mala|mal|pobre)\s+(.+)$/i.exec(n);
  if (m && carDe(sinPar(m[2]))) { r = buscaVd(/^gr/i.test(m[1]) ? 'Great (Characteristic)' : 'Poor (Characteristic)', clase); if (r) return { e: r.e, obj: carDe(sinPar(m[2])) }; }
  m = /^(deft|deficient)\s+(.+)$/i.exec(n);
  if (m && arteDe(m[2])) { const a = arteDe(m[2]), t = ARTS.indexOf(a) < 5; r = buscaVd(/^def[t]/i.test(m[1]) ? (t ? 'Deft Technique' : 'Deft Form') : t ? 'Deficient Technique' : 'Deficient Form', clase); if (r) return { e: r.e, obj: a }; }
  m = /^foc(?:o|us)(?:\s+m[aá]gico)?\s+(menor|mayor)(?:\s+(?:en|con|de|sobre)\s+(.+)|\s*[(:]\s*(.+?)\)?)?$/i.exec(n);
  if (m) { r = buscaVd(/mayor/i.test(m[1]) ? 'Major Magical Focus' : 'Minor Magical Focus', clase); if (r) return { e: r.e, obj: (m[2] || m[3] || '').trim() }; }
  // «Nombre (algo)», «Nombre: algo», «Nombre – algo»; y los del compendio que llevan un hueco entre paréntesis
  const C = cabezas(), par = /\(([^)]*)\)/.exec(n), cab = sinPar(n);
  let e = elige(C.get(tkey(cab) + '|' + clase), valor);
  if (e) return { e, obj: par ? par[1].trim() : '' };
  // («Voto de pobreza» puede ser «Voto» con su detalle, y «Bendición de los Dragones», una propia: con una preposición solo se propone)
  m = /^(.+?)\s*(:|\s[–—-]\s|\s(?:con|en|in|with|for|of|de|a|to)\s)\s*(.+)$/i.exec(cab);
  if (m) { e = elige(C.get(tkey(m[1]) + '|' + clase), valor); if (e) return { e, obj: m[3].trim(), duda: /[a-z]/i.test(m[2]) }; }
  return null;
}
function objDe(e, sobre) {
  const s = txt(sobre);
  if (!s) return '';
  if (/\(Characteristic\)/.test(e.en || '')) return carDe(s) || s;
  if (/Ability Block/.test(e.en || '') && catDe(s)) return catDe(s);
  if (/Affinity with|Puissant|Ability Block/.test(e.en || '')) return temaDe(s);
  return artOf(s) || s;
}
const filaVd = (e, valor, sobre) => {
  if (PAREJA[e.en] && sobre) { const art = !!(artOf(sobre) || (tkey(sobre).length <= 3 && arteDe(sobre))); if (art !== / Art$/.test(e.en)) { const o = buscaVd(PAREJA[e.en], e.clase); if (o) e = o.e; } }
  const x = { n: e.n, en: e.en || '', cat: e.cat || '', valor: valor || e.valor || '' }, nota = e.propia ? 'Propia de la saga' : e.pag || '', obj = objDe(e, sobre);
  if (!x.en) delete x.en;
  if (nota) x.nota = nota;
  if (obj) x.obj = obj;
  return x;
};
function vdDe(L, clase, F) {
  const out = [];
  lista(L).forEach(y => {
    const o = isObj(y) ? y : { n: y };
    let n = txt(de(o, ...NOM));
    if (!n) return;
    let veces = 1, valor = valorDe(de(o, 'valor', 'value', 'tipo', 'type')) || '';
    const xv = /\s*[(\[]?\s*[x×]\s*(\d)\s*[)\]]?\s*$/i.exec(n);
    if (xv) { veces = Math.min(5, Math.max(1, Number(xv[1]))); n = n.slice(0, xv.index).trim(); }
    const pv = /\s*[(\[]\s*(menor|mayor|gratuit[ao]|especial|minor|major|free|special|[+\-−]?[13])\b[^)\]]*[)\]]\s*$/i.exec(n);
    if (pv) { valor = valor || valorDe(pv[1]); n = n.slice(0, pv.index).trim(); }
    const sobre = txt(de(o, 'sobre', 'obj', 'objeto', 'detalle', 'detail')), desc = txt(de(o, 'desc', 'descripcion', 'description'));
    const r = entradaVd(n, clase, valor, sobre);
    if (r && !r.duda) { for (let i = 0; i < veces; i++) out.push(filaVd(r.e, valor, sobre || r.obj)); return; }
    const cand = mejores(n, vdIndex().list.filter(e => e.clase === clase), e => [e.n, e.en, sinPar(e.n), sinPar(e.en)], .5);
    if (r) cand.unshift([r.e, 1]);
    const otro = cand.find(c => c[0].dk !== (cand[0] && cand[0][0].dk));
    if (!r && !desc && cand.length && cand[0][1] >= .85 && (!otro || cand[0][1] - otro[1] >= .08)) { const f = filaVd(cand[0][0], valor, sobre); for (let i = 0; i < veces; i++) out.push(Object.assign({}, f)); F.avisos.push('«' + n + '» se ha leído como «' + cand[0][0].n + '».'); return; }
    // no está en el compendio: se queda como la trae, con su texto en las notas, y se puede elegir una parecida
    const x = { n, cat: 'General', valor: valor || 'Menor', nota: 'De la ficha original' };
    if (sobre) x.obj = sobre;
    for (let i = 0; i < veces; i++) out.push(x);
    if (desc) F.propias.push(n + (valor ? ' (' + valor + ')' : '') + ': ' + desc);
    const vistos = new Set();
    F.sinCasar.push({ que: clase === 'virtud' ? 'Virtud' : 'Defecto', n, det: valor, x, orig: Object.assign({}, x),
      cand: cand.filter(([e]) => !vistos.has(e.dk) && vistos.add(e.dk)).slice(0, 6).map(([e]) => ({ t: e.n + (e.valor ? ' · ' + e.valor : ''), v: filaVd(e, valor, sobre || (r && r.e === e ? r.obj : '')) })) });
  });
  return out;
}

/* ---------- experiencia: la puntuación y los px (sueltos o en total) → la experiencia acumulada */
const nivelDe = (cost, xp) => { let l = 0; while (cost(l + 1) <= xp) l++; return l; };
// ¿los px de la ficha son el total? Se ve en las puntuaciones de 2 o más: el total llega al coste del nivel; los sueltos, no
function sonTotales(L, cost) {
  let si = 0, no = 0;
  L.forEach(({ v, px }) => { if (v >= 2 && px > 0) { if (px >= cost(v) && px < cost(v + 1)) si++; else if (px < cost(v + 1) - cost(v)) no++; } });
  return si > no;
}
function xpDe(v, px, tot, cost, totales, avisa) {
  if (v == null) return Math.max(0, Math.round(tot != null ? tot : px || 0));
  v = Math.max(0, Math.floor(v));
  const ancho = cost(v + 1) - cost(v);
  const t = tot != null ? tot : totales || (v >= 2 && px >= cost(v)) ? px : null;
  if (t != null && t > 0) {
    if (t >= cost(v) && t < cost(v + 1)) return Math.round(t);
    if (t < cost(v) && t < ancho) return cost(v) + Math.round(t);
    avisa(t);
    return cost(v);
  }
  if (px > 0) { if (px < ancho) return cost(v) + Math.round(px); avisa(px); }
  return cost(v);
}
// la experiencia de creación que, con su Afinidad (o Lingüista), da ese total: la que deja la misma puntuación
function sinAfinidad(total, m, nivel) {
  if (!(m > 1) || total <= 0) return Math.max(0, total);
  const a = Math.ceil(total / m), b = Math.floor(total / m), da = x => nivel(Math.ceil(x * m));
  return da(a) === nivel(total) ? a : da(b) === nivel(total) ? b : a;
}

/* ---------- hechizos */
const RDO_EN = { alc: { personal: 'Personal', per: 'Personal', touch: 'Toque', eye: 'Ocular', voice: 'Voz', sight: 'Visual', 'arcane-connection': 'Conexión Arcana', arcane: 'Conexión Arcana', arc: 'Conexión Arcana', ac: 'Conexión Arcana' },
  dur: { momentary: 'Momentánea', mom: 'Momentánea', concentration: 'Concentración', conc: 'Concentración', diameter: 'Diámetro', diam: 'Diámetro', sun: 'Solar', ring: 'Anillo', moon: 'Lunar', year: 'Anual' },
  obj: { individual: 'Individuo', ind: 'Individuo', circle: 'Círculo', part: 'Parte', group: 'Grupo', room: 'Sala', structure: 'Estructura', str: 'Estructura', boundary: 'Límite', bound: 'Límite', taste: 'Gusto', touch: 'Tacto', smell: 'Olfato', hearing: 'Oído', sight: 'Vista' } };
const rdo = (k, v) => { const s = txt(v); return s ? RDO_EN[k][tkey(s)] || nombreCanon(k, s) : ''; };
// los del catálogo con un hueco en el nombre, sin él: «El impulso del mago (Forma)»
let HUECO = null, HUECO_DE = null;
function conHueco(C, n) {
  if (HUECO_DE !== C) {
    HUECO_DE = C; HUECO = new Map();
    C.list.forEach(x => [x.n, x.en].concat(x.alias || []).filter(Boolean).forEach(t => { const k = tkey(sinPar(t)); if (k !== tkey(t) && !C.byKey.has(k)) { if (!HUECO.has(k)) HUECO.set(k, new Set()); HUECO.get(k).add(x); } }));
  }
  return [...(HUECO.get(tkey(sinPar(n))) || [])];
}
function hechizoDe(y, F) {
  const o = isObj(y) ? y : { n: y };
  let n = txt(de(o, ...NOM)), tec = arteDe(txt(de(o, 'tec', 'tecnica', 'técnica', 'technique'))), forma = arteDe(txt(de(o, 'forma', 'form')));
  let nivel = num(de(o, 'nivel', 'level')), req = lista(de(o, 'req', 'requisitos', 'requisites')).flatMap(r => String(r).split(/[,/;+]|\sy\s/)).map(r => arteDe(r.replace(/^req(?:uisito)?\.?\s*/i, ''))).filter(Boolean);
  // «ReCo(An) 25» dentro del nombre o en un campo suelto
  const m = /\(?\b(Cr|In|Mu|Pe|Re)\s?(An|Aq|Au|Co|He|Ig|Im|Me|Te|Vi)(?:\s?\(([A-Za-z, ]+)\))?\s*(\d+)?\)?/.exec(n + ' ' + txt(de(o, 'artes', 'arts', 'tf')));
  if (m && (!tec || !forma)) { tec = ART_COR[m[1].toLowerCase()]; forma = ART_COR[m[2].toLowerCase()]; if (m[3]) req = req.concat(m[3].split(/[, ]+/).map(arteDe).filter(Boolean)); if (nivel == null && m[4]) nivel = Number(m[4]); n = n.replace(m[0], '').replace(/[\s,(–-]+$/, '').trim() || n; }
  if (!n) return null;
  const C = hechCat(), mismas = e => (!tec || e.tec === tec) && (!forma || e.forma === forma);
  const L = C.byKey.get(tkey(n)) || C.byKey.get(tkey(sinPar(n))) || [], hu = L.length ? [] : conHueco(C, n).filter(mismas);
  let e = L.find(mismas) || (!tec && !forma ? L[0] : null) || (hu.length === 1 ? hu[0] : null), cand = [];
  const deForma = /\(([^)]*)\)/.exec(n), hueco = hu.length === 1 && deForma && arteDe(deForma[1]);
  if (!e) {
    cand = mejores(n, C.list.filter(mismas), x => [x.n, x.en].concat(x.alias || []), .5);
    if (cand.length && cand[0][1] >= .9 && (!cand[1] || cand[1][1] < cand[0][1])) { e = cand[0][0]; F.avisos.push('El hechizo «' + n + '» se ha leído como «' + e.n + '».'); }
  }
  const nota = txt(de(o, 'nota', 'notas', 'note')), desc = txt(de(o, 'desc', 'descripcion', 'description')), mae = Math.max(0, Math.round(num(de(o, 'maestria', 'maestría', 'dominio', 'mastery')) || 0));
  const fila = c => {
    const x = { n: c ? (hueco && c === e ? c.n.replace(/\([^)]*\)/, '(' + hueco + ')') : c.n) : n, tec: tec || (c ? c.tec : ''), forma: forma || (c ? c.forma : ''), nivel: nivel != null ? nivel : c && String(c.nivel) !== 'Gen' ? c.nivel : '',
      alc: rdo('alc', de(o, 'alc', 'alcance', 'range')) || (c && c.alc) || '', dur: rdo('dur', de(o, 'dur', 'duracion', 'duración', 'duration')) || (c && c.dur) || '', obj: rdo('obj', de(o, 'obj', 'objetivo', 'target')) || (c && c.obj) || '', nota };
    const rq = [...new Set(req)].filter(a => a !== x.tec && a !== x.forma);
    if (rq.length) x.req = rq;
    if (c) x.cat = c.id;
    if (o.ritual === true || /^s[ií]|true|yes$/i.test(txt(o.ritual)) || (c && c.rit)) x.ritual = true;
    if (mae) x.maestria = mae;
    if (desc && !c) x.desc = desc;
    return x;
  };
  const x = fila(e);
  if (!e && cand.length) F.sinCasar.push({ que: 'Hechizo', n, det: [tec, forma, nivel].filter(v => v != null && v !== '').join(' '), x, orig: Object.assign({}, x), cand: cand.slice(0, 6).map(([c]) => ({ t: c.n + ' · ' + c.tec.slice(0, 2) + c.forma.slice(0, 2) + ' ' + c.nivel, v: fila(c) })) });
  if (!e) F.hechPropios++;
  return x;
}

/* ---------- equipo */
const ARMA_EN = [[/\b(long ?sword)\b/i, 'espada larga'], [/\b(short ?sword)\b/i, 'espada corta'], [/\b(great ?sword)\b/i, 'mandoble'], [/\bhatchet\b/i, 'hacha de mano'], [/\b(battle|great) ?axe\b/i, 'gran hacha'], [/\b(throwing axe|axe,? throwing)\b/i, 'hacha arrojadiza'], [/\baxe\b/i, 'hacha'],
  [/\b(long ?spear|pike)\b/i, 'lanza larga'], [/\bshort ?spear\b/i, 'lanza corta'], [/\b(spear|lance)\b/i, 'lanza'], [/\bmace and chain\b/i, 'maza con cadena'], [/\bmace\b/i, 'maza'], [/\bclub\b/i, 'clava'], [/\bcudgel\b/i, 'garrote'], [/\b(quarter)?staff\b/i, 'cayado'], [/\bpole ?arm\b/i, 'arma de asta'],
  [/\bwar ?hammer\b/i, 'martillo de guerra'], [/\bflail\b/i, 'mayal'], [/\bfarm(ing)? implement\b/i, 'herramienta de labranza'], [/\bdagger\b/i, 'daga'], [/\bthrowing knife\b/i, 'cuchillo arrojadizo'], [/\bknife\b/i, 'cuchillo'], [/\bbludgeon\b/i, 'porra'], [/\bgauntlet\b/i, 'guantelete'],
  [/\blong ?bow\b/i, 'arco largo'], [/\bshort ?bow\b/i, 'arco corto'], [/\bcross ?bow\b/i, 'ballesta'], [/\bsling\b/i, 'honda'], [/\bjavelin\b/i, 'jabalina'], [/\bstone\b/i, 'piedra'], [/\bbuckler\b/i, 'rodela'], [/\bround shield\b/i, 'escudo'], [/\bheater shield\b/i, 'escudo'], [/\bkite shield\b/i, 'escudo cometa'], [/\bshield\b/i, 'escudo'],
  [/\bfull\b/i, 'completa'], [/\b(chain ?mail|mail hauberk|hauberk|chain)\b/i, 'cota de malla'], [/\bmetal scale\b/i, 'escamas de metal'], [/\bleather scale\b/i, 'placas de cuero'], [/\bmetal[- ]reinforced leather\b/i, 'cuero reforzado con metal'], [/\bheavy leather\b/i, 'cuero endurecido'], [/\bquilted\b/i, 'armadura acolchada']];
const enEsp = s => ARMA_EN.reduce((t, [re, es]) => t.replace(re, es), String(s || ''));
const cantidad = s => { const m = /^\s*(\d+)\s*[x×]?\s+(.+)$/.exec(s) || /^(.+?)\s*[x×(]\s*(\d+)\)?\s*$/.exec(s); return !m ? [s.trim(), 1] : /^\d+$/.test(m[1]) ? [m[2].trim(), Number(m[1])] : [m[1].trim(), Number(m[2])]; };
function equipoIa(q) {
  if (!isObj(q)) q = typeof q === 'string' ? { objetos: q.split(/[,;\n]+/) } : {};
  const eq = { armas: [], enUso: 0, escudo: null, armadura: null, ropa: {}, mochila: [], dinero: { l: 0, s: 0, d: 0 } };
  const suelto = v => (isObj(v) ? v : { n: v });
  const cifra = (o, ...k) => num(de(o, ...k)) || 0;
  lista(de(q, 'armas', 'weapons')).forEach(y => {
    const o = suelto(y), n = txt(de(o, ...NOM));
    if (!n) return;
    const r = equipoDeLibro('', [enEsp(n)]).armas[0], d = txt(de(o, 'desc', 'nota'));
    if (r) eq.armas.push(Object.assign(r, { n: tkey(n) === tkey(r.t) || enEsp(n) !== n ? r.n : n, d }));
    else if (/escudo|rodela|broquel/i.test(enEsp(n))) { if (!eq.escudo) eq.escudo = equipoDeLibro(enEsp(n)).escudo; }
    else eq.armas.push({ t: '', n, d, hab: 'Un arma', ini: cifra(o, 'ini'), ata: cifra(o, 'ata', 'atq', 'atk'), def: cifra(o, 'def', 'dfn'), dan: cifra(o, 'dan', 'dam'), alc: txt(de(o, 'alcance', 'alc')), fue: null, peso: cifra(o, 'carga', 'peso'), coste: '', ars: '' });
  });
  eq.armas = eq.armas.filter((a, i, L) => !/^(pelea|brawl|fist|puñ|sin armas)/i.test(a.n) || a.t || L.length > 8).slice(0, 8);
  const es = suelto(de(q, 'escudo', 'shield')), esN = txt(de(es, ...NOM));
  if (esN) { const r = equipoDeLibro(/escudo|rodela|broquel/i.test(enEsp(esN)) ? enEsp(esN) : 'escudo ' + esN).escudo; eq.escudo = r ? Object.assign(r, { d: txt(es.desc) }) : eq.escudo; }
  const ar = suelto(de(q, 'armadura', 'armor', 'armour')), arN = txt(de(ar, ...NOM));
  if (arN) {
    const t = enEsp(arN) + (ar.completa === true && !/complet/i.test(arN) ? ' completa' : ''), r = equipoDeLibro(t).armadura || equipoDeLibro('armadura de ' + t).armadura;
    eq.armadura = r ? Object.assign(r, { d: arN }) : { t: '', cob: ar.completa === true ? 'Completa' : 'Parcial', n: arN, d: '', mag: '', prot: cifra(ar, 'prot', 'proteccion', 'protección'), peso: cifra(ar, 'carga', 'peso', 'load'), coste: '', ars: '' };
  }
  lista(de(q, 'objetos', 'otros', 'items', 'mochila')).forEach(y => { const o = suelto(y), [n, c] = cantidad(txt(de(o, ...NOM))); if (n) eq.mochila.push({ n, cant: Math.max(1, Math.round(num(o.cant) || c)), peso: 0, d: txt(o.desc), ars: '' }); });
  return eq.armas.length || eq.escudo || eq.armadura || eq.mochila.length ? eq : null;
}

/* ---------- un personaje de la IA → uno de la web */
const EST = { primavera: 1, spring: 1, verano: 2, summer: 2, otono: 3, autumn: 3, fall: 3, invierno: 4, winter: 4 };
const REINO = [[/^mag/, 'magica'], [/^(feer|fae|fair|had)/, 'feerica'], [/^(div|dom)/, 'divina'], [/^inf/, 'infernal']];
const par2 = v => (isObj(v) ? [num(de(v, ...VAL)), num(de(v, ...PX)), num(de(v, ...TOT))] : [num(v), null, null]);
function convierte(o, donde) {
  const nombre = txt(de(o, 'nombre', 'name'));
  if (!nombre) throw new Error('A un personaje del archivo le falta el nombre.');
  const F = { dudas: lista(de(o, 'dudas', 'doubts')).map(txt).filter(Boolean), avisos: [], sinCasar: [], propias: [], hechPropios: 0, fuente: txt(o.fuente) || donde || '', nombre };
  const tipo = claseDe(txt(de(o, 'clase', 'tipo', 'class', 'type'))), [anioS] = curSeason();
  const p = { nombre, sub: txt(de(o, 'apodo', 'sub', 'epiteto')), tipo, casa: casaDe(txt(de(o, 'casa', 'house'))), jugador: '', activo: true, concepto: txt(de(o, 'concepto', 'concept')) };
  const g = norm(txt(de(o, 'genero', 'género', 'gender', 'sexo')));
  p.genero = /^(f|mujer)/.test(g) ? 'f' : /^(m|h|varon)/.test(g) ? 'm' : /^(n|x|otro)/.test(g) ? 'n' : '';
  const ests = lista(de(o, 'estaciones', 'seasons')).filter(isObj), anio = num(de(o, 'anio', 'año', 'year')) || Math.max(0, ...ests.map(e => num(de(e, 'anio', 'año', 'year')) || 0)) || null, edad = num(de(o, 'edad', 'age')), nac = num(de(o, 'nacimiento', 'born', 'birth'));
  if (nac) p.nacimiento = Math.round(nac);
  else if (edad != null) { p.nacimiento = Math.round((anio || anioS) - edad); if (!anio) F.avisos.push('La ficha dice la edad (' + edad + ') pero no el año: se cuenta desde ' + anioS + ', el de la saga.'); }
  // la ficha es de otro año que la saga: al importarla se elige entre su año de nacimiento y la edad que tenía
  if (p.nacimiento && anio && anio !== anioS && !ests.length) F.edad = { anio, tenia: anio - p.nacimiento, nac: p.nacimiento, anioS };
  const apa = txt(de(o, 'aparenta', 'edadAparente'));
  if (apa) p.aparenta = /^\d+$/.test(apa) ? 'Aparenta ' + apa + ' años' : apa;
  p.car = {}; CHARS.forEach(c => { p.car[c] = 0; });
  const car = de(o, 'caracteristicas', 'características', 'characteristics') || {};
  Object.keys(isObj(car) ? car : {}).forEach(k => { const c = carDe(k), v = num(isObj(car[k]) ? de(car[k], ...VAL) : car[k]); if (c && v != null) p.car[c] = Math.round(v); });
  if (!Object.keys(car).length) F.avisos.push('Sin Características: se quedan todas a 0.');
  const tam = num(de(o, 'tamano', 'tamaño', 'size'));
  if (tam) p.tam = Math.round(tam);
  p.virtudes = vdDe(de(o, 'virtudes', 'virtues'), 'virtud', F);
  p.defectos = vdDe(de(o, 'defectos', 'flaws'), 'defecto', F);
  const mago = tipo === 'Magus' || tipo === 'Aprendiz';
  if (mago && !p.virtudes.some(x => vdFx(x, 'virtud') === 'don')) p.virtudes.unshift({ n: 'El Don', en: 'The Gift', cat: 'Especial', valor: 'Gratuita', nota: 'ArM 68', auto: true });
  p.personalidad = lista(de(o, 'personalidad', 'personality')).map(y => (isObj(y) ? { n: txt(de(y, ...NOM)), v: Math.round(num(de(y, ...VAL)) || 0) } : { n: txt(y).replace(/\s*[+\-−]\s*\d+\s*$/, ''), v: Math.round(num((/[+\-−]\s*\d+\s*$/.exec(txt(y)) || [0])[0]) || 0) })).filter(x => x.n);

  /* Habilidades y Artes: { n, v, xp } de la ficha, y la experiencia de creación cuando ya se sabe su Afinidad */
  const crudas = lista(de(o, 'habilidades', 'abilities', 'skills')).map(y => { const q = isObj(y) ? y : { n: y }, [v, px, tot] = par2(q); return { q, n: txt(de(q, ...NOM)), v, px, tot }; }).filter(x => x.n);
  const totH = sonTotales(crudas, abCost), hab = new Map();
  crudas.forEach(({ q, n, v, px, tot }) => {
    let esp = txt(de(q, 'esp', 'especialidad', 'specialty', 'speciality'));
    // «Profession», especialidad «Apothecary (herbs)»: el oficio, el idioma o el lugar está en la especialidad
    if (esp && /^(craft|profession|manufactura|profesi[oó]n|oficio|area lore|organi[sz]ation lore|(?:living |dead )?language|idioma|lengua(?: viva| muerta)?|conocimiento de (?:área|organizaci[oó]n))$/i.test(n)) {
      const m = /^(.+?)\s*(?:[(\[]\s*(.*?)\s*[)\]])?$/.exec(esp);
      n = (/^craft$/i.test(n) ? 'Manufactura' : /^(profession|oficio)$/i.test(n) ? 'Profesión' : n) + ' (' + m[1] + ')'; esp = m[2] || '';
    }
    const cat0 = catDe(txt(de(q, 'cat', 'categoria', 'category'))), r = habDe(n, cat0), mas = num(de(q, 'mas', 'más', 'bono')) || 0;
    const xp = xpDe(v, px, tot, l => costeHab(r.n, l), totH, t => F.avisos.push(r.n + ' ' + v + ': los ' + t + ' px de la ficha no cuadran con esa puntuación; se deja la puntuación.'));
    const cat = catHab(r.n, r.cat || cat0 || ''), k = claveHab(r.n), ya = hab.get(k);
    if (ya) { if (xp > ya.xp) { ya.xp = xp; ya.v = nivelHab(r.n, xp); } if (!ya.esp) ya.esp = esp; return; }
    hab.set(k, { n: r.n, esp, cat, xp, v: nivelHab(r.n, xp), mas });
    if (!r.sabida && cat === 'Otras') F.habPropias = (F.habPropias || []).concat(r.n);
  });
  lista(de(o, 'reputaciones', 'reputations')).forEach(y => { const q = isObj(y) ? y : { n: y }, n = txt(de(q, ...NOM)), [v, px, tot] = par2(q); if (n) hab.set('rep:' + tkey(n), { n, esp: txt(de(q, 'ambito', 'ámbito', 'tipo', 'type')), cat: 'Reputaciones', xp: xpDe(v == null ? 1 : v, px, tot, abCost, false, () => {}), v: v == null ? 1 : v }); });
  const artes = de(o, 'artes', 'arts') || {}, crudasA = [];
  (Array.isArray(artes) ? artes.map(y => [txt(de(y, ...NOM)), y]) : Object.keys(artes).map(k => [k, artes[k]])).forEach(([k, y]) => { const a = arteDe(k), [v, px, tot] = par2(y); if (a) crudasA.push({ a, v, px, tot }); });
  const totA = sonTotales(crudasA, artCost), art = {};
  crudasA.forEach(({ a, v, px, tot }) => { art[a] = xpDe(v, px, tot, artCost, totA, t => F.avisos.push(a + ' ' + v + ': los ' + t + ' px de la ficha no cuadran con esa puntuación; se deja la puntuación.')); });

  // las estaciones que traiga: su experiencia no se cuenta dos veces
  const estaciones = ests.map(e => {
    const s = de(e, 'est', 'estacion', 'estación', 'season'), est = EST[tkey(s)] || num(s);
    const reparto = lista(de(e, 'reparto', 'px', 'xp')).filter(isObj).map(r => { const t = txt(de(r, 'r', ...NOM)); return { r: t ? temaDe(t) : '', px: Math.round(num(de(r, 'px', 'xp', 'pts', 'v')) || 0) }; }).filter(r => r.r && r.px > 0);
    return { anio: num(de(e, 'anio', 'año', 'year')), est, actividad: txt(de(e, 'actividad', 'activity', 'desc')), nota: txt(e.nota), reparto, origen: 'traspaso' };
  });
  const ganado = new Map();
  estaciones.forEach(e => e.reparto.forEach(r => { const k = artOf(r.r) || claveHab(r.r); ganado.set(k, (ganado.get(k) || 0) + r.px); }));
  p.hab = [...hab.values()].map(x => ({ n: x.n, cat: x.cat, esp: x.esp, base: x.xp }));
  p.artes = {}; ARTS.forEach(a => { p.artes[a] = art[a] || 0; });
  const fx = calc(p, []).fx;
  p.hab.forEach(x => {
    if (x.cat === 'Reputaciones') return;
    const xp = Math.max(0, x.base - (ganado.get(claveHab(x.n)) || 0)), con = (n, cat) => ({ n, cat, esp: x.esp, base: sinAfinidad(xp, multPx(fx, n, cat), px => nivelHab(n, px)) });
    x.base = con(x.n, x.cat).base;
    // la que la web no conoce puede ser un lugar, una lengua o un oficio sin decirlo: se elige en la revisión
    if (tipo !== 'Criatura' && (F.habPropias || []).includes(x.n)) F.sinCasar.push({ que: 'Habilidad', n: x.n, det: '', x, orig: Object.assign({}, x),
      cand: [['un conocimiento de área', 'Conocimientos de área'], ['un conocimiento de organización', 'Conocimientos de Organización'], ['un idioma vivo', 'Idiomas vivos'], ['una lengua muerta', 'Lenguas muertas'], ['una Profesión', 'Profesiones'], ['una Manufactura', 'Manufacturas'], ['una Habilidad Sobrenatural', 'Sobrenaturales']]
        .map(([t, cat]) => ({ s: 'Es ' + t, v: con(cat === 'Profesiones' ? 'Profesión (' + x.n + ')' : cat === 'Manufacturas' ? 'Manufactura (' + x.n + ')' : x.n, cat) })) });
  });
  ARTS.forEach(a => { p.artes[a] = sinAfinidad(Math.max(0, p.artes[a] - (ganado.get(a) || 0)), multPx(fx, a), artLvl); });

  p.hechizos = lista(de(o, 'hechizos', 'spells')).map(y => hechizoDe(y, F)).filter(Boolean);
  const [cv, cp] = par2(de(o, 'confianza', 'confidence'));
  if (cv != null) p.confianza = Math.max(0, Math.round(cv));
  if (cp != null) p.confPts = Math.max(0, Math.round(cp));
  const [iv, ip, it] = par2(de(o, 'informidad', 'distorsion', 'distorsión', 'warping'));
  p.informidad = iv == null && ip == null && it == null ? 0 : xpDe(iv, ip, it, abCost, false, t => F.avisos.push('Informidad ' + iv + ': los ' + t + ' puntos no cuadran; se deja la puntuación.'));
  const dec = de(o, 'decrepitud', 'decrepitude'), lon = de(o, 'longevidad', 'longevity');
  const [dv, dp, dt] = par2(dec), env = { pts: {}, tot: dec == null ? 0 : xpDe(dv, dp, dt, abCost, false, () => {}), rit: null, hist: [] };
  const pc = isObj(dec) ? de(dec, 'porCaracteristica', 'porCaracterística') : null;
  if (isObj(pc)) Object.keys(pc).forEach(k => { const c = carDe(k), v = num(pc[k]); if (c && v > 0) env.pts[c] = Math.round(v); });
  const lb = isObj(lon) ? num(de(lon, 'bono', 'bonus', 'mod', 'v')) : num(lon);
  if (lb) env.rit = { mod: Math.abs(Math.round(lb)) };
  if (env.tot || env.rit || Object.keys(env.pts).length) p.env = env;
  const cic = lista(de(o, 'cicatrices', 'twilightScars')).map(txt).filter(Boolean).join('\n');
  if (cic) p.cicatrices = cic;
  const eq = equipoIa(de(o, 'equipo', 'equipment'));
  if (eq) p.equipo = eq;
  const fam = de(o, 'familiar');
  if (isObj(fam) && txt(de(fam, ...NOM))) p.familiar = { n: txt(de(fam, ...NOM)), poder: num(de(fam, 'poder', 'might')) || 0, tam: num(de(fam, 'tam', 'tamano', 'tamaño', 'size')) || 0, tec: 'Rego', forma: 'Animal', lazos: { oro: num(de(fam, 'oro', 'gold')) || 0, plata: num(de(fam, 'plata', 'silver')) || 0, bronce: num(de(fam, 'bronce', 'bronze')) || 0 }, vis: 0, poderes: [] };
  const des = txt(de(o, 'descripcion', 'descripción', 'description'));
  if (des) p.historia = { descripcion: des };

  if (tipo === 'Criatura') criatura(p, o, hab);

  /* las notas: todo lo que no tiene su casilla */
  const N = [], ap = (t, v) => { const s = Array.isArray(v) ? v.map(y => (isObj(y) ? JSON.stringify(y) : txt(y))).filter(Boolean).join('\n') : isObj(v) ? Object.keys(v).map(k => k + ': ' + (isObj(v[k]) || Array.isArray(v[k]) ? JSON.stringify(v[k]) : txt(v[k]))).join('\n') : txt(v); if (s) N.push((t ? t.toUpperCase() + '\n' : '') + s); };
  ap('', de(o, 'historia', 'history', 'trasfondo')); ap('', de(o, 'notas', 'notes'));
  ap('Sello', de(o, 'sello', 'sigil')); ap('Talismán', de(o, 'talisman', 'talismán')); ap('Laboratorio', de(o, 'laboratorio', 'laboratory')); ap('Vis', o.vis); ap('Objetos mágicos', de(o, 'objetosMagicos', 'objetosMágicos', 'magicItems'));
  if (isObj(lon)) ap('Ritual de longevidad', lon.desc);
  if (isObj(fam)) ap('Familiar', [txt(fam.animal), txt(fam.desc)].filter(Boolean).join('. '));
  const otros = de(o, 'otros', 'others');
  if (isObj(otros)) Object.keys(otros).forEach(k => ap(k, otros[k])); else ap('Otros datos', otros);
  ap('Virtudes y Defectos propios', F.propias.join('\n'));
  const ed = num(o.edicion);
  ap('De dónde viene', [F.fuente ? 'Ficha original: ' + F.fuente : '', ed && ed !== 5 ? ed + '.ª edición' : '', txt(o.jugador) ? 'Jugador: ' + txt(o.jugador) : '', anio ? 'Año de la ficha: ' + anio : ''].filter(Boolean).join('. '));
  ap('Dudas al traspasarla', F.dudas.map(d => '– ' + d).join('\n'));
  p.notas = N.join('\n\n');
  if (ed && ed !== 5) F.avisos.push('Es una ficha de la ' + ed + '.ª edición: revisa Virtudes, Defectos y Habilidades, que no se llaman ni cuentan igual.');
  if (anio && anio > anioS && estaciones.length) F.avisos.push('La ficha va por ' + anio + ' y la saga por ' + anioS + ': las estaciones posteriores se suman cuando lleguen.');

  /* la prueba: ¿da la web las puntuaciones de la ficha? */
  if (tipo !== 'Criatura') {
    const c = calc(p, estaciones.map((e, i) => Object.assign({ _id: 't' + i }, e)), null, true), mal = [];
    ARTS.forEach(a => { const v = artLvl(art[a] || 0), w = artLvl(c.arts[a]); if (v !== w) mal.push(a + ' ' + w + ' (en la ficha, ' + v + ')'); });
    [...hab.values()].forEach(x => { if (x.cat === 'Reputaciones') return; const y = c.hab.find(z => claveHab(z.n) === claveHab(x.n) && z.cat !== 'Reputaciones'), w = y ? nivelHab(y.n, y.xp) : 0; if (w !== x.v) mal.push(x.n + ' ' + w + ' (en la ficha, ' + x.v + ')'); });
    if (mal.length) F.avisos.push('No cuadran con las estaciones que trae: ' + mal.join(', ') + '.');
    F.cuadra = !mal.length;
    F.cuenta = [hab.size, crudasA.length];
  }
  if (F.hechPropios) F.avisos.push(F.hechPropios === 1 ? '1 hechizo no está en los libros de la web: se copia tal cual.' : F.hechPropios + ' hechizos no están en los libros de la web: se copian tal cual.');
  return Object.assign(F, { doc: { formato: FORMATO_PJ, origen: { saga: '', id: '' }, personaje: p, estaciones } });
}
// una Criatura tiene su propia ficha: Poder, ataques y poderes (saga/criaturas.js)
function criatura(p, o, hab) {
  const r = REINO.find(([re]) => re.test(norm(txt(de(o, 'reino', 'realm'))))), poder = Math.max(0, Math.round(num(de(o, 'poder', 'might')) || 0)), n0 = (y, ...k) => Math.round(num(de(y, ...k)) || 0);
  const vd = L => L.map(x => x.n + (x.obj ? ' (' + x.obj + ')' : '')).join(', ');
  p.criatura = { reino: r ? r[1] : '', poder, forma: arteDe(txt(o.forma)), animal: !r && !poder, edad: txt(o.edad), confianza: '', ferocidad: '', aguante: n0(o, 'aguante', 'soak'), fatiga: txt(o.fatiga), carga: '',
    ataques: lista(de(o, 'ataques', 'attacks')).filter(isObj).map(a => ({ n: txt(de(a, ...NOM)), ini: n0(a, 'ini'), ata: n0(a, 'ata', 'atq', 'atk'), def: n0(a, 'def', 'dfn'), dan: n0(a, 'dan', 'dam') })).filter(a => a.n),
    habilidades: [...hab.values()].filter(x => x.cat !== 'Reputaciones').map(x => ({ n: x.n, v: x.v, esp: x.esp })),
    poderes: lista(de(o, 'poderes', 'powers')).filter(isObj).map(a => ({ n: txt(de(a, ...NOM)), coste: n0(a, 'coste', 'cost'), ini: n0(a, 'ini'), forma: arteDe(txt(a.forma)) || txt(a.forma), desc: txt(a.desc) })).filter(a => a.n),
    cualidades: [vd(p.virtudes), vd(p.defectos)].filter(Boolean).join('. Defectos: '), rasgos: p.personalidad.map(x => x.n + ' ' + (x.v > 0 ? '+' : '') + x.v).join(', '), reputaciones: [...hab.values()].filter(x => x.cat === 'Reputaciones').map(x => x.n + ' ' + x.v).join(', '),
    equipo: '', vis: txt(o.vis), apariencia: txt(de(o, 'descripcion', 'descripción')), penBono: 0 };
  p.tam = p.tam || 0; p.penBono = 0; p.hechizos = [];
  p.poder = p.criatura.reino && poder > 0 ? { reino: p.criatura.reino, puntos: poder } : null;
  ['hab', 'artes', 'virtudes', 'defectos', 'personalidad', 'informidad', 'casa'].forEach(k => { delete p[k]; });
}

/* ---------- varios textos (archivos o pegados) → las fichas. leer: leerArchivo de pjfile.js, que limpia lo que llega */
export async function leeFichas(textos, leer) {
  await prepara();
  const fichas = [], errores = [];
  textos.forEach(({ n, t }) => {
    const r = leeJson(t), de_ = n ? '«' + n + '»: ' : '';
    if (r.error) errores.push(de_ + r.error);
    const uno = (d, donde) => {
      if (!isObj(d)) return;
      if (Array.isArray(d.personajes)) { d.personajes.forEach(x => uno(x, donde)); return; }
      if (!d.formato && !de(d, 'nombre', 'name', 'clase', 'class')) return;
      try {
        if (typeof d.formato === 'string' && !d.formato.startsWith('europa-mitica/traspaso/')) { const x = leer(d); fichas.push({ x, nombre: x.p.nombre, dudas: [], avisos: [], sinCasar: [], propia: true, fuente: n || '' }); return; }
        const F = convierte(d, donde);
        F.x = leer(F.doc); delete F.doc;
        // (lo que se elige en la revisión se cambia en lo que se va a crear)
        F.sinCasar.forEach(s => { const L = s.que === 'Hechizo' ? 'hechizos' : s.que === 'Habilidad' ? 'hab' : s.que === 'Virtud' ? 'virtudes' : 'defectos'; s.donde = L; s.is = (F.x.p[L] || []).map((y, i) => (y.n === s.orig.n && y.valor === s.orig.valor && y.nivel === s.orig.nivel ? i : -1)).filter(i => i >= 0); });
        fichas.push(F);
      } catch (e) { errores.push(de_ + e.message); }
    };
    const antes = fichas.length + errores.length;
    r.docs.forEach(d => (Array.isArray(d) ? d.forEach(x => uno(x, n)) : uno(d, n)));
    if (!r.error && fichas.length + errores.length === antes) errores.push(de_ + 'No trae ningún personaje.');
  });
  return { fichas, errores };
}

/* ---------- la revisión: qué trae cada ficha, qué no ha casado y qué mirar; y crear las elegidas.
   o: { pnj: true|false|undefined (se pregunta, si es el máster), crear(x, pnj, lugar: la alianza elegida) → id, hecho(ids) } */
const chip = (n, uno, varios) => (n ? h('span', { class: 'tr-chip', text: n + ' ' + (n === 1 ? uno : varios) }) : null);
const pliego = (tit, L, abierto, clase) => (L.length ? h('details', { class: 'tr-d ' + (clase || ''), open: abierto ? true : null }, [h('summary', { text: tit }), h('ul', null, L)]) : null);
export function revisa(r, o) {
  const caja = h('div', { class: 'tr-rev' });
  r.errores.forEach(e => caja.appendChild(h('p', { class: 'note warn', role: 'alert', text: e })));
  if (!r.fichas.length) return caja;
  let pnj = !!o.pnj;
  const sel = new Set(r.fichas), go = h('button', { type: 'button', class: 'btn' });
  const pinta = () => { go.disabled = !sel.size; go.textContent = sel.size === 1 ? 'Importar ' + [...sel][0].nombre : 'Importar ' + sel.size + ' personajes'; };
  const hechas = new Map();
  caja.appendChild(h('ul', { class: 'tr-fichas' }, r.fichas.map(F => {
    const p = F.x.p, c = p.criatura, repe = Object.keys(S.pj).filter(k => tkey(S.pj[k].nombre) === tkey(p.nombre)).length;
    const li = h('li', { class: 'tr-f' });
    const ck = h('input', { type: 'checkbox', checked: true, onchange: () => { if (ck.checked) sel.add(F); else sel.delete(F); li.classList.toggle('no', !ck.checked); pinta(); } });
    const na = ARTS.filter(a => numv((p.artes || {})[a]) > 0).length;
    li.append(h('label', { class: 'tr-cab' }, [ck, h('span', { class: 'tr-n' }, [h('b', { text: p.nombre }), h('small', { text: [p.tipo, p.casa, p.nacimiento ? 'nacido en ' + p.nacimiento : '', F.fuente].filter(Boolean).join(' · ') })])]),
      h('div', { class: 'tr-chips' }, [chip((p.virtudes || []).length, 'Virtud', 'Virtudes'), chip((p.defectos || []).length, 'Defecto', 'Defectos'), chip((c ? c.habilidades : p.hab || []).length, 'Habilidad', 'Habilidades'), chip(na, 'Arte', 'Artes'), chip((p.hechizos || []).length, 'hechizo', 'hechizos'),
        c ? chip(c.poderes.length, 'poder', 'poderes') : null, chip(F.x.estaciones.length, 'estación', 'estaciones'), F.cuadra ? h('span', { class: 'tr-chip ok', text: '✓ Puntuaciones comprobadas' }) : null].filter(Boolean)));
    const cas = F.sinCasar.map((s, i) => {
      const lbl = s.que + ' «' + s.n + '»' + (s.det ? ' · ' + s.det : '');
      if (!s.cand.length) return h('li', null, [lbl + ': no está en la web, se copia tal cual.']);
      const id = 'tr-c-' + tkey(p.nombre) + '-' + i;
      return h('li', { class: 'tr-cas' }, [h('label', { for: id, text: lbl }), h('select', { id, onchange: ev => { const v = ev.target.value === '' ? s.orig : s.cand[Number(ev.target.value)].v; s.is.forEach(k => { p[s.donde][k] = Object.assign({}, v); }); } },
        [h('option', { value: '', text: 'Dejarlo como está' })].concat(s.cand.map((k, j) => h('option', { value: String(j), text: k.s || 'Es «' + k.t + '»' }))))]);
    });
    const li_ = t => h('li', { text: t }), E = F.edad;
    if (E) {
      const op = [[E.tenia + ' años, como en la ficha', E.anioS - E.tenia], [E.anioS - E.nac + ' años: nació en ' + E.nac, E.nac]], g = h('div', { class: 'seg-g', role: 'group', 'aria-label': 'Edad de ' + p.nombre + ' en la saga' });
      g.append(...op.map(([t, nac]) => h('button', { type: 'button', class: 'seg', 'aria-pressed': String(p.nacimiento === nac), onclick: ev => { p.nacimiento = nac; g.querySelectorAll('.seg').forEach(z => z.setAttribute('aria-pressed', String(z === ev.currentTarget))); } }, t)));
      li.appendChild(h('div', { class: 'tr-edad' }, [h('p', { class: 'fh', text: 'La ficha es de ' + E.anio + ' y la saga va por ' + E.anioS + '. ¿Qué edad tiene?' }), g]));
    }
    li.append(...[pliego('Nombres sin emparejar (' + cas.length + ')', cas, true, 'cas'), pliego('Dudas de la IA (' + F.dudas.length + ')', F.dudas.map(li_), true, 'duda'),
      pliego('Avisos (' + F.avisos.length + ')', F.avisos.map(li_), false)].filter(Boolean));
    if (repe) li.appendChild(h('p', { class: 'note warn', text: 'Ya hay ' + (repe === 1 ? 'un personaje' : repe + ' personajes') + ' con ese nombre en la saga: tendrás los dos.' }));
    if (F.x.malas) li.appendChild(h('p', { class: 'note warn', text: (F.x.malas === 1 ? 'Una estación no se importa' : F.x.malas + ' estaciones no se importan') + ': sin año o estación válidos, o repetidas.' }));
    hechas.set(F, li);
    return li;
  })));
  const eligePnj = o.pnj === undefined && S.owner === true ? h('div', { class: 'seg-g', role: 'group', 'aria-label': 'Se crean como' }, [['Personajes', false], ['PNJ', true]].map(([t, v]) => {
    const b = h('button', { type: 'button', class: 'seg', 'aria-pressed': String(pnj === v), onclick: () => { pnj = v; b.parentNode.querySelectorAll('.seg').forEach(z => z.setAttribute('aria-pressed', String(z === b))); } }, t);
    return b;
  })) : null;
  // una alianza para todos los que se importen
  let lugar = nombrePrincipal();
  const alianza = desplegables(h('div', null, field('Alianza', selAlianza(lugar, v => { lugar = v; }))));
  go.addEventListener('click', async () => {
    go.disabled = true;
    const ids = [];
    for (const F of [...sel]) {
      go.textContent = 'Importando ' + F.nombre + '…';
      const pid = await o.crear(F.x, pnj, lugar);
      if (!pid) break;
      ids.push(pid); sel.delete(F);
      const li = hechas.get(F);
      li.className = 'tr-f hecha';
      li.replaceChildren(h('a', { href: '#pj--' + pid, class: 'tr-ok' }, [h('b', { text: '✓ ' + F.nombre }), h('small', { text: 'Abrir su ficha' })]));
    }
    pinta();
    if (!sel.size) go.hidden = alianza.hidden = true;
    if (ids.length && o.hecho) o.hecho(ids, !sel.size);
  });
  pinta();
  caja.appendChild(h('div', { class: 'tr-pie' }, [eligePnj, alianza, go].filter(Boolean)));
  return caja;
}
