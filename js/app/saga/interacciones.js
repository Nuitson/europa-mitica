/* «Interacciones» de las demás alianzas (covenant.js → la ficha de alianza.js, como pestaña extra), en subpestañas (se recuerda la elegida en cada alianza):
   «Visión», «Visitas y comercio» y «Espiar». El jugador que no tiene nada revelado de la alianza solo ve «Espiar»; en las alianzas de los
   libros de Tribunal, el jugador también.
   - «Espiar»: «La red de espías» (espias.js).
   - «Visión» (del máster): un botón por cada parte de la alianza (visitas.js, VISION) para revelarla a los jugadores o volver a ocultarla; se
     guarda al momento en alianzas/{id}.ver = { clave: true }. Lo filtra el servidor; los Puntos de Construcción no los ven nunca.
   - «Visitas y comercio»: la tabla de los personajes de los jugadores (magi y compañeros, sin PNJ) con lo que el máster marca de cada uno en esa alianza:
     si está de visita y si tiene acceso a su Aegis, su biblioteca y su laboratorio. Se guarda en alianzas/{id}.inter =
     { idDelPersonaje: { visita, aegis, bib, lab } } (solo lo marcado). Los jugadores la ven sin poder cambiarla.
   Reglas: un personaje no puede estar de visita en dos alianzas a la vez; Aegis, biblioteca y laboratorio piden la visita (solo el
   máster puede darlos sin ella); al quitar la visita se quita también lo marcado. Cada columna lleva su botón para marcar o quitar a
   todos los que pueden. Lo que hace cada casilla está en visitas.js (Aegis: marcado, no le afecta; sin marcar y de visita, sí).
   - «Comerciante» (del máster): un desplegable para comerciar con ella. Cada trato se apunta en las dos alianzas: en la de la saga, en su
     biblioteca, armería, vis y tesorería de la web; en la otra, en sus recursos (rec.libros, rec.textos, rec.objetos), su reserva de
     vis (ficha.visres) y su tesorería (ficha.tes.hist). La lista de tratos va en alianzas/{id}.comercio. */
import { ARTS, h, norm } from '../base.js';
import { S, SEASONS } from './state.js';
import { dbWrite, falta, field, inp, localDel, localPut, openModal, sagaChanged, seasonPicker, sel, stamp, toast } from './core.js';
import { canWrite, curSeason, esMagico, numv } from './rules.js';
import { contabilidad } from './seasons.js';
import { libroDoc, libroLabel, precioLibro } from './libros.js';
import { retratoDe } from './imagenes.js';
import { verDe, VISION } from './visitas.js';
import { ICONOS } from './iconos.js';
import { viewEspiar } from './espias.js';

const COLS = [['visita', '¿Está de visita?'], ['aegis', 'Aegis'], ['bib', 'Biblioteca'], ['lab', 'Laboratorio']];
const esMaster = () => S.owner === true && canWrite();
const esMago = p => /^(Magus|Maga)$/.test(p.tipo || '');
let clave = 0;
const nuevaClave = () => 'k' + Date.now().toString(36) + (clave++).toString(36);
const libras = n => (Math.round(n * 100) / 100) + (n === 1 ? ' libra' : ' libras');
const peones = (n, a) => n + (n === 1 ? ' peón' : ' peones') + ' de ' + a;

/* the player characters who can visit: magi and companions, active, not NPCs; magi first */
function jugadores() {
  return Object.keys(S.pj || {}).map(id => [id, S.pj[id]]).filter(([, p]) => p && p.nombre && !p.pnj && p.activo !== false && (esMago(p) || /^Compañer[oa]$/.test(p.tipo || '')))
    .sort((a, b) => (esMago(b[1]) - esMago(a[1])) || String(a[1].nombre).localeCompare(String(b[1].nombre), 'es'));
}

/* where else a character is visiting: the name of the other covenant, or '' */
function visitaEn(c, pid) {
  const o = Object.keys(S.al || {}).find(id => id !== c.id && S.al[id] && ((S.al[id].inter || {})[pid] || {}).visita);
  return o ? (S.al[o].n || 'otra alianza') : '';
}

/* changes: [[pid, key, on]]; all saved in one write. Without the visit there is no access (it goes with it) */
async function aplica(c, cambios) {
  const d = S.al[c.id];
  if (!d) { toast('Esta alianza ya no está en la saga.'); return; }
  const inter = Object.assign({}, d.inter || {}), nombres = [];
  for (const [pid, k, v] of cambios) {
    if (k === 'visita' && v) { const otra = visitaEn(c, pid); if (otra) { toast(((S.pj[pid] || {}).nombre || 'El personaje') + ' ya está de visita en ' + otra + ': no puede estarlo en dos alianzas.'); continue; } }
    const r = Object.assign({}, inter[pid] || {});
    if (v) r[k] = true; else delete r[k];
    if (k === 'visita' && !v) COLS.slice(1).forEach(([x]) => { delete r[x]; });
    if (Object.keys(r).length) inter[pid] = r; else delete inter[pid];
    nombres.push([pid, k, v]);
  }
  if (!nombres.length) { sagaChanged(); return; }
  let msg;
  if (nombres.length === 1) {
    const [pid, k, v] = nombres[0], quien = (S.pj[pid] || {}).nombre || 'El personaje', que = COLS.find(x => x[0] === k)[1];
    msg = k === 'visita' ? quien + (v ? ' está de visita en ' : ' ya no está de visita en ') + c.n : quien + (v ? ' tiene' : ' ya no tiene') + ' acceso a: ' + que.toLowerCase() + ' de ' + c.n;
  } else {
    const [, k, v] = nombres[0], que = COLS.find(x => x[0] === k)[1];
    msg = k === 'visita' ? nombres.length + (v ? ' personajes de visita en ' : ' personajes ya no están de visita en ') + c.n : (v ? 'Acceso a ' + que.toLowerCase() + ' de ' + c.n + ' para ' : 'Sin acceso a ' + que.toLowerCase() + ' de ' + c.n + ' para ') + nombres.length + ' personajes';
  }
  if (await dbWrite(() => S.db.doc('alianzas/' + c.id).update(stamp({ inter: inter })), msg)) localPut('al', c.id, Object.assign({}, d, { inter: inter }));
  else sagaChanged();
}

/* ---------- «Visión»: what the players see of this covenant */
function visionSec(c, d) {
  const ver = verDe(d.ver), todo = VISION.every(([k]) => ver[k]);
  const guardaVer = async (v, msg) => {
    const x = S.al[c.id];
    if (!x) { toast('Esta alianza ya no está en la saga.'); return; }
    if (await dbWrite(() => S.db.doc('alianzas/' + c.id).update(stamp({ ver: v })), msg)) localPut('al', c.id, Object.assign({}, x, { ver: v }));
    else sagaChanged();
  };
  const pon = (k, t) => {
    const v = verDe((S.al[c.id] || {}).ver);
    if (v[k]) delete v[k]; else v[k] = true;
    guardaVer(v, 'Los jugadores ' + (v[k] ? 'ven ahora: ' : 'ya no ven: ') + t + ' de ' + c.n);
  };
  const boton = ([k, t, ic]) => h('button', { type: 'button', class: 'vis-b', 'aria-pressed': String(!!ver[k]), disabled: canWrite() ? null : true, onclick: () => pon(k, t) },
    [h('span', { class: 'vis-ic', 'aria-hidden': 'true', html: ICONOS[ic] || '' }), h('span', null, [h('b', { text: t }), h('small', { text: ver[k] ? 'Visible' : 'Oculto' })])]);
  const sec = h('section', { class: 'sh-sec vis-al', 'aria-label': 'Visión' }, [h('h3', { class: 'sh-h', text: 'Qué ven los jugadores' }),
    h('div', { class: 'vis-g' }, VISION.map(boton)),
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', disabled: canWrite() ? null : true, text: todo ? 'Ocultar todo' : 'Mostrar todo',
      onclick: () => guardaVer(todo ? {} : Object.fromEntries(VISION.map(x => [x[0], true])), 'Los jugadores ' + (todo ? 'ya no ven nada más de ' : 'ven ahora todo de ') + c.n) })),
    h('p', { class: 'fh', text: 'Los Puntos de Construcción no los ven nunca.' })]);
  return sec;
}

/* ---------- «Comerciante»: what is paid, in pounds or in vis */
function pagoBox(d, pista) {
  const box = h('div');
  const pinta = () => {
    box.replaceChildren(h('div', { class: 'fld-row tri' }, [field('Se paga con', sel([['libras', 'Libras de plata'], ['vis', 'Vis']], d.paga, v => { d.paga = v; pinta(); })),
      d.paga === 'vis' ? field('Arte', sel(ARTS.map(a => [a, a]), d.arte, v => { d.arte = v; })) : null,
      d.paga === 'vis' ? field('Peones', d._in = inp(d.peones, v => { d.peones = v; }, { type: 'number', min: '1', step: '1', inputmode: 'numeric' }), null, 'req')
        : field('Libras', d._in = inp(d.libras, v => { d.libras = v; }, { type: 'number', min: '0', step: '0.01', inputmode: 'decimal' }), null, 'req')]),
    pista ? h('p', { class: 'fh', text: pista }) : null);
  };
  pinta();
  return box;
}
const cuanto = d => (d.paga === 'vis' ? Math.round(numv(d.peones)) : Math.round(numv(d.libras) * 100) / 100);
const precioTxt = d => (d.paga === 'vis' ? peones(cuanto(d), d.arte) : libras(cuanto(d)));

/* the payment on the saga's side (a movement of the treasury or of the vis) and on the other covenant's (its sheet); compra: the saga buys */
function pagoSaga(d, txt, compra, catGasto) {
  const n = cuanto(d), signo = compra ? -1 : 1;
  if (d.paga === 'vis') return ['vis', stamp({ anio: Number(d.anio), est: Number(d.est), tipo: 'Comercio', nota: txt + ', por ' + precioTxt(d), v: { [d.arte]: signo * n } }, true)];
  const t = stamp({ anio: Number(d.anio), est: Number(d.est), concepto: txt, libras: signo * n }, true);
  if (contabilidad() === 'compleja') t.cat = compra ? catGasto : 'Ingresos';
  return ['tesoreria', t];
}
function pagoAjeno(f, d, txt, compra) {   // compra: the saga buys, so the other covenant is paid
  const n = cuanto(d), signo = compra ? 1 : -1;
  if (d.paga === 'vis') f.visres[d.arte] = Math.max(0, numv(f.visres[d.arte]) + signo * n);
  else f.tes.hist.push({ n: txt, libras: String(signo * n), a: String(d.anio) });
}
// before the other covenant pays in vis: it must have it
function faltaVis(f, d, c) {
  if (d.paga !== 'vis') return '';
  const hay = numv(f.visres[d.arte]);
  return hay < cuanto(d) ? c.n + ' solo tiene ' + peones(hay, d.arte) + ' en su reserva (hoja Vis).' : '';
}
const cuando = d => SEASONS[d.est - 1].toLowerCase() + ' de ' + d.anio;
const nuevoTrato = d => { const [ca, ce] = curSeason(); return Object.assign({ anio: ca, est: ce, paga: 'libras', arte: ARTS[0], peones: '', libras: '' }, d || {}); };
function comercioCon(c, d, txt) { return ((S.al[c.id] || {}).comercio || []).concat([{ anio: Number(d.anio), est: Number(d.est), t: txt }]); }
const recDe = c => { const r = (S.al[c.id] || {}).rec; return Object.assign({ pc: [], libros: [], textos: [], objetos: [] }, r || {}); };

/* buy from it or sell to it a book or a laboratory text */
function openLibro(c, f, guarda, propia, compra) {
  const rec = recDe(c);
  const suyos = (rec.libros || []).map(l => ['l:' + l.k, libroLabel(l) + ': «' + l.n + '»' + (l.tema ? ' (' + l.tema + ')' : '')])
    .concat((rec.textos || []).map(t => ['t:' + t.k, 'Texto de laboratorio: ' + t.n + ' (' + t.nivel + ')']));
  const nuestros = Object.keys(S.li || {}).filter(id => S.li[id]).map(id => ['l:' + id, libroLabel(S.li[id]) + ': «' + S.li[id].n + '»' + (S.li[id].tema ? ' (' + S.li[id].tema + ')' : '') + (S.li[id].prop ? ' · de ' + S.li[id].prop : '')])
    .concat(Object.keys(S.tx || {}).filter(id => S.tx[id] && !/^inv:/.test(id)).map(id => ['t:' + id, 'Texto de laboratorio: ' + S.tx[id].n + ' (' + S.tx[id].nivel + ')' + (S.tx[id].prop ? ' · de ' + S.tx[id].prop : '')]));
  const L = (compra ? suyos : nuestros).sort((a, b) => a[1].localeCompare(b[1], 'es'));
  if (!L.length) { toast(compra ? c.n + ' no tiene libros ni textos en su biblioteca: se generan en su pestaña «Biblioteca».' : 'La biblioteca de ' + propia + ' está vacía.'); return; }
  const d = nuevoTrato({ que: L[0][0] });
  const pista = h('p', { class: 'fh' });
  const item = () => { const [t, k] = [d.que.slice(0, 1), d.que.slice(2)]; return t === 'l' ? (compra ? rec.libros.find(x => x.k === k) : S.li[k]) : (compra ? rec.textos.find(x => x.k === k) : S.tx[k]); };
  const sugiere = () => {
    const x = item(), libro = d.que[0] === 'l';
    if (!x || !libro) { pista.textContent = 'Un texto de laboratorio: el precio es el que se acuerde.'; return; }
    const p = precioLibro(Object.assign({}, x, { cat: x.mundano ? 'mundano' : '' }));
    pista.textContent = 'Precio orientativo («Alianzas», págs. 127–128): ' + p.txt;
    if (p.libras != null) { d.paga = 'libras'; d.libras = String(p.libras); } else if (p.peones) { d.paga = 'vis'; d.peones = String(p.peones); if (artOfTema(x.tema)) d.arte = artOfTema(x.tema); }
  };
  const caja = h('div');
  const pinta = () => { sugiere(); caja.replaceChildren(pagoBox(d), pista); };
  const body = [h('p', { class: 'fh', text: compra ? 'El libro o el texto pasa de la biblioteca de ' + c.n + ' a la vuestra, y ' + c.n + ' cobra lo que se pague.' : 'El libro o el texto sale de vuestra biblioteca (se borra de ella) y pasa a la de ' + c.n + ', que lo paga.' }),
    field(compra ? 'Qué se le compra' : 'Qué se le vende', sel(L, d.que, v => { d.que = v; pinta(); }), null, 'req'), caja, seasonPicker(d)];
  pinta();
  const go = h('button', { type: 'button', class: 'btn' }, compra ? 'Comprarlo' : 'Venderlo');
  const close = openModal((compra ? 'Comprar a ' : 'Vender a ') + c.n + ' un libro o un texto', body, [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', async () => {
    const x = item(), libro = d.que[0] === 'l', k = d.que.slice(2);
    if (!x) return;
    if (!(cuanto(d) > 0)) { falta(d._in, d.paga === 'vis' ? 'Indica los peones que se pagan.' : 'Indica las libras que se pagan.'); return; }
    const fv = compra ? '' : faltaVis(f, d, c);
    if (fv) { falta(d._in, fv); return; }
    const nombre = libro ? '«' + x.n + '»' : 'el texto de laboratorio «' + x.n + '»';
    const txt = (compra ? 'Compra de ' : 'Venta de ') + nombre + (compra ? ' a ' : ' a ') + c.n, txtSuyo = (compra ? 'Venta de ' : 'Compra de ') + nombre + (compra ? ' a ' : ' a ') + propia;
    const [col, pago] = pagoSaga(d, txt, compra, 'Libros'), rp = S.db.collection(col).doc();
    let ref = null, doc = null;
    if (compra) {
      const nota = 'Comprado a ' + c.n + ' en ' + cuando(d) + ' por ' + precioTxt(d) + '.';
      if (libro) { doc = libroDoc(Object.assign({}, x, { nota: [x.nota, nota].filter(Boolean).join(' ') })); if (doc.error) { toast(doc.error); return; } }
      else doc = { n: x.n, tec: x.tec, forma: x.forma, nivel: numv(x.nivel), alc: x.alc || '', dur: x.dur || '', obj: x.obj || '', idioma: 'Latín', autor: x.autor || '', prop: 'Alianza', nota: nota };
      doc = stamp(doc, true);
      ref = S.db.collection(libro ? 'libros' : 'textos').doc();
    }
    go.disabled = true;
    const ok = await dbWrite(() => { const b = S.db.batch(); b.set(col + '/' + rp.id, pago); if (compra) b.set((libro ? 'libros/' : 'textos/') + ref.id, doc); else b.delete((libro ? 'libros/' : 'textos/') + k); return b.commit(); },
      txt + ': apuntado en ' + (compra ? 'vuestra biblioteca' : 'vuestra tesorería'));
    if (!ok) { go.disabled = false; return; }
    localPut(col === 'vis' ? 'vis' : 'tes', rp.id, pago);
    if (compra) localPut(libro ? 'li' : 'tx', ref.id, doc); else localDel(libro ? 'li' : 'tx', k);
    // its side: its library and its payment
    const que = libro ? 'libros' : 'textos', r = recDe(c);
    if (compra) { r[que] = (r[que] || []).filter(y => y.k !== k); r.pc = (r.pc || []).filter(y => y[3] !== k); }
    else r[que] = (r[que] || []).concat([libro ? Object.assign({ k: nuevaClave() }, limpiaLibro(x)) : { k: nuevaClave(), n: x.n, tec: x.tec, forma: x.forma, nivel: numv(x.nivel), alc: x.alc || '', dur: x.dur || '', obj: x.obj || '' }]);
    pagoAjeno(f, d, txtSuyo, compra);
    await guarda(f, 'Y apuntado en ' + c.n, { rec: r, comercio: comercioCon(c, d, txt + ', por ' + precioTxt(d)) });
    close();
  });
}
const artOfTema = t => ARTS.find(a => norm(a) === norm(t)) || '';
function limpiaLibro(x) {
  const o = {};
  ['n', 'tipo', 'tema', 'nivel', 'calidad', 'autor', 'idioma', 'nota'].forEach(k => { if (x[k] != null && x[k] !== '') o[k] = x[k]; });
  if (x.mundano) o.mundano = true;
  return o;
}

/* buy from it or sell to it an enchanted item */
function openObjeto(c, f, guarda, propia, compra) {
  const rec = recDe(c);
  const suyos = (rec.objetos || []).map(o => ['k:' + o.k, o.n + (numv(o.nivel) ? ' (efectos de nivel ' + numv(o.nivel) + ')' : '')]).concat([['otro', 'Otro objeto (escríbelo)']]);
  const nuestros = Object.keys(S.arm || {}).filter(id => esMagico(S.arm[id])).map(id => [id, (S.arm[id].n || 'Sin nombre') + (numv(S.arm[id].nivel) ? ' (efectos de nivel ' + numv(S.arm[id].nivel) + ')' : '')])
    .sort((a, b) => a[1].localeCompare(b[1], 'es'));
  const L = compra ? suyos : nuestros;
  if (!L.length) { toast('La armería de ' + propia + ' no tiene objetos mágicos.'); return; }
  const d = nuevoTrato({ que: L[0][0], n: '', nivel: '' });
  const otro = h('div', { class: 'fld-row' });
  const pintaOtro = () => otro.replaceChildren(...(d.que === 'otro' ? [field('Objeto', d._n = inp(d.n, v => { d.n = v; }, { placeholder: 'Un anillo que enciende velas…', maxlength: '120' }), null, 'req w2'),
    field('Nivel de sus efectos', inp(d.nivel, v => { d.nivel = v; }, { type: 'number', min: '0', inputmode: 'numeric' }))] : []));
  const body = [h('p', { class: 'fh', text: compra ? 'El objeto pasa a vuestra armería, y ' + c.n + ' cobra lo que se pague.' : 'El objeto sale de vuestra armería (se borra de ella) y pasa a ' + c.n + ', que lo paga.' }),
    field(compra ? 'Qué se le compra' : 'Qué se le vende', sel(L, d.que, v => { d.que = v; pintaOtro(); }), null, 'req'), otro, pagoBox(d, 'El precio es el que se acuerde.'), seasonPicker(d)];
  pintaOtro();
  const go = h('button', { type: 'button', class: 'btn' }, compra ? 'Comprarlo' : 'Venderlo');
  const close = openModal((compra ? 'Comprar a ' : 'Vender a ') + c.n + ' un objeto encantado', body, [go, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  go.addEventListener('click', async () => {
    let x;
    if (compra) x = d.que === 'otro' ? { n: String(d.n || '').trim(), nivel: numv(d.nivel) } : (rec.objetos || []).find(o => 'k:' + o.k === d.que);
    else x = S.arm[d.que];
    if (!x) return;
    if (!x.n) { falta(d._n, 'Escribe qué objeto es.'); return; }
    if (!(cuanto(d) > 0)) { falta(d._in, d.paga === 'vis' ? 'Indica los peones que se pagan.' : 'Indica las libras que se pagan.'); return; }
    const fv = compra ? '' : faltaVis(f, d, c);
    if (fv) { falta(d._in, fv); return; }
    const txt = (compra ? 'Compra de «' : 'Venta de «') + x.n + '» a ' + c.n, txtSuyo = (compra ? 'Venta de «' : 'Compra de «') + x.n + '» a ' + propia;
    const [col, pago] = pagoSaga(d, txt, compra, 'Gastos varios'), rp = S.db.collection(col).doc();
    const doc = compra ? stamp({ n: x.n, tipo: 'Objeto mágico', cant: 1, donde: 'En la armería', nota: ['Comprado a ' + c.n + ' en ' + cuando(d) + ' por ' + precioTxt(d) + '.', x.nota].filter(Boolean).join(' '), nivel: numv(x.nivel) }, true) : null;
    const ref = compra ? S.db.collection('armeria').doc() : null;
    go.disabled = true;
    const ok = await dbWrite(() => { const b = S.db.batch(); b.set(col + '/' + rp.id, pago); if (compra) b.set('armeria/' + ref.id, doc); else b.delete('armeria/' + d.que); return b.commit(); },
      txt + ': apuntado en ' + (compra ? 'vuestra armería' : 'vuestra tesorería'));
    if (!ok) { go.disabled = false; return; }
    localPut(col === 'vis' ? 'vis' : 'tes', rp.id, pago);
    if (compra) localPut('arm', ref.id, doc); else localDel('arm', d.que);
    const r = recDe(c);
    if (compra) r.objetos = (r.objetos || []).filter(o => 'k:' + o.k !== d.que);
    else r.objetos = (r.objetos || []).concat([{ k: nuevaClave(), n: x.n, nivel: numv(x.nivel), nota: x.nota || '' }]);
    pagoAjeno(f, d, txtSuyo, compra);
    await guarda(f, 'Y apuntado en ' + c.n, { rec: r, comercio: comercioCon(c, d, txt + ', por ' + precioTxt(d)) });
    close();
  });
}

/* vis for silver: the window of the saga (seasons.js), with this covenant as who, and its reserve and treasury after it */
function openVis(c, f, guarda, propia) {
  import('./seasons.js').then(m => {
    const [ca, ce] = curSeason();
    m.openVisPlata(ca, ce, {
      con: c.n,
      valida: v => (v.venta ? '' : numv(f.visres[v.arte]) < v.n ? c.n + ' solo tiene ' + peones(numv(f.visres[v.arte]), v.arte) + ' en su reserva (hoja Vis).' : ''),
      despues: async v => {
        // the saga sells: it gets the vis and pays; the saga buys: it gives the vis and is paid
        f.visres[v.arte] = Math.max(0, numv(f.visres[v.arte]) + (v.venta ? v.n : -v.n));
        f.tes.hist.push({ n: (v.venta ? 'Compra de ' : 'Venta de ') + peones(v.n, v.arte) + ' a ' + propia, libras: String(v.venta ? -v.lb : v.lb), a: String(v.anio) });
        await guarda(f, 'Y apuntado en ' + c.n, { comercio: comercioCon(c, v, v.txt + ', por ' + libras(v.lb)) });
      }
    });
  });
}

let cierraMenus = null;   // one listener for the whole page: a click outside closes the menu
function comerciante(c, f, guarda, propia) {
  const menu = h('details', { class: 'com-menu' });
  const op = (t, fn) => h('button', { type: 'button', class: 'lnk', onclick: () => { menu.open = false; fn(); } }, t);
  menu.append(h('summary', { class: 'btn' }, 'Comerciante'), h('div', { class: 'com-pop', role: 'menu' }, [
    op('Vender o comprar vis por plata', () => openVis(c, f, guarda, propia)),
    op('Comprarle un libro o un texto', () => openLibro(c, f, guarda, propia, true)),
    op('Venderle un libro o un texto', () => openLibro(c, f, guarda, propia, false)),
    op('Comprarle un objeto encantado', () => openObjeto(c, f, guarda, propia, true)),
    op('Venderle un objeto encantado', () => openObjeto(c, f, guarda, propia, false))]));
  menu.addEventListener('keydown', ev => { if (ev.key === 'Escape') { menu.open = false; menu.querySelector('summary').focus(); } });
  if (!cierraMenus) { cierraMenus = ev => document.querySelectorAll('.com-menu[open]').forEach(m => { if (!m.contains(ev.target)) m.open = false; }); document.addEventListener('click', cierraMenus); }
  return menu;
}

/* the sub-tabs: L = [[key, title, fill(box)]]; the first one unless another was chosen in this covenant (kept while the page is redrawn) */
const subDe = {};
function subPestanas(content, c, L) {
  const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Interacciones con ' + c.n, style: 'margin-bottom:14px' },
    L.map(([k, t]) => h('button', { type: 'button', class: 'seg', 'data-k': k, onclick: () => show(k) }, t)));
  const panel = h('div');
  const show = k => {
    const [id, , pinta] = L.find(x => x[0] === k) || L[0];
    subDe[c.id] = id;
    grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === id)));
    panel.replaceChildren();
    pinta(panel);
  };
  content.append(grupo, panel);
  show(subDe[c.id]);
}

/* the tab: c = { id, n, trib }; f and guarda, its sheet and how it is saved (alianza.js); propia, the name of the saga's covenant */
function viewInteracciones(content, c, f, guarda, propia) {
  const d = S.al[c.id] || {}, master = S.owner === true;
  const espiar = ['espiar', 'Espiar', box => viewEspiar(box, c)];
  // (a player with nothing revealed of it can only spy on it)
  if (!master && !(d.ve || []).length) { subPestanas(content, c, [espiar]); return; }
  const visitas = ['visitas', 'Visitas y comercio', box => viewVisitas(box, c, f, guarda, propia)];
  subPestanas(content, c, (master ? [['vision', 'Visión', box => box.appendChild(visionSec(c, S.al[c.id] || {}))]] : []).concat([visitas, espiar]));
}

function viewVisitas(content, c, f, guarda, propia) {
  const d = S.al[c.id] || {}, inter = d.inter || {}, master = esMaster();
  if (master && guarda) content.appendChild(h('div', { class: 'actions' }, comerciante(c, f, guarda, propia || 'vuestra alianza')));
  const J = jugadores();
  if (!J.length) { content.appendChild(h('p', { class: 'note', text: 'La saga todavía no tiene magi ni compañeros de los jugadores.' })); }
  else {
    const visitan = J.filter(([id]) => (inter[id] || {}).visita).length;
    content.appendChild(h('p', { class: 'fh', text: (visitan ? visitan + (visitan === 1 ? ' personaje está' : ' personajes están') + ' de visita en ' + c.n + '. ' : '') + (master ? 'Marca lo de cada personaje; se guarda al momento.' : 'Lo marca el máster.') }));
    const hay = (id, k) => !!(inter[id] || {})[k];
    // who a column can be marked for: the visit, whoever is not visiting elsewhere; the rest, whoever is visiting here (the master can still
    // give each one by hand, without the visit)
    const aptos = k => J.filter(([id]) => (k === 'visita' ? !visitaEn(c, id) : hay(id, 'visita')));
    const celda = (id, p, k, t) => {
      const v = hay(id, k), otra = k === 'visita' ? visitaEn(c, id) : '', sinVisita = k !== 'visita' && !hay(id, 'visita');
      if (!master) return h('td', { class: 'num' + (sinVisita ? ' inter-sin' : ''), text: v ? '✓' : '—', 'aria-label': v ? 'Sí' : 'No', title: otra ? 'De visita en ' + otra : '' });
      const chk = h('input', { type: 'checkbox', checked: v ? true : null, 'aria-label': t + ': ' + p.nombre, onchange: ev => aplica(c, [[id, k, ev.target.checked]]) });
      if (otra && !v) { chk.disabled = true; chk.title = 'Ya está de visita en ' + otra + ': no puede estarlo en dos alianzas.'; }
      if (sinVisita && !v) chk.title = 'Sin la visita: solo el máster puede darlo.';
      return h('td', { class: 'num' + (sinVisita ? ' inter-sin' : '') }, [chk, otra && !v ? h('div', { class: 'fh inter-otra', text: 'En ' + otra }) : null]);
    };
    // the button of a column: mark all who can, or, if they all are, clear the column
    const todos = ([k, t]) => {
      if (!master) return null;
      const ap = aptos(k), todosOn = ap.length > 0 && ap.every(([id]) => hay(id, k));
      const b = h('button', { type: 'button', class: 'btn ghost inter-todos', title: ap.length ? '' : (k === 'visita' ? 'Todos están ya de visita en otra alianza.' : 'Nadie está de visita aquí: marca primero la visita.'),
        'aria-label': (todosOn ? 'Quitar a todos: ' : 'Marcar a todos: ') + t, text: todosOn ? 'Quitar todos' : 'Marcar todos',
        onclick: () => aplica(c, (todosOn ? J.filter(([id]) => hay(id, k)) : ap.filter(([id]) => !hay(id, k))).map(([id]) => [id, k, !todosOn])) });
      if (!ap.length && !J.some(([id]) => hay(id, k))) b.disabled = true;
      return b;
    };
    const cab = ([k, t], rowspan) => h('th', { scope: 'col', rowspan: rowspan ? '2' : null, class: 'inter-col' }, [h('span', { text: t }), todos([k, t])]);
    content.appendChild(h('div', { class: 'tw' }, h('table', { class: 'mini inter-t' }, [
      h('thead', null, [h('tr', null, [h('th', { scope: 'col', rowspan: '2', text: 'Personaje' }), h('th', { scope: 'col', rowspan: '2', text: 'Tipo' }), cab(COLS[0], true),
        h('th', { scope: 'colgroup', colspan: '3', class: 'inter-g', text: 'Acceso a' })]),
      h('tr', null, COLS.slice(1).map(col => cab(col, false)))]),
      h('tbody', null, J.map(([id, p]) => h('tr', null, [h('td', null, h('a', { href: '#pj--' + id, class: 'inter-pj' }, [retratoDe(p, 'img-xs'), h('span', { text: p.nombre })])), h('td', { text: p.tipo || '' })].concat(COLS.map(([k, t]) => celda(id, p, k, t))))))])));
    // what each box does (visitas.js)
    const ayuda = [['Aegis', 'Marcado, el Aegis de esta alianza no le afecta. Sin marcar y de visita, le afecta: sus hechizos tienen que penetrarlo (lo ve en su ficha, en «Efectos en juego» y «Resistencia Mágica»).'],
      ['Biblioteca', 'Puede estudiar en las estaciones los libros y textos de laboratorio de esta alianza.'], ['Laboratorio', 'Puede trabajar en los laboratorios de esta alianza, con su aura: cuál, se elige en la actividad de cada estación. Si no se elige y no tiene el suyo, usa el mejor de los vacíos.']];
    content.appendChild(h('ul', { class: 'fh inter-ayuda' }, ayuda.map(([t, x]) => h('li', null, [h('b', { text: t + ': ' }), x]))));
    if (master) content.appendChild(h('p', { class: 'fh', text: 'Un personaje solo puede estar de visita en una alianza. Todo esto pide la visita (solo tú, como máster, puedes darlo sin ella); al quitar la visita se quita también lo marcado.' }));
  }
  // what it has been sold, and the trades
  const obj = ((d.rec || {}).objetos || []);
  if (obj.length) {
    content.appendChild(h('h3', { class: 'bal-sh', text: 'Objetos encantados que tiene' }));
    content.appendChild(h('ul', null, obj.map(o => h('li', { text: o.n + (numv(o.nivel) ? ' (efectos de nivel ' + numv(o.nivel) + ')' : '') + (o.nota ? ' · ' + o.nota : '') }))));
  }
  const T = (d.comercio || []).slice().sort((a, b) => numv(b.anio) - numv(a.anio) || numv(b.est) - numv(a.est));
  if (T.length) {
    content.appendChild(h('h3', { class: 'bal-sh', text: 'Comercio con ' + c.n }));
    content.appendChild(h('div', { class: 'tw' }, h('table', { class: 'mini' }, [h('thead', null, h('tr', null, ['Cuándo', 'Trato'].map(t => h('th', { scope: 'col', text: t })))),
      h('tbody', null, T.map(x => h('tr', null, [h('td', { text: (SEASONS[numv(x.est) - 1] || '') + ' ' + (x.anio || '') }), h('td', { text: x.t || '' })])))])));
  }
}

export { subPestanas, viewEspiar, viewInteracciones };
