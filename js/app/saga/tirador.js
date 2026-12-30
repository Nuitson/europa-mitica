/* El lanzador de dados, el mismo en toda la web: el de la presentación (saga/mesa.js), la ficha y el modo de combate.
   - abreTirada: con una Característica elegida, pulsar el total que sale junto a una Habilidad lo abre con todo sumado; se
     eligen el dado (de estrés o simple), la especialidad, otro modificador y las Virtudes y Defectos que valgan según la
     situación (virtudesficha.js), y se tira.
   - resultado: cómo se enseña lo que sale (el total en grande y los dados), también en los hechizos (magiaasist.js) y en los
     movimientos de combate (modocombate.js).
   Con una partida en curso, todo queda en «Tiradas» (registrotiradas.js). */
import { h } from '../base.js';
import { S, tkey } from './state.js';
import { openModal } from './core.js';
import { auraNow, auraOculta, calc, entriesOf, estadoFisico, habAura, habLevel, numv, pjCar, sgn } from './rules.js';
import { habReino } from '../creation/rules.js';
import { habMagica } from './virtudesjuego.js';
import { estres } from './combate.js';
import { cargar, entradaDe, usoSinNivel } from './habilidades.js';
import { anotaTirada } from './registrotiradas.js';

const DADO = '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><path d="M10 1.5 18 8v4l-8 6.5L2 12V8Z M10 1.5 5.5 11h9Z M2 12l3.5-1 4.5 7.5 4.5-7.5 3.5 1" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';

/* the Characteristics by their initials, for their round buttons */
export const CAR_INI = { Inteligencia: 'In', Percepción: 'Pe', Fuerza: 'Fu', Vitalidad: 'Vi', Presencia: 'Pr', Comunicación: 'Co', Destreza: 'De', Rapidez: 'Ra' };
const menos = v => String(v).replace('-', '−');

/* lo que ha salido. o: { total, pifia, dado (texto), exito (true | false | null), dice (qué pasa) } */
export function resultado(o) {
  return h('div', { class: 'tir-res' + (o.pifia ? ' pifia' : o.exito === true ? ' exito' : o.exito === false ? ' fallo' : '') }, [
    h('strong', { class: 'tir-tot', text: o.pifia ? 'Pifia' : menos(o.total) }),
    h('span', { class: 'tir-que' }, [o.dice ? h('b', { text: o.dice }) : null, o.dado ? h('small', { text: 'dado ' + o.dado }) : null])]);
}

/* lo que suma una tirada de Característica + Habilidad (sin Habilidad, hab vacía), con el malus por heridas y fatiga */
export function partesHab(pj, c, car, hab) {
  const L = [];
  if (car) L.push([car, numv(pjCar(pj)[car])]);
  if (hab) {
    L.push([hab, habLevel(c, hab)]);
    const mg = habMagica(pj, hab).v, r = habReino(pj, hab), a = auraNow(), av = r ? habAura(pj, a.tipo, a.nivel, r) : 0;
    if (mg) L.push(['hechizos', mg]);
    if (av) L.push(['aura', av, auraOculta()]);   // (true: it counts, but only the master knows it)
  }
  const m = estadoFisico(pj).total;
  if (m) L.push(['heridas y fatiga', m]);
  return L;
}
export const sumaDe = L => L.reduce((s, x) => s + numv(x[1]), 0);
/* the sum that is shown: without the aura while it is not known */
export const sumaVista = L => sumaDe(L.filter(x => !x[2]));

export function abreTirada(id, car, hab) {
  if (!S.pj[id]) return;
  const pj0 = S.pj[id], c0 = calc(pj0, entriesOf(id)), hb = hab ? c0.hab.find(x => tkey(x.n) === tkey(hab)) : null, espN = hb && String(hb.esp || '').trim();
  const otro = h('input', { type: 'number', inputmode: 'numeric', class: 'ms-mod', placeholder: '±' });
  const linea = h('p', { class: 'tir-suma' }), out = h('div', { 'aria-live': 'polite' });
  const pulsado = b => b.getAttribute('aria-pressed') === 'true';
  // the die: a stress one unless the book rolls this Ability with a simple one
  let tocado = false;
  const dadoTxt = h('span'), dado = h('button', { type: 'button', class: 'tir-op' }, [h('span', { class: 'tir-ic', html: DADO }), dadoTxt]);
  const ponDado = on => { dado.setAttribute('aria-pressed', String(on)); dadoTxt.textContent = on ? 'Dado de estrés' : 'Dado simple'; };
  const porLibro = () => { const en = hab ? entradaDe(hab, hb ? hb.cat : '') : null; ponDado(!(en && en.dado === 'simple')); };
  dado.addEventListener('click', () => { tocado = true; ponDado(!pulsado(dado)); });
  porLibro();
  cargar().then(() => { if (!tocado) porLibro(); }).catch(() => null);
  const esp = hab ? h('button', { type: 'button', class: 'tir-op', 'aria-pressed': 'false' }, [h('span', { text: 'Especialidad' }), espN ? h('small', { text: espN }) : null]) : null;
  // the Virtues and Flaws that count according to the situation; cond: [[key, modifier]]
  const marcados = new Set(), fila = h('div', { class: 'tir-cond' }), bloque = h('div', { class: 'tir-sit', hidden: true }, [h('h3', { class: 'ms-h', text: 'Según la situación' }), fila]);
  let cond = [];
  const partes = () => {
    const p = S.pj[id] || pj0, L = partesHab(p, calc(p, entriesOf(id)), car, hab);
    if (esp && pulsado(esp)) L.push(['especialidad', 1]);
    cond.forEach(([k, m]) => { if (marcados.has(k)) L.push([m.n, m.v]); });
    if (numv(otro.value)) L.push(['otros', numv(otro.value)]);
    return L;
  };
  const pinta = () => { const L = partes(); linea.replaceChildren(h('b', { text: menos(sgn(sumaVista(L))) }), h('span', { text: L.map(([n, v, tapada]) => n + ' ' + (tapada ? '?' : menos(sgn(v)))).join(' · ') })); };
  const pintaCond = condicionales => {
    const p = S.pj[id] || pj0, veces = {};
    cond = condicionales(p, calc(p, entriesOf(id))).map(m => { const k = m.n + '|' + m.v; veces[k] = (veces[k] || 0) + 1; return [k + '|' + veces[k], m]; });
    const botones = cond.map(([k, m]) => h('button', { type: 'button', class: 'tir-op tir-' + m.clase, 'aria-pressed': String(marcados.has(k)) },
      [h('b', { text: menos(sgn(m.v)) }), h('span', { class: 'tir-que' }, [h('span', { text: m.n }), m.t ? h('small', { text: m.t }) : null])]));
    botones.forEach((b, i) => b.addEventListener('click', () => {
      const [k, m] = cond[i];
      if (marcados.has(k)) marcados.delete(k);
      else { cond.forEach(([k2, m2]) => { if (m2.g === m.g) marcados.delete(k2); }); marcados.add(k); }
      botones.forEach((x, j) => x.setAttribute('aria-pressed', String(marcados.has(cond[j][0]))));
      pinta();
    }));
    fila.replaceChildren(...botones);
    bloque.hidden = !cond.length;
    pinta();
  };
  if (esp) esp.addEventListener('click', () => { esp.setAttribute('aria-pressed', String(!pulsado(esp))); pinta(); });
  otro.addEventListener('input', pinta);
  const uso = hab ? usoSinNivel(hab, hb ? hb.cat : '', hb ? hb.xp : 0) : { ok: true, dados: 0 };
  const tira = () => {
    const e = estadoFisico(S.pj[id] || pj0);
    if (e.fuera || !uso.ok) { out.replaceChildren(h('p', { class: 'note', text: e.fuera ? e.fuera + '.' : uso.txt })); return; }
    const L = partes(), mod = sumaDe(L), plano = !pulsado(dado);
    let d;
    if (plano) { const r = new Uint32Array(1); crypto.getRandomValues(r); const v = r[0] % 10 + 1; d = { v: v, caras: [v], pifia: false, txt: 'simple ' + v }; } else d = estres(1 + uso.dados);
    const total = d.pifia ? 0 : d.v + mod;
    out.replaceChildren(resultado({ total: total, pifia: d.pifia, dado: d.txt }));
    anotaTirada({ n: [car, hab].filter(Boolean).join(' + '), pj: id, tipo: plano ? 'simple' : 'estres', d: d, total: total, mod: mod });
  };
  const go = h('button', { type: 'button', class: 'btn', onclick: tira }, 'Tirar');
  otro.addEventListener('keydown', ev => { if (ev.key === 'Enter') tira(); });
  pinta();
  // (asked for here: a static import would close a cycle that breaks the loading order)
  import('./virtudesficha.js').then(m => m.cargaVB().then(() => pintaCond(m.condicionales))).catch(() => null);
  const close = openModal([car, hab].filter(Boolean).join(' + ') + ' · ' + (pj0.nombre || ''), [linea,
    h('div', { class: 'ms-fila' }, [dado, esp, h('label', { class: 'fh' }, ['Otros ', otro])]), bloque, out],
  [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}
