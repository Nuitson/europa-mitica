/* Crear o montar un laboratorio, dos estaciones de trabajo («Alianzas», cap. IX, págs. 143 y 147 del PDF): la actividad
   «Laboratorio: crear o montar un laboratorio» del reparto de PX. En la estación (avance/{id}) se guarda
     mon: { fase: 1 | 2, lab, n, perf, def: [Defectos], libras, paga: bool, viejo: el laboratorio que tenía, al, alN, libre }
   - Quien está invitado en otra alianza (visitas.js) puede montarlo allí (al): no es suyo ni deja el que tenga; queda libre y se
     añade a los laboratorios de esa alianza; al servicio de una alianza (servicio.js), siempre queda libre en ella (libre: la de la saga) (una fila «lab:id» de sus Puntos de Construcción, alianzas/{id}.rec.pc).
   - Primera estación (tres libras): el laboratorio funciona, con el Defecto Básico (−3 Calidad General). Perfeccionamiento 0, o
     Teoría Mágica − 3 si la tiene a menos de 3: entonces empieza con los Defectos que hagan falta para que quepa.
   - Segunda estación (dos libras): pierde el Defecto Básico y queda un laboratorio estándar. La puede hacer otro personaje, no solo quien
     lo empezó: el laboratorio sigue siendo de quien era (o libre).
   Como las mejoras (mejoralab.js), una estación que no ha pasado espera (monPend) y se aplica al pasarla. */
import { tarjetaPuntos } from './tarjetaavance.js';
import { h } from '../base.js';
import { S, SEASONS } from './state.js';
import { dbWrite, field, inp, localPut, sel, stamp } from './core.js';
import { calc, curSeason, habLevel, labDe, numv, skey } from './rules.js';
import { labCalc, labData, PTS } from './laboratory.js';
import { LAB_ESTANDAR, LAB_PERFEC } from './laboratoriolibro.js';
import { invitadoEn } from './visitas.js';

const TIPO = 'Laboratorio: crear o montar un laboratorio';
const LIBRAS = { 1: 3, 2: 2 };
const BASICO = 'Básico';
const clon = o => JSON.parse(JSON.stringify(o));
const nombreEst = e => SEASONS[Number(e.est) - 1] + ' de ' + e.anio;
const conCalc = L => { const D = labData(); if (D) { const c = labCalc(L, D); L.calc = { car: c.car, esp: c.esp, puntos: c.puntos }; } return L; };
const tieneBasico = L => ((L && L.vd) || []).some(x => x.n === BASICO);
/* el laboratorio que deja la primera estación */
/* de quién queda: de nadie, si es para una alianza */
const deNadie = m => !!(m.al || m.libre);
const nuevoLab = (mon, pjId) => conCalc({ n: mon.n, dueno: deNadie(mon) ? '' : pjId, tam: 0, perf: numv(mon.perf), vd: [{ n: BASICO }].concat((mon.def || []).map(n => ({ n: n }))), obj: [], ajuste: {}, espAjuste: {}, descartes: [], rasgos: '', foco: '', desc: '' });

/* la fila de un laboratorio en la hoja de otra alianza (nombre null: se quita), con los puntos de «Alianzas», pág. 153. als: { id: rec } */
function filaAl(als, alId, labId, nombre, def) {
  const A = (S.al || {})[alId];
  if (!A) return;
  const rec = als[alId] || clon(A.rec || {}), ref = 'lab:' + labId, D = labData(), pc = rec.pc || [], i = pc.findIndex(r => r[3] === ref);
  const pts = Math.max(0, 50 - (def || []).reduce((s, n) => s + ({ Mayor: 20, Menor: 10 }[(((D && D.vd) || []).find(v => v.n === n) || {}).valor] || 0), 0));
  if (nombre == null) { if (i < 0) return; pc.splice(i, 1); }
  else if (i >= 0) pc[i][1] = 'Laboratorio «' + nombre + '»';
  else pc.push(['Construcción', 'Laboratorio «' + nombre + '»', String(pts), ref]);
  rec.pc = pc; als[alId] = rec;
}

/* el recuadro del editor de la estación: { box, draw(), collect() }. c: el cálculo del personaje sin esta estación */
function montaBox(d, pj, pjId, origId, c) {
  const box = h('div', { class: 'mej-box' });
  const ex = origId ? S.av[origId] : null, prev = ex && ex.mon ? ex.mon : null;
  const m = d.mon = d.mon ? clon(d.mon) : {};
  if (!Array.isArray(m.def)) m.def = [];
  const inv = invitadoEn(pjId);
  // dónde puede montarlo además de para él: en la alianza de la estación guardada, o en la que lo invita ahora
  const alli = prev && prev.al ? { id: prev.al, n: (S.al[prev.al] || {}).n || prev.alN } : inv;
  if (m.al == null) m.al = !prev && inv && skey(numv(d.anio), numv(d.est)) >= skey(...curSeason()) ? inv.id : '';
  let nomAuto = null;
  // para quién: la alianza a la que sirve, la que lo invita si la elige, o él
  const destino = () => (d.serv ? (d.serv.al ? { al: d.serv.al, alN: d.serv.n } : { libre: true, alN: d.serv.n }) : m.al && alli ? { al: alli.id, alN: alli.n } : {});
  // (what is set up in another covenant is not paid by the saga's unless it is ticked)
  const paga = al => (d.serv ? !d.serv.pg : m.paga == null ? !al : !!m.paga);   // (a service is paid by the covenant chosen in it: servicio.js)
  const tm = habLevel(c, 'Teoría Mágica'), perf = Math.min(0, tm - 3);
  /* los laboratorios a medias que puede terminar, primero el suyo: los que tienen el Defecto Básico y los que alguien empezó en una estación
     anterior que aún espera. Fuera, los que ya termina otra estación y los de otra alianza que no lo invita.
     [{ lab, n, al, alN, e: la estación en que se empezó, mio, dueno }] */
  const aMedias = () => {
    const hasta = skey(numv(d.anio), numv(d.est)), cuando = e => skey(Number(e.anio), Number(e.est)), out = [];
    const E = Object.keys(S.av || {}).filter(k => k !== origId && S.av[k] && S.av[k].mon && S.pj[S.av[k].pj]).map(k => S.av[k]);
    const fin = new Set(E.filter(e => e.mon.fase === 2).map(e => e.mon.lab)), ini = new Map(E.filter(e => e.mon.fase === 1).map(e => [e.mon.lab, e]));
    // a free laboratory that is on another covenant's sheet is over there
    const enAl = k => Object.keys(S.al || {}).find(a => ((((S.al[a] || {}).rec || {}).pc) || []).some(r => r && r[3] === 'lab:' + k)) || '';
    if (prev && prev.fase === 2) { const L = (S.lab || {})[prev.lab] || {}; out.push({ lab: prev.lab, n: L.n || prev.n, al: prev.al, alN: prev.alN, e: ini.get(prev.lab), dueno: L.dueno || '', mio: true }); }
    new Set([...ini.keys()].concat(Object.keys(S.lab || {}))).forEach(k => {
      const L = (S.lab || {})[k], e = ini.get(k);
      if (fin.has(k) || out.some(x => x.lab === k) || (prev && prev.lab === k) || (e && cuando(e) >= hasta) || !(tieneBasico(L) || (e && e.monPend))) return;
      const dueno = L ? L.dueno || '' : e && !deNadie(e.mon) ? e.pj : '', al = (e && e.mon.al) || (dueno ? '' : enAl(k)), mio = dueno === pjId || !!(e && e.pj === pjId);
      if (al && !mio && !(alli && alli.id === al)) return;
      out.push({ lab: k, n: (L && L.n) || (e && e.mon.n) || 'Laboratorio', al: al, alN: al ? (S.al[al] || {}).n || (e && e.mon.alN) : '', e: e, dueno: dueno, mio: mio });
    });
    return out.sort((a, b) => b.mio - a.mio || (b.e ? cuando(b.e) : 0) - (a.e ? cuando(a.e) : 0));
  };
  // the one chosen to be finished; until one is, his own (another's has to be picked)
  const elegido = L => L.find(x => x.lab === m.lab) || L.find(x => x.mio) || null;
  const nomPj = id => (S.pj[id] || {}).nombre || 'otro personaje';
  // whose it is and who began it, when it is not all his
  const deQuien = x => [x.dueno && x.dueno !== pjId ? 'es de ' + nomPj(x.dueno) : !x.dueno ? 'está libre' + (x.al ? ' en ' + x.alN : '') : '', x.e && x.e.pj !== pjId ? 'lo empezó ' + nomPj(x.e.pj) + ' en ' + nombreEst(x.e) : ''].filter(Boolean).join('; ');
  const faltan = D => -perf - m.def.reduce((s, n) => s + (PTS[(D.vd.find(v => v.n === n) || {}).valor] || 0), 0);
  function draw() {
    box.innerHTML = '';
    box.hidden = d.tipo !== TIPO;
    if (box.hidden) return;
    const D = labData();
    if (!D) { box.appendChild(h('p', { class: 'note', text: 'Cargando las reglas del laboratorio…' })); setTimeout(draw, 400); return; }
    const L2 = aMedias(), med = elegido(L2), kids = [];
    if (!m.fase) m.fase = med ? 2 : 1;
    if (m.fase === 2 && !med) m.fase = 1;
    if (L2.length) kids.push(h('div', { class: 'fuente-box' }, h('div', { class: 'fld', role: 'radiogroup', 'aria-label': 'Qué estación de trabajo es' }, L2.map(x => [2, 'Terminar «' + x.n + '»: segunda estación' + (deQuien(x) ? ' (' + deQuien(x) + ')' : ''), x.lab]).concat([[1, 'Empezar otro laboratorio: primera estación', '']]).map(([v, t, lab]) =>
      h('label', { class: 'chk' }, [h('input', { type: 'radio', name: 'mon-fase', value: lab || v, checked: m.fase === v && (v === 1 || med.lab === lab) ? true : null, onchange: () => { m.fase = v; m.lab = lab; draw(); } }), h('span', { text: t })])))));
    if (m.fase === 1) {
      const des = destino();
      if (d.serv) kids.push(h('p', { class: 'note', text: 'Lo monta al servicio de ' + d.serv.n + ': queda libre en esa alianza, sin asignarlo a ' + (pj.nombre || 'este magus') + '.' }));
      else if (alli) kids.push(h('div', { class: 'fuente-box' }, h('div', { class: 'fld', role: 'radiogroup', 'aria-label': 'Dónde lo crea' }, [h('span', { class: 'fl', text: 'Dónde lo crea' })].concat([[alli.id, 'En la alianza de ' + alli.n + ': queda libre allí, sin asignarlo a ' + (pj.nombre || 'este magus')], ['', 'Para ' + (pj.nombre || 'este magus') + ': es su laboratorio']].map(([v, t]) =>
        h('label', { class: 'chk' }, [h('input', { type: 'radio', name: 'mon-al', value: v, checked: m.al === v ? true : null, onchange: () => { m.al = v; draw(); } }), h('span', { text: t })]))))));
      const suyo = deNadie(des) ? null : labDe(pjId), auto = deNadie(des) ? 'Laboratorio nuevo de ' + des.alN : 'Laboratorio de ' + (pj.nombre || 'magus');
      if (m.n == null || m.n === nomAuto) m.n = nomAuto = auto;
      const nom = m.n;
      kids.push(field('Nombre del laboratorio', inp(nom, v => { m.n = v; }, { 'aria-label': 'Nombre del laboratorio' }), null, 'req'));
      if (suyo && !(prev && prev.lab === suyo._id)) kids.push(h('p', { class: 'note', text: 'Ahora usa «' + (suyo.n || 'Laboratorio') + '»: al terminar esta estación pasa al nuevo y ese queda libre en la alianza.' }));
      if (tm > 0 && perf < 0) {
        const f = faltan(D), L = D.vd.filter(v => v.clase === 'Defecto' && PTS[v.valor] && !m.def.includes(v.n));
        kids.push(h('p', { class: 'fh', text: 'Con Teoría Mágica ' + tm + ' empieza con Perfeccionamiento ' + perf + ' y con Defectos: hacen falta ' + -perf + (perf === -1 ? ' punto' : ' puntos') + ' (Menor 1, Mayor 3)' + (f > 0 ? '; faltan ' + f + '.' : '.') }));
        kids.push(field('Defectos con que empieza', sel([['', '— Añadir un Defecto —']].concat(L.map(v => [v.n, v.n + ' (' + v.valor + ')'])), '', v => { if (v) { m.def.push(v); draw(); } }, { 'aria-label': 'Defectos con que empieza' })));
        if (m.def.length) kids.push(h('ul', { class: 'mej-l' }, m.def.map((n, i) => h('li', null, [n + '. ', h('button', { type: 'button', class: 'lnk', onclick: () => { m.def.splice(i, 1); draw(); } }, 'Quitar de la lista')]))));
      }
    }
    if (d.serv) kids.push(h('p', { class: 'fh', text: 'Cuesta ' + LIBRAS[m.fase] + ' libras: las paga ' + d.serv.pgN + ' (si la saga lleva contabilidad).' }));
    else kids.push(h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: paga(m.fase === 2 ? med.al : destino().al) ? true : null, onchange: ev => { m.paga = ev.target.checked; } }), h('span', { text: (alli || (med && med.al) ? 'Lo paga vuestra alianza: ' : 'Lo paga la alianza: ') + LIBRAS[m.fase] + ' libras de la Tesorería (si la saga lleva contabilidad)' })]));
    if (!(tm > 0)) kids.push(h('ul', { class: 'lab-warn' }, h('li', { text: 'Para montar un laboratorio hace falta tener Teoría Mágica.' })));
    else kids.push(tarjetaPuntos({ titulo: 'Montaje del laboratorio', uni: ['estación', 'estaciones'], antes: m.fase - 1, gana: 1, total: 2, meta: 'Para dejarlo sin el Defecto Básico',
      res: m.fase === 1 ? '✓ Ya se puede usar; con otra estación queda completo.' : '✓ Lo termina esta estación.' }), h('p', { class: 'lab-ok', text: m.fase === 1 ? 'Al terminar la estación: un laboratorio que funciona, con el Defecto Básico (−3 Calidad General). Con una segunda estación y 2 libras más, lo pierde.'
      : 'Al terminar la estación: «' + med.n + '» pierde el Defecto Básico' + (med.e && med.e.monPend ? ' (' + (med.e.pj === pjId ? 'lo empieza' : nomPj(med.e.pj) + ' lo empieza') + ' en ' + nombreEst(med.e) + ')' : '') + (med.dueno === pjId ? '.' : med.dueno ? ' y sigue siendo de ' + nomPj(med.dueno) + '.' : ' y sigue libre' + (med.al ? ' en ' + med.alN : ' en la alianza') + '.') }));
    kids.push(h('details', {}, [h('summary', { text: 'El laboratorio Hermético estándar («Alianzas», págs. 143 y 147)' })].concat(LAB_ESTANDAR.slice(1, 3).concat(LAB_PERFEC.slice(0, 1)).map(t => h('p', { class: 'fh', text: t })))));
    box.replaceChildren(...kids);
  }
  function collect() {
    if (d.tipo !== TIPO) return {};
    const D = labData();
    if (!D) return { error: 'Cargando las reglas del laboratorio… vuelve a pulsar en un momento.' };
    if (!(tm > 0)) return { error: (pj.nombre || 'Este magus') + ' no tiene Teoría Mágica: no puede montar un laboratorio.' };
    if (m.fase === 2) {
      const med = elegido(aMedias());
      if (!med) return { error: 'No hay ningún laboratorio a medias que terminar.' };
      return { mon: Object.assign({ fase: 2, lab: med.lab, n: med.n, libras: LIBRAS[2], paga: paga(med.al) }, med.al ? { al: med.al, alN: med.alN } : {}) };
    }
    const n = String(m.n || '').trim();
    if (!n) return { error: 'Ponle un nombre al laboratorio.' };
    if (perf < 0 && faltan(D) > 0) return { error: 'Con Perfeccionamiento ' + perf + ' el laboratorio empieza con Defectos: elige ' + faltan(D) + (faltan(D) === 1 ? ' punto más.' : ' puntos más.') };
    const suyo = labDe(pjId), mismo = prev && prev.fase === 1, al = destino();
    return { mon: Object.assign({ fase: 1, lab: mismo ? prev.lab : 'lab' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), n: n, perf: perf, def: perf < 0 ? m.def.slice() : [], libras: LIBRAS[1], paga: paga(al.al),
      viejo: deNadie(al) ? '' : mismo && !deNadie(prev) ? prev.viejo || '' : suyo ? suyo._id : '' }, al) };
  }
  return { box, draw, collect };
}

/* lo que cambia en los laboratorios al aplicar o deshacer una estación. docs: { id: doc, o null para borrarlo }; de(id): el de ahora */
function pon(mon, pjId, docs, de, als) {
  if (mon.fase === 2) { const L = de(mon.lab); if (L) docs[mon.lab] = conCalc(Object.assign(clon(L), { vd: (L.vd || []).filter(x => x.n !== BASICO) })); return; }
  if (!deNadie(mon)) Object.keys(S.lab || {}).forEach(k => { const L = de(k); if (k !== mon.lab && L && L.dueno === pjId) docs[k] = Object.assign(clon(L), { dueno: '', previo: pjId }); });
  // (one that is still there after undoing the season was already changed: it keeps what it has)
  const L = de(mon.lab);
  docs[mon.lab] = L ? Object.assign(clon(L), { n: mon.n, dueno: deNadie(mon) ? '' : pjId }) : nuevoLab(mon, pjId);
  if (mon.al) filaAl(als, mon.al, mon.lab, mon.n, mon.def);
}
function deshaz(mon, pjId, docs, de, als) {
  const L = de(mon.lab);
  if (mon.fase === 2) { if (L && !tieneBasico(L)) docs[mon.lab] = conCalc(Object.assign(clon(L), { vd: [{ n: BASICO }].concat(L.vd || []) })); return; }
  // (one already finished, improved or furnished is not thrown away with the season: it stays, as it is)
  const intacto = L && tieneBasico(L) && (L.vd || []).length === 1 + (mon.def || []).length && !(L.obj || []).length && numv(L.perf) === numv(mon.perf) && !(deNadie(mon) && L.dueno);
  if (L && !intacto) return;
  if (L) docs[mon.lab] = null;
  if (mon.al) filaAl(als, mon.al, mon.lab, null);
  const V = mon.viejo && de(mon.viejo);
  if (V && !V.dueno && (!L || L.dueno === pjId)) docs[mon.viejo] = Object.assign(clon(V), { dueno: pjId, previo: '' });
}

/* en la escritura de la estación: los laboratorios y el movimiento de Tesorería. antes, nuevo: la estación de antes y la nueva (o null);
   ya: lo que la misma escritura ha cambiado (mejOps). Devuelve [[clave, id, doc o null]] para ponerlo en local */
function montaOps(b, pj, pjId, oldId, antes, id, nuevo, ya, lleva) {
  const docs = {}, als = {}, out = [], om = antes && antes.mon, nm = nuevo && nuevo.mon;
  const prev = {}; (ya || []).forEach(([k, i, x]) => { if (k === 'lab') prev[i] = x; });
  const de = i => (i in docs ? docs[i] : prev[i] || (S.lab || {})[i] || null);
  const oAp = om && !antes.monPend, nAp = nm && !nuevo.monPend;
  const igual = (a, b) => a.fase === b.fase && a.lab === b.lab && (a.al || '') === (b.al || '') && !a.libre === !b.libre && numv(a.perf) === numv(b.perf) && String(a.def || '') === String(b.def || '');
  if (oAp && nAp && igual(om, nm)) { const L = de(nm.lab); if (L && nm.fase === 1 && L.n === om.n && nm.n !== om.n) { docs[nm.lab] = Object.assign(clon(L), { n: nm.n }); if (nm.al) filaAl(als, nm.al, nm.lab, nm.n, nm.def); } }
  else { if (oAp) { deshaz(om, pjId, docs, de, als); if (om.al && nAp && !nm.al) filaAl(als, om.al, om.lab, null); } if (nAp) pon(nm, pjId, docs, de, als); }
  Object.keys(docs).forEach(i => { if (docs[i]) { const x = stamp(docs[i], !(S.lab || {})[i]); b.set('laboratorios/' + i, x); out.push(['lab', i, x]); } else { b.delete('laboratorios/' + i); out.push(['lab', i, null]); } });
  Object.keys(als).forEach(i => { const x = stamp({ rec: als[i] }); b.update('alianzas/' + i, x); out.push(['al', i, Object.assign({}, S.al[i], x)]); });
  // its libras: one movement per entry, changed or removed with it
  const T = Object.assign({}, S.tes), viejo = Object.keys(T).find(k => oldId && T[k].auto === 'montalab-' + oldId);
  if (nm && nm.paga && lleva) {
    const k = viejo || S.db.collection('tesoreria').doc().id;
    const x = stamp(Object.assign({}, viejo ? T[viejo] : {}, { anio: nuevo.anio, est: nuevo.est, concepto: (nm.fase === 1 ? 'Equipamiento de «' : 'Resto del equipamiento de «') + nm.n + '» (' + pj.nombre + ')', libras: -nm.libras, cat: 'Laboratorios', auto: 'montalab-' + id }), !viejo);
    b.set('tesoreria/' + k, x); out.push(['tes', k, x]);
  } else if (viejo) { b.delete('tesoreria/' + viejo); out.push(['tes', viejo, null]); }
  return out;
}

/* las estaciones hasta (a, e) que aún esperan, en orden: { tag, txt, run } (estacion.js) */
function montajesPendientes(a, e) {
  const cuando = k => skey(Number(S.av[k].anio), Number(S.av[k].est));
  return Object.keys(S.av || {}).filter(k => { const x = S.av[k]; return x && x.mon && x.monPend && cuando(k) <= skey(a, e) && S.pj[x.pj]; }).sort((x, y) => cuando(x) - cuando(y)).map(k => ({
    tag: 'Laboratorio', txt: S.pj[S.av[k].pj].nombre + ': ' + monTxt(S.av[k]).replace(/^./, t => t.toLowerCase()), run: async () => {
      const av = S.av[k], docs = {}, als = {};
      if (!av || !av.mon || !av.monPend) return true;
      if (!labData()) return false;
      pon(av.mon, av.pj, docs, i => (i in docs ? docs[i] : (S.lab || {})[i] || null), als);
      const L = Object.keys(docs).map(i => [i, stamp(docs[i], !(S.lab || {})[i])]), d2 = stamp({ monPend: false }, false), A = Object.keys(als).map(i => [i, stamp({ rec: als[i] })]);
      if (!(await dbWrite(() => { const b = S.db.batch(); L.forEach(([i, x]) => b.set('laboratorios/' + i, x)); A.forEach(([i, x]) => b.update('alianzas/' + i, x)); b.update('avance/' + k, d2); return b.commit(); }, null))) return false;
      L.forEach(([i, x]) => localPut('lab', i, x)); A.forEach(([i, x]) => localPut('al', i, Object.assign({}, S.al[i], x))); localPut('av', k, Object.assign({}, S.av[k], d2)); return true;
    } }));
}
const monTxt = e => {
  const m = e && e.mon, en = m && deNadie(m) ? ' en la alianza de ' + m.alN : '';
  return !m ? '' : m.fase === 1 ? 'Monta «' + m.n + '»' + en + ': primera estación de dos (queda ' + (en ? 'libre allí, ' : '') + 'con el Defecto Básico)' : 'Termina de montar «' + m.n + '»' + en + ': segunda estación (pierde el Defecto Básico)';
};

export { montaBox, montajesPendientes, montaOps, monTxt, TIPO as MONTA_TIPO };
