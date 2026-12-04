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
  { n: 'Acuático', t: 'Nadar 5 (en su hábitat) y puede respirar bajo el agua.', hab: [['Nadar', 5, 'en su hábitat']] },
  { n: 'Agresivo', t: '+1 a la Astucia y Pelea 5 (un arma natural).', car: { Inteligencia: 1 }, hab: [['Pelea', 5, 'un arma natural']] },
  { n: 'Anfibio', t: 'Nadar 4 (en su hábitat) y aguanta la respiración el doble.', hab: [['Nadar', 4, 'en su hábitat']] },
  { n: 'Animal Gregario', t: 'En grupo se comporta con valor: gana de forma temporal la Virtud Ferocidad (estampida o huida como un grupo). A solas no la tiene.', nota: true },
  { n: 'Animal de la Manada', t: 'Lucha como grupo entrenado si hay un Líder de la Manada presente; si no, como grupo no entrenado.', nota: true },
  { n: 'Apariencia Repugnante', t: 'Presencia −6 (como +3 si intenta asustar o intimidar).', car: { Presencia: -6 }, fija: true },
  { n: 'Armas Naturales Adicionales', t: 'Un arma natural más (cuernos, colmillos, garras, pezuñas). Solo se usa una por asalto. Se puede repetir.', rep: true, nota: true },
  { n: 'Aspecto Imponente', t: 'Presencia negativa pasa a 0; si no, +1. Se puede repetir.', car: { Presencia: 'cero' }, rep: true },
  { n: 'Astas/Cuernos Grandes', t: 'Astas/cuernos más grandes de lo normal para su Tamaño: usa el arma «Astas/Cuernos grandes».', arma: 'Astas/Cuernos grandes' },
  { n: 'Astuto', t: 'Astucia negativa pasa a 0; si no, +1. Se puede repetir.', car: { Inteligencia: 'cero' }, rep: true },
  { n: 'Buen Oído', t: '+1 a la Percepción y +3 a las tiradas de oído.', car: { Percepción: 1 }, nota: '+3 a las tiradas en las que intervenga el oído.' },
  { n: 'Buen Saltador', t: '+3 a las tiradas de saltar.', nota: '+3 a todas las tiradas de saltar.' },
  { n: 'Camuflaje', t: '+3 a esconderse, si no se mueve.', nota: '+3 a esconderse mientras no se mueve.' },
  { n: 'Capacidad Vocal', t: 'Comunicación negativa pasa a 0; si no, +1. Música 3 (dos veces: Música 5).', car: { Comunicación: 'cero' }, hab: [['Música', 3, '']], rep: true },
  { n: 'Caparazón', t: 'Protección +4, pero −3 a las tiradas que pidan movimientos rápidos o ágiles.', pro: 4, nota: '−3 a las tiradas de movimientos rápidos o ágiles.' },
  { n: 'Corredor Veloz', t: '+3 a las tiradas de correr.', nota: '+3 a todas las tiradas de correr.' },
  { n: 'Depredador Acechante', t: 'Sigilo 4 (acechar), Cazar 4 (una presa); su especialidad de Pelea pasa a un arma natural. Si sorprende, gana la Iniciativa el primer asalto y +3 al Ataque.', hab: [['Sigilo', 4, 'acechar'], ['Cazar', 4, 'una presa']], esp: true },
  { n: 'Depredador Persecutor', t: 'Cazar 4 (un tipo de presa) y un nivel de Fatiga más; su especialidad de Pelea pasa a un arma natural.', hab: [['Cazar', 4, 'un tipo de presa']], fatiga: 1, esp: true },
  { n: 'Domesticado', t: 'Pierde sus Habilidades de Supervivencia; con Comunicación negativa, +1.', car: { Comunicación: 'neg1' }, quitaSuperv: true },
  { n: 'Escalador Experto', t: '+3 a las tiradas de escalar.', nota: '+3 a todas las tiradas de escalar.' },
  { n: 'Escurridizo', t: '+6 a la Defensa contra ataques de presa (+3 más cada vez que se repite).', rep: true, nota: '+6 a la Defensa contra ataques de presa (+3 por cada repetición).' },
  { n: 'Espinoso', t: 'Protección +1; quien lo muerda, arañe o golpee con las manos recibe +5 de daño.', pro: 1, nota: 'Quien lo golpee a mano o lo muerda recibe +5 de daño.' },
  { n: 'Garras Grandes', t: 'Garras más grandes de lo normal para su Tamaño: usa el arma «Garras grandes».', arma: 'Garras grandes' },
  { n: 'Imitación', t: 'Imita sonidos. Comunicación negativa pasa a 0; si no, +1. Con Inteligencia (no Astucia) gana (Lenguaje) 3.', car: { Comunicación: 'cero' } },
  { n: 'Infatigable', t: 'Dos niveles de Fatiga adicionales.', fatiga: 2, rep: true },
  { n: 'Líder de la Manada/Rebaño', t: '+1 a la Comunicación y Liderazgo 5 (con los de su especie).', car: { Comunicación: 1 }, hab: [['Liderazgo', 5, 'con su especie']] },
  { n: 'Luchador Defensivo', t: 'Solo lucha para defenderse: Pelea 4 (esquivar) y un nivel de Fatiga más.', hab: [['Pelea', 4, 'esquivar']], fatiga: 1 },
  { n: 'Mordisco Potente', t: 'Dientes más grandes de lo normal para su Tamaño: usa el arma «Mordisco potente».', arma: 'Mordisco potente' },
  { n: 'Pelaje Espeso/Escamas Gruesas', t: 'Protección +1 (se suma a Duro y a Piel Dura).', pro: 1 },
  { n: 'Piel Dura', t: 'Protección +2 (se suma a Duro y a Pelaje Espeso).', pro: 2 },
  { n: 'Presa', t: 'Puede apresar en vez de atacar (contra un oponente de su Tamaño +1 o menos; ver combate no letal). Con otra arma natural suma la Fuerza de la presa a su Ataque en los asaltos siguientes.', arma: 'Presa' },
  { n: 'Recio', t: 'Supervivencia 5 (en su hábitat) y un nivel de Fatiga más.', hab: [['Supervivencia', 5, 'en su hábitat']], fatiga: 1 },
  { n: 'Sentido del Olfato Agudizado', t: '+1 a la Percepción, +3 a las tiradas de olfato y +2 a Cazar.', car: { Percepción: 1 }, nota: '+3 a las tiradas de olfato y +2 a Cazar.' },
  { n: 'Tímido', t: 'Presencia −1, Sigilo 4 (esconderse) y Atención 4 (depredadores). Suele no tener armas naturales.', car: { Presencia: -1 }, hab: [['Sigilo', 4, 'esconderse'], ['Atención', 4, 'depredadores']] },
  { n: 'Venenoso', t: 'Uno de sus ataques (por lo general el mordisco) inocula veneno: compara su Ventaja de Ataque con la Protección de la víctima (no con el Aguante); si es mayor, hay veneno aunque no haga daño. Factor de Dificultad de 3 a 15.', nota: 'Veneno: Ventaja de Ataque contra la Protección de la víctima; Factor de Dificultad de 3 a 15.' },
  { n: 'Visión Precisa', t: '+1 a la Percepción y +3 a las tiradas de vista.', car: { Percepción: 1 }, nota: '+3 a las tiradas en las que intervenga la vista.' },
  { n: 'Volador Consumado', t: 'Atletismo 5 (volar); tiene que poder volar.', hab: [['Atletismo', 5, 'volar']] },
  { n: 'Volador Veloz', t: '+3 a las tiradas de velocidad en vuelo; tiene que poder volar.', nota: '+3 a las tiradas de velocidad durante el vuelo.' }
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
export const FEROCIDAD = 'Ferocidad (Virtud menor, solo animales): estas bestias tienen Puntuación de Confianza, pero solo pueden gastar Puntos de Confianza cuando interviene de forma natural su ferocidad (defender su madriguera, luchar contra un depredador…). Se describe la situación; la Virtud da tres Puntos de Confianza para ella.';

/* ---- guía para crear criaturas ---- */
export const PODER_GUIA = [
  [20, 'Una Puntuación de Poder de 20 da muchos problemas a los magi recién iniciados para afectarla con magia.'],
  [40, 'Con 40 ya causa problemas a un magus de mediana edad.'],
  [60, 'Con 60 hace la vida imposible incluso a los magi más poderosos.'],
  [75, 'Con 75 es casi inmune a la magia Hermética: los totales de lanzamiento por encima de 75 son muy raros, aun antes de restar el nivel del hechizo.']
];
export function poderGuia(poder) {
  const p = n(poder);
  let r = 'Poder ' + p + ': ';
  if (p < 20) return r + 'por debajo de 20 apenas estorba a un magus: sirve para criaturas menores.';
  const e = PODER_GUIA.filter(x => p >= x[0]).pop();
  return r + e[1];
}
/* Penetración de un poder: Poder − 5 × coste (+ bono). Con coste 0 sale el Poder entero. */
export const penetracion = (poder, coste, bono) => n(poder) - 5 * n(coste) + n(bono);
/* coste que corresponde a la Penetración que se busca (redondeado hacia arriba: nunca se pasa) */
export const costeParaPenetracion = (poder, pen) => Math.max(0, Math.ceil((n(poder) - n(pen)) / 5));
/* usos de un poder con coste c en una Reserva de Poder igual al Poder */
export const usosPorDia = (poder, coste) => (n(coste) <= 0 ? Infinity : Math.floor(n(poder) / n(coste)));
export const CONSEJOS = [
  'Lo primero es el concepto: qué papel juega la criatura ante los personajes. Si han de poder vencerla en combate, que sus estadísticas sean bajas; si no tienen opción, altas.',
  'No busques números exactos: si al jugar ves que están mal, cámbialos. Importa más que sus poderes, Habilidades y Características hagan cosas apropiadas.',
  'Los poderes se definen por lo que parezca interesante. Pueden saltarse los límites de la magia, sea cual sea el reino, y no hace falta explicar a los jugadores cómo funcionan.',
  'Un Poder alto que detiene los hechizos mortales o los que causan muchas heridas, junto a buen Aguante, hace que el combate dure más de un asalto. También anima a los personajes a juntar Conexiones Arcanas, horóscopos e imágenes para subir su Penetración.',
  'Estadísticas de combate: si la criatura no va a luchar, no las calcules antes. Si va a luchar, iguálalas a las de los personajes, pero algo por debajo de aquellos a quienes se enfrentará; si los grogs luchan como grupo entrenado, la criatura debería ser mucho más poderosa que un grog.',
  'El coste de un poder no se elige por sus efectos sino por la Penetración que quieres y las veces que puede usarlo: los grandes poderes, con poca Penetración y pocos usos (aunque no siempre). Un dragón que escupe fuego devastador cuando quiera (coste 0) y solo cura una o dos veces al día (coste 25) es razonable.'
];
export const EJEMPLOS_TAMANO = 'El Tamaño de un animal: un gato −3, un perro grande 0, un jabalí 0, un ciervo +2, un león +2, un oso +2, un toro +2, un caballo de guerra +3, un dragón pequeño +8. Un perro pequeño es −1, uno mediano −2 y uno diminuto −3.';
