/* El lanzador de dados, el mismo en toda la web: el de la presentación (saga/mesa.js), la ficha y el modo de combate.
   - abreTirada: con una Característica elegida, pulsar el total que sale junto a una Habilidad lo abre con todo sumado; se
     ponen la Dificultad, un modificador y la especialidad, y se tira.
   - resultado: cómo se enseña lo que sale (el total en grande y los dados), también en los hechizos (magiaasist.js) y en los
     movimientos de combate (modocombate.js).
   Con una partida en curso, todo queda en «Tiradas» (registrotiradas.js). */
import { h } from '../base.js';
import { S, tkey } from './state.js';
import { openModal } from './core.js';
import { auraNow, calc, entriesOf, estadoFisico, habAura, habLevel, numv, pjCar, sgn } from './rules.js';
import { habReino } from '../creation/rules.js';
import { habMagica } from './virtudesjuego.js';
import { estres } from './combate.js';
import { cargar, entradaDe, usoSinNivel } from './habilidades.js';
import { anotaTirada } from './registrotiradas.js';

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
    if (av) L.push(['aura', av]);
  }
  const m = estadoFisico(pj).total;
  if (m) L.push(['heridas y fatiga', m]);
  return L;
}
export const sumaDe = L => L.reduce((s, x) => s + numv(x[1]), 0);

export function abreTirada(id, car, hab) {
  if (!S.pj[id]) return;
  cargar().catch(() => null);   // (the book's data say which Ability rolls a simple die)
  const pj0 = S.pj[id], c0 = calc(pj0, entriesOf(id)), hb = hab ? c0.hab.find(x => tkey(x.n) === tkey(hab)) : null, espN = hb && String(hb.esp || '').trim();
  const fd = h('input', { type: 'number', inputmode: 'numeric', class: 'ms-mod', placeholder: '—' });
  const otro = h('input', { type: 'number', inputmode: 'numeric', class: 'ms-mod', placeholder: '±' });
  const esp = h('input', { type: 'checkbox' }), linea = h('p', { class: 'tir-suma' }), out = h('div', { 'aria-live': 'polite' });
  const partes = () => {
    const p = S.pj[id] || pj0, L = partesHab(p, calc(p, entriesOf(id)), car, hab);
    if (esp.checked) L.push(['especialidad', 1]);
    if (numv(otro.value)) L.push(['otros', numv(otro.value)]);
    return L;
  };
  const pinta = () => { const L = partes(); linea.replaceChildren(h('b', { text: menos(sgn(sumaDe(L))) }), h('span', { text: L.map(([n, v]) => n + ' ' + menos(sgn(v))).join(' · ') })); };
  [esp, otro].forEach(i => i.addEventListener('input', pinta));
  const uso = hab ? usoSinNivel(hab, hb ? hb.cat : '', hb ? hb.xp : 0) : { ok: true, dados: 0 };
  const tira = () => {
    const e = estadoFisico(S.pj[id] || pj0);
    if (e.fuera || !uso.ok) { out.replaceChildren(h('p', { class: 'note', text: e.fuera ? e.fuera + '.' : uso.txt })); return; }
    const L = partes(), mod = sumaDe(L), en = hab ? entradaDe(hab, hb ? hb.cat : '') : null, plano = !!en && en.dado === 'simple';
    let d;
    if (plano) { const r = new Uint32Array(1); crypto.getRandomValues(r); const v = r[0] % 10 + 1; d = { v: v, caras: [v], pifia: false, txt: 'simple ' + v }; } else d = estres(1 + uso.dados);
    const total = d.pifia ? 0 : d.v + mod, ob = fd.value === '' ? null : numv(fd.value), exito = ob == null ? null : !d.pifia && total >= ob;
    out.replaceChildren(resultado({ total: total, pifia: d.pifia, dado: d.txt, exito: exito, dice: ob == null || d.pifia ? '' : exito ? 'Lo consigue' : 'No llega' }));
    anotaTirada({ n: [car, hab].filter(Boolean).join(' + '), pj: id, tipo: plano ? 'simple' : 'estres', d: d, total: total, mod: mod, fd: ob, exito: exito });
  };
  const go = h('button', { type: 'button', class: 'btn', onclick: tira }, 'Tirar');
  fd.addEventListener('keydown', ev => { if (ev.key === 'Enter') tira(); });
  otro.addEventListener('keydown', ev => { if (ev.key === 'Enter') tira(); });
  pinta();
  const close = openModal([car, hab].filter(Boolean).join(' + ') + ' · ' + (pj0.nombre || ''), [linea,
    h('div', { class: 'ms-fila' }, [h('label', { class: 'fh' }, ['Dificultad ', fd]), h('label', { class: 'fh' }, ['Otros ', otro]),
      hab ? h('label', { class: 'fh chk' }, [esp, ' especialidad' + (espN ? ' (' + espN + ')' : '')]) : null]), out],
  [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}
