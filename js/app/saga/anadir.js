/* El botón «+» de los libros y textos de la biblioteca: añadirlos a los favoritos o a los proyectos de un personaje de quien mira.
   - Favoritos: personajes/{id}.favoritos = [{ t: 'li' (libros) o 'tx' (textos), id }]. Salen en «Biblioteca» → Favoritos.
   - Proyectos: un objetivo del personaje (objetivos.js) con proyecto: true. Un libro, «Estudiar un libro» (tipo 'leer', campo libro);
     un hechizo, aprenderlo de ese texto (tipo 'hechizo', campo texto; solo los magos); un encantamiento, crear el objeto.
   conMas(tarjeta, t, x): la tarjeta con su botón. abreAnadir(t, x): la ventana. favoritosDe(pjId), misPersonajes(). */
import { artOf, h } from '../base.js';
import { S } from './state.js';
import { dbWrite, localPut, openModal, pjsSorted, sel, stamp } from './core.js';
import { canWrite, esMio, newId, numv } from './rules.js';
import { hechizoTxt } from './proyectos.js';

const txt = v => (v == null ? '' : String(v).trim());
const misPersonajes = () => pjsSorted(false).filter(p => esMio(p._id) && !p.enterrado);
const favoritosDe = id => ((S.pj[id] || {}).favoritos || []).filter(f => f && f.t && f.id);
const esFav = (id, t, x) => favoritosDe(id).some(f => f.t === t && f.id === x._id);
const objetivos = id => ((S.pj[id] || {}).objetivos || []).filter(o => o && o.tipo);
const objetivoDe = (id, t, x) => objetivos(id).find(o => !o.hecho && (t === 'li' ? o.libro : o.texto) === x._id) || null;
const estudiable = l => /^(Summa|Tractatus|Realia)$/.test(l.tipo || 'Summa') && !!txt(l.tema);
const esMago = p => /^(Magus|Maga|Aprendiz)$/.test((p && p.tipo) || '');

async function guarda(id, campo, lista, msg) {
  const d = { [campo]: lista };
  if (!await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(Object.assign({}, d))), msg)) return false;
  localPut('pj', id, Object.assign({}, S.pj[id], d));
  return true;
}
function proyecto(t, x) {
  const o = { id: newId('proyecto'), tipo: 'leer', nombre: txt(x.n), arte: '', meta: 0, nivel: 0, via: '', nota: '', hecho: false, dif: 0, avance: 0, hist: [], proyecto: true };
  if (t === 'li') return Object.assign(o, { libro: x._id });
  const z = { n: txt(x.n), tec: artOf(x.tec) || x.tec || '', forma: artOf(x.forma) || x.forma || '', nivel: numv(x.nivel) };
  ['alc', 'dur', 'obj', 'desc', 'cat', 'ritual'].forEach(k => { if (x[k]) z[k] = x[k]; });
  Object.assign(o, { texto: x._id, nota: hechizoTxt(z) });
  return x.clase === 'enc' ? Object.assign(o, { tipo: 'objeto' }) : Object.assign(o, { tipo: 'hechizo', nivel: z.nivel, via: 'aprender', hechizo: z });
}

/* the character it is added to: the last one chosen here, in this browser */
const CLAVE = () => 'em:anadir:' + ((window.EM_WEB.saga && window.EM_WEB.saga.id) || '');
const ultimo = () => { try { return localStorage.getItem(CLAVE()) || ''; } catch (e) { return ''; } };
const recuerda = id => { try { localStorage.setItem(CLAVE(), id); } catch (e) { /* private mode */ } };

function abreAnadir(t, x, alCambiar) {
  const L = misPersonajes(), nombre = txt(x.n) || (t === 'li' ? 'el libro' : 'el texto'), box = h('div', { class: 'fx' });
  let id = L.some(p => p._id === ultimo()) ? ultimo() : L.length ? L[0]._id : '';
  const boton = (texto, ya, fn) => h('button', { type: 'button', class: ya ? 'btn ghost' : 'btn', onclick: async ev => { ev.currentTarget.disabled = true; await fn(); recuerda(id); pinta(); if (alCambiar) alCambiar(); } }, texto);
  const fila = (titulo, nota, b) => h('div', { class: 'mas-fila' }, [h('div', null, [h('b', { text: titulo }), h('p', { class: 'fh', text: nota })]), b]);
  function pinta() {
    const pj = S.pj[id], quien = (pj && pj.nombre) || 'el personaje', fav = esFav(id, t, x), ob = objetivoDe(id, t, x);
    const no = t === 'li' ? (estudiable(x) ? '' : 'Este libro no se estudia en una estación: solo puede ir a favoritos.') : esMago(pj) ? '' : 'Solo un mago puede aprenderlo o crearlo.';
    const que = t === 'li' ? 'Estudiarlo' : x.clase === 'enc' ? 'Crear el objeto' : 'Aprenderlo de este texto';
    box.replaceChildren(
      fila('Favoritos', fav ? 'Está en los favoritos de ' + quien + '.' : 'Para tenerlo a mano en la pestaña «Favoritos» de la biblioteca.',
        boton(fav ? 'Quitar de favoritos' : 'Añadir a favoritos', fav, () => guarda(id, 'favoritos', fav ? favoritosDe(id).filter(f => !(f.t === t && f.id === x._id)) : favoritosDe(id).concat([{ t: t, id: x._id }]), '«' + nombre + '» ' + (fav ? 'quitado de' : 'añadido a') + ' los favoritos de ' + quien))),
      fila('Proyectos', no && !ob ? no : ob ? 'Está en los proyectos de ' + quien + ' (pestaña Avance, en Objetivos).' : que + ': sale en los Objetivos de ' + quien + ' (pestaña Avance) y en lo que se propone para cada estación.',
        ob ? (ob.proyecto ? boton('Quitar de proyectos', true, () => guarda(id, 'objetivos', objetivos(id).filter(o => o.id !== ob.id), '«' + nombre + '» quitado de los proyectos de ' + quien)) : null)
          : no ? null : boton('Añadir a proyectos', false, () => guarda(id, 'objetivos', objetivos(id).concat([proyecto(t, x)]), '«' + nombre + '» añadido a los proyectos de ' + quien))));
  }
  if (id) pinta();
  const quien = L.length > 1 ? h('label', { class: 'fld' }, [h('span', { class: 'fl', text: 'Personaje' }), sel(L.map(p => [p._id, p.nombre + (p.pnj ? ' (PNJ)' : '')]), id, v => { id = v; recuerda(id); pinta(); })]) : null;
  const close = openModal('Añadir «' + nombre + '»', id ? [quien, box].filter(Boolean) : [h('p', { class: 'note', text: 'No tienes ningún personaje al que añadírselo.' })],
    [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* + if nobody of mine has it; ★ in favourites; ✓ only in projects */
function botonMas(t, x) {
  const b = h('button', { type: 'button', class: 'bk-mas', onclick: ev => { ev.stopPropagation(); abreAnadir(t, x, pinta); } });
  function pinta() {
    const L = misPersonajes(), f = L.filter(p => esFav(p._id, t, x)).map(p => p.nombre), o = L.filter(p => objetivoDe(p._id, t, x)).map(p => p.nombre);
    const que = [f.length ? 'En los favoritos de ' + f.join(', ') : '', o.length ? 'En los proyectos de ' + o.join(', ') : ''].filter(Boolean).join('. ');
    b.textContent = f.length ? '★' : o.length ? '✓' : '+';
    b.classList.toggle('on', !!que);
    b.title = que || 'Añadir a favoritos o a proyectos';
    b.setAttribute('aria-label', 'Añadir «' + (txt(x.n) || 'sin título') + '» a favoritos o a proyectos' + (que ? '. ' + que : ''));
  }
  pinta();
  return b;
}
const puedeAnadir = x => !!S.db && canWrite() && !!x._id && !x.aliada;
const conMas = (tarjeta, t, x) => (puedeAnadir(x) ? h('div', { class: 'bk-caja' }, [tarjeta, botonMas(t, x)]) : tarjeta);

export { abreAnadir, conMas, favoritosDe, misPersonajes, puedeAnadir };
