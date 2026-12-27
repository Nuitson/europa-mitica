/* Puntos de Confianza (Reglas básicas, «Aspectos básicos del personaje», p. 28): los magos y compañeros (y los personajes importantes)
   tienen una Puntuación de Confianza (normalmente 1) y Puntos de Confianza (empiezan con 3). Cada punto gastado da +3 al total de una tirada,
   hasta tantos a la vez como la Puntuación; se puede gastar después de tirar, salvo si se pifia, y no sirve en las tiradas de estudio de
   una estación. Los puntos gastados no se recuperan. El narrador reparte puntos al acabar la sesión. La Puntuación solo sube por
   acontecimientos largos. Se guarda en la ficha: pj.confianza (Puntuación) y pj.confPts (Puntos; sin guardar, 3). */
import { h } from '../base.js';
import { S, tkey } from './state.js';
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
/* the Virtues and Flaws that change it (the compendium): Determinación (Self-Confident) and Personalidad Heroica, Confidence 2;
   Poca Determinación (Low Self-Worth), none; Ferocidad gives a grog Confidence, only when its animal ferocity springs up */
const vdKeys = pj => (pj && pj.virtudes || []).concat(pj && pj.defectos || []).filter(x => x && typeof x === 'object').map(x => tkey((x.n || '') + ' ' + (x.en || '')));
const tiene = (pj, re) => vdKeys(pj).some(k => re.test(k));
const RE_DOS = /^(determinacion|self-confident|personalidad-heroica|heroic-personality)\b/;
const RE_CERO = /^(poca-determinacion|low-self-worth|low-self-confidence)\b/;
const RE_FERO = /^(ferocidad|ferocity)\b/;
const conConfianza = pj => !!pj && pj.tipo !== 'Criatura' && (pj.tipo !== 'Grog' || tiene(pj, RE_FERO));
// the score: what the sheet says, at least 2 with Determinación or Personalidad Heroica, 0 with Poca Determinación
function puntuacion(pj) {
  const base = Math.max(0, numv(pj && pj.confianza));
  if (tiene(pj, RE_CERO)) return { v: 0, por: 'Poca Determinación' };
  if (tiene(pj, RE_DOS) && base < 2) return { v: 2, por: vdKeys(pj).some(k => /^(personalidad-heroica|heroic)/.test(k)) ? 'Personalidad Heroica' : 'Determinación' };
  return { v: base, por: '' };
}
const punt = pj => puntuacion(pj).v;
const puntosDe = pj => (pj && pj.confPts != null && pj.confPts !== '' ? Math.max(0, numv(pj.confPts)) : tiene(pj, RE_CERO) ? 0 : tiene(pj, RE_DOS) ? 5 : INICIAL);

// Poca Determinación: «nunca tendrás Puntos de Confianza»
const puedeGanar = pj => conConfianza(pj) && !tiene(pj, RE_CERO);
/* the Points a season's adventure gave (avance/{id}.confAv), on the sheet: what changes from what its entry gave before (antes) to what it gives now. They count at once,
   as those of the end of a session; the entry changed or deleted takes back its own (never below 0). Goes in the batch b, after anything that writes the whole sheet;
   returns the new Points, or null */
function confAventura(b, id, antes, ahora) {
  const pj = S.pj[id], dif = Math.max(0, numv(ahora)) - Math.max(0, numv(antes));
  if (!pj || !dif) return null;
  const v = Math.max(0, puntosDe(pj) + dif);
  b.update('personajes/' + id, stamp({ confPts: v }, false));
  return v;
}
const ponConf = (id, v) => { if (v != null) localPut('pj', id, Object.assign({}, S.pj[id], { confPts: v })); };

async function guarda(id, patch, ok) {
  const datos = stamp(patch, false);
  const bien = await dbWrite(() => S.db.doc('personajes/' + id).update(datos), ok);
  if (bien) localPut('pj', id, Object.assign({}, S.pj[id], patch));
  return bien;
}

/* spends one Point (+3 to a roll); false when it cannot (no Points, Score 0, not allowed or the write failed) */
async function gastaUno(id) {
  const pj = S.pj[id];
  if (!pj || !canWrite()) return false;
  const t = puntosDe(pj);
  if (t < 1 || puntuacion(pj).v < 1) { toast(t < 1 ? 'No le quedan Puntos de Confianza.' : 'Con Puntuación 0 no se puede gastar Confianza.'); return false; }
  return guarda(id, { confPts: t - 1 }, 'Un Punto de Confianza gastado: +3 a la tirada (quedan ' + (t - 1) + ')');
}
/* the «−» next to Confianza (sheet, spells, equipment and the master's screen): spends one Point. null without the right to write */
function botonMenos(id) {
  const pj = S.pj[id];
  if (!pj || !conConfianza(pj) || !canWrite()) return null;
  const sin = puntosDe(pj) < 1 || puntuacion(pj).v < 1;
  const b = h('button', { type: 'button', class: 'esp-btn conf-menos', 'aria-label': 'Gastar un Punto de Confianza', title: sin ? (puntosDe(pj) < 1 ? 'No le quedan Puntos de Confianza' : 'Con Puntuación 0 no se gasta Confianza') : 'Gastar un Punto de Confianza (+3 a la tirada)', disabled: sin ? true : null }, '−');
  b.addEventListener('click', async () => { b.disabled = true; if (!(await gastaUno(id))) b.disabled = false; });
  return b;
}

/* one character: spend (a button for each number of Points that can go at once: as many as the score), gain, raise the score */
function openConfianza(id) {
  const pj = S.pj[id];
  if (!pj) return;
  const can = canWrite();
  const estado = h('p', { class: 'note', 'aria-live': 'polite' }), botones = h('div', { class: 'cf-gastar' });
  const dibuja = () => {
    const p = S.pj[id], pu = puntuacion(p), tengo = puntosDe(p), tope = Math.min(pu.v, tengo);
    estado.textContent = 'Puntuación de Confianza ' + pu.v + (pu.por ? ' (por ' + pu.por + ')' : '') + ' · ' + tengo + (tengo === 1 ? ' Punto' : ' Puntos') + ' de Confianza.'
      + (pu.v > 1 ? ' De una vez puede gastar hasta ' + pu.v + '.' : pu.v === 1 ? ' De una vez, 1 (con Determinación o Personalidad Heroica, hasta 2).' : '');
    if (!can) return;
    botones.replaceChildren(...(tope ? Array.from({ length: tope }, (_, i) => i + 1).map(k => {
      const b = h('button', { type: 'button', class: k === 1 ? 'btn' : 'btn ghost' }, 'Gastar ' + k + ' (+' + 3 * k + ')');
      b.addEventListener('click', async () => {
        const t = puntosDe(S.pj[id]);
        botones.querySelectorAll('button').forEach(x => { x.disabled = true; });
        if (await guarda(id, { confPts: t - k }, 'Confianza: +' + 3 * k + ' a la tirada, ' + (t - k === 1 ? 'queda 1' : 'quedan ' + (t - k)))) dibuja();
        else botones.querySelectorAll('button').forEach(x => { x.disabled = false; });
      });
      return b;
    }) : [h('p', { class: 'fh', text: pu.v ? 'No le quedan Puntos de Confianza.' : 'Con Puntuación 0 no se puede gastar Confianza.' }) ]));
  };
  dibuja();
  const body = [estado, h('p', { class: 'fh', text: 'Cada Punto gastado da +3 al total de la tirada, y se pueden gastar de una vez tantos como la Puntuación. Se gasta después de tirar, salvo si se pifia (con un cero que no llega a pifia, sí). No sirve en las tiradas de estudio de una estación. Lo gastado no se recupera.'
    + (pj.tipo === 'Grog' ? ' Por Ferocidad, solo cuando su ferocidad animal salte de forma natural.' : '') })];
  if (can) {
    const gana = h('button', { type: 'button', class: 'btn ghost' }, 'Ganar 1 Punto');
    gana.addEventListener('click', async () => { gana.disabled = true; if (await guarda(id, { confPts: puntosDe(S.pj[id]) + 1 }, 'Un Punto de Confianza más')) dibuja(); gana.disabled = false; });
    const sube = h('button', { type: 'button', class: 'btn ghost' }, 'Subir la Puntuación');
    sube.addEventListener('click', async () => {
      if (!window.confirm('La Puntuación de Confianza solo sube por acontecimientos de larga duración que aumentan la autoestima (por ejemplo, quince años de aprendizaje de un Tytalus). ¿Subirla en uno?')) return;
      const nueva = punt(S.pj[id]) + 1;
      sube.disabled = true; if (await guarda(id, { confianza: nueva }, 'Puntuación de Confianza: ' + nueva)) dibuja(); sube.disabled = false;
    });
    body.push(botones, h('div', { class: 'actions' }, [gana, sube]));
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
export { botonMenos, conConfianza, confAventura, ponConf, puedeGanar, gastaUno, guarda, INICIAL, openConfianza, openSesionConfianza, puntosDe, puntuacion, SESION };
