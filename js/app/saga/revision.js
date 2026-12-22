/* «Marcar como mal»: el máster señala una actividad de estación que no está bien (avance/{id} → revisar: { nota, t, por }).
   - En Estaciones, cada actividad hecha lleva al máster el botón «Marcar como mal» (con una nota para el jugador) y, ya marcada, «Quitar la marca».
   - El jugador lo ve en la fila de su personaje (⚠ «Revisar», con la nota), en el menú lateral (⚠ junto al personaje) y en un aviso al abrir la saga
     (uno por marca y sesión). Cuando guarda de nuevo la actividad la marca desaparece (el guardado reescribe el documento). */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, falta, field, localPut, openModal, stamp, toast } from './core.js';
import { sname } from './rules.js';

const revisionDe = ent => (ent && ent.revisar && ent.revisar.t ? ent.revisar : null);
// the marked activities of a character: [{ id, ent, r }]
const marcadasDe = pjId => Object.keys(S.av || {}).map(id => ({ id: id, ent: S.av[id], r: revisionDe(S.av[id]) })).filter(x => x.r && x.ent.pj === pjId);

async function guardaMarca(id, revisar) {
  const datos = stamp({ revisar: revisar }, false);
  const ok = await dbWrite(() => S.db.doc('avance/' + id).update(datos), revisar ? 'Estación marcada para revisar' : 'Marca quitada');
  if (ok) localPut('av', id, Object.assign({}, S.av[id], datos));
  return ok;
}
const quitaMarca = id => guardaMarca(id, null);

/* the window of the master: what is wrong, for the player */
function openMarcar(id) {
  const ent = S.av[id], pj = ent && S.pj[ent.pj];
  if (!ent || !pj) return;
  const d = { nota: '' };
  const txI = h('textarea', { class: 'corr-pluma', rows: 5, maxlength: '600', placeholder: 'Qué está mal o qué hay que cambiar', oninput: ev => { d.nota = ev.target.value; } });
  const ok = h('button', { type: 'button', class: 'btn' }, 'Marcar como mal');
  const close = openModal('Marcar como mal · ' + pj.nombre, [
    h('p', { class: 'note', text: 'La actividad de ' + pj.nombre + ' en ' + sname(Number(ent.anio), Number(ent.est)) + ' queda marcada y a su jugador le sale un aviso hasta que la corrija.' }),
    field('Nota para el jugador', txI)], [ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  ok.addEventListener('click', async () => {
    if (!String(d.nota || '').trim()) { falta(txI, 'Escribe qué está mal.'); return; }
    ok.disabled = true;
    const hecho = await guardaMarca(id, { nota: String(d.nota).trim(), t: Date.now(), por: S.uid || '' });
    ok.disabled = false;
    if (hecho) close();
  });
}

/* the toast for the player: once per mark and session, for the characters that are his own */
const AVISADAS = new Set();
function avisaRevisiones() {
  if (S.owner === true || !S.mios) return;   // (the master marks them; and until the list of the player's characters is known, nothing is announced)
  Object.keys(S.av || {}).forEach(id => {
    const ent = S.av[id], r = revisionDe(ent), k = id + ':' + (r ? r.t : '');
    if (!r || !S.pj[ent.pj] || !S.mios.has(ent.pj) || AVISADAS.has(k)) return;
    AVISADAS.add(k);
    toast('El máster ha marcado mal la estación de ' + S.pj[ent.pj].nombre + ' (' + sname(Number(ent.anio), Number(ent.est)) + ')' + (r.nota ? ': ' + String(r.nota).replace(/[.\s]+$/, '') : '') + '.');
  });
}

export { avisaRevisiones, marcadasDe, openMarcar, quitaMarca, revisionDe };
