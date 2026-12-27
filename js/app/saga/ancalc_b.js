/* Calculadoras de Magia Antigua: necromancia cananea (p. 30-40). */
import { calc, linea } from './tradiciones.js';
import { tirada, avance, magnitud } from './ancalc_a.js';

const pos = n => Math.max(0, Math.floor(n));

export const CALC = {
  'b-necromancia': () => [
    tirada('Replicar un hechizo con Necromancia cananea (p. 30)', [
      { k: 'com', l: 'Comunicación', v: 0 }, { k: 'nc', l: 'Necromancia cananea', v: 1, min: 0 }, { k: 'n', l: 'Nivel del hechizo', v: 15, min: 0 }
    ], v => ({ mod: v.com + v.nc, fd: 3 * magnitud(pos(v.n)), ok: 'Replica el hechizo.', mal: 'No lo consigue.' })),
    avance('Integrar la Necromancia cananea (p. 31)', [[45, 'Magia Cananea']]),
    calc('Asistente necromante en el laboratorio (p. 31)', [
      { k: 'lab', l: 'Total de Laboratorio sin ayuda', v: 0 }, { k: 'int', l: 'Inteligencia del necromante', v: 0 }, { k: 'nc', l: 'Necromancia cananea del necromante', v: 0, min: 0 }
    ], v => ({ base: null, lineas: [linea('Total de Laboratorio con ayuda:', String(v.lab + v.int + v.nc) + ' (bono ' + (v.int + v.nc) + ').')] }),
      'Solo para inventar efectos que usen una Aprehensión.')
  ],

  'b-hechizos': () => [
    tirada('El Ob de Mot: intervenir en la conversación (pp. 32-33)', [
      { k: 'int', l: 'Inteligencia', v: 0 }, { k: 'con', l: 'Concentración', v: 0, min: 0 }
    ], v => ({ mod: v.int + v.con, fd: 12, ok: 'Puede participar.', mal: 'Solo es consciente de ella.' }), { dado: 'escrito' }),
    tirada('La Mano de Mot: dirigir al fantasma (p. 33)', [
      { k: 'des', l: 'Destreza', v: 0 }, { k: 'tit', l: 'Profesión Titiritero', v: 0, min: 0 },
      { k: 'fd', l: 'Movimiento', op: [[9, 'Preciso (una puerta, escaleras): 9'], [12, 'Muy preciso (escribir, luchar): 12']] }
    ], v => ({ mod: v.des + v.tit, fd: Number(v.fd) }), { nota: 'Solo penetra hasta Poder 19. Los movimientos generales no se tiran.' }),
    tirada('Un muerto localiza al mago (p. 32)', [
      { k: 'per', l: 'Percepción del muerto', v: 0 }
    ], v => ({ mod: v.per, fd: 6, ok: 'Sabe dónde está el mago.', mal: 'No lo localiza.' }), { dado: 'escrito', nota: 'Antes tiene que haber estado a menos de 10 km. Tirada simple.' })
  ],

  'b-muertos': () => [
    tirada('Encontrar En-Dor (pp. 34-35)', [
      { k: 'int', l: 'Inteligencia (del líder)', v: 0 }, { k: 'ca', l: 'Conocimiento de Área Canaán', v: 0, min: 0 }, { k: 'fuera', l: 'No está en la región', chk: true },
      { k: 'mie', l: 'Compañeros a menos de 5 puntos del líder', v: 0, min: 0 }, { k: 'lid', l: 'Liderazgo del líder', v: 0, min: 0 }
    ], v => {
      const b = Math.min(pos(v.mie), pos(v.lid));
      return { mod: v.int + v.ca + b, fd: v.fuera ? 21 : 18, ok: 'Localiza En-Dor.', mal: 'No la encuentra esta estación.' + (v.fuera ? ' Con pifia, cree haberla encontrado.' : ''),
        lineas: b ? [linea('Bono de grupo:', '+' + b + '.')] : [] };
    }, { nota: 'Si varios grupos la encuentran en la misma estación, llega antes la tirada mayor.' }),
    tirada('Descifrar las tablillas (p. 36)', [
      { k: 'int', l: 'Inteligencia', v: 0 }, { k: 'heb', l: 'Hebreo', v: 4, min: 0 }
    ], v => ({ mod: v.int + v.heb, fd: 18, ok: 'Las descifra: ciudades del reino de Canaán.', mal: 'No las descifra.' }), { dado: 'escrito' }),
    calc('Estudiar una secuencia de tablillas (p. 36)', [
      { k: 't', l: 'Tablillas de la secuencia (de 6)', v: 6, min: 0 }, { k: 'heb', l: 'Hebreo', v: 4, min: 0 }
    ], v => {
      const t = Math.min(6, pos(v.t));
      return { base: null, lineas: [v.heb < 4 || t < 2
        ? linea('No sirve:', v.heb < 4 ? 'hace falta Hebreo 4 o más (y haberlas descifrado).' : 'hacen falta al menos 2 tablillas.')
        : linea('Summa de Conocimiento de Área Canaán:', 'Calidad ' + (15 - 3 * (6 - t)) + ', nivel 10.')] };
    }),
    tirada('Marioneta: actuar mientras un fantasma empuja (p. 40)', [
      { k: 'int', l: 'Inteligencia', v: 0 }, { k: 'con', l: 'Concentración', v: 0, min: 0 }, { k: 't', l: 'Tamaño', v: 0 }
    ], v => ({ mod: v.int + v.con, fd: 9 - v.t, ok: 'Resiste y hace lo suyo.', mal: 'No puede hacer las dos cosas.' }),
      { dado: 'escrito', nota: 'Resistir el empuje sin hacer nada más es automático. Tirada simple.' })
  ]
};
