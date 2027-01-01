/* Quién lleva a quién en la mesa (mesa/j-{cuenta}: { pj, par, quien, uid, t }). Al entrar en la presentación cada jugador elige su
   personaje, y así su nombre sale debajo del personaje en la pantalla de todos. Va en la mesa y no en la ficha porque vale solo
   para la partida en curso (par): en la siguiente se vuelve a elegir, y un grog de reserva lo puede llevar cada día uno distinto.
   Cada uno escribe solo la suya, con un personaje que pueda llevar; el nombre y la cuenta los pone el servidor (api/lib.php).
   Aquí están la escucha (mientras la presentación está montada: monta/desmonta) y el selector «¿A quién llevas?», que se abre
   solo si hay más de un personaje donde elegir. No importa nada de la presentación: galeria.js y mesa.js lo usan sin ciclos. */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, pjsSorted, retratoPos } from './core.js';
import { esMio } from './rules.js';
import { defecto, tipoPj } from './imagenes.js';

// cerrado and fallado: the game in which the selector was closed, or the choice could not be saved (no more asking in this visit)
const Q = { root: null, suelta: null, alCambiar: null, docs: {}, llegado: false, capa: null, firma: '', volver: null, cerrado: '', fallado: '' };
const enCurso = () => (S.estado && S.estado.enCurso && S.estado.enCurso.par) || '';
const deAhora = () => { const par = enCurso(); return par ? Object.values(Q.docs).filter(d => d.par === par) : []; };
const avisa = () => { if (Q.alCambiar) Q.alCambiar(); };

export function monta(root, alCambiar) {
  if (Q.root || !S.db) return;
  Q.root = root; Q.alCambiar = alCambiar;
  Q.suelta = S.db.collection('mesa').onSnapshot(s => {
    const o = {};
    s.docs.forEach(d => { if (d.id.startsWith('j-')) o[d.id.slice(2)] = d.data(); });
    Q.docs = o; Q.llegado = true;
    avisa();
  });
}
export function desmonta() {
  if (!Q.root) return;
  cierra();
  if (Q.suelta) Q.suelta();
  Object.assign(Q, { root: null, suelta: null, alCambiar: null, docs: {}, llegado: false, cerrado: '', fallado: '' });
}

/* the names of the players who run this character in this game */
export const llevanA = pjId => deAhora().filter(d => d.pj === pjId).sort((a, b) => (a.t || 0) - (b.t || 0)).map(d => String(d.quien || '')).filter(Boolean);
/* the characters someone runs in this game */
export const elegidos = () => new Set(deAhora().map(d => d.pj));
/* mine, if it is still there and still mine */
export function elegido() {
  const d = Q.docs[S.uid];
  return d && d.par === enCurso() && S.pj[d.pj] && esMio(d.pj) ? d.pj : '';
}
export const mios = () => pjsSorted(false).filter(p => !p.pnj && p.tipo !== 'Criatura' && p.porElegir !== true && esMio(p._id));

export async function elige(pjId) {
  const par = enCurso(), W = window.EM_WEB || {};
  if (!S.db || !par) return false;
  const antes = Q.docs[S.uid];
  const datos = { pj: pjId, par: par, quien: (W.user && (W.user.nombre || W.user.usuario)) || '', uid: S.uid, t: Date.now() };
  Q.docs = Object.assign({}, Q.docs, { [S.uid]: datos });
  avisa();
  if (W.vista) return true;   // (a master seeing the saga as this player: chosen only here, nothing is saved)
  const ok = await dbWrite(() => S.db.doc('mesa/j-' + S.uid).set(datos, { callado: true }));
  if (!ok) {
    Q.fallado = par;
    const o = Object.assign({}, Q.docs);
    if (antes) o[S.uid] = antes; else delete o[S.uid];
    Q.docs = o;
    avisa();
  }
  return ok;
}

/* on each repaint of the presentation: whoever has not said whom they run is asked (with only one, it is that one) */
export function pide() {
  if (!Q.root) return;
  if (Q.capa) { pinta(); return; }
  const W = window.EM_WEB || {}, par = enCurso();
  if (S.owner === true || !S.db || W.guest || W.offline || !par || !Q.llegado || !S.mios || elegido() || Q.cerrado === par || Q.fallado === par) return;
  const L = mios();
  if (L.length === 1) elige(L[0]._id);
  else if (L.length) abre();
}

/* ---------- the selector */
export const abierto = () => !!Q.capa;
export function abre() {
  if (!Q.root || Q.capa || !mios().length) return;
  Q.volver = document.activeElement;
  const x = h('button', { type: 'button', class: 'pr-quien-x', 'aria-label': 'Cerrar: solo mirar', title: 'Solo mirar', onclick: () => cierra(true) }, '×');
  Q.capa = h('div', { class: 'pr-quien', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pr-quien-t' }, h('div', { class: 'pr-quien-in' }, [
    h('div', { class: 'pr-quien-cab' }, [h('h2', { id: 'pr-quien-t', text: '¿A quién llevas?' }), x]), h('ul', { class: 'pr-quien-l' })]));
  // the Tab key does not leave the selector
  Q.capa.addEventListener('keydown', ev => {
    if (ev.key !== 'Tab') return;
    const L = [...Q.capa.querySelectorAll('button')], i = L.indexOf(document.activeElement);
    if (ev.shiftKey ? i <= 0 : i === L.length - 1) { ev.preventDefault(); L[ev.shiftKey ? L.length - 1 : 0].focus(); }
  });
  Q.root.appendChild(Q.capa);
  Q.firma = '';
  pinta();
  const b = Q.capa && (Q.capa.querySelector('[aria-pressed="true"]') || Q.capa.querySelector('.pr-quien-b'));
  if (b) b.focus();
}
function pinta() {
  const L = mios(), mio = elegido(), par = enCurso();
  if (!L.length || !par) { cierra(); return; }
  const otros = id => deAhora().filter(d => d.pj === id && d.uid !== S.uid).map(d => d.quien).filter(Boolean).join(', ');
  const cartas = L.map(p => ({ id: p._id, n: p.nombre || '', src: (p.retrato && p.retrato.id ? window.EM_WEB.blobUrl(p.retrato.id) : null) || defecto(tipoPj(p)), pos: p.retrato && p.retrato.id ? retratoPos(p) : '', de: otros(p._id) }));
  const firma = JSON.stringify([mio, cartas]);
  if (firma === Q.firma) return;
  Q.firma = firma;
  const foco = Q.capa.contains(document.activeElement) ? document.activeElement.dataset.id : '';
  Q.capa.querySelector('.pr-quien-l').replaceChildren(...cartas.map(c => h('li', null, h('button', { type: 'button', class: 'pr-quien-b', 'data-id': c.id, 'aria-pressed': String(c.id === mio), onclick: () => { cierra(true); elige(c.id); } }, [
    h('img', { src: c.src, alt: '', style: c.pos ? 'object-position:' + c.pos : null }), h('span', { class: 'pr-quien-n', text: c.n }), c.de ? h('span', { class: 'pr-quien-j', text: c.de }) : null]))));
  if (foco) { const b = [...Q.capa.querySelectorAll('.pr-quien-b')].find(e => e.dataset.id === foco); if (b) b.focus(); }
}
// visto: closed by the player (not asked again in this game)
export function cierra(visto) {
  if (visto) Q.cerrado = enCurso();
  if (!Q.capa) return;
  Q.capa.remove();
  Q.capa = null;
  const v = Q.volver;
  Q.volver = null;
  if (v && v.isConnected && v.focus) v.focus();
}
