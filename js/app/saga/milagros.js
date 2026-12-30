/* Milagros en la ficha, en la pestaña «Magia» («Realms of Power: The Divine», cap. 3, pp. 46-49 y 60-61): rezar por un milagro con la Fe verdadera, o producir un efecto con un Método
   santo (Invocación, Meditación o Pureza) y un Poder (Abjuración, Bendición, Maldición, Intervención, Trascendencia, Comprensión o Maravillas), con la Ceremonia
   de un grupo. Es la misma opción que el hechizo hermético tiene en la ficha. Las guías están en «Guías de milagros» (Ayudas); los Puntos de Fe son los de «Reinos»
   (pj.fe y pj.feGastada). En la ficha solo se ve lo que se pide y el botón (con un Poder santo, también «Diseñar milagro», que abre el generador de milagros de
   generadormagia.js y, con «Usar este nivel», pone en la ficha el Método, el Poder y el Nivel); el resto va en «Más opciones». */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, localPut, openModal, stamp, toast } from './core.js';
import { feDe } from './fe.js';
import { auraNow, veloAura, calc, canWrite, entriesOf, estadoFisico, habAura, habLevel, numv, pjCar, saveHurt, sgn } from './rules.js';
import { estres } from './combate.js';
import { feDisponible } from './reinosregla.js';
import { chk, cifras, fichas, fila, mas, num, plegable } from './sobreui.js';
import { tarjetasSel } from './tarjetasel.js';
import { openGeneradorMagia } from '../generadormagia.js';
import { anotaTirada } from './registrotiradas.js';

// la quinta: la forma judía del Método, que se usa igual (RoP: Divine, p. 139)
const METODOS = [['Invocación', 'Invocation', 'Comunicación', ['Abjuración', 'Bendición', 'Maldición', 'Maravillas'], 'Kabbalah'], ['Meditación', 'Meditation', 'Inteligencia', ['Bendición', 'Intervención', 'Trascendencia', 'Comprensión'], 'Gematria'],
  ['Pureza', 'Purity', 'Vitalidad', ['Abjuración', 'Maldición', 'Intervención', 'Trascendencia'], 'Merkavah']];
const PODERES = [['Abjuración', 'Adjuration'], ['Bendición', 'Blessing'], ['Maldición', 'Malediction'], ['Maldecir', 'Cursing'], ['Intervención', 'Intervention'], ['Trascendencia', 'Transcendence'],
  ['Comprensión', 'Understanding'], ['Maravillas', 'Wonders']];
const IC = { Invocación: 'm-corazon-alado', Meditación: 'm-meditacion', Pureza: 'm-azucena', Abjuración: 'm-palma', Bendición: 'm-bendicion', Maldición: 'm-langosta', Maldecir: 'm-langosta', Intervención: 'm-espada-alada', Trascendencia: 'm-paloma', Comprensión: 'm-lampara-halo', Maravillas: 'm-zarza' };
const COSTE = { Invocación: 'Coste: 1 punto de Confianza o de Fe.', Meditación: 'Una hora de meditación (Vitalidad cada diez minutos contra 6).', Pureza: 'Coste: un nivel de Fatiga duradero o una herida leve.' };
const TRAGEDIA = ['', 'Tragedia menor: una Habilidad a la mitad, un Defecto menor, una herida leve, tres dados de pifia más en todo o un Punto de Deformación.',
  'Tragedia mayor: pierde una Habilidad, un Defecto mayor, una herida grave, una tragedia menor para siempre o un punto de Decrepitud.',
  'Tragedia definitiva: pierde todas las Habilidades sobrenaturales, lo posee una criatura, queda incapacitado o una plaga o guerra azota la región.'];
const lvl = (c, par) => Math.max(habLevel(c, par[0]), habLevel(c, par[1]), par[4] ? habLevel(c, par[4]) : 0);
// el nombre con que lo tiene en la ficha
const nomMet = (c, m) => (Math.max(habLevel(c, m[0]), habLevel(c, m[1])) >= habLevel(c, m[4]) ? m[0] : m[4]);
const DIVINAS = ['Intervención', 'Maravillas', 'Invocación', 'Bendición', 'Maldecir', 'Magia Sagrada', 'Ayuda del Santo', 'Abjuración (divina)', 'Ars Notoria', 'Pureza', 'Trascendencia', 'Comprensión', 'Meditación'];
/* ¿Tiene un Poder santo (un Método, un Poder o una Habilidad milagrosa)? Con solo Fe o una Virtud divina no sufre la Ascensión divina, sino la Informidad normal */
export function poderSanto(c) { return METODOS.some(m => lvl(c, m) >= 1) || PODERES.some(p => lvl(c, p) >= 1) || DIVINAS.some(n => habLevel(c, n) >= 1); }
// las fichas de Oportunidad y Necesidad: el nombre, su cifra y, al pasar el ratón, el texto entero
const cortas = L => L.map(o => Object.assign([o[0], o[1].replace(/\s*\(.*$|:.*$/, ''), sgn(o[0]) || '0'], { ayuda: o[1] }));
const simple = () => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % 10 + 1; };

/* ¿tiene Fe o una Habilidad divina? (sale en la pestaña «Magia») */
export const tieneMilagros = (pj, c) => feDe(pj).v > 0 || METODOS.some(m => lvl(c, m) >= 1) || DIVINAS.some(n => n !== 'Ars Notoria' && habLevel(c, n) >= 1);

/* the section of the sheet, or null when the character has neither Faith nor a divine Ability; ventana: for openMilagros (another title id, not folded) */
export function sheetMilagros(pj, c, id, ventana) {
  const fe = feDe(pj).v, tit = ventana ? 'sh-milagros-v' : 'sh-milagros';
  if (!tieneMilagros(pj, c)) return null;
  const mets = METODOS.filter(m => lvl(c, m) >= 1);
  const sec = h('section', { class: 'sh-sec s-milagros sob', 'aria-labelledby': tit }, [h('h3', { class: 'sh-h', id: tit, text: 'Milagros' })]);
  import('./rdcalc_c.js').then(({ OPORTUNIDAD, NECESIDAD }) => {
    const an = auraNow(), car = pjCar(pj), est = estadoFisico(pj);
    const velo = veloAura();
    let gastados = Math.max(0, numv(pj.feGastada));
    const v = { modo: 'rezar', met: (mets[0] || [])[0], pod: '', niv: 15, tie: 10, nec: -5, pfx: 0, pc: 0, aura: habAura(pj, an.tipo, an.nivel, 'divina'), dp: 1, con: habLevel(c, 'Concentración'),
      estres: false, cerN: 0, cerSuma: 0, lid: false, cerLid: 0, aporte: 0 };
    const podsDe = () => { const m = METODOS.find(x => x[0] === v.met); return m ? PODERES.filter(p => lvl(c, p) >= 1 && m[3].includes(p[0])) : []; };
    const poder = () => { const L = podsDe(); if (!L.some(p => p[0] === v.pod)) v.pod = L.length ? L[0][0] : ''; return L; };
    const info = h('div', { class: 'mp-tot', 'aria-live': 'polite' }), out = h('div', { class: 'mg-res', 'aria-live': 'polite' }), cuerpo = h('div'), campos = h('div');
    // Ceremony (RoP: Divine, p. 36): with a leader, his score says how many join and each adds his own roll; without one, the group adds (sum of scores − people)
    const cerMod = () => v.cerN < 1 ? 0 : (v.lid ? v.aporte : v.aporte + v.cerSuma - (v.cerN + 1));
    const modo = () => v.modo === 'poder' && mets.length;
    const nivel = () => modo() ? v.niv : v.niv + v.tie + v.nec;
    const base = () => {
      const m = METODOS.find(x => x[0] === v.met), p = PODERES.find(x => x[0] === v.pod);
      const nuc = modo() ? (m && p ? numv(car[m[2]]) + lvl(c, m) + lvl(c, p) : 0) + v.aura : (fe > 0 ? fe + v.con : 0) + v.aura;
      return nuc + 3 * v.pfx + 3 * v.pc + cerMod() + (modo() && v.met === 'Pureza' ? 0 : est.total * 0);
    };
    const pinta = () => {
      const b = base(), n = nivel(), m = METODOS.find(x => x[0] === v.met), p = PODERES.find(x => x[0] === v.pod);
      const L = (modo() && m && p ? [[m[2], numv(car[m[2]])], [nomMet(c, m), lvl(c, m)], [p[0], lvl(c, p)]] : [['Fe', fe], ['Concentración', fe > 0 ? v.con : 0]]).concat([['Aura', velo.oculta ? 0 : v.aura], ['Puntos de Fe', 3 * v.pfx], ['Confianza', 3 * v.pc], ['Ceremonia', cerMod()]]);
      info.replaceChildren(cifras(b, n, n - b, 'Nivel'), h('p', { class: 'fh', text: L.filter((z, i) => z[1] || i < 2).map(z => z[0] + ' ' + (sgn(z[1]) || '0')).join(' · ') }),
        h('p', { class: 'fh', text: modo() ? COSTE[v.met] : 'Coste: 1 Punto de Fe' + (fe > 0 ? ' (hoy le quedan ' + feDisponible(fe, gastados) + ' de ' + fe + ')' : '') + '.' }));
    };
    const dado = () => modo() && !v.estres ? { v: simple(), pifia: false, txt: String(0), dados: [], simple: true } : estres(Math.max(1, v.dp));
    const lanza = () => {
      const b0 = base(), niv = nivel(), d = dado(), total = d.pifia ? 0 : b0 + d.v, ceros = d.pifia ? (d.dados || []).filter(n => n === 0).length : 0;
      anotaTirada({ n: modo() ? 'Poder santo' : 'Milagro', pj: id, d: d, tipo: d.simple ? 'simple' : 'estres', total: total, fd: niv, exito: total >= niv });
      let res;
      if (!modo()) res = total >= niv ? 'Alcanza el nivel: se concede el milagro (la última palabra es del narrador).' : 'No alcanza: el narrador puede dar una ayuda menor, pero no está obligado.';
      else {
        const efec = fe > 0 ? Math.max(total, fe * 10) : total, falta = niv - efec;
        res = total >= niv ? 'El efecto se produce.' : 'No se produce. ' + (falta <= 0 ? 'Sin tragedia: su Fe ' + fe + ' × 10 = ' + fe * 10 + ' cubre el nivel.' : TRAGEDIA[falta <= 10 ? 1 : falta <= 20 ? 2 : 3]);
      }
      const box = h('div', { class: 'mp-res' + (d.pifia ? ' mp-pifia' : total >= niv ? ' mp-ok' : '') }, [h('p', { class: 'mp-num' }, [h('b', { text: d.pifia ? 'Pifia' : String(total) }), h('span', { text: 'Dado ' + (d.simple ? d.v : d.txt) + ' · contra ' + niv })]), h('p', { text: res })]);
      if (d.pifia) box.appendChild(h('p', { class: 'note warn', text: (ceros === 1 ? 'Una pifia' : ceros + ' pifias') + ': ' + (fe > 0 ? 'pierde sus Puntos de Fe ' + ceros + (ceros === 1 ? ' semana' : ' semanas') : 'no se atiende ninguna oración suya ' + ceros + (ceros === 1 ? ' mes' : ' meses')) + ' y puede haber una tragedia de soberbia.' }));
      const acts = h('div', { class: 'actions' });
      // 2 o más ceros: 2 o más Puntos de Informidad de golpe, y con un Poder santo, la Ascensión divina (RoP: Divine, p. 63)
      if (ceros >= 2 && id && poderSanto(c)) acts.appendChild(h('button', { type: 'button', class: 'btn', onclick: () => import('./crepusculos.js').then(m => m.openCrepNoHerm(id, 'asc', { pts: ceros, ya: false })) }, 'Resolver la Ascensión divina'));
      const usa = (modo() && v.met !== 'Invocación' ? 0 : 1) + v.pfx;
      if (fe > 0 && usa > 0 && canWrite() && id) {
        const b = h('button', { type: 'button', class: 'btn ghost' }, 'Gastar ' + usa + (usa === 1 ? ' Punto de Fe' : ' Puntos de Fe'));
        b.addEventListener('click', async () => {
          gastados = Math.min(fe, Math.max(0, numv((S.pj[id] || pj).feGastada)));   // (also what was spent from the sheet)
          if (feDisponible(fe, gastados) < usa) { toast('No le quedan tantos Puntos de Fe hoy.'); return; }
          b.disabled = true;
          const patch = { feGastada: gastados + usa };
          const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(patch)), 'Puntos de Fe gastados');
          if (ok) { localPut('pj', id, Object.assign({}, S.pj[id], patch)); gastados += usa; pinta(); toast('Quedan ' + feDisponible(fe, gastados) + ' de ' + fe + ' Puntos de Fe hoy.'); } else b.disabled = false;
        });
        acts.appendChild(b);
      }
      if (modo() && v.met === 'Pureza' && canWrite() && id) {
        const b = h('button', { type: 'button', class: 'btn ghost' }, 'Pagar el coste: herida leve');
        b.addEventListener('click', () => { const hw = Object.assign({}, (S.pj[id] || pj).heridas || {}); hw.ligera = Math.max(0, Math.round(numv(hw.ligera))) + 1; saveHurt(id, { heridas: hw }); b.disabled = true; toast('Herida leve marcada.'); });
        acts.appendChild(b);
      }
      if (acts.childNodes.length) box.appendChild(acts);
      out.replaceChildren(box);
    };
    const dibuja = () => {
      poder();
      const elige = (k, x) => { v[k] = x; out.replaceChildren(); dibuja(); };
      const principal = modo() ? [tarjetasSel('Método', mets.map(m => ({ v: m[0], n: nomMet(c, m), ic: IC[m[0]], da: String(lvl(c, m)) })), v.met, x => elige('met', x)), podsDe().length ? tarjetasSel('Poder', podsDe().map(p => ({ v: p[0], n: p[0], ic: IC[p[0]], da: String(lvl(c, p)) })), v.pod, x => elige('pod', x)) : h('p', { class: 'note', text: 'No tiene ningún Poder que use este Método.' }), fila([num('Nivel', v.niv, x => { v.niv = Math.max(1, x); pinta(); }, 1)])]
        : [fichas('Oportunidad', cortas(OPORTUNIDAD), v.tie, x => elige('tie', x)), fichas('Necesidad', cortas(NECESIDAD), v.nec, x => elige('nec', x)), fila([num('Nivel que se pide', v.niv, x => { v.niv = Math.max(1, x); pinta(); }, 1)])];
      const ops = [velo.campo(num('Aura (bonificación)', v.aura, x => { v.aura = x; pinta(); }))];
      if (!modo()) ops.push(num('Concentración', v.con, x => { v.con = x; pinta(); }));
      if (modo() && v.met === 'Invocación') ops.push(chk('Dado de estrés: mandar en vez de pedir', () => v.estres, x => { v.estres = x; pinta(); }));
      ops.push(num('Dados de pifia', v.dp, x => { v.dp = Math.max(0, x); pinta(); }, 0), num('Puntos de Fe de más (+3)', v.pfx, x => { v.pfx = Math.max(0, x); pinta(); }, 0), num('Puntos de Confianza (+3)', v.pc, x => { v.pc = Math.max(0, x); pinta(); }, 0),
        num('Ceremonia: personas que se unen', v.cerN, x => { v.cerN = Math.max(0, x); pinta(); }, 0), num('Ceremonia: suma de la de todos', v.cerSuma, x => { v.cerSuma = Math.max(0, x); pinta(); }, 0),
        chk('Con líder', () => v.lid, x => { v.lid = x; pinta(); }), num('Ceremonia del líder (cuántos suman)', v.cerLid, x => { v.cerLid = Math.max(0, x); pinta(); }, 0),
        num('Lo que suman los demás (' + (modo() ? 'Característica + Método + Poder' : 'Fe + Concentración') + ')', v.aporte, x => { v.aporte = Math.max(0, x); pinta(); }, 0),
        h('p', { class: 'fh', text: modo() ? 'Total = Característica del Método (Comunicación, Inteligencia o Vitalidad) + Método + Poder + aura, y un dado simple (RoP: Divine, p. 46). Si no llega, hay una tragedia de soberbia; la Fe verdadera × 10 puede sustituir al Total para evitarla.'
          : 'Total = Fe verdadera + Concentración + aura + Puntos de Fe y Confianza (+3 cada uno), y el dado de estrés contra el nivel con la Oportunidad y la Necesidad (RoP: Divine, pp. 60-61).' }));
      const botones = [h('button', { type: 'button', class: 'btn', onclick: lanza }, modo() ? 'Lanzar' : 'Rezar')];
      if (modo()) botones.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => openGeneradorMagia('milagro', { a: v.met, b: v.pod, total: base(), alUsar: (n, d) => {
        if (mets.some(m => m[0] === d.a)) v.met = d.a;
        v.pod = d.b; v.niv = n; out.replaceChildren(); dibuja();
      } }) }, 'Diseñar milagro'));
      campos.replaceChildren(...principal, info, fila(botones), out, mas('Más opciones', ops));
      pinta();
    };
    if (mets.length) { const que = h('div'), pon = () => que.replaceChildren(tarjetasSel('Qué hace', [{ v: 'rezar', n: 'Rezar por un milagro', ic: 'm-oracion' }, { v: 'poder', n: 'Usar un Poder santo', ic: 'm-manos-luz' }], v.modo, x => { v.modo = x; out.replaceChildren(); pon(); dibuja(); })); if (!fe) v.modo = 'poder'; pon(); sec.appendChild(que); }
    sec.append(campos);
    dibuja();
  });
  return ventana ? sec : plegable(sec, id, 'milagros');
}

/* the same roll in a window of its own (the «Milagros» row of the sheet) */
export function openMilagros(id) {
  const pj = S.pj[id];
  const sec = pj && sheetMilagros(pj, calc(pj, entriesOf(id)), id, true);
  if (!sec) return;
  const close = openModal('Milagros · ' + pj.nombre, [sec], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}
