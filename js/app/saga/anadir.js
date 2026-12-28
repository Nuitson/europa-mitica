/* «Textos que quiero estudiar»: el botón «+» de los hechizos, los encantamientos y los libros de la biblioteca los apunta en la lista de un personaje de quien mira.
   personajes/{id}.estudiar = [{ t: 'li' (libros) o 'tx' (textos de hechizos y de encantamientos), id }]. La lista sale en su pestaña Avance (pjEstudiar, en
   tarjetalibro.js) y, al elegir qué estudia en una estación, esos van los primeros, menos los encantamientos, que no se aprenden (labwork.js y los selectores de libro de seasons.js).
   La carta «Servicio a la alianza» lo apunta como proyecto de la alianza principal: el libro o el texto lleva encargo (una clave nueva cada vez),
   y sale entre los «Proyectos de la alianza» al elegir la actividad de una estación a su servicio, que lo anota en serv.proy (proyectosAlianza).
   conMas(tarjeta, t, x): la tarjeta con su botón. botonEstudiar(t, x): el de la ventana del libro o del texto. quiere(pjId, t, id): si está. */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, localPut, openModal, pjsSorted, stamp } from './core.js';
import { canWrite, curSeason, esMio, newId, numv, puede as permiso, skey, sname } from './rules.js';
import { retratoPj } from './imagenes.js';
import { encDeTipo } from './library.js';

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

/* the projects of the covenant: a book to copy, or an effect (of a spell or of an enchantment) to put in an item.
   docDe: its document, [collection, key in S, id]; a text that is only in the archive's sheet or comes from a season has none */
const docDe = (t, x) => { const id = t === 'li' ? x._id : x.doc || x._id; return S[t] && S[t][id] ? [t === 'li' ? 'libros' : 'textos', t, id] : null; };
const encargoDe = (t, x) => { const D = docDe(t, x); return (D && S[D[1]][D[2]].encargo) || ''; };
const puedeEncargo = (t, x) => { const D = docDe(t, x); return !!D && (t === 'tx' || /^(Summa|Tractatus)$/.test(x.tipo || 'Summa')) && permiso('biblioteca', S[t][D[2]]); };
async function cambiaEncargo(t, x) {
  const [col, k, id] = docDe(t, x), ya = !!encargoDe(t, x), cambio = { encargo: ya ? '' : newId('encargo') };
  if (!await dbWrite(() => S.db.doc(col + '/' + id).update(stamp(cambio)), '«' + (txt(x.n) || 'Sin título') + '» ' + (ya ? 'quitado de' : 'añadido a') + ' los proyectos de la alianza')) return false;
  localPut(k, id, Object.assign({}, S[k][id], cambio));
  return true;
}
/* who works on it: the seasons at its service that chose it. { hecho: it is finished, txt } */
function encargoVa(clave, tipo) {
  const L = Object.values(S.av || {}).filter(e => e && e.serv && e.serv.proy === clave && e.tipo === tipo).sort((a, b) => skey(Number(a.anio), Number(a.est)) - skey(Number(b.anio), Number(b.est))), u = L[L.length - 1];
  if (!u) return { hecho: false, txt: '' };
  const fin = !!(u.obj ? u.obj.fin : u.cop && u.cop.fin), hecho = fin && skey(Number(u.anio), Number(u.est)) < skey(...curSeason());
  return { hecho: hecho, txt: (hecho ? 'Hecho por ' : 'Lo lleva ') + ((S.pj[u.pj] || {}).nombre || '?') + ' · ' + sname(Number(u.anio), Number(u.est)) };
}
/* the season each project asks for, as what the window starts from (seasons.js, openXpEditor) */
function preDe(t, x) {
  if (t === 'li') return { tipo: 'Copiar un libro', cop: { modo: 'detallada', proyecto: '', libros: [{ id: x._id, copias: 1 }] } };
  const enc = x.clase === 'enc';
  return { tipo: 'Laboratorio: crear un objeto mágico', obj: { n: enc ? txt(x.n) : 'Objeto de «' + txt(x.n) + '»', efecto: (enc ? [x.alc, x.dur, x.obj, x.extra, txt(x.usos) ? 'usos al día: ' + txt(x.usos) : ''] : [x.n, x.alc, x.dur, x.obj]).map(txt).filter(Boolean).join(', '),
    tec: x.tec || '', forma: x.forma || '', nivel: numv(x.nivel) || '', enc: (enc && encDeTipo(x.tipo)) || 'menor', ...(enc ? { texto: x._id } : {}) } };   // (an enchantment starts with its text: actividades.js)
}
/* those still to do, for a season at the service of the covenant: [{ clave, n, da, hay, pre }] */
function proyectosAlianza() {
  const de = t => Object.keys(S[t] || {}).filter(id => S[t][id] && S[t][id].encargo).map(id => [t, Object.assign({ _id: id }, S[t][id])]);
  return de('tx').concat(de('li')).map(([t, x]) => { const pre = preDe(t, x), va = encargoVa(x.encargo, pre.tipo); return { clave: x.encargo, n: txt(x.n) || 'Sin título', da: t === 'li' ? 'Copiar el libro' : x.clase === 'enc' ? 'Crear el objeto encantado' : 'Crear un objeto con este hechizo', hay: va.txt, hecho: va.hecho, pre: pre }; })
    .filter(p => !p.hecho).sort((a, b) => a.n.localeCompare(b.n, 'es'));
}

/* with only one place to put it, the button puts it there or takes it off; with several, a window with a card for each: his characters and the covenant */
async function pulsa(t, x, alCambiar) {
  const L = quienes(t), al = puedeEncargo(t, x);
  if (L.length + (al ? 1 : 0) === 1) { if (await (al ? cambiaEncargo(t, x) : cambia(L[0]._id, t, x))) alCambiar(); return; }
  const caja = h('div', { class: 'act-gr anade-g' });
  const carta = (img, n, da, esta, hace) => {
    const b = h('button', { type: 'button', class: 'act-t', onclick: async () => { b.disabled = true; await hace(); b.disabled = false; pon(); alCambiar(); } }), l = h('span', { class: 'act-da' });
    const pon = () => { const [si, que] = esta(); b.setAttribute('aria-pressed', String(si)); l.textContent = si ? '✓ ' + que : da; };
    b.append(img, h('span', { class: 'act-tx' }, [h('b', { text: n }), l])); pon();
    return b;
  };
  if (al) caja.append(carta(h('img', { class: 'act-img', src: 'img/actividades/' + (t === 'li' ? 'copiar' : 'objeto') + '.svg', alt: '', width: '56', height: '56' }), 'Servicio a la alianza', 'Proyecto para una estación de servicio',
    () => { const k = encargoDe(t, x); return [!!k, (k && encargoVa(k, preDe(t, x).tipo).txt) || 'Es proyecto de la alianza']; }, () => cambiaEncargo(t, x)));
  L.forEach(p => caja.append(carta(retratoPj(p, 'act-img'), p.nombre + (p.pnj ? ' (PNJ)' : ''), 'Quiere estudiarlo', () => [quiere(p._id, t, x._id), 'En su lista'], () => cambia(p._id, t, x))));
  const close = openModal('Añadir «' + (txt(x.n) || 'Sin título') + '» a la lista', [caja], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* what is studied: spells, enchantments, and the books that teach an Art or an Ability (not those of an allied library) */
const puede = (t, x) => !!S.db && canWrite() && !!x._id && !x.aliada && (t === 'tx' || (!!S.li[x._id] && /^(Summa|Tractatus|Realia)$/.test(x.tipo || 'Summa') && !!txt(x.tema))) && (quienes(t).length > 0 || puedeEncargo(t, x));
const deQuien = (t, x) => quienes(t).filter(p => quiere(p._id, t, x._id)).map(p => p.nombre);
const enLista = (t, x) => { const L = deQuien(t, x); return [L.length ? 'Lo quiere estudiar ' + L.join(', ') : '', encargoDe(t, x) ? 'Proyecto de la alianza' : ''].filter(Boolean).join('. '); };

/* the round button of a card: + or, if one of mine has it on the list, ✓ */
function botonMas(t, x) {
  const b = h('button', { type: 'button', class: 'bk-mas', onclick: () => pulsa(t, x, pinta) });
  function pinta() {
    const que = enLista(t, x);
    b.textContent = que ? '✓' : '+';
    b.classList.toggle('on', !!que);
    b.title = que || 'Añadir a la lista';
    b.setAttribute('aria-label', 'Añadir a la lista: «' + (txt(x.n) || 'Sin título') + '»' + (que ? '. ' + que : ''));
  }
  pinta();
  return b;
}
const conMas = (tarjeta, t, x) => (puede(t, x) ? h('div', { class: 'bk-caja' }, [tarjeta, botonMas(t, x)]) : tarjeta);
function botonEstudiar(t, x) {
  if (!puede(t, x)) return null;
  const b = h('button', { type: 'button', class: 'btn ghost', onclick: () => pulsa(t, x, pinta) });
  function pinta() { b.textContent = enLista(t, x) ? '✓ En la lista' : '+ Añadir a la lista'; }
  pinta();
  return b;
}

export { botonEstudiar, cambia, conMas, estudiarDe, proyectosAlianza, quiere };
