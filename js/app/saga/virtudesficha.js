/* El panel «Efectos en juego» de la ficha: lo que sus Virtudes y Defectos suman o restan mientras se juega (virtudesjuego.js).
   Lo automático ya está en las cifras (Aguante, Tamaño, combate…); lo condicional sale como recordatorio. Solo sale lo útil en partida:
   no las Virtudes y Defectos con las etiquetas del compendio «Mejoras sociales», «Mejora al subterfugio» o «Mejora de la artesanía»,
   ni los bonos y malus de estudio ni lo del envejecimiento (cuentan en el paso de estaciones). Lo que ya está sumado sale una vez, arriba,
   con de dónde viene cada cifra; de esas Virtudes la lista solo da lo que no se suma solo (Tullido: −6 a moverse con rapidez…).
   La lista va por temas: Combate y cuerpo, Sentidos y voluntad, Magia, Trato social, Familiar y Otros. Los efectos mágicos (pestaña
   «Efectos mágicos») ya se suman a sus cifras; aquí salen plegados: «Mejoras permanentes (N)», los efectos perpetuos, y «Hechizos
   temporales (N)», los formulaicos que aún duran; al pulsarlos se despliegan con lo que da cada uno.
   Cada subapartado se pliega con la flechita «^» (el estado se recuerda por personaje). Cada Virtud o Defecto sale en una línea con su resumen breve
   (data/vd-breve.json: { v: {clave: {b, j, g}}, d: {…} }, la clave es la del nombre español o inglés; si falta, la primera frase del texto) y,
   al pulsarla, el texto completo y la descripción del compendio. Las que no están en la lista hecha a mano de virtudesjuego.js pero el resumen
   marca como útiles en partida (j) salen también, en su grupo. El resumen se carga una sola vez; mientras no llega el panel sale como siempre. */
import { h, load, store } from '../base.js';
import { S, tkey } from './state.js';
import { auraNow, auraOculta, canWrite, habLevel, magiaAura, numv, pjCar, sgn } from './rules.js';
import { dbWrite, localPut, stamp, toast } from './core.js';
import { shHead } from './characters.js';
import { dadoEstres } from './envejecimiento.js';
import { efectosDe, efectosOf, modsTxt } from './virtudesjuego.js';
import { afectaTxt } from './afecta.js';
import { estadoHechizo } from './efectosdur.js';
import { FX_OBJ, magiaFx, vdEntry, vdFx, vdLabel, vdTarget } from '../creation/rules.js';
import { puntuacion } from './confianza.js';
import { resistencias } from './resistencia.js';
import { aegisAfecta } from './visitas.js';
import { anotaTirada } from './registrotiradas.js';

const NO_EN_JUEGO = ['Mejoras sociales', 'Mejora al subterfugio', 'Mejora de la artesanía'];
// (an effect already added with nothing else to say shows only in «Ya sumado en las cifras»)
const util = x => !x.sumado && !x.estudio && !x.edad && !(x.auto && !x.cond && !x.acc) && !(x.vd && ((vdEntry(x.vd, x.clase) || {}).tags || []).some(t => NO_EN_JUEGO.includes(t)));
const GRUPOS = [['cuerpo', 'Combate y cuerpo'], ['sentidos', 'Sentidos y voluntad'], ['magia', 'Magia'], ['social', 'Trato social'], ['familiar', 'Familiar'], ['otros', 'Otros']];
// where a figure comes from: «(Duro)», or «(Duro +3, Piel de corteza +2)» when there are several
const fuente = l => (!l || !l.length ? '' : ' (' + (l.length === 1 ? l[0][0] : l.map(([n, v]) => n + ' ' + sgn(v)).join(', ')) + ')');

/* los resúmenes breves de las Virtudes y Defectos (data/vd-breve.json): se piden una vez y, al llegar, se repinta el panel */
let VB = null, VBP = null;
const cargaVB = () => VBP || (VBP = fetch('data/vd-breve.json').then(r => (r.ok ? r.json() : null)).then(d => { VB = d && typeof d === 'object' ? d : {}; return d; }).catch(() => { VB = {}; return null; }));
const breveDe = (vd, clase) => {
  const m = VB && VB[clase === 'defecto' ? 'd' : 'v'];
  if (!m || !vd) return null;
  const e = vdEntry(vd, clase);
  for (const n of [vd.n, vd.en, e && e.n, e && e.en]) { const k = n && tkey(n); if (k && m[k]) return m[k]; }
  return null;
};
// the first short sentence of a text, for when there is no brief summary
const corto = t => {
  t = String(t || '').replace(/\s+/g, ' ').trim();
  const i = t.search(/[.;]\s/);
  let r = i > 0 ? t.slice(0, i + 1) : t;
  if (r.length > 90) r = r.slice(0, 90).replace(/\s+\S*$/, '') + '…';
  return r;
};
const FLECHA = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d="M2 8.2 6 4l4 4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* a fold-away part of the panel: its title with the «^» arrow; the state is kept per character and part (plegado: how it starts) */
function sub(id, clave, titulo, nodos, plegado) {
  const k = 'ficha:plegada:' + (id || '-') + ':ef-' + clave, v = load(k);
  const b = h('button', { type: 'button', class: 'sh-plg', html: FLECHA }), wrap = h('div', { class: 'ef-sub' });
  const pon = p => { wrap.classList.toggle('sh-plegada', p); b.setAttribute('aria-expanded', String(!p)); b.setAttribute('aria-label', (p ? 'Mostrar ' : 'Ocultar ') + titulo); b.title = p ? 'Mostrar' : 'Ocultar'; };
  b.addEventListener('click', () => { const p = !wrap.classList.contains('sh-plegada'); store(k, p ? '1' : '0'); pon(p); });
  wrap.append(h('div', { class: 'sh-tit ef-tit' }, [h('p', { class: 'ef-grupo', text: titulo }), b]), h('div', { class: 'ef-cont' }, nodos));
  pon(v == null ? !!plegado : v === '1');
  return wrap;
}

/* the panel; while the summaries have not arrived it is painted without them and repainted when they do */
/* o.modo: 'magia' (the Hechizos tab: only the magical effects that are not added to the figures: permanent improvements, temporary spells, the Aegis and the Magic group) */
function panelEfectos(pj, id, c, o) {
  const sec = construye(pj, id, c, o);
  if (!VB) cargaVB().then(d => {
    if (!d || !sec || !sec.isConnected) return;
    const n = construye(pj, id, c, o);
    if (n) sec.replaceWith(n); else sec.remove();
  });
  return sec;
}
/* what the sheet adds by itself that efectosDe (virtudesjuego.js) does not count: Puissant Art and Ability, Affinity, Notable/Poor Characteristic,
   Confidence from Determinación, the aura of a magic of another realm, the Magic Resistance and the division of the Penetration;
   [lines, the Virtues and Flaws whose whole effect is already in them] */
const RE_CONF = /^(determinacion|self-confident|personalidad-heroica|heroic-personality|poca-determinacion|low-self-worth|low-self-confidence)\b/;
function sumadoExtra(pj, c) {
  const lin = [], propias = new Set(), g = pj.genero;
  [['virtudes', 'virtud'], ['defectos', 'defecto']].forEach(([k, clase]) => (Array.isArray(pj[k]) ? pj[k] : []).forEach(x => {
    if (!x || typeof x !== 'object') return;
    const f = vdFx(x, clase);
    if (f === 'linguista') { propias.add(x); lin.push('Idiomas vivos y lenguas muertas: px ×1,25 (' + vdLabel(x, g) + ')'); }
    if (FX_OBJ[f]) {
      const t = vdTarget(x, f);
      if (t) {
        const nom = vdLabel(x, g);
        propias.add(x);
        if (f === 'manaArte') lin.push('Arte ' + t + ' +3 (' + nom + ')');
        else if (f === 'manaHab') lin.push('Habilidad ' + t + ' +2 (' + nom + ')');
        else if (f === 'afArte') lin.push('Arte ' + t + ': px ×1,5 (' + nom + ')');
        else if (f === 'afHab') lin.push('Habilidad ' + t + ': px ×1,5 (' + nom + ')');
        else if (f === 'parmaMitad') lin.push('Resistencia Mágica contra ' + t + ': la mitad de la Parma Mágica (' + nom.replace(/\s*\(.*\)$/, '') + ')');
        else if (f === 'resSinForma') lin.push('Resistencia Mágica contra ' + t + ': sin la puntuación de la Forma (' + nom.replace(/\s*\(.*\)$/, '') + ')');
        else lin.push(t + ' ' + sgn(f === 'carGrande' ? 1 : -1) + ' (' + nom.replace(/\s*\(.*\)$/, '') + ')');
      }
    }
    if (RE_CONF.test(tkey((x.n || '') + ' ' + (x.en || '')))) propias.add(x);
  }));
  const conf = puntuacion(pj);
  if (conf.por) lin.push('Puntuación de Confianza ' + conf.v + ' (' + conf.por + ')');
  const m = magiaFx(pj);
  if (m.por.length) {
    (pj.virtudes || []).forEach(x => { if (x && typeof x === 'object' && m.por.includes(vdLabel(x, g))) propias.add(x); });
    if (c) { const a = magiaAura(pj, c); lin.push('Aura en sus lanzamientos ' + (auraOculta() ? '' : sgn(a.mod) + ' ') + '(' + m.por.join(', ') + ')'); }
  }
  if (c) {
    const parma = habLevel(c, 'Parma Mágica');
    resistencias(pj, c, auraNow()).filter(r => r.k !== 'hermetica2').forEach(r => lin.push('Resistencia Mágica ' + r.total + ' (' + (r.k === 'hermetica' ? 'Parma Mágica ' + parma + (r.base === 5 * parma ? ' × 5' : ' ajustada') : r.k === 'fe' ? r.n : r.n) + (auraOculta() ? ', más el aura' : r.mod ? ', aura ' + sgn(r.mod) : '') + ')'));
  }
  return [lin, propias];
}
/* ---------- the conditional roll modifiers, for the dice roller (tirador.js) */
const llano = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// what is not a Characteristic + Ability roll
const RE_NO_TIRADA = /envejec|recupera|reputacion|informidad|poder infernal|pifia|aguante|\ba (la )?iniciativa|laboratorio|lanzamiento|lanzar|hechizo|formulaic|\bla magia\b|\bun arte\b|rasgos? de (personalidad|simpat)|confianza|\bquien te\b|coste|magnitud|\bpx\b|calidad|estudi(o|ar)\b|experiencia de|^al? ensenar$|^(al )?(dano|resto)$|identificar|otros criamon/;
const noTirada = t => { const s = llano(t).replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim(); return /^(en )?combate$/.test(s) || RE_NO_TIRADA.test(s); };
/* the signed modifiers of a summary: [{ v, t, alt }]; the ones with the same alt (a number) are alternatives of each other («+1 a +3», «+1 (menor) o +3 (mayor)») */
function modsDe(txt) {
  const s = String(txt || ''), out = [];
  const N = Array.from(s.matchAll(/(?:[+−]|(?<![\p{L}\p{N}])-)\d+/gu), m => ({ v: Number(m[0].replace('−', '-')), i: m.index, f: m.index + m[0].length }));
  for (let i = 0; i < N.length; i++) {
    let vs = [N[i].v], ult = i;
    const hueco = i + 1 < N.length ? s.slice(N[i].f, N[i + 1].i) : null;
    if (hueco != null && /^\s*a\s*$/.test(hueco)) {
      const a = N[i].v, b = N[i + 1].v, paso = b < a ? -1 : 1;
      vs = []; for (let v = a; v !== b + paso; v += paso) vs.push(v);
      ult = i + 1;
    } else if (hueco != null && /^\s*(\([^)]*\)\s*)?o\s*$/.test(hueco)) { vs.push(N[i + 1].v); ult = i + 1; }
    const resto = s.slice(N[ult].f, ult + 1 < N.length ? N[ult + 1].i : s.length).split(/[;.]|, luego /)[0].replace(/\s+y (?:un|\d+) dados? (?:de pifia )?(?:más|menos)/, '');   // (the botch dice apart)
    const m = resto.match(/^\s*(?:\([^)]*\)\s*)?(?:o más\s+)?((?:a|al|en|social(?:es)?)(?![\p{L}]).*)$/u);
    i = ult;
    // what goes just before the number: a Reputation or a Personality Trait is not a roll; a Characteristic belongs to the text
    const antes = s.slice(0, N[i - (vs.length > 1 ? 1 : 0)].i);
    if (!m || /(reputaci[oó]n(?: \p{L}+)?|rasgos? de personalidad)\s*$/iu.test(antes)) continue;
    let t = m[1].replace(/\([^)]*$/, '').replace(/(?:[\s,:]+(?:y|o|e))?[\s,:]*$/, '');
    if (noTirada(t) || /^[^(]*\)/.test(t)) continue;   // (nor the figure of a remark in parentheses)
    t = t.replace(/^a (?:las tiradas y totales de|toda tirada de|las de) /, '').replace(/^(?:a|en) (?:todas )?(?:las )?tiradas(?: de)? (?!que |donde |estrés )/, '').replace(/^(?:a las(?! otr)|a los|a la|al|a) /, '');
    const car = antes.match(/(Inteligencia|Percepción|Fuerza|Vitalidad|Presencia|Comunicación|Destreza|Rapidez)\s*$/);
    if (car) t = car[1] + ' ' + t;
    vs.forEach(v => out.push({ v: v, t: t, alt: vs.length > 1 ? ult : null }));
  }
  return out;
}
/* [{ n, clase, v, t, g }] of the character's Virtues and Flaws that are not added to the figures; the ones with the same g exclude each other.
   Without the summaries (VB) only the hand-made texts count */
function condicionales(pj, c) {
  const ef = efectosDe(pj), vdAuto = sumadoExtra(pj, c)[1], out = [];
  let k = 0;
  const pon = (n, clase, L) => {
    const base = ++k;
    L.forEach((m, i) => out.push({ n: n, clase: clase, v: m.v, t: m.t, g: base + ':' + (m.alt == null ? 'u' + i : 'a' + m.alt) }));
  };
  const deVd = (vd, clase) => { const b = vd ? breveDe(vd, clase) : null; return b ? modsDe(b.b) : []; };
  ef.it.forEach(x => {
    if (x.sumado || x.estudio || x.edad || x.g === 'familiar' || vdAuto.has(x.vd) || (x.auto && !x.cond && !x.acc)) return;
    let L = deVd(x.vd, x.clase);
    if (!L.length) L = modsDe(x.cond);
    if (!L.length) L = modsDe(x.acc);
    if (!L.length && x.bono && x.g !== 'magia' && !x.auto) { const t = corto(x.cond); if (!noTirada(t)) L = [{ v: x.bono, t: t, alt: null }]; }
    pon(x.n, x.clase, L);
  });
  const hechas = new Set(ef.it.map(x => x.vd).filter(Boolean));
  (pj.virtudes || []).map(x => ['virtud', x]).concat((pj.defectos || []).map(x => ['defecto', x])).forEach(([clase, x]) => {
    if (!x || typeof x !== 'object' || hechas.has(x) || vdAuto.has(x) || !String(x.n || x.en || '').trim()) return;
    pon(String(x.n || x.en).trim() + (x.obj ? ' (' + x.obj + ')' : ''), clase, deVd(x, clase));
  });
  return out;
}
function construye(pj, id, c, o) {
  const magia = !!(o && o.modo === 'magia');
  const ef = efectosDe(pj), it = ef.it.filter(util).filter(x => !magia || x.g === 'magia');
  const [extraAuto, vdAuto] = sumadoExtra(pj, c);
  // the Virtues and Flaws that are not in the hand-made list but the summaries mark as useful in play (j), in their group
  if (VB) {
    const hechas = new Set(ef.it.map(x => x.vd).filter(Boolean));
    (pj.virtudes || []).map(x => ['virtud', x]).concat((pj.defectos || []).map(x => ['defecto', x])).forEach(([clase, x]) => {
      if (!x || typeof x !== 'object' || hechas.has(x) || !String(x.n || x.en || '').trim()) return;
      const b = breveDe(x, clase);
      if (!b || !b.j) return;
      const e = { n: String(x.n || x.en).trim() + (x.obj ? ' (' + x.obj + ')' : ''), clase: clase, t: '', cond: '', acc: '', bono: 0, vd: x, g: b.g || 'otros', extra: true, auto: vdAuto.has(x) };
      if (util(e) && (!magia || e.g === 'magia')) it.push(e);
    });
  }
  const sec = h('section', { class: 'sh-sec s-efectos', 'aria-labelledby': 'sh-efectos' }, [shHead('sh-efectos', 'Efectos en juego')]);
  const auto = [];   // (in the Hechizos tab nothing is added up here: the figures are on the sheet)
  const de = ef.de || {};
  [['ag', 'Aguante'], ['ini', 'Iniciativa'], ['ata', 'Ataque'], ['def', 'Defensa'], ['dan', 'Daño'], ['iniLanz', 'Iniciativa al lanzar']].forEach(([k, l]) => { if (ef[k]) auto.push(l + ' ' + sgn(ef[k]) + fuente(de[k])); });
  if (ef.tam != null || ef.tamMag) auto.push('Tamaño ' + sgn((ef.tam || 0) + ef.tamMag) + fuente(de.tam));
  Object.keys(ef.car || {}).filter(k => ef.car[k]).forEach(k => auto.push(k + ' ' + sgn(ef.car[k]) + fuente(de['car:' + k])));   // Sangre de Gigantes, Enano, magical effects
  if (ef.lanz) auto.push('Lanzamiento ' + sgn(ef.lanz) + fuente(de.lanz));
  if (de.penDiv) auto.push('Penetración ÷' + ef.penDiv + ' (' + de.penDiv.map(x => x[0]).join(', ') + ')');
  if (ef.malus.length) auto.push('sin malus por heridas y fatiga, que se siguen apuntando (' + ef.malus.join(', ') + ')');
  ef.eq.forEach(p => auto.push(afectaTxt([p]) + ' (' + p.n + ')'));
  ef.habMag.forEach(p => auto.push(p.q + ' ' + sgn(p.v) + ' (' + p.n + ')'));
  if (ef.resiste) auto.push('un punto menos de malus por heridas y fatiga' + fuente(de.resiste));
  auto.push(...extraAuto);
  if (magia) auto.length = 0;
  // the spells on the character, folded: the perpetual ones and the formulaic ones still lasting
  const L = efectosOf(pj), perm = L.filter(x => x.clase !== 'formulaico'), temp = L.filter(x => x.clase === 'formulaico').map(x => [x, estadoHechizo(x)]).filter(([, st]) => !st.agotado);
  const aeg = aegisAfecta(id);   // de visita en una alianza sin acceso a su Aegis (visitas.js)
  if (!it.length && !auto.length && !(!magia && (ef.tieneFuria || ef.reflejos)) && !perm.length && !temp.length && !aeg.length) return !VB && (pj.virtudes || []).length + (pj.defectos || []).length ? h('section', { class: 's-efectos', hidden: true }) : null;   // (a placeholder: the summaries may add some)
  if (auto.length) sec.append(sub(id, 'auto', 'Ya sumado en las cifras', [h('ul', { class: 'ef-list ef-auto' }, auto.map(t => h('li', { text: t })))]));   // one figure a line, with where it comes from
  if (aeg.length) sec.append(sub(id, 'aegis', 'Aegis de una alianza que visita', [h('ul', { class: 'ef-list' }, aeg.map(a => h('li', { class: 'ef-defecto' }, [h('b', { text: a.n + ' (nivel ' + a.nivel + '): ' }),
    'está de visita y no tiene acceso a su Aegis, que le afecta: los hechizos que lance en la alianza, o contra algo de dentro, tienen que penetrarlo (su Total de Penetración debe superar ' + a.nivel + '). El máster le da acceso con «Aegis» en la pestaña «Interacciones» de la alianza.'])))]));
  const ver = id ? h('a', { class: 'lnk', href: '#pj--' + id + '--efectos', text: 'Ver en «Efectos mágicos»' }) : null;
  const pliegue = (clave, tit, list, linea) => list.length ? sub(id, clave, tit + ' (' + list.length + ')', [h('ul', { class: 'ef-list' }, list.map(linea)), ver ? h('p', { class: 'fh' }, ver.cloneNode(true)) : null], true) : null;   // (they start folded)
  const dice = x => { const m = modsTxt(x.mods); return [m, x.desc || ''].filter(Boolean).join('. '); };
  [pliegue('perm', 'Mejoras permanentes', perm, x => h('li', { class: 'ef-virtud' }, [h('b', { text: x.n + (x.nivel ? ' (nivel ' + x.nivel + ')' : '') + ': ' }), dice(x) || 'sin modificadores apuntados', x.lanzador ? h('i', { text: ' · de ' + x.lanzador }) : ''])),
    pliegue('temp', 'Hechizos temporales', temp, ([x, st]) => h('li', { class: 'ef-virtud' }, [h('b', { text: x.n + ': ' }), dice(x) || 'sin modificadores apuntados', h('i', { text: ' · ' + st.txt })]))]
    .forEach(d => { if (d) sec.appendChild(d); });
  // by theme; of an effect already added, only what is not (its t says what is added). One line with the brief summary; pressing it opens the full text and the compendium's description
  const linea = x => {
    const t = x.auto ? '' : x.t, n = x.g === 'familiar' ? x.n.replace(/^Familiar: l/, 'L') : x.n;   // (under «Familiar», «Lazo de oro +1»)
    const e = x.vd ? vdEntry(x.vd, x.clase) : null, b = x.vd ? breveDe(x.vd, x.clase) : null, desc = e && e.desc ? String(e.desc).trim() : '';
    const completo = [t, x.cond ? (t ? 'Además, ' : 'Si procede: ') + x.cond.charAt(0).toLowerCase() + x.cond.slice(1) : '', x.acc || ''].filter(Boolean).join(' ');
    const resumen = (b && b.b) || corto(completo || desc);
    const det = [];
    if (completo && completo !== resumen) det.push(h('p', { class: 'ef-txt', text: completo }));
    if (desc && desc !== resumen) det.push(h('p', { class: 'ef-txt ef-comp' }, [h('i', { text: 'Descripción: ' }), desc]));
    if (!det.length) return h('li', { class: 'ef-' + x.clase }, [h('b', { text: n + ': ' }), resumen]);
    const btn = h('button', { type: 'button', class: 'ef-l', 'aria-expanded': 'false' }, [h('b', { text: n + ': ' }), resumen]), cuerpo = h('div', { class: 'ef-full', hidden: true }, det);
    btn.addEventListener('click', () => { const abierto = btn.getAttribute('aria-expanded') === 'true'; btn.setAttribute('aria-expanded', String(!abierto)); cuerpo.hidden = abierto; });
    return h('li', { class: 'ef-' + x.clase }, [btn, cuerpo]);
  };
  GRUPOS.forEach(([g, tit]) => {
    const l = it.filter(x => (GRUPOS.some(([k]) => k === x.g) ? x.g : 'otros') === g);
    if (l.length) sec.append(sub(id, g, tit, [h('ul', { class: 'ef-list' }, l.map(linea))]));
  });
  const acts = h('div', { class: 'actions' }), out = h('p', { class: 'fh', 'aria-live': 'polite' });
  if (!magia && ef.tieneFuria && id && canWrite()) {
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
  if (!magia && ef.reflejos) {
    const b = h('button', { type: 'button', class: 'btn ghost' }, 'Reflejos Rápidos: tirar');
    b.addEventListener('click', () => {
      const d = dadoEstres(), rap = numv(pjCar(pj).Rapidez), t = d.v + rap;
      anotaTirada({ n: 'Reflejos Rápidos', pj: id, d: d, total: t, fd: 3, exito: t >= 3 });
      out.textContent = 'Reflejos Rápidos: dado ' + d.caras.join(' → ') + (d.caras.length > 1 ? ' = ' + d.v : '') + ' + Rapidez ' + sgn(rap) + ' = ' + t + (t >= 3 ? ': reacciona por instinto (di qué acción eliges).' : ': no reacciona a tiempo.');
    });
    acts.appendChild(b);
  }
  // the situational bonuses: tick the ones that apply to this roll, and roll with them
  const bonos = magia ? [] : it.filter(x => x.bono);
  if (bonos.length) {
    const marcas = bonos.map(x => ({ x: x, chk: h('input', { type: 'checkbox', 'aria-label': x.n + ' ' + sgn(x.bono) }) }));
    const base = h('input', { type: 'number', inputmode: 'numeric', placeholder: '0', style: 'width:5.5em', 'aria-label': 'Total de la tirada sin dado' });
    const res = h('p', { class: 'fh', 'aria-live': 'polite' });
    const go = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar con los marcados');
    go.addEventListener('click', () => {
      const on = marcas.filter(m => m.chk.checked), suma = on.reduce((t, m) => t + m.x.bono, 0), d = dadoEstres(), b0 = numv(base.value), tot = d.v + b0 + suma;
      anotaTirada({ n: 'Tirada con bonos', pj: id, d: d, total: tot, mod: b0 + suma });
      res.textContent = 'Dado ' + d.caras.join(' → ') + (d.caras.length > 1 ? ' = ' + d.v : '') + ' + ' + b0 + (on.length ? ' ' + on.map(m => m.x.n + ' ' + sgn(m.x.bono)).join(' ') : '') + ' = ' + tot + '.';
    });
    sec.appendChild(sub(id, 'bonos', 'Bonos según la situación', [h('div', { class: 'ef-bonos' }, [h('p', { class: 'fh', text: 'Marca los que valgan en esta tirada:' })]
      .concat(marcas.map(m => h('label', { class: 'chk' }, [m.chk, h('span', { text: m.x.n + ' ' + sgn(m.x.bono) })])), [h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Total sin dado ', base]), go]), res]))]));
  }
  if (acts.childNodes.length) sec.appendChild(acts);
  sec.appendChild(out);
  return sec;
}
export { panelEfectos, condicionales, cargaVB };
