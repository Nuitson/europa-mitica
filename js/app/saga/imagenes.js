/* Las imágenes de las cosas de una alianza: personajes, tierras, posesiones, laboratorios, libros, textos, vis, objetos, dinero…
   - Cada cosa guarda la suya como los libros (imagenlibro.js): el archivo en S.assets y, en su documento o su fila, img: { id }.
   - Sin imagen, sale la de su tipo (img/defecto/<tipo>.svg), dibujada para la web.
   - Las filas del reparto que no son un documento (vis, dinero, otros…) guardan la suya en la ficha: f.imgs[clave de la fila] = id.
   imagenDe(img, tipo) da la dirección; miniatura() la pinta; campoImg() es el campo de un formulario (lo pendiente se sube con guardaImagen,
   de imagenlibro.js); imgFila() dice la imagen y el tipo de una fila del reparto. */
import { h } from '../base.js';
import { S } from './state.js';
import { portraitSrc } from './core.js';
import { urlImagen } from './imagenlibro.js';

const TIPOS = ['mago', 'companero', 'grog', 'especialista', 'animal', 'tierra', 'posesion', 'laboratorio', 'summa', 'tractatus', 'texto', 'vis', 'fuente', 'objeto', 'dinero', 'otros'];
const defecto = tipo => 'img/defecto/' + (TIPOS.includes(tipo) ? tipo : 'otros') + '.svg';
// img: { id } (or the id alone, as the rows keep it)
const imagenDe = (img, tipo) => urlImagen(typeof img === 'string' ? { id: img } : img) || defecto(tipo);

/* the picture of a thing, small (cls: its size); if the file does not load, the one of its kind */
function miniatura(img, tipo, cls, alt) {
  const el = h('img', { class: 'img-mini ' + (cls || ''), src: imagenDe(img, tipo), alt: alt || '', loading: 'lazy', decoding: 'async' });
  el.addEventListener('error', () => { const d = defecto(tipo); if (!el.src.endsWith(d)) el.src = d; });
  return el;
}

/* a character's kind for its picture: by its type of sheet, or by its group in the census */
function tipoPj(pj, g) {
  const t = String((pj && pj.tipo) || '');
  if (/^(Magus|Maga)$/.test(t) || g === 'consejo' || g === 'aprendices') return 'mago';
  if (t === 'Criatura' || g === 'animales') return 'animal';
  if (t === 'Compañero' || g === 'companeros') return 'companero';
  if (g === 'especialistas' || g === 'artesanos') return 'especialista';
  return 'grog';
}
// a person of the census (or a character): its portrait, or the picture of its kind
function retratoDe(p, cls) {
  const pj = p && p.pj ? S.pj[p.pj] : p;
  const src = pj ? portraitSrc(pj) : null, tipo = tipoPj(pj, p && p.g);
  const el = miniatura(null, tipo, cls, '');
  if (src) { el.src = src; if (pj.retratoPos) el.style.objectPosition = (+pj.retratoPos.x || 50) + '% ' + (+pj.retratoPos.y || 20) + '%'; }
  return el;
}

/* the field of a form: the picture (or the one of its kind), another one to choose, or back to the default.
   d._imgFile / d._imgQuitar are what is pending; guardaImagen(d) (imagenlibro.js) uploads it and leaves d.img */
function campoImg(d, tipo, etiqueta) {
  const prev = h('div', { class: 'img-prev' }), fi = h('input', { type: 'file', accept: 'image/*', 'aria-label': etiqueta || 'Imagen' });
  const quitar = h('button', { type: 'button', class: 'lnk' }, 'Quitar la imagen');
  let url = null;
  const draw = () => {
    if (url) { URL.revokeObjectURL(url); url = null; }
    const propia = d._imgFile ? (url = URL.createObjectURL(d._imgFile)) : d._imgQuitar ? null : urlImagen(d.img);
    prev.replaceChildren(h('img', { src: propia || defecto(typeof tipo === 'function' ? tipo() : tipo), alt: '' }));
    quitar.hidden = !propia;
  };
  fi.addEventListener('change', () => { const f = fi.files && fi.files[0]; if (f) { d._imgFile = f; d._imgQuitar = false; } fi.value = ''; draw(); });
  quitar.addEventListener('click', () => { d._imgFile = null; d._imgQuitar = true; draw(); });
  draw();
  const el = h('div', { class: 'fld img-fld' }, [h('span', { class: 'fl', text: etiqueta || 'Imagen' }), h('div', { class: 'img-fld-b' }, [prev, h('div', { class: 'img-fld-c' }, [fi, quitar])])]);
  el.redibuja = draw;   // (when what decides the default changes: a vis source or a reserve…)
  if (!S.assets) { fi.disabled = true; fi.title = 'Solo quien puede editar la página sube imágenes.'; }
  return el;
}

/* the picture and kind of a row of Build Points: [cat, what, points, ref|key, dato] (ctx: { imgs: the sheet's, rec: another covenant's
   resources }): a book, a text, an item or a laboratory of the web keeps its own; a character, its portrait; the rest, the sheet's */
function imgFila(r, ctx) {
  const cat = String(r[0] || '').trim(), ref = String(r[3] || ''), dato = String(r[4] == null ? '' : r[4]), imgs = (ctx && ctx.imgs) || {};
  const [pre, id] = [ref.slice(0, ref.indexOf(':')), ref.slice(ref.indexOf(':') + 1)];
  const deRec = k => { const rec = (ctx && ctx.rec) || {}; return (rec.libros || []).find(x => x.k === k) || null; };
  const deRecT = k => { const rec = (ctx && ctx.rec) || {}; return (rec.textos || []).find(x => x.k === k) || null; };
  if (pre === 'libros' && S.li[id]) return { img: S.li[id].img, tipo: S.li[id].tipo === 'Summa' ? 'summa' : 'tractatus' };
  if (pre === 'textos') return { img: S.tx[id] && S.tx[id].img, tipo: 'texto' };
  if (pre === 'armeria') return { img: S.arm[id] && S.arm[id].img, tipo: 'objeto' };
  if (pre === 'lab' || pre === 'sinlab') return { img: pre === 'lab' && S.lab[id] ? S.lab[id].img : null, tipo: 'laboratorio' };
  if (pre === 'pj' && S.pj[id]) return { pj: S.pj[id], tipo: tipoPj(S.pj[id], 'especialistas') };
  const b = ref && deRec(ref), t = ref && deRecT(ref);
  if (b) return { img: b.img, tipo: b.tipo === 'Summa' ? 'summa' : 'tractatus' };
  if (t) return { img: t.img, tipo: 'texto' };
  const fuente = /^f/.test(dato) || /:f\d/.test(ref) || pre === 'visf';
  const tipo = { Biblioteca: /tractatus/i.test(String(r[1] || '')) ? 'tractatus' : 'summa', 'Textos de laboratorio': 'texto', Vis: fuente ? 'fuente' : 'vis', 'Objetos encantados': 'objeto',
    Dinero: 'dinero', 'Construcción': /laborator/i.test(String(r[1] || '')) ? 'laboratorio' : 'posesion', Especialistas: 'especialista', Personal: 'grog' }[cat] || 'otros';
  return { img: ref && imgs[ref] ? imgs[ref] : null, tipo: tipo };
}
// the small picture of a row
function miniFila(r, ctx, cls) {
  const x = imgFila(r, ctx);
  return x.pj ? retratoDe(x.pj, cls) : miniatura(x.img, x.tipo, cls, '');
}

export { campoImg, defecto, imagenDe, imgFila, miniatura, miniFila, retratoDe, tipoPj, TIPOS };
