/* Los poderes no herméticos que se lanzan desde la ficha (magiapropia.js los pinta y los tira). Cada poder:
   { id, n, ic, lib (libro y página), tiene(x), reino, ops, partes(v, x) → [[rótulo, número]], fd(v, x) → número o null, res(t, fd, v, x, ok) → { l: [líneas], pen, fat, vis }, … }
   - x: el personaje en la tirada (personaje(), abajo): car(característica), hab(Habilidad), mejor(expresión), virtud(clave), runa(nombre).
   - ops: lo que se elige. { k, l, op: [[valor, texto, detalle]], v } en fichas (op puede ser x => lista, para las Artes que tiene) · { k, l, num: true, v, min, max(v, x) } · { k, l, chk: true } · { k, l, txt: true };
     con si(v, x) solo sale a veces y con mas: true va en «Más opciones».
   - aura: false si el poder no es mágico (no suma el aura) · dado: false si no se tira · pif(v, x): dados de pifia de más · fatiga(v): niveles que cuesta siempre.
   - pen: true si el resultado tiene que penetrar la Resistencia Mágica: Total − Factor + Penetración × multiplicador (ArM5, p. 135).
   - penSola: la Penetración es solo Total − Factor · disena: { trad, btn, a(v), b(v), usa(v, nivel, diseño) }, su diseñador de generadormagia.js · carga(): lo que haya que traer antes.
   Las fórmulas son las de los libros que dice «lib», traducidos en Ayudas; aquí no hay ninguna propia. */
import { claveHab } from './iconos.js';
import { artLvl, claveTrad, habLevel, manaArt, numv, pjCar } from './rules.js';
import { tkey } from './state.js';
import { CON_REINO, PODERES_TRAD, RE_APARTE_TRAD, REINOS, techo, TIRADA_LIBRO, tradicionesDe, uno } from './magiapropiatrad.js';

/* las 24 runas del futhark (HMRE, pp. 143-151), con su signo */
export const RUNAS = { Ansuz: 'ᚨ', Berkanan: 'ᛒ', Dagaz: 'ᛞ', Ehwaz: 'ᛖ', Fehu: 'ᚠ', Gebo: 'ᚷ', Hagalaz: 'ᚺ', Isa: 'ᛁ', Jera: 'ᛃ', Kauno: 'ᚲ', Laguz: 'ᛚ', Mannaz: 'ᛗ', Naudiz: 'ᚾ', Ingwaz: 'ᛜ', Othila: 'ᛟ', Perth: 'ᛈ', Raido: 'ᚱ', Sowilo: 'ᛊ',
  Tiwaz: 'ᛏ', Thurisaz: 'ᚦ', Uruz: 'ᚢ', Wunjo: 'ᚹ', Ihwaz: 'ᛇ', Algiz: 'ᛉ' };
/* las Formas a las que hace referencia cada runa, la más propia primero, y con qué (párrafo «Como objetivo…» de cada una; HMRE, pp. 143-151): para usar las guías de
   hechizos herméticos como base. Dos son interpretación, porque el libro no les nombra ninguna: Gebo (cualquier objeto físico regalado) y Raido (carros, barcos, ruedas y arneses) */
export const FORMAS_RUNA = {
  Ansuz: [['Imaginem', 'sonidos'], ['Mentem', 'el habla'], ['Corpus', 'la boca'], ['Vim', 'seres sobrenaturales inteligentes']],
  Berkanan: [['Herbam', 'plantas'], ['Corpus', 'niños'], ['Animal', 'crías']],
  Dagaz: [['Imaginem', 'el paso del tiempo'], ['Ignem', 'luz del día']],
  Ehwaz: [['Animal', 'caballos y bestias de batalla']],
  Fehu: [['Animal', 'domésticos'], ['Terram', 'riquezas']],
  Gebo: [['Mentem', 'quien está en deuda'], ['Terram', 'objeto regalado'], ['Herbam', 'objeto regalado'], ['Animal', 'objeto regalado'], ['Aquam', 'objeto regalado']],
  Hagalaz: [['Auram', 'tormentas'], ['Aquam', 'frío, lluvia y granizo'], ['Terram', 'piedras lanzadas'], ['Herbam', 'flechas']],
  Isa: [['Aquam', 'hielo'], ['Ignem', 'temperatura'], ['Mentem', 'sentimientos fríos']],
  Jera: [['Herbam', 'cosechas'], ['Animal', 'ganado'], ['Corpus', 'salud']],
  Kauno: [['Ignem', 'fuego y calor'], ['Corpus', 'llagas y dolor'], ['Animal', 'llagas y dolor']],
  Laguz: [['Aquam', 'agua'], ['Animal', 'bajo el agua'], ['Herbam', 'bajo el agua']],
  Mannaz: [['Corpus', 'el cuerpo'], ['Mentem', 'la mente']],
  Naudiz: [['Mentem', 'desesperados'], ['Corpus', 'moribundos']],
  Ingwaz: [['Herbam', 'edificios'], ['Terram', 'edificios'], ['Corpus', 'familia y hogar']],
  Othila: [['Terram', 'tierras y posesiones']],
  Perth: [['Vim', 'vis, hechizos y poderes']],
  Raido: [['Herbam', 'carros, barcos y ruedas'], ['Animal', 'arneses']],
  Sowilo: [['Ignem', 'luz'], ['Vim', 'lo divino']],
  Tiwaz: [['Mentem', 'justicia y motivaciones']],
  Thurisaz: [['Vim', 'seres infernales'], ['Herbam', 'zarzas y madera que hiere']],
  Uruz: [['Animal', 'salvajes o mágicos'], ['Auram', 'lluvia y clima salvaje']],
  Wunjo: [['Mentem', 'emociones']],
  Ihwaz: [['Herbam', 'árboles y arcos'], ['Mentem', 'espíritus de los muertos'], ['Terram', 'tumbas']],
  Algiz: [['Animal', 'alces'], ['Corpus', 'la mano'], ['Herbam', 'hierba']]
};
/* las de unas runas juntas, sin repetir: [[Forma, 'con qué']]; primero las del objetivo */
export function formasDeRunas(runas) {
  const m = new Map();
  runas.forEach(r => (FORMAS_RUNA[r] || []).forEach(([f, q]) => { const y = m.get(f) || []; if (!y.includes(q)) y.push(q); m.set(f, y); }));
  return [...m].map(([f, q]) => [f, q.join('; ')]);
}

export function personaje(pj, c) {
  const car = pjCar(pj), vds = (pj.virtudes || []).filter(Boolean);
  const x = {
    pj, c, car: k => numv(car[k]), hab: n => habLevel(c, n), art: a => artLvl(numv(c.arts[a])) + manaArt(c, a),
    virtud: re => vds.some(v => re.test(tkey(v.n)) || re.test(tkey(v.en))),
    vdDe: re => vds.filter(v => re.test(tkey(v.n)) || re.test(tkey(v.en))),
    con: re => c.hab.some(h => h.xp > 0 && h.cat !== 'Reputaciones' && (re.test(tkey(h.n)) || re.test(claveTrad(h.n)))),
    // la mejor Habilidad cuyo nombre case: { n, v }
    mejor: re => c.hab.filter(h => h.cat !== 'Reputaciones' && re.test(tkey(h.n))).map(h => ({ n: h.n, v: habLevel(c, h.n) })).sort((a, b) => b.v - a.v)[0] || { n: '', v: 0 }
  };
  x.runa = n => x.hab('Runa: ' + n);
  x.magiaCtonica = x.virtud(/^(magia-ctonica-de-las-sorginak|chthonic-sorginak-magic)$/);
  return x;
}

const DESTINO = [[3, 'Lo ve a diario'], [6, 'Lo vio esta semana'], [9, 'Lo vio este año'], [12, 'Hace más de un año'], [15, 'Nunca', 'con conexión arcana o la ruta']];
const auram = x => ['Auram ÷ 5', techo(x.art('Auram'), 5)];
const TORMENTA = [[3, 'Local', '5 km'], [6, 'Provincial', '30 km'], [12, 'Nacional', '250 km']];
const VIS_TORMENTA = { 3: 1, 6: 2, 12: 4 };
const divina = x => x.con(/^(invocacion|pureza)$/);
const BLASFEMIA = { k: 'bla', l: 'Acción blasfema a sabiendas (+6)', chk: true, si: (v, x) => x.magiaCtonica };
const blasfemia = v => (v.bla ? [['Acción blasfema', 6]] : []);

/* ocultar u omitir el nombre y la descripción, con las Virtudes del vitki (HMRE, pp. 121-122): Runa hábil no penaliza, Runas sin nombre perdona el nombre, Runas secretas
   oculta sin penalización y omite con −5, y Runa dominada lo deja en la mitad */
const deLaRuna = (v, x, re) => x.vdDe(re).some(d => [v.r1, v.r2].filter(Boolean).some(r => tkey((d.obj || '') + ' ' + (d.nota || '')).split('-').includes(tkey(r))));
const SIN_NOMBRE = /^(runas-sin-nombre|nameless-runes)$/;
const runaDominada = (v, x) => deLaRuna(v, x, /^(runa-dominada|mastered-rune)$/);
export function penaRunas(v, x) {
  if (deLaRuna(v, x, /^(runa-habil|deft-rune)$/)) return 0;
  const p = (x.virtud(SIN_NOMBRE) ? 0 : Number(v.nom)) + (x.virtud(/^(runas-secretas|secret-runes)$/) ? Math.min(0, Number(v.des) + 5) : Number(v.des));
  return runaDominada(v, x) ? Math.trunc(p / 2) : p;
}
const bajaRuna = (v, x) => Math.min(...[v.r1, v.r2].filter(Boolean).map(x.runa));

export const PODERES = [
  /* ------------------------------------------------------------------ tempestiarios (El Tribunal de Iberia, pp. 302-303 y 310) */
  { id: 't-invocar', n: 'Invocar tormenta', ic: 'nube', hab: 'Tempestiario', lib: 'El Tribunal de Iberia, pp. 302-303', tiene: x => x.con(/^tempestiario$/),
    ops: [{ k: 'tam', l: 'Tamaño', op: TORMENTA, v: 3 }, { k: 'dur', l: 'Duración', op: [[3, 'Diámetro'], [6, 'Una hora'], [9, 'Solar'], [12, 'Lunar']], v: 3 }],
    partes: (v, x) => [['Comunicación', x.car('Comunicación')], ['Tempestiario', x.hab('Tempestiario')], auram(x)], fd: v => Number(v.tam) + Number(v.dur),
    coste: v => 'Vis Auram: ' + uno(VIS_TORMENTA[v.tam], 'peón', 'peones'),
    res: (t, fd, v, x, ok) => ({ l: ok ? ['Estalla en ' + fd + ' asaltos, centrada donde está. Ya es natural: no tiene que penetrar.'] : ['La tormenta no acude.'] }) },
  { id: 't-mover', n: 'Mover tormenta', ic: 'espiral', hab: 'Tempestiario', lib: 'El Tribunal de Iberia, p. 303', tiene: x => x.con(/^tempestiario$/), pen: true,
    ops: [{ k: 'tam', l: 'Tamaño', op: TORMENTA, v: 3 }],
    partes: (v, x) => [['Comunicación', x.car('Comunicación')], ['Tempestiario', x.hab('Tempestiario')], auram(x)], fd: v => Number(v.tam),
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'La mueve un kilómetro por Diámetro.' : 'La tormenta no se mueve.'] }) },
  { id: 't-viajar', n: 'Viajar en tormenta', ic: 'pajaro', hab: 'Tempestiario', lib: 'El Tribunal de Iberia, p. 303', tiene: x => x.con(/^tempestiario$/),
    ops: [{ k: 'qui', l: 'Quién viaja', op: [[12, 'Solo'], [15, 'Con otra persona', 'tocándola']], v: 12 }, { k: 'den', l: 'Está dentro de la tormenta (+3)', chk: true, v: true }],
    partes: (v, x) => [['Percepción', x.car('Percepción')], ['Tempestiario', x.hab('Tempestiario')], auram(x)].concat(v.den ? [['Dentro de la tormenta', 3]] : []), fd: v => Number(v.qui),
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Llega. Si no ve el destino, tiene que haber dicho antes la distancia y la dirección.' : 'No viaja.'] }) },
  { id: 't-atacar', n: 'Atacar con tormenta', ic: 'llama', hab: 'Tempestiario', lib: 'El Tribunal de Iberia, p. 303', tiene: x => x.con(/^tempestiario$/), pen: v => Number(v.at) === 12,
    ops: [{ k: 'at', l: 'Ataque', op: [[3, 'Diluvio', '30 m'], [6, 'Granizada', '30 m, daño +3'], [9, 'Desgaste', 'una estructura'], [12, 'Rayo', 'uno, daño +20']], v: 6 }],
    partes: (v, x) => [['Fuerza', x.car('Fuerza')], ['Tempestiario', x.hab('Tempestiario')]].concat(Number(v.at) === 12 ? [] : [['Precisión', x.hab('Precisión')]], [auram(x)]), fd: v => Number(v.at),
    res: (t, fd, v, x, ok) => ({ l: [!ok ? 'El ataque falla.' : { 3: 'Quien se mueva por la zona tira Destreza 6+ o se cae. Ignora la Resistencia Mágica.', 6: 'Todos sufren daño +3. Ignora la Resistencia Mágica.', 9: 'Los cimientos ceden; en roca o muy sólidos puede no tener efecto.', 12: 'Impacta sin tirar: daño +20 si penetra.' }[v.at]] }) },

  /* ------------------------------------------------------------------ saḥirs (El Tribunal de Iberia, pp. 297-299) */
  { id: 's-lugar', n: 'Estudiar al yinnī', ic: 'm-ojo-lampara', lib: 'El Tribunal de Iberia, p. 297', tiene: x => x.con(/^sihr$/), aura: false,
    ops: [{ k: 'que', l: 'Qué busca', op: [['pod', 'Su Poder'], ['cen', 'Su guarida y su forma', 'una hora']], v: 'pod' }, { k: 're', l: 'Reino que le supone', op: REINOS, v: 'mag', si: v => v.que === 'pod' }],
    partes: (v, x) => { const m = v.que === 'pod' ? x.mejor(CON_REINO[v.re]) : x.mejor(/^(con|conocimiento)-de-|^area-/); return [['Inteligencia', x.car('Inteligencia')], [m.n || (v.que === 'pod' ? 'Conocimiento del reino' : 'Conocimiento de área'), m.v]]; },
    fd: v => (v.que === 'pod' ? 9 : 6), res: (t, fd, v, x, ok) => ({ l: [ok ? (v.que === 'pod' ? 'Infiere la magnitud de su Poder.' : 'Descubre el centro de su poder, su forma y sus posibles poderes.') : 'No lo averigua; invocarlo a ciegas es peligroso.'] }) },
  { id: 's-invocar', n: 'Invocar al yinnī', ic: 'm-genio', hab: 'Siḥr', lib: 'El Tribunal de Iberia, pp. 297-298', tiene: x => x.con(/^sihr$/), pen: true,
    ops: [{ k: 'pod', l: 'Poder del yinnī', num: true, v: 10, min: 0 }, { k: 'q', l: 'Cuartos de hora de más', num: true, v: 0, min: 0 }],
    partes: (v, x) => [['Presencia', x.car('Presencia')], ['Siḥr', x.hab('Siḥr')]], fd: v => v.pod, pif: v => v.q, fatiga: v => v.q, penMas: v => 2 * v.q,
    coste: v => 'Vis de su Forma: ' + uno(techo(v.pod, 5), 'peón', 'peones') + ' (uno por magnitud)',
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Fuerza de la invocación: ' + (t - fd) + '. Si penetra, toma forma física y tiene que negociar.' : 'El yinnī no acude.'], pon: ok ? { 's-negociar': { fu: t - fd } } : null }) },
  { id: 's-negociar', n: 'Negociar', ic: 'm-pacto', lib: 'El Tribunal de Iberia, pp. 298-299', tiene: x => x.con(/^sihr$/), aura: false,
    ops: [{ k: 'fu', l: 'Fuerza de la invocación', num: true, v: 0 }, { k: 'te', l: 'Términos', op: [[-3, 'Una sola tarea'], [0, 'Un ámbito concreto'], [3, 'Haz lo que te diga']], v: 0 },
      { k: 'se', l: 'Servicio', op: [[-3, 'Un día'], [0, 'Una semana'], [3, 'Un mes'], [6, 'Una estación'], [9, 'Un año']], v: 0 },
      { k: 'ta', l: 'El saḥir hace a cambio', op: [[0, 'Nada'], [-3, 'Una tarea sencilla'], [-6, 'Una tarea complicada']], v: 0 }, { k: 'vis', l: 'Peones de vis de más (o de menos, en negativo)', num: true, v: 0, mas: true }],
    partes: (v, x) => [['Comunicación', x.car('Comunicación')], ['Regatear', x.hab('Regatear')], ['Fuerza de la invocación', v.fu]], fd: v => 18 + Number(v.te) + Number(v.se) + Number(v.ta) - 2 * v.vis,
    coste: (v, x) => 'Yinn a su servicio a la vez: ' + Math.max(1, x.hab('Liderazgo')),
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Hay acuerdo: la magia obliga a los dos a cumplirlo.' : 'No hay acuerdo y el yinnī puede irse.'] }) },

  /* ------------------------------------------------------------------ distaurnanja (El Tribunal de Iberia, pp. 277-278) */
  { id: 'd-abjurar', n: 'Abjuración', ic: 'm-palma', hab: 'Abjuración', lib: 'El Tribunal de Iberia, p. 277', tiene: x => x.con(/^abjuracion$/) && !divina(x), fatiga: () => 1,
    ops: [{ k: 'que', l: 'Contra', op: [['h', 'Un tipo de hechizo'], ['c', 'Criaturas de un reino']], v: 'h' }, { k: 'cu', l: 'Cuál', txt: true, ph: v => (v.que === 'h' ? 'fuego creado, mentes alteradas…' : 'infernales, feéricas…') },
      { k: 'niv', l: v => (v.que === 'h' ? 'Nivel del hechizo' : 'Poder de la criatura'), num: true, v: 15, min: 0 }, { k: 'ca', l: 'Lleva una conexión arcana (el total se dobla)', chk: true }],
    partes: (v, x) => [['Vitalidad', x.car('Vitalidad')], ['Abjuración', x.hab('Abjuración')], ['Penetración', x.hab('Penetración')]], por: v => (v.ca ? 2 : 1), fd: v => v.niv,
    coste: () => 'Solo una abjuración activa a la vez',
    res: (t, fd, v, x, ok) => ({ l: [(v.que === 'h' ? 'Anula hechizos de nivel ' + t + ' o menos.' : 'Afecta a criaturas de Poder ' + t + ' o menos; al golpear les quita ' + techo(t, 5) + ' de Poder para siempre.') + (ok ? '' : ' No basta: contra ' + fd + ' se destruye.'),
      'Penetración ' + t + ' y ' + t + ' puntos de Abjuración; gasta ' + (v.que === 'h' ? 'la magnitud del hechizo.' : 'el Poder de la criatura.')] }) },
  { id: 'd-atar', n: 'Atadura', ic: 'm-bolsa-candado', hab: 'Ataduras de Protección', lib: 'El Tribunal de Iberia, p. 278', tiene: x => x.con(/^ataduras-de-proteccion$/), fatiga: () => 1,
    ops: [{ k: 'que', l: 'Protege de', op: [['m', 'Magia o criaturas'], ['o', 'Algo natural', 'fuego, metal, lobos…']], v: 'm' }, { k: 'cu', l: 'Cuál', txt: true, ph: v => (v.que === 'm' ? 'demonios, mal de ojo…' : 'armas de metal, fuego mundano…') },
      { k: 'niv', l: v => (v.que === 'm' ? 'Penetración del hechizo o Poder' : 'Nivel de la protección de Rego equivalente'), num: true, v: 15, min: 0 }, { k: 'vis', l: 'Peones de vis (+2 cada uno)', num: true, v: 0, min: 0, max: (v, x) => techo(x.hab('Ataduras de Protección'), 2) },
      { k: 'ca', l: 'Lleva una conexión arcana (el total se dobla)', chk: true }],
    partes: (v, x) => [['Vitalidad', x.car('Vitalidad')], ['Ataduras de Protección', x.hab('Ataduras de Protección')]].concat(v.vis ? [['Vis', 2 * v.vis]] : []), por: v => (v.ca ? 2 : 1), mas: (v, x) => (v.que === 'm' ? x.hab('Penetración') : 0), fd: v => v.niv,
    coste: (v, x) => 'Ataduras activas a la vez: ' + techo(x.hab('Ataduras de Protección'), 5),
    res: (t, fd, v, x, ok) => ({ l: [(v.que === 'm' ? 'Protege de efectos con penetración de ' + t + ' o menos y de criaturas de Poder ' + t + ' o menos.' : 'Vale como una protección de Rego lanzada con un total de ' + t + '.') + (ok ? '' : ' No basta contra ' + fd + '.')] }) },

  /* ------------------------------------------------------------------ sorginak (Faith & Flame, pp. 93-96) y brujas rurales (HMRE, p. 43) */
  { id: 'o-ojo', n: 'Mal de Ojo', ic: 'm-mal-ojo', hab: 'Mal de Ojo', lib: 'Faith & Flame, pp. 94-95', tiene: x => x.con(/^mal-de-ojo$/), pen: true,
    ops: [{ k: 'gra', l: 'Gravedad', op: [[6, 'Menor'], [12, 'Seria'], [18, 'Mayor'], [24, 'Crítica'], [30, 'Terminal']], v: 6 },
      { k: 'dur', l: 'Duración', op: [[0, 'Un momento'], [3, 'Una hora', 'o condición simple'], [6, 'Un día', 'o condición menor'], [9, 'Una luna', 'o moderada'], [12, 'Una estación', 'o mayor'], [15, 'Un año', 'o extrema']], v: 3 },
      { k: 'ret', l: 'Empieza en', op: [[12, 'Un momento'], [9, 'Una hora'], [6, 'Un día'], [3, 'Una semana'], [0, 'Un mes'], [-3, 'Una estación'], [-6, 'Un año'], [-9, 'Una generación'], [-12, 'Toda una vida']], v: 0 },
      { k: 'met', l: 'Cómo', op: [['enc', 'Encantamiento', 'lo mira o lo toca, y la oye'], ['fet', 'Fetiche', 'una estación, a distancia'], ['los', 'Los dos', '+1 al multiplicador']], v: 'enc' }, BLASFEMIA],
    partes: (v, x) => [['Comunicación', x.car('Comunicación')], ['Mal de Ojo', x.hab('Mal de Ojo')]].concat(blasfemia(v)), fd: v => Math.max(0, Number(v.gra) + Number(v.dur) + Number(v.ret)), mult: v => (v.met === 'los' ? 1 : 0),
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'El maleficio prende si penetra.' : 'El maleficio no surte efecto.'] }) },
  { id: 'o-extasis', n: 'Salir del cuerpo', ic: 'm-alma-fuera', hab: 'Magia Extática', lib: 'Faith & Flame, pp. 93-96', tiene: x => x.con(/^magia-extatica$/),
    ops: [BLASFEMIA], partes: (v, x) => [['Vitalidad', x.car('Vitalidad')], ['Magia Extática', x.hab('Magia Extática')]].concat(blasfemia(v)), fd: () => 12, coste: () => 'Solo durante el akelarre',
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Vaga ' + uno(1 + Math.floor((t - fd) / 3), 'hora', 'horas') + ', con Clarividencia ' + x.hab('Magia Extática') + '. Su cuerpo parece muerto.' : 'No sale de su cuerpo.'] }) },
  { id: 'o-mover', n: 'Ir a un lugar', ic: 'm-bota-alada', lib: 'Faith & Flame, pp. 93-96', tiene: x => x.con(/^magia-extatica$/), aura: false,
    ops: [{ k: 'des', l: 'El destino', op: DESTINO, v: 3 }], partes: (v, x) => [['Vitalidad', x.car('Vitalidad')], ['Atletismo', x.hab('Atletismo')]], fd: v => Number(v.des),
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Llega, como espíritu.' : 'No llega.'] }) },
  { id: 'o-tangible', n: 'Hacerse tangible', ic: 'm-mano-difusa', lib: 'Faith & Flame, pp. 93-96', tiene: x => x.con(/^magia-extatica$/), aura: false,
    ops: [], partes: (v, x) => [['Vitalidad', x.car('Vitalidad')], ['Concentración', x.hab('Concentración')]], fd: () => 12, res: (t, fd, v, x, ok) => ({ l: [ok ? 'Toma cuerpo: ahora la daña lo que dañaría a su cuerpo.' : 'Sigue intangible.'] }) },
  { id: 'o-volar', n: 'Volar', ic: 'm-escoba', hab: 'Vuelo', lib: 'Magia Limítrofe (HMRE), p. 43', tiene: x => x.con(/^vuelo$/), fatiga: v => (v.met === 'fet' ? 1 : 0), fatPifia: true, largo: true,
    ops: [{ k: 'met', l: 'Método', op: [['fet', 'Fetiche', '1 nivel de Fatiga'], ['poc', 'Poción', 'sin Fatiga']], v: 'fet' }, BLASFEMIA],
    partes: (v, x) => [['Vitalidad', x.car('Vitalidad')], ['Vuelo', x.hab('Vuelo')]].concat(blasfemia(v)), fd: () => 9,
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Vuela hasta ' + uno(x.hab('Vuelo'), 'hora', 'horas') + ', al galope de un caballo; se acaba al tocar suelo.' : 'No despega.'] }) },

  /* ------------------------------------------------------------------ vitkir (Magia Limítrofe, HMRE, pp. 138-143) */
  { id: 'r-runas', n: 'Lanzar runas', ic: 'm-piedra-runica', hab: 'Magia Rúnica', lib: 'Magia Limítrofe (HMRE), pp. 142-143', tiene: x => x.con(/^runa-/), pen: true, runas: true,
    ops: [{ k: 'nom', l: 'Su nombre en las runas', op: [[0, 'Escrito'], [-2, 'Oculto', '−2'], [-5, 'Omitido', '−5']], v: 0, si: (v, x) => !x.virtud(SIN_NOMBRE) },
      { k: 'des', l: 'La descripción', op: [[0, 'Escrita'], [-5, 'Oculta', '−5'], [-10, 'Omitida', '−10']], v: 0 },
      { k: 'esf', l: 'Esfuerzo extra: el doble de tiempo (+1)', chk: true }, { k: 'enf', l: 'Énfasis en una runa (+1)', chk: true, si: v => !Number(v.nom) && !Number(v.des) },
      { k: 'foc', l: 'El material y el efecto entran en su Focus (la runa se dobla)', chk: true, si: (v, x) => x.virtud(/^(focus-(mayor|menor)-en-runa|(major|minor)-rune-focus)$/) },
      { k: 'vis', l: 'Peones de vis (+2 y un dado de pifia)', num: true, v: 0, min: 0, max: (v, x) => bajaRuna(v, x) }],
    partes: (v, x) => { const b = bajaRuna(v, x), p = penaRunas(v, x);
      return [['Vitalidad', x.car('Vitalidad')], [v.r2 && x.runa(v.r2) < x.runa(v.r1) ? v.r2 : v.r1, b]].concat(v.foc ? [['Focus', b]] : [], p ? [['Oculto u omitido', p]] : [], v.esf ? [['Esfuerzo', 1]] : [], v.enf && !Number(v.nom) && !Number(v.des) ? [['Énfasis', 1]] : [], v.vis ? [['Vis', 2 * v.vis]] : []); },
    fd: v => v.niv, pif: (v, x) => v.vis - (runaDominada(v, x) ? 3 : 0),
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Las runas actúan mientras sigan intactas.' : t >= fd - 10 ? 'Las runas actúan, pero pierde un nivel de Fatiga.' : 'No se lanza y pierde un nivel de Fatiga.'].concat(fd >= 30 && t >= fd - 10 ? ['Nivel 30 o más: el objetivo puede ganar Informidad.'] : []), fat: ok ? 0 : 1, sale: t >= fd - 10 }) },

  /* ------------------------------------------------------------------ caminantes nocturnos (Magia Limítrofe, HMRE, pp. 118-126) */
  { id: 'c-viajar', n: 'Extraviarse y viajar', ic: 'm-senda-luna', lib: 'Magia Limítrofe (HMRE), pp. 120-121', tiene: x => x.virtud(/^(caminante-nocturno|nightwalker)$/), largo: true, aura: false, fatiga: v => Number(v.tie) + (v.hab ? 1 : 0), fatAl: 'al volver',
    ops: [{ k: 'des', l: 'El destino', op: DESTINO, v: 3 }, { k: 'tie', l: 'Cuánto tiempo', op: [[1, 'Una hora', '1 de Fatiga'], [2, 'Toda la noche', '2 de Fatiga']], v: 1 }, { k: 'obj', l: 'Objetos ajenos a su tradición (+3 cada uno)', num: true, v: 0, min: 0 },
      { k: 'hab', l: 'Habla en forma corpórea (1 de Fatiga más)', chk: true }],
    partes: (v, x) => [['Vitalidad', x.car('Vitalidad')], ['Atletismo', x.hab('Atletismo')]], fd: v => Number(v.des) + 3 * v.obj,
    coste: (v, x) => 'Entrar en trance: ' + uno(Math.max(1, 10 - x.hab('Concentración')), 'minuto', 'minutos'),
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Llega casi al instante. Su cuerpo parece muerto.' : 'Despierta agotado; puede repetirlo una vez, con mejor información.'] }) },
  { id: 'c-llevar', n: 'Sacar a otro', ic: 'm-fantasmas', lib: 'Magia Limítrofe (HMRE), pp. 121-122', tiene: x => x.virtud(/^(caminante-nocturno|nightwalker)$/), aura: false,
    ops: [{ k: 'com', l: 'Cómo', op: [['a', 'Sin moverse del sitio'], ['v', 'Para viajar con él', 'el viaje +3']], v: 'a' }, { k: 'des', l: 'El destino', op: DESTINO, v: 3, si: v => v.com === 'v' }],
    partes: (v, x) => [['Vitalidad', x.car('Vitalidad')], ['Liderazgo', x.hab('Liderazgo')]], fd: v => (v.com === 'a' ? 3 : Number(v.des) + 3), coste: () => 'Solo con voluntarios',
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Su espíritu sale con el suyo.' : v.com === 'a' ? 'No sale; sin daño.' : 'Queda sin guía: Vitalidad + Atletismo cada hora para volver.'] }) },
  { id: 'c-cambiar', n: 'Cambiar de forma', ic: 'm-hombre-lobo', lib: 'Magia Limítrofe (HMRE), p. 120', tiene: x => x.virtud(/^(caminante-nocturno|nightwalker)$/), aura: false,
    ops: [], partes: (v, x) => [['Vitalidad', x.car('Vitalidad')], ['Concentración', x.hab('Concentración')]], fd: () => 15, coste: () => 'En combate; fuera de él, sin tirada',
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Cambia en tres asaltos: corpóreo o inmaterial, humano o animal.' : 'No cambia.'] }) },
  { id: 'c-fantasmas', n: 'Tratar con fantasmas', ic: 'm-fantasma-farol', lib: 'Magia Limítrofe (HMRE), pp. 125-126', tiene: x => x.virtud(/^(caminante-nocturno|nightwalker)$/), aura: false,
    ops: [{ k: 'que', l: 'Qué', op: [['i', 'Intimidarlo', '6 + su Valiente'], ['3', 'Preguntar sí o no'], ['6', 'Preguntar', 'una frase'], ['9', 'Preguntar', 'hasta seis frases']], v: 'i' },
      { k: 'como', l: 'Con', op: [['l', 'Liderazgo', 'amenaza'], ['e', 'Encanto', 'halago']], v: 'l', si: v => v.que !== 'i' }, { k: 'va', l: 'Valiente del fantasma', num: true, v: 0, si: v => v.que === 'i' },
      { k: 'ali', l: 'Aliados suyos de más', num: true, v: 0, min: 0, mas: true, si: v => v.que === 'i' }, { k: 'fan', l: 'Fantasmas de más', num: true, v: 0, min: 0, mas: true, si: v => v.que === 'i' }],
    partes: (v, x) => [['Presencia', x.car('Presencia')], v.que === 'i' || v.como === 'l' ? ['Liderazgo', x.hab('Liderazgo')] : ['Encanto', x.hab('Encanto')]].concat(v.que === 'i' && v.ali ? [['Aliados', v.ali]] : []), fd: v => (v.que === 'i' ? 6 + v.va + v.fan : Number(v.que)),
    res: (t, fd, v, x, ok) => ({ l: [v.que === 'i' ? (ok ? 'El fantasma cede.' : 'No se amilana.') : (ok ? 'Contesta. Una pregunta por fantasma y noche.' : 'No contesta.')] }) },
  { id: 'c-recordar', n: 'Hablar en sueños', ic: 'm-voz-suenos', lib: 'Magia Limítrofe (HMRE), p. 121', tiene: x => x.virtud(/^(caminante-nocturno|nightwalker)$/), aura: false,
    ops: [], partes: (v, x) => [['Inteligencia', x.car('Inteligencia')], ['Concentración', x.hab('Concentración')]], fd: () => 12, res: (t, fd, v, x, ok) => ({ l: [ok ? 'Recuerda la conversación.' : 'Solo quedan imágenes sueltas.'] }) },

  /* ------------------------------------------------------------------ poderes sueltos */
  { id: 'e-robar', n: 'Robar una emoción', ic: 'm-robar-corazon', hab: 'Robo de emociones', lib: 'Guardians of the Forests, p. 40', reino: 'feerica', tiene: x => x.con(/^robo-de-emociones$/), pen: true,
    ops: [{ k: 'cu', l: 'Emoción', txt: true, ph: () => 'ira, celos, alegría…' }, { k: 'ras', l: 'Rasgo de Personalidad del objetivo', num: true, v: 0 }, { k: 'ver', l: 'Es amor o amistad verdaderos (+3)', chk: true }],
    partes: (v, x) => [['Presencia', x.car('Presencia')], ['Robo de emociones', x.hab('Robo de emociones')]], fd: v => 6 + v.ras + (v.ver ? 3 : 0), coste: () => 'La fe verdadera no se puede robar',
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Se la quita. Tocando a otro, se la pasa con la misma intensidad.' : 'No se la quita.'] }) },
  { id: 'm-musica', n: 'Música Encantada', ic: 'm-laud', hab: 'Música Encantada', lib: 'Ars Magica 5, «Habilidades»', tiene: x => x.con(/^musica-encantada$/), pen: true,
    ops: [{ k: 'ef', l: 'Efecto', op: [[9, 'Calmar'], [12, 'Enamorar'], [15, 'Amotinar'], [24, 'Conmover al Diablo']], v: 9 }, { k: 'fd', l: 'Otro factor de dificultad', num: true, v: 0, min: 0, mas: true }],
    partes: (v, x) => [['Comunicación', x.car('Comunicación')], ['Música Encantada', x.hab('Música Encantada')]], fd: v => v.fd || Number(v.ef), coste: () => 'Si pifia la tirada de música, no hay efecto',
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'La música los mueve. Con letra, solo a quien la entienda.' : 'No los conmueve.'] }), malo: 'Provoca una emoción no deseada.' },
  { id: 'i-suenos', n: 'Interpretar un sueño', ic: 'm-sueno', hab: 'Interpretación de Sueños', lib: 'Realms of Power: The Divine, pp. 137-138', reino: 'divina', tiene: x => x.con(/^interpretacion-de-suenos$/), pen: true, disena: { trad: 'sueno', btn: 'Diseñar la visión', a: () => 'Intellego', b: () => 'Mentem', usa: (v, n, d) => { v.niv = n; if (d.n) v.cu = d.n; } },
    ops: [{ k: 'cu', l: 'La pregunta', txt: true, ph: () => 'qué quiere saber' }, { k: 'niv', l: 'Nivel del Intellego equivalente', num: true, v: 10, min: 1 }],
    partes: (v, x) => [['Inteligencia', x.car('Inteligencia')], ['Interpretación de Sueños', x.hab('Interpretación de Sueños')]].concat(x.hab('Augurios') ? [['Premoniciones', x.hab('Augurios')]] : []), fd: v => v.niv,
    coste: (v, x) => 'Al despertar, medita ' + uno(Math.max(1, 6 - x.hab('Interpretación de Sueños')), 'hora', 'horas'), res: (t, fd, v, x, ok) => ({ l: [ok ? 'El sueño responde.' : 'El sueño calla.'] }) },
  { id: 'q-callados', n: 'Hablar con los que Callan', ic: 'm-piedra-rostro', lib: 'Casas de Hermes: Cultos Mistéricos, «Hablar con los que Callan»', tiene: x => x.virtud(/^(hablar-con-los-que-callan|speech-with-the-silent)$/), aura: false,
    ops: [{ k: 'que', l: 'Qué le pide', op: [[0, 'Hablar', 'sin tirada'], [9, 'Un favor o información'], [12, 'Un gran esfuerzo', 'lo fija el narrador']], v: 9 }, { k: 'fd', l: 'Factor que fija el narrador', num: true, v: 15, min: 10, si: v => Number(v.que) === 12 }],
    partes: (v, x) => (Number(v.que) ? [['Presencia', x.car('Presencia')], ['Encanto', x.hab('Encanto')]] : []), fd: v => (Number(v.que) === 12 ? v.fd : Number(v.que) || null), sinDado: v => !Number(v.que),
    coste: () => 'Cosas de un solo elemento; las hechas a mano, de una pieza y menos de 1,8 m · Penetración 0', texto: () => ['Habla con el espíritu de la piedra, el agua o el metal, y le entiende.'],
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'El espíritu accede.' : 'El espíritu no quiere.'] }) },
  { id: 'a-abejas', n: 'Mandar a las abejas', ic: 'm-abeja', lib: 'The Lion and the Lily, p. 75', tiene: x => x.virtud(/^(rey-abeja|bee-king)$/), aura: false,
    ops: [{ k: 'que', l: 'La orden', op: [['s', 'De una frase', 'de viva voz'], ['c', 'Compleja', 'una abeja en la lengua'], ['a', 'Atacar', 'daño +10 por asalto']], v: 's' }],
    partes: () => [], fd: () => null, sinDado: () => true, coste: () => 'Penetración 50',
    texto: v => [{ s: 'Obedecen a la voz hasta que dé la contraorden, aunque les cueste la vida.', c: 'La abeja lleva el mensaje a la colmena y él entiende su respuesta.', a: 'El enjambre causa +10 de Daño cada asalto, sin tirar; se resiste con el Aguante. Cuenta como entorno, no como un grupo de combate.' }[v.que]] },
  { id: 'v-vista', n: 'Segunda vista', ic: 'm-tercer-ojo', hab: 'Segunda vista', lib: 'Ars Magica 5, «Habilidades»', tiene: x => x.con(/^(segunda-vista|clarividencia)$/),
    ops: [{ k: 'que', l: 'Qué mira', op: [['i', 'Algo invisible'], ['d', 'Un disfraz']], v: 'i' }, { k: 'mag', l: 'Magnitud del hechizo', num: true, v: 3, min: 0, si: v => v.que === 'd' }],
    partes: (v, x) => [['Percepción', x.car('Percepción')], ['Segunda vista', x.hab('Segunda vista')]], fd: v => (v.que === 'i' ? 9 : 6 + v.mag), coste: () => 'La Resistencia Mágica no la estorba',
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Lo ve como es.' : 'No nota nada.'] }) },
  { id: 'v-santo', n: 'Sentir lo santo y lo profano', ic: 'm-alas-bien-mal', hab: 'Sentir lo santo y lo profano', lib: 'Ars Magica 5, «Habilidades»', reino: 'divina', tiene: x => x.con(/^(sentir-lo-santo-y-lo-profano|sentir-el-bien-y-el-mal)$/), pen: true,
    ops: [{ k: 'que', l: 'Dónde', op: [[9, 'Un lugar'], [15, 'Una persona u objeto']], v: 9 }], partes: (v, x) => [['Percepción', x.car('Percepción')], ['Sentir lo santo y lo profano', x.hab('Sentir lo santo y lo profano')]], fd: v => Number(v.que),
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Siente si hay Bien o Mal. A un demonio que se oculta hay que penetrarle.' : 'No siente nada.'] }) },
  { id: 'v-augurios', n: 'Premoniciones', ic: 'm-cuervo', hab: 'Augurios', lib: 'Ars Magica 5, «Habilidades»', tiene: x => x.con(/^(augurios|premoniciones)$/),
    ops: [{ k: 'que', l: 'El peligro', op: [[3, 'Mortal, ahora'], [9, 'Mortal, en una semana'], [15, 'Leve, ahora']], v: 3 }, { k: 'fd', l: 'Otro factor de dificultad', num: true, v: 0, min: 0, mas: true }],
    partes: (v, x) => [['Percepción', x.car('Percepción')], ['Premoniciones', x.hab('Augurios')]], fd: v => v.fd || Number(v.que),
    res: (t, fd, v, x, ok) => ({ l: [t >= fd + 3 ? 'Lo presiente e intuye qué clase de peligro es.' : ok ? 'Presiente que algo va mal.' : 'No nota nada.'] }) },
  /* los de las tradiciones con Artes propias y los demás reinos (magiapropiatrad.js) */
  ...PODERES_TRAD
];

/* las Habilidades Sobrenaturales que ya se usan en otra parte de la ficha (Maleficia, Milagros) o no se tiran solas */
const RE_APARTE = /^(encantamiento|libertinaje|diableria|consumicion|corrupcion|maldicion|fantasma|psicomaquia|efusion|abjuracion.*|bendicion|maldecir|ceremonia.*|magia-ctonica|magia-sagrada|intervencion|invocacion|meditacion|pureza|trascendencia|comprension|maravillas|ayuda-del-santo|ars-notoria|conjuracion|runa-.*|magia-runica|tempestiario|sihr|ataduras-de-proteccion|mal-de-ojo|magia-extatica|vuelo|robo-de-emociones|musica-encantada|interpretacion-de-suenos|segunda-vista|clarividencia|sentir-lo-santo-y-lo-profano|sentir-el-bien-y-el-mal|augurios|premoniciones)$/;
export const otras = c => c.hab.filter(h => h.xp > 0 && h.cat === 'Sobrenaturales' && !RE_APARTE.test(tkey(h.n)) && !RE_APARTE_TRAD.test(claveTrad(h.n)));
const CARS = ['Inteligencia', 'Percepción', 'Fuerza', 'Vitalidad', 'Presencia', 'Comunicación', 'Destreza', 'Rapidez'];
/* cualquier otra Habilidad Sobrenatural: su Característica y los factores de dificultad que da su libro (data/habilidades.json); lo que el libro no fija se elige */
const IC_GENERICO = [[/^zahori/, 'm-horquilla-agua'], [/^silbo/, 'm-soplo'], [/^persona$/, 'm-mascaras'], [/^invocar-animales/, 'm-cuerno-pajaro'], [/^bestia-interior/, 'm-piel-lobo'], [/^cambiaformas/, 'm-hombre-lobo'],
  [/^herb/, 'm-caldero'], [/^fertilidad/, 'm-setas'], [/^sensibilidad/, 'm-lupa'], [/^destierro/, 'm-palma'], [/^magia-ctonica/, 'm-circulo-vela'], [/^ayuda-del-santo/, 'm-oracion']];
export function generico(hab, e0) {
  const e = Object.assign({}, e0, TIRADA_LIBRO[tkey(hab)]);
  const fds = (e.df || []).filter(d => Number.isFinite(Number(d[1]))), car = CARS.find(k => String(e.car || '').startsWith(k)) || '';
  return { id: 'g-' + tkey(hab), n: hab, ic: (IC_GENERICO.find(y => y[0].test(tkey(hab))) || [])[1] || claveHab(hab, 'Sobrenaturales'), hab, lib: e.lib || 'Ars Magica 5, «Habilidades»', tiene: () => true, pen: true, generico: true,
    ops: [car ? null : { k: 'car', l: 'Característica', op: CARS.map(k => [k, k]), v: 'Presencia' }, fds.length ? { k: 'fd0', l: 'Para', op: fds.map(d => [Number(d[1]), d[0]]).filter((d, i, L) => L.findIndex(y => y[0] === d[0]) === i), v: Number(fds[0][1]) } : null,
      { k: 'fd', l: fds.length ? 'Otro factor de dificultad' : 'Factor de dificultad', num: true, v: fds.length ? 0 : 9, min: 0, mas: fds.length > 0 }].filter(Boolean),
    partes: (v, x) => [[car || v.car, x.car(car || v.car)], [hab, x.hab(hab)]], fd: v => v.fd || Number(v.fd0) || 0, res: (t, fd, v, x, ok) => ({ l: [ok ? 'Lo consigue.' : 'No lo consigue.'] }) };
}

export const poderesDe = (pj, c) => { const x = personaje(pj, c); return PODERES.filter(p => p.tiene(x)); };
/* ¿tiene algo que lanzar aquí? (la pestaña «Magia» sale con esto) */
export const tieneMagiaPropia = (pj, c) => poderesDe(pj, c).length > 0 || otras(c).length > 0 || tradicionesDe(personaje(pj, c)).length > 0;

/* lo que se elige, con lo que falte por defecto y dentro de sus límites */
export function valores(p, v0, x) {
  const v = Object.assign({}, v0);
  p.ops.forEach(o => { if (v[o.k] == null) v[o.k] = o.v != null ? o.v : o.chk ? false : o.txt ? '' : 0; });
  // las fichas que dependen del personaje (op es una función): si lo elegido no está entre ellas, la primera que puntúe
  p.ops.forEach(o => { if (typeof o.op !== 'function') return; const L = o.op(x); if (L.length && !L.some(y => String(y[0]) === String(v[o.k]) && (v0 && v0[o.k] != null || typeof y[2] !== 'number' || y[2] > 0))) v[o.k] = (L.find(y => y[2] > 0) || L[0])[0]; });
  p.ops.forEach(o => {
    if (o.si && !o.si(v, x) && (o.chk || o.num || (p.runas && o.k === 'nom'))) v[o.k] = o.chk ? false : o.k === 'nom' ? 0 : o.v || 0;
    if (o.num) { v[o.k] = Math.round(numv(v[o.k])); if (o.min != null) v[o.k] = Math.max(o.min, v[o.k]); if (o.max) v[o.k] = Math.min(v[o.k], Math.max(0, o.max(v, x))); }
  });
  return v;
}
/* la suma sin el dado y el factor. a: { aura, malus, mod } → { partes, base, por, mas, fd } */
export function suma(p, v, x, a) {
  const partes = p.partes(v, x).concat(p.aura === false || !a.aura ? [] : [['Aura', a.aura]], a.malus ? [['Heridas y fatiga', a.malus]] : [], a.mod ? [['Otros', a.mod]] : []);
  return { partes, base: partes.reduce((s, z) => s + z[1], 0), por: p.por ? p.por(v, x) : 1, mas: p.mas && typeof p.mas === 'function' ? p.mas(v, x) : 0, fd: p.fd(v, x) };
}
/* las mitades y los quintos se redondean hacia arriba, como todo en Ars Magica 5 */
export const entero = n => Math.ceil(Math.round(n * 1000) / 1000);
/* el dado que hace falta para llegar al factor */
export const dadoQueFalta = s => Math.floor((s.fd - s.mas - 1) / s.por + 1e-9) + 1 - s.base;
/* lo que sale con un dado: total, éxito, penetración, Fatiga y lo que pasa. d: { v, pifia, ceros } · m: el multiplicador de penetración */
export function resuelve(p, v, x, s, d, m) {
  const total = d.pifia ? 0 : entero((s.base + d.v) * s.por) + s.mas, ok = !d.pifia && (s.fd == null || total >= s.fd);
  const r = d.pifia ? { l: [p.malo || 'Pifia: el narrador decide qué sale mal.'], fat: p.runas ? 1 : 0 } : p.res(total, s.fd, v, x, ok);
  const sale = r.sale != null ? r.sale : ok, conPen = sale && !d.pifia && s.fd != null && (typeof p.pen === 'function' ? p.pen(v) : p.pen);
  const mult = Math.max(0, m == null ? 1 : m) + (p.mult ? p.mult(v) : 0);
  return { total, ok, sale, l: r.l, pon: r.pon || null, pen: conPen ? total - s.fd + (p.penSola ? 0 : x.hab('Penetración') * mult) + (p.penMas ? p.penMas(v) : 0) : null,
    fat: (p.fatiga ? p.fatiga(v) : 0) + (r.fat || 0) + (d.pifia && p.fatPifia ? d.ceros : 0) };
}
