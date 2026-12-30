/* La crónica (#cronica): lo que ha pasado en la saga, la historia de la Orden de Hermes y los eventos históricos, en una sola línea
   de tiempo, de lo más antiguo a lo más reciente.
   - La crónica de la saga (cronica/{id}): una entrada por aventura o por estación, con su estación, título, texto y, si se quiere,
     una imagen (guardada como los retratos, en retratos/{id}); la imagen se amplía al pulsarla.
   - La historia de la Orden y los eventos históricos: data/historia.json (lo hace herramientas/historia_orden.py): la cronología de
     las Castas y las fechas de las Casas de «Societates» y «Cultos Mistéricos», y eventos de la Península y de Europa, cada uno con
     el párrafo y la página del libro.
   Tres botones eligen qué se ve (Eventos históricos, Historia de la Orden, Crónica de la saga; el navegador lo recuerda) y un
   desplegable, de qué Casa. Cada evento lleva un punto de su color (el de su Casa, saga/casas.js; los históricos, los de toda la
   Orden y los de la saga, cada uno el suyo), en la barra de arriba y en la línea de tiempo: al pasar el ratón sale un recuadro con
   el evento, su resumen y su imagen, y al pulsarlo, una ventana con todo. #cronica--casa--<casa> abre la crónica con solo lo de esa
   Casa (el botón de cada página de Casa); #cronica--orden, #cronica--historia y #cronica--saga, solo eso.
   «Importar resúmenes» crea varias entradas de golpe a partir de documentos (.doc, .docx, .odt, .rtf, .html, .txt, .md; los lee
   saga/documentos.js) y luego sus imágenes: cada documento da una entrada (o una por título, si se pide); su título sale
   del primer título o de la primera línea y la estación, de lo que diga el texto («Primavera de 1225»). Las imágenes de
   dentro del documento van con su entrada, y una imagen subida con el mismo nombre que un documento, también. Todo se
   revisa antes de guardarlo. */
import { h, LIBROS, load, norm, store } from '../base.js';
import { zoomImg } from '../blocks.js';
import { page } from '../views.js';
import { S, SEASONS } from './state.js';
import { confirmButton, dbWrite, falta, field, inp, localDel, localPut, openModal, sagaCrumbs, seasonPicker, shrinkImage, stamp, statusNote, toast } from './core.js';
import { puede, SIN_PERMISO, canWrite, curSeason, numv, skey, sname } from './rules.js';
import { EXTS, esDocumento, leerDocumento } from './documentos.js';
import { CASAS, casaDeSlug, casaSlug, color, COLOR_HISTORIA, COLOR_ORDEN, COLOR_SAGA, PAGINA } from './casas.js';
import { autoGuardado, restaura } from './autoguardado.js';

const IMG_MAX = 1280;   // the longest side of a chronicle image, in pixels: big enough to be enlarged
const SUBIDAS = {};     // the images just uploaded, until the saga's data brings them
const imgSrc = x => {
  if (!x || !x.img || !x.img.id) return null;
  const u = window.EM_WEB.blobUrl(x.img.id);
  if (u) { delete SUBIDAS[x.img.id]; return u; }   // (the saga's copy is here: the upload's is let go)
  return SUBIDAS[x.img.id] || null;
};
const parrafos = t => String(t || '').split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
const corta = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; };

/* ---------- the Order's history and the historical events (data/historia.json) */
let HIST = null;
const cargarHist = () => HIST || (HIST = fetch('data/historia.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .catch(e => { HIST = null; throw e; }));
const TIPOS_CRN = [['historia', 'Eventos históricos', COLOR_HISTORIA], ['orden', 'Historia de la Orden', COLOR_ORDEN], ['saga', 'Crónica de la saga', COLOR_SAGA]];
const VER_K = 'em:cronica:ver';    // which of the three this browser shows
// the date as the book gives it: «h. 715», «Principios del s. IX»…, or the years
const anios = x => x.ft || (x.b ? x.a + '–' + x.b : String(x.a));
const casasDe = x => (x.casas || []).filter(c => CASAS.includes(c));
// a dot's colour: the saga's, the historical events', or its House's (two Houses: half each, unless plano, for a line), or the whole Order's
function tinta(x, plano) {
  if (x.tipo === 'saga') return 'var(--' + COLOR_SAGA + ')';
  if (x.tipo === 'historia') return 'var(--' + COLOR_HISTORIA + ')';
  const cs = casasDe(x);
  return cs.length > 1 && !plano ? 'conic-gradient(' + color(cs[0]) + ' 0 50%, ' + color(cs[1]) + ' 0)' : cs.length ? color(cs[0]) : 'var(--' + COLOR_ORDEN + ')';
}
const yJunta = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l.join(''));
function etiqueta(x) {
  if (x.tipo === 'saga') return sname(x.a, x.est) + ' · Crónica de la saga';
  const tr = x.tr ? ' · Tribunal de ' + x.tr : '';
  if (x.tipo === 'historia') return anios(x) + ' · Evento histórico' + tr;
  const cs = casasDe(x);
  return anios(x) + ' · ' + (cs.length ? (cs.length > 1 ? 'Casas ' : 'Casa ') + yJunta(cs) : 'Orden de Hermes') + tr;
}
// everything in one list, from the oldest: a book's event goes before the saga's entries of its year
function todo(D) {
  const fuera = (D && D.libros) || {};   // the books that are not in the library: their name and the language of their text
  const libro = (D ? D.ev : []).map((e, i) => ({ tipo: e.k, id: 'crn-h' + i, a: e.a, b: e.b, t: e.a * 4 - 1, titulo: e.t, texto: e.d || '', frase: e.f || '', casas: e.c || [], tr: e.tr || '', ft: e.ft || '', ref: e.ref,
    lib: (e.ref && fuera[e.ref[0]]) || null }));
  const saga = Object.keys(S.cro).map(id => {
    const x = S.cro[id];
    return { tipo: 'saga', id: 'cro-' + id, _id: id, a: Number(x.anio), est: Number(x.est), t: Number(x.anio) * 4 + Number(x.est) - 1, titulo: x.titulo || sname(x.anio, x.est), texto: x.texto, img: imgSrc(x), creado: x.creado };
  });
  return libro.concat(saga).sort((p, q) => p.t - q.t || numv(p.creado) - numv(q.creado));
}

/* ---------- the box that comes out over a dot */
let POP = null, POP_T = 0;
function muestra(x, el) {
  clearTimeout(POP_T);
  if (!POP) {
    POP = h('div', { class: 'crn-pop', id: 'crn-pop', role: 'tooltip' });
    document.body.appendChild(POP);
    window.addEventListener('hashchange', () => { POP.hidden = true; });
  }
  // the summary: the start of a saga's entry; of a book's event, the sentence of the book with its date
  const res = x.tipo === 'saga' ? corta(parrafos(x.texto)[0], 220) : corta(x.frase || x.texto, 260);
  // replaceChildren would write «null»: only the parts there are
  POP.replaceChildren(...[x.img ? h('img', { src: x.img, alt: '' }) : null,
    h('div', { class: 'crn-pop-k', style: '--c:' + tinta(x) }, [h('span', { class: 'crn-sw', 'aria-hidden': 'true' }), etiqueta(x)]),
    h('b', { text: corta(x.titulo, 160) }), res && res !== x.titulo ? h('p', { text: res, lang: x.lib && x.lib.lang }) : null,
    h('small', { text: 'Pulsa el punto para verlo entero.' })].filter(Boolean));
  POP.hidden = false;
  const r = el.getBoundingClientRect(), w = POP.offsetWidth, alto = POP.offsetHeight;
  const left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 8));
  const top = r.bottom + 10 + alto > window.innerHeight && r.top - 10 - alto > 0 ? r.top - 10 - alto : r.bottom + 10;
  POP.style.left = (left + window.scrollX) + 'px';
  POP.style.top = (top + window.scrollY) + 'px';
}
function oculta() { POP_T = setTimeout(() => { if (POP) POP.hidden = true; }, 60); }
function punto(x) {
  const b = h('button', { type: 'button', class: 'crn-dot', style: '--c:' + tinta(x), 'aria-label': etiqueta(x) + ': ' + x.titulo, 'aria-describedby': 'crn-pop',
    onclick: () => { oculta(); detalle(x); } });
  ['mouseenter', 'focus'].forEach(ev => b.addEventListener(ev, () => muestra(x, b)));
  ['mouseleave', 'blur'].forEach(ev => b.addEventListener(ev, oculta));
  return b;
}

/* ---------- the window with everything about an event */
// the book's paragraph, with the sentence of the date highlighted
function marca(t, f) {
  const i = f ? t.indexOf(f) : -1;
  return i < 0 ? [t] : [t.slice(0, i), h('mark', { text: f }), t.slice(i + f.length)].filter(Boolean);
}
function detalle(x) {
  const [hoy] = curSeason();
  if (x.tipo === 'saga') {
    const fig = x.img ? (() => { const img = h('img', { src: x.img, alt: 'Imagen de «' + x.titulo + '»' }); zoomImg(img, x.img); return h('figure', { class: 'cro-img' }, img); })() : null;
    const body = [h('p', { class: 'crn-pop-k', style: '--c:' + tinta(x) }, [h('span', { class: 'crn-sw', 'aria-hidden': 'true' }), etiqueta(x)]),
      h('div', { class: 'cro-b' }, [fig, ...parrafos(x.texto).map(p => h('p', { text: p }))])];
    const close = openModal(x.titulo, body, [puede('cronica', S.cro[x._id]) ? h('button', { type: 'button', class: 'btn', onclick: () => { close(); openCroEditor(x._id); } }, 'Editar') : null,
      h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
    return;
  }
  const [ab, pag, pdf] = x.ref || [], bk = LIBROS.libros[ab] || x.lib || {}, cs = casasDe(x), n = hoy - (x.b || x.a);
  // a book without a translation: its text goes in English, and its page is the English PDF's
  const en = !!(x.lib && x.lib.lang === 'en'), url = en ? bk.en : bk.es;
  const fuente = bk.nombre ? ['«' + bk.nombre + '», pág. ' + pag + (en ? ' (sin traducir: el texto va en inglés)' : ''),
    url ? h('a', { class: 'lnk', href: url + '#page=' + pdf, target: '_blank', rel: 'noopener', text: 'Abrir el libro en esa página' }) : null] : [];
  const body = [h('p', { class: 'crn-pop-k', style: '--c:' + tinta(x) }, [h('span', { class: 'crn-sw', 'aria-hidden': 'true' }), etiqueta(x)]),
    h('p', null, h('strong', { text: x.titulo })),
    x.texto ? h('blockquote', { class: 'crn-cita', style: '--c:' + tinta(x, true), lang: x.lib && x.lib.lang }, parrafos(x.texto).map(p => h('p', null, marca(p, x.frase)))) : null,
    h('p', { class: 'fh' }, [fuente[0] || '', fuente[1] ? ' · ' : '', fuente[1] || null]),
    h('p', { class: 'fh', text: (n > 0 ? 'Hace ' + (x.ft ? 'unos ' : '') + n + (n === 1 ? ' año' : ' años') : n === 0 ? 'Este mismo año' : 'Dentro de ' + -n + (n === -1 ? ' año' : ' años')) + ': la saga va por ' + hoy + '.' })];
  const close = openModal(anios(x) + ' · ' + (x.tipo === 'historia' ? 'Evento histórico' : 'Historia de la Orden'), body,
    [...cs.filter(c => PAGINA[c]).map(c => h('a', { class: 'btn ghost', href: PAGINA[c], text: 'Casa ' + c })), h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* ---------- the page: the buttons, the bar with every dot and the timeline */
function viewCronica(param) {
  const q = String(param || ''), m = q.match(/^casa--(.+)$/);
  let casa = m ? casaDeSlug(m[1]) : null, trib = null, ver;
  if (m) ver = new Set(['orden', 'historia']);
  else if (TIPOS_CRN.some(t => t[0] === q)) ver = new Set([q]);
  else { const v = load(VER_K); ver = new Set(v != null ? String(v).split(',').filter(Boolean) : TIPOS_CRN.map(t => t[0])); }
  page.innerHTML = '';
  page.appendChild(sagaCrumbs([['Crónica', null]]));
  page.appendChild(h('h1', { class: 'doc-title', text: 'Crónica' }));
  document.title = 'Crónica — Europa Mítica';
  page.appendChild(h('p', { class: 'doc-blurb', text: 'Lo que ha pasado en la saga, la historia de la Orden de Hermes y los eventos históricos, de lo más antiguo a lo más reciente. Pasa el ratón por un punto para ver el evento; púlsalo para verlo entero.' }));
  if (puede('cronica')) page.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => openCroEditor(null) }, 'Añadir a la crónica'),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => openImport() }, 'Importar resúmenes')]));
  const filtros = h('div', { class: 'crn-f' }), content = h('div', { class: 'content crn-c' });
  page.append(filtros, content);
  let D = HIST && HIST.done ? HIST.done : null, fallo = false;
  const guarda = () => {
    store(VER_K, [...ver].join(','));
    history.replaceState(null, '', '#cronica' + (casa ? '--casa--' + casaSlug(casa) : ''));
  };
  const sel = h('select', { class: 'crn-casa-sel', 'aria-label': 'Casa', onchange: e => { casa = e.target.value || null; guarda(); dibuja(); } },
    [h('option', { value: '', text: 'Todas las Casas' }), ...CASAS.map(c => h('option', { value: c, text: 'Casa ' + c, selected: c === casa ? true : null }))]);
  const selTr = h('select', { class: 'crn-casa-sel', 'aria-label': 'Tribunal', onchange: e => { trib = e.target.value || null; dibuja(); } });
  function dibuja() {
    filtros.replaceChildren(h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Qué se ve en la crónica' }, TIPOS_CRN.map(([k, n, c]) =>
      h('button', { type: 'button', class: 'seg crn-tipo', 'aria-pressed': String(ver.has(k)), style: '--c: var(--' + c + ')', onclick: () => { if (ver.has(k)) ver.delete(k); else ver.add(k); guarda(); dibuja(); } },
        [h('span', { class: 'crn-sw', 'aria-hidden': 'true' }), n]))), sel);
    // the Tribunals the history has events of
    const trs = D ? [...new Set(D.ev.map(e => e.tr).filter(Boolean))].sort() : [];
    if (trs.length) {
      if (selTr.options.length !== trs.length + 1) selTr.replaceChildren(h('option', { value: '', text: 'Todos los Tribunales' }), ...trs.map(t => h('option', { value: t, text: 'Tribunal de ' + t })));
      selTr.value = trib || '';
      filtros.appendChild(selTr);
    }
    if (casa && PAGINA[casa]) filtros.appendChild(h('a', { class: 'lnk', href: PAGINA[casa], text: 'Ir a la página de la Casa ' + casa }));
    content.replaceChildren();
    const note = statusNote(); if (note) content.appendChild(note);
    if (fallo && (ver.has('orden') || ver.has('historia'))) content.appendChild(h('p', { class: 'warn', text: 'No se ha podido cargar la historia de la Orden (data/historia.json).' }));
    else if (!D && (ver.has('orden') || ver.has('historia'))) content.appendChild(h('p', { class: 'note', text: 'Cargando la historia de la Orden…' }));
    const L = todo(D).filter(x => ver.has(x.tipo) && (!casa || x.tipo === 'saga' || x.casas.includes(casa)) && (!trib || x.tipo === 'saga' || x.tr === trib));
    if (!L.length) {
      content.appendChild(h('p', { class: 'note', text: !ver.size ? 'Elige arriba qué quieres ver.'
        : casa && D && !ver.has('saga') && !trib ? 'Los libros no dan fechas de la historia de la Casa ' + casa + '.'
          : ver.has('saga') && ver.size === 1 ? 'La crónica está vacía: cuenta aquí lo que pase en la saga, o importa los resúmenes de las aventuras.' : 'No hay nada que ver con estos filtros.' }));
      return;
    }
    content.appendChild(cronograma(L));
    const tl = h('div', { class: 'cro-tl' });
    // a heading for each year of the saga's chronicle; a book's event says its year on its own line
    const deSaga = new Set(L.filter(x => x.tipo === 'saga').map(x => x.a));
    let year = null;
    L.forEach(x => {
      if (x.a !== year && deSaga.has(x.a)) { year = x.a; tl.appendChild(h('h2', { class: 'cro-y', id: 'cro-y-' + year, text: String(year) })); }
      if (x.tipo !== 'saga') {
        const cs = casasDe(x);
        tl.appendChild(h('div', { class: 'crn-ev', id: x.id }, [punto(x), h('span', { class: 'crn-a', text: anios(x) }),
          ...(x.tipo === 'historia' ? [h('span', { class: 'crn-casa', style: '--c: var(--' + COLOR_HISTORIA + ')', text: 'Historia' })]
            : cs.length ? cs.map(c => h('span', { class: 'crn-casa', style: '--c:' + color(c), text: c })) : [h('span', { class: 'crn-casa', style: '--c: var(--' + COLOR_ORDEN + ')', text: 'Orden' })]),
          x.tr ? h('span', { class: 'crn-tr', text: x.tr }) : null, h('span', { class: 'crn-t', text: x.titulo })]));
        return;
      }
      let fig = null;
      if (x.img) {
        const img = h('img', { src: x.img, alt: 'Imagen de «' + x.titulo + '»', loading: 'lazy' });
        zoomImg(img, x.img);
        fig = h('figure', { class: 'cro-img' }, img);
      }
      tl.appendChild(h('article', { class: 'cro-e', id: x.id, 'data-k': 'cro.' + x._id, tabindex: '-1' }, [punto(x),
        h('div', { class: 'cro-h' }, [h('span', { class: 'cro-s', text: SEASONS[x.est - 1] || '' }), h('h3', { text: x.titulo }),
          puede('cronica', S.cro[x._id]) ? h('button', { type: 'button', class: 'lnk', onclick: () => openCroEditor(x._id) }, 'Editar') : null]),
        h('div', { class: 'cro-b' }, [fig, ...parrafos(x.texto).map(p => h('p', { text: p }))])]));
    });
    content.appendChild(tl);
  }
  dibuja();
  if (!D) cargarHist().then(d => { HIST.done = d; D = d; if (content.isConnected) dibuja(); }).catch(() => { fallo = true; if (content.isConnected) dibuja(); });
}
// the bar: every dot in order, evenly spaced (the Order's history covers five centuries and the saga a few years), with the years
// where they change; it scrolls sideways when there are many
function cronograma(L) {
  // the events of the same year share a column, one over another, from the line up
  const G = [];
  L.forEach(x => { const g = G[G.length - 1]; if (g && g[0].a === x.a) g.push(x); else G.push([x]); });
  const n = G.length, pos = i => (n === 1 ? 50 : (i / (n - 1)) * 100), alto = Math.max(...G.map(g => g.length)) - 1;
  const bar = h('div', { class: 'crg-bar', style: '--n-ev:' + n + ';--alto:' + alto * PISO + 'px' }, h('span', { class: 'crg-l' }));
  // a year where it changes, if there is room for its label (about 40 pixels; the bar is at least 18 pixels per column)
  const hueco = 4000 / Math.max(n * 18, 600);
  let ult = -100;
  G.forEach((g, i) => {
    const p = pos(i);
    if (p - ult < hueco) return;
    ult = p;
    bar.appendChild(h('span', { class: 'crg-y', style: 'left:' + p + '%', text: String(g[0].a) }));
  });
  G.forEach((g, i) => g.forEach((x, j) => { const d = punto(x); d.style.left = pos(i) + '%'; d.style.setProperty('--piso', j * PISO + 'px'); bar.appendChild(d); }));
  const de = L[0], a = L[L.length - 1];
  return h('nav', { class: 'crg', 'aria-label': 'Cronograma' }, [h('div', { class: 'crg-sc' }, bar),
    h('p', { class: 'fh crg-txt', text: L.length + (L.length === 1 ? ' evento' : ' eventos') + ', de ' + de.a + (L.length > 1 ? ' a ' + a.a : '') + '.' })]);
}
const PISO = 16;   // pixels between two dots of the same year

/* ---------- an image: chosen, shown, and uploaded when the entry is saved */
// d.file: the image chosen now (a File); d.img: the one it had ({id}); d.quitar: take it away
function imgField(d) {
  const prev = h('div', { class: 'cro-prev' });
  const fi = h('input', { type: 'file', accept: 'image/*' });
  const quitar = h('button', { type: 'button', class: 'lnk' }, 'Quitar la imagen');
  let url = null;
  function draw() {
    prev.innerHTML = '';
    if (url) { URL.revokeObjectURL(url); url = null; }
    let src = null;
    if (d.file) src = url = URL.createObjectURL(d.file);
    else if (!d.quitar) src = imgSrc(d);
    if (src) { const img = h('img', { src: src, alt: '' }); zoomImg(img, src); prev.appendChild(img); }
    quitar.hidden = !src;
  }
  fi.addEventListener('change', () => { const f = fi.files && fi.files[0]; if (f) { d.file = f; d.quitar = false; } fi.value = ''; draw(); });
  quitar.addEventListener('click', () => { d.file = null; d.quitar = true; draw(); });
  draw();
  return h('div', { class: 'fld cro-imgf' }, [h('span', { class: 'fl', text: 'Imagen' }), prev, h('div', { class: 'cro-imgc' }, [fi, quitar]),
    h('span', { class: 'fh', text: 'JPG o PNG. Se reduce a ' + IMG_MAX + ' píxeles y se guarda con la saga; pulsándola se ve en grande.' })]);
}
async function subir(file) {
  const small = await shrinkImage(file, IMG_MAX);
  const up = () => (small ? S.assets.upload(small, { type: 'image/jpeg' }) : S.assets.upload(file));
  let r;
  try { r = await up(); } catch (e) { if (e && e.code === 'store_unavailable') r = await up(); else throw e; }
  SUBIDAS[r.id] = r.url;
  return { id: r.id };
}
// an image no other entry uses goes away with its entry
function imgLibre(id, sin) { return id && !Object.keys(S.cro).some(k => k !== sin && S.cro[k] && S.cro[k].img && S.cro[k].img.id === id); }

/* ---------- one entry */
function openCroEditor(id) {
  const ex = id ? S.cro[id] : null;
  if (canWrite() && !puede('cronica', ex)) { toast(SIN_PERMISO); return; }
  const [ca, ce] = curSeason();
  const d = Object.assign({ anio: ca, est: ce, titulo: '', texto: '' }, ex || {});
  const txIn = h('textarea', { rows: 9, oninput: ev => { d.texto = ev.target.value; } }, d.texto || '');
  const body = [seasonPicker(d), field('Título', inp(d.titulo, v => { d.titulo = v; }, { placeholder: 'La llegada de los Boinas Rojas, el asedio de Jaca…' })),
    field('Qué pasó', txIn, 'Una línea en blanco separa los párrafos.'),
    imgField(d)];
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  // an existing entry is saved as it changes (autoguardado.js); a new one, with «Guardar»
  const actions = ex ? [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')] : [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')];
  if (ex) actions.push(confirmButton('Borrar', 'Pulsa otra vez para borrar', async () => {
    if (auto) await auto.apaga();   // (nothing pending may bring it back: a save under way ends first)
    const cur = S.cro[id] || ex, old = cur.img && cur.img.id;
    const ok = await dbWrite(() => { const b = S.db.batch(); b.delete('cronica/' + id); if (imgLibre(old, id)) b.delete(old); return b.commit(); }, 'Borrado de la crónica');
    if (ok) { localDel('cro', id); close(); }
    else { close(); if (S.cro[id]) openCroEditor(id); }
  }));
  let auto = null;
  const close = openModal(ex ? 'Crónica' : 'Añadir a la crónica', body, actions, () => (auto ? auto.alCerrar() : ''));
  if (ex) {
    const caja = [...document.querySelectorAll('.modal')].pop();
    const foto = () => JSON.stringify({ anio: d.anio, est: d.est, titulo: d.titulo, texto: d.texto, img: d.img ? d.img.id : '', quitar: !!d.quitar,
      file: d.file ? [d.file.name, d.file.size, d.file.lastModified] : '' });
    // the same writes as «Guardar» did, over the same entry; the image it no longer has goes away in the same write (gate.js), and «Deshacer» brings it back
    const guardar = async () => {
      let f = null;
      try {
        // (the image first; another one chosen (or «Quitar») while it went up stays for the next save)
        if (d.file) { f = d.file; const img = await subir(f); if (d.file === f) { d.file = null; d.quitar = false; d.img = img; } }
        if (!auto.vivo()) return false;   // (deleted or closed while the image went up)
        const cur = S.cro[id];
        if (!cur) { auto.apaga(); close(); toast('Otra persona lo ha borrado.'); return false; }
        // (what is written, taken before writing: what is typed meanwhile is still to save)
        const snap = JSON.stringify({ anio: d.anio, est: d.est, titulo: d.titulo, texto: d.texto, img: d.img ? d.img.id : '', quitar: !!d.quitar, file: '' });
        const out = { anio: Number(d.anio), est: Number(d.est), titulo: String(d.titulo || '').trim(), texto: String(d.texto || '').trim() };
        if (!d.quitar && d.img && d.img.id) out.img = { id: d.img.id };
        if (cur.creado) out.creado = cur.creado;
        if (cur.avance) out.avance = cur.avance;   // (an Avance of the Original Research: avances.js)
        const datos = stamp(out, false);
        if (!(await dbWrite(() => S.db.doc('cronica/' + id).set(datos), null))) return false;
        localPut('cro', id, datos);
        return snap;
      } catch (e) {
        const mal = e && (e.code === 'unsupported_type' || e.code === 'invalid_request');
        toast(mal ? 'Ese formato de imagen no se admite; prueba con JPG o PNG.' : 'No se ha podido subir la imagen.');
        if (mal && d.file === f) d.file = null;   // (not tried again and again)
        return false;
      }
    };
    auto = autoGuardado({ caja: caja, foto: foto, guardar: guardar,
      valida: () => (!String(d.texto || '').trim() && !String(d.titulo || '').trim() ? [txIn, 'Escribe qué pasó.'] : null),
      rutas: ['cronica/' + id], recargar: c => { close(); if (S.cro[id]) { openCroEditor(id); restaura([...document.querySelectorAll('.modal')].pop(), c); } }, cierra: () => close() });
    return;
  }
  save.addEventListener('click', async () => {
    if (!String(d.texto || '').trim() && !String(d.titulo || '').trim()) { falta(txIn, 'Escribe qué pasó.'); return; }
    save.disabled = true;
    try {
      const out = { anio: Number(d.anio), est: Number(d.est), titulo: String(d.titulo || '').trim(), texto: String(d.texto || '').trim() };
      const old = ex && ex.img && ex.img.id;
      if (d.file) { toast('Subiendo la imagen…'); out.img = await subir(d.file); }
      else if (!d.quitar && old) out.img = { id: old };
      if (ex && ex.creado) out.creado = ex.creado;
      if (ex && ex.avance) out.avance = ex.avance;
      const ruta = ex ? 'cronica/' + id : 'cronica/' + S.db.collection('cronica').doc().id;
      const datos = stamp(out, !ex);
      const ok = await dbWrite(() => { const b = S.db.batch(); b.set(ruta, datos); if (old && (!out.img || out.img.id !== old) && imgLibre(old, id)) b.delete(old); return b.commit(); }, 'Guardado en la crónica');
      if (ok) { localPut('cro', ruta.slice(8), datos); close(); }
    } catch (e) {
      toast(e && (e.code === 'unsupported_type' || e.code === 'invalid_request') ? 'Ese formato de imagen no se admite; prueba con JPG o PNG.' : 'No se ha podido subir la imagen.');
    }
    save.disabled = false;
  });
}

/* ---------- «Importar resúmenes»: documentos de texto (.doc, .docx, .odt, .rtf, .html, .txt, .md) y luego sus imágenes */
const ESTACIONES = { primavera: 1, verano: 2, otono: 3, invierno: 4 };
const base = n => norm(String(n || '').replace(/\.[^.]+$/, '')).replace(/[^a-z0-9]+/g, ' ').trim();
const deNombre = n => String(n || '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
// the season the text names («Primavera de 1225»), or the year alone; else the saga's current one
function estacionDe(texto) {
  const donde = norm(texto);
  const [ca, ce] = curSeason();
  const m = donde.match(/(primavera|verano|otono|invierno)\s+(?:de(?:l ano)?\s+)?(1[0-4]\d\d)/);
  if (m) return { est: ESTACIONES[m[1]], anio: Number(m[2]) };
  const y = donde.match(/\b(1[0-4]\d\d)\b/);
  return y ? { anio: Number(y[1]), est: 1 } : { anio: ca, est: ce };
}
// one entry from a stretch of the document: its title (a heading, or a short first line), its text and its first image
function borrador(nombre, pars, titulo) {
  const txt = pars.filter(p => p.t), img = (pars.find(p => p.img) || {}).img || null;
  let resto = txt;
  if (!titulo) {
    const h0 = txt.findIndex(p => p.h);
    if (h0 >= 0 && h0 <= 1) { titulo = txt[h0].t; resto = txt.filter((_, i) => i !== h0); }
    else if (txt.length > 1 && txt[0].t.length <= 90 && !/[.:;,]$/.test(txt[0].t)) { titulo = txt[0].t; resto = txt.slice(1); }
    else titulo = deNombre(nombre);
  }
  const texto = resto.map(p => p.t).join('\n\n');
  return Object.assign({ titulo: titulo, texto: texto, origen: nombre, file: img }, estacionDe(titulo + ' ' + nombre + ' ' + texto.slice(0, 300)));
}
// a document with several headings of the same level, if asked: one entry for each
function borradores(nombre, pars, separar) {
  const hs = pars.filter(p => p.t && p.h);
  if (separar && hs.length) {
    const nivel = Math.min(...hs.map(p => p.h));
    if (hs.filter(p => p.h === nivel).length > 1) {
      const out = [];
      let cur = null, antes = [];
      pars.forEach(p => {
        if (p.t && p.h === nivel) { if (cur) out.push(cur); cur = { t: p.t, pars: antes }; antes = []; }
        else if (cur) cur.pars.push(p);
        else antes.push(p);   // what comes before the first heading goes with it
      });
      if (cur) out.push(cur);
      return out.map(x => borrador(nombre, x.pars, x.t));
    }
  }
  return [borrador(nombre, pars)];
}
function openImport() {
  const drafts = [], st = { separar: false };
  const list = h('div', { class: 'cro-imp-l' });
  const resumen = h('span', { class: 'vdt-sum', 'aria-live': 'polite' });
  const fiDocs = h('input', { type: 'file', multiple: true, accept: EXTS.join(',') + ',text/plain,text/markdown,text/html,text/rtf,application/rtf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.oasis.opendocument.text,image/*' });
  const fiImgs = h('input', { type: 'file', multiple: true, accept: 'image/*' });
  const separar = h('input', { type: 'checkbox', id: 'cro-sep' });
  separar.addEventListener('change', () => { st.separar = separar.checked; });
  const estado = h('p', { class: 'fh cro-imp-est', 'aria-live': 'polite' });
  function draw() {
    list.innerHTML = '';
    drafts.forEach((d, i) => list.appendChild(h('section', { class: 'cro-imp' }, [
      h('div', { class: 'cro-imp-h' }, [h('b', { text: 'Entrada ' + (i + 1) }), d.origen ? h('small', { text: d.origen }) : null,
        h('button', { type: 'button', class: 'lnk', onclick: () => { drafts.splice(i, 1); draw(); } }, 'Quitar')]),
      seasonPicker(d),
      field('Título', inp(d.titulo, v => { d.titulo = v; })),
      field('Resumen', h('textarea', { rows: 6, oninput: ev => { d.texto = ev.target.value; } }, d.texto || '')),
      imgField(d)])));
    resumen.textContent = drafts.length ? drafts.length + (drafts.length === 1 ? ' entrada por guardar' : ' entradas por guardar') : '';
    save.disabled = !drafts.length;
    paso2.hidden = !drafts.length;
  }
  // the images: each with the entry of its name; the rest, in order, with the entries still without one; any left, an entry each
  function ponImagenes(imgs, nuevos) {
    const todas = () => nuevos.concat(drafts);
    const sueltas = [];
    imgs.forEach(im => { const d = todas().find(x => !x.file && base(x.origen) === base(im.name)); if (d) d.file = im; else sueltas.push(im); });
    todas().filter(x => !x.file && !(x.img && x.img.id)).forEach(x => { if (sueltas.length) x.file = sueltas.shift(); });
    sueltas.forEach(im => { const d = borrador(im.name, []); d.file = im; nuevos.push(d); });
  }
  async function carga(files) {
    const docs = files.filter(esDocumento), imgs = files.filter(f => /^image\//.test(f.type) && !esDocumento(f));
    const otros = files.filter(f => !docs.includes(f) && !imgs.includes(f));
    const nuevos = [], fallos = [], avisos = [];
    for (const f of docs) {
      estado.textContent = 'Leyendo ' + f.name + '…';
      try {
        const r = await leerDocumento(f);
        if (!r.pars.some(p => p.t)) { fallos.push(f.name + ' (no tiene texto)'); continue; }
        borradores(f.name, r.pars, st.separar).forEach(x => nuevos.push(x));
        if (r.aviso) avisos.push(f.name + ': ' + r.aviso);
      } catch (e) { fallos.push(f.name + (e && e.message ? ' (' + e.message + ')' : '')); }
    }
    ponImagenes(imgs, nuevos);
    nuevos.sort((a, b) => skey(a.anio, a.est) - skey(b.anio, b.est)).forEach(x => drafts.push(x));
    const msg = [];
    const conImg = nuevos.filter(x => x.file).length;
    if (nuevos.length) msg.push(nuevos.length + (nuevos.length === 1 ? ' entrada leída' : ' entradas leídas') + (conImg ? ', ' + conImg + ' con imagen' : '') + '.');
    if (avisos.length) msg.push(avisos.join('. ') + '.');
    if (fallos.length) msg.push('No se ha podido leer: ' + fallos.join(', ') + '.');
    if (otros.length) msg.push('Estos no son documentos de texto ni imágenes: ' + otros.map(f => f.name).join(', ') + ' (un PDF, por ejemplo: guárdalo como .docx o .odt, o copia el texto en «Añadir una a mano»).');
    estado.textContent = msg.join(' ');
    draw();
  }
  fiDocs.addEventListener('change', async () => { const files = [...(fiDocs.files || [])]; fiDocs.value = ''; await carga(files); });
  fiImgs.addEventListener('change', () => {
    const imgs = [...(fiImgs.files || [])].filter(f => /^image\//.test(f.type));
    fiImgs.value = '';
    const nuevos = [];
    ponImagenes(imgs, nuevos);
    nuevos.forEach(x => drafts.push(x));
    estado.textContent = imgs.length + (imgs.length === 1 ? ' imagen puesta' : ' imágenes puestas') + (nuevos.length ? '; ' + nuevos.length + ' sin texto, como entradas nuevas' : '') + '. Cámbialas en cada entrada si no van ahí.';
    draw();
  });
  const paso2 = h('div', { class: 'cro-imp-p2' }, [field('2. Las imágenes', fiImgs, 'Una imagen con el mismo nombre que un documento va con su entrada; las demás, por orden, con las entradas que no tienen. En cada entrada se puede cambiar o quitar.')]);
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar en la crónica');
  const body = [
    h('p', { class: 'fh', text: 'Elige los resúmenes de las aventuras: documentos de Word (.doc o .docx), LibreOffice (.odt), .rtf, páginas web (.html) o texto (.txt, .md), varios a la vez. Cada documento es una entrada: su título sale del primer título o de la primera línea, su estación de lo que diga el texto («Primavera de 1225»), y las imágenes que lleve dentro van con ella. Revísalo todo antes de guardar.' }),
    field('1. Los documentos', fiDocs),
    h('label', { class: 'chk', for: 'cro-sep' }, [separar, h('span', { text: 'Un documento con varios títulos da una entrada por título' })]),
    estado, paso2, list,
    h('button', { type: 'button', class: 'btn ghost', onclick: () => { const [ca, ce] = curSeason(); drafts.push({ titulo: '', texto: '', anio: ca, est: ce }); draw(); } }, 'Añadir una a mano')];
  const close = openModal('Importar resúmenes a la crónica', body, [resumen, save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  save.addEventListener('click', async () => {
    const L = drafts.filter(d => String(d.titulo || '').trim() || String(d.texto || '').trim());
    if (!L.length) { toast('No hay nada que guardar: cada entrada necesita un título o un resumen.'); return; }
    save.disabled = true;
    let hechas = 0;
    try {
      for (const d of L) {
        const out = { anio: Number(d.anio), est: Number(d.est), titulo: String(d.titulo || '').trim(), texto: String(d.texto || '').trim() };
        if (d.file && !d.quitar) { toast('Subiendo la imagen de «' + (out.titulo || sname(out.anio, out.est)) + '»…'); out.img = await subir(d.file); }
        const ruta = 'cronica/' + S.db.collection('cronica').doc().id, datos = stamp(out, true);
        const ok = await dbWrite(() => S.db.doc(ruta).set(datos), null);
        if (!ok) break;
        localPut('cro', ruta.slice(8), datos);
        drafts.splice(drafts.indexOf(d), 1);
        hechas++;
      }
    } catch (e) {
      toast(e && (e.code === 'unsupported_type' || e.code === 'invalid_request') ? 'Una imagen no tiene un formato admitido; prueba con JPG o PNG.' : 'No se ha podido subir una imagen.');
    }
    if (hechas) toast(hechas + (hechas === 1 ? ' entrada guardada' : ' entradas guardadas') + ' en la crónica.');
    if (!drafts.length) close(); else { draw(); save.disabled = false; }
  });
  draw();
  setTimeout(() => fiDocs.focus(), 40);
}

export { viewCronica };
