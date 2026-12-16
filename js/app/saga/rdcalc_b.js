/* Calculadoras de «Realms of Power: The Divine» (El Reino Divino), grupo B (cap. 3, primera parte, pp. 34-55): CALC[id de pestaña] = () => [nodos] (con calc() de
   tradiciones.js). Las fórmulas y las cifras son las del libro (entre paréntesis, la página impresa); donde el libro no aclara algo (redondeos, a qué nivel se aplica una
   fórmula), se dice en la nota de la calculadora, como «lectura». Son una ayuda: decide el máster. Complementan, sin repetirlas, las herramientas de crear una criatura
   del Bestiario (ángeles y poderes santos), las auras divinas (auras.js) y los Poderes de los santos del Bestiario (reino divino). */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });
const aviso = (t, ok) => h('p', { class: ok ? 'note' : 'warn', text: t });
const pl = (n, s, p) => n + ' ' + (n === 1 ? s : p);
/* las calculadoras que no tiran dados: sin el botón del dado de estrés */
const sinDado = s => { const a = s.querySelector('.actions'); if (a) a.style.display = 'none'; return s; };
/* el nivel de un efecto: una base y unas magnitudes, como en la magia hermética (hasta 5, cada magnitud suma 1; a partir de ahí, 5) */
const sube = (base, m) => { let l = base; for (let i = 0; i < m; i++) l = l < 5 ? l + 1 : l + 5; return l; };
const techo = x => Math.ceil(x - 1e-9);

/* ------------------------------------------------------------------ consulta de las Virtudes y los Defectos nuevos (pp. 34-36) */
/* [nombre, V o D, tamaños, tipos, página, qué hace (resumen del texto del libro)] */
const VYD = [
  ['Adjuration', 'V', ['Major'], ['Supernatural', 'Power'], '34', 'Da la Habilidad Adjuration 1: mandar y controlar seres sobrenaturales (Poder santo, con Invocación o Pureza; pp. 48-49).'],
  ['Blessing', 'V', ['Major'], ['Supernatural', 'Power'], '34', 'Da Blessing 1: invocar los aspectos protectores e inspiradores de lo divino (Poder santo, con Invocación o Meditación; pp. 49-51).'],
  ['Ceremony', 'V', ['Minor'], ['Supernatural', 'Ability'], '34', 'Da Ceremony 1: centrar a un grupo en oración para lograr efectos santos mayores entre todos (p. 36).'],
  ['Cursing', 'V', ['Major'], ['Supernatural', 'Power'], '34', 'Da Cursing 1: maldecir a quienes se oponen a la Voluntad Divina (Poder santo, con Invocación o Pureza; pp. 50-51).'],
  ['Holy Magic', 'V', ['Major'], ['Hermetic', 'Supernatural', 'Ability'], '34', 'Solo con El Don: no aprende Magic Theory, empieza con Holy Magic 1 y sus hechizos se adaptan a su foco divino; mala reputación 3 como mago errante (pp. 66-69).'],
  ['Intervention', 'V', ['Major'], ['Supernatural', 'Power'], '34', 'Da Intervention 1: signos y prodigios, la intervención divina (Poder santo, con Meditación o Pureza; pp. 51-53).'],
  ['Invocation', 'V', ['Major'], ['Supernatural', 'Method'], '34', 'Da Invocation 1: el Método santo de la Invocación, con dado de estrés (p. 37).'],
  ['Meditation', 'V', ['Major'], ['Supernatural', 'Method'], '34', 'Da Meditation 1: el Método santo de la Meditación (p. 37).'],
  ['Blood of the Nephilim', 'V', ['Major'], ['Supernatural'], '34-35', 'Sangre de ángeles: Tamaño +1 (más +1 por siglo vivido), envejece muy despacio, come por tres y entra en hibernación si no come; no puede tener El Don ni Fe verdadera ni ser mago o grog.'],
  ['Powerful Relic', 'V', ['Major'], ['General'], '35', 'Una reliquia con Fe 3 y un poder acordado con el máster; deja de funcionar si el personaje obra con impiedad hasta la penitencia.'],
  ['Purity', 'V', ['Major'], ['Supernatural', 'Method'], '35', 'Da Purity 1: el Método santo de la Pureza (esfuerzo físico y privaciones; p. 37).'],
  ['Strong Angelic Heritage', 'V', ['Minor'], ['Supernatural'], '35-36', 'Solo con Blood of the Nephilim: Divine Might = edad/20, Resistencia Mágica, vis de Corpus al morir, inmune a la Deformación y 30 niveles de poderes santos (30 más por cada vez que se toma).'],
  ['Transcendence', 'V', ['Major'], ['Supernatural', 'Power'], '36', 'Da Transcendence 1: vencer los límites del mundo físico (Poder santo, con Meditación o Pureza; pp. 53-54).'],
  ['Understanding', 'V', ['Major'], ['Supernatural', 'Power'], '36', 'Da Understanding 1: vislumbrar el plan divino (Poder santo, solo con Meditación; pp. 54-55).'],
  ['Wonders', 'V', ['Major'], ['Supernatural', 'Power'], '36', 'Da Wonders 1: conjurar objetos, criaturas y elementos santos a voluntad de Dios (Poder santo, con Invocación; p. 55 y ss.).'],
  ['Apostate', 'D', ['Minor'], ['General'], '36', 'Se pasó de una fe a otra: mala reputación 4 entre los de su fe anterior y algo de recelo de la nueva.'],
  ['Eremite', 'D', ['Major'], ['Supernatural'], '36', 'No pertenece a ninguna tradición santa: no puede aprender Habilidades Sobrenaturales de ninguna; debe tener Fe verdadera.'],
  ['Non-traditional', 'D', ['Minor'], ['Supernatural'], '36', 'Sus prácticas son demasiado raras para una tradición: aprende Habilidades Sobrenaturales de otros santos con penalización al Total de Avance y sin Habilidades favoritas; debe tener Fe verdadera.'],
  ['Raised from the Dead', 'D', ['Major'], ['Story', 'Supernatural'], '36', 'Murió y volvió por un milagro: al menos 3 puntos de Warping (+1 por año desde que resucitó y +1 por cada año que siga vivo) y reputación 4 donde ocurrió.']];

const TIPOS = [['Power', 'Power (Poder santo)'], ['Method', 'Method (Método santo)'], ['Ability', 'Ability (Habilidad)'], ['Hermetic', 'Hermetic'], ['Supernatural', 'Supernatural'],
  ['General', 'General'], ['Story', 'Story']];

function consulta(inicial) {
  return sinDado(calc('Consulta de las Virtudes y Defectos nuevos (pp. 34-36)', [
    { k: 'k', l: 'Virtudes o Defectos', op: [['t', 'Los dos'], ['V', 'Virtudes'], ['D', 'Defectos']], v: inicial },
    { k: 's', l: 'Tamaño', op: [['t', 'Todos'], ['Major', 'Major (Mayor)'], ['Minor', 'Minor (Menor)']], v: 't' },
    { k: 'c', l: 'Categoría', op: [['t', 'Todas']].concat(TIPOS), v: 't' }], v => {
    const L = VYD.filter(x => (v.k === 't' || x[1] === v.k) && (v.s === 't' || x[2].includes(v.s)) && (v.c === 't' || x[3].includes(v.c)));
    return { base: null, lineas: [aviso(L.length + ' de ' + VYD.length + ' entradas.', true), ...L.map(x => h('p', null, [h('b', { text: x[0] + ' ' }),
      h('span', { class: 'fh', text: '(' + (x[1] === 'V' ? 'Virtud' : 'Defecto') + ' ' + x[2].join(' o ') + ', ' + x[3].join(', ') + '; ' + (x[4].includes('-') ? 'pp. ' : 'p. ') + x[4] + '): ' }), x[5]]))] };
  }, 'Las categorías son las de la línea de tipo de cada entrada («Major, Supernatural Power»); la ficha completa de cada una está en el texto de esta pestaña y en el compendio de Virtudes y Defectos. Los Poderes son siete; los Métodos, tres (pp. 46-49).'));
}

/* Blood of the Nephilim (p. 34-35) */
function nefilim() {
  return [sinDado(calc('Sangre de los Nephilim: Tamaño, envejecimiento y hambre (pp. 34-35)', [
    { k: 'ed', l: 'Edad', v: 150, min: 0 }, { k: 'dm', l: 'Divine Might (0 si no tiene Fuerte Herencia Angelical)', v: 0, min: 0 }, { k: 'dec', l: 'Tiene ya algún punto de Decrepitud', chk: true },
    { k: 'dias', l: 'Días sin comer (para la hibernación)', v: 0, min: 0 }], v => {
    const L = [], sig = Math.floor(v.ed / 100), tam = 1 + sig;
    L.push(linea('Tamaño:', '+1 y +1 más por cada siglo vivo: ' + sg(1) + ' + ' + sig + ' = ' + sg(tam) + ' (p. 35).'));
    if (v.ed > 150) L.push(linea('Tirada de envejecimiento:', 'una cada diez años, con −5 (a partir de los 150 años; p. 35).'));
    else L.push(linea('Tirada de envejecimiento:', 'todavía ninguna: solo se hace una cada diez años después de los 150 años, con −5 (p. 35).'));
    if (v.dec) {
      const r = v.ed / 10;
      L.push(linea('Total de Avance:', 'resta edad ÷ 10 = ' + dec(r) + ' a todos los Totales de Avance (el de una estación no baja de 1; p. 35). El libro no dice cómo redondear: aquí se resta el valor tal cual.'));
    } else L.push(linea('Total de Avance:', 'sin Decrepitud, no hay resta; en cuanto gane el primer punto restará edad ÷ 10 (p. 35).'));
    const dias = 2 + v.dm;
    L.push(linea('Comida:', 'lo que comerían tres personas normales al día, y el Defecto de personalidad Menor Greedy (p. 35).'),
      linea('Si no come un solo día:', 'cae en un sueño profundo; muere de hambre en (2 + Divine Might) = ' + dias + ' días si no se le da su peso en comida (p. 35).'));
    if (v.dias > 0) L.push(v.dias >= dias ? aviso('Con ' + pl(v.dias, 'día', 'días') + ' sin comer, ya ha muerto de hambre (' + dias + ' días).', false)
      : aviso('Al despertar pierde ' + pl(v.dias, 'nivel', 'niveles') + ' de Fatiga a largo plazo (uno por día sin comer; p. 35).', true));
    return { base: null, lineas: L };
  }, 'El libro dice «Divine Might» sin más: la Virtud Mayor no la da (la da Fuerte Herencia Angelical, p. 35). Los siglos se cuentan por años cumplidos (lectura).'))];
}

/* Strong Angelic Heritage (p. 35-36) */
function angelical() {
  return [sinDado(calc('Fuerte Herencia Angelical: Might, vis y niveles de poderes santos (pp. 35-36)', [
    { k: 'ed', l: 'Edad', v: 100, min: 0 }, { k: 'n', l: 'Veces que se toma la Virtud', v: 1, min: 1 }, { k: 'niv', l: 'Nivel de un poder santo que quiere invocar', v: 20, min: 1 },
    { k: 'ini', l: 'Rapidez (iniciativa del poder)', v: 0 }], v => {
    const dm = Math.floor(v.ed / 20), vis = Math.max(1, Math.floor(dm / 10)), niv = 30 * v.n, mag = v.niv / 5, cost = Math.max(1, techo(mag / 2)), L = [];
    L.push(linea('Divine Might (Corpus):', 'edad ÷ 20 = ' + dm + ' (crece con la edad; da Resistencia Mágica; p. 35).'),
      linea('Vis de Corpus que contiene:', 'Might ÷ 10, y como mínimo un peón: ' + pl(vis, 'peón', 'peones') + ' (solo se extrae si está muerto; p. 35).'),
      linea('Niveles de poderes santos:', '30 por cada vez que se toma: ' + niv + ' (no sube el Might; p. 36).'),
      linea('Coste en Might de un poder de nivel ' + v.niv + ':', 'magnitud ÷ 2, como mínimo un punto: ' + v.niv + ' ÷ 5 = ' + dec(mag) + ' → ' + pl(cost, 'punto', 'puntos') + ' (p. 36).'),
      linea('Iniciativa del poder:', 'su Rapidez: ' + sg(v.ini) + ' (p. 36).'), linea('Inmunidad:', 'inmune a la Deformación de cualquier tipo (p. 35).'));
    if (v.niv > niv) L.push(aviso('Un poder de nivel ' + v.niv + ' pasa de los ' + niv + ' niveles que le da la Virtud (los poderes se diseñan con las guías de efectos santos o de hechizos herméticos).', false));
    return { base: null, lineas: L };
  }, 'El libro no dice cómo redondear la edad ÷ 20 ni la magnitud ÷ 2: aquí el Might se redondea hacia abajo y el coste en Might, hacia arriba (lectura). La magnitud de un nivel es su quinta parte, como en las guías de este capítulo.'))];
}

/* Raised from the Dead (p. 36) */
function resucitado() {
  return [sinDado(calc('Muerto viviente (Raised from the Dead): puntos de Warping (p. 36)', [
    { k: 'a', l: 'Años desde que resucitó, al empezar el personaje', v: 0, min: 0 }, { k: 'v', l: 'Años que lleva vivo después, en la saga', v: 0, min: 0 }], v => {
    const ini = 3 + v.a;
    return { base: null, lineas: [linea('Warping al empezar:', 'al menos 3, más 1 por cada año desde que resucitó: 3 + ' + v.a + ' = ' + ini + '.'),
      linea('Warping ahora:', ini + ' + ' + v.v + ' (1 más por cada año que sigue vivo) = ' + (ini + v.v) + '.'), linea('Reputación:', 'nivel 4 en la zona del milagro (p. 36).')] };
  }, 'No recuerda lo ocurrido mientras estuvo muerto (p. 36). La Virtud Mayor Intervention (nivel 70) devuelve a los muertos con sus puntos de Warping propios (p. 52).'))];
}

/* ------------------------------------------------------------------ Habilidades nuevas (pp. 36-38) */
function ceremonia() {
  return [sinDado(calc('Ceremony: modificador de grupo y total del personaje central (p. 36)', [
    { k: 'n', l: 'Participantes (con el personaje central)', v: 5, min: 1 }, { k: 'suma', l: 'Suma de las puntuaciones de Ceremony de todos', v: 2, min: 0 },
    { k: 'lid', l: 'Hay un líder', chk: true }, { k: 'sl', l: 'Ceremony del líder', v: 2, min: 0 },
    { k: 'ap', l: 'Suma de (Característica + Habilidad o Método) de los participantes que cuentan', v: 12, min: 0 }], v => {
    const L = [];
    let mod = 0, cuentan = v.n;
    if (v.lid) {
      cuentan = Math.min(v.n, v.sl + 1);
      L.push(linea('Con líder:', 'su Ceremony (' + v.sl + ') dice cuántos más pueden contribuir: ' + pl(v.sl, 'persona', 'personas') + ' además de él; los demás participan, pero no suman ni cuentan como lanzadores (p. 36).'),
        aviso('Participantes que suman: ' + cuentan + ' de ' + v.n + '. El aporte de cada uno (Característica + Habilidad o Método) lo calculas tú: el campo de arriba debe incluir solo a los que cuentan.', true));
    } else {
      mod = v.suma - v.n;
      L.push(linea('Sin líder:', 'modificador de grupo = suma de Ceremony − participantes = ' + v.suma + ' − ' + v.n + ' = ' + sg(mod) + ' (puede ser positivo o negativo; p. 36).'));
    }
    L.push(linea('Se añade al total del personaje central:', 'el modificador de grupo (' + sg(mod) + ') y lo que aporta cada participante: ' + v.ap + ' = ' + sg(mod + v.ap) + ' en total (p. 36).'),
      nota('Quien no tiene la Habilidad o el Método pertinente solo aporta la Característica. Después el personaje central tira el dado y resuelve el efecto como siempre (p. 36).'));
    if (!v.lid && v.suma >= v.n && v.n > 1) L.push(aviso('Si todos tienen Ceremony 1 o más, el libro avisa de que conviene no tener líder: el modificador no es negativo (p. 36).', true));
    return { base: null, lineas: L };
  }, 'Los líderes deben ser quienes tienen autoridad espiritual sobre todos los demás (p. 36). El libro no dice cómo contar a los participantes de más cuando hay líder más allá de lo que se cita aquí (lectura).')),
    sinDado(calc('Pureza: rituales largos y Confianza que se puede gastar (p. 37)', [{ k: 'conf', l: 'Confianza (Confidence Score) o Fe', v: 3, min: 1 }, { k: 'rep', l: 'Veces que repite el ritual (sin contar la primera)', v: 2, min: 0 }], v => {
      const acc = v.rep + 1;
      return { base: null, lineas: [linea('Acciones del ritual:', acc + ' (cada repetición de la actividad del Método se trata como una acción nueva).'),
        linea('Confianza (o Fe) que se puede gastar en total:', 'hasta ' + v.conf + ' por acción: ' + v.conf + ' × ' + acc + ' = ' + v.conf * acc + ' (p. 37).'),
        nota('No se tira el dado hasta que se declara acabado el ritual; se pagan de nuevo todos los costes de cada repetición, y sirve con cualquier Método, no solo con Pureza (p. 37).')] };
    }, 'Normalmente solo se puede gastar en una acción tantos puntos de Confianza como la puntuación de Confianza (p. 37).'))];
}

/* ------------------------------------------------------------------ Holy Influence (p. 38) */
function influencia() {
  return [sinDado(calc('Influencia santa: el valor del nuevo rasgo (p. 38)', [
    { k: 'd', l: 'Tirada del dado simple', v: 5 }, { k: 'pr', l: 'Presencia', v: 2 }, { k: 'li', l: 'Leadership', v: 2, min: 0 }, { k: 'ce', l: 'Habilidad Ceremony (influencia ceremonial)', v: 0, min: 0 },
    { k: 'm', l: 'Modo', op: [['p', 'Personal (una estación con ellos)'], ['c', 'Ceremonial (oración breve)']], v: 'p' }], v => {
    const t = v.d + v.pr + v.li + (v.m === 'c' ? v.ce : 0), val = t >= 24 ? 3 : t >= 15 ? 2 : t >= 9 ? 1 : 0;
    return { base: null, lineas: [linea('Total:', v.d + ' + ' + v.pr + ' + ' + v.li + (v.m === 'c' ? ' + ' + v.ce : '') + ' = ' + t + ' (dado simple + Presencia + Leadership; p. 38).'),
      linea('Valor del rasgo nuevo:', val ? sg(val) + (val === 3 ? ' (máximo)' : '') + ' (9+: +1; 15+: +2; 24+: +3; p. 38).' : 'ninguno: no llega a 9.'),
      linea('Cuánto dura:', v.m === 'p' ? 'una influencia personal da rasgos que pueden durar hasta un año (p. 38).' : 'una influencia ceremonial se desvanece antes: rara vez más de una semana (p. 38).'),
      nota('Hace falta autoridad espiritual sobre los seguidores, y que estén dispuestos a escuchar. Con influencia ceremonial se gasta un punto de Fe o Confianza, que aquí no suma +3 (p. 38).')] };
  }, 'La Habilidad Ceremony sube el total de la influencia ceremonial (p. 38). Un personaje puede tener más de tres rasgos de Personalidad si algunos son temporales (p. 38).')),
    sinDado(calc('Un Defecto de Personalidad como rasgo de Personalidad (p. 38)', [{ k: 'f', l: 'Defecto de Personalidad', op: [['3', 'Menor (Minor)'], ['6', 'Mayor (Major)']], v: '3' },
      { k: 'r', l: 'Valor del rasgo opuesto que da la influencia', v: 2, min: 0 }], v => {
      const f = Number(v.f);
      return { base: null, lineas: [linea('Valor del Defecto como rasgo:', '+' + f + ' (Menor: +3; Mayor: +6; p. 38).'), linea('Rasgo opuesto:', '+' + v.r + ' frente a +' + f + ' del Defecto.'),
        aviso('Esos rasgos nunca serán permanentes mientras el personaje conserve el Defecto opuesto, y necesitan ánimo y refuerzo constantes (p. 38). El libro no da la regla para decidir quién gana (lo decide el máster).', true)] };
    }, 'Sirve para comparar el rasgo temporal con el Defecto cuando se habla de «vencer» un Defecto de Personalidad con influencia santa (p. 38).'))];
}

/* ------------------------------------------------------------------ Tempers (pp. 38-41) */
/* [temperamento, virtud, virtud teologal o cardinal, vicio capital] */
const TEMP = [['Loyal', 'Faith (Fe)', 'teologal', 'Pride (Soberbia)'], ['Calm', 'Hope (Esperanza)', 'teologal', 'Wrath (Ira)'], ['Kind', 'Charity (Caridad)', 'teologal', 'Envy (Envidia)'],
  ['Brave', 'Courage (Valor)', 'cardinal', 'Sloth (Pereza)'], ['Wise', 'Prudence (Prudencia)', 'cardinal', 'Lust (Lujuria)'], ['Strong', 'Temperance (Templanza)', 'cardinal', 'Gluttony (Gula)'],
  ['Just', 'Justice (Justicia)', 'cardinal', 'Avarice (Avaricia)']];

function temperamentos() {
  return [calc('Dar un temperamento a un aura (Tempering an Aura, p. 38)', [{ k: 'pr', l: 'Presencia', v: 2 }, { k: 'li', l: 'Leadership', v: 2, min: 0 }, { k: 'ce', l: 'Ceremony u otra ayuda', v: 0 },
    { k: 'm', l: 'Modo', op: [['p', 'Personal (una estación en el aura)'], ['c', 'Ceremonial (oración breve)']], v: 'c' }, { k: 't', l: 'Temperamento', op: TEMP.map(x => [x[0], x[0]]), v: 'Loyal' }], v => {
    const b = v.pr + v.li + v.ce, x = TEMP.find(y => y[0] === v.t);
    return { base: b, pifia: 1, lineas: [linea('Total sin el dado:', v.pr + ' + ' + v.li + (v.ce ? ' + ' + v.ce : '') + ' = ' + b + ' (dado de estrés + Presencia + Leadership; p. 38).'),
      linea('Temperamento ' + x[0] + ':', 'virtud ' + x[2] + ' ' + x[1] + '; se opone al vicio capital ' + x[3] + ' (pp. 39-40).'),
      nota('Hace falta un dado de estrés, no simple: una pifia puede dar Warping, Fatiga o mala reputación entre la gente (p. 38). Un santo solo puede tener un temperamento a la vez: el nuevo sustituye al anterior (p. 38).'),
      nota('Rasgo de temperamento: 9+: +1; 15+: +2; 24+: +3 (la tabla de Holy Influence, p. 38).')],
      res: t => t >= 24 ? 'Valor del temperamento: +3 (máximo).' : t >= 15 ? 'Valor del temperamento: +2.' : t >= 9 ? 'Valor del temperamento: +1.' : 'No llega a 9: no se da temperamento.' };
  }, 'El valor del temperamento sale de la tabla de Holy Influence («el rasgo nuevo»): es el valor que se suma a las tiradas compatibles y se resta a las contrarias dentro del aura (p. 38). La Habilidad Ceremony puede subir el total de una influencia ceremonial (p. 38).'),
    sinDado(calc('El temperamento en el aura: bonificación, penalización y desvanecimiento (p. 38)', [{ k: 'val', l: 'Valor del temperamento', v: 2, min: 0 },
      { k: 'a', l: 'La acción', op: [['c', 'Compatible con el temperamento'], ['o', 'Contraria al temperamento'], ['n', 'Neutral']], v: 'c' },
      { k: 'm', l: 'Modo con que se dio', op: [['p', 'Personal'], ['c', 'Ceremonial']], v: 'c' }, { k: 'n', l: 'Días (ceremonial) o estaciones (personal) pasados', v: 0, min: 0 }], v => {
      const r = Math.max(0, v.val - v.n);
      return { base: null, lineas: [linea('Valor ahora:', v.val + ' − ' + v.n + ' = ' + r + ' (baja uno al final de cada ' + (v.m === 'c' ? 'día' : 'estación') + ' hasta que el aura vuelve a la normalidad; p. 38).'),
        linea('Efecto en la tirada:', v.a === 'c' ? sg(r) + ' a toda tirada compatible con el temperamento.' : v.a === 'o' ? sg(-r) + ' a toda tirada contraria.' : 'ninguno: la acción no es ni compatible ni contraria.'),
        nota('El libro pide al máster juzgar por el resultado que se busca, no por los detalles de lo que hacen los personajes (p. 38).')] };
    }, 'Con dos tempers distintos en la misma aura véase «Cisma».')),
    sinDado(calc('Un rasgo y su opuesto según el temperamento (p. 40)', [{ k: 'val', l: 'Valor del rasgo', v: 3 }, { k: 't', l: 'Temperamento al que se asocia', op: TEMP.map(x => [x[0], x[0]]), v: 'Loyal' }], v => {
      const x = TEMP.find(y => y[0] === v.t), vic = x[3].split(' (')[0];
      return { base: null, lineas: [linea('Se escribe:', 'p. ej. «rasgo ' + sg(v.val) + ' (' + x[0] + ')»; con los temperamentos o pecados opuestos, el valor se toma negativo (p. 40).'),
        linea('El mismo personaje es:', vic + ' ' + sg(-v.val) + ' (el vicio capital que se opone a ' + x[0] + ').'), nota('Los rasgos que no encajan del todo en este modelo no hace falta que lo hagan (p. 40).')] };
    }, 'Ejemplo del libro: Dedicated +3 (Loyal) significa también Proud −3; Cruel +3 (Envious) es lo mismo que Kind −3 (p. 40).'))];
}

/* ------------------------------------------------------------------ Schism (p. 41) */
function cisma() {
  const sel = [['c', 'Compatible con su temperamento'], ['o', 'Contraria a su temperamento'], ['n', 'Neutral']];
  return [sinDado(calc('Cisma: dos temperamentos en la misma aura (p. 41)', [{ k: 'v1', l: 'Valor del temperamento del primer líder', v: 2, min: 0 }, { k: 'a1', l: 'La acción para el primer líder', op: sel, v: 'c' },
    { k: 'v2', l: 'Valor del temperamento del segundo líder', v: 2, min: 0 }, { k: 'a2', l: 'La acción para el segundo líder', op: sel, v: 'o' }], v => {
    const f = (val, a) => (a === 'c' ? val : a === 'o' ? -val : 0), n = f(v.v1, v.a1) + f(v.v2, v.a2);
    return { base: null, lineas: [linea('Primer líder:', sg(f(v.v1, v.a1)) + '.'), linea('Segundo líder:', sg(f(v.v2, v.a2)) + '.'), linea('Total sobre la acción:', sg(n) + (n === 0 && (v.v1 || v.v2) ? ' (se anulan entre sí: «schism»)' : '') + '.'),
      nota('«Se anulan» es lo que dice el libro cuando una bonificación y una penalización caen sobre la misma acción (p. 41); aquí se suman con su signo.')] };
  }, 'El cisma se da cuando dos líderes con autoridad espiritual invocan temperamentos distintos en la misma aura, por sí mismos o con delegados (p. 41). En 1220 hay cisma en Iberia, el sur de Francia, Bizancio y Tierra Santa (p. 41).'))];
}

/* ------------------------------------------------------------------ Invoking God's Aid (pp. 41-42) */
function ayuda() {
  return [calc('Invocar la ayuda de Dios (p. 41)', [{ k: 'co', l: 'Comunicación', v: 2 }, { k: 'dl', l: 'Conocimiento del Dominio (Dominion Lore)', v: 1, min: 0 },
    { k: 'g', l: 'Rezan en grupo: suma de (Comunicación + Dominion Lore) de los demás', v: 0, min: 0 },
    { k: 'p', l: 'Quien invoca', op: [['c', 'Personaje con Confianza (gasta un punto)'], ['f', 'Fe verdadera sin Confianza (gasta un punto de Fe)'], ['n', 'Grog o con Low Self-Esteem']], v: 'c' }], v => {
    const b = v.co + v.dl + v.g;
    if (v.p === 'n') return { base: null, lineas: [aviso('No puede invocar la ayuda de Dios: hace falta poder gastar un punto de Confianza (o de Fe con Fe verdadera; p. 41). Los grogs y quienes tienen el Defecto Mayor Low Self-Esteem no pueden.', false)] };
    return { base: b, pifia: 3, lineas: [linea('Total sin el dado:', v.co + ' + ' + v.dl + (v.g ? ' + ' + v.g + ' (grupo)' : '') + ' = ' + b + ' (dado de estrés + Comunicación + Dominion Lore; p. 41).'),
      nota('Se dice una oración en voz alta y se gasta un punto de ' + (v.p === 'c' ? 'Confianza' : 'Fe') + '. Si sale 0 se tiran al menos tres dados de pifia y el máster debe hacerlas especialmente duras (p. 41).'),
      nota('El bono dura la escena y se pierde en cuanto el jugador falla una tirada (p. 41). Contra un infiel o hereje solo en conflicto armado (p. 42).')],
      res: t => (t >= 24 ? 'Bono +3 (máximo)' : t >= 15 ? 'Bono +2' : t >= 9 ? 'Bono +1' : 'Sin bono (no llega a 9)') + ' a las tiradas de la escena (tabla Divine Aid Bonus, p. 41).' };
  }, 'Con la Virtud Ceremony se puede aumentar el total al dirigir una oración en grupo: se suma a cada participante su Comunicación + Dominion Lore (p. 42). Quien tiene autoridad espiritual puede invocarla por un grupo, incluso un ejército; el bono lo reciben los seguidores y él (p. 41).')];
}

/* ------------------------------------------------------------------ The Commanding Aura (pp. 42-43) */
const OFICIOS = [['pap', 'Papa (cristianismo latino)', 25], ['car', 'Cardenal', 20], ['arz', 'Arzobispo (latino)', 10], ['rey', 'Rey de un país cristiano latino, coronado', 10],
  ['emp', 'Emperador bizantino, hasta 1204', 25], ['rec', 'Aspirante al Imperio bizantino coronado (Nicea, Trebisonda o Epiro)', 10], ['ori', 'Rey coronado de otro Estado cristiano oriental (Georgia, Armenia…)', 10],
  ['pat', 'Patriarca de la Iglesia ortodoxa griega', 20], ['met', 'Arzobispo o metropolitano ortodoxo griego', 10], ['jef', 'Cabeza de otra Iglesia oriental', 25],
  ['sub20', 'Subordinado de otra Iglesia oriental, rango alto', 20], ['sub10', 'Subordinado de otra Iglesia oriental, rango bajo', 10],
  ['cal', 'Califa abasí', 25], ['imam', 'Imán chií', 25], ['almo', 'Califa almohade', 25], ['cadi', 'Cadí o muftí jefe de un Estado musulmán', 20],
  ['cadi2', 'Subordinado superior de un cadí o muftí', 10], ['sul', 'Sultán investido por su líder religioso', 10], ['exi', 'Exilarca de Bagdad (cabeza de los judíos)', 25],
  ['rabj', 'Rabino jefe', 20], ['rab', 'Rabino superior (otros)', 10], ['reyj', 'Rey judío', 10]];

function aura() {
  const ops = OFICIOS.map(x => [x[0], x[1] + ' (' + x[2] + ')']);
  return [sinDado(calc('El aura de mando de un gobernante o jefe religioso (pp. 42-43)', [{ k: 'o', l: 'Cargo', op: ops, v: 'pap' }, { k: 'e', l: 'Es la esposa (investida, casada o coronada)', chk: true },
    { k: 'fe', l: 'Puntos de Fe de la reliquia más poderosa que lleva (0 si ninguna)', v: 0, min: 0 }], v => {
    const x = OFICIOS.find(y => y[0] === v.o), rm = x[2], alma = rm / 5, rel = v.fe * 10;
    return { base: null, lineas: [linea('Resistencia Mágica inherente:', rm + ' (p. 43).'), linea('Bono al Soak:', sg(alma) + ' (Resistencia Mágica ÷ 5 = ' + rm + ' ÷ 5; p. 42).'),
      linea('Aura de mando:', 'hasta el alcance de la voz, como Aura of Rightful Authority (ReMe 20), con Penetración 0: la mayoría de los magos herméticos no la notan (p. 42).'),
      v.fe ? linea('Con la reliquia:', 'la Resistencia Mágica de la reliquia (Fe ' + v.fe + ' → +' + rel + ') se suma a la suya: ' + rm + ' + ' + rel + ' = ' + (rm + rel) + '. No cambia su Soak ni su aura de mando (p. 43).') : null,
      v.e ? nota('Su esposa, una vez coronada, casada o investida, tiene la misma Resistencia Mágica, el mismo bono al Soak y la misma aura de mando que él (p. 43).') : null].filter(Boolean) };
  }, 'Ejemplos del libro: el sultán de Egipto, al-Kamil, y sus esposas tienen Resistencia Mágica 10 y Soak +2; Enrique I de Chipre (Resistencia 10) con un fragmento de la Vera Cruz, de Fe 2, llega a Resistencia 30 y sigue con Soak +2 (p. 43). Para la Fe de una reliquia, la Resistencia que da es la Fe × 10 (lectura del ejemplo de Enrique I). El excomulgado solo pierde esto si Dios mismo se lo quita (p. 43).')),
    sinDado(calc('Investir a otro: ¿puede conferir el aura de mando? (p. 43)', [{ k: 'a', l: 'Quien confiere', op: ops, v: 'pat' }, { k: 'b', l: 'A quien se la confiere', op: ops, v: 'met' },
      { k: 'au', l: 'Tiene autorización de sus superiores en la jerarquía', chk: true }, { k: 'cf', l: 'Gasta un punto de Confianza o de Fe en la ceremonia', chk: true }], v => {
      const a = OFICIOS.find(y => y[0] === v.a), b = OFICIOS.find(y => y[0] === v.b), L = [];
      const ok1 = b[2] <= a[2];
      L.push(ok1 ? aviso('Resistencia y Soak que confiere (' + b[2] + ', Soak ' + sg(b[2] / 5) + ') no superan los suyos (' + a[2] + '): bien (regla 2, p. 43).', true)
        : aviso('No puede conferir más Resistencia Mágica y Soak de los que tiene: ' + b[2] + ' > ' + a[2] + ' (regla 2, p. 43).', false));
      L.push(v.au ? aviso('Autorización de sus superiores: sí (regla 1, p. 43).', true) : aviso('Sin la autorización de sus superiores no puede conferirla (regla 1, p. 43).', false));
      L.push(v.cf ? aviso('Gasta el punto: bien (regla 3, p. 43).', true) : aviso('Sin gastar un punto de Confianza o de Fe, la ceremonia no tiene efecto (regla 3, p. 43).', false));
      L.push(nota('Quienes están en lo más alto de la jerarquía, como el Papa o el califa, reciben el aura directamente de Dios al ser nombrados (p. 43).'));
      return { base: null, lineas: L };
    }, 'Sirve para evitar, por ejemplo, que se corone a varios grogs para darles a todos Resistencia Mágica (p. 43).'))];
}

/* ------------------------------------------------------------------ Relics (pp. 43-46) */
function reliquia() {
  return [sinDado(calc('Poderes comunes de una reliquia (pp. 45-46)', [{ k: 'f', l: 'Puntuación de Fe para el creyente que la porta', v: 3, min: 0 }, { k: 'fm', l: 'Puntuación de Fe más alta de la reliquia (en cualquier fe)', v: 3, min: 0 },
    { k: 'im', l: 'Infernal Might de una criatura infernal (0 si no hay)', v: 0, min: 0 }], v => {
    const mi = Math.max(v.fm, v.f) * 10, L = [];
    L.push(linea('Fe:', pl(v.f, 'punto', 'puntos') + ' de Fe, que dan Resistencia Mágica al portador y se pueden usar como Confianza (p. 45). Resistencia que da: ' + v.f * 10 + ' (lectura del ejemplo del Enrique I, p. 43).'),
      linea('Divine Might:', 'Fe más alta × 10 = ' + mi + '; limita las veces que se pueden usar sus poderes, vale de Resistencia Mágica de la reliquia y se renueva cada amanecer (p. 45).'),
      linea('«Scourging the Infernal»:', 'aura de hostilidad de ' + mi + ' pies; a las criaturas infernales dentro les hace ' + mi + ' de daño por asalto (su Soak los protege como siempre; p. 45).'));
    if (v.im > 0) L.push(v.im > mi ? aviso('La criatura infernal (Might ' + v.im + ') supera el Might de la reliquia (' + mi + '): puede entrar en el aura y, dentro, recibe ' + mi + ' de daño por asalto.', false)
      : aviso('La criatura infernal (Might ' + v.im + ') no supera el Might de la reliquia (' + mi + '): no puede entrar en el aura (p. 45).', true));
    L.push(nota('No afecta a personajes o criaturas solo afiliados al reino infernal, aunque se sienten incómodos si tocan reliquias mucho tiempo (p. 45). Si el portador obra con impiedad, todos los poderes de la reliquia dejan de funcionar hasta que se haga penitencia (p. 46).'));
    return { base: null, lineas: L };
  }, 'Ejemplos: el Arca de la Alianza tiene Fe 10 para los judíos (Might 100) y Fe 7 para cristianos y musulmanes (Might 100); la cabeza de san Juan Bautista, Fe 5 (Might 50); Nehushtan, Fe 3 y Might 30 (Fe 2 para cristianos y musulmanes). La Virtud Mayor Reliquia poderosa da una reliquia de Fe 3 (p. 35).'))];
}

/* ------------------------------------------------------------------ Miraculous Effects (p. 46) */
function efecto() {
  return [sinDado(calc('Total de un efecto milagroso y tragedia de soberbia (p. 46)', [{ k: 'd', l: 'Tirada del dado simple', v: 5 }, { k: 'ch', l: 'Característica del Método', v: 2 }, { k: 'me', l: 'Método', v: 2, min: 0 },
    { k: 'po', l: 'Poder', v: 1, min: 0 }, { k: 'au', l: 'Bono del aura', v: 0 }, { k: 'niv', l: 'Nivel del efecto', v: 15, min: 1 }, { k: 'fe', l: 'Puntuación de Fe verdadera (0 si no tiene)', v: 0, min: 0 }], v => {
    const t = v.d + v.ch + v.me + v.po + v.au, L = [];
    L.push(linea('Total del efecto:', v.d + ' + ' + v.ch + ' + ' + v.me + ' + ' + v.po + ' + ' + v.au + ' = ' + t + ' (dado simple + Característica + Método + Poder + aura; p. 46).'));
    if (t >= v.niv) { L.push(aviso('El efecto ocurre: ' + t + ' ≥ nivel ' + v.niv + '.', true)); return { base: null, lineas: L }; }
    const eq = v.fe * 10, ref = Math.max(t, eq), falta = v.niv - ref;
    L.push(aviso('El efecto no ocurre: ' + t + ' < nivel ' + v.niv + '.', false));
    if (v.fe && eq > t) L.push(linea('Con Fe verdadera:', 'puede sustituir su total por Fe × 10 = ' + eq + ' para decidir si sufre una tragedia (p. 46).'));
    L.push(falta <= 0 ? aviso('No sufre tragedia de soberbia: ' + ref + ' alcanza el nivel ' + v.niv + '.', true)
      : falta <= 10 ? linea('Tragedia de soberbia:', 'MENOR (la falta es ' + falta + ', de −1 a −10): una Habilidad se reduce a la mitad, un Defecto Menor, una Herida Leve, tres dados de pifia de más en toda tirada o un punto de Warping (p. 46).')
        : falta <= 20 ? linea('Tragedia de soberbia:', 'MAYOR (la falta es ' + falta + ', de −11 a −20): se pierde un Método, Poder u otra Habilidad Sobrenatural, un Defecto Mayor, una Herida Grave, una tragedia menor permanente o un punto de Decrepitud (p. 46).')
          : linea('Tragedia de soberbia:', 'DEFINITIVA (la falta es ' + falta + ', −21 o más): se pierden todas las Habilidades Sobrenaturales, lo posee una criatura sobrenatural, una Herida Incapacitante, una tragedia mayor permanente o una plaga, guerra o hambruna en la región (p. 46).'));
    return { base: null, lineas: L };
  }, 'Ejemplo del libro: efecto de nivel 30 con un total de 15; con Fe 3 (30) está a salvo; con Fe 2 (20) sufre una tragedia menor (p. 46). Aquí se toma el mejor de los dos totales (lectura de «puede sustituir»). El máster puede además imponer una tragedia cuando el santo obra mal, se aparta de su fe o pifia una tirada con puntos de Fe (p. 46).'))];
}

/* ------------------------------------------------------------------ Methods and Traditions (pp. 46-47) */
function tradicion() {
  return [sinDado(calc('Estudiar una Habilidad Sobrenatural santa: ¿resta las demás? (p. 47)', [{ k: 'at', l: 'Total de Avance de la estación', v: 12 }, { k: 'sum', l: 'Suma de las puntuaciones de sus Habilidades Sobrenaturales', v: 5, min: 0 },
    { k: 'c', l: 'Caso', op: [['f', 'Habilidad favorita de su tradición y con Fe verdadera (solo una tradición)'], ['o', 'Otra Habilidad, o sin Fe verdadera, o de una segunda tradición'], ['n', 'Defecto Non-traditional o Eremite (sin favoritas)']], v: 'f' }], v => {
    const f = v.c === 'f', fin = f ? v.at : v.at - v.sum;
    return { base: null, lineas: [linea('Total de Avance:', f ? v.at + ' (no se resta nada: es una Habilidad favorita de su tradición; p. 47).' : v.at + ' − ' + v.sum + ' = ' + fin + ' (se resta el total de las Habilidades Sobrenaturales; p. 47, y Ars Magica 5ª ed., p. 166).'),
      v.c === 'n' ? nota('Quien tiene Non-traditional puede aprender de otros santos, siempre con penalización al Total de Avance; no tiene Habilidades favoritas (p. 36). Con Eremite no puede aprender Habilidades Sobrenaturales de ninguna tradición (p. 36).') : null,
      nota('Esa ventaja solo se recibe de una tradición: no hay ventaja mecánica en unirse a una segunda tras aprender las favoritas de la primera (p. 47).')].filter(Boolean) };
  }, 'Como los magos con El Don, los personajes con Fe verdadera aprenden Habilidades Sobrenaturales del reino divino (p. 47). Los demás pueden entrar en una tradición, pero sin Fe verdadera no aprenden sus Habilidades favoritas; sí las pueden tener como Virtudes (p. 47). Una tradición favorece como máximo cuatro Habilidades (p. 47).'))];
}

/* ------------------------------------------------------------------ Powers and Effects (pp. 47-49) */
const ALC = [['0', 'Personal (Per): +0'], ['1', 'Toque (Touch): +1'], ['2', 'Voz (Voice): +2'], ['3', 'Vista (Sight): +3'], ['4', 'Conexión arcana (Arc): +4']];
const DUR = [['0', 'Momentánea (Mom): +0'], ['1', 'Concentración (Conc): +1'], ['2', 'Sol (Sun): +2'], ['3', 'Luna (Moon): +3'], ['4', 'Año (Year) o permanente: +4']];
const OBJ = [['0', 'Individuo (Ind): +0'], ['2', 'Grupo (Group): +2'], ['4', 'Visión (Vision) o Límite (Bound): +4']];

function camposNivel(b) {
  return [{ k: 'b', l: 'Nivel base del efecto (el de la guía)', v: b, min: 1 }, { k: 'a', l: 'Alcance', op: ALC, v: '0' }, { k: 'd', l: 'Duración', op: DUR, v: '0' }, { k: 'o', l: 'Objetivo', op: OBJ, v: '0' },
    { k: 'x', l: 'Otras magnitudes (sentido adicional +1, efecto ritual +4…)', v: 0, min: 0 }];
}
const magsDe = v => Number(v.a) + Number(v.d) + Number(v.o) + v.x;

function nivelEfecto() {
  return [sinDado(calc('Nivel de un efecto santo: base más magnitudes (pp. 47-48)', camposNivel(4), v => {
    const m = magsDe(v), L = sube(v.b, m);
    return { base: null, lineas: [linea('Magnitudes añadidas:', m + ' (alcance ' + v.a + ' + duración ' + v.d + ' + objetivo ' + v.o + ' + otras ' + v.x + ').'),
      linea('Nivel del efecto:', 'base ' + v.b + ' → ' + L + ' (hasta el nivel 5 cada magnitud suma 1; a partir de ahí, 5).'),
      nota('Un efecto santo se calcula como la magia hermética, pero no se aplican los límites de Duración y Objetivo de los rituales: en vez de eso el nivel sube 20, y Límite (Boundary), Año o permanente suman cuatro magnitudes (p. 48). Las cifras de alcance, duración y objetivo son las de los ejemplos de este capítulo.')] };
  }, 'Ejemplos del libro (pp. 49-55): base 4 con Voz (+2), Concentración (+1) y un sentido más (+1) = nivel 20; base 30 con Vista (+3), Límite (+4) y efecto ritual (+4) = nivel 85; base 2 con Toque y Luna = nivel 10 (la Isabelle de la p. 50); base 45 con Toque = nivel 50. «Permanently heal a Light Wound» tiene nivel base 35 en vez de 15 (p. 48). Los efectos que en magia hermética pedirían una Conexión Arcana usan una conexión santa (p. 48).'))];
}

/* una calculadora de las fórmulas de una guía: f(v, m, L, mb) devuelve las líneas; m = magnitudes añadidas, L = nivel final, mb = magnitud del nivel base */
function guia(titulo, nivelBase, f, nota_) {
  return sinDado(calc(titulo, camposNivel(nivelBase), v => {
    const m = magsDe(v), L = sube(v.b, m), mb = v.b / 5, ls = [linea('Nivel final del efecto:', v.b + ' base + ' + m + ' magnitudes = ' + L + '.')];
    if (v.b < 5) ls.push(aviso('Las fórmulas «General» de la guía hablan de magnitudes (niveles de cinco en cinco): úsalas con un nivel base de 5 o más; por debajo, mira las filas con su nivel.', false));
    else ls.push(...f(v, m, L, mb));
    return { base: null, lineas: ls };
  }, nota_));
}

/* ------------------------------------------------------------------ cada Poder (pp. 48-55) */
function adjuracion() {
  return [guia('Adjuration, efectos «General»: umbrales de nivel y Might (p. 48)', 20, (v, m, L) => [
    linea('Disipar magia, magia infernal o feérica:', 'efectos de nivel menor que ' + L + ' + 10 = ' + (L + 10) + ' (Pureza).'),
    linea('Impedir que cruce un círculo (Pureza):', 'criaturas sobrenaturales con Might menor que ' + L + ' + 10 = ' + (L + 10) + ', ni que afecten a los del otro lado.'),
    linea('Proteger a un objetivo (Pureza):', 'contra todas las criaturas sobrenaturales con Might de ' + L + ' + 10 = ' + (L + 10) + ' y sus poderes.'),
    nota('El libro dice «level of the effect + 10» sin aclarar si es el nivel base o el final: aquí se usa el final (lectura). «Supernatural creature» es una entidad concreta con puntuación de Might (p. 48).')],
  'Los efectos de nivel fijo de la tabla (4: ligar a un contrato, 5: obligar a manifestarse, 10: obligar a decir la verdad, 15: dar una orden, 20: obedecer un animal, 25: obedecer un humano) se leen en la tabla del texto.')];
}

function bendicion() {
  return [guia('Blessing, efectos «General»: lo que da cada nivel (p. 51)', 20, (v, m, L, mb) => {
    const r = Math.max(0, Math.min(3, mb - 3)), t = Math.max(0, Math.min(3, techo((mb - 3) / 2)));
    return [linea('Resistencia Mágica (Invocación):', 'nivel base + 15 = ' + (v.b + 15) + ' (no se acumula con otras: Parma Magica, Fe verdadera…).'),
      linea('Bono a las tiradas de una tarea virtuosa (Invocación):', 'magnitud − 3 = ' + dec(mb - 3) + ', máximo +3 → ' + sg(r) + '. Igual para una herramienta encantada que se usa para un fin virtuoso.'),
      linea('Temperamento de un aura (Invocación):', 'la mitad de (magnitud − 3) = ' + dec((mb - 3) / 2) + ', máximo +3 → ' + sg(t) + '.'),
      linea('Bono a las tiradas de Recuperación (Meditación):', '(magnitud + 4) × 3 = ' + dec((mb + 4) * 3) + '.'),
      linea('Bono a la tirada de envejecimiento (Meditación, duración Año):', 'la magnitud = ' + dec(mb) + ' (en el ejemplo de la p. 50, con Toque y Año, sale de restar 5 a la magnitud del nivel final).'),
      nota('Con los niveles bajos (1 a 4), la Recuperación es +3 por nivel: nivel 1, +3; 2, +6; 3, +9; 4, +12 (p. 51). El libro no dice cómo redondear la mitad del temperamento: aquí se redondea hacia arriba (lectura, como en la guía de Cursing).')];
  }, 'Ejemplos del libro: nivel 30 da +1 a las tiradas de envejecimiento; 40, +3; 50, +5 (p. 50). Isabelle (nivel 2 con Toque y Luna = 10) da +6 a la Recuperación (p. 50). Todos los Poderes dejan al personaje que está bajo su influencia continua con un punto de Warping al año (p. 49).')];
}

function maldicion() {
  return [guia('Cursing, efectos «General»: lo que da cada nivel (p. 51)', 20, (v, m, L, mb) => [
    linea('Reducir el Might de una criatura sobrenatural (Invocación):', 'nivel + 10 = ' + (v.b + 10) + ' (si se vence su resistencia).'),
    linea('Dados de pifia de más en las tiradas de estrés (Invocación):', 'la mitad de (magnitud + 3) = ' + dec((mb + 3) / 2) + '.'),
    linea('Penalización a todas las tiradas (Invocación):', 'la mitad de (magnitud + 1), redondeada hacia arriba = ' + techo((mb + 1) / 2) + ' → ' + sg(-techo((mb + 1) / 2)) + '.'),
    linea('Penalización a las tiradas de Recuperación (Invocación):', '(magnitud + 3) × 3 = ' + dec((mb + 3) * 3) + '.'),
    linea('Penalización a las tiradas de envejecimiento (Invocación, duración Año):', 'magnitud + 5 = ' + dec(mb + 5) + '.'),
    nota('Lectura del ejemplo de la p. 51 con el nivel final ' + L + ': la penalización es la mitad de (magnitud final − 3), redondeada hacia arriba = ' + sg(-Math.max(0, techo((L / 5 - 3) / 2))) + '. Las mitades con decimales de las demás líneas no las redondea el libro.')],
  'Ejemplo del libro: −1 a nivel 20, −2 a 30, −3 a 40 (p. 51). Matar de golpe (Pureza, nivel 30 base) es un pecado grave salvo que se haga justicia contra quien no tiene redención o en defensa propia (p. 51).')];
}

function intervencion() {
  return [guia('Intervention: nivel y efectos «General» (p. 53)', 20, (v, m, L) => [
    linea('Hacer evidentes efectos sobrenaturales activos (Meditación):', 'de nivel igual o menor que ' + L + ' + 25 = ' + (L + 25) + '; la imagen indica el reino y da una idea de su función.')],
  'Efectos «General» y de nivel fijo: ver la tabla en el texto.'),
    sinDado(calc('Devolver a un muerto a la vida: Warping (nivel 70, p. 53)', [{ k: 'a', l: 'Amaneceres y atardeceres que han pasado desde su muerte', v: 6, min: 0 }, { k: 'v', l: 'Años que lleva vivo después', v: 0, min: 0 }], v => ({
      base: null, lineas: [linea('Warping al volver:', v.a + ' (uno por cada amanecer y cada atardecer desde su muerte; p. 53).'), linea('Warping después:', v.a + ' + ' + v.v + ' = ' + (v.a + v.v) + ' (más un punto cada año que siga viviendo; p. 53).'),
        nota('Vuelve con todos los recuerdos y la personalidad, siempre que su espíritu quiera y su cuerpo no se haya corrompido; no recuerda nada del más allá, aunque puede recordar haber sido fantasma (p. 53).')] }),
      'Un día completo son dos: un amanecer y un atardecer (lectura). El nivel base del efecto es 70 (Pureza).'))];
}

function trascendencia() {
  return [guia('Transcendence, efectos «General»: lo que da cada nivel (p. 54)', 20, (v, m, L, mb) => [
    linea('No se le puede apuntar con hechizos ni poderes de nivel menor que (nivel + 5):', (L + 5) + ' (nivel final ' + L + '; Meditación).'),
    linea('Soak de más (Pureza):', 'magnitud + 3 = ' + dec(mb + 3) + ' (el cuerpo resiste más el daño).'),
    nota('El nivel de «Postpone» y «Resolve» una crisis de envejecimiento sube de cinco en cinco: menor 10 y 35, grave 15 y 40, mayor 20 y 45, crítica 25 y 50, terminal 30 y 55 (p. 54).')],
  'Ejemplo del libro: «Behold, he that keepeth Israel…» (base 30, +4 Año) da un año sin dormir, es decir, dos estaciones más de estudio repartidas en otras actividades (p. 54).')];
}

function comprension() {
  return [guia('Understanding, efecto «General»: dados de pifia menos (p. 55)', 20, (v, m, L, mb) => [
    linea('Dados de pifia que no hay que tirar (Meditación):', 'la magnitud del efecto = ' + dec(mb) + ' (se predice el mejor momento para actuar con virtud).'),
    nota('El efecto de nivel 35 («I delight to do thy will», p. 55) evita incluso pifiar una tirada de estrés mientras dura la actividad: los 0 de los dados de estrés se tratan como 0, sin tirar dados de pifia.')],
  'La visión que se obtiene se hace más confusa cuanto más se pregunta sobre el mismo tema (p. 54).')];
}

export const CALC = {
  'b-virtudes': () => [consulta('t'), ...nefilim(), ...angelical()],
  'b-defectos': () => [consulta('D'), ...resucitado()],
  'b-habilidades': () => [...ceremonia()],
  'b-influencia': () => [...influencia()],
  'b-temperamentos': () => [...temperamentos()],
  'b-cisma': () => [...cisma()],
  'b-ayuda': () => [...ayuda()],
  'b-aura': () => [...aura()],
  'b-reliquias': () => [...reliquia()],
  'b-efectos': () => [...efecto()],
  'b-metodos': () => [...tradicion()],
  'b-poderes': () => [...nivelEfecto()],
  'b-abjuracion': () => [...adjuracion()],
  'b-bendicion': () => [...bendicion()],
  'b-maldicion': () => [...maldicion()],
  'b-intervencion': () => [...intervencion()],
  'b-trascendencia': () => [...trascendencia()],
  'b-comprension': () => [...comprension()]
};
