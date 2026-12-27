/* Calculadoras de Magia Antigua: magia Grigori (p. 65-74). */
import { linea } from './tradiciones.js';
import { tirada, avance } from './ancalc_a.js';

const pos = n => Math.max(0, Math.floor(n));
const punt = xp => Math.floor((Math.sqrt(1 + 8 * xp / 5) - 1) / 2);

export const CALC = {
  'e-secretos': () => [
    avance('Avances Grigori (p. 67)', [[45, 'Legado (virtud hermética)'], [60, 'Romper el Límite de la Vis']],
      { extra: 'Estaciones con un Secreto o Legado (+1 cada una)' }),
    tirada('Consulta de biblioteca (p. 68)', [
      { k: 'int', l: 'Inteligencia', v: 0 }, { k: 'al', l: 'Artes Liberales', v: 1, min: 0 }, { k: 'xp', l: 'Px propios en la Habilidad', v: 0, min: 0 },
      { k: 'tmp', l: 'Px temporales (suma de Calidades leídas)', v: 0, min: 0 }, { k: 'fd', l: 'Factor de Dificultad de la pregunta', v: 18, min: 0 }
    ], v => {
      const hab = punt(pos(v.xp) + pos(v.tmp));
      return { mod: v.int + hab, fd: Math.floor(v.fd), ok: 'Encuentra la respuesta.', mal: 'Aún no; puede seguir otra estación. Con pifia, respuesta equivocada.',
        lineas: [linea('Libros por estación:', String(Math.max(0, v.int + v.al)) + ' como mucho.'), linea('Habilidad con los px temporales:', String(hab) + '.')] };
    }, { nota: 'Los px temporales se pierden tras cuatro estaciones sin consultar o al hacer otro trabajo, salvo que haya preparado notas (una estación).' })
  ]
};
