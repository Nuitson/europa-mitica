/* Calculadoras de Magia Antigua: introducción y «El Lenguaje de Adán» (p. 5-29). Aquí van también las ayudas que usan los demás grupos. */
import { calc, linea, sg } from './tradiciones.js';
import { conSimple } from './tmcalc_a.js';

const pos = n => Math.max(0, Math.floor(n));
export const magnitud = nivel => (nivel > 0 ? Math.ceil(nivel / 5) : 0);
export const nivelDe = (base, m) => { let l = base; for (let i = 0; i < m; i++) l = l < 5 ? l + 1 : l + 5; return l; };
const xpDe = n => 5 * n * (n + 1) / 2;
const puntuacionDe = xp => Math.floor((Math.sqrt(1 + 8 * xp / 5) - 1) / 2);

/* una tirada o un total contra un Factor de Dificultad. o.dado: 'estres' (botón de estrés), 'escrito' (se escribe el dado; botón de dado simple) o 'no' (sin dado) */
export function tirada(titulo, campos, fn, o) {
  o = o || {};
  const dado = o.dado || 'estres';
  const todos = campos.slice();
  if (dado === 'estres') todos.push({ k: 'pd', l: 'Dados de pifia', v: 1, min: 0 });
  if (dado === 'escrito') todos.push({ k: 'dado', l: 'Dado', v: 0 });
  const pasa = (t, fd) => (o.excede ? t > fd : t >= fd);
  const sec = calc(titulo, todos, v => {
    const r = fn(v);
    const fin = t => (pasa(t, r.fd) ? r.ok || 'Éxito.' : r.mal || 'Fallo.');
    const tot = r.mod + (dado === 'escrito' ? v.dado : 0);
    const lineas = [linea(dado === 'estres' ? 'Total sin el dado:' : 'Total:', String(tot) + (r.fd == null ? '' : ' contra Factor de Dificultad ' + r.fd) + '.' + (dado !== 'estres' && r.fd != null ? ' ' + fin(tot) : '')), ...(r.lineas || [])];
    return dado === 'estres' ? { base: r.mod, pifia: pos(v.pd), res: r.fd == null ? r.res : fin, lineas } : { base: null, lineas };
  }, o.nota);
  return dado === 'escrito' ? conSimple(sec, 'Dado', titulo) : sec;
}

/* puntos de avance acumulados hacia un Avance. opciones: [umbral, nombre] */
export function avance(titulo, opciones, o) {
  o = o || {};
  return calc(titulo, [
    { k: 'a', l: 'Avance', op: opciones.map((x, i) => [i, x[1] + ' (' + x[0] + ')']) },
    { k: 'ya', l: 'Puntos ya acumulados', v: 0, min: 0 },
    { k: 'n', l: 'Nivel del efecto inventado', v: 30, min: 0 },
    ...(o.extra ? [{ k: 'x', l: o.extra, v: 0, min: 0 }] : [])
  ], v => {
    const u = opciones[Number(v.a)][0], m = magnitud(pos(v.n)), tot = pos(v.ya) + m + (o.extra ? pos(v.x) : 0), falta = Math.max(0, u - tot);
    const lineas = [linea('Puntos de este efecto:', m + (o.extra && pos(v.x) ? ' y ' + pos(v.x) + ' extra' : '') + '.'),
      linea('Acumulados:', tot + ' de ' + u + (falta ? '; faltan ' + falta + (m ? ' (' + Math.ceil(falta / m) + ' efectos como este)' : '') : '; Avance logrado') + '.')];
    if (tot > u / 2 && falta) lineas.push(linea('Más de la mitad:', 'sí.'));
    if (!falta && u >= 45) lineas.push(linea('Como experiencia de la nueva Habilidad:', tot + ' px = puntuación ' + puntuacionDe(tot) + ' (p. 9).'));
    return { base: null, lineas };
  }, o.nota);
}

/* tirada de Aprehensión: Inteligencia + Teoría Mágica + estrés contra 18 (p. 8) */
export function aprehension(titulo, extra, suma, nota) {
  return tirada(titulo, [
    { k: 'int', l: 'Inteligencia', v: 0 }, { k: 'tm', l: 'Teoría Mágica', v: 0, min: 0 }, { k: 'gen', l: 'Genio inventivo (+3)', chk: true },
    { k: 'mod', l: 'Otros modificadores de la fuente', v: 0 }, ...(extra || [])
  ], v => ({ mod: v.int + v.tm + (v.gen ? 3 : 0) + v.mod + (suma ? suma(v) : 0), fd: 18, ok: 'Gana una Aprehensión.', mal: 'No aprende nada; puede repetir otra estación.' }), { nota });
}

export const CALC = {
  'a-introduccion': () => [
    aprehension('Tirada de Aprehensión (p. 8)', [], null, 'Una pifia: cree tener la Aprehensión, pero no es cierto.'),
    avance('Progreso de un Avance (pp. 7-9)', [[30, 'Menor'], [45, 'Mayor'], [60, 'Hermético']], { nota: 'El número exacto lo varía el Director de Juego.' })
  ],

  'a-adan': () => [
    calc('Penetración al nombrar en adámico (p. 10)', [
      { k: 'ad', l: 'Lengua Muerta (adámico)', v: 1, min: 0 },
      { k: 'c', l: 'Conexión Arcana', v: 1, op: [[0, 'Ninguna'], [1, 'Horas o días: +1'], [2, 'Semanas o meses: +2'], [3, 'Años: +3'], [4, 'Permanente: +4']] },
      { k: 'pen', l: 'Penetración (Habilidad)', v: 0, min: 0 }
    ], v => {
      const flu = v.ad >= 5, con = flu ? 4 : Number(v.c), bono = con + (v.ad >= 1 && con ? 1 : 0);
      return { base: null, lineas: [linea('Bono al multiplicador de Penetración:', '+' + bono + '.'),
        linea('Se suma a la Penetración:', v.pen + ' × ' + (1 + bono) + ' = ' + v.pen * (1 + bono) + '.'),
        ...(flu ? [linea('Con fluidez (5 o más):', 'siempre tiene Conexión Arcana duradera con lo que nombra.')] : [])] };
    }, 'Hay que nombrar al objetivo dentro del Alcance Voz.')
  ],

  'a-babel': () => [
    calc('Investigación lingüística (pp. 12-13)', [
      { k: 'a', l: 'Primera lengua derivada', v: 5, min: 0 }, { k: 'b', l: 'Segunda lengua derivada', v: 5, min: 0 },
      { k: 'area', l: 'Conocimiento de Área del origen', v: 5, min: 0 }, { k: 'xp', l: 'Px ya en la lengua común', v: 0, min: 0 },
      { k: 'obj', l: 'Puntuación deseada', v: 5, min: 1 }
    ], v => {
      if (v.a < 5 || v.b < 5 || v.area < 5) return { base: null, lineas: [linea('No puede:', 'hacen falta las dos lenguas y el Conocimiento de Área a 5 o más.')] };
      const falta = Math.max(0, xpDe(pos(v.obj)) - pos(v.xp)), mod = Math.min(3, Math.ceil((Math.min(v.a, v.b) - 5) / 2));
      return { base: null, lineas: [linea('Estudiando (2 px por estación):', Math.ceil(falta / 2) + ' estaciones (faltan ' + falta + ' px).'),
        linea('Si experimenta:', 'puede modificar la tirada hasta ±' + mod + '. Descubrimiento: +15 px (o lo que falte para subir). Pifia: nada esa estación y −15 px.')] };
    }, 'Si las dos lenguas no tienen la misma puntuación, aquí se usa la menor.')
  ],

  'a-eden': () => [
    calc('Aprender adámico de los animales (p. 21)', [
      { k: 'm', l: 'Forma', op: [[2, 'Exposición: 2 px'], [8, 'Práctica intensa: 8 px']] }, { k: 'xp', l: 'Px actuales', v: 0, min: 0 }, { k: 'obj', l: 'Puntuación deseada', v: 5, min: 1 }
    ], v => {
      const falta = Math.max(0, xpDe(pos(v.obj)) - pos(v.xp));
      return { base: null, lineas: [linea('Estaciones:', Math.ceil(falta / Number(v.m)) + ' (faltan ' + falta + ' px).')] };
    }),
    calc('Comer los frutos (pp. 21-22)', [
      { k: 'f', l: 'Fruto', op: [['c', 'Árbol del Conocimiento'], ['v', 'Árbol de la Vida']] }, { k: 'w', l: 'Puntos de Informidad actuales', v: 0, min: 0 },
      { k: 't', l: 'Tamaño', v: 0 }
    ], v => {
      if (v.f === 'v') return { base: null, lineas: [linea('Si supera una tirada de Envejecimiento (no da Punto de Envejecimiento):', 'Poder Mágico ' + (10 - v.t) + ' (10 − Tamaño). Si ya tenía Poder, nada más.')] };
      const w = pos(v.w), sig = puntuacionDe(w) + 1, g = 1 + xpDe(sig) - w;
      return { base: null, lineas: [linea('Puntos de Informidad que gana:', g + ' (queda en ' + (w + g) + ', Puntuación ' + puntuacionDe(w + g) + ').'),
        linea('Además:', 'Inteligencia si tenía Astucia, o el Don si ya era inteligente. Tirada de Crepúsculo si es mago.')] };
    })
  ],

  'a-cain': () => [
    calc('Caín recupera Poder (p. 26)', [
      { k: 'p', l: 'Poder actual', v: 30, min: 0 }, { k: 'h', l: 'Horas dormidas', v: 7, min: 0 }, { k: 'n', l: 'Noches', v: 0, min: 0 },
      { k: 'com', l: 'Come un ser vivo', chk: true }, { k: 't', l: 'Tamaño de la presa', v: 0 }, { k: 's', l: 'Sombras que se separan', v: 0, min: 0 }
    ], v => {
      const sueno = v.h > 6 ? pos(v.h) : 0, comida = v.com ? Math.max(0, Math.floor((v.t + 15) / 2)) : 0;
      const tras = Math.max(0, pos(v.p) - 10 * pos(v.s)), fin = Math.max(tras, Math.min(70, tras + sueno + comida + pos(v.n)));
      return { base: null, lineas: [linea('Recupera:', 'sueño ' + sueno + ', comida ' + comida + ', noches ' + pos(v.n) + '.'),
        linea('Poder:', fin + ' (máximo 70)' + (pos(v.s) ? ', tras quitar ' + 10 * pos(v.s) + ' por las sombras' : '') + '.')] };
    }, 'Sueño: 1 punto por hora si duerme más de seis. Comida: 1 punto por cada 2 de Tamaño por encima de −15.')
  ]
};
