/* Puntos de Confianza (Reglas básicas, «Aspectos básicos del personaje», p. 28): los magos y compañeros (y los personajes importantes)
   tienen una Puntuación de Confianza (normalmente 1) y Puntos de Confianza (empiezan con 3). Cada punto gastado da +3 al total de una tirada,
   hasta tantos a la vez como la Puntuación; se puede gastar después de tirar, salvo si se pifia, y no sirve en las tiradas de estudio de
   una estación. Los puntos gastados no se recuperan. El narrador reparte puntos al acabar la sesión. La Puntuación solo sube por
   acontecimientos largos. Se guarda en la ficha: pj.confianza (Puntuación) y pj.confPts (Puntos; sin guardar, 3). */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, field, inp, localPut, openModal, pjsSorted, stamp, toast } from './core.js';
import { canWrite, numv } from './rules.js';

const INICIAL = 3;
const SESION = [
  ['personal', 'Alcanzó un objetivo personal'],
  ['grupo', 'Colaboró en un objetivo del grupo, aunque no fuera suyo'],
  ['tarea', 'Tuvo éxito en una tarea complicada (solo uno por sesión)'],
  ['juego', 'Jugó bien y de forma amena (interpretó bien y ayudó a la mesa)'],
  ['bono', 'Bono: algo que merece premio y no entra en lo anterior (solo uno por sesión)']
];
const conConfianza = pj => !!pj && pj.tipo !== 'Grog' && pj.tipo !== 'Criatura';
const puntosDe = pj => (pj && pj.confPts != null && pj.confPts !== '' ? Math.max(0, numv(pj.confPts)) : INICIAL);
const punt = pj => Math.max(0, numv(pj && pj.confianza));

async function guarda(id, patch, ok) {
  const datos = stamp(patch, false);
  const bien = await dbWrite(() => S.db.doc('personajes/' + id).update(datos), ok);
  if (bien) localPut('pj', id, Object.assign({}, S.pj[id], patch));
  return bien;
}

/* one character: spend, gain, raise the score */
function openConfianza(id) {
  const pj = S.pj[id];
  if (!pj) return;
  const can = canWrite();
  const estado = h('p', { class: 'note', 'aria-live': 'polite' });
  const dibuja = () => { const p = S.pj[id]; estado.textContent = 'Puntuación de Confianza ' + punt(p) + ' · ' + puntosDe(p) + (puntosDe(p) === 1 ? ' Punto' : ' Puntos') + ' de Confianza.'; };
  dibuja();
  const n = inp('1', () => {}, { type: 'number', inputmode: 'numeric', min: '1', style: 'width:5em', 'aria-label': 'Puntos a gastar' });
  const body = [estado, h('p', { class: 'fh', text: 'Cada Punto gastado da +3 al total de la tirada, y se pueden gastar de una vez tantos como la Puntuación. Se gasta después de tirar, salvo si se pifia (con un cero que no llega a pifia, sí). No sirve en las tiradas de estudio de una estación. Lo gastado no se recupera.' })];
  if (can) {
    const gasta = h('button', { type: 'button', class: 'btn' }, 'Gastar');
    gasta.addEventListener('click', async () => {
      const p = S.pj[id], k = Math.max(1, Math.round(numv(n.value))), tope = punt(p), tengo = puntosDe(p);
      if (!tope) { toast('Con Puntuación 0 no se puede gastar Confianza.'); return; }
      if (k > tope) { toast('De una vez solo se pueden gastar ' + tope + ' (la Puntuación de Confianza).'); return; }
      if (k > tengo) { toast('Solo quedan ' + tengo + ' Puntos.'); return; }
      gasta.disabled = true;
      if (await guarda(id, { confPts: tengo - k }, 'Confianza: +' + 3 * k + ' a la tirada, quedan ' + (tengo - k))) dibuja();
      gasta.disabled = false;
    });
    const gana = h('button', { type: 'button', class: 'btn ghost' }, 'Ganar 1 Punto');
    gana.addEventListener('click', async () => { gana.disabled = true; if (await guarda(id, { confPts: puntosDe(S.pj[id]) + 1 }, 'Un Punto de Confianza más')) dibuja(); gana.disabled = false; });
    const sube = h('button', { type: 'button', class: 'btn ghost' }, 'Subir la Puntuación');
    sube.addEventListener('click', async () => {
      if (!window.confirm('La Puntuación de Confianza solo sube por acontecimientos de larga duración que aumentan la autoestima (por ejemplo, quince años de aprendizaje de un Tytalus). ¿Subirla en uno?')) return;
      sube.disabled = true; if (await guarda(id, { confianza: punt(S.pj[id]) + 1 }, 'Puntuación de Confianza: ' + (punt(S.pj[id]) + 1))) dibuja(); sube.disabled = false;
    });
    body.push(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Gastar ', n, ' ' ]), gasta]), h('div', { class: 'actions' }, [gana, sube]));
  }
  const close = openModal('Confianza · ' + pj.nombre, body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* the master, at the end of a session: who earned what */
function openSesionConfianza() {
  const lista = pjsSorted(false).filter(conConfianza);
  const sel_ = {}; lista.forEach(p => { sel_[p._id] = new Set(); });
  const total = id => sel_[id].size;
  const filas = lista.map(p => {
    const n = h('b', { text: '0' });
    const cks = SESION.map(([k, t]) => h('label', { class: 'fh cf-ck', style: 'display:block' }, [h('input', { type: 'checkbox', onchange: ev => { if (ev.target.checked) sel_[p._id].add(k); else sel_[p._id].delete(k); n.textContent = String(total(p._id)); } }), ' ' + t]));
    return h('details', { class: 'cf-pj' }, [h('summary', null, [p.nombre + ' (tiene ' + puntosDe(p) + ') → +', n]), h('div', null, cks)]);
  });
  const body = [h('p', { class: 'fh', text: 'Un Punto de Confianza por cada objetivo que el personaje haya logrado en la sesión. Para ganarlos debe haber jugado un tiempo significativo y colaborado en su desarrollo. Normalmente salen dos o tres por sesión.' })];
  if (!lista.length) body.push(h('p', { class: 'note', text: 'No hay personajes con Confianza (los grogs no la tienen).' }));
  else body.push(...filas);
  const ok = h('button', { type: 'button', class: 'btn' }, 'Repartir');
  ok.addEventListener('click', async () => {
    const quien = lista.filter(p => total(p._id) > 0);
    if (!quien.length) { toast('No has marcado nada.'); return; }
    ok.disabled = true;
    let hechos = 0;
    for (const p of quien) if (await guarda(p._id, { confPts: puntosDe(S.pj[p._id]) + total(p._id) }, null)) hechos++;
    toast('Puntos de Confianza repartidos a ' + hechos + (hechos === 1 ? ' personaje.' : ' personajes.'));
    close();
  });
  const close = openModal('Puntos de Confianza de la sesión', body, [lista.length ? ok : null, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')].filter(Boolean));
}
export { conConfianza, INICIAL, openConfianza, openSesionConfianza, puntosDe, SESION };
