/* Reglas para crear ángeles, de «Realms of Power: The Divine» (Atlas Games, 2008; licencia CC BY-SA 4.0), cap. II «Heaven and Earth»,
   apartado «Heaven's Host», como funciones puras y con sus textos traducidos y resumidos aquí: el coro da el Poder Divino mínimo, dos
   Rasgos de Personalidad y sus poderes; el oficio de Arcángel añade los suyos a los del coro; las Características mentales salen del Poder
   (+1 por cada 10 o fracción) y las físicas del Manto se compran con los 7 puntos del libro básico (más en los ángeles muy poderosos).
   El libro no da reglas para crear otros seres divinos (como Lupersus): esos, con la ficha normal o una plantilla. Los pasos, en
   criaturaasistd.js. */
import { fatigaM, habilidadesPx, puntosCarFx, visM } from './criaturaregla.js';

const n = v => (isFinite(Number(v)) && v !== '' && v != null ? Number(v) : 0);
const sg = v => (n(v) < 0 ? '−' + Math.abs(n(v)) : '+' + n(v));
const limpio = v => String(v == null ? '' : v).trim();

export const FISICAS = ['Fuerza', 'Vitalidad', 'Destreza', 'Rapidez'];
export const MENTALES = ['Inteligencia', 'Percepción', 'Presencia', 'Comunicación'];
export const PUNTOS_FISICOS = 7;

/* ---------------------------------------------------------------- los poderes */
/* n, coste (el más barato), costeTxt (si varía), ini, forma, t; pen: 'total' si su Penetración es el Poder entero */
export const PODERES_D = {
  manto: { n: 'Manto angélico', coste: 2, ini: 12, forma: 'Corpus',
    t: 'Se manifiesta en el mundo y parece tomar carne mortal: la forma sale de su intelecto, pero se comporta como carne de verdad. En ella sigue las leyes naturales, con Características, Aguante, Fatiga y heridas. No tiene sexo, pero su Manto casi siempre es de hombre, y puede parecer cualquier cosa (salvo que otro poder le deje tomar otras formas, solo una). En él no envejece. Si lo «matan» en el Manto, vuelve a su forma espiritual y, si quiere y le quedan Puntos de Poder, puede usar el poder otra vez al momento.' },
  amparo: { n: 'Amparo', coste: 2, costeTxt: '2 puntos (el alma) o 10 (también el cuerpo)', ini: 10, forma: 'Vim',
    t: 'Cuando un justo sufre peligro o tormento, le da consuelo: un instante de paz y misericordia en que su alma (y su mente) no puede ser objetivo de ningún poder sobrenatural. Dura unos momentos, que al amparado le parecen eternos. Por 10 puntos ampara también su cuerpo: durante un asalto como mucho es invulnerable a la magia, el dolor, el daño, la fatiga, las heridas y la muerte. Suele usarlo con un fiel a punto de sufrir martirio.' },
  vision: { n: 'Visión', coste: 1, costeTxt: '1 punto (en sueños) o 5 (despierto)', ini: 0, forma: 'Mentem',
    t: 'Se aparece en los sueños de alguien, o despierto, y le da un mensaje divino (no es una visión milagrosa, que viene de Dios mismo). Despierto cuesta 5 puntos y puede parecer una ensoñación o una visión vívida o aterradora, según el mensaje. Vale para cualquiera (devoto o impío, pagano o diabolista) y a cualquier distancia.' },
  fuego: { n: 'Fuego celestial', coste: 1, ini: 15, forma: 'Ignem', t: 'Como Pilum de fuego, pero hace +30 de daño.' },
  castigar: { n: 'Castigar el mal', coste: 1, costeTxt: '1 punto o más', ini: 15, forma: 'Vim',
    t: 'Como Olvido eterno del demonio (Perdo Vim), con un nivel de 10 por cada Punto de Poder que gaste. También afecta a las hadas.' },
  perspicacia: { n: 'Perspicacia divina', coste: 3, ini: 0, forma: 'Mentem',
    t: 'Da al objetivo el equivalente de una de las Virtudes Menores Perspicaz, Creatividad o Alentador, hasta que vuelva a pecar.' },
  carro: { n: 'El Carro', coste: 30, ini: 1, forma: 'Auram',
    t: 'Lo usan cuatro querubines a la vez, y cada uno paga su coste: «inclinan los cielos» y una emanación directa del reino Divino entra en el mundo y envuelve al objetivo, que queda purificado y cerca de Dios como Adán y Eva antes de la Caída. Pierde todos sus Puntos de Distorsión, Decrepitud y Envejecimiento; su Inteligencia, Percepción, Presencia y Comunicación suben a +3 si eran menores, o su Fe Verdadera sube 1. Lo usan muy rara vez, y solo con los mortales más santos.' },
  liberacion: { n: 'Liberación de los justos', coste: 5, ini: 10, forma: 'Corpus',
    t: 'Lleva al momento a un lugar seguro a un grupo de fieles que corren peligro de muerte a manos de sus enemigos.' },
  justicia: { n: 'Justicia divina', coste: 3, ini: 1, forma: 'Mentem',
    t: 'Sabe la verdad y el juicio más justo de cualquier caso que se le presente. Suele usarlo antes que Espejo radiante.' },
  espejo: { n: 'Espejo radiante', coste: 30, ini: 0, forma: 'Auram',
    t: 'Refleja una parte de la Luz Divina primordial en un lugar de la creación: sube el aura Divina dos puntos y le da un Temple Justo. Es como las demás auras divinas creadas y sin atender, y se desvanece con el tiempo. Su Influencia Santa es su Poder Divino / 2.' },
  direccion: { n: 'Mandato divino', coste: 0, costeTxt: '0 o 5 puntos', ini: 0, forma: 'Vim',
    t: 'Ordena a cualquier ser con un Poder Divino igual o menor que el suyo que haga una tarea, use uno de sus poderes o revele lo que sepa. Por 5 puntos, también a cualquiera alineado con el reino Divino (con Fe Verdadera o Poderes Santos). Tiene que superar su Resistencia Mágica.' },
  liberar: { n: 'Liberar al pecador', coste: 5, ini: 0, forma: 'Mentem',
    t: 'Quita para siempre al objetivo un Rasgo de Personalidad (solo los pecaminosos o destructivos): ya no podrá tenerlo nunca, ni con magia. (Sin Rasgos de Personalidad, es como el sacramento del Bautismo.)' },
  equilibrio: { n: 'Equilibrio divino', coste: 1, costeTxt: '1 punto o más: lo que cueste el poder diabólico al que se opone', ini: 1, forma: 'según el caso',
    t: 'Interviene cuando un demonio intenta que alguien peque: si el demonio le pone un deseo pecaminoso en la mente, la potestad le pone un pensamiento virtuoso.' },
  senda: { n: 'Senda misteriosa', coste: 4, ini: 0, forma: 'según el caso',
    t: 'Abre una senda entre dos lugares cualesquiera, tan lejos o tan cerca como quiera, que un ser no angélico (una persona, un animal) recorre al instante.' },
  autoridad: { n: 'Autoridad divina', coste: 0, ini: 0, forma: 'según su oficio',
    t: 'Tiene conocimiento y mando absolutos sobre un aspecto de la creación, su oficio divino: de una brizna de hierba o una piedrecita a un río, un prado, una montaña, una nube o una tormenta, un rayo de luz, un trueno o incluso las estrellas, los planetas, el sol o el cielo entero. Todo lo que hay en un aura Divina tiene su Autoridad (en otras auras lo guardan otros seres, como elementales o hadas menores). Lo usa para que su encargo funcione como debe: si no lo hiciera, se marchitaría o dejaría de existir.' },
  fuerza: { n: 'Fuerza incalculable del Cielo', coste: 5, costeTxt: '5 puntos o más, según el tamaño', ini: 0, forma: 'Vim',
    t: 'Durante un día (de sol a sol) expulsa de su dominio a todos los seres con un Poder que no sea Divino (no a los que solo están alineados con un reino): no pueden entrar ni quedarse. Cuesta según el tamaño: una familia, 5; una aldea o un pueblo, 10; una villa o una ciudad, 15; un ducado, 20; un reino, 30; un imperio (Bizancio, el Califato), 40. Contra los seres con Poder Infernal, su Penetración se dobla.' },
  corazones: { n: 'Mover los corazones de los hombres', coste: 10, costeTxt: '10 puntos o más, según el tamaño', ini: 0, forma: 'Mentem',
    t: 'Inspira pensamientos espirituales y santos a cientos o miles de personas: como templar un aura Divina, pero el temple del principado se suma al que pongan otros. Elige el temple, a +2 (y +1 por cada 5 puntos más), y cuesta lo mismo que Fuerza incalculable del Cielo según el tamaño. Solo bajo un aura Divina.' },
  luz: { n: 'Luz irresistible', coste: 20, ini: 20, forma: 'Vim', pen: 'total',
    t: 'Se llena del poder de Dios e irradia una parte de la Luz sin freno del reino Divino: el rayo alcanza a quienes elija de todos los que perciben al arcángel, hace +40 de daño a los seres no divinos (el doble a los de Poder Infernal) y les quita 10 puntos de Poder; los que quedan con Poder negativo son destruidos para siempre. Su Penetración es su Poder Divino entero, sin restar nada.' },
  divisibilidad: { n: 'Divisibilidad infinita', coste: 0, ini: 0, forma: 'Vim',
    t: 'Se divide en tantas copias perfectas como quiera, cada una con su Poder Divino entero y consciente de lo que hacen y perciben las demás, para estar a la vez allí donde se le necesite; al acabar su tarea, las copias se vuelven a unir.' },
  guia: { n: 'Guía divina', coste: 1, ini: 1, forma: 'Mentem',
    t: 'Cambia en 3 (a favor o en contra) cualquier tirada de Rasgo de Personalidad del objetivo que podría hacerle obrar con virtud o piedad.' },
  siervo: { n: 'Siervo celestial', coste: 1, ini: 5, forma: 'Vim',
    t: 'Dobla todas sus estadísticas (también su Resistencia Mágica, pero no sus Puntos de Poder) mientras se enfrenta o combate a un ser con Poder Infernal, hasta que acaba el enfrentamiento.' }
};
export const COMUNES_D = ['manto', 'amparo', 'vision'];

/* ---------------------------------------------------------------- los coros */
/* k, n (el coro), uno (un ángel del coro), min: Poder Divino mínimo; rasgos y pod: los de todo el coro; t: qué son */
export const COROS_D = [
  { k: 'serafines', n: 'Serafines', uno: 'serafín', min: 35, rasgos: [['Honesto', 4], ['Incansable', 4]], pod: ['fuego', 'castigar'],
    t: 'Los Ardientes: seis alas y dieciséis caras, giran sin cesar alrededor de Dios y lo alaban. Su sola presencia disipa y destruye el mal. Son los más santos de los ángeles y no dejan el Cielo salvo que una tarea les obligue.' },
  { k: 'querubines', n: 'Querubines', uno: 'querubín', min: 25, rasgos: [['Contemplativo', 4], ['Sabio', 4]], pod: ['perspicacia', 'carro'],
    t: 'Los Ríos de Sabiduría: reciben la más alta sabiduría divina y viven contemplando la belleza de Dios. Guardaron el Arca de la Alianza y el cuerpo de Cristo en el sepulcro. No dejan el Cielo salvo que una tarea les obligue.' },
  { k: 'tronos', n: 'Tronos', uno: 'trono', min: 25, rasgos: [['Erudito', 4], ['Severo', 4]], pod: ['liberacion', 'justicia', 'espejo'],
    t: 'Espejos santos del brillo de Dios, como esferas de cristal reluciente: tienen el conocimiento más inmediato de lo Divino y se encargan del juicio y la justicia, sin miedo ni favor. No dejan el Cielo salvo que una tarea les obligue.' },
  { k: 'dominaciones', n: 'Dominaciones', uno: 'dominación', min: 10, rasgos: [['Autoritario', 4], ['Servil', -4]], pod: ['direccion', 'liberar'],
    t: 'Gobiernan el reino Divino: dirigen el curso de las estrellas, el sol, la luna y las estaciones, miden toda vida en el cielo y en la tierra y ordenan a los ángeles menores sus tareas. Son la libertad frente a la tiranía, el vicio y el pecado.' },
  { k: 'autoridades', n: 'Autoridades', uno: 'autoridad', min: 5, rasgos: [['Íntegro', 4], ['Inquebrantable', 4]], pod: ['autoridad'],
    t: 'Ángeles cósmicos (también llamados Virtudes) que ordenan y regulan la creación, cada uno con su oficio, y ponen las virtudes en el corazón de los hombres. Son los agentes más corrientes de los milagros y están muy unidos a los santos. Su Poder va con su oficio: una flor, 5; una tormenta o una montaña, 15 o 20; el invierno (Amabael), 40; el sol (Galgilliel), 70.' },
  { k: 'potestades', n: 'Potestades', uno: 'potestad', min: 10, rasgos: [['Armonioso', 4], ['Amoroso', 4]], pod: ['equilibrio', 'senda'],
    t: 'También llamadas Poderes: son los que más combaten la presencia diabólica, fortaleciendo la piedad de los hombres frente a los malos pensamientos, guardando las sendas divinas y el equilibrio del cosmos. Lucifer era una potestad (con rango de arcángel).' },
  { k: 'principados', n: 'Principados', uno: 'principado', min: 5, rasgos: [['Burocrático', 4], ['Regio', 4]], pod: ['fuerza', 'corazones'],
    t: 'Velan por los asuntos humanos: cada grupo, de una familia a un pueblo, un ducado o un imperio, tiene un principado que lo protege y lo guía, y sobre todo a quienes lo gobiernan, hacia la oración, la devoción y el respeto a la ley.' },
  { k: 'arcangeles', n: 'Arcángeles', uno: 'arcángel', min: 50, rasgos: [['Radiante', 4], ['Racional', 4]], pod: ['luz', 'divisibilidad'],
    t: 'Los jefes del Cielo y la vanguardia de la hueste del Señor, de más rango que los mismos serafines. Ser arcángel es sobre todo un oficio: un querubín o un serafín puede ostentarlo (y tiene lo de los dos coros), y algunos arcángeles existen solo en este coro, como Metatrón.' },
  { k: 'angeles', n: 'Ángeles', uno: 'ángel', min: 1, rasgos: [['Amoroso', 4], ['Compasivo', 4]], pod: ['guia', 'siervo'],
    t: 'Los mensajeros de Dios, los más presentes en el mundo: cuidan de la humanidad (cada alma tiene su ángel de la guarda), la vuelven hacia lo Divino y, cuando muere su protegido, consuelan su alma y la llevan a su destino.' }
];
export const coroDe = k => COROS_D.find(c => c.k === k) || COROS_D[COROS_D.length - 1];
const ARC = () => coroDe('arcangeles');

/* ---------------------------------------------------------------- textos */
export const TODOS_D = 'Todo ángel tiene al menos 1 punto de Poder Divino y no pertenece a ningún otro reino; tiene el Rasgo Amor a Dios +5; puede ser en cualquier momento el conducto de un milagro, y nunca rompe un mandamiento ni una ley divina ni obra contra su naturaleza. Sin su Manto solo actúa en el mundo con sus poderes: en forma espiritual solo le afectan Mentem y Vim, y no tiene heridas ni Fatiga; en el Manto se le afecta y se protege de él con la Forma de su Poder. Es inmune a la magia que le haría obrar contra sus Rasgos de Personalidad, y la magia no le invoca ni le obliga (sí la Merkavá judía, con su nombre verdadero). Si su Poder Divino baja de 0, queda destruido para siempre.\nNo tiene sentidos: conoce las cosas enteras por su intelecto, así que ve en la oscuridad, percibe una ilusión y la verdad que esconde, y la magia no le engaña los sentidos (las guardas sí pueden limitarlos). Sabe el tipo y el nivel de cualquier aura, que no le afecta; entra a voluntad en las regiones divinas y tiene Clarividencia igual a su Poder / 5 para encontrar las de otros reinos. Se mueve al instante, sin ocupar espacio. Habla todas las lenguas de los hombres, pero solo con el Manto; si no, se comunica por iluminación, directamente al alma, con Penetración 0 (más su Penetración).';
export const NOMBRE_D = 'Cada ángel tiene su nombre común (Miguel, Uriel, Rafael…) y su nombre verdadero, una larga invocación mística, como un hechizo Hermético. Comprenderlo da un enorme poder oculto sobre él: hace de Conexión Arcana indefinida y da +5 al multiplicador de Penetración, además de otros efectos con la magia Hermética. Son difíciles de hallar, pero los demonólogos de Oriente (los magoi zoroastrianos) recogieron muchos en libros.';

/* Rasgos pecaminosos, que un ángel no tiene a favor (es perfectamente bueno) */
const PECADO = /^(avar|codici|lujur|lascivi|iracund|colér|furios|envidi|soberbi|orgullos|arrogant|vanidos|perez|gandul|glot|cruel|mentir|embuster|malicios|vengativ|rencoros|odi|depravad|blasfem|traicion|desleal|deshonest|sanguinari|lleno de odio)/i;

/* ---------------------------------------------------------------- la creación */
export const LISTAS_D = ['rasgos', 'reps', 'vd', 'poderes', 'hab', 'armas'];
export function nuevaD() {
  return { reino: 'divina', v: 1, nombre: '', concepto: '', coro: 'angeles', arcangel: false, oficio: '', poder: 10, forma: 'Corpus', car: {}, extraFis: 0, tam: 0,
    rasgos: [{ n: '', v: 3 }], conf: 0, confPts: 0, reps: [], vd: [], poderes: [], hab: [], armas: ['Puño'], aguanteExtra: 0, fatiga: '', visN: '', visArte: '', visDonde: '',
    nombreVerdadero: '', apariencia: '' };
}
const tipoVD = t => (/^v/.test(t) ? 'V' : /^g/.test(t) ? 'G' : 'D');

/* cr: lo elegido (ver nuevaD); CH: las ocho Características; fx: lo que sus Virtudes hacen a las Habilidades, si se sabe (efectosHab de
   criaturaelige.js). Devuelve todo lo que sale de ello y los avisos. */
export function calculaD(cr, CH, fx) {
  const av = [];
  const coro = coroDe(cr.coro), arc = coro.k === 'arcangeles' || !!cr.arcangel;
  // Poder Divino: al menos el mínimo de su coro (50 si es arcángel)
  const poder = Math.max(0, Math.trunc(n(cr.poder))), minimo = Math.max(1, coro.min, arc ? ARC().min : 0);
  if (poder < 1) av.push('Todo ángel tiene al menos 1 punto de Poder Divino.');
  else if (poder < minimo) av.push((arc && coro.k !== 'arcangeles' && ARC().min > coro.min ? 'Un arcángel' : coro.n + ':') + ' tiene un Poder Divino de al menos ' + minimo + ' (tiene ' + poder + ').');
  if (coro.k === 'autoridades' && !limpio(cr.oficio)) av.push('Autoridades: falta su oficio (de qué parte de la creación se encarga); su Poder va con él.');
  // Características: las mentales, +1 por cada 10 de Poder (o fracción); las físicas de su Manto, con 7 puntos (más, los muy poderosos)
  const car = {}, fis = {};
  CH.forEach(k => { car[k] = Math.trunc(n((cr.car || {})[k])); });
  const mental = Math.ceil(poder / 10);
  MENTALES.forEach(k => { car[k] = mental; });
  FISICAS.forEach(k => { fis[k] = car[k]; });
  // Característica Notable o Mediocre no cuesta puntos; Mejores Características (o su Defecto) suma o resta 3 a las físicas, las de 7 puntos
  const adj = (fx && fx.car) || {}, ptsFis = puntosCarFx(fis, adj), presFis = PUNTOS_FISICOS + Math.trunc(n(cr.extraFis)) + ((fx && fx.carPts) || 0);
  if (ptsFis > presFis) av.push('Las Características físicas de su Manto gastan ' + ptsFis + ' puntos y tiene ' + presFis + '.');
  else if (ptsFis < presFis) av.push((presFis - ptsFis === 1 ? 'Le queda 1 punto' : 'Le quedan ' + (presFis - ptsFis) + ' puntos') + ' de Características físicas por gastar.');
  if (!n(cr.extraFis)) FISICAS.forEach(k => { if (Math.abs(fis[k] - (adj[k] || 0)) > 3) av.push(k + ' ' + sg(fis[k]) + ': con los 7 puntos del libro básico van de −3 a +3; un ángel muy poderoso tiene más puntos (ponlos en «Puntos de más»).'); });
  const tam = Math.trunc(n(cr.tam));
  // Rasgos: Amor a Dios +5, los del coro y los del oficio de Arcángel, y los suyos, sin nada pecaminoso
  const propios = (cr.rasgos || []).filter(r => limpio(r.n)).map(r => ({ n: limpio(r.n), v: Math.trunc(n(r.v)) }));
  const fijos = [{ n: 'Amor a Dios', v: 5, fijo: true }].concat(coro.rasgos.map(r => ({ n: r[0], v: r[1], fijo: true })),
    arc && coro.k !== 'arcangeles' ? ARC().rasgos.map(r => ({ n: r[0], v: r[1], fijo: true })) : []);
  propios.forEach(r => { if (r.v > 0 && PECADO.test(r.n)) av.push(r.n + ' ' + sg(r.v) + ': un ángel es perfectamente bueno y no tiene Rasgos pecaminosos a favor.'); });
  const reps = (cr.reps || []).filter(r => limpio(r.n)).map(r => ({ n: limpio(r.n), v: Math.max(0, Math.trunc(n(r.v))), t: limpio(r.t) }));
  const lista = (cr.vd || []).filter(x => limpio(x.n)).map(x => ({ n: limpio(x.n), d: tipoVD(x.t), v: /M$/.test(x.t || '') ? 3 : x.t === 'g' ? 0 : 1 }));
  // Confianza (no todos la tienen; en los ángeles del libro, de 1 a 7, con más puntos que el triple)
  const conf = Math.max(0, Math.trunc(n(cr.conf))), confPts = Math.max(0, Math.trunc(n(cr.confPts))) || 3 * conf;
  const confianza = conf ? conf + ' (' + confPts + ')' : '';
  // Habilidades (por sus px, sin máximo: el libro no da experiencia a los ángeles) y Penetración
  const H = habilidadesPx(cr.hab, fx), habilidades = H.habilidades;
  const pen = habilidades.find(x => /^penetraci/i.test(x.n)), penetracion = pen ? pen.v : 0;
  // poderes: los de todos los ángeles, los de su coro, los de Arcángel y los suyos
  const poderes = [];
  const pon = key => { const d = PODERES_D[key]; if (!poderes.some(p => p.key === key)) poderes.push({ key: key, n: d.n, coste: d.coste, costeTxt: d.costeTxt || '', ini: d.ini, forma: d.forma, desc: d.t, fijo: true, total: d.pen === 'total' }); };
  COMUNES_D.forEach(pon);
  coro.pod.forEach(pon);
  if (arc) ARC().pod.forEach(pon);
  (cr.poderes || []).forEach(p => {
    if (!limpio(p.n)) return;
    const coste = Math.max(0, Math.trunc(n(p.coste)));
    if (coste > poder) av.push(limpio(p.n) + ': cuesta ' + coste + ' y su Reserva no pasa de su Poder Divino (' + poder + ').');
    poderes.push(Object.assign({}, p, { n: limpio(p.n), coste: coste, costeTxt: '', ini: Math.trunc(n(p.ini)), forma: p.forma || '', desc: limpio(p.desc), fijo: false }));
  });
  poderes.forEach(p => { p.pen = (p.total ? poder : poder - 5 * p.coste) + penetracion; });
  // combate en el Manto, vis, Clarividencia
  const aguante = n(car.Vitalidad) + Math.trunc(n(cr.aguanteExtra));
  const vis = limpio(cr.visN) === '' ? visM(poder) : Math.max(0, Math.trunc(n(cr.visN)));
  return { coro: coro, arc: arc, poder: poder, minimo: minimo, car: car, tam: tam, mental: mental, ptsFis: ptsFis, presFis: presFis, rasgos: fijos.concat(propios),
    reps: reps, lista: lista, confianza: confianza, poderes: poderes, habilidades: habilidades, xpGasto: H.xpGasto, penetracion: penetracion, clarividencia: Math.floor(poder / 5),
    aguante: aguante, fatiga: limpio(cr.fatiga) || fatigaM(0), vis: vis, avisos: av };
}
