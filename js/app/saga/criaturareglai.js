/* Reglas para crear criaturas infernales, de «Realms of Power: The Infernal» (Atlas Games, 2008; licencia CC BY-SA 4.0), como funciones
   puras y con sus textos traducidos y resumidos aquí:
   - cap. IV «Las legiones infernales»: demonios y fantasmas infernales. Orden y rango dan el Poder Infernal; las Características físicas
     se compran con tantos puntos como el Poder (mínimo Poder / 5 − 10, sin máximo, por encima de +3 con la tabla de avance de las Artes)
     y las mentales con hasta 7; Rasgos sin virtud, Confianza, Reputaciones infernales y Jerarquía; los poderes de todos los demonios y
     los de su orden, y su debilidad.
   - cap. VIII «Bestias corruptas»: un animal con el Defecto Bestia Corrupta, equilibrado con las Virtudes de su lista.
   La recuperación de la Reserva vale para toda criatura infernal (cap. IV, «Demonios, auras y regiones»). Los pasos, en criaturaasisti.js. */
import { fatigaM, habilidadesPx, magnitud, puntosCarFx, visM } from './criaturaregla.js';

const n = v => (isFinite(Number(v)) && v !== '' && v != null ? Number(v) : 0);
const sg = v => (n(v) < 0 ? '−' + Math.abs(n(v)) : '+' + n(v));
const limpio = v => String(v == null ? '' : v).trim();
const cuenta = (l, k) => l.filter(x => x.k === k).length;

export const FISICAS = ['Fuerza', 'Vitalidad', 'Destreza', 'Rapidez'];
export const MENTALES = ['Inteligencia', 'Percepción', 'Presencia', 'Comunicación'];
export const PUNTOS_MENTALES = 7;

/* ---------------------------------------------------------------- qué es */
export const CLASES_I = [
  ['demonio', 'Demonio', 'Un ángel caído o un demonio nacido en la tierra. En su forma espiritual no se le ve, no se le oye ni se le toca (solo con Clarividencia o poderes así); con Coagulación se hace un cuerpo de la materia informe del mundo, y con él puede herir y ser herido. Si lo matan en su forma física, su alma va derecha al Infierno y deja un cadáver con vis; si le bajan el Poder Infernal a 0, queda destruido sin dejar nada.'],
  ['fantasma', 'Fantasma infernal', 'El espíritu de un condenado al que el Infierno deja vagar por la tierra, casi siempre a cambio de ganarle más almas, sin librarse del tormento. Conserva sus recuerdos y sus pasiones, pero solo puede obrar según las pecaminosas. Se hace como un demonio de una orden (los airados son Furias; los que buscan venganza, Acusadores; los que lloran su suerte, Tentadores), pero no tiene Coagulación ni estadísticas físicas.'],
  ['bestia', 'Bestia corrupta', 'Un animal mundano corrompido por un demonio, nacido de un demonio y una bestia, deformado por un aura infernal o hecho por un diabolista. Se parte de las estadísticas del animal y se le aplica el Defecto Bestia Corrupta, equilibrado con Virtudes de su lista (con más Defectos, más Virtudes, si lleva mucho tiempo corrompido o nació así). Su cadáver suele tener un peón de vis por cada 5 de Poder.']
];

/* ---------------------------------------------------------------- orden y rango */
/* rango: [clave, nombre, Poder Infernal de más, Reputación equivalente] */
export const RANGOS_I = [['', 'Sin rango', 0, 0], ['maestro', 'Maestro', 5, 3], ['senor', 'Señor', 10, 5], ['duque', 'Duque', 15, 7], ['principe', 'Príncipe', 20, 9]];
const FRECUENCIA = { c: 'común', pc: 'poco común', i: 'inusual', mi: 'muy inusual', x: 'imposible' };
/* f: lo frecuente que es cada rango en la orden (Maestro, Señor, Duque, Príncipe); max: su Poder Infernal sin el rango; rasgos y vd: los de
   toda la orden; pod: sus poderes */
export const ORDENES_I = [
  { k: 'falsos', n: 'Falsos Dioses', max: 30, f: ['c', 'c', 'c', 'pc'], rasgos: [['Orgulloso', 6]], vd: [], pod: ['ocultar', 'riqueza', 'voz'],
    t: 'Usurpan el nombre de Dios exigiendo adoración, sacrificios y culto: empujan a romper el primer mandamiento de cristianos, judíos y musulmanes. Se muestran con formas humanas hermosas o regias que tranquilizan, y siempre con un animal que no es otro ser sino parte de su cuerpo. Les encanta reunir cultos, mejor si sus fieles no saben qué adoran.' },
  { k: 'engano', n: 'Espíritus del Engaño', max: 30, f: ['c', 'c', 'pc', 'i'], rasgos: [['Digno de confianza', -5], ['Mentiroso', 6]], vd: [], pod: ['cambiar', 'confianza', 'lengua', 'oraculo'],
    t: 'La fuente de toda mentira: robos, hipocresía, falsificación, seducción y mal consejo, traición, perjurio, herejía. Son los demonios más dotados para la profecía y también los mejores mentirosos. Tienen forma de serpiente o de dragón, a menudo con rasgos humanos, pero son los que mejor cambian de forma y pocos los ven como son.' },
  { k: 'vasos', n: 'Vasos de Iniquidad', max: 30, f: ['c', 'pc', 'i', 'i'], rasgos: [['Lleno de odio', 6], ['Depravado', 6]], vd: [], pod: ['maldad', 'hombre', 'contagiosa'],
    t: 'Los inventores de todas las artes malvadas: encarnan los vicios más atroces llevados al extremo (el odio, la crueldad, la lujuria que consume el alma, la histeria que acaba en disturbios), cada uno el suyo. Su forma natural es materia sin forma con la forma sustancial de su pecado, que vuelve locos a quienes la ven (por eso su Coagulación es distinta); pueden revestirse de forma humana.' },
  { k: 'vengadores', n: 'Vengadores del Mal', max: 25, f: ['c', 'pc', 'i', 'mi'], rasgos: [['Misericordioso', -3], ['Implacable', 5], ['Desapasionado', 4]], vd: [], pod: ['castigar'],
    t: 'Se llaman Ángeles del Castigo y dicen castigar a los pecadores, en este mundo y en el otro, por encargo de Dios; lo hacen sin placer, con determinación sombría. Parecen ángeles inmensos de forma humana perfecta y grandes alas, pero hechos de cadenas de fuego sólido, y adoptan nombres de ángel (Kushiel, Shofiel, Makatiel…). Cada uno castiga un mal o de una manera; quien sufre su castigo en vida puede creer saldada su penitencia y no buscar la redención.' },
  { k: 'embaucadores', n: 'Embaucadores', max: 25, f: ['pc', 'pc', 'i', 'mi'], rasgos: [['Convincente', 3], ['Taimado', 2]], vd: [['Maña con Embaucar', 'vm']], pod: ['ilusion', 'imitar'],
    t: 'Engañan de maneras concretas: imitan los milagros de Dios, dan visiones falsas y sirven de familiares a conjuradores y brujas (algunos rabinos los creen ángeles que reparten los sueños). Su forma natural es un desgarrón de oscuridad lleno de ojos, dientes y órganos que palpitan, pero se tejen mantos de ilusión para parecer cualquier cosa. Usan mucho el poder Visiones.' },
  { k: 'aereas', n: 'Potestades Aéreas', max: 25, f: ['pc', 'pc', 'i', 'mi'], rasgos: [['Indomable', 5]], vd: [], pod: ['elementos', 'indocilidad'],
    t: 'Enormes figuras humanas hechas o rodeadas de materia elemental: truenos y rayos, aire corrompido y pestes, tempestades en el mar, terremotos, aludes, ventiscas e incendios. Cada una manda sobre una calamidad natural (el demonio de los corrimientos de tierras, el del fuego del monte, el del granizo…). Cuesta mucho controlarlas y destruyen sin mirar a quién.' },
  { k: 'furias', n: 'Furias', max: 20, f: ['pc', 'i', 'mi', 'x'], rasgos: [['Iracundo', 4], ['Dueño de sí mismo', -6]], vd: [['Berserker', 'vm']], pod: ['marea', 'berserker', 'aguanteFuria'],
    t: 'Siembran la discordia, la guerra y la devastación: los pecados de violencia, la razón sometida a la pasión animal, la ira llevada al extremo contra uno mismo, sus bienes, la naturaleza o Dios (el pródigo que destroza por destrozar, el chismoso que arruina una reputación, el niño cruel, el suicida, el hereje rabioso). Tienen forma de mezcla de bruto y humano.' },
  { k: 'acusadores', n: 'Acusadores', max: 20, f: ['i', 'i', 'x', 'x'], rasgos: [['Cruel', 6]], vd: [], pod: ['traicion', 'susurros'],
    t: 'Como los Vengadores, dicen ser ángeles que hacen la obra de Dios: ponen a los mortales frente a las consecuencias de sus pecados, pero disfrutan atormentándolos, y ayudan a otros demonios a descubrir pecados. Parecen diablos de los de siempre: forma humana desnuda, piel de un color antinatural (escarlata, verde, azul), cara de pico, cuernos y alas de murciélago.' },
  { k: 'tentadores', n: 'Tentadores y Espíritus Malignos', max: 20, f: ['i', 'mi', 'x', 'x'], rasgos: [['Egoísta', 5]], vd: [['Inseguro', 'dm']], pod: [],
    t: 'La orden más numerosa, la tropa del Infierno: se propagan uniéndose a mortales y revolotean alrededor de los pecadores como moscas. Extienden los pecados de incontinencia (lujuria, gula, avaricia, pereza, ira): los tentadores atrapan en el pecado y los espíritus malignos hacen la vida más peligrosa. Suelen parecer burlas retorcidas de humanos, negros o manchados de inmundicia, con alguna deformidad (los que tientan, una que se tapa con la ropa). No tienen poderes propios de la orden.' }
];
export const ordenDe = k => ORDENES_I.find(o => o.k === k) || ORDENES_I[ORDENES_I.length - 1];
/* lo frecuente que es un rango en una orden ('' sin rango) */
export function frecuencia(orden, rango) {
  const i = RANGOS_I.findIndex(r => r[0] === rango);
  return i > 0 ? FRECUENCIA[orden.f[i - 1]] : '';
}
/* el mínimo de las Características físicas: (Poder Infernal / 5) − 10 */
export const minFisica = poder => Math.ceil(n(poder) / 5 - 10 - 1e-9);
/* coste de una Característica: la tabla de avance de las Artes (1, 3, 6, 10, 15, 21…), también por debajo de −3 */
export const TABLA_CAR_I = [[4, 10], [5, 15], [6, 21], [7, 28], [8, 36], [9, 45], [10, 55]];

/* ---------------------------------------------------------------- poderes */
/* coste: número, o 'decena' (1 punto por cada 10 de Poder o fracción); ini null: constante; fis: necesita cuerpo (no lo tiene un fantasma) */
export const PODERES_I = {
  coagulacion: { n: 'Coagulación', coste: 'decena', costeTxt: '1 punto por cada 10 de Poder (o fracción)', ini: -1, forma: 'Corpus', fis: true,
    t: 'Se fabrica un cuerpo sólido con la materia informe del mundo. Solo puede tomar una forma (la de su apariencia) salvo que otro poder le deje cambiarla. Manifestarlo tarda un asalto por cada punto de Poder Infernal; disolverlo es casi instantáneo (un asalto de concentración, que se puede interrumpir). Sus estadísticas no cambian, pero en forma espiritual no usa sus Características físicas. Si su cuerpo es de otra sustancia (materia elemental, forma de animal), el poder es de esa Forma. El cuerpo no envejece, no come ni bebe (sí respira), no deja Conexiones Arcanas y solo en él se le curan las heridas. En tierras cristianas lo pierde al amanecer del Sábado Santo.' },
  obsesion: { n: 'Obsesión', coste: 1, costeTxt: '1 a 3 puntos', ini: -5, forma: 'Vim',
    t: 'Cuando un mortal se deja llevar por un pecado venial (un resquicio en la armadura de la virtud), le impone su Rasgo de Obsesión si supera su Resistencia Mágica: la víctima gana ese Rasgo a tantos puntos como gaste (hasta 3). La próxima vez que pueda obrar según él, tira un dado simple más el Rasgo contra un dado simple más un Rasgo opuesto. Si resiste, el Rasgo se pierde; si cede, peca y gana el Rasgo de verdad a +1 (o lo sube uno), y en adelante ceder ya es pecado suyo. Cada demonio solo impone los Rasgos de su papel. Con su Iniciativa, casi nunca lo usa en combate.' },
  visiones: { n: 'Visiones', coste: 1, costeTxt: '1 punto (en sueños) o 5 (despierto)', ini: 0, forma: 'Mentem',
    t: 'Aparece en los sueños de alguien dormido (1 punto) y los va retorciendo hacia lo oscuro y lo terrible, hablando por cualquier figura del sueño; o le da una visión despierto (5 puntos), una alucinación de lo que quiera, que puede dejarle aturdido un asalto y pedirle una tirada de Valiente contra 9 para no reaccionar de forma extrema (arcadas, convulsiones, terror). Es la única forma que tiene un demonio espiritual de comunicarse con los mortales.' },
  posesion: { n: 'Posesión', coste: 1, costeTxt: 'variable', ini: 2, forma: 'Mentem',
    t: 'Lo tienen muchos demonios, no todos. Pone los Puntos de Poder que quiera (con 1 basta) en una Reserva de Posesión dentro de un humano; no los recupera hasta que acaba la posesión, y puede poseer a varios a la vez. Hacerle obrar contra su naturaleza pide superar su tirada de Rasgo con un dado de tensión más los puntos gastados; usar sus poderes sobrenaturales, 1 punto por magnitud (o por punto de Habilidad sobrenatural, o lo que le costaran a él). Puede darle una Resistencia Mágica igual a la Posesión, o esconderse en él y cruzar las guardas. Acaba cuando la Reserva de Posesión llega a 0; los hechizos de Vim sobre el poseso la vacían.' },
  ocultar: { n: 'Ocultar el hedor del Abismo', coste: 0, costeTxt: 'variable', ini: 3, forma: 'Vim',
    t: 'Oculta la naturaleza infernal de otro de sus poderes: lo hace parecer mágico o feérico, o, si es sutil, del todo mundano. Cuesta lo mismo que el poder que oculta (o la magnitud del efecto, si no cuesta Poder) y dura lo que ese poder.' },
  riqueza: { n: 'La riqueza de las naciones', coste: 3, ini: 0, forma: 'Terram',
    t: 'Trae riquezas de otro sitio que él elige (un tesoro real al otro lado de Europa, la bolsa del que está al lado), donde más corrompan: hasta una libra de oro por cada punto de Poder Infernal en cada uso, en oro, gemas, tapices, marfil… siempre de valor por sí mismas, no por su utilidad.' },
  voz: { n: 'La voz de su amo', coste: 0, costeTxt: 'variable', ini: 1, forma: 'Vim',
    t: 'Llama a donde está a otros demonios o bestias corruptas: cuesta 1 punto por cada punto de Poder Infernal del llamado, y no tiene ningún control sobre él.' },
  cambiar: { n: 'Cambiar de forma', coste: 0, ini: 0, forma: 'Corpus', fis: true,
    t: 'Cambia a voluntad la forma de su manifestación a la humana o animal que quiera (Corpus o Animal). Con Poder de 1 a 20, solo a un tipo de criatura (cualquier hombre, cualquier ave, cualquier animal con pezuñas…); los más poderosos, a cualquiera. El Tamaño es el natural de la especie (un humano adulto, de −2 a +2). No es un hechizo sino la materia de su cuerpo: la Resistencia Mágica no para sus ataques físicos.' },
  confianza: { n: 'La confianza del inocente', coste: 1, ini: -1, forma: 'Mentem',
    t: 'La víctima pierde el juicio y cree una mentira concreta (si es pasable) hasta que vea pruebas de lo contrario. Se resiste con una tirada de Inteligencia contra 6.' },
  lengua: { n: 'Lengua bífida de la serpiente', coste: 3, ini: -1, forma: 'Mentem',
    t: 'La víctima cree cualquier mentira, por absurda que sea, hasta que se la cuenta a otro: entonces ve lo ridícula que suena y se rompe el poder. También la descubre con Inteligencia contra 9: la primera tirada, una hora después, y luego una cada hora.' },
  oraculo: { n: 'El oráculo de la serpiente', coste: 2, ini: -3, forma: 'Vim',
    t: 'Imita cualquier hechizo de Intellego por 2 puntos. También puede saber algo del futuro: las consecuencias más inmediatas de una acción concreta.' },
  maldad: { n: 'Forma de la maldad', coste: 'decena', costeTxt: '1 punto por cada 10 de Poder', ini: 0, forma: 'Mentem', fis: true,
    t: 'Sustituye a Coagulación en esta orden. Toma un cuerpo sin forma ni medida: el pecado puro hecho visible, indescriptible. Las diez personas más cercanas, si su Resistencia Mágica no basta, se entregan a su pecado hasta caer agotadas: cada hora, una tirada de tensión de Vitalidad contra 6; si falla, pierde un nivel de Fatiga; si acierta, se libra (también al quedar inconsciente). Una pifia da locura temporal y un Defecto de Personalidad Menor de ese pecado. Esta forma dura un asalto: luego toma la espiritual o la humana (Forma de hombre).' },
  hombre: { n: 'Forma de hombre', coste: 0, ini: 0, forma: 'Corpus', fis: true,
    t: 'Tras tomar cuerpo con Forma de la maldad, cambia a la forma de cualquier ser humano (de uno concreto, si lo ha visto). Desde la forma humana puede volver a la espiritual como con Coagulación.' },
  contagiosa: { n: 'Obsesión contagiosa', coste: 1, costeTxt: '1 punto por víctima', ini: 0, forma: 'Mentem',
    t: 'Quien sucumbe a su Obsesión la contagia: cualquiera que sufra por el nuevo Rasgo de la víctima tiene que resistir esa Obsesión o sucumbir y contagiarla a su vez. Pierde un punto de su Reserva por cada nueva víctima, esté donde esté; sin Reserva, deja de contagiarse (quienes la sufrieron conservan el Rasgo). También acaba si pasa un día sin una víctima nueva.' },
  castigar: { n: 'Castigar al pecador', coste: 5, ini: 3, forma: 'Corpus',
    t: 'Si supera la Resistencia Mágica, hiere según los pecados de la víctima: con un pecado mortal sin expiar, una herida Grave; con un pecado venial del que no se ha arrepentido, una Media; sin pecados pendientes, tanto daño como un dado simple más la suma de sus Rasgos pecaminosos (sin signo), contra un Aguante de dado de tensión más Vitalidad. Se ve como fuego, una enfermedad que pudre o el golpe de un arma, según el demonio.' },
  ilusion: { n: 'Ilusión', coste: 1, costeTxt: '1 o 5 puntos', ini: 3, forma: 'Imaginem',
    t: 'Crea ilusiones elaboradas: una pequeña, de tamaño Individual (como él mismo), cuesta 1 punto; una que llena una habitación, 5. Siempre tienen un fallo (huelen mal, solo las ve uno…).' },
  imitar: { n: 'Imitar la obra de los magos', coste: 0, costeTxt: '1 punto por magnitud', ini: 1, forma: '',
    t: 'Hay uno por cada Técnica, y cada Embaucador tiene uno o más: imita cualquier hechizo Hermético de esa Técnica por 1 punto por magnitud, hasta un nivel igual a su Poder Infernal y sin efectos Rituales.' },
  elementos: { n: 'Dominio de los elementos', coste: 0, costeTxt: '1 punto por magnitud', ini: 1, forma: '',
    t: 'Domina un aspecto de las fuerzas de la naturaleza: cualquier efecto de Creo, Muto o Rego de su Forma elemental (Aquam, Auram, Ignem o Terram) por 1 punto por magnitud, hasta un nivel igual a su Poder Infernal y sin efectos Rituales.' },
  indocilidad: { n: 'Indocilidad', coste: 0, ini: null, forma: 'Vim',
    t: 'Constante. Para controlarlo (no para destruirlo) con cualquier poder sobrenatural, mágico, divino o de otro tipo, su Poder cuenta como una vez y media, o la Dificultad sube la mitad: hace falta un Círculo de protección contra demonios de nivel 30 para detener a una Potestad de Poder 20.' },
  marea: { n: 'Marea creciente de los humores', coste: 3, ini: 2, forma: 'Mentem',
    t: 'La pasión vence al juicio: para dominar la emoción (ira, lujuria, desenfreno, malicia…), la víctima tira un dado de tensión contra 9, con sus Rasgos apropiados (Tranquilo, Sensato…). Suele usarlo justo después de una Obsesión con éxito.' },
  berserker: { n: 'Furia berserker', coste: 1, ini: 0, forma: 'Mentem',
    t: 'Da a cualquiera la Virtud Berserker hasta que se calme.' },
  aguanteFuria: { n: 'Aguante del enfurecido', coste: 0, ini: 0, forma: 'Corpus', fis: true,
    t: 'No sufre penalizaciones por heridas, salvo en la Defensa.' },
  traicion: { n: 'Traición del corazón', coste: 2, ini: 0, forma: 'Mentem',
    t: 'Ve en el corazón de un mortal y le saca sus miedos y pecados más secretos: cada uso le revela un hecho que la víctima nunca admitiría. Los verdaderamente santos, sin secretos por pequeños que sean, pueden ser inmunes.' },
  susurros: { n: 'Susurros a la espalda', coste: 2, ini: 0, forma: 'Mentem',
    t: 'Como el hechizo Penas de la preocupación perpetua: una angustia que no cesa por sus pecados secretos, el miedo a que se descubran y la sospecha de que todos lo saben y hablan de ello a sus espaldas. Dura un mes.' }
};
/* las Técnicas de Imitar la obra de los magos y las Formas de Dominio de los elementos */
export const IMITAR_I = [['Creo', 'Imitar la creación de los magos'], ['Intellego', 'Imitar la percepción de los magos'], ['Muto', 'Imitar la transmutación de los magos'], ['Perdo', 'Imitar la destrucción de los magos'], ['Rego', 'Imitar el control de los magos']];
export const ELEMENTOS_I = ['Aquam', 'Auram', 'Ignem', 'Terram'];
export const costePoder = (d, poder) => (d.coste === 'decena' ? Math.max(1, Math.ceil(n(poder) / 10)) : n(d.coste));

/* ---------------------------------------------------------------- debilidades */
/* [clave, nombre, qué hay que decir (o nada), texto] */
export const DEBILIDADES_I = [
  ['aborrecible', 'Material o circunstancia aborrecible', 'qué (la luz, la sal, el ajo; herraduras de hierro, amuletos de serbal…)', 'No soporta un tipo de objeto, sustancia o circunstancia: común (luz, sal, ajo) en los demonios débiles y más rara (herraduras de hierro, objetos con nombre, amuletos de serbal) en los poderosos. No le hace daño, pero en su presencia tiene que huir o gastar un Punto de Confianza para quedarse dos minutos; si no puede ninguna de las dos cosas, alguien valiente puede sacarle un trato. En su presencia no recupera Puntos de Poder. Le afecta en forma espiritual y física; si posee a un humano, aguanta con una tirada de Vitalidad contra 6 o hace huir a su anfitrión (o deja la posesión y huye).'],
  ['compulsion', 'Compulsión', '', 'Tiene que contar los objetos que le esparcen a propósito a la vista: si le tiran un tarro de habas en el camino, ha de contarlas todas antes de seguir.'],
  ['orden', 'Orden', '', 'No tiene poder sobre nada que esté sellado, contado, medido o atado: no abre vasijas selladas ni roba grano de un celemín (aunque sí puede falsear la pesada). Muchos demonios de la tradición judía tienen esta limitación.'],
  ['grupo', 'Grupo protegido', 'qué grupo (los niños, los hombres con barba…)', 'No puede actuar directamente contra un grupo de gente bastante común: sus poderes no le afectan y en combate solo puede defenderse. Quien no es del grupo está a salvo dentro de un grupo de al menos nueve que sí lo son (dos, en uno de veinte, y así).'],
  ['agua', 'Agua corriente', '', 'No puede cruzar agua corriente: agua dulce que sale de la tierra (la que se derrama de un cántaro no le estorba).'],
  ['vulnerabilidad', 'Vulnerabilidad', 'a qué (la luz, la sal, la plata…)', 'Una sustancia le causa una herida Leve solo con tocarle (cuanto más poderoso, más rara). Las armas de ese material le causan una herida Leve además del daño del ataque, aunque su Aguante absorba todo lo demás. La luz es la Vulnerabilidad corriente de los demonios débiles.']
];
export const debilidadDe = k => DEBILIDADES_I.find(d => d[0] === k) || null;
export const DEBIL_TODOS = 'Todos los demonios son vulnerables a las expresiones del poder de Dios: sacramentos, oraciones de los devotos y reliquias. Una reliquia irradia un aura de tantos pies como su Poder Divino (su Fe × 10): un demonio solo entra si su Poder Infernal es mayor, y aun así sufre cada asalto tanto daño como ese Poder Divino (con Aguante). Lo que forma parte del culto sin ser reliquia (la Biblia de una iglesia, la Hostia, los rollos de la Torá) es una Vulnerabilidad de todos los demonios. En tierras cristianas pierden su cuerpo al amanecer del Sábado Santo y no gastan Puntos de Poder hasta el anochecer del Domingo de Pascua; una familia judía que expía todos sus pecados entre Yom Kipur y Sucot los echa de casa un año; ningún poder infernal afecta directamente a un musulmán que ha hecho bien la peregrinación a La Meca en el último año.';
export const MAGIA_I = 'La magia Hermética no ve su Poder Infernal ni atraviesa sus engaños (mentiras, ilusiones, formas cambiadas); en forma espiritual no se le puede sentir sin Clarividencia (Dificultad 9 + la magnitud de su Poder) u otros medios. Es inmune a la magia que le haría obrar contra sus Rasgos. Se le protege con Rego Vim (Protección contra demonios) y con la Forma de su Poder; en forma física le afecta la magia de esa Forma, y Mentem si es inteligente. Perdo Vim (El olvido eterno del demonio) le baja el Poder Infernal; con 0, queda destruido. Invocar o dominar demonios con magia está prohibido por el Juramento.';
export const NOMBRE_I = 'Su nombre verdadero, una fórmula de palabras y gestos difícil de aprender, es la única Conexión Arcana posible con él: indefinida, y suma +5 al multiplicador de Penetración contra él. Se aprende como «Nombre verdadero de (ser)» con 5 puntos de experiencia de Conocimiento Infernal.';

/* ---------------------------------------------------------------- bestias corruptas */
/* Virtudes y Defectos de la lista: d V/D, v 1 (Menor) o 3 (Mayor), op: qué hay que decir */
export const VF_BESTIA_I = [
  { k: 'Inmunidad Mayor', d: 'V', v: 3, op: 'a qué (hierro, fuego…)', t: 'Es inmune a un tipo de daño común (hierro, fuego…).' },
  { k: 'Poder Infernal Mayor', d: 'V', v: 3, rep: true, t: 'Suma 5 a su Poder Infernal y le da un poder infernal que activa gastando Puntos de Poder, diseñado como los de los maleficios (cap. X), de nivel hasta su Poder Infernal + 10. Suele costar su magnitud en Puntos de Poder y tener una Iniciativa de Rapidez + magnitud. Es para poderes que necesitan Penetración (si no, es un Poder Infernal Menor). Se puede coger más de una vez, cada una para un poder.' },
  { k: 'Ferocidad', d: 'V', v: 1, op: 'en qué situación (cazando niños, atacando a un sacerdote…)', t: 'Como los compañeros y los magi, tiene Confianza 1, pero solo la usa cuando se desata su naturaleza corrupta (cazando niños, atacando a un sacerdote…): se describe esa situación, y en ella tiene 3 Puntos de Confianza.' },
  { k: 'Inmunidad Menor', d: 'V', v: 1, op: 'a qué', t: 'Es inmune a un daño no letal o poco común.' },
  { k: 'Poder Infernal Menor', d: 'V', v: 1, rep: true, t: 'Suma 2 a su Poder Infernal y le da un poder infernal constante o que activa gastando Puntos de Poder, diseñado como los de los maleficios (cap. X; ajustando el nivel si es constante o pide concentración), de nivel hasta su Poder Infernal. Suele costar de 0 a 2 Puntos de Poder y tener una Iniciativa igual a su magnitud. Solo para poderes que no necesitan Penetración (si tuvieran que superar la Resistencia Mágica de alguien, aunque no la tenga, es Mayor). Se puede coger más de una vez.' },
  { k: 'Apariencia Horrorosa', d: 'D', v: 3, t: 'Tiene una deformidad horrible que le estorba mucho en la vida (unas alas enormes e inútiles, la piel transparente, cuerpo de serpiente detrás, sin esqueleto, una cabeza en cada punta…). Puede darle alguna ventaja pequeña (sin esqueleto, se cuela por las rendijas), pero ya nunca pasa por un animal de su especie.' },
  { k: 'Debilidad demoníaca', d: 'D', v: 1, op: 'cuál (Vulnerabilidad a la plata, Agua corriente…)', t: 'Tiene una debilidad como las de los demonios (de su lista), salvo Orden o Compulsión.' },
  { k: 'Maleficio menor', d: 'D', v: 1, op: 'cuál (le quema la luz del sol…)', t: 'Tiene una maldición comparable a un Defecto Menor.' }
];
export const BESTIA_TXT = 'Bestia Corrupta (Defecto Sobrenatural Menor, solo animales): la corrupción infernal le da Poder Infernal 5 y saca lo peor de su carácter, un Rasgo pecaminoso a +6 (Violento, Glotón, Lujurioso…). Su aspecto se vuelve repugnante y su Presencia baja a −6, pero cuando intenta asustar o intimidar cuenta como +6; con dificultad, aún puede pasar por un animal de su especie. Además tiene el Defecto Impuro, que cambia cómo reaccionan ante ella las personas y los animales. No reacciona mal ante El Don.';

/* ---------------------------------------------------------------- recuperación de la Reserva */
/* toda la Reserva en un día; en un aura Infernal, en 24 − 2 × aura horas; en un aura Divina no recupera nada */
export function recuperacionI(poder, aura) {
  const tipo = aura && aura.tipo, nivel = Math.max(0, Math.trunc(n(aura && aura.nivel)));
  if (tipo === 'divina' && nivel > 0) return { horas: 0, porque: 'aura Divina', txt: 'En un aura Divina no recupera ningún Punto de Poder.' };
  if (tipo === 'infernal' && nivel > 0) {
    const horas = Math.max(1, 24 - 2 * nivel);
    return { horas: horas, txt: 'En el aura Infernal ' + nivel + ' de ahora recupera toda la Reserva en ' + horas + ' horas (24 − 2 × aura)' + (n(poder) > 0 ? ', unos ' + (Math.round(10 * n(poder) / horas) / 10) + ' puntos por hora' : '') + '. Fuera de ella, en un día; en un aura Divina, nada.' };
  }
  return { horas: 24, txt: 'Recupera toda la Reserva en un día, a ritmo constante (Poder / 24 por hora); en un aura Infernal, en 24 − 2 × aura horas; en un aura Divina no recupera nada.' };
}

/* ---------------------------------------------------------------- la creación */
/* Rasgos virtuosos que un demonio no puede tener a favor (fe, esperanza, caridad, prudencia, templanza, fortaleza, justicia y parecidos) */
const VIRTUOSO = /^(fiel|fe |piados|devot|creyente|esperanzad|caritativ|generos|compasiv|misericordi|bondados|amable|prudente|sensat|templad|moderad|casto|sobri|valiente|valeros|justo|justicier|honest|honrad|leal|sincer|veraz|digno de confianza|humilde|paciente|clemente|caballeros)/i;
export const LISTAS_I = ['rasgos', 'reps', 'vd', 'imitar', 'poderes', 'hab', 'armas', 'bvf', 'bpod'];
export function nuevaI() {
  return { reino: 'infernal', v: 1, nombre: '', concepto: '', clase: 'demonio', orden: 'tentadores', rango: '', poderBase: 10, forma: 'Corpus', car: {}, extraFis: 0, extraMen: 0, tam: 0,
    rasgos: [{ n: '', v: 3 }], obsesion: '', conf: 1, reps: [], vd: [], debil: { k: '', o: '' }, posesion: false, coagForma: 'Corpus', imitar: [], elemento: '', poderes: [],
    hab: [], armas: [], aguanteExtra: 0, visArte: '', visDonde: '', nombreVerdadero: '', apariencia: '',
    especie: '', pecadoB: '', bvf: [], bpod: [], delAnimal: '', ferozB: '', fatigaB: '' };
}
/* los Rasgos de Personalidad escritos en la ficha («Valiente +3, Cobarde +3») en filas { n, v } */
export function rasgosDe(t) {
  return String(t || '').split(',').map(s => s.trim()).filter(Boolean).map(s => {
    const m = s.match(/^(.*?)\s*([+\-−])\s*(\d+)$/);
    return m ? { n: m[1].trim(), v: (m[2] === '+' ? 1 : -1) * Number(m[3]) } : { n: s, v: 0 };
  }).filter(r => r.n);
}
const tipoVD = t => (/^v/.test(t) ? 'V' : /^g/.test(t) ? 'G' : 'D');

/* cr: lo elegido (ver nuevaI); CH: las ocho Características; fx: lo que sus Virtudes y las de su orden hacen a las Habilidades, si se sabe
   (efectosHab de criaturaelige.js). Devuelve todo lo que sale de ello y los avisos. */
export function calculaI(cr, CH, fx) {
  const av = [];
  const clase = CLASES_I.some(x => x[0] === cr.clase) ? cr.clase : 'demonio';
  const car0 = {};
  CH.forEach(k => { car0[k] = Math.trunc(n((cr.car || {})[k])); });
  // Habilidades: por sus px (las creaciones de antes, por su nivel), sin máximo (el libro no da experiencia a los demonios)
  const H = habilidadesPx(cr.hab, fx), habilidades = H.habilidades;
  const pen = habilidades.find(x => /^penetraci/i.test(x.n)), penetracion = pen ? pen.v : 0;
  const vd = (cr.vd || []).filter(x => limpio(x.n)).map(x => ({ n: limpio(x.n), t: x.t || 'vm' }));
  const rasgos = (cr.rasgos || []).filter(r => limpio(r.n)).map(r => ({ n: limpio(r.n), v: Math.trunc(n(r.v)) }));
  if (clase === 'bestia') return Object.assign(calculaBestia(cr, CH, av, car0, habilidades, penetracion, rasgos), { xpGasto: H.xpGasto });
  const fantasma = clase === 'fantasma';
  const orden = ordenDe(cr.orden), rango = RANGOS_I.find(r => r[0] === (cr.rango || '')) || RANGOS_I[0];
  // Poder Infernal: el de su orden (hasta el máximo de la orden) más el de su rango
  const base = Math.trunc(n(cr.poderBase));
  if (base < 1) av.push('Todo demonio tiene al menos 1 punto de Poder Infernal.');
  if (base > orden.max) av.push(orden.n + ': el Poder Infernal de la orden no pasa de ' + orden.max + ' (tiene ' + base + '); el rango lo sube aparte.');
  if (rango[0] && frecuencia(orden, rango[0]) === 'imposible') av.push(orden.n + ': no hay ' + rango[1].toLowerCase() + 's en esta orden.');
  const poder = Math.max(0, base) + rango[2];
  // Reputaciones infernales y Jerarquía (la más alta, contando la equivalente a su rango)
  const reps = (cr.reps || []).filter(r => limpio(r.n)).map(r => ({ n: limpio(r.n), v: Math.max(0, Math.trunc(n(r.v))) }));
  const jerarquia = Math.max(rango[3], 0, ...reps.map(r => r.v));
  // Características: las físicas con tantos puntos como el Poder (mínimo Poder / 5 − 10); las mentales con hasta 7
  const car = Object.assign({}, car0), fis = {}, men = {};
  FISICAS.forEach(k => { if (fantasma) car[k] = 0; fis[k] = car[k]; });
  MENTALES.forEach(k => { men[k] = car[k]; });
  // Característica Notable o Mediocre no cuesta puntos; Mejores Características (o su Defecto) suma o resta 3 a las mentales, las de 7 puntos
  const adj = (fx && fx.car) || {};
  const minimo = minFisica(poder), ptsFis = puntosCarFx(fis, adj), presFis = poder + Math.trunc(n(cr.extraFis));
  const ptsMen = puntosCarFx(men, adj), presMen = PUNTOS_MENTALES + Math.trunc(n(cr.extraMen)) + ((fx && fx.carPts) || 0);
  if (!fantasma) {
    if (ptsFis > presFis) av.push('Las Características físicas gastan ' + ptsFis + ' puntos y tiene ' + presFis + ' (su Poder Infernal' + (presFis !== poder ? ' y los de más' : '') + ').');
    else if (ptsFis < presFis) av.push((presFis - ptsFis === 1 ? 'Le queda 1 punto' : 'Le quedan ' + (presFis - ptsFis) + ' puntos') + ' de Características físicas por gastar (tiene tantos como su Poder Infernal' + (presFis !== poder ? ' y los de más' : '') + ').');
    FISICAS.forEach(k => { if (fis[k] < minimo) av.push(k + ' ' + sg(fis[k]) + ': ninguna Característica física baja de (Poder / 5) − 10 = ' + sg(minimo) + '.'); });
  }
  if (ptsMen > presMen) av.push('Las Características mentales gastan ' + ptsMen + ' puntos y tiene hasta ' + presMen + '.');
  MENTALES.forEach(k => { if (Math.abs(men[k]) > 3) av.push(k + ' ' + sg(men[k]) + ': las mentales van de −3 a +3, como en el libro básico (salvo por una Virtud o un Defecto).'); });
  const tam = fantasma ? 0 : Math.trunc(n(cr.tam));
  // Rasgos de Personalidad: los de su orden más los suyos, sin nada virtuoso
  const todos = orden.rasgos.map(r => ({ n: r[0], v: r[1], orden: true })).concat(rasgos);
  rasgos.forEach(r => { if (r.v > 0 && VIRTUOSO.test(r.n + ' ')) av.push(r.n + ' ' + sg(r.v) + ': ningún demonio tiene Rasgos virtuosos (fe, esperanza, caridad, prudencia, templanza, fortaleza, justicia); como mucho los simula gastando un Punto de Confianza.'); });
  const obsesion = limpio(cr.obsesion);
  if (!obsesion) av.push('Falta su Rasgo de Obsesión: el pecado que impone con el poder Obsesión (Avaricia, Ira, Soberbia…).');
  const conf = Math.max(0, Math.trunc(n(cr.conf))), confianza = conf ? conf + ' (' + 3 * conf + ')' : '';
  // Virtudes y Defectos: los de su orden y los que tenga (sin equilibrar: los demonios no son personajes de jugador)
  const lista = orden.vd.map(x => ({ n: x[0], d: tipoVD(x[1]), v: /M$/.test(x[1]) ? 3 : 1, orden: true })).concat(vd.map(x => ({ n: x.n, d: tipoVD(x.t), v: /M$/.test(x.t) ? 3 : x.t === 'g' ? 0 : 1 })));
  // debilidad
  const deb = debilidadDe((cr.debil || {}).k);
  if (!deb) av.push('Falta su debilidad: todo demonio tiene una, además de las de todos (elígela en Poderes y debilidad).');
  else if (deb[2] && !limpio(cr.debil.o)) av.push(deb[1] + ': falta decir ' + deb[2].replace(/ \(.*/, '') + '.');
  // poderes: los de todos los demonios, los de su orden y los demás
  const poderes = [];
  const pon = (key, extra) => { const d = PODERES_I[key]; poderes.push(Object.assign({ key: key, n: d.n, coste: costePoder(d, poder), costeTxt: d.costeTxt || '', ini: d.ini, forma: d.forma, desc: d.t, fijo: true }, extra || {})); };
  if (!fantasma && orden.k !== 'vasos') pon('coagulacion', { forma: cr.coagForma || 'Corpus' });
  pon('obsesion', { desc: (obsesion ? 'Rasgo de Obsesión: ' + obsesion + '. ' : '') + PODERES_I.obsesion.t });
  pon('visiones');
  if (cr.posesion) pon('posesion');
  orden.pod.forEach(k => {
    const d = PODERES_I[k];
    if (fantasma && d.fis) return;
    if (k === 'imitar') {
      const l = IMITAR_I.filter(x => (cr.imitar || []).includes(x[0]));
      if (!l.length) av.push('Embaucadores: elige al menos uno de los poderes de Imitar la obra de los magos (uno por Técnica).');
      l.forEach(x => pon('imitar', { n: x[1], forma: x[0] + ' y la Forma del hechizo' }));
    } else if (k === 'elementos') {
      if (!ELEMENTOS_I.includes(cr.elemento)) av.push('Potestades Aéreas: elige la Forma de su Dominio de los elementos (Aquam, Auram, Ignem o Terram).');
      pon('elementos', { forma: ELEMENTOS_I.includes(cr.elemento) ? cr.elemento : '' });
    } else pon(k);
  });
  (cr.poderes || []).forEach(p => {
    if (!limpio(p.n)) return;
    const coste = Math.max(0, Math.trunc(n(p.coste)));
    if (coste > poder) av.push(limpio(p.n) + ': cuesta ' + coste + ' y su Reserva no pasa de su Poder Infernal (' + poder + ').');
    poderes.push(Object.assign({}, p, { n: limpio(p.n), coste: coste, ini: Math.trunc(n(p.ini)), forma: p.forma || '', desc: limpio(p.desc), nivel: Math.trunc(n(p.nivel)), fijo: false }));
  });
  poderes.forEach(p => { p.pen = poder - 5 * p.coste + penetracion; });
  // combate, vis
  const aguante = fantasma ? 0 : n(car.Vitalidad) + Math.trunc(n(cr.aguanteExtra));
  return { clase: clase, fantasma: fantasma, orden: orden, rango: rango, base: base, poder: poder, reps: reps, jerarquia: jerarquia, car: car, tam: tam, minimo: minimo,
    ptsFis: ptsFis, presFis: presFis, ptsMen: ptsMen, presMen: presMen, rasgos: todos, obsesion: obsesion, confianza: confianza, lista: lista, debil: deb,
    poderes: poderes, habilidades: habilidades, xpGasto: H.xpGasto, penetracion: penetracion, aguante: aguante, fatiga: fantasma ? 'n/a' : fatigaM(0), vis: fantasma ? 0 : visM(poder),
    rec: recuperacionI(poder, null), avisos: av };
}

/* una bestia corrupta: las Características y Habilidades del animal; Bestia Corrupta y lo que la equilibra; sus poderes infernales */
function calculaBestia(cr, CH, av, car0, habilidades, penetracion, rasgos) {
  const dic = {};
  VF_BESTIA_I.forEach(d => { dic[d.k] = d; });
  const bvf = (cr.bvf || []).filter(x => x && dic[x.k]), c = k => cuenta(bvf, k);
  const mayores = c('Poder Infernal Mayor'), menores = c('Poder Infernal Menor');
  const poder = 5 + 5 * mayores + 2 * menores;
  // Virtudes y Defectos de la corrupción: tienen que valer lo mismo (Bestia Corrupta es un Defecto Menor)
  const lista = [{ n: 'Bestia Corrupta', d: 'D', v: 1, fijo: true }, { n: 'Impuro (de Bestia Corrupta)', d: 'G', v: 0, fijo: true }]
    .concat(bvf.map(x => ({ n: x.k + (limpio(x.o) ? ' (' + limpio(x.o) + ')' : ''), d: dic[x.k].d, v: dic[x.k].v, k: x.k })));
  const pv = lista.filter(x => x.d === 'V').reduce((s, x) => s + x.v, 0), pd = lista.filter(x => x.d === 'D').reduce((s, x) => s + x.v, 0);
  if (pv !== pd) av.push('Las Virtudes de la corrupción valen ' + pv + ' puntos y los Defectos ' + pd + ' (con Bestia Corrupta): tienen que valer lo mismo.');
  bvf.forEach((x, i) => {
    const d = dic[x.k];
    if (!d.rep && bvf.findIndex(y => y.k === x.k) !== i) av.push(x.k + ' no se coge más de una vez.');
    if (d.op && !limpio(x.o)) av.push(x.k + ': falta decir ' + d.op.replace(/ \(.*/, '') + '.');
    if (x.k === 'Debilidad demoníaca' && /^(orden|compulsi)/i.test(limpio(x.o))) av.push('Debilidad demoníaca: una bestia corrupta no puede tener Orden ni Compulsión.');
  });
  // Características: las del animal, con Presencia −6
  const car = Object.assign({}, car0, { Presencia: -6 });
  const tam = Math.trunc(n(cr.tam)), rap = n(car.Rapidez);
  // Rasgos: el pecaminoso a +6 y los del animal
  const pecado = limpio(cr.pecadoB);
  if (!pecado) av.push('Falta su Rasgo pecaminoso a +6 (Violento, Glotón, Lujurioso…).');
  const todos = (pecado ? [{ n: pecado, v: 6, orden: true }] : []).concat(rasgos);
  // poderes infernales: uno por cada Virtud de poder
  const poderes = [], tiene = { mayor: 0, menor: 0 };
  (cr.bpod || []).forEach(p => {
    const tipo = p.tipo === 'menor' ? 'menor' : 'mayor', nivel = Math.max(0, Math.trunc(n(p.nivel))), mag = magnitud(nivel), nom = limpio(p.n) || 'Un poder';
    tiene[tipo]++;
    const coste = tipo === 'mayor' ? mag : Math.max(0, Math.min(2, Math.trunc(n(p.coste)))), ini = tipo === 'mayor' ? rap + mag : mag;
    if (tipo === 'mayor' && nivel > poder + 10) av.push(nom + ': un Poder Infernal Mayor no pasa de nivel Poder + 10 (' + (poder + 10) + ').');
    if (tipo === 'menor' && nivel > poder) av.push(nom + ': un Poder Infernal Menor no pasa de nivel Poder (' + poder + ').');
    if (tipo === 'menor' && n(p.coste) > 2) av.push(nom + ': un Poder Infernal Menor cuesta de 0 a 2 puntos.');
    if (coste > poder) av.push(nom + ': cuesta ' + coste + ' y su Reserva no pasa de su Poder Infernal (' + poder + ').');
    poderes.push(Object.assign({}, p, { n: limpio(p.n), tipo: tipo, nivel: nivel, mag: mag, coste: coste, ini: ini, forma: p.forma || '', desc: limpio(p.desc), pen: tipo === 'mayor' ? poder - 5 * coste + penetracion : null, cons: !!p.cons }));
  });
  if (tiene.mayor !== mayores) av.push('Tiene ' + mayores + ' Poder' + (mayores === 1 ? '' : 'es') + ' Infernal' + (mayores === 1 ? '' : 'es') + ' Mayor' + (mayores === 1 ? '' : 'es') + ' y ' + tiene.mayor + ' poder' + (tiene.mayor === 1 ? '' : 'es') + ' de ese tipo: uno por Virtud.');
  if (tiene.menor !== menores) av.push('Tiene ' + menores + ' Poder' + (menores === 1 ? '' : 'es') + ' Infernal' + (menores === 1 ? '' : 'es') + ' Menor' + (menores === 1 ? '' : 'es') + ' y ' + tiene.menor + ' poder' + (tiene.menor === 1 ? '' : 'es') + ' de ese tipo: uno por Virtud.');
  // Ferocidad (la del animal y la de la corrupción): Confianza 1 (3), solo en esas situaciones
  const feroces = [limpio(cr.ferozB)].concat(bvf.filter(x => x.k === 'Ferocidad').map(x => limpio(x.o))).filter(Boolean);
  const feroz = c('Ferocidad') > 0 || !!limpio(cr.ferozB);
  const aguante = n(car.Vitalidad) + Math.trunc(n(cr.aguanteExtra));
  return { clase: 'bestia', fantasma: false, poder: poder, mayores: mayores, menores: menores, lista: lista, pv: pv, pd: pd, car: car, tam: tam, rasgos: todos, pecado: pecado,
    confianza: feroz ? '1 (3)' : '', ferocidad: feroces.join('; '), poderes: poderes, habilidades: habilidades,
    penetracion: penetracion, aguante: aguante, fatiga: limpio(cr.fatigaB) || fatigaM(0), vis: visM(poder), rec: recuperacionI(poder, null), avisos: av };
}
