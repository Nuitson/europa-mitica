/* La pestaña «Historia» de un personaje: sus datos personales, su descripción y una imagen. Nombre y año de nacimiento son los de la ficha;
   lo demás va en pj.historia { padre, madre, lugar, conyuge, hermanos, hijos, parens, filii, residencia, religion, asociaciones, relaciones,
   descripcion, img }. En las listas (cónyuge aparte: hermanos, hijos, filii, asociaciones) va uno por línea; el nombre de un personaje de la
   saga lleva a su ficha. relaciones: [{ n, tipo, nota }] (amigos, enemigos…). Los magos salen en la Orden de Hermes sin anotarlo. */
import { h, norm } from '../base.js';
import { S } from './state.js';
import { dbWrite, falta, field, inp, localPut, openModal, sel, stamp } from './core.js';
import { campoImg, retratoDe, tipoPj } from './imagenes.js';
import { guardaImagen, urlImagen } from './imagenlibro.js';
import { zoomImg } from '../blocks.js';

const MAGO = /^(Magus|Maga)$/;
const RELACIONES = ['Amistad', 'Enemistad', 'Alianza', 'Rivalidad', 'Amor', 'Familia', 'Mentor', 'Protegido', 'Deuda', 'Conocido'];
const TEXTOS = ['lugar', 'residencia', 'religion', 'asociaciones'];   // (not names of people: never a link)
// what the sheet already says: a magus belongs to the Order
const delaFicha = (pj, k) => (k === 'asociaciones' && MAGO.test(pj.tipo || '') ? ['Orden de Hermes' + (pj.casa ? ' (casa ' + pj.casa + ')' : '')] : []);
// (the groups of the page and of the window: [title, [[key, label, list?]]]; parens and filii only for those of the Order)
function grupos(pj) {
  const mago = MAGO.test(pj.tipo || ''), orden = [];
  if (mago || pj.tipo === 'Aprendiz') orden.push(['parens', 'Parens']);
  if (mago) orden.push(['filii', 'Filii', true]);
  return [['Origen', [['lugar', 'Lugar de nacimiento']]],
    ['Familia', [['padre', 'Nombre de su padre'], ['madre', 'Nombre de su madre'], ['conyuge', 'Cónyuge'], ['hermanos', 'Hermanos y hermanas', true], ['hijos', 'Hijos e hijas', true]]],
    orden.length ? ['La Orden de Hermes', orden] : null,
    ['Vida', [['residencia', 'Dónde vive ahora'], ['religion', 'Religión'], ['asociaciones', 'Asociaciones a las que pertenece', true]]]].filter(Boolean);
}
const lineas = v => String(v || '').split(/\n+/).map(x => x.trim()).filter(Boolean);
// a name: a link to its sheet when it is a character of the saga
function persona(nombre) {
  const id = Object.keys(S.pj || {}).find(k => S.pj[k] && norm(S.pj[k].nombre || '') === norm(nombre));
  return id ? h('a', { href: '#pj--' + id + '--historia', text: nombre }) : h('span', { text: nombre });
}

function pjHistoria(content, pj, id, puede) {
  const d = pj.historia || {};
  const dato = (rotulo, valor) => h('div', { class: 'hi-dato' }, [h('dt', { text: rotulo }), h('dd', null, valor || h('span', { class: 'hi-nada', text: 'Sin anotar' }))]);
  const valor = ([k, , lista]) => {
    const fijo = delaFicha(pj, k), L = fijo.concat((lista ? lineas(d[k]) : [String(d[k] || '').trim()].filter(Boolean)).filter(n => !fijo.some(f => norm(f).startsWith(norm(n)))));
    return L.length ? h('ul', { class: 'hi-nombres' }, L.map(n => h('li', null, TEXTOS.includes(k) ? n : persona(n)))) : null;
  };
  const src = urlImagen(d.img);
  const foto = src ? h('img', { class: 'hi-foto', src: src, alt: 'Imagen de ' + (pj.nombre || 'personaje') }) : retratoDe(pj, 'hi-foto');
  if (foto.tagName === 'IMG') zoomImg(foto, foto.src);
  const gr = grupos(pj).map(([t, campos]) => [t, campos.map(c => dato(c[1], valor(c)))]);
  // the name and the year of birth, from the sheet, head the first group
  gr[0][1].unshift(dato('Nombre', h('span', { text: pj.nombre || '' })), dato('Año de nacimiento', pj.nacimiento ? h('span', { text: String(pj.nacimiento) }) : null));
  content.appendChild(h('div', { class: 'hi' }, [
    h('div', { class: 'hi-lado' }, [foto, puede ? h('button', { type: 'button', class: 'btn', onclick: () => editaHistoria(pj, id) }, 'Editar la historia') : null]),
    h('div', { class: 'hi-main' }, [
      ...gr.map(([t, datos]) => h('section', { class: 'hi-grupo' }, [h('h3', { class: 'sh-h', text: t }), h('dl', null, datos)])),
      h('section', { class: 'hi-grupo' }, [h('h3', { class: 'sh-h', text: 'Relaciones' }),
        (d.relaciones || []).length ? h('dl', null, [...new Set(d.relaciones.map(r => r.tipo || 'Conocido'))].map(t => dato(t, h('ul', { class: 'hi-nombres' },
          d.relaciones.filter(r => (r.tipo || 'Conocido') === t).map(r => h('li', null, [persona(r.n), r.nota ? h('small', { class: 'hi-nota', text: ' — ' + r.nota }) : null]))))))
          : h('p', { class: 'hi-nada', text: 'Sin anotar' })]),
      h('section', { class: 'hi-grupo' }, [h('h3', { class: 'sh-h', text: 'Descripción' }),
        ...(lineas(d.descripcion).length ? lineas(d.descripcion).map(p => h('p', { text: p })) : [h('p', { class: 'hi-nada', text: 'Sin anotar' })])])])]));
}

function editaHistoria(pj, id) {
  const d = Object.assign({}, pj.historia);
  const area = (k, filas) => { const t = h('textarea', { rows: String(filas), maxlength: '4000' }); t.value = d[k] || ''; t.addEventListener('input', () => { d[k] = t.value; }); return t; };
  const cuerpo = [h('p', { class: 'fh', text: 'El nombre y el año de nacimiento son los de la ficha: se cambian en «Editar ficha». Todo es opcional; solo cada relación que añadas necesita decir con quién.' })];
  grupos(pj).forEach(([t, campos]) => {
    cuerpo.push(h('h3', { class: 'sh-h', text: t }));
    campos.forEach(([k, rotulo, lista]) => cuerpo.push(lista ? field(rotulo, area(k, 3), k === 'asociaciones' ? 'Una por línea: gremios, cofradías, órdenes…' + (delaFicha(pj, k).length ? ' La Orden de Hermes ya sale sola.' : '') : 'Un nombre por línea.') : field(rotulo, inp(d[k], v => { d[k] = v; }, { maxlength: '200' }))));
  });
  // the relationships: one row for each, with a name of the saga or any other
  const rels = (d.relaciones || []).map(r => Object.assign({}, r)), filas = h('div', { class: 'hi-rels' }), lista = 'hi-pjs';
  const pintaRels = () => filas.replaceChildren(...rels.map((r, i) => {
    const nombre = inp(r.n, v => { r.n = v; }, { maxlength: '200', list: lista, class: 'hi-rel-n' });
    r.ctl = nombre;
    return h('div', { class: 'hi-rel' }, [field('Quién', nombre, null, 'req'), field('Qué les une', sel(RELACIONES, r.tipo || 'Amistad', v => { r.tipo = v; })),
      field('Nota', inp(r.nota, v => { r.nota = v; }, { maxlength: '300' })),
      h('button', { type: 'button', class: 'lnk', onclick: () => { rels.splice(i, 1); pintaRels(); } }, 'Quitar')]);
  }));
  pintaRels();
  cuerpo.push(h('h3', { class: 'sh-h', text: 'Relaciones' }), h('datalist', { id: lista }, Object.keys(S.pj || {}).filter(k => k !== id && S.pj[k]).map(k => h('option', { value: S.pj[k].nombre || '' }))), filas,
    h('button', { type: 'button', class: 'btn ghost', onclick: () => { rels.push({ n: '', tipo: 'Amistad', nota: '' }); pintaRels(); rels[rels.length - 1].ctl.focus(); } }, 'Añadir una relación'));
  cuerpo.push(h('h3', { class: 'sh-h', text: 'Descripción e imagen' }), field('Descripción', area('descripcion', 6)), campoImg(d, tipoPj(pj), 'Imagen'));
  const guardar = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  const close = openModal('Historia de ' + (pj.nombre || 'personaje'), cuerpo, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cancelar'), guardar]);
  guardar.addEventListener('click', async () => {
    const sin = rels.find(r => !String(r.n || '').trim());
    if (sin) { falta(sin.ctl, 'Escribe con quién es la relación, o quítala.'); return; }
    d.relaciones = rels.map(r => ({ n: r.n.trim(), tipo: r.tipo || 'Amistad', nota: String(r.nota || '').trim() }));
    guardar.disabled = true;
    if (!(await guardaImagen(d))) { guardar.disabled = false; return; }
    const limpio = {};
    Object.keys(d).forEach(k => { if (k[0] === '_') return; const v = typeof d[k] === 'string' ? d[k].trim() : d[k]; if (v && !(Array.isArray(v) && !v.length)) limpio[k] = v; });
    if (!(await dbWrite(() => S.db.doc('personajes/' + id).update(stamp({ historia: limpio })), 'Historia guardada'))) { guardar.disabled = false; return; }
    close();
    localPut('pj', id, Object.assign({}, S.pj[id] || pj, { historia: limpio }));
  });
}

export { pjHistoria };
