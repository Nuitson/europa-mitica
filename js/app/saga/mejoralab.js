/* Mejorar el laboratorio, una estación de trabajo («Alianzas», cap. IX, págs. 147–148 del PDF): la actividad
   «Laboratorio: mejorar el laboratorio» del reparto de PX. En la estación (avance/{id}) se guarda
     mej: { lab, perf: bool, pon: [{ n, hecha }], quita: [{ n, hecha }], tir: { tot, pifia }, ord: { tot }, adu: { tot, pifia } | null,
            antes: { perf, vd, previo } }
   y al guardarla se cambia el laboratorio (laboratorios/{id}) en la misma escritura; al editarla o borrarla, se vuelve a «antes».
   - Subir el Perfeccionamiento 1: Teoría Mágica ≥ el nuevo + 3, y haber trabajado en él tantos años como el actual.
   - Instalar una Virtud (Menor, 1 estación; Mayor, 2) o quitar un Defecto (Menor o Gratuito, 1; Mayor, 2): Teoría Mágica ≥ Perf. + 3.
   - Tirada de estrés de Inteligencia + Teoría Mágica: 12+, Sumamente Organizado; 15+, descubre y quita Deficiencia Oculta;
     pifia, Deficiencia Oculta. Ordenado (u otro rasgo) + dado contra 9: Impecable.
   - Adueñarse de un laboratorio con Perfeccionamiento de otro: la estación lo reordena (Perf. = el menor entre el antiguo y la
     Teoría Mágica − 3) y el narrador tira Percepción + Teoría Mágica contra 3 × el Perfeccionamiento original: si falla, Predecesor;
     si pifia, además Deficiencia Oculta. */
import { tarjetaCuenta } from './tarjetaavance.js';
import { dibujoVd } from './labmenus.js';
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, field, inp, localPut, sel, stamp } from './core.js';
import { calc, entriesOf, habLevel, numv, pjCar, skey } from './rules.js';
import { estres } from './combate.js';
import { labCalc, labData, PTS } from './laboratory.js';
import { LAB_ADUENARSE, LAB_DEFECTOS, LAB_PERFEC, LAB_VIRTUDES } from './laboratoriolibro.js';
import { anotaTirada } from './registrotiradas.js';

const TIPO = 'Laboratorio: mejorar el laboratorio';
const ESTACIONES = d => (d && d.valor === 'Mayor' ? 2 : 1);
const labDeDueno = pjId => Object.keys(S.lab || {}).find(k => S.lab[k] && S.lab[k].dueno === pjId) || '';
const clon = o => JSON.parse(JSON.stringify(o));

/* el laboratorio tras la estación: base (el de antes) con lo que hace mej. tm: Teoría Mágica del magus */
function aplica(base, mej, tm, D) {
  const lab = clon(base);
  lab.vd = (lab.vd || []).slice();
  const tiene = n => lab.vd.some(x => x.n === n), pon = n => { if (!tiene(n)) lab.vd.push({ n: n }); }, quita = n => { const i = lab.vd.findIndex(x => x.n === n); if (i >= 0) lab.vd.splice(i, 1); };
  const p0 = Math.round(numv(lab.perf));
  if (mej.adu) lab.perf = Math.min(p0, tm - 3);
  else if (mej.perf) lab.perf = p0 + 1;
  (mej.pon || []).filter(x => x.hecha).forEach(x => pon(x.n));
  (mej.quita || []).filter(x => x.hecha).forEach(x => quita(x.n));
  const t = mej.tir || {};
  if (t.pifia) pon('Deficiencia Oculta');
  else if (t.tot != null && t.tot !== '') { if (numv(t.tot) >= 12) pon('Sumamente Organizado'); if (numv(t.tot) >= 15) quita('Deficiencia Oculta'); }
  if (mej.ord && mej.ord.tot != null && mej.ord.tot !== '' && numv(mej.ord.tot) >= 9) pon('Impecable');
  if (mej.adu && mej.adu.tot != null && mej.adu.tot !== '') {
    if (mej.adu.pifia || numv(mej.adu.tot) < 3 * p0) pon('Predecesor');
    if (mej.adu.pifia) pon('Deficiencia Oculta');
  }
  if (mej.adu) lab.previo = '';
  const c = labCalc(lab, D);
  lab.calc = { car: c.car, esp: c.esp, puntos: c.puntos };
  return { lab: lab, avisos: c.avisos };
}

/* el recuadro del editor de la estación. d: la estación; c: el cálculo del personaje sin esta estación. Devuelve { box, draw(), collect() } */
const sg = n => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n);
function mejoraBox(d, pj, pjId, origId, c) {
  const box = h('div', { class: 'mej-box' });
  const ex = origId ? S.av[origId] : null;
  const prev = ex && ex.mej ? ex.mej : null;
  // el laboratorio tal como estaba antes de esta estación
  // (a guest of another covenant can improve one of its laboratories: c.labEn, invitado.js)
  let labId = '';
  const ponLab = () => { const k = c.labEn && c.labEn.al ? c.labEn.lab || '' : prev && !ex.labEn ? prev.lab : labDeDueno(pjId); if (labId && k !== labId) { m.pon = []; m.quita = []; m.perf = false; m.adu = null; } labId = k; };
  // (an improvement of a season still to come has not touched the laboratory: the earlier ones that wait are applied on top, in order, as they will be)
  const antes = () => {
    const L0 = S.lab[labId];
    if (!L0) return null;
    let L = Object.assign({}, clon(L0), prev && prev.lab === labId && !(ex && ex.mejPend) ? clon(prev.antes) : {});
    const D = labData(), hasta = skey(numv(d.anio), numv(d.est));
    if (D) entriesOf(pjId).filter(e => e._id !== origId && e.mejPend && e.mej && e.mej.lab === labId && skey(Number(e.anio), Number(e.est)) < hasta)
      .sort((x, y) => skey(Number(x.anio), Number(x.est)) - skey(Number(y.anio), Number(y.est))).forEach(e => { L = aplica(L, e.mej, habLevel(c, 'Teoría Mágica'), D).lab; });
    return L;
  };
  const m = d.mej = d.mej || (prev ? clon(prev) : { pon: [], quita: [] });
  delete m.antes;
  const tm = habLevel(c, 'Teoría Mágica'), int = numv(pjCar(pj).Inteligencia), per = numv(pjCar(pj)['Percepción']);
  // las estaciones de mejora anteriores de este laboratorio (para las Virtudes y Defectos Mayores, que llevan dos)
  const anteriores = () => entriesOf(pjId).filter(e => e._id !== origId && e.mej && e.mej.lab === labId && skey(e.anio, e.est) < skey(numv(d.anio), numv(d.est)))
    .sort((a, b) => skey(b.anio, b.est) - skey(a.anio, a.est));
  const hecha = (op, n, D) => {
    const dd = D.vd.find(v => v.n === n);
    if (ESTACIONES(dd) < 2) return true;
    const ult = anteriores()[0];
    return !!(ult && (ult.mej[op] || []).some(x => x.n === n && !x.hecha));
  };
  function draw() {
    ponLab();
    box.innerHTML = '';
    box.hidden = d.tipo !== TIPO;
    if (box.hidden) return;
    const D = labData();
    if (!D) { box.appendChild(h('p', { class: 'note', text: 'Cargando las reglas del laboratorio…' })); setTimeout(draw, 400); return; }
    const L = antes();
    if (!L) { box.appendChild(h('p', { class: 'note', text: (pj.nombre || 'Este magus') + ' no tiene laboratorio asignado: créalo o elígelo en su pestaña Laboratorio.' })); return; }
    const p0 = Math.round(numv(L.perf)), kids = [];
    kids.push(h('p', { class: 'fh', text: 'Mejora «' + (L.n || 'Laboratorio') + '»: Perfeccionamiento ' + p0 + ', Teoría Mágica ' + tm + ', Inteligencia ' + int + '.' }));
    // adueñarse de un laboratorio de otro
    const ajeno = p0 > 0 && L.previo && L.previo !== pjId;
    if (ajeno || m.adu) kids.push(h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: m.adu ? true : null, onchange: ev => { m.adu = ev.target.checked ? {} : null; if (m.adu) m.perf = false; draw(); } }),
      h('span', { text: 'Se adueña del laboratorio' + (L.previo && S.pj[L.previo] ? ' de ' + S.pj[L.previo].nombre : '') + ': lo reordena esta estación (Perfeccionamiento ' + Math.min(p0, tm - 3) + ', el menor entre ' + p0 + ' y su Teoría Mágica − 3)' })]));
    if (!m.adu) kids.push(h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: m.perf ? true : null, onchange: ev => { m.perf = ev.target.checked; draw(); } }),
      h('span', { text: 'Sube el Perfeccionamiento a ' + (p0 + 1) + ' (Teoría Mágica ' + (p0 + 4) + ' o más; habiendo trabajado en él ' + p0 + (p0 === 1 ? ' año' : ' años') + ' o más)' })]));
    // instalar una Virtud o quitar un Defecto (o una Virtud)
    const pagan = D.vd.filter(v => v.clase === 'Virtud' && PTS[v.valor] && !(L.vd || []).some(x => x.n === v.n) && !m.pon.some(x => x.n === v.n));
    const ponSel = sel([['', '— Instalar una Virtud —']].concat(pagan.map(v => [v.n, v.n + ' (' + v.valor + ', ' + ESTACIONES(v) + (ESTACIONES(v) === 1 ? ' estación)' : ' estaciones)')])), '', v => { if (v) { m.pon.push({ n: v, hecha: hecha('pon', v, D) }); draw(); } }, { 'aria-label': 'Instalar una Virtud' });
    const quitables = (L.vd || []).filter(x => !x.por && !m.quita.some(y => y.n === x.n));
    const quitaSel = sel([['', '— Quitar un Defecto o una Virtud —']].concat(quitables.map(x => { const v = D.vd.find(z => z.n === x.n) || {}; return [x.n, x.n + ' (' + (v.clase || '') + ' ' + (v.valor || '').toLowerCase() + ', ' + ESTACIONES(v) + (ESTACIONES(v) === 1 ? ' estación)' : ' estaciones)')]; })), '', v => { if (v) { m.quita.push({ n: v, hecha: hecha('quita', v, D) }); draw(); } }, { 'aria-label': 'Quitar un Defecto o una Virtud' });
    kids.push(h('div', { class: 'fld-row' }, [field('Virtud', ponSel), field('Defecto', quitaSel)]));
    const lista = [].concat(m.pon.map((x, i) => ['pon', x, i]), m.quita.map((x, i) => ['quita', x, i]));
    if (lista.length) kids.push(h('ul', { class: 'mej-l' }, lista.map(([op, x, i]) => h('li', { class: 'con-dibli' + ((D.vd.find(v => v.n === x.n) || {}).clase === 'Defecto' ? ' def' : '') }, [dibujoVd(x.n), (op === 'pon' ? 'Instala ' : 'Quita ') + x.n + (x.hecha ? '' : ': primera de dos estaciones (se termina en la siguiente de mejora)') + '. ',
      h('button', { type: 'button', class: 'lnk', onclick: () => { m[op].splice(i, 1); draw(); } }, 'Quitar de la lista')].filter(Boolean)))));
    // las tiradas
    const tirada = (k, etiqueta, mod, fd) => {
      const t = m[k] = m[k] || {};
      const tot = inp(t.tot == null ? '' : t.tot, v => { t.tot = v === '' ? null : Number(v); t.pifia = false; res(); }, { type: 'number', step: '1', inputmode: 'numeric', 'aria-label': etiqueta });
      const out = h('span', { class: 'fh' });
      const res = () => { out.textContent = t.pifia ? 'Pifia.' : t.tot == null || t.tot === '' ? '' : 'Total ' + t.tot + '.'; pinta(); };
      const b = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar');
      b.addEventListener('click', () => { const r = estres(1); t.pifia = r.pifia; t.tot = r.pifia ? 0 : r.v + mod; anotaTirada({ n: etiqueta, pjN: pj && pj.nombre, d: r, total: t.tot, fd: fd || null, exito: fd ? !r.pifia && t.tot >= fd : null, oculta: k === 'adu' ? true : undefined }); tot.value = String(t.tot); out.textContent = 'Dado ' + r.txt + (r.pifia ? '' : ' + ' + mod + ' = ' + t.tot) + '.'; pinta(); });
      return h('div', { class: 'fld-row' }, [field(etiqueta + (fd ? ' (contra ' + fd + ')' : ''), tot), b, out]);
    };
    kids.push(tirada('tir', 'Inteligencia + Teoría Mágica + dado de estrés', int + tm));
    const ord0 = ((pj.personalidad || []).find(t => /orden/i.test(t.n || '')) || {}).v;
    kids.push(tirada('ord', 'Ordenado (u otro rasgo) + dado, si se quiere', numv(ord0), 9));
    if (m.adu) kids.push(tirada('adu', 'Del narrador, en secreto: Percepción + Teoría Mágica + dado', per + tm, 3 * p0));
    const res = h('div', { class: 'mej-res', 'aria-live': 'polite' });
    kids.push(res);
    kids.push(h('details', {}, [h('summary', { text: 'Mejorar el laboratorio («Alianzas», págs. 147–148)' })].concat(
      [].concat(LAB_PERFEC, LAB_VIRTUDES, LAB_DEFECTOS, LAB_ADUENARSE).map(t => h('p', { class: 'fh', text: t })))));
    box.replaceChildren(...kids);
    pinta();
  }
  /* lo que no deja guardar: la Teoría Mágica que falta y que lo instalado no quepa (salvo que ya se pasara tanto) */
  const teoria = p0 => [m.perf && tm < p0 + 4 ? 'Para subir el Perfeccionamiento a ' + (p0 + 1) + ' hace falta Teoría Mágica ' + (p0 + 4) + ' (tiene ' + tm + ').' : '',
    (m.pon.length || m.quita.length) && tm < p0 + 3 ? 'Para instalar o quitar Virtudes y Defectos hace falta Teoría Mágica ' + (p0 + 3) + ', el Perfeccionamiento + 3 (tiene ' + tm + ').' : ''].filter(Boolean);
  const sitio = (L, D) => {
    const exceso = p => (p ? Math.max(0, p.neto - p.limite) : 0), r = aplica(L, m, tm, D);
    return exceso(r.lab.calc.puntos) > exceso(labCalc(L, D).puntos) ? r.avisos.filter(t => /^Las Virtudes menos los Defectos/.test(t)) : [];
  };
  /* lo que pasa y lo que falta */
  function pinta() {
    const res = box.querySelector('.mej-res'), D = labData(), L = antes();
    if (!res || !D || !L) return;
    const p0 = Math.round(numv(L.perf)), av = [], hace = [];
    av.push(...teoria(p0));
    if (m.perf && p0 > 0) av.push('Tiene que haber trabajado en este laboratorio al menos ' + p0 + (p0 === 1 ? ' año' : ' años') + '.');
    const r = aplica(L, m, tm, D), N = r.lab;
    if (Math.round(numv(N.perf)) !== p0) hace.push('Perfeccionamiento ' + p0 + ' → ' + N.perf + '.');
    const n0 = new Set((L.vd || []).map(x => x.n)), n1 = new Set(N.vd.map(x => x.n));
    N.vd.filter(x => !n0.has(x.n)).forEach(x => hace.push('Gana ' + x.n + '.'));
    (L.vd || []).filter(x => !n1.has(x.n)).forEach(x => hace.push('Pierde ' + x.n + '.'));
    const car0 = (L.calc || {}).car || {}, car1 = N.calc.car;
    const cambios = Object.keys(car1).filter(k => numv(car0[k]) !== numv(car1[k])).map(k => k + ' ' + numv(car0[k]) + ' → ' + numv(car1[k]));
    if (cambios.length) hace.push(cambios.join(', ') + '.');
    const ya = new Set(labCalc(L, D).avisos);   // solo los avisos nuevos, no los que el laboratorio ya tenía
    r.avisos.filter(t => !ya.has(t)).forEach(t => av.push(t));
    // (what changes, before and after)
    const filas = (Math.round(numv(N.perf)) !== p0 ? [['Perfeccionamiento', sg(p0) + ' → ' + sg(numv(N.perf))]] : []).concat(N.vd.filter(x => !n0.has(x.n)).map(x => [x.n, 'gana']), (L.vd || []).filter(x => !n1.has(x.n)).map(x => [x.n, 'pierde']),
      Object.keys(car1).filter(k => k !== 'Perfeccionamiento' && numv(car0[k]) !== numv(car1[k])).map(k => [k, sg(numv(car0[k])) + ' → ' + sg(numv(car1[k]))]));
    res.replaceChildren(...[hace.length ? tarjetaCuenta({ titulo: 'Cómo queda el laboratorio', dato: 'Al guardar la estación', filas: filas, mal: av.length > 0 }) : h('p', { class: 'fh', text: 'Elige qué mejora esta estación.' })]
      .concat(av.length ? [h('ul', { class: 'lab-warn' }, av.map(t => h('li', { text: t })))] : []));
  }
  function collect() {
    if (d.tipo !== TIPO) return {};
    const D = labData(), L = antes();
    if (!L) return { error: (pj.nombre || 'Este magus') + ' no tiene laboratorio que mejorar.' };
    if (!D) return { error: 'Cargando las reglas del laboratorio… vuelve a pulsar en un momento.' };
    if (!m.perf && !m.adu && !m.pon.length && !m.quita.length && !(m.tir && m.tir.tot != null)) return { error: 'Elige qué mejora esta estación (Perfeccionamiento, una Virtud, un Defecto o la tirada).' };
    const out = clon(m);
    ['tir', 'ord', 'adu'].forEach(k => { if (out[k] && (out[k].tot == null || out[k].tot === '') && k !== 'adu') delete out[k]; });
    out.lab = labId;
    out.antes = { perf: Math.round(numv(L.perf)), vd: clon(L.vd || []), previo: L.previo || '', calc: clon(L.calc || {}) };
    return { mej: out, mal: teoria(out.antes.perf).concat(sitio(L, D)) };
  }
  return { box, draw, collect };
}

/* en la escritura de la estación: el laboratorio vuelve a como estaba (la versión anterior de la estación) y se le aplica la nueva.
   Devuelve [['lab', id, doc]] para ponerlo en local */
function mejOps(b, pj, c, oldEnt, nuevo) {
  const D = labData(), docs = {};
  const actual = id => docs[id] || (S.lab[id] ? clon(S.lab[id]) : null);
  if (oldEnt && oldEnt.mej && oldEnt.mej.antes && !oldEnt.mejPend) { const L = actual(oldEnt.mej.lab); if (L) docs[oldEnt.mej.lab] = Object.assign(L, clon(oldEnt.mej.antes)); }
  if (nuevo && nuevo.mej && D && !nuevo.mejPend) { const L = actual(nuevo.mej.lab); if (L) docs[nuevo.mej.lab] = aplica(L, nuevo.mej, habLevel(c, 'Teoría Mágica'), D).lab; }
  return Object.keys(docs).map(id => { const doc = stamp(docs[id], false); b.set('laboratorios/' + id, doc); return ['lab', id, doc]; });
}
/* the improvement of a season still to come waits (mejPend): when the season ends it is applied to the laboratory as it is then.
   Every entry up to (a, e) that still holds one: { tag, txt, run } */
function mejoresPendientes(a, e) {
  return Object.keys(S.av || {}).filter(k => { const x = S.av[k]; return x && x.mej && x.mejPend && skey(Number(x.anio), Number(x.est)) <= skey(a, e) && S.pj[x.pj] && S.lab[x.mej.lab]; }).map(k => {
    const x = S.av[k];
    return { tag: 'Laboratorio', txt: S.pj[x.pj].nombre + ': ' + mejTxt(x).replace(/^Mejora el laboratorio: /, 'mejora el laboratorio, '), run: async () => {
      const av = S.av[k], L = av && av.mej && S.lab[av.mej.lab], D = labData();
      if (!av || !L) return true;
      if (!D) return false;
      const mej = clon(av.mej);
      mej.antes = { perf: Math.round(numv(L.perf)), vd: clon(L.vd || []), previo: L.previo || '', calc: clon(L.calc || {}) };
      const lab = stamp(aplica(clon(L), mej, habLevel(calc(S.pj[av.pj], entriesOf(av.pj)), 'Teoría Mágica'), D).lab, false), d2 = stamp({ mej: mej, mejPend: false }, false);
      if (!(await dbWrite(() => { const b = S.db.batch(); b.set('laboratorios/' + mej.lab, lab); b.update('avance/' + k, d2); return b.commit(); }, null))) return false;
      localPut('lab', mej.lab, lab); localPut('av', k, Object.assign({}, S.av[k], d2)); return true;
    } };
  });
}
const mejTxt = e => {
  const m = e && e.mej;
  if (!m) return '';
  return 'Mejora el laboratorio: ' + [m.adu ? 'se adueña de él' : '', m.perf ? 'Perfeccionamiento ' + (numv(m.antes && m.antes.perf) + 1) : '', ...(m.pon || []).map(x => 'instala ' + x.n + (x.hecha ? '' : ' (1 de 2)')), ...(m.quita || []).map(x => 'quita ' + x.n + (x.hecha ? '' : ' (1 de 2)'))].filter(Boolean).join(', ');
};

export { aplica, mejOps, mejoresPendientes, mejoraBox, mejTxt, TIPO as MEJORA_TIPO };
