/* Las Virtudes, Defectos, Cualidades e Inferioridades de una criatura, leídas del texto de su libro (c.cualidades: «Virtudes y Defectos:
   Animal Mágico; Duro, Ferocidad (cuando está herido); Gula (Menor). Cualidades e Inferioridades Mágicas: Gigantesco, Poder Mayor (x2);
   Vulnerable a las Carencias. Orden: …»), y su pestaña «Virtudes y cualidades» en la ficha. El texto sigue siendo lo que se guarda: la
   pestaña sale igual en las criaturas nuevas y en las que ya estaban en la saga.
   También sirve al Bestiario para crear una persona del libro como personaje (bestiarioasist.js). */
import { h } from '../base.js';
import { tkey } from './state.js';
import { vdEntry, vdNormalize } from '../creation/rules.js';
import { vdInfo } from '../info.js';
import { imgSer } from '../imagenvd.js';
import { CUALIDADES } from './bestiarioregla.js';
import { CUALIDADES_M, ESTATUS_M, TIPOS_M } from './criaturadatos.js';
import { VD_F } from './criaturadatosf.js';

// the top-level parts of a text (not inside brackets), cut at any character of sep
function partes(t, sep) {
  const out = []; let cur = '', d = 0;
  for (const ch of String(t || '')) { if (ch === '(') d++; if (ch === ')') d = Math.max(0, d - 1); if (sep.includes(ch) && !d) { out.push(cur); cur = ''; } else cur += ch; }
  return out.concat(cur).map(x => x.trim()).filter(Boolean);
}
// the text up to its first full stop out of brackets (what follows is Aguante, Combate…), and the rest
function hastaPunto(s) {
  let d = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') d++; else if (s[i] === ')') d = Math.max(0, d - 1);
    else if (s[i] === '.' && !d && (i === s.length - 1 || /\s/.test(s[i + 1]))) return [s.slice(0, i), s.slice(i + 1).trim()];
  }
  return [s, ''];
}
// the names the books of «Reinos de Poder» use for a Virtue or Flaw that the compendium knows by another name
const VD_ALIAS = { 'convocador': 'Invocador', 'convocacion': 'Invocación', 'poder-falso': 'Falso Poder', 'mancillado-por-el-mal': 'Impuro', 'hijo-del-diablo': 'Niño Demoníaco' };
// one name of a list: «Características Mejoradas (x2)», «2 x Poder feérico mayor», «Duro*», «Gula (Menor)», «Maña con (Ley Islámica)»
function item(x, gi) {
  // a note glued to the name («Visiones  Esta Virtud otorga…», «Fantasía (volver a ser humano) Ver recuadro…»)
  const [nombre, ...nota] = x.split(/\s{2,}|\s*\*\s+(?=\S)|\s+(?=Ver recuadro)/);
  x = nombre.replace(/\s*\*[^\w(]*$/, '').replace(/\*/g, '').trim();
  let veces = 1;
  x = x.replace(/^(\d+)\s*[x×]\s+/i, (m, k) => { veces = +k; return ''; }).replace(/\s*\(\s*[x×]\s*(\d+)\s*\)/i, (m, k) => { veces = +k; return ''; })
    .replace(/\s+[x×]\s*(\d+)$/i, (m, k) => { veces = +k; return ''; }).trim();
  const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(x), o = { n: (m ? m[1] : x).trim(), g: gi };
  if (m && /^(mayor|menor)$/i.test(m[2].trim())) o.valor = m[2].trim().charAt(0).toUpperCase() + m[2].trim().slice(1).toLowerCase();
  else if (m && /\b(con|de|del|en)$/i.test(o.n)) o.n += ' ' + m[2].trim();
  else if (m && /^gratuit[ao]s?$/i.test(m[2].trim())) o.valor = 'Gratuita';   // «Instruido (gratuita)»: the book gives it free, it is not a detail
  else if (m) o.detalle = m[2].trim();
  // the book's name for it when the compendium has another («Convocador» is the Invocador…); «Maleficio menor (debilidad demoníaca: …)» is that Flaw
  const dem = /^maleficio\s+menor$/i.test(o.n) && o.detalle && /^debilidad\s+demon[ií]aca\s*:?\s*(.*)$/i.exec(o.detalle);
  if (dem) { o.n = 'Debilidad demoníaca'; if (dem[1]) o.detalle = dem[1].trim(); else delete o.detalle; }
  else if (VD_ALIAS[tkey(o.n)]) o.n = VD_ALIAS[tkey(o.n)];
  if (veces > 1) o.veces = veces;
  if (nota.length) o.nota = nota.join(' ').trim();
  return o;
}
// a name, not a piece of a sentence that its commas cut («lo que para un elemental significa 3 semanas…»)
const esNombre = o => !!o.n && !(/^[a-záéíóúñ]/.test(o.n) && o.n.split(/\s+/).length >= 4);
// what each name is: 'v' / 'f' by the compendium, the realms' rules (faerie Virtues, magical status) or '' when nobody knows
const VD_F_DE = new Map(VD_F.map(x => [tkey(x.n), x]));
const ESTATUS_DE = new Map(TIPOS_M.map(x => [tkey(x[1]), { d: 'V', t: x[2] }]).concat(ESTATUS_M.map(x => [tkey(x[1]), { d: /^Defecto/.test(x[2]) ? 'D' : 'V', t: x[3] }])));
function claseVD(o) {
  const x = vdNormalize({ n: o.n }), v = !!vdEntry(x, 'virtud'), f = !!vdEntry(x, 'defecto');
  if (v !== f) return v ? 'v' : 'f';
  const r = VD_F_DE.get(tkey(o.n)) || ESTATUS_DE.get(tkey(o.n));
  return r ? (r.d === 'D' ? 'f' : 'v') : '';
}
/* «Virtudes y Defectos: …» → { vd: [{ n, detalle, valor, veces, tipo: 'defecto' (by its place) }], resto }. The book puts the Flaws last
   (social status; Virtues; Flaws): one nobody knows is a Flaw if it comes after the last group with a known Virtue (the first group, the
   status, may be either); with no Virtue known, from the first group with a known Flaw; else only the last group */
function vdDeCualidades(txt) {
  // what comes before «Virtudes y Defectos:» (the Infernal's «Jerarquía: 1.») stays in the rest of the text
  const t = String(txt || ''), m = /(^|\.\s+)(?:Virtudes y Defectos|Virtues (?:and|&) Flaws):\s*/i.exec(t), antes = m ? t.slice(0, m.index + (m[1] ? 1 : 0)).trim() : '';
  const s = m ? t.slice(m.index + m[0].length) : t;
  const [lista, resto0] = hastaPunto(s), resto = [antes, resto0].filter(Boolean).join(' ');
  const grupos = /^ningun[oa]s?\b/i.test(lista.trim()) ? [] : partes(lista, ';');
  const vd = grupos.flatMap((g, gi) => partes(g, ',').map(x => item(x, gi))).filter(esNombre);
  const tras = vd.filter(o => o.g >= 1), conVir = tras.filter(o => claseVD(o) === 'v').map(o => o.g), conDef = tras.filter(o => claseVD(o) === 'f').map(o => o.g);
  const desde = grupos.length < 2 ? Infinity : Math.min(grupos.length - 1, conVir.length ? Math.max(...conVir) + 1 : conDef.length ? Math.min(...conDef) : grupos.length - 1);
  vd.forEach(o => { if (o.g >= desde) o.tipo = 'defecto'; delete o.g; });
  return { vd: vd, resto: resto };
}
/* «Cualidades e Inferioridades Mágicas: Gigantesco, Poder Mayor (x2); Aguante Mejorado…; Apariencia Monstruosa» → [{ n, …, inf }]:
   the creature rules say which is which; one they do not name goes with the one before it in its group, or by its place (the last
   groups are Inferiorities) */
const CUAL_DE = new Map(CUALIDADES_M.map(x => [tkey(x.n), { inf: /^I/.test(x.g), t: x.t }]).concat(CUALIDADES.map(x => [tkey(x.n), { inf: false, t: x.t }])));
const cualDe = n => CUAL_DE.get(tkey(n)) || CUAL_DE.get(tkey(String(n).replace(/\s+(a|de|del|contra)\s+.*$/i, ''))) || null;
function cualidadesDe(lista, conInf) {
  const grupos = partes(hastaPunto(lista)[0], ';'), out = [];
  let ultimaCual = -1;
  grupos.forEach((g, gi) => partes(g, ',').forEach(x => { const o = item(x, gi), k = cualDe(o.n); if (k && !k.inf) ultimaCual = gi; out.push(o); }));
  out.forEach((o, i) => {
    const k = cualDe(o.n);
    o.inf = k ? k.inf : !conInf ? false : (out[i - 1] && out[i - 1].g === o.g) ? out[i - 1].inf : o.g > ultimaCual && grupos.length > 1;
    delete o.g;
  });
  return out.filter(esNombre);
}
// the labelled parts of the text, as the sheet splits them («Cualidades: …. Orden: …»)
// (the core book's sheets also part with « · », and sometimes put «Cualidades:» with no full stop before it)
const etiquetas = t => String(t || '').split(/(?<=\.)\s+(?=[A-ZÁÉÍÓÚÑ][^:.]{1,40}: )|\s+·\s+|\s+(?=(?:Cualidades|Temperamento)[^:.]{0,40}: )|(?<=\.)\s+(?=(?:Aguante [+\-−–]?\d|Sus Habilidades son ))/).filter(Boolean).map(x => /^([A-ZÁÉÍÓÚÑ][^:.]{1,40}): ([\s\S]*)$/.exec(x) || [null, '', x]);
// what the Ficha already shows (combat, Soak, wounds) or another tab (powers, abilities) is not repeated
const YA_EN_FICHA = /^(soak|wound penalties|natural weapons|aguante|combate|heridas|penaliza|poderes?\b|poder (m[aá]gico|feérico|feerico|divino|infernal)|habilidades|armas naturales)/i;
/* the text in two: what the Ficha shows and what belongs to the fight («Combate:», «Aguante:», «Armas naturales:», the wounds), which goes in
   «Combate y equipo» (equipo.js). After «Combate:», the sentences with no label of another subject go with it («Hacha de asta: Ini 0…») */
const DE_COMBATE = /^(aguante|combate|armas naturales|heridas|penaliza\S* por heridas|soak|combat|natural weapons|wound penalties)/i;
const DE_FICHA = /^(virtu|cualidad|qualit|inferior|orden|debilidad|jerarq|coro|nota|power|warping|virtue|abilit|estaci|poder|habilidad|tama[ñn]o|decrep|puntuaci|caracter|tempera|rango|artes|hechizos|edad|confianza|vis|rasgos)/i;
function partesFicha(txt, ataques) {
  const ficha = [], combate = [], arma = new Set((ataques || []).map(a => tkey(a.n)));   // (a note labelled with one of its attacks: «Mordisco: …»)
  let en = false;
  etiquetas(txt).forEach(([, l, t]) => {
    if (!l && /^Aguante\s/.test(t)) { combate.push(['Aguante', t.replace(/^Aguante\s+/, '')]); en = true; return; }
    if (/^Sus Habilidades son /.test(l || t)) { ficha.push([l, t]); return; }
    en = l ? DE_COMBATE.test(l) || arma.has(tkey(l)) || (en && !DE_FICHA.test(l)) : en;
    (en ? combate : ficha).push([l, t]);
  });
  return { ficha, combate };
}
/* the notes of the fight; without the ones that say nothing new: an attack or a Soak that are already figures, and the wounds of its Size as the rules have them */
const cifrasDe = t => (String(t).match(/\d+/g) || []).join(' ');
const notasCombate = c => partesFicha(c && c.cualidades, c && c.ataques).combate.concat((c && c.equipo ? partesEquipo(c.equipo).naturales : []).map(t => ['Armas naturales', t]))
  .filter(([l, t]) => !(/^(heridas|penaliza|wound)/i.test(l) && [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8].some(tam => { const q = 5 + tam, R = q < 1 ? 1 : q, f = i => (R === 1 ? '' + i : (R * (i - 1) + 1) + ' ' + R * i);
    return cifrasDe(t.replace(/[−–-]\s*[135]\s*(?=\()/g, '')) === [1, 2, 3, 4].map(f).join(' ') + ' ' + (4 * R + 1); })) && !/^(n\/?a|variable)\.?$/i.test(String(t).trim()));
/* «Equipo» of a creature's sheet: what it carries, and the «Armas naturales: …» that some sheets put there */
function partesEquipo(t) {
  const m = /(?:^|[.;·]\s*)Armas naturales:?\s*([\s\S]*)$/i.exec(String(t || ''));
  return m ? { lleva: String(t).slice(0, m.index).trim(), naturales: [m[1].trim()].filter(Boolean) } : { lleva: String(t || '').trim(), naturales: [] };
}
const equipoFicha = c => partesEquipo(c && c.equipo).lleva;
/* all of a creature's sheet: { virtudes, defectos, cualidades, inferioridades, otros: [[label, text]] } */
function vdCriatura(c) {
  const out = { virtudes: [], defectos: [], cualidades: [], inferioridades: [], otros: [] };
  const E = etiquetas(c && c.cualidades);
  // a short list with no label at all («Características Mejoradas.», «Maña con Intriga.») is its Virtues and Flaws
  if (E.length === 1 && !E[0][1] && String(E[0][2]).trim().length < 90 && partes(hastaPunto(E[0][2].trim())[0], ',;').every(x => x.split(/\s+/).length <= 5)) E[0] = [null, 'Virtudes y Defectos', E[0][2].trim()];
  E.forEach(([, l, t]) => {
    if (/^(virtudes y defectos|virtues (and|&) flaws)$/i.test(l)) {
      vdDeCualidades(t).vd.forEach(o => {
        const k = claseVD(o);
        (o.tipo === 'defecto' || k === 'f' ? out.defectos : out.virtudes).push(o);
        delete o.tipo;
      });
    } else if (/^(cualidades|qualities)/i.test(l)) cualidadesDe(t, /inferioridad/i.test(l)).forEach(o => (o.inf ? out.inferioridades : out.cualidades).push(o));
    else if (/^inferioridades/i.test(l)) cualidadesDe(t, true).forEach(o => { o.inf = true; out.inferioridades.push(o); });
    else if (l && !YA_EN_FICHA.test(l) && String(t).trim()) out.otros.push([l, t.trim()]);
  });
  return out;
}
const tieneVD = c => { const x = vdCriatura(c); return !!(x.virtudes.length || x.defectos.length || x.cualidades.length || x.inferioridades.length); };

/* ---------- the tab */
const etiqueta = o => o.n + (o.veces > 1 ? ' ×' + o.veces : '') + (o.detalle ? ' (' + o.detalle + ')' : '') + (o.valor ? ' · ' + o.valor : '');
// one Virtue or Flaw: the compendium's card when it knows it (the info button); if not, what the realm's rules say of it
function filaVD(o, clase) {
  const x = vdNormalize({ n: o.n }), e = vdEntry(Object.assign(x, o.valor ? { valor: o.valor } : {}), clase);
  const otro = !e && (VD_F_DE.get(tkey(o.n)) || ESTATUS_DE.get(tkey(o.n)));
  const nombre = e ? h('button', { type: 'button', class: 'info-btn', onclick: () => vdInfo(Object.assign({}, x, { detalle: o.detalle || '', ser: true }), clase) }, h('b', { text: etiqueta(o) })) : h('b', { text: etiqueta(o) });
  return h('li', null, [h('div', { class: 'm-vd-h' }, [imgSer({ n: o.n }, clase, VD_F_DE.get(tkey(o.n)) ? 'hada' : otro ? 'gente' : '', e), nombre, e && e.valor ? h('span', { class: 'm-vd-t', text: e.valor }) : null].filter(Boolean)), o.nota ? h('div', { class: 'm-vd-n', text: o.nota }) : null,
    otro && otro.t ? h('details', { class: 'm-vd-n' }, [h('summary', null, 'Qué hace'), h('p', { text: otro.t })]) : null].filter(Boolean));
}
function filaCual(o, clase) {
  const k = cualDe(o.n);
  return h('li', null, [h('div', { class: 'm-vd-h' }, [imgSer({ n: o.n }, clase, 'huella'), h('b', { text: etiqueta(o) })]), o.nota ? h('div', { class: 'm-vd-n', text: o.nota }) : null,
    k && k.t ? h('details', { class: 'm-vd-n' }, [h('summary', null, 'Qué hace'), h('p', { text: k.t })]) : null].filter(Boolean));
}
function pjCriaturaVirtudes(content, pj) {
  const x = vdCriatura(pj.criatura || {});
  const grupo = (t, l, fila) => [h('h3', { text: t }), l.length ? h('ul', { class: 'm-vd' }, l.map(fila)) : h('p', { class: 'note', text: 'Ninguna.' })];
  content.append(...grupo('Virtudes', x.virtudes, o => filaVD(o, 'virtud')), ...grupo('Defectos', x.defectos, o => filaVD(o, 'defecto')));
  if (x.cualidades.length || x.inferioridades.length) content.append(...grupo('Cualidades', x.cualidades, o => filaCual(o, 'cualidad')), ...grupo('Inferioridades', x.inferioridades, o => filaCual(o, 'inferioridad')));
  if (x.otros.length) content.append(h('h3', { text: 'Más del libro' }), ...x.otros.map(([l, t]) => h('p', null, [h('b', { text: l + ': ' }), t])));
  content.appendChild(h('p', { class: 'fh', text: 'Sacadas de «Cualidades, Virtudes y Defectos» de su ficha: para cambiarlas, edita la criatura. Las cifras del libro ya las llevan puestas.' }));
}

export { equipoFicha, notasCombate, partes, partesFicha, pjCriaturaVirtudes, tieneVD, vdCriatura, vdDeCualidades };
