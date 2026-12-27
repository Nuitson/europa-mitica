/* Calculadoras de Magia Antigua: las Hespérides (p. 89-102). */
import { calc, linea, sg } from './tradiciones.js';
import { tirada } from './ancalc_a.js';

const pos = n => Math.max(0, Math.floor(n));

export const CALC = {
  'g-coordenadas': () => [
    tirada('Observar las estrellas fijas (p. 91)', [
      { k: 'int', l: 'Inteligencia', v: 0 }, { k: 'al', l: 'Artes Liberales', v: 0, min: 0 },
      { k: 'tab', l: 'Cálculos', op: [['no', 'Sin tablas: 4 horas'], ['pr', 'Tablas Prácticas: 2 horas'], ['or', 'Tablas originales (+1): 1 hora']] },
      { k: 'reloj', l: 'Reloj sobrenaturalmente exacto', chk: true }
    ], v => ({ mod: v.int + v.al + (v.tab === 'or' ? 1 : 0), fd: 15, ok: 'Observación precisa.', mal: 'Observación imprecisa.',
      lineas: [linea('Tiempo:', (v.reloj ? 2 : 4) + ' horas de cielo claro y ' + (v.tab === 'no' ? 4 : v.tab === 'pr' ? 2 : 1) + ' de cálculo.')] }),
      { dado: 'escrito', nota: 'Hay que conocer el conjunto de estrellas fijas del origen.' }),
    tirada('Investigar las Islas Púrpuras (pp. 91-92)', [
      { k: 'q', l: 'Fuente', op: [['pli', 'Plinio (Inteligencia + Artes Liberales): 6'], ['hes', 'Hesíodo (Inteligencia + Conocimiento Mágico): 9'], ['her', 'Heracles y Ladón (Conocimiento Mágico): 12']] },
      { k: 'int', l: 'Inteligencia', v: 0 }, { k: 'hab', l: 'Habilidad', v: 0, min: 0 }
    ], v => ({ mod: v.int + v.hab, fd: v.q === 'pli' ? 6 : v.q === 'hes' ? 9 : 12, ok: 'Obtiene la información.', mal: 'No la obtiene.' }), { dado: 'escrito' })
  ],

  'g-jardin': () => [
    calc('Serpiente-dríada según sus cabezas (pp. 99 y 102)', [{ k: 'c', l: 'Cabezas (floraciones)', v: 30, min: 0 }], v => {
      const c = Math.min(100, pos(v.c)), d5 = Math.floor(c / 5), d10 = Math.floor(c / 10), d30 = Math.floor(c / 30);
      return { base: null, lineas: [linea('Poder Mágico:', String(5 + d5) + '. Aguante: ' + sg(d5) + '.'),
        linea('Tamaño:', sg(-4 + d10) + '. Confianza: ' + Math.min(3, 1 + d10) + '. Daño del mordisco: ' + sg(-7 + 2 * d10) + '.'),
        linea('Fuerza:', 'cuerpo ' + sg(Math.min(6, -2 + d10)) + '; cabezas +' + Math.floor(c / 20) + ' sobre su Fuerza.'),
        linea('Inteligencia, Percepción, Destreza y Vitalidad:', 'Int ' + sg(2 + d30) + ', Per ' + sg(2 + d30) + ', Des ' + sg(2 + d30) + ', Vit ' + sg(d30) + '.'),
        linea('Ver de Ladón:', c >= 60 ? 'sí.' : 'desde la cabeza 60.')] };
    }, 'Una cabeza por floración, hasta 100.'),
    tirada('Venenos y peligros del Jardín (pp. 98-101)', [
      { k: 'q', l: 'Qué', op: [['dor', 'Jabalina o palo de Erytheia (Vitalidad): 12'], ['gra', 'Arco o tabona de Héspera (Vitalidad): 9'], ['exa', 'Reconocer el cáncer de la sangre de Ladón (Inteligencia + Medicina): 12'],
        ['qui', 'Extirparlo (Destreza + Quirurgía): 6']] },
      { k: 'c', l: 'Característica', v: 0 }, { k: 'hab', l: 'Habilidad', v: 0, min: 0 }
    ], v => {
      const F = { dor: [12, 'Resiste.', 'Se duerme tras un asalto.'], gra: [9, 'Resiste.', 'Herida grave.'], exa: [12, 'Lo reconoce.', 'No lo ve.'], qui: [6, 'Lo extirpa (Herida leve).', 'No lo consigue.'] }[v.q];
      return { mod: v.c + (v.q === 'exa' || v.q === 'qui' ? v.hab : 0), fd: F[0], ok: F[1], mal: F[2] };
    }, { dado: 'escrito' })
  ]
};
