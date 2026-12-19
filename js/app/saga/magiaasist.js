/* Magia Hermética en la mesa (libro básico, cap. VII): los asistentes de la ficha de un magus.
   - «Magia Hermética» (openMagia): Crepúsculo de los Magi, Certamen, Concentración, Lanzamiento Rápido y Apuntar, el Don y consulta
     (Bono por Forma, Límites de la Magia, vis, Improntas, Misterios, pifias, habilidades de los hechizos dominados).
   - «Manufactura con Rego» (pManu): la tirada de Precisión de la magia de manufactura de «Alianzas» (sección 4), con su texto y su tabla.
   - «Tableta de lanzamiento» (pTableta): lanzar un hechizo con una tableta de «Alianzas» (págs. 121–122) y su tabla de resultados.
   - tiraLanzamiento: la tirada de un hechizo de la ficha con su coste de Fatiga, las pifias y la Informidad que dan.
   Las reglas y las tablas están en magiaregla.js; aquí solo la pantalla y las tiradas. */
import { h, fmt } from '../base.js';
import { ARTS_F, ARTS_T } from '../base.js';
import { S } from './state.js';
import { dbWrite, inp, localPut, openModal, pjsSorted, sel, stamp, toast } from './core.js';
import { abLvl, artLvl, auraNow, calc, canWrite, castAura, entriesOf, estadoFisico, habLevel, magiaAura, manaArt, numv, pjCar, saveHurt, sgn, spellTotal, domLvl } from './rules.js';
import { estres } from './combate.js';
import { dadoEstres } from './envejecimiento.js';
import { anotaInformidad } from './informidad.js';
import { openDecideCrep } from './crepusculo.js';
import { efectosDe } from './virtudesjuego.js';
import * as M from './magiaregla.js';
import { pifiaDoble } from './reinosregla.js';
import { TABLETAS } from './bibliotecalibro.js';
import { autoGuardado } from './autoguardado.js';

const simple = () => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % 10 + 1; };
const caras = d => d.caras.join(' → ') + (d.caras.length > 1 ? ' = ' + d.v : '');
const ceros = d => (d.pifia ? (d.dados || []).filter(n => n === 0).length : 0);
const nota = t => h('p', { class: 'fh', text: t });
const esMaster = () => S.owner === true && canWrite();
const salida = () => h('p', { class: 'note', 'aria-live': 'polite' });
/* un dado de estrés con pifia y n dados de pifia (0 o menos: no puede pifiar) */
function estresN(n) { const d = estres(Math.max(1, n)); if (n < 1 && d.pifia) { d.pifia = false; d.txt += ' (sin dados de pifia)'; } return d; }
/* los dados de verdad: las caras que has sacado, en orden («1 1 6»: dos unos y un 6 = 24). Vacío: null (tira la web). Si sale 0 en un dado de
   estrés, los que siguen son los dados de pifia («0 3 0»). plano: el dado del rival (sin pifia: el 0 vale 10). Si algo no cuadra, lanza un Error con lo que falta. */
function dadosDe(txt, plano) {
  const t = String(txt || '').trim();
  if (!t) return null;
  const n = t.split(/[^0-9]+/).filter(Boolean).map(Number);
  if (!n.length || n.some(x => x > 10)) throw new Error('Los dados van de 0 a 10: «' + t + '» no vale.');
  if (n[0] === 0 && !plano) {
    const pif = n.slice(1);
    if (!pif.length) throw new Error('Salió un 0: apunta también los dados de pifia («0 3 0»).');
    return { v: 0, caras: [0], pifia: pif.some(x => x === 0), dados: pif, txt: '0' + (pif.some(x => x === 0) ? ' · pifia (' + pif.join(', ') + ')' : ' · sin pifia (' + pif.join(', ') + ')') };
  }
  let x = 1, i = 0, r = n[0];
  const caras = [r];
  while (r === 1) {
    x *= 2;
    if (++i >= n.length) throw new Error('Salió un 1: se dobla y se tira otra vez; apunta el dado siguiente («1 6»).');
    r = n[i]; caras.push(r);
    if (r === 0) r = 10;
  }
  if (i < n.length - 1) throw new Error('Sobran dados: solo se sigue tirando mientras sale 1.');
  return { v: x * (r === 0 ? 10 : r), caras: caras, pifia: false, txt: caras.join(' → ') + (caras.length > 1 ? ' = ' + x * (r === 0 ? 10 : r) : '') };
}
const simpleDe = txt => {
  const t = String(txt || '').trim();
  if (!t) return null;
  const v = Number(t);
  if (!Number.isInteger(v) || v < 0 || v > 10) throw new Error('El dado simple va de 1 a 10 (el 0 vale 10).');
  return v || 10;
};
/* una casilla numérica con su rótulo */
function num(label, val, on, attrs) {
  const i = inp(val == null ? '' : String(val), v => on(v), Object.assign({ type: 'number', inputmode: 'numeric', style: 'width:5.5em', 'aria-label': label }, attrs || {}));
  return { el: h('label', { class: 'fh' }, [label + ' ', i]), i: i };
}
const arteDe = (c, a) => artLvl(c.arts[a]) + manaArt(c, a);
const cars = pj => pjCar(pj);
const botchAura = (pj, c) => numv(magiaAura(pj, c).botch);

/* =================================================================== la tirada de un hechizo de la ficha */
/* x: el hechizo; punt: su puntuación de lanzamiento con todo (aura, voz, gestos, vis…); ritual: Magia Ritual; calma: sin presión; vis: peones gastados */
function tiraLanzamiento(o) {
  const { pj, id, c, x, punt } = o, nivel = numv(x.nivel), dom = domLvl(c, x);
  const oro = Math.max(0, numv(pj.familiar && pj.familiar.lazos && pj.familiar.lazos.oro)), bot0 = Math.max(1, 1 + botchAura(pj, c) + (o.vis || 0) - oro) - dom, bot = pifiaDoble(bot0, (o.regioExtrana ? 1 : 0) + (o.visInfernal ? 1 : 0));
  let d, plano = false;
  if (o.ritual) d = estresN(bot);
  else if (o.calma && !dom) { d = { v: simple(), caras: [0], pifia: false, dados: [] }; d.caras = [d.v]; plano = true; }
  else if (o.calma) d = Object.assign(dadoEstres(), { pifia: false, dados: [] });
  else d = estresN(bot);
  const total = d.pifia ? 0 : punt + d.v;
  const margen = total - nivel, fx = o.ritual ? M.fatigaRitual(margen) : M.fatigaFormulaica(margen);
  const z = ceros(d), pen = total - nivel;
  const est = estadoFisico(pj), quedan = est.tr.length - 1 - est.fl, herida = M.heridaPorFatiga(quedan, fx.fat);
  const txt = (d.pifia ? 'Dado de estrés: ' + d.txt + '; el total se queda en 0' : (plano ? 'Dado simple ' + d.v : 'Dado de estrés ' + (d.v === 0 ? d.txt : caras(d))) + ' + ' + punt + ' = ' + total) + ' contra nivel ' + nivel + ' (margen ' + sgn(margen) + '). '
    + (fx.ok ? 'El hechizo tiene éxito' : 'El hechizo no tiene éxito') + (fx.fat ? ' y pierde ' + fx.fat + (fx.fat === 1 ? ' nivel' : ' niveles') + ' de Fatiga' + (o.ritual ? ' (por agotamiento, se recuperan tras una buena noche de sueño)' : '') : ' y no pierde Fatiga') + '.'
    + (herida ? ' Como le quedan ' + Math.max(0, quedan) + ', además: ' + M.HERIDA_NOM[herida] + '.' : '')
    + (fx.ok && pen > 0 ? ' Penetración: ' + pen + ' + su bono de Penetración (' + (habLevel(c, 'Penetración') + numv(pj.penBono)) + ').' : fx.ok ? ' Penetración: 0 o menos con la tirada sola: no atraviesa ninguna Resistencia Mágica, ni de 0.' : '');
  const box = h('div', { class: 'mg-res' }, [h('p', { class: 'note', text: txt })]);
  const acts = h('div', { class: 'actions' });
  if (canWrite() && id && (fx.fat || herida)) {
    const b = h('button', { type: 'button', class: 'btn ghost' }, 'Marcar la Fatiga' + (herida ? ' y la herida' : ''));
    b.addEventListener('click', () => {
      const e = estadoFisico(S.pj[id] || pj), patch = { fatiga: Math.min(e.tr.length - 1, e.fl + fx.fat) };
      if (herida) { const hw = Object.assign({}, (S.pj[id] || pj).heridas || {}); hw[herida] = Math.max(0, Math.round(numv(hw[herida]))) + 1; patch.heridas = hw; }
      saveHurt(id, patch); b.disabled = true; toast('Fatiga marcada: ' + e.tr[patch.fatiga].n.toLowerCase() + (herida ? ' y ' + M.HERIDA_NOM[herida] : '') + '.');
    });
    acts.appendChild(b);
  }
  if (d.pifia) {
    box.appendChild(h('p', { class: 'note warn', text: 'Pifia: ' + z + (z === 1 ? ' cero' : ' ceros') + ' en los dados de pifia (' + (d.dados || []).join(', ') + '). Cada cero, 1 Punto de Informidad; ' + (z >= 2 ? 'con 2 o más puede entrar en el Crepúsculo de los Magi. ' : '')
      + 'Sugerencia: ' + M.PIFIAS[Math.floor(Math.random() * M.PIFIAS.length)] }));
    if (canWrite() && id && z > 0) {
      const b = h('button', { type: 'button', class: 'btn ghost' }, 'Anotar ' + z + (z === 1 ? ' punto' : ' puntos') + ' de Informidad');
      b.addEventListener('click', async () => { b.disabled = true; if (!(await anotaInformidad(id, z, 'Pifia de «' + (x.n || 'un hechizo') + '»'))) b.disabled = false; });
      acts.appendChild(b);
    }
    if (z >= 2) acts.appendChild(h('button', { type: 'button', class: 'btn', onclick: () => openMagia(id, 'crep', { pts: z }) }, 'Resolver el Crepúsculo'));
  }
  if (acts.childNodes.length) box.appendChild(acts);
  return box;
}

/* =================================================================== el hub */
const ctxDe = (pjId, op) => ({ id: pjId, pj: S.pj[pjId], c: calc(S.pj[pjId], entriesOf(pjId)), can: canWrite(), op: op || {} });
const PIE_TXT = 'Resumen propio de «Ars Magica» 5.ª edición, cap. VII «Magia Hermética» (Atlas Games; edición española de Holocubierta), licencia CC BY-SA 4.0.';
/* the rules of Hermetic magic one by one, in sections, for the buttons of «Reglas varias» (characters.js): [section, [[key, title]]] */
const MAGIA_SECC = [
  ['Lanzar hechizos', [['conc', 'Concentración'], ['rap', 'Lanzamiento rápido y apuntar'], ['tab', 'Tableta de lanzamiento'], ['pifias', 'Pifias de hechizo'], ['dominado', 'Habilidad del hechizo dominado'], ['forma', 'Bono por Forma']]],
  ['El magus y los demás', [['crep', 'Crepúsculo'], ['cert', 'Certamen'], ['don', 'El Don'], ['impronta', 'Impronta y voto sigil']]],
  ['Vis y laboratorio', [['vis', 'Vis en bruto'], ['manu', 'Manufactura con Rego']]],
  ['Teoría y misterios', [['limites', 'Los Límites de la Magia Hermética'], ['misterios', 'Misterios de las Casas']]]];
/* one rule of Hermetic magic in its own window: a panel of the hub (crep, cert…) or a part of «Consulta» (forma, limites…) */
function openReglaMagia(pjId, k) {
  const pj = S.pj[pjId];
  if (!pj) return;
  const ctx = ctxDe(pjId), P = PANEL_FN[k], R = REF.find(x => x[0] === k);
  if (!P && !R) return;
  const titulo = (MAGIA_SECC.flatMap(x => x[1]).find(x => x[0] === k) || [k, R ? R[1] : k])[1];
  const cuerpo = P ? P(ctx) : h('div', { class: 'mg-ref' }, R[2](ctx));
  const close = openModal(titulo + ' · ' + pj.nombre, [h('div', { class: 'mg-panel' }, cuerpo), h('p', { class: 'fh', text: PIE_TXT })], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}
function openMagia(pjId, panel, op) {
  const pj = S.pj[pjId];
  if (!pj) return;
  const ctx = ctxDe(pjId, op);
  const PANELES = [['crep', 'Crepúsculo', pCrep], ['cert', 'Certamen', pCert], ['conc', 'Concentración', pConc], ['rap', 'Lanzamiento rápido y apuntar', pRapido], ['don', 'El Don', pDon], ['manu', 'Manufactura con Rego', pManu], ['tab', 'Tableta de lanzamiento', pTableta], ['ref', 'Consulta', pRef]];
  const area = h('div', { class: 'mg-panel' });
  const tabs = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Asistente de Magia Hermética' });
  function show(k) {
    tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k ? 'true' : 'false'));
    area.replaceChildren((PANELES.find(p => p[0] === k) || PANELES[0])[2](ctx));
  }
  PANELES.forEach(p => tabs.appendChild(h('button', { type: 'button', class: 'seg', 'data-k': p[0], onclick: () => show(p[0]) }, p[1])));
  const pie = h('p', { class: 'fh', text: PIE_TXT });
  const close = openModal('Magia Hermética · ' + pj.nombre, [tabs, area, pie], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  show(PANELES.some(p => p[0] === panel) ? panel : 'crep');
}

/* =================================================================== Crepúsculo de los Magi */
function pCrep(ctx) {
  const { pj, c, id } = ctx, car = cars(pj), op = ctx.op || {};
  const st = { inf: abLvl(c.inf), pts: op.pts || 2, aura: numv(auraNow().nivel), sab: habLevel(c, 'Sabiduría Enigmática'), vit: numv(car.Vitalidad), conc: habLevel(c, 'Concentración'), vim: M.bonoForma(arteDe(c, 'Vim')), int: numv(car.Inteligencia), entra: false, res: null };
  const root = h('div', { class: 'mg-crep' }), tiradas = h('div'), efectos = h('div'), F = { evi: '', evi2: '', com: '', riv: '', sim: '' };
  // only the formulas: when (2+ points of Warping at once), avoiding it and understanding it
  root.appendChild(h('ul', { class: 'crep-f' }, [
    h('li', null, [h('b', { text: 'Cuándo: ' }), '2 o más Puntos de Informidad de golpe (se suman antes de tirar).']),
    h('li', null, [h('b', { text: 'Evitarlo: ' }), 'dado de estrés + Vitalidad + Concentración + bono de Vim ≥ Informidad + puntos ganados + Sabiduría Enigmática + aura + dado de estrés.']),
    h('li', null, [h('b', { text: 'Comprenderlo: ' }), 'dado de estrés (1 + puntos ganados dados de pifia) + Inteligencia + Sabiduría Enigmática ≥ Informidad + dado de estrés.']),
    h('li', null, [h('b', { text: 'Después: ' }), '+ dado simple Puntos de Informidad; tiempo según la Informidad (−1 escalón por cada punto de sobra al comprenderlo, +1 por cada cero de pifia al no comprenderlo).'])]));
  const campos = [['Puntuación de Informidad', 'inf'], ['Puntos ganados ahora', 'pts'], ['Aura local', 'aura'], ['Sabiduría Enigmática', 'sab'], ['Vitalidad', 'vit'], ['Concentración', 'conc'], ['Bono de Vim', 'vim'], ['Inteligencia', 'int']];
  root.appendChild(h('div', { class: 'fld-row' }, campos.map(([l, k]) => num(l, st[k], v => { st[k] = numv(v); }).el)));
  const caja = (l, k, ph) => h('label', { class: 'fh' }, [l + ' ', inp(F[k], v => { F[k] = v; }, { style: 'width:8.5em', placeholder: ph, 'aria-label': l })]);
  root.appendChild(h('details', { class: 'vdr', open: true }, [h('summary', { text: 'Dados de verdad (opcional)' }),
    h('p', { class: 'fh', text: 'Si tiras dados físicos, apunta aquí las caras en orden (con espacios): «1 1 6» son dos unos y un 6 (= 24); si sale 0, apunta después los dados de pifia («0 3 0»). Lo que dejes vacío lo tira la web.' }),
    h('div', { class: 'fld-row' }, [caja('Evitarlo: tu dado', 'evi', 'p. ej. 1 6'), caja('Evitarlo: el del Crepúsculo', 'evi2', 'p. ej. 4'), caja('Comprenderlo: tu dado', 'com', 'p. ej. 0 3 5'), caja('Comprenderlo: el del Crepúsculo', 'riv', 'p. ej. 7'), caja('Dado simple (Informidad)', 'sim', '1 a 10')])]));
  const lee = fn => { try { return fn(); } catch (e) { toast(e.message); return false; } };
  const b1 = h('button', { type: 'button', class: 'btn' }, 'Tirar para evitarlo'), b2 = h('button', { type: 'button', class: 'btn ghost' }, 'No resistir: entra en Crepúsculo'), b3 = h('button', { type: 'button', class: 'btn' }, 'Comprender el Crepúsculo');
  b3.hidden = true;
  const o1 = salida(), o2 = salida();
  b1.addEventListener('click', () => {
    const fis = lee(() => [dadosDe(F.evi), dadosDe(F.evi2, true)]);
    if (!fis) return;
    const mia = fis[0] || estres(1), d2 = fis[1] || dadoEstres();
    const mio = mia.pifia ? 0 : mia.v + st.vit + st.conc + st.vim, df = st.inf + st.pts + st.sab + st.aura + d2.v;
    const ok = !mia.pifia && mio >= df;
    o1.textContent = 'Evitarlo: ' + mio + ' (dado ' + mia.txt + ', Vit ' + st.vit + ', Conc ' + st.conc + ', Vim ' + st.vim + ') contra ' + df + ' (Inf ' + st.inf + ', ganados ' + st.pts + ', SE ' + st.sab + ', aura ' + st.aura + ', dado ' + d2.caras.join('→') + ') → '
      + (ok ? 'lo evita (2 minutos).' : mia.pifia ? 'pifia: entra y no podrá comprenderlo.' : 'entra en Crepúsculo.');
    st.entra = !ok; st.noComp = mia.pifia; b3.hidden = ok; efectos.replaceChildren(); o2.textContent = '';
  });
  b2.addEventListener('click', () => { o1.textContent = 'No se resiste → entra en Crepúsculo.'; st.entra = true; st.noComp = false; b3.hidden = false; efectos.replaceChildren(); o2.textContent = ''; });
  b3.addEventListener('click', () => {
    const fis = lee(() => [dadosDe(F.com), dadosDe(F.riv), simpleDe(F.sim)]);
    if (!fis) return;
    const nd = 1 + st.pts, mia = fis[0] || estres(nd), riv = fis[1] || estres(nd);
    const mio = mia.pifia ? 0 : mia.v + st.int + st.sab, rival = riv.pifia ? 0 : riv.v + st.inf;
    const comprende = !st.noComp && mio >= rival, z = ceros(mia), sobra = Math.max(0, mio - st.sab - rival);
    const t = M.crepTiempo(st.inf, comprende, sobra, z), extra = fis[2] || simple(), pts = st.pts + extra;
    st.res = { comprende: comprende, pts: pts, extra: extra };
    o2.textContent = 'Comprenderlo: ' + mio + ' (dado ' + mia.txt + ', Int ' + st.int + ', SE ' + st.sab + ') contra ' + rival + ' (Inf ' + st.inf + ', dado ' + riv.txt + (riv.pifia ? ', pifia: 0' : '') + ') → '
      + (comprende ? 'lo comprende' + (sobra ? ' (sobra ' + sobra + ')' : '') : 'no lo comprende' + (z ? ' (' + z + (z === 1 ? ' cero' : ' ceros') + ')' : '')) + '. Tiempo: ' + t.txt + '. Informidad: +' + extra + ' (' + pts + ' en total).';
    efectos.replaceChildren(h('p', { class: 'fl', text: comprende ? 'Efectos buenos (+ cicatriz)' : 'Efectos malos (+ cicatriz)' }),
      h('ul', { class: 'ef-list' }, M.crepEfectos(comprende, pts).map(e => h('li', { class: e.no ? 'fh' : '', title: e.t }, h('b', { text: e.n })))));
    if (esMaster() && id) {
      const dec = h('button', { type: 'button', class: 'btn' }, 'Decidir los efectos…');
      dec.addEventListener('click', () => openDecideCrep(id, { comprende: comprende, pts: pts }));
      efectos.appendChild(h('div', { class: 'actions' }, dec));
      openDecideCrep(id, { comprende: comprende, pts: pts });
    }
    if (ctx.can && id) {
      const solo = op.ya ? extra : pts, b = h('button', { type: 'button', class: 'btn ghost' }, 'Anotar ' + solo + (solo === 1 ? ' punto' : ' puntos') + ' de Informidad' + (op.ya ? ' (los de la pifia ya están)' : ''));
      b.addEventListener('click', async () => { b.disabled = true; if (!(await anotaInformidad(id, solo, 'Crepúsculo: ' + (comprende ? 'lo comprende' : 'no lo comprende')))) b.disabled = false; });
      efectos.appendChild(h('div', { class: 'actions' }, b));
    }
  });
  root.append(h('div', { class: 'actions' }, [b1, b2]), o1, h('div', { class: 'actions' }, b3), o2, efectos, tiradas);
  root.appendChild(h('details', { class: 'vdr' }, [h('summary', { text: 'Tiempo según la Informidad' }), h('ol', null, M.CREP_TIEMPO.map((t, i) => h('li', { text: 'Informidad ' + (i + 1) + (i === 9 ? ' o más' : '') + ': ' + t })))]));
  return root;
}

/* =================================================================== Certamen */
function pCert(ctx) {
  const { pj, c } = ctx, root = h('div', { class: 'mg-cert' });
  const otros = pjsSorted(false).filter(p => p._id !== ctx.id);
  const lado = { a: { n: pj.nombre, pj: pj, c: c }, b: { n: '', pj: null, c: null } };
  const E = { tec: 'Rego', forma: 'Terram', ini: null, fat: { a: 0, b: 0 }, fin: false, orden: null };
  const log = h('ul', { class: 'ef-list', 'aria-live': 'polite' }), res = salida();
  const S2 = k => lado[k].s;
  function stats(k) {
    const L = lado[k], s = L.s = L.s || {};
    if (L.pj) {
      const ca = cars(L.pj), cc = L.c;
      Object.assign(s, { tec: arteDe(cc, E.tec), forma: arteDe(cc, E.forma), rap: numv(ca.Rapidez), prec: habLevel(cc, 'Precisión'), pre: numv(ca.Presencia), per: numv(ca['Percepción']), int: numv(ca.Inteligencia),
        pen: habLevel(cc, 'Penetración'), vit: numv(ca.Vitalidad), parma: habLevel(cc, 'Parma Magica') });
    } else { s.tec = s.tec || 0; s.forma = s.forma || 0; ['rap', 'prec', 'pre', 'per', 'int', 'pen', 'vit', 'parma'].forEach(x => { s[x] = s[x] || 0; }); }
    return s;
  }
  const campos = { a: h('div', { class: 'fld-row' }), b: h('div', { class: 'fld-row' }) };
  const L = [['tec', 'Técnica'], ['forma', 'Forma'], ['rap', 'Rapidez'], ['prec', 'Precisión'], ['pre', 'Presencia'], ['per', 'Percepción'], ['int', 'Inteligencia'], ['pen', 'Penetración'], ['vit', 'Vitalidad'], ['parma', 'Parma Magica']];
  const pinta = k => {
    const s = stats(k), tre = lado[k].tre;
    campos[k].replaceChildren(...L.map(([x, l]) => num(l, s[x], v => { s[x] = numv(v); }).el),
      h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: tre ? true : null, onchange: ev => { lado[k].tre = ev.target.checked; } }), h('span', { text: 'Casa Tremere (dobla la más baja de Técnica y Forma)' })]));
  };
  const valor = (k, esTec) => { const s = S2(k), t = s.tec, f = s.forma; let v = esTec ? t : f; if (lado[k].tre && v === Math.min(t, f)) v *= 2; return v; };
  const ladoSel = h('div', { class: 'fld-row' });
  const elige = sel([['', 'Escribir a mano']].concat(otros.map(p => [p._id, p.nombre])), '', v => {
    const p = v ? S.pj[v] : null; lado.b = { n: p ? p.nombre : 'Rival', pj: p, c: p ? calc(p, entriesOf(v)) : null, s: null }; pinta('b'); }, { 'aria-label': 'Rival del Certamen' });
  const tecSel = sel(ARTS_T, E.tec, v => { E.tec = v; pinta('a'); pinta('b'); }, { 'aria-label': 'Técnica' }), formaSel = sel(ARTS_F, E.forma, v => { E.forma = v; pinta('a'); pinta('b'); }, { 'aria-label': 'Forma' });
  lado.b = { n: 'Rival', pj: null, c: null };
  root.append(nota('Dos magi se enfrentan con una Técnica y una Forma: el que reta elige la Técnica y el retado la Forma, y cada uno puede vetar la primera propuesta del otro. Cada asalto se ataca con una de las Artes y se defiende con la otra. Solo causa agotamiento, nunca heridas.'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Técnica ', tecSel]), h('label', { class: 'fh' }, ['Forma ', formaSel]), h('label', { class: 'fh' }, ['Rival ', elige])]),
    h('p', { class: 'fl', text: pj.nombre }), campos.a, h('p', { class: 'fl', text: 'Rival' }), campos.b);
  pinta('a'); pinta('b');
  const ataca = { a: 'tec', b: 'tec' }, vis = { a: [0, 0], b: [0, 0] };
  const ctl = k => h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, [(k === 'a' ? pj.nombre : 'Rival') + ' ataca con ', sel([['tec', 'la Técnica (defiende con la Forma)'], ['forma', 'la Forma (defiende con la Técnica)']], 'tec', v => { ataca[k] = v; })]),
    num('peones al ataque', 0, v => { vis[k][0] = numv(v); }).el, num('peones a la defensa', 0, v => { vis[k][1] = numv(v); }).el]);
  root.append(ctl('a'), ctl('b'));
  const tot = (k, esAtaque) => {
    const s = S2(k), usaTec = esAtaque ? ataca[k] === 'tec' : ataca[k] !== 'tec', arte = valor(k, usaTec), mal = M.malusFat(E.fat[k]) || 0;
    const d = estres(1), v = vis[k][esAtaque ? 0 : 1];
    return { t: d.pifia ? 0 : arte + (esAtaque ? s.pre : s.per) + d.v + 2 * v + mal, d: d };
  };
  const nom = k => (k === 'a' ? pj.nombre : lado.b.n || 'Rival');
  const linea = t => log.appendChild(h('li', { text: t }));
  const bIni = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar la iniciativa'), bAsalto = h('button', { type: 'button', class: 'btn' }, 'Un asalto'), bFin = h('button', { type: 'button', class: 'btn ghost' }, 'Empezar de nuevo');
  bIni.addEventListener('click', () => {
    const r = { a: estres(1), b: estres(1) };
    const t = { a: r.a.pifia ? 0 : S2('a').rap + S2('a').prec + r.a.v, b: r.b.pifia ? 0 : S2('b').rap + S2('b').prec + r.b.v };
    E.orden = t.a >= t.b ? ['a', 'b'] : ['b', 'a'];
    linea('Iniciativa: ' + nom('a') + ' ' + t.a + ', ' + nom('b') + ' ' + t.b + '. Actúa primero ' + nom(E.orden[0]) + '.');
  });
  bAsalto.addEventListener('click', () => {
    if (E.fin) return;
    if (!E.orden) bIni.click();
    linea('— Asalto —');
    for (const k of E.orden) {
      const o = k === 'a' ? 'b' : 'a', at = tot(k, true), de = tot(o, false), adv = at.t > de.t ? at.t - de.t : 0;
      let s = nom(k) + ' ataca ' + at.t + (at.d.pifia ? ' (pifia)' : '') + ' y ' + nom(o) + ' se defiende ' + de.t + (de.d.pifia ? ' (pifia)' : '') + ': ';
      if (!adv) s += 'sin efecto.';
      else {
        const deb = S2(k).int + S2(k).pen + adv, rs = S2(o).vit + S2(o).parma, perd = M.certFatiga(deb - rs);
        s += 'ventaja ' + adv + ', Debilitación ' + deb + ' − Resistencia ' + rs + ' = ' + (deb - rs) + ': ' + (perd ? nom(o) + ' pierde ' + perd + (perd === 1 ? ' nivel' : ' niveles') + ' de Fatiga.' : 'no pierde Fatiga.');
        E.fat[o] += perd;
      }
      linea(s);
      vis[k] = [0, 0];
      if (E.fat[o] >= 5) { linea(nom(o) + ' cae inconsciente: gana ' + nom(k) + ', que puede lanzarle un único hechizo gratuito de esa Técnica y Forma que burla su Parma Magica (no su Resistencia por la Forma).'); E.fin = true; break; }
    }
    res.textContent = nom('a') + ': Fatiga perdida ' + E.fat.a + (M.malusFat(E.fat.a) ? ' (malus ' + sgn(M.malusFat(E.fat.a)) + ' a ataque y defensa)' : '') + ' · ' + nom('b') + ': ' + E.fat.b + (M.malusFat(E.fat.b) ? ' (malus ' + sgn(M.malusFat(E.fat.b)) + ')' : '') + '.';
  });
  bFin.addEventListener('click', () => { E.fat = { a: 0, b: 0 }; E.fin = false; E.orden = null; log.replaceChildren(); res.textContent = ''; });
  root.append(h('div', { class: 'actions' }, [bIni, bAsalto, bFin]), res, log,
    nota('Otras formas de ganar: la rendición (el que se rinde conserva su Parma Magica y su Resistencia contra el hechizo final) o que el rival pierda la Concentración ante las distracciones del entorno (entonces no hay hechizo gratuito). La vis suma +2 por peón al ataque o a la defensa de un asalto, de un Arte igual al elegido y hasta la puntuación en él. Antes se pacta lo que perderá el que pierda, y el Certamen no vale contra el Código ni contra un Tribunal.'));
  return root;
}

/* =================================================================== Concentración */
function pConc(ctx) {
  const { pj, c } = ctx, car = cars(pj), root = h('div', { class: 'mg-conc' });
  const her = Math.abs(estadoFisico(pj).her);
  const st = { k: 'andando', mant: false, otros: 1, estres: false }, df = h('p', { class: 'note' }), out = salida();
  const calcDf = () => { const v = M.dfConcentracion(st.k, { mantiene: st.mant, heridas: her, otros: st.otros }); df.textContent = 'Factor de Dificultad ' + v + (st.k === 'herido' ? ' (3 × ' + her + ' de penalización por heridas)' : '') + '. Tirada: Vitalidad ' + sgn(numv(car.Vitalidad)) + ' + Concentración ' + habLevel(c, 'Concentración') + ' + dado de estrés.'; return v; };
  const selS = sel(M.CONC.map(x => [x.k, x.n + (x.df != null ? ' (' + x.df + ')' : '')]), st.k, v => { st.k = v; calcDf(); }, { 'aria-label': 'Situación' });
  const mant = h('input', { type: 'checkbox', onchange: ev => { st.mant = ev.target.checked; calcDf(); } }), est = h('input', { type: 'checkbox', onchange: ev => { st.estres = ev.target.checked; } });
  root.append(nota('Se tira cuando algo distrae al magus mientras lanza o mantiene un hechizo. Si falla, el hechizo no tiene éxito. Con varias distracciones a la vez, usa la más alta. Si no está distraído, mantiene un hechizo 15 minutos por punto de Concentración; las situaciones que se alargan se tiran cada 2 minutos.'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Situación ', selS]), h('label', { class: 'fh' }, ['otros hechizos que mantiene ', inp('1', v => { st.otros = Math.max(1, numv(v)); calcDf(); }, { type: 'number', inputmode: 'numeric', min: '1', style: 'width:4.5em' })])]),
    h('label', { class: 'chk' }, [mant, h('span', { text: 'Está manteniendo el hechizo, no lanzándolo (−3 a las situaciones del momento)' })]),
    h('label', { class: 'chk' }, [est, h('span', { text: 'El hechizo se lanzó con dado de estrés (si falla, tira por si pifia, con un dado de pifia extra)' })]), df);
  const b = h('button', { type: 'button', class: 'btn' }, 'Tirar la Concentración');
  b.addEventListener('click', () => {
    const v = calcDf(), d = estres(1), cc = habLevel(c, 'Concentración'), t = d.pifia ? 0 : d.v + numv(car.Vitalidad) + cc, ok = t >= v;
    let s = 'Dado ' + d.txt + ' + Vitalidad ' + sgn(numv(car.Vitalidad)) + ' + Concentración ' + cc + ' = ' + t + ' contra ' + v + ': ' + (ok ? 'mantiene la concentración.' : 'pierde la concentración y el hechizo no tiene éxito.');
    if (!ok && st.estres) { const n = 2 + botchAura(pj, c), dd = Array.from({ length: n }, () => simple() % 10); s += ' Por si pifia (' + n + ' dados de pifia): ' + dd.join(', ') + (dd.includes(0) ? ': pifia, y gana ' + dd.filter(x => x === 0).length + ' Puntos de Informidad.' : ': no pifia.'); }
    out.textContent = s;
  });
  root.append(h('div', { class: 'actions' }, b), out);
  calcDf();
  return root;
}

/* =================================================================== Lanzamiento rápido y apuntar */
function pRapido(ctx) {
  const { pj, c } = ctx, car = cars(pj), root = h('div', { class: 'mg-rap' });
  root.appendChild(h('h4', { class: 'sh-rub', text: 'Lanzamiento Rápido' }));
  root.appendChild(nota('Un hechizo espontáneo, o uno dominado con esa habilidad, lanzado en un instante como respuesta a algo inesperado. Siempre con voz firme y gestos vehementes, sin otras opciones; −10 a la puntuación de lanzamiento y 2 dados de pifia más. Primero se tira la velocidad; si falla, aún puede lanzarlo (tarde) o anularlo sin riesgo.'));
  const v = { df: 0, n: 1, tec: 'Rego', forma: 'Corpus', modo: 'conf' }, o1 = salida(), o2 = salida();
  const mal = () => estadoFisico(pj).total;
  root.appendChild(h('div', { class: 'fld-row' }, [num('Factor de Dificultad (Iniciativa del rival)', 0, x => { v.df = numv(x); }).el, num('hechizo rápido nº', 1, x => { v.n = Math.max(1, numv(x)); }).el]));
  const b1 = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar la velocidad de lanzamiento');
  b1.addEventListener('click', () => {
    const d = estres(1), rap = numv(car.Rapidez), pr = habLevel(c, 'Precisión'), pen = M.penRapido(v.n), t = d.pifia ? 0 : d.v + rap + pr + pen;
    o1.textContent = 'Velocidad: dado ' + d.txt + ' + Rapidez ' + sgn(rap) + ' + Precisión ' + pr + (pen ? ' ' + sgn(pen) + ' (hechizo ' + v.n + ' del asalto)' : '') + ' = ' + t + (v.df ? ' contra ' + v.df + ': ' + (t >= v.df ? 'a tiempo.' : 'tarde: no puede lanzar más hechizos este asalto; puede anular el hechizo sin riesgo.') : '. Compárala con el Factor del narrador (en combate, la Iniciativa del rival).');
  });
  root.append(b1, o1);
  root.appendChild(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Técnica ', sel(ARTS_T, v.tec, x => { v.tec = x; })]), h('label', { class: 'fh' }, ['Forma ', sel(ARTS_F, v.forma, x => { v.forma = x; })]),
    h('label', { class: 'fh' }, ['Clase ', sel([['conf', 'Espontáneo con Fatiga'], ['sin', 'Espontáneo sin Fatiga'], ['dom', 'Hechizo dominado (formulaico)']], 'conf', x => { v.modo = x; })]), num('Habilidad del hechizo dominado', 0, x => { v.dom = numv(x); }).el]));
  const b2 = h('button', { type: 'button', class: 'btn' }, 'Lanzar el hechizo rápido');
  b2.addEventListener('click', () => {
    const dom = Math.max(0, v.dom || 0), punt0 = spellTotal(pj, c, { tec: v.tec, forma: v.forma, maestria: v.modo === 'dom' ? dom : 0 }, castAura(pj, c), false);
    if (punt0 == null) { o2.textContent = 'Elige una Técnica y una Forma.'; return; }
    const punt = punt0 - 10, bot = 1 + 2 + botchAura(pj, c) - (v.modo === 'dom' ? dom : 0), d = v.modo === 'sin' ? { v: 0, caras: [0], pifia: false, txt: 'sin dado' } : estresN(bot);
    const t = d.pifia ? 0 : v.modo === 'dom' ? punt + d.v : M.espontaneo(punt, d.v, v.modo === 'conf');
    o2.textContent = 'Puntuación ' + punt0 + ' − 10 = ' + punt + (v.modo === 'sin' ? ', entre 5' : v.modo === 'conf' ? ' + dado ' + d.txt + ', entre 2' : ' + dado ' + d.txt) + ' = total de lanzamiento ' + t + (d.pifia ? ' (pifia: ' + ceros(d) + ' Puntos de Informidad)' : '') + '. '
      + (v.modo === 'conf' ? 'Pierde 1 nivel de Fatiga al terminar. ' : '') + 'Como defensa: con la mitad del nivel del hechizo atacante (' + Math.ceil(t / 2) + ' basta para frenar ataques de nivel ' + t * 2 + ') se protege; un total que iguale o supere el nivel del hechizo atacante lo neutraliza.';
  });
  root.append(h('div', { class: 'actions' }, b2), o2);
  const fm = { mag: 3 }, o3 = salida(), b3 = h('button', { type: 'button', class: 'btn ghost' }, 'Averiguar la Forma del efecto');
  root.append(nota('Para defenderse con un lanzamiento rápido hay que conocer la Forma del hechizo. Si el lanzador es un magus que habla y gesticula, se sabe sola; con gestos sutiles o en otras circunstancias, Percepción + Atención contra 15 − magnitud.'),
    h('div', { class: 'fld-row' }, [num('magnitud del efecto', 3, x => { fm.mag = numv(x); }).el, b3]), o3);
  b3.addEventListener('click', () => { const d = estres(1), a = habLevel(c, 'Atención'), t = d.pifia ? 0 : d.v + numv(car['Percepción']) + a, df = 15 - fm.mag; o3.textContent = 'Dado ' + d.txt + ' + Percepción ' + sgn(numv(car['Percepción'])) + ' + Atención ' + a + ' = ' + t + ' contra ' + df + ': ' + (t >= df ? 'reconoce la Forma.' : 'no la reconoce.'); });
  // apuntar
  root.appendChild(h('h4', { class: 'sh-rub', text: 'Apuntar' }));
  root.appendChild(nota('Un hechizo lanzado sobre otra cosa para afectar a alguien de forma indirecta (una roca sobre su cabeza, un foso bajo sus pies) ignora su Resistencia Mágica, pero hay que acertar. Se trata como un Total de Ataque. El objetivo directo Individuo no da bono; cada escalón de objetivo por encima del Individuo, +6.'));
  const ap = { esc: 0, n: 0, estres: true }, o4 = salida(), b4 = h('button', { type: 'button', class: 'btn' }, 'Tirar para apuntar');
  root.appendChild(h('div', { class: 'fld-row' }, [num('escalones por encima del Individuo', 0, x => { ap.esc = numv(x); }).el, num('objetivos de un Lanzamiento Múltiple', 0, x => { ap.n = numv(x); }).el,
    h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: true, onchange: ev => { ap.estres = ev.target.checked; } }), h('span', { text: 'Bajo presión (dado de estrés)' })])]));
  b4.addEventListener('click', () => {
    const d = ap.estres ? estres(1) : { v: simple(), caras: [0], pifia: false, txt: '' }, pr = habLevel(c, 'Precisión'), bono = M.bonoApuntar(ap.esc), t = d.pifia ? 0 : d.v + numv(car['Percepción']) + pr + bono - Math.max(0, ap.n);
    o4.textContent = 'Dado ' + (ap.estres ? d.txt : d.v) + ' + Percepción ' + sgn(numv(car['Percepción'])) + ' + Precisión ' + pr + (bono ? ' + ' + bono + ' (escalones)' : '') + (ap.n ? ' − ' + ap.n + ' (objetivos)' : '') + ' = ' + t + '. Compáralo con la Defensa del objetivo como un ataque.';
  });
  root.append(h('div', { class: 'actions' }, b4), o4);
  return root;
}

/* =================================================================== El Don */
function pDon(ctx) {
  const { pj } = ctx, nombres = efectosDe(pj).it.map(x => String(x.n || '').toLowerCase());
  const st = { t: nombres.some(n => /estridente/.test(n)) ? 'estridente' : nombres.some(n => /silencioso/.test(n)) ? 'silencioso' : 'normal' };
  const root = h('div', { class: 'mg-don' }), area = h('div');
  const pinta = () => {
    const D = M.DON[st.t];
    area.replaceChildren(
      h('p', { class: 'note', text: D.n + ': ' + (D.pen ? sgn(D.pen) + ' a las tiradas y totales de relación social con quien lo nota (incluido el entrenamiento, sea maestro o alumno); si negocia para cambiar su reacción, ' + sgn(D.pen) + ' a cualquier tirada. Quien negocia en su nombre no lleva la penalización, pero sí la desconfianza.' : 'no afecta a las personas.') }),
      h('table', { class: 'tabla' }, [h('thead', null, h('tr', null, [h('th', { text: 'Dónde llegan' }), h('th', { text: D.n })])), h('tbody', null, M.IMPRESIONES.map(r => h('tr', null, [h('td', { text: r.l }), h('td', { text: r.d[st.t] })])))]));
  };
  root.append(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Don del personaje ', sel(Object.keys(M.DON).map(k => [k, M.DON[k].n]), st.t, v => { st.t = v; pinta(); })])]), area,
    nota('Es como si tuviera fama de deshonesto y traidor: solo actúa si llama la atención (vestir sin ostentación, ir entre el grupo, no hablar con nadie lo reduce; El Don Estridente casi nunca pasa inadvertido). La gente no se acostumbra al Don, pero sí a la persona: los habitantes de la alianza reaccionan a su comportamiento real, aunque desconfían de los magi de fuera, y quien ha tratado con muchos con Don lo reconoce y se contiene. La Parma Magica lo anula entre magi. Los animales se asustan y se ponen hostiles: ningún caballo lo monta sin ayuda mágica y ningún perro lo reconoce como amigo.'));
  pinta();
  return root;
}

/* =================================================================== Manufactura con Rego («Alianzas», pág. 67) */
function pManu(ctx) {
  const { pj, c } = ctx, car = cars(pj), root = h('div', { class: 'mg-manu' });
  const st = { cx: 'Sencillo', df: 3, tiempo: 'dia', inter: 0, car: 'Percepción' }, dfOut = h('p', { class: 'note', 'aria-live': 'polite' }), out = salida();
  const dfIn = num('Factor de Dificultad mundano', 3, v => { st.df = numv(v); pinta(); }, { min: '0' });
  const pinta = () => {
    const df = M.dfManufactura(st.df, st.tiempo, st.inter), t = M.MANU_TIEMPO.find(x => x[0] === st.tiempo);
    dfOut.textContent = 'Factor de Dificultad de la tirada de Precisión: ' + df + ' (' + Math.max(0, Math.round(st.df)) + ' mundano + 3 por ser con Rego' + (t[2] ? ' + ' + t[2] + ' por el tiempo (' + t[1].toLowerCase() + ')' : '') + (st.inter > 0 ? ' + ' + Math.round(st.inter) + ' por las sustancias intermedias' : '') + '). Tirada: ' + st.car + ' ' + sgn(numv(car[st.car])) + ' + Precisión ' + habLevel(c, 'Precisión') + ' + dado de estrés.';
    return df;
  };
  const cx = sel(M.MANU_TABLA.map(r => [r[0], r[0] + ' (' + r[1] + ')']), st.cx, v => { st.cx = v; st.df = parseInt(M.MANU_TABLA.find(r => r[0] === v)[1], 10); dfIn.i.value = String(st.df); pinta(); }, { 'aria-label': 'Complejidad de la manufactura' });
  root.append(nota('La magia de Rego hace lo que un artesano mundano reordenando los materiales que ya hay; la tirada de Precisión controla el cambio. Elige la complejidad del trabajo (o escribe su Factor mundano), lo que tardaría el artesano y si usa muchas sustancias intermedias.'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Complejidad ', cx]), dfIn.el]),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Tiempo del trabajo mundano ', sel(M.MANU_TIEMPO.map(x => [x[0], x[1] + (x[2] ? ' (+' + x[2] + ')' : '')]), st.tiempo, v => { st.tiempo = v; pinta(); }, { 'aria-label': 'Tiempo del trabajo mundano' })]),
      num('Sustancias intermedias (+3 o más)', 0, v => { st.inter = numv(v); pinta(); }, { min: '0', step: '1' }).el,
      h('label', { class: 'fh' }, ['Característica ', sel(['Percepción', 'Destreza', 'Comunicación'], st.car, v => { st.car = v; pinta(); }, { 'aria-label': 'Característica de la tirada' })])]),
    nota('Los hechizos de manufactura del libro tiran Percepción + Precisión; los objetos encantados, la Característica de quien los usa (Destreza para el cincel o la Abluere Magica, Comunicación para el Cocinero Encantado).'), dfOut);
  const b = h('button', { type: 'button', class: 'btn' }, 'Tirar la Precisión');
  b.addEventListener('click', () => {
    const df = pinta(), d = estres(1), pr = habLevel(c, 'Precisión'), cv = numv(car[st.car]), t = d.pifia ? 0 : d.v + cv + pr;
    out.textContent = 'Dado ' + d.txt + ' + ' + st.car + ' ' + sgn(cv) + ' + Precisión ' + pr + ' = ' + t + ' contra ' + df + ': '
      + (d.pifia ? 'pifia. «Una pifia consigue que la falla pase desapercibida (es decir, el objeto parece normal), hasta que se haga patente en el momento menos oportuno.»'
        : t >= df ? 'lo consigue: el trabajo queda como lo haría el artesano.' : 'falla. «Un fallo hace que el hechizo produzca una porquería en lugar de algo útil.»');
  });
  root.append(h('div', { class: 'actions' }, b), out);
  root.append(h('details', { class: 'vdr' }, [h('summary', { text: 'Magia de Rego para las manufacturas («Alianzas», pág. 67)' })].concat(M.MANU_TXT.map(t => h('p', { text: t })),
    [h('table', { class: 'tabla' }, [h('thead', null, h('tr', null, ['Complejidad de la Manufactura', 'Factor de Dificultad Mundano', 'Factor de Dificultad Mínimo para la Manufactura con Rego'].map(x => h('th', { text: x })))),
      h('tbody', null, M.MANU_TABLA.map(r => h('tr', null, r.map(x => h('td', { text: x })))))])])));
  pinta();
  return root;
}

/* =================================================================== Tableta de lanzamiento («Alianzas», págs. 121–122) */
/* the result of casting with a tablet: Total − the spell's level against the book's table */
function resultadoTableta(margen, nivel) {
  const mag = Math.max(1, Math.ceil(nivel / 5));
  if (margen >= 0) return { ok: true, fat: 1, inf: 0 };
  if (margen >= -10) return { ok: true, fat: 2, inf: 0 };
  if (margen >= -20) return { ok: true, fat: 3, inf: 0 };
  if (margen >= -30) return { ok: true, fat: 2, inf: 1 };
  return { ok: false, fat: 5, inf: mag };
}
const TABLA_TABLETA = [['0 o más', 'El hechizo sale; el magus pierde un nivel de Fatiga'], ['-1 a -10', 'El hechizo sale; el magus pierde dos niveles de Fatiga'], ['-11 a -20', 'El hechizo sale; el magus pierde tres niveles de Fatiga'],
  ['-21 a -30', 'El hechizo sale; el magus gana 1 Punto de Informidad; pierde dos niveles de Fatiga'],
  ['-31 o menos', 'El hechizo no sale; el magus gana un número de Puntos de Informidad igual a la magnitud del hechizo; pierde cinco niveles de Fatiga. Si el lanzador gana 2 o más Puntos de Informidad, debe tirar para evitar el Crepúsculo. (Un magus que esté lanzando un hechizo en un aura Divina poderosa, con puntuaciones de 0 en sus Artes y con una Vitalidad negativa, podría tener una penalización de más de 30 a su dado de estrés).']];
function pTableta(ctx) {
  const { pj, c, id } = ctx, car = cars(pj), root = h('div', { class: 'mg-tab' }), out = h('div', { 'aria-live': 'polite' });
  const tabletas = Object.keys(S.li || {}).filter(k => S.li[k].tipo === 'Tableta').map(k => Object.assign({ _id: k }, S.li[k]));
  const st = { tec: (tabletas[0] || {}).tec || 'Creo', forma: (tabletas[0] || {}).forma || 'Animal', nivel: numv((tabletas[0] || {}).nivel) || 5, n: (tabletas[0] || {}).n || '', mod: 0, aura: numv(auraNow().nivel) };
  const totalTxt = h('p', { class: 'note', 'aria-live': 'polite' });
  const base = () => numv(car.Vitalidad) + arteDe(c, st.tec) + arteDe(c, st.forma) + st.aura + st.mod;
  const pinta = () => { totalTxt.textContent = 'Total de Lanzamiento: Vitalidad ' + sgn(numv(car.Vitalidad)) + ' + ' + st.tec + ' ' + arteDe(c, st.tec) + ' + ' + st.forma + ' ' + arteDe(c, st.forma) + ' + Aura ' + sgn(st.aura) + (st.mod ? ' + otros ' + sgn(st.mod) : '') + ' = ' + base() + ' + dado de estrés, contra nivel ' + st.nivel + '.'; };
  const tecS = sel(ARTS_T, st.tec, v => { st.tec = v; pinta(); }, { 'aria-label': 'Técnica' }), forS = sel(ARTS_F, st.forma, v => { st.forma = v; pinta(); }, { 'aria-label': 'Forma' });
  const nivI = num('Nivel del hechizo', st.nivel, v => { st.nivel = numv(v); pinta(); }, { min: '1' });
  const elige = tabletas.length ? h('label', { class: 'fh' }, ['Tableta de la biblioteca ', sel([['', '— otra —']].concat(tabletas.map(t => [t._id, t.n + ' (' + String(t.tec || '').slice(0, 2) + String(t.forma || '').slice(0, 2) + ' ' + (t.nivel || '?') + ')'])), tabletas[0]._id, v => {
    const t = tabletas.find(x => x._id === v); if (!t) return;
    st.tec = t.tec || st.tec; st.forma = t.forma || st.forma; st.nivel = numv(t.nivel) || st.nivel; st.n = t.n || '';
    tecS.value = st.tec; forS.value = st.forma; nivI.i.value = String(st.nivel); pinta();
  }, { 'aria-label': 'Tableta de la biblioteca' })]) : nota('La biblioteca no tiene tabletas de lanzamiento: se añaden en «Biblioteca» (tipo «Tableta de lanzamiento»). Aquí se puede lanzar una escribiendo su Técnica, su Forma y su nivel.');
  root.append(nota('Quien lanza con una tableta no entiende el hechizo: no puede cambiar lo que decidió su autor (Alcance, Duración, Objetivo, vis, Conexión Arcana ni Penetración). El Total de Lanzamiento menos el nivel del hechizo se mira en la tabla del libro.'),
    elige, h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Técnica ', tecS]), h('label', { class: 'fh' }, ['Forma ', forS]), nivI.el]),
    h('div', { class: 'fld-row' }, [num('Aura', st.aura, v => { st.aura = numv(v); pinta(); }).el, num('Virtudes, Defectos y requisitos', 0, v => { st.mod = numv(v); pinta(); }).el]), totalTxt);
  const b = h('button', { type: 'button', class: 'btn' }, 'Lanzar con la tableta');
  b.addEventListener('click', () => {
    const d = estresN(1 + botchAura(pj, c)), total = d.pifia ? 0 : base() + d.v, margen = total - st.nivel, r = resultadoTableta(margen, st.nivel), z = ceros(d);
    const est = estadoFisico(pj), quedan = est.tr.length - 1 - est.fl, herida = M.heridaPorFatiga(quedan, r.fat), inf = r.inf + z;
    const box = h('div', { class: 'mg-res' }, [h('p', { class: 'note', text: 'Dado de estrés ' + (d.pifia ? d.txt + ' (pifia: el total se queda en 0)' : caras(d)) + ' + ' + base() + ' = ' + total + ' contra nivel ' + st.nivel + ' (' + sgn(margen) + '): '
      + (r.ok ? 'el hechizo sale' : 'el hechizo no sale') + '; pierde ' + r.fat + (r.fat === 1 ? ' nivel' : ' niveles') + ' de Fatiga' + (r.inf ? ' y gana ' + r.inf + (r.inf === 1 ? ' Punto' : ' Puntos') + ' de Informidad' : '') + '.'
      + (z ? ' La pifia da ' + z + (z === 1 ? ' Punto' : ' Puntos') + ' de Informidad más.' : '') + (herida ? ' Como le quedan ' + Math.max(0, quedan) + ' niveles de Fatiga, además: ' + M.HERIDA_NOM[herida] + '.' : '') + (inf >= 2 ? ' Con 2 o más Puntos de Informidad debe tirar para evitar el Crepúsculo.' : '') + ' El hechizo conserva la impronta del autor de la tableta.' })]);
    const acts = h('div', { class: 'actions' });
    if (canWrite() && id) {
      const bf = h('button', { type: 'button', class: 'btn ghost' }, 'Marcar la Fatiga' + (herida ? ' y la herida' : ''));
      bf.addEventListener('click', () => {
        const e = estadoFisico(S.pj[id] || pj), patch = { fatiga: Math.min(e.tr.length - 1, e.fl + r.fat) };
        if (herida) { const hw = Object.assign({}, (S.pj[id] || pj).heridas || {}); hw[herida] = Math.max(0, Math.round(numv(hw[herida]))) + 1; patch.heridas = hw; }
        saveHurt(id, patch); bf.disabled = true; toast('Fatiga marcada: ' + e.tr[patch.fatiga].n.toLowerCase() + (herida ? ' y ' + M.HERIDA_NOM[herida] : '') + '.');
      });
      acts.appendChild(bf);
      if (inf) {
        const bi = h('button', { type: 'button', class: 'btn ghost' }, 'Anotar ' + inf + (inf === 1 ? ' punto' : ' puntos') + ' de Informidad');
        bi.addEventListener('click', async () => { bi.disabled = true; if (!(await anotaInformidad(id, inf, 'Tableta de lanzamiento' + (st.n ? ' de «' + st.n + '»' : '')))) bi.disabled = false; });
        acts.appendChild(bi);
      }
    }
    if (inf >= 2 && id) acts.appendChild(h('button', { type: 'button', class: 'btn', onclick: () => openMagia(id, 'crep', { pts: inf }) }, 'Resolver el Crepúsculo'));
    if (acts.childNodes.length) box.appendChild(acts);
    out.replaceChildren(box);
  });
  root.append(h('div', { class: 'actions' }, b), out,
    h('details', { class: 'vdr' }, [h('summary', { text: 'Tabletas de Lanzamiento («Alianzas», págs. 121–122)' })].concat(TABLETAS.map(t => h('p', { text: t })),
      [h('p', {}, h('b', { text: 'Total de Lanzamiento: Vitalidad + Técnica + Forma + Aura + dado de estrés (modificado por Virtudes, Defectos y requisitos)' })),
        h('table', { class: 'tabla' }, [h('thead', null, h('tr', null, ['Total de Lanzamiento – Nivel del Hechizo', 'Resultado'].map(x => h('th', { text: x })))), h('tbody', null, TABLA_TABLETA.map(r => h('tr', null, r.map(x => h('td', { text: x })))))])])));
  pinta();
  return root;
}

/* =================================================================== Consulta */
/* the parts of «Consulta», each also on its own (the buttons of «Reglas varias»): [key, title, ctx → [its nodes]] */
const det = (t, ...cuerpo) => h('details', { class: 'vdr' }, [h('summary', { text: t })].concat(cuerpo));
function impronta(ctx) {
  const { pj, id } = ctx, imp = { impronta: pj.impronta || '', sigil: pj.sigil || '' };
  const iI = inp(imp.impronta, v => { imp.impronta = v; }, { disabled: !ctx.can }), iS = inp(imp.sigil, v => { imp.sigil = v; }, { disabled: !ctx.can });
  const campos = h('div', {}, [h('label', { class: 'fld' }, [h('span', { class: 'fl', text: 'Impronta' }), iI]), h('label', { class: 'fld' }, [h('span', { class: 'fl', text: 'Voto sigil' }), iS])]);
  const out = [nota('Todo magus tiene una impronta: algo que sus hechizos y objetos tienen en común (olor a azahar, un escalofrío, chispas en el pelo, todo en blanco…). Nunca da bonos ni problemas y permite a un investigador saber quién lanzó un hechizo. El voto sigil es un objeto pequeño que lo identifica en el Tribunal.'), campos];
  if (ctx.can && id) {
    // saved as it is written (autoguardado.js, over this part of the page): it starts when a field is entered, from what the
    // character has saved now, and stops when the focus leaves, after saving what is pending
    let auto = null, parando = null;
    const foto = () => JSON.stringify(imp);
    const guardar = async () => {
      const patch = { impronta: imp.impronta.trim(), sigil: imp.sigil.trim() };
      if (!(await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(patch)), null))) return false;
      localPut('pj', id, Object.assign({}, S.pj[id], patch));
      return true;
    };
    const arranca = () => {
      // (unless the last stop is still saving: then what the fields have is newer)
      if (!parando) {
        const p = S.pj[id] || {};
        imp.impronta = p.impronta || ''; imp.sigil = p.sigil || '';
        if (iI.value !== imp.impronta) iI.value = imp.impronta;
        if (iS.value !== imp.sigil) iS.value = imp.sigil;
      }
      campos.querySelectorAll('.auto-estado').forEach(x => x.remove());
      auto = autoGuardado({ caja: campos, foto: foto, guardar: guardar, rutas: ['personajes/' + id], recargar: () => { auto = null; arranca(); }, cierra: () => { auto = null; } });
      campos.append(auto.deshacer, auto.estado);
    };
    campos.addEventListener('focusin', () => { if (!auto && campos.isConnected) arranca(); });
    campos.addEventListener('focusout', e => {
      if (!auto || campos.contains(e.relatedTarget)) return;
      const a = auto;
      auto = null;
      const fin = parando = a.ya().then(() => a.apaga(), () => a.apaga()).then(() => { if (parando === fin) parando = null; });
    });
  }
  return out;
}
const REF = [
  ['forma', 'Bono por Forma: aguante y tiradas contra lo de cada Forma', ctx => { const bf = [].concat(ARTS_F).map(a => [a, arteDe(ctx.c, a)]).filter(x => x[1] > 0);
    return [nota('Un quinto de la puntuación en la Forma, redondeando hacia arriba. No se acumulan: si valen dos Formas, la mejor.'),
      bf.length ? h('ul', null, bf.map(([a, p]) => h('li', { text: a + ' ' + p + ': +' + M.bonoForma(p) + ' a ' + M.FORMA_BONO[a] + '.' }))) : nota('Sin puntuación en ninguna Forma.')]; }],
  ['limites', 'Los Límites de la Magia Hermética', () => [h('ul', null, M.LIMITES.map(l => h('li', null, [h('b', { text: l.n + ': ' }), l.t])))]],
  ['vis', 'Vis en bruto', () => [nota(M.VIS_TXT)]],
  ['impronta', 'Impronta y voto sigil', impronta],
  ['pifias', 'Pifias de hechizo: sugerencias', () => [nota('Una pifia deja el total de lanzamiento en 0 y el narrador decide qué pasa; cuanto más poderoso el hechizo y más ceros, peor. Cada cero de los dados de pifia, salvo el primero, es 1 Punto de Informidad.'), h('ul', null, M.PIFIAS.map(t => h('li', { text: t })))]],
  ['dominado', 'Habilidad del hechizo dominado', () => [nota('Se suma a la puntuación de lanzamiento y se resta a los dados de pifia (puede quedar ninguno). Siempre se lanza con dado de estrés; con calma no hay dados de pifia. Por cada nivel, una habilidad especial de ese hechizo:'),
    h('ul', null, M.ESPECIALES.map(e => h('li', null, [h('b', { text: e.n + ': ' }), e.t]))), nota('Se marcan en la ficha, al editar el hechizo. Un libro sobre un hechizo dominado lo estudia quien tiene el mismo hechizo (mismas Artes, nivel, alcance, duración, objetivo y efecto), y puede escoger otras habilidades que las del autor.')]],
  ['misterios', 'Misterios de las Casas (nivel exterior)', () => [h('ul', null, M.MISTERIOS.map(l => h('li', null, [h('b', { text: l.n + ': ' }), l.t])))]]
];
function pRef(ctx) {
  return h('div', { class: 'mg-ref' }, REF.map(([, t, f]) => det(t, ...f(ctx))));
}

const PANEL_FN = { crep: pCrep, cert: pCert, conc: pConc, rap: pRapido, don: pDon, manu: pManu, tab: pTableta };

export { MAGIA_SECC, openMagia, openReglaMagia, tiraLanzamiento };
