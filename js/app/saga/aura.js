/* El cálculo anual del aura de la alianza («Reinos de Poder: Magia», Reglas de Variación de las Auras).
   Al final de cada año: modificador = suma de los efectos (entre −9 y +9). De −3 a +3 el aura no cambia; de +4 en adelante se tira
   en la Tabla de Fortalecimiento (dado de estrés + modificador) y de −4 hacia abajo en la de Debilitamiento (dado de estrés + el
   modificador sin signo). Cada tirada de 9 o más suma un dado de pifia a las siguientes; un año sin tirada resta uno.
   Solo se puede hacer cuando todos los personajes activos han pasado el invierno de ese año. */
import { ARTS, h } from '../base.js';
import { S, SEASONS } from './state.js';
import { falta, field, inp, openModal, pjsSorted, sel, toast } from './core.js';
import { numv, porElegir } from './rules.js';
import { ctxId, esAjena } from './alianzactx.js';
import { ultimaAura } from './visitas.js';
import { anotaTirada } from './registrotiradas.js';

const d10 = () => { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] % 10; };
/* a stress die: a 1 rolls again and doubles; a 0 is a botch when there are botch dice, and counts as 10 when there are none */
function stress(botchDice) {
  let r = d10();
  if (r === 0) {
    if (botchDice < 1) return { v: 10, caras: [0], pifia: 0 };
    let z = 0; const bd = [];
    for (let i = 0; i < botchDice; i++) { const x = d10(); bd.push(x); if (x === 0) z++; }
    return { v: 0, caras: [0], pifia: z, bd: bd };
  }
  const caras = [r]; let x = 1;
  while (r === 1) { x *= 2; r = d10(); caras.push(r); if (r === 0) return { v: x * 10, caras: caras, pifia: 0 }; }
  return { v: x * r, caras: caras, pifia: 0 };
}

const INVASION = [['', 'Ninguna'], ['m', 'Un aura Mágica extraña más poderosa'], ['f', 'Un aura Feérica extraña más poderosa'], ['d', 'Un aura Divina extraña más poderosa'], ['i', 'Un aura Infernal extraña más poderosa']];
const INV_MOD = { '': 0, m: 2, f: 1, d: -6, i: -2 };
const ETAPAS = [['1', 'Alianza de Primavera (+1)'], ['2', 'Alianza de Verano (+2)'], ['3', 'Alianza de Otoño o Invierno (+3)']];

/* the outcome of a table row for a total (the pifia is when the stress die botches) */
function resultado(fort, total, pifia) {
  const s = fort ? 1 : -1;
  if (pifia) return { txt: fort ? 'Pifia: aparece un nivel de una regio (todos los del aura ganan 3 Puntos de Informidad).' : 'Pifia: desaparece un nivel de la regio, o aparece una regio nueva (todos los del aura ganan 3 Puntos de Informidad).', dact: 0, dlat: 0, caso: 'pifia' };
  if (total < 7) return { txt: 'El aura no cambia.', dact: 0, dlat: 0 };
  if (total === 9) return { txt: (fort ? 'Fortalecimiento' : 'Debilitamiento') + ' latente: ' + (fort ? '+3' : '−3') + ' al modificador del año siguiente.', dact: 0, dlat: 3 * s };
  if (total === 10) return { txt: fort ? 'Efectos mágicos espontáneos (hasta +3 a los totales de magia espontánea).' : 'Supresiones mágicas espontáneas (hasta −3 a los totales de magia espontánea).', dact: 0, dlat: 0 };
  if (total === 11) return { txt: (fort ? 'Aumento' : 'Disminución') + ' temporal del aura: ' + (fort ? '+1' : '−1') + ' durante una estación.', dact: 0, dlat: 0 };
  if (total === 12) return { txt: fort ? 'Creación de vis: de 1 a 3 peones aparecen en el aura.' : 'Destrucción de vis: se extinguen de 1 a 3 peones.', dact: 0, dlat: 0 };
  if (total === 13) return { txt: 'Una zona del aura ' + (fort ? 'se hace más poderosa (+1).' : 'se debilita (−1).'), dact: 0, dlat: 0 };
  if (total === 14) return { txt: fort ? 'Expansión del aura (permanente): cubre más espacio.' : 'Contracción del aura (permanente): cubre menos espacio.', dact: 0, dlat: 0 };
  if (total >= 15) return { txt: 'El aura ' + (fort ? 'sube' : 'baja') + ' 1 punto (permanente).', dact: s, dlat: 0 };
  return { txt: 'Los síntomas del ' + (fort ? 'fortalecimiento' : 'debilitamiento') + ' del aura se hacen patentes.', dact: 0, dlat: 0 };
}

/* the modifier of a year from the data the master confirms */
function modificador(d) {
  const partes = [];
  const dif = numv(d.base) - numv(d.act);
  if (dif) partes.push(['El nivel actual (' + numv(d.act) + ') difiere del base (' + numv(d.base) + ')', 3 * dif]);
  if (INV_MOD[d.inv]) partes.push([INVASION.find(x => x[0] === d.inv)[1], INV_MOD[d.inv]]);
  partes.push(['Actividad mágica de una alianza típica', numv(d.etapa)]);
  if (numv(d.pbien)) partes.push(['Pifias mágicas beneficiosas (2 o más Puntos de Informidad)', numv(d.pbien)]);
  if (numv(d.pmal)) partes.push(['Pifias mágicas perjudiciales (2 o más Puntos de Informidad)', -numv(d.pmal)]);
  if (numv(d.gasto)) partes.push(['Gasto de vis (3 o más peones) en estudio, hechizos o certamen', numv(d.gasto)]);
  if (numv(d.extrae)) partes.push(['Extracción de vis del aura', -numv(d.extrae)]);
  if (numv(d.lat)) partes.push(['Fortalecimiento o debilitamiento latente del año anterior', numv(d.lat)]);
  const suma = partes.reduce((s, p) => s + p[1], 0);
  return { partes: partes, suma: suma, mod: Math.max(-9, Math.min(9, suma)) };
}

/* the characters who still have not gone through the winter of the year */
function faltan(anio) { return pjsSorted(true).filter(p => p.activo !== false && !porElegir(p) && !S.av[p._id + '--' + anio + '-4']); }

/* the seasons in which a magus extracts vis from the aura of a covenant (al: its document, '' the saga's own): [{ id, pj, anio, est, peones }].
   Each one takes 1 from the year's modifier. The aura is that of the laboratory where it works, whoever keeps the vis */
function extraccionesDe(al, anio) {
  return Object.keys(S.av || {}).map(k => [k, S.av[k]]).filter(([, e]) => e && e.lab && e.lab.tipo === 'extraer' && numv(e.lab.peones) > 0 && S.pj[e.pj]
    && (e.lab.aura != null ? e.lab.aura : (e.labEn && e.labEn.al) || '') === (al || '') && (anio == null || Number(e.anio) === Number(anio)))
    .map(([k, e]) => ({ id: k, pj: S.pj[e.pj].nombre || 'otro personaje', anio: Number(e.anio), est: Number(e.est), peones: numv(e.lab.peones) })).sort((x, y) => x.anio - y.anio || x.est - y.est);
}
/* where the covenant has settled (asentar.js), for a new row of its history: { lugar, lug }, or {} */
const asientoDe = H => { const r = ultimaAura(H); return r && r.lugar ? { lugar: r.lugar, lug: r.lug || '' } : {}; };
const deAsentar = x => !!x.lugar && (x.mod === '' || x.mod == null);   // (the row that settled it, not a year worked out)
/* is the aura of that year already worked out, in the covenant's history? */
function auraCalculada(al, anio) {
  const f = (al ? (S.al[al] || {}).ficha : (S.estado || {}).ficha) || {}, H = (f.aura && f.aura.hist) || [];
  return H.some(x => numv(x.a) === Number(anio) && x.mod !== '' && x.mod != null);
}
/* on the sheet: the extractions of the years not worked out yet (extraccionesDe), or null */
function auraPendiente(f) {
  const hechos = new Set((f.aura.hist || []).filter(x => x.mod !== '' && x.mod != null).map(x => numv(x.a))), ult = Math.max(-1e9, ...hechos), L = extraccionesDe(ctxId(), null).filter(x => !hechos.has(x.anio) && x.anio > ult);
  if (!L.length) return null;
  const anios = [...new Set(L.map(x => x.anio))];
  return h('div', { class: 'ts' }, [h('div', { class: 'ts-t' }, [h('b', { text: 'Vis extraída del aura' }), h('span', { text: 'Años sin calcular todavía' })]),
    h('ul', { class: 'ts-c' }, anios.map(a => { const X = L.filter(x => x.anio === a); return h('li', null, [h('span', null, [String(a) + ': ' + X.length + (X.length === 1 ? ' extracción' : ' extracciones'), h('small', { text: X.map(x => x.pj + ', ' + SEASONS[x.est - 1].toLowerCase() + ' (' + x.peones + (x.peones === 1 ? ' peón' : ' peones') + ')').join(' · ') })]), h('b', { text: '−' + X.length })]); })),
    h('p', { text: 'Se restan del modificador anual al «Calcular el año», y entonces pasan a la historia del aura.' })]);
}
/* suggestions from the year: the vis movements that spend 3 or more pawns, and the extractions (the seasons, and those written by hand in the vis) */
function visDelAnio(anio) {
  let gasto = 0, extrae = extraccionesDe('', anio).length;
  Object.values(S.vis || {}).filter(v => Number(v.anio) === Number(anio)).forEach(v => {
    const net = ARTS.reduce((s, a) => s + numv(v.v && v.v[a]), 0), tipo = String(v.tipo || '');
    if (/encant|familiar|longevidad/i.test(tipo)) return;
    if (net <= -3) gasto++;
    else if (net > 0 && /extra/i.test(tipo) && !/^extrae-/.test(v.auto || '')) extrae++;   // (gathering a source of vis takes nothing from the aura)
  });
  return { gasto: gasto, extrae: extrae };
}

function openCalculoAura(f, guarda, sagaAura) {
  /* another covenant is apart from the saga's play: its characters' winters do not hold it back and there are no vis movements to
     suggest from (taken as it opens, for the covenant it is opened for) */
  const ajena = esAjena(), al = ctxId();
  const faltanAqui = anio => (ajena ? [] : faltan(anio));
  const visAqui = anio => (ajena ? { gasto: 0, extrae: extraccionesDe(al, anio).length } : visDelAnio(anio));
  const H = f.aura.hist.slice().sort((x, y) => numv(x.a) - numv(y.a));
  const ult = H[H.length - 1] || null;
  const anio0 = ult ? numv(ult.a) + (deAsentar(ult) ? 0 : 1) : (parseInt(f.fundada, 10) || new Date().getFullYear());
  const etapa0 = /otoño|invierno/i.test(f.estacion) ? '3' : /verano/i.test(f.estacion) ? '2' : '1';
  const d = { a: anio0, base: ult && ult.base !== '' && ult.base != null ? ult.base : sagaAura(), act: ult ? (ult.act !== '' && ult.act != null ? ult.act : ult.base) : sagaAura(),
    inv: '', etapa: etapa0, pbien: 0, pmal: 0, gasto: 0, extrae: 0, lat: ult ? numv(ult.lat) : 0, dados: ult ? numv(ult.pifia) : 0 };
  let vis = visAqui(d.a); d.gasto = vis.gasto; d.extrae = vis.extrae;
  const caja = h('div', { class: 'au-calc' });
  const aviso = h('div', { class: 'au-gate' });
  let rolls = null;   // {rows:[{dado, total, txt}], act, lat, pifia}
  const anioIn = inp(d.a, v => { d.a = v; vis = visAqui(d.a); d.gasto = vis.gasto; d.extrae = vis.extrae; rolls = null; draw(); }, { type: 'number', inputmode: 'numeric' });
  const body = [
    h('p', { class: 'fh', text: 'Se hace una vez al año, cuando todos los personajes activos han pasado el invierno de ese año. Entre −3 y +3 el aura no cambia; fuera de ahí, la web tira en la tabla del libro («Reinos de Poder: Magia») y el máster puede repetir la tirada o corregir el resultado.' }),
    h('div', { class: 'fld-row tri' }, [field('Año', anioIn, null, 'req'),
      field('Nivel base', inp(d.base, v => { d.base = v; rolls = null; draw(); }, { type: 'number', inputmode: 'numeric' }), 'El del aura sin alteraciones.'),
      field('Nivel actual', inp(d.act, v => { d.act = v; rolls = null; draw(); }, { type: 'number', inputmode: 'numeric' }), 'El de ahora.')]),
    h('div', { class: 'fld-row' }, [field('Alianza típica de', sel(ETAPAS, d.etapa, v => { d.etapa = v; rolls = null; draw(); }), 'Actividad mágica del año (laboratorio y hechizos no Rituales).'),
      field('Invasión de un aura extraña', sel(INVASION, d.inv, v => { d.inv = v; rolls = null; draw(); }))]),
    h('div', { class: 'fld-row tri' }, [field('Pifias beneficiosas', inp(d.pbien, v => { d.pbien = v; rolls = null; draw(); }, { type: 'number', min: '0', inputmode: 'numeric' }), '+1 por cada una'),
      field('Pifias perjudiciales', inp(d.pmal, v => { d.pmal = v; rolls = null; draw(); }, { type: 'number', min: '0', inputmode: 'numeric' }), '−1 por cada una'),
      field('Dados de pifia', inp(d.dados, v => { d.dados = v; }, { type: 'number', min: '0', inputmode: 'numeric' }), 'Los que arrastra el aura.')]),
    h('div', { class: 'fld-row tri' }, [field('Gastos de vis (3+ peones)', inp(d.gasto, v => { d.gasto = v; rolls = null; draw(); }, { type: 'number', min: '0', inputmode: 'numeric' }), 'Estudio, hechizos o certamen: +1 por cada caso (sugerido por los movimientos de vis del año).'),
      field('Extracciones de vis', inp(d.extrae, v => { d.extrae = v; rolls = null; draw(); }, { type: 'number', min: '0', inputmode: 'numeric' }), '−1 por cada caso: un magus en una estación.'),
      field('Latente del año anterior', inp(d.lat, v => { d.lat = v; rolls = null; draw(); }, { type: 'number', inputmode: 'numeric' }), '±3 si la tirada del año pasado dio 9.')]),
    aviso, caja];
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar en la historia del aura');
  const close = openModal('Calcular el aura del año', body, [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);

  function tirar() {
    const m = modificador(d), fort = m.mod >= 4;
    const dados = Math.max(0, numv(d.dados));
    const rows = []; let dact = 0, dlat = 0, dadosNuevos = dados, n = 1;
    const una = () => {
      const s = stress(dados), total = s.v + Math.abs(m.mod), r = resultado(fort, total, s.v === 0 && s.pifia > 0);
      anotaTirada({ n: 'Cambio del aura', d: s, total: total, pifia: s.v === 0 ? s.pifia : 0 });
      if (!r.caso && total >= 21) n++;
      const tot = Math.min(total, 20);
      const rr = r.caso ? r : resultado(fort, tot, false);
      rows.push({ caras: s.caras.join(', ') + (s.bd ? ' · dados de pifia: ' + s.bd.join(', ') : ''), total: r.caso ? 'Pifia' : total, txt: rr.txt });
      dact += rr.dact; dlat += rr.dlat; if (!r.caso && total >= 9 || r.caso) dadosNuevos++;
    };
    una(); if (n > 1) una();
    rolls = { rows: rows, act: numv(d.act) + dact, lat: dlat, dados: dadosNuevos, m: m, res: rows.map(r => r.txt).join(' ') };
    draw();
  }
  function draw() {
    const falta = faltanAqui(d.a);
    aviso.replaceChildren();
    if (falta.length) aviso.appendChild(h('p', { class: 'cov-rev-bad', text: 'Todavía no han pasado el invierno de ' + d.a + ': ' + falta.map(p => p.nombre).join(', ') + '. El aura se calcula cuando todos lo han hecho.' }));
    save.disabled = !!falta.length || !rolls && Math.abs(modificador(d).mod) >= 4;
    const m = modificador(d);
    caja.replaceChildren(
      h('h4', { text: 'Modificador anual: ' + (m.mod > 0 ? '+' : '') + m.mod + (m.suma !== m.mod ? ' (la suma, ' + m.suma + ', se queda en el límite de ±9)' : '') }),
      h('ul', { class: 'au-list' }, m.partes.map(p => h('li', { text: (p[1] > 0 ? '+' : '') + p[1] + ' · ' + p[0] }))));
    if (Math.abs(m.mod) <= 3) { caja.appendChild(h('p', { class: 'note', text: 'Entre −3 y +3: el aura permanece estable; no hay tirada y los dados de pifia bajan en uno.' })); return; }
    const fort = m.mod >= 4;
    caja.appendChild(h('p', { class: 'note', text: 'Tabla de ' + (fort ? 'Fortalecimiento' : 'Debilitamiento') + ': dado de estrés + ' + Math.abs(m.mod) + (numv(d.dados) ? ', con ' + numv(d.dados) + ' dados de pifia' : ', sin dados de pifia') + '.' }));
    caja.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn' + (rolls ? ' ghost' : ''), disabled: falta.length ? true : null, onclick: tirar }, rolls ? 'Repetir la tirada' : 'Tirar en la tabla')));
    if (rolls) {
      rolls.rows.forEach(r => caja.appendChild(h('p', { class: 'au-roll' }, [h('b', { text: 'Dado ' + r.caras + ' → total ' + r.total + '. ' }), h('span', { text: r.txt })])));
      caja.appendChild(h('div', { class: 'fld-row' }, [
        field('Resultado (puedes corregirlo)', inp(rolls.res, v => { rolls.res = v; })),
        field('Nivel actual después', inp(rolls.act, v => { rolls.act = v; }, { type: 'number', inputmode: 'numeric' }), 'Cambia solo con los resultados permanentes.')]));
    }
  }
  draw();
  save.addEventListener('click', async () => {
    const anio = Math.round(numv(d.a));
    if (!anio) { falta(anioIn, 'Indica el año.'); return; }
    if (faltanAqui(anio).length) { toast('Faltan personajes por pasar el invierno de ' + anio + '.'); return; }
    if (f.aura.hist.some(x => numv(x.a) === anio && !deAsentar(x)) && !confirm('Ya hay una fila del año ' + anio + ' en la historia del aura. ¿Sustituirla?')) return;
    const m = modificador(d), estable = Math.abs(m.mod) <= 3;
    if (!estable && !rolls) { toast('Tira en la tabla antes de guardar.'); return; }
    const row = { a: anio, base: numv(d.base), act: estable ? numv(d.act) : numv(rolls.act), peones: numv(d.gasto) + '/' + numv(d.extrae), mod: m.mod,
      res: estable ? 'Estable' : rolls.res, pifia: estable ? Math.max(0, numv(d.dados) - 1) : numv(rolls.dados) };
    const lat = estable ? 0 : rolls.lat;
    if (lat) row.lat = lat;
    Object.assign(row, asientoDe(f.aura.hist.filter(x => numv(x.a) <= anio)));
    // (on a copy: the page's sheet only gets the row once it is saved, so a failed save does not leave it in later saves)
    const hist = f.aura.hist.filter(x => numv(x.a) !== anio || deAsentar(x)).concat([row]);
    save.disabled = true;
    const ok = await guarda(Object.assign({}, f, { aura: Object.assign({}, f.aura, { hist: hist }) }), 'Aura de ' + anio + ' calculada');
    if (ok) { f.aura.hist = hist; close(); } else save.disabled = false;

  });
}

export { asientoDe, auraCalculada, auraPendiente, extraccionesDe, faltan, modificador, openCalculoAura, resultado, stress };
