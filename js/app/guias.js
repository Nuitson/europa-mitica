/* Las guías de hechizos como datos: de las tablas de data/ayudas.json (una hoja por Forma, con cinco Técnicas y tablas de
   nivel con una columna por efecto) sale, para cada pareja Técnica + Forma, la lista de efectos con sus niveles.
   En la hoja original la frase de un efecto está partida: el título de la columna, a veces dos filas de arranque
   («Hace que un animal alcance la» / «madurez en el transcurso de:») y luego un texto por nivel que la completa.
   Aquí cada efecto queda como { nombre, nota, lead, entradas: [{ nivel, num, txt, ref, k }] } y de ahí leen
   - la guía de la página (blocks.js, R.levels), que las pone como fichas en lugar de tablas anchas casi vacías,
   - la ayuda rápida (guiarapida.js) y el generador de hechizos (generador.js).
   Los datos de data/ayudas.json no se tocan. */
import { artOf, DOCS } from './base.js';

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
const guiaDe = (tec, forma) => indice().pares[tec + '|' + forma] || null;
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
const PAL = {
  daño: /\b(da[ñn]|herid|quema|incendi|fuego|abras|mata|muert|destruy|aplast|desgarr|golpe|rayo|rel[aá]mpago|cuchill|lanza\b|flecha|veneno|enferm|paraliz|ceg|ensordec|marchit|pudr|corro[ie]|disuelv|desintegr|arruin|rompe|romp|quebr)/i,
  defensa: /\b(protec|escudo|barrera|defiend|resist|inmun|repele|repel|muro|coraza|armadura|aegis|parma|ward|bloquea|contrahechiz|disipa|anula|cura|sana|sanaci[oó]n|regener|restaur)/i,
  detección: /\b(detect|percib|siente|sentir|descubr|revela|localiza|encuentra|vision|visi[oó]n|ver\b|oye|escucha|averigu|conoce|conoc[ei]|identific|examina|analiza|rastre|presiente|adivin)/i,
  movimiento: /\b(vuela|vuelo|volar|levita|teletrans|transporta|salta|salto|viaja|desplaza|mueve|lanza\b|arrastra|corre|velocidad|camina|nada\b|flota|empuj|atrae|trae)/i,
  transformación: /\b(transform|convierte|conviert|cambia\b|cambio de forma|forma de|metamorf|endurece|ablanda|funde|derrite|congela|disfraz|crece|encoge|aumenta|reduce)/i,
  influencia: /\b(influ|persuad|convenc|encant|seduc|amistad|confianza|amor|miedo|terror|obedi|ordena|domina|controla|compel|fascin|hechiz|doblega|somete)/i,
  ilusión: /\b(ilusi|espejismo|apariencia|aparenta|disfraz|invisib|oculta|camufl|imagen|glamour|engañ|simula|parece)/i,
  mente: /\b(mente|mental|pensamiento|memoria|recuerd|sueño|dorm|olvid|emoci|ment[ae]|lee los|sentimiento|conciencia|calma|tranquil)/i
};
/* e: un hechizo del catálogo o de una ficha (n, tec, forma, desc) → las etiquetas, de a lo más tres */
function etiquetas(e) {
  if (!e) return [];
  if (Array.isArray(e.etq) && e.etq.length) return e.etq.filter(x => ETQ_TODAS.includes(x));
  const t = artOf(e.tec) || e.tec, f = artOf(e.forma) || e.forma;
  const txt = String(e.n || '') + ' ' + String(e.desc || '').slice(0, 400);
  const out = new Set();
  // by the Art: some pairs say what they are for even before reading the text
  if (t === 'Perdo' && ['Corpus', 'Animal', 'Herbam', 'Ignem', 'Aquam', 'Auram', 'Terram'].includes(f)) out.add('daño');
  if (t === 'Creo' && f === 'Ignem') out.add('daño');
  if (t === 'Intellego') out.add('detección');
  if (t === 'Muto' && f !== 'Imaginem' && f !== 'Mentem') out.add('transformación');
  if (t === 'Rego' && f === 'Mentem') { out.add('mente'); out.add('influencia'); }
  if (t === 'Creo' && f === 'Mentem') out.add('mente');
  if (t === 'Perdo' && f === 'Mentem') out.add('mente');
  if (f === 'Imaginem' && t !== 'Intellego') out.add('ilusión');
  if (f === 'Mentem' && t === 'Intellego') out.add('mente');
  if (t === 'Rego' && ['Terram', 'Aquam', 'Auram', 'Ignem'].includes(f)) out.add('movimiento');
  if (t === 'Rego' && f === 'Corpus') out.add('movimiento');
  if (f === 'Vim' && (t === 'Perdo' || t === 'Rego' || t === 'Creo')) out.add('defensa');
  // and by the words
  Object.keys(PAL).forEach(k => { if (PAL[k].test(txt)) out.add(k); });
  // an Intellego is for detecting, and little else
  if (t === 'Intellego') { ['daño', 'movimiento', 'transformación', 'defensa'].forEach(k => out.delete(k)); }
  // a Perdo that only «cures» is not harm: harm needs a word of harm or Corpus/Animal
  return [...out].slice(0, 3);
}
const grupoDe = etq => ETQ_GRUPO[etq] || '';

export { ALCANCES, basesDe, DURACIONES, efectosDe, ETQ, ETQ_GRUPO, ETQ_TODAS, etiquetas, grupoDe, guiaDe, indice, magsMax, nivelDe, OBJETIVOS, SOLO_RITUAL };
