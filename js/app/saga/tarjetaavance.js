/* Las tarjetas de lo que rinde una actividad de la estación, con su barra (clase .ts, la misma de los libros: tarjetalibro.js):
   - tarjetaCupo: cuánto usa de lo que le cabe (niveles que traduce, que aprende o que enseña, peones de vis…).
   - tarjetaPuntos: un trabajo que reúne puntos de estación en estación: lo que llevaba, lo que suma esta y lo que falta.
   - tarjetaCuenta: de dónde sale una cifra, sumando a sumando.
   Una fila es [rótulo, cifra, nota]. uni: ['nivel', 'niveles']. */
import { h } from '../base.js';

const fm = n => String(Math.round(n * 100) / 100).replace('.', ',').replace('-', '−');
const conSigno = n => (n < 0 ? '−' : '+') + fm(Math.abs(n));
const pl = (n, u) => fm(n) + ' ' + (n === 1 ? u[0] : u[1]);
/* «quedan 3 niveles», «queda 1 nivel» */
const vb = (v, n, u) => v + (n === 1 ? ' ' : 'n ') + pl(n, u);
const fila = ([t, v, nota], cls) => h('li', { class: cls || null }, [h('span', null, [t, nota ? h('small', { text: nota }) : null]), h('b', { text: typeof v === 'number' ? fm(v) : v })]);
/* gris hasta «antes», verde hasta antes + usa; sin pasar del total */
function barra(antes, usa, total) {
  const pct = v => (total > 0 ? Math.max(0, Math.min(100, v / total * 100)) : v > 0 ? 100 : 0) + '%';
  return h('div', { class: 'ts-b', 'aria-hidden': 'true' }, [h('i', { class: 'ts-b2', style: 'width:' + pct(antes + usa) }), antes > 0 ? h('i', { class: 'ts-b1', style: 'width:' + pct(antes) }) : null]);
}
const caja = (mal, titulo, dato, kids) => h('div', { class: 'ts' + (mal ? ' mal' : '') }, [h('div', { class: 'ts-t' }, [h('b', { text: titulo }), dato ? h('span', { text: dato }) : null])].concat(kids.filter(Boolean)));

/* o: { titulo, uni, usa, cabe, tope: la fila del tope, L: [{ n (texto o nodos), v, nota, mal, li: (li) => li }], mal, res } */
function tarjetaCupo(o) {
  const cabe = Math.max(0, o.cabe), libre = cabe - o.usa, no = (o.L || []).some(x => x.mal), mal = !!o.mal || no || libre < 0;
  let resto = cabe;
  const L = (o.L || []).map(x => {
    resto -= x.v;
    const li = h('li', { class: x.mal || resto < 0 ? 'no' : null }, [h('span', null, [].concat(x.n, h('small', { text: (x.nota ? x.nota + ' · ' : '') + (resto < 0 ? 'ya no cabe: ' + vb('falta', -resto, o.uni) : 'después ' + vb('queda', resto, o.uni)) }))), h('b', { text: fm(x.v) })]);
    return x.li ? x.li(li) : li;
  });
  return caja(mal, o.titulo, fm(o.usa) + ' de ' + pl(cabe, o.uni), [barra(0, o.usa, cabe),
    L.length || o.tope ? h('ul', { class: 'ts-c' }, L.concat(o.tope ? [fila([o.tope[0], cabe, o.tope[1]], 'sub')] : [])) : null,
    h('p', { class: 'ts-r', text: o.res || (libre < 0 ? '⚠ Se pasa en ' + pl(-libre, o.uni) + '.' : no ? '⚠ Cabe, pero lo marcado en rojo no lo puede hacer.' : !o.usa ? 'Le caben ' + pl(cabe, o.uni) + '.' : libre ? '✓ Cabe: le ' + vb('queda', libre, o.uni) + '.' : '✓ Cabe justo: no le queda nada libre.') })]);
}

/* o: { titulo, uni, antes, gana, total, filas: de dónde salen los de esta estación, meta: el rótulo del total, mal, directo: no reúne puntos (se llega o no se llega),
   res: el resultado (null: sin él; sin decirlo, lo que falta y las estaciones a este ritmo) } */
function tarjetaPuntos(o) {
  const u = o.uni || ['punto', 'puntos'], antes = o.antes || 0, gana = Math.max(0, o.gana), van = antes + gana, falta = o.total - van, mas = gana > 0 ? Math.ceil(falta / gana) : 0;
  const res = o.res !== undefined ? o.res : falta <= 0 ? '✓ Lo termina esta estación.' : vb('Falta', falta, u) + (!gana ? '.' : mas === 1 ? ': una estación más a este ritmo.' : ': unas ' + mas + ' estaciones más a este ritmo.');
  return caja(o.mal, o.titulo, (o.directo ? '' : 'Lleva ') + fm(van) + ' de ' + pl(o.total, u), [barra(antes, gana, o.total),
    h('ul', { class: 'ts-c' }, (o.filas || []).map(f => fila(f)).concat([antes ? fila(['Llevaba de antes', antes]) : null, o.directo ? null : fila(['Suma esta estación', '+' + fm(gana)], o.filas && o.filas.length ? 'sub' : null), o.meta ? fila([o.meta, o.total]) : null].filter(Boolean))),
    antes ? h('p', { class: 'ts-ley' }, [h('i', { class: 'ts-b1' }), 'ya lo llevaba', h('i', { class: 'ts-b2' }), 'esta estación']) : null,
    res ? h('p', { class: 'ts-r', text: res }) : null]);
}

/* o: { titulo, dato, filas, total: [rótulo, cifra], res, mal } */
const tarjetaCuenta = o => caja(o.mal, o.titulo, o.dato, [h('ul', { class: 'ts-c' }, o.filas.map(f => fila(f)).concat(o.total ? [fila(o.total, 'tot')] : [])), o.res ? h('p', { class: 'ts-r', text: o.res }) : null]);
const par = L => h('div', { class: 'ts-par' }, L.filter(Boolean));

export { conSigno, par, tarjetaCuenta, tarjetaCupo, tarjetaPuntos };
