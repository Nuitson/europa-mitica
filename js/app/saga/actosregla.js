/* Las actividades de la estación que dan las nuevas reglas oficiales (reglasoficiales.js, las que llevan en: ['estacion']): cada una sale en
   «Elegir actividad» solo con su regla encendida, o si la estación ya la tenía. Este módulo es el motor; las reglas están en
   actosoficio.js (arte, academia, oficios y nobleza), actosmisterio.js (los reinos y los Misterios) y actosinvestiga.js (la Investigación Original).

   Una actividad es { t (su nombre, el tipo que guarda la estación), r (la clave de su regla), g (el grupo de su tarjeta: el tipo de actividad),
   pide(x) (quién puede hacerla: un Misterio, Fe, un oficio…; a los demás no se les enseña), da (lo que dice la tarjeta), hint,
   mago (solo para magi), px (los px los pone la regla: sin esto son 2 px de exposición), varias (dura varias estaciones: tiene proyectos), sirve (vale al
   servicio de una alianza), repite (las casillas que se conservan al repetirla), ini(x) (los valores de entrada), campos(x) (filas de casillas), calc(x),
   txt (la regla, en párrafos), hay(x) ({ hay } o { no }) }.
   Una casilla es { k, l, tipo: 'num' | 'txt' | 'sel' | 'chk' | 'dado' (de estrés) | 'simple' | 'extra' (la tabla de Resultados Extraordinarios), op, hint, re (al cambiar se dibuja todo otra vez) }.
   calc devuelve { lin (el cálculo), req (lo que falta: no deja guardar), mal (requisitos de la regla que no se cumplen: tampoco, salvo en una estación pasada ya guardada), av (avisos), ok (qué pasa), px: { r, n, cat }, extra: [{ r, px, cat, et }] (filas de
   Reputación o de Informidad, aparte de los px de la estación), gasto: { Arte: peones } (en negativo, lo que se saca), libro (entra en la biblioteca),
   puntos, total, fin, guarda, add (hechizos para la ficha), desc (la descripción de la estación) y res (el resultado, en una frase) }.
   Se guarda en avance/{id}.reg = { k, …las casillas, proyecto, puntos, acumulado, total, fin, desc, res }. Nada se escribe en la ficha de otros: lo hecho
   sale de las estaciones (hechosDe), así que cambiar o borrar una lo rehace. */
import { h, load, store } from '../base.js';
import { ACT_TIPOS, KEYP, S, tkey } from './state.js';
import { field, inp, sel } from './core.js';
import { clone, curSeason, entriesOf, habLevel, numv, pjCar, faltaVis, skey, sname, traitLevel } from './rules.js';
import { estres } from './combate.js';
import { dadosDe, lee, simple, simpleDe } from './crepcomun.js';
import { tarjetaPuntos } from './tarjetaavance.js';
import { fichaRegla, libroDeRegla, reglaOf } from './reglasoficiales.js';
import { ACTOS_OFICIO } from './actosoficio.js';
import { ACTOS_MISTERIO } from './actosmisterio.js';
import { ACTOS_INVESTIGA } from './actosinvestiga.js';
import { anotaTirada } from './registrotiradas.js';

const ACTOS = [...ACTOS_OFICIO, ...ACTOS_MISTERIO, ...ACTOS_INVESTIGA];
const EXPO = 'exposición: 2 px en algo relacionado.';
ACT_TIPOS.splice(ACT_TIPOS.length - 1, 0, ...ACTOS.map(a => [a.t, a.hint || (a.px ? '' : EXPO)]));   // (antes de «Otro»)
const actoDe = t => ACTOS.find(a => a.t === t) || null;
/* si este personaje puede verla: la regla encendida y lo que pide (el Misterio, la Virtud, la Habilidad…) */
function actoAlcance(t, pjId, base) {
  const a = actoDe(t); if (!a) return true;
  if (!reglaOf(a.r)) return false;
  if (!a.pide) return true;
  const [anio, est] = curSeason();
  return !!a.pide(contexto(a, { anio, est }, S.pj[pjId] || {}, pjId, base || {}, null, { meses: () => 0 }));
}
const esMago = pj => /^(Magus|Maga|Aprendiz)$/.test((pj && pj.tipo) || '');
const fh = t => h('p', { class: 'fh', text: t });
const CALCULADO = ['puntos', 'acumulado', 'total', 'fin', 'desc', 'res', 'gasto', 'libro', 'av'];   // lo que pone la web: se rehace al guardar

/* lo que ve una actividad del personaje y de sus estaciones anteriores a la del editor. d: la estación; w: sus casillas */
function contexto(a, d, pj, pjId, base, origId, hooks) {
  const k0 = skey(d.anio, d.est);
  const antes = entriesOf(pjId).filter(e => e._id !== origId && e.reg && skey(e.anio, e.est) < k0).sort((p, q) => skey(p.anio, p.est) - skey(q.anio, q.est));
  const meses = Math.max(0, Math.min(3, Number(hooks.meses()) || 0));
  const x = { a, d, pj, pjId, base, w: d.reg || {}, antes, meses, anio: Number(d.anio), est: Number(d.est), mago: esMago(pj),
    car: n => numv(pjCar(pj)[n]), hab: n => habLevel(base, n), xp: n => traitLevel(base, n).xp, nivel: n => traitLevel(base, n).lv,
    mengua: n => (meses ? Math.ceil(n * (3 - meses) / 3) : n),
    vd: re => (pj.virtudes || []).concat(pj.defectos || []).some(v => re.test(String(typeof v === 'string' ? v : v.n || ''))) };
  /* los trabajos de varias estaciones: Map proyecto → lo último que se guardó, con acc (los puntos sumados) */
  x.proyectos = () => {
    const m = new Map();
    antes.forEach(({ reg }) => { if (reg.k !== a.r || !reg.proyecto) return; const p = m.get(reg.proyecto); m.set(reg.proyecto, Object.assign({}, p, clone(reg), { acc: (p ? p.acc : 0) + numv(reg.puntos), n_: (p ? p.n_ : 0) + 1 })); });
    return m;
  };
  x.cur = a.varias && x.w.proyecto ? x.proyectos().get(x.w.proyecto) || null : null;
  return x;
}
function actosPanel(d, pj, pjId, base, origId, hooks) {
  const ctx = a => contexto(a, d, pj, pjId, base, origId, hooks);
  const F = {};   // los dados escritos a mano, sin leer todavía
  function resuelve(a) {
    const x = ctx(a), r = Object.assign({ lin: [], req: [], av: [], mal: [], extra: [], ok: '', desc: '', res: '' }, a.calc(x));
    if (a.mago && !x.mago) r.mal.unshift('Es trabajo de un magus.');
    if (a.pide && !r.mal.length && !a.pide(x)) r.mal.push('No cumple lo que pide esta actividad.');
    if (d.reg.gastar !== false && !(d.serv && d.serv.pg)) r.mal.push(...faltaVis(r.gasto, origId && 'obj-' + origId));
    r.extra = r.req.length ? [] : (r.extra || []).filter(e => e && e.px);
    return { x, r };
  }
  function casilla(c, x, upd, redraw) {
    const w = d.reg, cambia = c.re ? redraw : upd;
    if (c.tipo === 'chk') return h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: w[c.k] ? true : null, onchange: ev => { w[c.k] = ev.target.checked; cambia(); } }), h('span', { text: c.l }), c.hint ? h('small', { class: 'fh', text: c.hint }) : null].filter(Boolean));
    if (c.tipo === 'sel') return field(c.l, sel(c.op, w[c.k] == null ? '' : String(w[c.k]), v => { w[c.k] = v; if (c.on) c.on(v, x); cambia(); }, c.off ? { disabled: true } : null), c.hint, c.req ? 'req' : null);
    if (c.tipo === 'extra') {   // la tabla de Resultados Extraordinarios: varias tiradas, con lo que dicen
      const y = w[c.k], fijo = y && S.owner !== true;
      return h('div', { class: 'fld acto-dado' }, [h('span', { class: 'fl', text: c.l }), y ? h('ul', { class: 'ef-list' }, y.lineas.map(t => h('li', { text: t }))) : null,
        fijo ? null : h('button', { type: 'button', class: 'btn ghost', onclick: () => { const z = c.tira(); w[c.k] = { lineas: z.lineas.map(l => l.txt), todas: z.todas }; redraw(); } }, y ? 'Volver a tirar' : 'Tirar en la tabla'),
        h('span', { class: 'fh', text: [c.hint, fijo ? 'Solo el máster puede volver a tirar.' : ''].filter(Boolean).join(' ') })].filter(Boolean));
    }
    if (c.tipo === 'dado' || c.tipo === 'simple') {
      const y = w[c.k], fijo = y && S.owner !== true, simpleT = c.tipo === 'simple';
      const tira = () => {
        const v = lee(() => (simpleT ? simpleDe(F[c.k]) : dadosDe(F[c.k])));
        if (v === false) return;
        const z = simpleT ? { v: v || simple() } : v || estres(Math.max(1, c.pif || 1));
        anotaTirada({ n: c.l, pj: x && x.pjId, d: z, tipo: simpleT ? 'simple' : 'estres', total: z.pifia ? 0 : z.v });
        w[c.k] = simpleT ? { v: z.v, txt: String(z.v) } : { v: z.v, txt: z.txt, pifia: !!z.pifia, ceros: (z.dados || []).filter(n => n === 0).length };
        delete F[c.k];
        redraw();
      };
      return h('div', { class: 'fld acto-dado' }, [h('span', { class: 'fl', text: c.l }),
        h('div', { class: 'fld-row' }, [y ? h('b', { class: 'acto-tirada', text: y.txt }) : null,
          fijo ? null : inp(F[c.k] == null ? '' : F[c.k], v => { F[c.k] = v; }, { style: 'width:8.5em', placeholder: 'Tu dado (opcional)', 'aria-label': c.l + ': tu dado (opcional)' }),
          fijo ? null : h('button', { type: 'button', class: 'btn ghost', 'aria-label': (y ? 'Volver a tirar: ' : 'Tirar: ') + c.l, onclick: tira }, y ? 'Volver a tirar' : 'Tirar')].filter(Boolean)),
        c.hint || fijo ? h('span', { class: 'fh', text: [c.hint, fijo ? 'Solo el máster puede volver a tirar.' : ''].filter(Boolean).join(' ') }) : null].filter(Boolean));
    }
    const at = c.tipo === 'num' ? { type: 'number', step: '1', inputmode: 'numeric', min: c.min == null ? '0' : String(c.min), placeholder: c.ph || null } : { placeholder: c.ph || null };
    const i = inp(w[c.k], v => { w[c.k] = v; upd(); }, at);
    if (c.re) i.addEventListener('change', redraw);
    return field(c.l, i, c.hint, c.req ? 'req' : null);
  }
  function draw(t, box) {
    const a = actoDe(t);
    if (!d.reg || d.reg.k !== a.r) d.reg = { k: a.r };
    { const x = ctx(a), ini = a.ini ? a.ini(x) : {}; Object.keys(ini).forEach(k => { if (d.reg[k] == null) d.reg[k] = ini[k]; }); }
    const res = h('div', { 'aria-live': 'polite' }), pinta = () => {
      const x = ctx(a), w = d.reg, nodos = [], P = a.varias ? x.proyectos() : new Map(), abiertos = [...P].filter(([id, p]) => !p.fin || id === w.proyecto);
      if (abiertos.length) nodos.push(field('Trabajo', sel([['', 'Uno nuevo']].concat(abiertos.map(([id, p]) => [id, 'Continuar con «' + (p.n || 'sin nombre') + '»' + (p.acc ? ' · lleva ' + p.acc + (p.total ? ' de ' + p.total : p.acc === 1 ? ' punto' : ' puntos') : '')])), x.cur ? w.proyecto : '', v => {
        d.reg = Object.assign({ k: a.r }, a.ini ? a.ini(ctx(a)) : {}, v ? { proyecto: v } : {}); pinta();
      })));
      // (a list without an empty choice shows its first one: that is the one chosen)
      const llenas = () => (a.campos(ctx(a)) || []).flat().filter(c => c && c.tipo === 'sel' && (w[c.k] == null || w[c.k] === '') && c.op.length).map(c => [c.k, [].concat(c.op[0])[0]]).filter(([, y]) => y !== '');
      for (let i = 0, L = llenas(); L.length && i < 4; i++, L = llenas()) L.forEach(([k, y]) => { w[k] = y; });
      const campos = (a.campos(ctx(a)) || []).filter(Boolean);
      campos.forEach(f => { const L = (Array.isArray(f) ? f : [f]).filter(Boolean).map(c => casilla(c, x, upd, pinta)).filter(Boolean); if (L.length) nodos.push(L.length > 1 ? h('div', { class: 'fld-row' }, L) : L[0]); });
      const vis = h('div');
      const R = fichaRegla(a.r), Lb = libroDeRegla(a.r);
      box.replaceChildren(...nodos, vis, res, h('details', { class: 'acto-regla' }, [h('summary', { text: 'La regla («' + Lb.libro + '», pág. ' + R.pag + ')' })].concat((a.txt || [R.desc]).map(fh), [h('p', { class: 'fh' }, h('a', { href: '#' + (R.url || Lb.url) + '--' + R.sec, target: '_blank', rel: 'noopener', text: 'Leer la regla entera' }))])));
      function upd() {
        const { x: y, r } = resuelve(a), G = Object.entries(r.gasto || {}).filter(([, n]) => numv(n) > 0), saca = Object.entries(r.gasto || {}).filter(([, n]) => numv(n) < 0), av = r.req.concat(r.mal, r.av);
        vis.replaceChildren(...(G.length ? [h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d.reg.gastar === false ? null : true, onchange: ev => { d.reg.gastar = ev.target.checked; upd(); const c2 = vis.querySelector('input'); if (c2) c2.focus(); } }),
          h('span', { text: 'Gastar ' + G.map(([k, n]) => n + (n === 1 ? ' peón' : ' peones') + ' de ' + k).join(' y ') + ' de la reserva' })])] : []));
        const ajena = hooks.conAventura();
        if (a.px) { const n = r.px && !r.req.length ? (r.px.ya ? r.px.n : y.mengua(r.px.n)) : 0; if (n > 0 && r.px.r && !ajena) hooks.poner(r.px.r, n, { cat: r.px.cat }); else hooks.quitar(); }
        // (with the experience of an adventure, only the Reputation and the Informidad remain)
        hooks.extra(ajena ? r.extra.filter(e => e.cat === 'Reputaciones' || e.r === 'Informidad') : r.extra);
        res.replaceChildren(...r.lin.map(fh), ...[r.tarjeta ? tarjetaPuntos(r.tarjeta) : r.total && a.varias && r.acumulado != null ? tarjetaPuntos({ titulo: 'Avance del trabajo', uni: a.uni, antes: Math.max(0, r.acumulado - numv(r.puntos)), gana: numv(r.puntos), total: r.total, mal: !numv(r.puntos), res: r.ok && !r.req.length ? null : undefined }) : null,
          av.length ? h('ul', { class: 'lab-warn' }, av.map(t2 => h('li', { text: t2 }))) : null,
          !r.req.length && saca.length ? fh('Al pasar la estación entran en la reserva ' + saca.map(([k, n]) => -n + (n === -1 ? ' peón' : ' peones') + ' de ' + k).join(' y ') + '.') : null,
          !r.req.length && r.ok ? h('p', { class: 'lab-ok', text: r.ok }) : null,
          ajena && a.px && r.px ? fh('La experiencia de esta estación sale de la aventura o de otra actividad: esta no da PX.') : null].filter(Boolean));
        return y;
      }
      upd();
    };
    pinta();
  }
  function collect(t) {
    const a = actoDe(t);
    if (!d.reg || d.reg.k !== a.r) return { error: 'Rellena la actividad.' };
    const { r } = resuelve(a);
    if (r.req.length) return { error: r.req[0] };
    const o = { k: a.r };
    Object.keys(d.reg).forEach(k => { const v = d.reg[k]; if (!CALCULADO.includes(k) && v != null && v !== '' && v !== false) o[k] = clone(v); });
    if (d.reg.gastar === false) o.gastar = false;
    if (a.varias && !o.proyecto) o.proyecto = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    ['puntos', 'acumulado', 'total'].forEach(k => { if (r[k] != null) o[k] = r[k]; });
    Object.assign(o, r.guarda || {}, { fin: r.fin !== false, desc: r.desc, res: r.res || r.desc });
    const g = Object.fromEntries(Object.entries(r.gasto || {}).filter(([, n]) => numv(n) && !(n > 0 && d.reg.gastar === false)));
    if (Object.keys(g).length) o.gasto = g;
    if (r.libro) o.libro = r.libro;
    return { out: { reg: o }, mal: r.mal, add: (r.add || []).filter(y => !(pj.hechizos || []).some(z => tkey(z.n) === tkey(y.n) && z.est !== origId)) };
  }
  /* las líneas de las tarjetas: { tipo: { hay } o { no } } (elegiractividad.js) */
  function hay() {
    return Object.fromEntries(ACTOS.filter(a => reglaOf(a.r)).map(a => {
      const x = ctx(a), P = a.varias ? [...x.proyectos().values()].filter(p => !p.fin) : [];
      return [a.t, P.length ? { hay: P.length === 1 ? 'A medias: «' + (P[0].n || 'sin nombre') + '»' : P.length + ' trabajos a medias' } : a.hay ? a.hay(x) || {} : {}];
    }));
  }
  return { draw, collect, hay };
}

/* «Seguir con…» la estación u: { reg, que } o null */
function actoSigue(u) {
  const a = actoDe(u.tipo), g = u.reg;
  if (!a || !g || !reglaOf(a.r)) return null;
  if (a.sigue) { const s = a.sigue(g); return s ? { reg: Object.assign({ k: a.r }, s), que: g.res } : null; }
  if (g.proyecto && g.fin === false) return { reg: Object.assign({ k: a.r, proyecto: g.proyecto }, Object.fromEntries((a.repite || []).filter(k => g[k] != null).map(k => [k, clone(g[k])]))), que: g.res };
  if (g.proyecto || !a.repite) return null;
  return { reg: Object.assign({ k: a.r }, Object.fromEntries(a.repite.filter(k => g[k] != null).map(k => [k, clone(g[k])]))), que: g.desc };
}

/* lo que un personaje ha hecho con estas reglas, en la pestaña «Avance» de su ficha: por reglas, cada una plegable; null sin nada */
const ABIERTOS = KEYP + 'hechos-abiertos';
const abiertos = () => { try { return new Set(JSON.parse(load(ABIERTOS) || '[]')); } catch (e) { return new Set(); } };
function hechosDe(pjId) {
  const k0 = skey(...curSeason()), G = new Map();
  entriesOf(pjId).filter(e => e.reg && e.reg.res && skey(e.anio, e.est) < k0).sort((p, q) => skey(p.anio, p.est) - skey(q.anio, q.est)).forEach(e => {
    const a = ACTOS.find(y => y.r === e.reg.k); if (!a) return;
    const L = G.get(a) || new Map(); G.set(a, L);
    L.delete(e.reg.proyecto); L.set(e.reg.proyecto || e._id, e);   // (de un trabajo de varias estaciones, lo último)
  });
  if (!G.size) return null;
  const ya = abiertos();
  return h('section', { class: 'sh-sec av-hechos', 'aria-labelledby': 'av-hechos' }, [h('h3', { class: 'reglas-h', id: 'av-hechos', text: 'Trabajos de estación' }), h('div', { class: 'of-grupos' }, [...G].map(([a, L]) => {
    const det = h('details', { class: 'of-grupo', open: ya.has(a.r) ? true : null }, [h('summary', null, [h('b', { text: a.t.replace(/^Laboratorio: ./, m => m.slice(-1).toUpperCase()) }), h('small', { class: 'of-n on', text: String(L.size) })]),
      h('div', { class: 'of-dentro' }, [a.resumen ? a.resumen(pjId, k0) : null, h('ul', { class: 'ef-list' }, [...L.values()].reverse().map(e => h('li', null, [h('b', { text: sname(e.anio, e.est) + ': ' }), e.reg.res + (/[.!?]$/.test(e.reg.res) ? '' : '.')])))].filter(Boolean))]);
    det.addEventListener('toggle', () => { const s = abiertos(); if (det.open) s.add(a.r); else s.delete(a.r); store(ABIERTOS, JSON.stringify([...s])); });
    return det;
  }))]);
}

export { ACTOS, actoAlcance, actoDe, actosPanel, actoSigue, hechosDe };
