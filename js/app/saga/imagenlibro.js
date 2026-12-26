/* La imagen de la tarjeta de un libro o de un texto de laboratorio (saga/tarjetalibro.js).
   - Sin imagen, la tarjeta dibuja un libro con el símbolo y el color del Arte (dibujoArte, dibujoLibro).
   - Un hechizo o un encantamiento lleva en la portada los símbolos de su Técnica y su Forma (dibujoTexto).
   - Con imagen, esta se guarda como las de la crónica: el archivo en S.assets y, en el documento, img: { id }.
   urlImagen(img) la da para pintarla; campoImagen(d) es el campo del editor; guardaImagen(d) la sube al guardar y deja d.img listo. */
import { ABBR, artOf, artVar, h } from '../base.js';
import { S } from './state.js';
import { shrinkImage, toast } from './core.js';
import { zoomImg } from '../blocks.js';

const IMG_MAX = 700;
const SUBIDAS = {};   // what was uploaded in this session, to show it before the server has it
// (once the saga's data has the image, the copy of the upload is let go: it is not kept in memory for the whole session)
const urlImagen = img => {
  if (!img || !img.id) return null;
  const s = window.EM_WEB && window.EM_WEB.blobUrl ? window.EM_WEB.blobUrl(img.id) : null;
  if (s) { delete SUBIDAS[img.id]; return s; }
  return SUBIDAS[img.id] || null;
};

/* a closed book drawn in the colour given (a CSS colour, usually the variable of an Art); abbr: what the cover says; liso: without its circle */
function dibujoLibro(color, abbr, liso) {
  const t = String(abbr || '').slice(0, 3);
  const svg = '<svg viewBox="0 0 120 160" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' +
    '<rect x="108" y="17" width="7" height="128" rx="2" fill="#efe3c4"/><path d="M108 28h7M108 40h7M108 52h7M108 64h7M108 76h7M108 88h7M108 100h7M108 112h7M108 124h7M108 136h7" stroke="#cdbb92" stroke-width=".8"/>' +
    '<rect x="12" y="10" width="98" height="140" rx="6" fill="currentColor"/>' +
    '<rect x="12" y="84" width="98" height="66" rx="6" fill="#000" opacity=".12"/>' +
    '<rect x="12" y="10" width="15" height="140" rx="6" fill="#000" opacity=".25"/><rect x="27" y="10" width="2" height="140" fill="#fff" opacity=".18"/>' +
    '<rect x="40" y="28" width="58" height="2.5" rx="1" fill="#f1dc9a" opacity=".9"/><rect x="40" y="34" width="58" height="1" fill="#f1dc9a" opacity=".6"/>' +
    (liso ? '' : '<circle cx="69" cy="80" r="26" fill="none" stroke="#f1dc9a" stroke-width="1.6" opacity=".85"/>') +
    '<text x="69" y="' + (t.length > 2 ? 88 : 90) + '" text-anchor="middle" font-family="Georgia, serif" font-size="' + (t.length > 2 ? 19 : 24) + '" font-weight="700" fill="#f6e7b4">' + t.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</text>' +
    '<rect x="40" y="122" width="58" height="1" fill="#f1dc9a" opacity=".6"/><rect x="40" y="127" width="58" height="2.5" rx="1" fill="#f1dc9a" opacity=".9"/>' +
    '</svg>';
  return h('div', { class: 'bk-dibujo', style: 'color:' + color, html: svg });
}

async function subirImagen(file) {
  const small = await shrinkImage(file, IMG_MAX);
  const up = () => (small ? S.assets.upload(small, { type: 'image/jpeg' }) : S.assets.upload(file));
  let r;
  try { r = await up(); } catch (e) { if (e && e.code === 'store_unavailable') r = await up(); else throw e; }
  SUBIDAS[r.id] = r.url;
  return { id: r.id };
}

/* the field of an editor: shows the picture (or the drawn book), lets choose another one or go back to the drawing.
   d._imgFile / d._imgQuitar are what is pending; guardaImagen turns them into d.img */
function campoImagen(d, dibujo, ayuda) {
  const prev = h('div', { class: 'bk-imgprev' }), fi = h('input', { type: 'file', accept: 'image/*', 'aria-label': 'Imagen de la tarjeta' });
  const quitar = h('button', { type: 'button', class: 'lnk' }, 'Quitar la imagen');
  let url = null;
  const draw = () => {
    if (url) { URL.revokeObjectURL(url); url = null; }
    const src = d._imgFile ? (url = URL.createObjectURL(d._imgFile)) : d._imgQuitar ? null : urlImagen(d.img);
    prev.replaceChildren(src ? zoomImg(h('img', { src: src, alt: 'Imagen de la tarjeta' }), src) : dibujo());
    quitar.hidden = !src;
  };
  fi.addEventListener('change', () => { const f = fi.files && fi.files[0]; if (f) { d._imgFile = f; d._imgQuitar = false; } fi.value = ''; draw(); });
  quitar.addEventListener('click', () => { d._imgFile = null; d._imgQuitar = true; draw(); });
  draw();
  const el = h('div', { class: 'fld bk-imgf' }, [h('span', { class: 'fl', text: 'Imagen de la tarjeta' }), prev, h('div', { class: 'bk-imgc' }, [fi, quitar]),
    h('span', { class: 'fh', text: (ayuda || 'Si no pones ninguna, la tarjeta dibuja un libro con el color del Arte.') + ' JPG o PNG; se reduce a ' + IMG_MAX + ' píxeles.' })]);
  el.redibuja = draw;   // (what the drawing shows has changed)
  return el;
}

/* on saving: uploads the pending picture and leaves d.img as it has to be written (false if the upload failed) */
async function guardaImagen(d) {
  try {
    // (another picture chosen while this one goes up is not lost: it stays pending)
    if (d._imgFile) { const f = d._imgFile; toast('Subiendo la imagen…'); d.img = await subirImagen(f); if (d._imgFile === f) d._imgFile = null; }
    else if (d._imgQuitar) { delete d.img; d._imgQuitar = false; }
    return true;
  } catch (e) { toast('No se ha podido subir la imagen.'); return false; }
}

/* the drawn book of a spell or an enchantment: on its cover, the symbols of its Technique and its Form, each in its colour
   (without any Art, what is said in abbr) */
function dibujoTexto(tec, forma, abbr) {
  const artes = [artOf(tec), artOf(forma)].filter(Boolean), a = artes[artes.length - 1];
  const libro = dibujoLibro(a ? artVar(a) : 'var(--lav-ink)', a ? '' : abbr, !!a);
  if (a) libro.appendChild(h('span', { class: 'bk-artes' }, artes.map(x => h('i', { class: 'art-' + ABBR[x].toLowerCase(), style: '--a:' + artVar(x) }))));
  return libro;
}

/* the drawn book of a book or text under edition: the symbol and the colour of the Art of its subject (or of its Technique and Form) */
function dibujoArte(tema, tec, forma) {
  return artOf(tema) ? dibujoTexto('', tema) : artOf(tec) || artOf(forma) ? dibujoTexto(tec, forma) : dibujoLibro('var(--blood)', 'Lib');
}

export { campoImagen, dibujoArte, dibujoLibro, dibujoTexto, guardaImagen, urlImagen };
