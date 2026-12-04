/* Reglas del capítulo XIII «Bestiario» del libro básico, como funciones puras (no importa nada): armas naturales, Cualidades de los
   animales, cambio de Tamaño, ataques de una bestia, Ferocidad y la guía para crear criaturas. */

/* ---- armas naturales: [Ini, Ataq, Def, Daño]; null = no se usa (n/a). Todas usan la Habilidad Pelea (sin Fuerza, peso ni coste). */
export const ARMAS = {
  'Presa': [0, 0, 0, null], 'Esquivar': [0, null, 0, null], 'Mordisco': [0, 3, 1, 1], 'Mordisco potente': [0, 4, 1, 3], 'Colmillos': [0, 4, 2, 5],
  'Garras': [-1, 2, 3, 2], 'Garras grandes': [0, 5, 3, 4], 'Astas': [1, 3, -1, 2], 'Astas/Cuernos grandes': [2, 3, 2, 3], 'Cascos': [2, 2, 2, 1]
};
export const ARMAS_NOMBRES = Object.keys(ARMAS);
const n = v => (isFinite(Number(v)) && v !== '' && v != null ? Number(v) : 0);

/* Los valores de combate de un arma natural: Ini = Rapidez + Ini del arma; Ataq = Destreza + Pelea (+1 con especialidad) + Ataq del arma;
   Def = Rapidez + Pelea (+1 con especialidad) + Def; Daño = Fuerza + Daño del arma. Devuelve { ini, ata, def, dan } (null si no cuenta). */
export function ataqueNatural(car, pelea, especialidad, arma) {
  const a = ARMAS[arma];
  if (!a) return null;
  const esp = especialidad ? 1 : 0, p = n(pelea) + esp, r = n(car.rap), d = n(car.des), f = n(car.fue);
  return { n: arma, ini: r + a[0], ata: a[1] == null ? null : d + p + a[1], def: r + p + a[2], dan: a[3] == null ? null : f + a[3] };
}

/* ---- Tamaño: +1 de Tamaño = +2 Fuerza y −1 Rapidez; −1 = −2 Fuerza y +1 Rapidez. Ataque no cambia (Destreza), Iniciativa y Defensa siguen a la Rapidez, el Daño a la Fuerza. */
export function cambiaTamano(base, delta) {
  const k = Math.round(n(delta)), car = Object.assign({}, base.car || {});
  car.Fuerza = n(car.Fuerza) + 2 * k;
  car.Rapidez = n(car.Rapidez) - k;
  const ataques = (base.ataques || []).map(a => Object.assign({}, a, { ini: a.ini == null ? a.ini : n(a.ini) - k, def: a.def == null ? a.def : n(a.def) - k, dan: a.dan == null || a.dan === 'n/a' ? a.dan : n(a.dan) + 2 * k }));
  return { car: car, tam: n(base.tam) + k, ataques: ataques };
}

/* ---- Cualidades de los animales ----
   efecto: car (Característica → 'cero' = si es negativa pasa a 0, si no suma 1; o un número), pro (Protección), hab ([nombre, nivel, especialidad]),
   fatiga (niveles extra), rep (se puede escoger más de una vez), arma (arma natural que da o cambia), esp (la especialidad de Pelea pasa a un arma natural) */
export const CUALIDADES = [
  { n: 'Acuático', t: 'Esta Cualidad otorga la Habilidad Nadar a 5 (en su hábitat). El animal puede respirar bajo el agua.', hab: [['Nadar', 5, 'en su hábitat']] },
  { n: 'Agresivo', t: 'Suma 1 a la Astucia del animal; otorga Pelea 5 (un arma natural).', car: { Inteligencia: 1 }, hab: [['Pelea', 5, 'un arma natural']] },
  { n: 'Anfibio', t: 'Esta Cualidad otorga la Habilidad Nadar a 4 (en su hábitat). La bestia puede aguantar la respiración el doble de tiempo de lo normal.', hab: [['Nadar', 4, 'en su hábitat']] },
  { n: 'Animal Gregario', t: 'La criatura se comporta de forma valerosa cuando está con los de su misma especie. Cuando se ven obligados a luchar en grupo, los animales gregarios ganan de forma temporal la Virtud Ferocidad (ver más abajo), que pueden utilizar para realizar una estampida o escapar como si fueran un grupo de aquello que les está amenazando. Estos animales no tienen la Virtud Ferocidad cuando luchan a solas, a menos que la escojan como Virtud. Por ejemplo, un ciervo puede tener la Virtud, mientras que un gamo en su rebaño tiene esta Cualidad.', nota: true },
  { n: 'Animal de la Manada', t: 'Estas criaturas pueden luchar como un grupo entrenado cuando se haya presente un Líder de la Manada. Si no es así, pueden seguir luchando como un grupo no entrenado.', nota: true },
  { n: 'Apariencia Repugnante', t: 'La criatura es tan repulsiva que su Presencia baja a -6. Sin embargo, si el animal intenta asustar o intimidar a un adversario, trata esta puntuación como si fuera de +3.', car: { Presencia: -6 }, fija: true },
  { n: 'Armas Naturales Adicionales', t: 'El animal gana un arma natural adicional, como cuernos/astas, dientes/ colmillos, garras o pezuñas. Solo se puede utilizar un arma natural por asalto. Esta Cualidad se puede escoger más de una vez.', rep: true, nota: true },
  { n: 'Aspecto Imponente', t: 'La criatura tiene un porte hermoso, majestuoso o impresionante que fascina incluso a los hombres. Si su Presencia es negativa, ahora es de 0; en cualquier otro caso, súmale 1. Esta Cualidad puede escogerse más de una vez para criaturas realmente impresionantes o de gran belleza.', car: { Presencia: 'cero' }, rep: true },
  { n: 'Astas/Cuernos Grandes', t: 'Los cuernos o astas de la criatura son más grandes de lo normal para una bestia de su Tamaño. Utiliza las estadísticas para Astas Grandes que aparecen más abajo.', arma: 'Astas/Cuernos grandes' },
  { n: 'Astuto', t: 'Si la Astucia del animal es negativa, pasa a ser 0, si no, súmale 1. Esta Cualidad puede elegirse más de una vez para animales excepcionalmente sagaces.', car: { Inteligencia: 'cero' }, rep: true },
  { n: 'Buen Oído', t: 'Suma 1 a la Percepción de la bestia y +3 a las tiradas en las que intervenga el oído.', car: { Percepción: 1 }, nota: 'Suma 1 a la Percepción de la bestia y +3 a las tiradas en las que intervenga el oído.' },
  { n: 'Buen Saltador', t: 'Suma +3 a todas las tiradas que impliquen saltar.', nota: 'Suma +3 a todas las tiradas que impliquen saltar.' },
  { n: 'Camuflaje', t: 'Suma +3 a todas las tiradas que haga la bestia para esconderse, siempre que la criatura no se esté moviendo.', nota: 'Suma +3 a todas las tiradas que haga la bestia para esconderse, siempre que la criatura no se esté moviendo.' },
  { n: 'Capacidad Vocal', t: 'La criatura puede emitir sonidos impresionantes, como un poderoso rugido o aullido, un hermoso trino o cosas por el estilo. Si la Comunicación de la bestia es negativa, ahora es de 0; en cualquier otro caso se ve incrementada en 1 punto. Además, gana la Habilidad Música a 3. Esta Cualidad se puede escoger dos veces para representar unas capacidades vocales excepcionales, incrementando la puntuación de Música a 5.', car: { Comunicación: 'cero' }, hab: [['Música', 3, '']], rep: true },
  { n: 'Caparazón', t: 'La criatura está recubierta por un caparazón que la protege. Esta Cualidad otorga una Protección de +4, pero la criatura tiene un -3 en todas las tiradas en las que se necesiten movimientos rápidos o ágiles.', pro: 4, nota: 'La criatura está recubierta por un caparazón que la protege. Esta Cualidad otorga una Protección de +4, pero la criatura tiene un -3 en todas las tiradas en las que se necesiten movimientos rápidos o ágiles.' },
  { n: 'Corredor Veloz', t: 'Suma +3 a todas las tiradas que impliquen correr.', nota: 'Suma +3 a todas las tiradas que impliquen correr.' },
  { n: 'Depredador Acechante', t: 'La bestia acecha a su presa para cogerla por sorpresa. Otorga Sigilo 4 (acechar) y Cazar 4 (una presa determinada). La especialización de Pelea del animal cambia por una de sus armas naturales. Si consigue sorprender a su presa, la bestia gana automáticamente la Iniciativa durante el primer asalto de combate y obtiene un bono de +3 a su Total de Ataque durante el primer asalto.', hab: [['Sigilo', 4, 'acechar'], ['Cazar', 4, 'una presa']], esp: true },
  { n: 'Depredador Persecutor', t: 'La bestia persigue activamente a su presa siguiendo su rastro. Esta Cualidad otorga Cazar 4 (un tipo de presa), y nivel adicional de Fatiga. La especialización de Pelea de la bestia cambia a una de sus armas naturales.', hab: [['Cazar', 4, 'un tipo de presa']], fatiga: 1, esp: true },
  { n: 'Domesticado', t: 'La bestia pierde cualquier Habilidad de Supervivencia que tenga, y si tiene Comunicación negativa súmale 1 punto a esta Característica.', car: { Comunicación: 'neg1' }, quitaSuperv: true },
  { n: 'Escalador Experto', t: 'Suma +3 a todas las tiradas que impliquen escalar.', nota: 'Suma +3 a todas las tiradas que impliquen escalar.' },
  { n: 'Escurridizo', t: 'Esta criatura tiene un +6 a las tiradas de Defensa contra ataques de presa. Esta Cualidad puede escogerse más de una vez; suma +3 al bono por cada vez que se escoja después de la primera.', rep: true, nota: 'Esta criatura tiene un +6 a las tiradas de Defensa contra ataques de presa. Esta Cualidad puede escogerse más de una vez; suma +3 al bono por cada vez que se escoja después de la primera.' },
  { n: 'Espinoso', t: 'La criatura está cubierta de espinas, las cuales otorgan un bono de +1 a su Protección. Si cualquier oponente muerde, araña, o golpea con sus manos a este animal, inflige el daño normal, pero recibe +5 de daño por los pinchos. Algunas criaturas tienen espinas venenosas (ver la Cualidad Venenoso, más abajo), en cuyo caso la Ventaja de Ataque del agresor se utiliza contra él mismo para determinar el éxito del contrataque del Veneno.', pro: 1, nota: 'La criatura está cubierta de espinas, las cuales otorgan un bono de +1 a su Protección. Si cualquier oponente muerde, araña, o golpea con sus manos a este animal, inflige el daño normal, pero recibe +5 de daño por los pinchos. Algunas criaturas tienen espinas venenosas (ver la Cualidad Venenoso, más abajo), en cuyo caso la Ventaja de Ataque del agresor se utiliza contra él mismo para determinar el éxito del contrataque del Veneno.' },
  { n: 'Garras Grandes', t: 'Las garras de la bestia son más grandes de lo normal para una criatura de su Tamaño. Utiliza las estadísticas para Garras Grandes que aparecen más abajo.', arma: 'Garras grandes' },
  { n: 'Imitación', t: 'La criatura es capaz de imitar sonidos, tales como la voz humana. Si tiene una Comunicación negativa, ahora es de cero; en cualquier otro caso, súmale 1. La bestia no entiende el significado de los sonidos que imita, a menos que tenga Inteligencia en lugar de Astucia, en cuyo caso la criatura obtiene la Habilidad (Lenguaje) a 3. Ten en cuenta que un magus transformado en una criatura con esta Cualidad no puede pronunciar con precisión los complejos sonidos que son necesarios para el lanzamiento de hechizos.', car: { Comunicación: 'cero' } },
  { n: 'Infatigable', t: 'La criatura gana dos niveles adicionales de Fatiga.', fatiga: 2, rep: true },
  { n: 'Líder de la Manada/Rebaño', t: 'Suma 1 a la Comunicación del animal y ponla la Habilidad Liderazgo a 5 (con su propia especie).', car: { Comunicación: 1 }, hab: [['Liderazgo', 5, 'con su especie']] },
  { n: 'Luchador Defensivo', t: 'La criatura solo lucha para defenderse. Otorga Pelea 4 (esquivar) y un nivel de Fatiga adicional.', hab: [['Pelea', 4, 'esquivar']], fatiga: 1 },
  { n: 'Mordisco Potente', t: 'Los dientes de la criatura son más grandes de lo normal para una bestia de su Tamaño. Utiliza las estadísticas para Mordisco Potente que aparecen más abajo.', arma: 'Mordisco potente' },
  { n: 'Pelaje Espeso/Escamas Gruesas', t: 'Suma 1 a la Protección; esta Cualidad es acumulativa con la Virtud Duro y la Cualidad Piel Dura.', pro: 1 },
  { n: 'Piel Dura', t: 'Suma 2 a la Protección; esta Cualidad es acumulativa con la Virtud Duro y la Cualidad Pelaje Espeso.', pro: 2 },
  { n: 'Presa', t: 'La criatura puede apresar en lugar de hacer un ataque normal. Este ataque solo se puede emplear contra un oponente que sea igual o menor que el Tamaño de la criatura +1. Échale un vistazo al combate no letal del capítulo de Obstáculos (página 253) para ver las reglas de las presas. Si la criatura tiene otra arma natural (como un mordisco), puede sumar su Fuerza de la Presa a su Total de Ataque en los asaltos subsiguientes hasta que la presa se libere. Contra los oponentes que no tenga apresados, la criatura tiene que defenderse utilizando la puntuación de Defensa que tiene en Presa (ver la Tabla de Armas Naturales).', arma: 'Presa' },
  { n: 'Recio', t: 'La criatura está habituada a vivir en condiciones extremas; tiene Supervivencia 5 (en su hábitat) y un nivel adicional de Fatiga.', hab: [['Supervivencia', 5, 'en su hábitat']], fatiga: 1 },
  { n: 'Sentido del Olfato Agudizado', t: 'Suma 1 a la Percepción y +3 a todas las tiradas que utilicen el sentido del olfato, y +2 a todas las tiradas de Cazar.', car: { Percepción: 1 }, nota: 'Suma 1 a la Percepción y +3 a todas las tiradas que utilicen el sentido del olfato, y +2 a todas las tiradas de Cazar.' },
  { n: 'Tímido', t: 'Resta 1 de la Presencia de la bestia y ponle la Habilidad Sigilo 4 (esconderse) y Atención 4 (depredadores). Las criaturas tímidas no suelen tener armas naturales.', car: { Presencia: -1 }, hab: [['Sigilo', 4, 'esconderse'], ['Atención', 4, 'depredadores']] },
  { n: 'Venenoso', t: 'Uno de los ataques de la criatura (por lo general su mordisco) inocula veneno en las heridas que causa. Compara la Ventaja de Ataque de la criatura con la Protección de la víctima (no con su Aguante). Si la Ventaja de Ataque es mayor, la víctima sufre los efectos del veneno, independientemente de si la mordedura hace daño o no. El Factor de Dificultad para evitar el daño del veneno varía de 3 a 15 (ver la página 265).', nota: 'Uno de los ataques de la criatura (por lo general su mordisco) inocula veneno en las heridas que causa. Compara la Ventaja de Ataque de la criatura con la Protección de la víctima (no con su Aguante). Si la Ventaja de Ataque es mayor, la víctima sufre los efectos del veneno, independientemente de si la mordedura hace daño o no. El Factor de Dificultad para evitar el daño del veneno varía de 3 a 15 (ver la página 265).' },
  { n: 'Visión Precisa', t: 'Suma 1 a la Percepción y +3 a todas las tiradas relacionadas con la vista.', car: { Percepción: 1 }, nota: 'Suma 1 a la Percepción y +3 a todas las tiradas relacionadas con la vista.' },
  { n: 'Volador Consumado', t: 'O bien esta ave tiene una gran potencia de vuelo o es muy acrobática. Esta Cualidad otorga la Habilidad Atletismo a 5 (volar); obviamente, la criatura debe ser capaz de volar.', hab: [['Atletismo', 5, 'volar']] },
  { n: 'Volador Veloz', t: 'Suma +3 a todas las tiradas que impliquen velocidad durante el vuelo; la criatura tiene que poder volar.', nota: 'Suma +3 a todas las tiradas que impliquen velocidad durante el vuelo; la criatura tiene que poder volar.' }
];
export const CUALIDAD = nombre => CUALIDADES.find(q => q.n === nombre) || null;

const CAR_ABR = { Inteligencia: 'Ast', Percepción: 'Per', Presencia: 'Pre', Comunicación: 'Com', Fuerza: 'Fue', Vitalidad: 'Vit', Destreza: 'Des', Rapidez: 'Rap' };
export const carAbr = k => CAR_ABR[k] || k;

/* aplica las Cualidades elegidas {nombre: veces} a unas Características base: devuelve { car, pro, habilidades, fatiga, notas, armas, esp } */
export function aplicaCualidades(carBase, elegidas) {
  const car = Object.assign({}, carBase), hab = {}, notas = [], armas = [];
  let pro = 0, fatiga = 0, esp = false, quitaSuperv = false;
  const ponHab = (nom, v, e) => { const k = nom; if (!hab[k] || hab[k].v < v) hab[k] = { n: nom, v: v, esp: e || '' }; };
  Object.keys(elegidas || {}).forEach(nombre => {
    const q = CUALIDAD(nombre), veces = Math.max(0, Math.floor(n(elegidas[nombre])));
    if (!q || !veces) return;
    const k = q.rep ? veces : 1;
    for (let i = 0; i < k; i++) {
      Object.keys(q.car || {}).forEach(c => {
        const v = q.car[c], x = n(car[c]);
        if (q.fija) car[c] = v;
        else if (v === 'cero') car[c] = x < 0 ? 0 : x + 1;
        else if (v === 'neg1') car[c] = x < 0 ? x + 1 : x;
        else car[c] = x + v;
      });
      if (q.pro) pro += q.pro;
      if (q.fatiga) fatiga += q.fatiga;
    }
    (q.hab || []).forEach(([nom, v, e]) => ponHab(nom, nombre === 'Capacidad Vocal' && k >= 2 && nom === 'Música' ? 5 : v, e));
    if (q.esp) esp = true;
    if (q.quitaSuperv) quitaSuperv = true;
    if (q.arma) armas.push(q.arma);
    if (typeof q.nota === 'string') notas.push(nombre + (k > 1 ? ' ×' + k : '') + ': ' + q.nota);
  });
  if (quitaSuperv) delete hab['Supervivencia'];
  return { car: car, pro: pro, habilidades: Object.keys(hab).map(x => hab[x]), fatiga: fatiga, notas: notas, armas: armas, esp: esp };
}

/* niveles de Fatiga de una bestia con k niveles adicionales (como en el libro): el primero alarga «0», el segundo «−1», el tercero «0»… */
export function fatigaTxt(k) {
  const x = Math.max(0, Math.floor(n(k))), niveles = ['0', '−1', '−3', '−5'], rep = [1, 1, 1, 1];
  for (let i = 0; i < x; i++) rep[i % 2]++;
  return 'OK, ' + niveles.map((v, i) => Array(rep[i]).fill(v).join('/')).join(', ') + ', Inconsciente';
}

/* ---- una bestia entera: Características base + Cualidades + Pelea + armas ---- */
export function construyeBestia(o) {
  const ap = aplicaCualidades(o.car || {}, o.cualidades || {});
  const car = ap.car, vit = n(car.Vitalidad);
  const armas = [];
  (o.armas || []).concat(ap.armas).forEach(a => { if (a && ARMAS[a] && !armas.includes(a)) armas.push(a); });
  // Garras grandes/Mordisco potente/Astas grandes sustituyen a la versión normal
  const quita = { 'Garras grandes': 'Garras', 'Mordisco potente': 'Mordisco', 'Astas/Cuernos grandes': 'Astas' };
  const finales = armas.filter(a => !Object.keys(quita).some(g => armas.includes(g) && quita[g] === a));
  const peleaHab = ap.habilidades.find(x => x.n === 'Pelea');
  const pelea = Math.max(n(o.pelea), peleaHab ? peleaHab.v : 0);
  const ataques = finales.map((a, i) => ataqueNatural({ rap: car.Rapidez, des: car.Destreza, fue: car.Fuerza }, pelea, ap.esp && i === 0, a)).filter(Boolean);
  const aguante = vit + ap.pro + n(o.duro);
  const hab = ap.habilidades.filter(x => x.n !== 'Pelea');
  if (pelea > 0) hab.push({ n: 'Pelea', v: pelea, esp: ap.esp && finales[0] ? finales[0].toLowerCase() : (peleaHab ? peleaHab.esp : '') });
  return { car: car, pro: ap.pro, aguante: aguante, habilidades: hab, ataques: ataques, fatiga: fatigaTxt(n(o.fatiga) + ap.fatiga), notas: ap.notas };
}

/* ---- Ferocidad y Confianza de un animal: «1 (3)» = Puntuación 1, tres Puntos ---- */
export function confianzaDe(txt) {
  const m = String(txt == null ? '' : txt).match(/^\s*(-?\d+)\s*(?:\((\d+)\))?/);
  if (!m) return { punt: 0, pts: 0 };
  const punt = Number(m[1]);
  return { punt: punt, pts: m[2] != null ? Number(m[2]) : punt };
}
export const FEROCIDAD = 'Ferocidad (menor, solo animales): Al igual que los magi o compañeros, estas bestias tienen Puntuación de Confianza. A diferencia de los personajes humanos, solo pueden utilizar Puntos de Confianza en situaciones en las que intervenga de forma natural su ferocidad, como por ejemplo, al defender su madriguera o al luchar contra un depredador. Describe la situación que permite que el animal pueda utilizar su Puntuación de Confianza. El animal gana tres puntos de Confianza que puede utilizar cuando se encuentra en dicha situación.';

/* ---- guía para crear criaturas (texto literal del libro) ---- */
export const PODER_GUIA = [
  'Poder: La Puntuación de Poder es muy importante. Una criatura con Puntuación de Poder 20 hará que los magi recién iniciados tengan muchos problemas para afectarla con magia. Una Puntuación de Poder de 40 es más que suficiente para causar problemas a un magus de mediana edad, y una Puntuación de Poder de 60 hará la vida imposible incluso a los magi más poderosos. Una Puntuación de Poder de 75 hace a la criatura casi inmune a la magia Hermética; es más, los totales de lanzamiento por encima de 75 son muy raros, incluso antes de restar el nivel del hechizo.',
  'Una Puntuación de Poder lo suficientemente alta como para detener hechizos mortales, o que infligen muchas heridas, es una buena manera de asegurarse de que un combate dure más de un asalto, especialmente si se combina con una buena puntuación de Aguante, u otras habilidades de combate notables. Una Puntuación de Poder relativamente alta es también una buena forma de incentivar a los personajes para recolectar Conexiones Arcanas, horóscopos e imágenes, y así poder potenciar su Penetración lo máximo posible.'
];
export function poderGuia(poder) { return 'Poder ' + n(poder) + '.'; }
/* Penetración de un poder: Poder − 5 × coste (+ bono). Con coste 0 sale el Poder entero. */
export const penetracion = (poder, coste, bono) => n(poder) - 5 * n(coste) + n(bono);
/* coste que corresponde a la Penetración que se busca (redondeado hacia arriba: nunca se pasa) */
export const costeParaPenetracion = (poder, pen) => Math.max(0, Math.ceil((n(poder) - n(pen)) / 5));
/* usos de un poder con coste c en una Reserva de Poder igual al Poder */
export const usosPorDia = (poder, coste) => (n(coste) <= 0 ? Infinity : Math.floor(n(poder) / n(coste)));
export const CONSEJOS = [
  'Cuando creas criaturas para utilizar en tu saga, tienes muchísima libertad. La primera cosa que debes tener en cuenta es que, si durante el juego te das cuenta de que has asignado de manera incorrecta los números en las estadísticas de la criatura, puedes cambiarlos. Así que no te preocupes de buscar los números exactos: es mucho más importante tener claro el concepto, y que sus poderes, Habilidades y Características hagan las cosas apropiadas.',
  'El primer paso es crear un concepto. El Rin es un espíritu mágico muy diferente a las hadas que arreglan zapatos durante la noche, y también distinto a un demonio que lleva a los hombres a blasfemar. Una parte importante del concepto es el papel que jugará con respecto a los personajes jugadores. Si se supone que los personajes serán capaces de vencerlo en combate, tendrás que asegurarte de que sus estadísticas sean lo suficientemente bajas. Si por otro lado no tuvieran la más mínima posibilidad, deberías ponerle características elevadas.',
  'Los poderes deberían ser definidos a partir de lo que piensas que es interesante. Si un poder demuestra ser un problema, puedes cambiarlo fácilmente durante el juego, así que, de nuevo, todo esto no debería preocuparte demasiado. Los poderes de las criaturas pueden violar los límites de la magia, sin importar el reino con el que estén relacionados, e incluso ni siquiera tienes que explicar a los otros jugadores cómo funciona un poder en particular. Mientras mantengas el interés y la diversión, no es probable que los jugadores se preocupen por los detalles.',
  'Hay algunas cosas que vale la pena tener en cuenta cuando elijas los números:',
  'Estadísticas de Combate: Si no pretendes que la criatura entre en combate, no tienes que calcularlas con antelación. Si pretendes que luche, tendrás que equipararlas con las de los personajes. Por norma general, la criatura debería ser un poco menos poderosa que aquellos a los que probablemente se va a enfrentar; si los grogs luchan como un grupo entrenado, la criatura debería ser mucho más poderosa que un grog individual.',
  'Poderes: El coste del Poder no se elige de acuerdo a los efectos del mismo, sino de acuerdo a lo buena que es su Penetración, y la cantidad de veces que se puede utilizar. Como norma, querrás que los grandes poderes tengan una baja Penetración y se utilicen pocas veces, pero esto no tiene por qué ser así siempre. Un dragón que pueda escupir un fuego devastador tantas veces como quiera (coste del Poder 0), pero que solo pueda curar una o dos veces al día (coste del Poder 25), es una criatura perfectamente razonable.'
];

/* ---- texto literal del libro (cap. XIII), por párrafos ---- */
export const LIBRO = {
  intro: ['Las criaturas en el juego de Ars Magica existen por varias razones. La más obvia es el combate, aunque puede que no sea la más frecuente. La mayoría de las criaturas místicas son inteligentes, y por tanto se puede tratar con ellas, dialogar con ellas, e incluso pueden acudir a los personajes para solicitarles ayuda. Resulta tan interesante que un dragón les pida a los personajes que acaben con un caballero, como que un caballero les pida que acaben con un dragón. Más que como obstáculos a superar, es mejor pensar en las criaturas como si fueran personajes.', 'En la mayoría de los casos, el narrador querrá crear criaturas que jueguen un determinado papel en la historia, por lo que este capítulo ofrece una variedad de ejemplos de criaturas de los cuatro reinos para estimular tu inspiración. No pretende ser una lista completa, y las criaturas listadas podrían no existir en tus partidas. Todas las criaturas de los ejemplos, menos una, son individuos propios más que tipos, aunque a su alrededor podría haber numerosas criaturas muy similares.', 'Las estadísticas de las criaturas son muy parecidas a las de los humanos. Las principales diferencias son su Puntuación en Poder (que determinan el poder total de la criatura, e indica el reino al que pertenece) y sus Poderes (que funcionan de distinta forma que las habilidades sobrenaturales de los humanos). Estas dos diferencias se explican a continuación.'],
  animales: ['Las bestias de la Europa Mítica no son exactamente iguales que los animales del mundo real. En especial, la ferocidad de los animales salvajes se ha exagerado a propósito para conseguir un efecto más dramático. En la Europa Mítica, no es raro que animales como los lobos ataquen a los hombres.'],
  estadisticas: ['Las Características de los animales pueden tener cualquier valor, incluso fuera del rango de -5 y +5. Los animales no necesitan Virtudes o Defectos para conseguir Características fuera del intervalo humano de -3 y +3. Sus Características iniciales dependen de su nicho ecológico (es decir, si son depredadores, herbívoros, etc.), y son distintas del valor promedio de cero de las Características humanas.', 'Tal y como se indica al principio del capítulo, los animales mundanos tienen una Característica llamada Astucia en lugar de una puntuación en Inteligencia. Utiliza la Astucia para aquellas tiradas en las que se tiraría por Inteligencia, como para encontrar la forma de escapar de un granero cerrado. Las bestias están limitadas a la hora de solventar problemas, ya que carecen de imaginación, raciocinio e inteligencia. Es por esta carencia por lo que las bestias no pueden aprender nuevas Habilidades a menos que las entrene un ser inteligente. Sin embargo, sí que pueden mejorar las Habilidades que ya posee.', 'Para los animales, la Característica de Rapidez está relacionada sobre todo con los reflejos y la agilidad, y tiene poco que ver con la velocidad de movimiento. Muchos animales pueden correr más rápido que un ser humano, pero eso no significa necesariamente que deban tener mejores puntuaciones de Iniciativa y Defensa. Los animales que pueden correr rápido y no tienen buenos reflejos, tienen un bono para todas las tiradas relacionadas con correr. Ningún animal mundano tiene puntuación de Poder ni contiene vis alguna.'],
  modificarTamano: ['Algunos animales tienen un gran abanico de categorías de Tamaño, y cualquier bestia puede modificar su Tamaño mediante magia. Por cada punto que aumenta el Tamaño de un animal, suma 2 puntos a su Fuerza y resta 1 punto a su Rapidez. De la misma forma, por cada punto que disminuye, resta 2 puntos a su Fuerza y suma un punto a su Rapidez. Recuerda actualizar las puntuaciones de combate de acuerdo con las nuevas Características. Los animales más grandes son más fuertes, pero también son más torpes.'],
  virtudesAnimales: ['Cada especie animal tiene ciertas Virtudes y Defectos que son comunes a todos sus miembros. Estas Virtudes y Defectos no se otorgan para equilibrar el juego, sino para proporcionar aquellos factores que determinan de forma unívoca las fortalezas y cualidades de cada una de las bestias. Cuando diseñes tus propias especies, no tienes más que asignarles las Virtudes y Defectos que según tu criterio mejor las definan. Es recomendable que todas las especies tengan al menos un punto de Defectos por cada tres puntos de Virtudes. Todos los animales consiguen gratis las Virtudes y Defectos que definen a su especie.', 'Los animales excepcionales también pueden tener Virtudes y Defectos que los diferencien del resto de su especie. Cualquiera de estas Virtudes se debe equilibrar con los puntos correspondientes en Defectos, como para los personajes humanos.'],
  cualidades: ['Las Cualidades son los rasgos de los animales que afectan a sus capacidades. Coge cualquier Cualidad de la lista siguiente para crear el perfil básico de una criatura, o haz las tuyas propias. Si alguna Cualidad otorga una Habilidad que ya tiene la criatura, utiliza la puntuación más alta, y elige la especialización que sea más apropiada. Con las Cualidades, los animales pueden tener uno o más niveles de Fatiga adicionales; un nivel de Fatiga adicional otorga un nivel más de Sofocado, dos niveles otorgan otro nivel de Sofocado y uno de Fatigado, etc.'],
  armas: ['Todas las armas naturales utilizan la Habilidad de Pelea. Para este tipo de armas no se aplica la Fuerza, el Peso ni el coste.'],
  combate: ['Los animales luchan de forma parecida a como lo hacen los hombres, por lo que puedes utilizar la mayoría de las opciones de combate del capítulo de Obstáculos, incluyendo la retirada, el combate en grupo (no entrenado), el sobresfuerzo y el combate no letal. Los animales son lo suficientemente inteligentes como para utilizar el sobresfuerzo y otras opciones de combate en su beneficio. Solo unos pocos animales tienen el suficiente instinto de cooperación como para luchar como un grupo entrenado, el resto tiene que luchar siguiendo las reglas para grupos no entrenados.', 'Los animales con la Virtud Ferocidad tienen Puntos de Confianza, que pueden gastar en combate bajo ciertas circunstancias.', 'Algunas bestias tienen más de tipo de ataque; su mejor ataque aparece siempre en primer lugar. Los ataques secundarios son menos efectivos, pero pueden ser de utilidad si por cualquier razón no pueden realizar su ataque principal. Por ejemplo, un oso suele atacar con sus zarpas, pero si las utiliza para escalar en pos de una víctima, podrá intentar atacar con su mordisco. Independientemente del número de ataques que tenga un animal, solo puede utilizar uno por asalto.'],
  tamano: ['Tamaño: El tamaño de la criatura. Tamaño 0 es similar a un ser humano adulto (el mismo volumen, y por tanto la misma masa aproximadamente). Un incremento o reducción de tres puntos de Tamaño es equivalente, aproximadamente, a un cambio por factor de diez del tamaño.']
};
/* Ejemplos de Tamaño: [Tamaño, Ejemplo] */
export const EJEMPLOS_TAMANO = [['-10', 'Ratón'], ['-8', 'Rata'], ['-5', 'Conejo'], ['-3', 'Bebé, gato'], ['-2', 'Niño, perro mediano, oveja'], ['-1', 'Humano adolescente, perro grande, lobo'], ['0', 'Humano adulto, cerdo'], ['+1', 'Humano grande, poni'], ['+2', 'Caballo'], ['+3', 'Uro'], ['+4', 'Elefante'], ['+7', 'Dragón pequeño']];
