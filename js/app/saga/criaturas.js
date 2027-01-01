/* Fichas de criaturas (Reglas básicas, «Bestiario», pp. 278-283): bestias, espíritus, hadas, demonios y ángeles.
   Una criatura es un personaje de la saga con tipo «Criatura» (colección personajes) y su ficha propia en pj.criatura:
   reino y Puntuación de Poder (que da la Resistencia Mágica), Reserva de Poder, Características (con Astucia si es un animal),
   Tamaño, ataques, Aguante, Habilidades, Poderes (coste, iniciativa y Forma; su Penetración sale del Poder), vis y apariencia.
   Se sirve de lo que ya hay: las heridas y la fatiga de la ficha, la Resistencia (resistencia.js) y el asistente de combate.
   Una criatura nueva puede hacerse en su página de creación con las reglas de su reino o del Bestiario (criaturaasist.js),
   que quedan en criatura.crea para rehacerla. */
import { ARTS_F, avisaEmbed, cancelaEmbed, fmt, h } from '../base.js';
import { page } from '../views.js';
import { ABIL_CATS, CAT_OF, catOficio, CHARS, S, tkey } from './state.js';
import { desplegables } from './desplegable.js';
import { alianzaDeNueva, selAlianza, sitioDe } from './pnjlugar.js';
import { eligeTamano } from './tamanos.js';
import { allSeen, cell, dbWrite, falta, field, inp, localPut, openModal, sagaCrumbs, sel, stamp, statusNote, toast } from './core.js';
import { auraNow, auraTxt, canWrite, domaDeCria, domasAhora, duenoDe, esMio, newId, numv, realmMod, saveHurt, seccionPj, sgn, auraOculta } from './rules.js';
import { resistencias } from './resistencia.js';
import { magiaCriatura, rasgosEf } from './virtudesjuego.js';
import { equipoFicha, partesFicha } from './criaturavd.js';
import { autoGuardado } from './autoguardado.js';
import { dejaEn, montaPestanas } from '../creation/pestanas.js';
import { campoImg, conFoto, guardaImagen, guardaRetrato, retratoDe, tipoPj } from './imagenes.js';
import { destello } from '../efectos.js';
import { confianzaDe, FEROCIDAD } from './bestiarioregla.js';
import { recuperacionM, tiempoTxt } from './criaturaregla.js';
import { recuperacionF } from './criaturareglaf.js';
import { recuperacionI } from './criaturareglai.js';

const REINOS = [['', 'Mundana (sin Poder)'], ['magica', 'Mágica'], ['divina', 'Divina'], ['feerica', 'Feérica'], ['infernal', 'Infernal']];
const REINO_NOM = { magica: 'Mágico', divina: 'Divino', feerica: 'Feérico', infernal: 'Infernal' };
const ABR = { Inteligencia: 'Int', Percepción: 'Per', Fuerza: 'Fue', Vitalidad: 'Vit', Presencia: 'Pre', Comunicación: 'Com', Destreza: 'Des', Rapidez: 'Rap' };
const esCriatura = pj => !!pj && pj.tipo === 'Criatura';
const criaturasSorted = () => Object.keys(S.pj).filter(id => esCriatura(S.pj[id])).map(id => Object.assign({ _id: id }, S.pj[id])).sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));

/* the animals that hang under each character in the index (rules.js, duenoDe): Map owner id → its animals */
function criasPorDueno() {
  const m = new Map(), domas = domasAhora();
  criaturasSorted().forEach(p => { const d = duenoDe(p._id, domas); if (d) { if (!m.has(d)) m.set(d, []); m.get(d).push(p); } });
  return m;
}

/* what the sheet holds, with defaults */
function datosDe(pj) {
  const c = Object.assign({ reino: '', poder: 0, forma: '', animal: false, edad: '', confianza: '', aguante: 0, fatiga: '', carga: '', ataques: [], habilidades: [], poderes: [], cualidades: '', ferocidad: '', rasgos: '', reputaciones: '', equipo: '', vis: '', apariencia: '', penBono: 0 }, pj.criatura || {});
  c.ataques = (c.ataques || []).map(a => Object.assign({ n: '', ini: 0, ata: 0, def: 0, dan: 0 }, a));
  c.habilidades = (c.habilidades || []).map(a => Object.assign({ n: '', v: 0, esp: '' }, a));
  c.poderes = (c.poderes || []).map(a => Object.assign({ n: '', coste: 0, ini: 0, forma: '', desc: '' }, a));
  return c;
}
/* wounds are as wide as 5 + Size (at least 1): [1..r] light, [r+1..2r] medium, … Incapacitated, dead */
function heridasTxt(tam) {
  const r = Math.max(1, 5 + Math.round(numv(tam)));
  const t = (a, b) => (b == null ? a + '+' : a === b ? String(a) : a + '–' + b);
  return '−1 (' + t(1, r) + '), −3 (' + t(r + 1, 2 * r) + '), −5 (' + t(2 * r + 1, 3 * r) + '), Incapacitado (' + t(3 * r + 1, 4 * r) + '), Muerto (' + t(4 * r + 1) + ')';
}
/* the Might points a spell that harms Might has taken (Perdo Vim): kept apart from the sheet's score, so they can be given back */
const perdidoDe = pj => Math.max(0, Math.trunc(numv(pj && pj.poderPerdido)));
/* the Might score it has now: the sheet's, less what it has lost (Magic Resistance, Penetration and the Reserve follow it) */
const poderDe = pj => Math.max(0, numv(((pj && pj.criatura) || {}).poder) - perdidoDe(pj));
const reservaDe = pj => { const p = poderDe(pj); return pj.reserva == null || pj.reserva === '' ? p : Math.max(0, Math.min(p, numv(pj.reserva))); };
/* Power regained over time: the whole Power in a day, at a steady pace (Power 25: one point in a little under an hour) */
const recupera = (poder, horas, completa) => Math.floor(numv(poder) * numv(horas) / (numv(completa) || 24) + 1e-9);
/* «Reinos de Poder: La Magia»: una criatura hecha con sus reglas recupera toda la Reserva antes en un aura Mágica (Total parcial =
   Aura − Poder / 5), en la mitad de tiempo con Recuperación Mejorada, y con Poder Temporal solo en una estación, en un aura Mágica
   de al menos su Poder entre 5. Devuelve las horas para recuperarla toda (0: no la recupera descansando aquí, y por qué) y la explicación. */
function recuperacionDe(c, poder, aura) {
  /* «Realms of Power: The Infernal»: toda criatura infernal, en un día; en un aura Infernal, en 24 − 2 × aura horas; en una Divina, nada */
  if (c.reino === 'infernal') { const r = recuperacionI(poder, aura); return { horas: r.horas, porque: r.porque, txt: 'Reinos de Poder: Infernal. ' + r.txt }; }
  /* «Reinos de Poder: Feérico»: un día; Recuperación Rápida, 6 horas; Lenta, un punto al día; La recuperación requiere vitalidad, cada 8 horas
     tantos puntos como el aura de la escena con la Tabla de Interacción de Reinos (1 como poco) */
  if (c.crea && c.crea.reino === 'feerica') {
    const r = recuperacionF(c.crea.vf, poder, aura && aura.tipo ? realmMod(aura.tipo, aura.nivel, 'feerica') : 0);
    return { horas: r.horas, txt: 'Reinos de Poder: Feérico. ' + r.txt };
  }
  const cr = c.crea && c.crea.reino === 'magica' ? c.crea : null;
  if (!cr) return null;
  const cual = cr.cual || [], magica = aura.tipo === 'magica' ? numv(aura.nivel) : 0;
  if (cr.tipo === 'inanime' || cual.some(x => x.k === 'Poder Temporal')) {
    const basta = magica >= Math.ceil(poder / 5);
    return { horas: basta ? 91 * 24 : 0, porque: 'Poder Temporal', txt: 'Poder Temporal: no recupera la Reserva cada día, solo descansando en un aura Mágica de al menos ' + Math.ceil(poder / 5) + ' (' + (basta ? 'como la de ahora' : 'no lo es la de ahora') + '), y tarda una estación entera. Con vis la recupera al momento: 5 Puntos de Poder por peón de la Forma de su Poder, 2 por peón de otra.' };
  }
  const r = recuperacionM(poder, magica, cual.filter(x => x.k === 'Recuperación Mejorada').length);
  return { horas: r.min / 60, txt: 'Reinos de Poder: La Magia. ' + (magica ? 'En el aura Mágica ' + magica + ' de ahora (Total parcial ' + r.sub + ')' : 'Fuera de un aura Mágica') + ' recupera toda la Reserva en ' + tiempoTxt(r.min) + (poder > 0 ? ', un punto cada ' + tiempoTxt(r.porPunto) : '') + '. Total parcial = Aura Mágica − Poder / 5: 0 = 24 horas, 1 = 12, 2 = 6, 3 = 3, 4 = 90 minutos… 9 = 2 minutos.' };
}

/* Puntos de Confianza de una criatura («1 (3)»: Puntuación 1, tres Puntos). Un animal con Ferocidad solo los gasta en su situación. */
function confianzaBloque(pj, id, c, can) {
  const cf = confianzaDe(c.confianza);
  if (!cf.pts) return c.ferocidad ? [h('p', { class: 'fh', text: 'Ferocidad: ' + c.ferocidad })] : [];
  const txt = h('b', { text: '' });
  const gastadas = () => Math.min(cf.pts, Math.max(0, numv((S.pj[id] || pj).confGastada)));
  const dib = () => { txt.textContent = (cf.pts - gastadas()) + ' de ' + cf.pts; };
  dib();
  const mover = d => {
    if (!id) return;
    const g = gastadas();
    if (d > 0 && g >= cf.pts) { toast('No le quedan Puntos de Confianza.'); return; }
    saveHurt(id, { confGastada: Math.max(0, Math.min(cf.pts, g + d)) }); dib();
    if (d > 0 && c.ferocidad) toast('Solo en su situación: ' + c.ferocidad + '.');
  };
  const fila = [h('p', null, ['Puntos de Confianza: ', txt])];
  if (can) fila.push(h('div', { class: 'fld-row' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => mover(1) }, 'Gastar uno'), h('button', { type: 'button', class: 'btn ghost', onclick: () => mover(-1) }, 'Recuperar uno')]));
  if (c.ferocidad) fila.push(h('p', { class: 'fh', text: 'Ferocidad (' + c.ferocidad + '). ' + FEROCIDAD }));
  return fila;
}

/* ---------------------------------------------------------------- the sheet */
/* the sheet, laid out like a character's (characters.js, pjFicha): on the left the Characteristics, the state (Power, Magic
   Resistance, Reserve, Size…), wounds and fatigue, personality and the Qualities, Virtues and Flaws; on the right the abilities
   and the rest. Its powers have their tab, and its combat (attacks, Soak, Fatigue, notes) is in «Combate y equipo» (equipo.js) */
const shH = (k, t) => h('h3', { class: 'sh-h', id: k, text: t });
const ledger = (cls, rows) => h('ul', { class: 'sh-ledger ' + (cls || '') }, rows.map(r => h('li', { title: r.title || null }, [
  h('span', null, [r.l].concat(r.n ? [' ', h('small', null, [].concat(r.n))] : [])), ' ',
  r.v != null ? h('b', { class: r.neg ? 'neg' : null }, [r.v]) : h('i', { class: 'sh-val', text: r.s || '' })])));
/* a power as the creation pages save it: the design (MuIm 10 (Base 3, +1 Toque…)), Range, Duration and Target, what it does and
   its type (pj.criatura.poderes: dis, alc, dur, obj, que, tipo); the older sheets only have the whole text (desc), so they are
   read from it. resto: the whole text without the design nor Range/Duration/Target, which go apart */
function partesPoder(p, crea) {
  let t = String(p.desc || '').trim();
  const o = { dis: '', alc: '', dur: '', obj: '', tipo: String(p.tipo || '').trim() };
  const mA = /A: ([^,.]+), D: ([^,.]+), O: ([^.]+)\.\s*/.exec(t);
  if (mA) { o.alc = mA[1]; o.dur = mA[2]; o.obj = mA[3]; t = t.replace(mA[0], ''); }
  const mD = /\b([A-Z][a-z][A-Z][a-z] (?:\d+|general)(?: \([^)]*\))?)[.:]\s*/.exec(t);
  if (mD) { o.dis = mD[1]; t = t.replace(mD[0], ''); }
  ['dis', 'alc', 'dur', 'obj'].forEach(k => { if (String(p[k] || '').trim()) o[k] = String(p[k]).trim(); });
  // (sheets saved before v567 have in «Base» the Might cost of the power: the base of its guideline is the one kept in its creation)
  const cp = ((crea && crea.poderes) || []).find(x => x && String(x.n || '').trim() === String(p.n || '').trim() && x.base != null && x.base !== '');
  if (cp) o.dis = o.dis.replace(/\bBase \d+/, 'Base ' + cp.base);
  // «Coste: 1 punto por cada 10 de Poder (o fracción).» and «Constante.» at the start go with the figures, not in what it does
  t = t.trim();
  const mC = /^Coste: (.+?)\.(?:\s+|$)/.exec(t);
  if (mC) { o.coste = mC[1]; t = t.slice(mC[0].length); }
  const K = /(?:^|\s)Constante\.(?=\s|$)/g;
  if (K.test(t)) { o.tipo = o.tipo ? o.tipo + (/constante/i.test(o.tipo) ? '' : ', constante') : 'Constante'; t = t.replace(K, ' ').replace(/\s{2,}/g, ' '); }
  o.resto = t.trim();
  o.que = p.que != null && String(p.que).trim() ? String(p.que).trim() : o.resto;
  return o;
}
/* a power's cost and Initiative, as the book gives them when they are not a number («1-5», «variable», «Ini –2 – el coste de Poder») */
const costeTxt = p => { const t = String(p.coste == null ? '' : p.coste).trim(), n = numv(t); return n || !t || t === '0' ? n + (n === 1 ? ' punto' : ' puntos') : /variable/i.test(t) ? 'Coste variable' : t + ' puntos'; };
const iniTxt = p => { const t = String(p.ini == null ? '' : p.ini).trim(); return !t || /^[-+−]?\d+$/.test(t) ? sgn(numv(t)) : /^n\/?a$/i.test(t) ? 'n/a' : t; };
/* the first sentence of a text, cut at a word if it is too long */
function resumenDe(t, max) {
  max = max || 170;
  const m = /^[\s\S]+?[.!?](?=\s|$)/.exec(t);
  let s = (m ? m[0] : t).trim();
  if (s.length > max) { const k = s.lastIndexOf(' ', max - 1); s = s.slice(0, k > max * 0.6 ? k : max - 1).replace(/[\s,;:.]+$/, '') + '…'; }
  return s;
}
function pjCriatura(content, pj, id, ayuda) {
  const c = datosDe(pj), total = numv(c.poder), poder = poderDe(pj), perdido = perdidoDe(pj), can = canWrite();
  const sec = (k, cls, t, nodes) => h('section', { class: 'sh-sec ' + cls, 'aria-labelledby': k }, [shH(k, t)].concat(nodes.filter(Boolean)));
  const aura = auraNow(), rs = resistencias(Object.assign({}, pj, { poder: poder > 0 ? { reino: c.reino || 'magica', puntos: poder } : null }), { hab: [], arts: {} }, aura);
  const res = rs.find(r => r.k === 'poder');
  const rail = h('div', { class: 'sheet-rail' }), main = h('div', { class: 'sheet-main' });
  const car = pj.car || {}, mg = magiaCriatura(pj), tam = numv(pj.tam) + mg.tam;   // mg: what the spells on it change
  // Characteristics (Cunning for an animal), in the pairs of the book
  rail.appendChild(sec('sh-car', 's-car', 'Características', [h('div', { class: 'chars sh-chars' }, CHARS.map(n => {
    const m = numv(mg.car[n]), v = numv(car[n]) + m;
    return h('div', { title: m ? sgn(numv(car[n])) + ' de su ficha y ' + sgn(m) + ' de los hechizos' : null }, [h('div', { class: 'l', text: n === 'Inteligencia' && c.animal ? 'Astucia' : n }), h('div', { class: 'v' + (v < 0 ? ' neg' : ''), text: sgn(v) }), h('div', { class: 'd', text: '' })]);
  }))]));
  // the state: Power, Magic Resistance, the Reserve of Power and its rest, Size, age and Confidence
  const rec = recuperacionDe(c, poder, aura), completa = rec ? rec.horas : 24, noRecupera = 'Aquí no recupera Poder descansando' + (rec && rec.porque && !auraOculta() ? ' (' + rec.porque + ')' : '') + '.';
  const reservaTxt = h('span', { text: '' }), dibujaReserva = () => { const r = reservaDe(S.pj[id] || pj); reservaTxt.textContent = r + ' de ' + poder; };
  const res_ = [];
  if (poder > 0) {
    dibujaReserva();
    if (can) {
      const horas = inp('1', () => {}, { type: 'number', inputmode: 'numeric', min: '0', style: 'width:5em', 'aria-label': 'Horas de descanso' });
      const ponla = n => { saveHurt(id, { reserva: Math.max(0, Math.min(poder, n)) }); dibujaReserva(); };
      res_.push(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Pasan ', horas, ' horas']),
        h('button', { type: 'button', class: 'btn ghost', onclick: () => { const g = completa ? recupera(poder, horas.value, completa) : 0; ponla(reservaDe(S.pj[id] || pj) + g); toast(completa ? 'Recupera ' + g + (g === 1 ? ' punto' : ' puntos') + ' de Poder.' : noRecupera); } }, 'Descansar'),
        h('button', { type: 'button', class: 'btn ghost', onclick: () => { const r0 = reservaDe(S.pj[id] || pj), g = completa ? recupera(poder, 24, completa) : 0; ponla(r0 + g); toast(r0 + g >= poder ? 'Reserva de Poder al máximo (un día entero).' : completa ? 'En un día recupera ' + g + (g === 1 ? ' punto' : ' puntos') + ' de Poder.' : noRecupera); } }, 'Pasa un día')]));
      res_.push(h('p', { class: 'fh', text: rec ? (auraOculta() ? 'Cuánto tarda en recuperar la Reserva de Poder depende del aura del lugar, que sabe el máster.' : rec.txt) : 'La mayoría de las veces, la Reserva de Poder se recupera (hasta alcanzar la Puntuación de Poder) en el transcurso de un día. A menos que se indique lo contrario, la Reserva se va recuperando a un ritmo constante, de forma que una criatura que tenga una Puntuación de Poder de 25 ganará un punto cuando pase algo menos de una hora. Si la reserva de la criatura se recupera de distinta forma, se indicará en su descripción.' }));
    }
  }
  const filas = [];
  if (c.reino) filas.push({ l: 'Poder ' + REINO_NOM[c.reino], n: [c.forma, perdido ? 'de ' + total + ', ha perdido ' + perdido : ''].filter(Boolean).join(' · '), v: String(poder), neg: perdido > 0 });
  else filas.push({ l: 'Criatura mundana', s: 'sin Poder' });
  if (res) filas.push({ l: 'Resistencia Mágica', n: auraOculta() ? 'con el aura' : res.mod ? poder + ' ' + sgn(res.mod) + ' por el aura ' + auraTxt(aura.tipo, aura.nivel).toLowerCase() : '', v: String(res.total) });
  if (poder > 0) filas.push({ l: 'Reserva de Poder', v: reservaTxt });
  filas.push({ l: 'Tamaño', v: sgn(tam) });
  if (c.edad && !/^n\/?a$/i.test(String(c.edad).trim())) filas.push({ l: 'Edad', v: String(c.edad) });
  if (c.confianza !== '' && c.confianza != null) filas.push({ l: 'Confianza', v: String(c.confianza) });
  const dom = id ? domaDeCria(id) : null;   // (tamed in a season: doma.js)
  if (dom) filas.push({ l: 'Domada', n: S.pj[dom.por] ? ['Leal a ', h('a', { href: '#pj--' + dom.por, text: S.pj[dom.por].nombre })] : 'Leal a alguien', v: dom.leal ? sgn(dom.leal) : '+0' });
  rail.appendChild(h('section', { class: 'sh-sec s-est', 'aria-label': 'Poder, Resistencia Mágica y Reserva' }, [ledger('sh-est', filas)].concat(res_, confianzaBloque(pj, id, c, can),
    c.poderes.length && id ? [h('a', { class: 'vd-more', href: '#pj--' + id + '--poderes', text: (c.poderes.length === 1 ? 'Su poder' : 'Sus ' + c.poderes.length + ' poderes') + ', en la pestaña Poderes' })] : [])));
  if (ayuda && ayuda.hurt && S.pj[id]) rail.appendChild(ayuda.hurt(S.pj[id], id));
  // personality: «Leal +2, Feroz* +1» as a ledger (a text that does not read so, as it is)
  const rasgos = String(c.rasgos || '').trim();
  if (rasgos) {
    const l = rasgos.split(/\s*[,;]\s*/).map(x => /^(.+?)\s*([+\-−]\s*\d+)$/.exec(x)).filter(Boolean);
    rail.appendChild(sec('sh-pers', 's-pers', 'Personalidad', [l.length && l.length === rasgos.split(/\s*[,;]\s*/).length
      ? ledger('sh-pers', l.map(m => { const v = numv(m[2].replace(/[−\s]/g, x => (x === '−' ? '-' : ''))); return { l: m[1], v: sgn(v), neg: v < 0 }; }))
      : h('p', { text: rasgos })]));
  }
  const rasMag = rasgosEf(Object.assign({}, pj, { personalidad: [] }));   // the Traits a spell gives it
  if (rasMag.length) rail.appendChild(sec('sh-pers2', 's-pers', 'Rasgos por hechizos', [ledger('sh-pers2', rasMag.map(t => ({ l: t.n, v: sgn(t.v), neg: t.v < 0, title: t.de.join(', ') })))]));
  // Qualities, Virtues and Flaws: one line for each of its parts («Cualidades: …. Virtudes: ….»)
  if (partesFicha(c.cualidades, c.ataques).ficha.length) {
    const partes = partesFicha(c.cualidades, c.ataques).ficha;
    rail.appendChild(sec('sh-cual', 's-vd', 'Cualidades, Virtudes y Defectos', partes.map(([l, t]) => h('p', { class: 'cr-cual' }, [l ? h('b', { text: l + ': ' }) : null, t].filter(Boolean)))));
  }
  // abilities, by category like a character's
  if (c.habilidades.length) {
    const grupos = {};
    c.habilidades.forEach(x => { const g = CAT_OF[tkey(x.n)] || catOficio(x.n) || 'Otras'; (grupos[g] = grupos[g] || []).push(x); });
    const orden = ABIL_CATS.filter(g => grupos[g]).concat(Object.keys(grupos).filter(g => !ABIL_CATS.includes(g)));
    main.appendChild(sec('sh-hab', 's-hab', 'Habilidades', [h('div', { class: 'abil' }, orden.map(g => h('section', null, [h('h4', { text: g })].concat(grupos[g].slice().sort((a, b) => String(a.n).localeCompare(String(b.n), 'es'))
      .map(x => h('div', null, [h('span', null, [x.n, x.esp ? h('em', { text: ' (' + x.esp + ')' }) : null].filter(Boolean)), h('span', { class: 'ab-r' }, h('b', { text: String(numv(x.v)) }))]))))))]));
  }
  const extra = [['Reputaciones', c.reputaciones], ['Equipo', equipoFicha(c)], ['Vis', c.vis], ['Vínculo', c.vinculo], ['Apariencia', c.apariencia]].filter(x => String(x[1] || '').trim());
  if (extra.length) main.appendChild(sec('sh-desc', 's-desc', 'Descripción', extra.map(([t, v]) => h('p', null, [h('b', { text: t + ': ' }), v]))));
  content.appendChild(h('div', { class: 'sheet sheet-cr' }, h('div', { class: 'sheet-in' }, [rail, main])));
  if (!total && !c.ataques.length && !c.poderes.length) content.appendChild(h('p', { class: 'note', text: 'Ficha sin datos: pulsa «Editar criatura» para rellenarla.' }));
}

/* the Powers tab: the Might score with the points it has lost (a spell that harms Might, Perdo Vim: «Restar puntos» takes them,
   kept apart in pj.poderPerdido so they can be given back), the Reserve, and each power summed up with «Leer completo» */
function pjCriaturaPoderes(content, pj0, id) {
  const caja = h('div', { class: 'sheet sheet-cr' });
  content.appendChild(caja);
  const dib = () => {
    const pj = S.pj[id] || pj0, c = datosDe(pj), total = numv(c.poder), poder = poderDe(pj), perdido = perdidoDe(pj), can = canWrite();
    const rail = h('div', { class: 'sheet-rail' }), main = h('div', { class: 'sheet-main' });
    if (total > 0) {
      const nodos = [ledger('sh-est', [{ l: 'Puntuación de Poder', n: perdido ? 'de ' + total + ', ha perdido ' + perdido : c.forma || '', v: String(poder), neg: perdido > 0 },
        { l: 'Reserva de Poder', v: reservaDe(pj) + ' de ' + poder }])];
      if (can) {
        const n = inp('', () => {}, { type: 'number', inputmode: 'numeric', min: '1', style: 'width:6em', 'aria-label': 'Puntos de Poder que pierde' });
        const restar = () => {
          const k = Math.trunc(numv(n.value));
          if (k <= 0) { falta(n, 'Escribe cuántos puntos de Poder pierde.'); return; }
          const nuevo = Math.min(total, perdido + k);
          saveHurt(id, { poderPerdido: nuevo });
          toast('Pierde ' + (nuevo - perdido) + (nuevo - perdido === 1 ? ' punto' : ' puntos') + ' de Poder: le ' + (total - nuevo === 1 ? 'queda 1' : 'quedan ' + (total - nuevo)) + '.');
          dib();
        };
        n.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); restar(); } });
        nodos.push(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Puntos ', n]), h('button', { type: 'button', class: 'btn', onclick: restar }, 'Restar puntos'),
          perdido ? h('button', { type: 'button', class: 'btn ghost', onclick: () => { saveHurt(id, { poderPerdido: 0 }); toast('Recupera ' + (perdido === 1 ? 'el punto' : 'los ' + perdido + ' puntos') + ' de Poder.'); dib(); } }, perdido === 1 ? 'Devolver el punto' : 'Devolver los ' + perdido) : null].filter(Boolean)));
      }
      nodos.push(h('p', { class: 'sh-aside', text: 'Para los hechizos que dañan el Poder (Perdo Vim): los puntos se restan de su Puntuación de Poder, y con ella bajan la Resistencia Mágica, la Penetración de sus poderes y el máximo de la Reserva.' }));
      rail.appendChild(h('section', { class: 'sh-sec s-est', 'aria-labelledby': 'cr-pt' }, [shH('cr-pt', c.reino ? 'Poder ' + REINO_NOM[c.reino] : 'Poder')].concat(nodos)));
    }
    if (c.poderes.length) {
    const lista = h('ul', { class: 'cr-pods' });
    c.poderes.forEach(p => {
      const coste = numv(p.coste), pen = poder - 5 * coste + numv(c.penBono), P = partesPoder(p, c.crea);
      const usa = h('button', { type: 'button', class: 'btn ghost', disabled: !can || null }, coste ? 'Usar (−' + coste + ')' : 'Usar');
      usa.addEventListener('click', () => {
        const r = reservaDe(S.pj[id] || pj);
        if (coste > r) { toast('Le faltan puntos: la Reserva tiene ' + r + ' y el poder cuesta ' + coste + '.'); return; }
        saveHurt(id, { reserva: r - coste }); destello(usa, 'hechizo'); setTimeout(dib, 350);
        toast(p.n + ': gasta ' + coste + ' (le quedan ' + (r - coste) + '). Penetración ' + fmt(pen) + '.');
      });
      const datos = [P.tipo, P.coste ? 'Coste: ' + P.coste : costeTxt(p), 'Ini ' + iniTxt(p), p.forma, poder > 0 ? 'Penetración ' + fmt(pen) : ''].filter(Boolean).join(' · ');
      const ado = [P.alc ? 'Alcance ' + P.alc : '', P.dur ? 'Duración ' + P.dur : '', P.obj ? 'Objetivo ' + P.obj : '', P.dis].filter(Boolean).join(' · ');
      const corto = resumenDe(P.que), entero = P.resto || P.que;
      lista.appendChild(h('li', { class: 'cr-pod' }, [
        h('div', { class: 'cr-pod-h' }, [h('b', { text: p.n }), can ? usa : null].filter(Boolean)),
        h('p', { class: 'cr-pod-d', text: datos }),
        ado ? h('p', { class: 'cr-pod-d', text: ado }) : null,
        corto ? h('p', { class: 'cr-pod-r', text: corto }) : null,
        entero && entero !== corto ? h('details', null, [h('summary', null, 'Leer completo'), ...entero.split(/\n+/).map(x => h('p', { text: x }))]) : null].filter(Boolean)));
    });
      main.appendChild(h('section', { class: 'sh-sec s-pod', 'aria-labelledby': 'sh-pod' }, [shH('sh-pod', 'Poderes'), lista,
        h('p', { class: 'sh-aside', text: 'Penetración: Puntuación de Poder − 5 × coste del poder + Bono de Penetración' + (numv(c.penBono) ? ' (' + sgn(numv(c.penBono)) + ')' : '') + '.' })]));
    } else main.appendChild(h('p', { class: 'note', text: 'Sin poderes.' }));
    caja.replaceChildren(h('div', { class: 'sheet-in' }, [rail, main]));
  };
  dib();
}

/* ---------------------------------------------------------------- the editor */
/* A page, as the creation of a character or of a creature (the same sections and the bar at the bottom), not a window.
   id: the creature to edit (#pj--{id}--editar), or null: a new one, over the creation page it was asked from; base: for a new one, a
   creature or beast of the book to start from (bestiariodatos.js); opts, for a new one from «Nuevo personaje» / «Nuevo PNJ» (nuevo.js):
   { pnj, papel ('magus', 'companero' o 'grog'), ser ('animal' o el reino) }: a PNJ is born unpublished, the templates are only those of
   that kind and only the rules of its realm are offered. One that exists is saved as it changes (autoguardado.js) */
function viewCriatura(id, base, opts) {
  const orig = id ? S.pj[id] : null;
  opts = (!id && opts) || {};
  const seccion = (orig ? orig.pnj : opts.pnj) ? ['PNJ', '#pnj'] : orig ? seccionPj(orig) : ['Personajes', '#personajes'];
  const titulo = orig ? 'Editar ' + orig.nombre : opts.pnj ? 'Nuevo PNJ: ' + (opts.ser === 'animal' ? 'animal' : 'criatura') : opts.ser === 'animal' ? 'Nuevo animal' : 'Nueva criatura';
  page.replaceChildren(sagaCrumbs(orig ? [seccion, [orig.nombre, '#pj--' + id], ['Editar', null]] : [seccion, [titulo, null]]));
  if (id && !orig) { page.appendChild(h('h1', { class: 'doc-title', text: S.status === 'ready' || allSeen() ? 'Criatura no encontrada' : 'Cargando…' })); const n = statusNote(); if (n) page.appendChild(n); return; }
  page.appendChild(h('h1', { class: 'doc-title', text: titulo }));
  if (!canWrite()) { page.appendChild(statusNote() || h('p', { class: 'note', text: 'No tienes permiso para guardar cambios.' })); return; }
  if (id && !esMio(id)) { page.append(h('p', { class: 'note', text: 'Solo cambias tus personajes: este es de otra persona.' }), h('p', null, h('a', { class: 'btn', href: '#pj--' + id, text: 'Volver a la ficha' }))); return; }
  const src = base ? JSON.parse(JSON.stringify({ nombre: base.nombre, concepto: base.concepto || '', tam: base.tam, car: base.car, criatura: base.c, notas: (base.c && base.c.notas) || '' })) : orig;
  const c = datosDe(src || {}), car = Object.assign({}, (src && src.car) || {});
  if (opts.ser === 'animal' && !base) c.animal = true;
  if (opts.papel) c.papel = opts.papel;
  const reinos = opts.ser ? [opts.ser] : c.crea && c.crea.reino === 'animal' || (c.animal && !c.reino) ? ['animal'] : ['magica', 'feerica', 'infernal', 'divina'];
  const d = { nombre: src ? src.nombre : '', concepto: src ? src.concepto || '' : '', tam: src ? numv(src.tam) : 0, c: c, car: car };
  if (base && src.notas) d.notas = src.notas;
  let auto = null;
  const num = (get, set, l) => inp(String(get() == null || get() === '' ? '' : get()), v => set(v === '' ? '' : Number(v)), { type: 'number', inputmode: 'numeric', 'aria-label': l });
  const cero = (o, k, l) => num(() => o[k], v => { o[k] = v === '' ? 0 : v; }, l);
  // a figure that some books do not give as a number («n/a», «variable», «1-5»): a number is kept as one, the rest as it is written
  const cifraLibre = (o, k, l) => inp(o[k] == null ? '' : String(o[k]), v => { const t = v.trim(); o[k] = t === '' ? 0 : /^[-+−–]?\d+$/.test(t) ? Number(t.replace(/[−–]/, '-')) : t; }, { type: 'text', autocomplete: 'off', placeholder: '0', 'aria-label': l });
  const txt = (o, k, ph, l) => inp(o[k] || '', v => { o[k] = v; }, { placeholder: ph, 'aria-label': l });
  const area = (k, ph) => h('textarea', { rows: 3, placeholder: ph, oninput: ev => { c[k] = ev.target.value; } }, c[k] || '');
  const rejilla = (...l) => h('div', { class: 'fgrid' }, l);
  const form = h('form', { class: 'pj-form fx', novalidate: true });
  form.addEventListener('submit', ev => ev.preventDefault());
  const seccionF = (k, t, ...l) => form.appendChild(h('section', { class: 'fs', id: 'fs-' + k }, [h('h3', { text: t }), ...l]));
  // a new one can start from the book's Bestiary; what is written already gives way to it
  if (!id) {
    const escrito = () => !!(String(d.nombre || '').trim() || String(d.concepto || '').trim() || c.ataques.length || c.habilidades.length || c.poderes.length);
    page.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => import('./bestiarioasist.js').then(m => m.plantillaCriatura(e => openCriatura(null, e, opts), escrito(), opts.ser)) }, 'Empezar desde una plantilla'),
      h('span', { class: 'fh', text: base ? 'Plantilla: «' + base.nombre + '» del Bestiario del libro. Cámbiala a tu gusto antes de crearla.' : opts.ser === 'animal' ? 'Una de las bestias del Bestiario del libro.' : opts.ser ? 'Una de las criaturas de su reino del Bestiario del libro.' : 'Una criatura o una bestia del Bestiario del libro.' })]));
  }
  // one that is really a person of the book (Nicolai, Malachi…, added as a creature before they were characters): the master can make it a character
  if (id && S.owner === true) {
    const caja = h('div', { class: 'actions' });
    page.appendChild(caja);
    import('./bestiarioasist.js').then(m => {
      if (!S.pj[id] || !m.esPersona(m.deSaga(id))) return;
      caja.append(h('button', { type: 'button', class: 'btn ghost', onclick: () => convertirEnPersonaje(id, async () => { if (auto) await auto.ya(); }) }, 'Convertir en personaje'),
        h('span', { class: 'fh', text: 'Esta ficha es una persona del libro: como personaje lleva su edad, Decrepitud, Informidad, Confianza, Habilidades, Virtudes y Defectos' + (numv(c.poder) > 0 ? ', su Poder y sus Poderes' : '') + ' en su sitio.' }));
    }).catch(() => {});
  }
  // the creation page with the rules of its realm or of the Bestiary (criaturaasist.js): for this one (what it makes is saved into its
  // sheet), or for a new one, with what is written here
  const conReglas = reino => import('./criaturaasist.js').then(async m => { if (auto) await auto.ya(); m.irACreacion(reino, { id: id, pnj: opts.pnj, papel: c.papel || opts.papel,
    pista: id ? null : m.pistaDe({ nombre: d.nombre, concepto: d.concepto, car: car, tam: d.tam, criatura: c }) }); });
  const conReino = (reino, nom) => h('button', { type: 'button', class: 'btn ghost', onclick: () => conReglas(reino) }, (c.crea && c.crea.reino === reino ? 'Rehacer' : 'Crear') + ' con las reglas del ' + nom);
  const REINO_N = { magica: 'Reino Mágico', feerica: 'Reino Feérico', infernal: 'Reino Infernal', divina: 'Reino Divino', animal: 'Bestiario' };
  page.appendChild(h('div', { class: 'actions' }, reinos.map(k => conReino(k, REINO_N[k]))));

  const nIn = inp(d.nombre, v => { d.nombre = v; }, { placeholder: 'Lobo mágico, Lord Marsyne…' });
  // its photo: of a new one, with the rest; of one that exists, kept as soon as it is chosen (also with the camera of its sheet)
  const ret = {}, fotoBox = h('div', { class: 'w3' });
  const pintaFoto = () => { const p = S.pj[id] || orig; fotoBox.replaceChildren(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Foto' }), conFoto(retratoDe(p, 'img-l'), p.nombre, p.retrato, tipoPj(p), async img => { const ok = await guardaRetrato(id)(img); if (ok) pintaFoto(); return ok; })])); };
  if (id) pintaFoto(); else fotoBox.appendChild(campoImg(ret, 'animal', 'Foto'));
  // its covenant: of one that exists, nothing is written until it is chosen
  const campoAl = () => {
    if (!id) return alianzaDeNueva(d, opts.pnj);
    let antes = orig.lugar || (sitioDe(id, orig).al || {}).n || '';
    const s = selAlianza(antes, async v => {
      if (await (await import('./asignaroles.js')).cambiaDeAlianza(id, v)) d.lugar = antes = v; else s.value = antes;
    });
    return desplegables(h('div', null, field('Alianza', s)));
  };
  seccionF('concepto', 'Concepto', rejilla(field('Nombre', nIn, null, 'req'),
    field('En una frase', txt(d, 'concepto', 'Qué es y qué papel juega'), null, 'w2'), field('Edad', txt(c, 'edad', 'n/a')), campoAl(), fotoBox));
  seccionF('poder', 'Poder', rejilla(field('Reino', sel(REINOS, c.reino || '', v => { c.reino = v; })), field('Puntuación de Poder', num(() => c.poder, v => { c.poder = v; })),
    field('Forma', sel([['', '—']].concat(ARTS_F.map(x => [x, x])), c.forma || '', v => { c.forma = v; })), field('Bono de Penetración', cero(c, 'penBono'))));
  seccionF('car', 'Características', h('div', { class: 'fgrid chars-in' }, CHARS.map(k => field(k, cero(car, k)))), desplegables(h('div', { class: 'fld-tam' }, field('Tamaño', eligeTamano(d.tam, v => { d.tam = v; })))),
    h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: !!c.animal, onchange: ev => { c.animal = ev.target.checked; } }), ' Es un animal: Astucia en vez de Inteligencia, y puede salirse de −5 a +5']));
  // repeating rows: cols, [key, label, 'n' (a number), 'x' (a number or a text), 't' (a text) or 'a' (a long text), placeholder]
  const filas = (cls, lista, vacio, cols) => {
    const cuerpo = h('div', { class: 'rowlist' });
    const ctl = (x, [k, l, tipo, ph]) => (tipo === 'n' ? cero(x, k, l) : tipo === 'x' ? cifraLibre(x, k, l) : tipo === 'a' ? h('textarea', { rows: 2, placeholder: ph, 'aria-label': l, oninput: ev => { x[k] = ev.target.value; } }, x[k] || '') : txt(x, k, ph, l));
    const dib = () => cuerpo.replaceChildren(...[lista.length ? h('div', { class: 'lrow head ' + cls, 'aria-hidden': 'true' }, cols.filter(q => q[2] !== 'a').map(q => h('span', { text: q[1] }))) : null,
      ...lista.map((x, i) => h('div', { class: 'lrow ' + cls }, cols.map(q => { const e = cell(q[1], ctl(x, q)); if (q[2] === 'a') e.classList.add('larga'); return e; })
        .concat([h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar', onclick: () => { lista.splice(i, 1); dib(); } }, '×')]))),
      h('button', { type: 'button', class: 'lnk', onclick: () => { lista.push(Object.assign({}, vacio)); dib(); const f = [...cuerpo.querySelectorAll('.lrow:not(.head)')].pop(); if (f) f.querySelector('input').focus(); } }, '+ Añadir')].filter(Boolean));
    dib();
    return cuerpo;
  };
  seccionF('combate', 'Combate', rejilla(field('Aguante', cero(c, 'aguante')), field('Carga', txt(c, 'carga', '0 (0)')), field('Niveles de Fatiga (o «n/a» si no se cansa)', txt(c, 'fatiga', 'OK, 0/0, −1/−1, −3, −5, Inconsciente'), null, 'w2')),
    h('h4', { text: 'Ataques' }), filas('cr-ata', c.ataques, { n: '', ini: 0, ata: 0, def: 0, dan: 0 }, [['n', 'Ataque', 't', 'Mordisco'], ['ini', 'Iniciativa', 'x'], ['ata', 'Ataque', 'x'], ['def', 'Defensa', 'x'], ['dan', 'Daño', 'x']]));
  seccionF('hab', 'Habilidades', filas('cr-hab', c.habilidades, { n: '', v: 0, esp: '' }, [['n', 'Habilidad', 't', 'Pelea'], ['v', 'Nivel', 'n'], ['esp', 'Especialidad', 't', 'especialidad']]));
  seccionF('poderes', 'Poderes', filas('cr-pdr', c.poderes, { n: '', coste: 0, ini: 0, forma: '', desc: '' }, [['n', 'Poder', 't', 'Aullido terrorífico'], ['coste', 'Coste', 'x'], ['ini', 'Iniciativa', 'x'], ['forma', 'Forma', 't', 'Forma'], ['desc', 'Qué hace', 'a', 'Qué hace']]));
  seccionF('vd', 'Virtudes y personalidad', field('Cualidades, Virtudes y Defectos', area('cualidades', 'Ninguna / Ferocidad, Vigoroso…')),
    rejilla(field('Confianza', txt(c, 'confianza', '1 (3)')), field('Ferocidad (solo animales: cuándo puede gastar Confianza)', txt(c, 'ferocidad', 'cuando está acorralado'), null, 'w2')),
    field('Rasgos de personalidad', area('rasgos', 'Líder +3, Leal +2')), field('Reputaciones', area('reputaciones', 'Ninguna')));
  seccionF('final', 'Toques finales', field('Equipo', area('equipo', 'Ninguno')), field('Vis', area('vis', '4 peones de vis Animal en la cabeza')), field('Apariencia', area('apariencia', 'Cómo se muestra y qué quiere')));

  // a new one is created with its button; one that exists is saved as it changes
  const save = id ? null : h('button', { type: 'button', class: 'btn' }, opts.pnj ? 'Crear PNJ' : 'Crear criatura');
  if (save) save.addEventListener('click', async () => {
    if (!String(d.nombre || '').trim()) { tabs.ir('concepto'); falta(nIn, 'Ponle un nombre.'); return; }
    save.disabled = true;
    if (!await guardaImagen(ret)) { save.disabled = false; return; }
    if (ret.img && ret.img.id) opts = Object.assign({}, opts, { retrato: { id: ret.img.id } });
    const pid = await guardaCriatura(id, d, c, opts);
    if (pid) location.hash = trasCrear(pid); else save.disabled = false;
  });
  const salir = ev => {
    if (cancelaEmbed()) { ev.preventDefault(); return; }
    const m = auto ? auto.alCerrar() : '';
    if (m) { ev.preventDefault(); toast(m); tabs.ir('concepto', nIn); }
  };
  // its parts, as tabs (steps for a new one), as in the editor of characters
  const tabs = montaPestanas({ form: form, pasos: !id, valida: k => (k === 'concepto' && !String(d.nombre || '').trim() ? [nIn, 'Ponle un nombre.'] : null),
    partes: [...form.querySelectorAll(':scope > .fs')].map(s => ({ k: s.id.slice(3), t: s.querySelector('h3').textContent, els: [s] })) });
  const bar = h('div', { class: 'form-bar' }, [...tabs.botones, save, h('a', { class: 'btn ghost', href: id ? '#pj--' + id : seccion[1], text: id ? 'Cerrar' : 'Cancelar', onclick: salir })].filter(Boolean));
  form.appendChild(bar);
  page.appendChild(form);
  document.title = titulo + ' — Europa Mítica';
  if (!id) return;
  auto = autoGuardado({ caja: form, foto: () => JSON.stringify(d), rutas: ['personajes/' + id], cierra: () => { location.hash = '#pj--' + id; },
    valida: () => (!String(d.nombre || '').trim() ? [nIn, 'Ponle un nombre.'] : null),
    guardar: async () => {
      // (someone else deleted it: not made again)
      if (!S.pj[id]) { auto.apaga(); toast('Otra persona lo ha borrado.'); location.hash = seccion[1]; return false; }
      return !!(await guardaCriatura(id, d, c, opts, true));
    },
    // drawn again from what is saved (after «Deshacer»): the same scroll and field
    recargar: () => {
      const y = window.scrollY, campos = () => [...page.querySelectorAll('.pj-form input, .pj-form select, .pj-form textarea, .pj-form button')], i = campos().indexOf(document.activeElement);
      dejaEn(tabs.actual());
      viewCriatura(id);
      window.scrollTo(0, y);
      const f = campos()[i];
      if (f) f.focus({ preventScroll: true });
    } });
  bar.append(auto.deshacer, auto.estado);
}
/* a new creature from one of the book: over the creation page it was asked from */
function openCriatura(id, base, opts) {
  viewCriatura(id, base, opts);
  window.scrollTo(0, 0);
}


/* «Convertir en personaje» of a creature that is a person of the book (bestiarioasist.js, esPersona): asks whether to make a new character
   (the creature stays) or to replace this sheet (the same id, so the games and letters that name it keep working; it keeps its PNJ,
   published, active, portrait and player). antes(): saves what the editor has */
function convertirEnPersonaje(id, antes) {
  const orig = S.pj[id];
  if (!orig) return;
  let modo = 'nueva';
  const opcion = (v, t, sub) => h('label', { class: 'fh', style: 'display:block;margin:.5em 0' }, [h('input', { type: 'radio', name: 'conv-modo', checked: v === modo, onchange: () => { modo = v; } }), ' ', h('b', { text: t }), h('span', { class: 'fh', style: 'display:block;margin-left:1.6em', text: sub })]);
  const go = h('button', { type: 'button', class: 'btn' }, 'Convertir');
  const close = openModal('Convertir en personaje', [h('p', { text: '«' + orig.nombre + '» es una persona del libro: como personaje sale con sus Habilidades, Virtudes y Defectos, edad, Confianza' + (numv((orig.criatura || {}).poder) > 0 ? ', Poder y Poderes' : '') + ' en su sitio. Elige cómo:' }),
    opcion('nueva', 'Crear la ficha de personaje (la criatura se queda)', 'Recomendado: la criatura sigue como está y el personaje es una copia nueva.'),
    opcion('reemplaza', 'Reemplazar esta ficha', 'Mantiene el mismo enlace (partidas, cartas), pero la ficha de criatura deja de existir y no se puede recuperar.')],
    [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', async () => {
    go.disabled = true;
    if (antes) await antes();
    const m = await import('./bestiarioasist.js'), cur = S.pj[id] || orig;
    const d = m.borradorPersona(m.deSaga(id), { origen: 'Convertida de la criatura «' + cur.nombre + '» de la saga.' });
    d.nombre = cur.nombre;
    d.activo = cur.activo !== false;
    if (cur.pnj) d.pnj = true;
    d.publicado = cur.pnj ? false : cur.publicado === true;
    if (modo === 'reemplaza') ['retrato', 'jugador', 'creado'].forEach(k => { if (cur[k] != null && cur[k] !== '') d[k] = cur[k]; });
    if (modo === 'reemplaza' && cur.pnj) d.publicado = cur.publicado === true;
    const pid = modo === 'reemplaza' ? id : newId(cur.nombre);
    const ok = await dbWrite(() => S.db.doc('personajes/' + pid).set(stamp(d, modo !== 'reemplaza')), modo === 'reemplaza' ? 'Ficha convertida en personaje: ' + cur.nombre : 'Personaje creado: ' + cur.nombre);
    if (!ok) { go.disabled = false; return; }
    localPut('pj', pid, d);
    close();
    // (replaced: its editor is at the same address, so the page is asked for again)
    const destino = '#pj--' + pid + '--editar';
    if (location.hash === destino) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = destino;
  });
}

/* the creature as it is saved, and saving it: d { nombre, concepto, tam, car, lugar }, c its data (as datosDe gives it), opts for a new one
   { pnj }. Also the creation pages with the rules of each realm (criaturaasist.js). Gives the id, or null if it could not be saved.
   callado: with no message (an editor that saves as it changes) */
async function guardaCriatura(id, d, c, opts, callado) {
  opts = opts || {};
  const orig = id ? S.pj[id] : null, nombre = String(d.nombre || '').trim();
  const poder = numv(c.poder);
  const crit = { reino: c.reino || '', poder: poder, forma: c.forma || '', animal: !!c.animal, edad: String(c.edad || ''), confianza: c.confianza === '' || c.confianza == null ? '' : String(c.confianza).trim(), ferocidad: String(c.ferocidad || '').trim(), aguante: numv(c.aguante), fatiga: String(c.fatiga || ''), carga: String(c.carga || ''),
    ataques: c.ataques.filter(a => String(a.n || '').trim()), habilidades: c.habilidades.filter(a => String(a.n || '').trim()), poderes: c.poderes.filter(a => String(a.n || '').trim()),
    cualidades: String(c.cualidades || '').trim(), rasgos: String(c.rasgos || '').trim(), reputaciones: String(c.reputaciones || '').trim(), equipo: String(c.equipo || '').trim(), vis: String(c.vis || '').trim(), apariencia: String(c.apariencia || '').trim(), penBono: numv(c.penBono) };
  if (c.crea) crit.crea = c.crea;
  if (c.papel) crit.papel = c.papel;
  if (String(c.vinculo || '').trim()) crit.vinculo = c.vinculo;
  const doc = Object.assign({}, orig || (opts.pnj ? { activo: true, publicado: false, pnj: true } : { activo: true, publicado: S.owner === true }), { nombre: nombre, tipo: 'Criatura', concepto: String(d.concepto || '').trim(), car: d.car, tam: numv(d.tam), criatura: crit, poder: crit.reino && poder > 0 ? { reino: crit.reino, puntos: poder } : null, penBono: crit.penBono });
  if (!orig && opts.retrato) doc.retrato = opts.retrato;
  if (!orig && d.notas) doc.notas = d.notas;   // (of the book's creature it starts from)
  if (d.lugar !== undefined) { if (d.lugar || !doc.pnj) doc.lugar = d.lugar; else delete doc.lugar; }   // (its covenant, only if chosen)
  const pid = id || newId(nombre);
  const ok = await dbWrite(() => S.db.doc('personajes/' + pid).set(stamp(doc, !orig)), callado ? null : id ? 'Criatura guardada' : opts.pnj ? 'PNJ creado: solo lo ves tú hasta que lo publiques' : 'Criatura creada');
  if (!ok) return null;
  localPut('pj', pid, doc);
  if (!orig) avisaEmbed(pid, doc);   // (created in the covenant editor's frame: it goes into the covenant)
  // a PNJ asked for from a game goes into it, as the editor's do (saga/partidas.js)
  TRAS[pid] = null;
  if (!orig && opts.pnj) {
    const m = await import('./partidas.js'), par = m.partidaDelPnj();
    if (par && await m.pnjEnPartida(par, pid, doc, true)) TRAS[pid] = '#master--galeria--' + par;
  }
  return pid;
}
/* where to go once a new one is saved: its sheet, or the game it went into */
const TRAS = {};
const trasCrear = pid => TRAS[pid] || '#pj--' + pid;

export { criasPorDueno, criaturasSorted, datosDe, esCriatura, guardaCriatura, heridasTxt, openCriatura, pjCriatura, trasCrear, pjCriaturaPoderes, poderDe, recupera, reservaDe, viewCriatura };
