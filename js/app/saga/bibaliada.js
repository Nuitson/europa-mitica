/* Biblioteca de otras alianzas: el máster da a cada personaje, en la pestaña «Interacciones» de la alianza (interacciones.js, visitas.js), la casilla
   «Biblioteca». Los libros y los textos de laboratorio de esa alianza (alianzas/{id}.rec: libros, textos) se ofrecen entonces en las estaciones, con el id
   «al:{documento}:{clave}», junto a los de la biblioteca de la saga:
   - libros: Estudio de una summa o de un tractatus (seasons.js, librosAliados).
   - textos: Laboratorio → aprender de textos (library.js txList con aliada; labwork.js).
   (El botón «Acceso a la biblioteca aliada» de Estaciones y su lista saga/estado → bibAliada ya no se usan.) */
import { S } from './state.js';
import { blasonDe, docDeCov } from './covenant.js';
import { numv } from './rules.js';
import { bibVisitas } from './visitas.js';

// las alianzas cuya biblioteca puede usar el personaje: las que visita con la casilla «Biblioteca» (sin personaje, las de cualquiera, para buscar un libro por su id)
const conAcceso = pjId => bibVisitas(pjId);
const recDe = c => { const d = docDeCov(c); return d && d.rec ? { id: Object.keys(S.al).find(k => S.al[k] === d) || '', n: c.n, rec: d.rec } : null; };
const idAl = (doc, k) => 'al:' + doc + ':' + k;

/* los libros de esas bibliotecas, como los de la saga (con _id propio) */
function librosAliados(pjId) {
  const out = [];
  conAcceso(pjId).forEach(c => { const r = recDe(c); if (r) (r.rec.libros || []).forEach(l => out.push(Object.assign({}, l, { _id: idAl(r.id, l.k), aliada: c.n, blason: blasonDe(c) }))); });
  return out;
}
/* los textos de laboratorio, como los de txList */
function textosAliados(pjId) {
  const out = [];
  conAcceso(pjId).forEach(c => { const r = recDe(c); if (r) (r.rec.textos || []).forEach(t => out.push(Object.assign({}, t, { _id: idAl(r.id, t.k), src: 'aliada', nivel: numv(t.nivel), agotado: [], prop: c.n, aliada: c.n, blason: blasonDe(c), autor: t.autor || c.n }))); });
  return out;
}
const libroAliado = id => (String(id).startsWith('al:') ? librosAliados().find(x => x._id === id) || null : null);

export { conAcceso, libroAliado, librosAliados, textosAliados };
