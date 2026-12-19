/* El panel «Efectos en juego» de la ficha: lo que sus Virtudes y Defectos suman o restan mientras se juega (virtudesjuego.js).
   Lo automático ya está en las cifras (Aguante, Tamaño, combate…); lo condicional sale como recordatorio. Solo sale lo útil en partida:
   no las Virtudes y Defectos con las etiquetas del compendio «Mejoras sociales», «Mejora al subterfugio» o «Mejora de la artesanía»,
   ni los bonos y malus de estudio ni lo del envejecimiento (cuentan en el paso de estaciones). Lo que ya está sumado sale una vez, arriba,
   con de dónde viene cada cifra; de esas Virtudes la lista solo da lo que no se suma solo (Tullido: −6 a moverse con rapidez…).
   La lista va por temas: Combate y cuerpo, Sentidos y voluntad, Magia, Trato social, Familiar y Otros. Los efectos mágicos (pestaña
   «Efectos mágicos») ya se suman a sus cifras; aquí salen plegados: «Mejoras permanentes (N)», los efectos perpetuos, y «Hechizos
   temporales (N)», los formulaicos que aún duran; al pulsarlos se despliegan con lo que da cada uno. */
import { h } from '../base.js';
import { S } from './state.js';
import { canWrite, numv, pjCar, sgn } from './rules.js';
import { dbWrite, localPut, stamp, toast } from './core.js';
import { shHead } from './characters.js';
import { dadoEstres } from './envejecimiento.js';
import { efectosDe, efectosOf, modsTxt } from './virtudesjuego.js';
import { estadoHechizo } from './efectosdur.js';
import { vdEntry } from '../creation/rules.js';
import { aegisAfecta } from './visitas.js';

const NO_EN_JUEGO = ['Mejoras sociales', 'Mejora al subterfugio', 'Mejora de la artesanía'];
// (an effect already added with nothing else to say shows only in «Ya sumado en las cifras»)
const util = x => !x.sumado && !x.estudio && !x.edad && !(x.auto && !x.cond && !x.acc) && !(x.vd && ((vdEntry(x.vd, x.clase) || {}).tags || []).some(t => NO_EN_JUEGO.includes(t)));
const GRUPOS = [['cuerpo', 'Combate y cuerpo'], ['sentidos', 'Sentidos y voluntad'], ['magia', 'Magia'], ['social', 'Trato social'], ['familiar', 'Familiar'], ['otros', 'Otros']];
// where a figure comes from: «(Duro)», or «(Duro +3, Piel de corteza +2)» when there are several
const fuente = l => (!l || !l.length ? '' : ' (' + (l.length === 1 ? l[0][0] : l.map(([n, v]) => n + ' ' + sgn(v)).join(', ')) + ')');

function panelEfectos(pj, id) {
  const ef = efectosDe(pj), it = ef.it.filter(util);
  const sec = h('section', { class: 'sh-sec s-efectos', 'aria-labelledby': 'sh-efectos' }, [shHead('sh-efectos', 'Efectos en juego')]);
  const auto = [];
  const de = ef.de || {};
  [['ag', 'Aguante'], ['ini', 'Iniciativa'], ['ata', 'Ataque'], ['def', 'Defensa'], ['dan', 'Daño'], ['iniLanz', 'Iniciativa al lanzar']].forEach(([k, l]) => { if (ef[k]) auto.push(l + ' ' + sgn(ef[k]) + fuente(de[k])); });
  if (ef.tam != null) auto.push('Tamaño ' + sgn(ef.tam) + fuente(de.tam));
  Object.keys(ef.car || {}).filter(k => ef.car[k]).forEach(k => auto.push(k + ' ' + sgn(ef.car[k]) + fuente(de['car:' + k])));   // Sangre de Gigantes, Enano, magical effects
  if (ef.lanz) auto.push('Lanzamiento ' + sgn(ef.lanz) + fuente(de.lanz));
  if (ef.resiste) auto.push('un punto menos de malus por heridas y fatiga' + fuente(de.resiste));
  // the spells on the character, folded: the perpetual ones and the formulaic ones still lasting
  const L = efectosOf(pj), perm = L.filter(x => x.clase !== 'formulaico'), temp = L.filter(x => x.clase === 'formulaico').map(x => [x, estadoHechizo(x)]).filter(([, st]) => !st.agotado);
  const aeg = aegisAfecta(id);   // de visita en una alianza sin acceso a su Aegis (visitas.js)
  if (!it.length && !auto.length && !ef.tieneFuria && !ef.reflejos && !perm.length && !temp.length && !aeg.length) return null;
  if (auto.length) sec.append(h('p', { class: 'ef-grupo', text: 'Ya sumado en las cifras' }), h('ul', { class: 'ef-list ef-auto' }, auto.map(t => h('li', { text: t }))));   // one figure a line, with where it comes from
  if (aeg.length) sec.append(h('p', { class: 'ef-grupo', text: 'Aegis de una alianza que visita' }), h('ul', { class: 'ef-list' }, aeg.map(a => h('li', { class: 'ef-defecto' }, [h('b', { text: a.n + ' (nivel ' + a.nivel + '): ' }),
    'está de visita y no tiene acceso a su Aegis, que le afecta: los hechizos que lance en la alianza, o contra algo de dentro, tienen que penetrarlo (su Total de Penetración debe superar ' + a.nivel + '). El máster le da acceso con «Aegis» en la pestaña «Interacciones» de la alianza.']))));
  const ver = id ? h('a', { class: 'lnk', href: '#pj--' + id + '--efectos', text: 'Ver en «Efectos mágicos»' }) : null;
  const pliegue = (tit, list, linea) => list.length ? h('details', { class: 'ef-plegado' }, [h('summary', { text: tit + ' (' + list.length + ')' }),
    h('ul', { class: 'ef-list' }, list.map(linea)), ver ? h('p', { class: 'fh' }, ver.cloneNode(true)) : null]) : null;
  const dice = x => { const m = modsTxt(x.mods); return [m, x.desc || ''].filter(Boolean).join('. '); };
  [pliegue('Mejoras permanentes', perm, x => h('li', { class: 'ef-virtud' }, [h('b', { text: x.n + (x.nivel ? ' (nivel ' + x.nivel + ')' : '') + ': ' }), dice(x) || 'sin modificadores apuntados', x.lanzador ? h('i', { text: ' · de ' + x.lanzador }) : ''])),
    pliegue('Hechizos temporales', temp, ([x, st]) => h('li', { class: 'ef-virtud' }, [h('b', { text: x.n + ': ' }), dice(x) || 'sin modificadores apuntados', h('i', { text: ' · ' + st.txt })]))]
    .forEach(d => { if (d) sec.appendChild(d); });
  // by theme; of an effect already added, only what is not (its t says what is added)
  const linea = x => { const t = x.auto ? '' : x.t, n = x.g === 'familiar' ? x.n.replace(/^Familiar: l/, 'L') : x.n;   // (under «Familiar», «Lazo de oro +1»)
    return h('li', { class: 'ef-' + x.clase }, [h('b', { text: n + ': ' }), t ? t + ' ' : '', x.cond ? h('i', { text: (t ? 'Además, ' : 'Si procede: ') + x.cond.charAt(0).toLowerCase() + x.cond.slice(1) }) : '', x.acc ? x.acc : '']); };
  GRUPOS.forEach(([g, tit]) => {
    const l = it.filter(x => (GRUPOS.some(([k]) => k === x.g) ? x.g : 'otros') === g);
    if (l.length) sec.append(h('p', { class: 'ef-grupo', text: tit }), h('ul', { class: 'ef-list' }, l.map(linea)));
  });
  const acts = h('div', { class: 'actions' }), out = h('p', { class: 'fh', 'aria-live': 'polite' });
  if (ef.tieneFuria && id && canWrite()) {
    const chk = h('input', { type: 'checkbox', checked: pj.furia ? true : null, 'aria-label': 'En estado berserker' });
    chk.addEventListener('change', async () => {
      chk.disabled = true;
      const patch = { furia: chk.checked };
      const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(patch)), chk.checked ? 'En estado berserker' : 'Se calma');
      if (ok) localPut('pj', id, Object.assign({}, S.pj[id], patch)); else { chk.checked = !chk.checked; toast('No se pudo guardar.'); }
      chk.disabled = false;
    });
    acts.appendChild(h('label', { class: 'chk' }, [chk, h('span', { text: 'En estado berserker (Ataque +2, Aguante +2, Defensa −2)' })]));
  }
  if (ef.reflejos) {
    const b = h('button', { type: 'button', class: 'btn ghost' }, 'Reflejos Rápidos: tirar');
    b.addEventListener('click', () => {
      const d = dadoEstres(), rap = numv(pjCar(pj).Rapidez), t = d.v + rap;
      out.textContent = 'Reflejos Rápidos: dado ' + d.caras.join(' → ') + (d.caras.length > 1 ? ' = ' + d.v : '') + ' + Rapidez ' + sgn(rap) + ' = ' + t + (t >= 3 ? ': reacciona por instinto (di qué acción eliges).' : ': no reacciona a tiempo.');
    });
    acts.appendChild(b);
  }
  // the situational bonuses: tick the ones that apply to this roll, and roll with them
  const bonos = it.filter(x => x.bono);
  if (bonos.length) {
    const marcas = bonos.map(x => ({ x: x, chk: h('input', { type: 'checkbox', 'aria-label': x.n + ' ' + sgn(x.bono) }) }));
    const base = h('input', { type: 'number', inputmode: 'numeric', placeholder: '0', style: 'width:5.5em', 'aria-label': 'Total de la tirada sin dado' });
    const res = h('p', { class: 'fh', 'aria-live': 'polite' });
    const go = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar con los marcados');
    go.addEventListener('click', () => {
      const on = marcas.filter(m => m.chk.checked), suma = on.reduce((t, m) => t + m.x.bono, 0), d = dadoEstres(), b0 = numv(base.value), tot = d.v + b0 + suma;
      res.textContent = 'Dado ' + d.caras.join(' → ') + (d.caras.length > 1 ? ' = ' + d.v : '') + ' + ' + b0 + (on.length ? ' ' + on.map(m => m.x.n + ' ' + sgn(m.x.bono)).join(' ') : '') + ' = ' + tot + '.';
    });
    sec.appendChild(h('div', { class: 'ef-bonos' }, [h('p', { class: 'fh', text: 'Bonos según la situación (marca los que valgan en esta tirada):' })]
      .concat(marcas.map(m => h('label', { class: 'chk' }, [m.chk, h('span', { text: m.x.n + ' ' + sgn(m.x.bono) })])), [h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Total sin dado ', base]), go]), res])));
  }
  if (acts.childNodes.length) sec.appendChild(acts);
  sec.appendChild(out);
  return sec;
}
export { panelEfectos };
