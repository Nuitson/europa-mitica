/* Las imágenes de las cosas de una alianza: personajes, tierras, posesiones, laboratorios, libros, textos, vis, objetos, dinero…
   - Cada cosa guarda la suya como los libros (imagenlibro.js): el archivo en S.assets y, en su documento o su fila, img: { id }.
   - Sin imagen, sale la de su tipo (img/defecto/<tipo>.svg), dibujada para la web.
   - Las filas del reparto que no son un documento (vis, dinero, otros…) guardan la suya en la ficha: f.imgs[clave de la fila] = id.
   imagenDe(img, tipo) da la dirección; miniatura() la pinta; campoImg() es el campo de un formulario (lo pendiente se sube con guardaImagen,
   de imagenlibro.js); imgFila() dice la imagen y el tipo de una fila del reparto. */
import { h, norm } from '../base.js';
import { CASAS, S } from './state.js';
import { dbWrite, localPut, monogram, openModal, portraitSrc, stamp } from './core.js';
import { guardaImagen, urlImagen } from './imagenlibro.js';
import { arteDeTexto, artesDePj, defectoArte } from './imagenarte.js';
import { zoomImg } from '../blocks.js';

// (a magus: the one of its House, mago-<house>, or mago-sincasa; plain «mago» when its House is not known)
const casaSlug = c => norm(c).replace(/[^a-z]/g, '');
const TIPOS_CASA = CASAS.map(c => 'mago-' + casaSlug(c)).concat(['mago-sincasa']);
/* a companion or a grog: the figure of its role (pj-<rol>), by the words of its concept or its trade in the census, or else by its group.
   The order matters: «Maestro de Armas» is a soldier and not a scholar, «Guerrero: caballero» a knight, «Criada Espía» a spy and not a maid. */
const ROLES = [
  ['transportista', 'transport|arriero|porteador|muler|correo|mensajer|cochero|carreter|suministr|buhoner'],
  ['capitan', 'capitan|sargento|alferez|condestable'],
  ['caballero', 'caballero|cruzad|templari|hospitalari'],
  ['soldado', 'maestro de armas|veterano|berserker|tipo duro|soldad|guerrer|guardia|mercenari|centinela|lancer|piquer|escolta|vigia|guardaespald|luchador|infante|milicia|hombre de armas'],
  ['ladron', 'ladron|ladrona|picar|espia|asesin|bandid|contrabandist|carterist|forajid'],
  ['noble', 'noble|senor|senora|dama|baron|conde|princip|hidalg|cortesan|agente politic|diplomat|embajador'],
  ['vidente', 'vident|adivin|bruj|hechicer|mistic|profet|astrolog|dotad|sobrenatural|feeric|faeric|hada'],
  ['clerigo', 'clerig|sacerdot|monj|fraile|capellan|cura(?![a-z])|abad|abades|obisp|diacon|ermitan|prior|canonig|religios'],
  ['sanador', 'sanador|medic|cirujan|boticari|barber|herbolari|partera|curander|enfermer|fisico'],
  ['escriba', 'escrib|copista|iluminador|encuadern|notari|secretari|bibliotec|archiver'],
  ['marinero', 'marin|barquer|pescador|navegant|piloto|remer'],
  ['cocinero', 'cocin|panader|carnicer|cervecer|despenser|bodeguer|moliner'],
  ['mercader', 'mercader|comerci|tesorer|administr|mayoral|autocrata|contabl|prestamist|cambista|senescal|intendent'],
  ['juglar', 'juglar|trovador|bardo|music|cantor|cantante|actor|actriz|bufon|poeta|artista|danzar|bailar|malabar|narrador|cuentacuent'],
  ['herrero', 'herrer|armer|forjador|orfebre|platero|calderer|cerrajer|joyer'],
  ['artesano', 'artesan|carpinter|albanil|canter|constructor|ebanist|tonel|arquitect|picapedr|alfarer|tejedor|tejedora|sastre|costurer|zapater|curtidor|vidrio|vidrier|soplador'],
  ['erudito', 'erudit|sabio|sabia|maestr|profesor|filosof|tutor|preceptor|estudiant|goliard|teolog|abogad|jurist'],
  ['arquero', 'arquer|ballester|cazador|cazadora|monter|halconer|trampero'],
  ['sirviente', 'sirvient|criad|doncell|servicio|lacayo|paje|mozo|moza|camarer|lavander|ama de|chambelan|mayordom|porter|escuder'],
  ['jornalero', 'jornaler|campesin|labrador|labriego|pastor|pastora|granjer|agricultor|siervo|villano|aldean|porquer|vaquer|cabrer|lenador|minero|hortelan|jardiner|caballeriz'],
  ['viajero', 'viajer|explorador|batidor|guia|rastreador|peregrin|vagabund|aventurer|errante|trotamund'],
].map(([k, re]) => [k, new RegExp('\\b(' + re + ')')]);
const POR_GRUPO = { turba: 'soldado', sirvientes: 'sirviente', transportistas: 'transportista', jornaleros: 'jornalero', artesanos: 'artesano', especialistas: 'escriba', dependientes: 'jornalero', companeros: 'viajero' };
const TIPOS_ROL = ROLES.map(r => 'pj-' + r[0]);
const TIPOS = TIPOS_CASA.concat(TIPOS_ROL, ['mago', 'companero', 'grog', 'especialista', 'animal', 'alianza', 'tierra', 'posesion', 'laboratorio', 'summa', 'tractatus', 'texto', 'vis', 'fuente', 'objeto', 'dinero', 'otros']);
const defecto = tipo => 'img/defecto/' + (TIPOS.includes(tipo) ? tipo : 'otros') + '.svg';
// img: { id } (or the id alone, as the rows keep it)
const imagenDe = (img, tipo) => urlImagen(typeof img === 'string' ? { id: img } : img) || defecto(tipo);

/* the picture of a thing, small (cls: its size); if the file does not load, the one of its kind */
/* arte: { a } (vis, fuente de vis) o { t, f } (un magus): sin imagen propia, la de su tipo con los símbolos de sus Artes (imagenarte.js) */
const conArte = (el, img, tipo, arte) => {
  if (!arte || urlImagen(typeof img === 'string' ? { id: img } : img)) return;
  const d = defecto(tipo);
  defectoArte(tipo, arte).then(u => { if (u && el.src.endsWith(d)) el.src = u; });
};
function miniatura(img, tipo, cls, alt, arte) {
  const el = h('img', { class: 'img-mini ' + (cls || ''), src: imagenDe(img, tipo), alt: alt || '', loading: 'lazy', decoding: 'async' });
  if (urlImagen(typeof img === 'string' ? { id: img } : img)) el.dataset.propia = '1';   // (an uploaded one, not the one of its kind: it can open big)
  conArte(el, img, tipo, arte);
  el.addEventListener('error', () => { const d = defecto(tipo); if (!el.src.endsWith(d)) { el.src = d; delete el.dataset.propia; } });
  return el;
}
/* an uploaded picture opens big, with zoom, when pressed; the one of its kind (or anything that is not a picture) stays as it is.
   Not for a picture inside a link or a button: pressing it does what they do */
function ampliable(el, alt) {
  if (!el || el.tagName !== 'IMG' || el.dataset.propia !== '1') return el;
  if (alt && !el.alt) el.alt = alt;
  return zoomImg(el);
}

/* a character's kind for its picture: by its type of sheet, or by its group in the census */
function tipoPj(pj, g) {
  const t = String((pj && pj.tipo) || '');
  if (/^(Magus|Maga)$/.test(t) || g === 'consejo' || g === 'aprendices') {
    // its House: the sheet's, or what the census says («Magus de Tytalus»); «sin casa» or «ninguna», the hedge one
    const casa = String((pj && pj.casa) || (/Magus de (.+)/i.exec(String((pj && pj.ocu) || '')) || [])[1] || '').trim();
    if (/^(sin casa|ninguna|no tiene)/i.test(casa)) return 'mago-sincasa';
    const c = CASAS.find(x => casaSlug(x) === casaSlug(casa));
    return c ? 'mago-' + casaSlug(c) : 'mago';
  }
  if (t === 'Criatura' || g === 'animales') return 'animal';
  const txt = norm([pj && pj.concepto, pj && pj.ocu, pj && pj.esp].filter(Boolean).join(' · '));
  const r = ROLES.find(x => x[1].test(txt));
  if (r) return 'pj-' + r[0];
  // (by its group; a companion counted among the grogs, servants or carriers, by that role)
  const rol = POR_GRUPO[(pj && pj.rol) || ''] || POR_GRUPO[g || ''];
  if (rol) return 'pj-' + rol;
  return t === 'Compañero' ? 'pj-viajero' : 'pj-soldado';
}
// a person of the census (or a character): its portrait, or the picture of its kind
function retratoDe(p, cls) {
  const pj = p && p.pj ? S.pj[p.pj] : p;
  const src = pj ? portraitSrc(pj) || urlImagen(pj.retrato) : null, tipo = tipoPj(pj, p && p.g);
  const el = miniatura(null, tipo, cls, '', !src && /^mago/.test(tipo) ? artesDePj(pj) : null);
  if (src) { el.src = src; el.dataset.propia = '1'; if (pj.retratoPos) el.style.objectPosition = (+pj.retratoPos.x || 50) + '% ' + (+pj.retratoPos.y || 20) + '%'; }
  return el;
}

// the portrait of a character, or, without one, the figure of its kind (and not its initials)
const retratoPj = (p, cls) => { const m = monogram(p, cls); return m.tagName === 'IMG' ? m : retratoDe(p, cls); };

/* the field of a form: the picture (or the one of its kind), another one to choose, or back to the default.
   d._imgFile / d._imgQuitar are what is pending; guardaImagen(d) (imagenlibro.js) uploads it and leaves d.img */
function campoImg(d, tipo, etiqueta, arteFn) {
  const prev = h('div', { class: 'img-prev' }), fi = h('input', { type: 'file', accept: 'image/*', 'aria-label': etiqueta || 'Imagen' });
  const quitar = h('button', { type: 'button', class: 'lnk' }, 'Quitar la imagen');
  let url = null;
  const draw = () => {
    if (url) { URL.revokeObjectURL(url); url = null; }
    const propia = d._imgFile ? (url = URL.createObjectURL(d._imgFile)) : d._imgQuitar ? null : urlImagen(d.img);
    const t = typeof tipo === 'function' ? tipo() : tipo, im = h('img', { src: propia || defecto(t), alt: propia ? etiqueta || 'Imagen' : '' }), ar = !propia && arteFn ? arteFn() : null;
    if (propia) zoomImg(im, propia);
    prev.replaceChildren(im);
    if (ar) defectoArte(t, ar).then(u => { if (u && !d._imgFile && prev.firstChild === im) im.src = u; });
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
  const arte = tipo === 'vis' || tipo === 'fuente' ? arteDeTexto(ref.split(':').slice(2).join(' ') + ' ' + String(r[1] || '') + ' ' + (ref.startsWith('vis:') ? id : '')) : '';
  return { img: ref && imgs[ref] ? imgs[ref] : null, tipo: tipo, arte: arte ? { a: arte } : null };
}
/* a window to change the picture of something already made: alGuardar({ id } | null) keeps it (returns false when it could not).
   It is kept as soon as it is chosen (or taken away), and the window closes; no «Guardar» */
function cambiaImg(titulo, img, tipo, alGuardar) {
  const tmp = { img: typeof img === 'string' ? { id: img } : img || undefined };
  const campo = campoImg(tmp, tipo, 'Imagen');
  const estado = h('p', { class: 'fh', role: 'status', 'aria-live': 'polite', text: 'Elige una imagen: se guarda en cuanto la eliges.' });
  let ocupado = false, listo = false;   // (listo: uploaded, or taken away, but not kept yet: a retry only keeps it, with no new upload)
  const otra = h('button', { type: 'button', class: 'btn', hidden: true, onclick: () => guarda() }, 'Reintentar');
  const guarda = async () => {
    if (ocupado || !(tmp._imgFile || tmp._imgQuitar || listo)) return;
    ocupado = true;
    otra.hidden = true;
    estado.textContent = 'Guardando…';
    let hecho = false;
    if (!(tmp._imgFile || tmp._imgQuitar) || await guardaImagen(tmp)) {
      listo = true;
      hecho = (await alGuardar(tmp.img && tmp.img.id ? { id: tmp.img.id } : null)) !== false;
      if (hecho) listo = false;
    }
    ocupado = false;
    if (hecho) close();
    else { estado.textContent = 'No se ha podido guardar: prueba otra vez.'; otra.hidden = !listo; }
  };
  // (after the field's own handlers, which leave what was chosen in tmp)
  campo.addEventListener('change', e => { if (e.target && e.target.type === 'file') guarda(); });
  campo.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('.lnk')) guarda(); });
  // (an image uploaded here and in the end not kept is cleaned up by the server's daily pass: core.js)
  const close = openModal(titulo, [campo, estado], [otra, h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')]);
}
/* the small picture as a button that opens that window (nodo: the picture already made) */
function botonImg(nodo, titulo, img, tipo, alGuardar) {
  const b = h('button', { type: 'button', class: 'img-bot', title: 'Cambiar la imagen', 'aria-label': 'Cambiar la imagen de ' + titulo }, [nodo]);
  b.addEventListener('click', () => cambiaImg('Imagen de ' + titulo, img, tipo, alGuardar));
  if (!S.assets) { b.disabled = true; b.title = 'Solo quien puede editar la página sube imágenes.'; }
  return b;
}
/* the camera over a picture, to change it without going into «Editar»: opens the same window (alGuardar as in cambiaImg) */
const CAMARA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/></svg>';
function botonFoto(titulo, img, tipo, alGuardar) {
  return h('button', { type: 'button', class: 'foto-bot', title: 'Cambiar la foto', 'aria-label': 'Cambiar la foto de ' + titulo, html: CAMARA, onclick: ev => { ev.preventDefault(); ev.stopPropagation(); cambiaImg('Foto de ' + titulo, img, tipo, alGuardar); } });
}
const conFoto = (nodo, titulo, img, tipo, alGuardar) => (S.assets ? h('div', { class: 'foto-caja' }, [nodo, botonFoto(titulo, img, tipo, alGuardar)]) : nodo);
/* the picture of a document of the saga (a book, a text, an object, a laboratory…): its field img, kept at once. k: its collection in S */
const guardaFoto = (ruta, k, id, luego) => async img => {
  if (!S[k][id] || !await dbWrite(() => S.db.doc(ruta + '/' + id).update(stamp({ img: img })), img ? 'Foto cambiada' : 'Foto quitada')) return false;
  localPut(k, id, Object.assign({}, S[k][id], { img: img }));
  if (luego) luego(S[k][id]);
  return true;
};
/* the portrait of a character, a PNJ, a grog or a creature; the framing was for the old one */
const guardaRetrato = id => async img => {
  const d = { retrato: img, retratoPos: null, retratoStatic: null };
  if (!S.pj[id] || !await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(Object.assign({}, d))), img ? 'Foto cambiada' : 'Foto quitada')) return false;
  localPut('pj', id, Object.assign({}, S.pj[id], d));
  return true;
};
/* a land or a possession of the sheet ([name, area, inhabitants, notes, picture]): an area in km², hectares… or a name of terrain is a land */
const tipoTierra = r => (/\b(km|hect[aá]reas?|ha|acres?|leguas?|fanegas?|jornales?)\b|km²/i.test(String(r[1] || '')) || /^(el |la |los |las )?(valles?|bosques?|pastos?|vega|tierras?|prados?|campos?|monte|sierra|r[ií]o|lago|dehesa|selva|huertas?|vi[nñ]edos?|marjal|ribera)\b/i.test(String(r[0] || '').trim()) ? 'tierra' : 'posesion');
/* a card of a gallery: the picture, what it is and a line under it */
// (href: where its name goes)
const tarjetaImg = (nodo, titulo, sub, nota, href) => h('figure', { class: 'img-card' }, [ampliable(nodo, titulo), h('figcaption', null, [h('b', null, href ? h('a', { href: href, text: titulo }) : titulo), sub ? h('span', { class: 'fh', text: sub }) : null, nota ? h('span', { class: 'img-card-n', text: nota }) : null].filter(Boolean))]);
const galeria = cards => h('div', { class: 'img-gal' }, cards);
// the small picture of a row
function miniFila(r, ctx, cls) {
  const x = imgFila(r, ctx);
  return x.pj ? retratoDe(x.pj, cls) : miniatura(x.img, x.tipo, cls, '', x.arte);
}

export { ampliable, botonFoto, botonImg, conFoto, guardaFoto, guardaRetrato, cambiaImg, campoImg, defecto, galeria, tarjetaImg, tipoTierra, guardaImagen, imagenDe, imgFila, miniatura, miniFila, retratoDe, retratoPj, tipoPj, TIPOS };
