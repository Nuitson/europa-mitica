/* Creación de personajes: el compendio de virtudes y defectos y las reglas de creación. */
import { artOf, ARTS, ARTS_F, ARTS_T, DATA, DOCS, esc, h, norm } from '../base.js';
import { ABIL_STD, CASAS, CAT_OF, catOficio, CHARS, claveHab, KEYP, S, tkey, VD_CATS } from '../saga/state.js';
import { acelerada, nivelHab, abCost, abLvl, maeIni, afHab, afXp, artLvl, calc, curSeason, guessCat, multPx, numv, sgn } from '../saga/rules.js';
import { GEN_F } from './generos.js';

/* ---------- the character's grammatical gender (pj.genero: 'm', 'f' or 'n'; none means the compendium's masculine).
   The neutral form is inclusive Spanish in -e, taken from the feminine word by word: -a → -e, -ca → -que, -ga → -gue */
const GENERO = [['m', 'Masculino'], ['f', 'Femenino'], ['n', 'Neutro']];
const GENERO_TXT = { m: 'masculino', f: 'femenino', n: 'neutro' };
function neutroDe(m, f) {
  const mw = m.split(' '), fw = f.split(' ');
  if (mw.length !== fw.length) return f;
  return fw.map((w, i) => w === mw[i] ? w : w.replace(/ca(s?)$/, 'que$1').replace(/ga(s?)$/, 'gue$1').replace(/a(s?)$/, 'e$1')).join(' ');
}
// tkey of every form → {m, f, n}: the masculine of the compendium, the feminine and the neutral
const GEN = new Map();
Object.keys(GEN_F).forEach(m => {
  const v = GEN_F[m], f = Array.isArray(v) ? v[0] : v, n = Array.isArray(v) ? v[1] : neutroDe(m, f);
  const e = { m: m, f: f, n: n };
  [m, f, n].forEach(w => { if (!GEN.has(tkey(w))) GEN.set(tkey(w), e); });
});
/* a virtue's or flaw's name in the character's gender, whichever form it was written in («Compasiva» → «Compasive» for
   neutral); without a gender, the name as it is written */
function vdGen(name, g) {
  const s = String(name || '');
  const e = g && GEN.get(tkey(s));
  if (!e) return s;
  return g === 'f' ? e.f : g === 'n' ? e.n : e.m;
}

/* ================================================================== CREACIÓN DE PERSONAJES
   Rules of ArM5 character creation, checked live in the editor. Sources: ArM5 core, chapters 3 and 4 (Project Redcap's open
   text); Apprentices, chapter 2, for characters still in apprenticeship; the saga's own Excel template
   for the childhood packages. Virtues and flaws are picked from the compendium in drop-downs; the ones
   whose rule the page knows (Puissant, Affinity, Great/Poor Characteristic, and the statuses and virtues
   that grant experience or open restricted Abilities) change the sheet and the budget directly. */
const CLASE = { Magus: 'mago', Aprendiz: 'aprendiz', 'Compañero': 'companero', Grog: 'grog', Otro: 'otro' };
const CLASE_TXT = { mago: 'un mago', aprendiz: 'un aprendiz', companero: 'un compañero', grog: 'un grog', otro: 'este personaje' };
const CHAR_COST = { '-3': -6, '-2': -3, '-1': -1, '0': 0, '1': 1, '2': 3, '3': 6 };
const DRAFT_KEY = KEYP + 'pj-nuevo';
const vdPts = v => v === 'Mayor' ? 3 : v === 'Menor' ? 1 : 0;
const isMagic = cls => cls === 'mago' || cls === 'aprendiz';
const PRESETS = () => (DATA.creacion && DATA.creacion.infancias) || [];
/* virtues and flaws whose rules the page applies, by their original (English) name, or the Spanish one when the compendium has none */
const FX = {
  'the-gift': 'don', 'el-don': 'don', 'hermetic-magus': 'magus', 'improved-characteristics': 'carMas', 'weak-characteristics': 'carMenos',
  'great-characteristic': 'carGrande', 'poor-characteristic': 'carPobre', 'wealthy': 'rico', 'poor': 'pobre', 'privileged-upbringing': 'crianza',
  'warrior': 'guerrero', 'educated': 'instruido', 'educated-islamic': 'instruidoIsl', 'educated-hebrew': 'instruidoHeb',
  'skilled-parens': 'maestro', 'weak-parens': 'malMaestro', 'arcane-lore': 'arcano', 'well-traveled': 'trotamundos', 'mastered-spells': 'dominados',
  'magister-in-artibus': 'magister', 'redcap': 'redcap', 'feral-upbringing': 'feral', 'custos': 'custos',
  // Lords of Men, Art & Academe, Realms of Power: Infernal and Divine: the ones that bring extra px at character generation
  'falconer': 'cetrero', 'marshal': 'mariscal', 'master-of-kennels': 'perreras', 'baccalaureus': 'bachiller', 'cathedral-school-master': 'escuelaCat',
  'doctor-in-faculty': 'doctorFac', 'herbalism': 'herbolario', 'physician-of-salerno': 'salerno', 'mentored-by-demons': 'demonios',
  'rosh-beth-din': 'rosh', 'shadchan': 'shadjan', 'zahid': 'zahid', 'perfectus-perfecta': 'perfecto',
  'linguist': 'linguista', 'linguista': 'linguista',
  'affinity-with-ability': 'afHab', 'affinity-with-art': 'afArte', 'puissant-ability': 'manaHab', 'puissant-art': 'manaArte',
  // the Magic Resistance against one Form (resistencia.js takes them off its total)
  'flawed-parma-magica': 'parmaMitad', 'parma-magica-defectuosa': 'parmaMitad', 'limited-magic-resistance': 'resSinForma', 'resistencia-magica-limitada': 'resSinForma'
};
/* the ones that apply to something the player chooses: an Ability, an Art, a Form or a Characteristic */
const FX_OBJ = { afHab: 'hab', manaHab: 'hab', afArte: 'art', manaArte: 'art', carGrande: 'car', carPobre: 'car', parmaMitad: 'forma', resSinForma: 'forma' };
const FX_GENERIC = { afHab: 'Affinity with Ability', afArte: 'Affinity with Art', manaHab: 'Puissant (Ability)', manaArte: 'Puissant Art' };
/* the brackets of a name that the player fills in: «(Reino) estigmático», «Vulnerable a (Forma)», «Inofensivo para
   (Seres)»… A list for the ones the page knows (realm, Form, Technique, Ability, Characteristic, House), a typed word
   for the rest. Brackets that name a fixed variant («(Tribunal del Rin)», «(Zmey)», «(Islámico)») are not choices. */
const REINOS = [['Magia', 'Magia'], ['Feérico', 'Feérico'], ['Dominio', 'Dominio (divino)'], ['Infernal', 'Infernal']];
const SLOT_KIND = { reino: 'reino', forma: 'forma', tecnica: 'tec', habilidad: 'hab', arte: 'art', caracteristica: 'car', casa: 'casa',
  tipo: 'txt', seres: 'txt', ser: 'txt', 'ser-magico': 'txt', terreno: 'txt', 'tipo-de-terreno': 'txt', 'de-un-terreno': 'txt', pnj: 'txt', pj: 'txt',
  'signo-planeta': 'txt', 'signo-o-planeta': 'txt', pecado: 'txt', gremio: 'txt', facultad: 'txt', mercancia: 'txt', enemigo: 'txt', rol: 'txt', 'tipo-habilidad': 'txt' };
const SLOT_TXT = { reino: 'el reino', forma: 'la Forma', tec: 'la Técnica', hab: 'la habilidad', art: 'el Arte', car: 'la característica', casa: 'la casa' };
/* what the page does with each one (shown under the row) */
const FX_TXT = {
  don: 'Obligatoria y gratuita para magos y aprendices.',
  afHab: 'La página multiplica por 1,5 los px de la habilidad elegida (al crearlo y en cada estación) y le deja pasar 2 del límite por edad.',
  afArte: 'La página multiplica por 1,5 los px del Arte elegido, al crearlo y en cada estación.',
  linguista: 'La página suma un cuarto (×1,25) a los px de todos los idiomas vivos y lenguas muertas, al crearlo y en cada estación.',
  manaHab: 'Suma +2 a la habilidad elegida en la ficha.',
  manaArte: 'Suma +3 al Arte elegido en la ficha y en los totales de lanzamiento y laboratorio.',
  carGrande: 'Sube un punto la característica elegida, que ya debe estar en +3.',
  carPobre: 'Baja un punto la característica elegida, que ya debe estar en −3.',
  parmaMitad: 'La Parma Mágica cuenta la mitad en la Resistencia Mágica contra la Forma elegida.',
  resSinForma: 'La Forma elegida no suma su puntuación a la Resistencia Mágica.',
  carMas: 'Da 3 puntos más para características.', carMenos: 'Quita 3 puntos de características.',
  rico: 'Vida posterior a 20 px por año en vez de 15.', pobre: 'Vida posterior a 10 px por año en vez de 15.',
  crianza: 'Suma 50 px (habilidades generales, académicas o marciales) y permite las académicas y marciales.',
  guerrero: 'Suma 50 px para habilidades marciales y las permite.', instruido: 'Suma 50 px para Latín y Artes Liberales y permite las académicas.',
  arcano: 'Suma 50 px para habilidades arcanas y las permite.', trotamundos: 'Suma 50 px al presupuesto.',
  dominados: 'Da 50 px para la maestría de hechizos.', magister: 'Suma 240 px (8 años × 30) para habilidades académicas o Enseñanza.',
  redcap: 'Sus 15 años de formación dan 20 px por año en vez de 15 (300 en total) y permite académicas, arcanas y marciales.',
  maestro: 'El aprendizaje da 60 px y 30 niveles de hechizo más.', malMaestro: 'El aprendizaje da 60 px y 30 niveles de hechizo menos.',
  feral: 'Sin lengua materna: la infancia da sus 120 px a otras habilidades.'
};
/* restricted Abilities at creation (ArM5 p. 31): magi always; anyone else needs one of these virtues or flaws */
const G_RESTR = ['Marciales', 'Académicas', 'Arcanas'];
const ACCESS = {
  'knight': ['Marciales'], 'mercenary-captain': ['Marciales'], 'branded-criminal': ['Marciales'], 'outlaw': ['Marciales'], 'outlaw-leader': ['Marciales'],
  'brother-knight': ['Marciales', 'Académicas'], 'warrior': ['Marciales'],
  'mendicant-friar': ['Académicas'], 'priest': ['Académicas'], 'religious': ['Académicas'], 'clerk': ['Académicas'], 'magister-in-artibus': ['Académicas'], 'magister-in-medicina': ['Académicas'],
  'educated': ['Académicas'], 'educated-islamic': ['Académicas'], 'educated-hebrew': ['Académicas'],
  'baccalaureus': ['Académicas'], 'cathedral-school-master': ['Académicas'], 'doctor-in-faculty': ['Académicas'], 'rosh-beth-din': ['Académicas'],
  'marshal': ['Marciales'], 'master-of-kennels': ['Marciales'],
  'arcane-lore': ['Arcanas'], 'privileged-upbringing': ['Académicas', 'Marciales'],
  'failed-apprentice': G_RESTR, 'redcap': G_RESTR,
  // social statuses whose text opens a whole group
  'guild-dean': ['Académicas'], 'senior-master': ['Académicas'], 'guild-master': ['Académicas'], 'venditor': ['Académicas'], 'archieunuch': ['Académicas'],
  'eunuch': ['Académicas'], 'beadle': ['Académicas'], 'town-magistrate': ['Académicas'], 'alim': ['Académicas'], 'brother-chaplain': ['Académicas'],
  'mazdean-priest': ['Académicas'], 'templar-administrator': ['Académicas'], 'alfaqui': ['Académicas'], 'doctor': ['Académicas'], 'qadi': ['Académicas'],
  'troubadour-trobairitz': ['Académicas'], 'notary': ['Académicas'], 'perfectus': ['Académicas'], 'bureaucrat': ['Académicas'], 'eastern-priest': ['Académicas'],
  'failed-monk-nun': ['Académicas'],
  'almogavar': ['Marciales'], 'amazon': ['Marciales'], 'lasiq': ['Marciales'], 'almogaten': ['Marciales'], 'turb-trained': ['Marciales'], 'emir': ['Marciales'],
  'mamluk': ['Marciales'], 'brother-sergeant': ['Marciales'], 'fida-i': ['Marciales'], 'saqaliba': ['Marciales'],
  'milites': ['Marciales', 'Académicas'], 'amazon-sorceress': ['Marciales', 'Arcanas'], 'mustajib': ['Académicas', 'Arcanas'], 'sahir': ['Académicas', 'Arcanas']
};
/* single restricted Abilities some statuses open, without their whole group */
const ACCESS_HAB = {
  'jurist': ['Latín', 'Artes Liberales', 'Ley civil y canónica', 'Derecho civil y canónico'],
  'lupus-the-wolf': ['Latín', 'Artes Liberales'], 'simple-student': ['Latín', 'Artes Liberales'], 'university-grammar-teacher': ['Latín', 'Artes Liberales'],
  'sufi': ['Teología Islámica', 'Derecho Islámico', 'Con. divino', 'Conocimiento del Dominio'],
  'mamluk': ['Teología Islámica'], 'saqaliba': ['Teología Islámica'],
  'falconer': ['Latín'], 'marshal': ['Latín'], 'master-of-kennels': ['Latín'],
  'custos': ['Latín'] // spoken Latin with Martial or Arcane too
};
// second names of an Ability listed above: they count, but are not said twice
const HAB_ALIAS = ['Derecho civil y canónico', 'Conocimiento del Dominio'];
// statuses that open one group only, chosen by the player (stored in obj)
const TRES = ['Académicas', 'Arcanas', 'Marciales'];
const ELIGE = { 'wise-one': ['Académicas', 'Arcanas'], 'custos': TRES, 'templar-specialist': TRES };
// what a virtue or flaw opens; «eunuch» is also a General flaw, which opens nothing
function accesoDe(x, clase) {
  const k = vdKeyOf(x, clase), no = k === 'eunuch' && clase !== 'virtud';
  const g = (!no && ACCESS[k]) || [], hab = (!no && ACCESS_HAB[k]) || [], op = ELIGE[k];
  if (!op) return { g: g, hab: hab };
  const el = op.find(v => tkey(v) === tkey(x.obj || ''));
  return el ? { g: [el], hab: hab } : { g: [], hab: hab, elige: op };
}
const G_TXT = { Marciales: 'marciales', 'Académicas': 'académicas', Arcanas: 'arcanas' };
const G_HOW = { Marciales: 'Guerrero, Caballero, Capitán mercenario o Infancia Privilegiada', 'Académicas': 'Instruido, Letrado, Sacerdote, Religioso, Magister in Artibus o Infancia Privilegiada', Arcanas: 'Conocimiento arcano, Sabio, Aprendiz Fracasado o Boina Roja' };

/* ---------- the compendium as an index */
// the saga's own virtues and flaws (virtudes/{id}, in S.vd) join the shared compendium as one more book, «Propias de la
// saga»; they live in this saga alone. Each snapshot of them is a new object, so the index is built again when they change
const PROPIAS = 'Propias de la saga';
/* what a virtue does, as tags (the «Etiquetas» column of the compendium, made by herramientas/etiquetas_virtudes.py and
   editable there by an administrator; the saga's own carry them in x.tags) */
const VD_ETQ = ['Mejora combate', 'Mejora magia', 'Artes', 'Mejora del laboratorio', 'Mejora del estudio', 'Reparto px', 'Multiplicador de px',
  'Desbloqueo reparto', 'Mejoras sociales', 'Mejora al subterfugio', 'Mejora de la artesanía'];
const etqDe = v => (Array.isArray(v) ? v : String(v || '').split(/\s*[·,;]\s*/)).map(t => String(t || '').trim()).filter(Boolean)
  .map(t => VD_ETQ.find(c => norm(c) === norm(t)) || t);
// the tags as small labels, each with its colour (css: .vd-etq)
const ETQ_CLS = { 'Mejora combate': 'com', 'Mejora magia': 'mag', 'Artes': 'art', 'Mejora del laboratorio': 'lab', 'Mejora del estudio': 'est',
  'Reparto px': 'px', 'Multiplicador de px': 'mul', 'Desbloqueo reparto': 'des', 'Mejoras sociales': 'soc', 'Mejora al subterfugio': 'sub', 'Mejora de la artesanía': 'arte' };
const etqChips = tags => (tags && tags.length ? h('div', { class: 'vd-etq', 'aria-label': 'Qué hace' }, tags.map(t => h('span', { class: 'etq ' + (ETQ_CLS[t] || 'otra'), text: t }))) : null);
let VD_IDX = null;
const vdReset = () => { VD_IDX = null; }; // an administrator edited the compendium: the index is built again on the next use
function vdIndex() {
  const own = S.vd || {};
  if (VD_IDX && VD_IDX.own === own) return VD_IDX;
  VD_IDX = { own: own, list: [], byKey: new Map(), core: [], canon: new Map(), cats: { virtud: [], defecto: [] } };
  Object.keys(VD_OPTS).forEach(k => { delete VD_OPTS[k]; }); // the options point at places in the list
  function add(e) {
    if (!String(e.n || '').trim()) return;
    e.i = VD_IDX.list.length;
    const ge = GEN.get(tkey(e.n));
    e.tags = etqDe(e.tags);
    e.key = norm([e.n, e.en, e.cat, e.desc, e.resumen].concat(e.tags, ge ? [ge.f, ge.n] : []).join(' ')); // «compasiva» finds «Compasivo»
    e.core = e.libro === 'Core Rulebook';
    // one option per virtue: the same rule from several books (or two Spanish names of it) shows once, from the core book if it is there;
    // the saga's own are always apart
    e.dk = e.propia ? 'propia|' + e.propia : e.clase + '|' + tkey(e.en || e.n) + '|' + e.valor + '|' + tkey(e.cat);
    VD_IDX.list.push(e);
    if (e.core) VD_IDX.core.push(e);
    const c = VD_IDX.canon.get(e.dk);
    if (!c || (e.core && !c.core)) VD_IDX.canon.set(e.dk, e);
    if (e.cat && !VD_IDX.cats[e.clase].includes(e.cat)) VD_IDX.cats[e.clase].push(e.cat);
    [tkey(e.n), e.en ? 'en:' + tkey(e.en) : null].forEach(k => {
      if (!k) return;
      const kk = k + '|' + e.clase;
      if (!VD_IDX.byKey.has(kk)) VD_IDX.byKey.set(kk, []);
      VD_IDX.byKey.get(kk).push(e);
    });
  }
  const doc = DOCS['virtudes-defectos'];
  if (doc) doc.sheets.slice(0, 2).forEach((s, si) => s.blocks.forEach(b => {
    if (b.t !== 'table') return;
    b.rows.forEach(r => add({ clase: si === 0 ? 'virtud' : 'defecto', n: r[0], en: r[1] || '', cat: r[2] || '', valor: r[3] || '', libro: r[4] || '', pag: r[5] || '', resumen: r[6] || '', desc: r[7] || r[6] || '', tags: r[8] || '' })); // r[6] = Resumen, r[7] = Descripción (el texto del libro, si lo hay), r[8] = Etiquetas
  }));
  Object.keys(own).sort().forEach(id => {
    const x = own[id];
    if (!x || (x.clase !== 'virtud' && x.clase !== 'defecto')) return;
    add({ clase: x.clase, n: String(x.n || '').trim(), en: '', cat: String(x.cat || ''), valor: String(x.valor || ''), libro: PROPIAS, pag: '', desc: String(x.desc || ''), tags: x.tags || [], propia: id, autor: x.autor || null });
  });
  // the feminine and neutral forms find the same entries as the masculine: «Compasiva» written by hand is «Compasivo»
  GEN.forEach((g, k) => ['virtud', 'defecto'].forEach(cl => {
    const arr = VD_IDX.byKey.get(tkey(g.m) + '|' + cl);
    if (arr && !VD_IDX.byKey.has(k + '|' + cl)) VD_IDX.byKey.set(k + '|' + cl, arr);
  }));
  // names the compendium used to have (before they were matched to the Spanish books): sheets that still use them find the entry
  const al = (doc && doc.alias) || {};
  Object.keys(al).forEach(old => ['virtud', 'defecto'].forEach(cl => {
    const arr = VD_IDX.byKey.get(tkey(al[old]) + '|' + cl), k = tkey(old) + '|' + cl;
    if (arr && !VD_IDX.byKey.has(k)) VD_IDX.byKey.set(k, arr);
  }));
  const ord = c => { const i = VD_CATS.indexOf(c); return i < 0 ? 99 : i; };
  Object.values(VD_IDX.cats).forEach(l => l.sort((a, b) => ord(a) - ord(b) || a.localeCompare(b, 'es')));
  return VD_IDX;
}
/* the same name can exist as a major and a minor version: the value decides; otherwise core book, minor first */
function vdFind(name, clase, valor) {
  if (!name) return null;
  const idx = vdIndex(), k = tkey(name);
  const arr = idx.byKey.get(k + '|' + clase) || idx.byKey.get('en:' + k + '|' + clase);
  if (!arr) return null;
  return (valor && arr.find(e => e.valor === valor)) || arr.find(e => e.core && e.valor === 'Menor') || arr.find(e => e.core) || arr.find(e => e.valor === 'Menor') || arr[0];
}
function vdEntry(x, clase) { return x ? vdFind(x.en, clase, x.valor) || vdFind(x.n, clase, x.valor) : null; }
const vdKeyOf = (x, clase, e) => { e = e === undefined ? vdEntry(x, clase) : e; return tkey((e && e.en) || x.en || (e && e.n) || x.n); };
const vdNota = e => e ? (e.propia ? 'Propia de la saga' : e.pag || (e.core ? '' : e.libro)) : '';
const bookAbbr = e => e.propia ? 'propia de la saga' : (String(e.pag || '').split(/\s+/)[0] || e.libro || '').replace(/[,;]$/, '');
/* older sheets name the target inside the virtue: «Afinidad con Vim», «Maña con Concentración» */
function legacyObj(name) {
  const m = String(name || '').trim().match(/^(afinidad|ma[ñn]a)\s+con\s+\(?\s*([^()]+?)\s*\)?$/i);
  if (!m || /^(habilidad|arte|competencia)$/i.test(m[2])) return null;
  const art = artOf(m[2]), mana = /^ma/i.test(m[1]);
  return { fx: art ? (mana ? 'manaArte' : 'afArte') : (mana ? 'manaHab' : 'afHab'), obj: art || m[2] };
}
function vdFx(x, clase) {
  if (!x || !String(x.n || x.en || '').trim()) return null;
  const e = vdEntry(x, clase);
  const f = FX[vdKeyOf(x, clase, e)];
  if (f) return f;
  if (!e && clase === 'virtud') { const L = legacyObj(x.n); if (L) return L.fx; }
  return null;
}
/* what a Maña, Afinidad or Característica Notable/Mediocre applies to ('' while the player has not chosen) */
function vdTarget(x, f) {
  const kind = FX_OBJ[f];
  if (!kind) return '';
  let o = String(x.obj || '').trim();
  if (!o) { const L = legacyObj(x.n); if (L && FX_OBJ[L.fx] === kind) o = L.obj; }
  if (!o && kind !== 'hab') { const words = tkey(x.nota || '').split('-'); o = (kind === 'art' ? ARTS : CHARS).find(a => words.includes(tkey(a))) || ''; }
  // the Form, also when it was only written in the note or in the name («Resistencia Mágica Limitada con Vim»)
  if (kind === 'forma') { const words = tkey([o, x.detalle, x.nota, x.n].filter(Boolean).join(' ')).split('-'); return ARTS_F.find(a => tkey(a) === tkey(o)) || ARTS_F.find(a => words.includes(tkey(a))) || ''; }
  if (!o) return '';
  if (kind === 'art') return artOf(o) || '';
  if (kind === 'car') return CHARS.find(c => tkey(c) === tkey(o)) || '';
  return o;
}
/* status virtues that grow into another one: the apprentice who passes the Gauntlet becomes a magus (and, in the Rhine
   Tribunal, a journeyman, then a master, then an archmage). By the original name: [the next one, the button, the note] */
const EVOLVE = {
  'apprentice': ['Hermetic Magus', 'Superar el guantelete', 'Superó el guantelete'],
  'apprentice-rhine-tribunal': ['Journeyman (Rhine Tribunal)', 'Superar el guantelete', 'Superó el guantelete'],
  'journeyman-rhine-tribunal': ['Master (Rhine Tribunal)', 'Hacerse maestro', 'Se hizo maestro'],
  'master-rhine-tribunal': ['Archmage (Rhine Tribunal)', 'Hacerse archimago', 'Se hizo archimago']
};
function vdEvolve(x, clase) {
  if (clase !== 'virtud' || !x || !String(x.n || '').trim()) return null;
  const e = vdEntry(x, 'virtud');
  // «Aprendiz hermético» written by hand is the compendium's «Aprendiz»
  const ev = EVOLVE[tkey(e ? (e.en || e.n) : (x.en || x.n))] || (tkey(x.n) === 'aprendiz-hermetico' ? EVOLVE.apprentice : null);
  const to = ev && vdFind(ev[0], 'virtud');
  return to ? { to: to, label: ev[1], nota: ev[2], magus: ev[0] === 'Hermetic Magus' } : null;
}
/* virtues and flaws that come with others at no cost, by the original name of the one that grants them (plus «|value»
   when only one version grants). Each grant: c, its class; en, the original name, or the names to choose from; or, with no
   names, cat and valor narrow the list to choose from (libre: any of that class). obj fills its bracket, nota adds to its note;
   opc: the book says it «may» be taken. Each one is added as Gratuita with por (the reference of the one that grants it) and
   og (which grant it is), and shown under it */
const GRANTS = {
  'virtud:mythic-blood-zmey': [{ c: 'virtud', en: ['Minor Magical Focus'], nota: 'Tormentas' }, { c: 'defecto', en: ['Meddler', 'Lecherous', 'Proud'], valor: 'Menor' }],
  'virtud:hyperborean-descent|Mayor': [{ c: 'virtud', en: ['Hyperborean Descent'], valor: 'Menor' }, { c: 'defecto', en: ['Dutybound'], nota: 'Código de Apolo' }],
  'virtud:faerie-doctor': [{ c: 'virtud', en: ['Dowsing'] }],
  // Realms of Power: The Divine: the Virtues a mythic companion must take besides the free one (they do not count in his 10 + 10 points)
  'virtud:naphil': [{ c: 'virtud', en: ['Blood of the Nephilim'] }, { c: 'virtud', en: ['Greater Immunity'], nota: 'Enfermedad' }, { c: 'virtud', en: ['Great (Characteristic)'], obj: 'Vitalidad' },
    { c: 'virtud', en: ['Great (Characteristic)'], obj: 'Fuerza' }, { c: 'virtud', en: ['Improved Characteristics'] }, { c: 'virtud', en: ['Sense Holiness and Unholiness'] }, { c: 'virtud', en: ['Strong Angelic Heritage'] }],
  'virtud:zahid': [{ c: 'virtud', en: ['True Faith'] }, { c: 'virtud', en: ['Meditation'] }, { c: 'virtud', en: ['Understanding'] }, { c: 'virtud', en: ['Second Sight'] }],
  'virtud:perfectus-perfecta': [{ c: 'virtud', en: ['Purity'] }, { c: 'virtud', en: ['Second Sight'] }, { c: 'virtud', en: ['Transcendence'] }],
  'virtud:spirit-votary': [{ c: 'virtud', en: ['Second Sight'] }],
  'virtud:strong-faerie-blood': [{ c: 'virtud', en: ['Second Sight'] }],
  'virtud:maestro': [{ c: 'virtud', en: ['Affinity with Ability', 'Puissant (Ability)', 'Free Expression', 'Inspirational'] }],
  'virtud:commander': [{ c: 'virtud', en: ['Temporal Influence'] }],
  'virtud:leper-magus': [{ c: 'virtud', en: ['Life Boost'] }],
  'virtud:mythic-mimicry': [{ c: 'virtud', en: ["Messenger's Memory"] }],
  'virtud:vis-sensitivity': [{ c: 'virtud', en: ['Magic Sensitivity'], opc: true }],
  'virtud:olympian-pact': [{ c: 'defecto', cat: 'Personalidad', valor: 'Mayor' }],
  'defecto:a-deal-with-the-devil': [{ c: 'defecto', en: ['Plagued by Supernatural Entity'] }],
  'defecto:warped-by-magic': [{ c: 'defecto', valor: 'Menor', libre: true }]
};
/* «virtud:mythic-blood»: what por points at */
const vdRef = (x, clase) => clase + ':' + vdKeyOf(x, clase);
function vdGrants(x, clase) {
  if (!x || !String(x.n || x.en || '').trim()) return null;
  const k = vdRef(x, clase);
  return GRANTS[k + '|' + valorOf(x, clase)] || GRANTS[k] || null;
}
/* the compendium entries a grant may be (one: it is filled in by itself; several: the player chooses; none: any, by cat/valor) */
const grantOpts = g => (g.en || []).map(n => vdFind(n, g.c, g.valor)).filter(Boolean);
function grantItem(g, ref, gi) {
  const o = grantOpts(g), e = o.length === 1 ? o[0] : null;
  const x = { n: e ? e.n : '', en: e ? e.en : '', cat: e ? e.cat : (g.cat || ''), valor: 'Gratuita', nota: '', por: ref, og: gi };
  if (g.obj) x.obj = g.obj;
  x.nota = [g.nota, e ? vdNota(e) : ''].filter(Boolean).join(' · ');
  return x;
}
/* adds what the virtues and flaws on the sheet grant, and takes out what was granted by one no longer there; true if it changed.
   A grant the player took out is kept out (sinOtorgar on the one that grants it) */
function vdGrantSync(d) {
  const lists = { virtud: d.virtudes || (d.virtudes = []), defecto: d.defectos || (d.defectos = []) };
  const present = new Set();
  let ch = false;
  ['virtud', 'defecto'].forEach(cl => lists[cl].slice().forEach(x => {
    const G = vdGrants(x, cl);
    if (!G) return;
    const ref = vdRef(x, cl);
    if (present.has(ref)) return;
    present.add(ref);
    G.forEach((g, gi) => {
      if ((x.sinOtorgar || []).includes(gi)) return;
      if (lists[g.c].some(y => y && y.por === ref && y.og === gi)) return;
      lists[g.c].push(grantItem(g, ref, gi));
      ch = true;
    });
  }));
  ['virtud', 'defecto'].forEach(cl => {
    const L = lists[cl];
    for (let i = L.length - 1; i >= 0; i--) {
      const y = L[i];
      if (y && y.og != null && !present.has(y.por)) { L.splice(i, 1); ch = true; }
    }
  });
  return ch;
}
/* the grant behind a granted virtue or flaw: {g, parent: {x, clase}} or null */
function vdGrantOf(d, y) {
  if (!y || y.og == null || !y.por) return null;
  let parent = null;
  [['virtudes', 'virtud'], ['defectos', 'defecto']].some(([k, cl]) => (d[k] || []).some(x => { if (x && x !== y && String(x.n || '').trim() && vdRef(x, cl) === y.por) { parent = { x: x, clase: cl }; return true; } return false; }));
  const G = parent && vdGrants(parent.x, parent.clase);
  return G && G[y.og] ? { g: G[y.og], parent: parent, opts: grantOpts(G[y.og]) } : null;
}
/* the virtues and flaws as a tree: each column (virtud, defecto) with its own, and under each one what it grants or what
   was marked as given by it (por), whatever its class: [{x, clase, depth, parent}]. all: also the rows still without a name */
function vdNest(pj, all) {
  const items = [];
  [['virtudes', 'virtud'], ['defectos', 'defecto']].forEach(([k, cl]) => (Array.isArray(pj && pj[k]) ? pj[k] : []).forEach(x => {
    if (x && typeof x === 'object' && (all || String(x.n || '').trim())) items.push({ x: x, clase: cl, depth: 0, parent: null });
  }));
  const byRef = new Map();
  items.forEach(it => { if (String(it.x.n || '').trim()) { const r = vdRef(it.x, it.clase); if (!byRef.has(r)) byRef.set(r, it); } });
  items.forEach(it => { const p = it.x.por ? byRef.get(it.x.por) : null; it.parent = p && p !== it ? p : null; });
  items.forEach(it => { let p = it.parent, n = 0; while (p && n++ < 20) { if (p === it) { it.parent = null; break; } p = p.parent; } });
  const out = { virtud: [], defecto: [] }, done = new Set();
  const put = (col, it, depth) => {
    if (done.has(it)) return;
    done.add(it); it.depth = depth; out[col].push(it);
    items.filter(y => y.parent === it).forEach(y => put(col, y, depth + 1));
  };
  items.filter(it => !it.parent).forEach(it => put(it.clase, it, 0));
  items.forEach(it => { if (!done.has(it)) put(it.clase, it, 0); });
  return out;
}
/* ---------- supernatural Abilities and their realm: a Virtue that grants one («Da la habilidad sobrenatural Segunda
   vista 1…», in the compendium) is aligned with a realm the player chooses (x.reino), and the aura of the place adds to
   or takes from the Ability's rolls as it does to that realm's powers (AURA_X in saga/rules.js) */
const REINO_POW = [['magica', 'Magia'], ['feerica', 'Feérico'], ['divina', 'Divino'], ['infernal', 'Infernal']];
const REINO_POW_TXT = { magica: 'mágico', feerica: 'feérico', divina: 'divino', infernal: 'infernal' };
/* the supernatural Ability this virtue grants (its name), or '' — a hand-written supernatural virtue grants one of its own name */
function vdSobHab(x, clase) {
  if (clase !== 'virtud' || !x || !String(x.n || '').trim()) return '';
  const e = vdEntry(x, 'virtud');
  if (!e) return norm(x.cat || '') === 'sobrenatural' ? String(x.n).trim() : '';
  const m = String(e.desc || '').match(/habilidad sobrenatural\s+(?:de\s+)?(.+?)\s*(?:\d|:|;|,|\(|\.|$)/i);
  return m ? m[1].replace(/^«|»$/g, '').trim() : '';
}
/* the same Ability written another way: «Augurio» / «Augurios», «Segunda vista» / «Clarividencia» (the virtue's name) */
const habKey = s => tkey(s).replace(/s$/, '');
/* the realm of one of the character's Abilities ('' when no supernatural virtue of the sheet grants it, or none was chosen) */
function habReino(pj, habName) {
  const k = habKey(habName);
  if (!k) return '';
  const x = (Array.isArray(pj && pj.virtudes) ? pj.virtudes : []).find(v => {
    const sh = vdSobHab(v, 'virtud');
    if (!sh) return false;
    const ge = GEN.get(tkey(v.n));
    return [sh, v.n, v.en, vdLabel(v)].concat(ge ? [ge.f, ge.n] : []).some(n => n && habKey(n) === k);
  });
  if (!x) return '';
  return vdReinoFijo(x) || (REINO_POW_TXT[x.reino] ? x.reino : '');
}
/* the virtues (and flaws) not open to everyone: '' when this character can choose it, or why not.
   - Heroic (Houses of Hermes: True Lineages): only with Sangre de los Héroes (which is for one without the Gift) or
     Sangre Mítica.
   - Mystery: gained by initiation into the cult, so only the master puts them (master = true asks only for the rest); a
     House's mystery, only for a magus of that House; one that needs another («Requiere Magia onírica»), only with it. */
function tieneDon(d) {
  const vs = (Array.isArray(d && d.virtudes) ? d.virtudes : []).filter(x => x && String(x.n || '').trim());
  return isMagic(CLASE[d && d.tipo]) || vs.some(x => vdFx(x, 'virtud') === 'don');
}
/* the Hermetic virtues and flaws: only whoever has the Gift takes them (ArM5 p. 36: «unless you have The Gift») */
const esHermetica = e => !!e && /^herm/.test(norm(e.cat));
function vdBloqueo(e, d, master) {
  if (!e) return '';
  const vs = (Array.isArray(d && d.virtudes) ? d.virtudes : []).filter(x => x && String(x.n || '').trim());
  const cls = CLASE[d && d.tipo] || 'otro';
  if (esHermetica(e) && !tieneDon(d)) return 'Solo con El Don: sin él no hay virtudes ni defectos herméticos.';
  const fxe = vdFx({ n: e.n, en: e.en, valor: e.valor }, e.clase || 'virtud');
  if (fxe === 'magus' && !isMagic(cls)) return 'Estatus solo para magos herméticos.';
  if ((fxe === 'rico' || fxe === 'pobre') && cls !== 'companero' && cls !== 'otro') return 'Rico y Pobre son solo para compañeros.';
  const k2 = s => tkey(s).replace(/s$/, '');
  const tiene = n => vs.some(x => [x.n, x.en, vdLabel(x)].some(y => y && k2(y) === k2(n)));
  // Heroic virtues open with Sangre de los Héroes (a mythic companion) or Sangre Mítica (a magus's, Zmey too)
  const sangre = vs.some(x => /sangre de (los )?heroes|blood of heroes|sangre mitica|mythic blood/.test(norm((x.n || '') + ' ' + (x.en || ''))));
  if (/sangre de (los )?heroes|blood of heroes/.test(norm(e.n + ' ' + (e.en || '')))) {
    return isMagic(CLASE[d.tipo]) || vs.some(x => vdFx(x, 'virtud') === 'don') ? 'Es para quien no tiene el Don.' : '';
  }
  if (e.cat === 'Heroica') return sangre ? '' : 'Requiere Sangre de los Héroes o Sangre Mítica.';
  if (e.cat !== 'Mistérica') return '';
  const txt = (e.resumen || '') + ' ' + (e.desc || '');
  const m = txt.match(/casa (Verditius|Bjornaer|Criamon|Merinita)/i);
  const casa = m ? m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase() : /misterio (arcadio|de la naturaleza|popular|de ilusi[oó]n)/i.test(txt) ? 'Merinita' : '';
  if (casa && tkey(d.casa || '') !== tkey(casa)) return 'Misterio de la casa ' + casa + ': solo para sus magi.';
  const r = String(e.resumen || '').match(/^Requiere ([^:.;]+?)(?::|\.|;|, a la que| y da | como )/);
  if (r) {
    const falta = r[1].split(/,\s*|\s+y\s+/).map(s => s.replace(/^(el|la|los|las)\s+/i, '').trim()).filter(n => n && vdFind(n, 'virtud') && !tiene(n));
    if (falta.length) return 'Requiere ' + falta.join(' y ') + '.';
  }
  return master ? '' : 'Se gana por iniciación en su culto: la pone el máster.';
}
/* a virtue or flaw whose text asks the player to say which, what or when («debes realizar una acción específica…»,
   Condición necesaria): its note (x.detalle, the player's) is missing until it is written. Those that already pick their
   target on the sheet (an Art, an Ability, a Form) do not count */
const PIDE = /(debes (?:realizar|elegir|escoger|especificar|definir|decidir|describir|nombrar)|tienes que (?:elegir|escoger|especificar|definir|decidir|describir)|\b(?:elige|escoge|especifica|define|determina) (?:un|una|el|la|qu[eé]|cu[aá]l)|acci[oó]n espec[ií]fica|(?:una|un) (?:situaci[oó]n|circunstancia|condici[oó]n|tipo|objeto|lugar|persona|criatura) (?:concret|espec[ií]fic)|el jugador (?:debe|elige|decide))/i;
function pideNota(x, clase) {
  x = sangreUnica(x);
  if (!x || !String(x.n || '').trim() || String(x.detalle || '').trim() || x.obj) return false;
  const e = vdEntry(x, clase);
  return !!(e && PIDE.test(String(e.desc || e.resumen || '').slice(0, 700)));
}
/* the supernatural Abilities the character's virtues grant: { keys: the names they go by, names: the Ability of each } */
// «… te otorga la Habilidad Clarividencia …», «… la Habilidad Sentir lo Santo y lo Profano.»: the Ability's name
// the capitalised words of a name, with their «de», «lo», «y»… («Clarividencia con una puntuación de» → «Clarividencia»)
function soloNombre(s) {
  const out = [];
  for (const x of String(s || '').trim().split(/\s+/)) { if (/^\p{Lu}/u.test(x) || (out.length && /^(de|del|la|lo|los|las|y|e)$/.test(x))) out.push(x); else break; }
  while (out.length && /^(de|del|la|lo|los|las|y|e)$/.test(out[out.length - 1])) out.pop();
  return out.join(' ');
}
function habDeTexto(t) {
  // also the accelerated ones of Iberia: «otorga la habilidad acelerada Abjuración», «la nueva habilidad acelerada sobrenatural Tempestiario»
  const m = String(t || '').match(/Habilidad(?:\s+Sobrenatural)?\s+(?:de\s+)?«?([^,.;:()»\n]+)/) || String(t || '').match(/habilidad\s+acelerada(?:\s+sobrenatural)?\s+«?([^,.;:()»\n]+)/i);
  return m ? soloNombre(m[1]) : '';
}
function sobGranted(pj) {
  const keys = new Set(), names = [];
  (Array.isArray(pj && pj.virtudes) ? pj.virtudes : []).forEach(v => {
    // a name, not a piece of sentence («acelerada Destierro con una puntuación de uno»)
    const nombre = s => { const n = soloNombre(s); return n && n.split(/\s+/).length <= 6 ? n : ''; };
    let sh = nombre(vdSobHab(v, 'virtud'));
    if (!sh) { const e = vdEntry(v, 'virtud'); if (e && norm(e.cat) === 'sobrenatural') sh = nombre(habDeTexto(e.desc)); }
    if (!sh) return;
    const ge = GEN.get(tkey(v.n));
    [sh, v.n, v.en, vdLabel(v)].concat(ge ? [ge.f, ge.n] : []).forEach(n => { if (n) keys.add(habKey(n)); });
    names.push(sh);
  });
  return { keys: keys, names: names, has: n => keys.has(habKey(n)) };
}
/* the realm a virtue's own rule fixes (Magia Sagrada: Divine), so the player does not choose it */
const vdReinoFijo = x => { const f = MAGIA_FX[vdKeyOf(x, 'virtud')] || {}; return f.hab || f.reino || ''; };
/* ---------- virtues that tie a magus's magic to a realm (by their original name). Magia Sagrada and Magia karaita
   (Realms of Power: The Divine): the magic is Divine and the Ability Magia sagrada takes the place of Teoría Mágica.
   Verdadera Comprensión de los Reinos (Legends of Hermes p. 15): an aura of another realm counts as its level minus the
   magus's Lore of that realm (not below 0) */
const MAGIA_FX = {
  'holy-magic': { reino: 'divina', teoria: 'Magia sagrada' },
  'karaite-magic': { reino: 'divina', teoria: 'Magia sagrada' },
  'true-understanding-of-the-realms': { comprension: true },
  // Magia Ctónica (Realms of Power: The Infernal p. 123): attuned to Magic and Infernal auras, it has the benefits of both;
  // its Ability may stand for Teoría Mágica in the lab for dark effects; a sinful act adds the lowest Art once more
  'chthonic-magic': { ctonica: true, hab: 'infernal', afin: 'infernal' },
  // Magia Feérica (ArM5 p. 42 and 148, the Merinita Outer Mystery): attuned to Magic and Faerie auras, it has the benefits of both
  'faerie-magic': { afin: 'feerica' }
};
/* who makes an aura of another realm count as the magic's own */
const AFIN_POR = { infernal: 'Magia Ctónica', feerica: 'Magia Feérica' };
/* {reino, teoria, comprension, por: the virtues that change it} for a sheet */
function magiaFx(pj) {
  const o = { reino: 'magica', teoria: 'Teoría Mágica', comprension: false, ctonica: false, afines: [], por: [] };
  (Array.isArray(pj && pj.virtudes) ? pj.virtudes : []).forEach(x => {
    if (!x || !String(x.n || '').trim()) return;
    const f = MAGIA_FX[vdKeyOf(x, 'virtud')];
    if (!f) return;
    Object.keys(f).forEach(k => { if (k !== 'afin' && k !== 'hab') o[k] = f[k]; });
    if (f.afin && !o.afines.includes(f.afin)) o.afines.push(f.afin);
    o.por.push(vdLabel(x, pj.genero));
  });
  return o;
}
/* Flaws whose detail is chosen from a list (stored in obj, so the sheet shows «Compulsión (bebida)»); «Otra…» writes it by hand.
   key (the English name's) → [[group, [[value, text shown]]]]. The Realms of Power: Infernal gives no closed list of compulsions: the
   examples are the sins of its «Infernal Deformation» and the demonic weakness «Compulsiveness» */
const LISTAS_DETALLE = {
  compulsion: { w: 'la compulsión', grupos: [
    ['Libro básico (ArM5, p. 52); también Goliardos', [['bebida', 'Bebida'], ['sexo', 'Sexo'], ['perfección', 'Perfección'], ['arrogancia', 'Arrogancia'], ['juego', 'Juego']]],
    ['Reinos de Poder: Infernal (Deformación infernal: pecados)', [['avaricia', 'Avaricia'], ['envidia', 'Envidia'], ['gula', 'Gula'], ['lujuria', 'Lujuria'], ['soberbia', 'Soberbia'], ['ira', 'Ira'], ['pereza', 'Pereza']]],
    ['Reinos de Poder: Divino', [['oración', 'Oración'], ['autoflagelación', 'Autoflagelación']]],
    ['Reinos de Poder: Magia', [['el fuego', 'El fuego (Danzarines del Fuego)'], ['el mar', 'El mar (Hombres Ahogados)'], ['el Territorio', 'El Territorio (animales mágicos)']]],
    ['Reinos de Poder: Infernal, cap. 4', [['contar objetos esparcidos', 'Contar objetos esparcidos (debilidad demoníaca: Niño Demoníaco o Maldición menor)']]]] },
  // one Faerie Blood, with the kind chosen: the books' ones (Bloodcap, Spinnen, Samovily, Jentil, Laminak…) are kinds of it
  'faerie-blood': { w: 'el tipo de sangre', get grupos() { return SANGRES_FEERICAS; } },
  'strong-faerie-blood': { w: 'el tipo de sangre', get grupos() { return SANGRES_FEERICAS; } },
  // Skinchanger (ArM5 p. 48): any mundane animal from Size −10 (a robin) to +2 (a bear); the animal the garment is made of
  'skinchanger': { w: 'el animal', get grupos() { return animalOpts(); } }
};
// the statuses of ELIGE: a closed list, with no «Otra…»
Object.keys(ELIGE).forEach(k => { LISTAS_DETALLE[k] = { w: 'el grupo de Habilidades', cerrada: true, grupos: [['Solo uno', ELIGE[k].map(g => [g, g])]] }; });
/* the animals a skinchanger or shapeshifter takes: the Bestiary's (ArM5, chapter 13, without the war horse: Size +3, above the Skinchanger's
   limit) and the robin, the book's example of the smallest (p. 48). [name, Size] — saga/cambiaformas.js finds their figures by name */
const ANIMALES_FORMA = [['Petirrojo', -10], ['Víbora', -4], ['Gato', -3], ['Halcón', -3], ['Lobo', -1], ['Jabalí', 0], ['Perro', 0], ['Caballo Ligero', 2], ['Ciervo', 2], ['León', 2], ['Oso', 2], ['Toro', 2]];
const tamTxt = t => 'Tamaño ' + (t > 0 ? '+' + t : t < 0 ? '−' + Math.abs(t) : '0');
const animalOpts = () => [['Animales (Bestiario de ArM5; Petirrojo, p. 48): Tamaño −10 a +2', ANIMALES_FORMA.map(([n, t]) => [n, n + ' (' + tamTxt(t) + ')'])]];
/* the same list, for the groups of LISTAS_DETALLE: the kinds of Faerie Blood (ArM5 p. 41 and the other books). Strong Faerie Blood
   (Linaje Feérico, p. 49) takes the same kinds: «you gain the benefits of a particular kind of faerie heritage» */
const SANGRES_FEERICAS = [
  ['Libro básico (ArM5, p. 41)', [['Enano', 'Enano: +1 a los totales con Manufactura'], ['Goblin', 'Goblin: +1 a los totales con Sigilo'], ['Sátiro', 'Sátiro: +1 a Comunicación y Presencia con quien sea compatible'], ['Sidhe', 'Sidhe: +1 a Presencia (hasta +3)'], ['Ondina', 'Ondina: +2 a lo que se haga bajo el agua']]],
  ['Casas de Hermes: Linajes verdaderos (HoH:TL)', [['Boina Roja', 'Boina Roja (p. 104): +1 a Fuerza, casa Mercere'], ['Samovily', 'Samovily (pp. 142-143): los bonos de Sangre Feérica y uno de su lista']]],
  ['El León y el Lirio (L&L, p. 97)', [['Spinnen', 'Spinnen: convierte su peso en fibra en tela']]],
  ['Faith & Flame: el Tribunal Provenzal (F&F, p. 91)', [['Jentil', 'Jentil: descendiente de los gigantes vascos (Menor; Mayor, con Linaje Feérico)'], ['Laminak', 'Laminak: +1 a Vitalidad o Presencia']]]
];
const listaDeDetalle = e => e && LISTAS_DETALLE[tkey(e.en || e.n)] ? tkey(e.en || e.n) : '';
/* Faerie Blood used to be one entry per book («Sangre Feérica (Boina Roja)», «Sangre de hadas (Spinnen)», «Sangre de Samovily»,
   «Sangre Feérica: jentil», «…: laminak»): now it is one Virtue and the kind is chosen (stored in obj). A saved sheet that has the old
   names, or a note naming the kind, comes out with the kind chosen; the Major Jentil of Faith & Flame is a kind of Linaje Feérico */
const SANGRE_VIEJA = { 'sangre-feerica-boina-roja': 'Boina Roja', 'faerie-blood-bloodcap': 'Boina Roja', 'sangre-de-hadas-spinnen': 'Spinnen', 'faerie-blood-spinnen': 'Spinnen',
  'sangre-de-samovily': 'Samovily', 'sangre-samovily': 'Samovily', 'samovily-blood': 'Samovily', 'sangre-feerica-jentil': 'Jentil', 'faerie-blood-jentil': 'Jentil',
  'sangre-feerica-laminak': 'Laminak', 'faerie-blood-laminak': 'Laminak' };
function tipoSangreDe(txt) {
  const k = tkey(String(txt || '').replace(/^\s*sangre\s+(de\s+)?(los\s+|las\s+)?/i, ''));
  if (!k) return '';
  const todos = [].concat(...SANGRES_FEERICAS.map(g => g[1]));
  const t = todos.find(([v]) => tkey(v) === k) || todos.find(([, tx]) => tkey(tx) === k);
  return t ? t[0] : '';
}
function sangreUnica(x) {
  if (!x || typeof x !== 'object') return x;
  const k = tkey(x.n || ''), ke = tkey(x.en || '');
  const viejo = SANGRE_VIEJA[k] || SANGRE_VIEJA[ke];
  if (viejo) {
    const linaje = viejo === 'Jentil' && x.valor === 'Mayor';
    const o = Object.assign({}, x, linaje ? { n: 'Linaje Feérico', en: 'Strong Faerie Blood', valor: 'Mayor' } : { n: 'Sangre Feérica', en: 'Faerie Blood', valor: x.valor === 'Mayor' ? 'Mayor' : 'Menor' }, { cat: 'Sobrenatural' });
    if (!String(o.obj || '').trim()) o.obj = viejo;
    return o;
  }
  if ((k === 'sangre-feerica' || ke === 'faerie-blood' || k === 'linaje-feerico' || ke === 'strong-faerie-blood') && !String(x.obj || '').trim()) {
    const t = tipoSangreDe(x.detalle);
    if (t) { const o = Object.assign({}, x, { obj: t }); delete o.detalle; return o; }
  }
  // a Skinchanger whose note already names the animal of the list
  if ((k === 'cambiapieles' || ke === 'skinchanger') && !String(x.obj || '').trim() && String(x.detalle || '').trim()) {
    const a = ANIMALES_FORMA.find(([n]) => tkey(n) === tkey(x.detalle));
    if (a) { const o = Object.assign({}, x, { obj: a[0] }); delete o.detalle; return o; }
  }
  return x;
}
const detalleOptsHtml = key => {
  const L = LISTAS_DETALLE[key], esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  return '<option value="">— Elige ' + esc(L.w) + ' —</option>' + L.grupos.map(([g, l]) => '<optgroup label="' + esc(g) + '">' + l.map(([v, t]) => '<option value="' + esc(v) + '">' + esc(t) + '</option>').join('') + '</optgroup>').join('') + (L.cerrada ? '' : '<option value="__otra">Otra…</option>');
};
/* what the player fills in for this virtue or flaw: [{k: kind, w: the bracket's word}] — the target of a Maña,
   Afinidad or Característica Notable/Mediocre (stored in obj), or each bracket of the name (obj, then obj2) */
function vdSlots(x, clase) {
  const f = vdFx(x, clase);
  if (FX_OBJ[f]) return [{ k: FX_OBJ[f], w: '' }];
  const e = x && String(x.n || x.en || '').trim() ? vdEntry(x, clase) : null;
  if (!e) return [];
  const lis = listaDeDetalle(e);
  if (lis) return [{ k: 'lista', w: LISTAS_DETALLE[lis].w, lista: lis }];
  return [...String(e.n).matchAll(/\(([^)]+)\)/g)].map(m => ({ k: SLOT_KIND[tkey(m[1])], w: m[1].trim() })).filter(s => s.k).slice(0, 2);
}
/* the effects on the sheet: used by the editor, the live sheet (calc) and the season editor */
function vdEffects(pj) {
  const fx = { af: { hab: new Set(), art: new Set() }, mana: { hab: {}, art: {} }, car: {} };
  if (!pj) return fx;
  fx.cat = {};
  (Array.isArray(pj.hab) ? pj.hab : []).forEach(x => { if (x && x.n && x.cat) fx.cat[tkey(x.n)] = x.cat; });
  [['virtudes', 'virtud'], ['defectos', 'defecto']].forEach(([k, clase]) => (Array.isArray(pj[k]) ? pj[k] : []).forEach(x => {
    if (!x || typeof x !== 'object') return;
    const f = vdFx(x, clase);
    if (f === 'linguista') fx.len = true;
    if (!FX_OBJ[f]) return;
    const t = vdTarget(x, f);
    if (!t) return;
    if (f === 'afHab') fx.af.hab.add(tkey(t));
    else if (f === 'afArte') fx.af.art.add(t);
    else if (f === 'manaHab') fx.mana.hab[tkey(t)] = 2;
    else if (f === 'manaArte') fx.mana.art[t] = 3;
    else if (f === 'carGrande' || f === 'carPobre') fx.car[t] = (fx.car[t] || 0) + (f === 'carGrande' ? 1 : -1);
  }));
  return fx;
}
/* «Maña con (Habilidad)» + Concentración → «Maña con Concentración» */
/* «(Reino) estigmático» + Dominio → «Dominio estigmático»: each bracket to fill takes its choice, in order;
   g, the character's gender, turns the name into its feminine or neutral form first («Dominio estigmática») */
function vdLabel(x, g) {
  x = sangreUnica(x);
  const n = vdGen(String((x && x.n) || '').trim(), g), o = String((x && x.obj) || '').trim(), o2 = String((x && x.obj2) || '').trim();
  if (!o && !o2) return n;
  const vals = [o, o2];
  let i = 0, used = 0;
  const b = n.replace(/\(([^)]+)\)/g, (m, w) => { if (!SLOT_KIND[tkey(w)]) return m; const v = vals[i++]; if (!v) return m; used++; return v; });
  if (used) return b.replace(/\bdel Magia\b/g, 'de la Magia');
  if (!o) return n;
  const r = n.replace(/\b(habilidad|arte)\b/i, o);
  return r !== n ? r : n + ' (' + o + ')';
}
/* the book's templates name the choice inside the name: «Inteligencia Notable», «Erudito del Reino Divino», «Deficiencia en
   Ignem», «Voto de Celibato»… → [pattern, the compendium's original name, what it applies to] */
const CAR_RE = '(' + CHARS.join('|') + ')';
const REINO_DE = { magico: 'Magia', 'magica': 'Magia', divino: 'Dominio', feerico: 'Feérico', infernal: 'Infernal' };
const LIBRO_VD = [
  [new RegExp('^' + CAR_RE + ' notable$', 'i'), 'Great (Characteristic)', m => CHARS.find(c => tkey(c) === tkey(m[1]))],
  [new RegExp('^' + CAR_RE + ' mediocre$', 'i'), 'Poor (Characteristic)', m => CHARS.find(c => tkey(c) === tkey(m[1]))],
  [/^erudit[oa] del reino (m[aá]gic[oa]|divino|fe[eé]rico|infernal)$/i, 'Student of (Realm)', m => REINO_DE[tkey(m[1])]],
  [/^enemigos?$/i, 'Enemies', () => ''],
  [/^negad[oa] con (?!\()(.+)$/i, 'Ability Block', m => m[1]],
  [/^atormentad[oa] por (.+)$/i, 'Plagued by Supernatural Entity', m => m[1].replace(/^(un|una)\s+/i, '')],
  [/^voto de (.+)$/i, 'Vow', m => m[1]],
  [/^sabidur[ií]a de (?!\()(.+)$/i, 'Ways of the (Land)', m => m[1]],
  [/^deficiencia en (\w+)$/i, m => (ARTS_T.includes(artOf(m[1])) ? 'Deficient Technique' : 'Deficient Form'), m => artOf(m[1]) || ''],
  [/^parma m[aá]gica defectuosa (?:con|contra|en)?\s*\(?(\w+)\)?$/i, 'Flawed Parma Magica', m => artOf(m[1]) || ''],
  [/^resistencia m[aá]gica limitada (?:con|contra|en)?\s*\(?(\w+)\)?$/i, 'Limited Magic Resistance', m => artOf(m[1]) || ''],
  [/^(\w+) depurad[oa]$/i, m => (ARTS_T.includes(artOf(m[1])) ? 'Deft Technique' : 'Deft Form'), m => artOf(m[1]) || ''],
  [/^magia c[ií]clica \((positiva|negativa)\)\s*[–-]?\s*(.*)$/i, m => (/^p/i.test(m[1]) ? 'Cyclic Magic (positive)' : 'Cyclic Magic (negative)'), m => m[2].trim()]
];
/* «Afinidad con Vim» (Excel) → the compendium's «Afinidad con Arte» applied to Vim; and the book's names above */
function vdNormalize(x) {
  x = sangreUnica(x);
  if (!x || typeof x !== 'object' || x.obj || !String(x.n || '').trim() || vdEntry(x, 'virtud') || vdEntry(x, 'defecto')) return x;
  const L = legacyObj(x.n);
  const e = L && vdFind(FX_GENERIC[L.fx], 'virtud');
  if (e) return Object.assign({}, x, { n: e.n, en: e.en, cat: e.cat, valor: x.valor || e.valor, obj: L.obj });
  const n = String(x.n).trim();
  for (const [re, en, objOf] of LIBRO_VD) {
    const m = re.exec(n);
    if (!m) continue;
    const nombre = typeof en === 'function' ? en(m) : en;
    const f = vdFind(nombre, 'virtud', x.valor) || vdFind(nombre, 'defecto', x.valor);
    if (!f) continue;
    const o = Object.assign({}, x, { n: f.n, en: f.en, cat: f.cat, valor: x.valor || f.valor });
    const obj = objOf(m);
    if (obj) o.obj = obj;
    return o;
  }
  return x;
}
const valorOf = (x, clase) => x.valor || (vdEntry(x, clase) || {}).valor || '';
/* ArM5 (Virtudes y Defectos): a Personality Flaw is shown by a Personality Trait: +1 (Minor) or +3 (Major), editable by hand afterwards.
   The ones a list of Flaws asks for: [{ k: stable key, n: the trait's name (the flaw's, with what was chosen), min }] */
function rasgosDeDefectos(defectos, genero) {
  const out = [];
  (Array.isArray(defectos) ? defectos : []).forEach(x => {
    if (!x || typeof x !== 'object' || !String(x.n || '').trim()) return;
    const e = vdEntry(x, 'defecto');
    if (tkey((e && e.cat) || x.cat || '') !== 'personalidad') return;
    const v = valorOf(x, 'defecto'), min = v === 'Mayor' ? 3 : v === 'Menor' ? 1 : 0;
    const k = tkey((e && (e.en || e.n)) || x.n);
    if (min && !out.some(o => o.k === k)) out.push({ k: k, n: vdLabel(x, genero), min: min, x: x });
  });
  return out;
}
const catOf = (x, clase) => x.cat || (vdEntry(x, clase) || {}).cat || '';
function ensureGift(d) {
  // the House's virtue comes and goes with the type too (only magi have it)
  ensureHouse(d);
  if (!Array.isArray(d.virtudes)) d.virtudes = [];
  // El Don comes free and on its own for a magus or an apprentice (auto); it goes when the type changes to another. Anyone
  // else may choose it from the list, and that one stays. (The one added before «auto» existed is told by its note.)
  const auto = x => vdFx(x, 'virtud') === 'don' && (x.auto || (x.valor === 'Gratuita' && x.nota === 'ArM 68' && x.n === 'El Don'));
  if (!isMagic(CLASE[d.tipo])) { d.virtudes = d.virtudes.filter(x => !auto(x)); return; }
  if (!d.virtudes.some(x => vdFx(x, 'virtud') === 'don')) d.virtudes.unshift({ n: 'El Don', en: 'The Gift', cat: 'Especial', valor: 'Gratuita', nota: 'ArM 68', auto: true });
}
/* ---------- the House's free virtue (ArM5 p. 39; Casas de Hermes: Castas, Cultos Mistéricos and Societates): a magus of the
   House gains it at creation, at no cost. Branches, lineages, schools and traditions give different ones: the player picks
   the variant (d.linaje). Each gift by the compendium's name; obj: its Ability or Art; nota: what the book says it is about;
   cat: for the ones the compendium lacks. Ex Miscellanea's traditions also give a Major Hermetic Flaw (def) and, like the
   rest, do not count against the points (ArM5 p. 39: «son extras») */
const gv = (n, o) => Object.assign({ n: n }, o);
const gd = (n, o) => Object.assign({ n: n, def: true }, o);
const solo = (k, vd) => [{ k: k, n: k.charAt(0).toUpperCase() + k.slice(1), vd: vd }];
// Societates, «Virtud gratuita» of Jerbiton: a Minor Virtue of study, the arts or social life
const JERBITON = ['Afinidad con Habilidad', 'Alentador', 'Amor verdadero (PJ)', 'Aprender (Habilidad) a Partir de Tus Errores', 'Bendición de Venus',
  'Chismoso', 'Contactos sociales', 'Creatividad', 'Criado en el circo', 'Cuidadoso con Habilidad', 'Dedos ligeros', 'Instruido',
  'Estudiante Competente', 'Infancia Privilegiada', 'Influencia Política', 'Lector perceptivo', 'Maña con (Habilidad)', 'Mirada penetrante',
  'Música Encantada', 'Pedagogo', 'Protección', 'Trotamundos', 'Vigoroso'];
const CASA_VD = {
  bjornaer: solo('bjornaer', [gv('Bestia Interior')]),
  bonisagus: [
    { k: 'bonisagi', n: 'Bonisagi (teóricos)', vd: [gv('Maña con (Habilidad)', { obj: 'Teoría Mágica' })] },
    { k: 'trianomae', n: 'Trianomae, seguidores de Trianoma (políticos)', vd: [gv('Maña con (Habilidad)', { obj: 'Intriga' })] }],
  criamon: solo('criamon', [gv('El Enigma')]),
  'ex-miscellanea': [
    { k: 'senores-bestias', n: 'Señores de las bestias', vd: [gv('Invocar Animales'), gv('Inofensivo para los Animales'), gd('Requerimientos de estudio')] },
    { k: 'damhadh-cambiaformas', n: 'Damhadh-Duidsan, con Cambiaformas', vd: [gv('Cambiaformas'), gv('Maña con Arte', { obj: 'Corpus' }), gd('Condición necesaria', { nota: 'runas' })] },
    { k: 'damhadh-gigantes', n: 'Damhadh-Duidsan, con Sangre de Gigantes', vd: [gv('Sangre de Gigantes'), gv('Maña con Arte', { obj: 'Corpus' }), gd('Condición necesaria', { nota: 'runas' })] },
    { k: 'aruspices', n: 'Arúspices herméticos', vd: [gv('Adivinación'), gv('Afinidad con Arte', { obj: 'Intellego' }), gd('Propenso al Crepúsculo')] },
    { k: 'malocchi', n: 'Malocchi', aviso: 'Los malocchi llevan también Mirada Penetrante.',
      vd: [gv('Fascinación'), gv('Circunstancias Especiales', { nota: 'cruce de miradas' }), gd('Resistencia mágica débil', { nota: 'cuando hay alguien encima de su sombra' })] },
    { k: 'tempestariae', n: 'Tempestariae (brujas del clima)', vd: [gv('Silbo de Viento', { cat: 'Sobrenatural' }), gv('Afinidad con Arte', { obj: 'Auram' }), gd('Condición necesaria', { nota: 'objetos indispensables para su magia' })] },
    { k: 'tesalia', n: 'Brujas de Tesalia', aviso: 'Las brujas de Tesalia llevan además, gratis, una virtud mayor no hermética de invocación de criaturas infernales.',
      vd: [gv('Afinidad con Arte', { obj: 'Vim' }), gd('Magia dolorosa')] },
    { k: 'donatores', n: 'Donatores requietis aeternae', vd: [gv('Destierro', { cat: 'Sobrenatural' }), gv('Focus Mágico Menor', { nota: 'Mentem para espíritus o fantasmas, o Corpus para animar cadáveres' }), gd('Restricción', { nota: 'no puede lanzar hechizos en suelo consagrado' })] },
    { k: 'orfeo', n: 'El culto a Orfeo', vd: [gv('Bendición del Humor Sanguíneo'), gv('Magia Órfica', { cat: 'Hermética' }), gd('Restricción', { nota: 'vínculo emocional' })] },
    { k: 'pharmacopolae', n: 'Pharmacopolae', aviso: 'Los pharmacopolae llevan también Focus Mágico Menor (curación) y Blando de corazón, No combatiente o Voto (pacifismo).',
      vd: [gv('Herbología Mítica', { cat: 'Sobrenatural' }), gv('Estaquillar', { cat: 'Hermética' }), gd('Deficiencia en (Técnica)', { obj: 'Perdo' })] },
    { k: 'pralix', n: 'El linaje de Pralix', vd: [gv('Comprensión Mágica', { cat: 'Sobrenatural' }), gv('Focus Mágico Menor', { nota: 'magia exótica' }), gd('Resistencia mágica débil', { nota: 'contra quien no haya analizado con Comprensión Mágica' })] },
    { k: 'rusticani', n: 'Magi rústicos (rusticani)', vd: [gv('Magia Artesanal'), gv('Foci de Hechizos', { cat: 'Hermética' }), gd('Magia Espontánea débil')] },
    { k: 'sahirs', n: 'Saḥirs herméticos', vd: [gv('Siḥr'), gv('Focus Mágico Menor', { nota: 'yinn' }), gd('Propenso al Crepúsculo')] },
    { k: 'seirenes', n: 'Seirenes', vd: [gv('Canto de Sirena', { cat: 'Sobrenatural' }), gv('Focus Mágico Menor', { nota: 'Mentem, una emoción' }), gd('Condición necesaria')] },
    { k: 'otra', n: 'Otra tradición', aviso: 'Ex Miscellanea: añade, gratis, la virtud hermética menor, la virtud mayor no hermética y el defecto hermético mayor de su tradición.', vd: [] }],
  flambeau: [
    { k: 'ignem', n: 'Escuela del Fundador o de Bóreas', vd: [gv('Maña con Arte', { obj: 'Ignem' })] },
    { k: 'perdo', n: 'Escuela de Apromor o de Bóreas', vd: [gv('Maña con Arte', { obj: 'Perdo' })] },
    { k: 'ramius', n: 'Escuela de Ramius (si lo permite el narrador)', vd: [gv('Guerrero')] },
    { k: 'sebastian', n: 'Escuela de Sebastian (si lo permite el narrador)', vd: [gv('Focus Mágico Menor', { nota: 'una Forma distinta de Ignem para atacar' })] },
    { k: 'vilano-mana', n: 'Escuela de Vilano (si lo permite el narrador)', vd: [gv('Maña con (Habilidad)', { obj: 'Precisión' })] },
    { k: 'vilano-cuidadoso', n: 'Escuela de Vilano (si lo permite el narrador)', vd: [gv('Cuidadoso con Habilidad', { nota: 'Precisión' })] }],
  guernicus: solo('guernicus', [gv('Prestigio Hermético')]),
  jerbiton: [], // made from the compendium's tags: jerbitonVars
  mercere: [
    { k: 'creo', n: '', vd: [gv('Maña con Arte', { obj: 'Creo' })] },
    { k: 'muto', n: '', vd: [gv('Maña con Arte', { obj: 'Muto' })] },
    { k: 'milvi', n: 'Milvi Antiquiti, del linaje de los Mutantes', vd: [gv('Magia Mutantum')] }],
  // the House's two Outer Mysteries, one or the other: Faerie Magic, or Nature Lore, which opens the Mysteries of Nature
  // (Cultos Mistéricos: «Conocimiento de la Naturaleza (Misterio Menor Exterior)»)
  merinita: [
    { k: 'merinita', n: '', vd: [gv('Magia Feérica')] },
    { k: 'naturaleza', n: 'Misterios de la Naturaleza', vd: [gv('Conocimiento de la Naturaleza')] }],
  tremere: solo('tremere', [gv('Focus Mágico Menor', { nota: 'Certamen' })]),
  tytalus: solo('tytalus', [gv('Determinación')]),
  verditius: solo('verditius', [gv('Magia Verditius')])
};
/* Jerbiton: any Minor Virtue of study, the arts or mundane interaction, by the compendium's tags (herramientas/etiquetas_virtudes.py:
   «Mejora del estudio», «Mejora de la artesanía», «Mejoras sociales»), plus the ones Societates names (JERBITON). Common,
   Hermetic or Supernatural virtues, or the saga's own; grouped by what they are about */
// [tag, group, the categories it takes]: mundane interaction, only common virtues; study, also Hermetic; the arts, also Supernatural
const JERB_ETQ = [['Mejora del estudio', 'Estudio', ['General', 'Hermética']], ['Mejora de la artesanía', 'Las artes', ['General', 'Sobrenatural']],
  ['Mejoras sociales', 'La interacción mundana', ['General']]];
// tagged so, but of another House or lineage, or of demons
const JERB_NO = new Set(['Entrenado por Demonios', 'Legado de Grigorus', 'Colens Arcanorum', 'Clan Ilfetu', 'Harenarius', 'Prestigio Templario', 'Prestigio Hermético', 'Gorgiasista'].map(tkey));
let JERB = null;
function jerbitonVars() {
  const idx = vdIndex();
  if (JERB && JERB.idx === idx) return JERB.v;
  const seen = new Set(), out = [];
  const grupo = e => { const t = e && !JERB_NO.has(tkey(e.n)) && JERB_ETQ.find(([tag, , cats]) => (e.tags || []).includes(tag) && (e.propia || cats.includes(e.cat))); return t ? t[1] : ''; };
  const add = (n, g) => { const k = tkey(n); if (!k || seen.has(k)) return; seen.add(k); out.push({ k: k, n: '', g: g, vd: [gv(n)] }); };
  [...idx.canon.values()].filter(e => e.clase === 'virtud' && e.valor === 'Menor' && grupo(e)).forEach(e => add(e.n, grupo(e)));
  JERBITON.forEach(n => add(n, grupo(vdFind(n, 'virtud')) || 'Otras que propone Societates'));
  const ord = g => { const i = JERB_ETQ.findIndex(x => x[1] === g); return i < 0 ? 9 : i; };
  out.sort((a, b) => ord(a.g) - ord(b.g) || a.vd[0].n.localeCompare(b.vd[0].n, 'es'));
  JERB = { idx: idx, v: out };
  return out;
}
const varsDe = k => (k === 'jerbiton' ? jerbitonVars() : CASA_VD[k] || []);
const casaKey = d => Object.keys(CASA_VD).find(k => tkey(d && d.casa).includes(k)) || '';
const isMerinita = d => casaKey(d) === 'merinita';
// what a variant gives: the compendium's entry when it has one, and the key that tells whether the character has it
const casaGifts = v => v.vd.map(s => {
  const clase = s.def ? 'defecto' : 'virtud', e = vdFind(s.n, clase);
  return Object.assign({}, s, { clase: clase, e: e, key: e ? vdKeyOf(e, clase, e) : tkey(s.n) });
});
const giftList = (d, s) => s.clase === 'virtud' ? (d.virtudes || (d.virtudes = [])) : (d.defectos || (d.defectos = []));
const giftHas = (x, s) => !!x && !!String(x.n || '').trim() && vdKeyOf(x, s.clase) === s.key && (!s.obj || tkey(x.obj) === tkey(s.obj));
// «Maña con Intriga», «Condición necesaria (runas)»: for the variant list
const giftTxt = s => { const t = vdLabel({ n: s.e ? s.e.n : s.n, obj: s.obj }); return s.nota ? t + ' (' + s.nota + ')' : t; };
/* the variants of the character's House: [{ k, n, txt, aviso, g }] ([] for a House the page does not know, or not a magus); g: the
   group in the list (Jerbiton's: what the virtue is about) */
function casaVariantes(d) {
  return (CLASE[d.tipo] === 'mago' ? varsDe(casaKey(d)) : []).map(v => {
    const g = casaGifts(v), vs = g.filter(s => s.clase === 'virtud').map(giftTxt), ds = g.filter(s => s.clase === 'defecto').map(giftTxt);
    return { k: v.k, n: v.n, g: v.g || '', aviso: v.aviso || '', txt: vs.join(', ') + (ds.length ? '; defecto: ' + ds.join(', ') : '') };
  });
}
/* adds the free virtues (and flaw) of the House's variant to a magus who lacks them, and takes out those of a House or variant
   it no longer has (casaGratis marks them: «casa:variante»). A House with one variant takes it; with several, an older sheet
   keeps the one its free virtue shows (Bonisagus with Maña con Intriga → Trianomae), else the player picks it. True if it changed */
function ensureHouse(d) {
  const k = CLASE[d.tipo] === 'mago' ? casaKey(d) : '';
  const vars = varsDe(k);
  let ch = false;
  if (vars.length && !vars.some(v => v.k === d.linaje)) {
    // (only from what this House gave: another House's gift is not a clue)
    const g = vars.length === 1 ? vars[0] : vars.find(v => v.vd.length && casaGifts(v).every(s => giftList(d, s).some(x => x.casaGratis === k && giftHas(x, s))));
    if (g || d.linaje) { d.linaje = g ? g.k : ''; ch = true; }
  }
  const v = vars.find(x => x.k === d.linaje);
  const gifts = v ? casaGifts(v) : [];
  const tag = v ? k + ':' + v.k : '';
  [['virtudes', 'virtud'], ['defectos', 'defecto']].forEach(([lk, cl]) => {
    const L = d[lk] || (d[lk] = []);
    for (let i = L.length - 1; i >= 0; i--) {
      const x = L[i];
      if (!x || !x.casaGratis || x.casaGratis === tag) continue;
      // marked by an older version of the page (the House alone): it stays if it is one of this variant's
      if (x.casaGratis === k && gifts.some(s => s.clase === cl && giftHas(x, s))) { x.casaGratis = tag; ch = true; continue; }
      L.splice(i, 1); ch = true;
      // and the Ability row it put on the sheet, while it is still empty
      const hi = (d.hab || []).findIndex(y => y.casaHab && tkey(y.n) === tkey(x.obj) && !Number(y.base) && !String(y.esp || '').trim());
      if (hi >= 0) d.hab.splice(hi, 1);
    }
  });
  const casa = String(d.casa || '').trim(), varTxt = vars.length > 1 && v && v.n ? ' (' + v.n + ')' : '';
  gifts.forEach(s => {
    const L = giftList(d, s);
    if (L.some(x => giftHas(x, s))) return;
    const e = s.e;
    const x = { n: e ? e.n : s.n, en: e ? e.en : '', cat: e ? e.cat : (s.cat || ''), valor: 'Gratuita',
      nota: ['Gratuita por la casa ' + casa + varTxt, s.nota, vdNota(e)].filter(Boolean).join(' · '), casaGratis: tag };
    if (s.obj) x.obj = s.obj;
    L.push(x);
    ch = true;
    // the Ability it raises goes on the sheet, as when the player picks it in the row
    if (s.obj && FX_OBJ[vdFx(x, s.clase)] === 'hab' && !(d.hab || []).some(y => tkey(y.n) === tkey(s.obj))) (d.hab || (d.hab = [])).push({ n: s.obj, cat: CAT_OF[tkey(s.obj)] || '', esp: '', base: 0, casaHab: true });
  });
  return ch;
}
function ageOf(d) { const [ca] = curSeason(); const n = parseInt(d.nacimiento, 10); return n ? ca - n : null; }
function abilityCap(age) { return age == null || age < 30 ? 5 : age <= 35 ? 6 : age <= 40 ? 7 : age <= 45 ? 8 : 9; }

/* restricted Abilities a companion or grog may learn ({cls, acc, libre, pend, hab}: libre, the groups that a choice not made yet may open;
   pend, those choices); null for magi (all) and «Otro» (not checked) */
function accessOf(d) {
  const cls = CLASE[d.tipo] || 'otro';
  if (cls !== 'companero' && cls !== 'grog') return null;
  const acc = new Set(), hab = new Set(), libre = new Set(), pend = [];
  const suma = (x, clase) => { if (!x || !String(x.n || '').trim()) return; const a = accesoDe(x, clase); a.g.forEach(g => acc.add(g)); a.hab.forEach(n => hab.add(tkey(n))); if (a.elige) { a.elige.forEach(g => libre.add(g)); pend.push(a.elige); } };
  (d.virtudes || []).forEach(x => suma(x, 'virtud'));
  (d.defectos || []).forEach(x => suma(x, 'defecto'));
  return { cls: cls, acc: acc, libre: libre, pend: pend, hab: hab };
}
const grpOf = c => c === 'Lenguas muertas' ? 'Académicas' : c; // a dead language is an Academic Ability
/* ---------- the rules: what a new character may spend, and what it spends */
/* the Abilities of early childhood (ArM5, cap. 3) and of Feral Upbringing (the virtue's text), by key */
const INFANCIA_K = ['atencion', 'atletismo', 'encanto', 'don-de-gentes', 'embaucar', 'nadar', 'pelea', 'sigilo', 'supervivencia'];
const FERAL_K = ['atencion', 'atletismo', 'cazar', 'manejo-de-animales', 'nadar', 'pelea', 'sigilo', 'supervivencia'];
/* where each px comes from: the sources (pools: {n, px, regla, ok(t), pri}) pay for the px written on the sheet (targets:
   {n, px, …}) as a flow, the most restricted sources first (pri); a later source can take over what an earlier one paid
   for, so the restricted px go where only they can. Returns each source with what it pays ({used, items: [[name, px]]})
   in the order given, and the px no source may pay for (sinOrigen). */
function repartoPx(pools, targets) {
  const P = pools.length, T = targets.length;
  const ok = pools.map(p => targets.map(t => !!p.ok(t)));
  const f = pools.map(() => targets.map(() => 0)), pf = pools.map(() => 0), tf = targets.map(() => 0);
  const order = pools.map((p, i) => i).sort((a, b) => pools[a].pri - pools[b].pri || a - b);
  order.forEach(s => {
    while (pf[s] < pools[s].px) {
      // a path pool s → target … → a target that still needs px, undoing what other pools pay for on the way
      const prevT = new Array(T).fill(-1), prevP = new Array(P).fill(-2);
      prevP[s] = -1;
      const q = [s];
      let end = -1;
      while (q.length && end < 0) {
        const i = q.shift();
        for (let j = 0; j < T && end < 0; j++) {
          if (!ok[i][j] || prevT[j] !== -1) continue;
          prevT[j] = i;
          if (tf[j] < targets[j].px) { end = j; break; }
          for (let i2 = 0; i2 < P; i2++) if (prevP[i2] === -2 && f[i2][j] > 0) { prevP[i2] = j; q.push(i2); }
        }
      }
      if (end < 0) break;
      let b = Math.min(pools[s].px - pf[s], targets[end].px - tf[end]);
      for (let j = end, i = prevT[j]; i !== s; j = prevP[i], i = prevT[j]) b = Math.min(b, f[i][prevP[i]]);
      for (let j = end, i = prevT[j]; ; j = prevP[i], i = prevT[j]) { f[i][j] += b; if (i === s) break; f[i][prevP[i]] -= b; }
      pf[s] += b; tf[end] += b;
    }
  });
  return {
    pools: pools.map((p, i) => ({ n: p.n, px: p.px, regla: p.regla, pri: p.pri, used: pf[i], items: targets.map((t, j) => [t.n, f[i][j]]).filter(x => x[1] > 0) })),
    sinOrigen: targets.map((t, j) => ({ n: t.n, px: t.px - tf[j] })).filter(t => t.px > 0)
  };
}

/* the highest spell a character can learn: Technique + Form + Intelligence + Magic Theory (Magia Sagrada's Ability, if it
   stands in for it) + 3, with the Arts and the Ability as the sheet counts them: starting px, the seasons' if given,
   Affinity and Puissant */
function spellCap(d, entries) {
  const c = calc(d, entries || []);
  const teo = magiaFx(d).teoria, tk = tkey(teo);
  const row = c.hab.find(x => tkey(x.n) === tk);
  const mt = (row ? abLvl(row.xp) : 0) + (c.fx.mana.hab[tk] || 0);
  const artV = a => artLvl(c.arts[a] || 0) + (c.fx.mana.art[a] || 0);
  const intv = numv(d.car && d.car['Inteligencia']);
  return { teo: teo, cap: (t, f) => artV(t) + artV(f) + intv + mt + 3 };
}

function creationCheck(d) {
  const cls = CLASE[d.tipo] || 'otro';
  const age = ageOf(d);
  const cr = d.creacion || {};
  const V = (d.virtudes || []).filter(x => x && String(x.n || '').trim());
  const D = (d.defectos || []).filter(x => x && String(x.n || '').trim());
  const fxV = V.map(x => vdFx(x, 'virtud')), fxD = D.map(x => vdFx(x, 'defecto'));
  const hasV = f => fxV.includes(f), hasD = f => fxD.includes(f);
  const valV = x => valorOf(x, 'virtud'), valD = x => valorOf(x, 'defecto');
  const catV = x => norm(catOf(x, 'virtud')), catD = x => norm(catOf(x, 'defecto'));
  const fx = vdEffects(d);
  const errors = [], avisos = [], lines = [], items = [];
  // each one also goes into items with the part of the editor it is about and what mends it there («parte» or «parte:arreglo», creation/editor.js)
  const anota = (lista, n, donde, t) => { const [k, fix] = donde.split(':'); lista.push(t); items.push({ n: n, k: k, fix: fix || '', t: t }); };
  const mal = (donde, t) => anota(errors, 'error', donde, t), avisa = (donde, t) => anota(avisos, 'aviso', donde, t);
  // 1. virtues and flaws: start with 0 points; flaws give them (major 3, minor 1), virtues spend them
  const pv = V.reduce((s, x) => s + vdPts(valV(x)), 0), pd = D.reduce((s, x) => s + vdPts(valD(x)), 0);
  const vdCap = cls === 'grog' ? 3 : cls === 'otro' ? null : 10;
  if (vdCap != null && pd > vdCap) mal('vd', 'Los defectos suman ' + pd + ' puntos y el máximo para ' + CLASE_TXT[cls] + ' es ' + vdCap + '.');
  if (pv > pd) mal('vd', 'Las virtudes cuestan ' + pv + (pv === 1 ? ' punto' : ' puntos') + ' y los defectos solo dan ' + pd + '.');
  const gift = hasV('don');
  if (isMagic(cls) && !gift) mal('vd:don', 'Falta El Don, obligatorio y gratuito para los magos.');
  if (cls === 'grog') {
    if (V.some(x => valV(x) === 'Mayor') || D.some(x => valD(x) === 'Mayor')) avisa('vd', 'Según el reglamento, los grogs no llevan virtudes ni defectos mayores.');
    if (gift) avisa('vd', 'Según el reglamento, un grog nunca tiene el Don.');
    if (D.some(x => catD(x) === 'historia')) avisa('vd', 'Según el reglamento, los grogs no llevan defectos de Historia.');
  }
  if (cls === 'companero' && gift) avisa('vd', 'Un compañero con el Don solo tiene sentido si va a acabar siendo mago.');
  const nMinor = D.filter(x => valD(x) === 'Menor').length;
  if (nMinor > 5) avisa('vd', 'Hay ' + nMinor + ' defectos menores; el reglamento permite cinco como mucho.');
  const story = D.filter(x => catD(x) === 'historia').length;
  if (story > 1) avisa('vd', 'Hay ' + story + ' defectos de Historia; lo normal es uno como mucho.');
  const pers = D.filter(x => catD(x) === 'personalidad');
  // «Alianzas» (pág. 59): «se suele hacer una excepción con los grogs. Un grog con dos Defectos Menores de Personalidad muy dispares
  // puede convertirse en un personaje claramente definido dentro de la saga».
  if (pers.filter(x => valD(x) === 'Mayor').length > 1 || pers.length > 2) avisa('vd', 'Demasiados defectos de Personalidad: ' + (cls === 'grog' ? 'un grog lleva dos como mucho («Alianzas»: «Un grog con dos Defectos Menores de Personalidad muy dispares puede convertirse en un personaje claramente definido dentro de la saga»).' : 'como mucho uno mayor y dos en total.'));  const hermV = V.filter(x => /^herm/.test(catV(x))), hermD = D.filter(x => /^herm/.test(catD(x)));
  if ((hermV.length || hermD.length) && !gift) {
    const t = 'Las virtudes y defectos herméticos solo los llevan personajes con el Don (ArM5 p. 36).';
    if (cls === 'companero' || cls === 'grog') mal('vd', t); else avisa('vd', t);
  }
  if (cls === 'companero' && gift && (hermV.length || hermD.length)) avisa('vd', 'Un compañero con el Don solo lleva las herméticas de capacidad intrínseca, no las de trasfondo o formación (ArM5 p. 36).');
  if (cls !== 'mago' && cls !== 'aprendiz' && hasV('magus')) avisa('vd', '«Magus Hermético» es solo para magos herméticos.');
  if ((cls === 'grog' || isMagic(cls)) && hasD('pobre')) avisa('vd', 'Pobre es solo para compañeros.');
  if (cls === 'grog' && hasV('rico')) avisa('vd', 'Rico es solo para compañeros.');
  if (cls === 'mago' && hermV.filter(x => valV(x) === 'Mayor').length > 1) avisa('vd', 'Un mago solo puede llevar una virtud hermética mayor.');
  if (cls === 'mago' && !hermD.length) avisa('vd:defherm', 'Según el reglamento, un mago debería llevar al menos un defecto hermético.');
  if (cls !== 'otro' && !V.some(x => catV(x) === 'estatus social') && !D.some(x => catD(x) === 'estatus social')) {
    avisa('vd:estatus', cls === 'mago' ? 'Falta el estatus social: los magos llevan «Magus Hermético», que es gratuito.' : 'Falta el estatus social: todos los personajes llevan uno (hay gratuitos, como Campesino o Habitante de la Alianza).');
  }
  if (cls === 'mago' && hasV('rico')) avisa('vd', 'Según el reglamento, un mago no puede ser Rico.');
  const pendR = (d.hechizos || []).filter(x => x && x.pendiente).length;
  if (pendR) avisa('hz:rituales', pendR === 1 ? 'Un ritual está pendiente de que lo apruebe el máster.' : pendR + ' rituales están pendientes de que los apruebe el máster.');
  const vars = casaVariantes(d), cv = vars.find(v => v.k === d.linaje);
  if (vars.length > 1 && !cv) avisa('datos:variante', 'Elige la variante de la casa ' + String(d.casa || '').trim() + ': cada una da una virtud gratuita distinta.');
  if (cv && cv.aviso) avisa('datos', cv.aviso);
  // the House's free ones the compendium lacks (Ex Miscellanea's traditions) come from the House books
  const unknown = V.filter(x => !x.casaGratis && !vdEntry(x, 'virtud') && !legacyObj(x.n)).map(x => x.n).concat(D.filter(x => !x.casaGratis && !vdEntry(x, 'defecto')).map(x => x.n));
  if (unknown.length) avisa('vd', 'No están en el compendio (revisa el nombre y el valor): ' + unknown.join(', ') + '.');
  // Maña, Afinidad and Característica Notable/Mediocre need their target, once per target
  const noObj = [], twice = [], seenObj = new Set();
  [[V, fxV, 'virtud'], [D, fxD, 'defecto']].forEach(([L, F, clase]) => L.forEach((x, i) => {
    if (!FX_OBJ[F[i]]) {
      // the other brackets to fill: the realm, the Form, the beings…
      const sl = vdSlots(x, clase);
      const sinLista = sl.find(s => s.k === 'lista' && s.lista !== 'compulsion' && !LISTAS_DETALLE[s.lista].cerrada && !String(x.obj || '').trim());
      if (sinLista) mal('vd:aplica', 'Elige ' + sinLista.w + ' de «' + x.n + '»' + (sinLista.lista === 'skinchanger' ? ': el animal en que se transforma' : '') + ' (columna «Se aplica a»).');
      else if ((sl.length && accesoDe(x, clase).elige) || sl.some((s, j) => !String((j ? x.obj2 : x.obj) || '').trim())) noObj.push('«' + x.n + '»');
      return;
    }
    const t = vdTarget(x, F[i]);
    if (!t) { noObj.push('«' + x.n + '»'); return; }
    const k = F[i] + '|' + tkey(t);
    if (seenObj.has(k) && F[i] !== 'carGrande' && F[i] !== 'carPobre') twice.push(vdLabel(Object.assign({}, x, { obj: t })));
    seenObj.add(k);
  }));
  // the Merinita Outer Mystery needs a character touched by faeries: without a faerie Virtue or Flaw, one Warping Point (ArM5 p. 148)
  if (cls === 'mago' && isMerinita(d) && d.linaje !== 'naturaleza' && !V.concat(D).some(x => vdKeyOf(x, 'virtud') !== 'faerie-magic' && /feeric|faerie|hada/.test(tkey((x.en || '') + ' ' + x.n))) && numv(d.informidad) < 1)
    avisa('otros:informidad', 'Un Merinita sin virtud ni defecto feérico empieza con un punto de Informidad (sus maestros se lo dan para la Magia Feérica).');
  const noReino = V.filter(x => vdSobHab(x, 'virtud') && !vdReinoFijo(x) && !REINO_POW_TXT[x.reino]).map(x => '«' + x.n + '»');
  if (noReino.length) avisa('vd:aplica', 'Elige el reino de ' + noReino.join(', ') + ': su habilidad sobrenatural suma o resta el aura según el reino.');
  if (noObj.length) avisa('vd:aplica', 'Elige a qué se aplica' + (noObj.length > 1 ? 'n ' : ' ') + noObj.join(', ') + ' (columna «Se aplica a»).');
  if (twice.length) avisa('vd', 'Solo se puede coger una vez para lo mismo: ' + twice.join(', ') + '.');
  lines.push({ k: 'vd', n: pv, m: pd, l: 'Virtudes y defectos', s: 'Def.', short: pd + (vdCap != null ? '/' + vdCap : '') + ' · Virt. ' + pv + '/' + pd,
    txt: 'defectos ' + pd + (vdCap != null ? ' de ' + vdCap : '') + ' · virtudes ' + pv + ' de ' + pd,
    st: (vdCap != null && pd > vdCap) || pv > pd ? 'over' : pv < pd ? 'under' : 'ok' });
  // 2. characteristics: 7 points; +1 costs 1, +2 costs 3, +3 costs 6, negatives give the same back.
  //    Característica Notable / Mediocre move one past ±3 for free: the cost is that of the score without them.
  const nMas = fxV.filter(f => f === 'carMas').length, nMenos = fxD.filter(f => f === 'carMenos').length;
  const cBudget = 7 + 3 * nMas - 3 * nMenos;
  let cSpent = 0;
  const outR = [], badAdj = [];
  CHARS.forEach(n => {
    const v = Math.round(numv(d.car && d.car[n])), adj = fx.car[n] || 0, b = v - adj;
    cSpent += CHAR_COST[Math.max(-3, Math.min(3, b))];
    if (b > 3 || b < -3) outR.push(n + ' ' + sgn(v));
    if ((adj > 0 && b < 3) || (adj < 0 && b > -3)) badAdj.push(n + ' (' + sgn(v) + ')');
  });
  if (cSpent > cBudget) mal('car', 'Las características cuestan ' + cSpent + ' puntos y hay ' + cBudget + '.');
  if (outR.length) avisa('car', 'Fuera del rango normal de −3 a +3: ' + outR.join(', ') + '. Por encima hace falta Característica Notable y por debajo, Característica Mediocre.');
  if (badAdj.length) avisa('car', 'Característica Notable y Mediocre se aplican a una característica que ya está en +3 o −3 antes de la virtud: ' + badAdj.join(', ') + '.');
  lines.push({ k: 'car', n: cSpent, m: cBudget, l: 'Características', s: 'Car.', short: cSpent + '/' + cBudget, txt: cSpent + ' de ' + cBudget + ' puntos', st: cSpent > cBudget ? 'over' : cSpent < cBudget ? 'under' : 'ok' });
  // 3. experience by where it comes from: each source (childhood, the apprenticeship, a virtue…) pays only for what its
  //    rule allows (ArM5, cap. 3 and the virtues' own text); repartoPx matches the px written on the sheet to them
  const habT = t => !t.art && !t.ms;
  const enCat = cs => t => habT(t) && cs.includes(t.cat);
  const enK = ks => t => habT(t) && ks.includes(t.k);
  const pools = [];   // [label, px, the rule in words (null: none), who it pays for, priority: the most restricted pay first]
  const pool = (n, px, regla, ok, pri) => { if (px > 0) pools.push({ n: n, px: px, regla: regla, ok: ok, pri: pri }); };
  const preset = cr.infancia ? PRESETS().find(p => p.n === cr.infancia) : null;
  if (preset) {
    const ks = new Set((cr.infAplicada || []).map(it => tkey(it.n)));
    pool('Infancia: paquete «' + preset.n + '»', preset.total, 'las habilidades del paquete', ks.size ? enK([...ks]) : t => habT(t) && (INFANCIA_K.includes(t.k) || ['Conocimientos de área', 'Idiomas vivos'].includes(t.cat)), 1);
  } else if (hasD('feral')) {
    pool('Infancia entre fieras', 120, 'Atención, Atletismo, Cazar, Conocimiento de área, Manejo de animales, Nadar, Pelea, Sigilo y Supervivencia', t => habT(t) && (FERAL_K.includes(t.k) || t.cat === 'Conocimientos de área'), 3);
  } else {
    pool('Lengua materna', 75, 'la lengua materna (idiomas vivos)', enCat(['Idiomas vivos']), 1);
    pool('Infancia (primeros 5 años)', 45, 'Atención, Atletismo, Encanto, Don de gentes, Embaucar, Nadar, Pelea, Sigilo, Supervivencia, Conocimiento de área e idiomas vivos',
      t => habT(t) && (INFANCIA_K.includes(t.k) || ['Conocimientos de área', 'Idiomas vivos'].includes(t.cat)), 3);
  }
  let spBudget = 0, shared = 0;
  const ea = Math.max(5, Math.min(30, parseInt(cr.edadAprendizaje, 10) || 10));
  if (isMagic(cls)) {
    pool('Vida temprana, antes del aprendizaje (' + (ea - 5) + ' años × 15)', (ea - 5) * 15, 'habilidades, no Artes', habT, 5);
    if (cls === 'mago') {
      pool('Aprendizaje de magus (15 años)', 240 + (hasV('maestro') ? 60 : 0) - (hasD('malMaestro') ? 60 : 0), null, () => true, 7);
      spBudget = 120 + (hasV('maestro') ? 30 : 0) - (hasD('malMaestro') ? 30 : 0);
      if (age != null && age < ea + 15) avisa('datos', 'Con ' + age + ' años y el aprendizaje empezado a los ' + ea + ', aún no habría pasado el Guantelete (el aprendizaje dura 15 años).');
      shared = age != null ? Math.max(0, age - (ea + 15)) * 30 : 0;
    } else {
      // the year of the apprenticeship the sheet says it is in (1st to 15th): the px are those of the years completed;
      // without it, the years since it began
      const anio = parseInt(cr.anioAprendizaje, 10);
      const yrs = anio >= 1 ? Math.min(15, anio) - 1 : age != null ? Math.max(0, Math.min(15, age - ea)) : 0;
      if (anio >= 1 && age != null && age - ea + 1 !== Math.min(15, anio)) avisa('cr', 'Con ' + age + ' años y el aprendizaje empezado a los ' + ea + ', estaría en su ' + Math.max(1, age - ea + 1) + '.º año de aprendizaje, y la ficha dice el ' + Math.min(15, anio) + '.º.');
      pool('Aprendizaje (' + yrs + (yrs === 1 ? ' año cumplido' : ' años cumplidos') + (anio >= 1 ? ', en su ' + Math.min(15, anio) + '.º año' : '') + ')', 19 * Math.min(yrs, 12) + 6 * Math.max(0, yrs - 12), null, () => true, 7);
      spBudget = 40 * Math.max(0, yrs - 12);
    }
  } else if (cls !== 'otro') {
    const yrs = age != null ? Math.max(0, age - 5) : 0;
    const per = hasV('rico') ? 20 : hasD('pobre') ? 10 : 15;
    pool('Vida posterior (' + yrs + ' años × ' + per + ')', yrs * per, 'habilidades', habT, 5);
  }
  if (hasV('crianza')) pool('Infancia Privilegiada', 50, 'habilidades generales, académicas o marciales', enCat(['Generales', 'Académicas', 'Marciales']), 3);
  if (hasV('guerrero')) pool('Guerrero', 50, 'habilidades marciales', enCat(['Marciales']), 2);
  if (hasV('instruido')) pool('Instruido', 50, 'Latín y Artes Liberales', enK(['latin', 'artes-liberales']), 1);
  if (hasV('arcano')) pool('Conocimiento arcano', 50, 'habilidades arcanas', enCat(['Arcanas']), 2);
  if (hasV('trotamundos')) pool('Trotamundos', 50, 'habilidades', habT, 5);
  if (hasV('magister')) pool('Magister in Artibus (8 años de universidad × 30)', 240, 'habilidades académicas, lenguas muertas o Enseñanza', t => habT(t) && (['Académicas', 'Lenguas muertas'].includes(t.cat) || t.k === 'ensenanza'), 2);
  // Lords of Men, Art & Academe, Realms of Power: the Virtues that give extra px for certain Abilities at character generation
  const enP = (ks, pre) => t => habT(t) && (ks.includes(t.k) || (pre || []).some(p => t.k.startsWith(p)) || (pre === PROF && catOficio(t.n) === 'Profesiones'));
  const PROF = ['profesion'];
  const LOM_K = ['manejo-de-animales', 'trato-con-animales', 'etiqueta', 'cazar', 'latin', 'montar'];
  if (hasV('cetrero')) pool('Cetrero', 50, 'Manejo de animales, Conocimiento de área, Etiqueta, Cazar, Latín, Profesión: Cetrero y Montar', t => enP(LOM_K, PROF)(t) || (habT(t) && t.cat === 'Conocimientos de área'), 2);
  if (hasV('mariscal')) pool('Mariscal', 50, 'Manejo de animales, Etiqueta, Cazar, Latín, Profesión: Marshal y Montar', enP(LOM_K, PROF), 2);
  if (hasV('perreras')) pool('Maestro de Perreras', 50, 'Manejo de animales, Etiqueta, Cazar, Latín, Profesión: Master of Kennels y Montar', enP(LOM_K, PROF), 2);
  if (hasV('bachiller')) pool('Baccalaureus (3 años de universidad × 30)', 90, 'Latín y Artes Liberales', enK(['latin', 'artes-liberales']), 1);
  if (hasV('escuelaCat')) pool('Maestro de la Escuela Catedrática', 240, 'habilidades académicas y Enseñanza', t => habT(t) && (t.cat === 'Académicas' || t.k === 'ensenanza'), 2);
  if (hasV('doctorFac')) pool('Doctor en una Facultad (10 años de universidad × 30)', 300, 'Latín y habilidades académicas', t => habT(t) && (t.cat === 'Académicas' || t.k === 'latin'), 2);
  if (hasV('herbolario')) pool('Herboristería', 50, 'Herboristería, Profesión: Boticario y fórmulas de triaca', enP(['herboristeria', 'herbolaria'], PROF), 2);
  if (hasV('salerno')) pool('Médico de Salerno', 50, 'Medicina, Filosofía y fórmulas médicas', enK(['medicina', 'filosofia', 'philosophiae']), 2);
  if (hasV('instruidoIsl')) pool('Instruido (islámico)', 50, 'árabe, persa, griego, latín, Teología islámica, Derecho islámico y Artes Liberales', enK(['arabe', 'persa', 'griego', 'latin', 'teologia-islamica', 'derecho-islamico', 'artes-liberales']), 1);
  if (hasV('instruidoHeb')) pool('Instruido (hebreo)', 50, 'hebreo, arameo, Teología hebrea y Conocimiento judaico', enK(['hebreo', 'arameo', 'teologia-hebrea', 'judaic-lore', 'conocimiento-judaico']), 1);
  if (hasV('rosh')) pool('Rosh Beth Din', 50, 'las Habilidades que exige el cargo', t => habT(t), 2);
  if (hasV('shadjan')) pool('Shadján', 50, 'Habilidades sociales y un Conocimiento de área de su comunidad', t => habT(t) && (['Generales', 'Conocimientos de área'].includes(t.cat)), 2);
  if (hasV('demonios')) pool('Entrenado por Demonios (' + fxV.filter(f => f === 'demonios').length + ' × 50)', 50 * fxV.filter(f => f === 'demonios').length, 'cualquier habilidad', habT, 5);
  if (hasV('zahid')) pool('Zahid (mínimos de Habilidades)', 90, 'Concentración, Conocimiento del Dominio, Derecho islámico, Meditación, Segunda vista, Teología islámica y Comprensión', enK(['concentracion', 'conocimiento-del-dominio', 'con-divino', 'derecho-islamico', 'meditacion', 'segunda-vista', 'teologia-islamica', 'comprension']), 1);
  if (hasV('perfecto')) pool('Perfecto (mínimos de Habilidades)', 50, 'Iglesia, Concentración, Conocimiento del Dominio, Pureza, Teología y Trascendencia', enK(['iglesia', 'concentracion', 'conocimiento-del-dominio', 'con-divino', 'pureza', 'teologia', 'trascendencia']), 1);
  if (hasV('redcap')) {
    const y = age != null ? Math.max(0, Math.min(15, age - 5)) : 0;
    pool('Boina Roja (' + y + ' años de formación a 20 px en vez de 15)', y * 5, 'habilidades', habT, 5);
  }
  const xpBudget = pools.reduce((s, p) => s + p.px, 0);
  const parts = pools.map(p => [p.n, p.px]);
  // what is spent: the px typed in each row (Affinity raises them when they count, not here)
  const targets = [];
  let artXp = 0;
  (d.hab || []).forEach(x => {
    const n = String(x.n || '').trim(), b = Math.max(0, numv(x.base));
    if (n && b) targets.push({ n: n, px: b, cat: x.cat || guessCat(n), k: tkey(n) });
  });
  ARTS.forEach(a => { const b = Math.max(0, numv(d.artes && d.artes[a])); artXp += b; if (b) targets.push({ n: a, px: b, art: true }); });
  // spell mastery: a score bought like an Ability (1 = 5 px, 2 = 15, 3 = 30); Hechizos dominados pays the first 50
  const msXp = (d.hechizos || []).filter(x => String(x.n || '').trim()).reduce((s, x) => s + maeIni(x), 0);
  const msBonus = hasV('dominados') ? 50 : 0;
  if (msXp > msBonus) targets.push({ n: 'Maestría de hechizos', px: msXp - msBonus, ms: true });
  const xpSpent = targets.reduce((s, t) => s + t.px, 0);
  if (!isMagic(cls) && cls !== 'otro' && artXp > 0) mal('art', 'Solo los magos y los aprendices tienen Artes.');
  const spSpent = (d.hechizos || []).filter(x => String(x.n || '').trim()).reduce((s, x) => s + Math.max(0, numv(x.nivel)), 0);
  const overSp = Math.max(0, spSpent - spBudget);
  // after the Gauntlet: points for px or spell levels; the spells that do not fit their budget take theirs first
  pool('Tras el Guantelete', Math.max(0, shared - overSp), null, () => true, 9);
  const reparto = repartoPx(pools, targets);
  const sinOrigen = reparto.sinOrigen, overXp = sinOrigen.reduce((s, t) => s + t.px, 0);
  const sharedXp = (reparto.pools.find(p => p.n === 'Tras el Guantelete') || { used: 0 }).used;
  const usedShared = sharedXp + overSp;
  const native = (d.hab || []).some(x => (x.cat || guessCat(x.n)) === 'Idiomas vivos' && numv(x.base) >= 75);
  if (cls !== 'otro') {
    if (overSp > shared) mal('hz', 'Los hechizos suman ' + spSpent + ' niveles y el presupuesto es de ' + spBudget + (shared ? ' (+' + shared + ' tras el Guantelete)' : '') + '.');
    if (overXp) mal('cr', (xpSpent > xpBudget + Math.max(0, shared - overSp) ? 'La experiencia gastada (' + xpSpent + ' px) supera el presupuesto. ' : '')
      + 'Estos px no tienen de dónde salir con las reglas de reparto: ' + sinOrigen.map(t => t.n + ' (' + t.px + ' px)').join(', ') + '. Mira «De dónde sale cada px».');
    if (!native && !(preset && !preset.nativa) && !hasD('feral')) avisa('cr:lengua', 'Falta la lengua materna, a nivel 5 (sus 75 px ya están en el presupuesto).');
    lines.push({ k: 'px', n: xpSpent, m: xpBudget, l: 'Experiencia', s: 'PX', short: xpSpent + '/' + xpBudget, txt: xpSpent + ' de ' + xpBudget + ' px', st: overXp ? 'over' : xpSpent < xpBudget ? 'under' : 'ok' });
    if (isMagic(cls)) lines.push({ k: 'hz', n: spSpent, m: spBudget, l: 'Hechizos', s: 'Hechizos', short: spSpent + '/' + spBudget, txt: spSpent + ' de ' + spBudget + ' niveles', st: overSp > shared ? 'over' : spSpent < spBudget ? 'under' : 'ok' });
    if (shared) lines.push({ k: 'post', n: usedShared, m: shared, l: 'Tras el Guantelete', s: 'Post', short: usedShared + '/' + shared, txt: usedShared + ' de ' + shared + ' puntos (PX o niveles)', st: overSp > shared || overXp ? 'over' : usedShared < shared ? 'under' : 'ok' });
    if (msBonus) lines.push({ k: 'ms', n: Math.min(msXp, msBonus), m: msBonus, l: 'Maestría de hechizos', s: 'Maest.', short: Math.min(msXp, msBonus) + '/' + msBonus,
      txt: Math.min(msXp, msBonus) + ' de ' + msBonus + ' px' + (msXp > msBonus ? ' (y ' + (msXp - msBonus) + ' de la experiencia)' : ''), st: msXp < msBonus ? 'under' : 'ok' });
    // the px of a source with a rule that are left: nothing else may use them
    reparto.pools.forEach(p => { if (p.regla && p.pri <= 3 && p.used < p.px && !(p.n === 'Lengua materna' && !native)) avisa('cr', 'Quedan ' + (p.px - p.used) + ' de los ' + p.px + ' px de «' + p.n + '» sin gastar: solo valen para ' + p.regla + '.'); });
  }
  // 4. limits on abilities (Affinity lets one pass the age cap by 2)
  const cap = abilityCap(age);
  const over = [];
  (d.hab || []).forEach(x => {
    if (!String(x.n || '').trim()) return;
    const on = afHab(fx, x.n), L = nivelHab(x.n, afXp(numv(x.base), multPx(fx, x.n, x.cat)), d.hab);
    if (!acelerada(x.n, d.hab) && L > cap + (on ? 2 : 0)) over.push(x.n + ' ' + L);   // (an accelerated Ability goes up as an Art, with no limit by age: HMRE, p. 139)
  });
  if (over.length && cls !== 'otro') avisa('hab', 'Con ' + (age == null ? '?' : age) + ' años, ninguna habilidad debería pasar de ' + cap + ' al crear el personaje (' + (cap + 2) + ' con Afinidad): ' + over.join(', ') + '.');
  const ax = accessOf(d);
  if (ax) {
    const used = {};
    (d.hab || []).forEach(x => { const c = grpOf(x.cat || guessCat(x.n)); if (numv(x.base) > 0 && G_RESTR.includes(c) && !ax.acc.has(c) && !ax.hab.has(tkey(x.n))) (used[c] = used[c] || []).push(x.n); });
    let gs = Object.keys(used).sort((a, b) => used[b].length - used[a].length);
    // each choice not made yet opens one group (the narrowest choices first)
    ax.pend.slice().sort((a, b) => a.length - b.length).forEach(l => { const i = gs.findIndex(g => l.includes(g)); if (i >= 0) gs.splice(i, 1); });
    gs.forEach(g => avisa('hab', used[g].join(', ') + ': las habilidades ' + G_TXT[g] + ' necesitan una virtud que las permita (' + G_HOW[g] + (ax.pend.length ? '; la suya solo abre un grupo' : '') + ').'));
  }
  const sobre = (d.hab || []).filter(x => numv(x.base) > 0 && (x.cat || guessCat(x.n)) === 'Sobrenaturales');
  if (sobre.length && !V.some(x => catV(x) === 'sobrenatural')) avisa('hab', sobre.map(x => x.n).join(', ') + ': las habilidades sobrenaturales necesitan su virtud sobrenatural.');
  // 5. each spell at most Technique + Form + Intelligence + Magic Theory + 3 (Arts as the sheet counts them, Puissant included)
  if (isMagic(cls)) {
    const { teo, cap } = spellCap(d);
    const big = [];
    (d.hechizos || []).forEach(s => {
      const t = artOf(s.tec), f = artOf(s.forma), lv = numv(s.nivel);
      if (!t || !f || !lv) return;
      const lab = cap(t, f);
      if (lv > lab) big.push('«' + s.n + '» (' + lv + ', máximo ' + lab + ')');
    });
    if (big.length) avisa('hz', 'Hechizos por encima de Técnica + Forma + Inteligencia + ' + teo + ' + 3: ' + big.join(', ') + '.');
  }
  if (cls !== 'otro' && !(d.personalidad || []).some(t => String(t.n || '').trim())) avisa('car:rasgos', 'Faltan los rasgos de personalidad: tres, con valores de −3 a +3.');
  // 6. what the book recommends for new characters (Creación detallada, pp. 58-65): the Abilities a magus needs, how far an Art may go,
  //    the age to start at
  const habLv = key => { const x = (d.hab || []).find(a => tkey(a.n) === key); return x ? abLvl(afXp(numv(x.base), multPx(fx, x.n, x.cat))) : 0; };
  const acad = (d.hab || []).filter(x => numv(x.base) > 0 && (x.cat || guessCat(x.n)) === 'Académicas' && !/^(latin|griego|hebreo|arabe)$/.test(tkey(x.n)));
  if (acad.length && Math.max(habLv('latin'), habLv('griego'), habLv('hebreo'), habLv('arabe')) < 3) avisa('hab', 'Según el libro, un Conocimiento Académico (' + acad.map(x => x.n).join(', ') + ') pide 3 puntos como mínimo en Latín, Griego, Hebreo o Árabe.');
  if (cls === 'mago') {
    const parma = habLv('parma-magica'), teo = habLv('teoria-magica'), lat = habLv('latin'), al = habLv('artes-liberales');
    const falta = [];
    if (parma < 1) falta.push('Parma Mágica 1');
    if (teo < 1) falta.push('Teoría Mágica 1');
    if (lat < 1) falta.push('Latín 1');
    if (falta.length) avisa('hab:minimos', 'Según el libro, un magus necesita como mínimo ' + falta.join(', ') + ': con menos no lo admiten en la Orden.');
    else {
      if (lat < 4 || al < 1) avisa('hab', 'Con Latín menor de 4 o sin Artes Liberales, no puede leer los libros de la Orden (Latín ' + lat + ', Artes Liberales ' + al + ').');
      if (lat < 5) avisa('hab', 'Con Latín menor de 5 no puede escribir libros (Latín ' + lat + ').');
      if (teo < 3) avisa('hab', 'Una Teoría Mágica por debajo de 3 es mediocre y no deja construir un laboratorio propio (tiene ' + teo + ').');
    }
    if (parma > 1 && age != null && age <= ea + 16) avisa('hab', 'Parma Mágica ' + parma + ' nada más acabar el aprendizaje es raro: es lo último que se enseña (y el secreto final, solo tras jurar el Código).');
    const post = age != null ? Math.max(0, age - (ea + 15)) : 0, tope = 10 + Math.floor(post / 4), alto = [];
    ARTS.forEach(a => { const b = numv(d.artes && d.artes[a]); if (b) { const L = artLvl(afXp(b, fx.af.art.has(a))); if (L > tope) alto.push(a + ' ' + L); } });
    if (alto.length) avisa('art', 'Un Arte no debería pasar de ' + tope + ' (10 más 1 por cada cuatro años tras el aprendizaje' + (post ? '; ' + post + ' años' : '') + '): ' + alto.join(', ') + '. Pasarse de 55 px en un Arte es sobreespecializarse.');
  }
  if (age != null && age > 35) avisa('datos', 'Con ' + age + ' años hay que tirar el envejecimiento de cada año desde los 36 antes de empezar a jugar (hasta ' + (age - 35) + ' tiradas), y puede morir antes; si pasa, se vuelve un año atrás. El editor de envejecimiento de la ficha lo hace.');
  if (cls === 'companero' && age != null && age >= 30) avisa('datos', 'Los compañeros conviene crearlos jóvenes (menos de 30 años): un compañero adulto corre el riesgo de morir de viejo sin haber llegado a jugar una docena de veces.');
  if (age != null && age < 14) {
    const mod = age < 8 ? -4 : age < 10 ? -3 : age < 12 ? -2 : -1;
    avisa('datos', 'Es un niño de ' + age + ' años: se aplica ' + mod + ' a todas las Características mientras tanto (6-7: −4, 8-9: −3, 10-11: −2, 12-13: −1), y un niño de siete años no es más fuerte que un adulto aunque tenga Fuerza +3. Adapta con sentido común las virtudes y defectos.');
  }
  return { cls, age, lines, errors, avisos, items, parts, reparto: reparto.pools, sinOrigen, xpBudget, xpSpent, spBudget, spSpent, shared, cBudget, cSpent, vdCap, pv, pd, cap, unknown, msXp, msBonus };
}

/* ---------- drop-down options */
const VALOR_ORD = ['Menor', 'Mayor', 'Gratuita', 'Especial'];
const VALOR_TXT = {
  virtud: { Mayor: 'mayores, cuestan 3', Menor: 'menores, cuestan 1', Gratuita: 'gratuitas', Especial: 'especiales' },
  defecto: { Mayor: 'mayores, dan 3', Menor: 'menores, dan 1', Gratuita: 'gratuitos', Especial: 'especiales' }
};
const capFirst = s => s.charAt(0).toUpperCase() + s.slice(1);
const optH = (v, l) => '<option value="' + esc(v) + '">' + esc(l == null ? v : l) + '</option>';
const grpH = (label, inner) => inner ? '<optgroup label="' + esc(label) + '">' + inner + '</optgroup>' : '';
const VD_OPTS = {};
/* every virtue (or flaw) of a type, grouped by value; without a type, all of them grouped by type and value */
function vdOptionsHtml(clase, tipo) {
  const key = clase + '|' + (tipo || '');
  if (VD_OPTS[key]) return VD_OPTS[key];
  const idx = vdIndex();
  const groups = new Map();
  idx.list.forEach(e => {
    if (e.clase !== clase || (tipo && e.cat !== tipo) || idx.canon.get(e.dk) !== e) return;
    const v = VALOR_ORD.includes(e.valor) ? e.valor : 'Especial';
    const gk = e.cat + '|' + v;
    if (!groups.has(gk)) groups.set(gk, { cat: e.cat, v: v, items: [] });
    groups.get(gk).items.push(e);
  });
  const catOrd = c => { const i = idx.cats[clase].indexOf(c); return i < 0 ? 99 : i; };
  let html = optH('', clase === 'virtud' ? '— Elige una virtud —' : '— Elige un defecto —');
  [...groups.values()].sort((a, b) => catOrd(a.cat) - catOrd(b.cat) || VALOR_ORD.indexOf(a.v) - VALOR_ORD.indexOf(b.v)).forEach(g => {
    g.items.sort((a, b) => a.n.localeCompare(b.n, 'es'));
    html += grpH(tipo ? capFirst(VALOR_TXT[clase][g.v]) : g.cat + ' · ' + VALOR_TXT[clase][g.v], g.items.map(e => optH(e.i, e.n + (e.core ? '' : ' · ' + bookAbbr(e)))).join(''));
  });
  html += optH('__otra', '✎ Otra, escrita a mano');
  VD_OPTS[key] = html;
  return html;
}
/* what a Maña, Afinidad or Característica Notable/Mediocre can apply to; abilities already on the sheet first */
function objOptionsHtml(kind, d) {
  if (kind === 'art') return optH('', '— Elige —') + grpH('Técnicas', ARTS_T.map(a => optH(a)).join('')) + grpH('Formas', ARTS_F.map(a => optH(a)).join(''));
  if (kind === 'car') return optH('', '— Elige —') + CHARS.map(c => optH(c)).join('');
  if (kind === 'reino') return optH('', '— Elige el reino —') + REINOS.map(([v, l]) => optH(v, l)).join('');
  if (kind === 'forma') return optH('', '— Elige la Forma —') + ARTS_F.map(a => optH(a)).join('');
  if (kind === 'tec') return optH('', '— Elige la Técnica —') + ARTS_T.map(a => optH(a)).join('');
  if (kind === 'casa') return optH('', '— Elige la casa —') + CASAS.map(c => optH(c)).join('');
  const mine = [], seen = new Set();
  (d.hab || []).forEach(x => { const n = String(x.n || '').trim(); if (n && !seen.has(claveHab(n))) { seen.add(claveHab(n)); mine.push(n); } });
  let html = optH('', '— Elige —') + grpH('En la ficha', mine.sort((a, b) => a.localeCompare(b, 'es')).map(n => optH(n)).join(''));
  Object.keys(ABIL_STD).forEach(c => { html += grpH(c, ABIL_STD[c].filter(n => !seen.has(claveHab(n))).map(n => optH(n)).join('')); });
  return html;
}
// «habilidades académicas», «Latín y Artes Liberales», or both; '' if it opens nothing
function accesoTxt(x, clase) {
  const a = accesoDe(x, clase), lista = l => l.join(', ').replace(/, ([^,]*)$/, ' y $1');
  if (a.elige) return 'un grupo de habilidades, a elegir: ' + a.elige.map(k => G_TXT[k]).join(', ').replace(/, ([^,]*)$/, ' o $1');
  const g = a.g.length ? 'habilidades ' + lista(a.g.map(k => G_TXT[k])) : '';
  const s = lista(a.hab.filter(n => !HAB_ALIAS.includes(n) && !(n === 'Latín' && a.g.includes('Académicas'))));
  return g && s ? g + ', además de ' + s : g || s;
}
function vdEffTxt(x, clase, f) {
  if (FX_TXT[f]) return FX_TXT[f];
  const t = accesoTxt(x, clase);
  return t ? 'Permite ' + t + (accesoDe(x, clase).elige ? '.' : ' al crearlo.') : '';
}

export { bookAbbr, ANIMALES_FORMA, tamTxt, tipoSangreDe, sangreUnica, tieneDon, esHermetica, rasgosDeDefectos, LISTAS_DETALLE, detalleOptsHtml, etqChips, VD_ETQ, spellCap, pideNota, sobGranted, vdBloqueo, vdReset, AFIN_POR, casaVariantes, ensureHouse, habReino, magiaFx, vdReinoFijo, REINO_POW, REINO_POW_TXT, vdSobHab, abilityCap, accessOf, accesoTxt, ageOf, catOf, CLASE, CLASE_TXT, creationCheck, DRAFT_KEY, ensureGift, FX_OBJ, G_HOW, G_RESTR, G_TXT, GENERO, GENERO_TXT, grpOf, isMagic, vdGen, objOptionsHtml, PRESETS, PROPIAS, SLOT_TXT, valorOf, vdEffects, vdEffTxt, vdEntry, vdFind, vdFx, vdGrantOf, vdGrantSync, vdIndex, vdLabel, vdNest, vdNormalize, vdEvolve, vdNota, vdRef, vdOptionsHtml, vdSlots, vdTarget };
