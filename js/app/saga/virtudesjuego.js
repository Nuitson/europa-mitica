/* Lo que las Virtudes y los Defectos hacen durante el juego (Reglas básicas, «Virtudes y Defectos», pp. 68-101).
   Aquí solo está la lógica, sin pantalla (la ficha la pinta en virtudesficha.js), para que la importen las reglas sin ciclos.
   Cada efecto se busca por el nombre de la Virtud o del Defecto en la ficha (el del compendio o el escrito a mano).
   Una cifra puede ser:
     - automática: se suma sola (Aguante, Tamaño, Ataque…);
     - condicional (cond): solo en una situación que decide el narrador o el jugador (+3 a la vista…): se enseña como recordatorio;
     - acción (acc): algo que se hace en la partida (Reflejos Rápidos, Reservas de Fuerza). */
import { tkey } from './state.js';
import { agotado } from './efectosdur.js';
import { afectaTxt, piezasDe } from './afecta.js';
import { homebrewOn } from './homebrew.js';

const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

/* [nombre normalizado (regex), efecto]. Campos: ag, ini, ata, def, dan (combate), tam, iniLanz, lanz (todos los lanzamientos),
   penDiv (divide la Penetración), resiste, sinVejez, rapido, furia {ata, ag, def}, y los textos: t (qué hace), cond (cuándo).
   g: su tema en el panel «Efectos en juego» (cuerpo, sentidos, magia, social, otros; edad y estudio no salen allí) */
const E = [
  [/^(dur[oa]|tough)$/, { g: 'cuerpo', ag: 3, t: 'Aguante +3.' }],
  [/^berserker$/, { g: 'cuerpo', furia: { ata: 2, ag: 2, def: -2 }, cond: 'En estado berserker: Ataque +2, Aguante +2, Defensa −2; no puede retirarse ni dar cuartel. Entra con dado de estrés + Furioso, 9+ (6+ si lo busca al ser herido o herir a alguien).' }],
  [/^constitucion-resistente$/, { g: 'cuerpo', bono: 3, resiste: true, t: 'Una penalización menos por pérdida de Fatiga y por heridas (nunca por debajo de 0).', cond: '+3 a las tiradas para resistir el dolor.' }],
  [/^vigoroso$/, { g: 'cuerpo', bono: 3, cond: '+3 a todas las tiradas de Fatiga (no al lanzar hechizos).' }],
  [/^obeso$/, { g: 'cuerpo', bono: -3, cond: '−1 a las tiradas para moverse rápido o con elegancia y −3 a las de Fatiga.' }],
  [/^tullido$/, { g: 'cuerpo', ini: -1, ata: -1, def: -1, dan: -1, t: 'Combate −1 (Iniciativa, Ataque, Defensa y Daño).', cond: '−6 a moverse con rapidez o agilidad y −3 a Esquivar.' }],
  [/^manco$/, { g: 'cuerpo', bono: -3, cond: '−3 o más a lo que normalmente requiere las dos manos (escalar, combatir…).' }],
  [/^torpe$/, { g: 'cuerpo', bono: -3, cond: '−3 a las tiradas de destreza torpe y un dado extra de pifia con acciones de Destreza.' }],
  [/^manos-temblorosas$/, { g: 'cuerpo', ata: -2, def: -2, t: 'Ataque y Defensa −2 (sujetar o blandir).', cond: 'Todas las tiradas de sujetar objetos, −2; un mago tira un dado de pifia extra al lanzar si saca un 0.' }],
  [/^curacion-rapida$/, { g: 'cuerpo', bono: 3, cond: '+3 a las tiradas para recuperarse de las heridas.' }],
  [/^constitucion-fragil$/, { g: 'cuerpo', bono: -3, cond: '−3 a las tiradas para recuperarse de heridas y enfermedades.' }],
  [/^hechizos-rapidos$/, { g: 'magia', iniLanz: 3, t: 'Iniciativa +3 al lanzar hechizos en combate.' }],
  // the size and the characteristics: also the English name (x.en) and the feminine of a sheet written by hand
  [/^(grande|large)$/, { g: 'cuerpo', tam: 1, t: 'Tamaño +1: las heridas suben cada 6 puntos.' }],
  [/^(pequen[oa]|small-frame|small)$/, { g: 'cuerpo', tam: -1, t: 'Tamaño −1: las heridas suben cada 4 puntos.' }],
  [/^(enan[oa]|dwarf)$/, { g: 'cuerpo', tam: -2, car: { Fuerza: -1, Vitalidad: -1 }, t: 'Tamaño −2: las heridas suben cada 3 puntos. Además −1 en Fuerza y Vitalidad (hasta −6), sumado solo en la ficha.' }],
  [/^(sangre-de-(los-)?gigantes?|giant-blood)$/, { g: 'cuerpo', tam: 2, car: { Fuerza: 1, Vitalidad: 1 }, t: 'Tamaño +2: las heridas suben cada 7 puntos. Además +1 en Fuerza y Vitalidad (hasta +6), sumado solo en la ficha.' }],
  [/^vista-aguda$/, { g: 'sentidos', bono: 3, cond: '+3 a las tiradas de vista (no a ataques con proyectiles).' }],
  [/^oido-fino$/, { g: 'sentidos', bono: 3, cond: '+3 a las tiradas de oído.' }],
  [/^corto-de-vista$/, { g: 'sentidos', bono: -3, cond: '−3 a las tiradas de vista, ataque y defensa incluidos.' }],
  [/^duro-de-oido$/, { g: 'sentidos', bono: -3, cond: '−3 a las tiradas de oído.' }],
  [/^perspicaz$/, { g: 'sentidos', bono: 3, cond: '+3 a resistir mentiras, confusión, ofuscación y subterfugio, mundanos o mágicos.' }],
  [/^voluntad-de-hierro$/, { g: 'sentidos', bono: 3, cond: '+3 a toda tirada de fuerza de voluntad.' }],
  [/^mirada-penetrante$/, { g: 'social', bono: 3, cond: '+3 a las tiradas de intimidación (no afecta a hadas ni demonios).' }],
  [/^erudito-del/, { g: 'otros', bono: 2, cond: '+2 a cualquier actividad relacionada con su Conocimiento del Reino.' }],
  [/^handicap-social$/, { g: 'social', bono: -3, cond: '−3 en las tiradas sociales apropiadas.' }],
  [/^suerte$/, { g: 'otros', cond: '+1 a +3 (lo decide el narrador) en las tiradas donde pese la suerte.' }],
  [/^reservas-de-fuerza$/, { g: 'cuerpo', acc: 'Una vez al día, en apuros: +3 a la Fuerza efectiva mientras dure la acción; después, dos tiradas de Fatiga.' }],
  [/^reflejos-rapidos$/, { g: 'cuerpo', acc: 'Ante una sorpresa: dado de estrés + Rapidez; con 3 o más reacciona por instinto (tú dices qué acción).', reflejos: true }],
  // magia
  [/^mudo$/, { g: 'magia', lanzMago: -10, t: 'Un magus mudo lanza con −10 (se ignora con Magia Silenciosa).' }],
  [/^magia-metodica$/, { g: 'magia', bono: 3, cond: '+3 a los hechizos formulaicos si repite exactamente su método (gestos y voz).' }],
  [/^magia-ciclica-positiva$/, { g: 'magia', bono: 3, cond: '+3 a las Puntuaciones de Lanzamiento durante el periodo del ciclo (y al Laboratorio si cubre toda la estación).' }],
  [/^magia-ciclica-negativa$/, { g: 'magia', bono: -3, cond: '−3 a las Puntuaciones de Lanzamiento durante el periodo del ciclo (y al Laboratorio si cubre toda la estación).' }],
  [/^magia-silenciosa$/, { g: 'magia', cond: 'Voz tenue sin penalización y sin hablar solo −5; sin beneficio por voz firme (sí por voz atronadora). Dos veces: sin ninguna penalización.' }],
  [/^magia-discreta$/, { g: 'magia', cond: 'Sin penalización por no hacer gestos; sin beneficio por gestos normales (sí por exagerados).' }],
  [/^hechizos-lentos$/, { g: 'magia', cond: 'Tarda dos asaltos en lanzar hechizos formulaicos; los espontáneos también salvo lanzamiento rápido (un asalto).' }],
  [/^estimulo-vital$/, { g: 'magia', cond: 'Cada nivel de Fatiga gastado da +5 a la tirada de un hechizo formulaico (con riesgo de heridas si gasta más de los que tiene).' }],
  [/^magia-espontanea-debil$/, { g: 'magia', cond: 'Su Lanzamiento espontáneo siempre se divide entre cinco y el dado no se suma.' }],
  [/^magia-espontanea-dificil$/, { g: 'magia', cond: 'No lanza hechizos espontáneos sin cansarse.' }],
  [/^magia-debil$/, { g: 'magia', penDiv: 2, t: 'La Penetración de sus hechizos se divide entre dos (tras restar el nivel).' }],
  [/^parma-magica-defectuosa$/, { g: 'magia', cond: 'Su Parma Magica da la mitad de Resistencia Mágica contra una Forma concreta.' }],
  [/^resistencia-magica-limitada$/, { g: 'magia', cond: 'Sin bono de Forma a la Resistencia Mágica de una Forma concreta (y 0 si lo pillan sin la Parma Magica).' }],
  // edad
  [/^resistente-a-la-edad$/, { g: 'edad', sinVejez: true, t: 'Los puntos de envejecimiento no bajan sus Características: solo suman Decrepitud.' }],
  [/^envejecimiento-rapido$/, { g: 'edad', rapido: true, t: 'Envejece al doble: su edad efectiva sube dos años por año y tira dos veces al año.' }],
  // El Don (Magia Hermética): cómo lo notan los demás (el asistente «Magia Hermética» de la ficha tiene la tabla de primeras impresiones)
  [/^(el-)?don$|^the-gift$/, { g: 'social', cond: 'Quien lo nota desconfía y envidia: −3 a las tiradas y totales de relación social (también al enseñar o entrenar) y a negociar para cambiar su reacción. Los animales se asustan; un caballo lo tira. La Parma Magica lo anula entre magi.' }],
  [/^(el-)?don-silencioso$|^gentle-gift$/, { g: 'social', t: 'No afecta a las personas como El Don.' }],
  [/^(el-)?don-estridente$|^blatant-gift$/, { g: 'social', cond: 'Quien lo nota se vuelve hostil: −6 a las tiradas y totales de relación social y a negociar para cambiar su reacción; los animales lo ven como una amenaza.' }],
  // estudio
  [/^lector-perceptivo$/, { g: 'estudio', libro: 3, t: 'Estudiando con libros, los trata como de 3 niveles más de Calidad.' }],
  [/^bono-de-estudio$/, { g: 'estudio', cond: '+2 a la tirada al estudiar vis, o +2 a la Calidad de los textos que estudie (con el entorno que pide su puntuación del Arte).', visDado: 2, libroCond: 2 }],
  [/^experimentador$/, { g: 'estudio', visDado: 3, t: '+3 a la tirada al estudiar con vis en bruto.' }],
  [/^pedagogo$/, { g: 'estudio', escribe: 3, alumnos: 5, t: '+3 a la Calidad de los libros que escribe y +5 a los Totales de Avance de quien estudia con él.' }],
  [/^estudiante-competente$/, { g: 'estudio', ense: 5, t: '+5 a su Total de Avance cuando alguien le enseña.' }],
  [/^estudiante-mediocre$/, { g: 'estudio', ense: -3, libro: -3, t: '−3 a los Totales de Avance de enseñanza y de libros (mínimo 1).' }],
  [/^estudiante-aplicado$/, { g: 'estudio', labTexto: 6, t: '+6 a los Totales de Laboratorio al trabajar con textos de laboratorio ajenos.' }],
  [/^(estudio|estudiante)-independiente$|^independent-study$/, { g: 'estudio', avent: 3, practica: 2, t: '+3 a los PX de las aventuras y +2 a los de la Práctica.' }],
  [/^mal-estudiante$/, { g: 'estudio', labTexto: -6, t: '−6 a los Totales de Laboratorio al trabajar con textos de laboratorio ajenos.' }]
];

const clave = x => [tkey(x.n || ''), tkey(x.en || '')].filter(Boolean);
const NUM = ['ag', 'ini', 'ata', 'def', 'dan', 'iniLanz', 'libro', 'libroCond', 'visDado', 'escribe', 'alumnos', 'ense', 'labTexto', 'avent', 'practica'];
const ESTUDIO = ['libro', 'libroCond', 'visDado', 'escribe', 'alumnos', 'ense', 'labTexto', 'avent', 'practica'];
const COMBATE = ['ag', 'ini', 'ata', 'def', 'dan', 'iniLanz'];
const AUTO = COMBATE.concat(['tam', 'car', 'lanzMago', 'resiste', 'penDiv']);   // what is added to the figures by itself

/* all the effects of a sheet: { it: [{ n, clase, t, cond, acc }], ag, ini, ata, def, dan, tam, iniLanz, lanz, … } */
/* the magical effects on a character (pj.efectos, the «Efectos mágicos» tab: efectosmagicos.js) and what they change while they last */
const EF_COMBATE = [['ag', 'Aguante'], ['ini', 'Iniciativa'], ['ata', 'Ataque'], ['def', 'Defensa'], ['dan', 'Daño']];
const TAM_LIBRE = 1;
const nEf = v => { const n = Number(v); return isFinite(n) ? n : 0; };
const sgEf = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const efectosOf = pj => (Array.isArray(pj && pj.efectos) ? pj.efectos : []).filter(x => x && String(x.n || '').trim());
// «Fuerza +2, Aguante +3»: the figures and the rest (mas, afecta.js) of an effect
const modsTxt = m => afectaTxt(piezasDe(m));
/* the effects cast on its familiar (fam) are kept here, but they are not the character's */
const activos = pj => efectosOf(pj).filter(x => !x.fam && !agotado(x));   // a formulaic spell already spent no longer counts
/* the same spell cast again on the same one adds nothing: of each thing it changes, only the strongest casting counts; and of all the spells of Size, whatever their name,
   the one that enlarges the most and the one that shrinks the most. Only the Creo rituals (the perpetual effects) add up, in the Characteristics: one point each time, up
   to what the ritual can reach (efectosmagicos.js, conTope). [[efecto, [las piezas que cuentan]]] */
function cuentan(pj) {
  const L = activos(pj).map(x => [x, piezasDe(x.mods)]), mejor = new Map();
  const firma = (x, p) => (x.clase !== 'formulaico' && p.k.startsWith('car:') ? '' : (p.k === 'tam' ? '' : tkey(x.n)) + '|' + p.k + '|' + tkey(p.q || '') + '|' + Math.sign(nEf(p.v)));
  L.forEach(([x, P], i) => {
    const suma = {};
    P.forEach(p => { const f = firma(x, p); if (f) suma[f] = (suma[f] || 0) + Math.abs(nEf(p.v)); });
    Object.keys(suma).forEach(f => { if (!mejor.has(f) || suma[f] > mejor.get(f)[1]) mejor.set(f, [i, suma[f]]); });
  });
  return L.map(([x, P], i) => [x, P.filter(p => { const f = firma(x, p); return !f || mejor.get(f)[0] === i; })]);
}
// the effects that add nothing because of the above
const repetidos = pj => new Set(cuentan(pj).filter(([x, P]) => !P.length && piezasDe(x.mods).length).map(([x]) => x));
/* besides the figures: tam, the Size the magic gives; malus, the spells that take away the penalties of wounds and fatigue; eq, what they do to weapons, shield and armour;
   rasgo, the Personality Traits; hab, the Abilities ([{ k: clave, q, v, n: de dónde }]); est, the states without figures; mas, all the pieces together */
function modsEfectos(pj) {
  const out = { car: {}, ag: 0, ini: 0, ata: 0, def: 0, dan: 0, it: [], de: [], tam: 0, malus: [], eq: [], rasgo: [], hab: [], est: [], mas: [] };   // de: [[cifra, de dónde, cuánto]]
  const tm = { v: 0, n: [] };   // the Size of the spells under the house rule
  cuentan(pj).forEach(([x, piezas]) => {
    const txt = afectaTxt(piezas);
    if (!txt) return;
    let neto = 0;
    const car = (c, v) => { if (v) { out.car[c] = (out.car[c] || 0) + v; out.de.push(['car:' + c, x.n, v]); } };
    const nota = (g, cond, v) => out.it.push({ n: x.n, clase: v < 0 ? 'defecto' : 'virtud', t: '', cond: cond, acc: '', bono: v, g: g });   // a reminder: it counts only in those rolls
    piezas.forEach(p => {
      const v = nEf(p.v), q = String(p.q || '').trim();
      if (p.k.startsWith('car:')) { car(p.k.slice(4), v); neto += v; return; }
      if (EF_COMBATE.some(([k]) => k === p.k)) { out[p.k] += v; if (v) out.de.push([p.k, x.n, v]); neto += v; return; }
      out.mas.push(p);
      if (p.k === 'tam' && v) {
        out.tam += v; out.de.push(['tam', x.n, v]);
        if (p.libro) { car('Fuerza', 2 * v); car('Rapidez', -v); }   // the spells on beasts say it themselves: from the first point
        else { tm.v += v; if (!tm.n.includes(x.n)) tm.n.push(x.n); }
      } else if (p.k === 'malus') out.malus.push(x.n);
      else if (['arma', 'armax2', 'escudo', 'prot', 'peso'].includes(p.k)) out.eq.push({ k: p.k, q: q, v: v, n: x.n });
      else if (p.k === 'rasgo' && q) out.rasgo.push({ n: q, v: v, de: x.n });
      else if (p.k === 'est' && q) out.est.push({ t: q, de: x.n });
      else if (p.k === 'hab' && q) out.hab.push({ k: tkey(q), q: q, v: v, n: x.n });
      else if (p.k === 'tir' && q) nota(/herida|enfermedad|parto|moverse|esfor/i.test(q) ? 'cuerpo' : /vista|ver |o[ií]do|pensar|atenci/i.test(q) ? 'sentidos' : /influir|confianza|sospech|intimid|impresion/i.test(q) ? 'social' : 'otros', sg(v) + ' a las tiradas de ' + q + '.', v);
      else if (p.k === 'abs' && q) nota('cuerpo', sg(v) + ' al Aguante contra el daño de ' + q + '.', v);
    });
    out.it.push({ n: 'Efecto mágico: ' + x.n, clase: neto < 0 ? 'defecto' : 'virtud', t: txt + (x.dur ? ' (' + x.dur + ')' : '') + '.', cond: '', acc: '', bono: 0, sumado: true });   // already in the figures
  });
  // the house rule: one point (TAM_LIBRE), more or less, changes nothing; from the second on, each one gives +2 Strength and −1 Quickness (or the other way round)
  const pasa = homebrewOn('tamano-magico') ? Math.sign(tm.v) * Math.max(0, Math.abs(tm.v) - TAM_LIBRE) : 0;
  if (pasa) [['Fuerza', 2 * pasa], ['Rapidez', -pasa]].forEach(([c, v]) => { out.car[c] = (out.car[c] || 0) + v; out.de.push(['car:' + c, tm.n.join(' y ') + ' (Tamaño)', v]); });
  return out;
}
// what the spells add to an Ability, by its name ([suma, de dónde])
const habMagica = (pj, n) => { const L = modsEfectos(pj).hab.filter(x => x.k === tkey(n)); return { v: L.reduce((s, x) => s + x.v, 0), de: L.map(x => x.n) }; };
/* what the spells change of a creature, whose sheet has its totals already written: each Characteristic goes to the figures it is part of */
function magiaCriatura(pj) {
  const m = modsEfectos(pj), c = k => m.car[k] || 0, eq = k => m.eq.filter(p => p.k === k && !p.q).reduce((s, p) => s + p.v, 0);
  // x: only what comes from the Characteristics and the equipment (the direct bonuses are already in efectosDe); the rest, everything together
  const x = { ini: c('Rapidez'), ata: c('Destreza'), def: c('Rapidez') + eq('escudo'), dan: c('Fuerza') + eq('arma'), ag: c('Vitalidad') + eq('prot') };
  return { car: m.car, tam: m.tam, x: x, ini: m.ini + x.ini, ata: m.ata + x.ata, def: m.def + x.def, dan: m.dan + x.dan, ag: m.ag + x.ag };
}
/* the Personality Traits as they are now: [{ n, v, mag, de }], the sheet's with what the spells add (and the ones only a spell gives) */
function rasgosEf(pj) {
  const L = (Array.isArray(pj && pj.personalidad) ? pj.personalidad : []).filter(t => t && String(t.n || '').trim()).map(t => ({ n: String(t.n), v: nEf(t.v), mag: 0, de: [] }));
  modsEfectos(pj).rasgo.forEach(r => {
    let t = L.find(y => tkey(y.n) === tkey(r.n));
    if (!t) L.push(t = { n: r.n, v: 0, mag: 0, de: [] });
    t.mag += r.v; t.de.push(r.de);
  });
  return L.map(t => Object.assign(t, { v: t.v + t.mag }));
}
/* ---------- the animal shapes (Cambiapieles, Cambiaformas; saga/cambiaformas.js): while one is on (pj.formaActiva), the sheet is the character's and
   the animal's in one: the animal's Size, physical Characteristics, Soak and Virtues and Flaws; the character's mind, Abilities and everything else */
function formasOf(pj) { return Array.isArray(pj && pj.formas) ? pj.formas.filter(f => f && f.id && f.n) : []; }
function formaActiva(pj) { const id = pj && pj.formaActiva; return id ? formasOf(pj).find(f => f.id === id) || null : null; }
/* the same character in human shape */
const humano = pj => (pj && pj.formaActiva ? Object.assign({}, pj, { formaActiva: null }) : pj);
const delAnimal = f => (/^[aeiouáéíóú]?.*a$/i.test(f.n.split(' ')[0]) ? 'de la ' : 'del ') + f.n.toLowerCase();
/* what the shape adds to the Soak, [[name, value]]: without what the character already has by a Virtue of the same name (Duro is not taken twice) */
function formaAbs(pj, f) {
  const suyas = new Set((efectosDe(pj).de.ag || []).map(x => tkey(x[0])));
  return (Array.isArray(f && f.absorcion) ? f.absorcion : []).filter(x => Array.isArray(x) && nEf(x[1]) && !suyas.has(tkey(x[0]))).map(x => [String(x[0]), nEf(x[1])]);
}
function efectosDe(pj) {
  const r = { it: [], tam: null, car: {}, tamPor: [], carPor: {}, penDiv: 1, resiste: false, sinVejez: false, rapido: false, reflejos: false, furia: false, tieneFuria: false, lanz: 0, tamMag: 0, malus: [], eq: [], habMag: [], est: [], de: {} };
  NUM.forEach(k => { r[k] = 0; });
  // de: where each figure already added comes from, { ag: [[nombre, valor]], 'car:Fuerza': […], resiste: […] } (the sheet's «Ya sumado en las cifras»)
  const pon = (k, n, v) => { (r.de[k] = r.de[k] || []).push([n, v]); };
  if (!pj) return r;
  const mago = pj.tipo === 'Magus';
  // in an animal's shape: its Virtues and Flaws too (their figures are already in its own; only the rest counts), and those of the human body do not change it
  const fa = formaActiva(pj), suyas = new Set(), enForma = k => !!(fa && fa.car && fa.car[k] != null);
  const lista = (pj.virtudes || []).map(x => ['virtud', x]).concat((pj.defectos || []).map(x => ['defecto', x]))
    .concat(fa ? (fa.virtudes || []).map(x => ['virtud', x, true]).concat((fa.defectos || []).map(x => ['defecto', x, true])) : []);
  lista.forEach(([clase, x, animal]) => {
    if (!x || typeof x !== 'object') return;
    const ks = clave(x);
    const e = E.find(([re]) => ks.some(k => re.test(k)));
    if (!e || (animal && suyas.has(e))) return;
    suyas.add(e);
    let f = e[1];
    if (animal) { const g = {}; ['t', 'cond', 'acc', 'bono', 'g', 'resiste', 'furia', 'reflejos'].forEach(k => { if (f[k] != null) g[k] = f[k]; }); f = g; }
    else if (fa && ((f.tam != null && fa.tam != null) || (f.car && Object.keys(f.car).some(enForma)))) {
      const car = {}; Object.keys(f.car || {}).filter(k => !enForma(k)).forEach(k => { car[k] = f.car[k]; });
      f = Object.assign({}, f, { tam: fa.tam != null ? null : f.tam, car: car, t: 'No cuenta en esta forma: el Tamaño y el cuerpo son los ' + delAnimal(fa) + '.' });
    }
    const nombre = String(x.n || x.en || '').trim() + (x.obj ? ' (' + x.obj + ')' : '') + (animal ? ' (' + delAnimal(fa) + ')' : '');
    // estudio: a bonus or malus that only counts when studying (the seasons use it; the sheet's «Efectos en juego» leaves it out)
    // auto: what it does is already added to the figures (its t says just that); edad: it only counts when ageing (the seasons)
    r.it.push({ n: nombre, clase: clase, t: f.t || '', cond: f.cond || '', acc: f.acc || '', bono: f.bono || 0, vd: x, estudio: ESTUDIO.some(k => f[k]), g: f.g || 'otros', auto: AUTO.some(k => e[1][k] != null), edad: !!(f.sinVejez || f.rapido) });   // vd: the virtue or flaw, for its tags (virtudesficha.js)
    NUM.forEach(k => { if (f[k]) r[k] += f[k]; });
    COMBATE.forEach(k => { if (f[k]) pon(k, nombre, f[k]); });
    if (f.lanzMago && mago) { r.lanz += f.lanzMago; pon('lanz', nombre, f.lanzMago); }
    if (f.tam != null) { r.tam = (r.tam || 0) + f.tam; r.tamPor.push(nombre); pon('tam', nombre, f.tam); }
    if (f.car) Object.keys(f.car).forEach(k => { r.car[k] = (r.car[k] || 0) + f.car[k]; (r.carPor[k] = r.carPor[k] || []).push(nombre); pon('car:' + k, nombre, f.car[k]); });
    if (f.penDiv) { r.penDiv = Math.max(r.penDiv, f.penDiv); pon('penDiv', nombre, f.penDiv); }
    if (f.resiste) { r.resiste = true; pon('resiste', nombre, 0); }
    if (f.sinVejez) r.sinVejez = true;
    if (f.rapido) r.rapido = true;
    if (f.reflejos) r.reflejos = true;
    if (f.furia) {
      r.tieneFuria = true;
      if (pj.furia) { r.furia = true; r.ata += f.furia.ata; r.ag += f.furia.ag; r.def += f.furia.def; ['ata', 'ag', 'def'].forEach(k => pon(k, nombre, f.furia[k])); }
    }
  });
  const fl = pj.familiar && pj.familiar.lazos;
  if (fl) {
    const nf = pj.familiar.n ? ' (' + pj.familiar.n + ')' : '';
    if (fl.oro > 0) r.it.push({ n: 'Familiar: lazo de oro +' + fl.oro + nf, clase: 'virtud', t: 'Resta ' + fl.oro + ' a los dados de pifia al usar magia (siempre tira uno, al menos).', cond: '', acc: '', bono: 0, g: 'familiar' });
    if (fl.plata > 0) r.it.push({ n: 'Familiar: lazo de plata +' + fl.plata + nf, clase: 'virtud', t: 'Suma ' + fl.plata + ' a las tiradas de Rasgos de Personalidad y a la resistencia natural a la magia mental.', cond: '', acc: '', bono: 0, g: 'familiar' });
    // (its Aguante is already added; the sheet shows only the healing)
    if (fl.bronce > 0) { r.ag += Number(fl.bronce); pon('ag', 'lazo de bronce del familiar', Number(fl.bronce)); r.it.push({ n: 'Familiar: lazo de bronce +' + fl.bronce + nf, clase: 'virtud', t: 'Suma ' + fl.bronce + ' al Aguante, a la curación y al envejecimiento.', cond: '+' + fl.bronce + ' a las tiradas para recuperarse de las heridas.', acc: '', bono: Number(fl.bronce), g: 'familiar', auto: true }); }
  }
  if (r.lanz < 0 && r.it.some(x => /^magia silenciosa/i.test(x.n))) { r.lanz = 0; delete r.de.lanz; } // Magia Silenciosa cancels the penalty of the mute
  // the magical effects it has on now (the «Efectos mágicos» tab), as long as they last
  const mf = modsEfectos(pj);
  EF_COMBATE.forEach(([k]) => { r[k] += mf[k]; });
  Object.keys(mf.car).forEach(k => { r.car[k] = (r.car[k] || 0) + mf.car[k]; });
  mf.de.forEach(([k, n, v]) => pon(k, n, v));
  r.tamMag = mf.tam; r.malus = mf.malus; r.eq = mf.eq; r.habMag = mf.hab; r.est = mf.est;
  r.it.push(...mf.it);
  return r;
}
/* the size: what is written on the sheet plus what its Virtues and Flaws of size give (Grande +1, Enano −2…) and what the spells on it do */
function tamEf(pj) {
  const fa = formaActiva(pj), ef = efectosDe(pj);
  if (fa && fa.tam != null) return nEf(fa.tam) + ef.tamMag;   // in another shape, the animal's
  return (Number(pj && pj.tam) || 0) + (ef.tam || 0) + ef.tamMag;
}
/* Characteristics changed by Virtues and Flaws (Enano, Sangre de Gigantes): the sheet's score ± the change, never beyond ±6 */
function carEf(pj, car) {
  const d = efectosDe(pj).car, out = Object.assign({}, car);
  const fa = formaActiva(pj);   // (an animal's score has no such limits)
  Object.keys(d).forEach(k => { const v = Number(out[k]) || 0; out[k] = fa && fa.car && fa.car[k] != null ? v + d[k] : Math.max(-6, Math.min(6, v + d[k])); });
  return out;
}
/* the penalty of wounds and fatigue after Constitución Resistente: one point less (never below 0); under a spell that takes it away (Resistencia del berserker),
   none: the wounds and the fatigue are still marked, and they count again when it ends */
function ajustaMalus(pj, pen) {
  if (pen < 0 && modsEfectos(pj).malus.length) return 0;
  return pen < 0 && efectosDe(pj).resiste ? Math.min(0, pen + 1) : pen;
}
const hay = pj => efectosDe(pj).it.length > 0;
/* what the virtues add to a season's activity, for the hint of the form: «Lector Perceptivo: +3 a la Calidad…» */
function estudioTxt(pj, tipo) {
  const e = efectosDe(pj), out = [];
  const t = String(tipo || '');
  const por = (re) => e.it.filter(x => re.test(tkey(x.n)));
  if (/^Estudio: (summa|tractatus|textos)/.test(t)) {
    if (e.libro) out.push('libros: ' + sg(e.libro) + ' a la Calidad o al Total (' + e.it.filter(x => /lector|mediocre/.test(tkey(x.n))).map(x => x.n).join(', ') + ')');
    if (e.libroCond) out.push('Bono de Estudio: +' + e.libroCond + ' a la Calidad si el entorno lo permite');
  } else if (t === 'Estudio: vis') {
    if (e.visDado) out.push(sg(e.visDado) + ' a la tirada (' + por(/experimentador|bono-de-estudio/).map(x => x.n).join(', ') + ')');
  } else if (t === 'Enseñanza' || t === 'Entrenamiento' || t === 'Entrenar' || t === 'Aprender' || t === 'Enseñar') {
    if (e.ense) out.push('como alumno ' + sg(e.ense) + ' a su Total (' + por(/estudiante/).map(x => x.n).join(', ') + ')');
    if (e.alumnos) out.push('como maestro ' + sg(e.alumnos) + ' al Total del alumno (Pedagogo)');
  } else if (t === 'Práctica') {
    if (e.practica) out.push('+' + e.practica + ' px a la Práctica (' + por(/independ/).map(x => x.n).join(', ') + ')');
  } else if (/^Laboratorio: aprender/.test(t)) {
    if (e.labTexto) out.push(sg(e.labTexto) + ' al Total de Laboratorio con textos ajenos (' + por(/estudiante-aplicado|mal-estudiante/).map(x => x.n).join(', ') + ')');
  } else if (/^Escribir|^Copiar/.test(t)) {
    if (e.escribe) out.push('Pedagogo: +' + e.escribe + ' a la Calidad del libro que escribe');
  }
  const idioma = /^Estudio: (summa|tractatus|textos)/.test(t) ? ' Leer un libro pide el idioma a 4 y Artes Liberales.' : /^Escribir/.test(t) ? ' Escribir un libro pide el idioma a 5.' : '';
  return (out.length ? 'Por sus Virtudes y Defectos: ' + out.join('; ') + '.' : '') + idioma;
}
/* the advancement total of a student: a teacher's Pedagogo, the student's Competente / Mediocre (min. 1 after a Mediocre) */
function avanceEnsenado(alumno, maestro, px) {
  const a = efectosDe(alumno), m = efectosDe(maestro);
  let v = px + (a.ense > 0 ? a.ense : 0) + m.alumnos;
  if (a.ense < 0) v = Math.max(1, v + a.ense);
  return v;
}
/* the Total of a book: the reader's Lector Perceptivo (+3 to the Quality) and Estudiante Mediocre (−3, min. 1) */
function avanceLibro(pj, px) {
  const e = efectosDe(pj);
  let v = px + (e.libro > 0 ? e.libro : 0);
  if (e.libro < 0) v = Math.max(1, v + e.libro);
  return v;
}
const formaTxt = pj => { const f = formaActiva(pj); return f ? 'En forma de ' + f.n.toLowerCase() : ''; };

export { activos, formaTxt, EF_COMBATE, avanceEnsenado, avanceLibro, ajustaMalus, carEf, efectosDe, efectosOf, estudioTxt, delAnimal, formaAbs, formaActiva, formasOf, hay, humano, modsEfectos, habMagica, magiaCriatura, modsTxt, rasgosEf, repetidos, tamEf };
