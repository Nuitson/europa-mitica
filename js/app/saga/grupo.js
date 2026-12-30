/* El grupo entrenado (libro básico, «Combate», págs. 255-256; con «Lords of Men», págs. 133-134, su entrenamiento acelerado):
   - Entrenar en grupo, una actividad de la estación: quienes pasan una estación juntos mejorando habilidades de combate forman desde entonces un grupo
     entrenado. La organiza uno (avance/{id}.grupo = { id, n, m: [ids, también él], lider, rapido?: { t, tot, ok, pifia } }) y los demás llevan en la suya
     { id, n, de: quien la organiza }. De los apuntados solo cuentan los que esa estación mejoran de verdad una Habilidad de combate, con esta actividad
     o con otra (práctica, entrenador…). A quienes lleva el mismo jugador y no tienen estación se la apunta al guardar (grupoOps).
   - En «Combate y equipo», el cuadro del grupo: quiénes luchan, la vanguardia, el líder y el bono, y las reglas. También con los animales domados
     (doma.js), que manda con Manejo de animales («Reinos de Poder: La Magia», pág. 101). Lo elegido se recuerda en esta pestaña del navegador.
   Los grupos salen de las estaciones y de los que el máster forma a mano (saga/estado.lazos.grupos, lazos.js): eventos(). */
import { h } from '../base.js';
import { S, tkey } from './state.js';
import { field, inp, sel, stamp } from './core.js';
import { calc, curSeason, entriesOf, esMio, estadoFisico, habCanon, habLevel, multPx, numv, pjCar, sgn, skey, sname, traitLevel } from './rules.js';
import { efectosDe } from './virtudesjuego.js';
import { combate, equipoDe, HABS, icoArmaDe } from './equipo.js';
import { ICONOS } from './iconos.js';
import { plegable } from './sobreui.js';
import { retratoPj } from './imagenes.js';
import { estres } from './combate.js';
import { cajaDado, dadosDe, lee } from './crepcomun.js';
import { domasHasta } from './doma.js';
import { reglaOf } from './reglasoficiales.js';
import { anotaTirada } from './registrotiradas.js';

const TIPO_GRUPO = 'Entrenar en grupo', PX = 4;
const ENTRENA = [[6, 'Dos meses'], [9, 'Seis semanas'], [12, 'Un mes'], [15, 'Quince días'], [18, 'Una semana']];
const COMB = new Set(['Pelea', 'Un arma', 'Arma grande', 'Arco', 'Arrojadiza'].map(tkey));   // (HABS of equipo.js, not read at load: the modules import each other)
const esComb = n => COMB.has(tkey(habCanon(String(n || '').trim()))) || COMB.has(tkey(String(n || '').trim()));
const fh = t => h('p', { class: 'fh', text: t });
const nombre = id => (S.pj[id] && S.pj[id].nombre) || 'Alguien';
const y_ = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1] : L[0] || '');
const clave = (id, a, e) => id + '--' + a + '-' + e;
const base = id => calc(S.pj[id], entriesOf(id));
const lid = id => (S.pj[id] ? habLevel(base(id), 'Liderazgo') : 0);
/* the season improves a combat Ability */
const mejora = x => !!x && (x.reparto || []).some(r => r && !r.corr && numv(r.px) > 0 && esComb(r.r));
/* the best of its combat Abilities: what it trains unless another is chosen */
const mejorHab = c => HABS.slice().sort((p, q) => traitLevel(c, q).xp - traitLevel(c, p).xp)[0];

/* the seasons of group training, each with who trained: [{ id, n, org, lider, anio, est, m: [ids], apuntados: [ids], hecho }] by date */
function eventos() {
  const out = [];
  Object.values(S.av).forEach(x => {
    const g = x && x.grupo;
    if (!g || g.de || !S.pj[x.pj]) return;
    const a = Number(x.anio), e = Number(x.est), ap = new Set([x.pj].concat(g.m || []));
    Object.keys(S.pj).forEach(id => { const o = S.av[clave(id, a, e)]; if (o && o.grupo && o.grupo.de === x.pj && o.grupo.id === g.id) ap.add(id); });
    const L = [...ap].filter(id => S.pj[id]), k = skey(a, e), k0 = skey(...curSeason()), r = g.rapido;
    out.push({ id: g.id, n: g.n, org: x.pj, lider: g.lider, anio: a, est: e, apuntados: L, m: L.filter(id => mejora(S.av[clave(id, a, e)])), hecho: r && r.pifia ? false : k < k0 || !!(r && r.ok && k === k0) });
  });
  // the ones the master formed by hand (no one organizes them: no one can join)
  ((((S.estado || {}).lazos) || {}).grupos || []).forEach(g => {
    const L = (g.m || []).filter(id => S.pj[id]), a = Number(g.anio), e = Number(g.est);
    out.push({ id: g.id, n: g.n, org: '', lider: g.lider, anio: a, est: e, apuntados: L, m: L, hecho: skey(a, e) <= skey(...curSeason()), directo: true });
  });
  return out.sort((p, q) => skey(p.anio, p.est) - skey(q.anio, q.est));
}
/* a group of tamed animals: all but at most one are creatures loyal to the same character, and that one, if any, is them. Its id, or '' */
function amoDe(m, domas) {
  const crias = m.filter(id => S.pj[id] && S.pj[id].tipo === 'Criatura'), otros = m.filter(id => !crias.includes(id));
  const amo = crias.length ? (domas.get('c-' + crias[0]) || {}).por : '';
  return amo && S.pj[amo] && otros.length <= 1 && (!otros.length || otros[0] === amo) && crias.every(id => (domas.get('c-' + id) || {}).por === amo) ? amo : '';
}
/* the trained groups of a character: those whole inside another are left out (the last one stays) */
function gruposDe(id) {
  const L = eventos().filter(v => v.hecho && v.m.length > 1 && v.m.includes(id)).reverse(), out = [];
  L.forEach(v => { if (!out.some(o => v.m.every(m => o.m.includes(m)))) out.push(v); });
  return out;
}
/* whether all of them have trained together a season */
const entrenadosJuntos = ids => ids.length > 1 && ids.every(Boolean) && eventos().some(v => v.hecho && ids.every(id => v.m.includes(id)));

/* ------------------------------------------------------------------ the panel of the season's window: { draw(box), collect(), hay() } */
function grupoPanel(d, pj, pjId, origId) {
  const a = () => Number(d.anio), e = () => Number(d.est), estacion = id => S.av[clave(id, a(), e())];
  const deAhora = () => eventos().filter(v => !v.directo && v.anio === a() && v.est === e() && v.org !== pjId);
  const deAntes = () => { const m = new Map(); eventos().filter(v => skey(v.anio, v.est) < skey(a(), e()) && v.m.includes(pjId)).forEach(v => m.set(v.id, v)); return [...m.values()].reverse(); };
  const gente = () => Object.keys(S.pj).filter(id => id !== pjId && S.pj[id].tipo !== 'Criatura' && S.pj[id].activo !== false && !S.pj[id].enterrado).sort((p, q) => nombre(p).localeCompare(nombre(q), 'es'));
  const F = { d: '' };
  /* how each one's season stands: ok, se (it is written when this one is saved), otra (it does not improve a combat Ability), falta (its player has to choose it) */
  const como = id => { const x = estacion(id); return x ? (mejora(x) ? 'ok' : 'otra') : esMio(id) ? 'se' : 'falta'; };
  const COMO = { ok: () => 'ya mejora una habilidad de combate esta estación', otra: () => 'tiene otra actividad que no mejora ninguna habilidad de combate: no cuenta', falta: () => 'falta que su jugador elija esta estación «Entrenar en grupo»' };
  function pinta(box) {
    const w = d.grupo, ahora = deAhora(), antes = deAntes(), redraw = () => pinta(box);
    const org = w.de ? ahora.find(v => v.org === w.de && v.id === w.id) : null;
    if (w.de && !org) { w.de = ''; w.id = ''; w.n = ''; }
    const nodos = [];
    if (ahora.length || antes.length) nodos.push(field('Grupo', sel([['', 'Un grupo nuevo']].concat(ahora.map(v => ['j-' + v.org, 'Unirse a «' + v.n + '», que organiza ' + nombre(v.org)]), antes.map(v => ['r-' + v.id, 'Volver a entrenar con «' + v.n + '»'])), w.de ? 'j-' + w.de : antes.some(v => v.id === w.id) ? 'r-' + w.id : '', v => {
      const j = v[0] === 'j' && ahora.find(o => 'j-' + o.org === v), r = v[0] === 'r' && antes.find(o => 'r-' + o.id === v);
      Object.assign(w, j ? { de: j.org, id: j.id, n: j.n } : r ? { de: '', id: r.id, n: r.n, m: r.m.filter(id => id !== pjId && gente().includes(id)), lider: r.lider } : { de: '', id: '', n: '', m: [], lider: pjId }, { rapido: null });
      redraw();
    })));
    if (org) nodos.push(h('p', { class: 'lab-ok', text: 'Entrena con ' + y_(org.apuntados.filter(id => id !== pjId).map(nombre)) + '. Líder: ' + nombre(org.lider) + '.' }));
    else {
      nodos.push(field('Nombre del grupo', inp(w.n, v => { w.n = v; }, { placeholder: 'La guardia de la torre…' })));
      const unidos = Object.keys(S.pj).filter(id => { const x = estacion(id); return x && x.grupo && x.grupo.de === pjId && x.grupo.id === w.id && !w.m.includes(id); });
      const todos = [pjId].concat(w.m, unidos), otros = gente().filter(id => !todos.includes(id));
      if (!todos.includes(w.lider)) w.lider = pjId;
      nodos.push(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Entrena con' }), w.m.length + unidos.length ? h('ul', { class: 'ef-list gr-lista' }, w.m.concat(unidos).map(id => {
        const c = como(id);
        return h('li', { class: c === 'otra' || c === 'falta' ? 'mal' : null }, [h('b', { text: nombre(id) + ':' }), c === 'se' ? h('label', null, ['entrena ', sel(HABS, w.habs[id] || (w.habs[id] = mejorHab(base(id))), v => { w.habs[id] = v; }, { 'aria-label': 'Habilidad que entrena ' + nombre(id) }), ' (' + PX + ' px)']) : COMO[c]() + '.',
          w.m.includes(id) && !(estacion(id) && estacion(id).grupo && estacion(id).grupo.de === pjId) ? h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar a ' + nombre(id), onclick: () => { w.m = w.m.filter(z => z !== id); redraw(); } }, '×') : null]);
      })) : fh('Todavía nadie: añade al menos a otro personaje.'),
        otros.length ? sel([['', '+ Añadir a alguien…']].concat(otros.map(id => [id, nombre(id)])), '', v => { if (v) { w.m.push(v); w.rapido = null; redraw(); } }, { 'aria-label': 'Añadir a alguien al grupo' }) : null]));
      { const se = w.m.filter(id => como(id) === 'se'); if (se.length) nodos.push(fh('Al guardar, también queda apuntada la estación de ' + y_(se.map(nombre)) + '.')); }
      nodos.push(field('Líder', sel(todos.map(id => [id, nombre(id) + ' · Liderazgo ' + lid(id)]), w.lider, v => { w.lider = v; w.rapido = null; redraw(); })));
      const L = lid(w.lider);
      if (todos.length > 1 && L < todos.length) nodos.push(h('ul', { class: 'lab-warn' }, h('li', { text: nombre(w.lider) + (L ? ' coordina hasta ' + L + (L === 1 ? ' luchador' : ' luchadores') : ' no tiene Liderazgo') + ' y son ' + todos.length + ': si luchan todos a la vez, cuentan como un grupo no entrenado.' })));
      if (reglaOf('lom-lider')) {
        const t = w.t || 0, tira = () => {
          const f = lee(() => dadosDe(F.d));
          if (f === false) return;
          const z = f || estres(1), com = numv(pjCar(S.pj[w.lider]).Comunicación), tot = z.pifia ? 0 : z.v + com + L, ok = !z.pifia && tot >= ENTRENA[t][0];
          w.rapido = { t: ENTRENA[t][1], tot, ok, pifia: !!z.pifia, txt: 'Comunicación ' + sgn(com) + ' + Liderazgo ' + L + ' + dado ' + z.txt + ' = ' + tot + ' contra ' + ENTRENA[t][0] };
          anotaTirada({ n: 'Entrenamiento acelerado', pj: w.lider, d: z, total: tot, fd: ENTRENA[t][0], exito: ok });
          redraw();
        };
        nodos.push(h('details', { open: w.rapido ? true : null }, [h('summary', { text: 'Entrenamiento acelerado (Lords of Men, pág. 133)' }), fh('El grupo tarda la estación entera. El líder puede acortarla con una tirada; si falla, se tarda lo de siempre, y si pifia, la estación no sirve para formar el grupo. La experiencia es la misma.'),
          h('div', { class: 'fld-row' }, [field('En cuánto tiempo', sel(ENTRENA.map((x, i) => [String(i), x[1] + ' (Dificultad ' + x[0] + ')']), String(t), v => { w.t = Number(v); w.rapido = null; redraw(); })), cajaDado(F, 'd', 'Tu dado (opcional)', 'p. ej. 7'), h('button', { type: 'button', class: 'btn ghost', onclick: tira }, w.rapido ? 'Volver a tirar' : 'Tirar')]),
          w.rapido ? h('p', { class: w.rapido.ok ? 'lab-ok' : 'note', text: (w.rapido.txt ? w.rapido.txt + ': ' : '') + (w.rapido.ok ? 'el grupo queda entrenado en ' + String(w.rapido.t).toLowerCase() + '.' : w.rapido.pifia ? 'pifia, esta estación no forma el grupo.' : 'falla, el grupo queda entrenado al terminar la estación.') }) : null].filter(Boolean)));
      }
    }
    nodos.push(h('details', {}, [h('summary', { text: 'Grupos entrenados (libro básico, pág. 256)' }), fh('Son un conjunto de personajes que se han entrenado para luchar juntos. Se considera que un grupo ha sido entrenado para luchar unido si sus componentes han pasado juntos al menos una estación mejorando habilidades de combate, es decir, entrenando a la vez en un mismo sitio (por ejemplo, el pasado verano en el patio de la alianza de los personajes).'), fh('Los PX son los de la práctica (normalmente ' + PX + ') y van a una habilidad de combate: Pelea, Un arma, Arma grande, Arco o Arrojadiza. Con un entrenador, cada uno elige «Entrenarse con un entrenador», y también cuenta para el grupo.')]));
    box.replaceChildren(...nodos);
  }
  function draw(box) {
    d.grupo = Object.assign({ id: '', n: '', de: '', m: [], lider: pjId, rapido: null }, d.grupo || {});
    d.grupo.m = (d.grupo.m || []).filter(id => id !== pjId && S.pj[id]); d.grupo.habs = d.grupo.habs || {};
    pinta(box);
  }
  function collect() {
    const w = d.grupo;
    if (!(d.reparto || []).some(r => !r.corr && numv(r._in != null ? r._in : r.px) > 0 && esComb(r.r))) return { error: 'Reparte los PX en una habilidad de combate: ' + HABS.join(', ') + '.' };
    if (w.de) return { out: { grupo: { id: w.id, n: w.n, de: w.de } }, add: [] };
    if (!w.m.length && !Object.keys(S.pj).some(id => { const x = estacion(id); return x && x.grupo && x.grupo.de === pjId && x.grupo.id === w.id; })) return { error: 'Añade a quienes entrenan con ' + pj.nombre + '.' };
    const g = { id: w.id || 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), n: String(w.n || '').trim() || 'Grupo de ' + pj.nombre, m: [pjId].concat(w.m), lider: w.lider || pjId };
    w.id = g.id;
    if (w.rapido) g.rapido = { t: w.rapido.t, tot: w.rapido.tot, ok: !!w.rapido.ok, pifia: !!w.rapido.pifia };
    return { out: { grupo: g }, add: [], apunta: w.m.filter(id => como(id) === 'se').map(id => ({ id, hab: w.habs[id] || mejorHab(base(id)) })) };
  }
  const hay = () => { const v = deAhora()[0], u = deAntes()[0]; return v ? nombre(v.org) + ' organiza «' + v.n + '»' : u ? '«' + u.n + '»' : 'Para luchar unidos: una estación juntos'; };
  return { draw, collect, hay };
}
/* the seasons of those who train with it and had none, in the same request: [['av', id, doc]] (seasons.js) */
function grupoOps(b, doc, apunta) {
  const g = doc.grupo;
  if (!g || g.de) return [];
  return (apunta || []).filter(x => S.pj[x.id] && !S.av[clave(x.id, doc.anio, doc.est)]).map(x => {
    const c = base(x.id), m = multPx(c.fx, x.hab), ind = efectosDe(S.pj[x.id]).practica, k = clave(x.id, doc.anio, doc.est);
    const v = stamp({ pj: x.id, anio: doc.anio, est: doc.est, tipo: TIPO_GRUPO, actividad: 'Entrenar con «' + g.n + '»', nota: '', reparto: [Object.assign({ r: x.hab, px: Math.ceil(PX * m) }, m > 1 ? { raw: PX } : {})].concat(ind ? [{ r: x.hab, px: ind, ind: true }] : []), grupo: { id: g.id, n: g.n, de: doc.pj } }, true);
    b.set('avance/' + k, v);
    return ['av', k, v];
  });
}

/* ------------------------------------------------------------------ «Combate y equipo» */
const CL = id => 'em:grupo-combate:' + id;
const leeEst = id => { try { return JSON.parse(sessionStorage.getItem(CL(id))) || {}; } catch (e) { return {}; } };
const guardaEst = (id, x) => { try { sessionStorage.setItem(CL(id), JSON.stringify(x)); } catch (e) { /* sin memoria: dura lo que la página */ } };
/* the figures of someone in the group, with the wounds and fatigue apart (mal): of a creature, those of the attack in use */
function cifras(id) {
  const p = Object.assign({ _id: id }, S.pj[id]), f = estadoFisico(p), c = base(id);
  const o = { id, n: p.nombre, fuera: f.fuera || (f.muerto ? 'Muerto' : ''), mal: numv(f.total), her: numv(f.her) + numv(f.con), fl: f.fl, niv: f.tr.length - 1 };
  const cb = combate(p, c, equipoDe(p)), m = cb.mano;
  return Object.assign(o, { ini: numv(m.ini), ata: numv(m.ata), def: numv(m.def), dan: numv(m.dan), agu: cb.soak, hab: numv(m.hab), arma: m.w.n || m.w.t, ico: m.w.libro ? 'lobo' : m.w.natural ? 'pelea' : icoArmaDe(m.w) });
}
/* the groups it can fight in: the trained ones and its tamed animals that have a sheet */
function opciones(id) {
  const domas = domasHasta(skey(...curSeason()));
  const L = gruposDe(id).map(v => {
    const o = { k: v.id + '-' + v.anio + '-' + v.est, n: v.n, m: v.m.filter(x => S.pj[x].activo !== false && !S.pj[x].enterrado), lider: v.lider, directo: v.directo, txt: (v.directo ? 'Lo formó el máster en ' : 'Entrenó unido en ') + sname(v.anio, v.est).toLowerCase() + '.' };
    const amo = v.directo ? amoDe(o.m, domas) : '';
    return amo ? Object.assign(o, { animales: true, amo, lider: amo, txt: o.txt + ' Lo manda ' + nombre(amo) + ', con Manejo de animales.' }) : o;
  }).filter(v => v.m.length > 1);
  const an = S.pj[id].tipo === 'Criatura' ? [] : [...domas.values()].filter(y => (y.por === id || y.domador === id) && y.cria && S.pj[y.cria]).map(y => y.cria);
  const todos = [id].concat(an), igual = o => o.directo && o.m.length === todos.length && todos.every(x => o.m.includes(x));
  // (the same ones already formed by hand: only that one is shown)
  if (an.length && !L.some(igual)) L.push({ k: 'animales', n: 'Sus animales domados', m: todos, lider: id, amo: id, animales: true, txt: 'Los manda como a un grupo entrenado, con Manejo de animales en lugar de Liderazgo («Reinos de Poder: La Magia», pág. 101).' });
  return L;
}
function cuenta(id) {
  const st = leeEst(id), ops = opciones(id), g = ops.find(o => o.k === st.g) || ops[0];
  if (!g) return null;
  const C = g.m.map(cifras), no = st.g === g.k ? st.no || [] : [], van = C.filter(c => !c.fuera && !no.includes(c.id));
  const elige = (x, def) => (van.some(c => c.id === x) ? x : van.some(c => c.id === def) ? def : (van[0] || {}).id);
  const lider = g.animales ? g.amo : elige(st.lider, g.lider), vang = elige(st.vang, g.animales ? (van.find(c => c.id !== g.amo) || {}).id : id);
  const L = g.animales ? habLevel(base(g.amo), 'Manejo de animales') : lider ? lid(lider) : 0, v = van.find(c => c.id === vang);
  const TOT = ['ini', 'ata', 'def', 'dan', 'agu'], dif = X => (X.length > 1 ? Math.max(...TOT.map(k => Math.max(...X.map(c => c[k])) - Math.min(...X.map(c => c[k])))) : 0);
  // (whoever leads animals may differ by more than five points: then it does not count as one of the group)
  const conAmo = g.animales && van.some(c => c.id === g.amo), fuera = conAmo && vang !== g.amo && dif(van) > 5 && dif(van.filter(c => c.id !== g.amo)) <= 5;
  const dentro = fuera ? van.filter(c => c.id !== g.amo) : van, n = g.animales ? dentro.filter(c => c.id !== g.amo).length : dentro.length, cabe = n <= L;
  const suma = dentro.filter(c => c.id !== vang).reduce((s, c) => s + c.hab, 0), bono = van.length > 1 && cabe ? Math.min(suma, 3 * L) : 0;
  return { st, ops, g, C, van, dentro, no, lider, vang, v, L, n, cabe, suma, bono, dif: dif(dentro), fuera, a: st.g === g.k || !st.g ? st.a || '' : '' };
}
/* for the combat moves (modocombate.js): what the group adds when this character is its vanguard: { a: 'ata' | 'def', v } or null */
const bonoDeGrupo = id => { const x = id && S.pj[id] ? cuenta(id) : null; return x && x.a && x.vang === id && x.bono ? { a: x.a, v: x.bono } : null; };

const icono = (k, cls) => { const s = h('span', { class: cls, 'aria-hidden': 'true' }); s.innerHTML = ICONOS[k] || ''; return s; };
/* the figure of someone with its malus, as it counts */
const vale = (c, k) => c[k] + (/ini|ata|def/.test(k) ? c.mal : 0);

/* the group as a party of a game: the formation (front, line and reserve; each one is dragged, or pressed and moved with its buttons), the totals as in
   the single combat, and the formulas with their figures */
function grupoCombate(id, alCambiar) {
  const box = h('section', { class: 'eq-sec gr-caja', 'aria-labelledby': 'gr-h' });
  let sel1 = '';   // the one pressed
  function pinta(foco) {
    const x = cuenta(id), cab = h('h3', { id: 'gr-h', class: 'sh-h', text: x ? x.g.n : 'Grupo entrenado' });
    if (!x) { box.replaceChildren(cab, h('p', { class: 'note', text: S.pj[id].tipo === 'Criatura' ? 'Sin grupo.' : 'Sin grupo. Se forma en una estación, con «Entrenar en grupo».' })); return; }
    const pon = o => { guardaEst(id, Object.assign({ g: x.g.k, no: x.no, lider: x.st.g === x.g.k ? x.st.lider : '', vang: x.vang, a: x.a }, o)); pinta(true); if (alCambiar) alCambiar(); };
    const mando = x.g.animales ? 'Manejo de animales' + (x.g.amo === id ? '' : ' de ' + nombre(x.g.amo)) : 'Liderazgo', dentro = c => x.van.includes(c), otro = z => (x.van.find(c => c.id !== z) || {}).id;
    // where someone goes: van (the front), fila (the line) or res (the reserve)
    const mueve = (z, a) => {
      const c = x.C.find(y => y.id === z);
      if (!c || c.fuera) return;
      sel1 = z;
      const no = x.no.filter(y => y !== z);
      if (a === 'van') pon({ no, vang: z });
      else if (a === 'fila') pon({ no, vang: x.vang === z ? otro(z) || z : x.vang });
      else pon({ no: no.concat(z), vang: x.vang === z ? otro(z) || '' : x.vang });
    };
    if (!x.C.some(c => c.id === sel1)) sel1 = x.vang || x.C[0].id;
    const carta = c => h('button', { type: 'button', class: 'fm-u' + (c.id === x.vang ? ' van' : '') + (c.fuera ? ' ko' : ''), 'data-id': c.id, 'aria-pressed': c.id === sel1 ? 'true' : 'false', draggable: c.fuera ? null : 'true',
      'aria-label': [c.n, c.id === x.vang ? 'vanguardia' : '', c.id === x.lider ? 'líder' : '', dentro(c) ? '' : 'en la reserva', c.fuera, 'Ataque ' + sgn(vale(c, 'ata')), 'Defensa ' + sgn(vale(c, 'def'))].filter(Boolean).join(', '),
      onclick: () => { sel1 = c.id; pinta(true); }, ondragstart: ev => { ev.dataTransfer.setData('text/plain', c.id); ev.dataTransfer.effectAllowed = 'move'; } }, [
      h('span', { class: 'fm-cara' }, [retratoPj(S.pj[c.id], 'fm-img'), c.id === x.lider ? icono('corona', 'fm-ins lider') : null, icono(c.ico, 'fm-ins arma'), c.her ? h('span', { class: 'fm-her', text: '−' + Math.abs(c.her) }) : null]),
      h('b', { text: c.n }),
      h('span', { class: 'fm-en', title: 'Fatiga: ' + c.fl + ' de ' + c.niv }, Array.from({ length: c.niv }, (_, i) => h('i', { class: i < c.niv - c.fl ? 'on' : null }))),
      h('span', { class: 'fm-cif' }, c.fuera ? [h('em', { text: c.fuera.split(':')[0] })] : [icono('espada', 'fm-m'), sgn(vale(c, 'ata')), icono('escudo', 'fm-m'), sgn(vale(c, 'def'))])]);
    const zona = (k, titulo, L, huecos) => {
      const z = h('div', { class: 'fm-zona fm-' + k }, [h('span', { class: 'fm-rot', text: titulo }), h('div', { class: 'fm-sitio' }, L.map(carta).concat(Array.from({ length: huecos }, () => h('span', { class: 'fm-hueco', 'aria-hidden': 'true' }))))]);
      z.addEventListener('dragover', ev => { ev.preventDefault(); z.classList.add('encima'); });
      z.addEventListener('dragleave', ev => { if (!z.contains(ev.relatedTarget)) z.classList.remove('encima'); });
      z.addEventListener('drop', ev => { ev.preventDefault(); z.classList.remove('encima'); mueve(ev.dataTransfer.getData('text/plain'), k); });
      return z;
    };
    const fila = x.van.filter(c => c.id !== x.vang), res = x.C.filter(c => !dentro(c)), tope = Math.min(6, x.L), N = [cab];
    if (x.ops.length > 1) N.push(field('Grupo', sel(x.ops.map(o => [o.k, o.n]), x.g.k, v => { guardaEst(id, { g: v }); sel1 = ''; pinta(); if (alCambiar) alCambiar(); })));
    // who fits: one mark for each fighter the leader can command
    N.push(h('div', { class: 'fm-mando' + (x.cabe ? '' : ' mal') }, [icono('corona', 'fm-m'), h('span', { text: mando }), h('span', { class: 'fm-pips', 'aria-hidden': 'true' }, Array.from({ length: Math.max(x.L, x.n) }, (_, i) => h('i', { class: i < x.n ? (i < x.L ? 'on' : 'de-mas') : null }))), h('b', { text: x.n + ' / ' + x.L })]));
    N.push(h('div', { class: 'fm-campo' }, [zona('van', 'Vanguardia', x.v ? [x.v] : [], x.v ? 0 : 1), zona('fila', 'Formación', fila, Math.max(fila.length ? 0 : 1, Math.min(5, tope - 1 - fila.length))), zona('res', 'Reserva', res, res.length ? 0 : 1)]));
    // the one pressed: its figures and where it can go
    const c = x.C.find(y => y.id === sel1), b = (t, k, fn) => h('button', { type: 'button', class: 'btn ghost', onclick: fn }, [icono(k, 'fm-m'), t]);
    N.push(h('div', { class: 'fm-ficha' }, [h('div', { class: 'fm-quien' }, [h('b', { text: c.n }), h('span', { text: c.arma + ' ' + c.hab })]),
      h('div', { class: 'fm-nums' }, [['Ini', 'ini'], ['Ata', 'ata'], ['Def', 'def'], ['Daño', 'dan'], ['Abs', 'agu']].map(([l, k]) => h('span', { class: c.mal && /ini|ata|def/.test(k) ? 'neg' : null }, [h('i', { text: l }), h('b', { text: sgn(vale(c, k)) })]))),
      h('div', { class: 'fm-ord' }, [c.fuera || c.id === x.vang ? null : b('Vanguardia', 'escudo', () => mueve(c.id, 'van')), c.fuera || (dentro(c) && c.id !== x.vang) || (c.id === x.vang && !fila.length) ? null : b('Formación', 'personas', () => mueve(c.id, 'fila')),
        x.g.animales || !dentro(c) || c.id === x.lider ? null : b('Líder (' + lid(c.id) + ')', 'corona', () => pon({ lider: c.id })), dentro(c) ? b('Reserva', 'tienda', () => mueve(c.id, 'res')) : null,
        c.id === id ? null : h('a', { class: 'btn ghost', href: '#pj--' + c.id + '--equipo' }, 'Ficha')].filter(Boolean))]));
    if (x.van.length < 2) { N.push(h('p', { class: 'note', text: 'Faltan luchadores: mínimo 2.' })); box.replaceChildren(...N); return; }
    // the totals of the group, as those of the single combat
    const v = x.v, T = k => vale(v, k) + (x.a === k ? x.bono : 0), golpes = x.dentro.length;
    const st = (l, val, s, cls, extra) => h('div', { class: 'eq-stat' + (cls ? ' ' + cls : '') }, [h('span', { text: l }), h('b', { text: val }), h('small', { text: s }), extra || null]);
    const con = (k, l) => st(l, sgn(T(k)), 'Vanguardia ' + sgn(vale(v, k)) + (x.a === k && x.bono ? ' · grupo +' + x.bono : ''), x.a === k && x.bono ? 'fm-on' : v.mal ? 'neg' : '',
      x.bono ? h('button', { type: 'button', class: 'btn ghost eq-esf-b', 'data-b': k, 'aria-pressed': x.a === k ? 'true' : 'false', onclick: () => { pon({ a: x.a === k ? '' : k }); const y = box.querySelector('[data-b="' + k + '"]'); if (y) y.focus(); } }, 'Bono +' + x.bono) : null);
    N.push(h('div', { class: 'eq-statblock fm-tot', role: 'group', 'aria-label': 'Totales del grupo' }, [st('Iniciativa', sgn(T('ini')), 'Vanguardia', v.mal ? 'neg' : ''), con('ata', 'Ataque'), con('def', 'Defensa'),
      st('Daño', sgn(T('dan')) + ' ×' + golpes, golpes + ' golpes'), st('Absorción', sgn(T('agu')), 'Vanguardia'), st('Bono', x.cabe ? '+' + x.bono : '—', x.cabe ? 'mín(' + x.suma + ', 3 × ' + x.L + ')' : mando + ' ' + x.L + ' < ' + x.n, x.cabe ? '' : 'neg')]));
    const F = [['Luchadores', '≤ ' + mando + ' y ≤ 6', x.n + ' ≤ ' + tope, x.cabe && x.dentro.length <= 6], ['Bono', 'mín(suma de habilidades de los demás, 3 × ' + mando + ')', 'mín(' + x.suma + ', ' + 3 * x.L + ') = ' + (x.cabe ? '+' + x.bono : 0), x.cabe],
      ['Ataque o Defensa', 'vanguardia + bono, a uno de los dos cada asalto', ['ata', 'def'].map(k => sgn(vale(v, k)) + ' + ' + x.bono + ' = ' + sgn(vale(v, k) + x.bono)).join(' o ')], ['Daño', '(Ventaja + Daño − Absorción rival) × luchadores', '(Ventaja ' + sgn(v.dan).replace(/^([+−-])/, '$1 ') + ' − Abs) × ' + golpes],
      ['Diferencia de totales', '≤ 5', x.dif + ' ≤ 5', x.dif <= 5], ['Defendidos', '≤ defensores', '≤ ' + golpes]];
    N.push(plegable(h('div', { class: 'mc-g fm-plg' }, [h('h4', { class: 'sh-rub', text: 'Fórmulas' }), h('dl', { class: 'fm-form' }, F.map(([n, f, r, ok]) => h('div', { class: ok === false ? 'mal' : null }, [h('dt', { text: n }), h('dd', { text: f }), h('dd', { class: 'fm-r' }, [r, ok == null ? null : h('span', { 'aria-label': ok ? 'se cumple' : 'no se cumple', text: ok ? ' ✓' : ' ✗' })])])))]), id, 'grupo-formulas', '.sh-rub', true));
    box.replaceChildren(...N);
    if (foco) { const y = box.querySelector('.fm-u[aria-pressed="true"]'); if (y) y.focus({ preventScroll: true }); }
  }
  pinta();
  return box;
}

export { amoDe, bonoDeGrupo, entrenadosJuntos, eventos, grupoCombate, grupoOps, grupoPanel, gruposDe, mejorHab, PX as PX_GRUPO, TIPO_GRUPO };
