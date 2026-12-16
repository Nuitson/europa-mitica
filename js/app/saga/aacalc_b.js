/* Calculadoras de «Art & Academe», grupo B (cap. IV «Medicine»: las facultades, los humores, la complexión, las No-Naturales, las heridas, la enfermedad,
   los médicos y la práctica de la medicina, de la cirugía y del boticario): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js). Las fórmulas
   y las tablas son las del libro (pp. 36-66; entre paréntesis, la página); donde el libro no aclara algo (qué tiradas son de estrés, redondeos, qué cuenta
   como «modificador aplicable»), se dice en la nota de la calculadora. */
import { h } from '../base.js';
import { calc, dec, linea, sg, tablaDe } from './tradiciones.js';

const aviso = t => h('p', { class: 'warn', text: t });
const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
const num = v => Number(v) || 0;

/* ---------- las cifras del libro (p. 46) */
const NIVELES = [['Minor', 'Menor (Minor)'], ['Serious', 'Seria (Serious)'], ['Major', 'Mayor (Major)'], ['Critical', 'Crítica (Critical)']];
const NIVEL_ES = { Minor: 'Menor', Serious: 'Seria', Major: 'Mayor', Critical: 'Crítica' };
const BASE_GRAV = { Minor: 6, Serious: 9, Major: 12, Critical: 15 };
const PENAL_ENF = { Minor: '−1', Serious: '−3, o un Defecto menor', Major: '−5, o un Defecto mayor', Critical: 'no puede actuar' };
const INTERVALOS = [['Week', 'Semana (Week)'], ['Month', 'Mes (Month)'], ['Season', 'Estación (Season)'], ['Lifelong', 'De por vida (Lifelong)']];
const INT_ES = { Week: 'semana', Month: 'mes', Season: 'estación', Lifelong: 'de por vida' };
const MOD_INT = { Week: 0, Month: 1, Season: 3, Lifelong: 10 };
const MOD_EST = { 4: -1, 6: 0, 9: 1, 12: 3 };
const MOD_MEJ = { 10: -1, 12: 0, 15: 1, 18: 3 };
const SIGUIENTE = { Minor: 'Serious', Serious: 'Major', Major: 'Critical' };
const ANTERIOR = { Serious: 'Minor', Major: 'Serious', Critical: 'Major' };
const OP_EST = [['4', '4'], ['6', '6'], ['9', '9'], ['12', '12']];
const OP_MEJ = [['10', '10'], ['12', '12'], ['15', '15'], ['18', '18']];

/* la gravedad (Severity) de una enfermedad (p. 47): base + intervalo + FD estable + FD de mejora; con «de por vida» no hay FD de mejora */
function gravedad(nivel, inter, est, mej) {
  const ls = [];
  let g = BASE_GRAV[nivel], av = '';
  ls.push(linea('Gravedad base:', g + ' (enfermedad ' + NIVEL_ES[nivel].toLowerCase() + ').'));
  g += MOD_INT[inter]; ls.push(linea('Intervalo (' + INT_ES[inter] + '):', sg(MOD_INT[inter]) + '.'));
  g += MOD_EST[est]; ls.push(linea('FD estable ' + est + ':', sg(MOD_EST[est]) + '.'));
  if (inter === 'Lifelong') ls.push(linea('FD de mejora:', 'no tiene (con intervalo de por vida no hay mejora); el FD estable solo vale para la tirada de evitar el contagio.'));
  else {
    g += MOD_MEJ[mej]; ls.push(linea('FD de mejora ' + mej + ':', sg(MOD_MEJ[mej]) + '.'));
    if (num(mej) <= num(est)) av = 'El FD de mejora (' + mej + ') debe ser siempre mayor que el estable (' + est + ').';
  }
  return { g: g, ls: ls, aviso: av };
}

/* ---------- las enfermedades del libro (pp. 47-51): [nombre, humor, nivel, gravedad, FD estable, FD de mejora, intervalo, causa] */
const ENF = [
  ["The Ague", "Phlegmatic", "Major", 14, "9", "15", "Week", "Non-Natural"],
  ["Anal Fistula", "Melancholic", "Minor", 5, "4", "10", "Month", "Non-Natural"],
  ["Apoplexy", "Sanguine", "Critical", 16, "6", "15", "Week", "Contra-Natural"],
  ["Bloody Flux", "Phlegmatic", "Serious", 9, "6", "12", "Week", "Non-Natural"],
  ["Chaudepysse", "Choleric", "Minor", 9, "6", "12", "Season", "Contra-Natural"],
  ["Childbed Fever", "Sanguine", "Major", 11, "6", "10", "Week", "Contra-Natural"],
  ["Coryza", "Phlegmatic", "Minor", 4, "4", "10", "Week", "Non-Natural"],
  ["Diabetes", "Sanguine", "Minor", 14, "4", "n/a", "Lifelong", "Non-Natural"],
  ["Erysipelas", "Choleric", "Minor", 6, "6", "10", "Month", "Non-Natural"],
  ["The Falling Evil", "Phlegmatic", "Major", 16, "6", "15", "Season", "Contra-Natural"],
  ["Febris Semitertiana", "Choleric", "Major", 18, "12", "18", "Week", "Contra-Natural"],
  ["Gangrene", "Sanguine", "Minor", 8, "9", "15", "Week", "Contra-Natural"],
  ["Garotillo", "Choleric", "Serious", 9, "6", "12", "Week", "Non-Natural"],
  ["Leprosy", "Melancholic", "Major", 21, "n/a", "n/a", "Lifelong", "Contra-Natural"],
  ["Leprosy, Hermetic", "Melancholic", "Critical", 16, "6", "12", "Month", "Contra-Natural"],
  ["Phimosis", "Choleric", "Minor", 6, "6", "10", "Month", "Non-Natural"],
  ["Phthisis", "Phlegmatic", "Major", 17, "9", "18", "Month", "Contra-Natural"],
  ["Pneumonia", "Phlegmatic", "Serious", 9, "6", "12", "Week", "Contra-Natural"],
  ["Quinsy", "Phlegmatic", "Serious", 9, "6", "10", "Month", "Contra-Natural"],
  ["Rabies", "Choleric", "Serious", 13, "9", "18", "Week", "Contra-Natural"],
  ["Saint Anthony’s Fire", "Sanguine", "Minor", 12, "6", "18", "Season", "Contra-Natural"],
  ["Scrofula", "Melancholic", "Serious", 10, "6", "12", "Month", "Non-Natural"],
  ["Stones", "Choleric or Phlegmatic", "Serious", 11, "9", "15", "Week", "Non-Natural"],
  ["Suffusio", "Melancholic", "Serious", 11, "9", "12", "Month", "Contra-Natural"],
  ["Tumor, Consumptive", "Sanguine and Melancholic", "Serious", 10, "6", "12", "Month", "Non-Natural"],
  ["Variola", "Choleric", "Serious", 11, "9", "15", "Week", "Contra-Natural"],
  ["Worms", "Sanguine", "Minor", 9, "6", "12", "Season", ""],
];
const INGR = [
  ["Agrimony", "hot 1, dry 1, Jupiter in Cancer", "affects liver, spleen, kidneys, & joints, cleansing and binding", {"hot": 1, "dry": 1}],
  ["Amber", "hot 3, dry 3, Jupiter in Cancer", "affects head & lungs, stops bleeding", {"hot": 3, "dry": 3}],
  ["Angelica", "hot 3, dry 3, Sun in Leo", "affects heart, stomach & womb, resists poison", {"hot": 3, "dry": 3}],
  ["Balm", "hot 2, moist 2, Jupiter in Cancer", "affects lungs, heart, & stomach, cheers heart & mind", {"hot": 2, "moist": 2}],
  ["Betony", "hot 2, dry 2, Jupiter in Aries", "affects head, lungs, kidneys, & heart, diuretic", {"hot": 2, "dry": 2}],
  ["Blessed Thistle", "hot 2, dry 2, Mars in Aries", "affects head & heart, opens channels & cleanses", {"hot": 2, "dry": 2}],
  ["Coltsfoot", "cold 1, dry 1, Venus in Cancer", "affects lungs, treats inflammation", {"cold": 1, "dry": 1}],
  ["Dandelion", "cold 2, dry 2, Jupiter in Cancer", "affects stomach & liver, opening & cleansing", {"cold": 2, "dry": 2}],
  ["Eyebright", "hot 1, dry 1, Sun in Leo", "affects eyes & head, restores sight & strengthens brain", {"hot": 1, "dry": 1}],
  ["Fox Lungs", "cold 2, dry 3, Jupiter in Cancer", "affects lungs, strengthens stamina", {"cold": 2, "dry": 3}],
  ["Geodetes", "cold 1, dry 3, Mars in Scorpio", "affect the male sex organs", {"cold": 1, "dry": 3}],
  ["Gold", "hot 1, moist 1, Sun in Leo", "affects the heart, strengthens vital faculty", {"hot": 1, "moist": 1}],
  ["Henbane", "cold 4, Saturn in Aquarius", "affects joints & inflammations, narcotic", {"cold": 4}],
  ["Hops", "hot 2, dry 2, Mars in Virgo", "affects liver & spleen, purges phlegm", {"hot": 2, "dry": 2}],
  ["Ivory", "cold 2, dry 3, Venus in Leo", "affects heart & stomach, promotes fertility", {"cold": 2, "dry": 3}],
  ["Jasper", "hot 2, moist 2, Venus in Sagittarius", "affects womb & blood, aids childbirth & stops bleeding", {"hot": 2, "moist": 2}],
  ["Lead", "cold 3, dry 2, Saturn in Cancer", "affects any inflammation, dries up humors", {"cold": 3, "dry": 2}],
  ["Lettuce", "cold 2, moist 2, Moon", "affects most parts of body, calming", {"cold": 2, "moist": 2}],
  ["Mallow", "cold 1, moist 1, Venus in Virgo", "affects bowel, purges choler", {"cold": 1, "moist": 1}],
  ["Millipedes, boiled in oil", "hot 3, moist 2, Jupiter in Libra", "affect kidneys & liver, diuretic", {"hot": 3, "moist": 2}],
  ["Pyrites", "hot 3, dry 1, Sun in Aries", "affect the sight, cleanses and disperses", {"hot": 3, "dry": 1}],
  ["Sapphire", "cold 1, dry 3, Mercury in Virgo", "affects the bowels & senses, resists poison", {"cold": 1, "dry": 3}],
  ["Senna", "hot 2, moist 1, Mercury in Aries", "affects head, heart, liver, spleen, purges melancholy", {"hot": 2, "moist": 1}],
  ["Swallows", "hot 1, moist 2, Sun in Taurus", "affect head, eyes, & throat, prevent drunkenness", {"hot": 1, "moist": 2}],
  ["Thyme", "hot 3, dry 3, Venus in Cancer", "affects head, lungs, stomach and womb, promotes menstruation", {"hot": 3, "dry": 3}],
  ["Valerian", "hot 1, dry 2, Mercury in Leo", "affects heart, bowels, & kidneys, astringent", {"hot": 1, "dry": 2}],
  ["Viper Flesh", "hot 3, moist 3, Mercury in Pisces", "affect nerves, resist poison", {"hot": 3, "moist": 3}],
  ["Willow", "cold 2, dry 2, Moon in Aries", "affects head & joints, cleansing & pain relief", {"cold": 2, "dry": 2}],
];

const CAUSAS = {
  moist: ["Climate: outward moisture, south & west winds, bathing (especially after a meal), spring, western nations", "Diet: excessive food, moistening food & drink", "Exercise: moderate rest", "Sleep: excessive sleep (especially in the day)", "Evacuation: retention of excretia", "Emotions: sanguine emotions, laetitia", "Sensory Species: bright colors, joyful music"],
  hot: ["Climate: outward heat (the sun, fires, hot baths), south & east winds, summer, southern nations", "Diet: fasting, hot foods & drinks", "Exercise: moderate exercise, light massage", "Sleep: moderate sleep", "Evacuation: no causes", "Emotions: choleric emotions, ira", "Sensory Species: discordant sounds (e.g. braying trumpets, clashing of cymbals), the sight of violence & rapidly moving objects (e.g. twirling flags)"],
  cold: ["Climate: external cold, west & north winds, excessive heat such as very hot air, thermal waters & prolonged moderate heat that relaxes the body too much, winter, northern nations", "Diet: excessive food, cooling foods & drinks", "Exercise: excessive exercise or repose", "Sleep: wakefulness", "Evacuation: excessive retention of excretions", "Emotions: phlegmatic emotions, timor", "Sensory Species: the sight of gentle motion (e.g. flowing water & waves), fluttering or tinkling sounds"],
  dry: ["Climate: north & east winds, external cold (which congeals humors and obstructs moistening nutrients), excessive heat, autumn, eastern nations", "Diet: fasting, drying foods & drink", "Exercise: strenuous exercise", "Sleep: excessive wakefulness", "Evacuation: violent evacuations (including sexual intercourse)", "Emotions: melancholy emotions, tristitia", "Sensory Species: muted colors, mournful sounds"],
};
const ALIMENTOS = ["Heating & Moistening Foods: mead, egg yolk, fresh bread, soft cheese, butter, shellfish, chicken, veal, lamb, asparagus, turnip, chickpeas, beans, olive oil, figs, raisins, dates, nuts, oats", "Cooling & Drying Foods: beef, mutton, lentils, citrons, quinces, capers, olives", "Cooling & Moistening Foods: milk, egg white, cottage cheese, fish, spinach, lettuce, cucumber, pears, apples, berry fruits, barley, ale", "Heating & Drying Foods: old bread, hard cheese, onions, leeks, garlic, artichokes, cabbage, carrot, parsnip, fennel, venison, hare, wine"];

const ENF_ES = { 'The Ague': 'El ague (fiebre; The Ague)', 'Anal Fistula': 'Fístula anal', 'Apoplexy': 'Apoplejía', 'Bloody Flux': 'Flujo de sangre (Bloody Flux)', 'Chaudepysse': 'Chaudepysse', 'Childbed Fever': 'Fiebre puerperal',
  'Coryza': 'Coriza (resfriado)', 'Diabetes': 'Diabetes', 'Erysipelas': 'Erisipela', 'The Falling Evil': 'El mal caído (epilepsia)', 'Febris Semitertiana': 'Febris semitertiana', 'Gangrene': 'Gangrena', 'Garotillo': 'Garotillo',
  'Leprosy': 'Lepra', 'Leprosy, Hermetic': 'Lepra hermética', 'Phimosis': 'Fimosis', 'Phthisis': 'Tisis', 'Pneumonia': 'Neumonía', 'Quinsy': 'Angina (Quinsy)', 'Rabies': 'Rabia', 'Saint Anthony’s Fire': 'Fuego de San Antonio',
  'Scrofula': 'Escrófula', 'Stones': 'Cálculos (Stones)', 'Suffusio': 'Suffusio', 'Tumor, Consumptive': 'Tumor consuntivo', 'Variola': 'Viruela (Variola)', 'Worms': 'Gusanos (Worms)' };
const HUM_TXT = { 'Phlegmatic': 'flemática', 'Melancholic': 'melancólica', 'Sanguine': 'sanguínea', 'Choleric': 'colérica', 'Choleric or Phlegmatic': 'colérica o flemática', 'Sanguine and Melancholic': 'sanguínea y melancólica' };
const CAUSA_ES = { 'Non-Natural': 'No-Natural', 'Contra-Natural': 'Contra-Natural', '': 'sin indicar' };

function consultaEnfermedades() {
  const op = (t, a) => h('select', { 'aria-label': t }, a.map(o => h('option', { value: o[0] }, o[1])));
  const selH = op('Humor', [['', 'Cualquier humor'], ['Sanguine', 'Sanguínea'], ['Choleric', 'Colérica'], ['Melancholic', 'Melancólica'], ['Phlegmatic', 'Flemática']]);
  const selN = op('Nivel', [['', 'Cualquier nivel']].concat(NIVELES));
  const selI = op('Intervalo', [['', 'Cualquier intervalo']].concat(INTERVALOS));
  const selC = op('Causa', [['', 'Cualquier causa'], ['Non-Natural', 'No-Natural'], ['Contra-Natural', 'Contra-Natural']]);
  const maxG = h('input', { type: 'number', inputmode: 'numeric', value: '', placeholder: '—', style: 'width:5em', 'aria-label': 'Gravedad máxima' });
  const dest = h('div', { style: 'margin-top:6px' });
  const lab = (t, el) => h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [t, el]);
  function pinta() {
    const f = ENF.filter(e => (!selH.value || e[1].includes(selH.value)) && (!selN.value || e[2] === selN.value) && (!selI.value || e[6] === selI.value) && (!selC.value || e[7] === selC.value) && (maxG.value === '' || e[3] <= num(maxG.value)));
    const filas = f.map(e => [ENF_ES[e[0]] || e[0], HUM_TXT[e[1]] || e[1], NIVEL_ES[e[2]], String(e[3]), e[4], e[5], INT_ES[e[6]], CAUSA_ES[e[7]]]);
    dest.replaceChildren(filas.length ? tablaDe('Enfermedades del libro (' + filas.length + ' de ' + ENF.length + ')', ['Enfermedad', 'Humor', 'Nivel', 'Gravedad', 'FD estable', 'FD mejora', 'Intervalo', 'Causa'], filas,
      'Cifras de las fichas del libro (pp. 47-51). «n/a»: las enfermedades de por vida no tienen FD de mejora y la lepra tampoco FD estable (no hay forma de evitarla). La Gravedad de la diabetes (14) y la de la lepra (21) son las del libro: la fórmula de la p. 47 daría una más (15 y 22).') : h('p', { class: 'fh', text: 'Ninguna enfermedad cumple el filtro.' }));
  }
  [selH, selN, selI, selC, maxG].forEach(el => { el.addEventListener('change', pinta); el.addEventListener('input', pinta); });
  const sec = h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: 'Consulta de enfermedades (con filtro)' }),
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, [lab('Humor', selH), lab('Nivel', selN), lab('Intervalo', selI), lab('Causa', selC), lab('Gravedad máxima', maxG)]), dest,
    h('p', { class: 'fh', text: 'Todas las enfermedades del libro en una tabla (las tres pestañas de enfermedades tienen la misma); para el texto de cada una, mira su ficha. La causa es la que el libro anota entre paréntesis en cada descripción («Worms» no la trae).' })]);
  pinta();
  return sec;
}

/* ---------- el contagio (p. 46) y la posesión de un demonio de enfermedad (p. 45) */
function contagio() {
  return calc('Evitar el contagio (tirada de Evitar la enfermedad)', [
    { k: 'enf', l: 'Enfermedad', op: [['', 'Otra (FD estable a mano)']].concat(ENF.filter(e => e[4] !== 'n/a').map(e => [e[4], (ENF_ES[e[0]] || e[0]) + ' (FD estable ' + e[4] + ')'])), v: '' },
    { k: 'fd', l: 'FD estable (si es otra)', v: 6, min: 0 }, { k: 'sta', l: 'Vitalidad', v: 0 }, { k: 'cv', l: 'Modificador de Condiciones de Vida', v: 0 },
    { k: 'cor', l: 'Puntuación de Corpus (solo un mago; 0 si no)', v: 0, min: 0 }, { k: 'her', l: 'Penalización por heridas (en negativo, p. ej. −3)', v: 0 }], v => {
    const fd = v.enf ? num(v.enf) : num(v.fd), forma = Math.ceil(v.cor / 5), base = v.sta + v.cv + forma + v.her;
    const ls = [linea('Total sin el dado:', v.sta + ' (Vitalidad) ' + sg(v.cv) + ' (Condiciones de Vida) ' + sg(forma) + ' (Corpus/5, bonificación de Forma) ' + sg(v.her) + ' (heridas) = ' + base + '.'),
      linea('Factor de Dificultad:', fd + ' (el FD estable de la enfermedad).')];
    ls.push(linea('Si falla:', 'empieza a notar los síntomas pasado el periodo de incubación: normalmente menos de la mitad del intervalo (con intervalo de un mes, a lo sumo dos semanas después).'));
    ls.push(linea('Si pifia:', 'se contagia, pero con la enfermedad un escalón más grave de lo normal (una Mayor, por ejemplo, será Crítica).'));
    return { base: base, pifia: 1, res: t => (t >= fd ? 'Evita la enfermedad (' + t + ' contra ' + fd + ').' : 'Se contagia (' + t + ' contra ' + fd + '): sufrirá la penalización de la enfermedad cuando pase la incubación.'), lineas: ls };
  }, 'P. 46. La penalización por enfermedad no se suma aquí, pero sí la de las heridas. El libro dice en un sitio que el total «debe superar» el FD estable y, en el ejemplo del demonio (p. 45), que vale con igualarlo («o mayor»): aquí se usa lo corriente, que igualar basta. La bonificación de Forma es la de ArM5 (p. 77), Corpus/5 redondeado hacia arriba (el libro escribe «Corpus/5»). El libro solo dice que una pifia agrava la enfermedad, sin precisar cuántos dados de pifia: se pone uno.');
}
function demonio() {
  return calc('Demonio de enfermedad: Poder «Diseased Possession»', [{ k: 'sev', l: 'Gravedad (Severity) de la enfermedad que inflige', v: 10, min: 1 }, { k: 'might', l: 'Might infernal del demonio', v: 10, min: 0 }, { k: 'res', l: 'La víctima tiene Resistencia mágica', chk: true }], v => {
    const pts = Math.ceil(v.sev / 5), minimo = pts + 1, ls = [];
    ls.push(linea('Might para infligir la enfermedad:', pts + ' (1 por cada 5 puntos o fracción de Gravedad ' + v.sev + ').'));
    ls.push(linea('Might mínimo gastado en la posesión:', minimo + ' (los anteriores más 1 para mantenerla).'));
    if (v.might < minimo) ls.push(aviso('Con ' + v.might + ' de Might el demonio no llega al mínimo (' + minimo + '): no puede infligir esta enfermedad. Además, un ser que cause una enfermedad necesita un Might al menos igual a su Gravedad (' + v.sev + ') (p. 46).'));
    else {
      ls.push(linea('Le quedan en su reserva de Might:', String(v.might - minimo) + ' (puede gastarlos en otros Poderes o en volver a infligir la enfermedad si la víctima se recupera; siempre ha de guardar al menos 1 punto para mantener la posesión).'));
      if (v.res) ls.push(linea('Total de Penetración contra la Resistencia mágica:', (v.might - 5 * minimo) + ' (Might del demonio − 5 × los puntos de su reserva gastados, ' + minimo + ').'));
      ls.push(linea('La víctima se salva:', 'con una tirada de Evitar la enfermedad contra el FD estable de la enfermedad: si la logra, expulsa al demonio al instante.'));
    }
    return { base: null, lineas: ls };
  }, 'P. 45 («Demons of Disease»). Ejemplo del libro: un Demonio de Escrófula con Might infernal 10 contra una enfermedad de Gravedad 10: 2 puntos para la enfermedad y 1 para sostener la posesión, 3 en total; contra Resistencia mágica su Total de Penetración sería −5 (10 − 5 × 3). Sin periodo de incubación; si se exorciza o destruye al demonio con magia, los síntomas cesan al instante (el daño ya hecho se queda).');
}

/* ---------- la tirada de recuperación y la crisis (pp. 46-47) */
function recuperacion() {
  return calc('Tirada de recuperación de la enfermedad (Disease Recovery roll)', [
    { k: 'etapa', l: 'Estado actual de la enfermedad', op: NIVELES, v: 'Serious' }, { k: 'est', l: 'FD estable', op: OP_EST, v: '6' }, { k: 'mej', l: 'FD de mejora', op: OP_MEJ, v: '12' },
    { k: 'sta', l: 'Vitalidad', v: 0 }, { k: 'med', l: 'Medicina del médico (0 si su Total de Pronóstico no supera la Gravedad)', v: 0, min: 0 }, { k: 'cor', l: 'Puntuación de Corpus (mago; 0 si no)', v: 0, min: 0 },
    { k: 'her', l: 'Penalización por heridas (en negativo)', v: 0 }, { k: 'mod', l: 'Modificadores de recuperación (pestaña «Modificadores de recuperación»)', v: 0 }, { k: 'mag', l: 'Ayuda mágica', v: 0, min: 0 },
    { k: 'est3', l: 'Resultados «estable» seguidos desde el último cambio (+3 cada uno)', v: 0, min: 0 }, { k: 'cri', l: 'En crisis: penalización acumulada (en positivo)', v: 0, min: 0 }], v => {
    const forma = Math.ceil(v.cor / 5), base = v.sta + v.med + forma + v.her + v.mod + v.mag + 3 * v.est3 - v.cri, est = num(v.est), mej = num(v.mej), critica = v.etapa === 'Critical';
    const ls = [linea('Total sin el dado:', v.sta + ' (Vitalidad) ' + sg(v.med) + ' (Medicina) ' + sg(forma) + ' (Corpus/5) ' + sg(v.her) + ' (heridas) ' + sg(v.mod) + ' (recuperación) ' + sg(v.mag) + ' (magia) ' + sg(3 * v.est3) + ' (+3 × ' + v.est3 + ' estables)' + (v.cri ? ' −' + v.cri + ' (crisis)' : '') + ' = ' + base + '.')];
    if (critica) ls.push(linea('En crisis:', 'dos tiradas al día (al amanecer y al anochecer). Con 0 o menos, la enfermedad entra en su fase terminal y el personaje muere en un día; con ' + est + ' o más (el FD estable) la crisis pasa a una enfermedad Mayor; con cualquier otro resultado empeora un poco: −1 acumulado a las siguientes tiradas hasta que mejore o muera. Quien sobrevive a una crisis gana un punto de envejecimiento en una Característica adecuada.'));
    else ls.push(linea('Resultados:', 'por debajo de ' + est + ', empeora un escalón; de ' + est + ' a ' + (mej - 1) + ', sigue igual (y la próxima tirada lleva +3, acumulable); con ' + mej + ' o más, mejora un escalón (y si ya es Menor, se cura).'));
    return { base: base, pifia: 0, res: t => {
      if (critica) return t <= 0 ? 'Fase terminal: muere en un día.' : t >= est ? 'La crisis se resuelve: pasa a enfermedad Mayor y la recuperación sigue con normalidad.' : 'Empeora un poco: −1 acumulado a las siguientes tiradas de la crisis.';
      if (t < est) return 'Empeora: la enfermedad pasa de ' + NIVEL_ES[v.etapa].toLowerCase() + ' a ' + NIVEL_ES[SIGUIENTE[v.etapa]].toLowerCase() + (v.etapa === 'Major' ? ' (crisis)' : '') + ', y cambia su Gravedad.';
      if (t < mej) return 'Se mantiene estable (' + t + '): sin cambios, y +3 a la próxima tirada de recuperación, acumulable hasta que mejore o empeore.';
      return v.etapa === 'Minor' ? 'Mejora (' + t + '): ¡la enfermedad se cura!' : 'Mejora: pasa de ' + NIVEL_ES[v.etapa].toLowerCase() + ' a ' + NIVEL_ES[ANTERIOR[v.etapa]].toLowerCase() + '.';
    }, lineas: ls };
  }, 'Pp. 46-47: «Stamina + Medicine* + (Corpus/5) + Wound Penalty + Recovery Modifiers + stress die»; * la Medicina solo se suma si el Total de Pronóstico del médico supera la Gravedad (pp. 58-59). Se tira con dado de estrés sin dados de pifia (el libro no los menciona). Una enfermedad de por vida no mejora ni empeora sin ayuda sobrenatural. Quien no descansa puede empeorarla (reglas de actividades con heridas, ArM5 pp. 178-179, con la penalización por enfermedad). Con el FD de mejora igual al estable no hay resultado intermedio: el libro exige que el de mejora sea siempre mayor.');
}
function gravedadCalc(titulo, nota) {
  return calc(titulo, [{ k: 'nivel', l: 'Penalización de la enfermedad', op: NIVELES, v: 'Minor' }, { k: 'inter', l: 'Intervalo entre tiradas', op: INTERVALOS, v: 'Month' }, { k: 'est', l: 'FD estable', op: OP_EST, v: '6' }, { k: 'mej', l: 'FD de mejora', op: OP_MEJ, v: '10' }], v => {
    const r = gravedad(v.nivel, v.inter, v.est, v.mej), ls = r.ls.slice();
    ls.push(linea('Gravedad final:', String(r.g) + ' (penalización: ' + PENAL_ENF[v.nivel] + ').'));
    if (r.aviso) ls.push(aviso(r.aviso));
    return { base: null, lineas: ls };
  }, nota);
}

/* ---------- humores, complexión y No-Naturales (pp. 37-43) */
const COMPLEXIONES = { Sanguine: ['Sanguínea', 'caliente y húmeda', 'Heating & Moistening', 'Cooling & Drying'], Choleric: ['Colérica', 'caliente y seca', 'Heating & Drying', 'Cooling & Moistening'],
  Melancholic: ['Melancólica', 'fría y seca', 'Cooling & Drying', 'Heating & Moistening'], Phlegmatic: ['Flemática', 'fría y húmeda', 'Cooling & Moistening', 'Heating & Drying'] };
const CALIDAD_ES = { hot: 'calor', cold: 'frío', moist: 'humedad', dry: 'sequedad' };
function alimentos(cat) {
  const f = ALIMENTOS.find(a => a.startsWith(cat + ' Foods:'));
  return f ? f.slice(f.indexOf(':') + 2) : '';
}
function dieta() {
  return calc('Dieta para la complexión (contrarrestar el humor dominante)', [{ k: 'cx', l: 'Complexión del paciente', op: Object.keys(COMPLEXIONES).map(k => [k, COMPLEXIONES[k][0]]), v: 'Sanguine' },
    { k: 'ext', l: 'Exceso actual (la complexión se acentúa)', chk: true }], v => {
    const c = COMPLEXIONES[v.cx], ls = [linea('Complexión ' + c[0].toLowerCase() + ':', 'piel ' + c[1] + '.')];
    ls.push(linea('Alimentos que la refuerzan (mejor moderarlos):', alimentos(c[2]) + '.'));
    ls.push(linea('Alimentos que la contrarrestan (' + c[3].toLowerCase() + '):', alimentos(c[3]) + '.'));
    ls.push(h('p', { class: 'fh', text: v.ext ? 'Con un exceso, se prescribe sobre todo la dieta que contrarresta, junto a ejercicio, sueño y emociones de la cualidad opuesta (ver las cajas de causas).' : 'En eucrasia basta con una dieta templada; la que contrarresta sirve para corregir el desequilibrio de la estación.' }));
    return { base: null, lineas: ls };
  }, 'Pp. 41-43. El libro da las listas de alimentos por cualidad y explica que la dieta se usa para equilibrar el humor; que se contrarreste con la cualidad opuesta es la lectura natural de la doctrina humoral, no una fórmula explícita del libro.');
}
function causasCalidad() {
  return calc('Causas de una cualidad (No-Naturales)', [{ k: 'q', l: 'Cualidad', op: Object.keys(CAUSAS).map(k => [k, CALIDAD_ES[k][0].toUpperCase() + CALIDAD_ES[k].slice(1)]), v: 'hot' }], v => {
    const ls = CAUSAS[v.q].map(t => h('p', { class: 'fh', text: t }));
    return { base: null, lineas: ls };
  }, 'P. 42. Las listas son las de las cajas del libro (en inglés).');
}

/* ---------- las heridas graves (p. 43, regla opcional) */
function secuelas() {
  return calc('Secuelas de una herida incapacitante (regla opcional)', [{ k: 'sta', l: 'Vitalidad', v: 0 }, { k: 'mod', l: 'Otros modificadores', v: 0 }], v => {
    const base = v.sta + v.mod;
    return { base: base, pifia: 0, res: t => t >= 6 ? 'Supera el FD 6 (' + t + '): sin secuela.' : 'Falla (' + t + ' contra 6): la herida deja una complicación duradera, un Defecto menor (ver «Surgical Intervention», p. 62, para ejemplos según la zona).',
      lineas: [linea('Total sin el dado:', base + '.'), linea('Factor de Dificultad:', '6 (solo cuando se inflige una herida incapacitante).')] };
  }, 'P. 43 («Lasting Consequences of Serious Damage»): tirada de Vitalidad contra FD 6 en cuanto se inflige una herida incapacitante. Es una regla opcional.');
}

/* ---------- ingresos y práctica de los médicos (pp. 50-57) */
const BRACKETS = [['Trivial', 10], ['Minor', 20], ['Lesser', 40], ['Typical', 100], ['Greater', 250], ['Legendary', 1000]];
const BR_ES = { Trivial: 'Trivial', Minor: 'Menor', Lesser: 'Inferior (Lesser)', Typical: 'Típico', Greater: 'Mayor (Greater)', Legendary: 'Legendario' };
function ingresos() {
  return calc('Ingresos de un médico o cirujano', [{ k: 'tipo', l: 'Oficio', op: [['med', 'Médico (Inteligencia + Medicina)'], ['cir', 'Cirujano (Destreza + Cirugía)']], v: 'med' }, { k: 'car', l: 'Inteligencia o Destreza', v: 0 }, { k: 'hab', l: 'Medicina o Cirugía', v: 0, min: 0 },
    { k: 'br', l: 'Categoría de ingresos del negocio', op: BRACKETS.map(b => [b[0], BR_ES[b[0]] + ' (' + b[1] + ' libras míticas al año)']), v: 'Typical' }, { k: 'sal', l: 'Graduado de Salerno (un escalón más)', chk: true }], v => {
    const i = BRACKETS.findIndex(b => b[0] === v.br), j = Math.min(BRACKETS.length - 1, i + (v.sal ? 1 : 0)), ls = [];
    ls.push(linea('Total de oficio (para las horas de trabajo):', (v.car + v.hab) + ' (' + (v.tipo === 'med' ? 'Inteligencia + Medicina' : 'Destreza + Cirugía') + ').'));
    ls.push(linea('Ingresos anuales:', BRACKETS[j][1] + ' libras míticas (' + BR_ES[BRACKETS[j][0]] + ')' + (v.sal ? ', un escalón por encima del que corresponde a su ciudad por graduarse en Salerno' : '') + '.'));
    if (v.tipo === 'cir' && j > 3) ls.push(aviso('Un cirujano de ciudad suele ganar entre Inferior y Típico; solo el que acompaña a un ejército o vive en zona de guerra gana más.'));
    return { base: null, lineas: ls };
  }, 'P. 50. Los médicos y cirujanos usan (Inteligencia + Medicina) y (Destreza + Cirugía) como Total de oficio, aunque no sean Oficios ni Profesiones; los ingresos más altos (Mayor o Legendario) son de un maestro en medicina; el empiricus, de Inferior o Trivial.');
}

/* ---------- modificadores de recuperación (p. 54) */
function modificadoresRecuperacion() {
  return calc('Modificadores de recuperación (Recovery Modifiers)', [
    { k: 'viv', l: 'Vivienda', op: [['-1', 'Pobre o insalubre (granero, casa de ciudad corriente): −1'], ['0', 'Media (habitación limpia y caliente): 0'], ['1', 'Rica o enfermería: +1']], v: '0' },
    { k: 'dieta', l: 'Dieta', op: [['-1', 'De campesino: −1'], ['0', 'De ciudadano o miembro de un covenant: 0'], ['1', 'De noble o magus: +1']], v: '0' },
    { k: 'act', l: 'Activo durante toda la curación (−1)', chk: true }, { k: 'sin', l: 'Sin instrumental quirúrgico (−3; solo tiradas de Cirugía)', chk: true },
    { k: 'herb', l: 'Sin hierbas medicinales (−3; solo tiradas de Medicina)', chk: true }, { k: 'apo', l: 'Profesión: Boticario del proveedor (reduce la falta de hierbas)', v: 0, min: 0 }, { k: 'yo', l: 'Se trata a sí mismo (−3)', chk: true }], v => {
    let m = num(v.viv) + num(v.dieta), ls = [], ex = 2;
    ls.push(linea('Vivienda y dieta:', sg(num(v.viv)) + ' y ' + sg(num(v.dieta)) + '.'));
    if (v.act) { m -= 1; ex++; ls.push(linea('Activo:', '−1.')); }
    if (v.sin) { m -= 3; ex++; ls.push(linea('Sin instrumental (tiradas de Cirugía):', '−3.')); }
    if (v.herb) { const p = Math.max(0, 3 - v.apo); m -= p; ex++; ls.push(linea('Sin hierbas (tiradas de Medicina):', '−3 reducido por el boticario (' + v.apo + ') = −' + p + ' (nunca llega a ser una bonificación).')); }
    if (v.yo) { m -= 3; ex++; ls.push(linea('Tratamiento a sí mismo:', '−3.')); }
    ls.push(linea('Modificador total:', sg(m) + '.'));
    ls.push(h('p', { class: 'fh', text: 'Cada modificador de la lista que se aplica da un dado de pifia más a las tiradas de Cirugía y Medicina (aquí: ' + [v.viv !== '0', v.dieta !== '0', v.act, v.sin, v.herb, v.yo].filter(Boolean).length + ', contando también los bonificadores positivos de vivienda y dieta).' }));
    return { base: null, lineas: ls };
  }, 'P. 54. Los modificadores son acumulativos y valen para todas las tiradas y totales de Cirugía y Medicina, incluidas las de recuperación de heridas y enfermedades. El ejemplo del libro (quien se cura a sí mismo en una casa de ciudad tiene tres dados de pifia) solo cuadra contando también el dado de pifia normal de la tirada; por eso aquí se cuenta un dado por cada modificador distinto de cero y es una interpretación.');
}

/* ---------- diagnóstico y pronóstico (p. 58) */
function pronostico() {
  return calc('Total de Pronóstico (Prognosis Total)', [{ k: 'int', l: 'Inteligencia', v: 0 }, { k: 'med', l: 'Medicina', v: 0, min: 0 }, { k: 'dieta', l: 'Modificador de dieta + Condiciones de Vida', v: 0 },
    { k: 'apo', l: 'Profesión: Boticario del proveedor de medicinas (0 si no tiene acceso)', v: 0, min: 0 }, { k: 'cir', l: 'Cirugía del cirujano de apoyo (0 si no tiene acceso)', v: 0, min: 0 }, { k: 'sev', l: 'Gravedad de la enfermedad', v: 5, min: 0 }], v => {
    const ap = Math.min(3, v.apo), ci = Math.min(3, v.cir), t = v.int + v.med + v.dieta + ap + ci, ok = t > v.sev;
    return { base: null, lineas: [linea('Total de Pronóstico:', v.int + ' + ' + v.med + ' ' + sg(v.dieta) + ' (dieta) ' + sg(ap) + ' (medicación, máx. 3) ' + sg(ci) + ' (cirugía, máx. 3) = ' + t + '.'), linea('Contra la Gravedad:', v.sev + '.'),
      ok ? linea('Resultado:', 'el médico puede planear la terapia: el paciente suma la Medicina (' + v.med + ') a su tirada de recuperación.') : aviso('El Total no supera la Gravedad: el médico no puede tratar esta enfermedad y el paciente se recupera sin la Medicina.')] };
  }, 'P. 58. Es un total sin dado: se tiene o no se tiene. Hay que superar la Gravedad (no igualarla). El médico no necesita las Habilidades de boticario y cirujano, pero sí acceso dedicado a quien las tenga mientras dure la curación. Si pierde a su ayudante, se recalcula al momento, y cada vez que la enfermedad cambia de Gravedad.');
}
function diagnostico() {
  return calc('Diagnóstico aislado (Percepción + Medicina)', [{ k: 'per', l: 'Percepción', v: 0 }, { k: 'med', l: 'Medicina', v: 0, min: 0 }, { k: 'mod', l: 'Modificadores de recuperación', v: 0 },
    { k: 'fd', l: 'FD (lo fija el narrador; 6 = poco común, pero no extraña)', v: 6, min: 0 }], v => {
    const base = v.per + v.med + v.mod, fd = v.fd;
    return { base: base, pifia: 1, res: t => t >= fd ? 'Diagnóstico correcto (' + t + ' contra ' + fd + ').' : 'Diagnóstico fallido (' + t + ' contra ' + fd + ').', lineas: [linea('Total sin el dado:', base + '.'), linea('Factor de Dificultad:', fd + '.')] };
  }, 'P. 58. Solo se usa si el diagnóstico va separado del pronóstico; El libro no dice si lleva dados de pifia: se pone uno.');
}

/* ---------- magia médica (p. 57) */
function magiaMedica() {
  return calc('Nivel del hechizo para curar o infligir una enfermedad', [{ k: 'modo', l: 'Efecto', op: [['cura', 'Curar una enfermedad (Creo Corpus)'], ['inf', 'Infligir una enfermedad (Perdo Corpus)']], v: 'cura' },
    { k: 'nivel', l: 'Nivel de la enfermedad', op: NIVELES, v: 'Minor' }, { k: 'sev', l: 'Gravedad (solo para infligir un caso corriente de más de 10)', v: 6, min: 0 }], v => {
    const cura = { Minor: 15, Serious: 20, Major: 25, Critical: 30 }, ls = [];
    if (v.modo === 'cura') ls.push(linea('Nivel base:', cura[v.nivel] + ' para curar una enfermedad ' + NIVEL_ES[v.nivel].toLowerCase() + '.'));
    else ls.push(linea('Nivel base:', (v.nivel === 'Minor' || v.nivel === 'Serious') && v.sev <= 10 ? '5 (Gravedad hasta 10 y Menor o Seria)' : v.sev <= 15 && v.nivel !== 'Critical' ? '10 (Gravedad hasta 15, hasta Mayor)' : '20 (cualquier enfermedad)'));
    return { base: null, lineas: ls };
  }, 'P. 57 y guías de Corpus (Creo y Perdo). Es un resumen de las guías del libro; si discrepa de la tabla de la pestaña, vale la tabla.');
}

/* ---------- terapia y regímenes (pp. 58-59) */
function pacientes() {
  return calc('Pacientes por temporada y régimen', [{ k: 'med', l: 'Medicina', v: 1, min: 0 }, { k: 'cir', l: 'Cirugía (accesible para sangrías)', v: 0, min: 0 }, { k: 'lid', l: 'Liderazgo (hospital)', v: 0, min: 0 }], v => {
    const ls = [linea('Pacientes sin afectar a sus actividades:', v.med + ' (Medicina).'), linea('Máximo forzándose:', 5 * v.med + ' (5 × Medicina).')];
    if (v.lid) ls.push(linea('Médicos subordinados en un hospital:', v.lid + ' (Liderazgo), que dan terapia según su propia Medicina aunque su Total de Pronóstico no baste, si el del jefe es suficiente.'));
    const reg = [];
    if (v.med >= 1) reg.push('+1 a las Condiciones de Vida de hasta ' + 5 * v.med + ' clientes');
    if (v.med >= 4) reg.push('+2 a hasta ' + v.med + ' clientes');
    if (v.med >= 7) reg.push('+3 a un solo cliente');
    ls.push(linea('Régimen posible (solo uno por médico):', (reg.length ? reg.join('; ') : 'ninguno (hace falta Medicina 1 como mínimo)') + '.'));
    if (v.cir < 3) ls.push(aviso('Todo régimen exige acceso a un cirujano con Cirugía 3 o más (puede ser el propio médico); con Cirugía ' + v.cir + ' no se puede mantener.'));
    return { base: null, lineas: ls };
  }, 'Pp. 58-59. Un régimen no exige tirada y una vez mantenido un año empieza a dar el bonus; se pierde la eucrasia si el paciente pasa más de un mes en otro ambiente, etcétera (ver el texto). El médico solo puede llevar un régimen, sin importar cuántos lo sigan.');
}
function costeRegimen() {
  return calc('Coste de un régimen en puntos de Habitante (Covenants)', [{ k: 'pts', l: 'Puntos de Habitante de los personajes bajo el régimen', v: 5, min: 0 }, { k: 'paso', l: 'Condiciones de Vida resultantes (mejora)', op: [['1', '+1 (×1,5)'], ['2', '+2 (×2)'], ['3', '+3 o más (×2,5)']], v: '1' }], v => {
    const m = { 1: 1.5, 2: 2, 3: 2.5 }[v.paso], r = Math.ceil(v.pts * m);
    return { base: null, lineas: [linea('Puntos de Habitante con régimen:', r + ' (' + v.pts + ' × ' + m + ', redondeando hacia arriba).'), h('p', { class: 'fh', text: 'El multiplicador se aplica a cada escalón de mejora (por ejemplo, +1 a +2 son dos veces el multiplicador); encadena la calculadora con el resultado anterior.' })] };
  }, 'P. 59. Ejemplos del libro: 6 puntos pasan a 9 y a 18; 5 pasan a 10 y a 25 (cada escalón se redondea hacia arriba).');
}

/* ---------- sangría, cauterio y cirugía (pp. 60-62) */
function sangria() {
  return calc('Sangría, cauterio y ventosas', [{ k: 'tipo', l: 'Procedimiento', op: [['3', 'Sangría (FD 3, pierde 1 Nivel de Fatiga)'], ['4', 'Cauterio y ventosas (FD 4, pierde 1 Nivel de Fatiga)']], v: '3' },
    { k: 'des', l: 'Destreza', v: 0 }, { k: 'cir', l: 'Cirugía', v: 0, min: 0 }, { k: 'mod', l: 'Modificadores de recuperación', v: 0 }, { k: 'sev', l: 'Gravedad de la enfermedad que se quiere tratar', v: 5, min: 0 }], v => {
    const base = v.des + v.cir + v.mod, fd = num(v.tipo);
    const ls = [linea('Total sin el dado:', base + ' (Destreza + Cirugía + modificadores).'), linea('Factor de Dificultad:', fd + '.')];
    if (v.sev > 5) ls.push(aviso('La sangría y el cauterio solos solo actúan sobre enfermedades de Gravedad 5 o menos (la de este caso es ' + v.sev + ').'));
    return { base: base, pifia: 1, res: t => t >= fd ? 'Éxito (' + t + ' contra ' + fd + '): se hace el procedimiento (el paciente pierde un Nivel de Fatiga) y, si la enfermedad es de Gravedad 5 o menos, la trata.' : 'Fallo: el paciente no obtiene beneficio, pero sí pierde el Nivel de Fatiga. Con pifia, la herida infligida es un escalón más grave (p. 61).', lineas: ls };
  }, 'Pp. 60-61. Tabla de la p. 61: Flebotomía FD 3 y cauterio y ventosas FD 4, ambos con 1 Nivel de Fatiga. Como muchos médicos no pueden cortar por el derecho canónico, la flebotomía la hace un cirujano. La regla de fallo y pifia es la general de la cirugía de la p. 61 («Surgery»).');
}
function magiaQuirurgica() {
  return calc('Cirugía mágica (Rego Corpus)', [{ k: 'proc', l: 'Procedimiento', op: [['3', 'Flebotomía (FD 3)'], ['4', 'Cauterio y ventosas (FD 4)'], ['6', 'Extraer un diente podrido (FD 6)'], ['9', 'Amígdalas, cataratas, cesárea, cálculo o fístula (FD 9)'], ['12', 'Trepanación o tumor frío/caliente (FD 12)'], ['15', 'Tumor consuntivo (FD 15)']], v: '6' },
    { k: 'int', l: 'Inteligencia', v: 0 }, { k: 'fin', l: 'Finesse', v: 0, min: 0 }], v => {
    const fd = num(v.proc) + 3, base = v.int + v.fin;
    return { base: base, pifia: 1, res: t => t >= fd ? 'Éxito (' + t + ' contra ' + fd + '): sin corte ni herida, pero con las mismas consecuencias de la cirugía.' : 'Fallo (' + t + ' contra ' + fd + ').', lineas: [linea('Total sin el dado:', base + ' (Inteligencia + Finesse).'), linea('Factor de Dificultad:', fd + ' (el del cirujano mundano, ' + v.proc + ', + 3).')] };
  }, 'P. 60. «Intelligence + Finesse contra el FD del cirujano mundano + 3»: para quitar un diente podrido, 9. Se necesita antes un resultado satisfactorio del hechizo; la cirugía mágica no hiere ni sangra, pero la intervención quirúrgica mágica deja los puntos de envejecimiento o el Defecto igualmente.');
}
const OPERACIONES = [['Flebotomía', 3, '1 Nivel de Fatiga'], ['Cauterio y ventosas', 4, '1 Nivel de Fatiga'], ['Extraer un diente podrido', 6, 'Herida Leve'], ['Abrir las amígdalas (angina)', 9, 'Herida Leve'], ['Aplastar una catarata', 9, 'Herida Leve'],
  ['Trepanación', 12, 'Herida Leve'], ['Cesárea (ver Partería)', 9, 'Herida Media'], ['Extraer un cálculo o una fístula', 9, 'Herida Media'], ['Extraer un tumor frío o caliente', 12, 'Herida Media'], ['Extraer un tumor consuntivo', 15, 'Herida Media']];
function operacion() {
  return calc('Tirada de cirugía', [{ k: 'op', l: 'Operación', op: OPERACIONES.map((o, i) => [String(i), o[0] + ' (FD ' + o[1] + '; ' + o[2] + ')']), v: '2' }, { k: 'des', l: 'Destreza', v: 0 }, { k: 'cir', l: 'Cirugía', v: 0, min: 0 }, { k: 'mod', l: 'Modificadores de recuperación', v: 0 }], v => {
    const o = OPERACIONES[num(v.op)], base = v.des + v.cir + v.mod;
    return { base: base, pifia: 1, res: t => t >= o[1] ? 'Éxito (' + t + ' contra ' + o[1] + '): la enfermedad vuelve a su Gravedad inicial (si había empeorado), +3 a la siguiente tirada de recuperación (que puede anularse en parte por la herida), y el paciente sufre: ' + o[2] + '.' : 'Fallo (' + t + ' contra ' + o[1] + '): el paciente no obtiene beneficio, pero sí recibe: ' + o[2] + '. Con pifia, la herida es un escalón más grave y la enfermedad no cambia.', lineas: [linea('Total sin el dado:', base + ' (Destreza + Cirugía + modificadores).'), linea('Factor de Dificultad:', o[1] + '.')] };
  }, 'P. 61. Tabla del libro («Surgery Roll»). Las enfermedades que admiten cirugía se indican en su descripción.');
}
function primerosAuxilios() {
  return calc('Primeros auxilios (First Aid)', [{ k: 'des', l: 'Destreza', v: 0 }, { k: 'cir', l: 'Cirugía', v: 0, min: 0 }, { k: 'mod', l: 'Modificadores de recuperación', v: 0 }, { k: 'mag', l: 'Ayuda mágica', v: 0, min: 0 },
    { k: 'fd', l: 'FD de mejora de la herida más grave (tabla de ArM5 p. 179)', v: 12, min: 0 }], v => {
    const base = v.des + v.cir + v.mod + v.mag, fd = v.fd;
    return { base: base, pifia: 1, res: t => t >= fd ? 'Éxito (' + t + ' contra ' + fd + '): durante un día el paciente actúa como si su herida fuese una categoría menos grave (sigue sufriendo la Penalización real en tiradas); no se puede repetir.' : 'Fallo (' + t + '): sin efecto.', lineas: [linea('Total sin el dado:', base + '.'), linea('Factor de Dificultad:', fd + ' (FD de mejora en la Tabla de recuperación de heridas, ArM5 p. 179).'), linea('Bonificación a la recuperación si se aplica en el primer día:', Math.ceil(v.cir / 2) + ' (Cirugía/2, redondeando hacia arriba).')] };
  }, 'P. 61. El FD de mejora lo da la tabla de ArM5 p. 179, que no está en este libro: se escribe a mano. Con pifia, se obliga a una tirada inmediata de recuperación y no hay bonus. El ejemplo del libro usa FD 12 para una herida Media.');
}
function recuperacionHeridas() {
  return calc('Total de recuperación de heridas (Wound Recovery Total)', [{ k: 'sta', l: 'Vitalidad', v: 0 }, { k: 'pri', l: 'Cirugía de quien dio los primeros auxilios (0 si nadie)', v: 0, min: 0 }, { k: 'pal', l: 'Cirugía de quien presta los cuidados (0 si nadie)', v: 0, min: 0 },
    { k: 'mod', l: 'Modificadores de recuperación', v: 0 }, { k: 'mag', l: 'Ayuda mágica', v: 0, min: 0 }], v => {
    const fa = Math.ceil(v.pri / 2), pc = Math.ceil(v.pal / 2), tope = v.pal, chir = Math.min(fa + pc, tope), base = v.sta + chir + v.mod + v.mag, ls = [];
    ls.push(linea('Primeros auxilios:', '+' + fa + ' (la mitad de la Cirugía ' + v.pri + ', hacia arriba).'));
    ls.push(linea('Cuidados paliativos:', '+' + pc + ' (la mitad de la Cirugía ' + v.pal + ', hacia arriba).'));
    ls.push(linea('Total de la Cirugía:', chir + (fa + pc > tope ? ' (recortado: no puede superar la Cirugía de quien presta los cuidados, ' + tope + ')' : '') + '.'));
    ls.push(linea('Total sin el dado:', base + ' (Vitalidad + Cirugía + modificadores + magia).'));
    return { base: base, pifia: 0, res: t => 'Total ' + t + ': compáralo con la tabla de recuperación de heridas de ArM5 p. 179.', lineas: ls };
  }, 'P. 62. Ejemplo del libro: primeros auxilios de un compañero con Cirugía 2 (+1) y cuidados de un médico con Cirugía 5 (+3): +4; si el médico hiciera las dos cosas, +5 y no +6.');
}
function intervencion() {
  const heridas = [['Light', 'Leve: tirada de envejecimiento inmediata'], ['Medium', 'Media: dos puntos de envejecimiento en una Característica adecuada'], ['Heavy', 'Grave: un Defecto menor adecuado a la herida'], ['Incapacitating', 'Incapacitante: un Defecto mayor adecuado a la herida']];
  return calc('Intervención quirúrgica (tras fallar la recuperación de una herida)', [{ k: 'herida', l: 'Herida', op: heridas.map(x => [x[0], x[1]]), v: 'Medium' }, { k: 'zona', l: 'Zona', op: [['Head', 'Cabeza'], ['Torso', 'Torso'], ['Limbs', 'Extremidades']], v: 'Limbs' },
    { k: 'des', l: 'Destreza', v: 0 }, { k: 'cir', l: 'Cirugía', v: 0, min: 0 }, { k: 'mod', l: 'Modificadores de recuperación', v: 0 }], v => {
    const ZON = { Head: ['Ciego, Sordo o Mudo (mayores); Desfigurado, Tuerto o Sin una oreja (menores)', 'Int, Per, Com, Pre'], Torso: ['Lisiado o Debilitado (mayores); Desfigurado o Constitución Frágil (menores)', 'Sta, Str'], Limbs: ['Lisiado o Sin manos (mayores); Desfigurado, Cojo, Sin una mano o Manos temblorosas (menores)', 'Dex, Qik'] };
    const base = v.des + v.cir + v.mod, z = ZON[v.zona], ls = [linea('Total sin el dado:', base + '.'), linea('Factor de Dificultad:', '9.'), linea('Consecuencia permanente:', heridas.find(x => x[0] === v.herida)[1] + '.'), linea('Defectos posibles en esta zona:', z[0] + '.'), linea('Características para los puntos de envejecimiento:', z[1] + '.')];
    return { base: base, pifia: 1, res: t => t >= 9 ? 'Éxito: la herida no empeora (cuenta como resultado estable, con el +3 a las siguientes tiradas), pero sufre la consecuencia permanente.' : 'Fallo: la herida empeora y el paciente sufre también la consecuencia permanente. Con pifia, la herida empeora dos escalones (una Media pasa a Incapacitante; una más grave, a la muerte).', lineas: ls };
  }, 'P. 62. Solo se puede intentar cuando una tirada de recuperación de herida ha fallado. No causa herida nueva porque opera sobre una existente.');
}

/* ---------- partería (pp. 62-63) */
function parto() {
  return calc('Parto: parto asistido por una comadrona', [{ k: 'cir', l: 'Cirugía de la comadrona', v: 0, min: 0 }, { k: 'varon', l: 'Quien asiste no tiene experiencia en partos (−2 a la Cirugía)', chk: true }, { k: 'sta', l: 'Vitalidad de la madre', v: 0 }, { k: 'mod', l: 'Modificadores de recuperación', v: 0 }, { k: 'cor', l: 'Bonificación mágica al parto (+1, +3 o +6)', v: 0, min: 0 }], v => {
    const c = Math.max(0, v.cir - (v.varon ? 2 : 0)), chir = Math.ceil(c / 2), base = v.sta + chir + v.mod + v.cor;
    return { base: base, pifia: 0, res: t => 'Total ' + t + ': tirada de recuperación de la herida media del parto (cada 2 horas); si empeora, el bebé pierde un Nivel de Fatiga (a los cinco, muere).', lineas: [linea('Cirugía efectiva:', c + (v.varon ? ' (con el −2 por falta de experiencia)' : '') + '.'), linea('Total sin el dado:', base + ' (Vitalidad + la mitad de la Cirugía, hacia arriba + modificadores + magia).'), h('p', { class: 'fh', text: 'La madre empieza con una Herida Media simulada, y cada tirada se hace cada 2 horas; cuando llega a «sin herida» nace el bebé. Si la madre muere antes, el bebé también, salvo cesárea (FD 9, Herida Media real: −3 a la recuperación de la madre). Madre y bebé quedan Aturdidos (Dazed). Orientación: unos dos de cada diez partos acaban con la muerte de la madre.' })] };
  }, 'Pp. 62-63. Para la tabla de recuperación de heridas hay que acudir a ArM5 p. 179 (no está en este libro). La fórmula de la comadrona es el Total de recuperación de heridas de la p. 61 (con su ayuda de primeros auxilios y cuidados paliativos como mitad de la Cirugía, hacia arriba).');
}

/* ---------- boticario (pp. 63-66) */
const GRADOS = ['', 'Primer grado: acción suave, imperceptible para los sentidos.', 'Segundo grado: acción mayor, sin interferir de forma perceptible con la función natural.', 'Tercer grado: interferencia evidente con la función, pero sin llegar a ser dañino.', 'Cuarto grado: destruye o mata el tejido; toda sustancia de cuarto grado es un veneno.'];
function grado() {
  return calc('Grado de un medicinal', [{ k: 'g', l: 'Grado', op: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']], v: '1' }], v => ({ base: null, lineas: [h('p', { class: 'fh', text: GRADOS[num(v.g)] })].concat(v.g === '4' ? [aviso('Es un veneno: ver la pestaña «Venenos».')] : []) }), 'P. 64. Los de primer grado se usan para matizar la dieta y mantener la eucrasia; los de cuarto, solo en casos extremos.');
}
function ingredientes() {
  const selQ = h('select', { 'aria-label': 'Cualidad' }, [['', 'Cualquier cualidad'], ['hot', 'Caliente'], ['cold', 'Frío'], ['moist', 'Húmedo'], ['dry', 'Seco']].map(o => h('option', { value: o[0] }, o[1])));
  const selG = h('select', { 'aria-label': 'Grado' }, [['', 'Cualquier grado'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']].map(o => h('option', { value: o[0] }, o[1])));
  const dest = h('div', { style: 'margin-top:6px' });
  const lab = (t, el) => h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [t, el]);
  function pinta() {
    const f = INGR.filter(i => !selQ.value && !selG.value ? true : Object.keys(i[3]).some(q => (!selQ.value || q === selQ.value) && (!selG.value || i[3][q] === num(selG.value))));
    dest.replaceChildren(f.length ? tablaDe('Ingredientes comunes (' + f.length + ' de ' + INGR.length + ')', ['Ingrediente', 'Cualidades', 'Efectos'], f.map(i => [i[0], i[1], i[2]]), 'P. 63 (en inglés, como en el libro). Cualidades en el orden y con los grados del libro.') : h('p', { class: 'fh', text: 'Ningún ingrediente cumple el filtro.' }));
  }
  [selQ, selG].forEach(e => e.addEventListener('change', pinta));
  pinta();
  return h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: 'Consulta de ingredientes (por cualidad y grado)' }), h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, [lab('Cualidad', selQ), lab('Grado', selG)]), dest]);
}
function venenoSimple() {
  return calc('Veneno simple', [{ k: 'fd', l: 'FD para resistir el daño', v: 6, min: 0 }, { k: 'dano', l: 'Daño que inflige', op: [['Light', 'Herida Leve'], ['Medium', 'Herida Media'], ['Heavy', 'Herida Grave']], v: 'Light' }], v => {
    const ok = v.dano === 'Light' && v.fd <= 6;
    return { base: null, lineas: [ok ? linea('Resultado:', 'es un veneno simple: se puede fabricar sin conocer la fórmula correcta.') : aviso('No es un veneno simple (solo lo son los que causan una Herida Leve y tienen un FD de 6 o menos para resistirla): hace falta conocer la fórmula (Filosofía Experimental).'), linea('Búsqueda de ingredientes:', 'si el boticario no los guarda, ha de buscarlos como se explica en «La tienda del boticario», pues fabricarlos levanta sospechas si se descubre una colección de venenos.')] };
  }, 'P. 65, con referencia a ArM5 p. 180 para los detalles.');
}
function preservacion() {
  const D = [['3', 'Semanas (3)'], ['6', 'Meses (6)'], ['9', 'Estaciones (9)'], ['12', 'Años (12)'], ['15', 'Décadas (15)'], ['18', 'Indefinidamente (18)']], ORD = ['Semanas', 'Meses', 'Estaciones', 'Años', 'Décadas', 'Indefinidamente'];
  return calc('Preservar un ingrediente', [{ k: 'dur', l: 'Duración deseada', op: D, v: '6' }, { k: 'des', l: 'Destreza', v: 0 }, { k: 'pro', l: 'Profesión: Boticario', v: 0, min: 0 }, { k: 'con', l: 'Duración de la Conexión Arcana (si lo es; −1 sin Conexión)', op: [['-1', 'No es una Conexión Arcana']].concat(ORD.map((o, i) => [String(i), o])), v: '-1' }], v => {
    const base = v.des + v.pro, fd = num(v.dur), ls = [linea('Total sin el dado:', base + ' (Destreza + Profesión: Boticario).'), linea('Factor de Dificultad:', fd + '.')];
    const idx = D.findIndex(d => d[0] === v.dur);
    if (num(v.con) >= 0 && idx > num(v.con)) ls.push(linea('Conexión Arcana:', 'si se conserva más tiempo que su duración, la Conexión pasa a «' + ORD[Math.min(5, num(v.con) + 1)] + '» (una categoría más).'));
    return { base: base, pifia: 1, res: t => t >= fd ? 'Se conserva (' + t + ' contra ' + fd + ').' : 'Se estropea antes de tiempo (' + t + ' contra ' + fd + ').', lineas: ls };
  }, 'P. 64. Solo hace falta en casos excepcionales; los minerales no necesitan conservación. Preparar un ingrediente desde la cosecha lleva una semana o más (no es trabajo continuo). Dados de pifia: el libro no los menciona; se pone uno.');
}
function tienda() {
  return calc('Puntos de trabajo del boticario (Labor Points)', [{ k: 'int', l: 'Inteligencia', v: 0 }, { k: 'pro', l: 'Profesión: Boticario', v: 0, min: 0 }, { k: 'riq', l: 'Riqueza', op: [['2', 'Pobre (×2)'], ['3', 'Normal (×3)'], ['6', 'Rico (×6)']], v: '3' },
    { k: 'est', l: 'Estaciones de trabajo en el año', v: 4, min: 0 }, { k: 'reg', l: 'Médicos con régimen que abastece (3 puntos al año cada uno)', v: 0, min: 0 }, { k: 'efs', l: 'Suma de FD de teriacas y reactivos hechos (1 punto por cada 5 o fracción, por cada uno)', v: 0, min: 0 }, { k: 'nef', l: 'Número de teriacas y reactivos', v: 0, min: 0 }, { k: 'lig', l: 'Ligaduras sacadas de la tienda (1 punto cada una)', v: 0, min: 0 }], v => {
    const por = (v.int + v.pro) * num(v.riq), anual = por * v.est, perd = 36 + 3 * v.reg + v.lig, base = v.nef ? Math.ceil(v.efs / v.nef / 5) * v.nef : 0, neto = anual - perd - base;
    return { base: null, lineas: [linea('Por estación de trabajo:', por + ' ((' + v.int + ' + ' + v.pro + ') × ' + v.riq + ').'), linea('En el año:', anual + ' (' + v.est + ' estaciones).'), linea('Pérdidas:', perd + ' (36 de fondo + 3 por cada régimen + ligaduras) y ' + base + ' por teriacas y reactivos.'), linea('Puntos que quedan:', String(neto) + (neto < 0 ? ' (el negocio pierde existencias)' : ' (se acumulan para mejorar el negocio; ver Ciudades y Gremios, pp. 37-40)') + '.')] };
  }, 'P. 65. Las estaciones libres (las de experiencia que no sea por Exposición) no generan puntos. El coste de teriacas y reactivos es «1 punto por cada 5 de FD, o fracción»: la calculadora redondea el FD medio hacia arriba por unidad, que es la lectura más sencilla del libro.');
}
function busqueda() {
  return calc('Búsqueda de ingredientes (Per + Profesión: Boticario)', [{ k: 'per', l: 'Percepción', v: 0 }, { k: 'pro', l: 'Profesión: Boticario', v: 0, min: 0 }, { k: 'lore', l: 'Conocimiento del lugar (Local Area Lore)', v: 0, min: 0 }, { k: 'ayu', l: 'Ayudantes (máx. = su Liderazgo)', v: 0, min: 0 },
    { k: 'ter', l: 'Terreno', op: [['0', 'Normal'], ['1', 'Inhóspito (nieve espesa): +1'], ['3', 'Yermo (desierto, roca desnuda): +3']], v: '0' }, { k: 'inv', l: 'Invierno (+2)', chk: true }], v => {
    const fd = Math.max(0, 9 - v.lore - v.ayu + num(v.ter) + (v.inv ? 2 : 0)), base = v.per + v.pro;
    return { base: base, pifia: 1, res: t => {
      if (t < fd) return 'No encuentra nada (' + t + ' contra ' + fd + '): puede repetir la tirada.';
      const ex = t - fd; return 'Encuentra un punto de trabajo de ingredientes en un mes; con ' + ex + ' puntos de margen: ' + (1 + ex) + ' puntos en un mes, o 1 punto en ' + (ex ? (30 / Math.pow(2, ex)).toFixed(1) + ' días (el tiempo reducido a la mitad por cada punto de margen)' : 'un mes') + ' (o una combinación). Los excedentes no suman a los puntos de trabajo.';
    }, lineas: [linea('Total sin el dado:', base + '.'), linea('Factor de Dificultad:', fd + ' (9 − ' + v.lore + ' − ' + v.ayu + ' + terreno ' + num(v.ter) + (v.inv ? ' + 2' : '') + ').')] };
  }, 'Pp. 65-66. «Si acierta por cuatro: cinco puntos en un mes, o tres en una semana, o poco menos de dos días para un punto». El Local Area Lore no puede abarcar más que una región; cada ayudante necesita Profesión: Boticario 1 o Local Area Lore 2. Una pifia significa que busca en un entorno o época equivocados.');
}

/* ---------- haz tu propia peste (p. 46) */
function plaga() {
  return calc('Constructor de enfermedad propia', [{ k: 'nivel', l: 'Penalización de la enfermedad', op: NIVELES, v: 'Serious' }, { k: 'inter', l: 'Intervalo entre tiradas', op: INTERVALOS, v: 'Month' }, { k: 'est', l: 'FD estable', op: OP_EST, v: '6' }, { k: 'mej', l: 'FD de mejora', op: OP_MEJ, v: '12' }], v => {
    const r = gravedad(v.nivel, v.inter, v.est, v.mej), ls = r.ls.slice(), g = r.g;
    ls.push(linea('Gravedad final:', g + ' (penalización: ' + PENAL_ENF[v.nivel] + ').'));
    ls.push(linea('Might mínimo de un ser que la cause:', g + ' (al menos igual a la Gravedad).'));
    const perdo = g <= 10 && (v.nivel === 'Minor' || v.nivel === 'Serious') ? 5 : g <= 15 && v.nivel !== 'Critical' ? 10 : 20;
    ls.push(linea('Nivel base de un Perdo Corpus para infligirla:', perdo + ' (5 hasta Gravedad 10 y enfermedad Menor o Seria; 10 hasta Gravedad 15 y hasta Mayor; 20 cualquiera).'));
    if (r.aviso) ls.push(aviso(r.aviso));
    return { base: null, lineas: ls };
  }, 'P. 46. Gravedad = base de la penalización (Menor 6, Seria 9, Mayor 12, Crítica 15) + intervalo (semana 0, mes +1, estación +3, de por vida +10) + FD estable (4: −1, 6: 0, 9: +1, 12: +3) + FD de mejora (10: −1, 12: 0, 15: +1, 18: +3). Los niveles del hechizo vienen de las guías de Perdo Corpus de la pestaña «Magia médica».');
}

export const CALC = {
  'b-humores': () => [causasCalidad()],
  'b-complexion': () => [dieta()],
  'b-nonaturales': () => [dieta(), causasCalidad()],
  'b-heridas': () => [secuelas()],
  'b-enfermedad': () => [contagio(), demonio()],
  'b-progresion': () => [recuperacion(), gravedadCalc('Gravedad de una enfermedad (cálculo)', 'P. 46-47. Calcula la Gravedad (Severity) con las cuatro cifras de la enfermedad.')],
  'b-plaga': () => [plaga()],
  'b-enf-a': () => [consultaEnfermedades()],
  'b-enf-b': () => [consultaEnfermedades()],
  'b-enf-c': () => [consultaEnfermedades()],
  'b-medicos': () => [ingresos()],
  'b-recuperacion': () => [modificadoresRecuperacion()],
  'b-practica': () => [pacientes()],
  'b-diagnostico': () => [pronostico(), diagnostico()],
  'b-magia-medica': () => [magiaMedica()],
  'b-terapia': () => [pacientes(), costeRegimen()],
  'b-cirugia': () => [sangria()],
  'b-magia-cirugia': () => [magiaQuirurgica()],
  'b-operaciones': () => [operacion()],
  'b-tratamiento': () => [primerosAuxilios(), recuperacionHeridas(), intervencion()],
  'b-parteria': () => [parto()],
  'b-botica': () => [grado()],
  'b-ingredientes': () => [ingredientes()],
  'b-venenos': () => [venenoSimple()],
  'b-farmacia': () => [preservacion()],
  'b-tienda': () => [tienda(), busqueda()]
};
