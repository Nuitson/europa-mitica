/* Acceso a la biblioteca aliada: el máster da a los personajes de la saga acceso a la biblioteca de alianzas aliadas (las de «Otras alianzas»
   cuya relación es «Aliada»). Se guarda en saga/estado → bibAliada, una lista de ids de alianza (los mismos que otrasAlianzas).
   Los libros y los textos de laboratorio de esas alianzas (alianzas/{id}.rec: libros, textos) se ofrecen en las estaciones, con el id
   «al:{documento}:{clave}», junto a los de la biblioteca de la saga:
   - libros: Estudio de una summa o de un tractatus (seasons.js, librosAliados).
   - textos: Laboratorio → aprender de textos (library.js txList con aliada; labwork.js). */
import { h } from '../base.js';
import { S } from './state.js';
import { falta, toast } from './core.js';
import { aliadas, blasonDe, docDeCov } from './covenant.js';
import { numv } from './rules.js';

const accesoIds = () => (S.estado && Array.isArray(S.estado.bibAliada)) ? S.estado.bibAliada : [];
// las alianzas aliadas con acceso (y que siguen siendo aliadas y visibles para quien mira)
const conAcceso = () => { const ids = new Set(accesoIds()); return aliadas().filter(c => ids.has(c._id)); };
const recDe = c => { const d = docDeCov(c); return d && d.rec ? { id: Object.keys(S.al).find(k => S.al[k] === d) || '', n: c.n, rec: d.rec } : null; };
const idAl = (doc, k) => 'al:' + doc + ':' + k;

/* los libros de esas bibliotecas, como los de la saga (con _id propio) */
function librosAliados() {
  const out = [];
  conAcceso().forEach(c => { const r = recDe(c); if (r) (r.rec.libros || []).forEach(l => out.push(Object.assign({}, l, { _id: idAl(r.id, l.k), aliada: c.n, blason: blasonDe(c) }))); });
  return out;
}
/* los textos de laboratorio, como los de txList */
function textosAliados() {
  const out = [];
  conAcceso().forEach(c => { const r = recDe(c); if (r) (r.rec.textos || []).forEach(t => out.push(Object.assign({}, t, { _id: idAl(r.id, t.k), src: 'aliada', nivel: numv(t.nivel), agotado: [], prop: c.n, aliada: c.n, blason: blasonDe(c), autor: t.autor || c.n }))); });
  return out;
}
const libroAliado = id => (String(id).startsWith('al:') ? librosAliados().find(x => x._id === id) || null : null);

/* el botón y el desplegable (en Estaciones): el máster elige una alianza aliada y el botón le da o le quita el acceso a su biblioteca */
function accesoBox(master, guarda) {
  const L = aliadas(), dentro = new Set(accesoIds());
  const box = h('div', { class: 'cov-aliadas' });
  if (master) {
    const s = h('select', { class: 'cov-aliadas-sel', 'aria-label': 'Alianza aliada', disabled: L.length ? null : true },
      [h('option', { value: '', text: L.length ? 'Alianzas aliadas (' + L.length + ')…' : 'Sin alianzas aliadas' })].concat(L.map(c => h('option', { value: c._id, text: c.n + (dentro.has(c._id) ? ' ✓ con acceso' : '') + (c.oculta ? ' (oculta)' : '') }))));
    const b = h('button', { type: 'button', class: 'btn ghost', title: 'Elige una alianza aliada y pulsa: sus libros y textos de laboratorio los pueden usar los personajes. Si ya tiene acceso, se quita.',
      onclick: async () => {
        const id = s.value; if (!id) { falta(s, 'Elige antes una alianza aliada en el desplegable.'); return; }
        const c = L.find(x => x._id === id), on = dentro.has(id);
        const next = on ? accesoIds().filter(x => x !== id) : accesoIds().concat(id);
        b.disabled = true;
        const ok = await guarda({ bibAliada: next }, on ? 'Sin acceso a la biblioteca de ' + c.n : 'Los personajes acceden a la biblioteca de ' + c.n);
        if (!ok) b.disabled = false;
      } }, 'Acceso a la biblioteca aliada');
    box.append(b, s);
  } else box.appendChild(h('span', { class: 'fl', text: 'Acceso a la biblioteca aliada' }));
  const hoy = conAcceso();
  box.appendChild(h('span', { class: 'fh', text: hoy.length ? 'Con acceso: ' + hoy.map(c => c.n + ' (' + ((recDe(c) || { rec: {} }).rec.libros || []).length + ' libros, ' + ((recDe(c) || { rec: {} }).rec.textos || []).length + ' textos)').join(', ') + '.' : 'Ninguna alianza aliada con acceso.' }));
  return box;
}

export { accesoBox, accesoIds, conAcceso, libroAliado, librosAliados, textosAliados };
