/* El servicio a una alianza en la actividad de la estación (seasons.js): el personaje trabaja para la suya o para la que lo tiene invitado.
   - La estación guarda serv: { al, n, pg, pgN, hecho, proy }: proy, la clave del proyecto de la alianza que hace, si lo eligió (anadir.js); al, el documento de la alianza (alianzas/{id}) o '' si es la de la saga; pg, la que
     paga los gastos (la servida, si no se elige la otra); hecho, lo ya entregado y cobrado a cada una, { id: { vis, tes } } (para
     deshacerlo al cambiar o borrar la estación).
   - Lo que es solo para él (estudiar, aprender, practicar, descifrar…) no se puede elegir (NO_SIRVE).
   - Lo que produce es para esa alianza. La de la saga: su reserva, su biblioteca y su armería, como siempre, y los objetos de uso común.
     Otra: el vis va a su reserva (ficha.visres), los libros, los textos y los objetos a sus recursos (rec), con la clave «serv-{estación}-…»,
     y no entran en los de la saga. Un laboratorio nuevo queda libre en ella (montalab.js).
   - Una estación que no ha pasado espera, y se entrega al pasarla (serviciosPendientes, estacion.js).
   - Los gastos (vis de los objetos y de la Conexión Arcana, pergamino y tinta, equipamiento de un laboratorio) salen de la reserva y de la
     tesorería de pg: si es otra alianza, de ficha.visres y ficha.tes.hist, y no de las de la saga.
   Sin servicio, las copias de un libro que van a la biblioteca de otra alianza (cop.dest.al, copialibro.js) se entregan igual, y lo hecho se
   anota en cop.hecho; las paga la de la saga. */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, field, localPut, sel, stamp } from './core.js';
import { numv, skey } from './rules.js';
import { contabilidad, LIBRAS_LIBRO } from './seasons.js';
import { invitadoEn, veAl } from './visitas.js';
import { sagaCov } from './covenant.js';
import { txList } from './library.js';
import { conexionDe, libroDe, librosFin, librosHechos, objetoDe } from './actividades.js';
import { copiaFuera, copiasDe } from './copialibro.js';
import { actoDe } from './actosregla.js';

const NO_SIRVE = ['Estudio: textos', 'Estudio: summa', 'Estudio: tractatus', 'Estudio: vis', 'Aprender', 'Entrenamiento', 'Práctica', 'Exposición', 'Laboratorio: aprender de textos', 'Laboratorio: descifrar un texto'];
const sirve = t => !NO_SIRVE.includes(t || '') && !(actoDe(t) && !actoDe(t).sirve);
const clon = o => JSON.parse(JSON.stringify(o));

/* las alianzas a las que puede servir: la suya (la que lo tiene entre sus habitantes, o la de la saga) y la que lo tiene invitado */
function alianzasDe(pjId) {
  const id = Object.keys(S.al || {}).find(k => S.al[k] && ((((S.al[k].ficha || {}).hab || {}).personas) || []).some(p => p && p.pj === pjId)), inv = invitadoEn(pjId);
  const L = [id ? { al: id, n: S.al[id].n || 'su alianza', t: 'su alianza' } : { al: '', n: sagaCov().n, t: 'su alianza' }];
  if (inv && inv.id !== id) L.push({ al: inv.id, n: inv.n, t: 'está invitado' });
  return L;
}

/* el control de la ventana. alCambiar(): se ha marcado, quitado o cambiado de alianza. { box, draw() } */
function servicioBox(d, pjId, alCambiar) {
  const box = h('div', { class: 'serv-box' });
  function draw() {
    const L = alianzasDe(pjId);
    if (d.serv) [[d.serv.al, d.serv.n], [d.serv.pg, d.serv.pgN]].forEach(([al, n]) => { if (!L.some(x => x.al === al)) L.push({ al: al, n: n, t: 'como estaba' }); });
    box.replaceChildren(...[field('Servicio a una alianza', sel([['no', 'No hace ningún servicio']].concat(L.map((x, i) => [String(i), 'Al servicio de ' + x.n + ' (' + x.t + ')'])), d.serv ? String(L.findIndex(x => x.al === d.serv.al)) : 'no', v => {
      if (v === 'no') delete d.serv; else d.serv = { al: L[v].al, n: L[v].n, pg: L[v].al, pgN: L[v].n };
      draw(); alCambiar();
    }, { 'aria-label': 'Servicio a una alianza' }), d.serv ? 'Lo que haga (vis, libros, objetos, textos, laboratorios) es para ' + d.serv.n + '. Las actividades en beneficio propio, como estudiar o aprender, no están disponibles.' : null),
    d.serv ? field('Los gastos los paga', sel(L.map((x, i) => [String(i), x.n + (x.al === d.serv.al ? ' (la alianza a la que sirve)' : ' (' + x.t + ')')]), String(L.findIndex(x => x.al === d.serv.pg)), v => { d.serv.pg = L[v].al; d.serv.pgN = L[v].n; draw(); alCambiar(); }, { 'aria-label': 'Los gastos los paga' }),
      'El vis, el pergamino y las libras que cueste salen de su reserva y de su tesorería.') : null].filter(Boolean));
  }
  return { box, draw };
}
const servTxt = e => (e && e.serv ? 'Al servicio de la alianza de ' + e.serv.n : '');

/* lo que gasta la estación x: el vis por Arte y los movimientos de tesorería [{ n, libras }] */
function visGasto(x) {
  const v = Object.assign({}, x.obj && x.obj.gasto, x.reg && x.reg.gasto);
  if (x.ca && x.ca.vis) v.Vim = numv(v.Vim) + 1;
  return Object.fromEntries(Object.entries(v).filter(([, n]) => numv(n) > 0).map(([a, n]) => [a, numv(n)]));
}
function librasGasto(pj, x) {
  if (contabilidad() === 'ninguna') return [];
  const out = [], n = librosHechos(x);
  if (n > 0) out.push({ n: x.esc || x.reg ? 'Pergamino y tinta de «' + (x.esc || x.reg.libro).n + '» (' + pj.nombre + ')' : 'Pergamino y tinta de ' + (n === 1 ? 'una copia' : n + ' copias') + ' de ' + (x.cop ? x.cop.libros.map(l => '«' + l.n + '»').join(', ') : 'libros') + ' (' + pj.nombre + ')', libras: Math.round(n * LIBRAS_LIBRO * 100) / 100 });
  if (x.mon) out.push({ n: (x.mon.fase === 1 ? 'Equipamiento de «' : 'Resto del equipamiento de «') + x.mon.n + '» (' + pj.nombre + ')', libras: numv(x.mon.libras) });
  return out;
}
/* el vis que le falta a la alianza que paga, en una frase, o ''. ex: la estación guardada (lo que ya se le cobró vuelve antes) */
function faltaVisServ(serv, x, ex) {
  if (!serv || !serv.pg || !S.al[serv.pg]) return '';
  // (a player who does not see its vis: it is not «0»)
  if (S.owner !== true && (S.al[serv.pg].ficha || {}).visres === undefined && !veAl(serv.pg, 'sob') && Object.keys(visGasto(x)).length) return 'El máster tiene que revelaros «Vis y Aegis» de ' + serv.pgN + ' para pagar con su vis.';
  const R = (S.al[serv.pg].ficha || {}).visres || {}, ya = (((ex && ex.serv && ex.serv.hecho) || {})[serv.pg] || {}).vis || {}, g = visGasto(x);
  const a = Object.keys(g).find(k => numv(R[k]) - numv(ya[k]) < g[k]);
  return a ? serv.pgN + ' solo tiene ' + Math.max(0, numv(R[a]) - numv(ya[a])) + ' de vis de ' + a + ' en su reserva, y hacen falta ' + g[a] + '.' : '';
}

/* dónde anota la estación lo que ha hecho a otras alianzas: en serv o, sin servicio, en cop (las copias para otra biblioteca); '' si no hay nada que hacer */
const sitio = x => (x && x.serv ? 'serv' : copiaFuera(x) ? 'cop' : '');
const hechoDe = x => { const s = sitio(x); return (s && x[s].hecho) || null; };
/* las copias terminadas, como libros de otra alianza */
function ponCopias(g, pj, id, x) {
  copiasDe(pj, id, x).forEach(([, l], i) => {
    const o = { k: 'serv-' + id + '-c' + i, prop: 'Alianza' };
    ['n', 'tipo', 'tema', 'nivel', 'calidad', 'autor', 'idioma', 'nota', 'copiaDe'].forEach(c => { if (l[c] != null && l[c] !== '') o[c] = l[c]; });
    g.libros.push(o); g.txt.push('una copia de «' + l.n + '»');
  });
  return g;
}
/* lo que la estación x (id) da a otra alianza: { vis: { Arte: n }, libros, textos, objetos, txt } o null si no da nada */
function dones(pj, id, x) {
  if (!x || !x.serv || !x.serv.al || !pj) return null;
  const g = { vis: {}, libros: [], textos: [], objetos: [], txt: [] }, k = n => 'serv-' + id + '-' + n;
  const objeto = (o, n) => { g.objetos.push({ k: k(n), n: o.n, nivel: numv(o.nivel), nota: o.nota || '' }); g.txt.push('«' + o.n + '»'); };
  const texto = (t, n) => { const o = { k: k(n) }; ['n', 'tec', 'forma', 'alc', 'dur', 'obj', 'autor'].forEach(c => { o[c] = t[c] || ''; }); o.nivel = numv(t.nivel); if (!o.autor) o.autor = pj.nombre; g.textos.push(o); g.txt.push('el texto de laboratorio de «' + t.n + '»'); };
  const L = x.lab;
  if (L && L.tipo === 'extraer' && numv(L.peones) > 0) { g.vis.Vim = numv(L.peones); g.txt.push(L.peones + (numv(L.peones) === 1 ? ' peón' : ' peones') + ' de vis Vim'); }
  if (L && L.tipo === 'inventar' && L.fin) texto(L.hechizo, 't');
  if (L && L.tipo === 'traducir') { const T = new Map(txList(id, true, x.pj).map(t => [t._id, t])); (L.textos || []).forEach((y, i) => { const t = T.get(y.id || y); if (t) texto(t, 't' + i); }); }
  if (x.reg && x.reg.gasto) Object.entries(x.reg.gasto).filter(([, n]) => numv(n) < 0).forEach(([a, n]) => { g.vis[a] = -numv(n); g.txt.push(-n + ' de vis de ' + a); });
  if (librosFin(x)) {
    const l = libroDe(pj, id, x), o = { k: k('l') };
    ['n', 'tipo', 'tema', 'nivel', 'calidad', 'autor', 'idioma', 'nota'].forEach(c => { if (l[c] != null && l[c] !== '') o[c] = l[c]; });
    g.libros.push(o); g.txt.push('el libro «' + l.n + '»');
  }
  ponCopias(g, pj, id, x);
  if (x.obj && x.obj.fin) objeto(objetoDe(pj, id, x), 'o');
  if (x.ca && x.ca.con) objeto(conexionDe(pj, id, x), 'c');
  return g.txt.length ? g : null;
}
/* lo que cambia en cada una de las otras alianzas: { id: { g: lo que recibe, vis y libras: lo que paga } } o null */
function cuentas(pj, id, x) {
  if (!pj || !sitio(x)) return null;
  if (!x.serv) {
    const al = x.cop.dest.al, y = ponCopias({ vis: {}, libros: [], textos: [], objetos: [], txt: [] }, pj, id, x);
    return y.txt.length && S.al[al] ? { [al]: { g: y, vis: {}, libras: [] } } : null;
  }
  const s = x.serv, out = {}, g = dones(pj, id, x), en = al => (out[al] = out[al] || { g: null, vis: {}, libras: [] });
  if (g && S.al[s.al]) en(s.al).g = g;
  if (s.pg && S.al[s.pg]) {
    const v = visGasto(x), l = librasGasto(pj, x);
    if (Object.keys(v).length || l.length) Object.assign(en(s.pg), { vis: v, libras: l });
  }
  return Object.keys(out).length ? out : null;
}
const libTxt = n => String(n).replace('.', ',') + (n === 1 ? ' libra' : ' libras');
const cuentasTxt = c => Object.keys(c).map(al => {
  const y = c[al], paga = Object.entries(y.vis).map(([a, n]) => n + ' de vis de ' + a).concat(y.libras.map(l => libTxt(l.libras)));
  return [y.g ? 'entrega a ' + S.al[al].n + ' ' + y.g.txt.join(', ') : '', paga.length ? S.al[al].n + ' paga ' + paga.join(', ') : ''].filter(Boolean).join('; ');
}).join('; ');
/* deshace en el documento lo que la estación id le había hecho */
const quita = (doc, id, hecho) => {
  const p = 'serv-' + id + '-', r = doc.rec = clon(doc.rec || {}), f = doc.ficha = clon(doc.ficha || {});
  ['libros', 'textos', 'objetos'].forEach(c => { if (r[c]) r[c] = r[c].filter(x => !String(x.k || '').startsWith(p)); });
  Object.entries(hecho.vis || {}).forEach(([a, n]) => { f.visres = f.visres || {}; f.visres[a] = Math.max(0, numv(f.visres[a]) - numv(n)); });
  const H = (f.tes && f.tes.hist) || [];
  (hecho.tes || []).forEach(t => { const i = H.findIndex(x => x.n === t.n && numv(x.libras) === numv(t.libras) && String(x.a) === String(t.a)); if (i >= 0) H.splice(i, 1); });
};
/* lo hace, y devuelve lo hecho: el vis que ha cambiado de verdad (la reserva no baja de cero) y sus movimientos de tesorería */
const pon = (doc, y, anio) => {
  const r = doc.rec = clon(doc.rec || {}), f = doc.ficha = clon(doc.ficha || {}), hecho = { vis: {}, tes: [] };
  if (y.g) ['libros', 'textos', 'objetos'].forEach(c => { if (y.g[c].length) r[c] = (r[c] || []).concat(y.g[c]); });
  const V = Object.assign({}, y.g && y.g.vis);
  Object.entries(y.vis).forEach(([a, n]) => { V[a] = numv(V[a]) - n; });
  Object.entries(V).forEach(([a, n]) => { f.visres = f.visres || {}; const v0 = numv(f.visres[a]), v1 = Math.max(0, v0 + n); f.visres[a] = v1; if (v1 !== v0) hecho.vis[a] = v1 - v0; });
  y.libras.forEach(l => { const t = { n: l.n, libras: String(-l.libras), a: String(anio) }; f.tes = f.tes || {}; f.tes.hist = (f.tes.hist || []).concat([t]); hecho.tes.push(Object.assign({}, t)); });
  return hecho;
};
const cambio = doc => stamp({ rec: doc.rec, ficha: doc.ficha });

/* en la escritura de la estación: deshace lo de la de antes y hace lo de la nueva (si ya ha pasado). ya: lo que la misma escritura ha
   cambiado ([[clave, id, doc]]). Pone nuevo.serv.hecho (o nuevo.cop.hecho), que se escribe después con la estación. Devuelve [['al', id, doc]] */
function servOps(b, pj, oldId, antes, id, nuevo, futura, ya) {
  const docs = {}, H = hechoDe(antes) || {}, s = sitio(nuevo);
  const de = al => { if (!docs[al] && S.al[al]) { const y = (ya || []).filter(([c, i]) => c === 'al' && i === al).pop(); docs[al] = Object.assign({}, y ? y[2] : S.al[al]); } return docs[al]; };
  Object.keys(H).forEach(al => { const d = de(al); if (d) quita(d, oldId, H[al]); });
  if (s) {
    delete nuevo[s].hecho;
    const c = futura ? null : cuentas(pj, id, nuevo);
    if (c) nuevo[s].hecho = Object.fromEntries(Object.keys(c).map(al => [al, pon(de(al), c[al], nuevo.anio)]));
  }
  return Object.keys(docs).map(al => { const x = cambio(docs[al]); b.update('alianzas/' + al, x); return ['al', al, Object.assign({}, S.al[al], x)]; });
}
/* al pasar la estación (a, e): lo que esperaba para las otras alianzas, como { tag, txt, run } (estacion.js) */
function serviciosPendientes(a, e) {
  const espera = k => { const x = S.av[k]; return sitio(x) && !hechoDe(x) && S.pj[x.pj] && skey(Number(x.anio), Number(x.est)) <= skey(a, e) ? cuentas(S.pj[x.pj], k, x) : null; };
  return Object.keys(S.av || {}).filter(espera).map(k => ({ tag: S.av[k].serv ? 'Servicio' : 'Libros y vis', txt: S.pj[S.av[k].pj].nombre + ': ' + cuentasTxt(espera(k)), run: async () => {
    const av = S.av[k], c = espera(k);
    if (!c) return true;
    const docs = Object.keys(c).map(al => { const d = Object.assign({}, S.al[al]), hecho = pon(d, c[al], av.anio); return [al, cambio(d), hecho]; });
    const s = sitio(av), x2 = stamp({ [s]: Object.assign({}, av[s], { hecho: Object.fromEntries(docs.map(([al, , y]) => [al, y])) }) }, false);
    if (!(await dbWrite(() => { const b = S.db.batch(); docs.forEach(([al, x]) => b.update('alianzas/' + al, x)); b.update('avance/' + k, x2); return b.commit(); }, null))) return false;
    docs.forEach(([al, x]) => localPut('al', al, Object.assign({}, S.al[al], x))); localPut('av', k, Object.assign({}, S.av[k], x2)); return true;
  } }));
}

export { faltaVisServ, servicioBox, serviciosPendientes, servOps, servTxt, sirve };
