/* La biblioteca de la alianza para el trabajo de laboratorio: la hoja «Textos de laboratorio» de la biblioteca de la saga
   (en Arazas, la Biblioteca de Duxmollis, del archivo de la saga) y, encima, lo que han hecho las estaciones: quién ha
   agotado (aprendido) cada texto, las traducciones al latín (cada una, un texto nuevo: el original no cambia) y los hechizos inventados, más los textos que se
   añaden a mano en la web (textos/{id}). Todo se calcula a partir de las estaciones, así que borrar una lo deshace.
   La columna Idioma dice en qué está el texto: «Latín» (o griego, árabe…) es legible para quien sepa el idioma a 4
   (ArM5 p. 164); el nombre de un mago («Nuit ex Merenita») son sus notas cifradas, que otro tiene que descifrar o
   traducir antes (ArM5 p. 161). «Agotado por» lleva los nombres de pila de quien ya lo ha aprendido. */
import { campoImagen, dibujoTexto, guardaImagen } from './imagenlibro.js';
import { ABBR, ARTS_F, ARTS_T, artOf, DOCS, h, R } from '../base.js';
import { archivoDe, S, tkey } from './state.js';
import { puede, SIN_PERMISO, canWrite, curSeason, numv, sname, skey } from './rules.js';
import { confirmButton, datalist, dbWrite, falta, field, inp, localDel, localPut, openModal, pjsSorted, sel, stamp, toast } from './core.js';
import { hechCat } from '../info.js';
import { textosAliados } from './bibaliada.js';
import { ERRORES_TXT } from './bibliotecalibro.js';
import { autoGuardado, restaura } from './autoguardado.js';

const IDIOMAS = ['Latín', 'Griego', 'Árabe', 'Hebreo'];
const LEER = 4; // score in the language needed to read a text
// the library sheet's columns, by the field each one fills
const COL = { n: 'Efecto', autor: 'Autor/Escriba', idioma: 'Idioma', tec: 'Técnica', forma: 'Forma', nivel: 'Nivel', alc: 'Alcance', dur: 'Duración', obj: 'Objetivo',
  pag: 'Página', prop: 'Propietario', agotado: 'Agotado por', ritual: 'Ritual', req: 'Requisitos' };
const isLibTable = b => !!b && b.t === 'table' && Array.isArray(b.cols) && ['Efecto', 'Técnica', 'Forma', 'Nivel', 'Idioma', 'Agotado por'].every(c => b.cols.includes(c));
/* the saga's library sheet of lab texts: { doc, sheet, block } or null */
function libSheet() {
  if (archivoDe('bib')) return null;   // (it stayed with the covenant that was the main one)
  for (const id in DOCS) {
    const d = DOCS[id];
    if (!d.saga || d.kind !== 'biblioteca') continue;
    for (const sh of d.sheets) { const b = sh.blocks.find(isLibTable); if (b) return { doc: d, sheet: sh, block: b }; }
  }
  return null;
}
const first = s => tkey(String(s || '').trim().split(/\s+/)[0]);   // «Nuit ex Merenita» → «nuit»
const names = s => Array.isArray(s) ? s.slice() : String(s || '').split(/\s*[,;]\s*|\s+y\s+/).map(x => x.trim()).filter(Boolean);
const tefo = t => (ABBR[artOf(t.tec)] || '?') + (ABBR[artOf(t.forma)] || '?');
const txLabel = t => (t.n || 'Sin nombre') + ' (' + tefo(t) + ' ' + (t.nivel || '?') + ')';
/* whose notes a text is in, when the Idioma column holds a magus («Nuit ex Merenita») and not a language */
function cipherOf(t) {
  const v = String(t.idioma || '').trim();
  if (!v) return '';
  if (/\sex\s/i.test(v) || (t.autor && tkey(v) === tkey(t.autor)) || Object.values(S.pj).some(p => first(p.nombre) === first(v) && /^(Magus|Aprendiz)$/.test(p.tipo || ''))) return v;
  return '';
}
const ownNotes = (pj, t) => !!t.cifra && first(t.cifra) === first(pj && pj.nombre);
const hasUsed = (pj, t) => (t.agotado || []).some(n => first(n) === first(pj && pj.nombre));

/* the rows of the library sheet as texts, with the id each one has always had ('a:' + name-level-author) */
function hojaRows() {
  const L = libSheet(), out = [];
  if (L) {
    const b = L.block, ix = {};
    Object.keys(COL).forEach(k => { ix[k] = b.cols.indexOf(COL[k]); });
    const seen = {};
    b.rows.forEach((r, i) => {
      const t = { _id: '', fila: i, src: 'hoja' };
      Object.keys(ix).forEach(k => { if (ix[k] >= 0) t[k] = String(r[ix[k]] == null ? '' : r[ix[k]]).trim(); });
      t.nivel = numv(t.nivel);
      t.tec = artOf(t.tec) || t.tec; t.forma = artOf(t.forma) || t.forma;
      t.ritual = /^s[ií]/i.test(t.ritual || '');
      t.agotado = names(t.agotado);
      const k = 'a:' + tkey(t.n) + '-' + t.nivel + '-' + first(t.autor);
      seen[k] = (seen[k] || 0) + 1;
      t._id = seen[k] > 1 ? k + '~' + seen[k] : k;
      out.push(t);
    });
  }
  return out;
}
/* the enchantment texts (textos/{id} with clase 'enc', «Biblioteca» → Encantamientos): not spells to learn */
const esEnc = d => !!d && d.clase === 'enc';
/* what kind of enchanted item (obj.enc, actividades.js) its «Tipo», written freely, is; '' for the bond of a familiar, that is no item */
const encDeTipo = t => (/famil/i.test(t || '') ? '' : /carga|poci|ung/i.test(t || '') ? 'cargas' : /mayor|imbuido|talism/i.test(t || '') ? 'imbuido' : 'menor');
const esTalisman = t => /talism/i.test((t && t.tipo) || '');
/* does this enchantment text serve him? It has its Arts and its level; that of a talisman, only to who wrote it (ArM5 p. 161) */
const encSirve = (pj, t) => !!(encDeTipo(t.tipo) && artOf(t.tec) && artOf(t.forma) && numv(t.nivel) > 0 && (!esTalisman(t) || suTexto(pj, t)));
const suTexto = (pj, t) => !!t.autor && first(t.autor) === first(pj && pj.nombre);
/* what comes of enchanting with a text, in one season: the Lab Total has to reach the level; a charged item gets a charge for every 5 points of the Total or
   fraction (ArM5 p. 161). enc: the kind; LT: the Lab Total that counts */
const conTextoEnc = (enc, LT, nivel) => { const llega = nivel > 0 && LT >= nivel; return { llega: llega, cargas: enc === 'cargas' && llega ? Math.ceil(LT / 5) : 0 }; };
/* does an entry's season count? hasta: the season key the editor is on (the seasons before it, passed or not); without it, only the seasons that passed */
const dentro = (e, hasta) => skey(Number(e.anio), Number(e.est)) < (hasta != null ? hasta : skey(...curSeason()));
/* every text, with what the seasons did (in their order); skip: an entry to leave out (the one being edited) */
function txList(skip, conAliada, pjId, hasta) {
  const out = [], byId = new Map();
  const put = t => { t.cifra = cipherOf(t); out.push(t); byId.set(t._id, t); };
  // a text brought from the sheet into the web (hoja: its row's id) keeps that id, so what the seasons say of it still holds
  const traidos = new Set(Object.values(S.tx).map(d => d && d.hoja).filter(Boolean));
  hojaRows().forEach(t => { if (!traidos.has(t._id)) put(t); });
  Object.keys(S.tx).forEach(id => {
    const d = S.tx[id];
    if (esEnc(d)) return;
    put(Object.assign({}, d, { _id: d.hoja || 'tx:' + id, doc: id, src: 'web', nivel: numv(d.nivel), agotado: names(d.agotado) }));
  });
  // los textos de las bibliotecas de las alianzas aliadas con acceso (solo para aprender en una estación)
  if (conAliada) textosAliados(pjId).forEach(put);
  // the seasons, oldest first: inventions add their text, learning marks it used, translations add a text of their own in Latin and leave the original as it was
  Object.keys(S.av).filter(id => id !== skip && S.av[id].lab && dentro(S.av[id], hasta)).map(id => Object.assign({ _id: id }, S.av[id]))
    .sort((x, y) => skey(x.anio, x.est) - skey(y.anio, y.est)).forEach(e => {
      const L2 = e.lab, pj = S.pj[e.pj] || {}, who = String(pj.nombre || '').trim();
      if (L2.tipo === 'inventar' && L2.fin && L2.hechizo) {
        put(Object.assign({}, L2.hechizo, { _id: 'inv:' + e._id, src: 'estacion', autor: who, idioma: who, prop: who, agotado: [who.split(/\s+/)[0]],
          nivel: numv(L2.hechizo.nivel), nota: 'Inventado en ' + sname(e.anio, e.est) }));
      } else if (L2.tipo === 'aprender') (L2.textos || []).forEach(id => { const t = byId.get(id); if (t && !hasUsed(pj, t)) t.agotado = t.agotado.concat(who.split(/\s+/)[0]); });
      else if (L2.tipo === 'traducir') (L2.textos || []).forEach(x => {
        const id = x.id || x, t = byId.get(id) || textosAliados(e.pj).find(y => y._id === id);   // (from an allied library, the copy stays in this one)
        if (!t) return;
        const c = Object.assign({}, t, { _id: 'tra:' + e._id + ':' + id, src: 'estacion', original: id, idioma: 'Latín', prop: who, agotado: (t.agotado || []).slice(),
          nota: 'Traducido al latín por ' + (who || 'un mago') + ' en ' + sname(e.anio, e.est) + (t.cifra || t.idioma ? '; el original, ' + (t.cifra ? 'en las notas cifradas de ' + t.cifra : 'en ' + t.idioma) : '') });
        ['doc', 'hoja', 'fila', 'aliada', 'blason', 'k', 'traducido', 'pag'].forEach(k => { delete c[k]; });
        t.traducido = sname(e.anio, e.est);
        put(c);
      });
    });
  return out;
}

/* the texts a season's work deciphers: [{ id, n, nivel, autor, autorTxt, puntos, acumulado }] (the first seasons kept a single one on the work itself) */
const textosDesc = l => (!l || l.tipo !== 'descifrar' ? [] : Array.isArray(l.textos) ? l.textos : l.texto ? [{ id: l.texto, n: l.nombre, nivel: l.nivel, autor: l.autor, autorTxt: l.autorTxt, puntos: l.puntos, acumulado: l.acumulado }] : []);
/* whose notes a magus understands, one line for each reason: [{ autor: first name, n, nivel, via, txt }]
   - 'master': the list the master writes on the sheet (personajes/{id}.cifras, cifras.js)
   - 'ayuda': as an apprentice he helped his master to make a spell or an item (lab.tipo «ayudar», alumno): up to its level once it is finished
   - 'descifrar': seasons of Lab Total points on one of that magus's texts, until they reach its level. A text of a higher level
     starts with as many points as the highest level already understood (ArM5 p. 162) */
function cifrasInfo(pjId, skip, hasta) {
  const out = [], sabe = {}, acc = new Map();
  const add = (n, nivel, via, txt) => { const a = first(n); if (!a || !(nivel > 0)) return; out.push({ autor: a, n: String(n).trim(), nivel: nivel, via: via, txt: txt }); sabe[a] = Math.max(sabe[a] || 0, nivel); };
  const L = (S.pj[pjId] || {}).cifras;
  (Array.isArray(L) ? L : []).forEach(x => add(x && x.n, numv(x && x.nivel), 'master', String((x && x.nota) || '').trim() || 'Lo dice el máster'));
  Object.keys(S.av).filter(id => id !== skip && S.av[id].pj === pjId && S.av[id].lab && dentro(S.av[id], hasta)).map(id => S.av[id])
    .sort((x, y) => skey(x.anio, x.est) - skey(y.anio, y.est)).forEach(e => {
      const l = e.lab;
      if (l.tipo === 'ayudar' && l.alumno && l.hechizo) add(l.autorTxt, nivelAyuda(l, hasta), 'ayuda', 'Ayudó a hacer «' + l.hechizo.n + '»');
      textosDesc(l).forEach(x => {
        const a = acc.get(x.id) || { pts: 0, nivel: numv(x.nivel), autor: x.autor || '', n: x.autorTxt || x.autor, txt: x.n || 'un texto' };
        a.pts += numv(x.puntos);
        acc.set(x.id, a);
      });
    });
  // (one text may give the points another one lacked: again until nothing changes)
  const faltan = [...acc.values()].filter(a => a.autor && a.nivel);
  for (let i = 0; i < faltan.length;) {
    const a = faltan[i];
    if (a.pts + (sabe[a.autor] || 0) < a.nivel) { i++; continue; }
    add(a.n, a.nivel, 'descifrar', 'Descifró ' + a.txt);
    faltan.splice(i, 1); i = 0;
  }
  return out;
}
/* the level of the spell or the item's effect an apprentice helped with, 0 while it is not finished. With the project of a magus of the saga,
   when a season of his finishes it (an item being prepared had no level yet: it is the one it ends with) */
function nivelAyuda(l, hasta) {
  if (!l.proyecto) return l.fin ? numv(l.nivel) : 0;
  return Object.values(S.av).filter(e => e.pj === l.maestro && dentro(e, hasta)).reduce((n, e) => {
    const x = e.lab && e.lab.tipo === 'inventar' && e.lab.proyecto === l.proyecto && e.lab.fin ? e.lab.hechizo : e.obj && e.obj.proyecto === l.proyecto && e.obj.fin ? e.obj : null;
    return Math.max(n, x ? numv(x.nivel) : 0);
  }, 0);
}
/* the same in short: { first name of the notes' magus: highest level understood } */
function cifrasDe(pjId, skip, hasta) {
  const out = {};
  cifrasInfo(pjId, skip, hasta).forEach(x => { out[x.autor] = Math.max(out[x.autor] || 0, x.nivel); });
  return out;
}
/* what stops a magus from working from a text: [] when nothing does. c: calc() of the magus; cif: cifrasDe(); lvl(c, n): an
   Ability's score (rules.habLevel) */
function txProblems(pj, t, c, cif, lvl) {
  const out = [];
  if (t.cifra && !ownNotes(pj, t)) {
    if ((cif[first(t.cifra)] || 0) < numv(t.nivel)) out.push('está en las notas cifradas de ' + t.cifra + (t.traducido ? ': usa su versión en latín o descífralo antes' : ': hay que descifrarlo o traducirlo antes'));
    return out;
  }
  const idi = t.cifra ? 'Latín' : (t.idioma || 'Latín'), lv = lvl(c, idi);
  if (lv < LEER) out.push('pide ' + LEER + ' en ' + idi + ' para leerlo (tiene ' + lv + ')');
  return out;
}

/* whom he helps and with what (lab.tipo «ayudar»): «a Damyanus Ex Tytalus: inventar un hechizo, «Pilum» (nivel 20)» */
function ayudaTxt(L) {
  const q = String(L.que || '').replace(/^Laboratorio(: )?/, ''), o = L.hechizo && L.hechizo.n ? '«' + L.hechizo.n + '»' + (numv(L.nivel) ? ' (nivel ' + numv(L.nivel) + ')' : '') : L.obra ? (q ? '«' + L.obra + '»' : L.obra) : '';
  return 'a ' + (L.autorTxt || 'otro mago') + (q || o ? ': ' + [q, o].filter(Boolean).join(', ') : '');
}
/* one line for a season's lab work: «Aprende Pilum de fuego (CrIg 20)», «Inventa … · 12 de 25 puntos» */
function labSummary(e) {
  const L = e && e.lab;
  if (!L) return '';
  if (L.tipo === 'aprender') return 'Aprende de textos: ' + ((L.hechizos || []).join(', ') || 'ningún hechizo') + (L.total != null ? ' · Total de Laboratorio ' + L.total : '');
  if (L.tipo === 'inventar') return 'Inventa ' + txLabel(L.hechizo || {}) + ' · ' + numv(L.acumulado) + ' de ' + numv((L.hechizo || {}).nivel) + ' puntos' + (L.fin ? ' · terminado' : '') + (L.exp ? ' · experimentando (+' + (L.exp.dado + L.exp.riesgo) + ', riesgo ' + L.exp.riesgo + '): ' + L.exp.fila : '');
  if (L.tipo === 'ayudar') return 'Ayuda ' + ayudaTxt(L);
  if (L.tipo === 'descifrar') return 'Descifra ' + (textosDesc(L).map(x => (x.n || 'un texto') + ' de ' + (x.autorTxt || 'otro mago') + ' · ' + numv(x.acumulado) + ' de ' + numv(x.nivel) + ' puntos' + (numv(x.acumulado) >= numv(x.nivel) ? ' · descifrado' : '')).join('; ') || 'un texto');
  if (L.tipo === 'extraer') return 'Extrae ' + numv(L.peones) + (numv(L.peones) === 1 ? ' peón' : ' peones') + ' de vis Vim, para ' + (e.serv ? 'la reserva de ' + e.serv.n : 'la reserva de la alianza') + ' (−1 al modificador anual del aura' + (L.aura && S.al[L.aura] ? ' de ' + S.al[L.aura].n : '') + ')';
  if (L.tipo === 'traducir') return 'Traduce al latín: ' + ((L.textos || []).map(x => x.n || x).join(', ') || 'ningún texto');
  return '';
}

/* ---------- the library sheet in the web: its rows with what the seasons did, and the texts added here */
R.tableRows = (b, ctx) => {
  if (!ctx || !ctx.doc || !ctx.doc.saga || ctx.doc.kind !== 'biblioteca' || !isLibTable(b)) return null;
  const rows = txList().map(t => b.cols.map(c => {
    const k = Object.keys(COL).find(x => COL[x] === c);
    if (!k) return '';
    if (k === 'agotado') return t.agotado.join(', ');
    if (k === 'ritual') return t.ritual ? 'Sí' : 'No';
    if (k === 'nivel') return t.nivel ? String(t.nivel) : '';
    return t[k] == null ? '' : String(t[k]);
  }));
  return { rows: rows, foot: libFoot };
};
R.tableRows.is = isLibTable;
function libFoot() {
  const L = txList(), web = L.filter(t => t.src === 'web'), est = L.filter(t => t.src === 'estacion' && !t.original);
  const box = h('div', { class: 'lib-foot' }, [h('p', { class: 'fh', text: 'La tabla junta la hoja de Drive con lo que se hace en las estaciones de la web: quién agota cada texto, las traducciones al latín y ' +
    (est.length ? (est.length === 1 ? 'el hechizo inventado' : 'los ' + est.length + ' hechizos inventados') : 'los hechizos inventados') + (web.length ? ', más ' + (web.length === 1 ? 'un texto añadido' : web.length + ' textos añadidos') + ' aquí' : '') + '. La hoja de Drive no cambia.' })]);
  if (puede('biblioteca')) {
    const row = h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => openTextEditor(null) }, 'Añadir texto')]);
    web.filter(t => puede('biblioteca', t.doc && S.tx[t.doc])).forEach(t => row.appendChild(h('button', { type: 'button', class: 'lnk', onclick: () => openTextEditor(t.doc) }, 'Editar ' + txLabel(t))));
    box.appendChild(row);
  }
  return box;
}

/* ---------- a text added in the web: one the covenant gets (bought, copied, a gift…) */
function openTextEditor(id, como) {
  const ex = id ? S.tx[id] : null;
  if (canWrite() && !puede('biblioteca', ex)) { toast(SIN_PERMISO); return; }
  const d = Object.assign({ n: '', tec: '', forma: '', nivel: '', alc: '', dur: '', obj: '', idioma: 'Latín', autor: '', prop: 'Alianza', nota: '' }, ex || {});
  const cat = hechCat();
  const dlH = cat.list.length ? datalist('dl-tx-hech', cat.list.map(x => x.n)) : null;
  const magi = pjsSorted(true).filter(p => /^(Magus|Aprendiz)$/.test(p.tipo || '')).map(p => p.nombre);
  const dlA = datalist('dl-tx-autor', magi);
  const dlI = datalist('dl-tx-idioma', IDIOMAS.concat(magi));
  const tecS = sel([['', '—']].concat(ARTS_T), d.tec, v => { d.tec = v; }, { 'aria-label': 'Técnica' });
  const forS = sel([['', '—']].concat(ARTS_F), d.forma, v => { d.forma = v; }, { 'aria-label': 'Forma' });
  const nivI = inp(d.nivel, v => { d.nivel = v; }, { type: 'number', min: '1', inputmode: 'numeric' });
  const alcI = inp(d.alc, v => { d.alc = v; }), durI = inp(d.dur, v => { d.dur = v; }), objI = inp(d.obj, v => { d.obj = v; });
  const nameI = inp(d.n, v => { d.n = v; }, { list: dlH, placeholder: dlH ? 'Nombre (o elige del catálogo)' : 'Nombre del hechizo', autocomplete: 'off' });
  // a name from the catalogue fills in the rest
  nameI.addEventListener('change', () => {
    const e = (cat.byKey.get(tkey(nameI.value)) || [])[0];
    if (!e) return;
    d.cat = e.id;
    if (!d.tec) { d.tec = e.tec; tecS.value = e.tec; }
    if (!d.forma) { d.forma = e.forma; forS.value = e.forma; }
    if (!d.nivel && String(e.nivel) !== 'Gen') { d.nivel = e.nivel; nivI.value = e.nivel; }
    [['alc', alcI], ['dur', durI], ['obj', objI]].forEach(([k, el]) => { if (!d[k] && e[k]) { d[k] = e[k]; el.value = e[k]; } });
    if (e.rit) d.ritual = true;
  });
  const body = [
    field('Efecto', nameI, null, 'req'),
    h('div', { class: 'fld-row tri' }, [field('Técnica', tecS, null, 'req'), field('Forma', forS, null, 'req'), field('Nivel', nivI, null, 'req')]),
    h('div', { class: 'fld-row tri' }, [field('Alcance', alcI), field('Duración', durI), field('Objetivo', objI)]),
    h('div', { class: 'fld-row' }, [field('Idioma', inp(d.idioma, v => { d.idioma = v; }, { list: dlI, autocomplete: 'off' }), 'Latín u otro idioma; el nombre de un mago si son sus notas cifradas.'),
      field('Autor o escriba', inp(d.autor, v => { d.autor = v; }, { list: dlA, autocomplete: 'off' }))]),
    h('div', { class: 'fld-row' }, [field('Propietario', inp(d.prop, v => { d.prop = v; })), field('Nota', inp(d.nota, v => { d.nota = v; }, { placeholder: 'De dónde viene…' }))]),
    campoImagen(d, () => dibujoTexto(d.tec, d.forma, 'Hz')),
    h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d.errores ? true : null, onchange: ev => { d.errores = ev.target.checked; } }), h('span', { text: 'Es una copia con errores deliberados, sin corregir' })]),
    h('details', {}, [h('summary', { text: 'Errores deliberados («Alianzas», pág. 135)' })].concat(ERRORES_TXT.map(t => h('p', { class: 'fh', text: t })), [h('p', { class: 'fh', text: 'Quien la use tira Inteligencia + Teoría Mágica desde «Laboratorio» → «Textos con errores» en la ficha del magus.' })]))];
  const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  const valida = () => {
    if (!String(d.n || '').trim()) return [nameI, 'Escribe el efecto (el nombre del hechizo).'];
    if (!artOf(d.tec) || !artOf(d.forma)) return [!artOf(d.tec) ? tecS : forS, 'Elige la Técnica y la Forma.'];
    if (!(parseInt(d.nivel, 10) > 0)) return [nivI, 'Indica el nivel del hechizo.'];
    return null;
  };
  const salida = () => {
    const out = { n: String(d.n || '').trim(), tec: artOf(d.tec), forma: artOf(d.forma), nivel: parseInt(d.nivel, 10), alc: String(d.alc || '').trim(), dur: String(d.dur || '').trim(), obj: String(d.obj || '').trim(),
      idioma: String(d.idioma || '').trim() || 'Latín', autor: String(d.autor || '').trim(), prop: String(d.prop || '').trim(), nota: String(d.nota || '').trim() };
    ['cat', 'ritual', 'agotado', 'errores', 'hoja', 'pag', 'req'].forEach(k => { if (d[k]) out[k] = d[k]; });
    if (ex && S.tx[id] && S.tx[id].encargo) out.encargo = S.tx[id].encargo;   // (a project of the covenant: anadir.js)
    if (d.img && d.img.id) out.img = { id: d.img.id };
    if (ex && ex.creado) out.creado = ex.creado;
    return out;
  };
  // one that exists saves each change as it is made (autoguardado.js); a new one is made with «Guardar»
  let auto = null;
  const actions = ex ? [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')] : [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')];
  if (ex) actions.push(confirmButton('Borrar', 'Pulsa otra vez para borrar', async () => {
    if (auto) await auto.apaga();   // (nothing pending may bring it back: a save under way ends first)
    if (await dbWrite(() => S.db.doc('textos/' + id).delete(), 'Texto borrado')) { localDel('tx', id); close(); }
    else { close(); openTextEditor(id); }
  }));
  const close = openModal(ex ? 'Texto de laboratorio' : 'Nuevo texto de laboratorio', body, actions, () => (auto ? auto.alCerrar() : ''));
  if (ex) {
    const caja = [...document.querySelectorAll('.modal')].pop();
    const foto = () => JSON.stringify(Object.assign({}, d, { _imgFile: d._imgFile ? [d._imgFile.name, d._imgFile.size, d._imgFile.lastModified] : null }));
    const guardar = async () => {
      if (!(await guardaImagen(d))) return false;
      if (!auto.vivo()) return false;   // (deleted or closed while the image went up)
      const snap = foto(), out = salida();
      if (!(await dbWrite(() => S.db.doc('textos/' + id).set(stamp(out, false)), null))) return false;
      localPut('tx', id, out);
      return snap;
    };
    const recargar = k => { close(); if (S.tx[id]) openTextEditor(id, k); };
    auto = autoGuardado({ caja: caja, foto: foto, guardar: guardar, valida: valida, rutas: ['textos/' + id], recargar: recargar, cierra: () => close() });
    if (como) restaura(caja, como);
    return;
  }
  save.addEventListener('click', async () => {
    const err = valida();
    if (err) { falta(err[0], err[1]); return; }
    save.disabled = true;
    if (!(await guardaImagen(d))) { save.disabled = false; return; }
    const out = salida();
    const ref = S.db.collection('textos').doc();
    const ok = await dbWrite(() => ref.set(stamp(out, true)), 'Texto guardado');
    save.disabled = false;
    if (ok) { localPut('tx', ref.id, out); close(); }
  });
}

export { conTextoEnc, encDeTipo, encSirve, esTalisman, suTexto, ayudaTxt, cifrasDe, cifrasInfo, esEnc, first, hasUsed, hojaRows, IDIOMAS, labSummary, libSheet, names, openTextEditor, ownNotes, tefo, textosDesc, txLabel, txList, txProblems };
