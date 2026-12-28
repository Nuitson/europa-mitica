/* «Textos que quiero estudiar»: el botón «+» de los hechizos, los encantamientos y los libros de la biblioteca los apunta en la lista de un personaje de quien mira.
   personajes/{id}.estudiar = [{ t: 'li' (libros) o 'tx' (textos de hechizos y de encantamientos), id }]. La lista sale en su pestaña Avance (pjEstudiar, en
   tarjetalibro.js) y, al elegir qué estudia en una estación, esos van los primeros, menos los encantamientos, que no se aprenden (labwork.js y los selectores de libro de seasons.js).
   conMas(tarjeta, t, x): la tarjeta con su botón. botonEstudiar(t, x): el de la ventana del libro o del texto. quiere(pjId, t, id): si está. */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, localPut, openModal, pjsSorted, sel, stamp } from './core.js';
import { canWrite, esMio } from './rules.js';

const txt = v => (v == null ? '' : String(v).trim());
const esMago = p => /^(Magus|Maga|Aprendiz)$/.test((p && p.tipo) || '');
/* my characters that can study it: a spell or an enchantment, only the magi; a creature studies nothing */
const quienes = t => pjsSorted(false).filter(p => esMio(p._id) && !p.enterrado && p.tipo !== 'Criatura' && (t === 'li' || esMago(p)));
const estudiarDe = id => ((S.pj[id] || {}).estudiar || []).filter(f => f && f.t && f.id);
const quiere = (pjId, t, id) => estudiarDe(pjId).some(f => f.t === t && f.id === id);

/* on or off the list of that character */
async function cambia(pjId, t, x) {
  const ya = quiere(pjId, t, x._id), lista = ya ? estudiarDe(pjId).filter(f => !(f.t === t && f.id === x._id)) : estudiarDe(pjId).concat([{ t: t, id: x._id }]);
  if (!await dbWrite(() => S.db.doc('personajes/' + pjId).update(stamp({ estudiar: lista })), '«' + (txt(x.n) || 'Sin título') + '» ' + (ya ? 'quitado de' : 'añadido a') + ' los textos que quiere estudiar ' + ((S.pj[pjId] || {}).nombre || 'el personaje'))) return false;
  localPut('pj', pjId, Object.assign({}, S.pj[pjId], { estudiar: lista }));
  return true;
}

/* the character it is added to: the last one chosen here, in this browser */
const CLAVE = () => 'em:estudiar:' + ((window.EM_WEB.saga && window.EM_WEB.saga.id) || '');
const ultimo = () => { try { return localStorage.getItem(CLAVE()) || ''; } catch (e) { return ''; } };
const recuerda = id => { try { localStorage.setItem(CLAVE(), id); } catch (e) { /* private mode */ } };

/* with one character, the button puts it on the list or takes it off; with several, a window asks whose */
async function pulsa(t, x, alCambiar) {
  const L = quienes(t);
  if (L.length === 1) { if (await cambia(L[0]._id, t, x)) alCambiar(); return; }
  let id = L.some(p => p._id === ultimo()) ? ultimo() : L[0]._id;
  const nota = h('p', { class: 'fh', 'aria-live': 'polite' });
  const b = h('button', { type: 'button', class: 'btn', onclick: async () => { b.disabled = true; await cambia(id, t, x); recuerda(id); b.disabled = false; pinta(); alCambiar(); } });
  function pinta() {
    const ya = quiere(id, t, x._id), n = (S.pj[id] || {}).nombre || 'El personaje';
    nota.textContent = x.clase === 'enc' ? (ya ? n + ' lo tiene en su lista, en la pestaña Avance de su ficha.' : 'Saldrá en su lista, en la pestaña Avance de su ficha.')
      : ya ? n + ' lo tiene en su lista: le sale el primero al elegir qué estudia en una estación.' : 'Al elegir qué estudia en una estación, le saldrá el primero.';
    b.textContent = ya ? 'Quitar de la lista' : 'Añadir a la lista';
    b.className = ya ? 'btn ghost' : 'btn';
  }
  pinta();
  const close = openModal('Quiero estudiar «' + (txt(x.n) || 'Sin título') + '»', [h('label', { class: 'fld' }, [h('span', { class: 'fl', text: 'Personaje' }), sel(L.map(p => [p._id, p.nombre + (p.pnj ? ' (PNJ)' : '')]), id, v => { id = v; recuerda(id); pinta(); })]), nota],
    [b, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* what is studied: spells, enchantments, and the books that teach an Art or an Ability (not those of an allied library) */
const puede = (t, x) => !!S.db && canWrite() && !!x._id && !x.aliada && (t === 'tx' || (!!S.li[x._id] && /^(Summa|Tractatus|Realia)$/.test(x.tipo || 'Summa') && !!txt(x.tema))) && quienes(t).length > 0;
const deQuien = (t, x) => quienes(t).filter(p => quiere(p._id, t, x._id)).map(p => p.nombre);

/* the round button of a card: + or, if one of mine has it on the list, ✓ */
function botonMas(t, x) {
  const b = h('button', { type: 'button', class: 'bk-mas', onclick: () => pulsa(t, x, pinta) });
  function pinta() {
    const L = deQuien(t, x), que = L.length ? 'Lo quiere estudiar ' + L.join(', ') : '';
    b.textContent = L.length ? '✓' : '+';
    b.classList.toggle('on', !!L.length);
    b.title = que || 'Añadir a los textos que quiero estudiar';
    b.setAttribute('aria-label', 'Textos que quiero estudiar: «' + (txt(x.n) || 'Sin título') + '»' + (que ? '. ' + que : ''));
  }
  pinta();
  return b;
}
const conMas = (tarjeta, t, x) => (puede(t, x) ? h('div', { class: 'bk-caja' }, [tarjeta, botonMas(t, x)]) : tarjeta);
function botonEstudiar(t, x) {
  if (!puede(t, x)) return null;
  const b = h('button', { type: 'button', class: 'btn ghost', onclick: () => pulsa(t, x, pinta) });
  function pinta() { b.textContent = deQuien(t, x).length ? '✓ Quiero estudiarlo' : '+ Quiero estudiarlo'; }
  pinta();
  return b;
}

export { botonEstudiar, cambia, conMas, estudiarDe, quiere };
