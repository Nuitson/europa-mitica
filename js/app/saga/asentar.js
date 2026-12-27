/* Asentar una alianza móvil en un lugar del máster (los de sus partidas, partidas.js, y los guardados de «Aura de la escena», master.js).
   - Son móviles las que tienen la Traba «Movimiento Perpetuo» o «Movimiento Errático» («Alianzas», págs. 14 y 16): la de la saga o
     cualquiera de las demás. Sin ninguna, no sale el botón.
   - Al asentarla, la historia de su aura gana una fila del año con el aura del lugar ({ a, base, act, res, lugar, lug }; lug: el lugar)
     y su aura toma el reino del lugar (aura.tipo). De ahí la leen sus laboratorios, las fichas y su hoja (auraFicha, visitas.js).
   - Si luego cambia el aura del lugar, la de la alianza asentada en él la sigue (sigueLugar). */
import { h } from '../base.js';
import { S } from './state.js';
import { openModal } from './core.js';
import { AURA_X, auraTxt, curSeason, numv } from './rules.js';
import { auraFicha, ultimaAura } from './visitas.js';

const MOVILES = ['movimiento-perpetuo-t3', 'movimiento-erratico-t1'];
const esMovil = f => ((f && f.vt) || []).some(x => x && MOVILES.includes(x.id || x));
/* [{ id: null (la de la saga) o el de alianzas/{id}, n, lug: el lugar donde está asentada }] */
function moviles() {
  const e = S.estado || {}, W = (window.EM_WEB && window.EM_WEB.saga) || {};
  const L = esMovil(e.ficha) ? [{ id: null, n: e.alianza || W.alianza || 'la alianza', f: e.ficha }] : [];
  Object.keys(S.al || {}).forEach(id => { const d = S.al[id]; if (d && esMovil(d.ficha)) L.push({ id: id, n: d.n || 'otra alianza', f: d.ficha }); });
  return L.map(x => ({ id: x.id, n: x.n, lug: auraFicha(x.f).lug }));
}
/* la historia del aura con la alianza en el lugar x { ref, n, tipo, nivel }: una fila más o, si ya estaba en él, la suya al día */
function historiaEn(hist, x, anio) {
  const H = (hist || []).slice(), u = ultimaAura(H), nivel = AURA_X[x.tipo] ? numv(x.nivel) : 0;
  const pon = { base: nivel, act: nivel, lugar: x.n, lug: x.ref };
  if (u && u.lug === x.ref) return H.map(r => (r === u ? Object.assign({}, r, pon) : r));
  return H.concat([Object.assign({ a: anio, res: 'Asentada en ' + x.n }, pon)]);
}
async function asienta(al, x) {
  const A = await import('./alianza.js');
  await A.cargar();
  const f = A.fichaDe(al.id);
  f.aura.hist = historiaEn(f.aura.hist, x, curSeason()[0]);
  f.aura.tipo = AURA_X[x.tipo] ? x.tipo : 'magica';
  return A.guarda(f, null, al.n + ', en ' + x.n + ': ' + (AURA_X[x.tipo] ? 'aura ' + auraTxt(x.tipo, x.nivel) : 'sin aura'), al.id);
}
/* lo que sale en el lugar x: las que están asentadas en él y el botón para las demás; [] si no hay alianzas móviles. refs: los ids que ha tenido */
function asentarLugar(x, refs, cls) {
  const L = moviles(), aqui = L.filter(a => a.lug && (refs || [x.ref]).includes(a.lug)), otras = L.filter(a => !aqui.includes(a));
  const out = aqui.map(a => h('span', { class: 'badge-cur par-aqui', text: a.n + ' está asentada aquí' }));
  if (otras.length) out.push(h('button', { type: 'button', class: cls || 'btn ghost', title: otras.length === 1 ? 'Asentar ' + otras[0].n + ' en ' + x.n : null, onclick: async ev => {
    const b = ev.currentTarget;
    if (otras.length === 1) { b.disabled = true; if (!(await asienta(otras[0], x))) b.disabled = false; return; }
    const close = openModal('Asentar alianza en ' + x.n, [h('div', { class: 'actions' }, otras.map(a => h('button', { type: 'button', class: 'btn', onclick: async e => { const c = e.currentTarget; c.disabled = true; if (await asienta(a, x)) close(); else c.disabled = false; } }, a.n)))],
      [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  } }, 'Asentar alianza'));
  return out;
}
/* ha cambiado el aura o el nombre del lugar: las alianzas asentadas en él la siguen */
async function sigueLugar(x, refs) {
  for (const a of moviles().filter(m => m.lug && (refs || [x.ref]).includes(m.lug))) await asienta(a, Object.assign({}, x, { ref: a.lug }));
}
export { asentarLugar, historiaEn, moviles, sigueLugar };
