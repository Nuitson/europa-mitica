/* Calculadoras de «Realms of Power: The Divine» (El Reino Divino), grupo E (cap. 5 «Mythic Islam», pp. 101-120): CALC[id de pestaña] = () => [nodos]
   (con calc() de tradiciones.js). Las fórmulas y las cifras son las del libro (entre paréntesis, la página impresa); donde el libro no aclara algo (redondeos,
   empates, a qué se aplica un límite), se dice en la nota de la calculadora, como «lectura». Son una ayuda: decide el máster. Complementan, sin repetirlas, las
   herramientas de crear una criatura del Bestiario, las auras (auras.js) y las fichas de grogs y compañeros del Bestiario (reino divino). */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });
const aviso = (t, ok) => h('p', { class: ok ? 'note' : 'warn', text: t });
const pl = (n, s, p) => n + ' ' + (n === 1 ? s : p);
/* las calculadoras que no tiran dados: sin el botón del dado de estrés */
const sinDado = s => { const a = s.querySelector('.actions'); if (a) a.style.display = 'none'; return s; };
/* coste en puntos de experiencia de llegar a una puntuación de Habilidad (reglas básicas: 5 por el primer nivel, 10 por el segundo…; el propio libro lo confirma con los 90 px del zahid, p. 118) */
const coste = n => 5 * n * (n + 1) / 2;

/* ------------------------------------------------------------------ pestaña «Los antepasados santos y la baraka» (pp. 103-104): invocar la baraka */
function baraka() {
  return [sinDado(calc('Invocar la baraka de un antepasado santo (pp. 103-104; la mecánica es la de invocar a un santo cristiano, p. 87)', [
    { k: 'lg', l: 'Dónde invocas', op: [['t', 'En el santuario del antepasado (su tumba u otro lugar suyo)'], ['q', 'Invocando el poder del Corán (en cualquier sitio)'], ['f', 'Lejos de su santuario']], v: 't' },
    { k: 'co', l: 'Comunicación', v: 0 }, { k: 'en', l: 'Encanto (Charm)', v: 0 }, { k: 'ra', l: 'Valor de tu Rasgo de Personalidad musulmán más alto', v: 3 },
    { k: 'au', l: 'Aura de Dominio del lugar (en este momento, con la salat o la fiesta si las hay)', v: 4, min: 0 },
    { k: 'fi', l: 'Es la fiesta del antepasado (normalmente, su cumpleaños) (+3)', chk: true }, { k: 'pe', l: 'Peregrinación hecha expresamente a su tumba o santuario (+2)', chk: true },
    { k: 'to', l: 'Tocas una reliquia suya (+1)', chk: true }, { k: 'po', l: 'Posees una reliquia suya (+2)', chk: true },
    { k: 'do', l: 'Donativo (de +1 a +3; 0 si no das nada)', v: 0, min: 0 }, { k: 'pg', l: 'Peligro inminente (+2)', chk: true },
    { k: 'pc', l: 'Acto pecaminoso reciente (de −1 a −3; escribe de 0 a 3)', v: 0, min: 0 }, { k: 'za', l: 'No has pagado la zakat en el último año (−3)', chk: true },
    { k: 'mi', l: 'Recibiste un milagro en el último mes (−5)', chk: true }, { k: 'de', l: 'Invocas a un antepasado que no te es familiar (−10)', chk: true },
    { k: 'es', l: 'Pides un milagro concreto en vez de ayuda general (−5)', chk: true }], v => {
    const don = Math.min(3, Math.max(0, v.do)), pec = Math.min(3, Math.max(0, v.pc));
    const partes = [['Rasgo de Personalidad', v.ra], ['aura de Dominio (+1 por punto)', v.au], ['fiesta del antepasado', v.fi ? 3 : 0], ['peregrinación a su tumba', v.pe ? 2 : 0],
      ['tocar una reliquia', v.to ? 1 : 0], ['poseer una reliquia', v.po ? 2 : 0], ['donativo', don], ['peligro inminente', v.pg ? 2 : 0], ['acto pecaminoso reciente', -pec],
      ['sin zakat en un año', v.za ? -3 : 0], ['milagro en el último mes', v.mi ? -5 : 0], ['antepasado poco familiar', v.de ? -10 : 0], ['milagro concreto', v.es ? -5 : 0]];
    const mod = partes.reduce((s, x) => s + x[1], 0), A = v.co + v.en + mod, L = [];
    if (v.lg === 'f') L.push(aviso('No puedes invocarlo: el musulmán tiene que estar en un santuario del antepasado (p. 103). Solo el poder del Corán se puede invocar en cualquier parte (p. 104).', false));
    L.push(linea('Modificadores:', partes.filter(x => x[1]).map(x => sg(x[1]) + ' ' + x[0]).join(', ') + ' = ' + sg(mod) + '.'));
    if (v.do > 3) L.push(nota('El donativo del libro llega a +3: se cuenta +3.'));
    if (v.pc > 3) L.push(nota('El acto pecaminoso del libro llega a −3: se cuenta −3.'));
    L.push(linea('Tu tirada:', 'Comunicación ' + sg(v.co) + ' + Encanto ' + sg(v.en) + ' + modificadores ' + sg(mod) + ' = ' + A + ' + un dado simple.'), linea('Dificultad:', '15 + un dado simple (que tira el máster en secreto).'));
    let g = 0;
    for (let a = 1; a <= 10; a++) for (let b = 1; b <= 10; b++) if (A + a >= 15 + b) g++;
    if (v.lg !== 'f') L.push(linea('Probabilidad de que el antepasado responda:', g + ' %.'), nota(g === 100 ? 'Sale siempre.' : g === 0 ? 'No sale nunca.' : 'Si falla, puedes pedir otra vez al día siguiente (una vez al día, p. 87).'));
    L.push(nota('Los musulmanes nunca amenazan a sus antepasados santos: sería blasfemo (p. 104). Los poderes de cada uno, en «Figuras santas musulmanas».'));
    return { base: null, lineas: L };
  }, 'Fórmula del libro: Comunicación + Encanto + modificadores + dado simple contra 15 + dado simple (p. 87), con la tabla de modificadores musulmanes de la p. 103 en lugar de la cristiana. Lectura: el dado simple es de 1 a 10 y el éxito es igualar o superar la dificultad; la probabilidad recorre las 100 parejas de dados. El «+1 por aura» usa la fuerza del aura en ese momento (puede subir con la salat, las fiestas y el Ramadán; calculadora de «Lugares santos»). Donde el libro da un margen («+1 a +3», «−1 a −3») lo eliges tú.'))];
}

/* ------------------------------------------------------------------ pestaña «Figuras santas musulmanas» (pp. 104-105): consulta */
/* [nombre, Divine Might, dónde se invoca, página, poderes] (los poderes, tal como los escribe el libro; Muhammad dice «Acknowledgement») */
const FIG = [
  ['Khawass al-Qur’an', 100, 'En cualquier sitio', '104', ['Acknowledgment of Evil', 'Expel Demons', 'Resist Temptation', 'Grant of Serenity', 'The Incombustible Shroud', 'Straighten the Crippled', 'The Faithful Made Whole', 'Celestial Immunity']],
  ['Muhammad', 100, 'Varios lugares de La Meca y Medina, y la Cúpula de la Roca de Jerusalén', '104', ['Apparition', 'Acknowledgment of Evil', 'Expel Demons', 'Resist Temptation', 'Grant of Serenity', 'Cure Blindness', 'Tomorrow’s Bounty', 'The Incombustible Shroud', 'Straighten the Crippled', 'The Dutiful Shepherd', 'Sanctuary of Virginity', 'The Faithful Made Whole', 'Celestial Immunity', 'The Leap of the Faithful', 'Mass Healing', 'Raise the Dead', 'Humility of Caesar', 'Terrify the Unbeliever', 'Ignem Domini', 'Rebuke the Unfaithful']],
  ['Abraham', 75, 'Su tumba de Hebrón y el haram de La Meca', '104', ['Apparition', 'Resist Temptation', 'Grant of Serenity', 'The Incombustible Shroud', 'The Dutiful Shepherd', 'The Faithful Made Whole', 'Celestial Immunity', 'Mass Healing', 'Raise the Dead']],
  ['Al-Husayn', 75, 'Las tumbas de Karbala’ y El Cairo', '105', ['Apparition', 'Acknowledgment of Evil', 'Expel Demons', 'Resist Temptation', 'Grant of Serenity', 'Straighten the Crippled', 'The Faithful Made Whole', 'Celestial Immunity', 'Mass Healing', 'Humility of Caesar', 'Terrify the Unbeliever']],
  ['Rabi‘a al-‘Adawiyya', 50, 'Varios lugares de Basora y su tumba en Jerusalén', '105', ['Acknowledgment of Evil', 'Resist Temptation', 'Grant of Serenity', 'The Laborer’s Boon', 'Tomorrow’s Bounty', 'The Faithful Made Whole', 'Humility of Caesar', 'The Earth’s Riches']],
  ['Al-Shafi‘i', 25, 'Su tumba de El Cairo', '105', ['Acknowledgment of Evil', 'Resist Temptation', 'Grant of Serenity', 'The Dutiful Shepherd', 'Humility of Caesar']],
  ['Nur al-Din', 25, 'Su tumba de Damasco', '105', ['Apparition', 'Expel Demons', 'The Laborer’s Boon', 'The Leap of the Faithful', 'Terrify the Unbeliever', 'Ignem Domini']]];

function figuras() {
  const poderes = [...new Set(FIG.flatMap(x => x[4]))].sort();
  return [sinDado(calc('Quién da cada poder: consulta de las figuras santas (pp. 104-105)', [
    { k: 'p', l: 'Poder', op: [['t', 'Todos (una línea por figura)']].concat(poderes.map(x => [x, x])), v: 't' },
    { k: 'm', l: 'Divine Might mínimo', v: 0, min: 0 }], v => {
    const L = FIG.filter(x => x[1] >= v.m && (v.p === 't' || x[4].includes(v.p)));
    return { base: null, lineas: [aviso(L.length + ' de ' + FIG.length + ' figuras' + (v.p === 't' ? '.' : ' con «' + v.p + '».'), true), ...L.map(x => h('p', null, [h('b', { text: x[0] + ' ' }),
      h('span', { class: 'fh', text: '(Divine Might ' + x[1] + '; ' + x[2] + '; p. ' + x[3] + '): ' }), v.p === 't' ? pl(x[4].length, 'poder', 'poderes') + '.' : 'tiene este poder.']))] };
  }, 'Los poderes (y su coste en Might, en la lista de la p. 88) son los del capítulo de los Santos del libro: quien invoca pide uno de ellos. Abraham y David (enterrado en Jerusalén) son los únicos profetas con escrituras que se pueden invocar, y en el juego son Santos Mayores (p. 105). Se pueden invocar poderes de la lista de Muhammad con la misma tirada de la calculadora de arriba.'))];
}

/* ------------------------------------------------------------------ pestaña «Lugares santos» (pp. 108-109): aura de Dominio */
const LUGARES = [['m4', 'Mezquita corriente', 4, '108'], ['m5', 'Mezquita importante y famosa', 5, '108'], ['haram', 'El haram y la Ka‘ba (La Meca)', 10, '108'],
  ['prof', 'Mezquita del Profeta (Medina)', 9, '108'], ['aqsa', 'Mezquita de Aqsa (Jerusalén)', 6, '108'], ['roca', 'Cúpula de la Roca (Jerusalén)', 10, '108-109'],
  ['ciudad', 'Otro lugar en La Meca o en Medina (un punto más que en cualquier otro sitio)', null, '108'], ['otro', 'Otro lugar con aura de Dominio musulmana', null, '107']];
function aura() {
  return [sinDado(calc('Aura de Dominio de un lugar musulmán, con la oración, las fiestas y el Ramadán (pp. 107-109)', [
    { k: 'l', l: 'Lugar', op: LUGARES.map(x => [x[0], x[1] + (x[2] != null ? ' (aura ' + x[2] + ')' : '')]), v: 'm4' },
    { k: 'b', l: 'Aura normal del lugar, si es «otro lugar» (sin oración ni fiestas)', v: 3, min: 0 }, { k: 'r', l: 'Puntos más si la mezquita guarda reliquias (0 a 2)', v: 0, min: 0 },
    { k: 'sa', l: 'Se está rezando la salat (+1 mientras dura)', chk: true }, { k: 'fi', l: 'Es una fiesta musulmana (+1)', chk: true }, { k: 'ra', l: 'Es el mes de Ramadán (+1)', chk: true }], v => {
    const x = LUGARES.find(y => y[0] === v.l), mezq = v.l === 'm4' || v.l === 'm5';
    let base = x[2] != null ? x[2] : v.l === 'ciudad' ? v.b + 1 : v.b;
    const rel = mezq ? Math.min(2, Math.max(0, v.r)) : 0;
    base += rel;
    const f = v.fi ? 1 : 0, r = v.ra ? 1 : 0, s = v.sa ? 1 : 0, sinOracion = base + f + r;
    const L = [linea('Aura normal:', base + (rel ? ' (incluye +' + rel + ' por reliquias)' : '') + '.')];
    if (v.l === 'ciudad') L.push(nota('Lectura: «otro lugar» de las dos ciudades santas = el aura que tendría fuera de ellas + 1 (p. 108).'));
    L.push(linea('Sin rezar, con las fiestas y el Ramadán que haya:', f || r ? base + (f ? ' + 1 (fiesta)' : '') + (r ? ' + 1 (Ramadán)' : '') + ' = ' + sinOracion + '.' : base + ' (ni fiesta ni Ramadán).'),
      linea('Mientras se reza la salat:', s ? sinOracion + ' + 1 = ' + (sinOracion + 1) + '.' : 'no se está rezando.'));
    if (s) L.push(aviso('Aura de Dominio mientras dura la oración: ' + (sinOracion + 1) + '; al acabarla vuelve a ' + sinOracion + '.', true));
    else L.push(aviso('Aura de Dominio ahora: ' + sinOracion + '.', true));
    if (v.r > 2 && mezq) L.push(nota('El libro dice «un punto o dos» por las reliquias: se cuentan 2.'));
    if (v.l === 'prof' || v.l === 'haram' || v.l === 'roca' || v.l === 'aqsa') L.push(nota('El libro da el aura de este lugar ya hecha («Dominion aura of …»): las subidas de la oración, las fiestas y el Ramadán se aplican a todas las auras de Dominio musulmanas; lectura: también a estas.'));
    return { base: null, lineas: L };
  }, 'Cifras de las pp. 107-109: mezquita normal 4, importante y famosa 5 (más uno o dos con reliquias), haram y Ka‘ba 10, Mezquita del Profeta 9, Mezquita de Aqsa 6, Cúpula de la Roca 10; +1 mientras se reza la salat (p. 107), +1 en las fiestas musulmanas (p. 107, se suma al de la salat) y +1 en el mes de Ramadán (p. 108). Lectura: el libro no dice si el +1 de Ramadán se suma al de la fiesta de una de sus noches (27 de Ramadán): aquí se suman. El Muro Occidental del Templo (aura 10) es judío (p. 108) y no recibe estas subidas.'))];
}

/* ------------------------------------------------------------------ pestaña «El calendario musulmán» (p. 107): fecha, fiestas y aura */
const MESES_J = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_M = ['Muharram', 'Safar', 'Rabi‘ al-Awwal', 'Rabi‘ al-Thani', 'Jumada’l-Ula', 'Jamada’l-Akhira', 'Rajab', 'Sha‘ban', 'Ramadan', 'Shawwal', 'Dhu’l-Qa‘da', 'Dhu’l-Hijja'];
const FIESTAS = { '1-1': 'Ra’s al-Sana (Año Nuevo)', '1-10': '‘Ashura’ (día de ayuno; duelo para los chiíes)', '3-12': 'Mawlid al-Nabi (cumpleaños del Profeta)', '7-27': 'Laylat al-Isra’ wa’l-Mi‘raj (la Noche del Viaje Nocturno y la Ascensión)',
  '8-14': 'Laylat al-Bara’a (la Noche de la Libertad de la Culpa)', '9-27': 'Laylat al-Qadr (la Noche del Destino)', '10-1': '‘Id al-Fitr (la Fiesta de la Ruptura del Ayuno)', '12-10': '‘Id al-Adha (la Fiesta del Sacrificio)' };
const jd = (y, m, d) => { const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - 32083; };
const EPOCA = jd(622, 7, 16);
const bisiesto = k => [2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29].includes(((k - 1) % 30) + 1);
/* n = días desde el 1 de Muharram del año 1 (16 de julio de 622, juliano) -> [año, mes, día] del calendario musulmán (lunar «tabular»: meses alternos de 30 y 29 días, y un día más en Dhu’l-Hijja los años bisiestos de un ciclo de 30) */
function hijri(n) {
  let r = n % 10631, y = Math.floor(n / 10631) * 30 + 1, m = 1;
  while (r >= (bisiesto(y) ? 355 : 354)) { r -= bisiesto(y) ? 355 : 354; y++; }
  for (;;) { const l = m % 2 ? 30 : (m === 12 && bisiesto(y) ? 30 : 29); if (r < l) break; r -= l; m++; }
  return [y, m, r + 1];
}
function calendario() {
  return [sinDado(calc('Fecha musulmana, fiestas y aura de Dominio de un día (p. 107)', [{ k: 'a', l: 'Año (calendario juliano)', v: 1220, min: 623 },
    { k: 'm', l: 'Mes', op: MESES_J.map((x, i) => [i + 1, x]), v: 1 }, { k: 'd', l: 'Día', v: 1, min: 1 },
    { k: 'n', l: 'Ya ha anochecido (el día musulmán empieza al ponerse el sol)', chk: true }], v => {
    const dm = [31, v.a % 4 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][Number(v.m) - 1];
    if (v.d < 1 || v.d > dm || v.a < 623) return { base: null, lineas: [aviso('Fecha imposible: ' + MESES_J[Number(v.m) - 1] + ' de ' + v.a + ' tiene ' + dm + ' días' + (v.a < 623 ? ' (y el calendario musulmán empieza en 622)' : '') + '.', false)] };
    const n = jd(v.a, Number(v.m), v.d) - EPOCA + (v.n ? 1 : 0), [y, m, d] = hijri(n), L = [];
    L.push(linea('Fecha musulmana:', d + ' de ' + MESES_M[m - 1] + ' del año ' + y + (v.n ? ' (ya noche: empezó el día siguiente a la puesta del sol)' : '') + '.'));
    const f = FIESTAS[m + '-' + d], hajj = m === 12 && d <= 10, ram = m === 9;
    if (f) L.push(linea('Fiesta:', f + '.'));
    if (hajj) L.push(linea('Hajj:', 'estos son los días del gran peregrinaje (del 1 al 10 de Dhu’l-Hijja).'));
    if (!f && !hajj && !ram) L.push(nota('No es fiesta de la lista del libro.'));
    const fiesta = (f || hajj ? 1 : 0), aur = fiesta + (ram ? 1 : 0);
    L.push(aviso('Sube el aura de Dominio musulmana: ' + (aur ? sg(aur) : '+0') + (ram ? ' (Ramadán +1' + (fiesta ? ', fiesta +1' : '') + ')' : fiesta ? ' (fiesta)' : '') + '; y +1 más mientras se rece la salat.', !aur));
    return { base: null, lineas: L };
  }, 'Cifras de la p. 107: el calendario musulmán empieza el 16 de julio de 622 (la hijra), con 12 meses lunares de 29 o 30 días (unos 354 días al año), y el 1 de enero de 1220 es el 23 de Shawwal de 616 (esta cuenta da justo ese día). El libro no da la longitud de cada mes ni los años bisiestos: aquí se usa el calendario lunar «tabular» habitual (meses alternos de 30 y 29 días, ciclo de 30 años con 11 bisiestos), que puede variar un día porque el mes real empieza al ver la luna nueva. Fiestas de la lista de la p. 107; el 1 al 10 de Dhu’l-Hijja (el hajj) figura entre ellas y aquí cuenta como fiesta. Lectura: el +1 del Ramadán (p. 108) se suma al de una fiesta que caiga en él (27 de Ramadán).'))];
}

/* ------------------------------------------------------------------ pestaña «Los cinco pilares» (pp. 106-108): zakat y hajj */
function pilares() {
  return [sinDado(calc('Zakat: la limosna-impuesto (p. 107)', [{ k: 'i', l: 'Ingreso o riqueza que se grava (en la moneda que uses)', v: 1000, min: 0 }, { k: 'p', l: 'Porcentaje (entre 2,5 y 10, según de qué venga el ingreso)', v: 2.5, min: 0 }], v => {
    const L = [linea('Zakat a pagar:', dec(v.i) + ' × ' + dec(v.p) + ' % = ' + dec(v.i * v.p / 100) + '.')];
    if (v.p < 2.5 || v.p > 10) L.push(aviso('El libro dice que se paga entre el 10 y el 2,5 por ciento: ' + dec(v.p) + ' % queda fuera.', false));
    L.push(nota('Si pasa un año sin pagarla, queda −3 en la tabla de invocación de antepasados santos (p. 103). Las criaturas del reino infernal no pueden manejar el dinero ni los bienes que se les entregan como zakat, y sufren un dolor atroz si lo intentan (p. 108).'));
    return { base: null, lineas: L };
  }, 'El libro (p. 107) solo da los extremos («entre 10 y 2,5 por ciento, según de qué se saque el ingreso»), no qué porcentaje corresponde a cada fuente: lo decides tú o el máster. Se recauda para los pobres, los recaudadores, los que hay que reconciliar con quien paga, los viajeros y los que luchan por la fe, y para el rescate de cautivos y deudores.')),
  sinDado(calc('Hajj: lo que da el gran peregrinaje (p. 108)', [{ k: 'pi', l: 'Tu Rasgo de Personalidad Pious (Pío) ahora', v: 0 }, { k: 'fe', l: 'Tus Puntos de Fe ahora', v: 0, min: 0 },
    { k: 'n', l: 'Veces que ya has hecho el hajj', v: 0, min: 0 }], v => {
    const L = [linea('Rasgo de Personalidad:', 'Pious ' + sg(v.pi) + ' pasa a +3' + (v.pi >= 3 ? ' (ya lo tenías: nunca pasa de +3)' : '') + '.'),
      linea('Puntos de Fe:', v.fe + ' + 3 = ' + (v.fe + 3) + (v.n > 0 ? ' (al repetir el hajj, son los 3 que se recuperan)' : '') + '.')];
    L.push(nota('Los storyguides deben exigir que se interprete el Rasgo. Hacer el hajj otra vez sirve para recuperar el Rasgo y los puntos de Fe, pero nunca sube el Rasgo por encima de +3 (p. 108). Se hace en la primera mitad de Dhu’l-Hijja.'));
    return { base: null, lineas: L };
  }, 'Regla de la p. 108: quien ha completado el hajj gana el Rasgo de Personalidad Pious +3 y 3 Puntos de Fe; puede repetirlo para recuperarlos, sin pasar nunca de +3. Lectura: «recuperar» los puntos de Fe se cuenta como volver a tener esos 3.'))];
}

/* ------------------------------------------------------------------ pestaña «Vida familiar y las mujeres» (pp. 109-111): herencia */
function herencia() {
  return [sinDado(calc('Herencia: el reparto entre hijos e hijas (p. 111)', [{ k: 'p', l: 'Patrimonio del difunto', v: 1000, min: 0 }, { k: 't', l: 'Parte que deja por testamento (% del patrimonio, hasta un tercio)', v: 0, min: 0 },
    { k: 'v', l: 'Hijos varones', v: 1, min: 0 }, { k: 'm', l: 'Hijas', v: 1, min: 0 }], v => {
    const L = [], pt = Math.min(v.t, 100 / 3), testa = v.p * pt / 100, resto = v.p - testa, u = 2 * v.v + v.m;
    if (v.t > 100 / 3) L.push(aviso('El testamento solo puede disponer de un tercio: se cuenta 33,3 %.', false));
    L.push(linea('Por testamento (a quien quiera):', dec(testa) + '.'), linea('Reparto legal:', dec(resto) + '.'));
    if (!u) L.push(nota('Sin hijos, el libro no da el reparto (la herencia va a cónyuges, padres, abuelos, hermanos y hermanas; no dice en qué partes).'));
    else L.push(linea('Cada hijo varón:', dec(2 * resto / u) + '.'), linea('Cada hija:', dec(resto / u) + ' (la mitad que un hijo).'));
    return { base: null, lineas: L };
  }, 'Regla de la p. 111: la herencia se paga a cónyuges, hijos, padres, abuelos, hermanos y hermanas; las hijas reciben la mitad de la parte de los hijos; se puede dejar por testamento un tercio de los bienes a quien se quiera y el resto se reparte según la ley. Lectura: solo reparte entre hijos (el libro no da las partes de los demás herederos), como si no hubiera cónyuge ni otros.'))];
}

/* ------------------------------------------------------------------ pestaña «Una biblioteca musulmana» (p. 110): consulta */
/* [título, autor, p., [Habilidad, tipo (S = Summa, T = Tractatus), nivel (0 = sin nivel), calidad]] */
const LIBROS = [
  ['The Qur’an', 'Dios, dictado a Muhammad', [['Teología: Islam', 'S', 10, 10], ['Derecho islámico', 'S', 5, 10], ['Dominion Lore', 'S', 5, 10]]],
  ['Jami‘ al-Bayan ‘an Ta’wil al-Qur’an', 'al-Tabari (m. 923)', [['Teología: Islam', 'S', 5, 10], ['Derecho islámico', 'S', 5, 10]]],
  ['Kitab al-Luma‘', 'al-Ash‘ari (m. 935 o 936)', [['Teología: Islam', 'T', 0, 8]]],
  ['Al-Risala', 'al-Shafi‘i (m. 820)', [['Teología: Islam', 'T', 0, 10], ['Derecho islámico', 'T', 0, 10]]],
  ['Al-Sahihan: Sahih al-Bukhari', 'al-Bukhari (m. 870)', [['Teología: Islam', 'S', 5, 9], ['Derecho islámico', 'S', 5, 9]]],
  ['Al-Sahihan: Sahih Muslim', 'Muslim ibn al-Hajjaj (m. 875)', [['Teología: Islam', 'S', 5, 9], ['Derecho islámico', 'S', 5, 9]]],
  ['Al-Sira al-Nabawiyya', 'Ibn Ishaq (m. entre 761 y 767)', [['Teología: Islam', 'T', 0, 7], ['Derecho islámico', 'T', 0, 7], ['Dominion Lore', 'T', 0, 7]]],
  ['Ihya’ ‘Ulum al-Din', 'al-Ghazali (m. 1111)', [['Teología: Islam', 'S', 6, 9], ['Derecho islámico', 'S', 6, 9], ['Dominion Lore', 'S', 3, 9]]],
  ['Tadhkirat al-Awliya’', '‘Attar (m. entre 1190 y 1230)', [['Dominion Lore', 'T', 0, 8], ['Teología: Islam', 'T', 0, 8]]],
  ['Kitab al-Irshad', 'al-Shaykh al-Mufid (m. 1022)', [['Dominion Lore', 'T', 0, 10], ['Teología: Islam', 'T', 0, 10]]]];
function biblioteca() {
  return [sinDado(calc('Qué libros tratan una Habilidad: consulta de la biblioteca (p. 110)', [
    { k: 'h', l: 'Habilidad', op: [['t', 'Todas'], ['Teología: Islam', 'Teología: Islam'], ['Derecho islámico', 'Derecho islámico'], ['Dominion Lore', 'Dominion Lore']], v: 'Teología: Islam' },
    { k: 'k', l: 'Clase', op: [['t', 'Summae y Tractatus'], ['S', 'Solo Summae'], ['T', 'Solo Tractatus']], v: 't' }], v => {
    const L = LIBROS.map(x => [x, x[2].filter(y => (v.h === 't' || y[0] === v.h) && (v.k === 't' || y[1] === v.k))]).filter(x => x[1].length);
    return { base: null, lineas: [aviso(L.length + ' de ' + LIBROS.length + ' libros.', true), ...L.map(([x, ys]) => h('p', null, [h('b', { text: x[0] + ' ' }), h('span', { class: 'fh', text: '(' + x[1] + '): ' }),
      ys.map(y => (y[1] === 'S' ? 'Summa' : 'Tractatus') + ', ' + y[0] + ' (' + (y[2] ? 'nivel ' + y[2] + ', ' : '') + 'calidad ' + y[3] + ')').join('; ') + '.']))] };
  }, 'Las cifras son las de los libros de la p. 110 (Level = nivel de la Summa; Quality = calidad). «Sahih al-Bukhari» y «Sahih Muslim» forman «Al-Sahihan». Reglas especiales del libro: copiar el Corán da un Punto de Confianza; tras leer «Tadhkirat al-Awliya’», la primera tirada de esa Ciencia lleva un dado de pifia aunque sea de dado simple.'))];
}

/* ------------------------------------------------------------------ pestaña «Personajes: extranjeros en tierras extrañas» (p. 114) */
function extranjeros() {
  return [sinDado(calc('Qué Defectos y límites te tocan según tu fe y dónde vives (p. 114)', [
    { k: 'f', l: 'Tu fe', op: [['m', 'Musulmán'], ['n', 'No musulmán']], v: 'n' }, { k: 't', l: 'Dónde vives', op: [['m', 'En tierras musulmanas'], ['o', 'En tierras no musulmanas']], v: 'm' },
    { k: 'g', l: 'Eres mago hermético, o estás fuera del orden social', chk: true }, { k: 's', l: 'Sexo del personaje', op: [['v', 'Varón'], ['w', 'Mujer']], v: 'v' }], v => {
    const L = [];
    if (v.f === 'n' && v.t === 'o') L.push(aviso('Este capítulo no te afecta: ni eres musulmán ni vives bajo el islam.', true));
    if (v.f === 'n' && v.t === 'm') {
      L.push(v.g ? aviso('Un mago hermético es el ejemplo de quien se libra del Defecto Dhimmi: queda fuera del orden social y no cuenta para las autoridades musulmanas.', true) : aviso('Casi seguro tienes que tomar el Defecto Menor General Dhimmi (menor, 1 punto): pagas la jizya si eres varón adulto y vives con las restricciones sociales (p. 104 y 115-116).', false),
        linea('Límites:', 'muy pocos son nobles, y ninguno puede ser de las clases religiosas (‘Alim, Qadi, Mufti, Sufí) ni mameluco.'), nota('Muchos cristianos bajo el islam trabajan en la administración civil y muchos judíos son comerciantes.'));
    }
    if (v.f === 'm' && v.t === 'o') L.push(aviso('Tienes que tomar el Defecto Mayor de Estatus Social Outsider (forastero): es lo que provocará en la gente de la comarca (p. 114).', false), nota('Las alianzas (covenants), con su ambiente tolerante, son el sitio donde más fácilmente puede acogerse un musulmán (p. 114).'));
    if (v.f === 'm' && v.t === 'm') L.push(aviso('Se genera como cualquier personaje, sin Defectos obligatorios.', true));
    if (v.f === 'm') L.push(linea('Prohibidas:', 'Virtud Mayor de Estatus Social Magister in Artibus (no hay universidades europeas); Virtudes Menores de Estatus Social Clerk, Mendicant Friar y Priest; Defecto Mayor de Historia Monastic Vows; Defecto Menor de Estatus Social Branded Criminal (no se marca a los criminales).'),
      linea('Nuevas:', 'Mayor de Estatus Social: Muqta‘. Menor Sobrenatural: Sufí. Menores de Estatus Social: ‘Alim, Burócrata, Emir, Mamluk, Sufí. Menor General: Instruido (islámico). Defectos Menores Generales: Dhimmi, Eunuco.'));
    if (v.s === 'w') L.push(nota('Siendo mujer no puedes tomar ‘Alim, Burócrata ni Mamluk (solo para varones) ni el Defecto Eunuco. El Sufí sí, tanto varones como mujeres (p. 115).'));
    return { base: null, lineas: L };
  }, 'Todo es del texto de la p. 114 (y de cada entrada, pp. 114-116). Los Defectos y Virtudes prohibidos son los del recuadro de la p. 114. El Dhimmi del musulmán bajo otra fe no existe: solo el Outsider. Una Virtud o Defecto «raro» (no prohibido) lo decide el máster.'))];
}

/* ------------------------------------------------------------------ pestaña «Virtudes, Defectos y Habilidades islámicos» (pp. 114-116) */
/* [nombre, V o D o H o P (prohibido), tamaño, categorías, páginas, quién, qué hace (resumen mío del texto del libro)] */
const VYD = [
  ['‘Alim', 'V', 'Menor', ['Estatus Social'], '114', 'varón', 'Eres de la élite religiosa (muecín, imam, muftí, cadí…); puedes comprar Habilidades Académicas al crear el personaje.'],
  ['Bureaucrat (Burócrata)', 'V', 'Menor', ['Estatus Social'], '114-115', 'varón', 'Eres de la administración civil (katib, watha’iqi); puedes tomar Habilidades Académicas al crear el personaje.'],
  ['Educated (Islamic) (Instruido, islámico)', 'V', 'Menor', ['General'], '115', 'todos', 'Educado en una mezquita o escuela coránica: los 50 px van a Árabe, Persa, Griego, Latín, Teología: Islam, Derecho islámico y Artes Liberales.'],
  ['Emir', 'V', 'Menor', ['Estatus Social'], '115', 'todos', 'Como la Virtud Caballero, pero con la crianza de un emir: tan hábil en caza, religión y cultura como en lo marcial.'],
  ['Mamluk (Mameluco)', 'V', 'Menor', ['Estatus Social'], '115', 'varón', 'Antiguo esclavo militar liberado; Habilidades Marciales al crear, y Teología: Islam aunque no tengas Instruido; compatible con Emir y Muqta‘ (solo compañeros).'],
  ['Muqta‘', 'V', 'Mayor', ['Estatus Social'], '115', 'todos', 'Emir importante con un iqta‘ (como un feudo): rigen las reglas de Noble terrateniente; el Caballero musulmán se llama emir.'],
  ['Sufi (Sufí)', 'V', 'Menor', ['Estatus Social', 'Sobrenatural'], '115', 'todos', 'Místico de una tariqa dirigida por un shaykh; trae el Defecto Menor de Historia Mentor sin puntos; puedes comprar Teología: Islam, Derecho islámico y Dominion Lore.'],
  ['Dhimmi', 'D', 'Menor', ['General'], '115-116', 'todos', 'No musulmán bajo dominio musulmán: pagas la jizya (si eres varón adulto; rara vez más de un dinar al año) y sufres las restricciones sociales.'],
  ['Eunuch (Eunuco)', 'D', 'Menor', ['General'], '116', 'varón', 'Eunuco: no puedes procrear, se te nota, y tienes cierta libertad de movimiento entre los sexos.'],
  ['Magister in Artibus', 'P', 'Mayor', ['Estatus Social'], '114', 'todos', 'Prohibida: no hay universidades europeas en tierras musulmanas.'],
  ['Clerk', 'P', 'Menor', ['Estatus Social'], '114', 'todos', 'Prohibida.'], ['Mendicant Friar', 'P', 'Menor', ['Estatus Social'], '114', 'todos', 'Prohibida.'], ['Priest', 'P', 'Menor', ['Estatus Social'], '114', 'todos', 'Prohibida.'],
  ['Monastic Vows', 'P', 'Mayor', ['Historia'], '114', 'todos', 'Prohibido.'], ['Branded Criminal', 'P', 'Menor', ['Estatus Social'], '114', 'todos', 'Prohibido: en las sociedades musulmanas no se marca a los criminales.'],
  ['Islamic Law (Derecho islámico)', 'H', 'Académica', [], '116', 'todos', 'Versión musulmana del Derecho civil y canónico; fuentes: el Corán y la Sunna. Especialidades: una de las fuentes, temas, costumbres de una zona.'],
  ['Theology: Islam (Teología: Islam)', 'H', 'Académica', [], '116', 'todos', 'Equivale a la Teología cristiana; fuentes: el Corán y la Sunna. Especialidades: el Corán, debates, historia, profetas.']];
function consultaVyD() {
  return [sinDado(calc('Consulta de las Virtudes, los Defectos y las Habilidades islámicos (pp. 114-116)', [
    { k: 'k', l: 'Qué mostrar', op: [['t', 'Todo'], ['V', 'Virtudes nuevas'], ['D', 'Defectos nuevos'], ['P', 'Prohibidos a los musulmanes'], ['H', 'Habilidades nuevas']], v: 't' },
    { k: 's', l: 'Sexo del personaje', op: [['t', 'Cualquiera'], ['v', 'Varón'], ['w', 'Mujer']], v: 't' }, { k: 'z', l: 'Tamaño', op: [['t', 'Todos'], ['Mayor', 'Mayor'], ['Menor', 'Menor']], v: 't' }], v => {
    const L = VYD.filter(x => (v.k === 't' || x[1] === v.k) && (v.s !== 'w' || x[5] !== 'varón') && (v.z === 't' || x[2] === v.z));
    return { base: null, lineas: [aviso(L.length + ' de ' + VYD.length + ' entradas.', true), ...L.map(x => h('p', null, [h('b', { text: x[0] + ' ' }),
      h('span', { class: 'fh', text: '(' + ({ V: 'Virtud', D: 'Defecto', P: 'prohibida', H: 'Habilidad' }[x[1]]) + ' ' + x[2] + (x[3].length ? ', ' + x[3].join(' o ') : '') + (x[5] === 'varón' ? '; solo varones' : '') + '; p. ' + x[4] + '): ' }), x[6]]))] };
  }, 'Las categorías, los tamaños y las páginas son los de las entradas del libro y del recuadro de la p. 114. El resumen de cada una es mío (el texto del libro, entero, está debajo y en el compendio de Virtudes y Defectos).')),
  sinDado(calc('Instruido (islámico): el reparto de los 50 puntos de experiencia (p. 115)', [{ k: 'ar', l: 'Árabe', v: 0, min: 0 }, { k: 'pe', l: 'Persa', v: 0, min: 0 }, { k: 'gr', l: 'Griego', v: 0, min: 0 }, { k: 'la', l: 'Latín', v: 0, min: 0 },
    { k: 'te', l: 'Teología: Islam', v: 0, min: 0 }, { k: 'de', l: 'Derecho islámico', v: 0, min: 0 }, { k: 'al', l: 'Artes Liberales', v: 0, min: 0 }], v => {
    const ks = ['ar', 'pe', 'gr', 'la', 'te', 'de', 'al'], tot = ks.reduce((s, k) => s + coste(v[k]), 0);
    return { base: null, lineas: [linea('Puntos de experiencia gastados:', tot + ' de 50.'), tot > 50 ? aviso('Te pasas ' + (tot - 50) + ' puntos.', false) : aviso(tot === 50 ? 'Justo los 50.' : 'Te quedan ' + (50 - tot) + ' puntos (los 50 deben gastarse en estas Habilidades).', tot === 50)] };
  }, 'Regla de la p. 115: los 50 px de la Virtud van a algunas o todas de esas siete Habilidades. Coste: una puntuación de n cuesta 5 × n × (n + 1) / 2 (5, 15, 30, 50, 75…), la cuenta de las reglas básicas que el libro confirma con los 90 px del zahid (p. 118).'))];
}

/* ------------------------------------------------------------------ pestaña «Tradición santa: los sufíes» (p. 116) */
const FAV_SUFI = ['Ceremony', 'Meditation', 'Transcendence', 'Understanding'];
function sufies() {
  return [sinDado(calc('Estudiar una Habilidad Sobrenatural en la tradición de los sufíes (p. 116; regla de la p. 47)', [
    { k: 'h', l: 'Habilidad que estudias', op: FAV_SUFI.map(x => [x, x + ' (favorecida)']).concat([['otra', 'Otra Habilidad Sobrenatural (no favorecida)']]), v: 'Meditation' },
    { k: 'f', l: 'Tienes la Fe verdadera (True Faith)', chk: true }, { k: 'u', l: 'Es la única tradición de la que te beneficias', chk: true },
    { k: 't', l: 'Total de avance sin restar nada', v: 10 }, { k: 's', l: 'Suma de tus puntuaciones de Habilidades Sobrenaturales', v: 4, min: 0 }], v => {
    const fav = v.h !== 'otra', L = [];
    if (fav && !v.f) return { base: null, lineas: [aviso('Sin la Fe verdadera no puedes aprender las Habilidades favorecidas de la tradición (p. 47): solo las puedes tener como Virtudes.', false)] };
    const exento = fav && v.f && v.u;
    L.push(linea('Total de avance:', v.t + (exento ? ' (no se resta nada: es una Habilidad favorecida de tu tradición)' : ' − ' + v.s + ' (suma de tus Habilidades Sobrenaturales) = ' + (v.t - v.s)) + '.'));
    if (fav && v.f && !v.u) L.push(aviso('Este beneficio solo lo recibes de una tradición; con una segunda tradición se resta como siempre.', false));
    if (!exento && v.t - v.s <= 0) L.push(aviso('No avanzas nada esta estación.', false));
    L.push(nota('Favorecidas de los sufíes: Ceremony, Meditation, Transcendence y Understanding. Las Académicas y Generales útiles las enseñan los miembros entre sí.'));
    return { base: null, lineas: L };
  }, 'Regla de la p. 47 (cap. 3): quien estudia una Habilidad favorecida de su tradición no tiene que restar de su Total de avance la suma de sus Habilidades Sobrenaturales (Ars Magica 5.ª ed., p. 166); solo se recibe este beneficio de una tradición. Sin la Fe verdadera se puede ingresar en una tradición pero no aprender sus Habilidades favorecidas. El libro no dice si el Total, restado, puede quedar en negativo: aquí «no avanzas». El libro no da reglas de iniciación para los sufíes (vendrán en The Mysteries, Revised, p. 117).'))];
}

/* ------------------------------------------------------------------ pestaña «Sociedad santa: los zoroastrianos» (pp. 116-117): los dos rituales */
const INMORTALES = [['Asha Vahishta (“Best Righteousness”)', 'Brave', ['Ignem', 'Imaginem']], ['Khshathra Vairya (“Desirable Dominion”)', 'Just', ['Vim']], ['Haurvatat (“Health”)', 'Strong', ['Aquam', 'Auram']],
  ['Spenta Armaiti (“Holy Devotion”)', 'Loyal', ['Terram']], ['Ameretat (“Long Life”)', 'Calm', ['Herbam']], ['Vohu Manah (“Good Purpose”)', 'Kind', ['Animal']], ['Spenta Mainyu (“Holy Spirit”)', 'Wise', ['Corpus', 'Mentem']]];
const FORMAS = ['Animal', 'Aquam', 'Auram', 'Corpus', 'Herbam', 'Ignem', 'Imaginem', 'Mentem', 'Terram', 'Vim'];
function zoroastrianos() {
  return [sinDado(calc('(Immortal)’s Blessing: el bono a la tirada de lanzamiento (p. 117)', [
    { k: 'i', l: 'Inmortal', op: INMORTALES.map((x, i) => [i, x[0] + ' — Rasgo ' + x[1] + '; ' + x[2].join(', ')]), v: 3 }, { k: 'n', l: 'Nivel del ritual de la Bendición', v: 35 },
    { k: 'r', l: 'Tu puntuación en ese Rasgo de Personalidad (o uno muy parecido)', v: 2 }, { k: 'f', l: 'Forma del hechizo que potencias', op: FORMAS.map(x => [x, x]), v: 'Terram' },
    { k: 'rq', l: 'El hechizo potenciado tiene requisitos de otras Formas', chk: true }], v => {
    const x = INMORTALES[Number(v.i)], brut = Math.max(0, v.n - 15), tope = Math.max(0, v.r) * 10, L = [];
    L.push(linea('Bono bruto:', 'nivel ' + v.n + ' − 15 = ' + brut + '.'), linea('Tope:', 'tu Rasgo (' + sg(v.r) + ') × 10 = ' + tope + '.'));
    if (!x[2].includes(v.f)) L.push(aviso('La Forma ' + v.f + ' no es de ' + x[0].split(' (')[0] + ' (' + x[2].join(' y ') + '): no hay bono.', false));
    else if (v.rq) L.push(aviso('Si el hechizo lleva requisitos de otras Formas, no hay bono (p. 117).', false));
    else L.push(aviso('Bono a la tirada de lanzamiento: ' + sg(Math.min(brut, tope)) + '.', true));
    L.push(nota('Se suma a la tirada del hechizo que lances justo después del ritual (formulaico o espontáneo; también un ritual, si empiezas a lanzarlo nada más acabar la Bendición). El ritual exige Holy Magic y, para lanzarlo ceremonialmente, se asocia a Invocation y Wonders. Ejemplo del libro: un mago santo con Loyal +2 recibe de la Bendición de Spenta Armaiti, como mucho, +20 a un hechizo de Terram.'));
    return { base: null, lineas: L };
  }, 'Fórmula de la p. 117: el bono es el (nivel − 15) de la Bendición, con un máximo de diez veces la puntuación en el Rasgo asociado (o muy parecido) al Inmortal; solo vale para hechizos de la Forma o Formas asociadas y sin otros requisitos. El libro no fija el nivel de la Bendición (es de nivel general): aquí lo pones tú. Si el Rasgo es negativo, el tope se toma 0.')),
  sinDado(calc('Saoshyant’s Elixir: los puntos de Warping (p. 117)', [{ k: 'a', l: 'Años desde que bebiste el elixir', v: 10, min: 0 }, { k: 'e', l: 'Veces que ganaste puntos de Aging o Decrepitud por otros medios', v: 0, min: 0 },
    { k: 'm', l: 'Veces que habrías muerto por heridas o un golpe letal', v: 0, min: 0 }], v => {
    const t = v.a + v.e + v.m;
    return { base: null, lineas: [linea('Puntos de Warping ganados:', v.a + ' (uno por año) + ' + v.e + ' (aging o Decrepitud por otros medios) + ' + v.m + ' (muertes evitadas) = ' + t + '.'), nota('Mientras sigas estrictamente el zoroastrismo no haces tiradas de envejecimiento y no puedes morir: las heridas mortales te Incapacitan.')] };
  }, 'Regla de la p. 117: un punto de Warping al año, otro cada vez que ganes Aging o Decrepitud por otros medios y otro cuando fueras a morir por heridas o un golpe letal. La Decrepitud o el Warping que dan otros efectos los lleva el máster; si ya estás bajo el efecto de un Ritual de longevidad, este lo pierde.'))];
}

/* ------------------------------------------------------------------ pestaña «Compañero mítico: los zahids» (pp. 117-118) */
function zahids() {
  return [sinDado(calc('Zahid: Virtudes obligatorias y puntos que quedan (p. 117)', [{ k: 'd', l: 'Puntos de Defectos del personaje (hasta 10)', v: 10, min: 0 }, { k: 'sh', l: 'Es un shaykh (dirige una tariqa)', chk: true },
    { k: 't', l: 'Dónde vive', op: [['m', 'En tierras musulmanas'], ['o', 'En otro sitio']], v: 'm' }], v => {
    const d = Math.min(10, v.d), oblig = 10, vSocial = v.t === 'm' ? 1 : 0, vCer = v.sh ? 1 : 0, dFor = (v.t === 'o' ? 3 : 0) + (v.sh ? 3 : 0);
    const vObl = oblig + vSocial + vCer, vTot = 2 * d, L = [];
    L.push(linea('Virtudes que se toman obligatoriamente:', 'Fe verdadera (3) + Meditation (3) + Understanding (3) + Second Sight (1) = ' + oblig + ' puntos' + (vSocial ? ', más 1 por la Virtud social (Wise One o ‘Alim)' : '') + (vCer ? ', más 1 por Ceremony (shaykh)' : '') + ' = ' + vObl + '.'),
      linea('Defectos obligatorios:', dFor ? ((v.t === 'o' ? 'Outsider (Muslim), Mayor: 3' : '') + (v.t === 'o' && v.sh ? ' + ' : '') + (v.sh ? 'Dependent (tariqa), Mayor de Historia: 3' : '') + ' = ' + dFor + ' puntos.') : 'ninguno.'),
      linea('Con ' + d + ' puntos de Defectos:', 'dispones de ' + vTot + ' puntos de Virtudes (dos por cada Defecto, como Compañero mítico): quedan ' + (vTot - vObl) + ' libres, y ' + (d - dFor) + ' de Defectos por elegir.'));
    if (v.d > 10) L.push(nota('El máximo son 10 puntos de Defectos: se cuentan 10.'));
    if (d - dFor < 0) L.push(aviso('Los Defectos obligatorios (' + dFor + ') pasan de los ' + d + ' puntos que has puesto.', false));
    if (vTot < vObl) L.push(aviso('Faltan ' + (vObl - vTot) + ' puntos de Virtudes: necesitas al menos ' + Math.ceil(vObl / 2) + ' puntos de Defectos para equilibrar (con solo lo obligatorio del libro, 5).', false));
    L.push(nota('La Virtud Zahid es gratuita. Con 10 puntos de Defectos, tras las Virtudes obligatorias (10) quedan 10 de Virtudes y 10 de Defectos, como dice el libro.'));
    return { base: null, lineas: L };
  }, 'Cifras de la p. 117: Fe verdadera (Mayor General), Meditation (Mayor Sobrenatural, Método), Understanding (Mayor Sobrenatural, Poder) y Second Sight (Menor Sobrenatural) suman 10 puntos; el libro dice que quedan 10 de Defectos y 10 de Virtudes (por tanto, 20 de Virtudes con 10 de Defectos: dos por uno) y que hay que tomar al menos 5 de Defectos para equilibrar. Un Estatus Social (Wise One o ‘Alim, Menor, si vive en tierras musulmanas; Outsider (Muslim), Defecto Mayor, si no) y, si es shaykh, Ceremony (Virtud Menor Sobrenatural) y Dependent (Defecto Mayor de Historia). Lectura: la Virtud social cuesta 1 punto y esos Defectos obligatorios cuentan para los puntos de Defectos del personaje.')),
  sinDado(calc('Zahid: los 90 px de Habilidades mínimas (p. 118)', [{ k: 'co', l: 'Concentración (mín. 1)', v: 1, min: 0 }, { k: 'dl', l: 'Dominion Lore (mín. 1)', v: 1, min: 0 }, { k: 'il', l: 'Derecho islámico (mín. 1)', v: 1, min: 0 },
    { k: 'me', l: 'Meditation (mín. 3)', v: 3, min: 0 }, { k: 'ss', l: 'Second Sight (mín. 2)', v: 2, min: 0 }, { k: 'ti', l: 'Teología: Islam (mín. 2)', v: 2, min: 0 }, { k: 'un', l: 'Understanding (mín. 2)', v: 2, min: 0 }], v => {
    const mins = { co: 1, dl: 1, il: 1, me: 3, ss: 2, ti: 2, un: 2 }, ks = Object.keys(mins), tot = ks.reduce((s, k) => s + coste(v[k]), 0), bajos = ks.filter(k => v[k] < mins[k]);
    const L = [linea('Puntos de experiencia gastados en ellas:', tot + ' (los mínimos cuestan 5 + 5 + 5 + 30 + 15 + 15 + 15 = 90).')];
    if (bajos.length) L.push(aviso('Hay Habilidades por debajo del mínimo del libro.', false));
    else L.push(aviso(tot === 90 ? 'Justo los mínimos: 90 px.' : 'Pasas de los mínimos: ' + (tot - 90) + ' px de más (el resto de la experiencia se gasta como se quiera).', true));
    L.push(nota('Son una Habilidad Arcana y dos Académicas; para otras de esos tipos hacen falta las Virtudes apropiadas.'));
    return { base: null, lineas: L };
  }, 'Mínimos de la p. 118, que suman 90 px con el coste 5 × n × (n + 1) / 2 de las reglas básicas; el libro dice que el resto de la experiencia se gasta como quiera el jugador.'))];
}

export const CALC = {
  'e-antepasados': baraka,
  'e-figuras': figuras,
  'e-pilares': pilares,
  'e-calendario': calendario,
  'e-lugares': aura,
  'e-familia': herencia,
  'e-biblioteca': biblioteca,
  'e-extranjeros': extranjeros,
  'e-virtudes': consultaVyD,
  'e-sufies': sufies,
  'e-zoroastrianos': zoroastrianos,
  'e-zahids': zahids
};
