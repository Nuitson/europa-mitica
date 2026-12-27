/* Calculadoras de Magia Antigua: magia rúnica (p. 133-143). */
import { calc, linea, sg } from './tradiciones.js';
import { tirada, avance, nivelDe } from './ancalc_a.js';

const pos = n => Math.max(0, Math.floor(n));

export const CALC = {
  'i-norte': () => [avance('Integrar la magia rúnica (p. 138)', [[45, 'Magia Rúnica Hermética']])],

  'i-runica': () => [
    tirada('Lanzar inscribiendo runas (pp. 140-141)', [
      { k: 't', l: 'Total de Lanzamiento', v: 0 },
      { k: 'nom', l: 'Nombre', op: [[0, 'Grabado'], [-2, 'Oculto: −2'], [-5, 'Sin nombre: −5']] },
      { k: 'des', l: 'Descripción', op: [[0, 'Grabada'], [-5, 'Oculta: −5'], [-10, 'Sin descripción: −10']] },
      { k: 'enf', l: 'Énfasis (+1)', chk: true }, { k: 'esf', l: 'Esfuerzo extra (+1, doble de tiempo)', chk: true }, { k: 'dis', l: 'Disfrazada con éxito (sin penalizaciones)', chk: true }
    ], v => {
      const pen = v.dis ? 0 : Number(v.nom) + Number(v.des), bon = (v.enf ? 1 : 0) + (v.esf ? 1 : 0);
      return { mod: v.t + pen + bon, lineas: [linea('Modificador de la inscripción:', sg(pen + bon) + '.')] };
    }, { nota: 'El texto da −10 a las runas simples sin nombre; la tabla los separa (aquí se suman, como en la tabla).' }),
    tirada('Disfrazar la escritura (pp. 140-141)', [{ k: 'des', l: 'Destreza', v: 0 }, { k: 'man', l: 'Manufactura', v: 0, min: 0 }],
      v => ({ mod: v.des + v.man, fd: 15, ok: 'Sin penalizaciones.', mal: 'Cancela el hechizo y graba de nuevo en otro objeto.' }), { dado: 'escrito', nota: 'Dado simple.' }),
    calc('Nivel con Duración Runa y Objetivo Inscripción (p. 140)', [
      { k: 'b', l: 'Base', v: 4, min: 1 }, { k: 'al', l: 'Alcance', v: 1, op: [[0, 'Personal'], [1, 'Toque: +1']] }, { k: 'x', l: 'Otras magnitudes', v: 0 }
    ], v => ({ base: null, lineas: [linea('Nivel:', String(nivelDe(pos(v.b), Math.max(0, Number(v.al) + 3 + Math.floor(v.x)))) + ' (Runa +3, Inscripción como Individuo).'),
      linea('Informidad:', '1 punto al objetivo, siempre.')] }), 'Solo penetra si apunta a un ser con Resistencia mágica.'),
    tirada('Grabar el nombre: Conexión Arcana (p. 141)', [{ k: 't', l: 'Total de Lanzamiento', v: 0 }],
      v => ({ mod: v.t, res: t => (t > 0 ? 'El objeto queda como Conexión Arcana.' : 'No lo consigue.') }), { nota: 'Vale cualquier resultado positivo sin pifia.' }),
    tirada('Herida curada con runas que se quitan antes de tiempo (p. 141)', [
      { k: 'rec', l: 'Total de recuperación (sin dado)', v: 0 }, { k: 'mej', l: 'Factor de mejoría (ArM5 p. 264)', v: 0, min: 0 }, { k: 'est', l: 'Factor de estabilidad', v: 0, min: 0 }
    ], v => ({ mod: v.rec, res: t => (t >= v.mej ? 'La herida queda curada.' : t >= v.est ? 'La herida se mantiene.' : 'La herida empeora un grado.') }))
  ]
};
