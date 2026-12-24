/* El reparto de los Puntos de Construcción de la ficha de la alianza (saga/alianza.js): cada fila es una categoría y lo que se compra con ella.
   Los libros, los textos de laboratorio y los objetos encantados no se escriben: se elige uno que ya está en la web (biblioteca de libros,
   textos de la biblioteca, armería) o se crea uno nuevo en la propia fila, que queda guardado donde corresponde. Los puntos de esas filas se
   calculan del objeto (el libro cuesta lo que dice «Alianzas», sección 3), así que si el objeto cambia, la ficha lo sigue.
   Cada fila es [categoría, concepto, puntos, enlace, dato]: enlace = «libros:id», «textos:id» o «armeria:id»; dato = las libras de un
   «Dinero», «f6» (fuente de 6 peones al año) o «r20» (reserva de 20 peones) de un «Vis», o el nivel de los efectos de un objeto.
   Un sexto campo, fondo, dice con qué se paga cuando no es con los puntos de la alianza: los 250 Puntos de Construcción que da
   cada Recursos Secretos, Recursos Defectuosos o Recursos Ilusorios («Alianzas», sección 2, Recursos), o nada: el libro del
   Volumen Excepcional y el profesor que es un personaje de una Ventaja no cuestan puntos. */
import { ABBR, ARTS_F, ARTS_T, artOf, h } from '../base.js';
import { S } from './state.js';
import { dbWrite, falta, field, inp, localPut, sel, stamp, toast } from './core.js';
import { esMagico, numv } from './rules.js';
import { crearLibro, libroCampos, libroLabel, libroPts, libroProblemas, libros, libroVacio } from './libros.js';

const PC_CATS = ['Biblioteca', 'Textos de laboratorio', 'Vis', 'Objetos encantados', 'Especialistas', 'Construcción', 'Personal', 'Dinero', 'Otros'];
const LIGADAS = { 'Biblioteca': 'libros', 'Textos de laboratorio': 'textos', 'Objetos encantados': 'armeria' };
const COL_KEY = { libros: 'li', textos: 'tx', armeria: 'arm' };
const plural = (n, una, varias) => n + ' ' + (n === 1 ? una : varias);
/* the funds of 250 Build Points each («Alianzas», p. 23-24): its key, the Boon or Hook that gives it and what the book says of it */
const FONDOS = [
  { k: 'secretos', id: 'recursos-secretos-v1', n: 'Recursos Secretos', d: 'recursos que los personajes jugadores no pueden gastar de inmediato' },
  { k: 'defectuosos', id: 'recursos-defectuosos-t1', n: 'Recursos Defectuosos', d: 'mejoras que probablemente no van a durar' },
  { k: 'ilusorios', id: 'recursos-ilusorios-t1', n: 'Recursos Ilusorios', d: 'mejoras que en realidad no existen' },
  // free: one book for each Volumen Excepcional (p. 30); a teacher who is a character of a Boon (p. 25), one for each Boon
  { k: 'volumen', id: 'volumen-excepcional-v3', n: 'Volumen Excepcional', d: 'no tienes que pagar Puntos de Construcción por el libro', libre: true, cats: ['Biblioteca'] },
  { k: 'ventaja', n: 'Personaje de una Ventaja', d: 'tampoco tiene que ser pagado como profesor con Puntos de Construcción', libre: true, cats: ['Especialistas'] }];
const TXT_VOLUMEN = 'El Nivel + Calidad del libro es igual a 35, con una Calidad máxima de 25 y un Nivel máximo de 20.';
const FONDO_PC = 250;
const fondoDe = k => FONDOS.find(x => x.k === k) || null;

// points: a laboratory text costs 1 for each 5 levels; the effects of an item, 2 for each 5 levels; vis: 5 for each pawn a year of a source, 1 for each 5 pawns of a stock; money: 1 for each 10 pounds
const ptsTexto = nivel => Math.ceil(Math.max(0, numv(nivel)) / 5);
const ptsObjeto = nivel => 2 * Math.ceil(Math.max(0, numv(nivel)) / 5);
const textoLabel = t => (t.n || 'Sin nombre') + ' (' + (ABBR[artOf(t.tec)] || '?') + (ABBR[artOf(t.forma)] || '?') + ' ' + (t.nivel || '?') + ')';

/* a row as the sheet shows it: { cat, texto, pts, ligado, falta, href, nivel, fondo, coste } (nivel: of a text or of the effects of an
   item, to check against the power level; coste: what a free row would cost) */
function pcFila(r) {
  const x = pcFila0(r), fo = fondoDe(x.fondo);
  if (fo && fo.libre) { x.coste = x.pts; x.pts = 0; }
  return x;
}
function pcFila0(r) {
  const cat = String(r[0] || '').trim() || 'Otros', ref = String(r[3] || ''), dato = String(r[4] == null ? '' : r[4]);
  const man = { cat: cat, texto: String(r[1] || ''), pts: numv(r[2]) || 0, ligado: false, falta: false, href: '', nivel: 0, fondo: String(r[5] || '') };
  // (a row of a character of the covenant, «pj:…» or «hab:…», keeps the points written by hand)
  if (ref && COL_KEY[ref.split(':')[0]]) {
    const [col, id] = ref.split(':'), o = S[COL_KEY[col]] && S[COL_KEY[col]][id];
    man.ligado = true;
    if (!o) { man.falta = true; return man; }
    if (col === 'libros') return Object.assign(man, { texto: o.n + ' · ' + libroLabel(o), pts: libroPts(o), href: '#libros', libro: o });
    if (col === 'textos') return Object.assign(man, { texto: textoLabel(o), pts: ptsTexto(o.nivel), href: '', nivel: numv(o.nivel) });
    const niv = numv(o.nivel) || numv(dato);   // (the armoury's, as a book's; the row's own, if the item has none)
    return Object.assign(man, { texto: o.n + (niv ? ' (efectos de nivel ' + niv + ')' : ''), pts: ptsObjeto(niv), href: '#armeria', nivel: niv });
  }
  if (cat === 'Dinero' && dato !== '') return Object.assign(man, { texto: dato + ' libras de plata', pts: Math.round(numv(dato) / 10) });
  const v = /^([fr])(\d+(?:[.,]\d+)?)$/.exec(dato);
  if (cat === 'Vis' && v) { const p = numv(v[2]); return Object.assign(man, v[1] === 'f' ? { texto: 'Fuente de ' + plural(p, 'peón', 'peones') + ' al año', pts: 5 * p } : { texto: 'Reserva de ' + plural(p, 'peón', 'peones'), pts: Math.ceil(p / 5) }); }
  return man;
}
// the covenant's own points (the power level and its budget); the funds go apart
const pcTotal = pc => pc.reduce((s, r) => s + (pcFila(r).fondo ? 0 : pcFila(r).pts), 0);
// what each fund spends: {secretos: 120, …}
// (the free ones, how many rows)
const pcFondos = pc => { const o = {}; pc.forEach(r => { const x = pcFila(r), fo = fondoDe(x.fondo); if (fo) o[x.fondo] = (o[x.fondo] || 0) + (fo.libre ? 1 : x.pts); }); return o; };
// how much each fund has: 250 points for each time the sheet has its Boon or Hook, a book for each Volumen Excepcional, a
// character for each Boon (ids: the ids of the sheet's Boons and Hooks; a Boon's id ends in -v1 or -v3)
const pcCapacidad = ids => {
  const o = {};
  FONDOS.forEach(x => { const n = x.id ? ids.filter(i => i === x.id).length : ids.filter(i => /-v[13]$/.test(i)).length; if (n) o[x.k] = x.libre ? n : n * FONDO_PC; });
  return o;
};
const cuantos = (fo, n) => (fo.k === 'volumen' ? plural(n, 'libro', 'libros') : fo.libre ? plural(n, 'personaje', 'personajes') : n + ' puntos');

/* what the rows break: errores (against the book) and avisos; pod: the power level [name, max, level limit, age]; ids: the
   ids of the sheet's Boons and Hooks (for the funds) */
function pcProblemas(pc, pod, ids) {
  const errores = [], avisos = [], lim = pod && pod[2] ? pod[2] : 0;
  const cap = pcCapacidad(ids || []), gasto = pcFondos(pc);
  Object.keys(gasto).forEach(k => {
    const x = fondoDe(k);
    if (!x) return;
    if (!cap[k]) errores.push('Hay filas pagadas con ' + x.n + ' y la alianza no tiene ' + (x.k === 'ventaja' ? 'ninguna Ventaja' : 'esa ' + (/-v[13]$/.test(x.id) ? 'Ventaja' : 'Traba')) + '.');
    else if (gasto[k] > cap[k]) errores.push(x.libre ? 'Hay ' + cuantos(x, gasto[k]) + ' como ' + x.n + ' y la alianza solo tiene ' + cuantos(x, cap[k]).replace(/^1 libro$/, 'uno') + (x.k === 'ventaja' ? ' (uno por cada Ventaja)' : '') + '.' : 'Con ' + x.n + ' se reparten ' + gasto[k] + ' puntos y da ' + cap[k] + '.');
  });
  Object.keys(cap).forEach(k => { const x = fondoDe(k), g = gasto[k] || 0; if (!x.libre && g < cap[k]) avisos.push('Quedan ' + (cap[k] - g) + ' de los ' + cap[k] + ' puntos de ' + x.n + ' sin repartir: elige «Se paga con» en las filas que compra.'); });
  if (cap.volumen && !gasto.volumen) avisos.push('Falta el libro del Volumen Excepcional: crea su summa en Biblioteca y elige «Se paga con: Volumen Excepcional». ' + TXT_VOLUMEN);
  pc.forEach(r => {
    const x = pcFila(r), nom = x.texto || r[1] || 'una fila';
    if (x.falta) { avisos.push('Ya no existe lo que estaba en esta fila del reparto (' + (r[1] || String(r[3])) + '): quítala o elige otro.'); return; }
    if (x.fondo === 'volumen') {
      // the Exceptional Volume: the best summa ever written of an Art, with its own limits instead of the usual ones
      const l = x.libro, n = l ? numv(l.nivel) : 0, c = l ? numv(l.calidad) : 0;
      if (!l || l.tipo === 'Tractatus' || !artOf(l.tema)) errores.push('Volumen Excepcional: es una summa de un Arte; elige o crea una en esta fila.');
      else if (n + c !== 35 || c > 25 || n > 20) errores.push(l.n + ' (Volumen Excepcional): ' + TXT_VOLUMEN + ' Tiene nivel ' + n + ' y calidad ' + c + '.');
    } else if (x.libro) libroProblemas(x.libro).forEach(t => errores.push(x.libro.n + ': ' + t));
    if (x.libro && x.libro.excepcional && x.fondo !== 'volumen' && cap.volumen) avisos.push(x.libro.n + ' es el Volumen Excepcional: elige «Se paga con: Volumen Excepcional» y no cuesta puntos.');
    if (lim && x.nivel > lim) errores.push(nom + ': el nivel de poder permite textos y efectos de objetos hasta nivel ' + lim + '.');
  });
  return { errores: errores, avisos: avisos };
}

/* ---------- the editor */
/* opt: { cats: only the rows of these categories (and new rows of the first one), otras: also those of a category that is not in PC_CATS,
   oculta: r => true for a row that is edited somewhere else, mas: r => true for another row to show, sinFila: no «Añadir una fila» }
   (the covenant editor shows the reparto in several tabs) */
function pcEditor(f, onChange, opt) {
  const box = h('div', { class: 'pc-ed' });
  const rows = f.pc, o = opt || {};
  const ve = r => { const c = String(r[0] || '').trim() || 'Otros'; return !(o.oculta && o.oculta(r)) && (!o.cats || o.cats.includes(c) || (o.otras && !PC_CATS.includes(c)) || !!(o.mas && o.mas(r))); };
  // the points of a row that is worked out (an object, money, vis) are kept in it; the ones written by hand stay as typed
  const touch = () => { rows.forEach(r => { const x = pcFila(r); if (x.ligado && !x.falta || (/^(Dinero|Vis)$/.test(r[0]) && String(r[4] || '') !== '')) r[2] = String(x.pts); }); if (onChange) onChange(); };
  function draw() {
    box.replaceChildren();
    rows.forEach(r => { if (ve(r)) box.appendChild(fila(r)); });
    if (!o.sinFila) box.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { rows.push([o.cats ? o.cats[0] : 'Biblioteca', '', '', '', '']); touch(); draw(); } }, 'Añadir una fila')));
  }
  function fila(r) {
    while (r.length < 5) r.push('');
    const cat = String(r[0] || '').trim(), lig = LIGADAS[cat], x = pcFila(r);
    const base = o.cats || PC_CATS, cats = base.includes(cat) || !cat ? base : base.concat([cat]);
    const catSel = sel(cats, cat || 'Otros', v => { r[0] = v; r[1] = ''; r[2] = ''; r[3] = ''; r[4] = ''; touch(); draw(); }, { 'aria-label': 'Categoría' });   // the fund (r[5]) stays
    const quitar = h('button', { type: 'button', class: 'lnk', onclick: () => { rows.splice(rows.indexOf(r), 1); touch(); draw(); } }, 'Quitar');
    const pts = h('span', { class: 'pc-pts', 'aria-live': 'polite', text: x.coste != null ? 'no cuesta puntos' : x.pts ? x.pts + ' puntos' : '' });
    const row = h('div', { class: 'pc-row' }, [h('div', { class: 'pc-head' }, [catSel])]);
    const body = h('div', { class: 'pc-body' });
    row.appendChild(body);
    if (lig) {
      if (x.ligado) {
        // chosen: its name, its points and a way to change it
        body.appendChild(h('div', { class: 'pc-lig' }, [h('span', { class: x.falta ? 'bad' : '', text: x.falta ? 'Ya no existe: ' + (r[1] || '') : x.texto }),
          h('button', { type: 'button', class: 'lnk', onclick: () => { r[1] = ''; r[2] = ''; r[3] = ''; r[4] = ''; touch(); draw(); } }, 'Cambiar')]));
        if (lig === 'armeria' && !numv((S.arm[String(r[3]).split(':')[1]] || {}).nivel)) body.appendChild(field('Nivel de los efectos', inp(r[4] || (S.arm[String(r[3]).split(':')[1]] || {}).nivel || '', v => { r[4] = v; touch(); pts.textContent = pcFila(r).pts + ' puntos'; body.querySelector('.pc-lig span').textContent = pcFila(r).texto; }, { type: 'number', min: '0', inputmode: 'numeric' }), '2 puntos por cada 5 niveles de efectos.'));
      } else {
        body.appendChild(elegir(lig, r, () => { touch(); draw(); }, !!(r[1] || r[2])));
      }
    } else if (cat === 'Dinero') {
      body.appendChild(field('Libras de plata', inp(r[4], v => { r[4] = v; r[1] = ''; touch(); pts.textContent = pcFila(r).pts + ' puntos'; }, { type: 'number', min: '0', inputmode: 'numeric', placeholder: '500' }), '1 punto por cada 10 libras.'));
    } else if (cat === 'Vis') {
      const m = /^([fr])(.*)$/.exec(String(r[4] || '')) || [0, 'f', ''];
      let tipo = m[1], n = m[2];
      const set = () => { r[4] = n === '' ? '' : tipo + n; r[1] = ''; touch(); pts.textContent = pcFila(r).pts ? pcFila(r).pts + ' puntos' : ''; };
      body.appendChild(h('div', { class: 'fld-row' }, [field('Es', sel([['f', 'Una fuente (peones al año)'], ['r', 'Una reserva (peones)']], tipo, v => { tipo = v; set(); })),
        field('Peones', inp(n, v => { n = v; set(); }, { type: 'number', min: '0', inputmode: 'numeric' }), 'Fuente: 5 puntos por peón al año. Reserva: 1 por cada 5 peones.')]));
    } else {
      body.appendChild(h('div', { class: 'fld-row' }, [field('Concepto', inp(r[1], v => { r[1] = v; touch(); }, { placeholder: 'Un profesor, un laboratorio…' })),
        field('Puntos', inp(r[2], v => { r[2] = v; touch(); }, { type: 'number', min: '0', inputmode: 'numeric' }))]));
    }
    // with what it is paid: the covenant's points or one of the funds it has
    const cap = pcCapacidad((f.vt || []).map(p => p.id).filter(Boolean));
    const fondos = FONDOS.filter(x => (cap[x.k] && (!x.cats || x.cats.includes(cat))) || r[5] === x.k);
    if (fondos.length) body.appendChild(field('Se paga con', sel([['', 'Los puntos de la alianza']].concat(fondos.map(x => [x.k, x.n + ' (' + x.d + ')'])), r[5] || '', v => { while (r.length < 6) r.push(''); r[5] = v; if (!v) r.length = 5; touch(); draw(); }, { 'aria-label': 'Con qué se paga' }),
      fondos.map(x => (x.k === 'volumen' ? 'Volumen Excepcional: no tienes que pagar Puntos de Construcción por el libro. ' + TXT_VOLUMEN
        : x.k === 'ventaja' ? 'Los personajes secundarios que cumplen varias funciones que podrían ser adquiridas con múltiples Ventajas solo necesitan cogerse una vez. […] Además, tampoco tiene que ser pagado como profesor con Puntos de Construcción. Escribe en el concepto de qué Ventaja es.'
          : x.n + ': ' + FONDO_PC + ' Puntos de Construcción aparte de los de la alianza.')).join(' ')));
    row.firstChild.appendChild(pts);
    row.firstChild.appendChild(quitar);
    if (!x.ligado && x.pts && lig) pts.textContent = x.pts + ' puntos';
    return row;
  }
  // the chooser of a row that points to an object: the ones that exist, or a new one made here
  function elegir(lig, r, hecho, legado) {
    const wrap = h('div', { class: 'pc-pick' });
    const lista = lig === 'libros' ? libros().map(l => [l._id, l.n + ' · ' + libroLabel(l) + ' (' + libroPts(l) + ' pts)'])
      : lig === 'textos' ? Object.keys(S.tx).map(id => [id, textoLabel(S.tx[id]) + ' (' + ptsTexto(S.tx[id].nivel) + ' pts)'])
        : Object.keys(S.arm).filter(id => esMagico(S.arm[id])).map(id => [id, S.arm[id].n + ' (' + S.arm[id].tipo.toLowerCase() + ')']);
    const nombres = { libros: 'un libro', textos: 'un texto de laboratorio', armeria: 'un objeto encantado' };
    if (legado) wrap.appendChild(h('p', { class: 'fh', text: 'Esta fila está escrita a mano («' + (r[1] || '') + '», ' + (r[2] || 0) + ' puntos). Enlázala a ' + nombres[lig] + ' para que la ficha lo siga, o déjala así.' }));
    const pick = sel([['', '— Elegir ' + nombres[lig] + ' que ya existe —']].concat(lista, [['+', '＋ Crear ' + nombres[lig] + ' nuevo…']]), '', v => {
      if (v === '') return;
      if (v === '+') { nuevo.hidden = false; pick.value = ''; return; }
      r[1] = ''; r[3] = lig + ':' + v; r[4] = lig === 'armeria' ? String((S.arm[v] || {}).nivel || '') : ''; hecho();
    }, { 'aria-label': 'Elegir' });
    const nuevo = h('div', { class: 'pc-new', hidden: true });
    wrap.appendChild(pick);
    wrap.appendChild(nuevo);
    if (legado) wrap.appendChild(h('div', { class: 'fld-row' }, [field('Concepto', inp(r[1], v => { r[1] = v; }, { placeholder: 'Concepto' })), field('Puntos', inp(r[2], v => { r[2] = v; if (onChange) onChange(); }, { type: 'number', min: '0', inputmode: 'numeric' }))]));
    // the form of the new one, inside the row
    const guardar = h('button', { type: 'button', class: 'btn' }, 'Crear y usar');
    const cancelar = h('button', { type: 'button', class: 'btn ghost', onclick: () => { nuevo.hidden = true; } }, 'Cancelar');
    if (lig === 'libros') {
      const d = libroVacio(), info = h('p', { class: 'fh lib-pts', 'aria-live': 'polite' });
      const upd = () => { const p = libroProblemas(d); info.textContent = libroPts(d) + ' Puntos de Construcción' + (p.length ? ' · ' + p[0] : ''); info.classList.toggle('bad', !!p.length); };
      libroCampos(d, upd).concat([info]).forEach(e => nuevo.appendChild(e)); upd();
      guardar.addEventListener('click', async () => { guardar.disabled = true; const id = await crearLibro(d); guardar.disabled = false; if (id) { r[1] = ''; r[3] = 'libros:' + id; r[4] = ''; hecho(); } });
    } else if (lig === 'textos') {
      const d = { n: '', tec: '', forma: '', nivel: '' }, info = h('p', { class: 'fh lib-pts' });
      const upd = () => { info.textContent = ptsTexto(d.nivel) + ' Puntos de Construcción (1 por cada 5 niveles)'; };
      const nIn = inp(d.n, v => { d.n = v; }, { placeholder: 'Nombre del hechizo' }), tecS = sel([['', '—']].concat(ARTS_T), '', v => { d.tec = v; }), forS = sel([['', '—']].concat(ARTS_F), '', v => { d.forma = v; });
      const nivI = inp(d.nivel, v => { d.nivel = v; upd(); }, { type: 'number', min: '1', inputmode: 'numeric' });
      [field('Efecto', nIn, null, 'req'),
        h('div', { class: 'fld-row tri' }, [field('Técnica', tecS, null, 'req'), field('Forma', forS, null, 'req'),
          field('Nivel', nivI, null, 'req')]), info].forEach(e => nuevo.appendChild(e));
      upd();
      guardar.addEventListener('click', async () => {
        const n = String(d.n || '').trim(), nivel = parseInt(d.nivel, 10);
        if (!n) { falta(nIn, 'Escribe el efecto (el nombre del hechizo).'); return; }
        if (!artOf(d.tec) || !artOf(d.forma)) { falta(!artOf(d.tec) ? tecS : forS, 'Elige la Técnica y la Forma.'); return; }
        if (!(nivel > 0)) { falta(nivI, 'Indica el nivel del hechizo.'); return; }
        const out = { n: n, tec: artOf(d.tec), forma: artOf(d.forma), nivel: nivel, alc: '', dur: '', obj: '', idioma: 'Latín', autor: '', prop: 'Alianza', nota: 'Puntos de Construcción de la alianza' };
        const ref = S.db.collection('textos').doc();
        guardar.disabled = true;
        const ok = await dbWrite(() => ref.set(stamp(out, true)), 'Texto guardado en la biblioteca');
        guardar.disabled = false;
        if (ok) { localPut('tx', ref.id, out); r[1] = ''; r[3] = 'textos:' + ref.id; r[4] = ''; hecho(); }
      });
    } else {
      const d = { n: '', nivel: '', nota: '' }, info = h('p', { class: 'fh lib-pts' });
      const upd = () => { info.textContent = ptsObjeto(d.nivel) + ' Puntos de Construcción (2 por cada 5 niveles de efectos)'; };
      const oIn = inp(d.n, v => { d.n = v; }, { placeholder: 'Anillo de…, bastón de…' }), oNiv = inp(d.nivel, v => { d.nivel = v; upd(); }, { type: 'number', min: '1', inputmode: 'numeric' });
      [field('Objeto', oIn, null, 'req'), field('Nivel de los efectos', oNiv, null, 'req'),
        field('Nota', inp(d.nota, v => { d.nota = v; }, { placeholder: 'Qué hace' })), info].forEach(e => nuevo.appendChild(e));
      upd();
      guardar.addEventListener('click', async () => {
        const n = String(d.n || '').trim(), nivel = parseInt(d.nivel, 10);
        if (!n) { falta(oIn, 'Escribe qué objeto es.'); return; }
        if (!(nivel > 0)) { falta(oNiv, 'Indica el nivel de los efectos.'); return; }
        const out = { n: n, tipo: 'Objeto mágico', cant: 1, donde: 'En la armería', nota: String(d.nota || '').trim(), nivel: nivel };
        const ref = S.db.collection('armeria').doc();
        guardar.disabled = true;
        const ok = await dbWrite(() => ref.set(stamp(out, true)), 'Objeto guardado en la armería');
        guardar.disabled = false;
        if (ok) { localPut('arm', ref.id, out); r[1] = ''; r[3] = 'armeria:' + ref.id; r[4] = String(nivel); hecho(); }
      });
    }
    nuevo.appendChild(h('div', { class: 'actions' }, [guardar, cancelar]));
    return wrap;
  }
  draw();
  return box;
}

export { FONDOS, fondoDe, LIGADAS, TXT_VOLUMEN, pcCapacidad, pcEditor, pcFila, pcFondos, PC_CATS, pcProblemas, pcTotal };
