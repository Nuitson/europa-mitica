/* Informidad (Reglas básicas, «Informidad»): los puntos se ganan por vivir en un aura de 6 o más, por efectos místicos poderosos o
   constantes y por pifias místicas; la puntuación sube como una Habilidad (5 × la puntuación que se va a alcanzar).
   - Cada personaje guarda su exposición (pj.exposicion): el aura en que vive y cuánto tiempo, y sus efectos místicos.
   - «Pasar a…» propone los puntos de cada estación (propuestasInf); se anotan en el reparto de la estación como «Informidad».
   - Los efectos de la puntuación (Defectos, Virtud mística, Defectos Mayores) se apuntan en pj.infNotas. */
import { h, fmt } from '../base.js';
import { S, SEASONS } from './state.js';
import { dbWrite, field, inp, localPut, openModal, pjsSorted, sel, stamp } from './core.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { abCost, abLvl, calc, canWrite, curSeason, entriesOf, numv } from './rules.js';
import { envDe } from './envejecimiento.js';
import { REINOS } from './combate.js';

/* Vivir en auras poderosas: lo que gana quien está siempre dentro, la mitad del tiempo o con visitas frecuentes (aura 6 a 10) */
const TASA = { siempre: ['1/a', '1/a', '2/a', '1/e', '1/m'], mitad: [0, '1/2a', '1/a', '2/a', '1/e'], visitas: [0, 0, 0, '1/a', '2/a'] };
const TASA_TXT = { '1/a': '1 al año', '2/a': '2 al año', '1/2a': '1 cada dos años', '1/e': '1 por estación', '1/m': '1 al mes (3 por estación)' };
const TIEMPOS = [['', '— no vive en un aura poderosa —'], ['siempre', 'Siempre dentro (vive, trabaja y duerme)'], ['mitad', 'La mitad del tiempo (duerme o trabaja fuera, o 2 semanas sí y 2 no)'], ['visitas', 'Visitas frecuentes (un cuarto del tiempo)']];
/* Texto literal de «Ars Magica» 5.ª edición, cap. X «El Paso del Tiempo» (Informidad) */
const TXT_EF = ["Un personaje sometido constantemente a la influencia de uno o más efectos místicos gana un Punto de Informidad al año por cada efecto. El poder del efecto es irrelevante, sin que importe tampoco si es para el lanzador o para un objetivo diseñado específicamente.", "Cualquiera que esté sometido a un efecto místico poderoso gana un Punto de Informidad, a menos que haya sido responsable del efecto o haya sido diseñado específicamente para él.", "Un efecto poderoso y continuo que no esté diseñado específicamente para un individuo otorga un Punto de Informidad cuando se aplica por primera vez, y cinco cada año a partir de ese momento: uno porque es un efecto místico constante y uno por estación (cuatro en total) porque es un efecto místico poderoso y continuado.", "Las protecciones se consideran efectos místicos activos mientras protejan a alguien. Dos excepciones notables son Parma Magica y Aegis de la Alianza, que se basan en los avances de Bonisagus.", "El vínculo entre un magus Hermético y su familiar no otorga Puntos de Informidad, ni tampoco los poderes que hayan sido imbuidos en el vínculo.", "Para este propósito, un efecto que esté activo la mitad del tiempo cuenta como constante. Si es menos tiempo, entonces no."];
const TXT_PUNT = ['Los personajes mundanos ganan un Defecto Menor cuando llegan a uno en su Puntuación de Informidad.',
  'Cuando la Puntuación de Informidad llega a 3, el personaje gana un segundo Defecto Menor.',
  'Cuando llega a 5, el personaje gana una Virtud mística Menor vinculada a la fuente primaria de los Puntos de Informidad. Esto detiene la obtención de Puntos de Informidad a partir de ese momento por vivir en auras poderosas del mismo tipo que la Virtud Menor.',
  'Con una Puntuación de Informidad de 6, y por cada punto a partir de ese momento, el personaje gana un Defecto Mayor relacionado con la fuente principal de Informidad.'];
const esMago = pj => /^(Magus|Maga)$/.test(pj.tipo || '');
const idx = (a, e) => a * 4 + e - 1;
const enEst = (k, a, e) => (k === '1/a' ? (e === 4 ? 1 : 0) : k === '2/a' ? (e === 2 || e === 4 ? 1 : 0) : k === '1/2a' ? (e === 4 && a % 2 === 0 ? 1 : 0) : k === '1/e' ? 1 : k === '1/m' ? 3 : 0);
const exposDe = pj => Object.assign({ aura: { nivel: '', tiempo: '' }, mismoReino: false, efectos: [] }, pj.exposicion || {});

function tasaAura(ex) {
  const n = Math.round(numv(ex.aura && ex.aura.nivel)), t = ex.aura && ex.aura.tiempo;
  if (n < 6 || !TASA[t] || ex.mismoReino) return null;
  return TASA[t][Math.min(n, 10) - 6] || null;
}

/* the effects that touch the character: the ones written down and, if the longevity ritual is on, the ritual */
function efectosDe(pj) {
  const l = (exposDe(pj).efectos || []).map(x => Object.assign({}, x));
  if (envDe(pj).rit) l.push({ n: 'Ritual de Longevidad', poderoso: false, constante: true, propio: true, ritual: true });
  return l;
}

/* the points the character gains in the season (a, e): [{ txt, px }] */
function puntosDe(pj, a, e) {
  const ex = exposDe(pj), out = [], i = idx(a, e), k = tasaAura(ex);
  if (k) { const px = enEst(k, a, e); if (px) out.push({ txt: 'aura de ' + ex.aura.nivel + ': ' + TASA_TXT[k], px: px }); }
  efectosDe(pj).forEach(x => {
    const d = x.desde ? idx(numv(x.desde.a), numv(x.desde.e)) : null, f = x.hasta ? idx(numv(x.hasta.a), numv(x.hasta.e)) : null;
    if (d != null && i < d) return;
    if (f != null && i > f) return;
    const ajeno = x.poderoso && !x.propio, nom = x.n || 'efecto';
    if (ajeno && d === i) out.push({ txt: nom + ' (poderoso, al aplicarse)', px: 1 });
    if (x.constante) {
      if (e === 4) out.push({ txt: nom + ' (constante, 1 al año)', px: 1 });
      if (ajeno) out.push({ txt: nom + ' (poderoso y continuo, 1 por estación)', px: 1 });
    }
  });
  return out;
}

/* what «Pasar a…» proposes: the points of the season that ends */
function propuestasInf(a, e) {
  const out = [];
  pjsSorted(false).forEach(p => {
    const ps = puntosDe(p, a, e), px = ps.reduce((s, x) => s + x.px, 0);
    if (!px) return;
    const ex = S.av[p._id + '--' + a + '-' + e];
    if (ex && (ex.reparto || []).some(r => r.auto === 'inf-auto')) return;
    out.push({ tag: 'Informidad', txt: p.nombre + ': +' + px + (px === 1 ? ' punto' : ' puntos') + ' de Informidad (' + ps.map(x => x.txt).join('; ') + ')', run: () => escribe(p._id, a, e, px, ps) });
  });
  return out;
}
async function escribe(id, a, e, px, ps) {
  const docId = id + '--' + a + '-' + e, ex = S.av[docId], row = { r: 'Informidad', px: px, auto: 'inf-auto' };
  const doc = ex ? stamp(Object.assign({}, ex, { reparto: (ex.reparto || []).concat([row]) }), false)
    : stamp({ pj: id, anio: a, est: e, tipo: 'Informidad', actividad: 'Exposición mística', reparto: [row], nota: ps.map(x => x.txt).join('; ') }, true);
  const ok = await dbWrite(() => S.db.doc('avance/' + docId).set(doc), null);
  if (ok) localPut('av', docId, doc);
  return ok;
}

/* the points of a botch or a Twilight (Magia Hermética): into the current season's Informidad row, as the sheet does for the year's exposure */
async function anotaInformidad(id, px, nota) {
  const cs = curSeason(), a = cs[0], e = cs[1], docId = id + '--' + a + '-' + e, ex = S.av[docId], row = { r: 'Informidad', px: px, auto: 'inf-magia' };
  const doc = ex ? stamp(Object.assign({}, ex, { reparto: (ex.reparto || []).concat([row]) }), false)
    : stamp({ pj: id, anio: a, est: e, tipo: 'Informidad', actividad: 'Exposición mística', reparto: [row], nota: nota || '' }, true);
  const ok = await dbWrite(() => S.db.doc('avance/' + docId).set(doc), px + (px === 1 ? ' punto' : ' puntos') + ' de Informidad anotados');
  if (ok) localPut('av', docId, doc);
  return ok;
}

/* un punto o más de experiencia de un rasgo (una Reputación…) en el reparto de la estación en curso */
async function anotaAvance(id, rasgo, px, nota, tipo) {
  const cs = curSeason(), a = cs[0], e = cs[1], docId = id + '--' + a + '-' + e, ex = S.av[docId], row = { r: rasgo, px: px, ahora: true };   // (ahora: written during play, it counts at once)
  const doc = ex ? stamp(Object.assign({}, ex, { reparto: (ex.reparto || []).concat([row]) }), false)
    : stamp({ pj: id, anio: a, est: e, tipo: tipo || 'Informidad', actividad: nota || rasgo, reparto: [row], nota: nota || '' }, true);
  const ok = await dbWrite(() => S.db.doc('avance/' + docId).set(doc), px + (px === 1 ? ' punto' : ' puntos') + ' de ' + rasgo + ' anotados');
  if (ok) localPut('av', docId, doc);
  return ok;
}

/* what the score does (Reglas básicas): slots for the Flaws and the Virtue the character gets */
function huecos(pj, lv) {
  if (esMago(pj)) return [];
  const l = [];
  if (lv >= 1) l.push('Defecto Menor');
  if (lv >= 3) l.push('Segundo Defecto Menor');
  if (lv >= 5) l.push('Virtud mística Menor');
  for (let i = 6; i <= lv; i++) l.push('Defecto Mayor (puntuación ' + i + ')');
  return l;
}

function openInformidad(pjId, re) {
  const pj = S.pj[pjId];
  if (!pj) return;
  const can = canWrite();
  const c = calc(pj, entriesOf(pjId)), lv = abLvl(c.inf);
  const ex = exposDe(pj), efectos = (ex.efectos || []).map(x => Object.assign({}, x));
  const notas = Array.isArray(pj.infNotas) ? pj.infNotas.map(x => Object.assign({}, x)) : [];
  const cs = curSeason(), csA = cs[0], csE = cs[1], body = [];
  const falta = abCost(lv + 1) - c.inf;
  body.push(h('p', { class: 'fh', text: 'Puntuación ' + lv + ' (' + fmt(c.inf) + ' puntos). Para la ' + (lv + 1) + ' faltan ' + fmt(falta) + ' puntos. Cuando un personaje pifia una tirada para invocar un efecto místico (por ejemplo, un hechizo Hermético o una habilidad excepcional), gana un Punto de Informidad por cada cero que saque en los dados de pifia. Anótalos como «Informidad» en el reparto de la estación.' }));
  // aura
  const resumen = h('p', { class: 'note' });
  const upd = () => {
    const tmp = Object.assign({}, pj, { exposicion: { aura: ex.aura, mismoReino: ex.mismoReino, efectos: efectos } });
    const a = csA;
    const anual = [1, 2, 3, 4].reduce((s, e) => s + puntosDe(tmp, a, e).filter(x => !/al aplicarse/.test(x.txt)).reduce((t, x) => t + x.px, 0), 0);
    resumen.textContent = anual ? 'Gana unos ' + anual + (anual === 1 ? ' punto' : ' puntos') + ' de Informidad al año con esta exposición.' : 'Con esta exposición no gana puntos de Informidad.';
  };
  body.push(field('Aura en la que vive (6 a 10)', inp(ex.aura.nivel, v => { ex.aura.nivel = v === '' ? '' : Number(v); upd(); }, { type: 'number', min: '0', max: '10', inputmode: 'numeric', placeholder: 'nivel', disabled: !can })));
  body.push(field('Tiempo dentro del aura', sel(TIEMPOS, ex.aura.tiempo || '', v => { ex.aura.tiempo = v; upd(); }, { disabled: !can })));
  body.push(h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: !!ex.mismoReino, disabled: !can, onchange: ev => { ex.mismoReino = ev.target.checked; upd(); } }),
    ' Sus habilidades místicas son del mismo reino que el aura (un magus en un aura mágica): no gana puntos por vivir en ella']));
  // effects
  const lista = h('div', { class: 'inf-ef' });
  function draw() {
    lista.replaceChildren();
    if (envDe(pj).rit) lista.appendChild(h('p', { class: 'fh', text: 'Ritual de Longevidad activo. Los efectos con duración Momentánea no son efectos continuos. Los Rituales de Longevidad Herméticos sí lo son, y por ello otorgan un Punto de Informidad al año como efecto místico continuo, aunque no lo hagan por ser un efecto místico poderoso.' }));
    efectos.forEach((x, i) => {
      const d = x.desde || (x.desde = { a: csA, e: csE });
      lista.appendChild(h('div', { class: 'rep-row' }, [
        inp(x.n || '', v => { x.n = v; upd(); }, { placeholder: 'Efecto (Vuelo, protección…)', disabled: !can }),
        h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: !!x.poderoso, disabled: !can, onchange: ev => { x.poderoso = ev.target.checked; upd(); } }), ' poderoso (magnitud 6+)']),
        h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: !!x.constante, disabled: !can, onchange: ev => { x.constante = ev.target.checked; upd(); } }), ' constante']),
        h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: !!x.propio, disabled: !can, onchange: ev => { x.propio = ev.target.checked; upd(); } }), ' lo lanzó él o es para él']),
        inp(d.a, v => { d.a = v === '' ? '' : Number(v); upd(); }, { type: 'number', inputmode: 'numeric', placeholder: 'año', 'aria-label': 'Año desde el que le afecta', style: 'width:5.5em', disabled: !can }),
        sel(SEASONS.map((s, k) => [k + 1, s]), d.e || 1, v => { d.e = Number(v); upd(); }, { disabled: !can }),
        can ? h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar el efecto', onclick: () => { efectos.splice(i, 1); draw(); upd(); } }, '×') : null]));
    });
    if (can) lista.appendChild(h('button', { type: 'button', class: 'lnk', onclick: () => { efectos.push({ n: '', poderoso: false, constante: true, propio: false }); draw(); upd(); } }, '+ Añadir efecto místico'));
  }
  draw();
  body.push(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Efectos místicos que le afectan' }),
    h('div', null, TXT_EF.map(t => h('p', { class: 'fh', text: t }))), lista]));
  body.push(resumen);
  upd();
  // the realm the character is tied to (Auras de los Reinos): belongs to one (its own power) or is akin to several
  const reinos = Object.assign({ pertenece: '', afin: [] }, pj.reinos || {}); reinos.afin = (reinos.afin || []).slice();
  body.push(field('Reino al que pertenece', sel(REINOS, reinos.pertenece || '', v => { reinos.pertenece = v; if (v) reinos.afin = []; }, { disabled: !can })));
  body.push(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Reinos a los que es afín' }), h('div', { class: 'actions' }, REINOS.filter(r => r[0]).map(r => h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: reinos.afin.includes(r[0]), disabled: !can, onchange: ev => { reinos.afin = ev.target.checked ? reinos.afin.concat([r[0]]) : reinos.afin.filter(x => x !== r[0]); if (ev.target.checked) reinos.pertenece = ''; } }), ' ' + r[1]]))),
    h('p', { class: 'fh', text: 'Quien pertenece a un reino no es afín a otro. Un magus es afín al reino mágico. Las criaturas con puntuaciones de Poder son completamente inmunes a la Informidad, pues ya son parte de uno de los reinos místicos.' })]));
  // effects of the score
  const hs = huecos(pj, lv);
  const efTxt = h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Efectos de la puntuación ' + lv })]);
  if (esMago(pj)) efTxt.appendChild(h('p', { class: 'fh', text: 'Los magi Herméticos son más propensos al Crepúsculo debido a su Puntuación de Informidad. Esto remplaza los efectos normales.' }));
  else TXT_PUNT.forEach(t => efTxt.appendChild(h('p', { class: 'fh', text: t })));
  hs.forEach((t, i) => {
    notas[i] = notas[i] || { tipo: t, nombre: '' };
    efTxt.appendChild(field(t, inp(notas[i].nombre || '', v => { notas[i].nombre = v; notas[i].tipo = t; }, { placeholder: 'Cuál es (debe reflejar la fuente principal de la Informidad)', disabled: !can })));
  });
  body.push(efTxt);
  // saved as it changes (autoguardado.js)
  const patchDe = () => ({ exposicion: { aura: { nivel: ex.aura.nivel === '' ? '' : numv(ex.aura.nivel), tiempo: ex.aura.tiempo || '' }, mismoReino: !!ex.mismoReino, efectos: efectos.filter(x => String(x.n || '').trim() || x.poderoso || x.constante) }, infNotas: notas.filter(x => x && x.nombre), reinos: { pertenece: reinos.pertenece || '', afin: reinos.pertenece ? [] : reinos.afin } });
  let auto = null;
  if (re && re.antes) re.antes();   // (drawn again from what is saved: the old window goes away just now)
  const close = openModal('Informidad · ' + pj.nombre, body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  if (!can) return;
  const caja = [...document.querySelectorAll('.modal')].pop();
  if (re && re.como) restaura(caja, re.como);
  auto = autoGuardado({ caja: caja, foto: () => JSON.stringify(patchDe()), rutas: ['personajes/' + pjId], cierra: () => close(),
    guardar: async () => {
      const patch = patchDe();
      if (!(await dbWrite(() => S.db.doc('personajes/' + pjId).update(stamp(patch)), null))) return false;
      localPut('pj', pjId, Object.assign({}, S.pj[pjId], patch));
      return true;
    },
    recargar: como => { if (S.pj[pjId]) openInformidad(pjId, { como: como, antes: () => close() }); else close(); } });
}

export { anotaAvance, anotaInformidad, efectosDe, huecos, openInformidad, propuestasInf, puntosDe, tasaAura };
