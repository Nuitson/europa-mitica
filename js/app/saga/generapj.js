/* Personajes al azar para una alianza (la pestaña «Personajes» del editor de alianzas, saga/creadoralianza.js), para no tener que pensar
   cada PNJ: una ventana pequeña con lo que importa de cada uno y una vista previa que se repite con «Otro» hasta que guste.
   - Mago: Casa, edad y áreas favoritas (Técnicas, Formas y una Habilidad). Sale de la plantilla de su Casa (data/plantillas.json, a los
     25 años, recién salido del aprendizaje) y cada año más suma 30 PX (ArM5, pág. 31): la mitad a sus Artes favoritas, un cuarto a
     niveles de hechizos y el resto a su Habilidad favorita, Teoría Mágica y Penetración. Sus virtudes y defectos siguen lo elegido (vdSegunElegido),
     y también las Artes en que es mejor (artesSegunElegido) y sus hechizos (hechizosSegun): como los magos hechos a mano de los blogs
     (data/homebrew), que aprenden nueve de cada diez hechizos con sus mejores Artes y concentran en ellas Maña, Afinidad y Focus.
   - Compañero y grog: su especialidad (guerrero, erudito, artesano, especialista o social; el grog, guerrero, sirviente, transportista, jornalero o especialista)
     elige una de las plantillas del libro básico o de «Alianzas» que encajan; cada año por encima de la edad de la plantilla suma 15 PX
     a sus mejores Habilidades.
   - Animal mágico: una bestia con Poder Mágico del Bestiario (libro básico y «Reinos de Poder: La Magia»), con el Poder que se elija.
   Los nombres de grogs y compañeros, y su lengua materna, son los de la gente del lugar de la alianza hacia 1200 (nombreslengua.js); los magos, en latín.
   Se guarda como PNJ (o personaje de la saga, en la alianza de la saga) y la alianza lo añade a sus habitantes. */
import { ABBR, ARTS, ARTS_F, ARTS_T, h, norm } from '../base.js';
import { CASAS, CHARS, S, tkey } from './state.js';
import { dbWrite, falta, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { costeHab, nivelHab, artCost, artLvl, catHab, curSeason, guessCat, newId, numv } from './rules.js';
import { aBorrador, cargarPlantillas } from './plantillas.js';
import { campoImg, guardaImagen, tipoPj } from './imagenes.js';
import { hechCat } from '../info.js';
import { gentes, mezclaTxt, nombreLocal, soloCristianos, ZONAS, zonaDe } from './nombreslengua.js';
import { TRIBUNALES } from '../tribunales.js';
import { creationCheck, ensureHouse, rasgosDeDefectos, spellCap, valorOf, vdFind, vdLabel, vdNota } from '../creation/rules.js';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
/* how it is saved: a PNJ, unpublished; a grog of the saga's covenant, hidden until a player chooses it (grogselegir.js); anyone else, in sight */
const estadoDe = (doc, ctx) => (ctx.pnj ? { publicado: false, pnj: true } : doc.tipo === 'Grog' && S.owner === true ? { publicado: false, porElegir: true } : { publicado: S.owner === true });
const pick = L => L[Math.floor(Math.random() * L.length)];
// the covenant it is made for (ctx.alianza, its name): the field «Alianza» of its sheet
const deAlianza = ctx => (ctx.alianza ? { lugar: ctx.alianza } : null);
const shuffle = L => L.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

/* Latin names for the magi, and those of the animals (the people of the covenant, by the languages of its place: nombreslengua.js) */
const LATIN = {
  m: ['Aurelius', 'Bartholomaeus', 'Caecilius', 'Cassius', 'Corvinus', 'Decimus', 'Fabricius', 'Gaius', 'Hilarius', 'Iulianus', 'Lucanus', 'Marcellus', 'Octavianus', 'Quintus', 'Severus', 'Tiberius', 'Valerius', 'Vitalis', 'Ambrosius', 'Crescens', 'Felix', 'Laurentius'],
  f: ['Aemilia', 'Antonia', 'Aurelia', 'Caecilia', 'Claudia', 'Cornelia', 'Domitia', 'Fabia', 'Flavia', 'Iulia', 'Livia', 'Lucretia', 'Marcella', 'Octavia', 'Placidia', 'Prisca', 'Sabina', 'Serena', 'Valeria', 'Vibia', 'Galla', 'Honoria']
};
const ANIMAL_N = ['Ceniza', 'Brasa', 'Sombra', 'Escarcha', 'Aurora', 'Trueno', 'Niebla', 'Ámbar', 'Lucero', 'Centella', 'Pizarra', 'Viento Negro', 'Ojo de Luna', 'Azabache', 'Rocío', 'Hollín'];

/* the specialities: the templates of data/plantillas.json that fit each one (by their names; the companion ones first) */
const ESP_COMP = [['guerrero', 'Guerrero', ['Caballero', 'Maestro de Armas', 'Veterano con Canas', 'Berserker', 'Tipo Duro']],
  ['erudito', 'Erudito', ['Erudita', 'Sacerdote', 'Sabio', 'Escriba', 'Capellán']],
  ['artesano', 'Artesano', ['Herrero', 'Artesano o Artesana', 'Soplador de Vidrio', 'Artista', 'Panadero']],
  ['especialista', 'Especialista', ['Bruja', 'Cazador', 'Especialista', 'Agricultor']],
  ['social', 'Social', ['Pícaro', 'Juglar', 'Agente Político', 'Señor del Feudo', 'Dama del Feudo', 'Criada Espía', 'Ladrón']]];
const ESP_GROG = [['guerrero', 'Guerrero', ['Soldado Estándar', 'Tipo Duro', 'Berserker', 'Veterano con Canas', 'Maestro de Armas']],
  ['sirviente', 'Sirviente', ['Lavandera', 'Panadero', 'Criada Espía']],
  ['transportista', 'Transportista', ['Agricultor', 'Tipo Duro', 'Soldado Estándar']],
  ['jornalero', 'Jornalero', ['Agricultor']],
  ['especialista', 'Especialista (artesano, cazador, escriba…)', ['Herrero', 'Artesano o Artesana', 'Panadero', 'Soplador de Vidrio', 'Cazador', 'Especialista', 'Escriba']]];
// the role of a grog in the covenant (its group in the sheet of inhabitants), by its speciality
const ROL_DE = { guerrero: 'turba', sirviente: 'sirvientes', transportista: 'transportistas', jornalero: 'jornaleros', especialista: 'especialistas' };
// a companion's role, by its speciality (a craftsman is a specialist)
const ROL_COMP_DE = { especialista: 'especialistas', artesano: 'especialistas' };
/* what a specialist costs in Build Points (ArM5, p. 115; «Alianzas», p. 6): the Ability it is a specialist in (its trade, Profesión or
   Manufactura; if it has none, its best one that is not for fighting, a language, Atención or Atletismo); a teacher, Communication +
   Teaching + that Ability. { pts, hab: 'Profesión (herrero) 5', profesor: the cost as a teacher, when it has Teaching } */
const NO_ESP = /^(pelea|un arma|arma grande|arco|arrojadiza|atenci[oó]n|atletismo|ense[nñ]anza)$|lengua|lat[ií]n|griego|[áa]rabe|hebreo/i;
function pcEspecialista(doc) {
  const hs = (doc.hab || []).filter(x => x && x.cat !== 'Reputaciones' && x.cat !== 'Marciales').map(x => [String(x.n || ''), nivelHab(x.n, numv(x.base), doc.hab), catHab(x.n, x.cat)]).filter(x => x[1] > 0);
  const top = L => L.sort((a, b) => b[1] - a[1])[0];
  const mejor = top(hs.filter(x => /^(Manufacturas|Profesiones)$/.test(x[2]) || /^oficio/i.test(x[0]))) || top(hs.filter(x => !NO_ESP.test(x[0].trim())));
  if (!mejor) return { pts: 0, hab: '', profesor: 0 };
  const ens = (hs.find(x => /^ense[nñ]anza$/i.test(x[0].trim())) || [0, 0])[1];
  return { pts: mejor[1], hab: mejor[0] + ' ' + mejor[1], profesor: ens > 0 ? Math.max(0, numv((doc.car || {}).Comunicación) + ens + mejor[1]) : 0 };
}

const HAB_MAGO = ['Teoría Mágica', 'Penetración', 'Concentración', 'Parma Mágica', 'Precisión', 'Artes Liberales', 'Philosophiae', 'Derecho Hermético', 'Conocimiento Mágico', 'Medicina', 'Enseñanza', 'Liderazgo', 'Intriga', 'Latín'];
const PODERES = [['', 'Cualquiera'], ['bajo', 'Bajo (hasta 10)'], ['medio', 'Medio (11 a 25)'], ['alto', 'Alto (más de 25)']];

const ABR = { Inteligencia: 'Int', Percepción: 'Per', Presencia: 'Pre', Comunicación: 'Com', Fuerza: 'Fue', Vitalidad: 'Vit', Destreza: 'Des', Rapidez: 'Rap' };
const sg = n => (n > 0 ? '+' : '') + n;
// the sex a template says («La Bruja», «El Berserker»); «El Artesano o la Artesana» and the ones with no article (Juglar, Capellán, the Houses) fit both
const generoDe = t => { const n = String(t.nombre || ''); return / o la /i.test(n) ? '' : /^La /.test(n) ? 'f' : /^El /.test(n) ? 'm' : ''; };
const genero = t => generoDe(t) || pick(['m', 'f']);
const SEXO = { m: 'Hombre', f: 'Mujer' };
const latinDe = (g, casa) => pick(LATIN[g]) + ' ex ' + casa;
/* the people of the covenant's place (ctx.lugar: { coords, mapa, lugar, trib }), and the names already taken in the saga, so that none is repeated */
const gentesDe = l => gentes(l && l.zona ? ZONAS.find(z => z.n === l.zona) || null : zonaDe(l || {}), (l && l.trib) || '');
// (a priest, a chaplain or a feudal lord is not a Muslim nor a Jew)
const CRISTIANO = /sacerdote|capell[aá]n|monj|caballero|feudo/i;
const gentesPara = (t, G, trib) => (CRISTIANO.test(t.n + ' ' + t.nombre) ? soloCristianos(G) || soloCristianos(gentes(null, trib)) || G : G);
const nombresUsados = () => new Set(Object.values(S.pj).map(p => norm(p && p.nombre)));
/* its mother tongue goes in the sheet, where the template leaves it open («(Lenguaje materno)») */
function ponLengua(d, lengua) {
  const x = (d.hab || []).find(q => q && /^\(lenguaje/i.test(q.n));
  if (x) { x.n = lengua; x.cat = 'Idiomas vivos'; }
}

/* px into Abilities, one level at a time, to the one that has least of them (the cheapest next level) */
function subeHab(d, nombres, xp) {
  const lista = nombres.map(n => d.hab.find(x => norm(x.n) === norm(n)) || (d.hab.push({ n: n, cat: guessCat(n), esp: '', base: 0 }), d.hab[d.hab.length - 1]));
  for (let i = 0; i < 400 && lista.length; i++) {
    const x = lista.slice().sort((a, b) => nivelHab(a.n, numv(a.base)) - nivelHab(b.n, numv(b.base)))[0], l = nivelHab(x.n, numv(x.base)), coste = costeHab(x.n, l + 1) - numv(x.base);
    if (coste > xp) break;
    x.base = numv(x.base) + coste; xp -= coste;
  }
  return xp;
}
/* px into Arts, the same way */
function subeArtes(d, artes, xp) {
  for (let i = 0; i < 600 && artes.length; i++) {
    const a = artes.slice().sort((p, q) => artLvl(numv(d.artes[p])) - artLvl(numv(d.artes[q])))[0], l = artLvl(numv(d.artes[a])), coste = artCost(l + 1) - numv(d.artes[a]);
    if (coste > xp) break;
    d.artes[a] = numv(d.artes[a]) + coste; xp -= coste;
  }
  return xp;
}

/* a magus's virtues and flaws follow what was chosen: the template of his House has those of its example magus, whatever his Arts are.
   - The House's free Maña goes to the school of a favourite Art, if the House has one (Flambeau, Mercere).
   - Afinidad, Maña con Arte and Forma depurada pass to the favourite Arts; a Magical Focus, to the field of a favourite Form.
   - A Deficiencia never falls on a favourite Art: it goes to the one he knows least.
   - The points the template leaves free (most allow three more) buy Maña and Afinidad with the favourite Arts and Maña with the
     chosen Ability, or a virtue that goes with those Arts (TEMA), each one paid with a Minor Flaw that breaks no rule (creationCheck). Returns what it changed, for the notes */
const ESCUELA = { Flambeau: { Ignem: 'ignem', Perdo: 'perdo' }, Mercere: { Creo: 'creo', Muto: 'muto' } };
// (the field of a Focus follows the Technique too: healing for Creo Corpus, demons for Perdo or Rego Vim)
const focusDe = (forma, fav) => (forma === 'Corpus' && fav.includes('Creo') ? 'las heridas' : forma === 'Vim' && (fav.includes('Perdo') || fav.includes('Rego')) ? 'los demonios' : FOCUS[forma]);
const FOCUS = { Animal: 'los pájaros', Aquam: 'el hielo y la nieve', Auram: 'el clima', Corpus: 'la nigromancia', Herbam: 'la madera', Ignem: 'las llamas', Imaginem: 'las ilusiones', Mentem: 'las emociones', Terram: 'la piedra', Vim: 'los espíritus' };
const FOCUS_RE = { Auram: /clima/i, Ignem: /llama|fuego/i, Terram: /piedra/i };
// (Minor Virtues that go with an Art, with nothing else to say)
const TEMA = { Creo: ['Estímulo Vital'], Intellego: ['Perspicaz', 'Vista aguda', 'Intuición'], Muto: ['Magia discreta'], Perdo: ['Magia discreta', 'Magia Silenciosa'], Rego: ['Magia Persistente'], Animal: ['Inofensivo para los Animales'], Aquam: ['Constitución resistente'],
  Auram: ['Constitución resistente'], Corpus: ['Constitución resistente', 'Estímulo Vital'], Herbam: ['Constitución resistente'], Ignem: ['Estímulo Vital'], Imaginem: ['Creatividad', 'Magia discreta'], Mentem: ['Bendición de Venus', 'Mirada penetrante', 'Perspicaz'], Terram: ['Constitución resistente'], Vim: ['Efectos Complementarios', 'Magia Persistente'] };
// (Minor Flaws that need nothing else said; no two of the same line go together)
const DEF_MENOR = [['Optimista', 'Pesimista', 'Depresivo'], ['Humilde', 'Soberbia', 'Presuntuoso', 'Ambicioso'], ['Generoso', 'Avaricia', 'Envidia'], ['Solitario', 'Fisgón', 'Entrometido'], ['Temerario', 'Inseguro', 'Moderado'],
  ['Compasivo', 'Ira'], ['Nocturno'], ['Olvidadizo'], ['Obeso'], ['Corto de vista'], ['Desfigurado'], ['Propenso al mareo'], ['Jorobado']];
function vdSegunElegido(d, fav, hab) {
  const V = d.virtudes, D = d.defectos, cambios = [], gratis = x => x.valor === 'Gratuita' || x.casaGratis;
  const tiene = (en, obj) => V.some(x => x.en === en && x.obj === obj);
  const pasa = (x, obj) => { const a = vdLabel(x); x.obj = obj; cambios.push(vdLabel(x) + ' (en lugar de ' + a + ')'); };
  const esc = ESCUELA[d.casa], libre = esc && V.find(x => x.casaGratis && x.en === 'Puissant Art'), otra = libre && !fav.includes(libre.obj) && fav.find(a => esc[a]);
  if (otra) { const a = vdLabel(libre); V.splice(V.indexOf(libre), 1); d.linaje = esc[otra]; ensureHouse(d); cambios.push('Maña con ' + otra + ', gratuita por su Casa (en lugar de ' + a + ')'); }
  ['Puissant Art', 'Affinity with Art', 'Deft Form', 'Deft Technique'].forEach(en => {
    const vale = a => (en === 'Deft Form' ? ARTS_F : en === 'Deft Technique' ? ARTS_T : ARTS).includes(a);
    V.filter(x => x.en === en && !gratis(x) && !fav.includes(x.obj)).forEach(x => { const a = fav.find(f => vale(f) && !tiene(en, f)); if (a) pasa(x, a); });
  });
  // (Ex Miscellanea's belongs to its tradition, and Tremere's, to the House)
  const fo = V.find(x => /Magical Focus/.test(x.en || '') && !gratis(x)), forma = fav.find(a => ARTS_F.includes(a));
  if (fo && forma && d.casa !== 'Ex Miscellanea' && !fav.some(a => FOCUS_RE[a] && FOCUS_RE[a].test(fo.detalle || ''))) {
    const campo = focusDe(forma, fav);
    cambios.push(vdLabel(fo) + ': ' + campo + ' (en lugar de ' + (fo.detalle || 'otro campo') + ')'); fo.detalle = campo;
  }
  D.filter(x => /^Deficient (Technique|Form)$/.test(x.en || '') && !gratis(x) && fav.includes(x.obj)).forEach(x => {
    const L = shuffle(x.en === 'Deficient Form' ? ARTS_F : ARTS_T).filter(a => !fav.includes(a) && !V.concat(D).some(y => y.obj === a)).sort((a, b) => numv(d.artes[a]) - numv(d.artes[b]));
    if (L.length) pasa(x, L[0]);
    else D.splice(D.indexOf(x), 1, nuevo(pick(['Magia dolorosa', 'Maestro Humillante']), 'defecto'));   // (every one is a favourite)
  });
  function nuevo(n, clase, obj) {
    const e = vdFind(n, clase, 'Menor');
    return e ? Object.assign({ n: e.n, en: e.en, cat: e.cat, valor: e.valor }, obj ? { obj: obj } : {}, vdNota(e) ? { nota: vdNota(e) } : {}) : null;
  }
  const pts = (L, cl) => L.reduce((s, x) => { const v = valorOf(x, cl); return s + (v === 'Mayor' ? 3 : v === 'Menor' ? 1 : 0); }, 0);
  const quiere = [['Maña con Arte', fav[0]]].concat(hab ? [['Maña con (Habilidad)', hab]] : [], [['Afinidad con Arte', fav[0]]], Math.random() < 0.5 ? [[pick(TEMA[pick(fav)])]] : [], fav.slice(1).flatMap(a => [['Maña con Arte', a], ['Afinidad con Arte', a]]));
  const mal = () => { const c = creationCheck(d); return c.avisos.length + c.errors.length; };
  let n = 0;
  for (const [nom, obj] of quiere) {
    if (n >= 3) break;
    const x = nuevo(nom, 'virtud', obj);
    if (!x || tiene(x.en, obj) || (!obj && V.some(y => norm(y.n) === norm(x.n)))) continue;
    const base = mal();
    let pago = null;
    if (pts(V, 'virtud') >= pts(D, 'defecto')) {
      if (pts(D, 'defecto') >= 10) break;
      const hay = y => D.some(z => norm(z.n) === norm(y));
      for (const linea of shuffle(DEF_MENOR.filter(l => !l.some(hay)))) {
        const y = nuevo(pick(linea), 'defecto');
        if (!y) continue;
        D.push(y);
        if (mal() <= base) { pago = y; break; }
        D.pop();
      }
      if (!pago) break;
    }
    V.push(x); n++;
    if (pago) rasgosDeDefectos([pago], d.genero).forEach(r => { if (!d.personalidad.some(p => norm(p.n) === norm(r.n))) d.personalidad.push({ n: r.n, v: r.min }); });
    cambios.push(vdLabel(x) + (pago ? ', a cambio de ' + vdLabel(pago, d.genero) : ''));
  }
  return cambios;
}

/* his best Arts are the ones he studies: the highest Technique and Form of the template change places with the favourite ones (the same px) */
function artesSegunElegido(d, fav) {
  [ARTS_T, ARTS_F].forEach(L => fav.filter(a => L.includes(a)).forEach(f => {
    const alta = L.filter(a => !fav.includes(a)).sort((a, b) => numv(d.artes[b]) - numv(d.artes[a]))[0];
    if (alta && numv(d.artes[alta]) > numv(d.artes[f])) { const v = numv(d.artes[f]); d.artes[f] = numv(d.artes[alta]); d.artes[alta] = v; }
  }));
}
// (the spells of the infernal and divine books, the sahirs and the war and academy books are not what a master teaches an apprentice)
const OTRA_MAGIA = /^(ri|rd|sx|lom|aa)-/;
/* his spells, of the catalogue (cat: hechCat().list; no rituals), by the levels he may learn: Technique + Form + Intelligence + Magic Theory + 3, with
   the lowest Art when it has requisites. The template's that use his favourite Arts stay; the rest are chosen by weight, those of two
   favourites first and those of the core book (the ones with en) before the others, at most three of the same Technique and Form, and none of two Arts he hardly knows */
function hechizosSegun(d, fav, niveles, cat) {
  const cap = spellCap(d, []).cap, lv = a => artLvl(numv(d.artes[a])), f = a => (fav.includes(a) ? 1 : 0), nv = x => numv(x.nivel);
  const req = e => (/opcional/i.test(e.req || '') ? [] : ARTS.filter(a => String(e.req || '').includes(a)));
  const tope = e => { const bajo = L => L.sort((a, b) => lv(a) - lv(b))[0], r = req(e); return cap(bajo([e.tec].concat(r.filter(a => ARTS_T.includes(a)))), bajo([e.forma].concat(r.filter(a => ARTS_F.includes(a))))); };
  // (the same spell under two names: the template says «Lanza de llamas» and the catalogue «Pilum de fuego», with the first as an alias)
  const llaves = x => { const e = (hechCat().byKey.get(tkey(x.n)) || [])[0]; return [x.n].concat(e ? [e.n, e.en] : [], x.en || []).filter(Boolean).map(norm); };
  const out = [], ya = new Set();
  let queda = niveles;
  const cabe = x => nv(x) > 0 && nv(x) <= queda && out.filter(y => y.tec === x.tec && y.forma === x.forma).length < 3 && !llaves(x).some(k => ya.has(k));
  const mete = x => { out.push(x); llaves(x).forEach(k => ya.add(k)); queda -= nv(x); };
  d.hechizos.filter(x => f(x.tec) + f(x.forma) > 0 && nv(x) <= cap(x.tec, x.forma)).sort((a, b) => f(b.tec) + f(b.forma) - f(a.tec) - f(a.forma)).forEach(x => { if (cabe(x) && (f(x.tec) + f(x.forma) === 2 || queda > niveles / 2)) mete(x); });
  let L = cat.filter(e => !e.rit && !OTRA_MAGIA.test(e.id) && nv(e) > 0 && nv(e) <= tope(e) && (f(e.tec) + f(e.forma) > 0 ? lv(e.tec) + lv(e.forma) >= 4 : lv(e.tec) >= 4 && lv(e.forma) >= 4))
    .map(e => ({ e: e, p: [1, 5, 25][f(e.tec) + f(e.forma)] * (e.en ? 4 : 1) * Math.pow(nv(e), 1.3) }));
  while (out.length < 30) {
    L = L.filter(x => cabe(x.e));
    if (!L.length) break;
    let r = Math.random() * L.reduce((s, x) => s + x.p, 0);
    const e = (L.find(x => (r -= x.p) <= 0) || L[L.length - 1]).e;
    mete({ n: e.n, tec: e.tec, forma: e.forma, nivel: e.nivel, alc: e.alc || '', dur: e.dur || '', obj: e.obj || '', nota: '', cat: e.id });
  }
  const orden = x => ARTS.indexOf(x.tec) * 100 + ARTS.indexOf(x.forma) * 1 + nv(x) / 1000;
  return out.sort((a, b) => orden(a) - orden(b));
}

/* a human: the draft of the sheet (creation/editor.js) and what the preview says */
function humano(T, o) {
  const [ca] = curSeason();
  let t;
  if (o.k === 'consejo') t = T.find(x => x.grupo === 'magus' && x.casa === o.casa) || pick(T.filter(x => x.grupo === 'magus'));
  else {
    const lista = (o.k === 'turba' ? ESP_GROG : ESP_COMP).find(e => e[0] === o.esp)[2];
    // (with a sex asked for, a template that says the other one is left out: no «La Lavandera» as a man; if none fits, any of the group that does)
    const encaja = x => !o.g || !generoDe(x) || generoDe(x) === o.g, grupo = T.filter(x => x.grupo === (o.k === 'turba' ? 'grog' : 'companero'));
    t = pick(T.filter(x => lista.some(n => norm(n) === norm(x.n)) && encaja(x))) || pick(grupo.filter(encaja)) || pick(T.filter(x => lista.some(n => norm(n) === norm(x.n)))) || pick(grupo);
  }
  const d = aBorrador(t), g = o.g && (!generoDe(t) || generoDe(t) === o.g) ? o.g : genero(t), mago = o.k === 'consejo';
  d.tipo = mago ? 'Magus' : o.k === 'turba' ? 'Grog' : 'Compañero';
  d.genero = g;
  const base = numv(t.edad) || 25, edad = numv(o.edad) > 0 ? Math.max(mago ? 25 : 15, Math.round(numv(o.edad))) : base + rnd(0, mago ? 15 : 8), extra = Math.max(0, edad - base);
  d.nacimiento = ca - edad;
  const notas = ['Generado al azar desde la plantilla «' + t.n + '», con ' + edad + ' años.'];
  if (mago) {
    // the favourite Arts (or a Technique and a Form at random) get half of the 30 px a year; the spells, a quarter; the rest, the Abilities
    const fav = o.artes.length ? o.artes.slice() : [pick(ARTS_T), pick(ARTS_F)];
    const px = 30 * extra, pxH = o.hech ? 5 * Math.floor(px / 20) : 0, pxA = Math.round(px * (o.hech ? 1 / 2 : 2 / 3));
    artesSegunElegido(d, fav);
    const cambios = vdSegunElegido(d, fav, o.hab);
    if (cambios.length) notas.push('Virtudes y defectos ajustados a lo elegido: ' + cambios.join('; ') + '.');
    const sobra = subeArtes(d, fav, pxA);
    subeHab(d, [o.hab || pick(HAB_MAGO), 'Teoría Mágica', 'Penetración'], px - pxA - pxH + sobra);
    if (o.hech) d.hechizos = hechizosSegun(d, fav, Math.min(creationCheck(d).spBudget, d.hechizos.reduce((s, x) => s + numv(x.nivel), 0)) + pxH, o.hech);
    d.concepto = (g === 'f' ? 'Maga' : 'Magus') + ' de la Casa ' + t.casa + ', estudios' + (g === 'f' ? 'a' : 'o') + ' de ' + new Intl.ListFormat('es').format(fav.concat(o.hab ? [o.hab] : []));
    if (extra) notas.push('Suma ' + px + ' PX por sus ' + extra + ' años después del aprendizaje (30 al año): sobre todo a ' + new Intl.ListFormat('es').format(fav) + (pxH ? ', y ' + pxH + ' de ellos en niveles de hechizos.' : '.'));
    notas.push('Sus mejores Artes son las que más estudia' + (o.hech ? ', y sus hechizos salen del catálogo según ellas.' : '. Los hechizos son los de la plantilla.'));
  } else {
    if (extra) { subeHab(d, d.hab.filter(x => x.cat !== 'Reputaciones').sort((a, b) => numv(b.base) - numv(a.base)).slice(0, 3).map(x => x.n), 15 * extra); notas.push('Suma ' + 15 * extra + ' PX a sus mejores Habilidades por tener ' + extra + (extra === 1 ? ' año' : ' años') + ' más que la plantilla (15 al año).'); }
    const esp = (o.k === 'turba' ? ESP_GROG : ESP_COMP).find(e => e[0] === o.esp)[1].replace(/ \(.*\)$/, '');
    d.concepto = esp + ': ' + String(t.nombre || t.n).replace(/^(El|La) /, '').toLowerCase();
  }
  if (o.d) notas.unshift((o.libro ? 'Según «' + o.libro + '»: ' : '') + o.d);
  d.notas = notas.concat([d.notas || '']).filter(Boolean).join('\n');
  if (mago) d.nombre = o.nombre || latinDe(g, t.casa);
  else {
    const G = gentesPara(t, o.gente || gentes(null, ''), o.trib), q = nombreLocal(g, G, o.usados || nombresUsados());
    d.nombre = o.nombre || q.n;
    ponLengua(d, q.lengua);
    d.notas = (d.notas ? d.notas + '\n' : '') + 'Lengua materna: ' + q.lengua + (G.n ? ', de las que se hablaban hacia 1200 en ' + G.n : '') + '.';
    o.sale = { G, pueblo: q.pueblo };   // («Otro nombre» keeps its people, and so its language)
  }
  return d;
}

/* the preview: who comes out, before saving it */
function vistaHumano(d, esp) {
  const top = (L, f) => L.slice().sort((a, b) => b[1] - a[1]).filter(x => x[1] > 0).slice(0, f).map(x => x[0] + ' ' + x[1]).join(', ');
  const [ca] = curSeason();
  const filas = [['Concepto', d.concepto], ['Género', SEXO[d.genero] || '—'], ['Edad', (ca - numv(d.nacimiento)) + ' años'], ['Características', CHARS.map(c => ABR[c] + ' ' + sg(numv(d.car[c]))).join(', ')]];
  if (d.tipo === 'Magus') filas.push(['Artes', top(ARTS.map(a => [a, artLvl(numv(d.artes[a]))]), 6)]);
  filas.push(['Habilidades', top(d.hab.filter(x => x.cat !== 'Reputaciones').map(x => [x.n, nivelHab(x.n, numv(x.base), d.hab)]), 6)]);
  if (esp) { const c = pcEspecialista(d); filas.push(['Puntos de Construcción', c.pts ? c.pts + ' como especialista (su Habilidad de especialista, ' + c.hab + ')' + (c.profesor ? '; ' + c.profesor + ' como profesor (Comunicación + Enseñanza + ' + c.hab + ')' : '') : 'ninguno: no tiene una Habilidad de especialista']); }
  // (all of them, as the sheet names them; the Gift and the free status of a magus go without saying)
  const vds = L => L.filter(x => !/^(El Don|Magus Hermético)$/i.test(x.n)).map(x => vdLabel(x, d.genero) + (x.detalle ? ' (' + x.detalle + ')' : '')).join(', ') || '—';
  if (d.tipo === 'Magus') filas.push(['Hechizos', d.hechizos.map(x => x.n + ' (' + ABBR[x.tec] + ABBR[x.forma] + ' ' + x.nivel + ')').join(', ') || '—']);
  filas.push(['Virtudes', vds(d.virtudes)], ['Defectos', vds(d.defectos)]);
  return h('dl', { class: 'kv gen-kv' }, [].concat(...filas.map(([k, v]) => [h('dt', { text: k }), h('dd', { text: v })])));
}

/* the magical animals of the Bestiary, by their Might */
async function animales() {
  const [{ CRIATURAS }, { MAGIA }] = await Promise.all([import('./bestiariodatos.js'), import('./bestiariomagia.js')]);
  return CRIATURAS.concat(MAGIA).filter(e => e && e.c && e.reino === 'magica' && numv(e.c.poder) > 0 && (e.c.animal || /animal/i.test(e.c.forma || '')));
}
const encajaPoder = (e, p) => { const n = numv(e.c.poder); return !p || (p === 'bajo' ? n <= 10 : p === 'medio' ? n > 10 && n <= 25 : n > 25); };

/* k: the group of the inhabitants (consejo, companeros, turba, animales); ctx: { pnj, alianza: its name in the sheet, para: the covenant's name, alCrear(pid, doc), and for a magus
   already in the census, pref: { nombre, casa, edad, artes, hab, g, d, libro }, what his Tribunal book says of him, chosen beforehand } */
async function openGenerarPj(k, ctx) {
  const titulo = { consejo: 'un mago', companeros: 'un compañero', turba: 'un grog', animales: 'un ser mágico' }[k];
  let T = [], A = [];
  try { if (k === 'animales') A = await animales(); else T = await cargarPlantillas(); } catch (err) { toast('No se han podido cargar las plantillas: prueba otra vez.'); return; }
  const pf = (k === 'consejo' && ctx.pref) || {};
  const o = { k: k, casa: CASAS.includes(pf.casa) ? pf.casa : '', edad: pf.edad ? String(pf.edad) : '', artes: (pf.artes || []).filter(a => ARTS_T.includes(a) || ARTS_F.includes(a)), hab: HAB_MAGO.includes(pf.hab) ? pf.hab : '', esp: '', poder: '',
    g: pf.g === 'f' || pf.g === 'm' ? pf.g : '', nombre: pf.nombre || '', d: pf.d || '', libro: pf.libro || '' };
  const opciones = [];
  if (k === 'consejo') {
    const arteBox = h('div', { class: 'gen-artes', role: 'group', 'aria-label': 'Artes favoritas' }, [['Técnicas', ARTS_T], ['Formas', ARTS_F]].map(([t, L]) => h('div', null, [h('span', { class: 'fh', text: t + ': ' }),
      ...L.map(a => h('label', { class: 'gen-chip' }, [h('input', { type: 'checkbox', checked: o.artes.includes(a) ? true : null, onchange: ev => { o.artes = o.artes.filter(x => x !== a); if (ev.target.checked) o.artes.push(a); } }), ' ' + a]))])));
    if (o.d) opciones.push(h('div', { class: 'note gen-desc' }, [h('b', { text: (o.libro ? 'Según «' + o.libro + '»' : 'Del libro') + ': ' }), o.d, h('br'), h('span', { class: 'fh', text: 'Ya están marcadas sus preferencias; cámbialas si quieres.' })]));
    opciones.push(h('div', { class: 'fld-row' }, [field('Casa', sel([['', 'Al azar']].concat(CASAS), o.casa, v => { o.casa = v; })),
      field('Edad', inp(o.edad, v => { o.edad = v; }, { type: 'number', min: '25', max: '200', inputmode: 'numeric', placeholder: '25 a 40' }), '25: recién salido del aprendizaje; cada año más, 30 PX.')]),
      h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Artes favoritas' }), arteBox, h('p', { class: 'fh', text: 'Las que más estudia: sus mejores Artes, sus hechizos y sus virtudes y defectos salen de ellas. Sin marcar: una Técnica y una Forma al azar.' })]),
      field('Habilidad favorita', sel([['', 'Al azar']].concat(HAB_MAGO), o.hab, v => { o.hab = v; })));
  } else if (k === 'animales') {
    opciones.push(field('Poder Mágico', sel(PODERES, '', v => { o.poder = v; }), A.length + ' bestias con Poder Mágico en el Bestiario (libro básico y «Reinos de Poder: La Magia»).'));
  } else {
    const L = k === 'turba' ? ESP_GROG : ESP_COMP;
    opciones.push(h('div', { class: 'fld-row' }, [field('Especialidad', sel([['', 'Al azar']].concat(L.map(e => [e[0], e[1]])), '', v => { o.esp = v; }), L.map(e => e[1] + ': ' + e[2].join(', ').toLowerCase()).join('. ') + '.'),
      field('Edad', inp('', v => { o.edad = v; }, { type: 'number', min: '15', max: '90', inputmode: 'numeric', placeholder: 'Al azar' }))]));
  }
  // the sex: asked for here (the names, the templates and the nicknames follow it) or at random
  if (k !== 'animales') opciones.unshift(field('Género', sel([['', 'Al azar'], ['m', 'Hombre'], ['f', 'Mujer']], o.g, v => { o.g = v; }), 'El nombre y la plantilla concuerdan con lo que elijas.'));
  // where its people are from: the zone of the covenant's place (or its whole Tribunal), to change it here for someone from elsewhere
  const lugar = Object.assign({ coords: '', mapa: '', lugar: '', trib: '' }, ctx.lugar || {});
  if (k === 'companeros' || k === 'turba') {
    const suya = zonaDe(lugar), dice = h('p', { class: 'fh', 'aria-live': 'polite' }), pinta = () => { dice.textContent = 'Lenguas hacia 1200 (aproximado): ' + mezclaTxt(gentesDe(lugar)) + '. De ellas salen el nombre y la lengua materna.'; };
    const op = z => h('option', { value: z.n, text: z.n }), tribs = TRIBUNALES.slice().sort((a, b) => (b[0] === lugar.trib) - (a[0] === lugar.trib));
    const s = h('select', { class: 'inp', onchange: ev => { lugar.zona = ev.target.value; pinta(); } }, [h('option', { value: '', text: suya ? suya.n + ' (donde está la alianza)' : 'Todo su Tribunal (la alianza no dice dónde está)' }),
      ...tribs.concat([['', 'Fuera de los Tribunales']]).map(([t, n]) => h('optgroup', { label: n.replace(/^(el|los) /, '') }, ZONAS.filter(z => z.trib === t).map(op)))]);
    pinta();
    opciones.push(field('De dónde es', s), dice);
  }
  // the preview and its name
  let d = null, e = null, espSale = '', salio = null;
  const rolDe = esp => (k === 'turba' ? ROL_DE[esp] || 'turba' : k === 'companeros' ? ROL_COMP_DE[esp] || '' : '');
  const nameIn = inp('', v => { if (d) d.nombre = v; else if (e) e.nombre = v; }, { maxlength: '80', 'aria-label': 'Nombre' });
  const vista = h('div', { class: 'gen-vista', 'aria-live': 'polite' });
  function genera() {
    if (k === 'animales') {
      const L = A.filter(x => encajaPoder(x, o.poder));
      if (!L.length) { vista.replaceChildren(h('p', { class: 'note', text: 'No hay ninguna bestia con ese Poder: elige otro.' })); e = null; return; }
      const x = pick(L);
      e = { x: x, nombre: pick(ANIMAL_N) };
      nameIn.value = e.nombre;
      vista.replaceChildren(h('dl', { class: 'kv gen-kv' }, [['Qué es', x.nombre + (x.concepto ? ' (' + x.concepto + ')' : '')], ['Poder Mágico', String(x.c.poder) + (x.c.forma ? ' (' + x.c.forma + ')' : '')], ['Tamaño', sg(numv(x.tam))],
        ['Poderes', (x.c.poderes || []).map(p => p.n).slice(0, 5).join(', ') || '—']].flatMap(([a, b]) => [h('dt', { text: a }), h('dd', { text: b })])));
      return;
    }
    const oo = salio = Object.assign({}, o, { gente: gentesDe(lugar), trib: lugar.trib, casa: o.casa || pick(CASAS), esp: o.esp || pick((k === 'turba' ? ESP_GROG : ESP_COMP).map(x => x[0])) });
    if (k === 'consejo' && hechCat().list.length) oo.hech = hechCat().list;
    d = humano(T, oo);
    espSale = oo.esp;
    nameIn.value = d.nombre;
    vista.replaceChildren(vistaHumano(d, rolDe(oo.esp) === 'especialistas'));
    fotoFld.redibuja();   // (the picture of its House, or of its role)
  }
  const otro = h('button', { type: 'button', class: 'btn ghost', onclick: () => genera() }, 'Otro al azar');
  const otroNombre = h('button', { type: 'button', class: 'btn ghost', onclick: () => { const n = k === 'animales' ? pick(ANIMAL_N) : k === 'consejo' ? latinDe(d.genero, (d.concepto.match(/Casa (.+?),/) || [])[1] || '') : nombreLocal(d.genero, salio.sale.G, nombresUsados(), salio.sale.pueblo).n; nameIn.value = n; if (d) d.nombre = n; else if (e) e.nombre = n; } }, 'Otro nombre');
  const crear = h('button', { type: 'button', class: 'btn' }, 'Crear y añadir a la alianza');
  // (its portrait, optional: without one, the picture of its kind)
  const ret = {}, fotoFld = campoImg(ret, () => (k === 'animales' ? 'animal' : tipoPj(d || {}, k === 'consejo' ? 'consejo' : rolDe(espSale) || k)), 'Retrato');
  const body = [h('p', { class: 'fh', text: 'Elige lo que importa; lo demás sale al azar. «Otro al azar» lo vuelve a sacar con lo elegido. Se guarda como ' + (ctx.pnj ? 'PNJ (solo lo ves tú hasta que lo publiques)' : k === 'turba' ? 'grog de la alianza, con la ficha oculta hasta que un jugador lo elija para jugarlo,' : 'personaje de la saga') + ' y se añade a ' + ctx.para + '; luego se cambia como cualquier ficha.' }),
    ...opciones, h('div', { class: 'gen-res' }, [h('div', { class: 'gen-nombre' }, [field('Nombre', nameIn, null, 'req'), otroNombre]), vista, fotoFld])];
  // (a portrait uploaded and in the end not used is cleaned up by the server's daily pass: core.js. A retry of «Crear» reuses it)
  const close = openModal('Generar ' + titulo + ' al azar', body, [crear, otro, h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cancelar')]);
  [...document.querySelectorAll('.modal')].pop().addEventListener('change', ev => { if (ev.target.closest('.gen-res')) return; genera(); });   // a choice changes, the preview follows
  genera();
  crear.addEventListener('click', async () => {
    const nombre = nameIn.value.trim();
    if (!nombre) { falta(nameIn, 'Escribe el nombre o pulsa «Otro nombre».'); return; }
    if (!d && !e) { falta(otro, 'Primero tiene que salir uno: cambia lo elegido o pulsa «Otro al azar».'); return; }
    crear.disabled = true;
    if (!await guardaImagen(ret)) { crear.disabled = false; return; }
    const retrato = ret.img && ret.img.id ? { retrato: { id: ret.img.id } } : null;
    let pid = null, doc = null;
    if (k === 'animales') {
      const m = await import('./bestiarioasist.js');
      pid = await m.añadeCriatura(Object.assign({}, e.x, { concepto: e.x.nombre }), { pnj: ctx.pnj, nombre: nombre });
      doc = pid ? S.pj[pid] : null;
      const mas = Object.assign({}, deAlianza(ctx), retrato);
      if (pid && doc && Object.keys(mas).length && await dbWrite(() => S.db.doc('personajes/' + pid).update(stamp(Object.assign({}, mas))), null)) { doc = Object.assign({}, doc, mas); localPut('pj', pid, doc); }
    } else {
      doc = Object.assign(d, { nombre: nombre, activo: true }, estadoDe(d, ctx), deAlianza(ctx), retrato || {});
      pid = newId(nombre);
      if (!await dbWrite(() => S.db.doc('personajes/' + pid).set(stamp(doc, true)), (ctx.pnj ? 'PNJ creado: ' : 'Personaje creado: ') + nombre)) pid = null;
      else localPut('pj', pid, doc);
    }
    crear.disabled = false;
    if (!pid) return;
    close();
    const rol = rolDe(espSale);
    await ctx.alCrear(pid, doc, rol, rol === 'especialistas' && doc ? pcEspecialista(doc).pts : 0);
  });
}

/* several grogs at random at once, with no window (the button «Rellenar al azar» of the covenant's editor): one for each speciality of
   the list (guerrero, sirviente, transportista…), saved as PNJ (ctx.pnj) or characters of the saga, in batches; [[pid, doc, group]] */
async function grogsAlAzar(esps, ctx) {
  const lugar = ctx.lugar || {}, gente = gentesDe(lugar), usados = nombresUsados();
  const T = await cargarPlantillas();
  const L = esps.map(it => {
    // (a text is a grog's speciality; {k: 'companeros', esp} asks for a companion)
    const k = typeof it === 'string' ? 'turba' : it.k, esp = typeof it === 'string' ? it : it.esp;
    // (at random: half men and half women, with a template that fits each)
    const d = humano(T, { k: k, esp: esp, artes: [], casa: '', edad: '', hab: '', g: pick(['m', 'f']), nombre: '', d: '', libro: '', gente: gente, trib: lugar.trib, usados: usados });
    const doc = Object.assign(d, { activo: true }, estadoDe(d, ctx), deAlianza(ctx));
    return [newId(doc.nombre), doc, k === 'companeros' ? 'companeros' : ROL_DE[esp] || 'turba'];
  });
  for (let i = 0; i < L.length; i += 300) {   // (the server takes at most 300 changes per request)
    const part = L.slice(i, i + 300);
    if (!await dbWrite(() => { const b = S.db.batch(); part.forEach(([pid, doc]) => b.set('personajes/' + pid, stamp(doc, true))); return b.commit(); }, null)) return null;
    part.forEach(([pid, doc]) => localPut('pj', pid, doc));
  }
  return L;
}

export { grogsAlAzar, openGenerarPj, pcEspecialista };
