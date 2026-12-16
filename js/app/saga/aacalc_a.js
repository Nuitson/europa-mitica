/* Calculadoras de «Art & Academe» (Arte y Academia), grupo A (caps. I a III: introducción, artes liberales y filosofía): CALC[id de pestaña] = () => [nodos]
   (con calc() de tradiciones.js). Las fórmulas y las cifras son las del libro (pp. 6-35; entre paréntesis, la página); donde el libro no aclara algo
   (si una tirada es de estrés, cómo se redondea o se cuentan los días), se dice en la nota de la calculadora. */
import { h } from '../base.js';
import { calc, dec, linea, sg, tablaDe } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });
const pl = (n, s, p) => dec(n) + ' ' + (n === 1 ? s : p);
const mil = n => Math.round(n).toLocaleString('es-ES');
const mas = n => (n < 0 ? '− ' : '+ ') + Math.abs(n);

/* ---------- el avance de la Teoría Mágica académica (pp. 11-12, 13-14) */
function paisaje() {
  return [calc('Total de laboratorio con el avance de la Teoría Mágica académica (pp. 11-12)', [
    { k: 't', l: 'Total de laboratorio sin el avance', v: 0 }, { k: 'a', l: 'Puntuación de Artes Liberales', v: 0, min: 0 },
    { k: 'b', l: 'Tiene el avance (Teoría Mágica aristotélica o platónica)', chk: true },
    { k: 'e', l: 'Tiene Entrenamiento aristotélico y intenta sintetizar el Nuevo Aristóteles', chk: true }], v => {
    const arte = v.b ? v.a : 0, ent = v.e ? 1 : 0;
    return { base: null, lineas: [linea('Artes Liberales sumadas:', v.b ? sg(arte) + ' (su puntuación)' : 'nada: aún no hay avance'), linea('Entrenamiento aristotélico:', v.e ? '+1' : 'nada'),
      linea('Total de laboratorio:', v.t + ' ' + mas(arte) + ' ' + mas(ent) + ' = ' + (v.t + arte + ent))] };
  }, 'Con el avance logrado (aristotélico o platónico) el magus suma su puntuación de Artes Liberales a sus Totales de laboratorio y a los totales de lanzamiento de hechizos formularios (p. 11); el +1 del Entrenamiento aristotélico es para el intento de sintetizar el Nuevo Aristóteles con la Teoría Mágica (p. 12). Leer una summa o un tractatus de los Hijos de los Pedros da 1 Punto de Avance por libro (p. 13); el Liber abbaci da +1 a los Totales de laboratorio con Herbam tras una estación de estudio (p. 14, «The Golden Section»). El tractatus que describe el avance lo reparte entre quienes lo leen (p. 11).')];
}

/* ---------- Artes Liberales y las dos Virtudes nuevas (p. 12) */
const MATERIAS = [['gramatica', 'Gramática'], ['retorica', 'Retórica'], ['logica', 'Lógica'], ['aritmetica', 'Aritmética'], ['musica', 'Música'], ['geometria', 'Geometría'], ['astronomia', 'Astronomía']];
function artes() {
  return [calc('Artes Liberales con Entrenamiento aristotélico y Concentración académica (p. 12)', [
    { k: 's', l: 'Puntuación de Artes Liberales', v: 0, min: 0 }, { k: 'm', l: 'Materia de la tirada', op: MATERIAS, v: 'gramatica' },
    { k: 'c', l: 'Concentración académica en', op: [['ninguna', 'ninguna']].concat(MATERIAS), v: 'ninguna' },
    { k: 'a', l: 'Entrenamiento aristotélico', chk: true }, { k: 'd', l: 'Es un Total de Disputatio', chk: true }], v => {
    const conc = v.c === 'ninguna' ? 0 : (v.c === v.m ? 3 : -1), ari = v.a && ['gramatica', 'retorica', 'logica'].includes(v.m) ? 1 : 0, dis = v.a && v.d ? 1 : 0;
    const t = v.s + conc + ari + dis;
    return { base: null, lineas: [linea('Concentración académica:', v.c === 'ninguna' ? 'no la tiene' : (v.c === v.m ? '+3 (es su materia)' : '−1 (no es su materia)')),
      linea('Entrenamiento aristotélico:', v.a ? (ari ? '+1 (gramática, lógica o retórica)' : 'no se aplica a esta materia') + (v.d ? ' y +1 al Total de Disputatio' : '') : 'no lo tiene'),
      linea('Artes Liberales en esa materia:', v.s + ' ' + mas(conc) + ' ' + mas(ari + dis) + ' = ' + t)] };
  }, 'Concentración académica: +3 a la puntuación de esa materia y −1 a las tiradas y totales de las otras seis, también al escribir libros; es incompatible con Puissant Artes Liberales y, con permiso del grupo, puede extenderse a Philosophiae (p. 12). Entrenamiento aristotélico: +1 a las tiradas de gramática, lógica y retórica y +1 a los Totales de Disputatio; es compatible con Puissant Artes Liberales (p. 12). La Habilidad Puissant no se calcula aquí.')];
}

/* ---------- el sermón (pp. 13-14) */
function sermon() {
  return [calc('Dar un sermón: Comunicación + Predicación + dado de estrés (pp. 13-14)', [{ k: 'c', l: 'Comunicación', v: 0 }, { k: 'p', l: 'Predicación (Preaching)', v: 0, min: 0 },
    { k: 'l', l: 'Liderazgo', v: 0, min: 0 }, { k: 'f', l: 'Factor de dificultad', v: 12, min: 0 }, { k: 'i', l: 'El público tiene Lengua viva 4 o más', chk: true, v: true }], v => {
    const b = v.c + v.p, max = v.l * 10;
    const L = [linea('Base:', 'Comunicación ' + sg(v.c) + ' + Predicación ' + v.p + ' = ' + b), linea('Factor de dificultad:', String(v.f)), linea('Hace falta en el dado:', Math.max(0, v.f - b) + ' o más'),
      linea('Tamaño máximo del grupo:', 'Liderazgo ' + v.l + ' × 10 = ' + pl(max, 'persona', 'personas'))];
    if (!v.i) L.push(h('p', { class: 'warn', text: 'Sin Lengua viva 4 el público no entiende el sermón: no hay tirada que valga.' }));
    return { base: b, pifia: 1, lineas: L, res: t => (!v.i ? 'El público no entiende el sermón.' : t >= v.f ? 'Éxito: el grupo (hasta ' + pl(max, 'persona', 'personas') + ') sigue las instrucciones del predicador durante un tiempo limitado.' : 'Fracaso: el grupo escucha pero no hace nada.') };
  }, 'Tirada de Comunicación + Predicación + dado de estrés contra 12 (p. 14); el director del juego sube el factor para conductas contrarias a la religión del predicador (p. 13). Una pifia hace que el grupo reaccione mal, quizá echando al predicador (p. 13); el libro no da el número de dados de pifia: aquí se usa uno. La conducta tiene que ser algo que el grupo podría hacer por sí mismo. Quien asiste a los sermones semanales de toda una estación gana 1 punto de experiencia en Teología, sin pasar de la puntuación del predicador (p. 14).')];
}

/* ---------- aritmética: números perfectos y Leonardo de Pisa (pp. 14-15) */
function aritmetica() {
  const FIB = n => { let a = 0, b = 1; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a; };
  return [calc('¿Es un número perfecto? (p. 14)', [{ k: 'n', l: 'Número', v: 6, min: 1 }], v => {
    const n = Math.floor(v.n);
    if (n < 2 || n > 10000000) return { base: null, lineas: [h('p', { class: 'warn', text: 'Pon un número entre 2 y 10 000 000.' })] };
    const d = [1]; for (let i = 2; i * i <= n; i++) if (n % i === 0) { d.push(i); if (i * i !== n) d.push(n / i); }
    d.sort((a, b) => a - b);
    const s = d.reduce((a, b) => a + b, 0);
    return { base: null, lineas: [linea('Divisores (sin él mismo):', d.join(', ')), linea('Suma:', mil(s)), linea('Resultado:', s === n ? 'es perfecto: sus divisores suman el propio número' : s > n ? 'no es perfecto (la suma lo pasa)' : 'no es perfecto (la suma se queda corta)')] };
  }, 'Un número es perfecto si es la suma de sus divisores menores que él: 6 = 1 + 2 + 3. El libro cita 6, 28, 496 y 8128 (p. 14).'),
  calc('Los conejos de Leonardo de Pisa (p. 15)', [{ k: 'm', l: 'Meses', v: 12, min: 0 }], v => {
    const m = Math.min(70, Math.max(0, Math.floor(v.m))), p = FIB(m + 1);
    return { base: null, lineas: [linea('Parejas tras ' + pl(m, 'mes', 'meses') + ':', mil(p)), linea('Conejos:', mil(2 * p)), linea('Sucesión:', Array.from({ length: Math.min(m + 2, 16) }, (_, i) => FIB(i)).join(', ') + (m + 2 > 16 ? '…' : ''))] };
  }, 'El problema del libro: una pareja recién nacida que da cría al cabo de un mes, durante un año: 233 parejas, 466 conejos, con la sucesión 0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233 (p. 15). Cada término es la suma de los dos anteriores; las parejas de un mes son el término siguiente de la sucesión. El libro dice que la sucesión sigue sin fin.')];
}

/* ---------- música: Hearing the Silent Chorus (p. 16) */
function musica() {
  return [calc('«Hearing the Silent Chorus»: Inteligencia + Artes Liberales + dado de estrés contra 12 (p. 16)', [{ k: 'i', l: 'Inteligencia', v: 0 }, { k: 'a', l: 'Artes Liberales', v: 0, min: 0 },
    { k: 'p', l: 'Dados de pifia', v: 1, min: 0 }], v => {
    const b = v.i + v.a;
    return { base: b, pifia: v.p, lineas: [linea('Base:', 'Inteligencia ' + sg(v.i) + ' + Artes Liberales ' + v.a + ' = ' + b), linea('Factor de dificultad:', '12'), linea('Hace falta en el dado:', Math.max(0, 12 - b) + ' o más')],
      res: t => (t >= 12 ? 'Oye los sonidos: +3 a la siguiente tirada de astrología o a la siguiente canción que componga (solo una vez).' : 'No saca nada en claro.') };
  }, 'Hechizo InIm 15 (R: Per, D: Conc, T: Hearing), p. 16. Si la tirada es una pifia, el oyente gana un Punto de Distorsión por cada cero de los dados de pifia; el libro no dice cuántos dados son (el número se pone arriba). El bono solo vale para una actividad de astrología o composición; repetir el hechizo para la misma actividad no sirve.')];
}

/* ---------- geometría: la altura por la sombra (p. 16) */
function geometria() {
  return [calc('Altura de un muro por su sombra (p. 16)', [{ k: 'v', l: 'Altura de la vara', v: 2, min: 0 }, { k: 's', l: 'Sombra de la vara', v: 3, min: 0 }, { k: 'm', l: 'Sombra del muro', v: 30, min: 0 }], v => {
    if (v.s <= 0) return { base: null, lineas: [h('p', { class: 'warn', text: 'La sombra de la vara tiene que ser mayor que cero.' })] };
    const r = v.m / v.s;
    return { base: null, lineas: [linea('Razón de las sombras:', dec(v.m) + ' ÷ ' + dec(v.s) + ' = ' + dec(r)), linea('Altura del muro:', dec(v.v) + ' × ' + dec(r) + ' = ' + dec(v.v * r))] };
  }, 'El ejemplo del libro: se compara la longitud de la sombra del muro con la de una vara de altura conocida y la razón da la altura (p. 16). Todas las medidas en la misma unidad (por ejemplo, palmos).')];
}

/* ---------- astronomía: viajar a la Luna (p. 17) y los cielos (pp. 16-17) */
const DESTINOS = [['luna', 'La Luna (105 600 millas)', 105600], ['sol', 'El Sol (523 230 millas)', 523230], ['estrellas', 'Las estrellas fijas (6 506 125 millas)', 6506125]];
function astronomia() {
  const dur = d => { const a = Math.floor(d / 360), m = Math.floor((d % 360) / 30), dd = d % 30; return [a ? pl(a, 'año', 'años') : '', m ? pl(m, 'mes', 'meses') : '', dd ? pl(dd, 'día', 'días') : ''].filter(Boolean).join(', ') || '0 días'; };
  return [calc('Cuánto se tarda en llegar (recuadro «Flying to the Moon», p. 17)', [{ k: 'd', l: 'Destino', op: DESTINOS.map(x => [x[0], x[1]]), v: 'luna' },
    { k: 'o', l: 'Modo', op: [['vuelo', 'Volando (millas por hora × horas al día)'], ['pie', 'A pie (20 millas al día)']], v: 'vuelo' }, { k: 'v', l: 'Velocidad (millas por hora)', v: 40, min: 0 }, { k: 'h', l: 'Horas de viaje al día', v: 12, min: 0 }], v => {
    const dist = DESTINOS.find(x => x[0] === v.d)[2], dia = v.o === 'pie' ? 20 : v.v * v.h;
    if (dia <= 0) return { base: null, lineas: [h('p', { class: 'warn', text: 'Hace falta una velocidad y unas horas de viaje mayores que cero.' })] };
    const dias = Math.ceil(dist / dia);
    return { base: null, lineas: [linea('Distancia:', mil(dist) + ' millas'), linea('Por día:', mil(dia) + ' millas'), linea('Duración:', mil(dias) + ' días (años de 360 días y meses de 30): ' + dur(dias))] };
  }, 'Cifras del libro: 20 millas al día a pie son 14 años, 7 meses y 29 días hasta la Luna; con «Wings of the Soaring Winds» (40 millas por hora), 8 horas dan 320 millas al día y 12 horas, 480: 7 meses y 10 días a la Luna; sin parar, 3 meses y 20 días (p. 17). Esta calculadora cuenta años de 360 días y meses de 30; a pie sale un día más que en el libro. Sol: 523 230 millas; estrellas fijas: 6 506 125 millas.'),
  tablaDe('Los cielos según el libro (pp. 16-17)', ['Cuerpo', 'Dato'], [
    ['Esfera de las estrellas fijas', '6 506 125 millas de la Tierra; inalterable, se mueve de este a oeste'],
    ['Saturno', 'una vuelta cada 30 años'], ['Júpiter', 'una vuelta cada 12 años'], ['Marte', 'una vuelta cada 2 años'],
    ['Mercurio y Venus', 'unos 12 meses cada uno; Platón los pone en el orden Mercurio, Venus; Ptolomeo, Venus, Mercurio (en la Europa Mítica acierta Ptolomeo)'],
    ['El Sol', 'diámetro doble que el de la Tierra; 523 230 millas de la Tierra'], ['La Luna', '28 días por vuelta, 13 vueltas al año; 105 600 millas de la Tierra'],
    ['La Tierra', 'diámetro de 8 720 millas; no se mueve']], 'Pp. 16-17.')];
}

/* ---------- sistemas de escritura (p. 19) */
function escritura() {
  return [calc('Sistemas de escritura que conoce (p. 19)', [{ k: 'a', l: 'Puntuación de Artes Liberales', v: 0, min: 0 }, { k: 'c', l: 'Sistemas que ya conoce', v: 0, min: 0 }], v => {
    const libres = v.a - v.c;
    return { base: null, lineas: [linea('Sistemas que puede usar:', pl(v.a, 'sistema', 'sistemas') + ' (uno por punto de Artes Liberales)'),
      linea('Resultado:', libres >= 0 ? (libres ? 'le quedan ' + pl(libres, 'sistema libre', 'sistemas libres') + ' por aprender' : 'ya los tiene todos') : 'se pasa en ' + pl(-libres, 'sistema', 'sistemas'))] };
  }, 'Cada sistema es un alfabeto y una escritura distintos (con su lengua); varias lenguas pueden compartirlo (el alfabeto latino sirve para la mayoría de las lenguas vernáculas de Occidente). Cada vez que sube Artes Liberales puede aprender uno nuevo, con un maestro o un texto bilingüe como fuente (p. 19). Hay que saber hablar la lengua en la que se quiere escribir.')];
}

/* ---------- las diez categorías de Aristóteles y los elementos (pp. 22-23) */
const CATEGORIAS = [['sustancia', 'Sustancia (substance)', 'No la afecta directamente la magia hermética salvo al crearla y destruirla (Creo y Perdo); es la Forma hermética de lo que se afecta. Rego y Muto actúan sobre los valores de las demás categorías.'],
  ['calidad', 'Calidad (quality)', 'Muto cambia todas las categorías de calidad (aspecto, sonido, olor, tacto, sabor); los cambios naturales de calidad los hace Rego.'],
  ['cantidad', 'Cantidad (quantity)', 'Muto cambia la cantidad continua (longitud, peso), algo raro en la naturaleza; la cantidad discreta (uno, diez) aún no cabe en la magia hermética.'],
  ['lugar', 'Lugar (place)', 'Rego, en sus aplicaciones más corrientes.'],
  ['tiempo', 'Tiempo (time)', 'Hoy no la afecta la magia hermética; haría falta una Técnica nueva.'],
  ['accion', 'Acción (action)', 'Rego, siempre que lo que se le hace hacer sea lógicamente posible.'],
  ['pasion', 'Pasión (passion)', 'Fuera de la magia hermética (se logra de forma indirecta, p. ej. quemar un tronco con Ignem); afectarla directamente sería un hechizo de Herbam sin requisitos.'],
  ['postura', 'Postura (posture)', 'Rego, que puede hacer sentar o levantar a un hombre.'],
  ['relacion', 'Relación (relation)', 'La física (junto a algo), de forma indirecta con Rego sobre el lugar; la metafísica (ser dueño de algo), ni directa ni indirectamente: haría falta una Técnica nueva para relacionar Formas y producir Conexiones Simpáticas.'],
  ['posesion', 'Posesión (possession)', 'Hoy no la afecta la magia hermética; integrada en una Técnica, eliminaría los requisitos de las prendas de un hombre y podría indicar Conexiones Arcanas.']];
function categorias() {
  return [calc('Las diez categorías y la magia hermética (p. 22)', [{ k: 'c', l: 'Categoría', op: CATEGORIAS.map(x => [x[0], x[1]]), v: 'sustancia' }], v => ({ base: null, lineas: [linea(CATEGORIAS.find(x => x[0] === v.c)[1] + ':', CATEGORIAS.find(x => x[0] === v.c)[2])] }),
    'Según el recuadro del Liceo («The Lyceum on Substance and Categories»): de las diez categorías de Aristóteles solo seis se usan hoy en la práctica hermética, y algunas de forma incompleta.'),
  tablaDe('Los elementos y sus partículas (p. 23)', ['Elemento', 'Partículas', 'Cuerpos'], [['Fuego', 'cálidas y secas', 'tetraedros (tetrahedral corpuscles)'], ['Aire', 'cálidas y húmedas', 'octaedros'], ['Agua', 'frías y húmedas', 'icosaedros'],
    ['Tierra', 'frías y secas', 'cubos'], ['Éter (aether, sobre la esfera lunar)', 'ni cálidas ni frías, ni secas ni húmedas', 'dodecaedros']],
  'Todas las sustancias tienen partículas de los cuatro tipos; los elementos están formados casi por completo por uno solo (p. 23).')];
}

/* ---------- qué Técnica produce cada cambio (pp. 24-27) */
const CAMBIOS = [['gen', 'Generación (crear una sustancia)', 'Creo: solo los poderes sobrenaturales juntan materia y forma. No puede crear lo que no existe como forma (un triángulo de cuatro lados) ni un gato con alas; sí un perro verde, porque «verde» es calidad (p. 24).'],
  ['des', 'Destrucción', 'Perdo: disuelve sustancias, no materia; no puede mejorar un objeto, porque lo aleja de su forma ideal (p. 24).'],
  ['alt', 'Alteración natural (derretir, enfriar, endurecer)', 'Rego: la mayoría de las alteraciones son cambios naturales; también puede hacer una sustancia más resistente a la alteración (p. 25).'],
  ['cal', 'Alteración de la calidad (color, forma, densidad)', 'Muto: manipula directamente la categoría de calidad sin cambiar la sustancia; un hombre vuelto cerdo sigue siendo un hombre con las categorías de un cerdo (p. 25).'],
  ['cre', 'Crecimiento duradero', 'Creo: crea sustancia nueva con materia informada que explique el cambio de tamaño (p. 25).'],
  ['gra', 'Crecimiento con Muto', 'Muto: cambia las categorías de cantidad (más grande o pesado sin más sustancia); es antinatural y no puede ser permanente (p. 25).'],
  ['mov', 'Movimiento (cambio de lugar)', 'Rego. Un objeto movido y guiado por Rego tiene a la magia como motor inicial y posterior, y le afecta la Resistencia Mágica; los hechizos que no necesitan Penetración lo evitan soltando el objeto en alto o dejando que el aire tome el relevo, con una tirada de Puntería (p. 27).']];
function cambios() {
  return [calc('Qué Técnica produce cada cambio (pp. 24-27)', [{ k: 'c', l: 'Cambio', op: CAMBIOS.map(x => [x[0], x[1]]), v: 'gen' }], v => ({ base: null, lineas: [linea(CAMBIOS.find(x => x[0] === v.c)[1] + ':', CAMBIOS.find(x => x[0] === v.c)[2])] }),
    'Resumen de lo que dice el libro; el objetivo de un hechizo hermético es siempre la causa material, y la causa eficiente la sustituye la magia (recuadro «Causality and Spell Design», p. 24).')];
}

/* ---------- enciclopedias (p. 26) */
const ENCICLOPEDIAS = [
  ['The Etymologies, de Isidoro de Sevilla: Artes Liberales', 1], ['The Etymologies: Philosophiae (filosofía natural)', 2], ['The Etymologies: Medicine', 1],
  ['Natural Histories, de Plinio el Viejo: Philosophiae (metafísica)', 2], ['Natural Histories: Philosophiae (filosofía moral)', 1], ['Natural Histories: Philosophiae (filosofía natural)', 5],
  ['Aphorisms, de Hipócrates: Medicine', 2], ['Bibliotheca, de Focio: Theology', 2], ['Bibliotheca: Church Lore (historia)', 1], ['Bibliotheca: European Lore (historia)', 1],
  ['Quadrivium, de Boecio: Artes Liberales (cuadrivio)', 2], ['On the Division of Time, de Beda: Artes Liberales (aritmética)', 2],
  ['De Ordinis Hermetici, de Quaertus de Bonisagus: Code of Hermes', 2], ['De Ordinis Hermetici: Order of Hermes Lore (historia)', 2], ['De Ordinis Hermetici: Order of Hermes Lore (geografía)', 1]];
function enciclopedias() {
  return [calc('Tractatus de una enciclopedia (p. 26)', [{ k: 'l', l: 'Libros', v: 20, min: 0 }], v => ({ base: null, lineas: [linea('Tractatus:', String(Math.ceil(v.l / 5)) + ' (uno por cada 5 libros o fracción)')] }),
    'Los «libros» de una enciclopedia son más cortos que un tomo normal; cada tractatus cuenta como un volumen (p. 26).'),
  calc('Buscar un dato en una enciclopedia: Inteligencia + Habilidad + tractatus (p. 26)', [{ k: 'e', l: 'Enciclopedia y materia', op: ENCICLOPEDIAS.map((x, i) => [i, x[0]]), v: 1 }, { k: 'i', l: 'Inteligencia', v: 0 },
    { k: 'a', l: 'Habilidad (0 si no la tiene)', v: 0, min: 0 }, { k: 'f', l: 'Factor de dificultad', v: 9, min: 0 }], v => {
    const tr = ENCICLOPEDIAS[Number(v.e)][1], b = v.i + v.a + tr;
    return { base: b, pifia: 0, lineas: [linea('Base:', 'Inteligencia ' + sg(v.i) + ' + Habilidad ' + v.a + ' + ' + pl(tr, 'tractatus', 'tractatus') + ' = ' + b), linea('Factor de dificultad:', String(v.f)),
      linea('Hace falta en el dado:', Math.max(0, v.f - b) + ' o más')], res: t => (t >= v.f ? 'Encuentra el dato.' : 'No lo encuentra en esa hora.') };
  }, 'Una hora de búsqueda; el factor lo fija lo oscuro del dato. Cada tractatus de la enciclopedia sobre la materia da +1; la especialización solo importa para la investigación (p. 26). El libro no dice que sea de estrés: se usa el dado de estrés sin dados de pifia. Ejemplo del libro: las Etymologies dan +2 en Inteligencia + Philosophiae para un hecho de la naturaleza.')];
}

/* ---------- gusanos y generación espontánea (p. 30) */
const ANIMALES = [['insectos', 'Insectos (Tamaño −15): unos 2 millones', 2000000], ['ratones', 'Ratones (Tamaño −10): unos 50 000', 50000], ['ranas', 'Ranas (Tamaño −9): unos 20 000', 20000], ['anguilas', 'Anguilas (Tamaño −5): unas 1000', 1000]];
function gusanos() {
  return [calc('Cuántas criaturas puede generar un hechizo de Grupo (p. 30)', [{ k: 'a', l: 'Criatura', op: ANIMALES.map(x => [x[0], x[1]]), v: 'ranas' },
    { k: 's', l: 'Individuos estándar de sustrato (cadáver de Tamaño +1, planta de 1 paso por lado, 10 pasos cúbicos de tierra…)', v: 20, min: 0 }], v => {
    const max = ANIMALES.find(x => x[0] === v.a)[2], sus = 1000 * v.s, n = Math.min(max, sus);
    return { base: null, lineas: [linea('Lo que da un hechizo de Grupo:', mil(max) + ' (una masa de 10 objetivos estándar: animales de Tamaño +1)'), linea('Lo que aguanta el sustrato:', mil(sus) + ' (máximo de 1000 por individuo estándar, sea cual sea su tamaño)'),
      linea('Criaturas generadas:', mil(n))] };
  }, 'Cifras de «Generating Worms» (p. 30). Es un proceso natural: la materia base tiene que poder mantener a las criaturas. Solo se generan los gusanos propios del sustrato (p. 30). Se necesita un requisito para el sustrato solo si el lanzador no ve nacer a los gusanos (guía nueva de Rego Animal, nivel 5).'),
  calc('«Plague of Frogs» (ReAn 20): ranas según la charca (p. 30)', [{ k: 'f', l: 'Volumen respecto a la charca de referencia (5 pasos de ancho, 2 de hondo)', op: [[0.01, 'una centésima'], [0.1, 'una décima'], [1, 'igual'], [10, 'diez veces'], [100, 'cien veces']], v: 1 }], v => {
    const r = Number(v.f), n = Math.min(20000, 1000 * r);
    return { base: null, lineas: [linea('Ranas:', mil(n) + (1000 * r > 20000 ? ' (el máximo)' : '')), linea('Masa:', n >= 20000 ? 'la de diez cerdos' : 'proporcional')] };
  }, 'Una charca de 5 pasos de ancho y 2 de hondo da mil ranas; por cada aumento de diez veces del volumen salen diez veces más, hasta un máximo de 20 000 (la masa de diez cerdos); una décima da cien y una centésima (un paso de ancho y medio de hondo), diez. El agua no disminuye (p. 30).')];
}

/* ---------- los cinco sentidos interiores y las guías de Mentem (pp. 31-35) */
const SENTIDOS = [
  ['comun', 'Sentido común (vis compositiva)', 'recibe lo que perciben los sentidos externos y lo junta en una imagen mental común (p. 31)', [
    ['Creo', 'nivel 3, «Form words in another’s mind»', 'crea cualquier species sensorial en el sentido común (una alucinación que solo ve el objetivo); cada species más cuesta una magnitud (p. 32)'],
    ['Intellego', 'nivel 15, «Read a person’s surface thoughts»', 'también lee todo el sentido común: percibe lo que el objetivo percibe con todos sus órganos; las guías de emociones pueden leer una sola entrada sensorial (p. 33)'],
    ['Muto', 'las guías de emociones', 'también cambian el sentido común: oír un elogio como condena, ver una espada como un abadejo; reescribirlo del todo vuelve imágenes los sonidos y dolores los olores (p. 33)'],
    ['Perdo', 'las guías de emociones', 'también apagan el sentido común: el objetivo ve pero no entiende lo que ve (p. 33)'],
    ['Rego', 'nivel 5, «Control a natural emotion», y nivel 10, «Control an unnatural emotion»', 'también pueden dirigir el sentido común: lo hacen atender a un estímulo; «antinatural» es el que el objetivo no ha vivido (p. 34)']]],
  ['imaginacion', 'Imaginación (vis imaginativa)', 'guarda lo visto y vivido, solo imágenes; es lo que se llama «pensar» (p. 31)', [
    ['Creo', 'nivel 4, «Put a thought or emotion into another’s mind»', 'crear un pensamiento es crear imaginación: pone pensamientos en la mente del objetivo (p. 32)'],
    ['Intellego', 'nivel 15, «Read a person’s surface thoughts»', 'interroga la imaginación (p. 33)'],
    ['Muto', 'las guías de recuerdos', 'también afectan a la imaginación: el objetivo ignora lo que atendía por otra cosa que elige el lanzador (p. 33)'],
    ['Perdo', 'nivel 10, «Remove a minor or short memory», y nivel 15, «Remove a major or long memory»', 'detiene un pensamiento (10) o todo el pensamiento activo (15); las guías de recuerdos también valen para la imaginación, que se restaura sola (p. 33)'],
    ['Rego', 'nivel 5, «Incline a person to a particular sort of response», y nivel 15, «Control a human being as long as you can see him»', 'afectan a la imaginación: dirigen o sostienen el pensamiento actual, no la voluntad (p. 34)']]],
  ['cognicion', 'Cognición (vis phantastica)', 'decide, planea, inventa y sueña; combina imágenes que nunca se vivieron (p. 32)', [
    ['Creo', 'nivel 5, «Create a memory in another’s mind»', 'también crea cognición: un sueño, un plan a largo plazo, aplicar la mente a un problema; no obliga a cumplirlo (p. 32)'],
    ['Intellego', 'nivel 20, «Read the last day’s memories from one person»', 'también lee los planes a corto plazo de la cognición y puede espiar sueños (p. 33)'],
    ['Muto', 'las guías de emociones', 'también cambian la cognición: un cambio grande redirige un plan; dar una aspiración nueva exige reescribirla del todo (p. 33)'],
    ['Perdo', 'las guías de recuerdos', 'también afectan a la cognición: el nivel 15 apaga el pensamiento creativo o impide soñar (p. 33)'],
    ['Rego', 'nivel 20, «Give a person a complex command…»', 'controla directamente la cognición: fija las metas del objetivo; los niveles 5 y 15 también la afectan a través de los sueños (p. 34)']]],
  ['estimacion', 'Estimación (vis aestimativa)', 'el instinto: lo práctico y lo biológico, lo que no se percibe con los sentidos; causa gaudium, laetitia, ira, tristitia y timor (p. 32)', [
    ['Creo', 'nivel 4, «Put a thought or emotion into another’s mind»', 'crear una emoción es crear estimación: provoca gaudium, laetitia, ira, tristitia o timor sin estímulo (p. 32)'],
    ['Intellego', 'nivel 5, «Sense a single emotion», y nivel 10, «Sense all of the emotions»', 'leen la estimación (p. 33)'],
    ['Muto', 'las guías de emociones', 'cambian la estimación: el objetivo reacciona mal a un estímulo, p. ej. busca refugio en el agua (p. 33)'],
    ['Perdo', 'las guías de emociones', 'actúan por la estimación: si se anula del todo el objetivo descuida refugio, descanso, comida y bebida (p. 33)'],
    ['Rego', 'nivel 5, «Control a natural emotion», y nivel 10, «Control an unnatural emotion»', 'operan sobre la estimación (p. 34)']]],
  ['memoria', 'Memoria (vis memorativa)', 'depósito de las ideas que halla la estimación; la sensible conserva las experiencias y la racional es el recuerdo activo, propio del hombre (p. 32)', [
    ['Creo', 'nivel 5, «Create a memory in another’s mind»', 'crea un recuerdo (p. 32)'],
    ['Intellego', 'nivel 20, «Read the last day’s memories from one person»', 'lee los recuerdos del último día (p. 33)'],
    ['Muto', 'nivel 10, «Completely rewrite a person’s memories»', 'reescribe cualquiera de los cinco sentidos interiores; las demás guías de recuerdos, la memoria y la imaginación (p. 33)'],
    ['Perdo', 'nivel 10 y nivel 15 (quitar un recuerdo corto o largo)', 'quitan recuerdos; a diferencia de los otros sentidos, la memoria destruida no se restaura sola (p. 33)']]]];
function sentidos(tec) {
  return [calc('Qué guía de Mentem afecta a cada sentido interior' + (tec ? ' (' + tec + ' Mentem)' : '') + ' (pp. 31-35)', [{ k: 's', l: 'Sentido interior', op: SENTIDOS.map(x => [x[0], x[1]]), v: 'comun' }], v => {
    const s = SENTIDOS.find(x => x[0] === v.s), filas = s[3].filter(f => !tec || f[0] === tec);
    return { base: null, lineas: [linea(s[1] + ':', s[2])].concat(filas.length ? filas.map(f => linea(f[0] + ' Mentem, ' + f[1] + ':', f[2])) : [nota('Las guías de ' + tec + ' Mentem no dicen nada de este sentido.')]) };
  }, 'Regla general del libro: una guía que habla de emociones opera sobre la estimación, y una que habla de pensamientos, sobre la imaginación; estos dos y el sentido común se afectan con más facilidad que la memoria o la cognición (p. 32). La magia hermética no puede afectar a las funciones del alma (la razón y el intelecto), pero sí mejorar la inteligencia reforzando los cinco sentidos (p. 32).')];
}

/* ---------- las tiradas de los hechizos de Mentem (pp. 32-33) */
const TIRADAS = [['look', 'Look at Me (CrMe 15): resistirse a mirar a quien lo lanza', 'Vitalidad', 6], ['magpie', 'Distraction of the Magpie (MuMe 10): terminar una tarea compleja ante un objeto brillante', 'Inteligencia', 9],
  ['lost', 'Lost in the Memory (MuMe 35): despertar de la ensoñación', 'Inteligencia', 9]];
function tiradas(claves) {
  const L = TIRADAS.filter(x => claves.includes(x[0]));
  return [calc('Tirada del objetivo de un hechizo de Mentem: Característica + Concentración (pp. 32-33)', [{ k: 't', l: 'Hechizo', op: L.map(x => [x[0], x[1]]), v: L[0][0] }, { k: 'c', l: 'Característica (Vitalidad en «Look at Me», Inteligencia en los demás)', v: 0 },
    { k: 'o', l: 'Concentración', v: 0, min: 0 }], v => {
    const t = L.find(x => x[0] === v.t), b = v.c + v.o;
    return { base: b, pifia: 0, lineas: [linea('Base:', t[2] + ' ' + sg(v.c) + ' + Concentración ' + v.o + ' = ' + b), linea('Factor de dificultad:', String(t[3])), linea('Hace falta en el dado:', Math.max(0, t[3] - b) + ' o más')],
      res: r => (r >= t[3] ? 'Lo consigue.' : 'No lo consigue.') };
  }, 'Los libros dan la Característica, la Habilidad y el factor de cada hechizo (pp. 32-33); en «Look at Me» solo se tira si el objetivo se concentra en otra tarea, y en «Lost in the Memory» el objetivo solo se despierta si saca 9 o más. El libro no dice que sean tiradas de estrés: se usa el dado de estrés sin dados de pifia.')];
}

export const CALC = {
  'a-paisaje': paisaje, 'a-artes': artes, 'a-predicacion': sermon, 'a-aritmetica': aritmetica, 'a-musica': musica, 'a-geometria': geometria, 'a-astronomia': astronomia, 'a-escritura': escritura,
  'a-metafisica': categorias, 'a-causalidad': cambios, 'a-enciclopedias': enciclopedias, 'a-gusanos': gusanos, 'a-mente': () => sentidos(null),
  'a-mentem': () => tiradas(['look']).concat(sentidos('Creo')), 'a-mentem-in': () => sentidos('Intellego'), 'a-mentem-mu': () => tiradas(['magpie', 'lost']).concat(sentidos('Muto')),
  'a-mentem-pe': () => sentidos('Perdo'), 'a-mentem-re': () => sentidos('Rego')
};
