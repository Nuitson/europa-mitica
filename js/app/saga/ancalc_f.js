/* Calculadoras de Magia Antigua: el legado de Herón de Alejandría (p. 75-88). */
import { calc, linea, dec } from './tradiciones.js';
import { tirada, avance, magnitud } from './ancalc_a.js';

const pos = n => Math.max(0, Math.floor(n));
const TAM = [[-3, 'Como una carreta o un bote: −3'], [0, 'Tamaño humano'], [3, 'Fácil de llevar: +3'], [6, 'De una mano: +6']];
const nivelMec = v => Math.max(3, 3 * magnitud(pos(v.n)) + Number(v.tam) - (v.lento ? 3 : 0));
const CAMPOS_MEC = [{ k: 'n', l: 'Nivel del efecto (con usos, Penetración…)', v: 33, min: 0 }, { k: 'tam', l: 'Tamaño', v: 0, op: TAM }, { k: 'lento', l: 'Tarda en usarse (−3)', chk: true }];
const HMH = [{ k: 'int', l: 'Inteligencia', v: 0 }, { k: 'hmh', l: 'Mecánica de Herón', v: 1, min: 0 }, { k: 'phi', l: 'Philosophiae', v: 0, min: 0 },
  { k: 'al', l: 'Artes Liberales', v: 0, min: 0 }, { k: 'aura', l: 'Aura', v: 0 }, { k: 'otr', l: 'Otros bonos', v: 0 }];
const total = v => v.int + v.hmh + Math.min(v.phi, v.al) + v.aura + v.otr;

export const CALC = {
  'f-mecanica': () => [
    tirada('Construir una Mecánica (p. 77)', [...HMH, ...CAMPOS_MEC], v => {
      const n = nivelMec(v);
      return { mod: total(v), fd: n, ok: 'La construye.', mal: 'No puede construirla (si falla la experimentación, pierde la mitad de los materiales).',
        lineas: [linea('Nivel de creación:', n + ' (3 × magnitud ' + magnitud(pos(v.n)) + ' y modificadores).'), linea('Coste:', dec(n / 3) + ' libras míticas (1 por cada 3 puntos).')] };
    }, { dado: 'no', excede: true, nota: 'Sin vis; efectos Creo, Rego, Perdo o Muto de Auram, Aquam, Ignem, Mentem o Terram, hasta Alcance Voz. Una por estación.' }),
    tirada('Alterar una Mecánica (p. 77)', [...HMH, ...CAMPOS_MEC, { k: 'ant', l: 'Nivel del efecto que tiene ahora', v: 33, min: 0 }], v => {
      if (v.n > v.ant) return { mod: total(v), fd: nivelMec(v), lineas: [linea('No se puede:', 'el efecto nuevo no puede ser de nivel mayor que el actual.')] };
      return { mod: total(v), fd: nivelMec(v), ok: 'Cambia el efecto.', mal: 'No cambia; se pierden la libra y el tiempo (con pifia se destruye).', lineas: [linea('Coste:', '1 libra mítica y una semana. Misma Técnica y Forma.')] };
    }),
    tirada('Estudiar y comprender una Mecánica (p. 76)', [
      { k: 'lab', l: 'Total de Laboratorio de Intellego Vim', v: 0 }, { k: 'n', l: 'Nivel del efecto', v: 30, min: 0 }
    ], v => ({ mod: v.lab, fd: pos(v.n), ok: 'La entiende (y quizá dé Aprehensión).', mal: 'No la entiende.',
      lineas: [linea('Bono para inventar un objeto que la imite:', '+' + magnitud(pos(v.n)) + '.')] }), { excede: true }),
    calc('Simulacro y Ánima: poder y coste (p. 78)', [
      { k: 't', l: 'Tamaño', v: 0 }, { k: 'mat', l: 'Puntos base del material', v: 5, min: 0 }, { k: 'phi', l: 'Philosophiae', v: 0, min: 0 }, { k: 'al', l: 'Artes Liberales', v: 0, min: 0 },
      { k: 'int', l: 'Inteligencia', v: 0 }, { k: 'hmh', l: 'Mecánica de Herón', v: 1, min: 0 }
    ], v => {
      const p = Math.max(0, v.t + v.mat + Math.min(v.phi, v.al)), porEst = v.int + v.hmh;
      return { base: null, lineas: [linea('Poder Mágico del Ánima:', p + ' (hasta; también es su Resistencia mágica).'), linea('Coste:', p + ' libras míticas.'),
        linea('Construcción:', porEst > 0 ? Math.ceil(p / porEst) + ' estaciones (' + porEst + (porEst === 1 ? ' punto' : ' puntos') + ' por estación).' : 'no avanza.'), linea('Nivel de despertar:', String(9 + magnitud(p)) + '.')] };
    }),
    tirada('Despertar el Ánima (p. 78)', [...HMH, { k: 'p', l: 'Poder Mágico del Ánima', v: 5, min: 0 }, { k: 'est', l: 'Estaciones anteriores (+1 cada una)', v: 0, min: 0 }], v => ({
      mod: total(v) + pos(v.est), fd: 9 + magnitud(pos(v.p)), ok: 'El Ánima despierta: ' + magnitud(pos(v.p)) + ' puntos para ajustar sus características.', mal: 'Puede seguir otra estación con +1 más.'
    }), { dado: 'no', excede: true, nota: 'Interrumpir el trabajo destruye el objeto.' }),
    avance('Integrar la Mecánica de Herón (p. 79)', [[45, 'Objeto mutable'], [45, 'Objeto despierto, sin el Objeto mutable'], [30, 'Objeto despierto, con el Objeto mutable'], [45, 'Objeto mutable sin la Virtud']],
      { nota: 'El libro escribe «más de» 45 o 30, como cifras sugeridas.' }),
    calc('Cambiar un Objeto mutable (p. 79)', [
      { k: 'ant', l: 'Nivel actual del objeto (con el +10)', v: 40, min: 0 }, { k: 'n', l: 'Nivel del efecto nuevo, sin el +10', v: 30, min: 0 }
    ], v => ({ base: null, lineas: [linea('Nivel final:', pos(v.n) + 10 + (pos(v.n) + 10 <= v.ant ? ': se puede (una semana y 1 peón de vis Vim; misma Técnica y Forma).' : ': no cabe.'))] }))
  ],

  'f-legado': () => [
    calc('Objeto despierto (p. 80)', [
      { k: 'mat', l: 'Puntos base del material', v: 5, min: 0 }, { k: 'tm', l: 'Teoría Mágica', v: 0, min: 0 }, { k: 'tam', l: 'Tamaño', v: 0 },
      { k: 'ab', l: 'Peones para abrir el objeto', v: 0, min: 0 }, { k: 'te', l: 'Creo', v: 0, min: 0 }, { k: 'fo', l: 'Forma', v: 0, min: 0 },
      { k: 'int', l: 'Inteligencia', v: 0 }, { k: 'aura', l: 'Aura', v: 0 }
    ], v => {
      const p = pos(v.mat) + pos(v.tm), n = Math.max(0, p + 5 * Math.floor(v.tam)), t = v.te + v.fo + v.int + v.tm + v.aura;
      return { base: null, lineas: [linea('Poder Mágico:', 'hasta ' + p + ' (también es su Resistencia mágica).'), linea('Nivel a alcanzar:', n + ' (Poder + Tamaño × 5).'),
        linea('Total de Laboratorio:', String(t) + '.'), linea('Estaciones:', t > n ? String(Math.max(1, Math.ceil(n / (t - n)))) + ' seguidas.' : 'no llega: el total tiene que superar el nivel.'),
        linea('Vis:', pos(v.ab) + ' de Vim para abrirlo y ' + p + ' de Creo o de la Forma.'), linea('Coste material:', pos(v.mat) + ' libras míticas.')] };
    })
  ],

  'f-objetos': () => [
    tirada('Resistir los ingenios de Herón (pp. 81-82)', [
      { k: 'q', l: 'Ante', op: [['tro', 'La Trompeta del Teurgo: poder actuar'], ['eol', 'La Eolípila: apartarse (rasgo, como Impaciente)']] }, { k: 'c', l: 'Rasgo o característica', v: 0 }
    ], v => ({ mod: v.c, fd: 9, ok: v.q === 'tro' ? 'Actúa con normalidad.' : 'Se aparta.',
      mal: v.q === 'tro' ? 'No actúa el siguiente asalto; en cada asalto, tirada simple de Vitalidad contra 9 (si esta pifió, queda inconsciente).' : 'Sigue mirando.' }))
  ],

  'f-serapis': () => [
    tirada('Peligros del templo de Serapis (p. 86)', [
      { k: 'q', l: 'Qué', op: [['pue', 'La puerta (Rapidez − Carga): 9'], ['ago', 'Agonía de la muerte (Vitalidad): 12'], ['fue', 'Parar un ataque redirigido (Fuerza): 6'], ['pre', 'Abortar un hechizo redirigido (Precisión): 6']] },
      { k: 'c', l: 'Característica o total', v: 0 }, { k: 'car', l: 'Carga (solo la puerta)', v: 0, min: 0 }
    ], v => ({ mod: v.c - (v.q === 'pue' ? v.car : 0), fd: v.q === 'pue' ? 9 : v.q === 'ago' ? 12 : 6, ok: 'Se libra.',
      mal: v.q === 'pue' ? 'Golpe de +15 de daño.' : v.q === 'ago' ? 'Sigue retorciéndose.' : 'El ataque se comprueba contra el nuevo objetivo.' })),
    tirada('Refutar, de Hipatia (p. 86)', [
      { k: 'res', l: 'Reserva de Poder actual', v: 25, min: 0 }, { k: 'n', l: 'Nivel del efecto', v: 30, min: 0 }
    ], v => ({ mod: pos(v.res), fd: pos(v.n), ok: 'Lo anula.', mal: 'No puede anularlo.' }), { nota: 'Efectos Creo, Rego, Perdo o Muto, o de Auram, Aquam, Ignem, Mentem o Terram. Cuesta 1 punto.' })
  ]
};
