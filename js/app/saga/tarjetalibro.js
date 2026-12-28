/* La tarjeta de un libro: la misma en todos los sitios donde se elige, se lista o se abre un libro de la alianza.
   - libroTarjeta(l, o) / textoTarjeta(t, o): la tarjeta de un libro (libros/{id}: summa, tractatus, tableta…) o de un texto de
     laboratorio (un hechizo o un encantamiento de la biblioteca). o: { onClick, compacta, acciones }.
   - ponLibro(hueco, l) / ponTexto(hueco, t): la tarjeta, compacta, bajo un selector; sin libro elegido, el hueco se vacía.
   - abreLibro(l) / abreTexto(t): la tarjeta grande con todos sus datos (un hechizo, con su descripción) y, para quien puede escribir, el
     botón de editarlo y el de apuntarlo en los textos que quiere estudiar (anadir.js).
   - pjEstudiar(content, pjId): esa lista, en tarjetas, en la pestaña Avance del personaje.
   - cuadricula(items, dibuja, o): la lista de tarjetas con su buscador. */
import { MATERIALES, TAMANOS } from '../formamaterial.js';
import { objetoTexto } from './textoobjeto.js';
import { ABBR, artOf, artVar, ARTS_F, ARTS_T, h } from '../base.js';
import { iconoHab } from './iconos.js';
import { botonArte, chipsTefo, descripcionDe } from './hechizotip.js';
import { botonEstudiar, cambia, estudiarDe, quiere } from './anadir.js';
import { puede, calc, canWrite, curSeason, entriesOf, esMio, guessCat, numv, sname, snext, traitLevel } from './rules.js';
import { openModal, pjsSorted, sel } from './core.js';
import { S, tkey } from './state.js';
import { dibujoArte, dibujoLibro, dibujoTexto, urlImagen } from './imagenlibro.js';
import { cambiaImg, guardaFoto } from './imagenes.js';
import { zoomImg } from '../blocks.js';
import { libroLabel, libroPts, libroProblemas, openLibroEditor } from './libros.js';
import { esEnc, openTextEditor, txList } from './library.js';

const lista = v => (Array.isArray(v) ? v.join(', ') : String(v || ''));
const txt = v => (v == null ? '' : String(v).trim());
/* the colour of the cover: that of the Art of the book, else one for its kind */
const TIPO_COLOR = { Summa: 'var(--blood)', Tractatus: 'var(--gold)', Tableta: 'var(--lav-ink)', Realia: 'var(--ink-3)', 'Pictóricas': 'var(--sage)' };
const colorLibro = l => (artOf(l.tema) ? artVar(artOf(l.tema)) : TIPO_COLOR[l.tipo] || 'var(--blood)');
const colorTexto = t => (artOf(t.forma) ? artVar(artOf(t.forma)) : artOf(t.tec) ? artVar(artOf(t.tec)) : 'var(--lav-ink)');
/* «Nuit ex Merenita» → NM; «Bonisagus» → B */
const iniciales = s => { const w = txt(s).split(/\s+/).filter(x => x && !/^(ex|de|del|la|el|of|the)$/i.test(x)); return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || '?').slice(0, 2)).toUpperCase(); };
const TIPO_ABBR = { Summa: 'Sum', Tractatus: 'Tr', Tableta: 'Tab', Realia: 'Re', 'Pictóricas': 'Pic' };
const NOMBRE_TIPO = { Tableta: 'Tableta de lanzamiento', Realia: 'Colección de realia', 'Pictóricas': 'Obras pictóricas' };

const reloj = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg>';
const icono = () => h('span', { class: 'bk-ico', 'aria-hidden': 'true', html: reloj });
/* the mark of an allied covenant's book, on its cover: its blazon, or its initials on a shield of a colour of its own */
const tono = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
const marcaAlianza = (n, blason) => h('span', { class: 'bk-blason' + (blason ? ' img' : ''), title: 'Biblioteca de ' + n, style: blason ? null : '--h:' + tono(n) },
  [blason ? h('img', { src: blason, alt: '', loading: 'lazy', decoding: 'async' }) : h('b', { text: iniciales(n) })]);

/* the card itself, horizontal: the cover (the picture, or a book drawn in the colour of the Art) on the left; on the right the kind
   of book and its Quality or Level, the title, what it is about, and the author with where it is */
function tarjeta(d, o) {
  o = o || {};
  const src = urlImagen(d.img);
  // (the uploaded cover opens big when pressed, unless the whole card is a button)
  const zoom = !!src && !o.onClick;
  const media = h('div', { class: 'bk-media', style: '--a:' + d.color, 'aria-hidden': zoom ? null : 'true' }, [src ? (zoom ? zoomImg(h('img', { class: 'bk-img', src: src, alt: 'Imagen de «' + d.titulo + '»', loading: 'lazy', decoding: 'async' }), src) : h('img', { class: 'bk-img', src: src, alt: '', loading: 'lazy', decoding: 'async' })) : d.dibujo ? d.dibujo() : dibujoLibro(d.color, d.abbr),
    d.aliada ? marcaAlianza(d.aliada, d.blason) : null]);
  const body = h('div', { class: 'bk-body' }, [
    h('div', { class: 'bk-tags' }, [h('span', { class: 'bk-rank', style: '--a:' + d.color, text: d.insignia }), d.eye ? h('span', { class: 'bk-eye', text: d.eye }) : null, d.artes || null,
      d.aliada ? h('span', { class: 'bk-mark bk-aliada', text: 'Biblioteca de ' + d.aliada }) : null,
      o.marca ? h('span', { class: 'bk-mark bk-quiero', text: o.marca }) : null,
      ...(d.marcas || []).map(m => h('span', { class: 'bk-mark' + (m.mal ? ' mal' : ''), text: m.t, title: m.title || null })),
      h('span', { class: 'bk-qs' }, [d.nivel ? h('span', { class: 'bk-q', text: 'Nivel ' + d.nivel }) : null,
        d.cifra != null && d.cifra !== '' ? h('span', { class: 'bk-q' }, [icono(), d.cifraTxt + ' ' + d.cifra]) : null])]),
    h('h3', { class: 'bk-title', text: d.titulo }),
    d.desc ? h('p', { class: 'bk-desc', text: d.desc }) : null,
    h('div', { class: 'bk-foot' }, [
      h('span', { class: 'bk-avatar', 'aria-hidden': 'true', text: iniciales(d.autor) }),
      h('div', { class: 'bk-author' }, [h('span', { class: 'bk-author-name', text: d.autor || 'Autor desconocido' }), h('span', { class: 'bk-author-sub', text: d.sub })]),
      o.acciones ? h('div', { class: 'bk-actions' }, o.acciones) : null])]);
  return h(o.onClick ? 'button' : 'article', { class: 'bk-card' + (o.compacta ? ' bk-card--compacta' : '') + (o.grande ? ' bk-card--grande' : ''), type: o.onClick ? 'button' : null,
    'aria-label': o.onClick ? 'Ver ' + d.titulo : null, onclick: o.onClick || null }, [media, body]);
}

/* ---------- a book of the library */
function datosLibro(l) {
  const mundano = !!l.mundano, tipo = l.tipo || 'Summa', arte = artOf(l.tema);
  const tema = txt(l.tema);
  const nivelTxt = tipo === 'Summa' || tipo === 'Tableta' ? (txt(l.nivel) ? 'nivel ' + l.nivel : '') : '';
  const prob = libroProblemas(l);
  const agot = Array.isArray(l.agotado) ? l.agotado : [];
  const resumen = tipo === 'Tableta' ? libroLabel(l) : tipo === 'Realia' ? 'Colección de ' + (numv(l.piezas) || '?') + ' piezas' : tipo === 'Pictóricas' ? 'Obras pictóricas de ' + (tema || '?') : [tema ? (tipo === 'Tractatus' ? 'Tractatus' : 'Summa') + ' de ' + tema : '', nivelTxt].filter(Boolean).join(', ');
  return {
    img: l.img, abbr: TIPO_ABBR[l.tipo] || 'Lib', dibujo: arte || artOf(l.tec) || artOf(l.forma) ? () => dibujoArte(l.tema, l.tec, l.forma) : null, artes: arte ? chipsTefo({ forma: arte }) : null, color: colorLibro(l), insignia: (NOMBRE_TIPO[tipo] || tipo).split(' ')[0], eye: arte ? '' : tema ? tema : NOMBRE_TIPO[tipo] || tipo,
    nivel: tipo === 'Summa' || tipo === 'Tableta' ? txt(l.nivel) : '',
    cifra: tipo === 'Realia' || tipo === 'Pictóricas' ? '' : txt(l.calidad), cifraTxt: 'Calidad',
    marcas: [arte ? null : tema ? { t: 'Habilidad' } : null, mundano ? { t: 'MUNDANO' } : null, agot.length ? { t: 'Leído por ' + agot.length, title: agot.join(', ') } : null, prob.length ? { t: 'Revisar', mal: true, title: prob.join(' ') } : null].filter(Boolean),
    titulo: txt(l.n) || 'Sin título', desc: txt(l.nota) || resumen,
    autor: txt(l.autor), sub: [txt(l.idioma), txt(l.prop) ? 'de ' + txt(l.prop) : ''].filter(Boolean).join(' · ') || resumen, aliada: l.aliada || '', blason: l.blason || '' };
}
const libroTarjeta = (l, o) => tarjeta(datosLibro(l), o);

/* ---------- where the px of a study come from, step by step. o: { tema, filas: [[what, figure, note, 'r' for a subtotal]], total } */
function cuentaPx(o) {
  return h('div', { class: 'ts' }, [h('div', { class: 'ts-t' }, [h('b', { text: 'De dónde salen los PX' }), h('span', { text: o.tema })]),
    h('ul', { class: 'ts-c' }, o.filas.map(([t, v, nota, r]) => h('li', { class: r ? 'sub' : null }, [h('span', null, [t, nota ? h('small', { text: nota }) : null]), h('b', { text: v })])).concat([
      h('li', { class: 'tot' }, [h('span', { text: 'PX que entran en ' + o.tema }), h('b', { text: String(o.total).replace('.', ',') })])]))]);
}

/* ---------- what a study raises, level by level: a bar for each level it goes through, full, and how far into the last one it stays.
   o: { tema, xp (before), entra (what counts), nivel(px) → level, coste(level) → the px it costs } */
function avanceNiveles(o) {   // (con: how it is gained, for the legend)
  const n = v => String(Math.round(v * 100) / 100).replace('.', ','), fin = o.xp + o.entra, de = o.nivel(o.xp), a = o.nivel(fin), filas = [];
  for (let l = de; l <= a; l++) {
    const ini = o.coste(l), tot = o.coste(l + 1) - ini, antes = Math.max(0, o.xp - ini), hay = Math.min(tot, fin - ini), lleno = hay >= tot;
    filas.push(h('li', { class: lleno ? 'lleno' : null }, [
      h('div', { class: 'ts-t' }, [h('b', { text: 'Nivel ' + l }), h('span', { text: lleno ? '✓ completo: sube a ' + (l + 1) : n(hay) + ' de ' + n(tot) + ' px; falta' + (tot - hay === 1 ? ' ' : 'n ') + n(tot - hay) + ' para el ' + (l + 1) })]),
      h('div', { class: 'ts-b', 'aria-hidden': 'true' }, [h('i', { class: 'ts-b2', style: 'width:' + hay / tot * 100 + '%' }), h('i', { class: 'ts-b1', style: 'width:' + Math.min(antes, tot) / tot * 100 + '%' })])]));
  }
  return h('div', { class: 'ts' }, [h('div', { class: 'ts-t' }, [h('b', { text: 'Avance en ' + o.tema }), h('span', { text: a > de ? 'Sube del ' + de + ' al ' + a : 'Sigue a nivel ' + de })]), h('ol', { class: 'ts-n' }, filas),
    h('p', { class: 'ts-ley' }, [h('i', { class: 'ts-b1' }), 'ya lo tenía', h('i', { class: 'ts-b2' }), (o.con || 'lo gana con este estudio') + ' (' + n(o.entra) + ' px)'])]);
}

/* ---------- a summa being studied: how far it takes the subject, and the px lost for reaching its level.
   o: { tema, nivel, lv, xp (before), lv2 (after), meta (the px its level costs), da (what the study would give), entra (what counts) } */
function topeSumma(o) {
  const n = v => String(Math.round(v * 100) / 100).replace('.', ','), pierde = Math.max(0, o.da - o.entra), pct = v => Math.max(0, Math.min(100, v / o.meta * 100)) + '%', fin = o.xp + o.entra;
  return h('div', { class: 'ts' + (pierde ? ' mal' : '') }, [
    h('div', { class: 'ts-t' }, [h('b', { text: o.tema + ' ' + o.lv + (o.lv2 > o.lv ? ' → ' + o.lv2 : '') }), h('span', { text: 'Nivel de la summa: ' + o.nivel })]),
    h('div', { class: 'ts-b', 'aria-hidden': 'true' }, [h('i', { class: 'ts-b2', style: 'width:' + pct(fin) }), h('i', { class: 'ts-b1', style: 'width:' + pct(o.xp) })]),
    h('p', { text: n(o.xp) + ' + ' + n(o.entra) + ' = ' + n(fin) + ' px; el nivel ' + o.nivel + ' son ' + n(o.meta) + ' px' + (fin < o.meta ? ': después le quedarán ' + n(o.meta - fin) + ' por aprender de esta summa.' : ': con esto la summa ya no le enseña más.') }),
    h('p', { class: 'ts-r', text: !o.entra ? '⚠ No aprende nada: ya tiene ' + o.tema + ' al nivel de la summa.' : pierde ? '⚠ Pierde ' + n(pierde) + ' de ' + n(o.da) + ' px: llega al nivel de la summa y solo entran ' + n(o.entra) + '.' : '✓ No pierde PX: ' + (o.entra === 1 ? 'entra 1.' : 'entran los ' + n(o.entra) + '.') })]);
}

/* ---------- a lab text: a spell or an enchantment */
function datosTexto(t) {
  const enc = t.clase === 'enc';
  const conArte = !!(artOf(t.tec) || artOf(t.forma)), tipo = enc ? txt(t.tipo) : '';
  const prob = [];
  const agot = Array.isArray(t.agotado) ? t.agotado : [];
  const detalle = [t.alc, t.dur, t.obj].filter(x => txt(x)).join(' · ');
  return {
    img: t.img, dibujo: () => dibujoTexto(t.tec, t.forma, enc ? 'Enc' : 'Hz'), artes: conArte ? chipsTefo(t) : null, color: colorTexto(t), insignia: enc ? 'Encantamiento' : t.ritual ? 'Ritual' : 'Hechizo', eye: tipo,
    cifra: txt(t.nivel), cifraTxt: 'Nivel',
    marcas: [t.ritual && !enc ? { t: 'RITUAL' } : null, t.cifra ? { t: 'Notas cifradas', title: 'Notas de ' + t.cifra } : null, t.errores ? { t: 'Con errores', mal: true } : null, agot.length ? { t: 'Agotado por ' + agot.length, title: agot.join(', ') } : null].filter(Boolean).concat(prob),
    titulo: txt(t.n) || 'Sin nombre', desc: txt(t.nota) || detalle,
    autor: txt(t.cifra) || txt(t.autor), sub: [txt(t.idioma), txt(t.prop) ? 'de ' + txt(t.prop) : ''].filter(Boolean).join(' · ') || detalle };
}
const textoTarjeta = (t, o) => tarjeta(datosTexto(t), o);

/* ---------- under a selector: the card of the book chosen */
function ponLibro(hueco, l) { hueco.replaceChildren(...(l ? [libroTarjeta(l, { compacta: true, onClick: () => abreLibro(l) })] : [])); hueco.hidden = !l; }
function ponTexto(hueco, t) { hueco.replaceChildren(...(t ? [textoTarjeta(t, { compacta: true, onClick: () => abreTexto(t) })] : [])); hueco.hidden = !t; }
const hueco = () => h('div', { class: 'bk-hueco', hidden: true, 'aria-live': 'polite' });

/* ---------- the big card, in a window */
function filas(pares) {
  const L = pares.filter(([, v]) => v != null && String(v).trim() !== '');
  return h('dl', { class: 'bk-dl' }, L.flatMap(([k, v]) => [h('dt', { text: k }), h('dd', { text: String(v) })]));
}
/* «Añadir a mis estaciones»: elige quién lo estudia y en qué estación (desde la actual en adelante; de entrada, la primera libre de ese
   personaje) y abre el editor de esa estación con el libro ya puesto: lo guarda quien lo planifica */
function planificaLibro(l, cierra) {
  const quienes = pjsSorted(false).filter(p => !p.pnj && esMio(p._id));
  if (!quienes.length) { openModal('Añadir a mis estaciones', [h('p', { class: 'note', text: 'No tienes ningún personaje al que añadírselo.' })], []); return; }
  const est = [];
  let [a, e] = curSeason();
  for (let i = 0; i < 16; i++) { est.push([a, e]); [a, e] = snext(a, e); }
  let pid = quienes[0]._id, k = 0;
  const libre = () => { const i = est.findIndex(([x, y]) => !S.av[pid + '--' + x + '-' + y]); return i < 0 ? 0 : i; };
  const selE = h('select', { 'aria-label': 'Estación' });
  const pinta = () => selE.replaceChildren(...est.map(([x, y], i) => h('option', { value: String(i), selected: i === k ? true : null }, sname(x, y) + (S.av[pid + '--' + x + '-' + y] ? ' (ya tiene actividad)' : ''))));
  k = libre(); pinta();
  selE.addEventListener('change', () => { k = Number(selE.value); });
  const selP = sel(quienes.map(p => [p._id, p.nombre]), pid, v => { pid = v; k = libre(); pinta(); }, { 'aria-label': 'Personaje' });
  const ok = h('button', { type: 'button', class: 'btn' }, 'Abrir la estación');
  const close = openModal('Añadir a mis estaciones', [h('p', { class: 'fh', text: 'Estudiar «' + (txt(l.n) || 'este libro') + '»: elige quién y en qué estación; se abre el editor con el libro puesto y lo guardas tú.' }),
    h('div', { class: 'fld-row' }, [h('label', null, ['Personaje ', selP]), h('label', null, ['Estación ', selE])])], [ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  ok.addEventListener('click', () => { const [x, y] = est[k]; close(); if (cierra) cierra(); import('./seasons.js').then(m => m.openXpEditor(pid, x, y, { tipo: l.tipo === 'Summa' ? 'Estudio: summa' : 'Estudio: tractatus', actividad: 'Estudiar «' + (txt(l.n) || l.tipo) + '»', libro: l._id })); });
}
function abreLibro(l) {
  const pts = libroPts(l), prob = libroProblemas(l);
  const cuerpo = [libroTarjeta(l, { grande: true }),
    filas([['Tipo', NOMBRE_TIPO[l.tipo] || l.tipo || 'Summa'], ['Arte o Habilidad', l.tema], ['Nivel', l.tipo === 'Summa' || l.tipo === 'Tableta' ? l.nivel : ''], ['Calidad', l.calidad], ['Autor', l.autor], ['Idioma', l.idioma],
      ['Propietario', l.prop], ['Leído por', lista(l.agotado)], ['Puntos de Construcción', pts ? pts + ' PC' : ''], ['Libro mundano', l.mundano ? 'Sí' : '']]),
    l.nota ? h('p', { class: 'bk-nota', text: l.nota }) : null,
    prob.length ? h('div', { class: 'note warn' }, prob.map(p => h('p', { text: p }))) : null].filter(Boolean);
  const edit = l._id && puede('biblioteca', S.li[l._id] || l) ? h('button', { type: 'button', class: 'btn', onclick: () => { close(); openLibroEditor(l._id); } }, 'Editar') : null;
  const foto = l._id && puede('biblioteca', S.li[l._id] || l) && !l.aliada && S.li[l._id] && S.assets ? h('button', { type: 'button', class: 'btn ghost', onclick: () => cambiaImg('Foto de «' + (txt(l.n) || 'el libro') + '»', l.img, l.tipo === 'Summa' ? 'summa' : 'tractatus', guardaFoto('libros', 'li', l._id, x => { close(); abreLibro(Object.assign({}, l, { img: x.img })); })) }, 'Cambiar la foto') : null;
  const plan = canWrite() && l._id && /^(Summa|Tractatus|Realia)$/.test(l.tipo || 'Summa') ? h('button', { type: 'button', class: 'btn ghost', onclick: () => planificaLibro(l, () => close()) }, 'Añadir a mis estaciones') : null;
  const mas = botonEstudiar('li', l);
  const close = openModal(txt(l.n) || 'Libro', cuerpo, [edit, foto, plan, mas, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')].filter(Boolean));
}
function abreTexto(t) {
  const enc = t.clase === 'enc', D = descripcionDe(t), C = D.cat || {}, O = enc ? objetoTexto(t) : null;
  const cuerpo = [textoTarjeta(t, { grande: true }),
    D.txt ? h('section', { class: 'bk-desc-hz' }, [h('h3', { class: 'sh-h', text: 'Descripción' }), ...D.txt.split(/\n+/).filter(s => s.trim()).map(s => h('p', { text: s.trim() })), D.base ? h('p', { class: 'fh', text: D.base }) : null].filter(Boolean))
      : enc ? null : h('p', { class: 'fh', text: 'Este hechizo no está en el catálogo y su texto no trae descripción.' }),
    filas(enc ? [['Tipo', t.tipo], ['Objeto', O.cosa], ['Material', O.mat < 0 ? '' : MATERIALES[O.mat][0]], ['Tamaño', O.tam < 0 ? '' : TAMANOS[O.tam][0]], ['Técnica', t.tec], ['Forma', t.forma], ['Base', t.base], ['Nivel', t.nivel], ['Alcance', t.alc], ['Duración', t.dur], ['Objetivo', t.obj], ['Extra', t.extra], ['Usos al día', t.usos], ['Autor', t.autor], ['Propietario', t.prop]]
      : [['Técnica', t.tec], ['Forma', t.forma], ['Nivel', t.nivel], ['Alcance', t.alc || C.alc], ['Duración', t.dur || C.dur], ['Objetivo', t.obj || C.obj], ['Idioma', t.idioma], ['Autor', t.autor], ['Notas cifradas de', t.cifra], ['Propietario', t.prop], ['Agotado por', lista(t.agotado)], ['Ritual', t.ritual || C.rit ? 'Sí' : '']]),
    t.nota ? h('p', { class: 'bk-nota', text: t.nota }) : null].filter(Boolean);
  const id = t.doc || (t.clase === 'enc' ? t._id : null);
  const edit = id && puede('biblioteca', S.tx[id] || t) ? h('button', { type: 'button', class: 'btn', onclick: () => { close(); if (enc) import('./biblioteca.js').then(m => m.openEncEditor && m.openEncEditor(id)); else openTextEditor(id); } }, 'Editar') : null;
  const foto = id && S.tx[id] && puede('biblioteca', S.tx[id]) && S.assets ? h('button', { type: 'button', class: 'btn ghost', onclick: () => cambiaImg('Foto de «' + (txt(t.n) || 'el texto') + '»', t.img, 'texto', guardaFoto('textos', 'tx', id, x => { close(); abreTexto(Object.assign({}, t, { img: x.img })); })) }, 'Cambiar la foto') : null;
  const mas = botonEstudiar('tx', t);
  const close = openModal(txt(t.n) || 'Texto', cuerpo, [edit, foto, mas, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')].filter(Boolean));
}

/* «Textos que quiero estudiar» of a character: the spells, enchantments and books put there with the «+» of the library, as cards */
function pjEstudiar(content, pjId) {
  const pj = S.pj[pjId], L = estudiarDe(pjId), M = new Map(L.some(f => f.t === 'tx') ? txList().map(t => [t._id, t]) : []);
  const c = L.length ? calc(pj, entriesOf(pjId)) : null, sabe = new Set((pj.hechizos || []).map(s => tkey(s.n)));
  const hecho = (t, x) => (t === 'tx' ? (x.clase !== 'enc' && sabe.has(tkey(x.n)) ? 'Ya lo conoce' : '') : x.tipo === 'Tractatus' || x.tipo === 'Realia' ? (entriesOf(pjId).some(e => e.libro === x._id) ? 'Ya lo ha estudiado' : '')
    : numv(x.nivel) && traitLevel(c, x.tema).lv >= numv(x.nivel) ? 'Ya no le enseña nada' : '');
  const X = L.map(f => [f.t, f.t === 'li' ? (S.li[f.id] ? Object.assign({ _id: f.id }, S.li[f.id]) : null) : M.get(f.id) || (esEnc(S.tx[f.id]) ? Object.assign({ _id: f.id }, S.tx[f.id]) : null)]).filter(z => z[1]);
  content.appendChild(h('p', { class: 'sh-aside', text: !X.length ? 'Todavía no hay ninguno. Se añaden con el «+» de los hechizos, los encantamientos y los libros de la biblioteca.'
    : X.some(([, x]) => x.clase !== 'enc') ? 'Al elegir qué estudia en una estación, los hechizos y los libros de esta lista salen los primeros.' : 'Los encantamientos que ha apuntado en la biblioteca.' }));
  const quita = canWrite() && esMio(pjId);
  if (X.length) content.appendChild(h('div', { class: 'bk-grid' }, X.map(([t, x]) => {
    const o = { marca: hecho(t, x), onClick: () => (t === 'li' ? abreLibro(x) : abreTexto(x)) }, c = t === 'li' ? libroTarjeta(x, o) : textoTarjeta(x, o);
    return quita ? h('div', { class: 'bk-caja' }, [c, h('button', { type: 'button', class: 'bk-mas', title: 'Quitar de la lista', 'aria-label': 'Quitar «' + txt(x.n) + '» de la lista', onclick: () => cambia(pjId, t, x) }, '×')]) : c;
  })));
}

/* the kind of a book's subject: Técnica, Forma or the category of the Ability (Generales, Sobrenaturales…) */
const temaDe = x => String((x && x.tema) || '').trim();
const tipoTema = t => { const a = artOf(t); return a ? (ARTS_T.includes(a) ? 'Técnica' : 'Forma') : t ? guessCat(t) : 'Sin tema'; };
const nombreTema = t => artOf(t) || t;
/* the drop-down of the subjects of the books: the Techniques, the Forms and the Abilities, each with its picture (a native one cannot carry them).
   onChange(subject, '' for all); { el, pon(L, valor) }, L: [[subject, how many books]] */
function temaSel(onChange) {
  let L = [], valor = '', ops = [], letras = '', reloj_ = 0;
  // (the text is put apart from h(): it would add the symbol of the Art by itself)
  const tx = (cls, t) => { const s = h('span', { class: cls }); s.textContent = t; return s; };
  const foto = t => h('span', { class: 'ts-ic', 'aria-hidden': 'true' }, artOf(t) ? h('i', { class: 'er-a art-' + ABBR[artOf(t)].toLowerCase() }) : iconoHab(t, guessCat(t)));
  const color = t => (artOf(t) ? '--a:' + artVar(artOf(t)) : null);
  const TODAS = 'Todas las Artes y Habilidades';
  const btn = h('button', { type: 'button', class: 'tema-b', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', onclick: () => (menu.hidden ? abre() : cierra(true)) });
  const menu = h('div', { class: 'tema-m', role: 'listbox', 'aria-label': 'Arte o Habilidad', popover: 'manual', hidden: true });
  const el = h('div', { class: 'tema-sel' }, [btn, menu]);
  const cara = () => { btn.replaceChildren(...(valor ? [foto(valor)] : []), tx('tema-n', valor || TODAS)); btn.setAttribute('style', color(valor) || ''); btn.classList.toggle('arte', !!artOf(valor)); btn.setAttribute('aria-label', 'Arte o Habilidad: ' + (valor || 'todas')); };
  const op = (t, n) => { const b = h('button', { type: 'button', role: 'option', tabindex: '-1', class: 'tema-o' + (artOf(t) ? ' arte' : ''), style: color(t), 'aria-selected': String(t === valor), onclick: () => { cierra(true); onChange(t); } }, [t ? foto(t) : null, tx('tema-n', t || TODAS), n ? tx('tema-c', String(n)) : null]); b._t = t || TODAS; ops.push(b); return b; };
  const sitio = () => { const r = btn.getBoundingClientRect(), ab = innerHeight - r.bottom - 12, ar = r.top - 12, sube = ab < 260 && ar > ab; menu.style.width = Math.max(r.width, 230) + 'px'; menu.style.left = Math.max(8, Math.min(r.left, innerWidth - Math.max(r.width, 230) - 8)) + 'px'; menu.style.maxHeight = Math.min(520, sube ? ar : ab) + 'px'; menu.style.top = sube ? 'auto' : r.bottom + 4 + 'px'; menu.style.bottom = sube ? innerHeight - r.top + 4 + 'px' : 'auto'; };
  const fuera = e => { if (!el.isConnected || !el.contains(e.target)) cierra(false); };
  const mueve = e => { if (!el.isConnected || !menu.contains(e.target)) cierra(false); };
  function abre() {
    ops = [];
    const grupo = (n, X) => (X.length ? h('div', { role: 'group', 'aria-label': n }, [h('p', { class: 'tema-g', 'aria-hidden': 'true', text: n }), ...X.map(([t, c]) => op(t, c))]) : null);
    menu.replaceChildren(...[op('', 0), grupo('Técnicas', ARTS_T.flatMap(a => L.filter(x => x[0] === a))), grupo('Formas', ARTS_F.flatMap(a => L.filter(x => x[0] === a))), grupo('Habilidades', L.filter(x => !artOf(x[0])))].filter(Boolean));
    menu.hidden = false; if (menu.showPopover) menu.showPopover(); sitio(); btn.setAttribute('aria-expanded', 'true');
    (ops.find(b => b.getAttribute('aria-selected') === 'true') || ops[0]).focus();
    document.addEventListener('mousedown', fuera, true); document.addEventListener('scroll', mueve, true); window.addEventListener('resize', mueve);
  }
  function cierra(foco) {
    if (menu.hidden) return;
    if (menu.hidePopover && menu.isConnected) menu.hidePopover();
    menu.hidden = true; btn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('mousedown', fuera, true); document.removeEventListener('scroll', mueve, true); window.removeEventListener('resize', mueve);
    if (foco) btn.focus();
  }
  el.addEventListener('keydown', e => {
    if (menu.hidden) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); abre(); } return; }
    const i = ops.indexOf(document.activeElement), va = { ArrowDown: Math.min(ops.length - 1, i + 1), ArrowUp: Math.max(0, i - 1), Home: 0, End: ops.length - 1 }[e.key];
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cierra(true); }   // (only the drop-down, not the window)
    else if (e.key === 'Tab') cierra(true);
    else if (va != null) { e.preventDefault(); ops[va].focus(); }
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey) {
      clearTimeout(reloj_); letras += e.key; reloj_ = setTimeout(() => { letras = ''; }, 700);
      const s = letras.toLocaleLowerCase('es'), b = ops.slice(1).find(x => x._t.toLocaleLowerCase('es').startsWith(s)); if (b) b.focus();
    }
  });
  return { el: el, pon: (l, v) => { L = l; valor = v; el.hidden = L.length < 2; cara(); } };
}
/* ---------- a list of cards, with its search box; o.filtros: also a filter by Art (buttons with
   its symbol and its colour, only those of some book), by Art or Ability (temaSel) and by its kind (books) */
const FILTROS = {};   // (o.clave: what was searched and filtered in that list, kept while the page is open: it is drawn again after each change)
function cuadricula(items, dibuja, o) {
  o = o || {};
  const box = h('div', { class: 'bk-lista' });
  const grid = h('div', { class: 'bk-grid' + (o.tres ? ' tres' : '') });
  const cuenta = h('p', { class: 'fh', 'aria-live': 'polite' });
  const buscar = h('input', { type: 'search', class: 'bk-buscar', placeholder: o.buscarTxt || 'Buscar por título, autor, Arte…', 'aria-label': 'Buscar en las tarjetas' });
  const temas = [...new Set(items.map(temaDe).filter(Boolean).map(nombreTema))].sort((a, b) => a.localeCompare(b, 'es'));
  const tipos = [...new Set(items.map(x => tipoTema(temaDe(x))))].sort((a, b) => a.localeCompare(b, 'es'));
  const selTipo = h('select', { 'aria-label': 'Tipo de Arte o Habilidad' });
  const selTema = temaSel(t => { tema = t; opciones(); pinta(); }), artes = h('div', { class: 'bk-artes' });
  let tema = '';   // the Art or the Ability chosen
  // books from an allied covenant's library too: which library
  const bibs = [...new Set(items.map(x => x.aliada).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  const selBib = h('select', { 'aria-label': 'Biblioteca' }, [h('option', { value: '', text: 'Todas las bibliotecas' }), h('option', { value: '-', text: 'La de nuestra alianza' }), ...bibs.map(n => h('option', { value: n, text: 'La de ' + n }))]);
  const deBib = x => { const v = selBib.value; return !v || (v === '-' ? !x.aliada : x.aliada === v); };
  const opciones = () => {
    const ti = selTipo.value, L = temas.filter(t => !ti || tipoTema(t) === ti);
    if (!L.includes(tema)) tema = '';
    selTema.pon(L.map(t => [t, items.filter(x => nombreTema(temaDe(x)) === t && deBib(x)).length]).filter(x => x[1] || x[0] === tema), tema);
    // (one choice for both rows: a book is about one Art; pressing the one that is on goes back to all of them)
    const foco = artes.contains(document.activeElement) ? document.activeElement.textContent : '';
    const fila = (n, A) => { const X = A.filter(a => L.includes(a)); return X.length ? h('div', { class: 'art-fila', role: 'group', 'aria-label': 'Filtrar por ' + n }, [h('span', { class: 'fl', text: n }), ...X.map(a => botonArte(a, a === tema, () => { tema = tema === a ? '' : a; opciones(); pinta(); }))]) : null; };
    artes.replaceChildren(...[fila('Técnica', ARTS_T), fila('Forma', ARTS_F)].filter(Boolean));
    artes.hidden = !artes.children.length;
    if (foco) { const b = [...artes.querySelectorAll('button')].find(x => x.textContent === foco); if (b) b.focus(); }
  };
  selTipo.append(h('option', { value: '', text: 'Todos los tipos' }), ...tipos.map(t => h('option', { value: t, text: t })));
  const pinta = () => {
    if (o.clave) FILTROS[o.clave] = { q: buscar.value, ti: selTipo.value, te: tema, bi: selBib.value };
    const q = buscar.value.trim().toLowerCase(), ti = selTipo.value, te = tema, bi = selBib.value;
    const ok = items.filter(x => (!q || JSON.stringify(x).toLowerCase().includes(q)) && (!ti || tipoTema(temaDe(x)) === ti) && (!te || nombreTema(temaDe(x)) === te) && deBib(x));
    grid.replaceChildren(...ok.map(dibuja));
    const filtra = q || ti || te || bi;
    cuenta.textContent = filtra ? ok.length + ' de ' + items.length : '';
    cuenta.hidden = !filtra;
    if (!ok.length) grid.appendChild(h('p', { class: 'note', text: 'Ninguno coincide con la búsqueda.' }));
  };
  buscar.addEventListener('input', pinta);
  selTipo.addEventListener('change', () => { opciones(); pinta(); });
  selBib.addEventListener('change', () => { opciones(); pinta(); });
  const f0 = o.clave && FILTROS[o.clave];
  if (f0) { buscar.value = f0.q; selTipo.value = tipos.includes(f0.ti) ? f0.ti : ''; selBib.value = f0.bi === '-' || bibs.includes(f0.bi) ? f0.bi : ''; tema = f0.te; }
  opciones();
  pinta();
  const conFiltros = o.filtros && items.length > 1;
  box.append(h('div', { class: 'bk-filtros' }, [...(items.length > 6 || o.buscar ? [buscar] : []), ...(conFiltros && bibs.length ? [selBib] : []), ...(conFiltros ? [selTipo, selTema.el] : [])]), ...(conFiltros ? [artes] : []), cuenta, grid);
  return box;
}

/* ---------- the selector: instead of a drop-down, the card of what is chosen and a window with all of them as cards.
   items: the books or texts ({ _id | doc … }); valor: the id chosen; onChange(id); o: { texto: true for lab texts, id: item → id, marca: item → what its card says, vacio, titulo, rotulo } */
function selector(items, valor, onChange, o) {
  o = o || {};
  const idDe = o.id || (x => x._id);
  // o.pj: the character that will study it; what he wants to study goes first, and says so
  const suyo = x => !!o.pj && quiere(o.pj, o.texto ? 'tx' : 'li', x._id);
  if (o.pj) items = items.filter(suyo).concat(items.filter(x => !suyo(x)));
  const dibuja = (x, op) => { const m = (o.marca && o.marca(x)) || (suyo(x) ? 'Quiero estudiarlo' : ''); return (o.texto ? textoTarjeta : libroTarjeta)(x, m ? Object.assign({ marca: m }, op) : op); };
  const root = h('div', { class: 'bk-sel' });
  const slot = h('div', { class: 'bk-sel-slot' });
  const btn = h('button', { type: 'button', class: 'btn ghost', 'aria-haspopup': 'dialog' });
  const quitar = h('button', { type: 'button', class: 'lnk' }, 'Quitar');
  const draw = () => {
    const it = items.find(x => idDe(x) === valor);
    slot.replaceChildren(...(it ? [dibuja(it, { compacta: true, onClick: abrir })] : [h('p', { class: 'fh', text: items.length ? (o.vacio || 'Ninguno elegido.') : (o.sin || 'No hay ninguno.') })]));
    btn.textContent = it ? 'Cambiar' : (o.rotulo || 'Elegir');
    btn.disabled = !items.length;
    quitar.hidden = !it || o.obligatorio;
  };
  function abrir() {
    const lista = cuadricula(items, x => dibuja(x, { onClick: () => { valor = idDe(x); close(); draw(); onChange(valor); } }), { buscar: true, filtros: !o.texto, tres: !o.texto });
    const close = openModal(o.titulo || 'Elegir', [lista], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
    // the books, wide: about three cards a row
    if (!o.texto) { const card = [...document.querySelectorAll('.modal-card')].pop(); if (card) card.classList.add('ancho'); }
  }
  btn.addEventListener('click', abrir);
  quitar.addEventListener('click', () => { valor = ''; draw(); onChange(''); });
  root.append(slot, h('div', { class: 'actions bk-sel-b' }, [btn, quitar]));
  draw();
  return root;
}
const selectorLibros = (items, valor, onChange, o) => selector(items, valor, onChange, o);
const selectorTextos = (items, valor, onChange, o) => selector(items, valor, onChange, Object.assign({ texto: true }, o));

export { abreLibro, abreTexto, avanceNiveles, cuadricula, cuentaPx, filas, tarjeta, hueco, libroTarjeta, ponLibro, ponTexto, pjEstudiar, selectorLibros, selectorTextos, textoTarjeta, topeSumma };
