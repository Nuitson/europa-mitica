/* «Combinar tarjetas» (solo el máster), en Personajes, Grogs y PNJ: se eligen tarjetas y se pone al instante «domado por» o «grupo entrenado», sin
   estaciones. Se guarda en saga/estado.lazos = { domas: { [cria]: { por, leal, anio, est } }, grupos: [{ id, n, m, lider, anio, est }] }; lo leen
   domasHasta (rules.js; el servidor, criasDomadas) y eventos (grupo.js). La selección se conserva al pasar entre las tres páginas */
import { h } from '../base.js';
import { S } from './state.js';
import { calc, canWrite, currentRaw, curSeason, domasHasta, entriesOf, habLevel, porElegir, skey } from './rules.js';
import { ICONOS } from './iconos.js';
import { lealDe } from './doma.js';
import { amoDe, eventos } from './grupo.js';
import { writeEstado } from './seasons.js';

const PAGINAS = ['personajes', 'grogs', 'pnj'], TARJETAS = 'a.pj-card, .pj-crias a';
const elegidas = new Set();
let activo = false, guardando = false, cont = null, boton = null, barra = null;

const nombre = id => (S.pj[id] && S.pj[id].nombre) || 'Alguien';
const y_ = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1] : L[0] || '');
const esCria = id => S.pj[id].tipo === 'Criatura';
const vale = id => !!S.pj[id] && !S.pj[id].enterrado && !porElegir(S.pj[id]);
const master = () => S.owner === true && canWrite();
const lazos = () => (S.estado && S.estado.lazos) || {};
const domasYa = () => domasHasta(skey(...curSeason()));
const porDe = (domas, id) => (domas.get('c-' + id) || {}).por;
const mismos = (m, ids) => { const L = (m || []).filter(id => S.pj[id]); return L.length === ids.length && ids.every(id => L.includes(id)); };
const idDe = a => a.getAttribute('href').slice('#pj--'.length);

function botonLazos() {
  if (!master()) return null;
  boton = h('button', { type: 'button', class: 'lz-btn', title: 'Combinar tarjetas', 'aria-label': 'Combinar tarjetas', 'aria-pressed': activo ? 'true' : 'false', onclick: () => (activo ? salir() : entrar()) });
  boton.innerHTML = ICONOS.cadena;
  return boton;
}
/* the three pages call it once they are drawn */
function ponLazos(content) {
  cont = content;
  if (!master()) { salir(); return; }
  // (without the mode on, both let everything through)
  content.addEventListener('click', ev => pulsa(ev), true);
  content.addEventListener('keydown', ev => { if (ev.key === ' ') pulsa(ev); }, true);
  if (activo) { marca(); pinta(); }
}
function pulsa(ev) {
  const a = activo && ev.target.closest(TARJETAS);
  if (!a || !vale(idDe(a))) return;
  ev.preventDefault(); ev.stopPropagation();
  cambia(idDe(a));
}
function cambia(id) {
  if (!elegidas.delete(id)) elegidas.add(id);
  marca(); pinta();
}
function marca() {
  if (!cont) return;
  cont.classList.toggle('lz-on', activo);
  cont.querySelectorAll(TARJETAS).forEach(a => {
    const id = idDe(a), si = activo && vale(id);
    a.classList.toggle('lz-sel', si && elegidas.has(id));
    if (si) { a.setAttribute('role', 'button'); a.setAttribute('aria-pressed', elegidas.has(id) ? 'true' : 'false'); }
    else { a.removeAttribute('role'); a.removeAttribute('aria-pressed'); }
  });
}
const fueraDePagina = () => { if (!PAGINAS.includes(currentRaw())) salir(); };
const escape = ev => {
  if (ev.key !== 'Escape' || ev.defaultPrevented || document.querySelector('.modal')) return;
  salir();
  if (boton && boton.isConnected) boton.focus();
};
function entrar() {
  activo = true;
  const cuenta = h('span', { 'aria-live': 'polite' });
  const x = h('button', { type: 'button', class: 'lz-x', 'aria-label': 'Salir de combinar tarjetas', onclick: () => { salir(); if (boton) boton.focus(); } }, '×');
  barra = h('div', { class: 'lz-barra', role: 'region', 'aria-label': 'Combinar tarjetas' }, [h('div', { class: 'lz-cab' }, [cuenta, x]), h('div', { class: 'lz-nombres' }), h('div', { class: 'lz-acc' })]);
  document.body.appendChild(barra);
  window.addEventListener('hashchange', fueraDePagina);
  document.addEventListener('keydown', escape);
  if (boton) boton.setAttribute('aria-pressed', 'true');
  marca(); pinta();
}
function salir() {
  if (!activo) return;
  activo = false;
  elegidas.clear();
  barra.remove(); barra = null;
  window.removeEventListener('hashchange', fueraDePagina);
  document.removeEventListener('keydown', escape);
  if (boton) boton.setAttribute('aria-pressed', 'false');
  marca();
}

/* what can be done with the chosen ones: [[text, action]] */
function acciones(ids) {
  const out = [], domas = domasYa(), crias = ids.filter(esCria), otros = ids.filter(id => !esCria(id));
  if (crias.length && otros.length === 1) {
    const por = otros[0], faltan = crias.filter(c => porDe(domas, c) !== por);
    if (faltan.length) out.push(['Domado por ' + nombre(por), () => doma(faltan, por)]);
  }
  if (crias.length && !otros.length) { const domadas = crias.filter(c => porDe(domas, c)); if (domadas.length) out.push(['Soltar', () => doma(domadas, '')]); }
  if (ids.length > 1) {
    if (eventos().some(v => v.directo && mismos(v.m, ids))) out.push(['Deshacer grupo', () => deshace(ids)]);
    else out.push(['Grupo entrenado', () => agrupa(ids)]);
  }
  return out;
}
function pinta() {
  if (!barra) return;
  const ids = [...elegidas].filter(vale), [cab, nombres, acc] = barra.children, foco = barra.contains(document.activeElement);
  const n = ids.length === 1 ? '1 elegida' : ids.length + ' elegidas', cuenta = cab.firstChild;
  if (cuenta.textContent !== n) cuenta.textContent = n;
  nombres.replaceChildren(...ids.map(id => h('button', { type: 'button', title: 'Quitar a ' + nombre(id), 'aria-label': 'Quitar a ' + nombre(id), onclick: () => cambia(id) }, nombre(id))));
  const L = acciones(ids);
  acc.replaceChildren(...(L.length ? L.map(([t, fn]) => h('button', { type: 'button', class: 'btn', disabled: guardando ? true : null, onclick: fn }, t)) : [h('p', { text: 'Elige tarjetas' })]));
  if (foco && !barra.contains(document.activeElement)) enfoca();
}
const enfoca = () => { if (barra) (barra.querySelector('.lz-acc button:not(:disabled)') || barra.querySelector('.lz-x')).focus({ preventScroll: true }); };

/* ---------- writing: the patch is asked again if someone saved in between, so it reads the state then */
async function guarda(cambio, msg) {
  if (guardando) return;
  guardando = true; pinta();
  try { await writeEstado(() => { const L = lazos(); return { lazos: Object.assign({}, L, cambio(L)) }; }, msg); }
  finally { guardando = false; marca(); pinta(); enfoca(); }
}
function doma(crias, por) {
  const msg = y_(crias.map(nombre)) + (por ? (crias.length > 1 ? ': domados por ' : ': domado por ') + nombre(por) : crias.length > 1 ? ': sueltos' : ': suelto') + '.';
  guarda(L => {
    const [anio, est] = curSeason(), ya = domasYa(), domas = Object.assign({}, L.domas);
    crias.forEach(c => { const y = ya.get('c-' + c); domas[c] = { por, leal: !por ? 0 : y && y.por === por ? y.leal : lealDe(S.pj[c]), anio, est }; });
    return { domas };
  }, msg);
}
function agrupa(ids) {
  const domas = domasYa(), amo = amoDe(ids, domas);
  const lid = id => habLevel(calc(S.pj[id], entriesOf(id)), 'Liderazgo');
  // (the players read the saga's state: the name of someone unpublished does not go into it)
  const oculto = ids.concat(amo || []).some(id => S.pj[id].publicado === false);
  const n = oculto ? 'Grupo entrenado' : amo ? 'Los animales de ' + nombre(amo) : 'Grupo de ' + y_(ids.map(nombre));
  const lider = amo && ids.includes(amo) ? amo : ids.slice().sort((p, q) => lid(q) - lid(p))[0];
  const id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  guarda(L => {
    const [anio, est] = curSeason(), grupos = L.grupos || [];
    return { grupos: grupos.some(g => mismos(g.m, ids)) ? grupos : grupos.concat({ id, n, m: ids, lider, anio, est }) };
  }, 'Grupo entrenado: «' + n + '».');
}
function deshace(ids) {
  guarda(L => ({ grupos: (L.grupos || []).filter(g => !mismos(g.m, ids)) }), 'Grupo deshecho.');
}

export { botonLazos, ponLazos };
