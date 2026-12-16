/* Calculadoras de «El Reino del Poder Mágico», grupo C (caps. VI «Espíritus Mágicos» y VII «Humanos Mágicos»): CALC[id de pestaña] =
   () => [nodos]. Las cifras son las del libro («Reinos de Poder: La Magia», Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games);
   donde el libro no dice cómo redondear, se dice en la nota de la calculadora. */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });
const mag = p => Math.ceil(p / 5);                    // magnitudes de un Poder: cada 5 puntos
const ESTACIONES = [['Primavera', 120], ['Verano', 360], ['Otoño', 720], ['Invierno', 1200]];

/* Tamaño → altura y peso (la tabla «¿Cuánto miden los gigantes?», p. 127) */
const TAMANOS = [[-2, '0,85 – 1,15 m', '10 – 21 Kg'], [-1, '1,15 – 1,45 m', '21 – 45 Kg'], [0, '1,45 – 1,85 m', '45 – 95 Kg'], [1, '1,85 – 2,4 m', '95 – 210 Kg'],
  [2, '2,4 – 3 m', '210 – 455 Kg'], [3, '3 – 4 m', '455 – 975 Kg'], [4, '4 – 5,2 m', '975 – 2090 Kg'], [5, '5,2 – 6,7 m', '2090 Kg – 5 Tn'], [6, '6,7 – 8,5 m', '5 – 10 Tn'],
  [7, '8,5 – 11,3 m', '10 – 23 Tn'], [8, '11,3 – 14,3 m', '23 – 50 Tn'], [9, '14,3 – 18,6 m', '50 – 107 Tn'], [10, '18,6 – 24 m', '107 – 230 Tn'],
  [15, '67 – 85 m', '5.000 – 10.800 Tn'], [20, '245 – 305 m', '230.000 – 500.000 Tn']];

const CALC = {
  'c-esp': () => [
    calc('Vis y Presencia de un espíritu', [{ k: 'p', l: 'Puntuación de Poder del espíritu', v: 20, min: 0 }], v => {
      const vis = v.p < 5 ? 0 : mag(v.p);
      const area = v.p >= 30 ? 'Límite (30 o más de Poder)' : v.p >= 15 ? 'Estructura (de 15 a 25 de Poder)' : v.p >= 5 ? 'Sala (de 5 a 10 de Poder)' : 'ninguna (con Poder menor de 5 no hay área)';
      return { base: null, lineas: [linea('Vis en su cuerpo intangible:', vis + (vis === 1 ? ' peón' : ' peones') + ' de la Forma apropiada (1 por cada magnitud de Poder; con Poder menor de 5, ninguno).'),
        linea('Vis anual con el poder Presencia:', dec(v.p / 10) + ' peones al año (su Poder entre 10) de la Forma apropiada, recolectables sin dañar al espíritu.'),
        linea('Área que puede dominar con Presencia:', area + '. Los Démones suman 1 al modificador de tamaño del Límite base por cada 5 puntos de Poder por encima de 30; los Espíritus Etéreos y las animi solo controlan el Límite base.'),
        nota('El libro no dice cómo redondear: aquí las magnitudes se redondean hacia arriba (así salen los peones de las fichas del libro, p. ej. Sir Giles, Poder 16, con 4) y la vis anual se muestra sin redondear.')] };
    }),
    calc('Controlar humanos', [{ k: 'p', l: 'Puntuación de Poder del espíritu', v: 20, min: 0 }, { k: 'r', l: 'Bono acumulado del objetivo (+1 por cada fallo anterior)', v: 0, min: 0 }], v => {
      const fd = 9 + mag(v.p);
      return { base: null, lineas: [linea('Factor de Dificultad de la tirada de Inteligencia del objetivo:', String(fd) + ' (9 + la magnitud del Poder del espíritu, ' + mag(v.p) + ').'),
        linea('Con el bono acumulado:', 'el objetivo tira Inteligencia + estrés ' + sg(v.r) + ' contra ' + fd + ', modificada por sus Rasgos de Personalidad (el que más modifique).'),
        nota('El poder cuesta 2 puntos y es un Poder Mayor (ReMe 30); además, el poder tiene que penetrar su Resistencia Mágica.')] };
    }),
    calc('Toque fantasmal', [{ k: 'n', l: 'Puntos de Poder gastados', v: 1, min: 1 }], v => ({ base: null, lineas: [
      linea('Peso que puede mover:', dec(2.25 * Math.pow(2, v.n - 1)) + ' kg (2,25 kg por el primer punto; cada punto adicional dobla la cantidad).'),
      linea('Daño si lo lanza con la Habilidad Arma Arrojadiza:', sg(5 * v.n) + ' (+5 por cada punto gastado).'),
      nota('Los ataques físicos con este poder tienen que penetrar la Resistencia Mágica. Con una Habilidad Marcial cuerpo a cuerpo puede luchar con el objeto que manipula (la mayoría de las armas pesan menos de 4,5 kg).')] }))
  ],
  'c-tipos': () => [
    calc('Aspecto de un Demon: ¿qué Poder tiene?', [{ k: 'p', l: 'Puntuación de Poder del Aspecto', v: 20, min: 0 }, { k: 'n', l: 'Magnitudes de vis o Texto (opcional)', v: 0, min: 0 }], v => ({ base: null, lineas: [
      linea('Vis que deja:', (v.p < 5 ? 0 : mag(v.p)) + ' peones (1 por magnitud de Poder; ninguno con Poder menor de 5).'),
      nota('Las estadísticas de los espíritus con nombre son las de sus Aspectos; el propio Demon suele tener un Poder mucho más alto. Cada Aspecto se crea con su propio Poder (igual o inferior al del Demon), sus Virtudes, Defectos, Cualidades y Habilidades.')] })),
    calc('Eidolon: Poder del espíritu de una emoción', [{ k: 't', l: 'Origen', op: [['may', 'Defecto Mayor de Personalidad'], ['men', 'Defecto Menor de Personalidad'], ['ras', 'Rasgo de Personalidad (5 × el Rasgo)']], v: 'ras' }, { k: 'r', l: 'Puntuación del Rasgo de Personalidad', v: 3, min: 0 }], v => {
      const p = v.t === 'may' ? 30 : v.t === 'men' ? 20 : 5 * v.r;
      return { base: null, lineas: [linea('Poder Mágico del eidolon:', p + (p > 30 ? ' (más que el máximo habitual de los eidola, 30)' : '') + ' (Mentem). Los eidola van de Poder 5 a 30.'),
        nota('Los Rasgos de Personalidad negativos no sirven para invocar espíritus de esa emoción, pero sí los de la emoción opuesta.')] };
    }, 'Solo para eidola (espíritus de las emociones), p. 109.')
  ],
  'c-magia': () => [
    calc('Invocar el Aspecto de un Demon (hechizo ritual)', [{ k: 'p', l: 'Puntuación de Poder del Demon', v: 30, min: 0 }, { k: 'n', l: 'Nivel del hechizo de Rego Vim', v: 30, min: 0 }, { k: 'u', l: 'Es un Teúrgo Hermético', chk: true }], v => {
      const doble = 2 * v.p, ok = v.n + 20 >= doble;
      return { base: null, lineas: [linea('Se invoca el Aspecto:', ok ? 'sí: el nivel del hechizo (' + v.n + ') + 4 magnitudes (20) = ' + (v.n + 20) + ' iguala o supera el doble del Poder (' + doble + ').' : 'no: el nivel del hechizo (' + v.n + ') + 4 magnitudes (20) = ' + (v.n + 20) + ' no llega al doble del Poder (' + doble + '). Hace falta un nivel de al menos ' + Math.max(0, doble - 20) + '.'),
        linea('Hechizo ritual de un magus que no es Teúrgo:', 'nivel base igual al Poder del Demon por dos (' + doble + ')' + (v.u ? ', pero un Teúrgo Hermético puede inventar el hechizo sin maestro ni Texto de Laboratorio y repetir un ritual de bajo nivel, con más Penetración.' : ', y solo si tiene un Texto de Laboratorio o un maestro que lo conozca; para penetrar suele necesitar Comunión Entre Magi (MuVi Gen).')),
        nota('Es una guía de Rego Vim (General). El hechizo tiene que penetrar el Poder Mágico del Demon, que normalmente disolverá su Aspecto ante cualquier intento de controlarlo.')] };
    }),
    calc('Intellego (Forma): ¿qué nivel hace falta?', [{ k: 'p', l: 'Poder de la criatura sobrenatural que se quiere percibir', v: 25, min: 0 }], v => {
      const n = v.p >= 50 ? 1 : v.p >= 40 ? 2 : v.p >= 30 ? 3 : v.p >= 15 ? 4 : 5;
      return { base: null, lineas: [linea('Nivel de la guía:', String(n) + ' (percibe criaturas de Poder ' + (n === 5 ? 'cualquiera' : [50, 40, 30, 15][n - 1] + ' o superior') + ', cuyo Poder esté asociado con la Forma del hechizo).'),
        nota('Ningún demonio puede ser detectado con estos hechizos.')] };
    })
  ],
  'c-fantasmas': () => [
    calc('Fantasmas: Estación recomendada', [{ k: 't', l: 'Tipo de fantasma', op: [['apa', 'Aparición'], ['som', 'Sombra'], ['esp', 'Espectro']] }], v => {
      const r = { apa: ['Otoño', 'generalmente (son las que mejor recuerdan sus Habilidades).'], som: ['Verano', 'encaja mejor, aunque también pueden ser de Otoño y Primavera.'], esp: ['Primavera', 'o, ocasionalmente, de Verano (han perdido la mayor parte de sus conocimientos y Habilidades).'] }[v.t];
      const px = ESTACIONES.find(e => e[0] === r[0])[1];
      return { base: null, lineas: [linea('Estación:', r[0] + ' ' + r[1]), linea('Puntos de experiencia iniciales de esa Estación:', String(px) + '.'),
        nota('El libro pide además la Virtud Especial Espíritu Mágico, un Defecto Mayor de Personalidad o de Historia como atadura y un Estatus Social (Amigo, Campeón, Habitante de la Alianza, Maestro o Monstruo Mágico).')] };
    })
  ],
  'c-gigantes': () => [
    calc('Altura y peso de un gigante', [{ k: 't', l: 'Tamaño', op: TAMANOS.map(t => [t[0], (t[0] > 0 ? '+' : '') + t[0]]), v: 3 }], v => {
      const f = TAMANOS.find(t => t[0] === Number(v.t)) || TAMANOS[0];
      return { base: null, lineas: [linea('Altura aproximada:', f[1] + '.'), linea('Peso aproximado:', f[2] + '.'),
        nota('Son guías: en la Quinta Edición la altura y el peso vienen del Tamaño y no al revés. El Objetivo Individuo base de Corpus es una persona de Tamaño +1 o menos, y los gigantes de Tamaño +4 o más se agachan para alcanzar a los humanos de Tamaño 0.')] };
    }),
    calc('Defensa de un gigante contra presas, refriegas y desarmes', [{ k: 'g', l: 'Tamaño del gigante', v: 3 }, { k: 'o', l: 'Tamaño del oponente', v: 0 }], v => {
      const d = v.g - v.o, b = d > 0 ? 2 * d : 0;
      return { base: null, lineas: [linea('Bono especial a la Defensa del gigante:', b ? sg(b) + ' (el doble de la diferencia de Tamaño, ' + d + ').' : 'ninguno (el oponente no es más pequeño).'),
        nota('Solo vale contra presas, refriegas e intentos de desarmar; no contra ataques normales cuerpo a cuerpo ni de proyectiles. Es la regla general que propone el libro; el narrador también puede decretar que cualquier intento de golpear, apresar o desarmar a un gigante sea en vano.')] };
    }),
    calc('Gigante nórdico que reduce su Tamaño', [{ k: 'r', l: 'Puntos de Tamaño reducidos', v: 1, min: 0 }], v => ({ base: null, lineas: [
      linea('Fuerza:', sg(-2 * v.r) + ' (−2 por cada punto de Tamaño reducido).'), linea('Rapidez:', sg(v.r) + ' (+1 por cada punto de Tamaño reducido).'),
      nota('Se diseña al gigante con el máximo Tamaño que pueda tener y se le da un Poder Menor para reducirlo.')] }))
  ],
  'c-estirpes': () => [
    calc('Los Piel de Piedra: Cuerpo de piedra y Piel de piedra', [{ k: 'm', l: 'Mide por', op: [['p', 'Puntuación de Poder'], ['e', 'Edad']], v: 'p' }, { k: 'n', l: 'Poder o edad del personaje', v: 20, min: 0 }], v => {
      const x = v.m === 'e' ? Math.floor(v.n / 10) : Math.floor(v.n / 5);
      return { base: null, lineas: [linea('X (' + (v.m === 'e' ? 'edad entre 10' : 'Poder entre 5') + '):', String(x) + '.'),
        linea('Cuerpo de piedra (estadísticas de pelea):', 'Ini ' + sg(x) + ', Ataq ' + sg(2 * x) + ', Def ' + sg(x) + ', Daño ' + sg(2 * x) + ' (no puede hacer daño no letal).'),
        linea('Piel de piedra:', 'Aguante ' + sg(x) + ' e Iniciativa ' + sg(-x) + ' (+1 al Aguante y −1 a la Iniciativa por cada 10 años, o por cada magnitud de Poder).'),
        nota('El libro no dice cómo redondear: aquí se redondea hacia abajo. A la luz del día se convierten en pilares de piedra inmóviles hasta que se pone el sol.')] };
    }),
    calc('El decreto del atlante: ¿obedece la criatura acuática?', [{ k: 'p', l: 'Presencia', v: 2 }, { k: 'l', l: 'Liderazgo', v: 2, min: 0 }, { k: 't', l: 'Tamaño de la criatura', v: 0 }, { k: 'd', l: 'Es un delfín', chk: true }], v => {
      const fd = 6 + v.t;
      return { base: v.p + v.l, fd, lineas: [v.d ? linea('Delfines:', 'se muestran solícitos hacia los Atlantes y siempre intentan obedecer, incluso arriesgándose; no hace falta tirada.') : linea('Factor de Dificultad:', fd + ' (6 + el Tamaño de la criatura); se tira Presencia + Liderazgo (' + (v.p + v.l) + ') + dado de estrés.'),
        nota('Además el poder debe penetrar la Resistencia Mágica de las criaturas Mágicas. Una criatura lejana podría tardar bastante en llegar nadando.')], res: t => (t >= fd ? 'La criatura obedece.' : 'La criatura no obedece.') };
    }),
    calc('El recuerdo de las aguas: coste en Puntos de Poder', [{ k: 'a', l: 'Antigüedad del recuerdo', op: [[2, 'hasta un Diámetro'], [3, 'hasta un Solar'], [4, 'hasta un Lunar'], [5, 'hasta un Anual']] }], v => ({ base: null, lineas: [
      linea('Coste:', v.a + ' Puntos de Poder.'), nota('No se pueden recuperar recuerdos más antiguos que un año.')] }))
  ],
  'c-transformados': () => [
    calc('Hombres Ahogados: contactar con la criatura del agua', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 'c', l: 'Conocimiento Mágico', v: 3, min: 0 }], v => ({ base: v.i + v.c, fd: 12,
      lineas: [linea('Tirada de Inteligencia + Conocimiento Mágico (' + (v.i + v.c) + ') + dado de estrés contra:', 'Factor de Dificultad 12, para saber cómo contactar con una criatura mágica del agua de Poder Mágico (Aquam) mayor de 35.')],
      res: t => (t >= 12 ? 'Sabe cómo llamar su atención.' : 'No sabe cómo contactar con ella.') })),
    calc('Hombres Ahogados: negociar su poder', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 'r', l: 'Regatear', v: 3, min: 0 }, { k: 'p', l: 'Poder de la criatura', v: 40, min: 36 }], v => {
      const fd = 6 + Math.floor(v.p / 5);
      return { base: v.i + v.r, fd, lineas: [linea('Tirada de Inteligencia + Regatear (' + (v.i + v.r) + ') + dado de estrés contra:', 'Factor de Dificultad ' + fd + ' (6 + el Poder de la criatura entre 5).'),
        nota('El libro no dice cómo redondear: aquí se redondea hacia abajo. La criatura puede pedir una búsqueda, un tesoro o un sacrificio de poder (un Defecto del personaje). Si se “ahoga” con magia de protección, la criatura se lo toma como un insulto.')],
        res: t => (t >= fd ? 'Acepta salvarlo.' : 'No acepta.') };
    }),
    calc('Renacidos: destruir al espíritu con el método legendario', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 'c', l: 'Conocimiento Mágico', v: 3, min: 0 }], v => ({ base: v.i + v.c, fd: 9,
      lineas: [linea('Si el grupo no sabe el método y el narrador lo deja al azar:', 'Inteligencia + Conocimiento Mágico (' + (v.i + v.c) + ') + dado de estrés contra Factor de Dificultad 9.'),
        nota('Con el método correcto, un ataque normal con el arma adecuada (p. ej. una estaca de madera) que cause una herida Letal o Incapacitado (sin contar el Aguante Mejorado del renacido) destruye al espíritu y deja en el cadáver la vis que tenga. Las heridas Incapacitado cuentan como Graves.')],
      res: t => (t >= 9 ? 'Conoce el método.' : 'No lo conoce.') })),
    calc('Magus transformado por el Crepúsculo Final: Poder', [{ k: 'a', l: 'Puntuación del Arte o Habilidad relevante', v: 8, min: 0 }], v => {
      const p = 5 * v.a;
      return { base: null, lineas: [linea('Puntuación de Poder:', p + ' (5 × la puntuación del Arte o Habilidad relevante).' + (p < 20 || p > 40 ? ' Queda fuera del rango habitual (de 20 a 40).' : ' Dentro del rango habitual (de 20 a 40).')),
        nota('Un magus transformado pierde la capacidad de usar la magia Hermética. Las Grandes Bestias Bjornaer tienen Poder 5 × su puntuación en Bestia Interior.')] };
    })
  ]
};

export { CALC };
