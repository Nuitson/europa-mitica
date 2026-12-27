/* Calculadoras de «Art & Academe» (Arte y Academia), grupo D (cap. VI «Institutional Education»: educación institucional, pp. 79-89):
   CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js). Las fórmulas y las tablas son las del libro (entre paréntesis, la página);
   donde el libro no aclara algo (redondeos, qué tiradas son de estrés), se dice en la nota de la calculadora. */
import { h } from '../base.js';
import { calc, dec, linea } from './tradiciones.js';
import { anotaTirada } from './registrotiradas.js';

const nota = t => h('p', { class: 'fh', text: t });
const d10 = () => { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] % 10; };
const simple = () => d10() || 10;                       // dado simple: del 1 al 10 (el 0 cuenta como 10)
const f2 = n => (Math.round(n * 100) / 100).toLocaleString('es-ES');
const lista = a => a.length ? a.join(', ') : 'ninguna';

/* ---------- los límites de la educación (p. 79) */
const AL = 'Artes Liberales', LAT = 'Latín', TEO = 'Teología', CAN = 'Derecho Canónico', FIL = 'Philosophiae', MED = 'Medicina', CIV = 'Derecho Civil', GRI = 'Griego', HEB = 'Hebreo';
const ESCUELAS = [
  ['rural', 'Escuela parroquial rural (Rural Parish School)', 2, [AL, LAT], []],
  ['urbana', 'Escuela parroquial urbana (Urban Parish School)', 3, [AL, LAT], [TEO]],
  ['catedral', 'Escuela catedralicia (Cathedral School)', 6, [AL, LAT, TEO], [CAN, FIL]],
  ['monastica', 'Escuela monástica (Monastic School)', 4, [AL, LAT, TEO], [MED, FIL]],
  ['municipal', 'Escuela municipal de Italia (Municipal School)', 5, [AL, LAT, MED + ' o ' + CIV], [FIL, TEO]],
  ['imperial', 'Escuela imperial de España (Imperial School)', 5, [AL, LAT, GRI, HEB], [MED, FIL]],
  ['tutor', 'Preceptor privado (Private Tutor)', 6, [AL, LAT + ' (normalmente)'], ['cualquier Habilidad Académica']],
  ['corte', 'Corte real (Royal Court)', 4, [AL, LAT], [FIL, TEO]]];
const MATERIAS = [AL, LAT, TEO, CAN, FIL, MED, CIV, GRI, HEB, 'Otra Habilidad Académica'];

function limites() {
  return calc('Hasta qué puntuación se enseña cada Habilidad Académica en cada escuela (p. 79)', [
    { k: 'esc', l: 'Institución', op: ESCUELAS.map(e => [e[0], e[1]]) }, { k: 'mat', l: 'Habilidad Académica', op: MATERIAS.map((m, i) => [i, m]) }], v => {
    const e = ESCUELAS.find(x => x[0] === v.esc), mat = MATERIAS[Number(v.mat)], lim = e[2], mitad = Math.ceil(lim / 2);
    const en = (a, m) => a.some(x => x === m || x.startsWith(m + ' ') || x.split(' o ').includes(m));
    let r;
    if (en(e[3], mat)) r = 'es materia mayor: se enseña hasta ' + lim + (e[0] === 'municipal' && (mat === MED || mat === CIV) ? ' (el libro pone «Medicine or Civil Law»: una de las dos)' : '') + '.';
    else if (en(e[4], mat) || (e[0] === 'tutor' && mat === 'Otra Habilidad Académica')) r = 'es materia menor: se enseña hasta ' + mitad + ' (la mitad del límite, ' + lim + ', redondeada hacia arriba).';
    else if (e[0] === 'tutor') r = 'cualquier Habilidad Académica cuenta como materia menor: hasta ' + mitad + '.';
    else r = 'esta institución no la enseña.';
    return { base: null, lineas: [linea('Límite de la institución:', String(lim) + ' (la puntuación de un instructor típico).'),
      linea(mat + ':', r), linea('Materias mayores:', lista(e[3]) + '.'), linea('Materias menores:', lista(e[4]) + (e[4].length ? ' (hasta ' + mitad + ').' : '.')),
      nota('Hace falta la Virtud «Educated» para asistir a cualquiera de estas escuelas. Además de este límite, las puntuaciones de un personaje inicial dependen de su edad (ArM5, p. 31).')] };
  }, 'Tabla de la p. 79: el límite es la puntuación de un instructor típico y también el tope de un alumno; las materias menores quedan en la mitad del límite, redondeada hacia arriba. Con el preceptor privado, el libro dice «Any Academic Ability» en las materias menores y «Latin (usually)» en las mayores.');
}

/* ---------- entrar en una escuela (pp. 81, 82, 85, 86) */
function entrada(titulo, escuelas, habs, nbad, notatxt) {
  return calc(titulo, [{ k: 'esc', l: 'Escuela', op: escuelas.map(e => [e[0], e[1]]) }, { k: 'pre', l: 'Presencia', v: 0 }, { k: 'hab', l: 'Puntuación en ' + habs, v: 0, min: 0 },
    { k: 'bono', l: 'Bono del storyguide por una contribución valiosa (0 a +3)', v: 0, min: 0 }].concat(nbad ? [{ k: 'bad', l: 'Mayor Mala Reputación del personaje (su valor)', v: 0, min: 0 }] : []), v => {
    const e = escuelas.find(x => x[0] === v.esc), bono = Math.min(3, Math.max(0, v.bono)), bad = nbad && e[3] ? v.bad : 0;
    const base = v.pre + v.hab + bono - bad;
    return { base: base, pifia: 1, lineas: [linea('Factor de dificultad:', String(e[2])),
      linea('Total sin el dado de estrés:', 'Presencia ' + v.pre + ' + ' + habs.split(' (')[0] + ' ' + v.hab + (bono ? ' + bono ' + bono : '') + (bad ? ' − Mala Reputación ' + bad : '') + ' = ' + base),
      linea('Hace falta sacar con el dado:', base >= e[2] ? 'cualquier resultado (salvo pifia)' : (e[2] - base) + ' o más.')],
    res: t => (t >= e[2] ? 'Éxito (' + t + ' contra ' + e[2] + '): ' + e[4] : 'Fallo (' + t + ' contra ' + e[2] + '): ' + e[5]) };
  }, notatxt);
}

/* ---------- el coste de la escuela parroquial (p. 81) */
function costeParroquia() {
  return calc('Coste y duración de la escuela parroquial (p. 81)', [{ k: 'tipo', l: 'Parroquia', op: [['0.1', 'Rural (una décima de Libra Mítica al año)'], ['0.2', 'Urbana (hasta una quinta parte de Libra Mítica al año)']] },
    { k: 'act', l: 'Alumno', op: [['af', 'Aplicado (el cura lo enseña de 3 a 6 años, según su pericia)'], ['id', 'Ocioso (mientras los padres paguen: quizá de 2 a 4 años)']] }], v => {
    const c = Number(v.tipo), lo = v.act === 'af' ? 3 : 2, hi = v.act === 'af' ? 6 : 4;
    return { base: null, lineas: [linea('Coste al año:', dec(c) + ' Libras Míticas' + (c === 0.2 ? ' como máximo' : '') + ', casi nunca en moneda: en alimentos, ganado o productos.'),
      linea('Duración:', 'de ' + lo + ' a ' + hi + ' años, a dos estaciones por año (' + 2 * lo + ' a ' + 2 * hi + ' estaciones de estudio).'),
      linea('Coste total:', 'de ' + dec(c * lo) + ' a ' + dec(c * hi) + ' Libras Míticas' + (c === 0.2 ? ' (como máximo)' : '') + '.')] };
  }, 'El cura enseña gramática y poco más, siempre en latín. Las cifras son las del libro (p. 81); «hasta una quinta parte» se toma como tope.');
}

/* ---------- los alumnos de un maestro de escuela catedralicia (p. 84) */
function alumnosCatedral() {
  return calc('Alumnos que atrae un maestro de escuela catedralicia (p. 84)', [{ k: 'pre', l: 'Presencia', v: 0 }, { k: 'rep', l: 'Mayor Reputación Académica buena', v: 0, min: 0 },
    { k: 'ens', l: 'Enseñanza', v: 1, min: 0 }, { k: 'sub', l: 'Veces que ha subido esa Reputación desde que tiene el puesto', v: 0, min: 0 }], v => {
    const dados = Math.max(0, v.pre + v.rep), tope = 5 * v.ens, res = h('p', { class: 'note', 'aria-live': 'polite' });
    const tirar = h('button', { type: 'button', class: 'btn ghost', onclick: () => {
      const ds = [];
      for (let i = 0; i < dados + v.sub; i++) ds.push(simple());
      const s = ds.reduce((a, b) => a + b, 0);
      if (ds.length) anotaTirada({ n: 'Alumnos que acuden', tipo: 'simple', dados: ds, total: s });
      res.textContent = (ds.length ? 'Dados simples (' + ds.length + '): ' + ds.join(', ') + '. ' : 'No hay dados que tirar. ') + 'Acuden ' + s + ' alumnos.' + (s > tope ? ' Son más de los ' + tope + ' que puede enseñar: necesita un ayudante.' : ' Cabe en el tope de ' + tope + '.');
    } }, 'Tirar los dados simples');
    return { base: null, lineas: [linea('Dados simples al conseguir el puesto:', 'Presencia ' + v.pre + ' + Reputación ' + v.rep + ' = ' + dados + (dados < 1 ? ' (ninguno)' : '')),
      linea('Dados simples por las subidas de Reputación:', String(v.sub) + ' (uno cada vez, que se suma a los alumnos que ya hay).'),
      linea('Alumnos que puede enseñar:', 'cinco veces Enseñanza: ' + tope + ' (ArM5, p. 164).'), h('div', { class: 'actions' }, tirar), res] };
  }, 'El libro (p. 84) tira un dado simple por cada punto de Presencia + la mayor Reputación Académica buena; el total de dados es el número de alumnos que llegan. Si llegan más de los que puede enseñar, necesita un ayudante. Un dado simple va del 1 al 10 (el 0 cuenta como 10). Las Reputaciones Académicas se explican en el capítulo VII.');
}

/* ---------- los alumnos y el coste de una escuela municipal (pp. 86-87) */
function municipal() {
  return calc('Alumnos y coste en una escuela municipal (pp. 86-87)', [{ k: 'ens', l: 'Enseñanza del maestro', v: 1, min: 0 }, { k: 'tarifa', l: 'Tarifa anual que paga un magus', op: [['4', 'Una cuarta parte de Libra Mítica'], ['3', 'Una tercera parte de Libra Mítica']] },
    { k: 'anos', l: 'Años de estudio', v: 1, min: 0 }], v => {
    const c = v.tarifa === '4' ? 0.25 : 1 / 3;
    return { base: null, lineas: [linea('Alumnos que puede enseñar el maestro:', 'su Enseñanza × 5 = ' + 5 * v.ens + ' (p. 86; los alumnos son ciudadanos de la comuna).'),
      linea('Coste para un magus:', f2(c) + ' Libras Míticas al año; en ' + v.anos + (v.anos === 1 ? ' año' : ' años') + ', ' + f2(c * v.anos) + ' Libras Míticas.'),
      nota('El magus no tiene que vivir con los alumnos ni jurar la matriculación; el único inconveniente es superar los efectos negativos de su Don (p. 87).')] };
  }, 'El libro dice «un cuarto o un tercio de Libra Mítica al año» (p. 87) sin decir de qué depende; se elige aquí. La Libra Mítica del libro es la de ArM5.');
}

/* ---------- traducir un texto (p. 87) */
function traducir() {
  return calc('Traducir un texto (p. 87)', [{ k: 'tipo', l: 'Texto', op: [['tr', 'Un tractatus (una estación)'], ['su', 'Una summa']] }, { k: 'nivel', l: 'Nivel de la summa', v: 0, min: 0 }, { k: 'cal', l: 'Calidad del texto original', v: 0, min: 0 },
    { k: 'o', l: 'Idioma de origen (puntuación)', v: 0, min: 0 }, { k: 'd', l: 'Idioma de destino (puntuación)', v: 0, min: 0 }, { k: 'com', l: 'Comunicación', v: 0 },
    { k: 'al', l: 'Artes Liberales', v: 0, min: 0 }, { k: 'lore', l: 'Conocimiento de Área de la cultura de origen', v: 0, min: 0 },
    { k: 'mismo', l: 'Mismo alfabeto en los dos idiomas (por ejemplo, del latín al inglés)', chk: true }, { k: 'herm', l: 'Texto de Artes Herméticas traducido por un magus', chk: true }], v => {
    const falta = [], minAL = v.mismo ? 1 : 2;
    if (v.o < 5 || v.d < 5) falta.push('hay que ser fluido en los dos idiomas: puntuación 5 o más en cada uno (tiene ' + v.o + ' y ' + v.d + ')');
    if (v.al < minAL) falta.push('hace falta Artes Liberales ' + minAL + ' o más' + (v.mismo ? ' (con el mismo alfabeto basta 1)' : ' (dos alfabetos y escrituras distintas)') + ' (tiene ' + v.al + ')');
    if (falta.length) return { base: null, lineas: [linea('No puede traducirlo:', falta.join('; ') + '.')] };
    const lengua = v.o >= 6 && v.d >= 6 ? 0 : 1, cultura = v.herm ? 0 : (v.lore >= 3 ? 0 : 1), baja = lengua + cultura, ls = [];
    ls.push(linea('Rebaja de Calidad:', baja + ' (' + lengua + ' por la diferencia de idiomas' + (v.herm ? '' : ' y ' + cultura + ' por la de culturas') + '). Calidad del texto traducido: ' + (v.cal - baja) + '.'));
    if (!lengua) ls.push(nota('Con los dos idiomas en 6 o más no hay rebaja por la diferencia de idiomas.'));
    if (!v.herm && !cultura) ls.push(nota('Con Conocimiento de Área 3 o más de la cultura de origen no hay rebaja por la diferencia de culturas.'));
    if (v.tipo === 'tr') ls.push(linea('Tiempo:', 'una estación.'));
    else {
      const pts = v.com + v.o, est = pts > 0 && v.nivel > 0 ? Math.ceil(v.nivel / pts) : null;
      ls.push(linea('Puntos por estación:', 'Comunicación ' + v.com + ' + idioma de origen ' + v.o + ' = ' + pts + '.'));
      ls.push(linea('Tiempo:', v.nivel <= 0 ? 'indica el nivel de la summa.' : pts <= 0 ? 'no avanza: los puntos por estación no son positivos.' : est + (est === 1 ? ' estación' : ' estaciones') + ' (hasta acumular ' + v.nivel + ' puntos).'));
    }
    return { base: null, lineas: ls };
  }, 'Fórmulas de la p. 87: se traduce una summa acumulando Comunicación + idioma de origen por estación hasta igualar su nivel; el texto traducido pierde 1 de Calidad por la diferencia de idiomas (salvo con los dos idiomas en 6) y 1 por la de culturas (salvo con Conocimiento de Área 3 o más). Los textos de Artes Herméticas traducidos por un magus solo pierden 1 por el idioma y no hace falta haber vivido en la cultura. La frase del libro sobre las «calificaciones mínimas» (rebaja 1) es ambigua; aquí se aplica el caso resuelto que da el libro (Griego 6, Latín 6, Artes Liberales 2 y Conocimiento de Grecia 3: sin rebaja).');
}

/* ---------- libros y disputas entre religiones (p. 88) */
function fe() {
  return [calc('Libro contra otra religión (p. 88)', [{ k: 'prop', l: 'Teología de su propia fe', v: 0, min: 0 }, { k: 'otra', l: 'Teología de la otra fe (por ejemplo, Teología: Islam)', v: 0, min: 0 }], v => {
    const m = (v.prop + v.otra) / 2;
    return { base: null, lineas: [linea('Media de las dos Habilidades:', dec(m) + (Number.isInteger(m) ? '' : ' (redondeada hacia abajo: ' + Math.floor(m) + ')') + '.'),
      nota('Esa media es la puntuación con que se calcula el nivel máximo de la summa o el número de tratados que puede escribir contra la otra fe, con las reglas de escribir libros (ArM5, p. 165). El tema del libro es siempre la Teología que el autor defiende.')] };
  }, 'Hay que tener puntuación en la Teología propia y en la de la otra fe (un filósofo cristiano necesita Teología y Teología: Islam para escribir sobre los errores de los musulmanes). El libro dice «average» sin decir cómo redondear: aquí se da la media exacta y su redondeo hacia abajo (interpretación: confírmala con la troupe).'),
  calc('Disputa teológica con otra religión (p. 88)', [{ k: 'xp', l: 'Puntos de experiencia de Reputación Académica que daría la disputa normalmente', v: 0, min: 0 }], v => ({ base: null,
    lineas: [linea('Puntos con un rival de otra religión:', String(v.xp * 2) + ' (el doble).'), nota('Se usa la Habilidad de Teología de la religión que se discute (cristiana, islámica o judía) para calcular el total de la disputatio (capítulo VII). Convertir al rival es raro, pero desafiarlo es loable.')] }),
  'Cada vez que un personaje se lanza a una disputa así, recibe el doble de puntos de experiencia de Reputación Académica (p. 88).')];
}

/* ---------- conseguir un puesto (p. 89) */
const PUESTOS = [[12, 'Jurista seglar o copista (secular jurist, copyist)'], [15, 'Maestro municipal, monástico o de corte real (municipal, monastic, or royal court teacher)'],
  [18, 'Magister in artibus, doctor en una facultad o maestro de escuela catedralicia (magister in artibus, doctor in (faculty), or cathedral school teacher)']];
function puesto() {
  return calc('Buscar empleo durante una estación (p. 89)', [{ k: 'puesto', l: 'Puesto', op: PUESTOS.map(p => [p[0], p[0] + ': ' + p[1]]) },
    { k: 'pre', l: 'Presencia', v: 0 }, { k: 'hab', l: 'Habilidad adecuada (Enseñanza, Profesión: Escribano, Artes Liberales, Philosophiae o Teología)', v: 0, min: 0 },
    { k: 'virt', l: 'Bono por una Virtud (solo una)', op: [['0', 'Ninguna'], ['1', 'Virtud Social menor o General de educación, privilegio o prestigio (+1)'], ['3', 'Virtud Social mayor (+3)']] },
    { k: 'buena', l: 'Mayor Reputación Académica buena', v: 0, min: 0 }, { k: 'mala', l: 'Mayor Reputación Académica mala', v: 0, min: 0 }], v => {
    const fd = Number(v.puesto), base = v.pre + v.hab + Number(v.virt) + v.buena - v.mala;
    return { base: base, pifia: 1, lineas: [linea('Factor de dificultad:', String(fd)),
      linea('Total sin el dado de estrés:', 'Presencia ' + v.pre + ' + Habilidad ' + v.hab + ' + bono de Virtud ' + v.virt + ' + Reputación buena ' + v.buena + ' − Reputación mala ' + v.mala + ' = ' + base),
      linea('Hace falta sacar con el dado:', base >= fd ? 'cualquier resultado (salvo pifia)' : (fd - base) + ' o más.')],
    res: t => t >= fd ? 'Éxito (' + t + ' contra ' + fd + '): encuentra un empleo remunerado.' : 'Fallo (' + t + ' contra ' + fd + '): la estación se pierde.' };
  }, 'Fórmula de la p. 89 (se gasta una estación buscando): Presencia + Habilidad adecuada + Reputación Académica buena + bono de Virtud − Reputación Académica mala + dado de estrés, contra el Factor de dificultad del puesto. Una pifia pierde la estación y, además, una herida media o una Mala Reputación por el rechazo. Los puestos de magister in artibus y de doctor exigen tener la licencia, y enseñar en una escuela monástica exige ser monje. El libro prefiere resolverlo con una historia en lugar de con una tirada.');
}

export const CALC = {
  'd-limites': () => [limites()],
  'd-parroquiales': () => [entrada('Entrar en una escuela parroquial (p. 81)', [['rural', 'Parroquia rural', 6, false, 'el cura acepta al alumno en su aula.', 'el cura lo rechaza; puede volver a intentarlo el año siguiente (con una pifia, ese cura no lo aceptará nunca).'],
      ['urbana', 'Parroquia urbana', 9, false, 'el cura acepta al alumno en su aula.', 'el cura lo rechaza; puede volver a intentarlo el año siguiente (con una pifia, ese cura no lo aceptará nunca).']],
    'Regatear, Encanto o Embaucar', false,
    'Presencia + Regatear, Encanto o Embaucar + dado de estrés, contra 6 (parroquia rural) o 9 (urbana) (p. 81), con las Características y Habilidades del padre o tutor si el alumno es un niño. Un rico puede conseguir de +1 a +3 según su contribución (storyguide). Una pifia significa que ese cura no aceptará nunca al personaje.'),
    costeParroquia()],
  'd-catedralicias': () => [entrada('Entrar en una escuela catedralicia (p. 82)', [['cat', 'Escuela catedralicia', 12, true, 'el alumno entra en la escuela.', 'no lo aceptan; como en las escuelas parroquiales, puede volver a intentarlo el año siguiente (con una pifia, ese maestro no lo aceptará nunca).']],
    'Regatear, Encanto, Embaucar o Intriga (la mejor de las cuatro)', true,
    'Presencia + Regatear, Encanto, Embaucar o Intriga + dado de estrés − mayor Mala Reputación, contra 12 (p. 82). El libro dice que éxito, fallo y pifia se resuelven como en la escuela parroquial. Asistir a un año cuesta una Libra Mítica (p. 84), y no hay una duración fija.'), alumnosCatedral()],
  'd-monasticas': () => [entrada('Entrar en una escuela monástica (p. 85)', [['mon', 'Escuela monástica', 9, true, 'el alumno es aceptado en la escuela.', 'no lo aceptan.']],
    'Regatear, Encanto, Embaucar o Intriga (la mejor de las cuatro)', true,
    'Se usa la fórmula de entrada en una escuela catedralicia (Presencia + Regatear, Encanto, Embaucar o Intriga + dado de estrés − mayor Mala Reputación) bajando el Factor de dificultad a 9 (p. 85). Los monasterios son reacios a aceptar laicos.')],
  'd-urbanas': () => [entrada('Entrar en una escuela urbana (p. 86)', [['ciudadano', 'Ciudadano de la ciudad de la escuela', 9, true, 'el alumno es aceptado.', 'no lo aceptan.'], ['extranjero', 'Extranjero', 12, true, 'el alumno es aceptado, pero sin derechos legales en la ciudad.', 'no lo aceptan.']],
    'Regatear, Encanto, Embaucar o Intriga (la mejor de las cuatro)', true,
    'Se usa la fórmula de entrada en una escuela catedralicia (Presencia + Regatear, Encanto, Embaucar o Intriga + dado de estrés − mayor Mala Reputación) con Factor de dificultad 9 si es ciudadano o 12 si es extranjero (p. 86).'), municipal()],
  'd-traducciones': () => [traducir()],
  'd-fe': () => fe(),
  'd-puesto': () => [puesto()]
};
