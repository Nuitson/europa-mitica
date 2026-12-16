/* Calculadoras de «El Reino del Poder Mágico», grupo D (cap. V «Animales Mágicos»): el Poder de una bestia y su vis, los poderes de los gatos
   (Penetración, Iniciativa, coste), la categoría de Poder y los ataques de un dragón, la Informidad de un animal transformado y el adiestramiento
   (domesticar, ordenar a una bestia y la lealtad). CALC[id de pestaña] = () => [nodos]. Reglas de «Reinos de Poder: La Magia» (Holocubierta Ediciones;
   © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });
const arriba = n => Math.ceil(n - 1e-9);

/* la tabla «Puntuaciones de Poder de los dragones» (p. 91) */
const DRAGON = [[10, 'Sierpes y guivernos muy débiles'], [20, 'Sierpes poderosas, guivernos y wyrms débiles'],
  [30, 'Las sierpes más poderosas (los basiliscos tienen un Poder de 30), guivernos y wyrms típicos, dragones débiles'],
  [40, 'Dragones típicos, guivernos y wyrms poderosos (los guivernos con un Poder por encima de 40 son muy raros)'], [50, 'Dragones poderosos'],
  [74, 'Dragones de los mitos y leyendas'], [75, 'Jörmungandr, la Sierpe de Midgard']];
const ATAQUES = { chico: [['Garras', -1, 2, 3, 2], ['Colmillos/Mordisco', 0, 3, 1, 1]], grande: [['Garras Grandes', 0, 5, 3, 4], ['Colmillos Grandes', 0, 4, 1, 3]] };

const FD_ORDEN = [['0', 'Éxito automático: la Habilidad que la criatura ya domina y ha hecho muchas veces'], ['6', '6: no suele hacer la tarea y/o la situación es estresante'],
  ['9', '9: una tarea compleja o larga, o una tarea nueva'], ['12', '12: la criatura teme alguna parte de la tarea']];

const CALC = {
  'd-bestias': () => [
    calc('Poder de una bestia y vis de su cadáver', [{ k: 'p', l: 'Poder inicial (según el nivel de la saga)', v: 20, min: 0 }, { k: 't', l: 'Tamaño', v: 0 }], v => {
      const f = v.p - v.t;
      return { base: null, lineas: [linea('Puntuación final de Poder:', f + ' (' + v.p + (v.t >= 0 ? ' − ' + v.t : ' + ' + Math.abs(v.t)) + '; el Tamaño se resta al Poder inicial y, si es negativo, se suma).'),
        nota('Los puntos para comprar Cualidades Mágicas no cambian: son los del Poder inicial.'),
        linea('Vis del cadáver:', f > 0 ? arriba(f / 5) + (arriba(f / 5) === 1 ? ' peón' : ' peones') + ' (1 por cada 5 puntos o fracción de Poder).' : 'ninguna.')] };
    })],
  'd-gatos': () => [
    calc('Poder de un gato: coste, Penetración e Iniciativa', [{ k: 'tp', l: 'Tipo de poder', op: [['menor', 'Menor'], ['mayor', 'Mayor'], ['pers', 'Personal']] },
      { k: 'p', l: 'Poder del gato', v: 13, min: 0 }, { k: 'r', l: 'Rapidez del gato', v: 4 }, { k: 'n', l: 'Niveles de hechizo del efecto', v: 10, min: 1 },
      { k: 'c', l: 'Coste en puntos de Poder (el de la versión Menor)', v: 2, min: 0 }, { k: 'b', l: 'Bono de Penetración del gato', v: 0 }], v => {
      const mag = arriba(v.n / 5), cos = v.tp === 'mayor' ? arriba(v.c / 2) : v.c;
      const ini = v.tp === 'menor' ? v.r - 2 * mag : v.r - mag / 2, pen = v.p - 5 * cos + v.b;
      return { base: null, lineas: [linea('Magnitud:', mag + ' (' + v.n + ' niveles).'), linea('Coste en puntos de Poder:', cos + (v.tp === 'mayor' ? ' (el de la versión Menor, dividido entre dos y redondeado hacia arriba).' : '.')),
        linea('Bono a la Iniciativa:', sg(ini === Math.floor(ini) ? ini : Math.round(ini * 10) / 10) + (v.tp === 'menor' ? ' (Rapidez − 2 × Magnitud).' : ' (Rapidez − Magnitud / 2).')),
        linea('Penetración:', dec(pen) + ' (Poder − 5 × coste + bono de Penetración).')] };
    }, 'Los costes de los poderes de ejemplo del libro son los de las versiones Menores; para un Poder Mayor se divide entre dos y se redondea hacia arriba. El bono de Penetración no está calculado para los poderes de ejemplo.')],
  'd-dragones': () => [
    calc('Un dragón: categoría de Poder y ataques', [{ k: 'p', l: 'Puntuación de Poder', v: 25, min: 1 }, { k: 't', l: 'Tamaño', v: 0 }], v => {
      const f = DRAGON.find(x => v.p <= x[0]) || DRAGON[DRAGON.length - 1];
      const grande = v.t > 2, A = grande ? ATAQUES.grande : ATAQUES.chico;
      return { base: null, lineas: [linea('Categoría:', v.p > 75 ? 'por encima de lo que da la tabla del libro (el máximo es 75, Jörmungandr).' : v.p === 75 ? f[1] + '.' : f[1] + '.'),
        linea('Garras y colmillos (Tamaño ' + sg(v.t) + (grande ? ', por encima de +2: grandes' : '') + '):', ''),
        ...A.map(a => linea(a[0] + ':', 'Ini ' + sg(a[1]) + ', Ataq ' + sg(a[2]) + ', Def ' + sg(a[3]) + ', Daño ' + sg(a[4]))),
        v.t < 0 ? nota('El Tamaño base de los dragones y su parentela es de al menos 0, salvo que tengan una Inferioridad o Virtud que lo cambie.') : null].filter(Boolean) };
    })],
  'd-transf': () => [
    calc('Informidad de un animal: Virtudes y Defectos', [{ k: 'i', l: 'Puntuación de Informidad', v: 3, min: 0 }], v => {
      const menores = (v.i >= 1 ? 1 : 0) + (v.i >= 3 ? 1 : 0), vm = v.i >= 5 ? 1 : 0, mayores = Math.max(0, v.i - 5);
      return { base: null, lineas: [linea('Defectos Menores:', String(menores) + (v.i >= 3 ? ' (uno al llegar a 1 y otro al llegar a 3).' : v.i >= 1 ? ' (al llegar a 1).' : '.')),
        linea('Virtud Menor:', vm ? '1 (al llegar a 5; si la Informidad es mágica, un Poder Menor).' : 'ninguna todavía (llega con la puntuación 5).'),
        linea('Defectos Mayores:', mayores ? 'hasta ' + mayores + ' (con cada aumento de la puntuación por encima de 5).' : 'ninguno todavía.'),
        nota('Un animal sin la Virtud Menor de la puntuación 5 sigue ganando Informidad al estar expuesto al mismo tipo de aura; con ella ya no. La jaula de transformación da 5 puntos de Informidad de una vez.')] };
    })],
  'd-entrenar': () => [
    calc('Domesticar una criatura: puntos por estación y estaciones', [{ k: 'm', l: 'Quién la domestica', op: [['h', 'Un magus (actividad de laboratorio)'], ['s', 'Un maestro de las criaturas (Señor de las Criaturas de (Forma))'], ['u', 'Un adiestrador mundano']] },
      { k: 'p', l: 'Poder de la criatura (una bestia mundana: ver la casilla de abajo)', v: 25, min: 0 }, { k: 'bm', l: 'Es una bestia mundana', chk: true }, { k: 'cf', l: 'Su Puntuación de Confianza (si es mundana)', v: 2, min: 0 },
      { k: 'tl', l: 'Total de Laboratorio de Re(Forma), con los bonos (magus)', v: 40 }, { k: 'pa', l: 'Poder del adiestrador (maestro de las criaturas)', v: 0, min: 0 },
      { k: 'cm', l: 'Conocimiento Mágico (si no tiene Poder)', v: 0, min: 0 }, { k: 'f', l: 'La bestia es de la misma Forma que el adiestrador', chk: true },
      { k: 'ma', l: 'Manejo de Animales', v: 3, min: 0 }, { k: 'int', l: 'Inteligencia (adiestrador mundano)', v: 0 }], v => {
      const P = v.bm ? 1 + 2 * v.cf : v.p;
      let pts, c;
      if (v.m === 'h') { pts = v.tl - P; c = 'Total de Laboratorio ' + v.tl + ' − Poder ' + P; }
      else if (v.m === 's') { const b = v.pa > 0 ? v.pa : v.cm, bb = v.f ? 2 * b : b; pts = bb + v.ma - P; c = 'Poder ' + (v.pa > 0 ? '' : '(Conocimiento Mágico) ') + b + (v.f ? ' × 2 (misma Forma)' : '') + ' + Manejo de Animales ' + v.ma + ' − Poder ' + P; }
      else { pts = v.int + v.ma - P; c = 'Inteligencia ' + v.int + ' + Manejo de Animales ' + v.ma + ' − Poder ' + P; }
      const L = [linea('Poder que cuenta de la criatura:', P + (v.bm ? ' (1 + 2 × Confianza ' + v.cf + ')' : '') + '.'), linea('Puntos por estación:', pts + ' (' + c + ').')];
      if (pts <= 0) L.push(nota('No acumula puntos: no puede domesticarla.'));
      else {
        const est = Math.floor(P / pts) + 1;
        L.push(linea('Estaciones consecutivas:', est + ' (el total tiene que superar el Poder, ' + P + ').'));
        if (pts > P) { const n = Math.min(1 + v.ma, Math.floor(pts / (P + 1))); L.push(nota('En una estación le sobran puntos: puede repartirlos entre ' + n + (n === 1 ? ' criatura' : ' criaturas') + ' de la misma especie (las adicionales, hasta su Manejo de Animales).')); }
        if (v.m === 'h') L.push(nota('Además produce un Texto de Laboratorio de nivel ' + P + ', que sirve para domesticar otra criatura de la especie con una estación más.'));
      }
      if (v.bm) L.push(nota('La domesticación es social: si no tiene Poder Mágico, las penalizaciones de El Don se aplican a los puntos por estación.'));
      return { base: null, lineas: L };
    }, 'Los puntos solo se acumulan en estaciones consecutivas y no se transfieren de un adiestrador a otro. Solo se pueden domesticar bestias con Astucia.'),
    calc('Ordenar a una bestia', [{ k: 'pr', l: 'Presencia', v: 0 }, { k: 'hb', l: 'Manejo de Animales (o Montar, o Conocimiento Mágico)', v: 3, min: 0 },
      { k: 'fd', l: 'Tarea', op: FD_ORDEN.map(x => [x[0], x[1]]) }, { k: 'sc', l: 'La criatura no tiene Confianza', chk: true }], v => {
      const fd = Number(v.fd);
      return { base: fd ? v.pr + v.hb : null, fd: fd, lineas: [linea('Total:', sg(v.pr + v.hb) + ' + dado de estrés' + (fd ? ' contra Factor de Dificultad ' + fd + '.' : ' (la tarea sale sola).')),
        fd === 12 && v.sc ? nota('Si la criatura no tiene Puntuación de Confianza, hay que hacer también una Prueba de Lealtad contra 6 para seguir adelante con la tarea.') : null,
        nota('Una pifia puede hacer que el animal huya, se confunda y haga otra cosa, o ataque a su amo.')].filter(Boolean), res: t => (t >= fd ? 'La criatura obedece.' : 'La criatura no obedece.') };
    }),
    calc('Lealtad de una criatura domesticada', [{ k: 'l', l: 'Rasgo Leal actual', v: 0 }, { k: 'e', l: 'Estaciones adicionales de entrenamiento', v: 1, min: 0 }, { k: 'd', l: 'Factor de Dificultad de la Prueba de Lealtad', v: 6, min: 0 }], v => {
      const n = v.l >= 3 ? v.l : Math.min(3, v.l + v.e);
      return { base: v.l, lineas: [linea('Rasgo Leal tras las estaciones:', sg(n) + (v.e && v.l < 3 ? ' (+1 por estación, hasta un máximo de +3).' : '.')),
        linea('Prueba de Lealtad:', 'Leal ' + sg(v.l) + ' + dado de estrés contra ' + v.d + '.'),
        nota('Un personaje solo puede aumentar la lealtad de animales que le son leales; en una estación extra puede depositar la lealtad del animal en otro personaje.')], res: t => (t >= v.d ? 'La criatura obedece.' : 'La criatura no obedece.') };
    })]
};

export { CALC };
