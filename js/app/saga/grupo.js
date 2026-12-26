/* El grupo entrenado (libro básico, «Combate», págs. 255-256; con «Lords of Men», págs. 133-134, su entrenamiento acelerado):
   - Entrenar en grupo, una actividad de la estación: quienes pasan una estación juntos mejorando habilidades de combate forman desde entonces un grupo
     entrenado. La organiza uno (avance/{id}.grupo = { id, n, m: [ids, también él], lider, rapido?: { t, tot, ok, pifia } }) y los demás llevan en la suya
     { id, n, de: quien la organiza }. De los apuntados solo cuentan los que esa estación mejoran de verdad una Habilidad de combate, con esta actividad
     o con otra (práctica, entrenador…). A quienes lleva el mismo jugador y no tienen estación se la apunta al guardar (grupoOps).
   - En «Combate y equipo», el cuadro del grupo: quiénes luchan, la vanguardia, el líder y el bono, y las reglas. También con los animales domados
     (doma.js), que manda con Manejo de animales («Reinos de Poder: La Magia», pág. 101). Lo elegido se recuerda en esta pestaña del navegador.
   Los grupos no se escriben en ningún otro sitio: salen de las estaciones (eventos). */
import { h } from '../base.js';
import { S, tkey } from './state.js';
import { field, inp, sel, stamp } from './core.js';
import { calc, curSeason, entriesOf, esMio, estadoFisico, habCanon, habLevel, multPx, numv, pjCar, sgn, skey, sname, traitLevel } from './rules.js';
import { efectosDe } from './virtudesjuego.js';
import { combate, equipoDe, HABS } from './equipo.js';
import { estres } from './combate.js';
import { cajaDado, dadosDe, lee } from './crepcomun.js';
import { domasHasta } from './doma.js';
import { reglaOf } from './reglasoficiales.js';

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
  return out.sort((p, q) => skey(p.anio, p.est) - skey(q.anio, q.est));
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
  const deAhora = () => eventos().filter(v => v.anio === a() && v.est === e() && v.org !== pjId);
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
          redraw();
        };
        nodos.push(h('details', { open: w.rapido ? true : null }, [h('summary', { text: 'Entrenamiento acelerado (Lords of Men, pág. 133)' }), fh('El grupo tarda la estación entera. El líder puede acortarla con una tirada; si falla, se tarda lo de siempre, y si pifia, la estación no sirve para formar el grupo. La experiencia es la misma.'),
          h('div', { class: 'fld-row' }, [field('En cuánto tiempo', sel(ENTRENA.map((x, i) => [String(i), x[1] + ' (Dificultad ' + x[0] + ')']), String(t), v => { w.t = Number(v); w.rapido = null; redraw(); })), cajaDado(F, 'd', 'Tu dado (opcional)', 'p. ej. 7'), h('button', { type: 'button', class: 'btn ghost', onclick: tira }, w.rapido ? 'Volver a tirar' : 'Tirar')]),
          w.rapido ? h('p', { class: w.rapido.ok ? 'lab-ok' : 'note', text: (w.rapido.txt ? w.rapido.txt + ': ' : '') + (w.rapido.ok ? 'el grupo queda entrenado en ' + String(w.rapido.t).toLowerCase() + '.' : w.rapido.pifia ? 'pifia, esta estación no forma el grupo.' : 'falla, el grupo queda entrenado al terminar la estación.') }) : null].filter(Boolean)));
      }
    }
    nodos.push(h('details', {}, [h('summary', { text: 'Grupos entrenados (libro básico, pág. 256)' }), fh(R.entrenados[0]), fh('Los PX son los de la práctica (normalmente ' + PX + ') y van a una habilidad de combate: Pelea, Un arma, Arma grande, Arco o Arrojadiza. Con un entrenador, cada uno elige «Entrenarse con un entrenador», y también cuenta para el grupo.')]));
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
/* the text of the book (Ars Magica 5, Holocubierta, págs. 255-256) */
const R = {
  grupos: ['Los combates en Ars Magica se producen normalmente entre grupos, no entre individuos, ya que no se puede garantizar que un jugador maneje solo a un personaje. Por tanto, los combatientes pueden dividirse en grupos. Los grupos se crean a propósito de un combate, y pueden contener de uno a seis personajes.',
    'Todos los miembros de un grupo deben tener puntuaciones similares en las habilidades. Esto significa que ningún Total de Combate puede variar por más de cinco puntos. Es decir, para cada Total de Combate, el mejor miembro del grupo no podrá superar por más de cinco puntos al peor miembro del grupo. Este requisito solo se aplica cuando se crea el grupo; las heridas y otras penalizaciones recibidas durante el combate no fuerzan al grupo a desintegrarse, a menos que el líder o la vanguardia queden incapacitados.',
    'Todo grupo cuenta con una vanguardia, representada por el personaje que se llevará la peor parte en el combate. Los grupos entrenados también tienen un líder, que puede, o no, ser la misma persona que quien representa la vanguardia. El líder y la vanguardia solo podrán ser sustituidos cuando el grupo no se encuentre combatiendo, aunque para este propósito, cualquier asalto en el que los miembros del grupo no ataquen, ni sean atacados, será suficiente para hacer el intercambio. Este tiempo será también suficiente como para aumentar el número de individuos de un grupo, o para dividirlo.',
    'Si la vanguardia o el líder son asesinados, o resultan incapacitados, el grupo se fraccionará en individuos. Podrán constituir un nuevo grupo en un asalto, siempre y cuando no estén combatiendo.'],
  dano: ['Cuando un grupo inflige daño, este se calcula en la secuencia de combate y se inflige tantas veces como combatientes haya en el grupo; cada miembro del grupo golpea una vez. Los golpes se deberán dividir lo más equitativamente posible entre los miembros del grupo enemigo. La vanguardia siempre tendrá que recibir, al menos, tantos golpes como cada uno de los demás miembros del grupo.',
    'Las penalizaciones por heridas que tenga la vanguardia se aplicarán a las estadísticas del grupo, aunque los demás miembros seguirán aportando su bono (independientemente de las heridas que tengan) hasta que queden incapacitados.'],
  no: ['Los grupos no entrenados están constituidos por un número de personajes de un mismo bando y con aproximadamente las mismas capacidades marciales. Designa un personaje como la vanguardia. Las estadísticas de combate son las del personaje que asumió ser la vanguardia.'],
  entrenados: ['Son un conjunto de personajes que se han entrenado para luchar juntos. Se considera que un grupo ha sido entrenado para luchar unido si sus componentes han pasado juntos al menos una estación mejorando habilidades de combate, es decir, entrenando a la vez en un mismo sitio (por ejemplo, el pasado verano en el patio de la alianza de los personajes).',
    'Un grupo entrenado tiene tanto un líder como una vanguardia. Puede ser, o no, la misma persona. El líder organiza el grupo, mientras que la vanguardia lleva el peso del combate.',
    'El número máximo de luchadores que puede formar el grupo es igual a la puntuación de Liderazgo del líder. Si el grupo supera ese número, se debe tratar como un grupo no entrenado, como se indica más arriba, ya que el líder se ve incapaz de coordinarlos a todos.',
    'Las estadísticas de combate del grupo son las mismas que las de la vanguardia.',
    'Los otros miembros del grupo generan un bono igual a la suma de sus habilidades de combate, limitado a la puntuación de Liderazgo del líder multiplicada por tres. Por lo tanto, si el líder del grupo tiene una puntuación de 3 en Liderazgo, el bono no podrá ser mayor de 9. Este bono puede ser aplicado al Ataque o la Defensa, pero solo a uno de los dos. El grupo puede elegir aplicarlo a uno u otro cada asalto de combate.'],
  def: ['Uno o más personajes están siendo defendidos por uno o más personajes. Trata a los defensores como un grupo del tipo apropiado. El personaje defendido solo podrá ser herido si los defensores pifian o quedan incapacitados. El caso más frecuente es un magus defendido por uno o dos grogs, conocidos como sus «grogs escudo». El personaje que está siendo defendido no es parte del grupo defensor, y por tanto sus habilidades no tienen por qué equipararse a las de los demás. El grupo defensor podrá seguir llevando a cabo cualquier acción de combate.',
    'El número de personajes defendidos no puede superar al número de defensores.']
};
const reglas = () => h('details', { class: 'gr-reglas' }, [h('summary', { text: 'Reglas de los grupos (libro básico, págs. 255-256)' })].concat(
  [['Grupos entrenados', R.entrenados], ['Grupos', R.grupos], ['Daño del grupo', R.dano], ['Grupos no entrenados', R.no], ['Defensores', R.def]].flatMap(([t, L]) => [h('h4', { class: 'sh-rub', text: t })].concat(L.map(x => h('p', { text: x })))),
  [h('p', { class: 'fh', text: 'Texto de «Ars Magica, quinta edición» (Atlas Games; edición española de Holocubierta), licencia CC BY-SA 4.0.' })],
  reglaOf('lom-lider') || reglaOf('lom-moral') ? [h('p', null, ['Con las nuevas reglas oficiales de «Lords of Men»: ', h('a', { href: '#lords-of-men--e-grupos', text: 'entrenamiento acelerado y mando' }), ' y ', h('a', { href: '#lords-of-men--e-moral', text: 'moral y disciplina' }), '. Sus tiradas están en «Mandar un grupo», al encender «Combate».'])] : []));

const CL = id => 'em:grupo-combate:' + id;
const leeEst = id => { try { return JSON.parse(sessionStorage.getItem(CL(id))) || {}; } catch (e) { return {}; } };
const guardaEst = (id, x) => { try { sessionStorage.setItem(CL(id), JSON.stringify(x)); } catch (e) { /* sin memoria: dura lo que la página */ } };
/* the figures of someone in the group, with the wounds and fatigue apart (mal): of a creature, those of its first attack */
function cifras(id) {
  const p = Object.assign({ _id: id }, S.pj[id]), f = estadoFisico(p), c = base(id);
  const o = { id, n: p.nombre, fuera: f.fuera || (f.muerto ? 'Muerto' : ''), mal: numv(f.total) };
  if (p.tipo === 'Criatura') {
    const k = p.criatura || {}, a = (k.ataques || [])[0] || {}, hab = (k.habilidades || []).find(x => tkey(habCanon(x.n)) === 'pelea');
    return Object.assign(o, { ini: numv(a.ini), ata: numv(a.ata), def: numv(a.def), dan: numv(a.dan), agu: numv(k.aguante), hab: hab ? numv(hab.v) : 0, arma: a.n || 'sin ataques' });
  }
  const cb = combate(p, c, equipoDe(p)), m = cb.mano;
  return Object.assign(o, { ini: m.ini, ata: numv(m.ata), def: m.def, dan: numv(m.dan), agu: cb.soak, hab: numv(m.hab), arma: m.w.n || m.w.t });
}
/* the groups it can fight in: the trained ones and its tamed animals that have a sheet */
function opciones(id) {
  const L = gruposDe(id).map(v => ({ k: v.id + '-' + v.anio + '-' + v.est, n: v.n, m: v.m.filter(x => S.pj[x].activo !== false && !S.pj[x].enterrado), lider: v.lider, txt: 'Entrenó unido en ' + sname(v.anio, v.est).toLowerCase() + '.' })).filter(v => v.m.length > 1);
  const an = S.pj[id].tipo === 'Criatura' ? [] : [...domasHasta(skey(...curSeason())).values()].filter(y => (y.por === id || y.domador === id) && y.cria && S.pj[y.cria]).map(y => y.cria);
  if (an.length) L.push({ k: 'animales', n: 'Sus animales domados', m: [id].concat(an), lider: id, animales: true, txt: 'Los manda como a un grupo entrenado, con Manejo de animales en lugar de Liderazgo («Reinos de Poder: La Magia», pág. 101).' });
  return L;
}
function cuenta(id) {
  const st = leeEst(id), ops = opciones(id), g = ops.find(o => o.k === st.g) || ops[0];
  if (!g) return null;
  const C = g.m.map(cifras), no = st.g === g.k ? st.no || [] : [], van = C.filter(c => !c.fuera && !no.includes(c.id));
  const elige = (x, def) => (van.some(c => c.id === x) ? x : van.some(c => c.id === def) ? def : (van[0] || {}).id);
  const lider = g.animales ? id : elige(st.lider, g.lider), vang = elige(st.vang, g.animales ? (van.find(c => c.id !== id) || {}).id : id);
  const L = g.animales ? habLevel(base(id), 'Manejo de animales') : lider ? lid(lider) : 0, v = van.find(c => c.id === vang);
  const TOT = ['ini', 'ata', 'def', 'dan', 'agu'], dif = X => (X.length > 1 ? Math.max(...TOT.map(k => Math.max(...X.map(c => c[k])) - Math.min(...X.map(c => c[k])))) : 0);
  // (whoever leads animals may differ by more than five points: then it does not count as one of the group)
  const amo = g.animales && van.some(c => c.id === id), fuera = amo && vang !== id && dif(van) > 5 && dif(van.filter(c => c.id !== id)) <= 5;
  const dentro = fuera ? van.filter(c => c.id !== id) : van, n = g.animales ? dentro.filter(c => c.id !== id).length : dentro.length, cabe = n <= L;
  const suma = dentro.filter(c => c.id !== vang).reduce((s, c) => s + c.hab, 0), bono = van.length > 1 && cabe ? Math.min(suma, 3 * L) : 0;
  return { st, ops, g, C, van, dentro, no, lider, vang, v, L, n, cabe, suma, bono, dif: dif(dentro), fuera, a: st.g === g.k || !st.g ? st.a || '' : '' };
}
/* for the combat moves (modocombate.js): what the group adds when this character is its vanguard: { a: 'ata' | 'def', v } or null */
const bonoDeGrupo = id => { const x = id && S.pj[id] ? cuenta(id) : null; return x && x.a && x.vang === id && x.bono ? { a: x.a, v: x.bono } : null; };

function grupoCombate(id, alCambiar) {
  const box = h('section', { class: 'eq-sec gr-caja', 'aria-labelledby': 'gr-h' });
  function pinta() {
    const x = cuenta(id), cab = h('h3', { id: 'gr-h', class: 'sh-h', text: 'Grupo entrenado' });
    if (!x) { box.replaceChildren(cab, h('p', { class: 'note', text: S.pj[id].tipo === 'Criatura' ? 'No forma parte de ningún grupo entrenado.' : 'Todavía no ha entrenado con ningún grupo. Se forma pasando una estación juntos: en sus estaciones, «Entrenar en grupo».' }), reglas()); return; }
    const pon = o => { guardaEst(id, Object.assign({ g: x.g.k, no: x.no, lider: x.lider, vang: x.vang, a: x.a }, o)); pinta(); if (alCambiar) alCambiar(); };
    const N = [cab];
    N.push(x.ops.length > 1 ? field('Grupo', sel(x.ops.map(o => [o.k, o.n]), x.g.k, v => { guardaEst(id, { g: v }); pinta(); if (alCambiar) alCambiar(); })) : h('p', null, h('b', { text: '«' + x.g.n + '»' })), fh(x.g.txt));
    N.push(h('div', { class: 'tw' }, h('table', { class: 'gr-tabla' }, [h('thead', null, h('tr', null, ['Lucha', 'Quién', 'Arma y habilidad', 'Ini', 'Ata', 'Def', 'Daño', 'Absorción'].map(t => h('th', { scope: 'col', text: t })))),
      h('tbody', null, x.C.map(c => h('tr', { class: c.id === x.vang ? 'on' : null }, [h('td', null, h('input', { type: 'checkbox', 'aria-label': 'Lucha ' + c.n, disabled: c.fuera ? true : null, checked: x.van.includes(c) ? true : null, onchange: ev => pon({ no: ev.target.checked ? x.no.filter(z => z !== c.id) : x.no.concat(c.id) }) })),
        h('th', { scope: 'row' }, [h('a', { href: '#pj--' + c.id + '--equipo', text: c.n }), h('small', { text: ' ' + [c.id === x.lider ? 'líder' : '', c.id === x.vang ? 'vanguardia' : '', c.fuera].filter(Boolean).join(', ') })]),
        h('td', { text: c.arma + ' ' + c.hab })].concat(['ini', 'ata', 'def', 'dan', 'agu'].map(k => h('td', { class: 'num', text: sgn(c[k] + (/ini|ata|def/.test(k) ? c.mal : 0)) }))))))])));
    if (x.van.length < 2) N.push(h('p', { class: 'note', text: 'Marca al menos a dos para luchar en grupo.' }));
    else {
      const op = L => L.map(c => [c.id, c.n]);
      N.push(h('div', { class: 'fld-row' }, [field('Vanguardia', sel(op(x.van), x.vang, v => pon({ vang: v }))), x.g.animales ? null : field('Líder', sel(x.van.map(c => [c.id, c.n + ' · Liderazgo ' + lid(c.id)]), x.lider, v => pon({ lider: v }))),
        field('Bono del grupo este asalto', sel([['', 'Sin aplicar'], ['ata', 'Al Ataque'], ['def', 'A la Defensa']], x.a, v => pon({ a: v })))].filter(Boolean)));
      const v = x.v, T = k => v[k] + (/ini|ata|def/.test(k) ? v.mal : 0) + (x.a === k ? x.bono : 0), habMando = x.g.animales ? 'Manejo de animales' : 'Liderazgo';
      N.push(h('p', { class: 'lab-ok gr-total', 'aria-live': 'polite' }, [h('b', { text: 'El grupo lucha con las cifras de ' + v.n + ': ' }), 'Iniciativa ' + sgn(T('ini')) + ', Ataque ' + sgn(T('ata')) + ', Defensa ' + sgn(T('def')) + ', Daño ' + sgn(T('dan')) + ', Absorción ' + sgn(T('agu')) + (x.bono ? '. Bono del grupo: +' + x.bono + (x.a ? ', ya sumado ' + (x.a === 'ata' ? 'al Ataque' : 'a la Defensa') : ', al Ataque o a la Defensa') : '') + '. Si acierta, su daño se aplica ' + x.dentro.length + ' veces.']));
      if (x.cabe) N.push(fh('Bono: las habilidades de combate de los demás suman ' + x.suma + '; como máximo, 3 × ' + habMando + ' ' + x.L + ' = ' + 3 * x.L + '.'));
      const av = [];
      if (!x.cabe) av.push(habMando + ' ' + x.L + ' coordina hasta ' + x.L + ' y luchan ' + x.n + ': cuentan como un grupo no entrenado, sin bono.');
      if (x.dentro.length > 6) av.push('Un grupo tiene seis personajes como mucho.');
      if (x.dif > 5) av.push('Sus Totales de Combate se llevan hasta ' + x.dif + ' puntos, y para formar un grupo no pueden pasar de cinco. Desmarca a quien se aleje o cambia de arma.');
      if (x.fuera) av.push(nombre(id) + ' los manda, pero sus totales se alejan más de cinco puntos: no cuenta como uno más del grupo.');
      if (av.length) N.push(h('ul', { class: 'lab-warn' }, av.map(t => h('li', { text: t }))));
    }
    N.push(reglas());
    box.replaceChildren(...N);
  }
  pinta();
  return box;
}

export { bonoDeGrupo, entrenadosJuntos, grupoCombate, grupoOps, grupoPanel, gruposDe, mejorHab, PX as PX_GRUPO, TIPO_GRUPO };
