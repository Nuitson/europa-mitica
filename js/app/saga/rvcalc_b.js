/* Calculadoras de «Magia Rival», grupo b (hechiceros virgilianos): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js). */
import { calc, linea, sg } from './tradiciones.js';
import { ent, pos } from './rvcalc_a.js';

const sexto = fd => Math.ceil(Math.max(0, fd) / 6);
const BONOS = [['per', 'Personas famosas, Reputación 5 o más (+3)', 3], ['nav', 'Barcos (+2)', 2], ['ase', 'Asedios (+3)', 3], ['ciu', 'Ciudades (+3)', 3], ['rei', 'Reinos (+3)', 3],
  ['car', 'Cartago (+5)', 5], ['rom', 'Roma (+5)', 5], ['tro', 'Troya (+5)', 5]];
const ALCANCE = [[0, 'Toque'], [6, 'Visual (+6)'], [9, 'Conexión Arcana (+9)']];
const DURACION = [[0, 'Momentánea'], [3, 'Diámetro (+3)'], [6, 'Solar o Anillo (+6)'], [9, 'Lunar (+9)'], [12, 'Anual (+12, ritual)']];
const OBJETIVO = [['p', 'Pentagrama'], ['s', 'Sala o Grupo (+3)'], ['e', 'Estructura (+6)'], ['l', 'Límite o Ciudad (+9, ritual)']];
const OBJ_MOD = { p: 0, s: 3, e: 6, l: 9 };
const esRitual = (fd, obj, dur) => fd >= 33 || obj === 'l' || dur === 12;

export const CALC = {
  'b-magia': () => [
    calc('Sortes Virgilianae: adivinación', [
      { k: 'per', l: 'Percepción', v: 2 }, { k: 'sv', l: 'Sortes Virgilianae', v: 4, min: 0 }, { k: 'aura', l: 'Aura', v: 1 },
      { k: 'fd', l: 'Factor de Dificultad', op: [9, 12, 15, 18, 21, 24].map(n => [n, String(n)]), v: 12 }, { k: 'pen', l: 'Penetración (Habilidad)', v: 0, min: 0 },
      ...BONOS.map(b => ({ k: 'x_' + b[0], l: b[1], chk: true }))], v => {
      const bono = BONOS.reduce((n, b) => n + (v['x_' + b[0]] ? b[2] : 0), 0), base = ent(v.per) + pos(v.sv) + ent(v.aura) + bono, fd = Number(v.fd);
      return { base: base, pifia: 1, res: t => (t >= fd ? 'Hay respuesta. Penetración: ' + (t + pos(v.pen) - fd) + '.' : 'No hay respuesta.'),
        lineas: [linea('Total:', sg(base) + ' + dado, contra ' + fd + (bono ? ' (bonos +' + bono + ')' : '') + '.'), linea('Tiempo:', 'al menos ' + 3 * fd + ' minutos; 1 nivel de Fatiga a largo plazo.')] };
    }, 'La Eneida vale como summa de nivel 10, calidad 8.'),
    calc('Diseñar un rito de Vigilo', [
      { k: 'b', l: 'Factor base de la guía', v: 9, min: 0 }, { k: 'a', l: 'Alcance', op: ALCANCE, v: 0 }, { k: 'd', l: 'Duración', op: DURACION, v: 0 }, { k: 'o', l: 'Objetivo', op: OBJETIVO, v: 'p' },
      { k: 't', l: 'Aumentos de tamaño (+3 cada uno)', v: 0, min: 0 }, { k: 'mat', l: 'Material (Escuela de las Piedras)', op: [[0, 'No'], [3, 'Piedra o vidrio (+3)'], [6, 'Metal o gema (+6)']], v: 0 }], v => {
      const fd = pos(v.b) + Number(v.a) + Number(v.d) + OBJ_MOD[v.o] + 3 * pos(v.t) + Number(v.mat), rit = esRitual(fd, v.o, Number(v.d));
      const L = [linea('Factor de Dificultad:', String(fd) + '.'), linea('Tiempo:', sexto(fd) * 15 + ' minutos (' + sexto(fd) + ' x 15).')];
      if (rit) L.push(linea('Es un ritual:', 'vis ' + sexto(fd) + ' peones.'));
      return { base: null, lineas: L };
    }, 'La tabla da +9 a Ciudad; el texto anterior dice 12. Aquí se usa la tabla. El tamaño que cuenta es el mayor entre el área protegida y el del efecto. Ritual desde 33, con Límite o Ciudad, o Anual.'),
    calc('Lanzar un rito de Vigilo', [
      { k: 'com', l: 'Comunicación', v: 3 }, { k: 'esc', l: 'Escuela', v: 5, min: 0 }, { k: 'rito', l: 'Rito', v: 4, min: 0 }, { k: 'aura', l: 'Modificador de aura', v: 0 },
      { k: 'voz', l: 'Voz', op: [[0, 'En voz atronadora'], [-6, 'Normal (−6)'], [-12, 'Baja (−12)'], ['m', 'No puede hablar']], v: 0 }, { k: 'mov', l: 'Movimiento muy impedido (−3)', chk: true },
      { k: 'fd', l: 'Factor de Dificultad', v: 15, min: 0 }, { k: 'res', l: 'Resistencia (Vitalidad)', v: 0 }, { k: 'pen', l: 'Penetración (Habilidad)', v: 0, min: 0 }, { k: 'pg', l: 'Es un pentagrama (multiplicador +5)', chk: true }], v => {
      if (v.voz === 'm') return { base: null, lineas: [linea('Sin voz:', 'no se puede lanzar.')] };
      const base = ent(v.com) + pos(v.esc) + pos(v.rito) + ent(v.aura) + Number(v.voz) - (v.mov ? 3 : 0), fd = pos(v.fd), pen = pos(v.pen) * (v.pg ? 6 : 1);
      const falta = t => Math.max(0, Math.floor((fd - t - ent(v.res)) / 3));
      return { base: base, pifia: 1, res: t => (t >= fd ? 'Sale bien. Penetración: ' + (t + pen - fd) + '.' : 'Falla: además, ' + falta(t) + ' niveles de Fatiga a largo plazo.'),
        lineas: [linea('Total:', sg(base) + ' + dado, contra ' + fd + '.'), linea('Penetración:', 'total + ' + pen + ' − ' + fd + '.'), linea('Fatiga:', '1 nivel a largo plazo; si falla, además (Factor − Total − Vitalidad)/3 hacia abajo.')] };
    }, 'La fórmula del recuadro suma la Vitalidad; el texto de la p. 51 la resta junto con el Total, que es lo que se hace aquí. Ejemplo de Tomás (p. 52): 3 + 5 + 4 − 3 = 9 contra 15, le hace falta un 6.'),
    calc('Pentagrama: dibujarlo y reconocerlo', [
      { k: 'q', l: 'Qué', op: [['d', 'Dibujarlo: Destreza + Artes Liberales, 9'], ['t', 'Reconocerlo: Inteligencia + Teoría Mágica, 12'], ['l', 'Reconocerlo: Inteligencia + Latín, 9'], ['v', 'Con Teoría Virgiliana: 3']], v: 'd' },
      { k: 'c', l: 'Característica', v: 1 }, { k: 'h', l: 'Habilidad', v: 3, min: 0 }], v => {
      const base = ent(v.c) + pos(v.h), fd = { d: 9, t: 12, l: 9, v: 3 }[v.q];
      return { base: base, pifia: 1, res: t => (t >= fd ? 'Lo consigue.' : 'No lo consigue.'), lineas: [linea('Tirada:', sg(base) + ' + dado contra ' + fd + '.')] };
    }),
    calc('Defensa mágica', [{ k: 'p', l: 'Escuela o Sortes Virgilianae', v: 4, min: 0 }], v => ({ base: null, lineas: [linea('Bono:', '+' + Math.ceil(pos(v.p) / 5) + '.')] }))
  ],
  'b-ritos': () => [
    calc('Estudiar un rito en el laboratorio', [{ k: 'int', l: 'Inteligencia', v: 2 }, { k: 'tv', l: 'Teoría Virgiliana', v: 3, min: 0 }, { k: 's', l: 'Puntuación de un rito parecido', v: 0, min: 0 }, { k: 'aura', l: 'Aura', v: 2 }], v => (
      { base: null, lineas: [linea('Experiencia por estación:', String(Math.max(0, ent(v.int) + pos(v.tv) + Math.ceil(pos(v.s) / 5) + ent(v.aura))) + ' (progresa como un Arte).')] })),
    calc('Animación: Poder Mágico y vis', [
      { k: 'tam', l: 'Tamaño', v: 0 }, { k: 'pts', l: 'Puntos base de todos los materiales', v: 4, min: 0 }, { k: 'mul', l: 'Multiplicador de tamaño (ArM5; humano 5)', v: 5, min: 0 },
      { k: 'ani', l: 'Animo', v: 3, min: 0 }, { k: 'tv', l: 'Teoría Virgiliana', v: 1, min: 0 }, { k: 'mov', l: 'Es móvil (+6)', chk: true }, { k: 'sen', l: 'Percibe lo que la rodea (+6)', chk: true }], v => {
      const poder = Math.max(0, Math.ceil((10 + ent(v.tam) + pos(v.pts)) / 2)), vis = pos(v.pts) * pos(v.mul), max = 2 * (pos(v.ani) + pos(v.tv));
      return { base: null, lineas: [linea('Poder Mágico:', String(poder) + '.'), linea('Vis para prepararla:', vis + ' peones; hasta ' + max + ' por estación (' + (!vis ? 'una estación' : max ? Math.ceil(vis / max) + ' estaciones como mínimo' : 'sin Animo no se puede') + ').'),
        linea('Factor para despertarla:', String(poder + (v.mov ? 6 : 0) + (v.sen ? 6 : 0)) + '.')] };
    }, 'El número de materiales no pasa de la puntuación de Animo. Ejemplo: gladiador de piedra, (10 + 0 + 4)/2 = 7. El ejemplo de la vis con espada y zafiro suma aparte los peones de cada material: añádelos a mano.'),
    calc('Despertar la animación', [{ k: 'pre', l: 'Presencia', v: 1 }, { k: 'ani', l: 'Animo', v: 3, min: 0 }, { k: 'tv', l: 'Teoría Virgiliana', v: 1, min: 0 }, { k: 'aura', l: 'Aura', v: 2 },
      { k: 'fall', l: 'Intentos fallidos antes (+1 cada uno)', v: 0, min: 0 }, { k: 'fd', l: 'Factor (Poder + móvil + sentidos)', v: 19, min: 0 }], v => {
      const base = ent(v.pre) + pos(v.ani) + pos(v.tv) + ent(v.aura) + pos(v.fall), fd = pos(v.fd);
      return { base: base, pifia: 1, res: t => (t >= fd ? 'Despierta: 7 puntos de Características y una Habilidad a 3.' : 'No despierta: otra estación, con +1.'), lineas: [linea('Total:', sg(base) + ' + dado, contra ' + fd + '.')] };
    }, 'Con pifia: destruida, sin control o habitada por un demonio.'),
    calc('Enseñar a la animación', [{ k: 'av', l: 'Total de Avance', v: 8, min: 0 }, { k: 'p', l: 'Poder Mágico', v: 7, min: 0 }, { k: 'vis', l: 'Peones sacrificados (−2 cada uno)', v: 0, min: 0 }, { k: 'int', l: 'Inteligencia de la animación', v: 0 }], v => {
      const pen = Math.max(0, pos(v.p) - 2 * pos(v.vis));
      return { base: null, lineas: [linea('Puntos que aprende:', Math.max(0, pos(v.av) - pen) + ' (penalización ' + pen + ').'), linea('Vis para no penalizar:', Math.ceil(pos(v.p) / 2) + ' peones.'),
        linea('Suma máxima de Habilidades:', String(Math.max(0, pos(v.p) + ent(v.int))) + '.')] };
    }),
    calc('Percibir la vulnerabilidad', [{ k: 'per', l: 'Percepción', v: 2 }, { k: 'sab', l: 'Saber de la magia', v: 3, min: 0 }, { k: 'ani', l: 'Conoce Animo', chk: true }], v => {
      const base = ent(v.per) + pos(v.sab), fd = v.ani ? 6 : 12;
      return { base: base, pifia: 1, res: t => (t >= fd ? 'La encuentra.' : 'No la ve.'), lineas: [linea('Tirada:', sg(base) + ' + dado contra ' + fd + '.')] };
    }),
    calc('Inscribir un efecto en una animación', [
      { k: 'int', l: 'Inteligencia', v: 1 }, { k: 'tv', l: 'Teoría Virgiliana', v: 1, min: 0 }, { k: 'esc', l: 'Escuela (o Sortes Virgilianae)', v: 4, min: 0 }, { k: 'ani', l: 'Animo', v: 1, min: 0 },
      { k: 'mf', l: 'Bonos de material y forma', v: 0 }, { k: 'aura', l: 'Aura', v: 2 }, { k: 'fd', l: 'Factor del efecto', v: 15, min: 0 },
      { k: 'usos', l: 'Usos al día', op: [[0, 'Una vez'], [3, 'Dos (+3)'], [6, 'Hasta 6 (+6)'], [9, 'Hasta 24 (+9)'], [12, 'Ilimitados (+12)']], v: 3 }, { k: 'p', l: 'Poder Mágico de la animación', v: 10, min: 0 }], v => {
      const total = ent(v.int) + pos(v.tv) + pos(v.esc) + pos(v.ani) + ent(v.mf) + ent(v.aura), fd = pos(v.fd) + Number(v.usos), tope = 2 * pos(v.p);
      return { base: null, lineas: [linea('Total de Laboratorio:', String(total) + '.'), linea('Factor final:', fd + (fd > tope ? ': pasa del doble del Poder (' + tope + '), no cabe.' : '.')),
        linea('Estaciones:', !fd ? 'ninguna.' : total > 0 ? String(Math.ceil(fd / total)) + '.' : 'no avanza.'), linea('Vis:', sexto(fd) + ' peones.')] };
    }, 'El ejemplo de la p. 59 escribe 4 + 1 + 1 + 1 + 2 = 8 (suman 9) y tarda tres estaciones; con 9 serían dos.')
  ],
  'b-personajes': () => [
    calc('Total y Factor de apertura', [{ k: 'int', l: 'Inteligencia', v: 2 }, { k: 'tv', l: 'Teoría Virgiliana', v: 3, min: 0 }, { k: 'sv', l: 'Sortes Virgilianae', v: 3, min: 0 }, { k: 'ani', l: 'Animo', v: 3, min: 0 }, { k: 'aura', l: 'Aura', v: 3 },
      { k: 's', l: 'Habilidades sobrenaturales + Artes previas', v: 0, min: 0 }, { k: 'ab', l: 'El Don ya está abierto (+12)', chk: true }], v => {
      const t = ent(v.int) + pos(v.tv) + pos(v.sv) + pos(v.ani) + ent(v.aura), s = pos(v.s), fd = 2 * s + (v.ab ? 12 : 0);
      return { base: null, lineas: [linea('Total de Apertura:', String(t) + '.'), linea('Factor de Dificultad:', s ? fd + '.' : 'ninguno: sin poderes previos se abre solo.'),
        ...(s ? [linea('Resultado:', t < fd ? 'no puede abrirlo.' : t > 2 * fd ? 'lo abre y conserva sus poderes.' : 'lo abre, pero pierde Habilidades y Artes.')] : [])] };
    }),
    calc('Experiencia del personaje', [{ k: 'g', l: 'Maestro generoso (+72)', chk: true }, { k: 'a', l: 'Años tras el aprendizaje', v: 0, min: 0 }, { k: 'e', l: 'Estaciones libres sueltas (+10)', v: 0, min: 0 }], v => (
      { base: null, lineas: [linea('Experiencia:', String(288 + (v.g ? 72 : 0) + 30 * pos(v.a) + 10 * pos(v.e)) + '.')] }), 'Antes de la apertura, 24 puntos al año (latín hasta 5 y Artes Liberales).')
  ]
};
