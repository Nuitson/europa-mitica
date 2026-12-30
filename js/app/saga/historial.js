/* El historial de las fichas (api: historial, version): las versiones anteriores de un personaje, qué cambia respecto a la de ahora y volver a una;
   y las fichas borradas, que el máster recupera desde «Opciones». */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, localPut, openModal, stamp, toast } from './core.js';
import { fichaCerrada } from './rules.js';
import { fecha } from './copias.js';

const NO_CUENTA = new Set(['actualizado', 'por', 'creado']);
const APARTADOS = [
  ['Características', ['car', 'tam']], ['Habilidades', ['hab']], ['Artes', ['artes']], ['Hechizos', ['hechizos', 'maestrias']],
  ['Virtudes y defectos', ['virtudes', 'defectos']], ['Equipo', ['equipo']], ['Heridas y fatiga', ['heridas', 'fatiga', 'contusiones', 'cicatrices']],
  ['Personalidad y textos', ['nombre', 'sub', 'concepto', 'notas', 'personalidad', 'reputaciones', 'aparenta', 'impronta', 'sigil']]
];
const RESTO = 'Otros datos';
const NOM = { tam: 'Tamaño', confianza: 'Confianza', fe: 'Puntos de Fe', comunion: 'Comunión', nombre: 'Nombre', sub: 'Subtítulo', concepto: 'Concepto', notas: 'Notas', aparenta: 'Aparenta', fatiga: 'Fatiga', cicatrices: 'Cicatrices', impronta: 'Impronta', sigil: 'Voto sigil', jugador: 'Jugador', casa: 'Casa', tipo: 'Tipo', nacimiento: 'Nacimiento', retrato: 'Retrato' };
const obj = v => !!v && typeof v === 'object';
const vacio = v => v == null || v === '' || (obj(v) && !Object.keys(v).length);
const igual = (a, b) => (vacio(a) && vacio(b)) || (obj(a) && obj(b) ? [...new Set([...Object.keys(a), ...Object.keys(b)])].every(k => igual(a[k], b[k])) : a === b);
const nombreDe = x => (obj(x) ? String(x.n || x.nombre || x.t || x.id || '') : String(x));
// a value in a few words
function texto(v) {
  if (vacio(v)) return '—';
  if (v === true || v === false) return v ? 'sí' : 'no';
  if (Array.isArray(v)) return v.map(texto).join('; ');
  if (!obj(v)) { const s = String(v); return s.length > 140 ? s.slice(0, 140) + '…' : s; }
  const resto = Object.keys(v).filter(k => !['n', 'nombre', 'id', 'cat'].includes(k) && !vacio(v[k])).map(k => k + ' ' + texto(v[k])).join(', ');
  const n = v.n || v.nombre || '';
  return n ? n + (resto ? ' (' + resto + ')' : '') : resto || '—';
}
// what differs between two values: [what, then, now]; a list of named things, one by one
function difiere(clave, a, b) {
  if (igual(a, b)) return [];
  const lista = v => Array.isArray(v) || v == null;
  if (lista(a) && lista(b)) {
    const m = l => { const o = new Map(); (l || []).forEach(x => { let k = nombreDe(x), i = 2; while (o.has(k)) k = nombreDe(x) + ' ' + i++; o.set(k, x); }); return o; };
    const A = m(a), B = m(b);
    const out = [...new Set([...A.keys(), ...B.keys()])].filter(k => !igual(A.get(k), B.get(k))).map(k => [k.length > 60 ? k.slice(0, 60) + '…' : k, texto(A.get(k)), texto(B.get(k))]);
    return out.length ? out : [['Orden', '', 'cambiado']];
  }
  if (obj(a || {}) && obj(b || {}) && (obj(a) || obj(b))) return [].concat(...[...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].map(k => difiere(k, (a || {})[k], (b || {})[k])));
  return [[NOM[clave] || clave, texto(a), texto(b)]];
}
function cambios(antes, ahora) {
  const usados = new Set(APARTADOS.flatMap(x => x[1]));
  const resto = [...new Set([...Object.keys(antes), ...Object.keys(ahora)])].filter(k => !usados.has(k) && !NO_CUENTA.has(k));
  return APARTADOS.concat([[RESTO, resto]]).map(([t, claves]) => [t, [].concat(...claves.map(k => difiere(k, antes[k], ahora[k])))]).filter(x => x[1].length);
}

const tabla = filas => h('div', { class: 'tw' }, h('table', { class: 'mini hist-t' }, [h('thead', null, h('tr', null, ['', 'Entonces', 'Ahora'].map(t => h('th', { scope: 'col', text: t })))),
  h('tbody', null, filas.map(f => h('tr', null, f.map(c => h('td', { text: c })))))]));

function openHistorial(id) {
  const W = window.EM_WEB, ruta = 'personajes/' + id, pj = S.pj[id] || {};
  const lista = h('div', { class: 'hist-l' }), detalle = h('div', { class: 'hist-d', 'aria-live': 'polite' });
  const close = openModal('Historial de ' + (pj.nombre || 'la ficha'), [lista, detalle], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  let elegida = null;
  async function ver(v, boton) {
    elegida = v.id;
    lista.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === boton)));
    detalle.replaceChildren(h('p', { class: 'note', text: 'Cargando…' }));
    let d;
    try { d = (await W.api('version', { ruta: ruta, id: v.id })).datos; if (typeof d === 'string') d = JSON.parse(d); } catch (e) { detalle.replaceChildren(h('p', { class: 'note', text: e.message || 'No se ha podido leer esa versión.' })); return; }
    if (elegida !== v.id) return;
    const hoy = S.pj[id] || {}, C = cambios(d, hoy);
    if (!C.length) { detalle.replaceChildren(h('p', { class: 'note', text: 'Es igual que la de ahora.' })); return; }
    // (a player does not change a closed sheet; nobody's «cerrada» or «publicado» goes back with the version)
    const cerrada = S.owner !== true && fichaCerrada(hoy);
    const volver = h('button', { type: 'button', class: 'btn', disabled: cerrada || !W.db ? true : null, onclick: async () => {
      volver.disabled = true;
      const out = Object.assign({}, d);
      ['cerrada', 'publicado'].forEach(k => { const x = (S.pj[id] || {})[k]; if (x === undefined) delete out[k]; else out[k] = x; });
      if (await dbWrite(() => S.db.doc(ruta).set(stamp(out)), 'Ficha devuelta a la versión del ' + fecha(v.t))) { localPut('pj', id, out); close(); } else volver.disabled = false;
    } }, 'Volver a esta versión');
    detalle.replaceChildren(...C.map(([t, filas]) => h('details', { class: 'sob-mas', open: C.length < 4 ? true : null }, [h('summary', { text: t + ' · ' + filas.length }), tabla(filas)])),
      h('div', { class: 'actions' }, volver), ...(cerrada ? [h('p', { class: 'fh', text: 'La ficha está cerrada: pídeselo al máster.' })] : []));
  }
  lista.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  W.api('historial', { ruta: ruta }).then(r => {
    const V = r.versiones || [];
    if (!V.length) { lista.replaceChildren(h('p', { class: 'note', text: 'Todavía no hay versiones anteriores.' })); return; }
    lista.replaceChildren(...V.map(v => h('button', { type: 'button', class: 'seg', 'aria-pressed': 'false', onclick: ev => ver(v, ev.currentTarget) }, fecha(v.t) + (v.quien ? ' · ' + v.quien : ''))));
  }, e => lista.replaceChildren(h('p', { class: 'note', text: e.message || 'No se ha podido cargar el historial.' })));
}

/* una ficha borrada vuelve con las estaciones que se borraron con ella y con su retrato, si aún está en la papelera del servidor */
const POR_VEZ = 200;
async function recupera(x) {
  const v = await window.EM_WEB.api('version', { ruta: x.ruta, id: x.id }), d = v.datos, id = x.ruta.split('/')[1];
  const est = Object.entries(v.estaciones || {}), n = est.length;
  if (!await dbWrite(() => S.db.doc(x.ruta).set(stamp(d)), n ? null : (x.nombre || 'La ficha') + ' recuperada')) return false;
  localPut('pj', id, d);
  const pon = async L => {
    if (!await dbWrite(() => { const b = S.db.batch(); L.forEach(([ruta, datos]) => b.set(ruta, datos)); return b.commit(); }, null)) return false;
    L.forEach(([ruta, datos]) => localPut('av', ruta.slice(7), datos));
    return true;
  };
  let mal = 0;
  for (let i = 0; i < n; i += POR_VEZ) {
    const L = est.slice(i, i + POR_VEZ);
    // (si una no puede volver, p. ej. porque otro lee ya ese libro, vuelven las demás)
    if (!await pon(L)) for (const e of L) if (!await pon([e])) mal++;
  }
  if (d.retrato && d.retrato.id) { try { await S.db.doc('retratos/' + d.retrato.id).set({}); } catch (e) { /* ya no está en la papelera, o nunca se borró */ } }
  if (n) toast((x.nombre || 'La ficha') + ' recuperada con ' + (n - mal === 1 ? '1 estación' : (n - mal) + ' estaciones') + (mal ? '; ' + mal + ' no han podido volver' : '') + '.');
  return true;
}

let ABIERTAS = false, REPINTA = null;
/* (al borrar una ficha en la misma página) */
const refrescaBorradas = () => { if (ABIERTAS && REPINTA) REPINTA(); };
function borradasSec() {
  const W = window.EM_WEB, lista = h('div', { class: 'members' });
  async function pinta() {
    if (!lista.firstChild) lista.replaceChildren(h('p', { class: 'note', text: 'Cargando…' }));
    let L;
    try { L = (await W.api('historial')).borradas || []; } catch (e) { lista.replaceChildren(h('p', { class: 'note', text: e.message || 'No se han podido cargar.' })); return; }
    if (!L.length) { lista.replaceChildren(h('p', { class: 'note', text: 'No hay ninguna.' })); return; }
    lista.replaceChildren(...L.map(x => h('div', { class: 'member' }, [h('div', { class: 'member-t' }, [h('b', { text: x.nombre || x.ruta }), h('small', { text: fecha(x.t) + (x.quien ? ' · ' + x.quien : '') })]),
      h('button', { type: 'button', class: 'btn ghost', onclick: async ev => {
        const b = ev.target; b.disabled = true;
        try {
          if (await recupera(x)) { await pinta(); return; }
        } catch (e) { toast(e.message || 'No se ha podido recuperar.'); }
        b.disabled = false;
      } }, 'Recuperar')])));
  }
  const d = h('details', { class: 'sob-mas', open: ABIERTAS ? true : null }, [h('summary', { text: 'Fichas borradas' }), lista]);
  d.addEventListener('toggle', () => { ABIERTAS = d.open; if (d.open) pinta(); });
  REPINTA = pinta;
  if (ABIERTAS) pinta();
  return d;
}

export { borradasSec, openHistorial, refrescaBorradas };
