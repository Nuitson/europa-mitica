/* La presentación como mesa común mientras hay una partida en curso (saga/estado.enCurso): la escena sigue en su sitio y, a un
   lado, un panel con «Personaje» (heridas y fatiga, tirar Característica + Habilidad, un hechizo o un movimiento de combate),
   «Tiradas» en vivo (saga/registrotiradas.js) y, del máster, «Máster» (tirar oculto, empezar combate, qué sale en pantalla).
   El combate compartido (saga/mesacombate.js) ocupa el sitio de la escena. El botón del ojo deja la pantalla limpia para la
   tele. En el móvil, la escena arriba y las pestañas debajo. Lo usa saga/presentacion.js; avisoPartida() pinta en el resto de
   la saga el «Partida en curso · Entrar», que abre la partida en una ventana aparte. */
import { h } from '../base.js';
import { CHARS, S } from './state.js';
import { calc, canCeremony, canWrite, castAura, ceremonialOn, entriesOf, esMio, estadoFisico, focoOn, habLevel, HER, isRitual, numv, pjCar, saveHurt, sgn, spellTotal } from './rules.js';
import { combate as combatePj, equipoDe } from './equipo.js';
import { panelCombate } from './modocombate.js';
import { tiraLanzamiento } from './magiaasist.js';
import { botonesPantalla, galeria, jugadoresMesa } from './galeria.js';
import { abre as abreQuien, elegido, mios as elegibles } from './mesaquien.js';
import { creaCombate } from './mesacombate.js';
import { panelTiradas, ponOculto, tirandoOculto } from './registrotiradas.js';
import { abreTirada, CAR_INI, partesHab, sumaVista } from './tirador.js';

const M = { root: null, panel: null, tabs: null, cuerpo: {}, tab: '', limpia: false, escena: false, combate: null, tiradas: null, ojo: null, ver: null, pj: '', firmaPj: '', firmaHur: '', firmaMov: '', firmaMas: '', hur: null, mov: null, car: '', tirada: null };
const master = () => S.owner === true && canWrite();
const enCurso = () => (S.estado && S.estado.enCurso && S.estado.enCurso.par) || '';

/* ---------- el aviso fijo en el resto de la saga */
// (viendo la saga como un jugador, otra ventana: una ya abierta como máster guarda su propia sesión y no cambiaría)
const ventana = () => { const v = window.EM_WEB && window.EM_WEB.vista; return 'em-presentacion' + (v ? '-' + v.id : ''); };
export function avisoPartida() {
  let a = document.getElementById('em-aviso-partida');
  const e = (S.estado && S.estado.enCurso) || null;
  if (!e || !e.par || (window.EM_WEB && window.EM_WEB.guest)) { if (a) a.remove(); return; }
  const n = (S.par && S.par[e.par] && S.par[e.par].n) || e.n || '';
  if (!a) {
    // in a window of its own: the page stays where it was (with the windows blocked, the link opens a tab)
    a = h('a', { id: 'em-aviso-partida', class: 'ms-aviso', href: '#presentacion', target: ventana(), rel: 'opener', onclick: ev => {
      const w = window.open(location.href.split('#')[0] + '#presentacion', ventana(), 'width=1280,height=760');
      if (w) { ev.preventDefault(); w.focus(); }
    } });
    document.body.appendChild(a);
  }
  if (a.dataset.n !== n) { a.dataset.n = n; a.replaceChildren(h('span', { class: 'ms-punto', 'aria-hidden': 'true' }), h('span', { class: 'ms-aviso-t', text: 'Partida en curso' + (n ? ': ' + n : '') }), h('b', { text: 'Entrar' })); }
}

/* ---------- montar y desmontar */
function monta(root) {
  M.root = root;
  if (!M.tab) M.tab = master() ? 'tir' : 'pj';
  M.combate = creaCombate();
  root.querySelector('.pres-main').appendChild(M.combate.el);
  const nombres = [['pj', 'Personaje'], ['com', 'Combate'], ['tir', 'Tiradas'], ['mas', 'Máster']];
  M.tabs = h('div', { class: 'ms-tabs', role: 'tablist' }, nombres.map(([k, t]) => h('button', { type: 'button', role: 'tab', 'data-k': k, class: 'ms-tab ms-tab-' + k, onclick: () => pestana(k) }, t)));
  M.tiradas = panelTiradas(() => M.limpia);
  M.cuerpo = { pj: h('div', { class: 'ms-c' }), tir: h('div', { class: 'ms-c' }, M.tiradas.el), mas: h('div', { class: 'ms-c' }) };
  M.panel = h('div', { class: 'ms-panel' }, [M.tabs, M.cuerpo.pj, M.cuerpo.tir, M.cuerpo.mas]);
  root.appendChild(M.panel);
  M.ver = h('button', { type: 'button', class: 'seg', hidden: true, onclick: () => { M.escena = !M.escena; vista(); } });
  M.ojo = h('button', { type: 'button', class: 'seg ms-ojo-b', title: 'Pantalla limpia: sin controles, para la tele', onclick: () => { M.limpia = !M.limpia; M.combate.pinta(M.limpia); M.tiradas.pinta(); vista(); root.dispatchEvent(new CustomEvent('em:limpia')); } });
  root.querySelector('.pres-barra').prepend(M.ver, M.ojo);
  M.combate.alCambiar(abre => { if (abre) { M.escena = false; if (M.tab === 'mas') M.tab = 'tir'; } vista(); if (M.tab === 'mas' && master()) pintaMaster(); });
}
export function desmontaMesa() {
  if (!M.root) return;
  if (M.combate) { M.combate.suelta(); M.combate.el.remove(); }
  if (M.tiradas) M.tiradas.suelta();
  if (M.panel) M.panel.remove();
  if (M.ver) { M.ver.remove(); M.ojo.remove(); }
  M.root.classList.remove('con-mesa', 'limpia', 'en-combate', 'tab-com');
  Object.assign(M, { root: null, panel: null, tabs: null, cuerpo: {}, combate: null, tiradas: null, ojo: null, ver: null, pj: '', firmaPj: '', firmaHur: '', firmaMov: '', firmaMas: '', hur: null, mov: null, tirada: null, escena: false });
}
// the clean screen, for whoever watches the table (saga/presentacion.js): no hidden notes on it
export const pantallaLimpia = () => !!M.root && M.limpia;
function pestana(k) {
  M.tab = k;
  M.escena = k !== 'com' && window.matchMedia('(max-width: 760px)').matches;
  if (k === 'com') M.escena = false;
  pintaPanel(); vista();
}
/* qué se ve, según la pestaña, el combate y la pantalla limpia */
function vista() {
  if (!M.root) return;
  const com = M.combate.activo(), movil = window.matchMedia('(max-width: 760px)').matches;
  if (!com && M.tab === 'com') M.tab = 'tir';
  const enCombate = com && (movil && !M.limpia ? M.tab === 'com' : !M.escena);
  M.combate.el.hidden = !enCombate;
  M.root.classList.toggle('en-combate', enCombate);
  M.root.classList.toggle('tab-com', enCombate && movil && !M.limpia);
  M.root.classList.toggle('limpia', M.limpia);
  M.ver.hidden = !com || (movil && !M.limpia);
  M.ver.textContent = M.escena ? 'Ver el combate' : 'Ver la escena';
  M.ojo.textContent = M.limpia ? '👁 Controles' : '👁 Pantalla limpia';
  M.ojo.setAttribute('aria-pressed', String(M.limpia));
  [...M.tabs.children].forEach(b => {
    b.setAttribute('aria-selected', String(b.dataset.k === M.tab));
    b.hidden = (b.dataset.k === 'com' && !com) || (b.dataset.k === 'mas' && !master());
  });
  ['pj', 'tir', 'mas'].forEach(k => { M.cuerpo[k].hidden = M.tab !== k; });
}

/* se llama en cada repintado de la presentación; activa: hay partida en curso y se puede ver */
export function pintaMesa(root, activa) {
  if (!activa) { desmontaMesa(); return; }
  if (!M.root) monta(root);
  M.root.classList.add('con-mesa');
  M.combate.pinta(M.limpia);
  M.tiradas.pinta();
  pintaPanel();
  vista();
}
function pintaPanel() {
  if (M.tab === 'pj') pintaPersonaje();
  if (M.tab === 'mas' && master()) pintaMaster();
}

/* ---------- Máster */
function pintaMaster() {
  const g = galeria(), com = M.combate.activo();
  const f = JSON.stringify([com, tirandoOculto(), g.items.map(x => [x.id, x.n, x.pi, x.pn, x.pm, (x.fotos || []).length])]);
  if (f === M.firmaMas) return;
  M.firmaMas = f;
  const oculto = h('input', { type: 'checkbox', checked: tirandoOculto() ? true : null, onchange: ev => { ponOculto(ev.target.checked); M.firmaMas = ''; } });
  M.cuerpo.mas.replaceChildren(
    h('label', { class: 'chk' }, [oculto, h('span', { text: 'Tirar oculto (los jugadores no ven mis tiradas)' })]),
    com ? h('p', { class: 'fh', text: 'Hay un combate en marcha.' }) : h('button', { type: 'button', class: 'btn', onclick: () => M.combate.empezar() }, '⚔ Empezar combate'),
    h('h4', { class: 'ms-h', text: 'En la pantalla' }),
    g.items.length ? h('ul', { class: 'ms-escena' }, g.items.map(x => h('li', null, [h('span', { text: x.n }), botonesPantalla(x, x)])))
      : h('p', { class: 'fh', text: 'La galería de la sesión está vacía: añade personajes y lugares desde la partida.' }));
}

/* ---------- Personaje */
function mios() {
  if (master()) return jugadoresMesa(galeria().pres);
  return Object.keys(S.pj || {}).filter(id => { const p = S.pj[id]; return p && !p.pnj && p.tipo !== 'Criatura' && p.porElegir !== true && esMio(id); })
    .map(id => Object.assign({ _id: id }, S.pj[id])).sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));
}
function pintaPersonaje() {
  const L = mios(), box = M.cuerpo.pj;
  if (!L.length) { M.firmaPj = ''; box.replaceChildren(h('p', { class: 'fh', text: master() ? 'No hay personajes de jugadores en la partida.' : 'Todavía no llevas ningún personaje.' })); return; }
  const mio = master() ? '' : elegido(), varios = !master() && elegibles().length > 1;
  if (mio && L.some(p => p._id === mio)) M.pj = mio;
  if (!L.some(p => p._id === M.pj)) { try { M.pj = localStorage.getItem('em:mesa-pj') || ''; } catch (e) { M.pj = ''; } if (!L.some(p => p._id === M.pj)) M.pj = L[0]._id; }
  const id = M.pj, pj = S.pj[id];
  const c = calc(pj, entriesOf(id));
  const f = JSON.stringify([id, varios, L.map(p => p._id + p.nombre), (pj.hechizos || []).map(s => s.n), (c.hab || []).map(x => x.n), pj.car]);
  if (f !== M.firmaPj) {
    M.firmaPj = f; M.firmaHur = ''; M.firmaMov = '';
    M.hur = h('div', { class: 'ms-hur' });
    M.mov = h('details', { class: 'ms-mov' }, [h('summary', { text: 'Movimientos de combate' }), h('div')]);
    M.mov.addEventListener('toggle', () => pintaMovimientos());
    // the player changes character in the selector (saga/mesaquien.js); the master, in the list
    const quien = varios ? h('button', { type: 'button', class: 'ms-quien ms-quien-b', 'aria-haspopup': 'dialog', title: 'Cambiar de personaje', onclick: () => abreQuien() }, pj.nombre + ' ▾')
      : master() && L.length > 1 ? h('select', { 'aria-label': 'Mi personaje', class: 'ms-quien', 'data-dd': 'pj', onchange: ev => { M.pj = ev.target.value; try { localStorage.setItem('em:mesa-pj', M.pj); } catch (e) { /* da igual */ } pintaPersonaje(); } }, L.map(p => h('option', { value: p._id, selected: p._id === id ? true : null, text: p.nombre })))
      : h('b', { class: 'ms-quien', text: pj.nombre });
    box.replaceChildren(quien, M.hur, tirada(id), hechizo(id, c) || '', M.mov);
  }
  if (M.tirada) M.tirada();
  pintaHeridas();
  pintaMovimientos();
}
function pintaHeridas() {
  const id = M.pj, pj = S.pj[id];
  if (!pj || !M.hur) return;
  const e = estadoFisico(pj), puede = canWrite() && esMio(id), con = Array.isArray(pj.contusiones) ? pj.contusiones : [];
  const f = JSON.stringify([id, pj.heridas, pj.fatiga, con, puede]);
  if (f === M.firmaHur) return;
  M.firmaHur = f;
  const pon = (k, d) => { const p = S.pj[id]; const w = Object.assign({}, p.heridas || {}); w[k] = Math.max(0, numv(w[k]) + d); saveHurt(id, { heridas: w }); pintaHeridas(); };
  const fat = d => { const x = estadoFisico(S.pj[id]); saveHurt(id, { fatiga: Math.max(0, Math.min(x.tr.length - 1, x.fl + d)) }); pintaHeridas(); };
  const paso = (nombre, valor, menos, mas) => h('div', { class: 'ms-paso' }, [h('span', { text: nombre }),
    puede ? h('button', { type: 'button', 'aria-label': 'Menos: ' + nombre, onclick: menos }, '−') : null, h('b', { text: String(valor) }),
    puede ? h('button', { type: 'button', 'aria-label': 'Más: ' + nombre, onclick: mas }, '+') : null]);
  M.hur.replaceChildren(
    ...HER.map(x => paso(x[1], e.n(x[0]), () => pon(x[0], -1), () => pon(x[0], 1))),
    paso('Fatiga · ' + e.tr[e.fl].n, e.fl, () => fat(-1), () => fat(1)),
    h('p', { class: 'fh', text: e.fuera || (e.total ? 'Penalización ' + sgn(e.total) : 'Sin penalización') }));
}
/* como en la ficha: se elige la Característica y se pulsa el total de una Habilidad, que abre el lanzador (tirador.js) */
function tirada(id) {
  const cars = h('div', { class: 'ms-cars', role: 'group', 'aria-label': 'Característica' }), lista = h('ul', { class: 'ms-habs' });
  let firma = '';
  const pinta = () => {
    const pj = S.pj[id];
    if (!pj) return;
    const c = calc(pj, entriesOf(id)), car = pjCar(pj);
    const L = [''].concat((c.hab || []).filter(x => x.cat !== 'Reputaciones').map(x => x.n).sort((a, b) => a.localeCompare(b, 'es')))
      .map(n => [n, M.car ? sumaVista(partesHab(pj, c, M.car, n)) : n ? habLevel(c, n) : null]).filter(x => x[1] != null);
    const f = JSON.stringify([M.car, car, L]);
    if (f === firma) return;
    firma = f;
    cars.replaceChildren(...CHARS.map(n => h('button', { type: 'button', class: 'hab-car', title: n + ' ' + sgn(numv(car[n])), 'aria-label': n + ' ' + sgn(numv(car[n])), 'aria-pressed': String(M.car === n),
      onclick: () => { M.car = M.car === n ? '' : n; pinta(); const b = [...cars.children][CHARS.indexOf(n)]; if (b) b.focus(); } }, CAR_INI[n])));
    lista.replaceChildren(...L.map(([n, v]) => h('li', null, M.car ? h('button', { type: 'button', onclick: () => abreTirada(id, M.car, n) }, [h('span', { text: n || 'Solo ' + M.car }), h('b', { text: sgn(v) })])
      : h('div', null, [h('span', { text: n }), h('b', { text: String(v) })]))));
  };
  pinta();
  M.tirada = pinta;
  return h('section', { class: 'ms-sec' }, [h('h4', { class: 'ms-h', text: 'Tirada' }), cars, lista]);
}
function hechizo(id, c) {
  const hz = S.pj[id].hechizos || [];
  if (!hz.length) return null;
  const s = h('select', { 'aria-label': 'Hechizo', 'data-dd': 'hechizo-n' }, hz.map((x, i) => h('option', { value: String(i), text: x.n + (x.nivel ? ' (' + x.nivel + ')' : '') })));
  const calma = h('input', { type: 'checkbox' }), out = h('div', { 'aria-live': 'polite' });
  const go = h('button', { type: 'button', class: 'btn', onclick: () => {
    const p = S.pj[id], cc = calc(p, entriesOf(id)), x = (p.hechizos || [])[Number(s.value)];
    if (!x) return;
    if (estadoFisico(p).muerto) { out.textContent = 'Está muerto: no puede lanzar.'; return; }
    const tot = spellTotal(p, cc, x, castAura(p, cc), ceremonialOn() && canCeremony(cc), focoOn(p));
    if (tot == null) { out.textContent = 'El hechizo no tiene Técnica y Forma.'; return; }
    out.replaceChildren(tiraLanzamiento({ pj: p, id: id, c: cc, x: x, punt: tot, ritual: isRitual(x), calma: calma.checked }));
  } }, 'Lanzar');
  return h('section', { class: 'ms-sec' }, [h('h4', { class: 'ms-h', text: 'Hechizo' }), h('div', { class: 'ms-fila' }, [s, h('label', { class: 'chk' }, [calma, h('span', { text: 'con calma' })]), go]), out]);
}
function pintaMovimientos() {
  const id = M.pj, pj = S.pj[id];
  if (!pj || !M.mov || !M.mov.open) return;
  const f = JSON.stringify([id, pj.heridas, pj.fatiga, pj.contusiones, pj.equipo]);
  if (f === M.firmaMov) return;
  M.firmaMov = f;
  try {
    const c = calc(pj, entriesOf(id)), eq = equipoDe(pj);
    M.mov.lastChild.replaceChildren(panelCombate({ id: id, pj: pj, c: c, eq: eq, cb: combatePj(pj, c, eq), mago: Object.values(c.arts || {}).some(v => v > 0) }));
  } catch (e) { M.mov.lastChild.replaceChildren(h('p', { class: 'fh', text: 'No se han podido calcular sus movimientos: míralos en su ficha.' })); }
}
