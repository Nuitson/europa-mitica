/* The rituals a player picks for a character need the master's approval: the spell carries «pendiente» and waits on the
   sheet, marked, until the master approves it (the mark goes) or rejects it (the spell goes). The master decides from
   the character editor, the character's Hechizos tab or the master's screen (ritualesSec). The editor marks them when
   it saves (creation/editor.js). */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, localPut, stamp } from './core.js';

const pendiente = s => !!(s && s.pendiente);
// every ritual waiting in the saga: [{ id, pj, i, s }]
function pendientes() {
  const out = [];
  Object.entries(S.pj || {}).forEach(([id, pj]) => (pj && Array.isArray(pj.hechizos) ? pj.hechizos : []).forEach((s, i) => { if (pendiente(s)) out.push({ id, pj, i, s }); }));
  return out.sort((a, b) => String(a.pj.nombre || '').localeCompare(String(b.pj.nombre || ''), 'es'));
}
/* the master approves (aprobar = true) or rejects the spell i of the sheet id; n: its name, to be sure it is the same one */
async function decidir(id, i, n, aprobar) {
  if (S.owner !== true || !S.db) return false;
  const pj = S.pj[id];
  if (!pj) return false;
  const hz = JSON.parse(JSON.stringify(pj.hechizos || []));
  let j = hz[i] && hz[i].n === n && hz[i].pendiente ? i : hz.findIndex(s => s && s.n === n && s.pendiente);
  if (j < 0) return false;
  if (aprobar) delete hz[j].pendiente; else hz.splice(j, 1);
  const datos = stamp({ hechizos: hz }, false);
  const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(datos), (aprobar ? 'Aprobado «' + n + '» para ' : 'Rechazado «' + n + '»: quitado de la ficha de ') + (pj.nombre || 'el personaje'));
  if (ok) localPut('pj', id, Object.assign({}, S.pj[id] || pj, datos));
  return ok;
}
// the master's two buttons (nothing for anyone else)
function botones(id, i, s) {
  if (S.owner !== true || !S.db) return null;
  const b = (t, ok, cls) => h('button', { type: 'button', class: cls, 'aria-label': t + ' el ritual «' + s.n + '»', onclick: ev => { ev.currentTarget.disabled = true; decidir(id, i, s.n, ok); } }, t);
  return h('span', { class: 'rit-act' }, [b('Aprobar', true, 'btn'), b('Rechazar', false, 'btn ghost')]);
}
const ficha = s => [[s.tec, s.forma].filter(Boolean).join(' '), s.nivel != null && s.nivel !== '' ? 'nivel ' + s.nivel : ''].filter(Boolean).join(', ');
// the master's screen: what is waiting, character by character
function ritualesSec() {
  if (S.owner !== true) return null;
  const L = pendientes();
  if (!L.length) return null;
  return h('section', { class: 'rit-pend', 'aria-labelledby': 'rit-pend-h' }, [
    h('h3', { id: 'rit-pend-h', text: L.length === 1 ? 'Un ritual por aprobar' : L.length + ' rituales por aprobar' }),
    h('p', { class: 'fh', text: 'Los han elegido los jugadores para sus personajes. Hasta que los apruebes salen como pendientes en su ficha; rechazar uno lo quita de ella.' }),
    h('ul', { class: 'rit-list' }, L.map(({ id, pj, i, s }) => h('li', null, [
      h('span', null, [h('a', { href: '#pj--' + id + '--hechizos', text: pj.nombre || 'Sin nombre' }), ': ', h('b', { text: s.n }), ficha(s) ? ' (' + ficha(s) + ')' : '']),
      botones(id, i, s)])))]);
}

export { botones, decidir, pendiente, pendientes, ritualesSec };
