/* Calculadoras de «El Reino del Poder Mágico», grupo e (cap. VIII: vis, Hierbas y Objetos de Virtud, elementales):
   CALC[id de pestaña] = () => [nodos]. Las cifras son las del libro («Reinos de Poder: La Magia», pp. 147-172). */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });
const ent = n => Math.floor(Number(n) || 0);
const arriba = n => Math.ceil(Number(n) || 0);

/* la magnitud de un Poder: hasta 5 va de uno en uno; después, de cinco en cinco (como las magnitudes de un hechizo) */
const magnitud = p => (p <= 5 ? Math.max(p, 0) : 5 + Math.ceil((p - 5) / 5));
/* el Tamaño de un elemental: Poder 1 = −18 y cada magnitud más, +3 (tabla «Tamaño, Poder y Características de los Elementales», p. 166) */
const tamanoElemental = p => -18 + 3 * (magnitud(p) - 1);

/* la tabla del libro (p. 166): Poder → Tamaño y las ocho Características, de la más alta a la más baja */
const ELEM = [[1, -18, '+2, +2, +1, +1, +1, 0, -1, -1'], [5, -6, '+3, +2, +1, +1, 0, 0, -1, -2'], [10, -3, '+3, +3, +1, +1, 0, 0, -1, -3'],
  [15, 0, '+4, +3, +2, +1, 0, 0, -2, -4'], [20, 3, '+6, +5, +2, +2, +1, 0, -5, -6'], [25, 6, '+7, +6, +2, +2, +1, 0, -6, -7'],
  [30, 9, '+8, +6, +2, +2, +1, 0, -6, -8'], [35, 12, '+9, +7, +2, +2, +1, 0, -7, -9'], [40, 15, '+10, +8, +2, +2, +1, 0, -8, -10'],
  [45, 18, '+11, +9, +2, +2, +1, 0, -9, -11'], [50, 21, '+12, +9, +2, +2, +1, 0, -9, -12']];
const NO_NEG = { tierra: 'Fuerza, Vitalidad, Destreza y Rapidez', agua: 'Fuerza, Vitalidad, Astucia y Percepción', aire: 'Astucia, Percepción, Presencia y Comunicación', fuego: 'Presencia, Comunicación, Destreza y Rapidez' };
const TIPO = [['tierra', 'Tierra (genomi)'], ['agua', 'Agua (lymphae)'], ['aire', 'Aire (zephyri)'], ['fuego', 'Fuego (phlegethi)']];
const PODERES = { tierra: 'Aplastar', agua: 'Ahogar', aire: 'Asfixiar', fuego: 'Quemar' };

const CALC = {
  'e-vis-ded': () => [
    calc('Vis dedicada: lo que da según el uso', [{ k: 'n', l: 'Peones de vis dedicada', v: 2 },
      { k: 'u', l: 'Uso', op: [['hech', 'Hechizo con la Técnica y la Forma de la vis'], ['una', 'Hechizo con solo una de las dos Artes'], ['rit', 'Ritual o creación de un objeto mágico con esa combinación'], ['pif', 'Tirada de pifia']] }], v => {
      const n = Math.max(0, ent(v.n)), L = [];
      if (v.u === 'hech') L.push(linea('Bono al lanzar:', sg(4 * n) + ' (+4 por cada peón utilizado: la vis dedicada duplica su efectividad).'));
      else if (v.u === 'una') L.push(linea('Bono al lanzar:', 'el de la vis normal, sin ningún beneficio más: solo se aprovecha si el hechizo usa la combinación exacta de Técnica y Forma.'));
      else if (v.u === 'rit') L.push(linea('Cuenta como:', (2 * n) + ' peones de vis (' + n + ' × 2) al lanzar el Ritual o al crear el objeto mágico, con la combinación adecuada de las Artes.'));
      else L.push(linea('Dados de pifia:', 'cada peón de vis dedicada cuenta por dos: ' + (2 * n) + ' en lugar de ' + n + '.'));
      return { base: null, lineas: L };
    }),
    calc('Estudiar vis dedicada: Calidad de la Fuente', [{ k: 'n', l: 'Peones de vis dedicada estudiados', v: 2 }, { k: 'a', l: 'Bono del aura', v: 0 }], v => {
      const n = Math.max(0, ent(v.n));
      return { base: ent(v.a), pifia: 2 * n, lineas: [linea('Calidad de la Fuente:', '(dado de estrés + ' + ent(v.a) + ' del aura) ÷ 2, redondeando hacia arriba; es la de la Técnica y la de la Forma de la vis.'),
        linea('Dados de pifia:', (2 * n) + ' (el doble de los peones estudiados). Una pifia doble hace que el magus entre en Crepúsculo.'),
        linea('Peones para el mínimo:', 'cada peón de vis dedicada se considera doble: ' + (2 * n) + ' peones a la hora de determinar el número mínimo de peones según el total del Arte.')],
      res: t => 'Calidad de la Fuente: ' + arriba(t / 2) + '.' };
    }, 'Si se estudian a la vez vis dedicada y vis normal hace falta al menos un peón de vis dedicada por cada peón de vis normal, y el total se divide también entre 2. Estudiar dos Artes a la vez da la mitad de efectividad que estudiarlas por separado.'),
    calc('Encantar con vis dedicada', [{ k: 'f', l: 'Bono normal por Forma y Material', v: 3 }, { k: 't', l: 'Teoría Mágica del magus', v: 5 }, { k: 'n', l: 'Peones de vis dedicada del receptáculo', v: 2 },
      { k: 'm', l: 'Peones que hacen falta para abrir ese objeto', v: 6 }], v => {
      const f = ent(v.f), t = ent(v.t), n = Math.max(0, ent(v.n)), m = Math.max(0, ent(v.m)), sin = Math.min(f, t);
      return { base: null, lineas: [linea('Bono sin modificar:', sg(sin) + (f > t ? ' (el bono sin modificar no puede superar la Teoría Mágica, ' + t + ')' : '')),
        linea('Bono con la vis dedicada:', sg(2 * sin) + ' (el doble; el bono modificado sí puede superar la Teoría Mágica).'),
        linea('Abrir el encantamiento:', 'con ' + Math.max(0, m - n) + ' peones más (la capacidad máxima es ' + m + '), o con ' + m + ' peones (la capacidad máxima es ' + (m + n) + ').')] };
    }, 'Ejemplo del libro: 2 peones de vis Corpus con forma de hueso humano dan el doble de sus bonos (+6 para destruir la mente humana y +8 para el cuerpo humano); un hueso pequeño normal necesita 6 peones para abrirse.')],

  'e-vis-alm': () => [
    calc('Vis almacenada: hechizos espontáneos (regla opcional)', [{ k: 's', l: 'Tipo de saga', op: [[10, 'Poca Vis: una torre (10 peones)'], [20, 'Poca Vis: dos torres (20 peones)'], [100, 'Mucha Vis: una reina (100 peones)']] },
      { k: 'p', l: 'Peones de vis de una sola Arte, en un mismo sitio', v: 100 }], v => {
      const min = Number(v.s), mult = Math.floor(Math.max(0, ent(v.p)) / min);
      return { base: null, lineas: mult < 1 ? [linea('Hechizos espontáneos:', 'ninguno: no se llega al mínimo de ' + min + ' peones.')]
        : [linea('Múltiplo del mínimo:', 'x' + mult + ' (' + ent(v.p) + ' ÷ ' + min + ', redondeando hacia abajo).'),
          linea('Hechizos espontáneos:', 'de hasta nivel ' + (5 * mult) + ' (' + mult + (mult === 1 ? ' magnitud' : ' magnitudes') + '), de la Arte de la vis, dentro del Alcance Voz de un magus.')] };
    }, 'Con el mínimo solo se producen hechizos de primera magnitud; cada múltiplo más suma una magnitud. Ejemplo del libro: 4 reinas de vis Perdo en una saga con Mucha Vis dan hechizos de Perdo de hasta nivel 20.'),
    calc('Costes de la vis especial en una alianza', [{ k: 't', l: 'Tipo de vis', op: [['enc', 'Extraordinaria que emula encantamientos menores'], ['hech', 'Extraordinaria que emula hechizos'], ['ded', 'Dedicada']] },
      { k: 'e', l: 'Puntos de Construcción por magnitud (0 a 2 en encantamientos, 1 a 3 en hechizos)', v: 1 }, { k: 'g', l: 'Magnitudes del efecto mágico de la vis', v: 3 }], v => {
      const pc = v.t === 'ded' ? 7.5 : 5 + Math.max(0, ent(v.e)) * Math.max(0, ent(v.g));
      return { base: null, lineas: [linea('Coste por peón al año:', dec(pc) + ' Puntos de Construcción.'), linea('Valor frente a la vis normal:', dec(pc / 5) + ' veces (el coste ÷ 5; un peón normal cuesta 5).'),
        linea('Reserva de vis especial:', dec(pc / 5) + ' por cada 5 peones de vis (el coste de la fuente de vis dividido entre 5).')] };
    })],

  'e-enriq': () => [
    calc('Conocer los poderes de un Inánime de Virtud', [{ k: 'i', l: 'Inteligencia', v: 1 }, { k: 'c', l: 'Conocimiento Mágico', v: 3 }], v => ({ base: ent(v.i) + ent(v.c), lineas: [linea('Tirada:', 'Inteligencia + Conocimiento Mágico + dado de estrés contra un Factor de Dificultad de 9.')],
      res: t => (t >= 9 ? 'Éxito: conoce los poderes y cómo Enriquecerlo.' : 'Fracaso: no los conoce.') })),
    calc('Enriquecer un Inánime de Virtud', [{ k: 'i', l: 'Inteligencia', v: 1 }, { k: 'c', l: 'Conocimiento Mágico', v: 3 }, { k: 'a', l: 'Aura Mágica', v: 3 }, { k: 'p', l: 'Peones de vis del objeto', v: 1 },
      { k: 'o', l: 'Tipo', op: [['hierba', 'Hierba de Virtud'], ['otro', 'Gema, objeto u otro Inánime de Virtud']] }], v => {
      const tot = ent(v.i) + ent(v.c) + ent(v.a);
      return { base: null, lineas: [linea('Total de Enriquecimiento:', tot + ' (Inteligencia + Conocimiento Mágico + aura) contra el nivel de Enriquecimiento 9: ' + (tot >= 9 ? 'se consigue en una estación de trabajo mágico ininterrumpido.' : 'no llega.')),
        linea('Se pierde la vis:', 'el proceso encanta la vis del objeto (' + ent(v.p) + (ent(v.p) === 1 ? ' peón' : ' peones') + '), que ya no se puede usar como vis.'),
        v.o === 'hierba' ? linea('Duración y Virtud:', ent(v.p) + (ent(v.p) === 1 ? ' año' : ' años') + ' (un año por peón de vis); suele dar una Virtud Mayor y un Defecto Menor.')
          : linea('Duración y Virtud:', 'indefinida, mientras el objeto esté intacto; suele dar una Virtud Menor (a veces con Defectos).'),
        linea('Habilidades Sobrenaturales concedidas:', 'puntuación 3, sin poder aumentarla con experiencia.'),
        linea('Informidad:', 'el portador gana puntos como por un Efecto Constante Leve (ArM5, p. 250), y no recibe la Virtud si tiene Resistencia Mágica.')] };
    })],

  'e-elem': () => [
    calc('Un elemental: Tamaño y Características por su Poder', [{ k: 'p', l: 'Poder', v: 15 }, { k: 't', l: 'Elemento', op: TIPO }], v => {
      const p = Math.min(50, Math.max(1, ent(v.p))), fila = ELEM.filter(f => f[0] <= p).pop(), tam = tamanoElemental(p), m = magnitud(p);
      return { base: null, lineas: [linea('Tamaño:', sg(tam) + ' (Poder 1 = −18, y cada magnitud de Poder suma 3).'),
        linea('Características (de la más alta a la más baja):', fila[2] + (fila[0] === p ? '' : ' (la fila de Poder ' + fila[0] + ' de la tabla; el libro solo da de 5 en 5)')),
        linea('No pueden ser negativas:', NO_NEG[v.t] + '. Después se ajusta por el Tamaño: se resta a la Rapidez y se suma dos veces a la Fuerza.'),
        linea('Pelea y ' + (v.t === 'agua' ? 'Nadar' : 'Atletismo') + ':', m + ' (la magnitud de su Poder), compradas con sus puntos de experiencia iniciales.'),
        linea('Poder Mayor obligatorio:', PODERES[v.t] + '.'), linea('Estación:', 'casi siempre Primavera.')] };
    }, 'Todos los elementales tienen Sin Fatiga y Poder Temporal, y no usan armas ni armadura. Un elemental de Poder 15 tiene Tamaño 0.'),
    calc('Un elemental herido', [{ k: 'p', l: 'Reserva de Poder actual', v: 15 }, { k: 'h', l: 'Herida recibida', op: [[1, 'Leve (−1)'], [3, 'Media (−3)'], [5, 'Grave (−5)'], [5, 'Incapacitado (5 puntos)']] }, { k: 'n', l: 'Heridas de ese tipo', v: 1 }], v => {
      const r = Math.max(0, ent(v.p) - Number(v.h) * Math.max(0, ent(v.n)));
      return { base: null, lineas: [linea('Reserva de Poder:', r + (r === 0 ? '. A cero queda inanimado (se confunde con vis en bruto) hasta que recupere un punto.' : '. La puntuación de Poder no cambia, así que el Tamaño tampoco.')),
        nota('Cada herida arranca materia: reduce la Reserva de Poder tantos puntos como su penalización, y un Incapacitado quita 5, como un Grave. El pedazo separado contiene vis (penalización total de Heridas ÷ 5, redondeando hacia arriba).')] };
    })],

  'e-elem-tipos': () => [
    calc('Poderes de ejemplo de un elemental', [{ k: 'p', l: 'Poder', v: 15 }, { k: 'r', l: 'Reserva de Poder actual', v: 15 }, { k: 't', l: 'Elemento', op: TIPO }], v => {
      const p = Math.max(1, ent(v.p)), m = magnitud(p), L = [];
      if (v.t === 'tierra') L.push(linea('Aplastar:', 'si es al menos tan grande como su oponente, suma ' + arriba(p / 5) + ' (Poder ÷ 5, redondeando hacia arriba) a su Fuerza de Presa.'));
      else if (v.t === 'agua') L.push(linea('Ahogar:', 'engulle a un objetivo de menor Tamaño que el suyo, que hace una tirada por carencia de aire; la víctima intenta escapar cada asalto con las reglas de Presa.'));
      else if (v.t === 'aire') L.push(linea('Asfixiar:', 'en la persecución, su Atletismo es ' + arriba(p / 5) + ' (Poder ÷ 5): se compara su Rap + Atletismo con el de la víctima.'));
      else L.push(linea('Quemar:', 'daño = dado de estrés + ' + Math.max(0, ent(v.r)) + ' (la Reserva de Poder actual). La ropa inflamable da +10 de daño por asalto hasta que se apague.'),
        linea('Saltos:', (0.3 * m).toLocaleString('es-ES') + ' m (30 cm por magnitud de su Poder, que es ' + m + ') para salvar superficies ignífugas.'));
      return { base: null, lineas: L };
    })]
};

export { CALC };
