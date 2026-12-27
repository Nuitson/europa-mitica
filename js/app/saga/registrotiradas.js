/* El registro compartido de tiradas (tiradas/{id}): todo lo que se tira mientras hay una partida en curso (saga/estado.enCurso)
   se ve en vivo en la presentación (saga/mesa.js). Sin partida no se envía nada. Se escribe «callado» (no pasa por «Deshacer») y,
   si falla, no molesta: la tirada ya ha salido donde se hizo. El servidor pone quién y cuándo, y guarda las 200 últimas; una
   oculta solo la reciben los másteres y quien la hizo.
   anotaTirada({ n: qué se tira, pj?: id, pjN?, tipo?: 'estres'|'simple', d?: el dado (estres(), dadoEstres()…) o dados: [caras],
   total, mod?, fd?, exito?, pifia?, oculta? }). Lo que el máster tira por un PNJ o una criatura va oculto. */
import { h } from '../base.js';
import { KEYP, S } from './state.js';

const OCULTO_K = 'em:tirar-oculto:' + KEYP;
// the other windows of this saga in this browser read a new roll at once (twice: a read already on its way may not have it)
const CANAL = typeof BroadcastChannel === 'function' ? new BroadcastChannel('em-tiradas:' + KEYP) : null;
const relee = () => (S.db && S.db._poll ? S.db._poll() : null);
if (CANAL) CANAL.onmessage = () => { Promise.resolve(relee()).then(relee); };
/* while a panel is on screen, the rolls from other devices are looked for this often */
const CADA_MS = 4000;
/* el máster tira «en abierto» u «oculto» (se recuerda en este navegador, para todas sus ventanas) */
export function tirandoOculto() { try { return localStorage.getItem(OCULTO_K) === '1'; } catch (e) { return false; } }
export function ponOculto(v) { try { if (v) localStorage.setItem(OCULTO_K, '1'); else localStorage.removeItem(OCULTO_K); } catch (e) { /* dura lo que la página */ } }

const enCurso = () => (S.estado && S.estado.enCurso && S.estado.enCurso.par) || '';
const esPnj = pj => !!pj && (!!pj.pnj || pj.tipo === 'Criatura');
const numero = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
const LETRAS = 'abcdefghijklmnopqrstuvwxyz';
export const idTiempo = () => Date.now().toString(36) + '-' + Array.from({ length: 6 }, () => LETRAS[Math.floor(Math.random() * 26)]).join('');

export function anotaTirada(t) {
  try {
    const W = window.EM_WEB || {}, par = enCurso();
    if (!par || !S.db || W.guest || W.offline || !t) return;
    const d = t.d, ceros = d && d.pifia ? Math.max(1, (d.dados || d.bd || []).filter(x => x === 0).length) : 0;
    const dados = t.dados || (d ? [].concat(d.caras || [d.v], Array.isArray(d.dados) ? d.dados : d.bd || []) : []);
    const pj = t.pj ? S.pj[t.pj] : null;
    const x = { n: String(t.n || 'Tirada').slice(0, 120), tipo: t.tipo === 'simple' ? 'simple' : 'estres', dados: dados.map(numero).slice(0, 30), total: numero(t.total), par: par };
    if (t.pj) x.pj = t.pj;
    const pjN = t.pjN || (pj && pj.nombre);
    if (pjN) x.pjN = String(pjN).slice(0, 80);
    if (t.mod != null) x.mod = numero(t.mod);
    if (t.fd != null && t.fd !== '') x.fd = numero(t.fd);
    if (t.exito != null) x.exito = !!t.exito;
    const p = t.pifia != null ? numero(t.pifia) : ceros;
    if (p) x.pifia = p;
    if (t.oculta != null ? t.oculta : S.owner === true && (tirandoOculto() || esPnj(pj))) x.oculta = true;
    S.db.doc('tiradas/' + idTiempo()).set(x, { callado: true }).then(() => { if (CANAL) CANAL.postMessage(1); })
      .catch(() => { /* sin registro, la tirada vale igual */ });
  } catch (e) { /* nunca estropea la tirada */ }
}

/* ---------- el panel en vivo: una sola escucha, mientras haya algún panel puesto */
const OJO = '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M1 8s2.6-4.5 7-4.5S15 8 15 8s-2.6 4.5-7 4.5S1 8 1 8z M2 14 14 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
const cuando = x => x.t || parseInt(String(x._id).split('-')[0], 36) || 0;
/* limpia(): true en la pantalla de la mesa, donde no salen las ocultas */
export function panelTiradas(limpia) {
  const ul = h('ul', { class: 'ms-tir-l', 'aria-live': 'polite' });
  let docs = [], firma = null;
  const pinta = () => {
    const par = enCurso(), L = docs.filter(x => (!x.par || x.par === par) && !(x.oculta && limpia && limpia())).slice(0, 200);
    const f = L.map(x => x._id + (x.quien || '')).join();
    if (f === firma) return;
    firma = f;
    ul.replaceChildren(...(L.length ? L.map(fila) : [h('li', { class: 'ms-vacio', text: 'Todavía no hay tiradas.' })]));
  };
  const suelta = S.db ? S.db.collection('tiradas').onSnapshot(s => {
    docs = s.docs.map(d => Object.assign({ _id: d.id }, d.data())).sort((a, b) => cuando(b) - cuando(a));
    pinta();
  }) : () => {};
  pinta();
  const reloj = setInterval(() => { if (!document.hidden) relee(); }, CADA_MS);
  return { el: ul, pinta: pinta, suelta: () => { clearInterval(reloj); suelta(); } };
}
function fila(x) {
  const fallo = x.exito === false, dado = (x.dados || []).join(x.pifia || (x.dados || [])[0] === 0 ? ' · ' : ' → ');
  return h('li', { class: 'ms-t' + (x.pifia ? ' pifia' : x.exito ? ' exito' : '') + (x.oculta ? ' oculta' : '') }, [
    h('span', { class: 'ms-t-q' }, [h('b', { text: x.pjN || x.quien || 'Alguien' }), x.oculta ? h('span', { class: 'ms-ojo', title: 'Oculta: solo la ven el máster y quien la tiró', html: OJO }) : null]),
    h('strong', { class: 'ms-t-tot', text: x.pifia ? 'Pifia' : String(x.total) }),
    h('span', { class: 'ms-t-n', text: x.n + (x.fd != null ? ' · contra ' + x.fd + (x.exito ? ' ✓' : fallo ? ' ✗' : '') : '') }),
    h('span', { class: 'ms-t-d', text: dado ? (x.tipo === 'simple' ? 'dado simple ' : 'dado ') + dado : '' })]);
}
