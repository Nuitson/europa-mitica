/* Calculadoras de Magia Antigua: magia hiperbórea (p. 103-132). */
import { calc, linea } from './tradiciones.js';
import { tirada, avance, aprehension, magnitud } from './ancalc_a.js';

const pos = n => Math.max(0, Math.floor(n));
const fdDe = nivel => Math.ceil(nivel / 3);
const DESC = { k: 'desc', l: 'Descendiente Hiperbóreo', op: [[0, 'No'], [2, 'Menor'], [4, 'Mayor']] };
const MODS = [DESC, { k: 'hip', l: 'Lengua Muerta: hiperbóreo', v: 0, min: 0 }, { k: 'dev', l: 'Estaciones de devoción (+3, máx. 3)', v: 0, min: 0 },
  { k: 'dis', l: 'Días sin recitar (−1, máx. 20)', v: 0, min: 0 },
  { k: 'per', l: 'Defecto de personalidad', op: [[0, 'Ninguno que cuente'], [1, 'Honorable menor: +1'], [3, 'Honorable mayor: +3'], [-1, 'Deshonroso menor: −1'], [-3, 'Deshonroso mayor: −3']] }];
const mods = v => Number(v.desc) + pos(v.hip) + 3 * Math.min(3, pos(v.dev)) - Math.min(20, pos(v.dis)) + Number(v.per);

export const CALC = {
  'h-himnos': () => [
    tirada('Recitar un himno para infundirse un Poder (pp. 106-107)', [
      { k: 'com', l: 'Comunicación', v: 1 }, { k: 'him', l: 'Himno', v: 1, min: 0 }, { k: 'aura', l: 'Aura', v: 2 },
      ...MODS.map(m => (m.k === 'dev' ? { ...m, v: 1 } : m)),
      { k: 'n', l: 'Nivel del Poder (con sus modificadores)', v: 15, min: 0 }, { k: 'viejo', l: 'Si mejora un Poder: nivel que tenía', v: 0, min: 0 }
    ], v => {
      const dif = Math.max(0, pos(v.n) - pos(v.viejo)), fd = fdDe(dif);
      return { mod: v.com + v.him + v.aura + mods(v), fd, ok: 'Se lo infunde al acabar la estación.', mal: 'No se lo infunde.',
        lineas: [linea('Niveles que gasta:', String(dif) + '.'), linea('Invocarlo de noche:', (fdDe(pos(v.n)) * 15) + ' minutos.'),
          ...(v.dis >= 20 ? [linea('Ojo:', 'tras 20 días sin recitar, hacerlo no tiene ningún beneficio.')] : [])] };
    }, { dado: 'no', nota: 'Al mejorar un Poder, el factor sale de la diferencia de niveles (aquí dividida entre 3, como las demás).' }),
    calc('Niveles de Poder disponibles (pp. 104 y 109)', [
      { k: 'h', l: 'Himno', v: 1, min: 0 }, { k: 'vis', l: 'Peones de vis gastados', v: 0, min: 0 }, { k: 'usa', l: 'Niveles ya infundidos', v: 0, min: 0 }
    ], v => {
      const t = 15 * pos(v.h) + pos(v.vis);
      return { base: null, lineas: [linea('Niveles:', t + ' (15 por punto y 1 por peón); libres ' + (t - pos(v.usa)) + '.')] };
    }, 'Sin ayuda externa, unos 150 niveles por himno como mucho.'),
    tirada('Encontrar una fuente de himno (p. 107)', [{ k: 'int', l: 'Inteligencia', v: 0 }, { k: 'cm', l: 'Conocimiento Mágico', v: 0, min: 0 }],
      v => ({ mod: v.int + v.cm, fd: 21, ok: 'Encuentra un maestro, un fragmento o una reliquia.', mal: 'Nada útil (con pifia, pierde la estación o sufre un engaño).' })),
    calc('Control de Iluminación (pp. 105-106)', [
      { k: 'vit', l: 'Vitalidad', v: 2 }, { k: 'con', l: 'Concentración', v: 5, min: 0 }, { k: 'him', l: 'Himno más alto', v: 11, min: 0 },
      { k: 'pun', l: 'Puntuación de Informidad (ya actualizada)', v: 9, min: 0 }, { k: 'gan', l: 'Puntos de Informidad ganados ahora', v: 3, min: 0 },
      { k: 'tot', l: 'Puntos de Informidad totales', v: 226, min: 0 }, { k: 'aura', l: 'Aura', v: 3 }, { ...DESC, v: 4 },
      { k: 'niv', l: 'Niveles de Poderes infundidos', v: 450, min: 0 }, { k: 'd2', l: 'Dado de estrés de la dificultad', v: 0, min: 0 }
    ], v => {
      const base = v.vit + v.con + v.him, sin = v.pun + v.aura - Number(v.desc) + Math.floor(pos(v.niv) / 30), fd = sin + pos(v.gan) + pos(v.d2);
      return { base, pifia: 1, res: t => (t >= fd ? 'Conserva el control.' : 'Lo arrastra la Luz de Apolo.'),
        lineas: [linea('Control sin el dado:', String(base) + '.'), linea('Factor de Dificultad:', String(fd) + (v.d2 ? '.' : ' más su dado de estrés.')),
          ...(v.gan <= 2 ? [linea('Aviso:', 'solo se tira al ganar más de 2 puntos a la vez.')] : []),
          linea('Si falla:', pos(v.tot) + ' horas transformado. Al acabar, superar ' + sin + ' sin dado en la dificultad; si no, un día más y repite con −1 acumulativo.'),
          linea('Fallar a propósito:', 'gana ' + Math.max(0, sin) + ' puntos de Informidad más y otros tantos px de Himno (' + (pos(v.tot) + Math.max(0, sin)) + ' horas en total).')] };
    })
  ],

  'h-nombres': () => [
    calc('Poderes de nivel variable de Azai (pp. 110-111)', [{ k: 'n', l: 'Nivel del Poder', v: 30, min: 0 }], v => ({ base: null, lineas: [
      linea('Numina de Apolo, Resistencia mágica:', String(Math.max(0, pos(v.n) - 5)) + ' (nivel − 5).'),
      linea('El carro de los cisnes, Poder aparente:', String(Math.max(0, (pos(v.n) - 15) / 2)) + ' ((nivel − 15) / 2).'),
      linea('Factor de Dificultad:', String(fdDe(pos(v.n))) + '; de noche, ' + fdDe(pos(v.n)) * 15 + ' minutos.')] })),
    tirada('Hacerse pasar por espíritu: Dirigirse a grandes alturas (p. 112)', [
      { k: 'com', l: 'Comunicación', v: 0 }, { k: 'emb', l: 'Embaucar', v: 0, min: 0 }, { k: 'per', l: 'Percepción del espíritu', v: 0 }, { k: 'pod', l: 'Poder del espíritu', v: 10, min: 0 }
    ], v => ({ mod: v.com + v.emb, fd: v.per + Math.ceil(pos(v.pod) / 2), ok: 'Lo toman por uno de los suyos.', mal: 'No engaña.' }))
  ],

  'h-coros': () => [
    calc('Consagración en coro (pp. 114-116)', [
      { k: 'n', l: 'Nivel del efecto', v: 60, min: 0 }, { k: 'ex', l: 'Himnos de más (+5 niveles cada uno)', v: 0, min: 0 },
      { k: 'com', l: 'Comunicación del principal', v: 2 }, { k: 'him', l: 'Himno del principal', v: 6, min: 0 }, { k: 'mod', l: 'Aura y otros modificadores', v: 0 },
      { k: 'num', l: 'Demás participantes', v: 5, min: 0 }, { k: 'pc', l: 'Comunicación de cada uno', v: 1 }, { k: 'ph', l: 'Himno de cada uno', v: 4, min: 0 },
      { k: 'sin', l: 'Sin líder', chk: true }, { k: 'dias', l: 'Tiempo', op: [[0, '1 día: +0'], [1, '3 días: +1'], [2, '7 días: +2'], [3, '14 días: +3'], [4, '21 días: +4'], [5, '28 días: +5']] }
    ], v => {
      const fd = fdDe(pos(v.n) + 5 * pos(v.ex)), bono = pos(v.num) * (v.pc + v.ph) - (v.sin ? pos(v.num) : 0), t = v.com + v.him + v.mod + Number(v.dias) + bono;
      return { base: null, lineas: [linea('Factor de Dificultad:', String(fd) + '.'), linea('Vis:', fd + ' peones.'), linea('Bono de Ceremonia:', String(bono) + '.'),
        linea('Total:', t + (t >= fd ? ': se cumple.' : ': no basta.'))] };
    }, 'El efecto no se infunde y solo se hace una vez. Con líder, su Ceremonia decide cuántos pueden contribuir.')
  ],

  'h-reliquias': () => [
    tirada('Encantar una reliquia (pp. 116-117)', [
      { k: 'int', l: 'Inteligencia', v: 2 }, { k: 'him', l: 'Himno', v: 6, min: 0 }, { k: 'aura', l: 'Aura', v: 4 },
      ...MODS.map(m => (m.k === 'desc' ? { ...m, v: 4 } : m.k === 'hip' ? { ...m, v: 6 } : m.k === 'per' ? { ...m, v: 1 } : m)),
      { k: 'fm', l: 'Bono de forma y material', v: 0 }, { k: 'n', l: 'Nivel del Poder', v: 40, min: 0 },
      { k: 'ab', l: 'Peones que costaría abrir (0 si ya está abierto)', v: 20, min: 0 }
    ], v => {
      const fd = fdDe(pos(v.n)), pe = Math.ceil(pos(v.n) / 10);
      return { mod: v.int + v.him + v.aura + mods(v) + v.fm, fd, ok: 'Queda encantado.', mal: 'No se encanta.',
        lineas: [linea('Puntos de Informidad:', 2 * (pos(v.ab) + pe) + ' (2 por peón: ' + pos(v.ab) + ' de abrir y ' + pe + ' del efecto).')] };
    }, { dado: 'no', nota: 'Una estación por Poder. En el ejemplo de la p. 118 el libro da total 21 y 24 puntos; con sus reglas salen 23 y 48.' })
  ],

  'h-integrar': () => [
    aprehension('Aprehensión hiperbórea (pp. 119-120)', [
      { k: 'fu', l: 'Fuente', op: [[0, 'Otra'], [-2, 'Fragmento corto de himno: −2'], [2, 'Fragmento casi completo: +2'], [2.1, 'Reliquia que funciona: +2'], [-2.1, 'Reliquia dañada: −2'], [-3, 'Reliquia profanada o sin poderes: −3']] },
      { k: 'hip', l: 'Lengua Muerta: hiperbóreo', v: 0, min: 0 }
    ], v => Math.round(Number(v.fu)) + Math.min(3, Math.max(0, pos(v.hip) - 4))),
    avance('Integrar la magia hiperbórea (p. 119)', [[30, 'Duración de 19 años'], [35, 'Viaje del espíritu'], [70, 'Magia permanente sin vis'], [65, 'Encantamiento sin vis'],
      [60, 'Sin límites de forma, material y tamaño'], [65, 'Encantar efectos rituales']], { nota: 'El Director de Juego puede variar 3 a 5 puntos.' })
  ],

  'h-basilica': () => [
    tirada('Investigar dónde está la Basílica (p. 121)', [{ k: 'int', l: 'Inteligencia', v: 0 }, { k: 'co', l: 'Conocimiento de la Orden de Hermes', v: 0, min: 0 }],
      v => ({ mod: v.int + v.co, fd: 21 }), { nota: 'Una estación.' }),
    tirada('Resistir la posesión de un nekuomanteioi (p. 126)', [{ k: 'vit', l: 'Vitalidad', v: 0 }, { k: 'con', l: 'Concentración', v: 0, min: 0 }],
      v => ({ mod: v.vit + v.con, fd: 9, ok: 'Resiste.', mal: 'Poseído un día entero; puede volver a resistirse cada día.' }), { dado: 'escrito' }),
    calc('Usar el fantasma como Conexión Arcana (p. 126)', [
      { k: 'n', l: 'Nivel del hechizo Intellego', v: 20, min: 0 }, { k: 't', l: 'Para ver', op: [[4, 'El pasado: +4 magnitudes'], [5, 'El futuro: +5 magnitudes']] }
    ], v => {
      let l = pos(v.n);
      for (let i = 0; i < Number(v.t); i++) l = l < 5 ? l + 1 : l + 5;
      return { base: null, lineas: [linea('Nivel:', l + ' (pasa a ser Ritual).'), linea('Informidad:', magnitud(l) + ' puntos.')] };
    })
  ]
};
