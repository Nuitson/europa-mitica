/* Calculadoras de «Magia Limítrofe» (HMRE), grupo e (cap. 6, caminantes nocturnos, pp. 116-134): CALC[id de pestaña] = () => [nodos]. */
import { calc, dec, linea, sg } from './tradiciones.js';
import { ent, info, tira } from './hmcalc_a.js';

const DESTINO = [[3, 'Lo ve a diario: 3'], [6, 'Lo vio esta semana: 6'], [9, 'Lo vio este año: 9'], [12, 'Hace más de un año, sabe la ruta: 12'], [15, 'Nunca; sabe la ruta o tiene Conexión Arcana: 15']];

export const CALC = {
  'e-caminantes': () => [
    calc('Medio táltos: el ritual de Clarividencia (p. 117)', [{ k: 'a', l: 'Atletismo', v: 2, min: 0 }, { k: 'v', l: 'Vitalidad', v: 1 }], v => tira(v.a + v.v, 6, 'Sin coste.', 'Pierde 1 nivel de Fatiga.'), 'Cada uso.'),
    calc('Entrar en trance (hamr o drogas; pp. 118-119)', [{ k: 'c', l: 'Concentración', v: 3, min: 0 }], v => info([linea('Tarda:', Math.max(1, 10 - ent(v.c)) + ' minutos.')]), 'Con alcohol hasta el límite, el hamr sale en tres asaltos.'),
  ],
  'e-poderes': () => [
    calc('Viajar extraviado (pp. 120-121)', [{ k: 'd', l: 'Destino', op: DESTINO, v: 3 }, { k: 'o', l: 'Objetos que no son los de su tradición', v: 0, min: 0 }, { k: 'v', l: 'Vitalidad', v: 1 }, { k: 'a', l: 'Atletismo', v: 3, min: 0 }], v =>
      tira(v.v + v.a, Number(v.d) + 3 * ent(v.o), 'Llega casi al instante.', 'Despierta agotado (una sola repetición, con mejor información).'), 'Sin tirada: a su caput galeatum, a donde le convocan, hacia su Amor Verdadero o siguiendo la ruta a velocidad normal.'),
    calc('Sacar a otro de su cuerpo (pp. 121-122)', [{ k: 'm', l: 'Cómo', op: [['v', 'Llamarlo a viajar (viaje + 3)'], ['a', 'Sin moverse del sitio (3)']] }, { k: 'd', l: 'Destino', op: DESTINO, v: 3 }, { k: 'v', l: 'Vitalidad', v: 1 }, { k: 'l', l: 'Liderazgo', v: 3, min: 0 }], v =>
      tira(v.v + v.l, v.m === 'a' ? 3 : Number(v.d) + 3, 'Sale su phantasticum.', v.m === 'a' ? 'No sale; sin daño.' : 'Queda sin guía: Vitalidad + Atletismo una vez por hora para volver.'), 'Solo con voluntarios.'),
    calc('Cambiar de forma en combate (p. 120)', [{ k: 'v', l: 'Vitalidad', v: 1 }, { k: 'c', l: 'Concentración', v: 3, min: 0 }], v => tira(v.v + v.c, 15, 'Cambia (tres asaltos).', 'No cambia.'), 'Corpóreo e inmaterial, o humano y animal. Fuera de combate, sin tirada.'),
    calc('Recordar una conversación en sueños (p. 121)', [{ k: 'i', l: 'Inteligencia', v: 1 }, { k: 'c', l: 'Concentración', v: 2, min: 0 }], v => tira(v.i + v.c, 12, 'La recuerda.', 'Solo quedan imágenes sueltas.')),
    calc('Característica de la forma animal (p. 121)', [{ k: 'p', l: 'La del personaje', v: 2 }, { k: 'a', l: 'La de la especie', v: -1 }], v => {
      const r = v.p > 0 && v.a > 0 ? Math.max(v.p, v.a) : v.p < 0 && v.a < 0 ? Math.min(v.p, v.a) : v.p + v.a;
      return info([linea('En la forma:', sg(r) || '0')]);
    }, 'La Inteligencia es siempre la del personaje. Vale también para la forma de llama del táltos.'),
    calc('Fatiga por extraviarse (p. 120)', [{ k: 't', l: 'Cuánto', op: [[1, 'Una hora'], [2, 'Toda la noche']] }, { k: 'h', l: 'Habló en forma corpórea (+1)', chk: true }], v => {
      const n = Number(v.t) + (v.h ? 1 : 0);
      return info([linea('Fatiga a largo plazo:', 'pierde ' + n + (n === 1 ? ' nivel.' : ' niveles.'))]);
    }),
  ],
  'e-combate': () => [
    calc('Aguantar despierto ante un phantasticum (p. 122)', [{ k: 'c', l: 'Concentración', v: 2, min: 0 }, { k: 'v', l: 'Vitalidad', v: 1 }], v => tira(v.c + v.v, 3, 'Sigue despierto.', 'Se duerme.'), 'Sin Resistencia Mágica y fuera de forma de espíritu.'),
    calc('Buscar o reconocer a alguien (pp. 122-124)', [{ k: 'q', l: 'A quién', op: [['b', 'Un rival en la batalla (9)'], ['m', 'Un caminante, visto en batalla (15 − Reputación)'], ['p', 'Un caminante, visto en procesión (12 − Reputación)'], ['br', 'Una bruja infernal, despierto (18 − Reputación)']] },
      { k: 'pe', l: 'Percepción', v: 1 }, { k: 'at', l: 'Atención', v: 2, min: 0 }, { k: 'r', l: 'Reputación más alta del observado', v: 0, min: 0 }, { k: 'f', l: 'Se ven despiertos', op: [[0, 'Casi nunca'], [3, 'Al mes (−3)'], [6, 'A la semana (−6)']] }], v => {
      const r = ent(v.r), fd = v.q === 'b' ? 9 : v.q === 'br' ? 18 - r : (v.q === 'm' ? 15 : 12) - r - Number(v.f);
      return tira(v.pe + v.at, fd, v.q === 'b' ? 'Encuentra el rival que quiere.' : 'Lo reconoce.', v.q === 'b' ? 'No lo encuentra.' : 'No lo reconoce.');
    }),
    calc('Fantasmas: intimidar o preguntar (pp. 125-126)', [{ k: 'm', l: 'Qué', op: [['i', 'Intimidar (6 + Valiente)'], ['3', 'Pregunta de sí o no (3)'], ['6', 'Respuesta de una frase (6)'], ['9', 'Hasta seis frases (9)']] },
      { k: 'p', l: 'Presencia', v: 1 }, { k: 'h', l: 'Liderazgo o Encanto', v: 3, min: 0 }, { k: 'va', l: 'Valiente del fantasma (o modificador al preguntar)', v: 0 }, { k: 'mas', l: 'Aliados tuyos de más', v: 0, min: 0 }, { k: 'fan', l: 'Fantasmas de más', v: 0, min: 0 }], v => {
      const i = v.m === 'i';
      return tira(v.p + v.h + (i ? ent(v.mas) : 0), (i ? 6 + ent(v.fan) : Number(v.m)) + v.va, i ? 'El fantasma cede.' : 'Contesta.', i ? 'No se amilana.' : 'No contesta.');
    }, 'Una pregunta por caminante y fantasma cada noche.'),
  ],
};
