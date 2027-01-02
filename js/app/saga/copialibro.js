/* Copiar un libro (libro básico, cap. X, «Copiar Libros»), la actividad de una estación (actividades.js, seasons.js). Se guarda en avance/{id}:
   - cop: { modo: 'detallada' | 'rapida', libros: [{ id, copias, …los datos del libro al copiarlo }], fin } y, si es una summa, proyecto (el mismo en todas
     las estaciones de una copia), puntos, acumulado (lo de antes más lo de esta estación) y total.
   - Varias summae en la misma estación: solo si la suma de sus niveles (por sus copias) cabe en los puntos; no llevan proyecto.
   - cop.dest: { al, n, de? }, la biblioteca a la que van las copias: al '' es la de la saga (de: 'pj', a nombre del personaje) y otro, la de esa
     alianza (alianzas/{al}.rec.libros: las entrega servicio.js, que anota lo hecho en cop.hecho). Sin dest (las de antes), a nombre del dueño del original.
   - copias: cuántas copias termina la estación (lo que cobra la tesorería). Una estación de antes de elegir el libro solo tiene esto.
   Cada copia terminada entra en la biblioteca (libros/cop-{id}-{n}), con copiaDe: el libro del que sale, para no leer dos veces el mismo tractatus. */
import { artOf, h } from '../base.js';
import { conFuera, S, tkey } from './state.js';
import { field, openModal, sel } from './core.js';
import { curSeason, entriesOf, habLevel, lectoresDe, numv, skey, sname } from './rules.js';
import { libroAliado, librosAliados } from './bibaliada.js';
import { esSobre } from './objetivos.js';
import { LIB_COPIAR } from './pasoasist.js';
import { docDeCov, otrasList, sagaCov } from './covenant.js';
import { veAl, bibVisitas, invitadoEn } from './visitas.js';
import { abreLibro, libroTarjeta, selectorLibros } from './tarjetalibro.js';
import { contabilidad, LIBRAS_LIBRO } from './seasons.js';

const TIPO_COPIA = 'Copiar un libro';
const COPIABLE = /^(Summa|Tractatus)$/;
const fh = t => h('p', { class: 'fh', text: t });
const nCop = n => (n === 1 ? 'una copia' : n + ' copias');
const coma = n => String(Math.round(n * 100) / 100).replace('.', ',');
const lista = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1]);

/* ---------- the rules */
/* the points a season gives to the copy of a summa */
const puntosDe = (escriba, rapida, meses) => Math.floor((6 + escriba) * (rapida ? 3 : 1) * (3 - meses) / 3);
/* what this character needs to copy the book without corrupting it: [{ ok, t }] */
function requisitos(l, pj, base) {
  const idi = String(l.idioma || '').trim() || 'Latín', li = habLevel(base, idi), tema = String(l.tema || '').trim(), out = [{ ok: li >= 3, t: idi + ' 3 (tiene ' + li + ')' }];
  if (artOf(tema) || /^parma/.test(tkey(tema))) { const tm = habLevel(base, 'Teoría Mágica'); out.push({ ok: tm >= 1, t: 'Teoría Mágica 1 (tiene ' + tm + ')' }); }
  else if (esSobre(pj, base, tema)) {
    const lv = habLevel(base, tema), rei = (base.hab || []).find(x => /^(con\.|conocimiento|saber).*(magia|mágic|feeri|feéri|divin|infern|dominio)/i.test(x.n) && habLevel(base, x.n) >= 1);
    out.push({ ok: lv >= 1 || !!rei, t: tema + ' 1, o el Conocimiento de su Reino (' + (lv < 1 && rei ? 'tiene ' + rei.n : 'tiene ' + lv) + ')' });
  }
  return out;
}

/* ---------- the library the copies go to */
const deAlianza = n => (/^alianza\b/i.test(n || '') ? n : 'Alianza de ' + (n || 'la saga'));
/* whether they go to another covenant's (and not to the saga's pages) */
const copiaFuera = x => !!(x && x.cop && x.cop.dest && x.cop.dest.al);
const destK = x => { const t = x && x.cop && x.cop.dest; return t ? (t.al || '') + '|' + (t.de || '') : ''; };
/* the ones that can be chosen: [{ al, n, de?, t: how it is offered }]. The other covenants, those the character belongs to, visits or reads in first; only the ones with a sheet in the saga */
function destinos(pjId, pj) {
  const c = sagaCov() || {}, out = [{ al: '', n: c.n || '', t: 'La de ' + (c.n || 'la alianza') + ' (la alianza de la saga)' }, { al: '', n: pj.nombre, de: 'pj', t: 'La suya: a nombre de ' + pj.nombre }];
  const pon = (al, t) => { const a = al && S.al[al]; if (!a || out.some(x => x.al === al)) return; const n = ((a.rec || {}).libros || []).length; out.push({ al: al, n: a.n || 'otra alianza', t: ['La de ' + (a.n || 'otra alianza'), [t, !veAl(al, 'biblioteca') ? '' : n === 1 ? '1 libro' : n + ' libros'].filter(Boolean).join('; ')].filter(Boolean).reduce((x, y) => x + ' (' + y + ')') }); };
  pon(Object.keys(S.al || {}).find(k => S.al[k] && ((((S.al[k].ficha || {}).hab || {}).personas) || []).some(p => p && p.pj === pjId)), 'su alianza');
  const inv = invitadoEn(pjId); if (inv) pon(inv.id, 'está invitado');
  bibVisitas(pjId).forEach(x => pon(x._id, 'tiene acceso'));
  otrasList().forEach(x => { const y = docDeCov(x); if (y) pon(Object.keys(S.al).find(k => S.al[k] === y), y.relacion === 'aliada' ? 'aliada' : ''); });
  return out;
}

/* ---------- the copies */
// what goes from the book to its copy (not its owner, its readers, its picture nor what was written about it)
const CAMPOS = ['n', 'tipo', 'tema', 'nivel', 'calidad', 'autor', 'idioma', 'mundano', 'cal0', 'ext', 'com', 'virt', 'bajo', 'res', 'esclA', 'esc', 'enc', 'ilu', 'escl', 'excepcional', 'obra', 'alt', 'ed', 'lujo', 'opus', 'com1', 'com2', 'flor', 'artA', 'artB', 'glosa'];
const raizDe = (id, l) => (l && l.copiaDe) || id;
const esVaca = l => /Vaca y el Ternero/i.test((l && l.nota) || '') || !!(l && l.vaca);
const datos = (id, l) => { const o = { id: id }; CAMPOS.forEach(k => { if (l[k] != null && l[k] !== '' && l[k] !== false) o[k] = l[k]; }); o.raiz = raizDe(id, l); if (String(l.prop || '').trim() && !l.aliada) o.prop = String(l.prop).trim(); if (esVaca(l)) o.vaca = true; return o; };
/* the book of a copy: the same, with one point less of quality if it was made fast */
function copiaDoc(pj, id, x, y) {
  const rap = x.cop.modo === 'rapida', o = {}, orig = conFuera('li')[y.id];
  CAMPOS.forEach(k => { if (y[k] != null) o[k] = y[k]; });
  // (a luxury, jewelled, enchanted or autograph book is copied as a plain one)
  if (/^(lujo|enjoyado|epitome|holografo)$/.test(o.ed || '')) { if (o.cal0 != null) o.cal0 = numv(o.cal0) - numv(o.lujo); delete o.ed; delete o.lujo; }
  if (rap) {
    ['ext', 'com', 'virt', 'bajo', 'res', 'esclA', 'esc', 'enc', 'ilu', 'escl', 'excepcional'].forEach(k => { delete o[k]; });
    o.calidad = Math.max(0, numv(o.calidad) - 1); if (o.cal0 != null) o.cal0 = numv(o.cal0) - 1;
  }
  const ag = orig && (Array.isArray(orig.agotado) ? orig.agotado.join(', ') : orig.agotado);
  const t = x.cop.dest;
  return Object.assign(o, { prop: !t ? y.prop || pj.nombre : t.de === 'pj' ? pj.nombre : t.al ? 'Alianza' : deAlianza(t.n), copiaDe: y.raiz || y.id, est: id,
    nota: 'Copia ' + (rap ? 'rápida' : 'detallada') + ' de ' + pj.nombre + ', terminada en ' + sname(Number(x.anio), Number(x.est)).toLowerCase() + '.' + (y.vaca ? ' El original está bajo el Juramento de la Vaca y el Ternero.' : '') }, ag ? { agotado: ag } : {});
}
/* the copies an entry finishes: [[id of the book, its document]] */
function copiasDe(pj, id, x) {
  if (!x || !x.cop || !x.cop.fin) return [];
  return (x.cop.libros || []).flatMap(y => Array.from({ length: numv(y.copias) }, () => y)).map((y, i) => ['cop-' + id + '-' + i, copiaDoc(pj, id, x, y)]);
}
/* writes them in the library, or takes away those of the entry as it was. pon and quita: those of extrasOps (actividades.js); ya: the season has passed */
function copiasOps(pj, oldId, old, id, x, aqui, ya, pon, quita) {
  const li = conFuera('li'), de = i => (i ? Object.keys(li).filter(k => k.startsWith('cop-' + i + '-') && /^\d+$/.test(k.slice(('cop-' + i + '-').length))) : []);
  const L = aqui && id && !copiaFuera(x) ? copiasDe(pj, id, x) : [], viejas = de(oldId), sigue = ya || de(id).length > 0;
  viejas.filter(k => !L.some(c => c[0] === k)).forEach(quita);
  // (a copy already there keeps what was changed in the library, but its owner if now it goes to another)
  const otro = destK(old) !== destK(x);
  if (sigue) L.forEach(([k, l]) => { const e = li[k]; pon(k, e && e.copiaDe === l.copiaDe && numv(e.calidad) === numv(l.calidad) ? Object.assign({}, l, e, otro ? { prop: l.prop } : {}) : l); });
}
const nombres = c => lista((c.libros || []).map(y => (numv(y.copias) > 1 ? y.copias + ' × ' : '') + '«' + y.n + '»'));
/* what the season does, in a line */
const copiaTxt = x => { const c = x && x.cop; if (!c || !(c.libros || []).length) return '';
  return c.fin ? 'Termina ' + (numv(x.copias) === 1 ? 'una copia de «' + c.libros[0].n + '»' : c.libros.length === 1 ? x.copias + ' copias de «' + c.libros[0].n + '»' : 'copias: ' + nombres(c)) + (c.modo === 'rapida' ? ' (rápida: −1 a la calidad)' : '') + (c.dest && c.dest.al ? ', para la biblioteca de ' + c.dest.n : c.dest && c.dest.de ? ', para su biblioteca' : '')
    : c.proyecto ? 'Copia de «' + c.libros[0].n + '»: lleva ' + c.acumulado + ' de ' + c.total + ' puntos' : 'No le da tiempo a terminar la copia de ' + nombres(c); };

/* ---------- the panel */
function copiaPanel(d, pj, pjId, base, origId, hooks) {
  const viejo = origId && S.av[origId] && S.av[origId].tipo === TIPO_COPIA && !S.av[origId].cop ? S.av[origId] : null;   // (saved before the book was chosen)
  const a = () => Number(d.anio), e = () => Number(d.est), meses = () => Math.max(0, Math.min(3, Number(hooks.meses()) || 0));
  const biblioteca = () => Object.keys(S.li || {}).map(k => Object.assign({ _id: k }, S.li[k])).concat(librosAliados(pjId)).filter(l => COPIABLE.test(l.tipo || 'Summa') && String(l.tema || '').trim()).sort((x, y) => String(x.n).localeCompare(String(y.n), 'es'));
  const libroDe = x => { const l = conFuera('li')[x.id] || libroAliado(x.id); return l ? Object.assign({ _id: x.id }, l) : x.n ? Object.assign({ _id: x.id }, x) : null; };
  const cumple = l => requisitos(l, pj, base).every(r => r.ok);
  /* the summae copied over several seasons: { book, mode, points before this season, whether it is finished } */
  const proyectos = () => {
    const m = new Map(), k0 = skey(a(), e());
    entriesOf(pjId).filter(x => x._id !== origId && x.tipo === TIPO_COPIA && x.cop && x.cop.proyecto).forEach(x => {
      const p = m.get(x.cop.proyecto) || { id: x.cop.proyecto, modo: x.cop.modo, libro: x.cop.libros[0], acc: 0, fin: false };
      if (skey(Number(x.anio), Number(x.est)) < k0) p.acc += numv(x.cop.puntos);
      p.fin = p.fin || !!x.cop.fin; m.set(p.id, p);
    });
    return m;
  };
  const estado = () => { const c = d.cop = d.cop || {}; c.modo = c.modo || 'detallada'; c.libros = c.libros || []; c.proyecto = c.proyecto || ''; return c; };   // (always the same object: the panel keeps it)
  // the library the copies go to: the served covenant's, the chosen one or the saga's (null: an entry of before, as it was)
  const antiguo = !!(origId && S.av[origId] && S.av[origId].cop && S.av[origId].cop.fin && !S.av[origId].cop.dest);
  const destino = () => { const w = estado(); return d.serv ? { al: d.serv.al, n: d.serv.n } : w.dest ? Object.assign({}, w.dest) : antiguo ? null : { al: '', n: (sagaCov() || {}).n || '' }; };
  const tipoDe = l => (l && l.tipo) || 'Summa';
  /* what the season gives with what is chosen, or null without a book */
  function calcula() {
    const w = estado(), cur = w.proyecto ? proyectos().get(w.proyecto) || null : null, modo = cur ? cur.modo : w.modo, rap = modo === 'rapida', m = meses();
    const L = (cur ? [Object.assign({}, cur.libro, { copias: (w.libros[0] || {}).copias })] : w.libros).filter(x => x.id).map(x => ({ x: x, l: cur ? Object.assign({ _id: x.id }, x) : libroDe(x) })).filter(y => y.l);
    if (!L.length) return null;
    const escriba = habLevel(base, 'Profesión: Escriba'), summa = (L[0].l.tipo || 'Summa') === 'Summa', mal = [];
    L.forEach(({ l }) => { const f = requisitos(l, pj, base).filter(r => !r.ok); if (f.length) mal.push('No puede copiar «' + l.n + '» sin corromperlo: le hace falta ' + lista(f.map(r => r.t)) + '.'); });
    L.forEach(({ l }) => { const o = lectoresDe(l._id, a(), e(), pjId); if (o.length) mal.push('«' + l.n + '» lo usa ' + lista(o) + ' en ' + sname(a(), e()) + ', y un libro solo lo usa un personaje por estación: elige otro libro u otra estación.'); });
    if (summa && L.length > 1) {   // several summae: all of them finished in the season
      const llenos = puntosDe(escriba, rap, 0), pts = puntosDe(escriba, rap, m), nv = y => numv(y.l.nivel), suma = L.reduce((t, y) => t + nv(y), 0), sin = L.filter(y => !(nv(y) > 0));
      sin.forEach(y => mal.push('«' + y.l.n + '» no tiene nivel: ponlo en la biblioteca para saber cuántos puntos cuesta la copia.'));
      if (suma > pts) mal.push('No le da tiempo a copiar ' + lista(L.map(y => '«' + y.l.n + '»')) + ' en la misma estación: sus niveles suman ' + suma + ' y tiene ' + pts + ' puntos. Quita alguna: solo una summa sola se puede seguir en otra estación.');
      let queda = Math.max(0, pts - suma);
      L.forEach(y => { const n = nv(y) > 0 ? Math.max(0, Math.min(Math.floor(queda / nv(y)), Math.round(numv(y.x.copias)) - 1)) : 0; y.n = y.x.copias = n + 1; queda -= n * nv(y); });
      return { summa, varias: true, L, cur: null, modo, rap, mal, escriba, m, llenos, pts, suma, queda, copias: L.reduce((t, y) => t + y.n, 0), fin: suma <= pts && !sin.length };
    }
    if (summa) {
      const total = numv(L[0].l.nivel), llenos = puntosDe(escriba, rap, 0), pts = puntosDe(escriba, rap, m), antes = cur ? cur.acc : 0, max = total > 0 ? Math.floor((antes + pts) / total) : 0;
      if (!(total > 0)) mal.push('«' + L[0].l.n + '» no tiene nivel: ponlo en la biblioteca para saber cuántos puntos cuesta la copia.');
      const copias = max ? Math.max(1, Math.min(max, Math.round(numv(L[0].x.copias)) || 1)) : 0;
      L[0].n = copias;
      return { summa, L, cur, modo, rap, mal, escriba, m, total, llenos, pts, antes, acc: antes + pts, max, copias, queda: cur || !copias ? 0 : pts - total * copias, fin: copias > 0, faltan: Math.max(0, total - antes - pts), estaciones: llenos > 0 ? Math.ceil(Math.max(0, total - antes - pts) / llenos) : 0 };
    }
    const max = rap ? 3 : 1;
    let queda = max;
    L.forEach((y, i) => { const n = Math.max(1, Math.min(queda - (L.length - 1 - i), Math.round(numv(y.x.copias)) || 1)); y.n = n; y.x.copias = n; queda -= n; });
    return { summa, L, cur: null, modo, rap, mal, escriba, m, max, queda, copias: m >= 3 ? 0 : max - queda, fin: m < 3 };
  }

  const root = h('div', { class: 'cop' });
  const botones = (n, max, pon, rotulo) => h('div', { class: 'rut-h cop-n', role: 'group', 'aria-label': rotulo }, Array.from({ length: max }, (z, i) => h('button', { type: 'button', 'aria-pressed': String(i + 1 === n), 'aria-label': nCop(i + 1), onclick: () => { pon(i + 1); pinta(); } }, [h('b', { text: String(i + 1) })])));
  const tick = r => h('li', { class: r.ok ? 'si' : 'no' }, [h('span', { 'aria-hidden': 'true', text: r.ok ? '✓ ' : '✗ ' }), r.t]);

  function pinta() {
    const w = estado(), P = proyectos(), abiertos = [...P.values()].filter(p => !p.fin || p.id === w.proyecto), cur = P.get(w.proyecto) || null, kids = [];
    // the books that can be chosen: not those another character uses this season
    const todos = biblioteca(), puestos = w.libros.map(x => x.id), ocupado = l => !puestos.includes(l._id) && lectoresDe(l._id, a(), e(), pjId).length > 0;
    const ocupados = todos.filter(ocupado), libres = todos.filter(l => !ocupado(l)), puede = libres.filter(cumple), otros = libres.filter(l => !puede.includes(l));
    const conPuestos = (L, id) => { const l = id && !L.some(x => x._id === id) && libroDe({ id: id, ...(w.libros.find(x => x.id === id) || {}) }); return l ? [l].concat(L) : L; };
    if (viejo && !puestos.length) kids.push(h('p', { class: 'note', text: 'Esta estación se guardó sin decir qué libro copiaba (' + nCop(numv(viejo.copias)) + '). Puedes dejarla así, o elegir ahora el libro: sus copias entrarán en la biblioteca.' }));
    if (abiertos.length) kids.push(field('Qué copia', sel([['', 'Empieza otra copia']].concat(abiertos.map(p => [p.id, 'Continuar la copia de «' + p.libro.n + '» (' + (p.modo === 'rapida' ? 'rápida' : 'detallada') + ') · lleva ' + p.acc + ' de ' + p.libro.nivel])), cur ? cur.id : '', v => {
      const p = P.get(v); const dest = w.dest; d.cop = p ? { modo: p.modo, proyecto: v, libros: [{ id: p.libro.id, copias: 1 }] } : { modo: 'detallada', proyecto: '', libros: [] }; if (dest) d.cop.dest = dest; pinta(); })));
    // the first book
    const elige = (i, id) => { if (id) w.libros[i] = { id: id, copias: 1 }; else w.libros.splice(i, 1); if (!i) { w.proyecto = ''; const l = id && libroDe({ id: id }); w.libros = l ? w.libros.filter((x, j) => !j || (x.id !== id && tipoDe(libroDe(x)) === tipoDe(l))) : []; } pinta(); };   // (the others stay if they are of the same kind)
    if (cur) kids.push(libroTarjeta(Object.assign({ _id: cur.libro.id }, cur.libro), { compacta: true, onClick: () => abreLibro(libroDe(cur.libro)) }));
    else {
      kids.push(h('div', { class: 'fld' }, [h('span', { class: 'fl' }, ['Libro que copia', h('abbr', { class: 'req-m', title: 'Obligatorio' }, ' *')]),
        selectorLibros(conPuestos(puede.concat(otros), puestos[0]), puestos[0] || '', v => elige(0, v), { rotulo: 'Elegir el libro', vacio: 'Elige una summa o un tractatus: verás si puede copiarlo y cuántas copias le salen.', titulo: 'Elegir el libro que copia', sin: 'No hay ninguna summa ni ningún tractatus libre en la biblioteca.', obligatorio: true })]));
      if (!puestos.length) {
        if (otros.length) kids.push(fh('Puede copiar ' + puede.length + ' de ' + libres.length + ' libros; de los demás le falta el idioma o el saber que piden (se dice al elegirlos).'));
        if (ocupados.length) kids.push(fh('Un libro solo lo usa un personaje por estación. Ocupados en ' + sname(a(), e()) + ': ' + ocupados.map(l => '«' + l.n + '» (' + lista(lectoresDe(l._id, a(), e(), pjId)) + ')').join(', ') + '.'));
      }
    }
    const r = calcula();
    if (r) {
      const l0 = r.L[0].l;
      // can it be copied?
      const vistos = new Set();
      kids.push(h('div', { class: 'ts' + (r.mal.length ? ' mal' : '') }, [h('div', { class: 'ts-t' }, [h('b', { text: (r.mal.length ? 'No puede copiar' : 'Puede copiar') + (r.L.length > 1 ? 'los' : 'lo') }), h('span', { text: r.L.length > 1 ? 'Lo que piden para no corromperlos' : 'Lo que pide para no corromperlo' })]),
        h('ul', { class: 'cop-req' }, r.L.flatMap(y => requisitos(y.l, pj, base)).filter(q => !vistos.has(q.t) && vistos.add(q.t)).map(tick)),
        ...r.mal.map(t => h('p', { class: 'ts-r', text: '⚠ ' + t })),
        ...r.L.filter(y => esVaca(y.l)).map(y => h('p', { text: '⚠ «' + y.l.n + '» se compró bajo el Juramento de la Vaca y el Ternero: sus copias no se pueden vender ni regalar sin el permiso del vendedor.' })),
        ...r.L.filter(y => y.l.aliada).map(y => h('p', { text: '⚠ «' + y.l.n + '» es de la biblioteca de ' + y.l.aliada + ': pide permiso para copiarlo.' }))]));
      // detailed or fast
      const cal = numv(l0.calidad), ses = rap => { const p = puntosDe(r.escriba, rap, 0); if (r.varias) return p + ' puntos por estación de los ' + r.suma + ' que piden'; const n = numv(l0.nivel), q = p > 0 ? Math.ceil(n / p) : 0; return p + ' puntos por estación de los ' + n + ' que pide' + (q > 1 ? ': ' + q + ' estaciones' : Math.floor(p / n) > 1 ? ': hasta ' + Math.floor(p / n) + ' copias en una estación' : ': una estación'); };
      const carta = (k, n, da, hay) => h('button', { type: 'button', class: 'act-t', 'aria-pressed': String(r.modo === k), disabled: r.cur && r.modo !== k ? true : null, onclick: () => { if (w.modo === k) return; w.modo = k; w.libros = w.libros.slice(0, r.summa ? w.libros.length : k === 'rapida' ? 3 : 1).map(x => ({ id: x.id, copias: 1 })); pinta(); } },
        [h('span', { class: 'act-tx' }, [h('b', { text: n }), h('span', { class: 'act-da', text: da }), h('span', { class: 'act-hay', text: hay })])]);
      kids.push(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Cómo lo copia' }), h('div', { class: 'act-gr' }, [
        carta('detallada', 'Detallada', r.L.length > 1 ? 'La misma calidad que los originales' : 'La misma calidad que el original: ' + cal, r.summa ? ses(false) : 'Una copia en la estación'),
        carta('rapida', 'Rápida', 'Un punto menos de calidad' + (r.L.length > 1 ? '' : ': ' + Math.max(0, cal - 1)), r.summa ? ses(true) : 'Hasta tres copias en la estación, del mismo tractatus o de varios')]),
        r.cur ? fh('La copia ya está empezada: sigue de la misma forma.') : null]));
      // the other books of the season
      const cuantas = (y, tope) => { if (tope > 1) kids.push(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Copias de «' + y.l.n + '»' }), botones(y.n, Math.min(10, tope), n => { y.x.copias = n; }, 'Copias de «' + y.l.n + '»')])); };
      const otroLibro = (y, i) => kids.push(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: r.summa ? 'Otra summa' : 'Otro tractatus' }), selectorLibros(conPuestos(puede.concat(otros).filter(l => tipoDe(l) === tipoDe(l0) && (l._id === y.x.id || !puestos.includes(l._id))), y.x.id), y.x.id, v => elige(i, v), { titulo: r.summa ? 'Elegir otra summa' : 'Elegir otro tractatus' })]));
      const masSummae = () => {
        const mas = puede.filter(l => tipoDe(l) === 'Summa' && !puestos.includes(l._id) && numv(l.nivel) > 0 && numv(l.nivel) <= r.queda);
        if (mas.length) kids.push(h('div', null, h('button', { type: 'button', class: 'btn ghost', onclick: () => otro(mas, true) }, '+ Copiar también otra summa')), fh('Le quedan ' + r.queda + (r.queda === 1 ? ' punto' : ' puntos') + ': puede copiar otra summa de hasta nivel ' + r.queda + ' en la misma estación.'));
      };
      // how many
      if (r.varias) {
        r.L.forEach((y, i) => { if (i) otroLibro(y, i); if (r.fin) cuantas(y, y.n + Math.floor(r.queda / numv(y.l.nivel))); });
        const gasta = r.L.reduce((t, y) => t + numv(y.l.nivel) * y.n, 0);
        kids.push(h('div', { class: 'ts' + (r.fin ? '' : ' mal') }, [h('div', { class: 'ts-t' }, [h('b', { text: r.fin ? 'Termina ' + nCop(r.copias) + ' esta estación' : 'No le da tiempo a todas' }), h('span', { text: 'Usa ' + gasta + ' de ' + r.pts + ' puntos' })]),
          h('div', { class: 'ts-b', 'aria-hidden': 'true' }, h('i', { class: 'ts-b2', style: 'width:' + (r.pts > 0 ? Math.min(100, gasta / r.pts * 100) : 100) + '%' })),
          h('p', { text: 'Puntos de la estación: ' + (r.rap ? '18 + 3 × ' : '6 + ') + 'Profesión: Escriba ' + r.escriba + ' = ' + r.llenos + (r.m ? '; con ' + r.m + (r.m === 1 ? ' mes perdido, ' : ' meses perdidos, ') + r.pts : '') + '. Niveles: ' + r.L.map(y => (y.n > 1 ? y.n + ' × ' : '') + y.l.nivel).join(' + ') + ' = ' + gasta + '.' })]));
        if (r.fin) masSummae();
      } else if (r.summa) {
        const pct = v => Math.max(0, Math.min(100, v / (r.total * Math.max(1, r.copias)) * 100)) + '%';
        if (r.total > 0) kids.push(h('div', { class: 'ts' }, [h('div', { class: 'ts-t' }, [h('b', { text: r.fin ? (r.copias === 1 ? 'Termina la copia esta estación' : 'Termina ' + nCop(r.copias) + ' esta estación') : 'No la termina esta estación' }), h('span', { text: 'Nivel de la summa: ' + r.total })]),
          h('div', { class: 'ts-b', 'aria-hidden': 'true' }, [h('i', { class: 'ts-b2', style: 'width:' + pct(r.acc) }), h('i', { class: 'ts-b1', style: 'width:' + pct(r.antes) })]),
          h('p', { text: 'Puntos de la estación: ' + (r.rap ? '18 + 3 × ' : '6 + ') + 'Profesión: Escriba ' + r.escriba + ' = ' + r.llenos + (r.m ? '; con ' + r.m + (r.m === 1 ? ' mes perdido, ' : ' meses perdidos, ') + r.pts : '') + '.' + (r.antes ? ' Con los ' + r.antes + ' de antes, ' + r.acc + '.' : '') }),
          h('p', { class: r.fin ? 'ts-r' : null, text: r.fin ? '✓ Ha acumulado los ' + r.total * r.copias + ' puntos que hacen falta.' : 'Le faltan ' + r.faltan + ' puntos: ' + (r.estaciones === 1 ? 'una estación más' : r.estaciones + ' estaciones más') + '. Se sigue en otra estación, en esta misma actividad; al terminarla se elige a qué biblioteca va.' })]));
        if (r.max > 1) kids.push(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Cuántas copias hace' }), botones(r.copias, Math.min(10, r.max), n => { w.libros[0].copias = n; }, 'Cuántas copias hace'), fh('Con ' + r.acc + ' puntos le da para ' + r.max + '. Los puntos que sobran no se guardan.')]));
        masSummae();
      } else if (r.rap) {
        r.L.forEach((y, i) => {
          if (i) otroLibro(y, i);
          cuantas(y, y.n + r.queda);
        });
        const mas = puede.filter(l => l.tipo === 'Tractatus' && !puestos.includes(l._id));
        if (r.queda) kids.push(fh('Le da tiempo a ' + nCop(r.queda) + ' más en esta estación.'));
        if (r.queda && mas.length) kids.push(h('div', null, h('button', { type: 'button', class: 'btn ghost', onclick: () => otro(mas) }, '+ Copiar también otro tractatus')));
      }
      // what comes out of it
      if (!r.summa && !r.fin) kids.push(h('p', { class: 'note warn', text: 'Con tres meses perdidos no termina ninguna copia.' }));
      if (r.fin && !r.mal.length) {
        const cobra = contabilidad() !== 'ninguna', t = destino(), D = destinos(pjId, pj);
        // where they go
        if (d.serv) kids.push(h('p', { class: 'fh', text: 'Trabaja al servicio de ' + d.serv.n + ': las copias van a su biblioteca.' }));
        else {
          const v = !t ? 'antes' : String(D.findIndex(x => x.al === t.al && (x.de || '') === (t.de || '')));
          kids.push(field('Biblioteca a la que van las copias', sel((t ? [] : [['antes', 'Como está: a nombre de ' + (r.L[0].x.prop || pj.nombre)]]).concat(v === '-1' ? [['-1', 'Elige una biblioteca']] : [], D.map((x, i) => [String(i), x.t])), v, z => { const x = D[z]; if (x) w.dest = Object.assign({ al: x.al, n: x.n }, x.de ? { de: x.de } : {}); else if (z === 'antes') delete w.dest; pinta(); }, { 'aria-label': 'Biblioteca a la que van las copias' }),
            t && t.al ? 'Van a los libros de ' + t.n + ', no a la biblioteca de la saga.' + (cobra ? ' El pergamino y la tinta los paga la tesorería de la alianza de la saga.' : '') : t && t.de ? 'Salen en la biblioteca de la saga con ' + pj.nombre + ' de propietario.' : null));
        }
        const aDonde = !t ? 'la biblioteca' : t.de ? 'su biblioteca' : 'la biblioteca de ' + t.n;
        kids.push(h('div', { class: 'ts' }, [h('div', { class: 'ts-t' }, [h('b', { text: 'Lo que sale de la estación' }), h('span', { text: skey(a(), e()) < skey(...curSeason()) ? 'Entra en ' + aDonde + ' al guardar' : 'Entra en ' + aDonde + ' al pasar de estación' })]),
          h('ul', { class: 'ts-c' }, r.L.map(y => { const n = y.n; return h('li', null, [h('span', null, [(n === 1 ? '1 copia' : n + ' copias') + ' de «' + y.l.n + '»', h('small', { text: (y.l.tipo || 'Summa') + ' de ' + y.l.tema + (y.l.tipo !== 'Tractatus' ? ', nivel ' + y.l.nivel : '') })]), h('b', { text: 'Calidad ' + Math.max(0, numv(y.l.calidad) - (r.rap ? 1 : 0)) })]); })
            .concat(cobra ? [h('li', { class: 'tot' }, [h('span', null, ['Pergamino y tinta', h('small', { text: coma(LIBRAS_LIBRO) + ' libras por copia' })]), h('b', { text: coma(r.copias * LIBRAS_LIBRO) + (r.copias * LIBRAS_LIBRO === 1 ? ' libra' : ' libras') })])] : []))]));
      }
    }
    kids.push(h('details', {}, [h('summary', { text: 'Copiar un libro (cap. X, «El Paso del Tiempo»)' })].concat(LIB_COPIAR.map(fh))));
    root.replaceChildren(...kids);
  }
  /* another tractatus or summa in the same season, chosen in the window of cards */
  function otro(L, su) {
    const w = estado(), s = selectorLibros(L, '', id => { close(); w.libros.push({ id: id, copias: 1 }); pinta(); }, su ? { rotulo: 'Elegir otra summa', titulo: 'Elegir otra summa', vacio: 'Elige la otra summa que copia en la misma estación.' } : { rotulo: 'Elegir otro tractatus', titulo: 'Elegir otro tractatus', vacio: 'Elige el otro tractatus que copia en la misma estación.' });
    const close = openModal(su ? 'Otra summa' : 'Otro tractatus', [s], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
    s.querySelector('.bk-sel-b button').click();
  }
  function collect() {
    const w = estado(), r = calcula();
    if (!r) return viejo && !w.libros.length ? { out: viejo.copias != null ? { copias: viejo.copias } : {}, add: [] } : { error: 'Elige el libro que copia.' };
    if (r.mal.length) return { error: r.mal[0] };
    const libros = r.L.map(y => Object.assign(r.cur ? Object.assign({}, r.cur.libro) : datos(y.l._id, y.l), { copias: r.fin ? y.n : 0 }));
    const cop = { modo: r.modo, libros: libros, fin: r.fin };
    if (r.fin) {
      const t = destino();
      if (t && t.al && !d.serv && !destinos(pjId, pj).some(x => x.al === t.al)) return { error: 'La biblioteca de ' + t.n + ' ya no está en la saga: elige a qué biblioteca van las copias.' };
      if (t) cop.dest = t;
    }
    if (r.summa && !r.varias) Object.assign(cop, { proyecto: w.proyecto || (w._p = w._p || 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), puntos: r.pts, acumulado: r.acc, total: r.total });
    return { out: { cop: cop, copias: r.copias }, add: [] };
  }
  /* for the card that chooses the activity (elegiractividad.js) */
  function hay() {
    const P = [...proyectos().values()].filter(p => !p.fin), L = biblioteca(), libres = L.filter(l => !lectoresDe(l._id, a(), e(), pjId).length), n = libres.filter(cumple).length;
    return { n: n, medias: P.length, no: n || P.length ? '' : !L.length ? 'La biblioteca no tiene ninguna summa ni ningún tractatus.' : !libres.length ? 'Todos los libros los usan otros personajes esta estación.' : 'No puede copiar ninguno sin corromperlo: hace falta 3 en su idioma y, si es de un Arte, 1 en Teoría Mágica.' };
  }
  return { draw: box => { box.appendChild(root); pinta(); }, collect: collect, hay: hay };
}

export { copiaFuera, copiaPanel, copiasDe, copiasOps, copiaTxt, raizDe, TIPO_COPIA };
