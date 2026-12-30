/* Maleficia en la ficha, en la pestaña «Magia» («Realms of Power: The Infernal», cap. 10, pp. 102-104): el lanzamiento de un maleficium para quien tiene un Método (Libertinaje o
   Encantamiento) y un Poder (Consumición, Diablería, Efusión, Maldición, Fantasma o Psicomaquia). Es la misma opción que el hechizo hermético tiene en la
   ficha: tira el dado de estrés con los dados de pifia del aura, compara el Total con el nivel y dice qué pasa al fallar (pifias, Informidad, Jerarquía).
   Las fórmulas son las de la calculadora «Los maleficia: fórmula y fallos» de la guía de maleficios (ricalc_e.js, que da las consecuencias de fallar).
   En la ficha solo se ve lo que se lanza y los botones («Lanzar» y «Diseñar maleficio», que abre el generador de maleficios de generadormagia.js y, con «Usar este nivel»,
   pone en la ficha el Método, el Poder y el Nivel del diseño); el resto va en «Más opciones». */
import { h } from '../base.js';
import { S, tkey } from './state.js';
import { toast } from './core.js';
import { auraNow, veloAura, canWrite, estadoFisico, habAura, habLevel, numv, pjCar, saveHurt, sgn } from './rules.js';
import { estres } from './combate.js';
import { anotaInformidad } from './informidad.js';
import { chk, cifras, fila, mas, num, plegable } from './sobreui.js';
import { tarjetasSel } from './tarjetasel.js';
import { openGeneradorMagia } from '../generadormagia.js';
import { anotaTirada } from './registrotiradas.js';

const METODOS = [['Libertinaje', 'Debauchery', 'Vitalidad'], ['Encantamiento', 'Incantation', 'Comunicación']];
const PODERES = [['Consumición', 'Consumption'], ['Diablería', 'Diablerie'], ['Efusión', 'Effusion'], ['Maldición', 'Malediction'], ['Fantasma', 'Phantasm'], ['Psicomaquia', 'Psychomachia']];
const IC = { Libertinaje: 'm-copa-serpiente', Encantamiento: 'm-boca-fuego', Consumición: 'm-flor-marchita', Diablería: 'm-diablo', Efusión: 'm-tridente', Maldición: 'm-muneco', Fantasma: 'm-espectro', Psicomaquia: 'm-garra-corazon' };
const lvl = (c, par) => Math.max(habLevel(c, par[0]), habLevel(c, par[1]));
const RE_DON_FALSO = /^(the-false-gift|don-falso|el-don-falso)$/;

/* ¿Es infernalista? Tiene algún Método o Poder de maleficia, o el Don Falso: de él depende la Vituperación (crepusculos.js) */
export function infernalista(c, pj) {
  return METODOS.some(m => lvl(c, m) >= 1) || PODERES.some(p => lvl(c, p) >= 1)
    || ((pj && pj.virtudes) || []).concat((pj && pj.defectos) || []).some(x => x && typeof x === 'object' && (RE_DON_FALSO.test(tkey(x.n || '')) || RE_DON_FALSO.test(tkey(x.en || ''))));
}

/* ¿tiene un Método con un Poder? (sale en la pestaña «Magia») */
export const tieneMaleficia = c => METODOS.some(m => lvl(c, m) >= 1) && PODERES.some(p => lvl(c, p) >= 1);

/* the section of the sheet, or null when the character has no Method with a Power */
export function sheetMaleficia(pj, c, id) {
  const mets = METODOS.filter(m => lvl(c, m) >= 1), pods = PODERES.filter(p => lvl(c, p) >= 1);
  if (!mets.length || !pods.length) return null;
  const car = pjCar(pj), an = auraNow(), e = estadoFisico(pj);
  const v = {
    m: mets[0][0], p: pods[0][0], niv: 20, aura: habAura(pj, an.tipo, an.nivel, 'infernal'), dp: 1 + (an.tipo === 'infernal' ? numv(an.nivel) : 0), conf: 0, vis: 0, cer: 0, sac: 0, est: false,
    lore: Math.max(habLevel(c, 'Con. infernal'), habLevel(c, 'Conocimiento del Poder Infernal')), jer: 0
  };
  const velo = veloAura(), veloP = veloAura();   // (the botch dice also tell the aura)
  const out = h('div', { class: 'mg-res', 'aria-live': 'polite' }), info = h('div', { class: 'mp-tot', 'aria-live': 'polite' });
  const total = () => {
    const met = METODOS.find(m => m[0] === v.m), pod = PODERES.find(p => p[0] === v.p), enc = v.m === 'Encantamiento', estacion = v.est && !enc;
    return { met, pod, estacion, t: numv(car[met[2]]) + lvl(c, met) + lvl(c, pod) + v.aura + 3 * v.conf + 2 * (enc ? v.vis : 0) + v.cer + v.sac + (estacion ? v.lore : 0) + e.total };
  };
  const pinta = () => {
    const T = total(), enc = v.m === 'Encantamiento', p = [[T.met[2], numv(car[T.met[2]])], [v.m, lvl(c, T.met)], [v.p, lvl(c, T.pod)], ['Aura', velo.oculta ? 0 : v.aura], ['Confianza', 3 * v.conf], ['Vis', enc ? 2 * v.vis : 0], ['Ceremonia', v.cer], ['Sacrificio', v.sac], ['Conocimiento infernal', T.estacion ? v.lore : 0], ['Heridas y fatiga', e.total]];
    info.replaceChildren(cifras(T.t, v.niv, T.estacion ? null : v.niv - T.t, 'Nivel'), h('p', { class: 'fh', text: p.filter((z, i) => z[1] || i < 3).map(z => z[0] + ' ' + (sgn(z[1]) || '0')).join(' · ') }),
      h('p', { class: 'fh', text: enc ? 'Coste: 1 punto de Confianza.' : 'Coste: un nivel de Fatiga duradero o una herida leve por acción.' }));
  };
  const lanzar = async () => {
    const { fallo, textoFallo } = await import('./ricalc_e.js');
    const T = total(), estacion = T.estacion;
    let d = null, tot = T.t;
    if (!estacion) { d = estres(Math.max(1, v.dp)); tot = d.pifia ? 0 : T.t + d.v; }
    if (d) anotaTirada({ n: 'Maleficium: ' + v.m + ' + ' + v.p, pj: id, d: d, total: tot, fd: v.niv, exito: tot >= v.niv });
    const f = fallo(v.niv, tot, v.jer), ceros = d && d.pifia ? (d.dados || []).filter(n => n === 0).length : 0, informidad = f.pif + ceros;
    const box = h('div', { class: 'mp-res' + (d && d.pifia ? ' mp-pifia' : tot >= v.niv ? ' mp-ok' : '') }, [h('p', { class: 'mp-num' }, [h('b', { text: d && d.pifia ? 'Pifia' : String(tot) }), h('span', { text: (d ? 'Dado ' + d.txt : 'Sin dado') + ' · contra ' + v.niv })]), h('p', { text: textoFallo(v.niv, tot, v.jer) })]);
    const acts = h('div', { class: 'actions' });
    if (informidad && canWrite() && id) {
      const b = h('button', { type: 'button', class: 'btn ghost' }, 'Anotar ' + informidad + (informidad === 1 ? ' punto' : ' puntos') + ' de Informidad');
      b.addEventListener('click', async () => { b.disabled = true; if (!(await anotaInformidad(id, informidad, 'Maleficium fallido (' + v.m + ' + ' + v.p + ')'))) b.disabled = false; });
      acts.appendChild(b);
    }
    // 2 o más Puntos de Informidad de golpe: puede sufrir la Vituperación (RoP: Infernal, p. 95)
    if (informidad >= 2 && id) acts.appendChild(h('button', { type: 'button', class: 'btn', onclick: () => import('./crepusculos.js').then(m => m.openCrepNoHerm(id, 'vit', { pts: informidad, ya: true })) }, 'Resolver la Vituperación'));
    if (v.m === 'Libertinaje' && canWrite() && id) {
      const b = h('button', { type: 'button', class: 'btn ghost' }, 'Pagar el coste: herida leve');
      b.addEventListener('click', () => { const hw = Object.assign({}, (S.pj[id] || pj).heridas || {}); hw.ligera = Math.max(0, Math.round(numv(hw.ligera))) + 1; saveHurt(id, { heridas: hw }); b.disabled = true; toast('Herida leve marcada.'); });
      acts.appendChild(b);
    }
    if (acts.childNodes.length) box.appendChild(acts);
    out.replaceChildren(box);
  };
  const estCk = chk('Ritual de una estación (solo Libertinaje, sin dado)', () => v.est, x => { v.est = x; pinta(); });
  const masOps = mas('Más opciones', [
    velo.campo(num('Aura (bonificación)', v.aura, x => { v.aura = x; pinta(); })), veloP.campo(num('Dados de pifia', v.dp, x => { v.dp = Math.max(0, x); pinta(); }, 0)),
    num('Puntos de Confianza gastados', v.conf, x => { v.conf = Math.max(0, x); pinta(); }, 0), num('Peones de vis (Encantamiento)', v.vis, x => { v.vis = Math.max(0, x); pinta(); }, 0),
    num('Ceremonia (Método de los demás)', v.cer, x => { v.cer = Math.max(0, x); pinta(); }, 0), num('Sacrificio', v.sac, x => { v.sac = Math.max(0, x); pinta(); }, 0),
    num('Jerarquía', v.jer, x => { v.jer = Math.max(0, x); pinta(); }, 0), estCk,
    h('p', { class: 'fh', text: 'Total = Característica del Método (Vitalidad con Libertinaje, Comunicación con Encantamiento) + Método + Poder + aura infernal + Confianza (+3) + vis (+2) + Ceremonia + sacrificio, más el dado de estrés (RoP: Infernal, p. 102). Cada diez niveles que faltan son una pifia y un Punto de Informidad.' })]);
  // el Método y el Poder, en tarjetas; «Diseñar maleficio» abre el generador con ellos y, al usar el nivel, los vuelve a poner aquí
  const arriba = h('div');
  const nivF = num('Nivel', v.niv, x => { v.niv = Math.max(1, x); pinta(); }, 1);
  const elige = (k, x) => { v[k] = x; out.replaceChildren(); dibuja(); };
  const tarjetas = L => L.map(p => ({ v: p[0], n: p[0], ic: IC[p[0]], da: String(lvl(c, p)) }));
  const dibuja = () => { arriba.replaceChildren(tarjetasSel('Método', tarjetas(mets), v.m, x => elige('m', x)), tarjetasSel('Poder', tarjetas(pods), v.p, x => elige('p', x))); pinta(); };
  const disenar = () => openGeneradorMagia('maleficio', { a: v.m, b: v.p, total: total().t, alUsar: (n, d) => {
    if (mets.some(m => m[0] === d.a)) v.m = d.a;
    if (pods.some(p => p[0] === d.b)) v.p = d.b;
    v.niv = n; nivF.querySelector('input').value = String(n); out.replaceChildren(); dibuja();
  } });
  dibuja();
  return plegable(h('section', { class: 'sh-sec s-malef sob', 'aria-labelledby': 'sh-malef' }, [h('h3', { class: 'sh-h', id: 'sh-malef', text: 'Maleficia' }), arriba,
    fila([nivF]), info, fila([h('button', { type: 'button', class: 'btn', disabled: e.fuera ? true : null, title: e.fuera || null, onclick: lanzar }, 'Lanzar'), h('button', { type: 'button', class: 'btn ghost', onclick: disenar }, 'Diseñar maleficio')]), out, masOps]), id, 'maleficia');
}
