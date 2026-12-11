/* La Casa Jerbiton: la página (#jerbiton, #jerbiton--<id>) con el capítulo II de «Casas de Hermes: Societates» (pp. 55-100) menos su historia:
   una pestaña por tema (la vida exquisita, la etiqueta y los banquetes, la estructura de la Casa, diseñar magi Jerbiton, la magia urbana,
   la belleza de lo creado, la percepción y el engaño, la memoria), con su texto entero y calculadoras de la etiqueta, el primus, el lanzamiento
   en las ciudades, la magia ceremonial, las lacunae, los factores de dificultad de lo creado, las ilusiones (grados de éxito, familiaridad,
   transparencias, miniaturas, amorfos) y la memoria episódica. El texto está en data/jerbiton.json (lo hace herramientas/jerbiton_societates.py).
   Texto de «Casas de Hermes: Societates» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { page } from '../views.js';
import { calc, dec, linea, tablaDe } from './tradiciones.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/jerbiton.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const nota = t => h('p', { class: 'fh', text: t });
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const sube5 = n => Math.ceil(n / 5) * 5;

/* ---------- lo que el libro dice, sacado de su texto (así las calculadoras lo citan literal) */
const parrafo = (t, ini) => (t.bloques.find(b => typeof b.p === 'string' && b.p.startsWith(ini)) || {}).p || '';
const lista = (t, ini) => (t.bloques.find(b => b.l && b.l[0].startsWith(ini)) || { l: [] }).l;
const tablaEn = (t, tit) => (t.bloques.find(b => b.tabla && b.tabla.t === tit) || {}).tabla;

/* ---------- los datos de las tablas del libro */
const DF_ETIQUETA = [[6, '6'], [9, '9'], [12, '12'], [15, '15'], [18, '18'], [21, '21']];
const ESPACIOS = [['12', 'Espacio creado como recurso temporal (doce minutos por magnitud)'], ['9', 'Espacio apto por naturaleza (nueve minutos por magnitud)'],
  ['6', 'Espacio diseñado meticulosamente (seis minutos por magnitud)'], ['3', 'Laboratorio u otro lugar de meditación mágica (tres minutos por magnitud)'],
  ['1', 'Habitación exclusiva para la magia ceremonial (un minuto por magnitud)'], ['0', 'Sin espacio preparado']];
const ACCESORIOS = [['0', 'Sin accesorios'], ['1', '+1: gemas y objetos pequeños en una bolsa al cinto'], ['2', '+2: accesorios pequeños (quince en una mochila)'],
  ['3', '+3: tamaño mediano (quince llenan las alforjas de un caballo)'], ['4', '+4: accesorios grandes (quince en un carro)'], ['5', '+5: tan grandes que no se pueden sacar de la habitación']];
const MATERIAS = [['Cristal', 3], ['Cuero (curtido)', 1], ['Gema', 4], ['Hueso (animal)', 3], ['Lana (procesada)', 1], ['Lana (sin procesar)', 3], ['Madera (secada y preparada)', 1], ['Madera (sin procesar)', 5],
  ['Metal', 4], ['Piedra', 4]];
const TRABAJOS = [['Trivial', 3], ['Sencillo', 6], ['Fácil', 9], ['Medio', 12], ['Difícil', 15], ['Muy difícil', 18], ['Impresionante', 21], ['Extraordinario', 24], ['Casi imposible', 27]];
const TIEMPOS = [['0', 'Lo que un artista mundano haría en un día (+0)'], ['3', 'En un mes (+3)'], ['6', 'En una estación (+6)'], ['9', 'En un año (+9)']];
const FAMILIARIDAD = [['3', 'Profunda familiaridad con el símil (+3)'], ['0', 'Conocimiento general del símil (+0)'], ['-3', 'Poca familiaridad (−3)'], ['x', 'No puede imaginarlo (fallo automático)']];
const GRADOS = [3, 6, 9, 12, 15, 18, 21];
const OBJETIVOS = [['0', 'Individuo (+0)'], ['3', 'Sala o Grupo (+3)'], ['6', 'Estructuras (+6)'], ['9', 'Espacios delimitados por el objetivo Límite (+9)']];

/* ---------- las calculadoras de cada sección */
const CALC = {
  vida: () => [
    calc('Nepotismo: puntos de Compromiso de la familia', [{ k: 'x', l: 'Puntos de experiencia que gana el personaje en el relato', v: 4 }, { k: 't', l: 'La relación del hecho con el relato principal es tenue', chk: true }], v => ({ base: null, lineas: [
      linea('Se pueden gastar:', (v.t ? Math.min(1, v.x) : v.x) + (v.t ? ' punto' : ' puntos') + ' en el nivel de Compromiso de los familiares (tantos como puntos de experiencia por aventura' + (v.t ? '; si el hecho solo tiene una relación tenue con el relato, no más de uno).' : ').')),
      nota('El libro pone como ejemplo tres hechos del relato: derrotar a un hada y ceder el bosque a la iglesia del hermano, contratar a la compañía de mercenarios del hermano y enviar un juglar a la corte del padre (en este último, la relación es tan tenue que no se gana más de un punto).')] }))
  ],
  etiqueta: t => [
    calc('Etiqueta individual: ser el protagonista', [{ k: 'c', l: 'Comunicación', v: 2 }, { k: 'e', l: 'Etiqueta', v: 3 }, { k: 'd', l: 'Dado (resultado)', v: 5 }, { k: 'f', l: 'Factor de dificultad del anfitrión', op: DF_ETIQUETA, v: 9 },
      { k: 'p', l: 'Pifia', chk: true }], v => {
      const tot = v.c + v.e + v.d, f = Number(v.f);
      return { base: null, lineas: [linea('Total:', tot + ' (Comunicación + Etiqueta + dado) contra ' + f + '.'),
        linea('Resultado:', v.p ? 'una pifia significa un faux pas.' : tot < f ? 'un fallo representa un desempeño mediocre, aunque perdonable.' :
          'éxito: si además es mejor que la del resto de participantes, logra ser la persona más memorable del encuentro y gana puntos de experiencia en una Reputación adecuada.'),
        nota('El anfitrión puede controlar cómo transcurre el encuentro, de seis a veintiuno, para determinar lo relajada o estricta que ha de ser la etiqueta. Los personajes pueden ceder a otros el éxito de sus tiradas (por ejemplo, un invitado al anfitrión).')] };
    }),
    calc('Etiqueta competitiva: duelo de etiqueta', [{ k: 'ca', l: 'Comunicación (A)', v: 2 }, { k: 'ea', l: 'Etiqueta (A)', v: 3 }, { k: 'pa', l: 'Penalización que elige A', v: 2 }, { k: 'da', l: 'Dado (A)', v: 5 },
      { k: 'cb', l: 'Comunicación (B)', v: 2 }, { k: 'eb', l: 'Etiqueta (B)', v: 3 }, { k: 'pb', l: 'Penalización que elige B', v: 2 }, { k: 'db', l: 'Dado (B)', v: 5 }, { k: 'f', l: 'Factor de dificultad', op: DF_ETIQUETA, v: 9 }], v => {
      const pa = Math.min(Math.abs(v.pa), v.ea), pb = Math.min(Math.abs(v.pb), v.eb), p = pa + pb, f = Number(v.f);
      const ta = v.ca + v.ea + v.da - p, tb = v.cb + v.eb + v.db - p, oa = ta >= f, ob = tb >= f;
      const res = !oa && !ob ? 'ninguno tiene éxito: ambos quedarán en ridículo.' : oa !== ob ? (oa ? 'B falla y A tiene éxito: B quedará como un maleducado.' : 'A falla y B tiene éxito: A quedará como un maleducado.') :
        ta === tb ? 'ambos tienen éxito con el mismo total.' : (ta > tb ? 'A' : 'B') + ' consigue el total más elevado y tendrá la satisfacción de haberse llevado el gato al agua.';
      return { base: null, lineas: [linea('Penalizaciones elegidas:', pa + ' y ' + pb + ' (el valor absoluto no puede superar la Etiqueta): se restan ' + p + ' a las tiradas de los dos.'),
        linea('Totales:', 'A ' + ta + ', B ' + tb + ' (contra ' + f + ').'), linea('Resultado:', res), nota('Los personajes que pierdan duelos de etiqueta podrían acabar adquiriendo Reputaciones negativas.')] };
    }),
    calc('Etiqueta cooperativa: la puntuación del evento', [{ k: 'n', l: 'Participantes', v: 50 }, { k: 'm', l: 'Media de Comunicación + Etiqueta', v: 4 }, { k: 'r', l: 'Tirada media', v: 5 }, { k: 'p', l: 'Participantes que pifian', v: 1 },
      { k: 'g', l: 'Bonificación por obsequios', v: 5 }, { k: 'o', l: 'Referencia', op: [['445', 'Banquete del Tribunal (445)'], ['710', 'Nombramiento de un primus (710)'], ['100', 'Simposio excelente (100)'], ['83', 'Simposio medio (83)']], v: 445 }], v => {
      const s = v.n * (v.m + v.r) - 10 * v.p + v.g, o = Number(v.o);
      return { base: null, lineas: [linea('Puntuación:', s + ' (' + v.n + ' × [' + v.m + ' + ' + v.r + ']' + (v.p ? ' − ' + (10 * v.p) : '') + (v.g ? ' + ' + v.g : '') + ').'),
        linea('Contra la referencia (' + o + '):', s >= o ? 'la iguala o la supera en ' + (s - o) + '.' : 'le faltan ' + (o - s) + '.'),
        nota('El libro calcula el Banquete del Tribunal (unos cincuenta invitados) como 50 × (4 + 5) − 10 + 5 = 445; el nombramiento de un primus (unos noventa magi, media de tres) como 90 × (3 + 5) − 10 = 710; y el simposio (doce participantes, nadie pifia, dos obsequios) como 12 × (4 + 5) + 2 = 83. Tener más de once invitados, más el anfitrión, en un simposio se considera hacer trampas.')] };
    }),
    calc('Dinero y buenos modales: la bonificación', [{ k: 'g', l: 'Dinero que se gasta (libras)', v: 20 }, { k: 'i', l: 'Ingresos semanales de todos los invitados (libras)', v: 10 }, { k: 'e', l: 'Etiqueta del personaje', v: 3 }], v => {
      const b = v.i > 0 ? Math.floor(v.g / v.i) : 0, tope = Math.min(b, v.e);
      return { base: null, lineas: [linea('Bonificación a la tirada de Etiqueta:', sg(tope) + (b > tope ? ' (el dinero daría ' + sg(b) + ', pero no puede superar la puntuación de Etiqueta).' : '.')),
        nota('Un +1 cuesta tanto como los ingresos semanales de todos los invitados; el doble da +2, el triple +3, etc. En una ciudad no se puede gastar más de una libra al día; los obsequios raros y adecuados dan de +1 a +5.')] };
    }),
    calc('Elegir el regalo adecuado', [{ k: 't', l: 'Total de la tirada (Inteligencia + Conocimiento de la Orden de Hermes [Intriga con mundanos] + Reputación del destinatario + dado)', v: 12 }], v => {
      const T = tablaEn(t, 'Información que da la tirada para elegir un regalo'), fila = T ? T.filas.filter(f => v.t >= Number(f[0])).pop() : null;
      return { base: null, lineas: [fila ? linea('Con un factor de dificultad de ' + fila[0] + ':', fila[1]) : linea('Resultado:', 'no llega a seis: no saca ninguna información sobre qué regalo es adecuado.'),
        nota('Cada resultado mejora la información anterior.')] };
    })
  ],
  estructura: () => [
    calc('Elegir al primus: votaciones', [{ k: 'n', l: 'Nominaciones aceptadas', v: 5 }], v => {
      const q = Math.max(0, v.n - 1);
      return { base: null, lineas: [linea('Votaciones:', q + ' (una por hora y un máximo de catorce al día), si en cada una se elimina un solo candidato: ' + (q ? Math.ceil(q / 14) + (Math.ceil(q / 14) === 1 ? ' día.' : ' días.') : 'ninguna, no hace falta votar.')),
        nota('En cada votación se elimina el candidato o candidatos con menos votos (si hay empates, más de uno). Las nominaciones rechazadas no cuentan. Cada magus Jerbiton tiene un único voto por referéndum.')] };
    }),
    calc('Destituir al primus', [{ k: 'm', l: 'Miembros de la Casa Jerbiton', v: 120 }], v => ({ base: null, lineas: [linea('Hacen falta:', Math.ceil(v.m / 3) + ' peticiones (un tercio de los miembros de la Casa) en la ceremonia anual de bienvenida del Tribunal de los Grandes Alpes.')] })),
    calc('Reputación entre colegas de una liga', [{ k: 'r', l: 'Reputación', v: 3 }], v => ({ base: null, lineas: [linea('Entre colegas de la misma liga:', (v.r + 3) + ' (todas las Reputaciones tienen tres puntos más).'),
      nota('Que su Reputación sea la más alta entre sus compañeros le garantiza ser el destinatario preferido de las invitaciones a eventos con aforo limitado.')] }))
  ],
  urbana: () => [
    calc('Lanzar hechizos en una ciudad', [{ k: 'd', l: 'Penalización del Dominio (aura divina 3 → 9)', v: 9 }, { k: 'g', l: 'Gestos y voz', op: [['0', 'Normales'], ['7', 'Gestos sutiles y voz tenue (−7)'], ['15', 'Sin gestos ni voz (−15)']], v: 0 },
      { k: 's', l: 'El santo patrón ha concedido el milagro', chk: true }], v => {
      const dom = v.s ? 0 : v.d, tot = dom + Number(v.g);
      return { base: null, lineas: [linea('Penalización a la tirada de lanzamiento:', tot ? '−' + tot + ' (Dominio −' + dom + (Number(v.g) ? ' y −' + v.g + ' por los gestos y la voz' : '') + ').' : 'ninguna.'),
        nota('Las penalizaciones se combinan hasta un máximo de −24 (−9 del Dominio y −15 sin gestos ni voz). Si se concede el milagro del santo patrón, las penalizaciones por la tabla de interacción de reinos se reducen a cero.')] };
    }),
    calc('Magia ceremonial: accesorios y espacio', [{ k: 'm', l: 'Magnitud del hechizo', v: 4 }, { k: 'e', l: 'Espacio', op: ESPACIOS, v: 12 }, { k: 'a', l: 'Accesorios', op: ACCESORIOS, v: 0 }, { k: 'c', l: 'Tiene Coreografía Mística', chk: true }], v => {
      const sin = Number(v.e) === 0, min = v.c ? (sin ? 5 : 1) : Number(v.e);
      return { base: null, lineas: [linea('Bonificación a la puntuación de lanzamiento:', sg(Number(v.a)) + '.'),
        linea('Tiempo:', sin && !v.c ? 'el del lanzamiento ceremonial improvisado de Ars Magica (p. 135), más lo que ralenticen los accesorios.' : (min * v.m) + ' minutos (' + min + (min === 1 ? ' minuto' : ' minutos') + ' por magnitud × ' + v.m + ').'),
        nota('Con Coreografía Mística, el lanzamiento ceremonial lleva cinco minutos por magnitud, o un minuto por magnitud si hay un espacio acondicionado, aunque sea de uso ocasional o recién creado. Los accesorios ralentizan el lanzamiento.')] };
    }),
    calc('Lacunae: las que se conocen y su búsqueda', [{ k: 'c', l: 'Conocimiento de (Área)', v: 2 }, { k: 'i', l: 'Inteligencia', v: 2 }, { k: 'd', l: 'Dado (resultado)', v: 5 }], v => {
      const tot = v.i + v.c + v.d;
      return { base: null, lineas: [linea('Conoce:', (3 * v.c) + ' lacunae pequeñas (tres por cada punto de Conocimiento de (Área)), sin gastar estaciones si lo criaron en la ciudad.'),
        linea('Buscar durante una estación:', 'Inteligencia + Conocimiento de (Área) + dado = ' + tot + ' contra 9: ' + (tot >= 9 ? 'se descubren todas las lacunae obvias.' : 'no se descubre ninguna.'))] };
    }),
    calc('Manufacturar objetos con magia de Rego', [{ k: 'm', l: 'Materia prima', op: MATERIAS.map((x, i) => [i, x[0] + ' (' + x[1] + ')']), v: 0 }], v => {
      const b = MATERIAS[Number(v.m)][1];
      return { base: null, lineas: [linea('Nivel base:', b + ' (objetivo Individuo, alcance Toque y duración Momentánea).'),
        nota('Con el alcance Toque (una magnitud más) el hechizo sube a ' + (b + 5) + ' y, redondeado al múltiplo de cinco, a ' + sube5(b + 5) + ' (según las reglas básicas). La belleza del objeto depende de la tirada de Precisión.')] };
    })
  ],
  belleza: t => [
    calc('Factor de dificultad de lo creado', [{ k: 'o', l: 'Trabajo artístico', op: TRABAJOS.map((x, i) => [i, x[0] + ' (' + x[1] + ')']), v: 2 }, { k: 'r', l: 'Con magia de Rego (no de Creo)', chk: true },
      { k: 't', l: 'Tiempo que tardaría un artista mundano (solo Rego)', op: TIEMPOS, v: 0 }, { k: 'f', l: 'Una floritura (+3)', chk: true }], v => {
      const tr = TRABAJOS[Number(v.o)], df = tr[1] + (v.r ? Number(v.t) : 0) + (v.f ? 3 : 0);
      const T = tablaEn(t, 'Factores de dificultad para la creación y manufactura de objetos'), fila = T ? T.filas.find(f => f[0] === tr[0]) : null;
      return { base: null, lineas: [linea('Factor de dificultad:', df + ' (tabla ' + tr[1] + (v.r && Number(v.t) ? ', más ' + v.t + ' por el tiempo' : '') + (v.f ? ', más 3 de la floritura' : '') + ').'),
        linea('Tirada:', v.r ? 'Precisión, con el factor de dificultad de los artesanos mundanos más 3 y el modificador del tiempo.' : 'Inteligencia + Precisión; con Creo no hace falta tirar salvo que se quiera una calidad superior al factor de dificultad de nueve.'),
        fila ? nota('Nota del libro: ' + fila[2]) : null].filter(Boolean) };
    })
  ],
  percepcion: t => [
    calc('Grados de éxito de una ilusión', [{ k: 'c', l: 'Característica + Precisión (Percepción para copiar, Inteligencia para crear)', v: 5 }, { k: 'd', l: 'Dado (resultado)', v: 5 }, { k: 'f', l: 'Familiaridad con el símil', op: FAMILIARIDAD, v: 0 }], v => {
      if (v.f === 'x') return { base: null, lineas: [linea('Resultado:', 'fallo automático: los personajes fallan automáticamente la tirada de Precisión si intentan crear objetos que no pueden imaginar.')] };
      const tot = v.c + v.d + Number(v.f), g = GRADOS.filter(x => tot >= x).pop(), tx = g ? parrafo(t, g + ': ') : '';
      return { base: null, lineas: [linea('Total:', tot + ' (' + v.c + ' + ' + v.d + (Number(v.f) ? ' ' + (Number(v.f) < 0 ? '−' : '+') + ' ' + Math.abs(Number(v.f)) : '') + ').'),
        g ? linea('Grado alcanzado (' + g + '):', tx.replace(/^\d+: /, '')) : linea('Resultado:', 'no llega a tres: la ilusión sale sin ningún detalle elegido.')] };
    }),
    calc('Transparencias', [{ k: 'o', l: 'Objetivo', op: OBJETIVOS, v: 0 }], v => ({ base: null, lineas: [linea('Factor de dificultad:', (6 + Number(v.o)) + ' (seis, ' + sg(Number(v.o)) + ' por el objetivo) para la tirada de Percepción + Precisión.'),
      nota('La Parma Magica no puede resistir transparencias porque destruyen las species antes de que lleguen al objetivo.')] })),
    calc('Miniaturas', [{ k: 'o', l: 'Lo que simulan', op: [['0', 'Un objeto (+0)'], ['3', 'Sala (+3)'], ['6', 'Estructura (+6)'], ['9', 'Límite (+9)']], v: 0 },
      { k: 'l', l: 'El observador tiene poco espacio o visuales limitadas (−1 a −3)', v: 0 }], v => {
      const l = -Math.min(3, Math.abs(v.l)), df = 9 + Number(v.o) + l;
      return { base: null, lineas: [linea('Factor de dificultad:', df + ' (nueve' + (Number(v.o) ? ', ' + sg(Number(v.o)) + ' por lo que simula' : '') + (l ? ', ' + sg(l) + ' por las visuales' : '') + ') para la tirada de Percepción + Precisión.'),
        nota('La mayoría de las miniaturas deben sumar una magnitud a los niveles base de la tabla de la página 218 de Ars Magica. Las que tienen objetivo Parte se pueden resistir con la Parma Magica.')] };
    }),
    calc('Amorfos: lo que ve la víctima', [{ k: 'd', l: 'Dado del factor de dificultad', v: 5 }, { k: 'r', l: 'Rasgo de Personalidad dominante de la víctima', v: 2 }, { k: 'p', l: 'Percepción del lanzador', v: 1 }, { k: 'q', l: 'Precisión del lanzador', v: 4 },
      { k: 's', l: 'Sentidos adicionales engañados', v: 0 }, { k: 'v', l: 'Total de la víctima (Percepción + Atención + dado)', v: 12 }], v => {
      const df = v.d + v.r + v.p + v.q, tv = v.v - 3 * v.s, dif = tv - df, L = lista(t, 'Si el total supera el factor de dificultad por seis');
      const i = dif >= 6 ? 0 : dif >= 3 ? 1 : dif >= 0 ? 2 : -dif >= 9 ? 6 : -dif >= 6 ? 5 : -dif >= 3 ? 4 : 3;
      return { base: null, lineas: [linea('Factor de dificultad de la víctima:', df + ' (dado + Rasgo + Percepción + Precisión del lanzador).'), linea('Total de la víctima:', tv + (v.s ? ' (tres menos por cada sentido adicional)' : '') + '.'),
        linea('Resultado:', L[i] || '')] };
    })
  ],
  memoria: t => [
    calc('Memoria episódica: el detalle del recuerdo', [{ k: 't', l: 'Total de la tirada (Inteligencia + Precisión + dado)', v: 9 }, { k: 'p', l: 'Pifia', chk: true }], v => {
      const L = lista(t, 'PIFIA:'), d = v.t - 6, i = v.p ? 0 : d < 0 ? 1 : d >= 9 ? 5 : d >= 6 ? 4 : d >= 3 ? 3 : 2;
      return { base: null, lineas: [linea('Contra seis:', v.p ? 'pifia.' : (v.t >= 6 ? 'éxito' + (d ? ' (supera en ' + d + ')' : '') + '.' : 'fallo.')), linea('Resultado:', L[i] || '')] };
    })
  ]
};

/* ---------- el texto del libro */
function texto(S) {
  return S.bloques.map(b => {
    if (b.h) return h('h3', { class: 'm-sub', text: b.h });
    if (b.c) return h('h4', { class: 'm-sub4', text: b.c });
    if (b.f) return h('p', { style: 'border-left:3px solid var(--rule);padding:4px 10px;margin:8px 0' }, h('b', { text: b.f }));
    if (b.n) return h('p', { class: 'fh', text: b.n });
    if (b.l) return h('ul', { class: 'ef-list' }, b.l.map(x => h('li', { text: x })));
    if (b.caja != null) return h('aside', { class: 'cr-card', style: 'margin:10px 0' }, [...(b.caja ? [h('p', null, h('b', { text: b.caja }))] : []), ...b.p.map(x => h('p', { text: x }))]);
    if (b.tabla) return tablaDe(b.tabla.t, b.tabla.cab, b.tabla.filas, b.tabla.nota);
    return h('p', { text: b.p });
  });
}

function viewJerbiton(k) {
  page.innerHTML = '';
  document.title = 'La Casa Jerbiton — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'La Casa Jerbiton' }),
    h('p', { class: 'doc-blurb', text: 'El capítulo II de «Casas de Hermes: Societates», con su texto y calculadoras: la vida exquisita (belleza, gusto, arte, ocio, familia, nepotismo, viajes e imagen), la etiqueta y los banquetes, la estructura de la Casa (el primus, Valnastium y las ligas), cómo diseñar magi Jerbiton, la magia urbana (lacunae, hechizos discretos, públicos y flagrantes, magia ceremonial), la belleza de lo creado, la percepción y el engaño (species, ilusiones, transparencias, miniaturas, amorfos) y la memoria.' }));
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  page.append(area);
  return cargar().then(D => {
    const L = D.sec;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Temas de la Casa Jerbiton' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0], c = CALC[t.id] ? CALC[t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Casas de Hermes: Societates, ' + (t.pags.includes('-') ? 'pp. ' : 'p. ') + t.pags.replace('-', '–') + '.' }),
        ...(c ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t));
      if (!inicio) history.replaceState(null, '', '#jerbiton--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + D.fuente + '. La historia de la Casa (pp. 56–62) no está aquí, ni las Virtudes y Defectos nuevos (están en el compendio de Virtudes y Defectos). Los hechizos de ejemplo salen en su sitio del texto y están también en el catálogo de hechizos.' }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de la Casa Jerbiton (data/jerbiton.json).' })); });
}

export { viewJerbiton };
