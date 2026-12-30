/* The Equipo tab of a character: what they carry. It follows the «Equipo» tab of the saga's Drive sheets (weapons, shield,
   armour, clothing, backpack and coins) and lays it out like a game's character screen: the slots in use and the combat
   figures they give. Kept in pj.equipo; whoever can change the sheet changes it here.
   The tables are ArM5's (core book, weapons, shields and armour), as the sheets' «Data» tab has them. */
import { ARTS, artVar, h, norm } from '../base.js';
import { S, tkey } from './state.js';
import { menuContexto } from './menucontexto.js';
import { dbWrite, field, localPut, openModal, stamp, toast } from './core.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { activos, delAnimal, efectosDe, formaAbs, formaActiva, habMagica, magiaCriatura, modsEfectos, tamEf } from './virtudesjuego.js';
import { abCost, calc, canWrite, entriesOf, esMio, estadoFisico, habCanon, habLevel, numv, pjCar, quedaArm, saveHurt, sgn } from './rules.js';
import { ARMAS_LOM, ARMADURAS_LOM, SURCOATS_LOM, YELMOS_LOM } from './equipolom.js';
import { ICONOS } from './iconos.js';
import { esMovil } from './vistamovil.js';
import { reglaOf } from './reglasoficiales.js';
import { objetoReliquia, puntosVd } from './fe.js';
import { casillaCombate, enCombate, panelCombate } from './modocombate.js';
import { grupoCombate } from './grupo.js';
import { notasCombate } from './criaturavd.js';

/* ---------- the tables */
// [name, Ability, Initiative, Attack, Defence, Damage, range (paces), minimum Strength, load, cost]
const ARMAS = [
  ['Cuchillo', 'Pelea', 0, 1, 0, 2, '', -6, 0, 'Barato'], ['Daga', 'Pelea', 0, 2, 0, 3, '', -3, 0, 'Barato'],
  ['Guantelete', 'Pelea', 0, 0, 1, 2, '', null, 0, 'Barato'], ['Porra', 'Pelea', 0, 2, 0, 2, '', -2, 0, 'Barato'],
  ['Clava', 'Un arma', 1, 2, 1, 3, '', -3, 1, 'Estándar'], ['Espada corta', 'Un arma', 1, 3, 1, 5, '', -1, 2, 'Caro'],
  ['Espada larga', 'Un arma', 2, 4, 1, 6, '', 0, 2, 'Estándar'], ['Hacha', 'Un arma', 1, 4, 0, 6, '', 0, 1, 'Barato'],
  ['Hacha de mano', 'Un arma', 0, 3, 0, 4, '', -2, 1, 'Estándar'], ['Lanza', 'Un arma', 2, 4, 0, 6, '', 0, 2, 'Barato'],
  ['Lanza corta', 'Un arma', 2, 2, 0, 5, '', -1, 1, 'Estándar'], ['Maza', 'Un arma', 1, 3, 0, 8, '', 0, 2, 'Estándar'],
  ['Maza con cadena', 'Un arma', 2, 3, 0, 7, '', 0, 2, 'Estándar'], ['Gran hacha', 'Arma grande', 2, 5, 0, 11, '', 1, 2, 'Estándar'],
  ['Arma de asta', 'Arma grande', 3, 4, 1, 8, '', 0, 2, 'Estándar'], ['Cayado', 'Arma grande', 2, 3, 3, 2, '', -1, 2, 'Barato'],
  ['Garrote', 'Arma grande', 1, 4, 1, 7, '', 1, 2, 'Barato'], ['Herramienta de labranza', 'Arma grande', 1, 3, 1, 5, '', 0, 2, 'Barato'],
  ['Lanza larga', 'Arma grande', 3, 3, 1, 7, '', 0, 2, 'Barato'], ['Mandoble', 'Arma grande', 2, 5, 2, 9, '', 1, 2, 'Caro'],
  ['Martillo de guerra', 'Arma grande', 0, 6, 0, 12, '', 2, 3, 'Estándar'], ['Mayal', 'Arma grande', 1, 3, 1, 8, '', 0, 2, 'Barato'],
  ['Arco corto', 'Arco', -1, 3, 0, 6, 15, -1, 2, 'Estándar'], ['Arco largo', 'Arco', -2, 4, 0, 8, 30, 2, 2, 'Caro'],
  // «Alianzas», recuadro «Ballestas» (p. 24), as the Spanish book gives them; they are shot with Arco
  ['Ballesta histórica', 'Arco', 5, 5, 0, 7, 25, 1, 2, 'Caro'], ['Ballesta anacrónica', 'Arco', 5, 5, 0, 10, 35, 1, 2, 'Solo para un puñado de magi Verditius'],
  ['Cuchillo arrojadizo', 'Arrojadiza', 0, 1, 0, 2, 5, -2, 0, 'Barato'], ['Hacha arrojadiza', 'Arrojadiza', 0, 2, 0, 6, 5, 0, 1, 'Estándar'],
  ['Honda', 'Arrojadiza', -3, 1, 0, 4, 20, -3, 0, 'Barato'], ['Jabalina', 'Arrojadiza', 0, 2, 0, 5, 10, 0, 1, 'Estándar'],
  ['Piedra', 'Arrojadiza', 0, 1, 0, 2, 5, -1, 1, 'Barato']];
const HABS = ['Pelea', 'Un arma', 'Arma grande', 'Arco', 'Arrojadiza'];
// what the book says of a weapon of the tables, shown when it is chosen
const BALLESTA = 'El tiempo empleado en cargar una ballesta es igual, en minutos, a 5 menos la Fuerza del soldado que la arma. Un ballestero que utilice un sistema de poleas o un armatoste reduce el tiempo de carga a (4– Fuerza) minutos. Ningún personaje puede disparar más de un virote por asalto de combate. Un minuto se divide en diez asaltos de combate.';
const NOTA_ARMA = { 'Ballesta histórica': BALLESTA + ' («Alianzas», p. 24)',
  'Ballesta anacrónica': BALLESTA + ' Esta arma solo está disponible para un puñado de magi Verditius. Tiene los listones metálicos y una manivela con bovina. («Alianzas», p. 24)' };
// [name, Defence, minimum Strength, load, cost]
const ESCUDOS = [['Escudo', 2, -1, 2, 'Barato'], ['Escudo cometa', 3, 0, 2, 'Estándar'], ['Rodela', 1, -2, 1, 'Estándar']];
// [name, partial: Protection, load; full: Protection, load (null: there is none); cost]
const ARMADURAS = [['Acolchada o pieles', 1, 2, null, null, 'Barato'], ['Cuero endurecido', 2, 3, null, null, 'Barato'],
  ['Cuero reforzado con metal', 2, 2, 4, 4, 'Estándar'], ['Placas de cuero', 3, 3, 5, 5, 'Estándar'],
  ['Escamas de metal', 4, 4, 7, 7, 'Estándar'], ['Cota de malla', 6, 4, 9, 6, 'Caro']];
/* «Lords of Men» (suplemento «Arms & Armor», pp. 136-142): the weapons and shields whose figures the tables above do not already have (the book's
   English names, as it gives them), and its armour, which is made of a body (material and garment), a surcoat or greaves and a helmet.
   ARMAS and the others stay as they were: a saved sheet keeps its figures and the books' sheets are still read by them (equipoDeLibro) */
// the same figures (the cost label may differ: it does not change the weapon)
const mismas = (a, b) => a.slice(1, 9).every((v, i) => (v == null ? null : v) === (b[i + 1] == null ? null : b[i + 1]));
const ARMAS_X = ARMAS_LOM.filter(r => r[2] != null && r[3] != null && r[5] != null && r[8] != null && r[0] !== 'Unarmed' && r[0] !== 'Kick')
  .map(r => [r[0], r[1] === 'Ballesta' ? 'Arco' : r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9]])
  .filter(r => !ARMAS.some(c => mismas(r.slice(0, 10).map((v, i) => (i === 6 ? String(v) : v)), c.map((v, i) => (i === 6 ? String(v) : v)))));
const ARMAS_TODAS = ARMAS.concat(ARMAS_X);
const ESCUDOS_X = ARMAS_LOM.filter(r => r[2] == null && r[3] == null && r[5] == null).map(r => [r[0], r[4], r[7], r[8], r[9]])
  .filter(r => !ESCUDOS.some(c => c[1] === r[1] && c[2] === r[2] && c[3] === r[3]));
const ESCUDOS_TODOS = ESCUDOS.concat(ESCUDOS_X);
/* the crossbows whose Damage does not add the Strength (Lords of Men, p. 138): always those of that book; those of «Alianzas», which add it, only with
   the optional rule «Ballestas» switched on */
const BALLESTAS_LOM = ARMAS_LOM.filter(r => r[1] === 'Ballesta').map(r => r[0]);
const sinFuerza = w => BALLESTAS_LOM.includes(w.t) || (/ballesta/i.test(w.t) && reglaOf('lom-ballestas'));
const TIPO_DANO = { C: 'aplastar', P: 'perforar', S: 'cortar' };
ARMAS_LOM.forEach(r => { if (r[2] != null && !NOTA_ARMA[r[0]] && ARMAS_X.some(x => x[0] === r[0])) NOTA_ARMA[r[0]] = '«Lords of Men», p. ' + (r[1] === 'Arco' || r[1] === 'Ballesta' || r[1] === 'Arrojadiza' ? '138' : '137')
  + ': daño ' + String(r[10]).split(',').map(x => TIPO_DANO[x] || x).join(' o ') + '; época: ' + r[11] + (r[12] ? '; ' + r[12] + ' niveles de daño' : '') + '.'
  + (r[1] === 'Ballesta' ? ' En el libro se dispara con la Habilidad Ballesta (Crossbow); aquí cuenta con Arco. La Fuerza no se suma a su daño.' : ''); });
// the armours of the book: [name, Protection, load, full (is Completa)]
const PRENDAS_LOM = ['Cuirass / Jerkin', 'Haubergeon', 'Hauberk', 'Full'];
const CUERPOS_LOM = [];
ARMADURAS_LOM.forEach(m => PRENDAS_LOM.forEach((pr, i) => { if (m[1 + 2 * i] != null) CUERPOS_LOM.push([m[0] + ' · ' + pr, m[1 + 2 * i], m[2 + 2 * i], i === 3]); }));
const arriba = x => Math.ceil(x - 1e-9);
// Burden from the total load (ArM5, Encumbrance): 1 from a load of 1, 2 from 3, 3 from 6… (the triangular numbers)
const SOBRE = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55, 66, 78];
const sobrecarga = peso => Math.max(0, SOBRE.filter(t => peso >= t).length - 1);
// the clothes, part by part, and how the sentence says each
const ROPA = [['cabeza', 'Cabeza', 'En la cabeza lleva'], ['cara', 'Cara', 'En la cara,'], ['torso', 'Torso', 'Viste'],
  ['capa', 'Por encima', 'Por encima,'], ['piernas', 'Piernas', 'En las piernas,'], ['pies', 'Pies', 'Calza']];
const ROPA_F = [['p', 'Prenda'], ['m', 'Material'], ['c', 'Color'], ['e', 'Estado']];

/* ---------- the data: pj.equipo, always complete */
const num = (v, d) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) && String(v).trim() !== '' ? n : (d == null ? 0 : d); };
const txt = v => String(v == null ? '' : v).trim();
function equipoDe(pj) {
  const e = (pj && pj.equipo && typeof pj.equipo === 'object') ? pj.equipo : {};
  const arma = w => conArsenal('arma', { t: txt(w.t), n: txt(w.n), d: txt(w.d), hab: HABS.includes(w.hab) ? w.hab : 'Un arma', ini: num(w.ini), ata: num(w.ata), def: num(w.def),
    dan: num(w.dan), alc: txt(w.alc), fue: w.fue == null || w.fue === '' ? null : num(w.fue), peso: num(w.peso), coste: txt(w.coste), ars: txt(w.ars) });
  const armas = (Array.isArray(e.armas) ? e.armas : []).filter(w => w && (txt(w.t) || txt(w.n))).slice(0, 8).map(arma);
  const es = e.escudo && (txt(e.escudo.t) || txt(e.escudo.n)) ? conArsenal('escudo', { t: txt(e.escudo.t), n: txt(e.escudo.n), d: txt(e.escudo.d), def: num(e.escudo.def),
    fue: e.escudo.fue == null || e.escudo.fue === '' ? null : num(e.escudo.fue), peso: num(e.escudo.peso), coste: txt(e.escudo.coste), ars: txt(e.escudo.ars) }) : null;
  const ar = e.armadura && (txt(e.armadura.t) || txt(e.armadura.n)) ? conArsenal('armadura', { t: txt(e.armadura.t), cob: e.armadura.cob === 'Completa' ? 'Completa' : 'Parcial',
    n: txt(e.armadura.n), d: txt(e.armadura.d), mag: txt(e.armadura.mag), prot: num(e.armadura.prot), peso: num(e.armadura.peso), coste: txt(e.armadura.coste), ars: txt(e.armadura.ars) }) : null;
  const ropa = {};
  ROPA.forEach(([k]) => { const r = (e.ropa && e.ropa[k]) || {}; ropa[k] = { p: txt(r.p), m: txt(r.m), c: txt(r.c), e: txt(r.e) }; });
  const mochila = (Array.isArray(e.mochila) ? e.mochila : []).filter(x => x && txt(x.n)).map(x => ({ n: txt(x.n), cant: Math.max(1, Math.round(num(x.cant, 1))), peso: num(x.peso), d: txt(x.d), ars: txt(x.ars) }));
  const rel = objetoReliquia(pj);   // (the thing of the Relic Virtue, the first time: fe.js)
  if (rel) mochila.push(rel);
  const di = e.dinero || {};
  const enUso = Math.min(Math.max(0, Math.round(num(e.enUso))), Math.max(0, armas.length - 1));
  return { armas, enUso, escudo: es, armadura: ar, ropa, mochila, dinero: { l: num(di.l), s: num(di.s), d: num(di.d) }, rel: !!e.rel || !!puntosVd(pj) };
}
// what a cleaned equipment saves: no empty parts
function limpio(eq) {
  const o = { armas: eq.armas, enUso: eq.enUso, escudo: eq.escudo, armadura: eq.armadura, ropa: {}, mochila: eq.mochila, dinero: eq.dinero };
  if (eq.rel) o.rel = true;
  ROPA.forEach(([k]) => { const r = eq.ropa[k]; if (r && (r.p || r.m || r.c || r.e)) o.ropa[k] = r; });
  return o;
}

/* ---------- the combat figures (ArM5, Combat): Initiative = Quickness + weapon − Encumbrance; Attack = Dexterity + Ability +
   weapon; Defence = Quickness + Ability + weapon (+ the shield, with Single Weapon); Damage = Strength + weapon;
   Soak = Stamina + armour's Protection (+3 with Tough). Encumbrance = Burden of the total load − Strength (when positive). */
const PUNOS = { t: 'Sin armas', n: '', hab: 'Pelea', ini: 0, ata: 0, def: 0, dan: 0, alc: '', fue: null, peso: 0 };
/* in an animal's shape (Cambiapieles, Cambiaformas) the clothes and the equipment do not change with it: it fights with the animal's natural weapons,
   which take the place of the weapons it carries, without shield, armour or load. pj.formaArma: the one in use.
   Whatever of its equipment it does take is chosen in the slots of «En uso»: the carried weapons go in the list after the natural ones (pj.formaArma −1 is
   «the weapon in hand of its equipment»), and pj.formaPuesto { escudo, armadura } says whether it wears each. Nothing of it when it has just changed */
const eqForma = (pj, f, eq) => {
  const n = v => (v == null || v === '' ? null : numv(v));
  const armas = (f.armas || []).filter(a => a && txt(a.n)).map(a => ({ t: txt(a.n), n: '', d: txt(a.nota), hab: f.hab || 'Pelea', ini: numv(a.ini), ata: n(a.atq), def: numv(a.def), dan: n(a.dano), alc: '', fue: null, peso: 0, coste: '', ars: '', natural: true }));
  const nn = armas.length, na = Math.round(numv(pj.formaArma)), pu = pj.formaPuesto || {};
  return Object.assign({}, eq, { armas: armas.concat(eq.armas), enUso: na < 0 && eq.armas.length ? nn + eq.enUso : nn ? Math.min(Math.max(0, na), nn - 1) : -1, naturales: nn,
    escudo: pu.escudo ? eq.escudo : null, armadura: pu.armadura ? eq.armadura : null, forma: f });
};
/* a creature (pj.criatura): its book or its creation gives its attacks and its Soak as totals (Characteristics, Ability, Size and armour included), so its
   attacks go before the weapons it carries as natural ones (libro: true) and their figures are not worked out again. One that is not a number («n/a»,
   «+(Reserva de Poder)») stays as it reads (raw). pj.formaArma: the one in use, as in another shape; until one is chosen, what it carries in the hand or,
   with nothing, its first attack that can hit */
const esNum = v => /^\s*[-+−–]?\s*\d+\s*$/.test(String(v == null ? '' : v));
const cifraDe = v => (esNum(v) ? numv(String(v).replace(/[−–]/, '-').replace(/\s/g, '')) : null);
const ataquesDe = pj => (pj && pj.tipo === 'Criatura' && pj.criatura && Array.isArray(pj.criatura.ataques) ? pj.criatura.ataques : []).filter(a => a && txt(a.n));
/* the Ability it attacks with: the one of the weapon its name says, if it has it; else, Brawl */
function habAtaque(n, habs) {
  const w = armaDe(n), k = habs.map(x => tkey(habCanon(x.n)));
  return w && k.includes(tkey(w[1])) ? w[1] : /^(arrojar|lanzar)\b/i.test(n) && k.includes('arrojadiza') ? 'Arrojadiza' : 'Pelea';
}
const eqCriatura = (pj, eq) => {
  const habs = conHabs(Object.assign({}, pj, { hab: [] })).hab, armas = ataquesDe(pj).map(a => {
    const w = { t: txt(a.n), n: '', d: txt(a.nota), hab: habAtaque(txt(a.n), habs), alc: '', fue: null, peso: 0, coste: '', ars: '', natural: true, libro: true, raw: {} };
    ['ini', 'ata', 'def', 'dan'].forEach(k => { w[k] = cifraDe(a[k]); if (w[k] == null && txt(a[k])) w.raw[k] = txt(a[k]); });
    return w;
  });
  const nn = armas.length, fav = pj.formaArma == null ? -1 : Math.round(numv(pj.formaArma)), na = fav >= 0 || eq.armas.length ? fav : armas.findIndex(w => w.ata != null);
  return Object.assign({}, eq, { armas: armas.concat(eq.armas), naturales: nn, enUso: !nn || (na < 0 && eq.armas.length) ? nn + eq.enUso : Math.min(Math.max(0, na), nn - 1) });
};
/* the creature's Abilities (by level, on its sheet) as a character's, for the weapons it carries */
const conHabs = pj => (pj.tipo === 'Criatura' && pj.criatura && !(pj.hab || []).length
  ? Object.assign({}, pj, { hab: (pj.criatura.habilidades || []).filter(x => x && x.n).flatMap(x => String(x.n).split(/\s+o\s+(?=Arma\b|Arco\b)/i).map(n => Object.assign({}, x, { n: n }))).map(x => ({ n: x.n, esp: x.esp || '', base: abCost(numv(x.v)) })) }) : pj);
/* what the spells on the character do to what it carries (virtudesjuego.js, ef.eq): a copy with its figures changed, only to count with it (what is saved is the
   equipment as it is). A weapon by its name, or, without one, the one in hand; the armour's Protection also goes to whoever wears none (a doublet of silk) */
const conMagia = (eq, L, fa) => {
  if (!L.length) return eq;
  const sum = k => L.filter(p => p.k === k).reduce((s, p) => s + p.v, 0), prot = sum('prot');
  const esta = (w, i, p) => (p.q ? [w.n, w.t].some(n => n && tkey(n) === tkey(p.q)) : i === eq.enUso);
  const armas = eq.armas.map((w, i) => {
    if (w.dan == null) return w;
    const v = L.filter(p => (p.k === 'arma' || (p.k === 'armax2' && !w.libro)) && esta(w, i, p)).reduce((s, p) => s + (p.k === 'arma' ? p.v : Math.max(5, w.dan)), 0);
    return v ? Object.assign({}, w, { dan: w.dan + v }) : w;
  });
  return Object.assign({}, eq, { armas: armas, escudo: eq.escudo && Object.assign({}, eq.escudo, { def: eq.escudo.def + sum('escudo') }),
    armadura: eq.armadura && Object.assign({}, eq.armadura, { prot: eq.armadura.prot + prot, peso: Math.max(0, eq.armadura.peso + sum('peso')) }), ropaMag: !eq.armadura && !fa ? prot : 0 });
};
function combate(pj, c, eq) {
  eq = eq || equipoDe(pj);
  const fa = formaActiva(pj);
  const cr = !fa && pj.tipo === 'Criatura' && pj.criatura ? pj.criatura : null;
  if (cr && !(pj.hab || []).length) { pj = conHabs(pj); c = calc(pj, []); }
  if (fa && !eq.forma) eq = eqForma(pj, fa, eq);
  else if (cr && eq.naturales == null) eq = eqCriatura(pj, eq);
  eq = conMagia(eq, efectosDe(pj).eq, fa);
  c = c || calc(pj, []);
  const car = pjCar(pj), F = n => numv(car[n]);
  const enMano = fa && eq.armas[eq.enUso], peso = fa ? (enMano ? enMano.peso : 0) + (eq.escudo ? eq.escudo.peso : 0) + (eq.armadura ? eq.armadura.peso : 0) : eq.armas.reduce((s, w) => s + w.peso, 0) + (eq.escudo ? eq.escudo.peso : 0) + (eq.armadura ? eq.armadura.peso : 0)
    + eq.mochila.reduce((s, x) => s + x.peso * x.cant, 0);
  const sob = sobrecarga(peso), carga = Math.max(0, sob - Math.max(0, F('Fuerza')));
  const ef = efectosDe(pj), prot = eq.armadura ? eq.armadura.prot : eq.ropaMag || 0, abs = fa ? formaAbs(pj, fa) : [];
  const habN = n => habLevel(c, n) + habMagica(pj, n).v;   // with what a spell adds to it
  // (of a creature's own attack, only what the spells change is added: the rest is in its total)
  const mg = cr ? magiaCriatura(pj).x : null;
  const delLibro = w => { const hab = habN(w.hab), v = (k, x) => (w[k] == null ? null : w[k] + x + ef[k]);
    return { w: w, hab: hab, habDef: { n: w.hab, v: hab, arma: 0 }, escudo: 0, falta: 0, ini: v('ini', mg.ini - carga), ata: v('ata', mg.ata + habMagica(pj, w.hab).v), def: v('def', mg.def + habMagica(pj, w.hab).v), dan: v('dan', numv(modsEfectos(pj).car.Fuerza)) }; };
  const fila = w => {
    if (w.libro) return delLibro(w);
    // «Sin Defensa con armas de proyectiles» (Lords of Men, pp. 124-125): defends with Brawl; javelin and throwing axe, with Single Weapon and their Defence
    const lanz = reglaOf('lom-def-proyectil') && (w.hab === 'Arco' || w.hab === 'Arrojadiza'), enMano = lanz && /jabalina|javelin|hacha|axe/i.test(w.t);
    const hab = habN(w.hab), hd = lanz ? (enMano ? 'Un arma' : 'Pelea') : w.hab, hdv = lanz ? habN(hd) : hab, wd = lanz && !enMano ? 0 : w.def, conEscudo = !!eq.escudo && hd === 'Un arma';
    return { w: w, hab: hab, habDef: { n: hd, v: hdv, arma: wd }, escudo: conEscudo ? eq.escudo.def : 0, falta: w.fue != null && F('Fuerza') < w.fue ? w.fue - F('Fuerza') : 0,
      ini: F('Rapidez') + w.ini - carga + ef.ini, ata: w.ata == null ? null : F('Destreza') + hab + w.ata + ef.ata, def: F('Rapidez') + hdv + wd + (conEscudo ? eq.escudo.def : 0) + ef.def, dan: w.dan == null ? null : (sinFuerza(w) ? 0 : F('Fuerza')) + w.dan + ef.dan };
  };
  const armas = eq.armas.map(fila);
  // eq: what counts in the fight (in another shape, the natural weapons); abs: what the shape adds to the Soak
  // vt: how the sheets call what ef adds
  return { eq, vt: activos(pj).length ? ' · virtudes y hechizos ' : ' · virtudes ', forma: fa, abs, peso, sob, carga, prot, ef, agLibro: cr ? numv(cr.aguante) : null, soak: (cr ? numv(cr.aguante) + numv(modsEfectos(pj).car.Vitalidad) : F('Vitalidad')) + prot + ef.ag + abs.reduce((s, x) => s + x[1], 0), armas, mano: armas[eq.enUso] || fila(PUNOS), car: F };
}

/* ---------- saving */
async function guardar(id, eq, msg) {
  const pj = S.pj[id];
  if (!pj) return false;
  const datos = stamp({ equipo: limpio(eq) }, false);
  if (formaActiva(pj)) {   // in an animal's shape, a shield or armour just added or changed is one it wears
    const a = equipoDe(pj), pu = Object.assign({}, pj.formaPuesto);
    ['escudo', 'armadura'].forEach(k => { if (eq[k] && JSON.stringify(eq[k]) !== JSON.stringify(a[k])) pu[k] = true; });
    datos.formaPuesto = pu;
  }
  const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(datos), msg);
  if (ok) localPut('pj', id, Object.assign({}, S.pj[id] || pj, datos));
  return ok;
}
const nInp = (v, lab, o) => h('input', Object.assign({ type: 'number', step: '1', inputmode: 'numeric', value: v == null ? '' : String(v), 'aria-label': lab, class: 'eq-n' }, o || {}));
const tInp = (v, lab, o) => h('input', Object.assign({ type: 'text', value: v || '', 'aria-label': lab, maxlength: '120', autocomplete: 'off' }, o || {}));
/* ---------- the covenant's armoury (saga/covenant.js, armeria/{id}: n, tipo, cant, donde, nota): its weapons, shields,
   armour and things can be taken. A single one that was in the armoury (or nowhere) then says who carries it, and goes back
   when the character leaves it; a lot of them (cant > 1) keeps saying where they are */
const ARS_TIPOS = { arma: ['Arma', 'Arma mágica'], escudo: ['Escudo', 'Escudo mágico'], armadura: ['Armadura', 'Armadura mágica'], objeto: ['Objeto mágico', 'Objeto singular', 'Equipo', 'Munición', 'Otro'] };
/* the figures of a weapon, shield or armour of the armoury (its editor, armeria.js): base, the mundane one it is (a name of the tables;
   '' for one of its own), cob, the armour's coverage, and st, its figures: the basic ones of the table or better. Whoever equips it has
   them: they are read from the armoury (conArsenal), so a change there reaches the sheet; the sheet keeps a copy in case the piece goes */
const claseArs = tipo => ['arma', 'escudo', 'armadura'].find(k => ARS_TIPOS[k].includes(tipo)) || '';
const CAMPOS_ST = { arma: [['hab', 'Habilidad'], ['ini', 'Iniciativa'], ['ata', 'Ataque'], ['def', 'Defensa'], ['dan', 'Daño'], ['alc', 'Alcance'], ['fue', 'Fuerza'], ['peso', 'Carga']],
  escudo: [['def', 'Defensa'], ['fue', 'Fuerza'], ['peso', 'Carga']], armadura: [['prot', 'Protección'], ['peso', 'Carga']] };
// the choices of each kind: [title of the group ('' for the main table), names]
const LOM_T = 'Lords of Men (nombres del libro, en inglés)';
const basesArs = clase => ({ arma: [['', ARMAS], [LOM_T, ARMAS_X]], escudo: [['', ESCUDOS], [LOM_T, ESCUDOS_X]], armadura: [['', ARMADURAS], [LOM_T, CUERPOS_LOM]] }[clase] || []).map(([t, L]) => [t, L.map(r => r[0])]);
/* the basic figures of a mundane one, or null if it is in no table; cob, the coverage asked of an armour (→ the one there is) */
function stBase(clase, base, cob) {
  if (clase === 'arma') { const r = ARMAS_TODAS.find(x => x[0] === base); return r ? { hab: r[1], ini: r[2], ata: r[3], def: r[4], dan: r[5], alc: String(r[6]), fue: r[7] == null ? null : r[7], peso: r[8], coste: r[9] } : null; }
  if (clase === 'escudo') { const r = ESCUDOS_TODOS.find(x => x[0] === base); return r ? { def: r[1], fue: r[2] == null ? null : r[2], peso: r[3], coste: r[4] } : null; }
  if (clase !== 'armadura') return null;
  const r = ARMADURAS.find(x => x[0] === base), full = !!r && cob === 'Completa' && r[3] != null;
  if (r) return { prot: full ? r[3] : r[1], peso: full ? r[4] : r[2], coste: r[5], cob: full ? 'Completa' : 'Parcial', cobs: r[3] != null ? 2 : 1 };
  const c = CUERPOS_LOM.find(x => x[0] === base);
  return c ? { prot: arriba(c[1]), peso: arriba(c[2]), coste: '', cob: c[3] ? 'Completa' : 'Parcial', cobs: 1 } : null;
}
/* the figures of a piece of the armoury, clean; null if nobody has said them */
function stDe(x) {
  const clase = x ? claseArs(x.tipo) : '', s = x && x.st;
  if (!clase || !s || typeof s !== 'object') return null;
  const o = {};
  CAMPOS_ST[clase].forEach(([k]) => { o[k] = k === 'hab' ? (HABS.includes(s.hab) ? s.hab : 'Un arma') : k === 'alc' ? txt(s.alc) : k === 'fue' ? (s.fue == null || txt(s.fue) === '' ? null : num(s.fue)) : k === 'peso' || k === 'prot' ? Math.max(0, num(s[k])) : num(s[k]); });
  return o;
}
const stArsenal = (k, clase) => { const x = k && S.arm && S.arm[k]; return x && claseArs(x.tipo) === clase ? stDe(x) : null; };
function conArsenal(clase, w) {
  const st = stArsenal(w.ars, clase);
  if (!st) return w;
  const x = S.arm[w.ars], b = stBase(clase, x.base, x.cob);
  // (a body of «Lords of Men» is not in the select of armours: its name is the piece's)
  Object.assign(w, st, { t: b && !(clase === 'armadura' && !ARMADURAS.some(r => r[0] === x.base)) ? x.base : '', n: w.n || txt(x.n), coste: b ? b.coste : '' });
  if (clase === 'armadura') w.cob = x.cob === 'Completa' ? 'Completa' : 'Parcial';
  return w;
}
/* in the windows of the sheet: a piece whose figures the armoury says fills them and they are not changed here (ctls: its controls; llena
   puts the figures); returns whether it had them */
function fijaArsenal(aSel, clase, ctls, llena) {
  if (!aSel) return;
  const nota = h('p', { class: 'fh', role: 'status' });
  const ve = () => {
    const w = stArsenal(aSel.value, clase) ? conArsenal(clase, { ars: aSel.value, n: '' }) : null;
    if (w) llena(w);
    ctls.forEach(c => { c.disabled = !!w; });
    nota.textContent = w ? 'Sus valores son los que tiene en la armería: se cambian allí, en «Editar».' : '';
  };
  aSel.addEventListener('change', ve);
  ve();
  return nota;
}
const enArmeria = d => !txt(d) || /^en la armer/i.test(txt(d));
const cantArs = x => (x.cant === '' || x.cant == null ? 1 : numv(x.cant));
function arsenalSel(clase, cur, onPick) {
  const L = Object.entries(S.arm || {}).filter(([k, x]) => x && x.n && (quedaArm(x) || k === cur) && ARS_TIPOS[clase].includes(x.tipo || 'Otro')).sort((a, b) => String(a[1].n).localeCompare(String(b[1].n), 'es'));
  if (!L.length) return null;
  const sel = h('select', { 'aria-label': 'Del arsenal de la alianza' }, [h('option', { value: '' }, '— No es del arsenal —')].concat(L.map(([k, x]) =>
    h('option', { value: k, selected: k === cur ? true : null }, x.n + (cantArs(x) !== 1 ? ' ×' + cantArs(x) : '') + (enArmeria(x.donde) ? '' : ' · lo lleva ' + x.donde)))));
  sel.addEventListener('change', () => { const x = S.arm[sel.value]; if (x) onPick(x); });
  return sel;
}
// the table row a name from the armoury means («Espada larga de Gareth» → Espada larga): the longest that fits
const deTabla = (list, n) => list.filter(r => norm(n).includes(norm(r[0]))).sort((a, b) => b[0].length - a[0].length)[0] || null;
async function marcarArsenal(antes, ahora, quien) {
  if (antes === ahora || !S.db) return;
  const put = async (k, donde, msg) => {
    const x = S.arm && S.arm[k];
    if (!x || cantArs(x) > 1) return;
    const datos = stamp({ donde: donde }, false);
    if (await dbWrite(() => S.db.doc('armeria/' + k).update(datos), msg)) localPut('arm', k, Object.assign({}, x, datos));
  };
  if (antes && S.arm[antes] && txt(S.arm[antes].donde) === quien) await put(antes, 'En la armería', S.arm[antes].n + ' vuelve a la armería');
  if (ahora && S.arm[ahora] && enArmeria(S.arm[ahora].donde)) await put(ahora, quien, S.arm[ahora].n + ': en la armería ya pone que lo lleva ' + quien);
}
const optList = (list, cur, first, extra) => [h('option', { value: '' }, first)].concat(list.map(r => h('option', { value: r[0], selected: r[0] === cur ? true : null }, r[0])),
  extra && extra.length ? [h('optgroup', { label: 'Lords of Men (nombres del libro, en inglés)' }, extra.map(r => h('option', { value: r[0], selected: r[0] === cur ? true : null }, r[0])))] : []);

/* the editor of something already carried (autoguardado.js): saved as it changes, with no «Guardar».
   o: lee() what it says now, pon(eq, lo) puts it in the equipment (false: it is no longer there), hecho(lo) once it is saved,
   valida(), ars the armoury's piece it had, abre(re) opens it again from what is saved (re: { como, antes }) */
function enVivo(id, close, o, re) {
  const caja = [...document.querySelectorAll('.modal')].pop();
  if (re && re.como) restaura(caja, re.como);
  let ars = o.ars || '';   // the armoury's piece it says now: when it changes, the armoury is told at once (marcarArsenal)
  // (someone else removed it, or the whole character, meanwhile: not written again)
  const ido = m => { a.apaga(); toast(m); close(); return false; };
  const a = autoGuardado({ caja: caja, foto: () => JSON.stringify(o.lee()), valida: o.valida, rutas: ['personajes/' + id], cierra: () => close(),
    guardar: async () => {
      if (!S.pj[id]) return ido('Otra persona lo ha borrado.');
      const nw = o.lee(), e2 = equipoDe(S.pj[id]);
      if (o.pon(e2, nw) === false) return ido('Otra persona lo ha quitado.');
      if (!(await guardar(id, e2, null))) return false;
      if (o.hecho) o.hecho(nw);
      if ((nw.ars || '') !== ars) { await marcarArsenal(ars, nw.ars || '', S.pj[id].nombre); ars = nw.ars || ''; }
      return true;
    },
    recargar: como => { if (!S.pj[id]) { close(); return; } o.abre({ como: como, antes: () => close() }); } });
  return a;
}
/* what the editor's «Quitar» does (and the one of the menu): out of list k ('armas', 'mochila', 'escudo', 'armadura') of the equipment as it is now,
   the one at pos that says cur (claveDe). null: it is no longer there (said); else { ok: saved, i: where it was } */
async function quita(id, k, pos, cur) {
  if (!S.pj[id]) { toast('Otra persona lo ha borrado.'); return null; }
  const e2 = equipoDe(S.pj[id]), lista = k === 'armas' || k === 'mochila';
  let i = null, msg = k === 'escudo' ? 'Sin escudo' : 'Sin armadura';
  if (lista) i = sitio(e2[k], pos, cur, claveDe[k]);
  if (lista ? i < 0 : cur != null && (!e2[k] || claveDe[k](e2[k]) !== cur)) { toast('Otra persona lo ha quitado.'); return null; }
  if (k === 'mochila') { msg = e2.mochila[i].n + ' fuera de la mochila'; e2.mochila.splice(i, 1); }
  else if (k === 'armas') {
    msg = 'Arma quitada';
    e2.armas.splice(i, 1);
    // (the one in hand stays the same weapon: one before it gone, it moves up one)
    if (i < e2.enUso) e2.enUso--;
    if (e2.enUso >= e2.armas.length) e2.enUso = Math.max(0, e2.armas.length - 1);
  } else e2[k] = null;
  return { ok: await guardar(id, e2, msg), i: i };
}
// a weapon or a thing of a list, by what it says (as equipoDe leaves it): where it is now, at pos if it is still there; -1 if it is gone
const claveArma = w => JSON.stringify(equipoDe({ equipo: { armas: [w] } }).armas[0] || null);
const claveObjeto = x => JSON.stringify(equipoDe({ equipo: { mochila: [x] } }).mochila[0] || null);
const claveDe = { armas: claveArma, mochila: claveObjeto, escudo: x => JSON.stringify(equipoDe({ equipo: { escudo: x } }).escudo), armadura: x => JSON.stringify(equipoDe({ equipo: { armadura: x } }).armadura) };
function sitio(list, pos, cur, clave) {
  if (pos != null && list[pos] && clave(list[pos]) === cur) return pos;
  return list.findIndex(x => clave(x) === cur);
}

/* «En la mano»: only the weapons the character carries (the list of «Armas») can be put in the hand; a new one goes in with «Añadir arma» */
/* in another shape: which of its natural weapons it uses */
async function usaNatural(id, i, n) {
  const pj = S.pj[id];
  if (pj && await dbWrite(() => S.db.doc('personajes/' + id).update(stamp({ formaArma: i }, false)), n + ': arma natural en uso')) localPut('pj', id, Object.assign({}, S.pj[id] || pj, { formaArma: i }));
}
// the carried weapon i in the hand (nn: the natural weapons of the shape or of the creature, which go before)
async function enLaMano(id, i, n, nn) {
  if (nn) { await empuna(id, i, n); return; }
  const e2 = equipoDe(S.pj[id]);
  e2.enUso = i;
  await guardar(id, e2, n + ' en la mano');
}
// a hybrid shape: a carried weapon in the hand (i: its place in the equipment)
async function empuna(id, i, n) {
  const pj = S.pj[id], e2 = equipoDe(pj);
  if (!pj) return;
  e2.enUso = i;
  const datos = { equipo: limpio(e2), formaArma: -1 };
  if (await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(Object.assign({}, datos), false)), n + ' en la mano')) localPut('pj', id, Object.assign({}, S.pj[id] || pj, datos));
}
// in an animal's shape: whether it wears the shield (k: 'escudo') or armour it has. Without one, the window to add it
async function ponPuesto(id, k, si) {
  const pj = S.pj[id];
  if (!pj) return;
  const datos = { formaPuesto: Object.assign({}, pj.formaPuesto, { [k]: si }) }, n = k === 'escudo' ? 'Escudo' : 'Armadura';
  if (await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(Object.assign({}, datos), false)), si ? n + (k === 'escudo' ? ' puesto' : ' puesta') : 'Sin ' + n.toLowerCase())) localPut('pj', id, Object.assign({}, S.pj[id] || pj, datos));
}
function eligePuesto(id, k, eqR, puesto) {
  const esc = k === 'escudo', x = eqR[k], abre = () => (esc ? openEscudo : openArmadura)(id, equipoDe(S.pj[id]));
  if (!x) { abre(); return; }
  const dibujo = () => { const i = miniIco(k); i.innerHTML = ICO[k] || ''; return i; };
  const op = (si, t, s) => h('button', { type: 'button', class: 'btn ghost eq-pick' + (si === puesto ? ' on' : ''), 'aria-pressed': String(si === puesto), onclick: async () => { if (si !== puesto) await ponPuesto(id, k, si); close(); } },
    [dibujo(), h('b', { text: t }), s ? h('small', { text: ' ' + s }) : null]);
  const close = openModal(esc ? 'Escudo' : 'Armadura', [h('div', { class: 'eq-picks' }, [op(true, x.n || x.t, esc ? 'Def ' + fig(x.def) + ' · Carga ' + x.peso : 'Prot ' + fig(x.prot) + ' · Carga ' + x.peso), op(false, esc ? 'Sin escudo' : 'Sin armadura', '')])],
    [h('button', { type: 'button', class: 'btn ghost', onclick: () => { close(); abre(); } }, 'Editar o cambiar'), h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}
function eligeNatural(id, cb) {
  const nn = cb.eq.naturales, bloq = r => !r.w.natural && !!cb.eq.escudo && dosManos(r.w);
  const close = openModal('Arma', [h('p', { class: 'fh', text: 'Con cuál ataca' + (cb.forma ? ' ' + delAnimal(cb.forma).replace(/^del /, 'el ').replace(/^de la /, 'la ') : '') + '.' }), h('div', { class: 'eq-picks' }, cb.armas.map((r, i) =>
    h('button', { type: 'button', class: 'btn ghost eq-pick' + (i === cb.eq.enUso ? ' on' : ''), 'aria-pressed': String(i === cb.eq.enUso), disabled: bloq(r) ? true : null, title: bloq(r) ? 'Es de dos manos: no se lleva con escudo' : null,
      onclick: async () => { if (i !== cb.eq.enUso) await (r.w.natural ? usaNatural(id, i, r.w.t) : empuna(id, i - nn, r.w.n || r.w.t)); close(); } },
      [miniIco(r.w.natural ? 'huella' : icoArmaDe(r.w)), h('b', { text: r.w.n || r.w.t }), h('small', { text: ' Ata ' + cifra(r, 'ata') + ' · Def ' + cifra(r, 'def') + ' · Daño ' + cifra(r, 'dan') })])))],
    [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}
function eligeMano(id, eq) {
  if (!eq.armas.length) { toast('No lleva armas: añade una en «Armas» (Añadir arma) y luego la pones en la mano.'); return; }
  const cb = combate(S.pj[id], calc(S.pj[id], entriesOf(id)), eq);
  const lista = cb.armas.map((r, i) => {
    const bloq = !!eq.escudo && dosManos(r.w);
    return h('button', { type: 'button', class: 'btn ghost eq-pick' + (i === eq.enUso ? ' on' : ''), disabled: bloq ? true : null, 'aria-pressed': i === eq.enUso ? 'true' : 'false',
      title: bloq ? 'Es de dos manos: no se lleva con escudo' : null, onclick: async () => {
        if (i !== eq.enUso) { const e2 = equipoDe(S.pj[id]); e2.enUso = i; await guardar(id, e2, (r.w.n || r.w.t) + ' en la mano'); }
        close();
      } }, [miniIco(icoArmaDe(r.w)), h('b', { text: r.w.n || r.w.t }), h('small', { text: ' ' + r.w.hab + (dosManos(r.w) ? ' · dos manos' + (bloq ? ' (no con escudo)' : '') : '') + ' · Ata ' + fig(r.ata) + ' · Def ' + fig(r.def) + ' · Daño ' + fig(r.dan) })]);
  });
  const close = openModal('En la mano', [h('p', { class: 'fh', text: 'Elige entre las armas que lleva. Las de dos manos (arma grande, arco y ballesta) no se llevan con escudo.' }), h('div', { class: 'eq-picks' }, lista)],
    [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}
/* a weapon: from the table (which fills its figures) or made by hand; i = null for a new one (re: autoguardado's recargar) */
function openArma(id, eq, i, re) {
  const w = i == null ? { t: '', n: '', d: '', hab: 'Un arma', ini: 0, ata: 0, def: 0, dan: 0, alc: '', fue: null, peso: 0, coste: '' } : Object.assign({}, eq.armas[i]);
  const tSel = h('select', { 'aria-label': 'Arma' }, optList(ARMAS, w.t, 'Otra (sus valores a mano)', ARMAS_X));
  const hSel = h('select', { 'aria-label': 'Habilidad' }, HABS.map(x => h('option', { value: x, selected: x === w.hab ? true : null }, x)));
  const I = { ini: nInp(w.ini, 'Iniciativa'), ata: nInp(w.ata, 'Ataque'), def: nInp(w.def, 'Defensa'), dan: nInp(w.dan, 'Daño'),
    alc: tInp(w.alc, 'Alcance', { class: 'eq-n' }), fue: nInp(w.fue, 'Fuerza mínima'), peso: nInp(w.peso, 'Carga', { min: '0' }) };
  const nIn = tInp(w.n, 'Nombre propio', { placeholder: 'La espada de su padre…' });
  const dIn = h('textarea', { rows: 2, maxlength: '400', 'aria-label': 'Descripción', placeholder: 'Calidad, adornos, historia, encantamientos…' }, w.d || '');
  const coste = h('span', { class: 'eq-coste', text: w.coste ? 'Coste: ' + w.coste : '' });
  const notaT = h('p', { class: 'fh', text: NOTA_ARMA[w.t] || '' });
  const aSel = arsenalSel('arma', w.ars, x => {
    nIn.value = x.n; if (!dIn.value.trim() && x.nota) dIn.value = x.nota;
    const r = deTabla(ARMAS, x.n);
    if (r) { tSel.value = r[0]; tSel.dispatchEvent(new Event('change')); }
  });
  tSel.addEventListener('change', () => {
    const r = ARMAS_TODAS.find(x => x[0] === tSel.value);
    if (!r) return;
    hSel.value = r[1]; I.ini.value = r[2]; I.ata.value = r[3]; I.def.value = r[4]; I.dan.value = r[5]; I.alc.value = r[6]; I.fue.value = r[7] == null ? '' : r[7]; I.peso.value = r[8];
    coste.textContent = 'Coste: ' + r[9];
    notaT.textContent = NOTA_ARMA[r[0]] || '';
  });
  const fijo = fijaArsenal(aSel, 'arma', [tSel, hSel].concat(Object.values(I)), v => {
    tSel.value = v.t; hSel.value = v.hab; ['ini', 'ata', 'def', 'dan', 'alc', 'peso'].forEach(k => { I[k].value = v[k]; }); I.fue.value = v.fue == null ? '' : v.fue;
    coste.textContent = v.coste ? 'Coste: ' + v.coste : ''; notaT.textContent = NOTA_ARMA[v.t] || '';
  });
  const go = i == null ? h('button', { type: 'button', class: 'btn' }, 'Añadir') : null;
  const del = i == null ? null : h('button', { type: 'button', class: 'btn ghost' }, 'Quitar');
  let auto = null;
  if (re && re.antes) re.antes();   // (drawn again from what is saved: the old window goes away just now)
  const close = openModal(i == null ? 'Nueva arma' : 'Arma: ' + (w.n || w.t), [
    aSel ? field('Del arsenal de la alianza', aSel, 'Trae los valores que tenga en la armería; si allí no los tiene, los de la tabla cuando el nombre es de una (espada larga, lanza…).') : null, fijo,
    h('div', { class: 'fld-row' }, [field('Arma', tSel), field('Nombre propio', nIn)]),
    h('div', { class: 'eq-stats-in' }, [field('Habilidad', hSel), field('Iniciativa', I.ini), field('Ataque', I.ata), field('Defensa', I.def), field('Daño', I.dan),
      field('Alcance', I.alc), field('Fuerza', I.fue), field('Carga', I.peso)]), coste, notaT,
    field('Descripción', dIn)], [go, del, h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, i == null ? 'Cancelar' : 'Cerrar')].filter(Boolean),
    () => (auto ? auto.alCerrar() : ''));
  const lee = () => {
    const r = ARMAS_TODAS.find(x => x[0] === tSel.value);
    return { t: tSel.value, n: nIn.value.trim(), d: dIn.value.trim(), hab: hSel.value, ini: num(I.ini.value), ata: num(I.ata.value), def: num(I.def.value),
      dan: num(I.dan.value), alc: I.alc.value.trim(), fue: I.fue.value.trim() === '' ? null : num(I.fue.value), peso: Math.max(0, num(I.peso.value)), coste: r ? r[9] : w.coste || '',
      ars: aSel ? aSel.value : w.ars || '' };
  };
  // (written where this weapon is now, found by what it said when last seen: the list may have changed meanwhile)
  let pos = i, cur = i == null ? '' : claveArma(w);
  if (i != null) auto = enVivo(id, close, { lee: lee, ars: w.ars,
    pon: (e2, nw) => { const k = sitio(e2.armas, pos, cur, claveArma); if (k < 0) return false; pos = k; e2.armas[k] = nw; return true; },
    hecho: nw => { cur = claveArma(nw); },
    valida: () => (!tSel.value && !nIn.value.trim() ? [nIn, 'Elige el arma o ponle un nombre.'] : dosManos({ hab: hSel.value }) && eq.escudo && pos === eq.enUso ? [hSel, 'Un arma de dos manos no se lleva con escudo: quita el escudo antes.'] : null),
    abre: re2 => { const e = equipoDe(S.pj[id]), k = sitio(e.armas, pos, cur, claveArma), j = k >= 0 ? k : e.armas[pos] ? pos : -1; if (j >= 0) openArma(id, e, j, re2); else close(); } }, re);
  if (go) go.addEventListener('click', async () => {
    const nw = lee();
    if (!nw.t && !nw.n) { nIn.focus(); return; }
    const e2 = equipoDe(S.pj[id]);
    e2.armas.push(nw);
    go.disabled = true;
    if (await guardar(id, e2, 'Arma añadida')) { close(); marcarArsenal(w.ars, nw.ars, S.pj[id].nombre); } else go.disabled = false;
  });
  if (del) del.addEventListener('click', async () => {
    if (auto) await auto.apaga();   // (what was pending is not saved over the removal)
    const r = await quita(id, 'armas', pos, cur);
    if (!r) { close(); return; }
    if (r.ok) { close(); marcarArsenal(w.ars, '', S.pj[id].nombre); }
    else { close(); const e = equipoDe(S.pj[id]); if (e.armas[r.i]) openArma(id, e, r.i); }
  });
}
function openEscudo(id, eq, re) {
  const w = eq.escudo || { t: '', n: '', d: '', def: 0, fue: null, peso: 0, coste: '' };
  const tSel = h('select', { 'aria-label': 'Escudo' }, optList(ESCUDOS, w.t, 'Otro (sus valores a mano)', ESCUDOS_X));
  const I = { def: nInp(w.def, 'Defensa'), fue: nInp(w.fue, 'Fuerza mínima'), peso: nInp(w.peso, 'Carga', { min: '0' }) };
  const nIn = tInp(w.n, 'Nombre propio'), dIn = h('textarea', { rows: 2, maxlength: '400', 'aria-label': 'Descripción' }, w.d || '');
  tSel.addEventListener('change', () => { const r = ESCUDOS_TODOS.find(x => x[0] === tSel.value); if (r) { I.def.value = r[1]; I.fue.value = r[2]; I.peso.value = r[3]; } });
  const aSel = arsenalSel('escudo', w.ars, x => {
    nIn.value = x.n; if (!dIn.value.trim() && x.nota) dIn.value = x.nota;
    const r = deTabla(ESCUDOS, x.n);
    if (r) { tSel.value = r[0]; tSel.dispatchEvent(new Event('change')); }
  });
  const fijo = fijaArsenal(aSel, 'escudo', [tSel].concat(Object.values(I)), v => { tSel.value = v.t; I.def.value = v.def; I.fue.value = v.fue == null ? '' : v.fue; I.peso.value = v.peso; });
  const go = eq.escudo ? null : h('button', { type: 'button', class: 'btn' }, 'Añadir');
  const del = eq.escudo ? h('button', { type: 'button', class: 'btn ghost' }, 'Sin escudo') : null;
  let auto = null;
  if (re && re.antes) re.antes();   // (drawn again from what is saved: the old window goes away just now)
  const close = openModal('Escudo', [aSel ? field('Del arsenal de la alianza', aSel) : null, fijo, h('div', { class: 'fld-row' }, [field('Escudo', tSel), field('Nombre propio', nIn)]),
    h('div', { class: 'eq-stats-in' }, [field('Defensa', I.def), field('Fuerza', I.fue), field('Carga', I.peso)]),
    h('p', { class: 'fh', text: 'Su Defensa se suma con la habilidad Un arma.' }), field('Descripción', dIn)],
  [go, del, h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, eq.escudo ? 'Cerrar' : 'Cancelar')].filter(Boolean), () => (auto ? auto.alCerrar() : ''));
  const lee = () => {
    const r = ESCUDOS_TODOS.find(x => x[0] === tSel.value);
    return { t: tSel.value, n: nIn.value.trim(), d: dIn.value.trim(), def: num(I.def.value), fue: I.fue.value.trim() === '' ? null : num(I.fue.value), peso: Math.max(0, num(I.peso.value)), coste: r ? r[4] : w.coste || '', ars: aSel ? aSel.value : w.ars || '' };
  };
  if (eq.escudo) auto = enVivo(id, close, { lee: lee, pon: (e2, nw) => { e2.escudo = nw; }, ars: w.ars,
    valida: () => (!tSel.value && !nIn.value.trim() ? [nIn, 'Elige el escudo o ponle un nombre.'] : null),
    abre: re2 => { const e = equipoDe(S.pj[id]); if (e.escudo) openEscudo(id, e, re2); else close(); } }, re);
  if (go) go.addEventListener('click', async () => {
    if (!tSel.value && !nIn.value.trim()) { nIn.focus(); return; }
    const e2 = equipoDe(S.pj[id]);
    e2.escudo = lee();
    if (await guardar(id, e2, 'Escudo guardado')) { close(); marcarArsenal(w.ars, e2.escudo.ars, S.pj[id].nombre); }
  });
  if (del) del.addEventListener('click', async () => {
    if (auto) await auto.apaga();   // (what was pending is not saved over the removal)
    const r = await quita(id, 'escudo');
    if (!r) { close(); return; }
    if (r.ok) { close(); marcarArsenal(w.ars, '', S.pj[id].nombre); }
    else { close(); const e = equipoDe(S.pj[id]); if (e.escudo) openEscudo(id, e); }
  });
}
function openArmadura(id, eq, re) {
  const w = eq.armadura || { t: '', cob: 'Parcial', n: '', d: '', mag: '', prot: 0, peso: 0, coste: '' };
  const tSel = h('select', { 'aria-label': 'Armadura' }, optList(ARMADURAS, w.t, 'Otra (sus valores a mano)'));
  const cSel = h('select', { 'aria-label': 'Cobertura' }, ['Parcial', 'Completa'].map(x => h('option', { value: x, selected: x === w.cob ? true : null }, x)));
  const I = { prot: nInp(w.prot, 'Protección', { min: '0' }), peso: nInp(w.peso, 'Carga', { min: '0' }) };
  const nIn = tInp(w.n, 'Nombre propio'), mIn = tInp(w.mag, 'Propiedad mágica', { placeholder: 'Si está encantada…' });
  const dIn = h('textarea', { rows: 2, maxlength: '400', 'aria-label': 'Descripción' }, w.d || '');
  const fill = () => {
    const r = ARMADURAS.find(x => x[0] === tSel.value);
    if (!r) return;
    const full = cSel.value === 'Completa' && r[3] != null;
    if (cSel.value === 'Completa' && r[3] == null) cSel.value = 'Parcial';
    I.prot.value = full ? r[3] : r[1]; I.peso.value = full ? r[4] : r[2];
  };
  tSel.addEventListener('change', fill); cSel.addEventListener('change', fill);
  // the book's armour (Lords of Men): body + surcoat or greaves + helmet; what it gives fills the figures and the description says what it is
  const optsL = (L, vacio) => [h('option', { value: '' }, vacio)].concat(L.map((r, i) => h('option', { value: String(i) }, r[0])));
  const lomCuerpo = h('select', { 'aria-label': 'Cuerpo de armadura' }, optsL(CUERPOS_LOM, '— Ninguno (usa la tabla de arriba) —'));
  const lomSob = h('select', { 'aria-label': 'Sobrevesta o grebas' }, optsL(SURCOATS_LOM, '— Ninguna —'));
  const lomYel = h('select', { 'aria-label': 'Yelmo' }, optsL(YELMOS_LOM, '— Sin yelmo —'));
  const lomRes = h('p', { class: 'fh', 'aria-live': 'polite' });
  const lomFill = () => {
    if (lomCuerpo.value === '') { lomRes.textContent = ''; return; }
    const c = CUERPOS_LOM[Number(lomCuerpo.value)], so = lomSob.value === '' ? null : SURCOATS_LOM[Number(lomSob.value)], ye = lomYel.value === '' ? null : YELMOS_LOM[Number(lomYel.value)];
    const grebas = so && /greaves|jambes/.test(so[0]);
    let prot = c[1], car = c[2];
    const partes = [c[0]];
    if (so && !(c[3] && grebas)) { prot += so[1]; car += so[2]; partes.push(so[0]); }
    if (ye) { prot += ye[1]; car += ye[2]; partes.push(ye[0]); }
    tSel.value = ''; cSel.value = c[3] ? 'Completa' : 'Parcial';
    I.prot.value = arriba(prot); I.peso.value = arriba(car);
    if (!nIn.value.trim() || nIn.dataset.auto) { nIn.value = partes.join(' + '); nIn.dataset.auto = '1'; }
    if (!dIn.value.trim() || dIn.dataset.auto) {
      dIn.value = 'Lords of Men, «Arms & Armor» (pp. 139-142): ' + partes.join(' + ') + '. Protección ' + arriba(prot) + ', Carga ' + arriba(car) + (prot !== arriba(prot) || car !== arriba(car) ? ' (sumadas y redondeadas hacia arriba)' : '') + '.'
        + (ye && ye[3] ? ' Penalización de Percepción del yelmo: ' + ye[3] + '.' : '') + (ye ? '' : ' Sin yelmo, un dado de pifia extra en las tiradas de Defensa cuerpo a cuerpo y de Evasión (opción de la p. 141).');
      dIn.dataset.auto = '1';
    }
    lomRes.textContent = 'Protección ' + arriba(prot) + ' · Carga ' + arriba(car) + (so && c[3] && grebas ? ' (las grebas ya van en la armadura Full)' : '') + (ye && ye[3] ? ' · Percepción ' + ye[3] : '');
  };
  [lomCuerpo, lomSob, lomYel].forEach(x => x.addEventListener('change', lomFill));
  nIn.addEventListener('input', () => { delete nIn.dataset.auto; }); dIn.addEventListener('input', () => { delete dIn.dataset.auto; });
  const aSel = arsenalSel('armadura', w.ars, x => {
    nIn.value = x.n; if (!dIn.value.trim() && x.nota) dIn.value = x.nota;
    if (/complet/i.test(x.n)) cSel.value = 'Completa'; else if (/parcial/i.test(x.n)) cSel.value = 'Parcial';
    const r = deTabla(ARMADURAS, x.n.replace(/\b(cota|armadura) de malla\b/i, 'Cota de malla'));
    if (r) { tSel.value = r[0]; fill(); }
  });
  // the armour made piece by piece (Lords of Men, p. 142), with its rule switched on: the book's calculator; its figures are copied by hand
  const compleja = reglaOf('lom-armadura') ? h('details', { class: 'cr-card', ontoggle: ev => {
    const d = ev.currentTarget;
    if (!d.open || d.dataset.ya) return;
    d.dataset.ya = '1';
    import('./lomcalc_f.js').then(m => d.append(...m.CALC['f-compleja']())).catch(() => { delete d.dataset.ya; });
  } }, [h('summary', null, h('b', { text: 'Diseño complejo de «Lords of Men»: qué cubre cada material' })), h('p', { class: 'fh', text: 'P. 142. Elige los materiales de cada parte del cuerpo y copia arriba la Protección y la Carga que salgan.' })]) : null;
  const fijo = fijaArsenal(aSel, 'armadura', [tSel, cSel, lomCuerpo, lomSob, lomYel].concat(Object.values(I)), v => { tSel.value = v.t; cSel.value = v.cob; I.prot.value = v.prot; I.peso.value = v.peso; });
  const go = eq.armadura ? null : h('button', { type: 'button', class: 'btn' }, 'Añadir');
  const del = eq.armadura ? h('button', { type: 'button', class: 'btn ghost' }, 'Sin armadura') : null;
  let auto = null;
  if (re && re.antes) re.antes();   // (drawn again from what is saved: the old window goes away just now)
  const close = openModal('Armadura', [aSel ? field('Del arsenal de la alianza', aSel) : null, fijo, h('div', { class: 'fld-row' }, [field('Armadura', tSel), field('Cobertura', cSel)]),
    h('div', { class: 'eq-stats-in' }, [field('Protección', I.prot), field('Carga', I.peso)]),
    h('p', { class: 'fh', text: 'El acolchado y el cuero endurecido solo existen como armadura parcial.' }),
    h('details', { class: 'cr-card', open: w.t === '' && /Lords of Men/.test(w.d) ? true : null }, [h('summary', null, h('b', { text: 'Armadura de «Lords of Men»: cuerpo, sobrevesta y yelmo' })),
      h('p', { class: 'fh', text: 'Pp. 139-142 del suplemento «Arms & Armor»: elige el cuerpo de armadura (material y prenda) y, si los lleva, la sobrevesta o las grebas y el yelmo. Se suman la Protección y la Carga y se redondean hacia arriba; con la armadura Full las grebas ya van incluidas. Si no pones nombre, se lo da.' }),
      h('div', { class: 'fld-row' }, [field('Cuerpo', lomCuerpo), field('Sobrevesta o grebas', lomSob)]), field('Yelmo', lomYel), lomRes]), compleja,
    h('div', { class: 'fld-row' }, [field('Nombre propio', nIn), field('Propiedad mágica', mIn)]), field('Descripción', dIn)],
  [go, del, h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, eq.armadura ? 'Cerrar' : 'Cancelar')].filter(Boolean), () => (auto ? auto.alCerrar() : ''));
  const lee = () => {
    const r = ARMADURAS.find(x => x[0] === tSel.value);
    return { t: tSel.value, cob: cSel.value, n: nIn.value.trim(), d: dIn.value.trim(), mag: mIn.value.trim(), prot: Math.max(0, num(I.prot.value)), peso: Math.max(0, num(I.peso.value)), coste: r ? r[5] : w.coste || '', ars: aSel ? aSel.value : w.ars || '' };
  };
  if (eq.armadura) auto = enVivo(id, close, { lee: lee, pon: (e2, nw) => { e2.armadura = nw; }, ars: w.ars,
    valida: () => (!tSel.value && !nIn.value.trim() ? [nIn, 'Elige la armadura o ponle un nombre.'] : null),
    abre: re2 => { const e = equipoDe(S.pj[id]); if (e.armadura) openArmadura(id, e, re2); else close(); } }, re);
  if (go) go.addEventListener('click', async () => {
    if (!tSel.value && !nIn.value.trim()) { nIn.focus(); return; }
    const e2 = equipoDe(S.pj[id]);
    e2.armadura = lee();
    if (await guardar(id, e2, 'Armadura guardada')) { close(); marcarArsenal(w.ars, e2.armadura.ars, S.pj[id].nombre); }
  });
  if (del) del.addEventListener('click', async () => {
    if (auto) await auto.apaga();   // (what was pending is not saved over the removal)
    const r = await quita(id, 'armadura');
    if (!r) { close(); return; }
    if (r.ok) { close(); marcarArsenal(w.ars, '', S.pj[id].nombre); }
    else { close(); const e = equipoDe(S.pj[id]); if (e.armadura) openArmadura(id, e); }
  });
}
function openObjeto(id, eq, i, re) {
  const x = i == null ? { n: '', cant: 1, peso: 0, d: '' } : eq.mochila[i];
  const nIn = tInp(x.n, 'Objeto', { placeholder: 'Cuerda, antorcha, libro de oraciones…' }), cIn = nInp(x.cant, 'Cantidad', { min: '1' }), pIn = nInp(x.peso, 'Carga de cada uno', { min: '0', step: '0.5' });
  const dIn = h('textarea', { rows: 3, maxlength: '600', 'aria-label': 'Descripción', placeholder: 'Material, color, estado, para qué sirve…' }, x.d || '');
  const aSel = arsenalSel('objeto', x.ars, a => { nIn.value = a.n; if (!dIn.value.trim() && a.nota) dIn.value = a.nota; });
  const go = i == null ? h('button', { type: 'button', class: 'btn' }, 'Añadir') : null;
  const del = i == null ? null : h('button', { type: 'button', class: 'btn ghost' }, 'Sacar de la mochila');
  let auto = null;
  if (re && re.antes) re.antes();   // (drawn again from what is saved: the old window goes away just now)
  const close = openModal(i == null ? 'A la mochila' : x.n, [aSel ? field('Del arsenal de la alianza', aSel, 'Objetos mágicos, equipo, munición y otros de la armería.') : null, field('Objeto', nIn), h('div', { class: 'eq-stats-in' }, [field('Cantidad', cIn), field('Carga', pIn, 'De cada uno; casi todo pesa 0')]),
    field('Descripción', dIn)], [go, del, h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, i == null ? 'Cancelar' : 'Cerrar')].filter(Boolean),
    () => (auto ? auto.alCerrar() : ''));
  const lee = () => ({ n: nIn.value.trim(), cant: Math.max(1, Math.round(num(cIn.value, 1))), peso: Math.max(0, num(pIn.value)), d: dIn.value.trim(), ars: aSel ? aSel.value : x.ars || '' });
  // (written where this thing is now, found by what it said when last seen: the list may have changed meanwhile)
  let pos = i, cur = i == null ? '' : claveObjeto(x);
  if (i != null) auto = enVivo(id, close, { lee: lee, ars: x.ars,
    pon: (e2, o) => { const k = sitio(e2.mochila, pos, cur, claveObjeto); if (k < 0) return false; pos = k; e2.mochila[k] = o; return true; },
    hecho: o => { cur = claveObjeto(o); },
    valida: () => (!nIn.value.trim() ? [nIn, 'Escribe qué objeto es.'] : null),
    abre: re2 => { const e = equipoDe(S.pj[id]), k = sitio(e.mochila, pos, cur, claveObjeto), j = k >= 0 ? k : e.mochila[pos] ? pos : -1; if (j >= 0) openObjeto(id, e, j, re2); else close(); } }, re);
  if (go) go.addEventListener('click', async () => {
    if (!nIn.value.trim()) { nIn.focus(); return; }
    const e2 = equipoDe(S.pj[id]);
    const o = lee();
    e2.mochila.push(o);
    if (await guardar(id, e2, o.n + ' a la mochila')) { close(); marcarArsenal(x.ars, o.ars, S.pj[id].nombre); }
  });
  if (del) del.addEventListener('click', async () => {
    if (auto) await auto.apaga();   // (what was pending is not saved over the removal)
    const r = await quita(id, 'mochila', pos, cur);
    if (!r) { close(); return; }
    if (r.ok) { close(); marcarArsenal(x.ars, '', S.pj[id].nombre); }
    else { close(); const e = equipoDe(S.pj[id]); if (e.mochila[r.i]) openObjeto(id, e, r.i); }
  });
  if (!(re && re.como)) setTimeout(() => nIn.focus(), 30);
}

/* ---------- the clothing as a sentence, like the sheets' «Texto» */
function ropaTxt(ropa) {
  return ROPA.map(([k, , pre]) => {
    const r = ropa[k];
    if (!r || !r.p) return '';
    return pre + ' ' + r.p + (r.m ? ' de ' + r.m.replace(/^de\s+/i, '') : '') + (r.c ? ' ' + r.c : '') + (r.e ? ' (' + r.e + ')' : '') + '.';
  }).filter(Boolean).join(' ');
}
// how a figure reads: +2, −1, 0
const fig = v => (v == null ? '—' : sgn(v));
// a total of a weapon, with x more; one that the creature's sheet does not give as a number, as it reads there
const cifra = (r, k, x) => (r[k] == null ? (r.w.raw && r.w.raw[k]) || '—' : fig(r[k] + (x || 0)));
// the slots' pictures: a sword, a shield, a breastplate (fixed drawings)
const ICO = {
  mano: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 3.5H20.5V9.5L9 21 3 15z"/><path d="M5 13l6 6M3.5 20.5l2-2"/></svg>',
  escudo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2.5l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10v-6z"/><path d="M12 2.5v19M4 10h16"/></svg>',
  armadura: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M8 3h8l1 3 4 2-2 5-2-1v9H7v-9l-2 1-2-5 4-2z"/><path d="M9 11h6M9 15h6"/></svg>'
};
const icono = k => { const s = h('span', { class: 'eq-ico', 'aria-hidden': 'true' }); s.innerHTML = ICO[k] || ''; return s; };
/* a drawing for each kind of weapon and for each weapon Ability (Pelea, Un arma, Arma grande, Arco, Arrojadiza) */
const ICO_ARMA = ICONOS;
const normA = x => norm(String(x || ''));
/* the drawing of a weapon: by its name, and failing that by its Ability */
function icoArmaDe(w) {
  const n = normA((w.t || '') + ' ' + (w.n || ''));
  const k = /ballesta/.test(n) ? 'ballesta' : /\barco\b/.test(n) ? 'arco' : /espada|mandoble|sable|estoque|cimitarra|alfanje|espadon/.test(n) ? 'espada'
    : /hacha/.test(n) ? 'hacha' : /mayal|mangual|cadena/.test(n) ? 'mayal' : /maza|martillo|porra|clava|garrote/.test(n) ? 'maza'
    : /lanza|jabalina|pica|asta|alabarda|guja|bisarma/.test(n) ? 'lanza' : /daga|cuchillo|punal|estilete/.test(n) ? 'daga' : /cayado|baston|vara|herramienta/.test(n) ? 'baston'
    : /guantelete|puno|pelea/.test(n) ? 'pelea' : null;
  return k || ({ Pelea: 'pelea', 'Un arma': 'espada', 'Arma grande': 'hacha', Arco: 'arco', Arrojadiza: 'lanza' }[w.hab] || 'espada');
}
const icoAbil = hab => ({ Pelea: 'pelea', 'Un arma': 'espada', 'Arma grande': 'hacha', Arco: 'arco', Arrojadiza: 'lanza' }[hab] || 'espada');
const miniIco = k => { const s = h('span', { class: 'eq-mini', 'aria-hidden': 'true' }); s.innerHTML = ICO_ARMA[k] || ''; return s; };
/* an Ability that needs both hands (a great weapon, a bow or a crossbow): it is not carried with a shield */
const dosManos = w => !!w && !w.libro && (w.hab === 'Arma grande' || w.hab === 'Arco');

/* ---------- the menu of an object (right button, or a long press: menucontexto.js): edit it, take it in hand, hand it to another of the game, remove it */
const trazo = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
const ICO_MENU = {
  editar: trazo('<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>'),
  dar: trazo('<circle cx="17" cy="7" r="3"/><path d="M12.5 20c0-4 2-6 4.5-6s4.5 2 4.5 6"/><path d="M2.5 12h9M8.500 8.500L12 12l-3.500 3.500"/>'),
  quitar: trazo('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>')
};
const dibujo = svg => { const s = h('span', { class: 'ab-ico' }); s.innerHTML = svg || ''; return s; };
// the object the menu was opened on, in the equipment as it is now: { e, i }; null if it is gone (said)
function hallar(id, lista, pos, cur) {
  if (!S.pj[id]) { toast('Otra persona lo ha borrado.'); return null; }
  const e = equipoDe(S.pj[id]), deLista = lista === 'armas' || lista === 'mochila', i = deLista ? sitio(e[lista], pos, cur, claveDe[lista]) : null;
  if (deLista ? i >= 0 : e[lista] && claveDe[lista](e[lista]) === cur) return { e: e, i: i };
  toast('Otra persona lo ha quitado.');
  return null;
}
/* to another character: the server moves it (lib.php, dar), since a player cannot write another's sheet. What goes is the object as it is saved, with
   everything it has; one not saved yet (the Relic of the Virtue) is saved first. cant: how many, from the backpack */
async function daObjeto(id, para, lista, pos, cur, cant) {
  if (!hallar(id, lista, pos, cur)) return;
  const guardado = () => {
    const e = S.pj[id].equipo || {};
    if (lista === 'escudo' || lista === 'armadura') return e[lista] && claveDe[lista](e[lista]) === cur ? { x: e[lista], i: 0 } : null;
    const L = Array.isArray(e[lista]) ? e[lista] : [], i = sitio(L, pos, cur, claveDe[lista]);
    return i < 0 ? null : { x: L[i], i: i };
  };
  let g = guardado();
  const eq = equipoDe(S.pj[id]);
  if (!g || (eq.rel && !(S.pj[id].equipo || {}).rel)) { if (!(await guardar(id, eq, null))) return; g = guardado(); }
  if (!g) { toast('Otra persona lo ha quitado.'); return; }
  const otro = S.pj[para], suya = otro && objetoReliquia(otro);   // (the one who gets it keeps the Relic it has not saved yet)
  try {
    await S.db.dar(Object.assign({ de: id, para: para, lista: lista, pos: g.i, objeto: g.x }, lista === 'mochila' ? { cant: cant } : null, suya ? { suya: suya.n } : null));
    toast(((otro && otro.nombre) || 'Sin nombre') + ' lleva ahora: ' + (g.x.n || g.x.t) + (cant > 1 ? ' ×' + cant : ''));
  } catch (e) { toast(e.message || 'No se ha podido dar.'); }
}
// «Dar»: the others of the running game, or why not
async function opcionesDar(id, lista, pos, cur, cant) {
  const par = S.estado && S.estado.enCurso && S.estado.enCurso.par;
  let no = par ? '' : 'No hay partida en curso', otros = [], retrato = null;
  if (par) {
    const [m, s] = await Promise.all([import('./partidapjs.js'), S.db.collection('mesa').get()]);   // (on demand: no cycle of imports)
    const L = m.miembrosPartida(par, s.docs.filter(d => d.id.startsWith('j-')).map(d => d.data()));
    otros = L.filter(p => p._id !== id); retrato = m.retrato;
    no = !L.some(p => p._id === id) ? 'No está en la partida' : otros.length ? '' : 'No hay nadie más';
  }
  const a = (n, k) => ({ n: n, ico: dibujo(ICO_MENU.dar), no: !!no, sub: no, hijos: no ? null : otros.map(p => {
    const e = equipoDe(p), lleno = lista === 'escudo' && e.escudo ? 'Ya lleva escudo' : lista === 'armadura' && e.armadura ? 'Ya lleva armadura' : lista === 'armas' && e.armas.length >= 8 ? 'Ya lleva 8 armas' : '';
    return { n: p.nombre || 'Sin nombre', sub: lleno, no: !!lleno, ico: retrato(p), hace: () => daObjeto(id, p._id, lista, pos, cur, k) };
  }) });
  return cant > 1 ? [a('Dar una', 1), a('Dar todas', cant)] : [a('Dar', 1)];
}
// lista: 'mochila', 'armas', 'escudo' or 'armadura'; pos: its place in the list. eq: what counts in the fight, nn its natural weapons
function menuObjeto(el, id, lista, pos, eqR, eq) {
  const x = pos == null ? eqR[lista] : eqR[lista][pos], cur = claveDe[lista](x), nn = eq.naturales || 0;
  menuContexto(el, async () => {
    const abre = { mochila: openObjeto, armas: openArma, escudo: openEscudo, armadura: openArmadura }[lista];
    const L = [{ n: 'Editar', ico: dibujo(ICO_MENU.editar), hace: () => { const a = hallar(id, lista, pos, cur); if (a) { if (a.i == null) abre(id, a.e); else abre(id, a.e, a.i); } } }];
    if (lista === 'armas' && pos + nn !== eq.enUso) {
      const no = !!eq.escudo && dosManos(x);
      L.push({ n: 'En la mano', ico: dibujo(ICONOS.mano), no: no, sub: no ? 'Es de dos manos: no se lleva con escudo' : '',
        hace: () => { const a = hallar(id, lista, pos, cur); if (a) enLaMano(id, a.i, x.n || x.t, nn); } });
    }
    L.push(...await opcionesDar(id, lista, pos, cur, lista === 'mochila' ? x.cant : 1));
    L.push({ n: lista === 'mochila' ? 'Sacar de la mochila' : 'Quitar', ico: dibujo(ICO_MENU.quitar), hace: async () => {
      const r = await quita(id, lista, pos, cur);
      if (r && r.ok) marcarArsenal(x.ars, '', S.pj[id].nombre);
    } });
    return L;
  });
}

/* ---------- the tab */
/* opts.editVis: opens the editor of the magus's vis (saga/characters.js, openVisPj) */
/* the virtues and flaws that count in a fight: those whose effect touches it (virtudesjuego.js), with what they do */
const COMBATE_RE = /combat|ataque|defensa|iniciativa|da[ñn]o|aguante|absorci|armas?\b|esquiv|pelea|herid|fatiga|berserk/i;
function combateVd(pj, ef) {
  const L = (ef.it || []).filter(x => COMBATE_RE.test(x.t + ' ' + x.cond + ' ' + x.n));
  if (!L.length) return h('section', { class: 'eq-sec eq-vd', 'aria-labelledby': 'eq-hvd' }, [h('h3', { id: 'eq-hvd', class: 'sh-h', text: 'Virtudes y defectos de combate' }),
    h('p', { class: 'note', text: 'No tiene virtudes ni defectos que cuenten en combate.' })]);
  return h('section', { class: 'eq-sec eq-vd', 'aria-labelledby': 'eq-hvd' }, [h('h3', { id: 'eq-hvd', class: 'sh-h', text: 'Virtudes y defectos de combate' }),
    h('ul', { class: 'ef-list' }, L.map(x => h('li', { class: 'ef-' + x.clase }, [h('b', { text: x.n + ': ' }), x.t ? x.t + ' ' : '', x.cond ? h('i', { text: (x.t ? 'Además, ' : 'Si procede: ') + x.cond.charAt(0).toLowerCase() + x.cond.slice(1) }) : null].filter(Boolean)))),
    h('p', { class: 'fh', text: 'Lo que es una cifra fija ya está sumado en los totales; lo que depende de la situación, no.' })]);
}
/* what the book says of its fight besides the figures above. A creature: its Fatigue levels, its Encumbrance and the notes of its attacks and Soak.
   A person or a magus of a book (pj.combateLibro, bestiarioasist.js): the book's totals, that take in the speciality or a mount, folded, beside the ones of its sheet */
function delLibro(pj) {
  const c = pj.tipo === 'Criatura' ? pj.criatura : null, L = c ? null : pj.combateLibro;
  const par = (l, t) => h('p', null, [h('b', { text: l + ': ' }), String(t)]);
  if (c) {
    const f = [c.fatiga ? par('Fatiga', c.fatiga) : null, txt(c.carga) && !/^0\s*(\(0\))?$/.test(txt(c.carga)) ? par('Carga', c.carga) : null].concat(notasCombate(c).map(([l, t]) => (l ? par(l, t) : h('p', { text: t })))).filter(Boolean);
    return f.length ? h('section', { class: 'eq-sec eq-libro', 'aria-labelledby': 'eq-hlib' }, [h('h3', { id: 'eq-hlib', class: 'sh-h', text: 'De su ficha' }), ...f]) : null;
  }
  if (!L) return null;
  const A = (L.ataques || []).filter(a => a && txt(a.n)), v = x => (cifraDe(x) == null ? txt(x) || '—' : fig(cifraDe(x)));
  const pie = [L.aguante != null && L.aguante !== '' ? 'Aguante ' + v(L.aguante) : '', L.carga ? 'Carga ' + L.carga : '', L.fatiga ? 'Fatiga ' + L.fatiga : ''].filter(Boolean).join(' · ');
  return h('details', { class: 'eq-sec eq-libro' }, [h('summary', null, h('b', { text: 'Las cifras del libro' })),
    A.length ? h('div', { class: 'tw' }, h('table', { class: 'grid' }, [h('thead', null, h('tr', null, ['Ataque', 'Ini', 'Ata', 'Def', 'Daño'].map(t => h('th', { scope: 'col', text: t })))),
      h('tbody', null, A.map(a => h('tr', null, [h('th', { scope: 'row', text: txt(a.n) })].concat(['ini', 'ata', 'def', 'dan'].map(k => h('td', { class: 'num', text: v(a[k]) }))))))])) : null,
    pie ? h('p', { text: pie }) : null].concat((L.notas || []).map(t => h('p', { text: t }))).filter(Boolean));
}
const armaIco = k => { const s = h('span', { class: 'eq-ico', 'aria-hidden': 'true' }); s.innerHTML = ICO_ARMA[k] || ''; return s; };
let ESF = null;   // the effort of the «Fatiga ataque / defensa» switches: { id, arma, ata: { g: spent, on: adding }, def: {…} }; it stays until «Nuevo turno», another character or another weapon in hand
function viewEquipo(content, pj, id, opts) {
  // eqR: what the character carries; eq: what counts in the fight (the same, or in an animal's shape its natural weapons)
  const eqR = equipoDe(pj), c = calc(pj, entriesOf(id)), cb = combate(pj, c, eqR), eq = cb.eq, fa = cb.forma, cr = cb.agLibro != null, nn = eq.naturales || 0, enMano = (fa ? fa.id + ':' : '') + eq.enUso;
  const can = !!id && canWrite() && !!S.db;
  const btn = (t, f, cls) => can ? h('button', { type: 'button', class: cls || 'lnk', onclick: f }, t) : null;
  const conMenu = can && esMio(id);
  const wrap = h('div', { class: 'sheet-main eq' });   // the centre of the sheet's columns (the side ones are below, where the three are put together)

  // 1. in use: the slots and the figures they give, like a game's character screen
  const slot = (k, label, item, sub, stats, onEdit, ik) => h(can && onEdit ? 'button' : 'div', { type: can && onEdit ? 'button' : null, class: 'eq-slot ' + k + (item ? '' : ' vacio'), onclick: can && onEdit ? onEdit : null,
    'aria-label': can && onEdit ? label + ': ' + (item || 'vacío') + '. Cambiar' : null }, [
    ik ? armaIco(ik) : icono(k), h('span', { class: 'eq-slot-k', text: label }), h('b', { text: item || (can && onEdit ? 'Vacío: elegir' : 'Vacío') }), sub ? h('small', { text: sub }) : null,
    stats && stats.length ? h('span', { class: 'eq-slot-s' }, stats.map(([l, v]) => h('span', null, [h('i', { text: l }), ' ' + v]))) : null]);
  const m = cb.mano, w = m.w;
  // (a natural weapon of a creature says its Ability; its figures are the totals beside it)
  const sNat = () => slot('mano', w.natural ? 'Ataque de su ficha' : 'En la mano', w.n || w.t, w.hab + ' ' + m.hab, w.natural ? null : [['Ini', fig(w.ini)], ['Ata', fig(w.ata)], ['Def', fig(w.def)], ['Daño', fig(w.dan)]],
    eq.armas.length > 1 ? () => eligeNatural(id, cb) : null, w.natural ? 'huella' : icoArmaDe(w));
  const sEsc = () => slot('escudo', 'Escudo', eq.escudo ? (eq.escudo.n || eq.escudo.t) : '', eq.escudo ? [eq.escudo.n ? eq.escudo.t : '', eq.escudo.ars ? 'del arsenal' : ''].filter(Boolean).join(' · ') : '', eq.escudo ? [['Def', fig(eq.escudo.def)]] : null, () => { if (!eq.escudo && eq.armas.length && dosManos(w)) { toast('«' + (w.n || w.t) + '» es de dos manos: no se lleva con escudo. Pon otra arma en la mano primero.'); return; } if (fa) eligePuesto(id, 'escudo', eqR, !!eq.escudo); else openEscudo(id, eqR); });
  const sArm = () => slot('armadura', 'Armadura', eq.armadura ? (eq.armadura.n || eq.armadura.t) : '', eq.armadura ? [eq.armadura.n ? eq.armadura.t : '', eq.armadura.cob.toLowerCase(), eq.armadura.mag, eq.armadura.ars ? 'del arsenal' : ''].filter(Boolean).join(' · ') : '',
    eq.armadura ? [['Prot', '+' + eq.armadura.prot], ['Carga', String(eq.armadura.peso)]] : null, () => (fa ? eligePuesto(id, 'armadura', eqR, !!eq.armadura) : openArmadura(id, eqR)));
  const slots = fa ? h('div', { class: 'eq-slots' }, [
    slot('mano', eq.enUso < 0 || w.natural ? 'Arma natural' : 'En la mano', eq.enUso >= 0 ? (w.n || w.t) : 'Sin armas naturales', w.hab, [['Ini', fig(w.ini)], ['Ata', fig(w.ata)], ['Def', fig(w.def)], ['Daño', fig(w.dan)]], eq.armas.length > (eq.enUso >= 0 ? 1 : 0) ? () => eligeNatural(id, cb) : null, eq.enUso >= 0 && !w.natural ? icoArmaDe(w) : 'huella'),
    sEsc(), sArm(),
    slot('armadura', 'Cuerpo ' + delAnimal(fa), cb.abs.map(x => x[0]).join(', ') || 'Sin protección natural', 'Tamaño ' + fig(numv(tamEf(pj))), cb.abs.map(([l, v]) => [l, fig(v)]), null)]) : h('div', { class: 'eq-slots' }, [
    cr && nn ? sNat() : slot('mano', 'En la mano', eq.armas.length ? (w.n || w.t) : 'Sin armas', eq.armas.length ? [w.n ? w.t : '', w.hab, w.ars ? 'del arsenal' : ''].filter(Boolean).join(' · ') : 'Pelea, a puñetazos',
      [['Ini', fig(w.ini)], ['Ata', fig(w.ata)], ['Def', fig(w.def)], ['Daño', fig(w.dan)]], () => eligeMano(id, eqR), eq.armas.length ? icoArmaDe(w) : 'pelea'),
    sEsc(), sArm()]);
  if (conMenu) {   // (the three slots come in this order: hand, shield, armour)
    if (eq.enUso >= nn && eq.armas[eq.enUso]) menuObjeto(slots.children[0], id, 'armas', eq.enUso - nn, eqR, eq);
    if (eq.escudo) menuObjeto(slots.children[1], id, 'escudo', null, eqR, eq);
    if (eq.armadura) menuObjeto(slots.children[2], id, 'armadura', null, eqR, eq);
  }
  // the wounds and fatigue: their malus goes into Initiative, Attack and Defence (not into Soak nor Damage), as the dice will need it
  const e = estadoFisico(pj), mal = e.total || 0, malTxt = mal ? ' · heridas y fatiga ' + sgn(mal) : '';
  // dead: every total reads «—»
  const stat = (l, v, s, cls) => e.muerto ? h('div', { class: 'eq-stat muerto' }, [h('span', { text: l }), h('b', { text: '—' }), h('small', { text: 'Muerto' })])
    : h('div', { class: 'eq-stat' + (cls ? ' ' + cls : '') }, [h('span', { text: l }), h('b', { text: v }), s ? h('small', { text: s }) : null]);
  const fd = v => (e.muerto ? '—' : fig(v)), cel = (r, k, x) => (e.muerto ? '—' : cifra(r, k, x));
  // of a creature's own attack: its total, and what is added to it now
  const deFicha = (k, conMal) => { const b = w[k], x = m[k] == null ? 0 : m[k] - b; return [b == null ? 'De su ficha' : 'De su ficha ' + fig(b), x ? 'hechizos y carga ' + sgn(x) : ''].filter(Boolean).join(' · ') + (conMal && b != null ? malTxt : ''); };
  const sAbs = stat('Absorción', fig(cb.soak), (cr ? 'Aguante de su ficha ' + fig(cb.agLibro) + (cb.soak - cb.agLibro - cb.prot - cb.ef.ag ? ' · hechizos ' + sgn(cb.soak - cb.agLibro - cb.prot - cb.ef.ag) : '') : 'Vit ' + fig(cb.car('Vitalidad'))) + (cb.prot ? ' · armadura +' + cb.prot : '') + cb.abs.map(([l, x]) => ' · ' + l + ' ' + fig(x)).join('') + (cb.ef.ag ? cb.vt + sgn(cb.ef.ag) : ''));
  const stats = h('div', { class: 'eq-statblock', 'aria-label': 'Totales de combate' }, w.libro ? [
    stat('Iniciativa', cifra(m, 'ini', mal), deFicha('ini', true), mal ? 'neg' : ''), stat('Ataque', cifra(m, 'ata', mal), deFicha('ata', true), mal ? 'neg' : ''),
    stat('Defensa', cifra(m, 'def', mal), deFicha('def', true), mal ? 'neg' : ''), stat('Daño', cifra(m, 'dan'), deFicha('dan')), sAbs] : [
    stat('Iniciativa', fig(m.ini + mal), 'Rap ' + fig(cb.car('Rapidez')) + (w.ini ? ' · arma ' + fig(w.ini) : '') + (cb.carga ? ' · carga −' + cb.carga : '') + (cb.ef.ini ? cb.vt + sgn(cb.ef.ini) : '') + malTxt, mal ? 'neg' : ''),
    stat('Ataque', m.ata == null ? '—' : fig(m.ata + mal), 'Des ' + fig(cb.car('Destreza')) + ' · ' + w.hab + ' ' + m.hab + (w.ata ? ' · arma ' + fig(w.ata) : '') + (cb.ef.ata ? cb.vt + sgn(cb.ef.ata) : '') + malTxt, mal ? 'neg' : ''),
    stat('Defensa', fig(m.def + mal), 'Rap ' + fig(cb.car('Rapidez')) + ' · ' + m.habDef.n + ' ' + m.habDef.v + (m.habDef.arma ? ' · arma ' + fig(m.habDef.arma) : '') + (m.escudo ? ' · escudo +' + m.escudo : '') + (cb.ef.def ? cb.vt + sgn(cb.ef.def) : '') + malTxt, mal ? 'neg' : ''),
    stat('Daño', fig(m.dan), m.dan == null ? 'No hace daño' : (sinFuerza(w) ? 'Sin sumar la Fuerza' : 'Fue ' + fig(cb.car('Fuerza'))) + (w.dan ? ' · arma ' + fig(w.dan) : '') + (cb.ef.dan ? cb.vt + sgn(cb.ef.dan) : '')),
    sAbs]);
  // «Fatiga ataque» and «Fatiga defensa» (ArM5, overexertion in combat): spend one level of Fatigue before rolling to add the weapon's Ability to the Attack or Defence total.
  // They are switches (aria-pressed): the first press asks, spends the level and adds the Ability; pressed again it stops adding but the Fatigue is NOT given back;
  // pressed a third time it adds again without spending (the level is already gone). «Nuevo turno» (or another character or weapon) starts again
  if (ESF && (ESF.id !== id || ESF.arma !== enMano)) ESF = null;
  const esfSt = tipo => { if (!ESF) ESF = { id: id, arma: enMano, ata: { g: false, on: false }, def: { g: false, on: false } }; return ESF[tipo]; };
  const NOMS = { ata: 'Ataque', def: 'Defensa' }, botonesEsf = {}, avisoEsf = h('div', { class: 'eq-esf-w', 'aria-live': 'polite' });
  const totalEsf = tipo => (tipo === 'ata' ? m.ata : m.def) + numv(m.hab) + e.total;   // (e.total already has the new Fatigue malus)
  const pintaEsf = () => {
    const L = [];
    ['ata', 'def'].forEach(tipo => {
      const st = ESF && ESF[tipo], b = botonesEsf[tipo];
      if (b) { b.setAttribute('aria-pressed', String(!!(st && st.on))); b.classList.toggle('on', !!(st && st.on)); }
      if (!st || !st.g) return;
      L.push(st.on ? h('p', { class: 'note eq-esf' }, [NOMS[tipo] + ' con esfuerzo: ' + (tipo === 'ata' ? m.ata : m.def) + ' + ' + numv(m.hab) + (e.total ? ' ' + sgn(e.total) + ' (fatiga)' : '') + ' = ' + totalEsf(tipo) + ', sin el dado.'])
        : h('p', { class: 'fh eq-esf' }, NOMS[tipo] + ': ya no suma el esfuerzo (el nivel de Fatiga ya está gastado; si se vuelve a pulsar, suma otra vez sin gastar otro).'));
    });
    if (L.length) L.push(h('button', { type: 'button', class: 'lnk eq-esf-n', title: 'Empezar de nuevo: el siguiente esfuerzo vuelve a gastar un nivel de Fatiga', onclick: () => { ESF = null; pintaEsf(); } }, 'Nuevo turno'));
    avisoEsf.replaceChildren(...L);
  };
  const esfuerzo = tipo => {
    const st = esfSt(tipo);
    if (st.on) { st.on = false; pintaEsf(); return; }   // stops adding; the Fatigue stays spent
    if (st.g) { st.on = true; pintaEsf(); return; }   // adds again, without spending
    const nom = NOMS[tipo], N = numv(m.hab), base = tipo === 'ata' ? m.ata : m.def;
    const nf = Math.min(5, e.fl + 1), e2 = estadoFisico(Object.assign({}, pj, { fatiga: nf })), total = base + N + e2.total;
    const suma = nom + ' con esfuerzo: ' + base + ' + ' + N + (e2.total ? ' ' + sgn(e2.total) + ' (fatiga)' : '') + ' = ' + total + ', sin el dado';
    const ok = h('button', { type: 'button', class: 'btn' }, 'Gastar el nivel de Fatiga');
    const close = openModal(nom + ' con esfuerzo · ' + pj.nombre, [
      h('p', { text: 'Gastas 1 nivel de Fatiga (de «' + e.tr[e.fl].n + '» a «' + e.tr[nf].n + '»): ' + nom + ' +' + N + ' (tu Habilidad de arma, ' + w.hab + ' ' + m.hab + ').' }),
      h('p', { class: 'note', text: suma + '.' + (e2.fuera ? ' Quedas inconsciente.' : '') }),
      h('p', { class: 'fh', text: 'Antes de tirar, un nivel de Fatiga suma la Habilidad del arma al Total de ' + nom + '. El nivel de Fatiga se pierde y su malus ya cuenta. Si luego dejas de sumarlo, la Fatiga no se devuelve.' })],
      [ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
    ok.addEventListener('click', () => { st.g = true; st.on = true; saveHurt(id, { fatiga: nf }); close(); pintaEsf(); });
  };
  if (pj.tipo !== 'Criatura' && can) {
    [[stats.children[1], 'ata', 'Fatiga ataque'], [stats.children[2], 'def', 'Fatiga defensa']].forEach(([cel, tipo, txt]) => {
      if (!cel || (tipo === 'ata' && m.ata == null)) return;
      const st = ESF && ESF[tipo], libre = !e.muerto && (!!(st && st.g) || !e.fuera);
      const b = h('button', { type: 'button', class: 'btn ghost eq-esf-b', 'aria-pressed': 'false', disabled: libre ? null : true, onclick: () => esfuerzo(tipo),
        title: libre ? 'Gasta un nivel de Fatiga y suma tu Habilidad de arma, ' + w.hab + ' ' + m.hab + ', al ' + NOMS[tipo] + '; pulsado otra vez deja de sumar (la Fatiga no se devuelve)' : e.muerto ? 'Muerto' : e.fuera }, txt);
      botonesEsf[tipo] = b;
      cel.appendChild(b);
    });
  }
  pintaEsf();
  // the sheet's three columns (as the Ficha and Hechizos tabs): left, the state (confidence, warping, resistance) and the wounds
  // and fatigue (characters.js, sheetHurt, with the box for the damage received); centre, what is in use and below it what they carry; right, the combat virtues and flaws and the load
  const uso = h('section', { class: 'eq-pj', 'aria-labelledby': 'eq-h1' }, [h('h3', { id: 'eq-h1', class: 'sh-h', text: 'En uso' }), h('div', { class: 'eq-pj-in' }, [slots, stats, avisoEsf]),
    h('p', { class: 'fh', text: e.muerto ? 'Muerto: sus totales ya no cuentan.' : w.libro ? 'Sin el dado.' + (e.fuera ? ' ' + e.fuera + '.' : '') + ' Las cifras de su ficha ya llevan sus Características, su Habilidad y su Tamaño.' : 'Sin el dado. ' + (e.fuera ? e.fuera + '. ' : '') + (mal ? 'Iniciativa, Ataque y Defensa llevan ya el malus de ' + sgn(mal) + ' por heridas y fatiga (la absorción y el daño, no). ' : '') + (m.falta ? 'Le falta ' + m.falta + ' de Fuerza para esta arma. ' : '') + (fa ? 'Con el cuerpo ' + delAnimal(fa) + ' y su propia ' + w.hab + '. La ropa y el equipo no se transforman: el arma, el escudo y la armadura que lleve se eligen aquí.' : 'La carga resta a la Iniciativa y a las tiradas de fatiga.') })]);
  const hurt = opts && opts.hurt ? opts.hurt(pj, id, { soak: cb.soak }) : null;
  const estado = opts && opts.estado ? opts.estado(pj, c, id) : null;
  // the «Combate» switch: the battle background and the combat moves (modocombate.js)
  const modo = h('div', { class: 'mc-top' }), panel = h('div', { class: 'mc-caja' });
  const ponModo = on => {
    const ficha = wrap.closest('.sheet-eq');
    if (ficha) ficha.classList.toggle('en-combate', on);
    panel.replaceChildren(...(on ? [panelCombate({ id: id, pj: pj, c: c, eq: eq, cb: cb, mago: /^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '') })] : []));
  };
  modo.appendChild(casillaCombate(id, ponModo));
  wrap.appendChild(modo);
  wrap.appendChild(uso);
  wrap.appendChild(panel);
  // the trained group it fights in, and its rules (grupo.js)
  if (id && S.pj[id]) wrap.appendChild(grupoCombate(id, () => { if (enCombate(id)) ponModo(true); }));

  if (eq.escudo && dosManos(w) && eq.armas.length) wrap.appendChild(h('p', { class: 'note warn', text: '«' + (w.n || w.t) + '» es de dos manos: con él en la mano el escudo no se usa (no suma Defensa). Quita el escudo o cambia de arma.' }));
  // 2. the weapons: all, with their totals; one is in the hand
  const sw = h('section', { class: 'eq-sec', 'aria-labelledby': 'eq-h2' }, [h('h3', { id: 'eq-h2', class: 'sh-h', text: 'Armas' })]);
  if (cb.armas.length) {
    const tb = h('tbody', null, cb.armas.slice(0, nn).map((r, i) => h('tr', { class: i === eq.enUso ? 'on nat' : null }, [
      h('td', null, can ? h('input', { type: 'radio', name: 'eq-mano-' + id, checked: i === eq.enUso ? true : null, 'aria-label': 'En uso: ' + r.w.t, onchange: () => usaNatural(id, i, r.w.t) }) : (i === eq.enUso ? '✋' : '')),
      h('th', { scope: 'row' }, [miniIco('huella'), h('b', { text: r.w.t }), h('small', { text: ' natural' }), r.w.d ? h('div', { class: 'note', text: r.w.d }) : null]),
      h('td', null, [miniIco(icoAbil(r.w.hab)), r.w.hab + ' ' + r.hab]), ['ini', 'ata', 'def', 'dan'].map(k => h('td', { class: 'num', text: cel(r, k, k === 'dan' ? 0 : mal) })),
      h('td', { class: 'num', text: '—' }), h('td', { class: 'num', text: '—' }), can ? h('td') : null].flat())).concat(cb.armas.slice(nn).map((r, i) => h('tr', { class: i + nn === eq.enUso ? 'on' : null }, [
      h('td', null, can ? h('input', { type: 'radio', name: 'eq-mano-' + id, checked: i + nn === eq.enUso ? true : null, 'aria-label': 'En la mano: ' + (r.w.n || r.w.t),
        disabled: eq.escudo && dosManos(r.w) ? true : null, title: eq.escudo && dosManos(r.w) ? 'Es de dos manos: no se lleva con escudo' : null,
        onchange: () => enLaMano(id, i, r.w.n || r.w.t, nn) }) : (i + nn === eq.enUso ? '✋' : '')),
      h('th', { scope: 'row' }, [miniIco(icoArmaDe(r.w)), h('b', { text: r.w.n || r.w.t }), r.w.n && r.w.t ? h('small', { text: ' ' + r.w.t }) : null, r.w.ars ? h('small', { class: 'eq-ars', text: ' del arsenal' }) : null, r.w.d ? h('div', { class: 'note', text: r.w.d }) : null]),
      h('td', null, [miniIco(icoAbil(r.w.hab)), r.w.hab + ' ' + r.hab, dosManos(r.w) ? h('small', { class: 'eq-2m', text: ' · dos manos' }) : null]), h('td', { class: 'num', text: fd(r.ini + mal) }), h('td', { class: 'num', text: fd(r.ata + mal) }), h('td', { class: 'num', text: fd(r.def + mal) }),
      h('td', { class: 'num', text: fd(r.dan) }), h('td', { class: 'num', text: r.w.alc ? r.w.alc + ' p' : '—' }), h('td', { class: 'num', text: String(r.w.peso) }),
      can ? h('td', { class: 'act' }, btn('Editar', () => openArma(id, eqR, i))) : null]))));
    sw.appendChild(h('div', { class: 'tw' }, h('table', { class: 'grid eq-armas' }, [h('thead', null, h('tr', null, ['', 'Arma', 'Habilidad', 'Ini', 'Ata', 'Def', 'Daño', 'Alcance', 'Carga'].concat(can ? [''] : [])
      .map(t => h('th', { scope: 'col', text: t })))), tb])));
    if (conMenu) [...tb.children].slice(nn).forEach((tr, i) => menuObjeto(tr, id, 'armas', i, eqR, eq));
  } else sw.appendChild(h('p', { class: 'note', text: cr ? 'Su ficha no da ataques.' : 'No lleva armas: pelea a puñetazos (Pelea).' }));
  if (can) sw.appendChild(h('button', { type: 'button', class: 'btn ghost', onclick: () => openArma(id, eqR, null) }, 'Añadir arma'));
  wrap.appendChild(sw);
  const dl = delLibro(pj);
  if (dl) wrap.appendChild(dl);

  // 3. clothing, part by part, and the sentence that describes it
  const sr = h('section', { class: 'eq-sec', 'aria-labelledby': 'eq-h3' }, [h('h3', { id: 'eq-h3', class: 'sh-h', text: 'Vestimenta' })]);
  const frase = h('p', { class: 'eq-frase', text: ropaTxt(eq.ropa) || 'Sin describir.' });
  let tm = null;
  const rtb = h('tbody', null, ROPA.map(([k, label]) => h('tr', null, [h('th', { scope: 'row', text: label })].concat(ROPA_F.map(([f, fl]) => h('td', null, can
    ? tInp(eq.ropa[k][f], label + ': ' + fl.toLowerCase(), { maxlength: '60', oninput: ev => {
      eq.ropa[k][f] = ev.target.value.trim(); frase.textContent = ropaTxt(eq.ropa) || 'Sin describir.';
      clearTimeout(tm); tm = setTimeout(() => { const e2 = equipoDe(S.pj[id]); e2.ropa = eq.ropa; guardar(id, e2, 'Vestimenta guardada'); }, 900);
    } }) : eq.ropa[k][f] || '—'))))));
  sr.appendChild(frase);
  sr.appendChild(h('div', { class: 'tw' }, h('table', { class: 'grid eq-ropa' }, [h('thead', null, h('tr', null, [''].concat(ROPA_F.map(x => x[1])).map(t => h('th', { scope: 'col', text: t })))), rtb])));
  wrap.appendChild(sr);

  // 4. the backpack, as a game's inventory: a square for each thing, and empty squares to fill
  const sm = h('section', { class: 'eq-sec', 'aria-labelledby': 'eq-h4' }, [h('h3', { id: 'eq-h4', class: 'sh-h', text: 'Mochila' })]);
  const grid = h('ul', { class: 'eq-inv' });
  eq.mochila.forEach((x, i) => grid.appendChild(h('li', null, h(can ? 'button' : 'div', { type: can ? 'button' : null, class: 'eq-cell', title: x.d || null, onclick: can ? () => openObjeto(id, eqR, i) : null },
    [h('b', { text: x.n }), x.cant > 1 ? h('span', { class: 'eq-cant', text: '×' + x.cant }) : null, x.ars ? h('small', { class: 'eq-ars', text: 'del arsenal' }) : null, x.peso ? h('small', { text: 'carga ' + x.peso * x.cant }) : null, x.d ? h('small', { class: 'd', text: x.d }) : null]))));
  if (conMenu) eq.mochila.forEach((x, i) => menuObjeto(grid.children[i].firstChild, id, 'mochila', i, eqR, eq));
  const vacias = can ? Math.max(1, 12 - eq.mochila.length) : 0;
  for (let i = 0; i < vacias; i++) grid.appendChild(h('li', null, h('button', { type: 'button', class: 'eq-cell vacia', 'aria-label': 'Meter algo en la mochila', onclick: () => openObjeto(id, eqR, null) }, '+')));
  if (!eq.mochila.length && !can) sm.appendChild(h('p', { class: 'note', text: 'Vacía.' }));
  else sm.appendChild(grid);
  wrap.appendChild(sm);

  // 5. the magus's vis, by Art, as squares of the inventory (pj.vis; edited where the sheet edits it)
  const visN = a => Math.max(0, Math.round(numv((pj.vis || {})[a])));
  const mago = /^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '');
  if (mago || ARTS.some(visN)) {
    const total = ARTS.reduce((t, a) => t + visN(a), 0);
    const sv = h('section', { class: 'eq-sec', 'aria-labelledby': 'eq-hv' }, [h('h3', { id: 'eq-hv', class: 'sh-h', text: 'Vis' }),
      h('p', { class: 'fh', text: total ? total + (total === 1 ? ' peón' : ' peones') + ' de vis en su poder. Los que gaste al lanzar se restan de aquí.' : 'No lleva vis.' }),
      h('ul', { class: 'eq-vis' }, ARTS.map(a => h('li', { class: 'eq-vis-c' + (visN(a) ? '' : ' cero'), style: '--a:' + artVar(a) }, [h('span', { text: a }), h('b', { text: String(visN(a)) })])))]);
    if (can && opts && opts.editVis) sv.appendChild(h('button', { type: 'button', class: 'btn ghost', onclick: opts.editVis }, 'Cambiar el vis'));
    wrap.appendChild(sv);
  }

  // 6. the purse: coins, and what the covenant's armoury says they carry (what is already in the slots or the backpack apart)
  const sb = h('section', { class: 'eq-sec', 'aria-labelledby': 'eq-h5' }, [h('h3', { id: 'eq-h5', class: 'sh-h', text: 'Bolsa' })]);
  const coin = (k, l, max) => can ? h('label', { class: 'eq-coin' }, [nInp(eq.dinero[k], l, { min: '0', max: max ? String(max) : null, onchange: ev => {
    const e2 = equipoDe(S.pj[id]); e2.dinero[k] = Math.max(0, num(ev.target.value)); guardar(id, e2, 'Dinero guardado');
  } }), h('span', { text: l })]) : h('span', { class: 'eq-coin' }, [h('b', { text: String(eq.dinero[k]) }), ' ' + l]);
  sb.appendChild(h('div', { class: 'eq-coins' }, [coin('l', 'libras'), coin('s', 'sueldos', 19), coin('d', 'dineros', 11)]));
  sb.appendChild(h('p', { class: 'fh', text: '1 libra = 20 sueldos = 240 dineros.' }));
  const quien = String(pj.nombre || '').split(/\s+/)[0].toLowerCase();
  const usados = new Set(eqR.armas.map(x => x.ars).concat([eqR.escudo && eqR.escudo.ars, eqR.armadura && eqR.armadura.ars], eq.mochila.map(x => x.ars)).filter(Boolean));
  const arm = quien.length >= 3 ? Object.entries(S.arm || {}).filter(([k, x]) => x && x.n && quedaArm(x) && !usados.has(k) && String(x.donde || '').toLowerCase().split(/[^a-záéíóúñü0-9]+/).includes(quien)).map(([, x]) => x) : [];
  if (arm.length) sb.appendChild(h('p', null, [h('b', { text: 'Además, según la armería de la alianza: ' }), arm.map(x => x.n).join(', ') + '.']));
  wrap.appendChild(sb);
  const carga = h('section', { class: 'sh-sec eq-carga', 'aria-labelledby': 'eq-hcar' }, [h('h3', { id: 'eq-hcar', class: 'sh-h', text: 'Carga' }),
    h('ul', { class: 'sh-ledger' }, [
      h('li', null, [h('span', null, ['Peso que lleva ', h('small', { text: 'armas, armadura y mochila' })]), ' ', h('b', { text: String(cb.peso) })]),
      h('li', null, [h('span', null, ['Sobrecarga ', h('small', { text: 'según el peso' })]), ' ', h('b', { text: String(cb.sob) })]),
      h('li', null, [h('span', null, ['Carga ', h('small', { text: 'sobrecarga − Fuerza: resta a la Iniciativa' })]), ' ', h('b', { class: cb.carga ? 'neg' : null }, cb.carga ? '−' + cb.carga : '0')])]),
    h('p', { class: 'fh', text: fa ? 'Transformado solo cuenta lo que se pone en «En uso»: el arma en la mano, el escudo y la armadura. Lo demás se queda fuera.' : 'Lo que pasa de la Fuerza, el cuerpo lo nota: la carga ya está restada en la Iniciativa de «En uso».' })]);
  const rail = h('div', { class: 'sheet-rail' }), rail2 = h('div', { class: 'sheet-rail sheet-rail-r' });
  const sheet = h('div', { class: 'sheet sheet-eq' }, h('div', { class: 'sheet-in' }, [rail, wrap, rail2]));
  content.appendChild(sheet);
  rail.append(...(esMovil() ? [hurt, estado] : [estado, hurt]).filter(Boolean));   // (a phone: the wounds first)
  rail2.append(...[combateVd(pj, cb.ef), carga].filter(Boolean));
  if (enCombate(id)) ponModo(true);
}

/* the equipment a book's sheet lists as text («Maza, escudo de lágrima, armadura completa de escamas de metal, un fardo…»), as the tab's:
   the weapons, shield and armour of the tables; the rest goes to the backpack. armas: more names of weapons (its attacks, its «Combate:») */
const trozos = t => { const out = []; let cur = '', d = 0;
  for (const ch of String(t || '')) { if (ch === '(') d++; if (ch === ')') d = Math.max(0, d - 1); if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; }
  return out.concat(cur).map(x => x.trim().replace(/\.$/, '').trim()).filter(Boolean); };
const ALIAS_ARMA = [[/\bespadas largas\b/, 'espada larga'], [/\bdagger\b/, 'daga'], [/\bknife\b/, 'cuchillo'], [/\bbaston\b/, 'cayado'], [/hacha de asta|alabarda|bisarma|guja/, 'arma de asta'], [/espada grande|espada a dos manos/, 'mandoble'], [/\bmartillo\b(?! de guerra| y cincel)/, 'martillo de guerra'], [/\bballesta\b(?! (histórica|anacrónica))/, 'ballesta histórica']];
const armaDe = n => { let k = norm(n); ALIAS_ARMA.forEach(([re, v]) => { k = k.replace(re, v); }); return deTabla(ARMAS, k); };
const capital = x => x.charAt(0).toUpperCase() + x.slice(1);
function equipoDeLibro(texto, armas) {
  const eq = equipoDe({}), vistas = new Set();
  const ES_ESCUDO = /escudo|rodela|broquel|adarga/;
  const ponEscudo = p => {
    const k = norm(p), r = ESCUDOS.find(x => x[0] === (/lagrima|cometa/.test(k) ? 'Escudo cometa' : /rodela|broquel/.test(k) ? 'Rodela' : 'Escudo'));
    eq.escudo = { t: r[0], n: norm(p) !== norm(r[0]) ? capital(p) : '', d: '', def: r[1], fue: r[2], peso: r[3], coste: r[4], ars: '' };
  };
  // (st: the figures the book gives it there, «dos espadas largas (usadas a la vez: Ini +3, Ataq +5…)»: another weapon than the one of the table)
  const ponArma = (r, n, st) => { const clave = r[0] + (st ? '*' : ''); if (vistas.has(clave)) return; vistas.add(clave);
    if (st) { const q = l => numv(((new RegExp(l + '\\s*([+\\-−–]?\\d+)', 'i').exec(st) || [])[1] || '0').replace(/[−–]/, '-')); r = [r[0], r[1], q('Ini'), q('Ataq'), q('Def'), q('Daño'), r[6], q('Fue'), q('Carga') || r[8], r[9]]; }
    eq.armas.push({ t: r[0], n: n && norm(n) !== norm(r[0]) ? capital(n) : '', d: '', hab: r[1], ini: r[2], ata: r[3], def: r[4], dan: r[5], alc: String(r[6]), fue: r[7], peso: r[8], coste: r[9], ars: '' }); };
  trozos(/^ningun[oa]s?\.?$/i.test(String(texto || '').trim()) ? '' : texto).flatMap(p => (ES_ESCUDO.test(norm(p)) && armaDe(p) ? p.split(/\s+y\s+/) : [p])).forEach(p => {
    const k = norm(p);
    if (ES_ESCUDO.test(k) && !eq.escudo) { ponEscudo(p); return; }
    const ra = /armadura|cota|cuero|acolchad|escamas|placas|pieles/.test(k) && !eq.armadura ? deTabla(ARMADURAS, p.replace(/\b(cota|armadura) de malla\b/i, 'Cota de malla')) : null;
    if (ra) {
      const full = /complet/.test(k) && ra[3] != null;
      eq.armadura = { t: ra[0], cob: full ? 'Completa' : 'Parcial', n: '', d: capital(p), mag: '', prot: full ? ra[3] : ra[1], peso: full ? ra[4] : ra[2], coste: ra[5], ars: '' };
      return;
    }
    const m = /^([^(]*)\((.*\bIni\b.*\bAtaq\b.*)\)$/i.exec(p), nom = m ? m[1].trim() : p, rw = armaDe(nom);
    if (rw && nom.split(/\s+/).length <= 5) { ponArma(rw, nom, m && m[2]); return; }
    eq.mochila.push({ n: capital(p), cant: 1, peso: 0, d: '', ars: '' });
  });
  const lleva = eq.armas.length;   // (what its equipment lists: the weapons that only its attacks name go without load, or its Encumbrance would not be the book's)
  (armas || []).forEach(n => String(n || '').split(/\s+y\s+/).forEach(x => {
    if (ES_ESCUDO.test(norm(x))) { if (!eq.escudo) ponEscudo(x.replace(/\s*\(.*$/, '')); return; }
    const r = armaDe(x);
    if (r && !(/^dos\b/i.test(x) && vistas.has(r[0] + '*'))) ponArma(r, '');
  }));
  if (lleva) eq.armas.slice(lleva).forEach(w => { w.peso = 0; w.d = 'De sus ataques del libro; no está en su equipo, así que no pesa.'; });
  return limpio(eq);
}

export { ARMAS, conHabs, ESCUDOS, ARMADURAS, basesArs, CAMPOS_ST, claseArs, HABS, stBase, stDe, combate, equipoDe, equipoDeLibro, icoArmaDe, ropaTxt, viewEquipo };
