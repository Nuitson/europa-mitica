/* Calculadoras de «Aprendices», grupo c (cap. 4, Pueritia, pp. 23-36): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   Buscar un aprendiz, Abrir las Artes, enseñar una Virtud hermética, el Don en el trato y las cantationes. */
import { calc, dec, linea, sg } from './tradiciones.js';

const pos = n => Math.max(0, Math.floor(n));
const DON = [[0, 'Sin el Don, silencioso o cubierto por la Parma: 0'], [3, 'El Don: −3'], [6, 'Don estridente: −6']];
const VIRT = [[0, '—'], [10, 'de Virtud menor'], [30, 'de Virtud mayor']];
const tirada = (base, fd, si, no, lineas) => ({ base, pifia: 1, res: t => (t >= fd ? si : no), lineas: [...(lineas || []), linea('Sin el dado:', sg(base) + ' contra ' + fd + '.')] });

export const CALC = {
  'c-encontrar': () => [
    calc('Pasar la estación buscando un aprendiz (p. 25)', [{ k: 'p', l: 'Percepción', v: 1 },
      { k: 'fd', l: 'Dificultad de partida', op: [[12, 'La normal: 12'], [9, 'Opcional (p. 16): 9'], [6, 'El Don siempre se hereda (p. 16): 6']], v: 12 },
      { k: 'j', l: 'Ayudantes jugadores con éxito (−3 cada uno)', v: 0, min: 0 }, { k: 'n', l: 'Ayudantes del director con éxito (−1 cada uno)', v: 0, min: 0 }], v => {
      const fd = Math.max(0, Number(v.fd) - 3 * pos(v.j) - pos(v.n));
      return tirada(v.p, fd, 'Encuentra un niño con el Don.', 'No encuentra a nadie.', [linea('Dificultad:', String(fd))]);
    }, 'Cada ayudante dedica la estación y tira Característica + Habilidad contra 12.'),
  ],
  'c-artes': () => [
    calc('Abrir las Artes con Habilidades sobrenaturales (pp. 26-27)', [
      ...[1, 2, 3].flatMap(i => [{ k: 't' + i, l: 'Don sobrenatural ' + i, op: VIRT, v: i === 1 ? 30 : i === 2 ? 10 : 0 }, { k: 's' + i, l: 'Puntuación de la Habilidad ' + i + ' (0 si no tiene)', v: i === 2 ? 3 : 0, min: 0 }]),
      { k: 'lab', l: 'Total de Laboratorio de Intellego Vim del parens', v: 45, min: 0 }], v => {
      const n = [1, 2, 3].reduce((a, i) => a + Math.max(Number(v['t' + i]), 5 * Math.max(0, v['s' + i])), 0);
      return { base: null, lineas: [linea('Total necesario:', dec(n) + ' para abrir las Artes (se pierden las Habilidades); ' + dec(2 * n) + ' para conservarlas.'),
        linea('Con ' + v.lab + ':', v.lab < n ? 'no puede abrirlas.' : n && v.lab >= 2 * n ? 'las abre y puede conservarlas.' : 'las abre' + (n ? ', perdiendo las Habilidades.' : '.'))] };
    }, 'Ejemplo (p. 26): Inmunidad mayor (30) y Zahorí 3 (15), 45.'),
  ],
  'c-virtudes': () => [
    calc('Enseñar una Virtud hermética (pp. 29-30)', [
      { k: 'c', l: 'Comunicación del parens', v: 1 }, { k: 'e', l: 'Enseñanza', v: 3, min: 0 }, { k: 'b', l: 'Otros bonos de enseñanza', v: 0 },
      { k: 'df', l: 'Defecto hermético que va incluido', op: [[0, 'Ninguno'], [3, 'Menor: +3'], [9, 'Mayor: +9']], v: 0 },
      { k: 'don', l: 'Penalización por el Don', op: DON, v: 0 },
      { k: 'v', l: 'Virtud que se enseña', op: [[15, 'Menor: 15'], [21, 'Mayor: 21']], v: 15 },
      { k: 'm', l: 'Virtudes herméticas menores que ya tiene', v: 0, min: 0 }, { k: 'M', l: 'Virtudes herméticas mayores que ya tiene', v: 0, min: 0 }], v => {
      const q = v.c + v.e + 3 + 6 + v.b + Number(v.df) - Number(v.don), obj = Number(v.v) + 3 * pos(v.m) + 9 * pos(v.M);
      return { base: null, lineas: [linea('Calidad de la Fuente:', dec(q) + ' (Comunicación + Enseñanza + 3, +6 por ser uno a uno).'), linea('Nivel Objetivo:', String(obj)),
        linea('Resultado:', q >= obj ? 'la aprende en una estación.' : 'no llega: faltan ' + dec(obj - q) + '.')] };
    }, 'El maestro solo enseña Virtudes y Defectos que tenga. La virtud de la casa, gratis, pide diez estaciones a solas con el parens (p. 30).'),
  ],
  'c-estudio': () => [
    calc('El Don en el trato entre maestro y alumno (p. 32)', [{ k: 'm', l: 'El maestro', op: DON, v: 3 }, { k: 'a', l: 'El alumno', op: DON, v: 3 }], v => {
      const t = Number(v.m) + Number(v.a);
      return { base: null, lineas: [linea('Penalización:', (t ? '−' + t : '0') + ' a la Calidad de la Fuente y a los totales de trato.')] };
    }, 'La Parma Mágica compartida la anula.'),
  ],
  'c-cantationes': () => [
    calc('Hechizos que aprende en una estación (p. 33)', [{ k: 'p', l: 'Mejor Total de Laboratorio del parens', v: 40, min: 0 }, { k: 't', l: 'Total de Laboratorio del parens en esa Técnica y Forma', v: 25, min: 0 }], v =>
      ({ base: null, lineas: [linea('En la estación:', dec(Math.max(0, v.p)) + ' niveles de hechizo.'), linea('Nivel máximo de uno de esa Técnica y Forma:', dec(Math.max(0, v.t)))] }),
    'La traducción dice «número de hechizos»; son niveles (ArM5 p. 151).'),
    calc('Lanzar una cantatio (p. 34)', [{ k: 'b', l: 'Total de Lanzamiento sin el dado', v: 4 }, { k: 'n', l: 'Nivel del hechizo', v: 5, min: 0 }], v =>
      ({ base: v.b, pifia: 1, res: t => (t >= v.n ? 'Sale sin cansancio.' : v.n - t <= 10 ? 'Sale, pero pierde un nivel de Fatiga.' : 'Falla.'),
        lineas: [linea('Sin el dado:', (sg(v.b) || '0') + ' contra nivel ' + v.n + '.'), linea('Falla si el total baja de:', String(v.n - 10))] })),
    calc('Convertir un espontáneo en cantatio (opcional, p. 35)', [{ k: 'n', l: 'Nivel del hechizo', v: 5, min: 0 }, { k: 'u', l: 'Veces que lo ha usado', v: 3, min: 0 }], v => {
      const n = pos(v.n), u = pos(v.u);
      return { base: null, lineas: [linea('Coste:', n + ' puntos de experiencia de aventura.'), linea('Usos:', u >= n ? 'suficientes.' : 'faltan ' + (n - u) + '.')] };
    }),
  ],
};
