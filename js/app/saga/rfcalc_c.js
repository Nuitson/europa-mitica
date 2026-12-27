/* Calculadoras de «Reinos de Poder: Feérico», grupo c (cap. 5, toques del Reino Feérico, pp. 103-120): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   Simpatía y Rango feérico, amuletos, poderes de la Sangre feérica, Ceremonia, Lanzar maldiciones, doctores feéricos y Llamada feérica. */
import { calc, dec, linea, sg } from './tradiciones.js';
import { conSimple } from './tmcalc_a.js';

const pos = n => Math.max(0, Math.floor(n));
const tirada = (base, fd, si, no, lineas, pifia) => ({ base, pifia: pifia || 1, res: t => (t >= fd ? si : no),
  lineas: [...(lineas || []), linea('Sin el dado:', sg(base) + ' contra ' + fd + '.')] });

export const CALC = {
  'c-simpatia': () => [
    calc('Tirada con Rasgos de Simpatía (p. 103)', [
      { k: 'c', l: 'Característica', v: 1 }, { k: 'h', l: 'Habilidad', v: 3, min: 0 }, { k: 'p', l: 'Rasgo positivo que se aplica (en lugar de la especialidad)', v: 2, min: 0 }, { k: 'n', l: 'Peor Rasgo negativo que se aplica (sin signo)', v: 0, min: 0 }], v => {
      const n = Math.abs(v.n), p = Math.max(0, v.p), base = v.c + v.h + p - n;
      return { base, pifia: 1 + pos(n), lineas: [linea('Sin el dado:', sg(base) || '0'), linea('Dados de pifia:', 1 + pos(n) + ' (dado de estrés; una pifia con un Rasgo da Informidad).')] };
    }),
    calc('Rango feérico (Faerie Rank; p. 104)', [{ k: 'p', l: 'Rasgo de Simpatía positivo más alto', v: 4, min: 0 }, { k: 'n', l: 'Rasgo negativo más bajo (sin signo)', v: 2, min: 0 }], v =>
      ({ base: null, lineas: [linea('Rango feérico:', sg(Math.max(0, v.p) - Math.abs(v.n)) || '0')] }), 'Ejemplos del libro: Invierno +4 y Verano −2, Rango 2; Bailar +1 y Piedra −5, Rango −4.'),
    calc('Mejorar un Rasgo negativo (p. 104)', [{ k: 'n', l: 'Valor actual del Rasgo (sin signo)', v: 2, min: 0 }, { k: 'w', l: 'Puntuación de Informidad', v: 3, min: 0 }], v => {
      const n = pos(Math.abs(v.n));
      if (!n) return { base: null, lineas: [linea('Nada que mejorar:', 'el Rasgo no es negativo.')] };
      return { base: null, lineas: [linea('De −' + n + ' a ' + (n > 1 ? '−' + (n - 1) : '0') + ':', 5 * (n + 1) + ' puntos de experiencia.'),
        linea('Informidad:', v.w > n ? 'suficiente.' : 'no basta: tiene que ser mayor que ' + n + '.')] };
    }, 'Un Rasgo positivo no puede pasar de la Puntuación de Informidad. Practicar da 5 puntos por estación.'),
    conSimple(calc('Influencia simpática (Sympathetic Influence; p. 104)', [{ k: 'd', l: 'Dado simple', v: 5, min: 0 }, { k: 'p', l: 'Presencia', v: 2 }, { k: 'l', l: 'Liderazgo', v: 3, min: 0 }], v => {
      const t = v.d + v.p + v.l, g = t >= 24 ? 3 : t >= 15 ? 2 : t >= 9 ? 1 : 0;
      return { base: null, lineas: [linea('Total:', dec(t)), linea('Rasgo que se infunde:', g ? '±' + g + '.' : 'ninguno (hace falta 9).')] };
    }, 'Ceremonial: unos 10 minutos, dirige quien tenga Cultura feérica 1 o más y cada uno gasta 1 Confianza. Práctica: una estación, dura un año.'), 'Dado simple', 'Influencia simpática'),
    calc('Teñir un aura (p. 105)', [{ k: 'p', l: 'Presencia', v: 2 }, { k: 'c', l: 'Concentración', v: 2, min: 0 }, { k: 'r', l: 'Valor que quieres dar al aura', v: 3, min: 0 }, { k: 'm', l: 'Método', op: [['c', 'Ceremonial'], ['p', 'Práctico']], v: 'c' }], v => {
      const r = pos(v.r), dura = r + (v.m === 'c' ? (r === 1 ? ' día' : ' días') : (r === 1 ? ' estación' : ' estaciones'));
      return tirada(v.p + v.c, 3 * r, 'El aura queda teñida con ±' + r + '.', 'No se tiñe.', [linea('Se desvanece:', '1 punto ' + (v.m === 'c' ? 'al día' : 'por estación') + '; dura ' + dura + '.')]);
    }, 'El valor no puede pasar del aura ni del Rasgo de quien la influye.'),
  ],
  'c-amuletos': () => [
    calc('Activar un amuleto popular (p. 105)', [{ k: 'i', l: 'Inteligencia', v: 1 }, { k: 'c', l: 'Cultura feérica', v: 2, min: 0 }, { k: 'a', l: 'Aura', v: 2 }, { k: 'n', l: 'Nivel del efecto', v: 10, min: 0 }], v =>
      tirada(v.i + v.c + v.a, v.n, 'El amuleto actúa.', 'El amuleto no actúa.', [linea('Coste:', '1 nivel de Fatiga y 1 Punto de Informidad.')]),
    'Si el objetivo tiene Resistencia mágica hay que penetrarla; se puede sumar a la Penetración el Rasgo de Simpatía aplicable más alto.'),
  ],
  'c-sangre': () => [
    calc('Coste de un poder de Sangre feérica (p. 108)', [{ k: 'c', l: 'Coste del poder en Puntos de Poder', v: 7, min: 0 }], v => {
      const f = Math.ceil(Math.max(0, v.c) / 5);
      return { base: null, lineas: [linea('Fatiga que se pierde:', f + (f === 1 ? ' nivel' : ' niveles') + ' (1 por cada 5 puntos o fracción).')] };
    }),
  ],
  'c-habilidades': () => [
    calc('Ceremonia: modificador de grupo (p. 115)', [{ k: 's', l: 'Suma de las puntuaciones de Ceremonia', v: 6, min: 0 }, { k: 'n', l: 'Participantes', v: 4, min: 0 }, { k: 'o', l: 'Suma de (Característica + Habilidad o Método) de los demás', v: 0 }], v =>
      ({ base: null, lineas: [linea('Modificador de grupo:', (sg(v.s - pos(v.n)) || '0') + ' (puntuaciones − participantes).'), linea('Se suma al total del personaje de foco:', sg(v.s - pos(v.n) + v.o) || '0')] })),
    calc('Lanzar una maldición (p. 116)', [
      { k: 'p', l: 'Presencia', v: 2 }, { k: 'h', l: 'Lanzar maldiciones', v: 5, min: 0 }, { k: 'a', l: 'Aura', v: 2 },
      { k: 't', l: 'Qué se transfiere', op: [['9', 'Enfermedad o aflicción menor (herida leve): 9'], ['12', 'Seria (herida media, Defecto menor): 12'], ['15', 'Grave (herida grave, Defecto mayor): 15'], ['18', 'Crítica (herida incapacitante): 18'], ['m', 'Hechizo: 12 + magnitud'], ['h', 'Habilidad sobrenatural: 12 + puntuación'], ['q', 'Poder: 12 + Puntos de Poder']], v: '12' },
      { k: 'x', l: 'Magnitud, puntuación o Puntos de Poder', v: 0, min: 0 },
      { k: 'r', l: 'Quien recibe', op: [[0, 'Presente en persona: 0'], [-1, 'Conexión Arcana de décadas o más: −1'], [-3, 'Conexión Arcana de meses o años: −3'], [-6, 'Conexión Arcana de semanas o menos: −6']], v: 0 },
      { k: 'e', l: 'De otra especie (−3)', chk: true }, { k: 'b', l: 'Bono de Penetración', v: 0, min: 0 }], v => {
      const fd = isNaN(Number(v.t)) ? 12 + Math.max(0, v.x) : Number(v.t), base = v.p + v.h + v.a + Number(v.r) - (v.e ? 3 : 0), horas = Math.max(1, Math.ceil(fd / 5));
      return { base, pifia: 1,
        res: t => (t >= fd ? 'La maldición pasa. Penetración: ' + (t - fd + v.b) + '.' : 'No pasa (una pifia la pasa al lanzador).'),
        lineas: [linea('Sin el dado:', sg(base) + ' contra ' + fd + '.'), linea('Ritual:', horas + (horas === 1 ? ' hora' : ' horas') + ' (1 por cada 5 de dificultad o fracción).')] };
    }, 'Aelfred (p. 116): 2 + 5 + 5 del dado + 2 = 14; la esterilidad era la maldición de una bruja (12 + 5 = 17) y falla.'),
  ],
  'c-doctores': () => [
    calc('Aprender una Habilidad feérica (p. 117)', [{ k: 't', l: 'Total de Progreso de la estación', v: 12, min: 0 }, { k: 'o', l: 'Suma de tus otras Habilidades sobrenaturales y Artes', v: 3, min: 0 }, { k: 'r', l: 'Rango feérico', v: 6 }, { k: 'f', l: 'Es una Habilidad Favorita de tu tradición', chk: true }], v => {
      const xp = v.f ? Math.max(0, v.t) : Math.max(0, Math.min(v.t - v.o, v.r));
      return { base: null, lineas: [linea('Puntos de experiencia:', dec(!v.f && v.r < 5 ? 0 : xp)),
        linea('Resultado:', !v.f && v.r < 5 ? 'con Rango feérico menor de 5 no puede aprender una nueva.' : xp >= 5 ? 'aprende la Habilidad.' : 'no llega a los 5 puntos de la puntuación 1.')] };
    }, 'Sin ser Favorita, se restan las otras puntuaciones y no se gana más que el Rango feérico.'),
    calc('Doctor feérico como compañero mítico (p. 118)', [{ k: 'd', l: 'Puntos de Defectos (2 son obligatorios)', v: 10, min: 0 }], v => {
      const d = pos(v.d), u = Math.min(10, d);
      return { base: null, lineas: [linea('Puntos de Virtudes para gastar:', 2 * u + ' (más Zahorí gratis: ' + (2 * u + 1) + ' en total).'),
        ...(d < 2 ? [linea('Aviso:', 'Amigo feérico y Condicionado son obligatorios.')] : []), ...(d > 10 ? [linea('Aviso:', 'como máximo, 10 puntos de Defectos.')] : [])] };
    }, 'Obligatorias: Sabio, Lanzar maldiciones, Amigo feérico y Condicionado.'),
  ],
  'c-informidad': () => [
    calc('Entender lo que pasa durante una Llamada feérica (p. 119)', [{ k: 'p', l: 'Percepción', v: 0 }, { k: 'a', l: 'Atención', v: 2, min: 0 }, { k: 'w', l: 'Puntuación de Informidad', v: 3, min: 0 }, { k: 'g', l: 'Puntos de Informidad ganados', v: 2, min: 0 }], v =>
      tirada(v.p + v.a, 3 * (Math.max(0, v.w) + Math.max(0, v.g)), 'Entiende lo que ocurre a su alrededor.', 'Sigue aturdido.'),
    'La Llamada llega al ganar 2 o más Puntos de Informidad a la vez. Actuar en la escena usa la misma tirada y dificultad (p. 120).'),
    calc('Resolver la Llamada feérica (p. 120)', [{ k: 'p', l: 'Percepción', v: 0 }, { k: 'c', l: 'Concentración', v: 2, min: 0 }, { k: 'w', l: 'Puntuación de Informidad', v: 3, min: 0 }, { k: 'r', l: 'Rango feérico', v: 2 }], v => {
      const fd = (Math.max(0, v.w) - v.r) * 3, base = v.p + v.c;
      const fuera = bien => (bien && v.r >= 10) || (!bien && v.r <= -10) ? ' No regresa: se convierte en un ser feérico.' : '';
      return { base, pifia: 1, res: t => (t > fd ? 'Positiva: un Rasgo +1 nuevo, o +1 a uno apropiado.' + fuera(true) : 'Negativa: un Rasgo −1 nuevo, o −1 a uno apropiado.' + fuera(false)),
        lineas: [linea('Sin el dado:', sg(base) + '; hay que superar ' + fd + '.')] };
    }, 'Solo si la escena no se ha resuelto jugando (unos quince minutos).'),
  ],
};
