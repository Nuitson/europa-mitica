/* Calculadoras de «Magia Limítrofe» (HMRE), grupo f (cap. 7, vitkir, pp. 135-158): CALC[id de pestaña] = () => [nodos]. El Nátt-thel ya se tira en la ficha (crepusculoslim.js). */
import { calc, dec, linea } from './tradiciones.js';
import { ent, nivelDe, info, tira } from './hmcalc_a.js';

const DURA = [[15, 'una duración de más de un año (la fija el narrador)'], [12, 'anual'], [9, 'lunar'], [6, 'solar'], [3, 'de Diámetro'], [0, 'de unos momentos']];
/* efectos generales por runa: [nombre, texto(magnitud, nivel)] */
const igual = a => m => '±' + m + ' ' + a + '.';
const RUNAS_A = [['Ansuz', igual('a tiradas de Comunicación; reconoce ilusiones de sonido de nivel igual o menor')], ['Berkanan', m => '±' + 3 * m + ' a la recuperación de heridas; ±' + m + ' a Habilidades mientras esté herido.'], ['Dagaz', igual('a actividades de un día y a Envejecimiento (si la runa dura el año)')],
  ['Ehwaz', igual('montado, con Rapidez y en confianza o lealtad')], ['Fehu', igual('a ganar riqueza')], ['Gebo', igual('a influir en otros')], ['Hagalaz', (m, n) => '±' + m + ' al Daño; o granizo con Daño de dado de estrés ' + (n >= 15 ? '+ ' + (n - 15) : '− ' + (15 - n)) + '.'],
  ['Isa', (m, n) => '±' + m + ' con hielo o frío; o frío con Daño ' + Math.max(0, n - 20) + '.']];
const RUNAS_B = [['Jera', igual('a actividades anuales; inmune a enfermedades sobrenaturales de nivel igual o menor')], ['Kauno', m => '±' + m + ' con enfermedades y estando enfermo; ±' + 3 * m + ' a recuperarse de enfermedad.'], ['Laguz', igual('sumergido o flotando')],
  ['Mannaz', igual('con Destreza (no Ataque) y al trabajar con otros')], ['Naudiz', (m, n) => '±' + m + ' en gran necesidad o al reintentar; retrasa o enlaza efectos de nivel ' + n + ' o menos.'], ['Ingwaz', igual('en asuntos de familia u hogar')],
  ['Othila', igual('con una herramienta o reliquia concreta')], ['Perth', (m, n) => '±' + m + ' al puro azar y a los dados de pifia; disipa efectos de nivel ' + Math.floor(n / 2) + ' o menos.'], ['Raido', igual('de viaje, con Vitalidad y a la Iniciativa')], ['Sowilo', igual('de Percepción; ve a través de ilusiones de nivel igual o menor')]];
const RUNAS_C = [['Tiwaz', m => '±' + m + ' a emociones positivas y a Ataque o Defensa; +1 a la Confianza si no pasa de ' + (m - 3) + '.'], ['Thurisaz', (m, n) => '±' + m + ' a pasiones negativas; o reduce el Poder en ' + Math.max(0, n - 10) + '.'],
  ['Uruz', (m, n) => '±' + m + ' con Fuerza y a la Carga; inmune a efectos mentales de nivel menor que ' + n + '.'], ['Wunjo', m => '±' + m + ' con Presencia; o reduce en ' + 3 * m + ' las penalizaciones por heridas y fatiga.'],
  ['Ihwaz', (m, n) => '±' + m + ' con Inteligencia; siente seres de Poder ' + n + ' o menos; invoca uno de Poder ' + Math.max(0, n - 10) + ' o menos.'], ['Algiz', (m, n) => '±' + m + ' al Aguante; aleja seres de Poder ' + n + ' o menos (según la runa secundaria).']];
export const RUNAS = RUNAS_A.concat(RUNAS_B, RUNAS_C);   // (el efecto general de cada runa: magiapropia.js)
const runas = L => () => [calc('Efecto general de una runa', [{ k: 'r', l: 'Runa', op: L.map((r, i) => [i, r[0]]) }, { k: 'n', l: 'Nivel del efecto', v: 20, min: 0 }], v => {
  const n = ent(v.n), m = Math.ceil(n / 5);
  return info([linea('Magnitud ' + m + ':', L[Number(v.r)][1](m, n))]);
}, 'Los bonos de runas no se acumulan: vale el mayor.')];

export const CALC = {
  'f-vitkir': () => [
    calc('Sacrificio de Odín (pp. 138-139)', [{ k: 'i', l: 'Inteligencia', v: 3 }, { k: 'c', l: 'Concentración', v: 3, min: 0 }, { k: 'a', l: 'Aura mágica (bono o penalización)', v: 0 }, { k: 'p', l: 'Peones de vis en la poción de Odín (+1 cada uno)', v: 0, min: 0 }], v =>
      tira(v.i + v.c + v.a + ent(v.p), 24, 'Gana el Don, abre las runas o gana otra Virtud Mayor.', 'No lo consigue.'), 'Antes, nueve días colgado sin comer, beber ni respirar, con una herida media. Una sola vez en la vida.'),
    calc('Runas de corta duración (pp. 138-140)', [{ k: 'x', l: 'Peones de vis y Confianza gastados (+1 cada uno)', v: 0, min: 0 }], v => ({ base: ent(v.x), pifia: 0,
      res: t => 'Duración ' + DURA.find(d => t >= d[0])[1] + '.', lineas: [linea('Tabla:', '0 momentos · 3 Diámetros · 6 soles · 9 lunas · 12 años · 15 sin fijar.')] }), 'La tira el narrador en secreto, sin pifia. El Nátt-thel se tira en la ficha, en «Reglas varias».'),
  ],
  'f-magia': () => [
    calc('Abrir las runas (p. 140)', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 'm', l: 'Magia Rúnica', v: 4, min: 0 }, { k: 'r', l: 'Runa más baja', v: 2, min: 0 }, { k: 'a', l: 'Aura', v: 0 }], v =>
      info([linea('Total de Apertura:', String(v.i + v.m + v.r + v.a) + ' (solo importa si ya tiene Habilidades; compáralo en «Reglas comunes»).')])),
    calc('Inventar runas escritas (pp. 141-142)', [{ k: 'r', l: 'Runa más baja', v: 6, min: 0 }, { k: 'i', l: 'Inteligencia', v: 2 }, { k: 'm', l: 'Magia Rúnica', v: 4, min: 0 }, { k: 'a', l: 'Aura', v: 0 }, { k: 'mes', l: 'Solo dedica un mes', chk: true }], v => {
      const t = v.r + v.i + v.m + v.a;
      return info([linea('Total de Laboratorio:', String(t)), linea('Niveles de runas escritas:', String(Math.max(0, Math.floor(v.mes ? t / 3 : t))))]);
    }),
    calc('Nivel de un efecto (p. 142)', [{ k: 'b', l: 'Nivel hermético equivalente', v: 15, min: 0 }], v => info([linea('Nivel rúnico:', String(nivelDe(ent(v.b, 0, 1000), 4)) + ' (+4 magnitudes).')]), 'Regla general para parámetros inusuales.'),
    calc('Lanzar un hechizo rúnico (pp. 142-143)', [{ k: 'v', l: 'Vitalidad', v: 1 }, { k: 'r', l: 'Runa más baja', v: 8, min: 0 }, { k: 'a', l: 'Aura', v: 0 }, { k: 'n', l: 'Nivel de la runa escrita', v: 15, min: 0 },
      { k: 'no', l: 'Nombre', op: [[0, 'Escrito'], [-2, 'Oculto (−2)'], [-5, 'Sin nombre (−5)']] }, { k: 'de', l: 'Descripción', op: [[0, 'Escrita'], [-5, 'Oculta (−5)'], [-10, 'Sin descripción (−10)']] },
      { k: 'ex', l: 'Esfuerzo extra (+1, el doble de tiempo)', chk: true }, { k: 'en', l: 'Énfasis (+1)', chk: true }, { k: 'do', l: 'Runa dominada (penalizaciones a la mitad, −3 dados de pifia)', chk: true }, { k: 'df', l: 'Deficiencia en una de las runas (÷ 2)', chk: true },
      { k: 'vis', l: 'Peones de vis (+2 cada uno)', v: 0, min: 0 }, { k: 'p', l: 'Bono de Penetración', v: 0, min: 0 }], v => {
      const vis = Math.min(ent(v.vis), ent(v.r)), pen = (Number(v.no) + Number(v.de)) / (v.do ? 2 : 1), mod = pen + (v.ex ? 1 : 0) + (v.en ? 1 : 0) + 2 * vis, base = v.v + v.r + v.a + mod, n = ent(v.n), d = v.df ? 2 : 1;
      const pifia = v.do ? Math.max(1, 1 + vis - 3) : 1 + vis;
      return { base, pifia, res: t => { const x = t / d; return (d > 1 ? 'Total ' + dec(x) + '. ' : '') + (x >= n ? 'Sale sin Fatiga. Penetración: ' + dec(x - n + v.p) + '.' : n - x <= 10 ? 'Sale y pierde 1 nivel de Fatiga.' : 'No sale y pierde 1 nivel de Fatiga.'); },
        lineas: [linea('Sin el dado:', dec(base) + (v.df ? ', a la mitad' : '') + ' contra ' + n + '.'), linea('Dados de pifia:', String(pifia))] };
    }, 'Con énfasis no se puede ocultar el propósito. Los peones no pasan de la puntuación en la runa.'),
    calc('Ocultar las runas sin penalización (p. 143)', [{ k: 'd', l: 'Destreza', v: 1 }, { k: 'm', l: 'Manofactura: runas', v: 3, min: 0 }, { k: 's', l: 'Dado simple', v: 0, min: 0 }], v =>
      info([linea('Total:', v.s > 0 ? dec(v.d + v.m + v.s) + (v.d + v.m + v.s >= 6 ? ': ocultas; ese total se usa para descifrarlas.' : ': no lo logra.') : 'falta el dado simple (hace falta ' + dec(Math.max(1, 6 - v.d - v.m)) + ').')]), 'Tarda el doble.'),
  ],
  'f-runas-a': runas(RUNAS_A),
  'f-runas-b': runas(RUNAS_B),
  'f-runas-c': runas(RUNAS_C),
};
