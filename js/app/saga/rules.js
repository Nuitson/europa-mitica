/* Reglas de ArM5 para las fichas: formas, heridas y fatiga, totales de hechizos y experiencia. */
import { artOf, ARTS, ARTS_T, DATA, DOCS, h, load, R, store, toNum } from '../base.js';
import { botonMarca } from './botonmarca.js';
import { page } from '../views.js';
import { archivoDe, CASAS, CAT_OF, catLengua, catOficio, claveOficio, KEYP, S, SEASONS, tkey } from './state.js';
import { dbWrite, localPut, stamp } from './core.js';
import { AFIN_POR, magiaFx, vdEffects, vdLabel, vdNest } from '../creation/rules.js';
import { spellCat, vdInfo } from '../info.js';
import { imgVd } from '../imagenvd.js';
import { castCar, homebrewOn } from './homebrew.js';
import { reglaOf } from './reglasoficiales.js';
import { route } from '../main.js';
import { ajustaMalus, carEf, formaActiva, formasOf, humano } from './virtudesjuego.js';
import { AURA_X, auraDe, auraFicha, labConSitio, labElegido, labPrestado, realmMod, sedeDe } from './visitas.js';
import { conRequisitos, reqDe } from './hechizoregla.js';

/* ---------- small helpers */
const skey = (a, e) => Number(a) * 10 + Number(e);
const sname = (a, e) => (SEASONS[e - 1] || '?') + ' de ' + a;
const snext = (a, e) => e === 4 ? [a + 1, 1] : [a, e + 1];
const sprev = (a, e) => e === 1 ? [a - 1, 4] : [a, e - 1];
function curSeason() {
  const e = S.estado;
  if (e && Number(e.anio) && Number(e.est) >= 1 && Number(e.est) <= 4) return [Number(e.anio), Number(e.est)];
  return [DATA.saga.anio, DATA.saga.est];
}
/* what has been tamed before the season k (skey), without the entry «sin»: Map key → { k, cria, n, cant, domador, por (who it is loyal to), leal, anio, est }.
   To the seasons' entries it adds what the master set directly (saga/estado.lazos.domas: { [cria]: { por, leal, anio, est } }, lazos.js), by date: it counts
   from its own season on and, on the same date, goes before the season's entry; por '' releases it (directo: true) */
function domasHasta(k, sin) {
  const out = new Map();
  const directas = Object.entries((((S.estado || {}).lazos) || {}).domas || {}).filter(([, d]) => d && skey(d.anio, d.est) <= k).map(([cria, d]) => ({ k: skey(d.anio, d.est), cria, d }));
  const estaciones = Object.keys(S.av).map(id => [id, S.av[id]]).filter(([id, x]) => id !== sin && x && x.dom && x.dom.fin && S.pj[x.pj] && skey(x.anio, x.est) < k)
    .map(([, x]) => ({ k: skey(x.anio, x.est), x }));
  // (the sort is stable: the direct ones go first on a tie)
  directas.concat(estaciones).sort((a, b) => a.k - b.k).forEach(({ cria, d, x }) => {
      if (d) {
        const c = 'c-' + cria, y = out.get(c);
        if (d.por === '') out.delete(c);
        else if (S.pj[cria] && S.pj[d.por]) out.set(c, { k: c, cria, n: S.pj[cria].nombre, cant: 1, domador: y ? y.domador : d.por, por: d.por, leal: numv(d.leal), anio: Number(d.anio), est: Number(d.est), directo: true });
        return;
      }
      const o = x.dom;
      if (o.que === 'domar') { const c = o.cria ? 'c-' + o.cria : 'p-' + o.proyecto; out.set(c, { k: c, cria: o.cria || '', n: (S.pj[o.cria] && S.pj[o.cria].nombre) || o.n, cant: numv(o.cant) || 1, domador: x.pj, por: x.pj, leal: numv(o.leal), anio: Number(x.anio), est: Number(x.est) }); return; }
      const y = out.get(o.doma);
      if (!y) return;
      if (o.que === 'ganar') { if (S.pj[o.para]) y.por = o.para; } else if (y.por === x.pj && y.leal < 3) y.leal++;
    });
  return out;
}
const domasAhora = () => domasHasta(skey(...curSeason()));
const domaDeCria = id => domasAhora().get('c-' + id) || null;
/* the character an animal hangs under in the index: the one it is loyal to; '' without one (domas: domasAhora(), if already worked out) */
function duenoDe(cria, domas) {
  const c = S.pj[cria], y = c && c.tipo === 'Criatura' && !c.enterrado && (domas || domasAhora()).get('c-' + cria), p = y && S.pj[y.por];
  return p && p.tipo !== 'Criatura' && !p.enterrado && !porElegir(p) ? y.por : '';
}
/* the covenant's aura ({ tipo, nivel, lugar, v }, auraFicha in visitas.js): the last year of the history on the covenant's sheet (saga/aura.js), and,
   before there is one, the number the master set. sagaAura: what it gives to Hermetic magic */
function sagaSede() { const e = S.estado; return auraFicha(e && e.ficha, e && e.aura != null && isFinite(Number(e.aura)) ? Number(e.aura) : DATA.saga.aura); }
const sagaAura = () => sagaSede().v;
const AURA_TIPOS = [['magica', 'Mágica'], ['feerica', 'Feérica'], ['divina', 'Divina'], ['infernal', 'Infernal']];
const AURA_ADJ = { magica: 'mágica', feerica: 'feérica', divina: 'divina', infernal: 'infernal' };
const REALM_POW = { magica: 'Magia (hermética)', feerica: 'Feérico', divina: 'Divino', infernal: 'Infernal' };
/* one extra botch die per point of a foreign realm's aura; the Divine is not hampered by other auras */
function botchDice(tipo, nivel, pow) { pow = pow || 'magica'; return (tipo || 'magica') === pow || pow === 'divina' ? 0 : Math.max(0, numv(nivel)); }
const auraTxt = (tipo, nivel) => (AURA_ADJ[tipo] || 'mágica') + ' ' + numv(nivel);
/* where the troupe is now: the master's scene aura, or the covenant's */
function auraNow() {
  const e = S.estado && S.estado.escena;
  if (e && AURA_X[e.tipo] && isFinite(Number(e.nivel))) {
    const a = { tipo: e.tipo, nivel: Number(e.nivel), lugar: String(e.lugar || ''), escena: true }, r = e.rival;
    // two realms on the same place: only one prevails at a time (the stronger, or the one the master says: night, a pagan feast…)
    if (r && AURA_X[r.tipo] && isFinite(Number(r.nivel)) && r.tipo !== e.tipo) {
      const rv = { tipo: r.tipo, nivel: Number(r.nivel) }, quien = r.prevalece === 'a' || r.prevalece === 'b' ? r.prevalece : (rv.nivel > a.nivel ? 'b' : 'a');
      a.otra = quien === 'b' ? { tipo: a.tipo, nivel: a.nivel } : rv; a.doble = true;
      if (quien === 'b') { a.tipo = rv.tipo; a.nivel = rv.nivel; }
    }
    return a;
  }
  const s = sagaSede();
  return { tipo: s.tipo, nivel: s.nivel, lugar: '', escena: false };
}
/* Which aura it is, only the master knows (finding out takes a spell) until he reveals it in his screen (master.js): saga/estado → auraVista
   { escena: the signature of the scene aura revealed, alianza: true }. Another scene, or the same one with another aura, is hidden again.
   auraOculta(true): the covenant's own, wherever the troupe is */
const firmaAura = a => [a.tipo, numv(a.nivel), a.lugar || ''].join('|');
function auraRevelada(deAlianza) {
  const v = (S.estado && S.estado.auraVista) || {}, a = auraNow();
  return !deAlianza && a.escena ? v.escena === firmaAura(a) : v.alianza === true;
}
const auraOculta = deAlianza => S.owner !== true && !auraRevelada(deAlianza);
/* the aura in a panel of rolls while it is not known: its field starts empty with «?» (campo) and the texts say «?» (n), though the rolls count the
   real one; what the player writes in the field is known and shows. deAlianza: the covenant's own aura */
function veloAura(deAlianza) {
  const o = { oculta: auraOculta(deAlianza), n: v => (o.oculta ? '?' : v),
    campo: el => {
      const i = el.querySelector('input');
      if (o.oculta && i) { i.value = ''; i.placeholder = '?'; el.addEventListener('input', () => { o.oculta = false; }, true); }   // (before the field's own listener)
      return el;
    } };
  return o;
}
/* the figure of a part of a Lab Total: the aura's, only for who knows it («aura de …»: another covenant's, only the master) */
const cifraParte = (l, v) => ((l === 'aura' && auraOculta(true)) || (/^aura de /.test(l) && S.owner !== true) ? '?' : Math.abs(v));
/* what saga/estado keeps to reveal, or hide again, the aura of now */
const auraVistaCon = on => { const a = auraNow(), v = Object.assign({}, S.estado && S.estado.auraVista); if (a.escena) v.escena = on ? firmaAura(a) : ''; else v.alianza = !!on; return v; };
/* the aura as a character's magic takes it: its realm (Magia Sagrada: Divine) and, with Verdadera Comprensión de los Reinos,
   an aura of another realm lowered by the Lore of that realm (creation/rules.js, magiaFx). a: {tipo, nivel}, the place's by default;
   without a sheet, Hermetic magic */
const LORE_RE = { magica: /magic/, feerica: /feeric|faerie|hada/, divina: /divin|dominio/, infernal: /infern/ };
const LORE_TXT = { magica: 'Conocimiento mágico', feerica: 'Conocimiento feérico', divina: 'Conocimiento divino', infernal: 'Conocimiento infernal' };
function loreLv(c, realm) {
  const x = ((c && c.hab) || []).find(a => { const k = tkey(a.n); return /^con(ocimiento)?-/.test(k) && LORE_RE[realm] && LORE_RE[realm].test(k); });
  return x ? abLvl(x.xp) + manaHab(c, x.n) : 0;
}
/* Magia Ctónica (Infernal) and Magia Feérica (Faerie): the magic is attuned to that realm's auras as well as Magic's */
const ownAura = (m, tipo) => tipo === m.reino || (m.afines || []).includes(tipo);
function magiaAura(pj, c, a) {
  a = a || auraNow();
  const m = pj ? magiaFx(pj) : { reino: 'magica', comprension: false, ctonica: false, afines: [], por: [] };
  const base = numv(a.nivel), own = ownAura(m, a.tipo);
  const lore = m.comprension && !own && c ? Math.min(base, loreLv(c, a.tipo)) : 0;
  const nivel = Math.max(0, base - lore);
  const pow = own ? a.tipo : m.reino;
  return { tipo: a.tipo, base: base, nivel: nivel, lore: lore, reino: m.reino, afin: own && a.tipo !== m.reino ? AFIN_POR[a.tipo] || '' : '', por: m.por, lugar: a.lugar || '', escena: !!a.escena,
    mod: realmMod(a.tipo, nivel, pow), botch: botchDice(a.tipo, nivel, pow) };
}
/* a supernatural Ability's aura for this sheet: Magia Ctónica's own Ability is attuned like the magic */
function habAura(pj, tipo, nivel, r) {
  const m = magiaFx(pj);
  return r === 'infernal' && m.ctonica && ownAura(m, tipo) ? realmMod(tipo, nivel, tipo) : realmMod(tipo, nivel, r);
}
/* Magia Ctónica: a sinful act during the casting adds the lowest of the two Arts once more (shared switch, kept in this browser) */
const impioOn = () => load(KEYP + 'impio') === '1';
function impioBonus(pj, c, t, f) {
  if (!impioOn() || !magiaFx(pj).ctonica || !t || !f) return 0;
  return Math.min(artLvl(c.arts[t]) + manaArt(c, t), artLvl(c.arts[f]) + manaArt(c, f));
}
/* Magical Focus (ArM5, Magical Focus): inside its field, the lowest of the two Arts is added once more, to casting and Lab Totals.
   Which spells fall inside is the table's call, so it is a switch of each character, kept in this browser */
const focoVd = pj => [].concat((pj && pj.virtudes) || []).find(x => x && typeof x === 'object' && [x.n, x.en].some(n => /(^|-)(foco|focus)-magico|magical-focus/.test(tkey(n || ''))));
const focoKey = pj => KEYP + 'foco:' + tkey(pj.nombre || '');
const focoOn = pj => !!focoVd(pj) && load(focoKey(pj)) === '1';
function focoBonus(pj, c, t, f) {
  const a = artOf(t), b = artOf(f);
  return a && b ? Math.min(artLvl(c.arts[a]) + manaArt(c, a), artLvl(c.arts[b]) + manaArt(c, b)) : 0;
}
function focoToggle(pj, onChange) {
  const v = focoVd(pj);
  if (!v) return null;
  return botonMarca('foco', 'Foco mágico', 'Si entra en tu foco' + (v.obj || v.nota ? ' (' + (v.obj || String(v.nota).split(' · ')[0]) + ')' : '') + ': suma otra vez el Arte más bajo',
    { puesto: focoOn(pj), clase: 'foco-in', title: 'Suma otra vez el Arte más bajo (la Técnica o la Forma)', onChange: on => { store(focoKey(pj), on ? '1' : null); onChange(); } });
}
function impioToggle(pj, onChange) {
  if (!magiaFx(pj).ctonica) return null;
  return botonMarca('impio', 'Acto impío', 'Magia Ctónica: suma otra vez el Arte más bajo',
    { puesto: impioOn(), clase: 'impio-in', title: 'Un acto deliberadamente malvado al lanzar suma otra vez el Arte más bajo (la Técnica o la Forma)', onChange: on => { store(KEYP + 'impio', on ? '1' : null); onChange(); } });
}
function castAura(pj, c) { return magiaAura(pj, c).mod; }
function magiaAuraTxt(r) {
  return 'aura ' + auraTxt(r.tipo, r.base) + (r.lore ? ' − ' + r.lore + ' de ' + LORE_TXT[r.tipo] : '')
    + (r.afin ? ', propia por ' + r.afin : r.reino !== 'magica' ? ', para magia ' + AURA_ADJ[r.reino] : '') + ': ' + sgn(r.mod);
}
function castAuraTxt(pj, c) { const r = magiaAura(pj, c); return (r.escena && r.lugar ? r.lugar + ', ' : '') + magiaAuraTxt(r); }
/* ---------- other shapes (Cambiapieles): «Transformarse en …» swaps size, physical Characteristics, natural weapons and
   the animal's Virtues and Flaws for the animal's; the mind, Abilities and the rest of the sheet stay the character's own */
/* the Characteristics as they are now: in another shape, the physical ones are the animal's (with the magical effects in play on top). In human
   shape whatever it is now: pjCar(humano(pj)) */
function pjCar(pj) { const f = formaActiva(pj), car = Object.assign({}, (pj && pj.car) || {}); if (f && f.car) Object.keys(f.car).forEach(k => { if (f.car[k] != null) car[k] = numv(f.car[k]); }); return carEf(pj, car); }
async function setForma(id, fid) {
  const pj = S.pj[id];
  if (!pj) return false;
  let f = fid ? formasOf(pj).find(x => x.id === fid) : null;
  const datos = { formaActiva: f ? f.id : null, formaArma: 0, formaPuesto: null };
  // a shape made from the Bestiary before its Virtues and Flaws were kept in it: made again, complete
  if (f && /^c[pf]-/.test(f.id) && /^Bestiario de Ars/.test(f.fuente || '') && !Array.isArray(f.virtudes)) {
    try { const r = await (await import('./cambiaformas.js')).formaDe(f.n, f.id.slice(0, 2)); if (r.completa) { f = r.forma; datos.formas = pj.formas.map(x => (x && x.id === f.id ? f : x)); } } catch (e) { /* as it was */ }
  }
  const who = String(pj.nombre || '').split(/\s+/)[0];
  const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(Object.assign({}, datos))), f ? who + ' se transforma en ' + f.n.toLowerCase() : who + ' vuelve a su forma humana');
  if (ok) localPut('pj', id, Object.assign({}, S.pj[id] || pj, datos));
  return ok;
}
/* ---------- wounds and fatigue, marked on the sheet during play (ArM5, Combat and Injury): the penalties of all wounds
   add up, the current fatigue level's penalty adds to them, and the sum applies to every roll and total except Soak and
   recovery. The wound ranges are 5 + Size points wide; a form can bring its own fatigue track. Stored on the character
   as heridas {ligera, media, grave, incapacitado, muerto} and fatiga (levels lost). */
const HER = [['ligera', 'Ligera', -1], ['media', 'Media', -3], ['grave', 'Grave', -5], ['incapacitado', 'Incapacitado', null], ['muerto', 'Muerto', null]];
const FAT_N = { '0': 'Sin aliento', '-1': 'Cansado', '-3': 'Fatigado', '-5': 'Aturdido' };
function fatTrack(pj) {
  let pens = [0, -1, -3, -5];
  const fa = formaActiva(pj);
  if (fa && fa.cansancio) {
    // «Descansado, 0/0, −1/−1, −3, −5, inconsciente»: the levels between the first and the last
    const mid = String(fa.cansancio).split(',').map(x => x.trim()).filter(Boolean).slice(1, -1);
    const p2 = [].concat(...mid.map(x => x.split('/').map(y => Number(y.replace(/[−–]/g, '-').trim()))));
    if (p2.length && p2.every(n => isFinite(n))) pens = p2;
  }
  // the rest that takes away each level (ArM5, Fatigue): 2 minutes, 10, 30, an hour; unconscious, two hours
  const DESCANSO = ['2 min', '10 min', '30 min', '1 hora'];
  return [{ n: 'Descansado', p: 0 }].concat(pens.map((p, i) => ({ n: FAT_N[String(p)] || 'Cansancio ' + sgn(p), p: p, t: DESCANSO[Math.min(i, DESCANSO.length - 1)] })))
    .concat([{ n: 'Inconsciente', p: null, t: '2 horas' }]);
}
/* the laboratory routines of the season in course (saga/rutinas.js writes pj.rutEst when the season starts or its activity is saved):
   their fatigue floor and wound-recovery penalty apply to the sheet while the saga is in that season */
const rutinaEst = pj => { const r = pj && pj.rutEst; if (!r || typeof r !== 'object') return null; const c = curSeason(); return Number(r.anio) === c[0] && Number(r.est) === c[1] ? r : null; };
function estadoFisico(pj) {
  const hw = pj && pj.heridas && typeof pj.heridas === 'object' ? pj.heridas : {};
  const n = k => Math.max(0, Math.round(numv(hw[k])));
  const her = ajustaMalus(pj, HER.reduce((t, x) => t + (x[2] ? x[2] * n(x[0]) : 0), 0));
  const tr = fatTrack(pj);
  const rs = rutinaEst(pj), piso = Math.min(tr.length - 1, rs ? Math.max(0, Math.round(numv(rs.fat))) : 0);
  const fl = Math.min(tr.length - 1, Math.max(piso, Math.max(0, Math.round(numv(pj && pj.fatiga)))));
  const fat = ajustaMalus(pj, tr[fl].p || 0);
  // the Bruises of non-lethal combat (Lords of Men, pp. 131-132), with that rule on: they take away as the wounds do; the worst leave them unconscious
  const cs = reglaOf('lom-contusiones') && pj && Array.isArray(pj.contusiones) ? pj.contusiones.map(x => x && x.n) : [];
  const con = cs.length ? ajustaMalus(pj, cs.reduce((t, k) => t + ({ ligera: -1, media: -3, grave: -5 }[k] || 0), 0)) : 0;
  const fuera = n('muerto') ? 'Muerto' : n('incapacitado') ? 'Incapacitado: no puede actuar' : tr[fl].p === null || cs.includes('incapacitado') || cs.includes('muerto') ? 'Inconsciente' : '';
  // dead: its totals no longer count, and the sheets show them as «—»
  return { her: her, fat: fat, con: con, contusiones: cs.length, total: her + fat + con, fl: fl, piso: piso, tr: tr, n: n, fuera: fuera, muerto: n('muerto') > 0 };
}
const malusOf = pj => estadoFisico(pj).total;
/* why the character cannot cast a spontaneous spell because of the wounds ('' when they can). ArM5, «Actuar cuando se está herido»: with a wound
   penalty of −1 or worse, no spells that involve losing Fatigue (the ones without fatigue still go); Incapacitated, nothing at all */
function heridaEspontanea(pj, fat) {
  const e = estadoFisico(pj);
  if (e.n('incapacitado')) return 'Incapacitado: no puede realizar actividad alguna.';
  return fat && e.her < 0 ? 'Herido (' + sgn(e.her) + '): no puede lanzar hechizos que impliquen la pérdida de Fatiga.' : '';
}
function estadoTxt(pj) {
  const e = estadoFisico(pj);
  const w = HER.filter(x => e.n(x[0])).map(x => e.n(x[0]) + ' ' + x[1].toLowerCase());
  const parts = [];
  if (w.length) parts.push('heridas: ' + w.join(', ') + (e.her ? ' (' + sgn(e.her) + ')' : ''));
  if (e.fl) parts.push('fatiga: ' + e.tr[e.fl].n.toLowerCase() + (e.fat ? ' (' + sgn(e.fat) + ')' : ''));
  if (e.contusiones) parts.push('contusiones: ' + e.contusiones + (e.con ? ' (' + sgn(e.con) + ')' : ''));
  if (!parts.length) return '';
  return (e.fuera ? e.fuera + '. ' : e.total ? 'Malus ' + sgn(e.total) + ' — ' : '') + parts.join('; ');
}
// marks are saved half a second after the last change, as one write per character
const HURT = {};
function saveHurt(id, patch) {
  const pj = S.pj[id];
  if (!pj || !canWrite()) return;
  localPut('pj', id, Object.assign({}, pj, patch));
  const q = HURT[id] = HURT[id] || { patch: {}, t: null };
  Object.assign(q.patch, patch);
  clearTimeout(q.t);
  q.t = setTimeout(() => { const send = q.patch; q.patch = {}; dbWrite(() => S.db.doc('personajes/' + id).update(stamp(send)), null); }, 500);
}
function formaButtons(id, pj) {
  if (!canWrite()) return [];
  const act = formaActiva(pj);
  return formasOf(pj).filter(f => !act || act.id === f.id).map(f => h('button', { type: 'button', class: 'btn ghost forma-btn', 'data-forma': f.id,
    onclick: async e => { const b = e.currentTarget; b.disabled = true; if (!(await setForma(id, act ? null : f.id))) b.disabled = false; } }, act ? 'Volver a forma humana' : 'Transformarse en ' + f.n.toLowerCase()));
}
// g: the character's gender, for the names («Compasiva»); depth(x): how deep it goes under the one that grants it
function vdCards(list, clase, g, depth) {
  const L = (Array.isArray(list) ? list : []).filter(x => x && String(x.n || '').trim());
  return h('ul', { class: 'm-vd' }, L.map(x => h('li', depth && depth(x) ? { class: 'sub', style: '--depth:' + Math.min(depth(x), 3) } : null, [
    h('div', { class: 'm-vd-h' }, [clase ? imgVd(x, typeof clase === 'function' ? clase(x) : clase) : null, clase ? h('button', { type: 'button', class: 'info-btn', onclick: () => vdInfo(x, typeof clase === 'function' ? clase(x) : clase, g) }, h('b', { text: vdLabel(x, g) })) : h('b', { text: vdLabel(x, g) }), h('span', { class: 'xt', text: [x.cat, x.valor].filter(Boolean).join(' · ') })]),
    x.nota ? h('div', { class: 'm-vd-n', text: x.nota }) : null])));
}
/* one column of a character's virtues or flaws (col: 'virtud' or 'defecto') as cards, each with what it grants under it */
function vdTreeCards(pj, col) {
  const T = vdNest(pj)[col], m = new Map(T.map(t => [t.x, t]));
  return vdCards(T.map(t => t.x), x => m.get(x).clase, pj.genero, x => m.get(x).depth);
}
/* a formulaic spell's casting total: Technique + Form (with Puissant Arts) + Stamina (of the shape the character is in) + aura modifier + mastery;
   with the homebrew rule «lanzamiento-atributos», the Technique's own Characteristic instead of Stamina */
/* the casting total part by part, [label, value]: the two Arts first. spellTotal is their sum, so what a tooltip lists always matches the figure */
function spellParts(pj, c, s, aura, cer, foco) {
  const t = artOf(s.tec), f = artOf(s.forma);
  if (!t || !f) return null;
  const ac = isRitual(s) || (cer && canCeremony(c)) ? academic(c).sum : 0;
  let tv = artLvl(c.arts[t]) + manaArt(c, t), fv = artLvl(c.arts[f]) + manaArt(c, f), tn = t, fn = f;
  const rq = reqDe(s, spellCat(s));   // with requirements, the lowest Art of each kind counts (ArM5, Hermetic Spells)
  if (rq.length) { const r = conRequisitos(t, f, rq, a => artLvl(c.arts[a]) + manaArt(c, a)); tv = r.tec; fv = r.forma; tn = r.usadaT; fn = r.usadaF; }
  const art = (n, v, orig) => [n + (n === orig ? '' : ' (requisito)') + (manaArt(c, n) ? ' (con su Maña)' : ''), v];
  const car = castCar(t);
  return [art(tn, tv, t), art(fn, fv, f), [car, numv(pjCar(pj)[car])], ['Aura', aura], ['Maestría', domLvl(c, s)],
    [(isRitual(s) ? 'Ritual' : 'Ceremonial') + ': Artes Liberales + Filosofía', ac], ['Heridas y fatiga', malusOf(pj)], ['Acto impío', impioBonus(pj, c, t, f)], ['Foco mágico', foco ? Math.min(tv, fv) : 0]];
}
function spellTotal(pj, c, s, aura, cer, foco) {
  const p = spellParts(pj, c, s, aura, cer, foco);
  return p ? p.reduce((n, x) => n + x[1], 0) : null;
}
/* Ceremonial casting and Ritual spells (ArM5, Hermetic Magic): + Artes Liberales + Filosofía, fifteen minutes per magnitude.
   Ceremony needs some experience in at least one of the two; a Ritual always adds them. */
// ritual if the sheet says so, or the catalogue entry it is linked to does (as its description popup shows)
function isRitual(s) { return !!s && (s.ritual === true || /\britual\b/i.test(String(s.nota || '')) || !!(spellCat(s) || {}).rit); }
/* age in the current year from the birth year; '' when it is not a plain year («c. 1190») */
function edadTxt(ca, nac) { const n = parseInt(nac, 10); return n ? (ca - n) + ' años' : ''; }
function academic(c) {
  const one = n => { const x = (c.hab || []).find(a => tkey(a.n) === tkey(n)); return { lv: x ? nivelHab(x.n, x.xp, c.hab) + manaHab(c, n) : 0, xp: x ? x.xp : 0 }; };
  const al = one('Artes Liberales'), fi = one('Filosofía');
  return { al: al.lv, fi: fi.lv, sum: al.lv + fi.lv, xp: al.xp + fi.xp };
}
const canCeremony = c => academic(c).xp > 0;
const magnitude = s => Math.max(1, Math.ceil(toNum(s.nivel) / 5) || 1);
function ceremonyTime(s) { const m = 15 * magnitude(s); return m < 60 ? m + ' min' : (m % 60 ? (m / 60).toFixed(2).replace(/\.?0+$/, '').replace('.', ',') + ' h' : m / 60 + ' h'); }
function ceremonialOn() { return load(KEYP + 'ceremonial') === '1'; }
/* checkbox shared by the character's Hechizos tab and the master screen */
function refocusCer() { route(true); const b = page.querySelector('.cer-in'); if (b) b.focus({ preventScroll: true }); }
function ceremonyToggle(c, onChange) {
  const a = academic(c), ok = a.xp > 0;
  return botonMarca('ceremonial', 'Lanzamiento ceremonial', ok ? sgn(a.sum) + ' (Artes Liberales ' + a.al + ', Filosofía ' + a.fi + ') · 15 min por magnitud' : 'Sin Artes Liberales ni Filosofía: no puede',
    { puesto: ok && ceremonialOn(), apagado: !ok, clase: 'cer-in', onChange: on => { store(KEYP + 'ceremonial', on ? '1' : null); onChange(); } });
}
function numv(v) { const n = typeof v === 'number' ? v : toNum(v); return isFinite(n) ? n : 0; }
function clone(o) { return JSON.parse(JSON.stringify(o)); }
/* «Alianzas», pág. 58 (Estilos de Juego y Habitantes de la Alianza): a grog «de reserva» (pj.reserva) is the covenant's, for any player */
const TXT_RESERVA = 'Aunque la Quinta Edición de Ars Magica describe los Personajes de Reserva como un estilo de juego distinto, si utilizas a los habitantes de la alianza como Personajes Alternativos, acabarán mezclándose los dos estilos. Un grog diseñado por un jugador como un personaje adicional puede acabar siendo un personaje de reserva para otros jugadores si su dueño está jugando con su magus o compañero. Alternativamente, un grog diseñado como personaje de reserva puede terminar siendo jugado con más frecuencia por un jugador en particular, y acabar adoptándolo finalmente como suyo. En sagas muy largas, lo más seguro es que los personajes pasen de un estilo a otro varias veces.';
const esReserva = pj => !!pj && pj.tipo === 'Grog' && !!pj.reserva;
/* a grog the covenant generated, hidden until a player chooses it to play (grogselegir.js): only the master has its sheet, and it is left out of what is done with the characters in play */
// (a grog is an occasional character: it has its own section, #grogs, apart from «Personajes» and the PNJ)
const esGrog = pj => !!pj && pj.tipo === 'Grog' && !pj.pnj;
const seccionPj = pj => (pj && pj.pnj ? ['PNJ', '#pnj'] : esGrog(pj) ? ['Grogs', '#grogs'] : ['Personajes', '#personajes']);
const porElegir = pj => !!pj && pj.porElegir === true && pj.publicado === false;
/* does this account run the character? (a master: all of them; a player: the ones they made or the master gave them, the reserve grogs and the published
   animals loyal to any of those: lib.php, domadaPor). S.mios comes from the server (api «mios»); until it comes, yes: the server decides what is written */
const esMio = id => S.owner === true || !S.mios || S.mios.has(id) || esReserva(S.pj[id]) || criaMia(id);
function criaMia(id) {
  const c = S.pj[id];
  if (!c || c.tipo !== 'Criatura' || c.publicado === false) return false;
  const y = domaDeCria(id);
  return !!y && (S.mios.has(y.por) || esReserva(S.pj[y.por]));
}
/* the base sheet is closed once the character is finished (published): what changes comes from the seasons. Only a master reopens it (cerrada: false). A PNJ and a creature are the master's */
const fichaCerrada = pj => !!pj && pj.publicado !== false && pj.cerrada !== false && !pj.pnj && pj.tipo !== 'Criatura';
function canWrite() { return !!S.db && S.canWrite !== false; }
/* permissions by section (saga/estado.permisos, set in «Opciones»): 'todo' | 'suyo' (only what is theirs) | 'no' (only the master).
   What is missing: what the web has always allowed. A master can always; the server decides in any case */
const PERMISOS_SERIE = { biblioteca: 'todo', armeria: 'todo', vis: 'todo', tesoreria: 'todo', cronica: 'todo', laboratorios: 'todo', virtudes: 'suyo', fuentes: 'todo', ficha: 'no', alianzas: 'no' };
function nivelPermiso(sec) { const v = ((S.estado && S.estado.permisos) || {})[sec]; return v === 'todo' || v === 'suyo' || v === 'no' ? v : PERMISOS_SERIE[sec] || 'no'; }
// linked to one of this account's characters, as the server looks at it (lib.php, deLosSuyos): pj, mago, personaje, dueno, or the season
// it came out of (auto, est, the ids); in the armoury, also who carries it (donde, by name)
function esDeMiPj(d, sec) {
  const mio = id => typeof id === 'string' && !!S.pj[id] && esMio(id);
  if ([d.pj, d.mago, d.personaje, d.dueno, d.avance && d.avance.pj, d.dueno ? null : d.previo].some(mio)) return true;
  const est = '(.+)---?\\d+-[1-4]';
  if ([['(?:estudio|extrae|obj|ca|libro|montalab)-' + est, d.auto], [est, d.est], ['(?:esc|obj|ca|av|cop)-' + est + '(?:-\\d+)?', d._id]]
    .some(([re, v]) => typeof v === 'string' && mio((new RegExp('^' + re + '$').exec(v) || [])[1]))) return true;
  return sec === 'armeria' && !!d.donde && Object.keys(S.pj).some(id => S.pj[id].nombre === d.donde && esMio(id));
}
// written by this account: the server says which (S.suyo, routes: core.js)
const COL_DE = { biblioteca: [['libros', 'li'], ['textos', 'tx']], armeria: [['armeria', 'arm']], vis: [['vis', 'vis']], tesoreria: [['tesoreria', 'tes']], cronica: [['cronica', 'cro']], laboratorios: [['laboratorios', 'lab']], virtudes: [['virtudes', 'vd']] };
const esMiDoc = (sec, doc) => !!S.suyo && (COL_DE[sec] || []).some(([col, k]) => { const id = doc._id || Object.keys(S[k] || {}).find(i => S[k][i] === doc); return !!id && S.suyo.has(col + '/' + id); });
/* puede(section, doc?): without doc, adding; with doc, changing or deleting that one. «suyo»: made by this account (or the last to
   save it) or of one of its characters. «no»: only their own laboratory and things */
function puede(sec, doc) {
  if (!canWrite()) return false;
  if (S.owner === true) return true;
  const n = nivelPermiso(sec);
  if (n === 'todo') return true;
  if (!doc) return n === 'suyo';
  if (n === 'suyo' && ((!!S.uid && (doc.autor === S.uid || doc.por === S.uid)) || esMiDoc(sec, doc))) return true;
  return (n === 'suyo' || sec === 'laboratorios' || sec === 'armeria') && sec !== 'alianzas' && esDeMiPj(doc, sec);
}
// the same words the server answers with
const SIN_PERMISO = 'El máster no deja cambiar esta sección.';
function slugify(s) { return tkey(s).slice(0, 40); }
function newId(prefix) { return (slugify(prefix) || 'pj') + '-' + Math.random().toString(36).slice(2, 7); }
// a malformed % sequence in the address (#100%) must not stop the page: keep the hash as it is
function currentRaw() { const r = location.hash.replace(/^#/, ''); try { return decodeURIComponent(r); } catch (e) { return r; } }

/* ---------- experience (ArM5): an Art at level L costs L(L+1)/2 px; an Ability or Warping 5·L(L+1)/2 */
const artCost = l => l * (l + 1) / 2;
const abCost = l => 5 * l * (l + 1) / 2;
function artLvl(xp) { let l = 0; while (artCost(l + 1) <= xp + 1e-9) l++; return l; }
function abLvl(xp) { let l = 0; while (abCost(l + 1) <= xp + 1e-9) l++; return l; }
/* the accelerated Abilities advance as an Art (El Tribunal de Iberia, p. 309; HoH: Societates, p. 145), and so do the runes (HMRE, p. 139) and the easy Arts of the hedge and rival
   traditions (magiapropiatrad.js, ARTES_TRAD).
   The Abjuración of the holy Methods (RoP: Divine) has the name of the distaurnanja's one, but it is a normal Ability: L, the character's Abilities, tells them apart */
const RE_ACEL = /^(sihr|tillasm|tempestiario|ataduras-de-proteccion|abjuracion|desterrar|destierro|(alquimia|astrologia|fisica|narracion|viajes?)-salomonic[ao]s?|runa-.+|elementalista-(invocacion|controlar|adivinacion|refinacion)|gruagach-(bendicion|maldicion|transformacion|vision)|fortunam|magicam|salutem|alala|ma-at|papaios|api|kardia|nux|soma|zoi|cetro|rito-.+|ars-goetia-.+)$/;
/* the same Art under the names people give it on the sheet («Vocal: Alala», «Forma gruagach: Visión», «Invocar (goético)», «Magia del olíbano»…): the tkey the web uses for it */
const TRAD_ALIAS = { dar: 'gruagach-dar', tomar: 'gruagach-tomar', 'magia-olibano': 'magia-olibanum', 'llamar-tormenta': 'invocar-tormentas', 'cabalgar-tormenta': 'cabalgar-tormentas', 'luchar-tormenta': 'luchar-con-tormentas', 'nigromancia-cananea': 'necromancia-cananea', curacion: 'sanar', 'curacion-animal': 'sanar-animal' };
const ELEM_ALIAS = { invocar: 'invocacion', control: 'controlar', adivinar: 'adivinacion', refinar: 'refinacion' }, GOE_ALIAS = { invocacion: 'invocar', ablar: 'ablacion', atar: 'atadura', dominar: 'mando', mandar: 'mando' };
function claveTrad(n) {
  let k = tkey(n), m;
  if ((m = /^(?:forma|tecnica|arte)-gruagach-(.+)$/.exec(k))) return 'gruagach-' + m[1];
  if ((m = /^(?:forma|tecnica|vocal|consonante)-(succurro|tueor|vulnero|fortunam|magicam|salutem|alala|ma-at|papaios|api|kardia|nux|soma|zoi|cetro)$/.exec(k))) return m[1];
  if ((m = /^(invocar|invocacion|control|controlar|adivinar|adivinacion|refinar|refinacion)-(?:teurgic|filosofic|medic|elemental)[a-z]*$/.exec(k))) return 'elementalista-' + (ELEM_ALIAS[m[1]] || m[1]);
  if ((m = /^(invocar|invocacion|ablar|ablacion|atar|atadura|dominar|mandar|mando)-goetic[oa]$/.exec(k))) return 'ars-goetia-' + (GOE_ALIAS[m[1]] || m[1]);
  if (/^magia-de-?l?-|^(llamar|cabalgar|luchar)-/.test(k)) k = k.replace(/-(del|de|en|con)(?=-)/g, '').replace(/-(la|el)(?=-)/g, '').replace(/-tormentas$/, '-tormenta');
  return TRAD_ALIAS[k] || k;
}
function acelerada(n, L) {
  const k = claveTrad(n);
  return RE_ACEL.test(k) && !(k === 'abjuracion' && (L || []).some(x => x && /^(invocacion|pureza)$/.test(tkey(x.n))));
}
const costeHab = (n, l, L) => (acelerada(n, L) ? artCost : abCost)(l);
const nivelHab = (n, xp, L) => (acelerada(n, L) ? artLvl : abLvl)(xp);
/* the xp a spell's Mastery Ability has (what its sheet level is worth + the seasons') and its level */
/* the starting px of a spell's Mastery: those of its level (maestria), plus the ones left over towards the next (maestriaMas) */
const maeIni = s => abCost(Math.max(0, Math.round(numv(s.maestria)))) + Math.max(0, numv(s.maestriaMas));
function domXp(c, s) { const k = tkey(s.n || ''); return c && c.dom && k in c.dom ? c.dom[k] : maeIni(s); }
function domLvl(c, s) { return abLvl(domXp(c, s)); }
// (the seasons of each character, by id: made again only when the saga's seasons change, as S.av is then a new object)
let IDX_AV = null, IDX_PJ = null;
function entriesOf(id) {
  if (IDX_AV !== S.av) {
    IDX_AV = S.av; IDX_PJ = new Map();
    Object.keys(S.av || {}).forEach(k => { const e = S.av[k]; if (!e) return; const L = IDX_PJ.get(e.pj); if (L) L.push(k); else IDX_PJ.set(e.pj, [k]); });
  }
  return (IDX_PJ.get(id) || []).map(k => Object.assign({ _id: k }, S.av[k])).sort((x, y) => skey(x.anio, x.est) - skey(y.anio, y.est));
}
/* the books a season uses: the one it studies, or those it copies (copialibro.js) */
const librosUsados = e => (!e ? [] : /^Estudio: (summa|tractatus)$/.test(e.tipo || '') ? (e.libro ? [e.libro] : []) : e.tipo === 'Copiar un libro' && e.cop ? (e.cop.libros || []).map(l => l.id) : []);
/* who else studies or copies this very book (a summa, a tractatus, realia) in that season: a copy serves one reader at a time. The names of the characters */
function lectoresDe(libro, anio, est, pjId) {
  return !libro ? [] : Object.values(S.av || {}).filter(e => e && e.pj !== pjId && Number(e.anio) === Number(anio) && Number(e.est) === Number(est) && librosUsados(e).includes(libro) && S.pj[e.pj])
    .map(e => S.pj[e.pj].nombre || 'otro personaje');
}
/* the same for a lab text, which is taken by whoever learns from it, deciphers it, translates it or enchants an item with it (not while he only prepares the item). textosEst: the ids a season's work uses */
const textosEst = e => { const l = e && e.lab, o = e && e.obj; return o && o.texto && !o.prep ? [o.texto] : l && /^(aprender|descifrar|traducir)$/.test(l.tipo || '') ? (Array.isArray(l.textos) ? l.textos.map(x => (x && x.id) || x) : l.texto ? [l.texto] : []) : []; };
function lectoresTexto(id, anio, est, pjId) {
  return !id ? [] : Object.values(S.av || {}).filter(e => e && e.pj !== pjId && Number(e.anio) === Number(anio) && Number(e.est) === Number(est) && S.pj[e.pj] && textosEst(e).includes(id))
    .map(e => S.pj[e.pj].nombre || 'otro personaje');
}
/* (the lore of a House goes by the House's name, «Merinita», «Criamon»: an Organization Lore) */
const LORE_CASAS = new Set(CASAS.map(tkey));
function guessCat(name) { return CAT_OF[tkey(name)] || catLengua(name) || (LORE_CASAS.has(tkey(name)) ? 'Conocimientos de Organización' : catOficio(name) || 'Otras'); }
/* the section of an Ability of a sheet: the one written on it, but a trade that was put in Profesiones or Otras goes to its own */
const catHab = (name, cat) => ((!cat || cat === 'Otras' || cat === 'Profesiones') && (!CAT_OF[tkey(name)] || claveOficio(name)) && catOficio(name)) || cat || guessCat(name);
/* starting xp + every season's allocation → totals per Art, Ability and Warping */
/* Affinity (ArM5): creation xp in that Ability or Art rises by half, rounded up; season entries store it already applied */
const afXp = (b, on) => { const m = on === true ? 1.5 : Number(on) || 1; return m > 1 ? Math.ceil(b * m) : b; };
/* Lingüista (HoH:TL p. 25): every study total and the creation xp of any language, living or dead, rise by a quarter; on top of an Affinity
   if it has one. fx.cat: the category each Ability has on the sheet (vdEffects); without it, the one its name says */
const esLengua = (fx, n, cat) => /^(Idiomas vivos|Lenguas muertas)$/.test(cat || (fx.cat && fx.cat[tkey(n)]) || guessCat(n)) || !!catLengua(n);
/* what a Virtue gives an Ability (fx.af.hab, fx.mana.hab: keys by name); a trade counts however each of the two is written */
const deVirtud = (ks, n) => { const k = tkey(n), of = claveOficio(n); return ks.includes(k) ? k : (of && ks.find(x => claveOficio(x) === of)) || ''; };
const afHab = (fx, n) => !!deVirtud([...fx.af.hab], n);
/* what the px of an Art or an Ability are multiplied by, and why: 1 if nothing does */
function multPx(fx, n, cat) {
  const a = artOf(n);
  if (a) return fx.af.art.has(a) ? 1.5 : 1;
  return (afHab(fx, n) ? 1.5 : 1) * (fx.len && !domName(n) && esLengua(fx, n, cat) ? 1.25 : 1);
}
const multTxt = m => (m === 1.5 ? 'Afinidad' : m === 1.25 ? 'Lingüista' : m > 1 ? 'Afinidad y Lingüista' : '');
const multNum = m => '×' + String(m).replace('.', ',');
/* Spell Mastery (ArM5, «Spell Mastery»): each spell has its own Ability, costed like any Ability. A season's row «Maestría: Palpabunt»
   puts its px there (not in the Abilities); the level the spell had on the sheet counts as the px it is worth. */
const DOM_ROW = /^\s*maestr[ií]a\s*(?:de\b|:)\s*(.+?)\s*$/i;
const domName = r => { const m = DOM_ROW.exec(String(r || '')); return m ? m[1] : ''; };
/* A season's experience counts on the sheet only once the season has passed (the master moves the saga on): what is written for the
   current season or a later one is planned, not earned. Exceptions: the experience packages (paquete), and the rows written during play (auto: Informidad,
   corr: the correspondence, ahora: Reputation, Twilight…) in the current season. todo = true counts everything; todo = a season key (skey) counts the
   seasons before it (the season editor plans on top of the earlier ones, passed or not). */
const pasadaSt = e => skey(Number(e.anio), Number(e.est)) < skey(...curSeason());
/* does an entry still hold something that waits for its season to pass? (its px, or the rows not written in play, or spells) */
const esperaSt = e => {
  if (e.paquete || pasadaSt(e)) return false;
  if (skey(Number(e.anio), Number(e.est)) > skey(...curSeason())) return true;
  return !!(e.dif && e.dif.length) || (e.tipo !== 'Informidad' && (e.reparto || []).some(r => !(r.auto || r.corr || r.ahora)));
};
function calc(pj, entries, skip, todo) {
  const fx = vdEffects(pj);
  const dom = {};
  (pj.hechizos || []).forEach(x => { if (x && x.n) dom[tkey(x.n)] = maeIni(x); });
  const arts = {};
  ARTS.forEach(a => { arts[a] = afXp(numv(pj.artes && pj.artes[a]), fx.af.art.has(a)); });
  const hab = new Map();
  (pj.hab || []).forEach(x => {
    if (!x || !x.n) return;
    const k = tkey(x.n), on = afHab(fx, x.n), m = multPx(fx, x.n, x.cat), b = afXp(numv(x.base), m);
    hab.set(k, { n: String(x.n).trim(), esp: x.esp || '', cat: catHab(x.n, x.cat), base: b, paid: numv(x.base), xp: b, af: on, mult: m });
  });
  let inf = numv(pj.informidad), total = 0;
  entries.forEach(e => {
    if (skip && e._id === skip) return;
    const kE = skey(Number(e.anio), Number(e.est)), kC = skey(...curSeason());
    if (typeof todo === 'number' && kE >= todo) return;
    if (!todo && kE > kC) return;
    const juego = !todo && !e.paquete && kE === kC;   // (the current season: only the rows written during play; a package is the grog's own, and counts)
    const deJuego = e.tipo === 'Informidad';
    (e.reparto || []).forEach(r => {
      const px = numv(r.px);
      if (!r.r || !px) return;
      if (juego && !deJuego && !(r.auto || r.corr || r.ahora)) return;
      const dn = domName(r.r);
      if (dn) { total += px; dom[tkey(dn)] = (dom[tkey(dn)] || 0) + px; return; }
      const art = artOf(r.r), of = art ? '' : claveOficio(r.r);
      let k = tkey(r.r);
      if (!art && k === 'informidad') { inf += px; return; }   // Informidad points are not experience
      total += px;
      if (art) { arts[art] += px; return; }
      // («Profesión: Escriba» in a season and «Escriba» on the sheet are the same Ability)
      if (of && !hab.has(k)) { const ya = [...hab.keys()].find(x => hab.get(x).cat !== 'Reputaciones' && claveOficio(hab.get(x).n) === of); if (ya) k = ya; }
      if (!hab.has(k)) hab.set(k, { n: String(r.r).trim(), esp: '', cat: catHab(r.r, r.cat), base: 0, paid: 0, xp: 0, implicit: true, af: afHab(fx, r.r), mult: multPx(fx, r.r, r.cat) });
      hab.get(k).xp += px;
    });
  });
  // the px added or taken by hand in the sheet's editor, on top of the starting ones and the seasons' (hab[].aj, artesAj, hechizos[].maestriaAj, informidadAj); never under 0
  (pj.hab || []).forEach(x => { const aj = x && x.n ? numv(x.aj) : 0, r = aj ? hab.get(tkey(x.n)) : null; if (r) { r.aj = aj; r.xp = Math.max(0, r.xp + aj); } });
  ARTS.forEach(a => { const aj = numv(pj.artesAj && pj.artesAj[a]); if (aj) arts[a] = Math.max(0, arts[a] + aj); });
  (pj.hechizos || []).forEach(x => { const aj = x && x.n ? numv(x.maestriaAj) : 0; if (aj) dom[tkey(x.n)] = Math.max(0, dom[tkey(x.n)] + aj); });
  if (numv(pj.informidadAj)) inf = Math.max(0, inf + numv(pj.informidadAj));
  return { arts, hab: [...hab.values()], inf, total, fx, dom };
}
/* Puissant (Maña): +2 to an Ability, +3 to an Art, whenever it is used */
const manaHab = (c, n) => (c.fx && c.fx.mana.hab[deVirtud(Object.keys(c.fx.mana.hab), n)]) || 0;
const manaArt = (c, a) => (c.fx && c.fx.mana.art[a]) || 0;
const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
/* an Ability's score with its Puissant bonus (0 when the character lacks it) */
/* the sheets abbreviate some names (ABIL_STD: «Sab. Enigmática», «Con. mágico»): the same Ability under its long name */
const HAB_ALIAS = { 'sabiduria-enigmatica': 'sab-enigmatica', 'sab-enigmatica': 'sabiduria-enigmatica', 'conocimiento-magico': 'con-magico', 'con-magico': 'conocimiento-magico' };
/* the names the books of «Reinos de Poder», «Casas de Hermes»… give an Ability, and the standard one the sheet and the rules know it by (ABIL_STD):
   a character made from a book's sheet (Bestiary: «Completar la ficha») gets the standard one, so what looks it up by name finds it */
const HAB_CANON = { 'conocimiento-del-poder-infernal': 'Con. infernal', 'conocimiento-infernal': 'Con. infernal', 'conocimiento-magico': 'Con. mágico', 'conocimiento-divino': 'Con. divino', 'conocimiento-del-dominio': 'Con. divino',
  'conocimiento-del-poder-divino': 'Con. divino', 'conocimiento-feerico': 'Con. feérico', 'conocimiento-del-poder-feerico': 'Con. feérico', 'derecho-civil-y-canonico': 'Ley civil y canónica', 'philosophiae': 'Filosofía',
  'conocimiento-de-la-iglesia': 'Iglesia', 'conocimiento-de-la-orden-de-hermes': 'Orden de Hermes', 'clarividencia': 'Segunda vista', 'sabiduria-enigmatica': 'Sab. Enigmática', 'parma-magica': 'Parma Mágica',
  'conocimiento-de-la-casa-merinita': 'Merinita', 'conocimiento-de-organizacion-merinita': 'Merinita', 'con-merinita': 'Merinita',
  // (the weapon Abilities, that the combat figures look up by name)
  'arma-arrojadiza': 'Arrojadiza', 'armas-arrojadizas': 'Arrojadiza', 'thrown-weapon': 'Arrojadiza', 'arcos': 'Arco', 'bows': 'Arco', 'brawl': 'Pelea', 'single-weapon': 'Un arma', 'great-weapon': 'Arma grande' };
// (the book's «Artes Liberales (corrupta)»: the Flaw «Habilidades corruptas» says it, the name stays the Ability's)
const habCanon = n => { const t = String(n || '').replace(/\s*\((?:corrupta|corrupto)\)\s*$/i, '').trim(); return HAB_CANON[tkey(t)] || t; };
// (a trade counts however it is written; with it twice on the sheet, the higher one, not the sum)
function habLevel(c, name) {
  const of = claveOficio(name);
  if (of) {
    const L = c.hab.filter(x => tkey(x.n) === tkey(name) || (x.cat !== 'Reputaciones' && claveOficio(x.n) === of));
    return Math.max(0, ...L.map(x => abLvl(x.xp))) + Math.max(manaHab(c, name), ...L.map(x => manaHab(c, x.n)));
  }
  const k = tkey(name), kc = tkey(habCanon(name)), hb = c.hab.find(x => tkey(x.n) === k) || c.hab.find(x => HAB_ALIAS[k] && tkey(x.n) === HAB_ALIAS[k]) || c.hab.find(x => tkey(habCanon(x.n)) === kc) || c.hab.find(x => x.cat !== 'Reputaciones' && claveTrad(x.n) === claveTrad(name));
  return (hb ? nivelHab(hb.n, hb.xp, c.hab) : 0) + manaHab(c, name);
}
/* Lab Total (ArM5 p. 102): Technique + Form (with their Puissant Art) + Intelligence + Magic Theory + the covenant's aura.
   hz: the spell invented, for the Heartbeast of Sensory Magic. From another magus' lab text, Adept Laboratory Student adds 6 and Weak Scholar takes 6; inventing without a text,
   Creative Block takes 3 (ArM5 p. 73, 52 and 61). mod: what the player adds (lab, familiar, specialty…); sim: the similar spell the magus knows.
   Returns { total, parts: [[label, value]] } */
const LAB_VD = { aplicado: ['adept-laboratory-student', 'estudiante-aplicado'], malEst: ['weak-scholar', 'mal-estudiante'], bloqueo: ['creative-block', 'bloqueo-creativo'], sensorial: ['sensory-magic', 'magia-sensorial'] };
const SENSORIALES = ['sabor', 'textura', 'olor', 'sonido', 'espectaculo'];   // (los Objetivos de la Magia Sensorial: rdomisterio.js)
const hasVd = (pj, keys) => (pj.virtudes || []).concat(pj.defectos || []).some(x => x && (keys.includes(tkey(x.en)) || keys.includes(tkey(x.n))));
/* the magus' laboratory (laboratorios/{id} with «dueno» = his id; saga/laboratory.js keeps its calculation in «calc») */
function labDe(pjId) {
  if (!pjId) return null;
  const L = Object.keys(S.lab || {}).filter(k => S.lab[k] && S.lab[k].dueno === pjId).map(k => Object.assign({ _id: k }, S.lab[k]));
  return L.sort((a, b) => numv(b.actualizado) - numv(a.actualizado))[0] || null;
}
/* what the laboratory adds to a Lab Total (Covenants p. 149–152): its General Quality, always; the Specialization of the Technique
   and of the Form; and those of the activities done (act: ['Hechizos', 'Textos']…). [[label, value]] */
function labBonos(lab, tec, forma, act) {
  const c = lab && lab.calc;
  if (!c) return [];
  const out = [], esp = c.esp || {};
  const q = numv(c.car && c.car['Calidad General']);
  if (q) out.push(['Calidad General del laboratorio', q]);
  [...new Set([artOf(tec), artOf(forma)])].forEach(a => { if (a && numv(esp[a])) out.push(['laboratorio en ' + a, numv(esp[a])]); });
  (act || []).forEach(x => { if (numv(esp[x])) out.push(['laboratorio en ' + x, numv(esp[x])]); });
  return out;
}
/* the laboratory a character works in: the one chosen for the season (c.labEn, invitado.js); else its own or, without one, the best vacant one of a
   covenant it visits with access to the laboratories (visitas.js) */
const labUsado = (c, pjId) => (!pjId ? null : c.labEn ? (c.labEn.al ? labElegido(c.labEn) : labConSitio(labDe(pjId))) : labConSitio(labDe(pjId)) || labPrestado(pjId));
/* and the aura there: { al: the covenant's document, '' for the saga's own, n: its name, v: what it gives to Hermetic magic, tipo, nivel: its realm and level } */
function auraLab(c, pjId) { const l = labUsado(c, pjId); const s = l && l.al ? sedeDe(l.al) : sagaSede(); return { al: (l && l.al) || '', n: l && l.al ? l.visita : '', v: s.v, tipo: s.tipo, nivel: s.nivel }; }
function labTotal(pj, c, tec, forma, o) {
  o = o || {};
  const parts = [];
  const add = (l, v) => { if (v) parts.push([l, v]); };
  [artOf(tec), artOf(forma)].forEach(a => { if (a) add(a, artLvl(c.arts[a]) + manaArt(c, a)); });
  add('Inteligencia', numv(pjCar(pj).Inteligencia));
  add('Teoría Mágica', habLevel(c, 'Teoría Mágica'));
  // (away from home, the aura is the one of that covenant)
  const lab = labUsado(c, o.pjId);
  if (lab && lab.al) add('aura de ' + lab.visita, auraDe(lab.al)); else add('aura', sagaAura());
  if (lab) { labBonos(lab, tec, forma, o.act).forEach(([l, v]) => add(l + (lab.visita ? ' (de ' + lab.visita + ')' : ''), v)); }
  if (o.ajeno && hasVd(pj, LAB_VD.aplicado)) add('Estudiante Aplicado', 6);
  if (o.ajeno && hasVd(pj, LAB_VD.malEst)) add('Mal estudiante', -6);
  if (o.inventar && hasVd(pj, LAB_VD.bloqueo)) add('Bloqueo Creativo', -3);
  if (o.inventar && o.hz && SENSORIALES.includes(tkey(o.hz.obj)) && hasVd(pj, LAB_VD.sensorial)) add('Bestia Interior', habLevel(c, 'Bestia Interior'));   // (Magia Sensorial: Cultos Mistéricos, pág. 55)
  if (o.foco) add('Foco mágico', focoBonus(pj, c, tec, forma));
  if (o.sim) add('hechizo similar («' + o.sim.n + '»)', Math.ceil(numv(o.sim.nivel) / 5));   // (ArM5 p. 160: similar.js)
  add('Experimentación', numv(o.exp));   // dado simple + riesgo de la experimentación arcana (labwork.js)
  add('otros bonos', numv(o.mod));
  add('Investigación Ininterrumpida', numv(o.cont));   // (nueva regla oficial: actosbase.js)
  add('rutina', numv(o.rut));   // rutinas poco frecuentes (saga/rutinas.js)
  const suma = parts.reduce((s, x) => s + x[1], 0), horas = Math.max(0, Math.min(9, Math.round(numv(o.horas))));
  // menos horas al día: −10 % del Total por cada una («Alianzas», pág. 146)
  return { total: horas ? Math.floor(suma * (10 - horas) / 10) : suma, parts: parts, horas: horas };
}
const labTxt = L => (L.horas ? '(' : '') + L.parts.map(([l, v], i) => (i ? (v < 0 ? ' − ' : ' + ') : v < 0 ? '−' : '') + l + ' ' + cifraParte(l, v)).join('') + (L.horas ? ') × ' + (100 - 10 * L.horas) + ' %' : '') + ' = ' + L.total;
function traitLevel(c, name) {
  const dn = domName(name);
  if (dn) { const x = (c.dom && c.dom[tkey(dn)]) || 0; return { lv: abLvl(x), xp: x, dom: true }; }
  const art = artOf(name);
  if (art) return { lv: artLvl(c.arts[art]), xp: c.arts[art], art: true };
  const k = tkey(name);
  if (k === 'informidad') return { lv: abLvl(c.inf), xp: c.inf };
  const of = claveOficio(name), hb = c.hab.find(x => tkey(x.n) === k) || (of && c.hab.find(x => x.cat !== 'Reputaciones' && claveOficio(x.n) === of));
  const acel = acelerada(hb ? hb.n : name, c.hab);
  return hb ? { lv: (acel ? artLvl : abLvl)(hb.xp), xp: hb.xp, acel } : { lv: 0, xp: 0, nuevo: true, acel };
}

/* the score that counts to teach, train or write about a subject: a Puissant bonus is not used there (ArM5 p. 82) unless the saga's own rule says
   so (homebrew «mana-ensenar»). An Ability that is really used (Enseñanza, the language of the book, Medicina…) is habLevel, always with its Maña */
const manaDe = (c, n) => (artOf(n) ? manaArt(c, artOf(n)) : manaHab(c, n));
const manaDoc = (c, n) => (homebrewOn('mana-ensenar') && traitLevel(c, n).lv > 0 ? manaDe(c, n) : 0);
const docLevel = (c, n) => traitLevel(c, n).lv + manaDoc(c, n);
/* why, for the notes: '' if the character has no Maña with it */
const manaDocTxt = (c, n) => (!manaDe(c, n) || !traitLevel(c, n).lv ? '' : manaDoc(c, n) ? n + ' ' + docLevel(c, n) + ' = ' + traitLevel(c, n).lv + ' + ' + manaDoc(c, n) + ' de Maña (regla casera).'
  : 'La Maña con ' + n + ' no cuenta aquí (libro básico, pág. 82), salvo que el máster active la regla casera en Opciones, «Homebrew».');

/* the covenant's own flow of time (Boon Expansión o Contracción Temporal, «Alianzas», p. 11): {tipo: 'expansion' | 'contraccion', cuanto}
   from its sheet, or null; and what the book says of it, to show where time is counted (seasons, ageing) */
const ID_TIEMPO = 'expansion-o-contraccion-temporal-v3';
function tiempoAlianza() {
  const f = S.estado && S.estado.ficha, t = f && f.tiempo;
  return t && (t.tipo === 'expansion' || t.tipo === 'contraccion') && (f.vt || []).some(p => p && p.id === ID_TIEMPO) ? t : null;
}
const TXT_TIEMPO = {
  expansion: 'La expansión del tiempo alarga la vida de los magi desde el punto de vista de los extranjeros, pero en comparación con los que viven a un ritmo normal de tiempo, se desarrollan más lentamente.',
  contraccion: 'La contracción temporal permite que los habitantes estudien más rápido y puedan desarrollar la alianza a más velocidad que el resto de la Europa Mítica, aunque para los extranjeros envejecen rápidamente.' };
function tiempoTxt() {
  const t = tiempoAlianza();
  if (!t) return '';
  return 'La alianza está donde el tiempo no transcurre a la misma velocidad que en el resto de la Europa Mítica (' + (t.tipo === 'expansion' ? 'expansión' : 'contracción') + (String(t.cuanto || '').trim() ? ': ' + String(t.cuanto).trim() : '') + '). '
    + TXT_TIEMPO[t.tipo] + ' Las fuentes de vis dentro de la regio suelen recuperarse según el tiempo mundano.';
}
/* the vis sources of Finanzas (fin.visf): est is the season they are collected in (1-4), 0 every season, and Autumn when empty.
   visAnual: the pawns of a year, the ones written or, when empty, the productivity table of «Alianzas» (pág. 98) for how productive
   the source is (x.prod) and how much vis the saga has (visNivel); visDeEstacion: the ones of season ne (every season: the year's
   pawns shared out, the odd ones first) */
const VIS_NIVELES = [['poca', 'Poca vis'], ['moderada', 'Vis moderada'], ['mucha', 'Mucha vis']];
const VIS_PRODS = [['poco', 'Poco productiva'], ['moderada', 'Moderadamente productiva'], ['muy', 'Muy productiva']];
const VIS_PROD = { poca: { poco: 1, moderada: 2, muy: 4 }, moderada: { poco: 2, moderada: 4, muy: 8 }, mucha: { poco: 4, moderada: 8, muy: 16 } };
const VIS_NIVEL_TXT = { poca: 'El vis escasea y vale mucho: cada fuente da la mitad que en una saga normal (1, 2 o 4 peones al año, según lo productiva que sea).',
  moderada: 'Lo habitual: cada fuente da 2, 4 u 8 peones al año, según lo productiva que sea.',
  mucha: 'El vis abunda: cada fuente da el doble que en una saga normal (4, 8 o 16 peones al año, según lo productiva que sea).' };
/* how much vis the saga has: the master's, in «Opciones» or on creating the saga (saga/estado visNivel); a saga without it keeps the
   one its covenant's sheet had (fin.visNivel, chosen in Finanzas before), and else moderate */
function visNivel(fin) { const k = S.estado && S.estado.visNivel; return VIS_PROD[k] ? k : VIS_PROD[fin && fin.visNivel] ? fin.visNivel : 'moderada'; }
/* the covenant's stock of vis by Art: the one of the saga's archive (its old spreadsheet of the vis, when it has one: its stock and its
   ledger, which the web's movements follow) and every movement put in the web (S.vis) */
// every block of a sheet, those in its columns too
const bloquesDe = B => (B || []).flatMap(b => b && b.t === 'cols' ? (b.items || []).flatMap(bloquesDe) : [b]);
function visArchivo() {
  if (archivoDe('vis')) return null;   // (it stayed with the covenant that was the main one)
  // the archive's live ones: its stock and ledger of the vis (not, say, the vis set aside for enchanting)
  for (const d of Object.values(DOCS)) {
    if (!d.saga || !Array.isArray(d.sheets)) continue;
    for (const sh of d.sheets) {
      const B = bloquesDe(sh.blocks), stock = B.find(b => b.t === 'artstock' && b.live), ledger = B.find(b => b.t === 'visledger' && b.live);
      if (stock || ledger) return { doc: d, sheet: sh, stock: stock, ledger: ledger };
    }
  }
  return null;
}
function reservaVis() {
  const A = visArchivo(), base = (A && A.stock && A.stock.v) || {}, o = {};
  ARTS.forEach(a => { o[a] = numv(base[a]); });
  Object.values(S.vis).forEach(v => ARTS.forEach(a => { o[a] += numv(v.v && v.v[a]); }));
  const total = ARTS.reduce((t, a) => t + o[a], 0), tec = ARTS_T.reduce((t, a) => t + o[a], 0);
  return { arte: o, total: total, tec: tec, forma: total - tec, archivo: A };
}
/* what the reserve lacks to spend g ({ Art: pawns }), as warnings. id: the season's own movement (vis/{id}); what it already took counts as still there */
function faltaVis(g, id) {
  const R = reservaVis().arte, m = id && S.vis[id];
  return Object.entries(g || {}).map(([k, n]) => [k, numv(n), numv(R[k]) + Math.max(0, -numv(m && m.v && m.v[k]))]).filter(([, n, hay]) => n > 0 && hay < n)
    .map(([k, n, hay]) => 'La reserva solo tiene ' + Math.max(0, hay) + ' de vis de ' + k + ', y hacen falta ' + n + '.');
}
/* the types of movement of vis: the list to choose from, and the type of any movement as it was written ([type, note]), so that the old
   ones, written by hand, are grouped without changing them: what is not a type (the name of an object, of a trade…) is its note */
const VIS_TIPOS = ['Recolección', 'Partida', 'Ritual', 'Comercio'];
const VIS_TIPO_AUTO = ['Extracción', 'Estudio', 'Laboratorio', 'Reparto de vis', 'Impuesto de vis', 'Pago de vis', 'Puntos de Construcción', 'Reserva', 'Otro'];   // (not chosen by hand: the web writes them, or they are old)
// [type, what is that type and nothing more, what is of that type but says something else, kept as its note]
const VIS_TIPO_RE = [['Recolección', /^((recoleccion|recolectar|recoger)(-de)?(-vis)?(-y)?-?)+$/], ['Extracción', /^(extraer|extraccion)(-de|-el)?(-vis)?$/],
  ['Reparto de vis', /^reparto(-de)?(-la)?(-vis)?$/], ['Reserva', /^reservas?(-de-vis)?$/], ['Ritual', /^rituales$/, /^((consumo-)?aegis$|ritual-)/],
  ['Comercio', /^(intercambio|acuerdo-comercial|compra|venta|(compra|venta)-por-plata|compra-de-un-libro)$/, /^(intercambio|venta|compras?|deuda)(-|$)/],
  ['Laboratorio', /^objetos?$/, /^(varitas?|estandarte)-/], ['Otro', /^(movimiento)?$/]];
function tipoVis(tipo, nota) {
  const t = String(tipo || '').trim(), k = tkey(t), n = String(nota || '').trim(), igual = VIS_TIPOS.concat(VIS_TIPO_AUTO).find(x => tkey(x) === k);
  if (igual) return [igual, n];
  const r = VIS_TIPO_RE.find(x => x[1] && x[1].test(k));
  if (r) return [r[0], n];
  const c = VIS_TIPO_RE.find(x => x[2] && x[2].test(k));
  return [c ? c[0] : 'Otro', t + (n ? ' · ' + n : '')];
}
/* the vis a magus studies comes from his own reserve (pj.vis) and, what is missing, from the covenant's. */
const visPropia = (pj, a) => Math.max(0, Math.round(numv(((pj && pj.vis) || {})[a])) || 0);
const visSuma = (vis, a, n) => { const o = Object.assign({}, vis || {}), t = Math.max(0, (Math.round(numv(o[a])) || 0) + n); if (t) o[a] = t; else delete o[a]; return o; };
const visNivelTxt = fin => (VIS_NIVELES.find(v => v[0] === visNivel(fin)) || ['', 'Vis moderada'])[1];
function visEst(x) { const e = String(x && x.est != null ? x.est : '').trim(); return e === '0' ? 0 : Math.round(numv(e)) || 3; }
function visDeTabla(x, fin) { return x && String(x.peones == null ? '' : x.peones).trim() === '' && VIS_PROD.moderada[x.prod] ? VIS_PROD[visNivel(fin)][x.prod] : null; }
function visAnual(x, fin) { const t = visDeTabla(x, fin); return t != null ? t : Math.max(0, numv(x && x.peones) || 0); }
function visDeEstacion(x, ne, fin) {
  const e = visEst(x), p = visAnual(x, fin);
  if (e === 0) return Math.floor(p / 4) + ((ne - 1) < p % 4 ? 1 : 0);
  return e === ne ? p : 0;
}
function visEstTxt(x) { const e = visEst(x); return e === 0 ? 'Cada estación' : SEASONS[e - 1] || 'Otoño'; }
/* the covenant's year («Alianzas», p. 7, «Algunos consejos»): what happens in each season, [[spring], [summer], [autumn], [winter]]: the
   ageing rolls at the winter solstice, the yearly Aegis, the council's meetings and the harvest of each vis source (its season in
   Finanzas), and the master's own events (ficha.cal: {aegis: season 1-4, concilio: [seasons], otros: [{n, est}]}) */
function calendarioAlianza() {
  const f = (S.estado && S.estado.ficha) || {}, c = f.cal || {}, L = [[], [], [], []];
  const en = (e, t) => { const i = Math.round(numv(e)); if (i >= 1 && i <= 4 && t) L[i - 1].push(t); };
  en(4, 'Tiradas de Envejecimiento (solsticio de invierno)');
  if (c.aegis) en(c.aegis, 'Lanzamiento anual del Aegis de la Alianza' + (String(f.aegis || '').trim() ? ' (' + String(f.aegis).trim() + ')' : ''));
  (Array.isArray(c.concilio) ? c.concilio : []).forEach(e => en(e, 'Reunión del concilio'));
  ((f.fin || {}).visf || []).forEach(x => [1, 2, 3, 4].forEach(e => { const p = visDeEstacion(x, e, f.fin); if (visEst(x) === e || visEst(x) === 0) en(e, 'Recolección de vis: ' + (x.n || 'fuente') + (x.arte ? ' (' + p + (p === 1 ? ' peón' : ' peones') + ' de ' + x.arte + ')' : '')); }));
  (Array.isArray(c.otros) ? c.otros : []).forEach(x => en(x && x.est, x && String(x.n || '').trim()));
  return L;
}
const TXT_CALENDARIO = 'Sitúa en un calendario todos los eventos que se producen al año. Por ejemplo, podrías anotar las tiradas de Envejecimiento durante el solsticio de invierno, el lanzamiento anual del ritual Aegis de la Alianza, las reuniones del concilio y la recolección de las diferentes fuentes de vis de la alianza.';
/* what the armoury (armeria/{id}) holds: the kinds of object, those that are magical (they may have a level of effects and count in the
   Build Points) and its classes, which are its tabs: [key, name, its kinds (null: all the others), what its button says] */
const ARM_TIPOS = ['Arma mágica', 'Escudo mágico', 'Armadura mágica', 'Conexión Arcana', 'Objeto mágico', 'Objeto singular', 'Arma', 'Escudo', 'Munición', 'Armadura', 'Equipo', 'Otro'];
const ARM_MAGICOS = ['Objeto mágico', 'Arma mágica', 'Escudo mágico', 'Armadura mágica', 'Objeto singular'];
const esMagico = x => !!x && ARM_MAGICOS.includes(x.tipo);
const ARM_CLASES = [['armas', 'Armas mágicas y encantadas', ['Arma mágica', 'Escudo mágico'], 'Añadir un arma mágica'],
  ['armaduras', 'Armaduras mágicas y encantadas', ['Armadura mágica'], 'Añadir una armadura mágica'],
  ['conexiones', 'Conexiones Arcanas', ['Conexión Arcana'], 'Añadir una Conexión Arcana'],
  ['objetos', 'Objetos mágicos', ['Objeto mágico'], 'Añadir un objeto mágico'],
  ['singulares', 'Objetos singulares', ['Objeto singular'], 'Añadir un objeto singular'],
  ['mundano', 'Equipo mundano', null, 'Añadir equipo mundano']];
// with a quantity of 0 (spent, lost or lent) an object stays saved but nothing shows it; without a figure, it counts as one
const quedaArm = x => !!x && (x.cant === '' || x.cant == null || numv(x.cant) > 0);
const claseArm = x => ARM_CLASES.find(c => c[2] && c[2].includes(x.tipo)) || ARM_CLASES[ARM_CLASES.length - 1];

export { maeIni, claveTrad, acelerada, costeHab, nivelHab, visPropia, visSuma, tipoVis, VIS_TIPOS, afHab, nivelPermiso, PERMISOS_SERIE, puede, SIN_PERMISO, catHab, auraLab, labUsado, librosUsados, ARM_CLASES, ARM_MAGICOS, ARM_TIPOS, claseArm, quedaArm, esGrog, esMagico, esMio, porElegir, seccionPj, fichaCerrada, rutinaEst, focoBonus, focoOn, focoToggle, focoVd, DOM_ROW, domName, domXp, domLvl, VIS_NIVELES, VIS_NIVEL_TXT, VIS_PROD, VIS_PRODS, visAnual, visDeEstacion, visDeTabla, visEst, visEstTxt, visNivel, visNivelTxt, reservaVis, faltaVis, calendarioAlianza, TXT_CALENDARIO, ID_TIEMPO, tiempoAlianza, tiempoTxt, fatTrack, habCanon, habLevel, labBonos, labDe, labTotal, labTxt, habAura, impioBonus, impioOn, impioToggle, magiaAura, magiaAuraTxt, edadTxt, abCost, abLvl, academic, afXp, artCost, artLvl, AURA_TIPOS, AURA_X, auraNow, auraTxt, botchDice, calc, esperaSt, pasadaSt, canCeremony, canWrite, castAura, castAuraTxt, ceremonialOn, ceremonyTime, ceremonyToggle, clone, currentRaw, curSeason, entriesOf, lectoresDe, lectoresTexto, textosEst, estadoFisico, estadoTxt, formaActiva, formaButtons, formasOf, setForma, guessCat, HER, isRitual, magnitude, malusOf, humano, manaArt, manaHab, docLevel, manaDocTxt, multNum, multPx, multTxt, newId, numv, pjCar, REALM_POW, realmMod, refocusCer, sagaAura, sagaSede, saveHurt, sgn, skey, sname, snext, spellParts, spellTotal, sprev, traitLevel, vdCards, vdTreeCards, TXT_RESERVA, esReserva, heridaEspontanea, auraOculta, auraRevelada, auraVistaCon, cifraParte, veloAura, domasHasta, domasAhora, domaDeCria, duenoDe };
