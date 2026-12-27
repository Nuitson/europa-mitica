/* Calculadoras de Magia Antigua: magia defixio (p. 41-53). */
import { calc, linea } from './tradiciones.js';
import { tirada, avance, aprehension, magnitud, nivelDe } from './ancalc_a.js';

const pos = n => Math.max(0, Math.floor(n));

export const CALC = {
  'c-defixio': () => [
    aprehension('Aprehensión de un culto (p. 41)', [{ k: 'dos', l: 'Defixio y fórmula del mismo culto a la vez (+3)', chk: true, v: true }], v => (v.dos ? 3 : 0)),
    tirada('Reconocer que rompe un límite hermético (p. 41)', [
      { k: 'int', l: 'Inteligencia', v: 0 }, { k: 'tm', l: 'Teoría Mágica', v: 0, min: 0 }
    ], v => ({ mod: v.int + v.tm, fd: 9, ok: 'Se da cuenta de que no necesitan Conexión Arcana.', mal: 'No lo ve.' }), { dado: 'escrito' })
  ],

  'c-integrar': () => [
    tirada('Crear una defixio (p. 43)', [
      { k: 'int', l: 'Inteligencia', v: 0 }, { k: 'cd', l: 'Conocimiento Defixio', v: 1, min: 0 },
      { k: 'ob', l: 'Cómo se describe al objetivo', v: 3, op: [[0, 'Nombre completo y Conexión Arcana: 0'], [3, 'Nombre completo: 3'], [6, 'Seudónimo o apodo: 6'], [9, 'Descripción precisa: 9'], [12, 'Desconocido todavía: 12']] },
      { k: 'que', l: 'Qué se canaliza', op: [['h', 'Hechizo'], ['me', 'Habilidad Sobrenatural Menor'], ['ma', 'Habilidad Sobrenatural Mayor']] },
      { k: 'n', l: 'Nivel del hechizo', v: 20, min: 0 }
    ], v => {
      const m = v.que === 'h' ? magnitud(pos(v.n)) : v.que === 'me' ? 4 : 7, fd = Number(v.ob) + m, mod = v.int + v.cd;
      return { mod, fd, lineas: [linea('Coste:', 'un día y ' + m + (m === 1 ? ' peón' : ' peones') + ' de vis de la Técnica o la Forma del culto.'), linea('Penetración de la defixio:', 'lo que el total pase de ' + fd + '.')],
        res: null, ok: 'Puede lanzar el efecto.', mal: 'Fallo: puede volver a intentarlo (con pifia se destruye).' };
    }, { nota: 'Contra Resistencia mágica tienen que penetrar la defixio y el efecto.' }),
    calc('Nivel de un Ritual con Duración Evento o Alcance Ilimitado (pp. 42-45)', [
      { k: 'b', l: 'Base', v: 4, min: 1 },
      { k: 'al', l: 'Alcance', v: 4, op: [[0, 'Personal'], [1, 'Toque u ocular: +1'], [2, 'Voz: +2'], [3, 'Visual: +3'], [4, 'Conexión Arcana: +4'],
        [6, 'Ilimitado: +6'], ['ic', 'Ilimitado, guía que ya pide Conexión Arcana: +2'], ['pre', 'Ilimitado antes del Avance (con Conexión Arcana): +6']] },
      { k: 'du', l: 'Duración', v: 'e', op: [[0, 'Momentánea'], [1, 'Concentración o Diámetro: +1'], [2, 'Solar: +2'], [3, 'Lunar: +3'], [4, 'Anual: +4'], ['e', 'Evento']] },
      { k: 'tras', l: 'Con Evento: duración una vez activado', op: [[0, 'Momentánea'], [1, 'Diámetro: +1'], [2, 'Solar: +2'], [3, 'Lunar: +3'], [4, 'Anual: +4']] },
      { k: 'parc', l: 'Evento imperfecto, antes del Avance (+3)', chk: true },
      { k: 'obj', l: 'Magnitudes de Objetivo, requisitos y demás', v: 2 }
    ], v => {
      const al = v.al === 'ic' ? 2 : v.al === 'pre' ? 6 : Number(v.al), ev = v.du === 'e';
      const du = ev ? 1 + Number(v.tras) + (v.parc ? 3 : 0) : Number(v.du), m = al + du + Math.floor(v.obj);
      const lineas = [linea('Nivel:', String(nivelDe(pos(v.b), Math.max(0, m))) + ' (' + m + ' magnitudes).')];
      if (ev) lineas.push(linea('Evento:', 'necesita requisito de Intellego (y la Forma de lo que haya que reconocer). No admite Concentración.'));
      if (v.al === '6' || v.al === 'ic') lineas.push(linea('Ilimitado:', 'conexiones afines que sumen +2 como mínimo (+5 si es anterior al Avance).'));
      return { base: null, lineas };
    }, 'Los dos solo caben en Rituales.'),
    avance('Integrar la magia defixio (p. 42)', [[30, 'Duración Evento'], [60, 'Alcance Ilimitado']], { nota: 'Un solo culto no debería dar más de la quinta parte (6 o 12).' }),
    tirada('Preparar el Alcance Ilimitado: mapa, estatuilla o dibujo (p. 45)', [
      { k: 'q', l: 'Qué', op: [['map', 'Mapa (Destreza + Conocimiento de Área): 6'], ['est', 'Estatuilla (Destreza + Manufactura): 9'], ['dib', 'Dibujo del Pasaje (Destreza + Manufactura): 9']] },
      { k: 'des', l: 'Destreza', v: 0 }, { k: 'hab', l: 'Habilidad', v: 0, min: 0 }, { k: 'red', l: 'Estatuilla: veces que se reduce a la mitad', v: 0, min: 0 }
    ], v => {
      const red = v.q === 'est' ? pos(v.red) : 0, fd = v.q === 'map' ? 6 : 9 + 3 * red;
      return { mod: v.des + v.hab, fd, lineas: v.q === 'est' ? [linea('Altura:', (8 / Math.pow(2, red)).toLocaleString('es-ES') + ' cm.')] : [] };
    }, { dado: 'escrito' })
  ],

  'c-encontrar': () => [
    tirada('Santuarios ctónicos (p. 52)', [
      { k: 'int', l: 'Inteligencia', v: 0 }, { k: 'cm', l: 'Conocimiento Mágico', v: 0, min: 0 },
      { k: 'fd', l: 'Para', op: [[12, 'Saber que sus templos pueden guardar defixiones: 12'], [15, 'Ubicar la región de un santuario: 15']] }
    ], v => ({ mod: v.int + v.cm, fd: Number(v.fd) }), { dado: 'escrito' })
  ]
};
