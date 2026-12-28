/* Las descripciones al pulsar: hechizos, virtudes y defectos. */
import { afectaDe, afectaTxt } from './saga/afecta.js';
import { magAvance } from './saga/avances.js';
import { leeMisterio, magMisterio } from './saga/rdomisterio.js';
import { artChip, artOf, h, LIBROS, norm, toNum } from './base.js';
import { S, tkey } from './saga/state.js';
import { dbWrite, field, localPut, openModal, stamp, toast } from './saga/core.js';
import { auraNow, botchDice, calc, canCeremony, canWrite, castAura, castAuraTxt, ceremonialOn, entriesOf, estadoFisico, isRitual, magiaAura, spellTotal, domLvl, domXp } from './saga/rules.js';
import { etqChips, vdEntry, vdLabel } from './creation/rules.js';
import { imgSer, imgVd } from './imagenvd.js';
import { hbGroup, hbSpells, hbSpellSig } from './saga/homebrew.js';
import { openGuiaRapida, openGenerador } from './generador.js';
import { ETQ, ETQ_TODAS, etiquetas } from './guias.js';
import { autoGuardado } from './saga/autoguardado.js';
import { anotaTirada } from './saga/registrotiradas.js';

/* ================================================================== DESCRIPCIONES AL PULSAR
   On a character, a spell or a Virtue/Flaw opens a card with its description: the catalogue's (summarised in Spanish
   from the open-licence Ars Magica books) and, for spells the troupe invented or adapted, the one the player wrote.
   The spell catalogue comes from data/hechizos.json; Virtues and Flaws come from the compendium (vdEntry). */
let HECH = null;
function hechCat() {
  // the homebrew groups switched on add their spells: built again when one comes or goes
  const sig = hbSpellSig();
  if (HECH && HECH.sig === sig) return HECH;
  HECH = { list: [], byId: new Map(), byKey: new Map(), src: null, sig: sig };
  try {
    const d = window.EM_DATA && window.EM_DATA.hech;
    if (d && Array.isArray(d.h)) { HECH.list = d.h; HECH.src = d.src || null; }
  } catch (e) { /* no catalogue */ }
  if (sig) HECH.list = HECH.list.concat(hbSpells());
  HECH.list.forEach(x => {
    HECH.byId.set(x.id, x);
    [x.n, x.en].concat(x.alias || []).filter(Boolean).forEach(n => {
      const k = tkey(n);
      if (!HECH.byKey.has(k)) HECH.byKey.set(k, []);
      HECH.byKey.get(k).push(x);
    });
  });
  return HECH;
}
/* how a spell's level is made (ArM5, Spell Guidelines): the base of its guideline, plus the magnitudes of its Range,
   Duration and Target, plus those of complexity (size, requisites, unnatural…); each magnitude adds 5 levels, or 1 while
   the level is 5 or lower. The base and the complexity come from the catalogue's design note («(Base 4, +2 Voz,
   +1 Conc.)»), or from the sheet when written by hand (s.base, s.comp). Returns { base, a, d, o, comp, compTxt, mags,
   nivel }: a figure is null when it is not known (a general spell, a range of a mystery…) */
const ALC_M = { personal: 0, toque: 1, ojo: 1, ocular: 1, voz: 2, vista: 3, 'conexion arcana': 4, conexion: 4, 'c. a': 4 };
const DUR_M = { momentaneo: 0, momentanea: 0, mom: 0, concentracion: 1, conc: 1, diametro: 1, diam: 1, solar: 2, sol: 2, anillo: 2, lunar: 3, luna: 3, anual: 4, ano: 4, 'solar y anual': 4 };
const OBJ_M = { individuo: 0, individual: 0, ind: 0, circulo: 0, gusto: 0, parte: 1, tacto: 1, grupo: 2, habitacion: 2, sala: 2, olfato: 2, estructura: 3, oido: 3, limite: 4, vista: 4 };
// the words of a design note that are a Range, a Duration or a Target (the rest is complexity)
const DIS_PAL = /^(toque|ojo|ocular|voz|vista|conexion|conc|concentracion|diam|diametro|solar|sol|anillo|lunar|luna|anual|ano|individuo|individual|circulo|gusto|parte|tacto|grupo|habitacion|sala|olfato|estructura|oido|limite|personal|momentaneo)\b/;
// the same in English, for the notes of the untranslated books («+2 Road, +2 Sun»); read only in spells with something of a Mystery
const DIS_EN = /^(touch|eye|voice|sight|arcane conn|concentration|diameter|ring|sun|moon|year|individual|group|room|structure|boundary|momentary|road|bloodline|until|while|fire|bargain|performance|hours|line|arcane circle)\b/;
const nivelDe = (base, mags) => { let l = base; for (let i = 0; i < mags; i++) l = l < 5 ? l + 1 : l + 5; return l; };
const dato = v => v !== '' && v != null && isFinite(Number(v));
function spellDiseno(s) {
  const e = spellCat(s), nota = String((e && e.base) || '');
  const mb = /base:?\s*(\d+)/i.exec(nota);
  const base = dato(s.base) ? Number(s.base) : mb ? Number(mb[1]) : null;
  // (a Mystery's own, «+2 Camino», are its Range, Duration or Target too)
  const suyos = ['alc', 'dur', 'obj'].map(x => [x, (leeMisterio(x, s[x]) || {}).p]).filter(y => y[1]);
  // (and in their notes, two terms without a comma, «+1 Performance +2 changing images», are two)
  const terms = [...nota.matchAll(suyos.length ? /([+−-])\s*(\d+)\s+((?:(?!\s\+\s*\d)[^,;)])+)/g : /([+−-])\s*(\d+)\s+([^,;)]+)/g)].map(m => ({ v: Number(m[2]) * (m[1] === '+' ? 1 : -1), l: m[3].replace(/[.\s]+$/, '').trim() }));
  const k = v => norm(v).replace(/\.+$/, '').trim();
  const esEsp = t => /^especial/.test(k(t.l));
  const esp = terms.filter(esEsp).reduce((x, t) => x + t.v, 0);
  let a = ALC_M[k(s.alc)], d = DUR_M[k(s.dur)], o = OBJ_M[k(s.obj)];
  if (a == null) a = magAvance('alc', s.alc); if (d == null) d = magAvance('dur', s.dur); if (o == null) o = magAvance('obj', s.obj);   // (those the saga has discovered)
  // those of a Mystery or of a Virtue of another book (rdomisterio.js)
  if (a == null) a = magMisterio('alc', s.alc); if (d == null) d = magMisterio('dur', s.dur, x => DUR_M[k(x)]); if (o == null) o = magMisterio('obj', s.obj);
  // «Especial»: the note's «+4 Especial» is that Duration or Target
  if (d == null && /^especial/.test(k(s.dur)) && terms.some(esEsp)) d = esp;
  else if (o == null && /^especial/.test(k(s.obj)) && terms.some(esEsp)) o = esp;
  const esNiv = t => /^niveles\b/.test(k(t.l)), niv = suyos.length ? terms.filter(esNiv).reduce((x, t) => x + t.v, 0) : 0;   // («+5 niveles Poder 5»: levels, not magnitudes)
  const compT = terms.filter(t => !DIS_PAL.test(k(t.l)) && !esEsp(t) && !(suyos.length && (DIS_EN.test(k(t.l)) || esNiv(t))) && !suyos.some(([x, p]) => { const q = (leeMisterio(x, t.l) || {}).p; return q && (q === p || (x === 'dur' && q.m === p.m)); }));
  const comp = dato(s.comp) ? Number(s.comp) : compT.reduce((x, t) => x + t.v, 0);
  // what the complexity is for: «tamaño, antinatural» (with each figure when they are not all 1)
  const compTxt = dato(s.comp) ? '' : compT.map(t => (compT.every(u => u.v === 1) ? '' : (t.v > 0 ? '+' : '−') + Math.abs(t.v) + ' ') + t.l).join(', ');
  const ok = base != null && a != null && d != null && o != null;
  const mags = ok ? a + d + o + comp : null;
  return { base, a: a == null ? null : a, d: d == null ? null : d, o: o == null ? null : o, comp, compTxt, mags, nivel: ok ? nivelDe(base, mags) + niv : null };
}
/* the catalogue entry of a character's spell: the one linked by hand, else by name (with or without what is in brackets) */
function spellCat(s) {
  if (!s) return null;
  const C = hechCat();
  if (s.cat === '-') return null;
  if (s.cat && C.byId.has(s.cat)) return C.byId.get(s.cat);
  const t = artOf(s.tec), f = artOf(s.forma);
  const fits = x => (!t || x.tec === t) && (!f || x.forma === f);
  const name = String(s.n || '');
  for (const k of [tkey(name), tkey(name.replace(/\(.*?\)/g, ' ')), tkey((name.match(/\(([^)]+)\)/) || [])[1] || '')]) {
    if (!k) continue;
    const hit = (C.byKey.get(k) || []).find(fits);
    if (hit) return hit;
  }
  return null;
}
const lvlTxt = v => (String(v) === 'Gen' ? 'nivel general' : 'nivel ' + v);
function rdtTxt(o) { return [o.alc, o.dur, o.obj].filter(Boolean).join(' · '); }
/* the thanks to whoever wrote and shared a piece of homebrew: «Gracias a Teotimus (Ars Rolica) por…»;
   people: [{ autor, blog, url (of a post: its site is the blog's address), colab }] */
function hbThanks(people, what) {
  const seen = new Set(), list = [];
  (people || []).forEach(x => { if (x && x.autor && !seen.has(x.autor)) { seen.add(x.autor); list.push(x); } });
  const colabs = [...new Set((people || []).map(x => x && x.colab).filter(Boolean))].filter(c => !seen.has(c));
  const p = h('p', { class: 'hb-thanks' });
  if (!list.length) return p;
  // «Gracias a A, de su blog, a B y a C, de su blog, con la colaboración de D, por crear…»: an aside opened with a comma is closed with one
  let open = false; // the last thing written is an aside still to close
  const txt = t => p.appendChild(document.createTextNode(t));
  txt('Gracias a ');
  list.forEach((x, i) => {
    if (i) txt((open ? ', ' : i === list.length - 1 ? ' ' : ', ') + (i === list.length - 1 ? 'y a ' : 'a '));
    open = false;
    p.appendChild(h('b', { text: x.autor }));
    let site = '';
    try { site = x.url ? new URL(x.url).origin + '/' : ''; } catch (e) { site = ''; }
    if (x.blog) {
      txt(', de ');
      p.appendChild(site ? h('a', { href: site, target: '_blank', rel: 'noopener', text: x.blog }) : document.createTextNode(x.blog));
      open = true;
    }
  });
  if (colabs.length) { txt(', con la colaboración de ' + colabs.join(' y ')); open = true; }
  txt((open ? ', ' : ' ') + 'por crear y compartir ' + (what || 'este material') + ' con la comunidad de Ars Magica.');
  return p;
}
function catSource(x) {
  const C = hechCat();
  const p = h('p', { class: 'info-src' });
  if (x.hb) { // fanmade: the blog and its author, with a link to the post
    const g = hbGroup(x.hb);
    p.appendChild(document.createTextNode('Homebrew de ' + (x.autor || (g && g.autor) || '') + (x.blog ? ', en ' + x.blog : '') + (x.entrada_n ? ': «' + x.entrada_n + '»' : '') + (x.fecha ? ' (' + x.fecha + ')' : '') + '. '));
    if (x.url) p.appendChild(h('a', { href: x.url, target: '_blank', rel: 'noopener', text: 'Leer la entrada original' }));
    if (x.idioma === 'en') p.appendChild(document.createTextNode(' · En inglés.'));
    const g2 = hbGroup(x.hb);
    return h('div', null, [p, hbThanks([{ autor: x.autor || (g2 && g2.autor), blog: x.blog || (g2 && (g2.blogs || [])[0]), url: x.url, colab: x.colab }], 'este hechizo')]);
  }
  // from another book (x.ab, as in data/libros.json): its title and its PDF at the page; the OpenARS note is only for the core book
  const bk = x.ab ? LIBROS.libros[x.ab] : null;
  p.appendChild(document.createTextNode((x.libro || (bk && bk.nombre) || x.ab || 'Ars Magica, edición definitiva') + ': «' + (x.en || x.n) + '»' + (x.pag ? ', pág. ' + x.pag : '') + '. '));
  if (bk) {
    // the page is the one of the edition its text comes from: the Spanish one, if the text is in Spanish and has no English name (some of those PDFs begin a page before the book)
    const es = bk.es && (!bk.en || !x.en && /[áéíóúñ¿¡]|\b(el|los|las|del|una|que|este)\b/i.test(x.desc || '')), pdf = es ? bk.es : bk.en, mas = es && /^(HoH:|RoP:M$)/.test(x.ab) ? 1 : 0;
    if (pdf) p.appendChild(h('a', { href: pdf + (x.pag ? '#page=' + (parseInt(x.pag, 10) + mas) : ''), target: '_blank', rel: 'noopener', text: 'Abrir el PDF en ' + (es ? 'castellano' : 'inglés') }));
    return p;
  }
  if (C.src) {
    p.appendChild(document.createTextNode(C.src.t + ' '));
    (C.src.links || []).forEach(([t, u], i) => { if (i) p.appendChild(document.createTextNode(' · ')); p.appendChild(h('a', { href: u, target: '_blank', rel: 'noopener', text: t })); });
  }
  return p;
}
function paras(txt, cls) { return String(txt || '').split(/\n+/).filter(s => s.trim()).map(s => h('p', { class: cls || null, text: s.trim() })); }

/* a spell of a character: catalogue text, the player's own description, notes; writers can add or change theirs */
/* ---------- casting a formulaic spell at the table (ArM5): casting total + stress die against the spell's level */
const d10 = () => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % 10; }; // faces 0–9
// a 1 means roll again and double (×4 on a second 1…), and then a 0 counts as 10; a 0 on the first roll may botch
function stressDie() {
  let r = d10();
  if (r === 0) return { v: 0, zero: true, caras: [0], x: 1 };
  const caras = [r];
  let x = 1;
  while (r === 1) { x *= 2; r = d10(); caras.push(r); }
  return { v: x * (r === 0 ? 10 : r), zero: false, caras: caras, x: x };
}
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);
// formulaic: at or over the level it works; up to 10 short it works but costs a Fatigue level; more, it fails (and costs it)
function castOutcome(total, lv, rit) {
  if (!isFinite(lv)) return 'total ' + total + '.';
  const m = total - lv;
  if (rit) return 'total ' + total + ' (' + sg(m) + ' respecto al nivel). Un ritual cansa siempre: mira la fatiga en las reglas.';
  if (m >= 0) return 'total ' + total + ': sale (' + sg(m) + ').';
  if (m >= -10) return 'total ' + total + ': sale, pero cuesta un nivel de fatiga (' + sg(m) + ').';
  return 'total ' + total + ': falla y cuesta un nivel de fatiga (' + sg(m) + ').';
}
function castBox(pj, pjId, s) {
  const c = calc(pj, entriesOf(pjId));
  const cer = ceremonialOn() && canCeremony(c);
  const tot = spellTotal(pj, c, s, castAura(pj, c), cer);
  if (tot == null || estadoFisico(pj).muerto) return null; // dead: no casting
  const lv = toNum(s.nivel), rit = isRitual(s);
  // one botch die, plus one per point of an aura of another realm (for the realm of this magus's magic); each point of mastery takes one away
  const bd = Math.max(0, 1 + magiaAura(pj, c).botch - domLvl(c, s));
  const log = h('ol', { class: 'roll-log', 'aria-live': 'polite' });
  const roll = () => {
    const d = stressDie();
    let txt = 'Dado ' + d.caras.join(' → ') + (d.x > 1 ? ' (×' + d.x + ' = ' + d.v + ')' : '');
    let cls = '';
    if (d.zero && bd) {
      const dice = Array.from({ length: bd }, d10), zeros = dice.filter(x => x === 0).length;
      txt += ' · pifia: ' + dice.join(', ');
      if (zeros) { txt += ' → ¡pifia' + (zeros > 1 ? ' de ' + zeros + ' ceros' : '') + '!'; cls = 'botch'; }
      else txt += ' → sin pifia, ' + castOutcome(tot, lv, rit);
    } else txt += ' → ' + castOutcome(tot + d.v, lv, rit);
    if (!cls) cls = isFinite(lv) && tot + d.v >= lv ? 'ok' : isFinite(lv) && !rit && tot + d.v < lv - 10 ? 'fail' : '';
    const pif = cls === 'botch';
    anotaTirada({ n: 'Hechizo: ' + (s.n || ''), pj: pjId, dados: d.caras, total: pif ? 0 : tot + d.v, fd: isFinite(lv) ? lv : null, pifia: pif ? 1 : 0 });
    log.prepend(h('li', { class: cls || null, text: txt }));
    while (log.children.length > 6) log.lastChild.remove();
  };
  return h('section', { class: 'roll' }, [
    h('div', { class: 'info-lab', text: 'Lanzarlo' }),
    h('p', { class: 'roll-tot' }, [h('b', { text: 'Lanzamiento ' + tot }), isFinite(lv) ? ' contra nivel ' + lv : '', ' · ' + castAuraTxt(pj, c) + (cer ? ' · ceremonial' : '') + ' · ' + (bd ? bd + (bd === 1 ? ' dado' : ' dados') + ' de pifia' : 'sin dados de pifia')]),
    h('div', { class: 'roll-act' }, [h('button', { type: 'button', class: 'btn', onclick: roll }, 'Tirar dado de estrés')]),
    log]);
}

function spellInfo(pjId, i) {
  const pj = S.pj[pjId];
  const s = pj && (pj.hechizos || [])[i];
  if (!s) return;
  const cat = spellCat(s);
  const body = [];
  const t = artOf(s.tec) || (cat && cat.tec), f = artOf(s.forma) || (cat && cat.forma);
  const lv = s.nivel != null && s.nivel !== '' ? s.nivel : cat && cat.nivel;
  const head = h('div', { class: 'info-head' });
  if (t) head.appendChild(artChip(t));
  if (f) head.appendChild(artChip(f));
  if (lv != null && lv !== '') head.appendChild(h('span', { class: 'info-lv', text: lvlTxt(lv) }));
  const rdt = rdtTxt(s) || (cat ? rdtTxt(cat) : '');
  if (rdt) head.appendChild(h('span', { class: 'info-rdt', text: rdt }));
  if (isRitual(s) || (cat && cat.rit)) head.appendChild(h('span', { class: 'info-rdt', text: 'ritual' }));
  const etq = etiquetas(Object.assign({}, cat || {}, s, { desc: String(s.desc || '') + ' ' + String((cat && cat.desc) || '') }));
  etq.forEach(x => head.appendChild(h('span', { class: 'info-etq', title: 'Para qué sirve', text: x })));
  body.push(head);
  // a ritual of Fenicil is not cast with Technique + Form: no Hermetic casting total for it
  const cast = cat && cat.fenicil ? null : castBox(pj, pjId, s);
  if (cast) body.push(cast);
  if (cat && cat.req) body.push(h('p', { class: 'info-req', text: 'Requisito: ' + cat.req }));
  const own = String(s.desc || '').trim();
  if (own) body.push(h('div', { class: 'info-own' }, [h('div', { class: 'info-lab', text: cat ? 'Descripción de la ficha' : 'Descripción' })].concat(paras(own))));
  if (cat) {
    body.push(h('div', { class: 'info-cat' }, [h('div', { class: 'info-lab', text: own ? (cat.hb ? 'En el homebrew' : 'En el manual') : 'Descripción' })].concat(paras(cat.desc), cat.base ? [h('p', { class: 'info-base', text: cat.base })] : [], catNotes(cat))));
    body.push(catSource(cat));
  } else if (!own) {
    body.push(h('p', { class: 'note', text: 'Este hechizo no está en el catálogo (lo inventasteis o viene de otro libro) y la ficha no trae descripción.' }));
  }
  // how its level is made: Base + magnitudes = level
  const dz = spellDiseno(s);
  if (dz.nivel != null) body.push(h('p', { class: 'info-nota' }, [h('i', { text: 'Nivel: ' }), 'base ' + dz.base + ' + ' + dz.mags + (dz.mags === 1 ? ' magnitud' : ' magnitudes') + ' (' + [[s.alc, dz.a], [s.dur, dz.d], [s.obj, dz.o]].map(([t, v]) => (t || '—') + ' +' + v).concat(dz.comp ? ['complejidad ' + (dz.comp > 0 ? '+' : '−') + Math.abs(dz.comp) + (dz.compTxt ? ' (' + dz.compTxt + ')' : '')] : []).join(', ') + ') = ' + dz.nivel
    + (s.nivel != null && s.nivel !== '' && Number(s.nivel) !== dz.nivel ? '; en la ficha pone ' + s.nivel : '') + '.']));
  { const af = afectaDe(s, cat).map(afectaTxt).filter(Boolean); if (af.length) body.push(h('p', { class: 'info-nota' }, [h('i', { text: 'Afecta a: ' }), af.join(' o ') + '.'])); }
  if (s.nota) body.push(h('p', { class: 'info-nota' }, [h('i', { text: 'Notas: ' }), String(s.nota)]));
  { const mc = calc(pj, entriesOf(pjId)), ml = domLvl(mc, s), mx = domXp(mc, s); body.push(h('p', { class: 'info-nota', text: 'Maestría ' + ml + (ml ? ' (se suma a la puntuación de lanzamiento y resta dados de pifia)' : ' (sin dominar todavía)') + '. ' + mx + ' px; el nivel ' + (ml + 1) + ' pide ' + 5 * (ml + 1) * (ml + 2) / 2 + '. Se sube en el reparto de una estación con la fila «Maestría: ' + (s.n || 'el hechizo') + '».' })); }
  const actions = [];
  let close = null, caja = null;
  /* the labels and the description are saved as they change (autoguardado.js): one saver for the window, with a part for each panel
     opened; each part is compared with what it was when its panel opened (a part just opened changes nothing) */
  const partes = {}, ini = {};
  let autoEd = null;
  const fotoEd = () => JSON.stringify(Object.keys(partes).sort().reduce((o, k) => { o[k] = partes[k](); return o; }, {}));
  const guardaEd = async (antes, ahora) => {
    const A = JSON.parse(antes), N = JSON.parse(ahora), patch = {};
    const cambia = k => k in N && JSON.stringify(k in A ? A[k] : ini[k]) !== JSON.stringify(N[k]);
    if (cambia('etq')) patch.etq = N.etq;
    if (cambia('desc')) patch.desc = N.desc.trim() || null;
    if (!Object.keys(patch).length) return true;
    return !!(await saveSpellPatch(pjId, i, s, patch, null));
  };
  const parte = (k, lee) => {
    partes[k] = lee; ini[k] = lee();
    if (!autoEd && caja) autoEd = autoGuardado({ caja: caja, foto: fotoEd, guardar: guardaEd, rutas: ['personajes/' + pjId], recargar: () => { close(); spellInfo(pjId, i); }, cierra: () => close() });
  };
  if (canWrite()) {
    const etqBtn = h('button', { type: 'button', class: 'btn ghost' }, 'Cambiar las etiquetas');
    etqBtn.addEventListener('click', () => {
      etqBtn.remove();
      const actual = new Set(etiquetas(Object.assign({}, cat || {}, s, { desc: String(s.desc || '') + ' ' + String((cat && cat.desc) || '') })));
      const marcas = ETQ_TODAS.map(x => { const c = h('input', { type: 'checkbox', checked: actual.has(x) }); return [x, c]; });
      const auto = h('button', { type: 'button', class: 'btn ghost' }, 'Volver a las automáticas');
      // (the labels marked are saved as they change; this button, at once, and the window is drawn again with them)
      auto.addEventListener('click', async () => {
        auto.disabled = true;
        if (autoEd) await autoEd.ya();
        if (await saveSpellPatch(pjId, i, s, { etq: null }, 'Etiquetas guardadas')) { if (autoEd) autoEd.apaga(); close(); spellInfo(pjId, i); } else auto.disabled = false;
      });
      const grupos = Object.keys(ETQ).map(g => h('div', { class: 'fld' }, [h('span', { class: 'fl', text: g }), h('div', { class: 'actions' }, ETQ[g].map(x => h('label', { class: 'fh' }, [marcas.find(m => m[0] === x)[1], ' ' + x])))]));
      const box = h('div', { class: 'info-edit' }, [...grupos, h('div', { class: 'actions' }, [auto])]);
      const b = document.querySelector('.modal-card.info .modal-b');
      if (b) { b.appendChild(box); parte('etq', () => marcas.filter(([, c]) => c.checked).map(([x]) => x)); }
    });
    actions.push(etqBtn);
    const edit = h('button', { type: 'button', class: 'btn' + (own || cat ? ' ghost' : '') }, own ? 'Cambiar la descripción' : cat ? 'Añadir una descripción propia' : 'Escribir la descripción');
    edit.addEventListener('click', () => {
      edit.remove();
      const ta = h('textarea', { rows: '6', 'aria-label': 'Descripción del hechizo', placeholder: cat ? 'Si en vuestra saga funciona distinto, cuéntalo aquí. Se muestra encima de la del manual.' : 'Qué hace el hechizo, cómo se lanza, sus efectos…' });
      ta.value = own;
      const box = h('div', { class: 'info-edit' }, [field(own ? 'Tu descripción' : 'Descripción', ta, 'Se guarda sola mientras escribes.')]);
      const b = document.querySelector('.modal-card.info .modal-b');
      if (b) { b.appendChild(box); ta.focus(); parte('desc', () => ta.value); }
    });
    actions.push(edit);
    if (!cat) {
      const cands = spellCands(s);
      if (cands.length) {
        const pick = h('details', { class: 'info-pick' }, [h('summary', { text: '¿Es un hechizo del manual?' }),
          h('p', { class: 'fh', text: 'Hechizos del catálogo con la misma Técnica y Forma; si es uno de ellos, enlázalo y la ficha mostrará su descripción.' }),
          h('ul', null, cands.map(x => h('li', null, h('button', { type: 'button', class: 'lnk', onclick: async () => {
            if (await saveSpellPatch(pjId, i, s, { cat: x.id }, 'Enlazado con «' + x.n + '»')) { close(); spellInfo(pjId, i); }
          } }, x.n + ' (' + lvlTxt(x.nivel) + ')'))))]);
        body.push(pick);
      }
    } else if (s.cat === cat.id || canUnlink(s, cat)) {
      actions.push(h('button', { type: 'button', class: 'lnk', onclick: async () => {
        if (await saveSpellPatch(pjId, i, s, { cat: '-' }, 'Ya no se muestra la descripción del manual')) { close(); spellInfo(pjId, i); }
      } }, 'No es este hechizo'));
    }
  }
  if (t && f) actions.unshift(h('button', { type: 'button', class: 'btn ghost', onclick: () => { close(); openGuiaRapida({ tec: t, forma: f, que: dz.base != null ? 'Este hechizo parte de la base ' + dz.base + '.' : '' }); } }, 'Ver su guía'));
  close = openModal(s.n || 'Hechizo', body, actions, () => (autoEd ? autoEd.alCerrar() : ''));
  caja = [...document.querySelectorAll('.modal')].pop();
  const card = document.querySelector('.modal-card');
  if (card) card.classList.add('info');
}
const canUnlink = (s, cat) => !!cat;
const catNotes = x => x.notas ? [h('div', { class: 'info-lab', text: 'Notas' })].concat(paras(x.notas)) : [];
/* a spell of the catalogue (or of a homebrew group) on its own, outside any character */
function catInfo(x) {
  if (!x) return;
  const head = h('div', { class: 'info-head' });
  if (x.tec) head.appendChild(artChip(x.tec));
  if (x.forma) head.appendChild(artChip(x.forma));
  if (x.nivel != null && x.nivel !== '') head.appendChild(h('span', { class: 'info-lv', text: lvlTxt(x.nivel) }));
  const rdt = rdtTxt(x);
  if (rdt) head.appendChild(h('span', { class: 'info-rdt', text: rdt }));
  if (x.rit) head.appendChild(h('span', { class: 'info-rdt', text: 'ritual' }));
  const body = [head];
  if (x.req) body.push(h('p', { class: 'info-req', text: 'Requisito: ' + x.req }));
  if (x.etiq) body.push(h('p', { class: 'info-req', text: 'Etiquetas: ' + x.etiq }));
  const et = etiquetas(x);
  if (et.length) head.appendChild(h('span', { class: 'info-etq', title: 'Para qué sirve', text: et.join(' · ') }));
  body.push(h('div', { class: 'info-cat' }, paras(x.desc).concat(x.base ? [h('p', { class: 'info-base', text: x.base })] : [], catNotes(x))));
  body.push(catSource(x));
  openModal(x.n || 'Hechizo', body, []);
  const card = document.querySelector('.modal-card');
  if (card) card.classList.add('info');
}
function spellCands(s) {
  const t = artOf(s.tec), f = artOf(s.forma), lv = toNum(s.nivel);
  if (!t || !f) return [];
  return hechCat().list.filter(x => x.tec === t && x.forma === f)
    .sort((a, b) => Math.abs((toNum(a.nivel) || 0) - (lv || 0)) - Math.abs((toNum(b.nivel) || 0) - (lv || 0))).slice(0, 8);
}
/* a new spell (from the generator) goes at the end of the character's list */
async function addSpell(pjId, x) {
  const pj = S.pj[pjId];
  if (!pj) return false;
  const list = (pj.hechizos || []).concat([x]);
  const ok = await dbWrite(() => S.db.doc('personajes/' + pjId).update(stamp({ hechizos: list })), null);
  if (ok) localPut('pj', pjId, Object.assign({}, pj, { hechizos: list }));
  return ok;
}
/* one spell changes inside the character's list; the list is written back whole */
async function saveSpellPatch(pjId, i, s, patch, msg) {
  const pj = S.pj[pjId];
  if (!pj) return false;
  const list = (pj.hechizos || []).slice();
  const at = list[i] === s ? i : list.findIndex(x => x && x.n === s.n && x.tec === s.tec && x.forma === s.forma);
  if (at < 0) { toast('La ficha ha cambiado mientras tanto; vuelve a abrir el hechizo.'); return false; }
  const nx = Object.assign({}, list[at], patch);
  Object.keys(patch).forEach(k => { if (patch[k] == null) delete nx[k]; });
  list[at] = nx;
  const ok = await dbWrite(() => S.db.doc('personajes/' + pjId).update(stamp({ hechizos: list })), msg);
  if (ok) localPut('pj', pjId, Object.assign({}, pj, { hechizos: list }));
  return ok;
}

/* a Virtue or Flaw: the compendium's text, its book and the note on the sheet; g, the character's gender, for its name */
/* opts.nota: a function that opens the editor of the player's note (when the sheet may be changed) */
function vdInfo(x, clase, g, opts) {
  if (!x) return;
  const e = vdEntry(x, clase);
  const body = [];
  const det = String(x.detalle || '').trim();
  const head = h('div', { class: 'info-head' }, [(x.ser ? imgSer : imgVd)(x, clase), h('span', { class: 'info-lv', text: [clase === 'defecto' ? 'Defecto' : 'Virtud', String(x.valor || (e && e.valor) || '').toLowerCase()].filter(Boolean).join(' ') }),
    (x.cat || (e && e.cat)) ? h('span', { class: 'info-rdt', text: x.cat || e.cat }) : null]);
  body.push(head);
  // what it does (Mejora combate, Mejora magia…)
  if (e && e.tags && e.tags.length) body.push(etqChips(e.tags));
  // the player's note (which condition, which creature…): first, before the book's text
  if (det) body.push(h('div', { class: 'info-detalle' }, [h('b', { text: 'Nota: ' })].concat(paras(det))));
  if (e && e.desc) body.push(h('div', { class: 'info-cat' }, paras(e.desc)));
  else body.push(h('p', { class: 'note', text: 'No está en el compendio de virtudes y defectos.' }));
  // the saga's own (creation/vdtab.js) carry «Propia de la saga» as their note: said once, below
  if (x.nota && !(e && e.propia && String(x.nota) === 'Propia de la saga')) body.push(h('p', { class: 'info-nota' }, [h('i', { text: 'En la ficha: ' }), String(x.nota)]));
  if (e) {
    const src = e.propia ? 'Propia de esta saga: no está en los libros' : [e.en && tkey(e.en) !== tkey(e.n) ? '«' + e.en + '»' : '', e.libro, e.pag].filter(Boolean).join(', ');
    if (src) body.push(h('p', { class: 'info-src', text: src + '.' }));
  }
  const acts = [h('a', { class: 'btn ghost', href: '#virtudes-defectos--' + (clase === 'defecto' ? 'defectos' : 'virtudes'), onclick: () => { close(); }, text: 'Compendio' })];
  if (opts && opts.nota) acts.unshift(h('button', { type: 'button', class: 'btn', onclick: () => { close(); opts.nota(); } }, det ? 'Editar la nota' : 'Añadir una nota'));
  const close = openModal(vdLabel(x, g), body, acts);
  const card = document.querySelector('.modal-card');
  if (card) card.classList.add('info');
}

export { addSpell, catInfo, hbThanks, hechCat, nivelDe, spellCat, spellDiseno, spellInfo, vdInfo };
