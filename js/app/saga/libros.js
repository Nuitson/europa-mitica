/* Los libros de la alianza: summae y tractatus del juego (libros/{id}), con su título, su tema, su nivel y su calidad. Son los que
   reparte la ficha de la alianza en sus Puntos de Construcción (saga/pcedit.js) y los que luego estudian los personajes.
   Summa de un Arte: nivel + calidad; de una Habilidad: 3 × nivel + calidad; tractatus: su calidad («Alianzas», sección 3).
   {n, tipo, tema, nivel, calidad, autor, idioma, nota}; con las reglas extendidas de la Calidad («Alianzas», págs. 118–120), ext y sus partes:
   com, virt, bajo, esc/enc/ilu (artesanos expertos), res (1 comprados, 2 de relatos) y escl ('curso' desde el año esclA, o 'hecho') */
import { campoImagen, dibujoArte, guardaImagen } from './imagenlibro.js';
import { ARTS, ARTS_F, ARTS_T, artOf, h } from '../base.js';
import { ABIL_STD, S, SEASONS, tkey } from './state.js';
import { confirmButton, datalist, dbWrite, field, inp, localDel, localPut, openModal, pjsSorted, seasonPicker, sel, stamp, toast } from './core.js';
import { puede, SIN_PERMISO, auraOculta, calc, canWrite, curSeason, entriesOf, habLevel, numv, pjCar, sagaAura, sgn } from './rules.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { estres } from './combate.js';
import { ALTERNATIVAS_TXT, CALIDAD_INTRO, COMPONENTES, EDICIONES_TXT, OBRAS_TXT, INVESTIGACION_TXT, OPUS_INTRO, OPUS_TXT, PRECIOS_TXT, REALIA_TXT, RESONANCIAS, TABLETAS, RESUMEN_BASICAS, RESUMEN_EXTENDIDAS } from './bibliotecalibro.js';
import { anotaTirada } from './registrotiradas.js';

// a collection of realia and a lot of pictorial works («Alianzas», págs. 123 y 137–138) live in the library too
const LIBRO_TIPOS = [['Summa', 'Summa'], ['Tractatus', 'Tractatus'], ['Tableta', 'Tableta de lanzamiento'], ['Realia', 'Colección de realia'], ['Pictóricas', 'Obras pictóricas']];
const TIPOS_OK = LIBRO_TIPOS.map(x => x[0]);
/* a collection of realia: one piece is Quality 1, two 2, four 3, eight 4… («Alianzas», pág. 138) */
const realiaCal = piezas => (numv(piezas) >= 1 ? Math.floor(Math.log2(Math.floor(numv(piezas)))) + 1 : 0);
const IDIOMAS = ['Latín', 'Griego', 'Árabe', 'Hebreo'];
const TEMAS = () => ARTS.concat([].concat(...Object.values(ABIL_STD)));
const esArte = tema => !!artOf(tema);
/* the Build Points a book costs */
function libroPts(l) {
  // a commentary's +1 to the Quality does not change its cost («Alianzas», pág. 122)
  const n = Math.max(0, numv(l.nivel)), c = Math.max(0, numv(l.calidad) - (l.opus === 'comentario' && l.tipo === 'Tractatus' ? 1 : 0));
  if (l.tipo === 'Tractatus') return c;
  // realia: the Arts Advancement Table of the Quality (1, 3, 6, 10, 15, 21); pictorial works: 10 for each Ability
  if (l.tipo === 'Realia') { const q = realiaCal(l.piezas); return q * (q + 1) / 2; }
  if (l.tipo === 'Pictóricas') return 10 * Math.max(0, Math.round(numv(l.nhab)));
  // a casting tablet: 2 for each 5 levels of the spell («Alianzas», pág. 122)
  if (l.tipo === 'Tableta') return 2 * Math.ceil(n / 5);
  return esArte(l.tema) ? n + c : 3 * n + c;
}
const libroLabel = l => l.tipo === 'Tableta' ? 'Tableta de lanzamiento de ' + (l.n || '?') + ' (' + String(l.tec || '').slice(0, 2) + String(l.forma || '').slice(0, 2) + ' ' + (l.nivel || '?') + ')' : l.tipo === 'Realia' ? 'Colección de realia de ' + (l.tema || '?') + ' (' + (numv(l.piezas) || 0) + ' piezas), calidad ' + (l.calidad || '?')
  : l.tipo === 'Pictóricas' ? 'Obras pictóricas de ' + (l.tema || '?') : (l.tipo === 'Tractatus' ? 'Tractatus' : 'Summa') + ' de ' + (l.tema || '?') + (l.tipo === 'Tractatus' ? '' : ', nivel ' + (l.nivel || '?')) + ', calidad ' + (l.calidad || '?') + (l.excepcional ? ' (Volumen Excepcional)' : '');
const libros = () => Object.keys(S.li || {}).map(id => Object.assign({ _id: id }, S.li[id]))
  .sort((a, b) => String(a.tema || '').localeCompare(String(b.tema || ''), 'es') || String(a.n || '').localeCompare(String(b.n || ''), 'es'));

/* «Nuevas reglas sobre la Calidad de los libros» («Alianzas», págs. 118–120), when the book has ext: Communication of the author + 3
   + 1 for each expert craftsman (scribe, binder, illuminator: Profession 6+) + resonances (res: 1 bought materials, 2 from stories;
   +1 when enlightened; 3 at most) + Virtues + the bonus for a lower level (at most Communication + Virtues + craftsmen + 3); the
   effective maximum is 35 − Level for a summa of an Art and 17 for a tractatus of an Art. {cal, partes: [[text, value]], tope} */
function calidadExt(d) {
  // some editions lose craftsmen or resonances: a juvenile copy is not illuminated nor bound, an unbound book has no binder, and
  // the cheap ones (del montón, juveniles, unbound) carry no resonant materials
  // florilegia and glossed books are resonant already: no resonant materials nor enlightening for them
  const sinArt = { juvenil: ['enc', 'ilu'], sinenc: ['enc'] }[d.ed] || [], sinRes = ['monton', 'juvenil', 'sinenc'].includes(d.ed) || d.opus === 'florilegium' || !!d.glosa;
  // a Masterpiece («Alianzas», pág. 139) has no bonus for craftsmen and triple the one for resonant materials and enlightening
  const com = numv(d.com), virt = numv(d.virt), art = d.obra ? 0 : ['esc', 'enc', 'ilu'].filter(k => d[k] && !sinArt.includes(k)).length;
  const res = sinRes ? 0 : Math.min(3, Math.min(2, Math.max(0, Math.round(numv(d.res)))) + (d.escl === 'hecho' ? 1 : 0)) * (d.obra ? 3 : 1);
  const bajoMax = Math.max(0, com + virt + art + 3), bajo = d.tipo === 'Tractatus' ? 0 : Math.min(Math.max(0, numv(d.bajo)), bajoMax);
  const partes = [['Comunicación', com], ['base', 3], ['artesanos expertos', art], ['resonancias', res], ['Virtudes', virt], ['nivel más bajo', bajo]].filter(p => p[1] || p[0] === 'base');
  const tope = esArte(d.tema) ? (d.tipo === 'Tractatus' ? 17 : 35 - numv(d.nivel)) : null;
  return { cal: partes.reduce((s, p) => s + p[1], 0), partes: partes, tope: tope, bajoMax: bajoMax, sinRes: sinRes };
}
/* the editions of «Funciones Secundarias» («Alianzas», págs. 119–121): [key, label, modifier to the Quality, key of its text] */
const EDICIONES = [['', 'Normal', 0], ['lujo', 'Edición de lujo (menos lo que se reduzca)', 0, 'lujo'], ['enjoyado', 'Libro enjoyado', 0, 'lujo'], ['epitome', 'Epítome (encantado como objeto)', 0, 'epitome'],
  ['monton', 'Del montón (sin materiales resonantes)', 0, 'monton'], ['ejemplar', 'Ejemplar (−3)', -3, 'ejemplar'], ['blanda', 'Tapa blanda (−1)', -1, 'blanda'], ['holografo', 'Hológrafo', 0, 'holografo'],
  ['gigante', 'Códice gigante', 0, 'gigante'], ['congregacional', 'Congregacional', 0, 'gigante'], ['juvenil', 'Copia juvenil (−3)', -3, 'juvenil'], ['palimpsesto', 'Palimpsesto (−3)', -3, 'palimpsesto'],
  ['sinenc', 'Sin encuadernar (sin resonancias)', 0, 'sinenc']];
/* the other kinds of opus («Alianzas», págs. 122–123), by type: [key, label, key of its text] */
const OPUS = { Summa: [['', 'Summa'], ['inspeximus', 'Inspeximus (anotada por su autor)', 'inspeximus'], ['cartilla', 'Cartilla (para estudiantes con pocos conocimientos)', 'cartilla']],
  Tractatus: [['', 'Tractatus'], ['comentario', 'Comentario (+1)', 'comentario'], ['correspondencia', 'Correspondencias encuadernadas', 'correspondencia'], ['florilegium', 'Florilegium (+1 o +2)', 'florilegium']] };
const opusDe = d => (OPUS[d.tipo] || []).find(x => x[0] && x[0] === d.opus) || null;
/* what the opus adds to the Quality: [[text, value]] */
function opusMods(d) {
  const o = opusDe(d), out = [];
  if (o && o[0] === 'comentario') out.push(['comentario', 1]);
  if (o && o[0] === 'florilegium') out.push(['florilegium', Math.round(numv(d.flor)) === 2 ? 2 : 1]);
  if (d.glosa) out.push(['glosado', 1]);
  return out;
}
/* the Quality of a book: the text's (cal0, or the one of the extended rules) with the edition's modifier, and the extended rules'
   effective maximum. {cal, base, mods: [[text, value]], q (the extended rules' parts, or null)} */
function calidadDe(d) {
  if (d.tipo === 'Tableta') return { cal: 0, base: 0, mods: [], q: null };
  if (d.tipo === 'Realia') { const c = realiaCal(d.piezas); return { cal: c, base: c, mods: [], q: null }; }
  if (d.tipo === 'Pictóricas') return { cal: 0, base: 0, mods: [], q: null };
  // bound correspondence is a tractatus of the two correspondents' Communication
  const corr = (opusDe(d) || [])[0] === 'correspondencia';
  const q = d.ext && !corr ? calidadExt(d) : null;
  const base = corr ? Math.round(numv(d.com1) + numv(d.com2)) : q ? q.cal : Math.round(numv(d.cal0 != null && d.cal0 !== '' ? d.cal0 : d.calidad));
  const mods = opusMods(d), e = EDICIONES.find(x => x[0] === (d.ed || ''));
  if (e && e[2]) mods.push([e[1].replace(/ \(.*\)$/, ''), e[2]]);
  if (d.ed === 'lujo' && numv(d.lujo) > 0) mods.push(['edición de lujo', -Math.round(numv(d.lujo))]);
  let cal = base + mods.reduce((s, m) => s + m[1], 0);
  if (q && q.tope != null && cal > q.tope) cal = q.tope;
  return { cal: Math.max(0, cal), base: base, mods: mods, q: q };
}
/* enlightening a book («Alianzas», pág. 118): 12 / the aura's strength years in a magical aura; {anios, fin} (null with no aura) */
function esclarecer(d) {
  const a = Math.round(sagaAura());
  if (!(a > 0)) return null;
  const anios = Math.ceil(12 / a), ini = Math.round(numv(d.esclA));
  return { aura: a, anios: anios, fin: ini ? ini + anios : null };
}
/* the problems of a book against the book's limits (summa of an Art: level up to 20, quality up to 11 + 1 for each level under 20 and never more than 22;
   of an Ability: level up to 8, quality up to 11 + 3 for each level under 8; tractatus: quality up to 11) */
function libroProblemas(l) {
  const out = [], n = numv(l.nivel), c = numv(l.calidad) - opusMods(l).reduce((s, m) => s + m[1], 0);
  if (l.tipo === 'Tableta') { if (!ARTS_T.includes(l.tec) || !ARTS_F.includes(l.forma)) out.push('Faltan la Técnica y la Forma del hechizo.'); if (!(n > 0)) out.push('Falta el nivel del hechizo.'); return out; }
  if (!String(l.tema || '').trim()) out.push('Falta el tema: un Arte o una Habilidad.');
  if (l.tipo === 'Realia') { if (!(numv(l.piezas) >= 1)) out.push('Faltan las piezas de la colección.'); return out; }
  if (l.tipo === 'Pictóricas') { if (!(numv(l.nhab) >= 1)) out.push('Falta cuántas Habilidades cubren.'); return out; }
  if (!(c > 0)) out.push('Falta la calidad.');
  // the extended rules have their own limits instead of the usual ones
  if (l.ext) {
    if (l.tipo !== 'Tractatus' && !(n > 0)) out.push('Falta el nivel de la summa.');
    else if (l.tipo !== 'Tractatus' && n > (esArte(l.tema) ? 20 : 8)) out.push('Una summa de ' + (esArte(l.tema) ? 'un Arte llega a nivel 20' : 'una Habilidad llega a nivel 8') + ' como mucho.');
    return out;
  }
  // the covenant's Exceptional Volume («Alianzas», p. 30): the best summa ever written of an Art, with its own limits
  if (l.excepcional) {
    if (l.tipo === 'Tractatus' || !esArte(l.tema)) out.push('El Volumen Excepcional es una summa de un Arte.');
    else if (n + c !== 35 || c > 25 || n > 20) out.push('Volumen Excepcional: el Nivel + Calidad del libro es igual a 35, con una Calidad máxima de 25 y un Nivel máximo de 20.');
    return out;
  }
  if (l.tipo === 'Tractatus') { if (c > 11) out.push('La calidad de un tractatus llega a 11 como mucho.'); return out; }
  if (!(n > 0)) out.push('Falta el nivel de la summa.');
  if (esArte(l.tema)) {
    if (n > 20) out.push('Una summa de un Arte llega a nivel 20 como mucho.');
    else if (c > Math.min(22, 11 + (20 - n))) out.push('A nivel ' + n + ', la calidad de una summa de un Arte llega a ' + Math.min(22, 11 + (20 - n)) + ' como mucho.');
  } else {
    if (n > 8) out.push('Una summa de una Habilidad llega a nivel 8 como mucho.');
    else if (c > Math.min(22, 11 + 3 * (8 - n))) out.push('A nivel ' + n + ', la calidad de una summa de una Habilidad llega a ' + Math.min(22, 11 + 3 * (8 - n)) + ' como mucho.');
  }
  return out;
}

/* the fields of a book, to put in a window or inside another form; d is edited in place and onChange runs after each change */
function libroCampos(d, onChange) {
  const ch = () => { if (onChange) onChange(); };
  const nivel = inp(d.nivel, v => { d.nivel = v; ch(); }, { type: 'number', min: '1', inputmode: 'numeric', 'aria-label': 'Nivel' });
  const nivelF = field('Nivel', nivel);
  const exc = h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d.excepcional ? true : null, onchange: ev => { if (ev.target.checked) d.excepcional = true; else delete d.excepcional; ch(); } }),
    h('span', { text: 'Volumen Excepcional: la mejor summa nunca escrita de un Arte (Ventaja de la alianza; Nivel + Calidad 35, Calidad 25 y Nivel 20 como mucho)' })]);
  // the extended rules: the quality is worked out from its parts and the field shows it
  if (d.cal0 == null || d.cal0 === '') d.cal0 = d.calidad;
  const calidad = inp(d.cal0, v => { d.cal0 = v; recalc(); ch(); }, { type: 'number', min: '1', inputmode: 'numeric', 'aria-label': 'Calidad' });
  const extBox = h('div', { class: 'lib-ext' }), extTxt = h('p', { class: 'fh', 'aria-live': 'polite' }), calTxt = h('p', { class: 'fh', 'aria-live': 'polite' });
  const recalc = () => {
    const r = calidadDe(d), q = r.q;
    d.calidad = r.cal;
    if (d.tipo === 'Realia') { d.cal0 = r.cal; calidad.value = r.cal ? String(r.cal) : ''; calidad.disabled = true; calTxt.textContent = ''; return; }
    calTxt.textContent = r.mods.length || (q && q.tope != null && r.base + r.mods.reduce((s, m) => s + m[1], 0) > q.tope) ? 'Calidad efectiva ' + r.cal + ' = ' + r.base + r.mods.map(m => (m[1] < 0 ? ' − ' : ' + ') + Math.abs(m[1]) + ' (' + m[0] + ')').join('') + (q && q.tope != null ? ', como mucho ' + q.tope : '') + '.' : '';
    if (!q) { calidad.disabled = d.tipo === 'Realia'; return; }
    d.cal0 = q.cal; calidad.value = String(q.cal); calidad.disabled = true;
    extTxt.textContent = 'Calidad ' + q.cal + ' = ' + q.partes.map(p => p[0] + ' ' + p[1]).join(' + ') + (q.tope != null ? ' (como mucho ' + q.tope + (d.tipo === 'Tractatus' ? ', la de un tractatus de un Arte' : ' = 35 − Nivel, la de una summa de un Arte') + ')' : '') + '.'
      + (d.tipo === 'Tractatus' ? '' : ' El bono por un nivel más bajo llega a ' + q.bajoMax + ' como mucho.') + (q.sinRes ? ' Esta edición no lleva materiales resonantes.' : '');
  };
  // the edition, with the book's text
  const edTxt = h('div'), lujoF = field('Calidad que se reduce', inp(d.lujo == null ? '' : d.lujo, v => { d.lujo = v; recalc(); ch(); }, { type: 'number', min: '0', inputmode: 'numeric', 'aria-label': 'Calidad que se reduce' }), 'Hasta (Profesión: Escriba + Encuadernador + Iluminador) / 2');
  const drawEd = () => {
    const e = EDICIONES.find(x => x[0] === (d.ed || ''));
    lujoF.hidden = d.ed !== 'lujo';
    edTxt.replaceChildren(...(e && e[3] ? [h('details', {}, [h('summary', { text: e[1].replace(/ \(.*\)$/, '') + ' («Alianzas», págs. 119–121)' })].concat(EDICIONES_TXT[e[3]].map(t => h('p', { class: 'fh', text: t }))))] : []));
  };
  // the kind of opus, with its fields and the book's text
  const opusSel = h('div'), opusBox = h('div');
  const numO = (k, lab, nota) => field(lab, inp(d[k] == null ? '' : d[k], v => { d[k] = v; drawInsp(); recalc(); ch(); }, { type: 'number', inputmode: 'numeric', step: '1', 'aria-label': lab }), nota);
  const inspTxt = h('p', { class: 'note' });
  const drawInsp = () => {
    if (d.opus !== 'inspeximus') { inspTxt.textContent = ''; return; }
    const a = numv(d.artA), b = numv(d.artB), sube = Math.floor(Math.max(0, b - a) / 3);
    inspTxt.replaceChildren(document.createTextNode(a && b ? 'El Nivel sube un tercio de ' + (b - a) + ': +' + sube + (sube ? ' (de ' + (numv(d.nivel) || 0) + ' a ' + ((numv(d.nivel) || 0) + sube) + '). ' : '. ') : 'Pon el Arte del autor al escribirla y ahora. '),
      a && b && sube ? h('button', { type: 'button', class: 'lnk', onclick: () => { d.nivel = (numv(d.nivel) || 0) + sube; nivel.value = String(d.nivel); d.artA = d.artB; drawOpus(); recalc(); ch(); } }, 'Subir el nivel') : '');
  };
  const drawOpus = () => {
    const L = OPUS[d.tipo] || [];
    if (!L.some(x => x[0] === (d.opus || ''))) delete d.opus;
    opusSel.replaceChildren(L.length ? field('Tipo de opus', sel(L.map(x => [x[0], x[1]]), d.opus || '', v => { if (v) d.opus = v; else delete d.opus; drawOpus(); recalc(); ch(); })) : '');
    const o = opusDe(d), k = o && o[0];
    calidad.closest('.fld').hidden = k === 'correspondencia' || d.tipo === 'Pictóricas' || d.tipo === 'Tableta';
    opusBox.replaceChildren(...[
      k === 'correspondencia' ? h('div', { class: 'fld-row tri' }, [numO('com1', 'Comunicación de un corresponsal'), numO('com2', 'Comunicación del otro')]) : null,
      k === 'florilegium' ? field('Bono del florilegium', sel([['1', '+1: el editor tiene 6 en la Habilidad o 20 en el Arte, y el doble de tractatus a mano'], ['2', '+2: es una autoridad (10 o 35) y tiene cinco veces más tractatus']], String(Math.round(numv(d.flor)) === 2 ? 2 : 1), v => { d.flor = v; recalc(); ch(); })) : null,
      k === 'inspeximus' ? h('div', { class: 'fld-row tri' }, [numO('artA', 'Arte del autor al escribirla'), numO('artB', 'Arte del autor ahora')]) : null,
      k === 'inspeximus' ? inspTxt : null,
      o && o[2] ? h('details', {}, [h('summary', { text: o[1].replace(/ \(.*\)$/, '') + ' («Alianzas», págs. 122–123)' })].concat(OPUS_TXT[o[2]].map(t => h('p', { class: 'fh', text: t })))) : null,
      h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d.glosa ? true : null, onchange: ev => { if (ev.target.checked) d.glosa = true; else delete d.glosa; recalc(); ch(); } }),
        h('span', { text: 'Glosado (+1): lo glosó un lector con al menos la mitad del nivel del libro y más Comunicación que el autor' })]),
      h('details', {}, [h('summary', { text: 'Tipos de opus: glosados, folios, panfletos («Alianzas», págs. 121–123)' })].concat(OPUS_INTRO.concat(OPUS_TXT.glosado, OPUS_TXT.folios, OPUS_TXT.panfletos).map(t => h('p', { class: 'fh', text: t }))))
    ].filter(Boolean));
    drawInsp();
  };
  const edRow = h('div', { class: 'fld-row tri' }, [field('Edición', sel(EDICIONES.map(x => [x[0], x[1]]), d.ed || '', v => { if (v) d.ed = v; else delete d.ed; drawEd(); recalc(); ch(); })), lujoF]);
  const num = (k, lab, nota) => field(lab, inp(d[k] == null ? '' : d[k], v => { d[k] = v; recalc(); ch(); }, { type: 'number', inputmode: 'numeric', step: '1', 'aria-label': lab }), nota);
  const chk = (k, lab) => h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d[k] ? true : null, onchange: ev => { if (ev.target.checked) d[k] = true; else delete d[k]; recalc(); ch(); } }), h('span', { text: lab })]);
  const esclBox = h('p', { class: 'note' });
  const drawEscl = () => {
    const e = esclarecer(d), [ca] = curSeason();
    esclBox.textContent = auraOculta(true) ? 'Cuánto se tarda en esclarecerlo depende del aura de la alianza, que sabe el máster' + (d.escl === 'curso' && e && e.fin && e.fin <= ca ? '; ya se puede marcar «Esclarecido»' : '') + '. Hace falta un magus con 15 o más en el Arte del libro, o con el hechizo pertinente Dominado. Si se saca del aura se convierte en polvo y arena.'
      : !e ? 'Para esclarecerlo hace falta un aura Mágica: la alianza no tiene aura.' : 'Con el aura de la alianza (' + e.aura + '), tarda ' + e.anios + (e.anios === 1 ? ' año' : ' años') + ' (12 / ' + e.aura + ')'
      + (d.escl === 'curso' && e.fin ? ': termina en ' + e.fin + (e.fin <= ca ? '; ya se puede marcar «Esclarecido».' : '.') : '.') + ' Hace falta un magus con 15 o más en el Arte del libro, o con el hechizo pertinente Dominado. Si se saca del aura se convierte en polvo y arena.';
  };
  const drawExt = () => {
    extBox.hidden = !d.ext;
    if (!d.ext) { extBox.replaceChildren(); return; }
    extBox.replaceChildren(
      h('div', { class: 'fld-row tri' }, [num('com', 'Comunicación del autor'), num('virt', 'Bonos por Virtudes', 'Buen Profesor, Escritor Ameno…'),
        d.tipo === 'Tractatus' ? null : num('bajo', 'Bono por un nivel más bajo', 'Lo que el autor baja el nivel por debajo de la mitad de su Arte')]),
      h('div', { class: 'fld-row tri' }, [chk('esc', 'Escriba experto (+1)'), chk('enc', 'Encuadernador experto (+1)'), chk('ilu', 'Iluminador experto (+1)')]),
      h('p', { class: 'fh', text: 'Un artesano es experto si tiene 6 o más en su Profesión.' }),
      h('div', { class: 'fld-row tri' }, [field('Materiales resonantes', sel([['0', 'Ninguno'], ['1', 'Comprados (+1)'], ['2', 'Conseguidos en relatos (+2)']], String(Math.round(numv(d.res)) || 0), v => { d.res = v; recalc(); ch(); })),
        field('Esclarecimiento', sel([['', 'No'], ['curso', 'En un aura, esclareciéndose'], ['hecho', 'Esclarecido (+1)']], d.escl || '', v => { d.escl = v; drawEscl(); esclA.hidden = v !== 'curso'; recalc(); ch(); })),
        esclA]),
      esclBox, extTxt,
      h('details', {}, [h('summary', { text: 'Resumen de las reglas sobre la Calidad («Alianzas», pág. 120)' }), h('p', {}, h('b', { text: 'Reglas Básicas' }))]
        .concat(RESUMEN_BASICAS.map(t => h('p', { class: 'fh', text: t })), [h('p', {}, h('b', { text: 'Reglas Extendidas' }))], RESUMEN_EXTENDIDAS.map(t => h('p', { class: 'fh', text: t })))),
      h('details', {}, [h('summary', { text: 'Resonancias y esclarecimiento («Alianzas», págs. 118–119)' })].concat(CALIDAD_INTRO.map(t => h('p', { class: 'fh', text: t })), RESONANCIAS.map(t => h('p', { class: 'fh', text: t })),
        [h('p', {}, h('b', { text: 'Componentes de libros potencialmente resonantes' })), h('ul', {}, COMPONENTES.map(t => h('li', { text: t })))])));
    esclA.hidden = d.escl !== 'curso';
    drawEscl(); recalc();
  };
  const esclA = field('Año en que se dejó en el aura', inp(d.esclA == null ? '' : d.esclA, v => { d.esclA = v; drawEscl(); ch(); }, { type: 'number', inputmode: 'numeric', 'aria-label': 'Año en que se dejó en el aura' }));
  const libroSolo = h('div');
  const temaF = field('Tema', inp(d.tema, v => { d.tema = v; recalc(); ch(); }, { list: datalist('dl-lib-tema', TEMAS()), autocomplete: 'off', placeholder: 'Vim, Latín, Teoría Mágica…' }));
  // an alternative to parchment: very resonant, and as if written by an expert scribe («Alianzas», pág. 138 del PDF)
  const altDef = () => { if (!d.esc) d.esc = true; if (!numv(d.res)) d.res = 2; };
  const altF = field('Soporte, si no es pergamino', inp(d.alt || '', v => { const nuevo = !String(d.alt || '').trim() && String(v).trim(); d.alt = v; if (nuevo && d.ext) { altDef(); drawExt(); } ch(); },
    { placeholder: 'Un espejo que muestra caracteres escritos, tablillas de cera…', 'aria-label': 'Soporte' }), 'Se estudia como un libro; con las reglas extendidas propone escriba experto y materiales resonantes (+2)');
  const altTxt = h('details', {}, [h('summary', { text: 'Alternativas a los libros («Alianzas», pág. 138)' })].concat(ALTERNATIVAS_TXT.map(t => h('p', { class: 'fh', text: t }))));
  const ext = h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d.ext ? true : null, onchange: ev => { if (ev.target.checked) { d.ext = true; if (String(d.alt || '').trim()) altDef(); } else delete d.ext; drawExt(); recalc(); ch(); } }),
    h('span', { text: 'Calcular la calidad con las reglas extendidas («Alianzas», págs. 118–120): autor, artesanos, resonancias y esclarecimiento' })]);
  // realia and pictorial works: their own fields, and none of a book's
  const realiaTxt = h('p', { class: 'note', 'aria-live': 'polite' });
  const otroBox = h('div');
  const drawOtro = () => {
    if (d.tipo === 'Realia') {
      const q = realiaCal(d.piezas);
      realiaTxt.textContent = q ? 'Calidad ' + q + ' (' + Math.floor(numv(d.piezas)) + ' piezas). Se estudia como un tractatus, tantas veces como su Calidad. Cuesta ' + (q * (q + 1) / 2) + ' Puntos de Construcción.' : 'Una pieza da Calidad 1; dos, 2; cuatro, 3; ocho, 4… (32 piezas para Calidad 6).';
      if (otroBox.dataset.t !== 'Realia') otroBox.replaceChildren(field('Piezas de la colección', inp(d.piezas == null ? '' : d.piezas, v => { d.piezas = v; drawOtro(); recalc(); ch(); }, { type: 'number', min: '1', inputmode: 'numeric', 'aria-label': 'Piezas de la colección' }), 'Únicas y con gran valor educativo: tan únicas que serían el receptáculo ideal para su encantamiento'),
        realiaTxt, h('details', {}, [h('summary', { text: 'Realia («Alianzas», págs. 137–138)' })].concat(REALIA_TXT.map(t => h('p', { class: 'fh', text: t })))));
    } else if (d.tipo === 'Pictóricas') {
      if (otroBox.dataset.t !== 'Pictóricas') otroBox.replaceChildren(field('Habilidades que cubren', inp(d.nhab == null ? '' : d.nhab, v => { d.nhab = v; ch(); }, { type: 'number', min: '1', inputmode: 'numeric', 'aria-label': 'Habilidades que cubren' }), 'Cuestan 10 Puntos de Construcción por Habilidad; suben en 1 nivel la utilidad de la colección para la investigación'),
        h('details', {}, [h('summary', { text: 'Obras pictóricas («Alianzas», pág. 123)' })].concat(OPUS_TXT.pictoricas.map(t => h('p', { class: 'fh', text: t })))));
    } else if (d.tipo === 'Tableta') {
      if (otroBox.dataset.t !== 'Tableta') otroBox.replaceChildren(h('div', { class: 'fld-row tri' }, [field('Técnica', sel([['', '—']].concat(ARTS_T), d.tec || '', v => { d.tec = v; ch(); }, { 'aria-label': 'Técnica' })),
        field('Forma', sel([['', '—']].concat(ARTS_F), d.forma || '', v => { d.forma = v; ch(); }, { 'aria-label': 'Forma' }))]),
        h('p', { class: 'fh', text: 'El título es el hechizo y el nivel, el del hechizo (con el Alcance, la Duración, el Objetivo, la vis y la Penetración que eligió su autor). Solo se escriben de hechizos Dominados; cuestan 2 Puntos de Construcción por cada 5 niveles. Se lanzan desde «Magia Hermética» en la ficha del magus.' }),
        h('details', {}, [h('summary', { text: 'Tabletas de Lanzamiento («Alianzas», págs. 121–122)' })].concat(TABLETAS.map(t => h('p', { class: 'fh', text: t })))));
    } else otroBox.replaceChildren();
    otroBox.dataset.t = d.tipo;
  };
  const obra = h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d.obra ? true : null, onchange: ev => { if (ev.target.checked) d.obra = true; else delete d.obra; recalc(); ch(); } }),
    h('span', { text: 'Obra Maestra: sin bonos por artesanos y con el triple por resonancias y esclarecimiento; cuesta al menos 100 libras' })]);
  const obraTxt = h('details', {}, [h('summary', { text: 'Obras Maestras («Alianzas», pág. 139)' })].concat(OBRAS_TXT.map(t => h('p', { class: 'fh', text: t }))));
  const showNivel = () => {
    const libro = d.tipo === 'Summa' || d.tipo === 'Tractatus';
    nivelF.hidden = d.tipo !== 'Summa' && d.tipo !== 'Tableta'; exc.hidden = d.tipo !== 'Summa';
    libroSolo.hidden = !libro; calidad.disabled = d.tipo === 'Realia' || !!d.ext; calidad.closest('.fld').hidden = d.tipo === 'Pictóricas' || d.tipo === 'Tableta' || (d.opus === 'correspondencia' && libro);
    temaF.hidden = d.tipo === 'Tableta';
    drawOtro();
  };
  const body = [
    field('Título', inp(d.n, v => { d.n = v; ch(); }, { placeholder: 'Summa sobre Vim, De Rerum Corporis…', maxlength: '120' })),
    h('div', { class: 'fld-row tri' }, [field('Tipo', sel(LIBRO_TIPOS, d.tipo, v => { d.tipo = v; showNivel(); drawOpus(); drawExt(); recalc(); ch(); })),
      temaF, nivelF]),
    h('div', { class: 'fld-row tri' }, [field('Calidad', calidad),
      field('Autor', inp(d.autor, v => { d.autor = v; ch(); }, { placeholder: 'Quién lo escribió' })),
      field('Idioma', inp(d.idioma, v => { d.idioma = v; ch(); }, { list: datalist('dl-lib-idioma', IDIOMAS), autocomplete: 'off' }))]),
    otroBox, libroSolo,
    field('Nota', inp(d.nota, v => { d.nota = v; ch(); }, { placeholder: 'De dónde viene, en qué estado está…' }))];
  nivel.addEventListener('input', () => recalc());
  body.push(exc);
  libroSolo.append(opusSel, opusBox, calTxt, edRow, edTxt, altF, altTxt, obra, obraTxt, ext, extBox);
  showNivel(); drawOpus(); drawEd(); drawExt(); recalc();
  return body;
}
const libroVacio = () => ({ n: '', tipo: 'Summa', tema: '', nivel: '', calidad: '', autor: '', idioma: 'Latín', nota: '' });
/* the clean document of a book, or { error } */
function libroDoc(d) {
  const r0 = libroDoc0(d);
  if (r0.error) return r0;
  // the library's own fields («Biblioteca»): a mundane book, its owner, who has used it up, the sheet it came from
  if (d.mundano && (r0.tipo === 'Summa' || r0.tipo === 'Tractatus')) r0.mundano = true;
  ['prop', 'agotado'].forEach(k => { const v = String(d[k] == null ? '' : Array.isArray(d[k]) ? d[k].join(', ') : d[k]).trim(); if (v) r0[k] = v; });
  if (d.hoja) r0.hoja = String(d.hoja);
  if (d.copiaDe) r0.copiaDe = String(d.copiaDe);   // (the book it is a copy of: copialibro.js)
  if (d.img && d.img.id) r0.img = { id: d.img.id };   // the picture of its card (imagenlibro.js)
  return r0;
}
function libroDoc0(d) {
  const tipo = TIPOS_OK.includes(d.tipo) ? d.tipo : 'Summa', tema = String(d.tema || '').trim();
  const n = String(d.n || '').trim() || (LIBRO_TIPOS.find(x => x[0] === tipo) || ['', 'Libro'])[1] + ' de ' + tema;
  const out = { n: n, tipo: tipo, tema: artOf(tema) || tema, calidad: Math.round(numv(d.cal0 != null && d.cal0 !== '' ? d.cal0 : d.calidad)), autor: String(d.autor || '').trim(),
    idioma: String(d.idioma || '').trim() || 'Latín', nota: String(d.nota || '').trim() };
  if (out.tipo === 'Summa') out.nivel = Math.round(numv(d.nivel));
  if (out.tipo === 'Summa' && d.excepcional) out.excepcional = true;
  // the extended rules keep their parts, and the quality is the one they give
  if (d.ext) {
    out.ext = true;
    ['com', 'virt', 'bajo', 'res', 'esclA'].forEach(k => { const v = Math.round(numv(d[k])); if (v) out[k] = v; });
    if (out.tipo === 'Tractatus') delete out.bajo;
    ['esc', 'enc', 'ilu'].forEach(k => { if (d[k]) out[k] = true; });
    if (d.escl === 'curso' || d.escl === 'hecho') out.escl = d.escl;
    if (out.escl !== 'curso') delete out.esclA;
    const q = calidadExt(Object.assign({}, out));
    if (out.bajo > q.bajoMax) out.bajo = q.bajoMax;
  }
  // realia and pictorial works: only their own fields
  if (tipo === 'Realia' || tipo === 'Pictóricas' || tipo === 'Tableta') {
    const o2 = { n: out.n, tipo: tipo, tema: tipo === 'Tableta' ? '' : out.tema, autor: out.autor, idioma: out.idioma, nota: out.nota };
    if (tipo === 'Tableta') { o2.tec = d.tec || ''; o2.forma = d.forma || ''; o2.nivel = Math.round(numv(d.nivel)); }
    else if (tipo === 'Realia') { o2.piezas = Math.max(0, Math.floor(numv(d.piezas))); o2.calidad = realiaCal(o2.piezas); }
    else o2.nhab = Math.max(0, Math.round(numv(d.nhab)));
    const p = libroProblemas(o2);
    return p.length ? { error: p[0] } : o2;
  }
  if (d.obra) out.obra = true;
  if (String(d.alt || '').trim()) out.alt = String(d.alt).trim();
  if (EDICIONES.some(x => x[0] && x[0] === d.ed)) out.ed = d.ed;
  const o = opusDe(Object.assign({}, d, { tipo: out.tipo }));
  if (o) out.opus = o[0];
  if (out.opus === 'correspondencia') { out.com1 = Math.round(numv(d.com1)); out.com2 = Math.round(numv(d.com2)); }
  if (out.opus === 'florilegium') out.flor = Math.round(numv(d.flor)) === 2 ? 2 : 1;
  if (out.opus === 'inspeximus') ['artA', 'artB'].forEach(k => { const v = Math.round(numv(d[k])); if (v) out[k] = v; });
  if (d.glosa) out.glosa = true;
  if (out.ed === 'lujo' && Math.round(numv(d.lujo)) > 0) out.lujo = Math.round(numv(d.lujo));
  // calidad is the effective Quality (the one studied and paid for); cal0 the text's, when they differ
  const r = calidadDe(Object.assign({}, out, { cal0: out.calidad }));
  if (r.cal !== r.base || out.ext) out.cal0 = r.base;
  out.calidad = r.cal;
  const p = libroProblemas(out);
  return p.length ? { error: p[0] } : out;
}
/* saves a new book and returns its id (or null) */
async function crearLibro(d) {
  const out = libroDoc(d);
  if (out.error) { toast(out.error); return null; }
  const ref = S.db.collection('libros').doc();
  const ok = await dbWrite(() => ref.set(stamp(out, true)), 'Libro guardado en la biblioteca');
  if (!ok) return null;
  localPut('li', ref.id, out);
  return ref.id;
}

/* the window of a book: id for one of the library, or a new one (pre: what it starts with; onSaved: after making it; como: where it
   was, when it is drawn again) */
function openLibroEditor(id, pre, onSaved, como) {
  const ex = id ? S.li[id] : null;
  if (canWrite() && !puede('biblioteca', ex)) { toast(SIN_PERMISO); return; }
  const d = Object.assign(libroVacio(), ex || pre || {});
  const info = h('p', { class: 'fh lib-pts', 'aria-live': 'polite' });
  const upd = () => { const p = libroProblemas(d); info.textContent = libroPts(d) + ' Puntos de Construcción' + (p.length ? ' · ' + p[0] : ''); info.classList.toggle('bad', !!p.length); };
  const body = libroCampos(d, upd).concat([
    h('div', { class: 'fld-row' }, [field('Propietario', inp(d.prop || '', v => { d.prop = v; }, { placeholder: 'Alianza de Arazas, un mago…' })),
      field('Agotado por', inp(Array.isArray(d.agotado) ? d.agotado.join(', ') : d.agotado || '', v => { d.agotado = v; }, { placeholder: 'Nombres separados por comas' }), 'Quien ya lo ha leído y no saca más de él (un tractatus solo se aprovecha una vez).')]),
    campoImagen(d, () => dibujoArte(d.tema, d.tec, d.forma)),
    h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d.mundano ? true : null, onchange: ev => { d.mundano = ev.target.checked; } }), h('span', { text: 'Libro mundano: de una Habilidad que no es mágica (sale en la pestaña «Libros mundanos»)' })]),
    info]);
  upd();
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  // one that exists saves each change as it is made (autoguardado.js); a new one is made with «Guardar»
  let auto = null;
  const actions = ex ? [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')] : [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')];
  if (ex) actions.push(confirmButton('Borrar', 'Pulsa otra vez para borrar', async () => {
    if (auto) await auto.apaga();   // (nothing pending may bring it back: a save under way ends first)
    if (await dbWrite(() => S.db.doc('libros/' + id).delete(), 'Libro borrado')) { localDel('li', id); close(); }
    else { close(); openLibroEditor(id); }
  }));
  const close = openModal(ex ? 'Libro' : 'Nuevo libro', body, actions, () => (auto ? auto.alCerrar() : ''));
  if (ex) {
    const caja = [...document.querySelectorAll('.modal')].pop();
    const foto = () => JSON.stringify(Object.assign({}, d, { _imgFile: d._imgFile ? [d._imgFile.name, d._imgFile.size, d._imgFile.lastModified] : null }));
    const valida = () => { const out = libroDoc(d); return out.error ? [info, out.error] : null; };
    const guardar = async () => {
      if (!(await guardaImagen(d))) return false;
      if (!auto.vivo()) return false;   // (deleted or closed while the image went up)
      const snap = foto(), out = libroDoc(d);
      if (out.error) return false;
      if (ex.creado) out.creado = ex.creado;
      if (S.li[id] && S.li[id].encargo) out.encargo = S.li[id].encargo;   // (a project of the covenant: anadir.js)
      if (!(await dbWrite(() => S.db.doc('libros/' + id).set(stamp(out, false)), null))) return false;
      localPut('li', id, out);
      return snap;
    };
    const recargar = k => { close(); if (S.li[id]) openLibroEditor(id, null, onSaved, k); };
    auto = autoGuardado({ caja: caja, foto: foto, guardar: guardar, valida: valida, rutas: ['libros/' + id], recargar: recargar, cierra: () => close() });
    if (como) restaura(caja, como);
    return;
  }
  save.addEventListener('click', async () => {
    save.disabled = true;
    if (!(await guardaImagen(d))) { save.disabled = false; return; }
    const out = libroDoc(d);
    if (out.error) { toast(out.error); save.disabled = false; return; }
    const ref = S.db.collection('libros').doc();
    save.disabled = true;
    const ok = await dbWrite(() => ref.set(stamp(out, true)), 'Libro guardado');
    save.disabled = false;
    if (ok) { localPut('li', ref.id, out); close(); if (onSaved) onSaved(ref.id); }
  });
}

/* =================================================================== the price of a book («Alianzas», págs. 127–128) */
const PRECIO_CATS = [['digno', 'Digno'], ['vano', 'Vano (comprado a su autor)'], ['estropeado', 'Estropeado o desechado'], ['excelente', 'Excelente'], ['mundano', 'Mundano']];
/* the guide's price: { peones | libras, txt, espera } */
function precioLibro(d) {
  const summa = d.tipo === 'Summa', n = Math.max(0, Math.round(numv(d.nivel)));
  if (d.cat === 'mundano') return { libras: d.barato ? 0.5 : 1, txt: d.barato ? 'Media libra: una edición barata, en papel o sin encuadernar.' : 'Una libra en una librería de una gran ciudad.', espera: d.raro ? 'El librero tarda una estación en conseguir un libro menos frecuente.' : '' };
  if (d.cat === 'estropeado') return summa ? { peones: 1, txt: 'Más o menos un peón por summa estropeada.' } : { peones: 1, txt: 'Es raro encontrarlos: después de una inundación o un desastre parecido, entre tres y nueve tractatus estropeados por un peón, según el daño.' };
  if (d.cat === 'vano') return summa ? { peones: Math.max(1, Math.ceil(n / 2)), txt: 'La mitad de su nivel en peones (' + n + ' / 2), o menos si el autor es propenso a la adulación. Comprado a otro que no sea su autor, cuesta como uno digno.' } : { peones: 1, txt: 'Alrededor de un peón. Comprado a otro que no sea su autor, cuesta como uno digno.' };
  if (d.cat === 'excelente') return { peones: null, txt: 'La mayoría no se pueden comprar: se reciben como regalo por un servicio excepcional, casi siempre bajo el Juramento de la Vaca y el Ternero. Si alguien lo vende, el precio es el que se acuerde.' };
  if (summa) return d.ya ? { peones: Math.ceil(n * 1.2), txt: 'Su nivel en peones (' + n + ') con un recargo de hasta el 20 % por tenerlo ya.' } : { peones: n, txt: 'Su nivel en peones (' + n + '), esperando una estación a que lo copien.', espera: 'Hay que esperar una estación a que lo copien.' };
  return d.ya ? { peones: 3, txt: 'Tres peones, para los impacientes.' } : { peones: 2, txt: 'Alrededor de dos peones (es muy común cambiarlo por otro tractatus digno equivalente).', espera: 'Hay que esperar una estación a que lo copien.' };
}
function openPrecioLibro() {
  const [anio, est] = curSeason();
  const d = Object.assign(libroVacio(), { cat: 'digno', tipo: 'Summa', nivel: 10, ya: false, barato: false, raro: false, vaca: true, arte: ARTS[0], peones: '', libras: '', anio: anio, est: est, con: '' });
  const res = h('p', { class: 'note', 'aria-live': 'polite' }), pagoBox = h('div');
  let ultimo = null;
  const pinta = () => {
    const p = precioLibro(d), mundano = d.cat === 'mundano';
    nivelF.hidden = d.tipo !== 'Summa'; yaF.hidden = d.cat !== 'digno'; mundF.hidden = !mundano; vacaF.hidden = mundano;
    res.textContent = (p.peones != null ? 'Precio orientativo: ' + p.peones + (p.peones === 1 ? ' peón' : ' peones') + ' de vis. ' : p.libras != null ? 'Precio: ' + p.libras + (p.libras === 1 ? ' libra' : ' libras') + ' de plata. ' : '') + p.txt + (p.espera ? ' ' + p.espera : '');
    const k = d.cat + '|' + d.tipo + '|' + d.nivel + '|' + d.ya + '|' + d.barato;
    if (k !== ultimo) { ultimo = k; d.peones = p.peones != null ? p.peones : ''; d.libras = p.libras != null ? p.libras : ''; drawPago(); }
  };
  const drawPago = () => {
    const mundano = d.cat === 'mundano';
    pagoBox.replaceChildren(h('div', { class: 'fld-row tri' }, mundano
      ? [field('Libras que se pagan', inp(d.libras, v => { d.libras = v; }, { type: 'number', min: '0', step: 'any', inputmode: 'decimal' }))]
      : [field('Peones que se pagan', inp(d.peones, v => { d.peones = v; }, { type: 'number', min: '0', step: '1', inputmode: 'numeric' }), 'El regateo manda: el precio del libro es orientativo'),
        field('Vis de', sel(ARTS.map(a => [a, a]), d.arte, v => { d.arte = v; }))]));
  };
  const nivelF = field('Nivel', inp(d.nivel, v => { d.nivel = v; pinta(); }, { type: 'number', min: '1', inputmode: 'numeric', 'aria-label': 'Nivel' }));
  const yaF = h('label', { class: 'chk' }, [h('input', { type: 'checkbox', onchange: ev => { d.ya = ev.target.checked; pinta(); } }), h('span', { text: 'Lo quiere ya, sin esperar a que lo copien (recargo)' })]);
  const mundF = h('div', {}, [h('label', { class: 'chk' }, [h('input', { type: 'checkbox', onchange: ev => { d.barato = ev.target.checked; pinta(); } }), h('span', { text: 'Edición barata, en papel o sin encuadernar' })]),
    h('label', { class: 'chk' }, [h('input', { type: 'checkbox', onchange: ev => { d.raro = ev.target.checked; pinta(); } }), h('span', { text: 'Es un texto poco frecuente (el librero tarda una estación)' })])]);
  const vacaF = h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: true, onchange: ev => { d.vaca = ev.target.checked; } }), h('span', { text: 'Se compra bajo el Juramento de la Vaca y el Ternero (no se puede copiar ni regalar sin permiso del vendedor)' })]);
  const body = [h('p', { class: 'fh', text: 'Lo que cuesta un libro según la guía de «Alianzas». «Comprarlo» lo añade a la biblioteca y apunta el pago en la vis (o en la tesorería, si es un libro mundano).' }),
    h('div', { class: 'fld-row tri' }, [field('Categoría', sel(PRECIO_CATS, d.cat, v => { d.cat = v; pinta(); }, { 'aria-label': 'Categoría' })), field('Tipo', sel([['Summa', 'Summa'], ['Tractatus', 'Tractatus']], d.tipo, v => { d.tipo = v; pinta(); }, { 'aria-label': 'Tipo' })), nivelF]),
    yaF, mundF, res,
    h('details', {}, [h('summary', { text: 'Los precios de los libros («Alianzas», págs. 127–128)' })].concat(PRECIOS_TXT.map(t => t.length < 60 ? h('p', {}, h('b', { text: t })) : h('p', { class: 'fh', text: t })))),
    h('h3', { text: 'Comprarlo' }),
    h('div', { class: 'fld-row' }, [field('Título', inp(d.n, v => { d.n = v; }, { placeholder: 'El título del libro' }), null, 'w2'),
      field('Tema', inp(d.tema, v => { d.tema = v; }, { list: datalist('dl-lib-tema', TEMAS()), autocomplete: 'off', placeholder: 'Vim, Latín, Teoría Mágica…' })),
      field('Calidad', inp(d.calidad, v => { d.calidad = v; }, { type: 'number', min: '1', inputmode: 'numeric' }))]),
    h('div', { class: 'fld-row' }, [field('Autor', inp(d.autor, v => { d.autor = v; })), field('A quién se compra', inp(d.con, v => { d.con = v; }, { placeholder: 'Un Mercere, la alianza vecina, Coeris…' }), null, 'w2')]),
    pagoBox, seasonPicker(d), vacaF];
  pinta();
  const buy = h('button', { type: 'button', class: 'btn' }, 'Comprarlo');
  const sinCompra = () => !puede('biblioteca') || !puede(d.cat === 'mundano' ? 'tesoreria' : 'vis');
  const close = openModal('Precio de un libro', body, [buy, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  buy.addEventListener('click', async () => {
    if (sinCompra()) { toast(SIN_PERMISO); return; }
    const mundano = d.cat === 'mundano', p = precioLibro(d), con = String(d.con || '').trim();
    const pe = Math.round(numv(d.peones)), lb = Math.round(numv(d.libras) * 100) / 100;
    if (mundano ? !(lb > 0) : !(pe > 0)) { toast(mundano ? 'Indica las libras que se pagan.' : 'Indica los peones que se pagan.'); return; }
    const notaC = 'Comprado' + (con ? ' a ' + con : '') + ' en ' + SEASONS[d.est - 1].toLowerCase() + ' de ' + d.anio + ' por ' + (mundano ? lb + (lb === 1 ? ' libra' : ' libras') : pe + (pe === 1 ? ' peón' : ' peones') + ' de vis de ' + d.arte) + '.' + (p.espera && !d.ya ? ' ' + p.espera : '') + (!mundano && d.vaca ? ' Bajo el Juramento de la Vaca y el Ternero.' : '');
    const out = libroDoc({ n: d.n, tipo: d.tipo, tema: d.tema, nivel: d.tipo === 'Summa' ? d.nivel : '', calidad: d.calidad, autor: d.autor, idioma: d.idioma, nota: notaC });
    if (out.error) { toast(out.error); return; }
    const txt = 'Compra del libro «' + out.n + '»' + (con ? ' a ' + con : '');
    const rl = S.db.collection('libros').doc(), rp = S.db.collection(mundano ? 'tesoreria' : 'vis').doc();
    const pago = mundano ? stamp({ anio: Number(d.anio), est: Number(d.est), concepto: txt, libras: -lb }, true)
      : stamp({ anio: Number(d.anio), est: Number(d.est), tipo: 'Compra de un libro', nota: txt, v: { [d.arte]: -pe } }, true);
    if (mundano && S.estado && S.estado.contabilidad === 'compleja') pago.cat = 'Libros';
    const lib = stamp(out, true);
    buy.disabled = true;
    const ok = await dbWrite(() => { const b = S.db.batch(); b.set('libros/' + rl.id, lib); b.set((mundano ? 'tesoreria/' : 'vis/') + rp.id, pago); return b.commit(); }, txt + ': en la biblioteca y apuntado en ' + (mundano ? 'la tesorería' : 'la vis'));
    buy.disabled = false;
    if (ok) { localPut('li', rl.id, lib); localPut(mundano ? 'tes' : 'vis', rp.id, pago); close(); }
  });
}

/* =================================================================== research in the library («Alianzas», págs. 134 y 138) */
const BONOS_COLECCION = [[0, 'Sin libros sobre el tema (+0)'], [1, 'Unos cuantos libros sobre el tema (+1)'], [2, 'Como la de una alianza media de Verano (+2)'], [3, 'Como la de una alianza poderosa de Otoño (+3)'], [4, 'Especializada en el tema (+4)'], [5, 'Incomparable sobre el tema (+5)']];
const INV_BONOS_TXT = ['+5 para colecciones incomparables sobre un tema.', '+4 para colecciones especializadas sobre un tema, pero sin llegar a ser únicas.', '+3 para colecciones como las de una alianza poderosa de Otoño que no tiene ningún interés en particular sobre el tema a tratar.', '+2 para colecciones como las de una alianza media de Verano que no tiene ningún interés en particular sobre el tema a tratar.', '+1 para una biblioteca que solo tiene unos cuantos libros sobre el tema.'];
const REALIA_INV_TXT = 'Los realia se pueden utilizar en ciertos tipos de investigación, aunque, por lo general, la magia de Intellego hace que no sea necesario. Los realia pueden proporcionar pistas cuando un magus carece del objeto físico requerido para los hechizos de Intellego. Un magus que quiere conocer el tipo de mariposa que sirvió a la reina feérica que le robó a su aprendiz, así como dónde vive y qué es lo que come, puede buscar parecidos en una colección de realia, por ejemplo, y preguntar al custodio de la colección. Una colección adecuada de realia puede añadir hasta un +1 a las tiradas de investigación.';
/* the books (and realia) of the library on a subject */
const librosDelTema = tema => { const k = tkey(tema || ''); return k ? libros().filter(x => tkey(x.tema || '') === k) : []; };
function openInvestigacion() {
  const pjs = pjsSorted();
  const d = { pj: (pjs[0] || {})._id || '', hab: '', tema: '', col: 0, realia: false, obj: 0, otros: 0, fd: 9, dado: 'simple', _auto: true };
  const info = h('p', { class: 'note', 'aria-live': 'polite' }), out = h('div', { 'aria-live': 'polite' });
  const colS = sel(BONOS_COLECCION.map(x => [x[0], x[1]]), d.col, v => { d.col = numv(v); d._auto = false; pinta(); }, { 'aria-label': 'Fondos de la biblioteca' });
  const realiaC = h('input', { type: 'checkbox', onchange: ev => { d.realia = ev.target.checked; pinta(); } });
  const datos = () => {
    const pj = S.pj[d.pj], c = pj ? calc(pj, entriesOf(d.pj)) : null;
    const intl = pj ? numv(pjCar(pj).Inteligencia) : 0, hab = c && d.hab ? (ARTS.includes(d.hab) ? 0 : habLevel(c, d.hab)) : 0;
    return { pj, intl, hab, total: intl + hab + d.col + (d.realia ? 1 : 0) + d.obj + d.otros };
  };
  const pinta = () => {
    const L = librosDelTema(d.tema), nl = L.filter(x => x.tipo !== 'Realia').length, nr = L.filter(x => x.tipo === 'Realia').length;
    if (d._auto && d.tema) { d.col = nl ? 1 : 0; colS.value = String(d.col); d.realia = nr > 0; realiaC.checked = d.realia; }
    const x = datos();
    info.textContent = (d.tema ? 'La biblioteca tiene ' + nl + (nl === 1 ? ' libro' : ' libros') + (nr ? ' y ' + nr + (nr === 1 ? ' colección' : ' colecciones') + ' de realia' : '') + ' sobre ' + d.tema + '. ' : '')
      + 'Inteligencia ' + sgn(x.intl) + ' + ' + (d.hab || 'Habilidad') + ' ' + x.hab + ' + fondos ' + sgn(d.col) + (d.realia ? ' + realia +1' : '') + (d.obj ? ' + objeto mágico ' + sgn(d.obj) : '') + (d.otros ? ' + otros ' + sgn(d.otros) : '') + ' = ' + x.total + ' + dado ' + (d.dado === 'estres' ? 'de estrés' : 'simple') + ', contra ' + d.fd + '.';
  };
  const habs = [].concat(...Object.values(ABIL_STD));
  const body = [h('p', { class: 'fh', text: 'Buscar un hecho en la biblioteca: Inteligencia + Habilidad + el bono por los fondos de la biblioteca. Los fondos se proponen por los libros que tiene sobre el tema; el narrador decide.' }),
    h('div', { class: 'fld-row tri' }, [field('Personaje', sel(pjs.map(p => [p._id, p.nombre]), d.pj, v => { d.pj = v; pinta(); }, { 'aria-label': 'Personaje' })),
      field('Habilidad', inp(d.hab, v => { d.hab = v; pinta(); }, { list: datalist('dl-inv-hab', habs), autocomplete: 'off', placeholder: 'Medicina, Saber Popular…', 'aria-label': 'Habilidad' })),
      field('Tema', inp(d.tema, v => { d.tema = v; d._auto = true; pinta(); }, { list: datalist('dl-lib-tema', TEMAS()), autocomplete: 'off', placeholder: 'Lo que dice el campo «Tema» de los libros', 'aria-label': 'Tema' }))]),
    field('Fondos de la biblioteca sobre el tema', colS),
    h('label', { class: 'chk' }, [realiaC, h('span', { text: 'Una colección adecuada de realia (+1)' })]),
    h('div', { class: 'fld-row tri' }, [field('Objeto mágico significativo', inp(d.obj, v => { d.obj = numv(v); pinta(); }, { type: 'number', step: '1', inputmode: 'numeric' }), 'Como la lámpara de la calavera de Quirón, +3 en medicina'),
      field('Otros modificadores', inp(d.otros, v => { d.otros = numv(v); pinta(); }, { type: 'number', step: '1', inputmode: 'numeric' })),
      field('Factor de Dificultad', inp(d.fd, v => { d.fd = numv(v); pinta(); }, { type: 'number', step: '1', inputmode: 'numeric' }), 'Lo fija el narrador')]),
    field('Dado', sel([['simple', 'Dado simple'], ['estres', 'Dado de estrés']], d.dado, v => { d.dado = v; pinta(); })),
    info, out,
    h('details', {}, [h('summary', { text: 'Investigación («Alianzas», págs. 134 y 138)' }), h('p', { class: 'fh', text: INVESTIGACION_TXT[0] })].concat(INV_BONOS_TXT.map(t => h('p', { class: 'fh', text: t })), [h('p', { class: 'fh', text: INVESTIGACION_TXT[1] }), h('p', { class: 'fh', text: REALIA_INV_TXT })]))];
  pinta();
  const roll = h('button', { type: 'button', class: 'btn' }, 'Tirar');
  roll.addEventListener('click', () => {
    const x = datos();
    let txt;
    if (d.dado === 'estres') {
      const r = estres(1);
      const tot = r.pifia ? 0 : x.total + r.v;
      anotaTirada({ n: 'Investigación en la biblioteca', pjN: x.pj && x.pj.nombre, d: r, total: tot, fd: d.fd, exito: !r.pifia && tot >= d.fd });
      txt = 'Dado de estrés ' + r.txt + (r.pifia ? ': pifia. No encuentra nada (o encuentra algo equivocado, si el narrador lo quiere).' : ' + ' + x.total + ' = ' + tot + ' contra ' + d.fd + ': ' + (tot >= d.fd ? 'lo encuentra.' : 'no lo encuentra.'));
    } else {
      const v = Math.floor(Math.random() * 10) + 1, tot = x.total + v;
      anotaTirada({ n: 'Investigación en la biblioteca', pjN: x.pj && x.pj.nombre, tipo: 'simple', dados: [v], total: tot, fd: d.fd, exito: tot >= d.fd });
      txt = 'Dado simple ' + v + ' + ' + x.total + ' = ' + tot + ' contra ' + d.fd + ': ' + (tot >= d.fd ? 'lo encuentra.' : 'no lo encuentra.');
    }
    out.replaceChildren(h('p', { class: 'note', text: (x.pj ? x.pj.nombre + ': ' : '') + txt }));
  });
  const close = openModal('Investigar en la biblioteca', body, [roll, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}


export { calidadDe, calidadExt, crearLibro, openInvestigacion, openPrecioLibro, precioLibro, EDICIONES, LIBRO_TIPOS, OPUS, realiaCal, IDIOMAS, libroCampos, libroDoc, libroLabel, libroPts, libroProblemas, libros, libroVacio, openLibroEditor };
