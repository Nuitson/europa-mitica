/* La pestaña «Efectos mágicos» de un personaje: los efectos que tiene encima ahora (hechizos, poderes, objetos, pociones…), cada uno
   con quién o qué lo causa, su duración, desde cuándo y lo que hace, y, si los tiene, sus modificadores a Características, Aguante,
   Iniciativa, Ataque, Defensa y Daño, que la ficha aplica mientras el efecto siga (virtudesjuego.js, efectosDe). Debajo, su Ritual de
   Longevidad (envejecimiento.js: lo que resta a las tiradas de envejecimiento de cada invierno).
   Se guardan en pj.efectos: [{ id, n, tipo, origen, dur, anio, est, desc, mods: { car: { Fuerza: 1 }, ag, ini, ata, def, dan } }]. */
import { h } from '../base.js';
import { CHARS, S } from './state.js';
import { dbWrite, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { canWrite, curSeason, numv, sgn, sname } from './rules.js';
import { envDe, openRitual } from './envejecimiento.js';
import { EF_COMBATE as COMBATE, efectosOf, modsEfectos, modsTxt } from './virtudesjuego.js';

const TIPOS = ['Hechizo', 'Poder', 'Objeto encantado', 'Poción o ungüento', 'Bendición o maldición', 'Otro'];
const DURACIONES = ['Momentánea', 'Concentración', 'Diámetro', 'Sol', 'Anillo', 'Luna', 'Año', 'Año + 1', 'Permanente', 'Otra'];

async function guarda(id, efectos, msg) {
  const pj = S.pj[id], patch = { efectos: efectos };
  const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(patch)), msg);
  if (ok) localPut('pj', id, Object.assign({}, pj, patch)); else toast('No se pudo guardar.');
  return ok;
}

/* one effect, new (i == null) or to change */
function openEfecto(id, i) {
  const pj = S.pj[id];
  if (!pj || !canWrite()) return;
  const [ca, ce] = curSeason(), L = efectosOf(pj);
  const x = i == null ? { id: 'ef' + Date.now().toString(36), n: '', tipo: 'Hechizo', origen: '', dur: 'Sol', anio: ca, est: ce, desc: '', mods: { car: {} } } : JSON.parse(JSON.stringify(L[i]));
  x.mods = Object.assign({ car: {} }, x.mods);
  const nIn = inp(x.n, v => { x.n = v; }, { placeholder: 'Escudo contra el Fuego, Fuerza del Oso…', maxlength: '120' });
  const oIn = inp(x.origen, v => { x.origen = v; }, { placeholder: 'Quién lo lanzó o qué objeto lo da', maxlength: '120' });
  const durOtra = inp(DURACIONES.includes(x.dur) ? '' : x.dur, v => { x.dur = v; }, { placeholder: 'Hasta la próxima luna llena…', maxlength: '80' });
  const durSel = sel(DURACIONES.map(d => [d, d]), DURACIONES.includes(x.dur) ? x.dur : 'Otra', v => { durOtra.hidden = v !== 'Otra'; x.dur = v === 'Otra' ? durOtra.value.trim() : v; });
  durOtra.hidden = DURACIONES.includes(x.dur) && x.dur !== 'Otra';
  const desc = h('textarea', { rows: 3, maxlength: '1000', 'aria-label': 'Qué hace', placeholder: 'Qué hace, y cualquier condición (solo de noche, mientras lleve el anillo…)' }, x.desc || '');
  const numIn = (v, set, lbl) => inp(v ? String(v) : '', set, { type: 'number', inputmode: 'numeric', min: '-20', max: '20', style: 'width:5em', 'aria-label': lbl, placeholder: '0' });
  const cars = CHARS.map(k => field(k, numIn(x.mods.car[k], v => { if (numv(v)) x.mods.car[k] = numv(v); else delete x.mods.car[k]; }, k)));
  const comb = COMBATE.map(([k, l]) => field(l, numIn(x.mods[k], v => { if (numv(v)) x.mods[k] = numv(v); else delete x.mods[k]; }, l)));
  const guardar = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  guardar.addEventListener('click', async () => {
    x.n = nIn.value.trim(); x.origen = oIn.value.trim(); x.desc = desc.value.trim();
    if (durSel.value === 'Otra') x.dur = durOtra.value.trim();
    if (!x.n) { toast('Escribe el nombre del efecto.'); nIn.focus(); return; }
    guardar.disabled = true;
    const nueva = efectosOf(S.pj[id]).slice();
    if (i == null) nueva.push(x); else nueva[i] = x;
    if (await guarda(id, nueva, i == null ? 'Efecto añadido: ' + x.n : 'Efecto guardado: ' + x.n)) close(); else guardar.disabled = false;
  });
  const close = openModal((i == null ? 'Nuevo efecto mágico' : 'Efecto mágico') + ' · ' + pj.nombre, [
    h('div', { class: 'fld-row' }, [field('Nombre', nIn), field('Tipo', sel(TIPOS.map(t => [t, t]), x.tipo, v => { x.tipo = v; }))]),
    h('div', { class: 'fld-row' }, [field('Causado por', oIn), field('Duración', h('div', { class: 'fld-row' }, [durSel, durOtra]))]),
    field('Qué hace', desc),
    h('p', { class: 'fl', text: 'Modificadores mientras dure (en blanco, nada)' }),
    h('div', { class: 'ef-mods' }, cars.concat(comb)),
    h('p', { class: 'fh', text: 'Se suman a la ficha: Características (sin pasar de ±6), Aguante, Iniciativa, Ataque, Defensa y Daño de sus armas. Al quitar el efecto, dejan de contar.' })],
  [guardar, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
}

/* the tab */
function pjEfectos(content, pj, id) {
  const can = canWrite() && !!id, L = efectosOf(pj), tot = modsEfectos(pj), totTxt = modsTxt(tot);
  content.appendChild(h('h3', { text: 'Efectos activos' }));
  content.appendChild(h('p', { class: 'fh', text: L.length ? (L.length === 1 ? 'Un efecto' : L.length + ' efectos') + ' sobre ' + pj.nombre + (totTxt ? '. En total cambian: ' + totTxt + '.' : '.') : pj.nombre + ' no tiene ningún efecto mágico encima.' }));
  if (L.length) content.appendChild(h('ul', { class: 'ef-lista' }, L.map((x, i) => {
    const datos = [x.tipo, x.origen ? 'de ' + x.origen : '', x.dur ? 'Duración: ' + x.dur : '', x.anio ? 'desde ' + sname(x.anio, x.est || 1) : ''].filter(Boolean).join(' · ');
    const quitar = h('button', { type: 'button', class: 'btn ghost' }, 'Quitar');
    quitar.addEventListener('click', async () => {
      if (!confirm('¿Quitar «' + x.n + '» de ' + pj.nombre + '? Sus modificadores dejan de contar.')) return;
      quitar.disabled = true;
      if (!(await guarda(id, efectosOf(S.pj[id]).filter((_, j) => j !== i), 'Efecto quitado: ' + x.n))) quitar.disabled = false;
    });
    const mt = modsTxt(x.mods);
    return h('li', { class: 'ef-item' }, [
      h('div', { class: 'ef-h' }, [h('b', { text: x.n }), can ? h('span', { class: 'ef-acc' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => openEfecto(id, i) }, 'Editar'), quitar]) : null].filter(Boolean)),
      datos ? h('p', { class: 'fh', text: datos }) : null,
      mt ? h('p', { class: 'ef-mod', text: mt }) : null,
      x.desc ? h('p', { text: x.desc }) : null].filter(Boolean));
  })));
  if (can) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', onclick: () => openEfecto(id, null) }, 'Añadir un efecto')));
  // the longevity ritual: what it takes from the winter's ageing rolls (it is spent at the next crisis)
  const rit = envDe(pj).rit;
  content.appendChild(h('h3', { text: 'Ritual de Longevidad' }));
  content.appendChild(h('p', { class: 'fh', text: rit ? 'Resta ' + numv(rit.mod) + ' a las tiradas de envejecimiento de cada invierno, hasta la próxima crisis por la edad, que lo agota.' : pj.nombre + ' no tiene ritual de longevidad.' }));
  if (can) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => openRitual(id) }, rit ? 'Cambiar el ritual de longevidad' : 'Poner un ritual de longevidad')));
}

export { pjEfectos };
