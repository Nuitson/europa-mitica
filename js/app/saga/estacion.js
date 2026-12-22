/* Pasar de estación: lo que queda pendiente y los movimientos que la web propone sola.
   - Vis: las fuentes de la hoja de Finanzas (fin.visf) dan sus peones en la estación en que se recogen (o cada estación su parte);
     las de «Alianzas» con una regla propia la enseñan debajo, con su tirada.
   - Vis: al entrar en el invierno, el pago anual de los servicios a la alianza («El palo y la zanahoria», pestaña Gobierno).
   - Tesorería: al entrar en Primavera se cierra el año anterior con las cuentas de la hoja de Finanzas (ingresos, gastos y ahorro);
     en la contabilidad sencilla es un solo movimiento, y en la detallada uno por ingreso y por gasto, con su categoría.
   Cada movimiento propuesto lleva una marca (auto) para no repetirlo si se vuelve a pasar por esa estación. */
import { ARTS, h } from '../base.js';
import { S, SEASONS, tkey } from './state.js';
import { dbWrite, localPut, openModal, pjLink, pjsSorted, stamp, toast } from './core.js';
import { canWrite, clone, snext, sname, visDeEstacion } from './rules.js';
import { finDeAlianza } from './alianza.js';
import { propuestaPago } from './gobierno.js';
import { contabilidad, writeEstado } from './seasons.js';
import { pendientes } from './envejecimiento.js';
import { propuestasPnj } from './agencia.js';
import { propuestasInf } from './informidad.js';
import { aventurasDe } from './escenas.js';
import { conexionesPendientes, entregasPendientes } from './actividades.js';
import { propuestasPaq, sigue } from './paquetes.js';

const r2 = x => Math.round(x * 100) / 100;
const CAT_GASTO = { 'Armas y armaduras': 'Armas y armaduras', 'Consumibles': 'Consumibles', 'Edificios': 'Edificios', 'Laboratorios': 'Laboratorios', 'Materiales de escritura': 'Materiales de escritura', 'Provisiones': 'Provisiones', 'Salarios': 'Salarios' };
const lb = x => (x > 0 ? '+' : x < 0 ? '−' : '') + String(Math.abs(r2(x))).replace('.', ',') + ' libras';

/* the movements for entering the season (na, ne): { col: 'vis'|'tesoreria', key, doc, txt } */
function propuestas(na, ne) {
  const out = [], fd = finDeAlianza();
  if (!fd) return out;
  const hay = (col, key) => Object.values(col === 'vis' ? S.vis : S.tes).some(x => x.auto === key);
  fd.f.fin.visf.forEach((x, i) => {
    const p = visDeEstacion(x, ne, fd.f.fin), a = ARTS.find(y => y === x.arte);
    if (!p || !a) return;
    const key = 'visf-' + i + '-' + na + '-' + ne;
    if (hay('vis', key)) return;
    out.push({ col: 'vis', key: key, lib: x.lib || '', txt: (x.n || 'Fuente de vis') + ': ' + p + (p === 1 ? ' peón' : ' peones') + ' de ' + a,
      doc: { anio: na, est: ne, tipo: 'Recolección', nota: x.n || '', v: { [a]: p }, auto: key } });
  });
  // «El palo y la zanahoria»: the yearly vis payment, the day after the Winter Solstice
  if (ne === 4) { const pp = propuestaPago(fd.f, na); if (pp && !hay('vis', pp.key)) out.push({ col: 'vis', key: pp.key, txt: pp.txt, doc: pp.doc }); }
  if (ne === 1 && contabilidad() !== 'ninguna') {
    const y = na - 1, fin = fd.fin, base = 'bal-' + y;
    const yaHecho = Object.values(S.tes).some(x => String(x.auto || '').startsWith(base + '-') || x.auto === base);
    if (!yaHecho && (fin.ingresos || fin.bruto)) {
      if (contabilidad() === 'compleja') {
        let j = 0;
        const add = (concepto, libras, cat) => { if (!r2(libras)) return; out.push({ col: 'tesoreria', key: base + '-' + (j++), txt: concepto + ': ' + lb(libras), doc: { anio: na, est: ne, concepto: concepto, libras: r2(libras), cat: cat, auto: base + '-' + (j - 1) } }); };
        add('Ingresos de ' + y, fin.ingresos, 'Ingresos');
        fin.gastos.forEach(g => add(g[0] + ' de ' + y, -g[3], CAT_GASTO[g[0]] || 'Gastos varios'));
        add('Ahorro de costes de ' + y, fin.ahorrado, 'Gastos varios');
        add('Redondeo de ' + y, -(fin.total - (fin.bruto - fin.ahorrado)), 'Gastos varios');
      } else {
        const key = base + '-0';
        out.push({ col: 'tesoreria', key: key, txt: 'Balance de ' + y + ' (ingresos ' + r2(fin.ingresos) + ' − gastos ' + fin.total + '): ' + lb(fin.balance),
          doc: { anio: na, est: ne, concepto: 'Balance de ' + y, libras: r2(fin.balance), auto: key } });
      }
    }
  }
  return out;
}

/* what is left to do in the season that ends (a, e), in lines { txt, links? } */
function pendientesDe(a, e, conPaquete) {
  const k = '--' + a + '-' + e, out = [];
  const sinReparto = pjsSorted(false).filter(p => !p.pnj && !S.av[p._id + k] && !(conPaquete ? conPaquete.has(p._id) : sigue(p)));   // (the NPCs are the master's, apart)
  if (sinReparto.length) out.push({ txt: 'Sin actividad elegida en esta estación', pjs: sinReparto });
  const conAventura = sinReparto.filter(p => aventurasDe(p, a, e).length);
  if (conAventura.length) out.push({ txt: 'De ellos, con una aventura que elegir', pjs: conAventura });
  if (e === 4) {
    const env = pendientes(a);
    if (env.length) out.push({ txt: 'Sin tirada de envejecimiento de este invierno', pjs: env });
  }
  return out;
}

/* the spells the season that ends gave (the entries' «dif», kept apart until the season passed): they go onto the sheets now */
function hechizosPendientes(a, e) {
  return Object.keys(S.av || {}).filter(k => { const x = S.av[k]; return x && Number(x.anio) === a && Number(x.est) === e && Array.isArray(x.dif) && x.dif.length && S.pj[x.pj]; }).map(k => {
    const x = S.av[k], pj = S.pj[x.pj];
    return { tag: 'Hechizos', txt: pj.nombre + ' aprende ' + x.dif.map(s => s.n).join(', '), run: async () => {
      const doc = clone(pj), av = clone(x), saben = new Set((doc.hechizos || []).map(s => tkey(s.n)));
      doc.hechizos = (doc.hechizos || []).concat(x.dif.filter(s => !saben.has(tkey(s.n))).map(s => Object.assign({}, s, { est: k })));
      delete av.dif;
      const d1 = stamp(doc), d2 = stamp(av);
      if (!(await dbWrite(() => { const b = S.db.batch(); b.set('personajes/' + x.pj, d1); b.set('avance/' + k, d2); return b.commit(); }, null))) return false;
      localPut('pj', x.pj, d1); localPut('av', k, d2); return true;
    } };
  });
}

/* the window of «Pasar a …»: the pending and the proposed movements, with a tick each */
async function openPasar(a, e) {
  const paq = await propuestasPaq(a, e);
  if (!paq) return;
  // the grogs that follow a package get it now (it is their activity), before the Informidad goes into the same entry
  const [na, ne] = snext(a, e), prop = propuestas(na, ne), pend = pendientesDe(a, e, new Set(paq.map(x => x.pj))), pnj = paq.concat(S.owner === true ? propuestasPnj(a, e) : [], propuestasInf(a, e), hechizosPendientes(a, e), entregasPendientes(a, e));
  // the Arcane Connections fixed this season go into the armoury when it ends (actividades.js)
  conexionesPendientes(a, e).forEach(c => pnj.push({ tag: 'Armería', txt: c.txt, run: async () => { const doc = stamp(c.doc, true); if (!(await dbWrite(() => S.db.doc('armeria/' + c.id).set(doc), null))) return false; localPut('arm', c.id, doc); return true; } }));
  const body = [];
  if (pend.length) {
    body.push(h('p', { class: 'note warn', text: 'Queda esto por hacer en ' + sname(a, e) + ' (puedes pasar igualmente):' }));
    pend.forEach(x => body.push(h('div', { class: 'pasar-pend' }, [h('b', { text: x.txt + ': ' }), ...x.pjs.flatMap((p, i) => (i ? [', ', pjLink(p._id)] : [pjLink(p._id)]))])));
  } else body.push(h('p', { class: 'note', text: 'Todo está hecho en ' + sname(a, e) + '.' }));
  const ticks = [];
  if (prop.length) {
    body.push(h('p', { class: 'fh', text: 'La web propone estos movimientos para ' + sname(na, ne) + '. Quita la marca a los que no quieras.' }));
    prop.forEach(x => {
      const c = h('input', { type: 'checkbox', checked: true, 'aria-label': x.txt });
      ticks.push([c, x]);
      body.push(h('label', { class: 'pasar-mov' }, [c, h('span', { class: 'pasar-tag', text: x.col === 'vis' ? 'Vis' : 'Tesorería' }), ' ' + x.txt]));
      // a source of «Alianzas» with a rule of its own: the book's text, and its roll
      if (x.lib) { const box = h('div'); body.push(box); import('./visreglas.js').then(m => { const r = m.reglaVis(x.lib); if (r) box.replaceChildren(r); }); }
    });
  }
  if (pnj.length) {
    body.push(h('p', { class: 'fh', text: 'Avances de ' + sname(a, e) + ' (paquetes de los grogs, PNJ hacia sus objetivos e Informidad por la exposición mística; las tiradas se repiten si cierras y vuelves a abrir):' }));
    pnj.forEach(x => {
      const c = h('input', { type: 'checkbox', checked: true, 'aria-label': x.txt });
      ticks.push([c, x]);
      body.push(h('label', { class: 'pasar-mov' }, [c, h('span', { class: 'pasar-tag', text: x.tag }), ' ' + x.txt]));
    });
  }
  const go = h('button', { type: 'button', class: 'btn' }, 'Pasar a ' + sname(na, ne));
  const close = openModal('Pasar a ' + sname(na, ne), body, [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', async () => {
    if (!canWrite()) return;
    go.disabled = true;
    // the advances (each its own write): one done is unticked and locked, so trying again after a failure does not repeat it
    for (const [c, x] of ticks) {
      if (!c.checked || !x.run) continue;
      if (!(await x.run())) { go.disabled = false; toast('No se pudo guardar un avance; la estación no ha cambiado.'); return; }
      c.checked = false; c.disabled = true;
    }
    // the movements go in the same request as the new season: all or none, so a retry never makes them twice
    const movs = ticks.filter(([c, x]) => c.checked && !x.run).map(([, x]) => { const ref = S.db.collection(x.col).doc(); return [x.col + '/' + ref.id, x.doc, x.col === 'vis' ? 'vis' : 'tes', ref.id]; });
    if (await writeEstado({ anio: na, est: ne }, 'La saga pasa a ' + sname(na, ne), movs.map(([p, d]) => [p, Object.assign({}, d, { creado: Date.now() })]))) {
      movs.forEach(([p, d, key, id]) => localPut(key, id, stamp(d, true)));
      close(); location.hash = '#estaciones';
    } else go.disabled = false;
  });
}

export { openPasar, pendientesDe, propuestas };
