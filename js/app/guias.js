/* Las guías de hechizos como datos: de las tablas de data/ayudas.json (una hoja por Forma, con cinco Técnicas y tablas de
   nivel con una columna por efecto) sale, para cada pareja Técnica + Forma, la lista de efectos con sus niveles.
   En la hoja original la frase de un efecto está partida: el título de la columna, a veces dos filas de arranque
   («Hace que un animal alcance la» / «madurez en el transcurso de:») y luego un texto por nivel que la completa.
   Aquí cada efecto queda como { nombre, nota, lead, entradas: [{ nivel, num, txt, ref, k }] } y de ahí leen
   - la guía de la página (blocks.js, R.levels), que las pone como fichas en lugar de tablas anchas casi vacías,
   - la ayuda rápida (guiarapida.js) y el generador de hechizos (generador.js).
   Los datos de data/ayudas.json no se tocan. */
import { artOf, DOCS } from './base.js';
import { conBases } from './saga/avances.js';

const TERMINA = /[.)!?»”"]$/;
const CIERRA = /(:|\.\.\.|…)$/;
const CONTINUA = /^(\.\.\.|…)/;
// «Alianzas 68», «HoH:S p 114», «Art & Academe, pág. 30»: de dónde sale el efecto, no lo que hace
const esRef = t => /\b(pág|pag|pagg|págs|pp?)\.?\s*\d/i.test(t) && t.length < 60 || /^(HoH|RPM|Alianzas|Art\s*&|Mag[iu]s? of|Legends|Reinos|ArM|Realms|TMRE|Pagg?)\b/i.test(t) && t.length < 48;

/* una columna de una tabla de niveles → un efecto (o null si está vacía) */
function columna(b, j) {
  const cab = String(b.cols[j] || '').split('\n').map(s => s.trim()).filter(Boolean);
  const ents = [];
  b.rows.forEach((r, i) => (r[1][j] || []).forEach(t => { t = String(t).trim(); if (t) ents.push({ i: i, nivel: r[0], txt: t }); }));
  if (!cab.length && !ents.length) return null;
  // the lead: the first entries when they are the start of a sentence (they end in «:» or «...», or are cut and go on in lower case)
  const lead = [];
  let k = 0;
  {
    const run = [];
    while (k + run.length < ents.length && run.length < 3) {
      const t = ents[k + run.length].txt, nx = ents[k + run.length + 1];
      const parte = !CONTINUA.test(t) && (CIERRA.test(t) || (!TERMINA.test(t) && nx && /^[a-zñáéíóú(]/.test(nx.txt)));
      if (!parte) break;
      run.push(t);
      if (CIERRA.test(t)) break;
    }
    // it is a lead only when it closes: «...de:» or «... », not a row of «bono de +1», «bono de +3»
    if (run.length && CIERRA.test(run[run.length - 1])) { lead.push(...run); k = run.length; }
  }
  let nombre = cab[0] || '', nota = cab.slice(1).join(' ');
  let ref = '';
  if (nombre && esRef(nombre)) { ref = nombre; nombre = ''; }
  return {
    nombre: nombre, nota: nota, lead: lead.join(' '), ref: ref,
    entradas: ents.slice(k).map(e => ({ nivel: e.nivel, num: /^\d+$/.test(e.nivel) ? Number(e.nivel) : null, txt: e.txt, ref: esRef(e.txt), k: e.i }))
  };
}
/* una tabla de niveles entera: sus efectos, y las filas que traía (por si hay que volver a ellas) */
function efectosDe(b) {
  const out = [];
  b.cols.forEach((_, j) => { const c = columna(b, j); if (c) out.push(c); });
  return out;
}

let IDX = null;
/* { pares: { 'Creo|Animal': { tec, forma, id, hoja, texto: [párrafos], cats: [efectos] } }, bases: { Animal: [{x, imgs}] } } */
function indice() {
  if (IDX) return IDX;
  IDX = { pares: {}, bases: {} };
  const doc = DOCS['guias-hechizos'];
  if (!doc) return IDX;
  doc.sheets.forEach(s => {
    if (s.id === 'principal') return;
    const forma = artOf(s.title) || artOf(s.id);
    let cur = null;
    s.blocks.forEach(b => {
      if (b.t === 'base') (IDX.bases[forma] = IDX.bases[forma] || []).push({ x: b.x, imgs: b.imgs || [] });
      else if (b.t === 'sec') {
        cur = { tec: artOf(b.a), forma: artOf(b.b) || forma, id: b.id, hoja: s.id, texto: [], cats: [] };
        IDX.pares[cur.tec + '|' + cur.forma] = cur;
      } else if (cur && (b.t === 'p' || b.t === 'note' || b.t === 'lbl')) cur.texto.push(b.x);
      else if (cur && b.t === 'levels') cur.cats.push(...efectosDe(b));
    });
  });
  return IDX;
}
/* los efectos de cualquier guía de Ayudas (maleficios, hechicería feérica…) para su generador (generadormagia.js): { 'a|b': { a, b, cats } }, donde a y b son los dos
   títulos de cada bloque «sec» (Método y Poder) o, en una guía sin «sec» (los ritos feéricos), '' y el título de la hoja; las hojas de texto no entran */
function paresDoc(docId, sinHojas) {
  const doc = DOCS[docId], out = {};
  if (!doc) return out;
  doc.sheets.forEach(s => {
    if (s.id === 'principal' || (sinHojas || []).includes(s.id)) return;
    let cur = null;
    s.blocks.forEach(b => {
      if (b.t === 'sec') { cur = { a: b.a, b: b.b || '', cats: [] }; out[cur.a + '|' + cur.b] = cur; }
      else if (b.t === 'levels') {
        if (!cur) { cur = { a: '', b: s.title, cats: [] }; out['|' + s.title] = cur; }
        cur.cats.push(...efectosDe(b));
      }
    });
  });
  return out;
}
const guiaDe = (tec, forma) => conBases(indice().pares[tec + '|' + forma] || null, tec, forma);   // (with the new bases of the saga)
const basesDe = forma => indice().bases[forma] || [];

/* ---------- los niveles de un hechizo (ArM5): base + magnitudes, 1 por magnitud hasta el nivel 5 y 5 a partir de ahí */
const nivelDe = (base, mags) => { let l = base; for (let i = 0; i < mags; i++) l = l < 5 ? l + 1 : l + 5; return l; };
/* cuántas magnitudes caben sobre una base sin pasar del nivel que se puede lanzar (-1: ni la base llega) */
function magsMax(base, tope) {
  if (base > tope) return -1;
  let m = 0;
  while (nivelDe(base, m + 1) <= tope && m < 40) m++;
  return m;
}
/* las magnitudes de Alcance, Duración y Objetivo con los nombres que entiende spellDiseno (info.js) */
const ALCANCES = [['Personal', 0], ['Toque', 1], ['Ojo', 1], ['Voz', 2], ['Vista', 3], ['Conexión Arcana', 4]];
const DURACIONES = [['Momentáneo', 0], ['Concentración', 1], ['Diámetro', 1], ['Sol', 2], ['Anillo', 2], ['Luna', 3], ['Año', 4]];
const OBJETIVOS = [['Individuo', 0], ['Círculo', 0], ['Parte', 1], ['Grupo', 2], ['Habitación', 2], ['Estructura', 3], ['Límite', 4]];
const SOLO_RITUAL = new Set(['Año', 'Límite']);   // «Anual (Ritual)» y «Límite (Ritual)» en la hoja de magnitudes

/* ---------- las etiquetas de los hechizos: qué sirve para qué en una mirada
   Combate: daño, defensa · Utilidad: detección, movimiento, transformación · Social: influencia, ilusión, mente.
   Se deducen de la Técnica y la Forma y de las palabras del nombre y la descripción del hechizo; en una ficha se pueden
   cambiar a mano (campo etq del hechizo) */
const ETQ = {
  'Combate': ['daño', 'defensa'],
  'Utilidad': ['detección', 'movimiento', 'transformación'],
  'Social': ['influencia', 'ilusión', 'mente']
};
const ETQ_GRUPO = Object.fromEntries(Object.entries(ETQ).flatMap(([g, l]) => l.map(e => [e, g])));
const ETQ_TODAS = Object.values(ETQ).flat();
/* what each Technique and Form say by themselves (the surest sign), then the words of the name and of the first sentence */
const POR_ARTES = (t, f) => {
  const o = [];
  if (t === 'Intellego') o.push('detección');
  if (f === 'Mentem' && t !== 'Muto') o.push('mente');
  if (f === 'Imaginem' && t !== 'Intellego') o.push('ilusión');
  if (f === 'Imaginem' && t === 'Intellego') o.push('ilusión');
  if (t === 'Muto' && f !== 'Imaginem' && f !== 'Mentem') o.push('transformación');
  if (t === 'Perdo' && ['Corpus', 'Animal', 'Herbam'].includes(f)) o.push('daño');
  if (t === 'Creo' && f === 'Ignem') o.push('daño');
  if (t === 'Rego' && ['Terram', 'Aquam', 'Auram', 'Ignem', 'Herbam'].includes(f)) o.push('movimiento');
  if (t === 'Rego' && f === 'Mentem') o.push('influencia');
  if (f === 'Vim' && ['Perdo', 'Rego', 'Creo'].includes(t)) o.push('defensa');
  return o;
};
const PAL = {
  daño: /\b(da[ñn]o|hiere|herid[ao]s? (grave|de|que)|mata|muerte|mortal|quema|abrasa|incinera|calcina|aplasta|desgarra|rayo|relámpago|cuchill|veneno|enferm|paraliz|ciega|ensordece|marchita|pudre|corroe|desintegra|arruina|rompe|destroza)/i,
  defensa: /\b(protec|protege|purific|cicatriz|alivia|escudo|barrera|defiende|resist|inmun|repele|muro|coraza|armadura|aegis|parma|contrahechizo|disipa|anula|cura|sana|sanaci|regenera|restaura)/i,
  detección: /\b(detect|percib|siente|descubre|revela|localiza|encuentra|visión|oye|escucha|averigua|conoce|identifica|examina|rastrea|presiente|adivina|ve\b)/i,
  movimiento: /\b(vuela|vuelo|levita|teletransporta|transporta|salta|viaja|desplaza|mueve|arrastra|velocidad|camina|flota|empuja|atrae|lanza|propulsa)/i,
  transformación: /\b(transforma|convierte|cambia de forma|metamorf|endurece|ablanda|funde|derrite|congela|disfraza|crece|encoge)/i,
  influencia: /\b(influye|persuade|convence|seduce|amistad|confianza|amor|miedo|terror|obedece|ordena|domina|compele|fascina|doblega|somete|calma)/i,
  ilusión: /\b(ilusi|espejismo|apariencia|invisib|oculta|camufl|glamour|engaña|simula)/i,
  mente: /\b(mente|mental|pensamiento|memoria|recuerd|sueño|duerm|olvid|emoci)/i
};
/* the same, for the spells whose book is only in English */
const PAL_EN = {
  daño: /\b(damage|wounds? (the|a|in)|heavy wound|light wound|kills?|dies|deadly|burns|crush(es)?|poison|disease|paraly[sz]e[sd]?|blind(s|ed)|withers?|rots?|corrodes|disintegrates?|destroys?|shatters?|lightning)\b/i,
  defensa: /\b(wards?|protect(s|ed|ion|ing)?|shield(s|ed)?|barrier|resist(s|ance)?|immune|repels?|armou?r|dispels?|heals?|cures?|recovery|restores?)\b/i,
  detección: /\b(detects?|senses?|perceives?|discovers?|reveals?|locates?|finds?|sees?|hears?|learns?|identif(y|ies)|determines?)\b/i,
  movimiento: /\b(flies|fly|levitates?|teleports?|transports?|leaps?|travels?|moves?|carr(y|ies)|floats?|pushes|hurls?|flings?)\b/i,
  transformación: /\b(transforms?|turns? (the|a|into)|turns .{1,40} into|changes? (the|a|into)|shape of|hardens?|softens?|melts?|grows?|shrinks?)\b/i,
  influencia: /\b(persuades?|convinces?|seduces?|friend(s|ship|ly)|trust|love|fear|terror|obeys?|commands?|compels?|calms?|loyal(ty)?)\b/i,
  ilusión: /\b(illusions?|appearance|invisible|hides?|disguises?|glamou?r|image of|sound of)\b/i,
  mente: /\b(minds?|mental|thoughts?|memor(y|ies)|dreams?|sleep|forgets?|emotions?)\b/i
};
/* e: a spell of the catalogue or of a sheet (n, tec, forma, desc) → its tags, at most three */
function etiquetas(e) {
  if (!e) return [];
  if (Array.isArray(e.etq) && e.etq.length) return e.etq.filter(x => ETQ_TODAS.includes(x));
  const t = artOf(e.tec) || e.tec, f = artOf(e.forma) || e.forma;
  const txt = String(e.n || '') + ' ' + String(e.desc || '').split(/(?<=[.!?])\s/)[0].slice(0, 200);
  const out = POR_ARTES(t, f);
  Object.keys(PAL).forEach(k => { if (PAL[k].test(txt) && !out.includes(k)) out.push(k); });
  if (/\b(the|this|of|you|with)\b/i.test(txt)) Object.keys(PAL_EN).forEach(k => { if (PAL_EN[k].test(txt) && !out.includes(k)) out.push(k); });
  // a Creo or Rego that cures is not harm; an Intellego only detects
  if (/\b(cura|curar|sana|sanaci|regenera|restaura|purific|cicatriz|alivia)/i.test(txt) && t !== 'Perdo') { const i = out.indexOf('daño'); if (i >= 0) out.splice(i, 1); if (!out.includes('defensa')) out.push('defensa'); }
  if (t === 'Intellego') return out.filter(x => ['detección', 'mente', 'ilusión'].includes(x)).slice(0, 2);
  return out.slice(0, 3);
}
const grupoDe = etq => ETQ_GRUPO[etq] || '';

export { ALCANCES, basesDe, DURACIONES, efectosDe, ETQ, ETQ_GRUPO, ETQ_TODAS, etiquetas, grupoDe, guiaDe, indice, magsMax, paresDoc, nivelDe, OBJETIVOS, SOLO_RITUAL };
