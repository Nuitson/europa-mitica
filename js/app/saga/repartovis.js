/* «Repartir la vis» (página del vis, pestaña Movimientos): el máster reparte la vis de la alianza entre los magos con una de las modalidades
   de «Alianzas» (el libro básico no da ninguna norma de reparto) o a medias, mitad para la alianza y mitad para los magos.
   - Cuántos peones tocan a cada uno lo dice la modalidad; de qué Artes, los proyectos: primero elige la alianza (las Artes de sus servicios, los de
     las estaciones al servicio de la alianza, y las de sus hechizos permanentes) y luego los magos, peón a peón y por turnos, según sus objetivos sin
     cumplir y su trabajo de laboratorio. Sin proyectos, el Arte que más haya. Todo se puede cambiar a mano antes de guardar.
   - Se guarda de una vez: un movimiento en vis/{id}, con reparto: { modo, a: { pjId: { Arte: peones } } } (en negativo, lo que el mago entrega), y
     la reserva de cada mago (pj.vis). «Deshacer el reparto» quita el movimiento y devuelve los peones. */
import { ABBR, ARTS, artOf, artVar, h } from '../base.js';
import { S, tkey } from './state.js';
import { confirmButton, dbWrite, falta, field, inp, localDel, localPut, openModal, pjsSorted, stamp, toast } from './core.js';
import { estacionTarjetas, tarjetasSel } from './tarjetasel.js';
import { curSeason, numv, reservaVis, sname } from './rules.js';
import { permanentes, magnitudDe, visPermanentes } from './aegis.js';
import { disenoDe, objetivosDe } from './objetivos.js';
import { pagosDe } from './gobierno.js';
import { fichaPropia } from './alianza.js';

/* [clave, nombre, qué hace, de dónde sale]; el dibujo de cada una, en IC_MODO */
const MODOS = [
  ['mitad', 'A medias: mitad alianza, mitad magos', 'La alianza se queda el 50 % y el resto se reparte a partes iguales.', ''],
  ['derecho', 'Derecho a vis: se reparte lo que sobra', 'La alianza aparta lo que necesita y el excedente se reparte a partes iguales.', '«Alianzas», págs. 22 y 46'],
  ['servicios', 'El palo y la zanahoria: por servicios', 'La mitad de la reserva se divide entre todos los magos; cobra su parte quien ha hecho un Servicio Estándar en las últimas ocho estaciones, y otra más con uno Adicional.', '«Alianzas», pág. 48'],
  ['estipendio', 'Estipendio de vis: tanto por estación', 'Cada estación de trabajo para la alianza en el último año se paga con dos peones, del Arte que más haya en la reserva.', '«Alianzas», págs. 22 y 171'],
  ['peticion', 'Todo es de la alianza: a petición', 'Nadie recibe nada por derecho: el concilio concede a cada mago lo que pide.', '«Alianzas», pág. 46'],
  ['impuesto', 'La vis es de cada mago: impuesto anual', 'Los magos entregan a la alianza los peones que cuestan el Aegis y los demás hechizos permanentes.', '«Alianzas», pág. 46']
];
const IC_MODO = { mitad: 'balanza', derecho: 'copa', servicios: 'baston', estipendio: 'monedas', peticion: 'charla', impuesto: 'corona' };
const modoDe = k => MODOS.find(m => m[0] === k) || MODOS[0];
const peones = n => n + (n === 1 ? ' peón' : ' peones');
const suma = v => Object.values(v || {}).reduce((t, n) => t + n, 0);
const mas = (o, a, n) => { const k = artOf(a); if (k && n > 0) o[k] = (o[k] || 0) + n; return o; };
const enteros = v => { const o = {}; ARTS.forEach(a => { const n = Math.floor(numv(v && v[a]) || 0); if (n > 0) o[a] = n; }); return o; };

/* ---------- las cuentas (sin saga: las prueban herramientas/pruebas/reglas.js) */
/* el siguiente peón de quien pide con los pesos w y ya tiene v: el Arte de sus proyectos que peor lleva cubierta; si no queda ninguna, la que más
   haya, dejando para el final las que piden los demás (otros) */
function elige(queda, w, v, otros) {
  let mejor = null, m = 0;
  ARTS.forEach(a => { if (!(queda[a] > 0) || !(w[a] > 0)) return; const p = w[a] / ((v[a] || 0) + 1); if (p > m) { m = p; mejor = a; } });
  if (mejor) return mejor;
  const libre = ARTS.filter(a => queda[a] > 0), sin = libre.filter(a => !otros.has(a));
  return (sin.length ? sin : libre).sort((a, b) => queda[b] - queda[a])[0] || null;
}
/* total: { Arte: peones }; alianza: { n, w }; magos: [{ id, n, w }] → { alianza: { Arte: n }, magos: { id: { Arte: n } } }. Lo que no toca a nadie es de la alianza */
function reparte(total, alianza, magos) {
  const queda = enteros(total), al = {}, out = {};
  const da = (v, w, otros) => { const a = elige(queda, w, v, otros); if (!a) return false; queda[a]--; v[a] = (v[a] || 0) + 1; return true; };
  const pide = (L, yo) => new Set(L.filter(m => m !== yo).flatMap(m => Object.keys(m.w)));
  const todos = pide(magos, null);
  for (let i = 0; i < alianza.n && da(al, alianza.w, todos); i++);
  magos.forEach(m => { out[m.id] = {}; });
  const falta1 = magos.map(m => m.n), otros = magos.map(m => pide(magos, m));
  for (let r = 0, sigue = true; sigue; r++) {
    sigue = false;
    // (cada ronda empieza por un mago distinto)
    for (let j = 0; j < magos.length; j++) { const i = (r + j) % magos.length; if (falta1[i] > 0 && da(out[magos[i].id], magos[i].w, otros[i])) { falta1[i]--; sigue = true; } }
  }
  Object.entries(queda).forEach(([a, n]) => { if (n) al[a] = (al[a] || 0) + n; });
  return { alianza: al, magos: out };
}
/* cuántos peones aparta la alianza y cuántos tocan a cada mago. x: { total, guarda (derecho), pagos: { id: n } (servicios), est: { id: n } (estipendio) } */
function cuotas(modo, x, ids) {
  const N = ids.length, iguales = n => (N ? Math.floor(n / N) : 0), en = f => Object.fromEntries(ids.map(id => [id, f(id)]));
  if (modo === 'mitad') return { alianza: Math.ceil(x.total / 2), magos: en(() => iguales(Math.floor(x.total / 2))) };
  if (modo === 'derecho') { const g = Math.min(x.total, Math.max(0, x.guarda)); return { alianza: g, magos: en(() => iguales(x.total - g)) }; }
  if (modo === 'servicios') return { alianza: 0, magos: en(id => iguales(x.total / 2) * ((x.pagos || {})[id] || 0)) };
  if (modo === 'estipendio') return { alianza: 0, magos: en(id => 2 * ((x.est || {})[id] || 0)) };
  return { alianza: 0, magos: en(() => 0) };
}

/* ---------- los proyectos, en pesos por Arte */
const ord = (a, e) => numv(a) * 4 + numv(e);
const estaciones = () => Object.values(S.av || {}).filter(x => x && x.pj && x.anio);
/* las Artes de un trabajo de estación: el hechizo, el objeto y la vis que gasta */
function artesDe(x, w) {
  const L = x.lab || {}, z = L.hechizo || L, o = x.obj || {};
  [z.tec, z.forma, o.tec, o.forma].forEach(a => mas(w, a, 1));
  [o.gasto, x.reg && x.reg.gasto].forEach(g => Object.entries(g || {}).forEach(([a, n]) => mas(w, a, numv(n))));
  if (x.ca && x.ca.vis) mas(w, 'Vim', 1);
  return w;
}
function pesosAlianza(f, a, e) {
  const w = {};
  permanentes(f).forEach(s => { mas(w, s.tec, magnitudDe(s.nivel)); mas(w, s.forma, magnitudDe(s.nivel)); });
  estaciones().filter(x => x.serv && !x.serv.al && ord(x.anio, x.est) > ord(a, e) - 4).forEach(x => artesDe(x, w));
  return w;
}
function pesosMago(id, a, e) {
  const w = {};
  objetivosDe(S.pj[id]).filter(o => !o.hecho).forEach(o => {
    if (o.tipo === 'arte' || o.tipo === 'vis') mas(w, o.arte, 1);
    else if (o.tipo === 'hechizo') { const d = disenoDe(o); if (d) { mas(w, d.tec, 1); mas(w, d.forma, 1); } }
    else if (o.objeto && o.objeto.tipo !== 'cargas') { const x = o.objeto.efecto || {}; mas(w, x.tec, 1); mas(w, x.forma, 1); mas(w, 'Vim', 1); }   // (Vim, para abrirlo; uno con cargas no gasta vis)
  });
  estaciones().filter(x => x.pj === id && !x.serv && ord(x.anio, x.est) >= ord(a, e)).forEach(x => artesDe(x, w));
  return w;
}
/* las estaciones que el mago ha trabajado para la alianza en las n últimas */
const servidas = (id, a, e, n) => estaciones().filter(x => x.pj === id && x.serv && !x.serv.al && ord(x.anio, x.est) <= ord(a, e) && ord(x.anio, x.est) > ord(a, e) - n).length;
// el invierno cuyo pago toca (el del solsticio que acaba de pasar)
const invierno = d => (d.est === 4 ? d.anio : d.anio - 1);
/* los magos de la alianza de la saga: ni aprendices, ni los que viven en otra */
function magosDe() {
  const fuera = new Set(Object.values(S.al || {}).flatMap(x => (((x && x.ficha) || {}).hab || {}).personas || []).map(p => p && p.pj).filter(Boolean));
  return pjsSorted(false).filter(p => /^Mag(us|a)$/.test(p.tipo || '')).map(p => ({ id: p._id, n: p.nombre || p._id, si: !fuera.has(p._id) && !p.pnj }));
}
/* lo recogido en el año a, sin pasar de lo que queda en la reserva */
function cosecha(a, R) {
  const o = {};
  Object.values(S.vis || {}).filter(v => numv(v.anio) === a && (/^visf-/.test(v.auto || '') || tkey(v.tipo) === 'recoleccion')).forEach(v => ARTS.forEach(k => { const n = numv(v.v && v.v[k]); if (n > 0) o[k] = (o[k] || 0) + n; }));
  return enteros(Object.fromEntries(ARTS.map(k => [k, Math.min(o[k] || 0, R[k] || 0)])));
}

/* ---------- la ventana */
const fichas = v => h('span', { class: 'vv' }, ARTS.filter(a => v[a]).map(a => h('span', { class: 'art', style: '--a:' + artVar(a), title: a }, [h('b', { text: String(v[a]) }), ' ' + ABBR[a]])));
const proyectosTxt = w => { const L = ARTS.filter(a => w[a]).sort((a, b) => w[b] - w[a]); return L.length ? 'Proyectos: ' + L.join(', ') : 'Sin proyectos con Artes: del Arte que más haya'; };
const ultimoModo = () => { const L = Object.values(S.vis || {}).filter(v => v.reparto).sort((x, y) => ord(y.anio, y.est) - ord(x.anio, x.est)); return L.length ? modoDe(L[0].reparto.modo)[0] : 'mitad'; };

// (anio, est: los de la ventana desde la que se abre; si no, la estación en curso)
function openRepartoVis(anio, est0) {
  if (S.owner !== true) { toast('El reparto lo hace el máster: cambia la reserva de todos los magos.'); return; }
  const [a, e] = curSeason(), f = fichaPropia().f, M = magosDe(), d = { anio: Number(anio) || a, est: Number(est0) || e, modo: ultimoModo(), que: 'reserva', guarda: visPermanentes(f) };
  if (!M.length) { toast('No hay ningún mago en la saga.'); return; }
  let v = {}, cuenta = {}, total = {};   // v: { id: { Arte: n } }; cuenta: los pagos o las estaciones de cada mago, cambiados a mano
  const dentro = () => M.filter(m => m.si), imp = () => d.modo === 'impuesto';
  const opciones = h('div'), lista = h('div'), quien = h('div', { class: 'actions' }), nota = h('p', { class: 'note', 'aria-live': 'polite' });
  const cuentaDe = id => {
    if (cuenta[id] != null) return cuenta[id];
    if (d.modo === 'estipendio') return servidas(id, d.anio, d.est, 4);
    const p = pagosDe(f, id, invierno(d));
    return p != null ? p : servidas(id, d.anio, d.est, 8) ? 1 : 0;
  };
  const calcula = () => {
    const R = enteros(reservaVis().arte), L = dentro();
    total = d.que === 'cosecha' && !imp() ? cosecha(d.anio, R) : R;
    v = {};
    if (imp()) {   // cada mago entrega de lo suyo, de las Artes que necesita la alianza
      const w = pesosAlianza(f, d.anio, d.est), n = L.length ? Math.ceil(d.guarda / L.length) : 0;
      L.forEach(m => { v[m.id] = reparte(enteros(S.pj[m.id].vis), { n: 0, w: {} }, [{ id: 'x', n: n, w: w }]).magos.x; });
      return;
    }
    const c = Object.fromEntries(L.map(m => [m.id, cuentaDe(m.id)])), T = suma(total);
    const q = cuotas(d.modo, { total: T, guarda: d.guarda, pagos: c, est: c }, L.map(m => m.id));
    // (el estipendio se paga del Arte que más haya: no mira los proyectos)
    v = reparte(total, { n: q.alianza, w: pesosAlianza(f, d.anio, d.est) }, L.map(m => ({ id: m.id, n: q.magos[m.id], w: d.modo === 'estipendio' ? {} : pesosMago(m.id, d.anio, d.est) }))).magos;
  };
  // [id del mago o '', Arte] de lo que no alcanza, o null
  const sobra = () => {
    if (imp()) { for (const m of dentro()) { const s = enteros(S.pj[m.id].vis), k = ARTS.find(x => (v[m.id][x] || 0) > (s[x] || 0)); if (k) return m.n + ' no tiene tantos peones de ' + k + '.'; } return ''; }
    const k = ARTS.find(x => dentro().reduce((t, m) => t + (v[m.id][x] || 0), 0) > (total[x] || 0));
    return k ? 'No hay tantos peones de ' + k + ' que repartir: quedan ' + (total[k] || 0) + '.' : '';
  };
  const cola = h('div', { class: 'rep-total' });
  const pinta1 = () => {
    const t = dentro().reduce((s, m) => s + suma(v[m.id]), 0), err = sobra();
    const resto = {}; ARTS.forEach(k => { const n = (total[k] || 0) - dentro().reduce((s, m) => s + (v[m.id][k] || 0), 0); if (n > 0) resto[k] = n; });
    cola.replaceChildren(...(imp() ? ['La alianza recibe ' + peones(t)] : ['Se reparten ' + t + ' de ' + peones(suma(total)) + ' · La alianza se queda ' + suma(resto) + ' ', fichas(resto)]));
    const ya = Object.values(S.vis || {}).some(x => x.reparto && numv(x.anio) === d.anio && numv(x.est) === d.est);
    nota.textContent = err || (ya ? 'Ya hay un reparto apuntado en ' + sname(d.anio, d.est) + '.' : '');
    nota.hidden = !nota.textContent;
  };
  const pintaLista = () => {
    const abiertos = new Set([...lista.querySelectorAll('details[open]')].map(x => x.dataset.pj));
    lista.replaceChildren(...dentro().map(m => {
      const x = v[m.id], cab = h('summary'), w = imp() ? null : pesosMago(m.id, d.anio, d.est);
      const pc = () => cab.replaceChildren(m.n + ' · ' + suma(x) + ' ', fichas(x));
      pc();
      const cu = d.modo === 'servicios' || d.modo === 'estipendio' ? field(d.modo === 'servicios' ? 'Pagos que cobra' : 'Estaciones trabajadas para la alianza',
        inp(String(cuentaDe(m.id)), n => { cuenta[m.id] = Math.max(0, Math.round(numv(n)) || 0); }, { type: 'number', min: '0', max: d.modo === 'servicios' ? '2' : '4', inputmode: 'numeric', onchange: () => rehaz() })) : null;
      return h('details', { class: 'hj-g rv-m', 'data-pj': m.id, open: abiertos.has(m.id) ? true : null }, [cab, w && d.modo !== 'estipendio' ? h('p', { class: 'fh', text: proyectosTxt(w) }) : null, cu,
        h('div', { class: 'art-inputs', style: 'margin-bottom:12px' }, ARTS.map(k => h('label', { class: 'ai', style: '--a:' + artVar(k) }, [h('span', { text: k }),
          inp(x[k] ? String(x[k]) : '', n => { const y = Math.max(0, Math.round(numv(n)) || 0); if (y) x[k] = y; else delete x[k]; pc(); pinta1(); }, { type: 'number', min: '0', step: '1', inputmode: 'numeric', placeholder: '0', 'aria-label': 'Peones de ' + k + ' para ' + m.n })])))]);
    }));
    pinta1();
  };
  const rehaz = () => { calcula(); pintaLista(); };
  const pintaOpciones = () => {
    const [, , que, libro] = modoDe(d.modo), w = pesosAlianza(f, d.anio, d.est);
    opciones.replaceChildren(...[h('p', { class: 'fh', text: que + (libro ? ' (' + libro + ')' : '') }),
      imp() ? null : tarjetasSel('Qué vis se reparte', [{ v: 'reserva', n: 'Toda la reserva', ic: 'jarra' }, { v: 'cosecha', n: 'Solo la recogida este año', ic: 'hoja' }], d.que, x => { d.que = x; rehaz(); }),
      d.modo === 'derecho' || imp() ? field(imp() ? 'Peones que necesita la alianza' : 'Peones que aparta la alianza', inp(String(d.guarda), x => { d.guarda = Math.max(0, Math.round(numv(x)) || 0); rehaz(); }, { type: 'number', min: '0', inputmode: 'numeric' }), 'De entrada, los de sus hechizos permanentes en un año.') : null,
      d.modo === 'mitad' || d.modo === 'derecho' || imp() ? h('p', { class: 'fh', text: 'La alianza. ' + proyectosTxt(w) + '.' }) : null].filter(Boolean));
  };
  const todo = () => { pintaOpciones(); rehaz(); };
  quien.replaceChildren(...M.map(m => h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: m.si ? true : null, onchange: ev => { m.si = ev.target.checked; rehaz(); } }), h('span', { text: m.n })])));
  const est = estacionTarjetas(d);
  est.addEventListener('change', () => { cuenta = {}; todo(); });
  const ok = h('button', { type: 'button', class: 'btn' }, 'Repartir');
  const close = openModal('Repartir la vis', [tarjetasSel('Modalidad', MODOS.map(m => { const [n, da] = m[1].split(': '); return { v: m[0], n: n, da: da.replace(/^./, c => c.toUpperCase()), ic: IC_MODO[m[0]] }; }), d.modo, x => { d.modo = x; cuenta = {}; todo(); }), opciones, est,
    h('details', { class: 'hj-g' }, [h('summary', { text: 'Magos que entran' }), quien]), lista, cola, nota],
  [ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  todo();
  ok.addEventListener('click', async () => {
    const L = dentro().filter(m => suma(v[m.id])), err = sobra(), palo = 'palo-' + invierno(d);
    if (err) { falta(lista, err); return; }
    if (!L.length) { falta(lista, 'No hay ningún peón que repartir.'); return; }
    if (d.modo === 'servicios' && Object.values(S.vis || {}).some(x => x.auto === palo)) { falta(lista, 'El pago de vis de ese invierno ya está apuntado en Movimientos.'); return; }
    const s = imp() ? 1 : -1, neto = {}, aQ = {};
    L.forEach(m => { aQ[m.id] = {}; ARTS.forEach(k => { const n = v[m.id][k]; if (n) { aQ[m.id][k] = -s * n; neto[k] = (neto[k] || 0) + s * n; } }); });
    const doc = stamp({ anio: d.anio, est: d.est, tipo: imp() ? 'Impuesto de vis' : 'Reparto de vis', v: neto, reparto: { modo: d.modo, a: aQ },
      nota: modoDe(d.modo)[1] + ' · ' + L.map(m => m.n + ' ' + suma(v[m.id])).join(', ') }, true);
    if (d.modo === 'servicios') doc.auto = palo;   // (al pasar al invierno, la web ya no propone el mismo pago)
    ok.disabled = true;
    const hecho = await aplica(S.db.collection('vis').doc().id, doc, aQ, 1, imp() ? 'Impuesto de vis cobrado' : 'Vis repartida');
    ok.disabled = false;
    if (hecho) close();
  });
}
/* el movimiento y las reservas de los magos, a la vez. signo 1: se hace; -1: se deshace (doc null: se borra) */
async function aplica(id, doc, a, signo, msg) {
  const pjs = Object.keys(a).filter(k => S.pj[k]).map(k => { const o = enteros(S.pj[k].vis); ARTS.forEach(x => { const n = (o[x] || 0) + signo * numv(a[k][x]); if (n > 0) o[x] = n; else delete o[x]; }); return [k, stamp({ vis: o }, false)]; });
  if (!(await dbWrite(() => { const b = S.db.batch(); if (doc) b.set('vis/' + id, doc); else b.delete('vis/' + id); pjs.forEach(([k, x]) => b.update('personajes/' + k, x)); return b.commit(); }, msg))) return false;
  pjs.forEach(([k, x]) => localPut('pj', k, Object.assign({}, S.pj[k], x)));
  if (doc) localPut('vis', id, doc); else localDel('vis', id);
  return true;
}
/* un reparto ya hecho: lo que recibió cada mago, y deshacerlo (el máster) */
function openReparto(id) {
  const x = S.vis[id], r = x.reparto, a = r.a || {}, n = k => (S.pj[k] || {}).nombre || 'Un mago que ya no está';
  const abs = v => Object.fromEntries(Object.entries(v).map(([k, y]) => [k, Math.abs(y)]));
  const deshacer = S.owner === true ? confirmButton('Deshacer el reparto', 'Pulsa otra vez para deshacer', async () => {
    const R = reservaVis().arte;
    // (si alguien ya ha gastado lo que recibió, no se puede devolver)
    const corto = Object.keys(a).find(k => S.pj[k] && ARTS.some(y => numv(a[k][y]) > numv((S.pj[k].vis || {})[y])));
    if (corto) { toast(n(corto) + ' ya ha gastado parte de esa vis: no se puede deshacer el reparto.'); return; }
    if (ARTS.some(y => numv(x.v[y]) > numv(R[y]))) { toast('La alianza ya ha gastado parte de esa vis: no se puede deshacer.'); return; }
    if (await aplica(id, null, a, -1, 'Reparto deshecho')) close();
  }) : null;
  const close = openModal(x.tipo + ' · ' + sname(x.anio, x.est), [h('p', { class: 'fh', text: modoDe(r.modo)[1] })].concat(Object.keys(a).map(k => h('p', null, [h('b', { text: n(k) }), (r.modo === 'impuesto' ? ' entrega ' : ' recibe ') + peones(suma(abs(a[k]))) + ' ', fichas(abs(a[k]))]))),
    [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar'), deshacer].filter(Boolean));
}

export { cuotas, MODOS, openReparto, openRepartoVis, reparte };
