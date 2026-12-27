/* Calculadoras de «Magia Rival», grupo a (amazonas; con las reglas generales del libro): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   `ent`, `pos`, `magnitudes` y `nivelCon` las usan también rvcalc_b, rvcalc_c y rvcalc_d. */
import { h } from '../base.js';
import { calc, linea, sg } from './tradiciones.js';
import { sube, baja } from './hechizoregla.js';
import { conSimple } from './tmcalc_a.js';
import { tiraExtraordinaria } from './labasist.js';

export const ent = n => Math.floor(Number(n) || 0);
export const pos = n => Math.max(0, ent(n));
const div = (n, d) => Math.ceil(pos(n) / d);
/* magnitudes de un nivel (ArM5): hasta 5, una; después, una por cada 5 */
export const magnitudes = nivel => div(nivel, 5);
/* nivel base subido (o bajado) k magnitudes; k acotado para que un número desmesurado no cuelgue la página */
export const nivelCon = (base, k) => (k >= 0 ? sube(Math.max(1, ent(base)), Math.min(ent(k), 100)) : baja(Math.max(1, ent(base)), Math.min(-ent(k), 100)));

const ALC = ['Personal', 'Hermana', 'Prima', 'Extraño a Visual', 'Extraño no Visual'];
const DUR = ['Momentáneo', 'Intercambio', 'Hora', 'Día', 'Mes'];
const CONSONANTES = [['Api', 2, 2], ['Kardia', 1, 3], ['Nux', 3, 2], ['Soma', 3, 0], ['Zoi', 2, 2]];
const FD_ALCANCE = [0, 3, 6, 9, 15];
const opciones = lista => lista.map((x, i) => [i, x]);

export const CALC = {
  'a-reglas': () => [
    calc('Abrir el Don de quien ya tiene poderes', [
      { k: 's', l: 'Suma de Habilidades sobrenaturales y Artes del aprendiz', v: 6, min: 0 }, { k: 'ab', l: 'El Don ya está abierto por otra tradición (+12)', chk: true }, { k: 't', l: 'Total de Apertura del maestro', v: 24 }], v => {
      const s = pos(v.s), fd = 2 * s + (v.ab ? 12 : 0), t = ent(v.t);
      if (!s) return { base: null, lineas: [linea('Sin Habilidades ni Artes:', 'el Don se abre solo al acabar la estación.')] };
      return { base: null, lineas: [linea('Factor de Dificultad:', fd + ' (2 x ' + s + (v.ab ? ' + 12' : '') + ').'),
        linea('Resultado:', t < fd ? 'no puede abrirlo.' : t > 2 * fd ? 'abre el Don y el aprendiz conserva sus poderes.' : 'abre el Don, pero se pierden sus Habilidades y Artes (para conservarlas, más de ' + 2 * fd + ').')] };
    }, 'Cada poder que venga de una Virtud menor cuenta al menos 2, y de una mayor al menos 6. Si el aprendiz es un mago hermético que abre las Artes, ver la pestaña.'),
    calc('Aprender una Habilidad nueva', [{ k: 'c', l: 'Calidad de la fuente', v: 20, min: 0 }, { k: 's', l: 'Suma de Habilidades sobrenaturales y Artes', v: 12, min: 0 }, { k: 'f', l: 'Es una Habilidad favorecida', chk: true }], v => {
      const resta = v.f ? 0 : Math.max(15, pos(v.s)), q = Math.max(0, ent(v.c) - resta);
      return { base: null, lineas: [linea('Calidad:', q + (v.f ? ' (las favorecidas no restan).' : ' (se restan ' + resta + ': la suma, mínimo 15).'))] };
    }),
    calc('Bono de Defensa Mágica y sus tiradas', [
      { k: 'esp', l: 'Especialidad', op: [['a', 'Un Arte (puntuación/5 hacia arriba)'], ['h', 'Una Habilidad sobrenatural (la puntuación)']], v: 'a' }, { k: 'p', l: 'Puntuación', v: 7, min: 0 }, { k: 'm', l: 'Defensas mágicas mayores (se dobla)', chk: true },
      { k: 'fue', l: 'Fuerza', v: 0 }, { k: 'vit', l: 'Vitalidad', v: 1 }, { k: 'per', l: 'Percepción', v: 1 }, { k: 'mag', l: 'Magnitud del efecto', v: 2, min: 0 }, { k: 'd', l: 'Dado simple', v: 0, min: 0 }], v => {
      const b = (v.esp === 'a' ? div(v.p, 5) : pos(v.p)) * (v.m ? 2 : 1), d = pos(v.d), mag = pos(v.mag);
      const t = (n, fd) => n + ' contra ' + fd + (d ? (n >= fd ? ': lo consigue.' : ': no.') : ' (falta el dado).');
      return { base: null, lineas: [linea('Bono:', '+' + b + (' (en Defensa contra hechizos, Aguante contra daño, etc.).')),
        linea('Objeto inamovible (Fuerza + bono − magnitud):', t(ent(v.fue) + b - mag + d, 9)), linea('Fuerza de la forma (Vitalidad + bono):', t(ent(v.vit) + b + d, 9)),
        linea('Velo del secreto (Percepción + bono):', t(ent(v.per) + b + d, 6 + mag))] };
    }, 'El libro no imprime el signo de la magnitud en Objeto inamovible; aquí se resta.'),
    calc('Detectar vis', [
      { k: 'm', l: 'Cómo', op: [['s', 'Sensibilidad: 12 − peones'], ['o', 'Reconocer un objeto: 12'], ['d', 'Prever dónde hay: 15']], v: 's' },
      { k: 'c', l: 'Percepción (Inteligencia para prever)', v: 1 }, { k: 'hab', l: 'Sensibilidad, Teoría o Saber', v: 3, min: 0 }, { k: 'p', l: 'Peones que contiene', v: 3, min: 0 }], v => {
      const base = ent(v.c) + pos(v.hab), fd = v.m === 's' ? Math.max(0, 12 - pos(v.p)) : v.m === 'o' ? 12 : 15;
      return { base: base, pifia: 1, res: t => (t >= fd ? 'Lo consigue.' : 'No lo consigue.'), lineas: [linea('Tirada:', sg(base) + ' + dado contra ' + fd + '.')] };
    }),
    calc('Seguidores que se acostumbran al Don', [{ k: 'l', l: 'Liderazgo', v: 3, min: 0 }, { k: 'e', l: 'Don estridente (el triple de tiempo)', chk: true }], v => (
      { base: null, lineas: [linea('Grupo:', 'unas ' + 2 * pos(v.l) + ' personas (Liderazgo x 2).'), linea('Tiempo:', v.e ? '45 años de trato diario.' : '15 años de trato diario.')] })),
    calc('Magia de Artesanía Menor', [
      { k: 'b', l: 'Nivel base', v: 9, min: 1 }, { k: 'm', l: 'Magnitudes de cambio (+5 cada una)', v: 1, min: 0 }, { k: 'o', l: 'Otros niveles (usos, penetración)', v: 0 },
      { k: 't', l: 'Total de Lanzamiento (sin dado)', v: 17 }, { k: 'p', l: 'Peones de vis en el objeto', v: 3, min: 0 }, { k: 'hab', l: 'Habilidad sobrenatural', v: 6, min: 0 }], v => {
      const nivel = Math.max(1, pos(v.b) + 5 * pos(v.m) + ent(v.o)), p = pos(v.p);
      return { base: null, lineas: [linea('Nivel del efecto:', String(nivel) + '.'), linea('Total:', ent(v.t) >= nivel ? 'basta (igualar o superar, no el doble).' : 'no llega: faltan ' + (nivel - ent(v.t)) + '.'),
        linea('Vis:', nivel <= 5 * p ? 'los peones bastan.' : 'hacen falta ' + div(nivel, 5) + ' peones (nivel máximo, 5 por peón).'), linea('Peones por estación:', 'hasta ' + pos(v.hab) + '.')] };
    }, 'Si el efecto normalmente pide dado de estrés, se tira solo para ver si pifia. Ejemplo de la capa de lobo: nivel 14 (9 + 5), total 17.')
  ],
  'a-magia': () => [
    calc('Lanzar un encantamiento o rito', [
      { k: 'com', l: 'Comunicación', v: 2 }, { k: 'voc', l: 'Vocal', v: 3, min: 0 }, { k: 'con', l: 'Consonante', v: 3, min: 0 }, { k: 'cet', l: 'Cetro (si es su Consonante)', v: 0, min: 0 },
      { k: 'aura', l: 'Aura', v: 1 }, { k: 'mod', l: 'Otros modificadores', v: 0 }, { k: 'niv', l: 'Nivel', v: 10, min: 0 }, { k: 'pen', l: 'Penetración (Habilidad)', v: 1, min: 0 }], v => {
      const base = ent(v.com) + pos(v.voc) + pos(v.con) + pos(v.cet) + ent(v.aura) + ent(v.mod), n = pos(v.niv);
      return { base: base, pifia: 1,
        res: t => (t >= n ? 'Funciona. Penetración: ' + (t - n + pos(v.pen)) + '.' : 'Falla: pierde un nivel de Fatiga a corto plazo.'),
        lineas: [linea('Total:', sg(base) + ' + dado, contra nivel ' + n + '.'), linea('Penetración:', 'total − ' + n + ' + ' + pos(v.pen) + '.')] };
    }, 'Con pifia, 1 punto de Informidad por cada cero; con 2 o más, la Enfermedad sagrada (se tira en la ficha, «Reglas varias»).'),
    calc('Nivel de un encantamiento', [
      { k: 'con', l: 'Consonante', op: CONSONANTES.map((c, i) => [i, c[0] + ' (' + ALC[c[1]] + ', ' + DUR[c[2]] + ')']), v: 0 }, { k: 'b', l: 'Nivel base', v: 2, min: 1 },
      { k: 'a', l: 'Alcance', op: opciones(ALC), v: 3 }, { k: 'd', l: 'Duración', op: opciones(DUR), v: 2 },
      { k: 't', l: 'Tamaño del objetivo', v: 0 }, { k: 'o', l: 'Otras magnitudes (piedra +1, metal +2 en Api)', v: 0 }, { k: 'r', l: 'Es un rito (Duración Mes)', chk: true }], v => {
      const c = CONSONANTES[Number(v.con)], a = Math.abs(Number(v.a) - c[1]), d = Math.abs((v.r ? 4 : Number(v.d)) - c[2]), t = ent(v.t), tam = Math.abs(t) <= 1 ? 0 : 1, m = a + d + tam + ent(v.o);
      const nivel = nivelCon(v.b, m), mg = magnitudes(nivel);
      const L = [linea('Magnitudes:', sg(m) + ' (alcance ' + a + ', duración ' + d + ', tamaño ' + tam + (ent(v.o) ? ', otras ' + sg(ent(v.o)) : '') + ').'), linea('Nivel:', String(nivel) + '.')];
      if (v.r) L.push(linea('Rito:', 'magnitud ' + mg + '; pide un Arte de requisito, vis de los animales sacrificados ≥ ' + mg + ' y Saber del culto ≥ ' + mg + ' (sumando asistentes). Fatiga a largo plazo: ' + Math.floor(mg / 2) + '.'));
      return { base: null, lineas: L };
    }, 'El objetivo es siempre Individuo (Tamaño −1 a +1); para +2 o −2, una magnitud. Si hace falta más, ponlo en «Otras magnitudes».'),
    calc('Rito: pifia e Informidad del objetivo', [{ k: 'n', l: 'Nivel del rito', v: 25, min: 0 }, { k: 'aura', l: 'Aura', v: 1, min: 0 }, { k: 'cul', l: 'Saber del culto del objetivo (si es hechicera)', v: 0, min: 0 }], v => {
      const m = magnitudes(v.n);
      return { base: null, lineas: [linea('Dados de pifia:', m + pos(v.aura) + ' (magnitud ' + m + ' + aura).'), linea('Informidad del objetivo:', String(m ? Math.max(1, m - pos(v.cul)) : 0) + '.')] };
    }),
    calc('Apuntar', [
      { k: 't', l: 'Total de Lanzamiento', v: 12 }, { k: 'n', l: 'Nivel del hechizo', v: 5, min: 0 }, { k: 'pre', l: 'Precisión', v: 2, min: 0 }, { k: 'bon', l: 'Cetro y bonos de objeto', v: 0 },
      { k: 'modo', l: 'Situación', op: [['c', 'Combate: contra la Defensa'], ...ALC.map((x, i) => [String(i), 'Sin combate: ' + x])], v: 'c' }, { k: 'def', l: 'Defensa del objetivo (en combate)', v: 8 }], v => {
      const p = ent(v.t) - pos(v.n) + pos(v.pre) + ent(v.bon), combate = v.modo === 'c', fd = combate ? ent(v.def) : FD_ALCANCE[Number(v.modo)];
      const ok = combate ? p > fd : v.modo === '0' || p >= fd;
      return { base: null, lineas: [linea('Puntería:', p + ' (Total − nivel + Precisión).'), linea('Resultado:', (ok ? 'acierta' : 'falla') + (combate ? ' (debe superar ' + fd + ').' : v.modo === '0' ? ' (Personal, automático).' : ' (contra ' + fd + ').'))] };
    }),
    calc('Resistir un hechizo amazónico', [
      { k: 'vit', l: 'Vitalidad, o valor de la materia o el clima', v: 1 }, { k: 'bon', l: 'Bono de Forma, aura o magnitud hermética', v: 0 },
      { k: 'b', l: 'Magia de la hechicera', op: [[6, 'Normal (6)'], [9, 'Magia fuerte (9)'], [3, 'Magia frágil (3)']], v: 6 },
      { k: 'n', l: 'Nivel del hechizo', v: 10, min: 0 }, { k: 'c', l: 'Canto amazónico de la hechicera', v: 4, min: 0 }], v => {
      const base = ent(v.vit) + ent(v.bon), m = magnitudes(v.n), fd = Number(v.b) + m + pos(v.c);
      return { base: base, pifia: 1, res: t => (t >= fd ? 'Resiste por completo.' : 'Le afecta.'), lineas: [linea('Tirada:', sg(base) + ' + dado contra ' + fd + ' (' + v.b + ' + magnitud ' + m + ' + Canto ' + pos(v.c) + ').')] };
    }, 'Arcilla +2, polvo +3, vidrio y piedra +4, metal y gemas +5.')
  ],
  'a-templo': () => [
    calc('Total de Templo', [
      { k: 'int', l: 'Inteligencia', v: 2 }, { k: 'voc', l: 'Vocal', v: 3, min: 0 }, { k: 'con', l: 'Consonante', v: 3, min: 0 }, { k: 'hec', l: 'Hechicería amazónica', v: 3, min: 0 }, { k: 'aura', l: 'Aura', v: 3 },
      { k: 'cet', l: 'Cetro (si es su Consonante)', v: 0, min: 0 }, { k: 'n', l: 'Nivel del hechizo que aprende', v: 15, min: 0 }], v => {
      const t = ent(v.int) + pos(v.voc) + pos(v.con) + pos(v.hec) + ent(v.aura) + pos(v.cet), n = pos(v.n), g = t - n;
      return { base: null, lineas: [linea('Total de Templo:', String(t) + '.'),
        linea('Aprender:', !n ? 'sin nivel.' : t >= 2 * n ? 'una estación.' : g > 0 ? Math.ceil(n / g) + ' estaciones (' + g + ' puntos por estación).' : 'no avanza: el total no supera el nivel.')] };
    }),
    calc('Enseñar Artes', [{ k: 'com', l: 'Comunicación', v: 2 }, { k: 'ens', l: 'Enseñanza', v: 3, min: 0 }, { k: 'b', l: 'Otros bonos', v: 0 }, { k: 'don', l: 'El Don', op: [[0, 'Sin penalización'], [-3, 'Solo uno (−3)'], [-6, 'Los dos (−6)']], v: -6 }], v => (
      { base: null, lineas: [linea('Calidad:', String(Math.max(0, ent(v.com) + pos(v.ens) + 3 + ent(v.b) + Number(v.don))) + ' (Com + Enseñanza + 3, sin el +6 individual).')] })),
    calc('Penalización del Don con quien la ha criado', [{ k: 'a', l: 'Años juntas', v: 0, min: 0 }], v => (
      { base: null, lineas: [linea('Penalización:', sg(pos(v.a) >= 15 ? 0 : pos(v.a) >= 10 ? -1 : pos(v.a) >= 5 ? -2 : -3) + '.')] })),
    calc('Abrir las Artes de una aprendiz con poderes', [{ k: 's', l: 'Habilidades sobrenaturales + Artes', v: 5, min: 0 }, { k: 'ab', l: 'El Don ya está abierto (+12)', chk: true }, { k: 't', l: 'Total de Templo Alala Zoi', v: 20 }], v => {
      const fd = 2 * pos(v.s) + (v.ab ? 12 : 0), t = ent(v.t);
      if (!pos(v.s)) return { base: null, lineas: [linea('Sin poderes previos:', 'la abre automáticamente en una estación.')] };
      return { base: null, lineas: [linea('Factor de Dificultad:', String(fd) + '.'), linea('Resultado:', t < 2 * fd ? 'no llega (hace falta ' + 2 * fd + ').' : t >= 4 * fd ? 'la abre y conserva sus Habilidades sobrenaturales.' :
        t === 2 * fd ? 'la abre, pero pierde las Habilidades sobrenaturales.' : 'la abre; entre el doble y el cuádruple el libro no dice si las conserva.')] };
    }),
    calc('Enseñar el cetro', [{ k: 'com', l: 'Comunicación', v: 2 }, { k: 'cul', l: 'Saber del culto amazona', v: 3, min: 0 }, { k: 'xp', l: 'Experiencia que ya tiene', v: 0, min: 0 }, { k: 'tope', l: 'Su puntuación en la Consonante', v: 5, min: 0 }], v => {
      const gana = Math.max(0, ent(v.com) + pos(v.cul)), xp = pos(v.xp) + gana;
      let n = Math.floor((Math.sqrt(8 * xp + 1) - 1) / 2);   // como un Arte: n(n+1)/2 puntos
      const tope = pos(v.tope);
      return { base: null, lineas: [linea('Gana:', gana + ' puntos; total ' + xp + '.'), linea('Cetro:', Math.min(n, tope) + (n > tope ? ' (limitado por la puntuación de la hechicera).' : '.')),
        linea('Si lo destruyen:', 'daño de un dado de estrés + ' + Math.min(n, tope) + '.')] };
    }),
    (() => {
      const extra = h('ul', { class: 'ef-list', 'aria-live': 'polite' });
      let riesgo = 0;
      const sec = calc('Iniciación: Guion nuevo (El corazón del centauro, La diosa viviente)', [
        { k: 'int', l: 'Inteligencia', v: 2 }, { k: 'pre', l: 'Presencia', v: 1 }, { k: 'cul', l: 'Saber del culto', v: 5, min: 0 }, { k: 'd', l: 'Dado simple', v: 0, min: 0 },
        { k: 'r', l: 'Riesgo', op: [[0, '0'], [1, '+1'], [2, '+2'], [3, '+3']], v: 0 }, { k: 'b', l: 'Bono del Guion propuesto', v: 6 }, { k: 'obj', l: 'Iniciación', op: [[18, 'El corazón del centauro: 18'], [30, 'La diosa viviente: 30']], v: 18 }], v => {
        riesgo = Number(v.r);
        const d = pos(v.d), viable = d + riesgo + ent(v.int) + pos(v.cul), fdv = 9 + ent(v.b), total = ent(v.pre) + pos(v.cul) + ent(v.b) + riesgo, obj = Number(v.obj);
        return { base: null, lineas: [linea('Viabilidad (dado simple + riesgo + Int + Saber):', viable + ' contra ' + fdv + (d ? (viable >= fdv ? ': el Guion sirve.' : ': no sirve.') : ' (falta el dado).')),
          linea('Total de Iniciación (Pre + Saber + Guion + riesgo):', total + ' contra ' + obj + (total >= obj ? ': sale bien.' : ': no llega.'))] };
      });
      conSimple(sec, 'Dado simple', 'Viabilidad del Guion');
      sec.append(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => {
        extra.replaceChildren(...tiraExtraordinaria({ riesgo: riesgo }).lineas.map(x => h('li', { text: x.txt })));
      } }, 'Tirar en Resultados Extraordinarios')), extra);
      return sec;
    })()
  ],
  'a-personajes': () => [
    calc('Hechicera mayor que recién salida del aprendizaje', [{ k: 'a', l: 'Años tras el aprendizaje', v: 5, min: 0 }, { k: 'e', l: 'Estaciones ocupadas en otra cosa', v: 0, min: 0 }], v => {
      const a = Math.min(pos(v.a), 1000), e = Math.min(pos(v.e), 4 * a);
      return { base: null, lineas: [linea('Experiencia:', 240 + 30 * a - 10 * e + ' (240 del aprendizaje + ' + (30 * a - 10 * e) + ').')] };
    }, 'Al menos 60 puntos de la experiencia van a hechizos, y el nivel máximo de hechizo es su Total de Templo.')
  ],
  'a-efectos-nux': () => [
    calc('Poder de un espíritu amazónico', [{ k: 'q', l: 'Era', op: [['g', 'Guerrera: mayor Habilidad marcial / 2'], ['h', 'Hechicera: su Arte más alto']], v: 'g' }, { k: 'p', l: 'Puntuación', v: 5, min: 0 }], v => (
      { base: null, lineas: [linea('Poder mágico:', String(v.q === 'g' ? div(v.p, 2) : pos(v.p)) + '.')] })),
    calc('Daño del tiempo atmosférico', [{ k: 'n', l: 'Nivel base del efecto', v: 5, min: 0 }, { k: 'm', l: 'Magnitudes añadidas para más daño', v: 0, min: 0 }], v => (
      { base: null, lineas: [linea('Daño:', '+' + (pos(v.n) + 5 * pos(v.m)) + '.')] }), 'La Resistencia mágica protege, porque el tiempo lo controla la magia.')
  ]
};
