/* Calculadoras de «Reinos de Poder: Feérico», grupo b (cap. 2, el Reino Feérico, pp. 20-44): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   El Umbral, la Puntuación de Fábula, las ofertas creativas, el paso del tiempo al salir, los finales de Elíseo y Eudokia y la tabla aleatoria de elementos. */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';
import { simple } from './labasist.js';
import { anotaTirada } from './registrotiradas.js';

const pos = n => Math.max(0, Math.floor(n));
const tirada = (base, fd, si, no, lineas) => ({ base, pifia: 1, res: t => (t >= fd ? si(t) : no(t)),
  lineas: [...(lineas || []), linea('Sin el dado:', sg(base) + ' contra ' + fd + '.')] });

// «1 día feérico dura…» por Puntuación de Fábula efectiva (p. 30): [texto, cantidad, unidad]
const TIEMPO = [['1 hora', 1, 'hora'], ['12 horas', 12, 'hora'], ['1 día', 1, 'día'], ['3 días', 3, 'día'], ['1 semana', 1, 'semana'], ['1 mes', 1, 'mes'], ['1 estación', 1, 'estación'], ['1 año', 1, 'año']];
const PLURAL = { hora: 'horas', 'día': 'días', semana: 'semanas', mes: 'meses', 'estación': 'estaciones', 'año': 'años' };

/* tabla aleatoria de elementos (p. 44), tal como la trae data/rf-b.json: columnas, el primer dado; filas, el segundo */
function elementos() {
  const out = h('ul', { class: 'ef-list', 'aria-live': 'polite' });
  const boton = h('button', { type: 'button', class: 'btn', onclick: async () => {
    let tablas;
    try {
      const d = await (await fetch('data/rf-b.json')).json();
      tablas = d.sec.find(s => s.id === 'b-elementos').bloques.filter(b => b.tabla).map(b => b.tabla);
    } catch (e) { out.replaceChildren(h('li', { text: 'No se pudo cargar la tabla.' })); return; }
    out.replaceChildren(...tablas.map(t => {
      const a = simple(), b = simple(), nombre = t.t.replace(/\s*\(.*\)$/, ''), sale = t.filas[b - 1][a];
      anotaTirada({ n: 'Elementos de la historia: ' + nombre, tipo: 'simple', dados: [a, b], total: a });
      return h('li', null, [h('b', { text: nombre + ' (' + a + ', ' + b + '): ' }), sale]);
    }));
  } }, 'Tirar descriptor y objeto');
  return h('section', null, [h('h3', { class: 'm-sub', text: 'Elemento de la historia al azar (p. 44)' }), h('div', { class: 'actions' }, boton), out]);
}

export const CALC = {
  'b-umbrales': () => [
    calc('Fuerza del Umbral (Threshold Strength; p. 21)', [
      { k: 't', l: 'Aura del lugar', op: [['f', 'Feérica (o ninguna, con 0)'], ['d', 'Dominio'], ['r', 'Regio feérica'], ['o', 'Otra: escribe el modificador']], v: 'f' }, { k: 'a', l: 'Puntuación del aura (o modificador)', v: 3 },
      { k: 'b', l: 'Regio: aura feérica de la base', v: 0, min: 0 }], v => {
      const m = v.t === 'd' ? -4 * Math.max(0, v.a) : v.t === 'r' ? v.a + Math.max(0, v.b) : v.a;
      return { base: null, lineas: [linea('Modificador de aura:', sg(m) || '0'), linea('Puntos de Umbral que hacen falta:', dec(Math.max(0, (13 - m) * 3)) + '  ((13 − modificador) × 3).')] };
    }, 'Errata: la p. 21 da 15 a una regio de 5 sobre un aura feérica de 2; con la fórmula sale 18.'),
    calc('Puntos de Umbral reunidos (pp. 21-23)', [
      { k: 'geo', l: 'Frontera cruzada', op: [[0, 'Ninguna'], [3, 'Insignificante: 3'], [6, 'Menor: 6'], [9, 'Significativa o Paso: 9'], [12, 'Mayor: 12']], v: 6 },
      { k: 'per', l: 'Se cruza perdido (+3)', chk: true },
      { k: 'mom', l: 'Momento', op: [[0, 'Ninguno'], [1, 'Luna nueva: 1'], [3, 'Luna llena o fiesta pagana: 3'], [6, 'Solsticio: 6'], [9, 'Equinoccio: 9']], v: 0 },
      { k: 'vd', l: 'Virtudes y Defectos feéricos (solo el más alto)', op: [[0, 'Ninguno'], [3, 'Virtudes menores o Defectos: 3'], [9, 'Virtudes mayores: 9']], v: 0 },
      { k: 'cam', l: 'Cambio en la vida', op: [[0, 'Ninguno'], [9, 'Menor (pubertad, menopausia): 9'], [12, 'Pequeño con celebración: 12'], [15, 'Importante: 15'], [18, 'Grande con ceremonia religiosa: 18']], v: 18 },
      { k: 'emo', l: 'Emoción extrema (3 + Rasgo)', chk: true }, { k: 'ras', l: 'Rasgo de Personalidad (Defecto: +3 menor, +6 mayor)', v: 0 },
      { k: 'art', l: 'Obra de arte: Destreza o Comunicación + Habilidad', v: 0, min: 0 }, { k: 'ser', l: 'Puntos de un ser feérico (Espíritu ausente)', v: 0, min: 0 },
      { k: 'fz', l: 'Fuerza del Umbral', v: 24, min: 0 }], v => {
      const total = Number(v.geo) + (v.per ? 3 : 0) + Number(v.mom) + Number(v.vd) + Number(v.cam) + (v.emo ? 3 + Math.max(0, v.ras) : 0) + Math.max(0, v.art) + Math.max(0, v.ser);
      return { base: null, lineas: [linea('Puntos de Umbral:', dec(total) + ' de ' + v.fz + '.'),
        linea('Resultado:', total >= v.fz ? 'aparece el Umbral.' : 'faltan ' + dec(v.fz - total) + '; no se puede repetir sin cambiar algo, y nunca antes de la próxima salida de la luna.')] };
    }, 'Ejemplo de Branoic: boda por la iglesia (18) y confluencia de arroyos (6) = 24, con aura feérica 5.'),
    calc('Amuleto de Viaje arcadiano (p. 23)', [{ k: 'c', l: 'Destreza o Comunicación', v: 2 }, { k: 'hab', l: 'Artesanía o Profesión', v: 4, min: 0 }],
      v => tirada(v.c + v.hab, 18, () => 'Amuleto hecho: tira ahora el Total de Viaje arcadiano.', () => 'El amuleto no sirve.'), 'Se tarda al menos 10 minutos.'),
    calc('Total de Viaje arcadiano (Puntos de Umbral; p. 23)', [{ k: 'p', l: 'Percepción', v: 1 }, { k: 'hab', l: 'Habilidad usada en el amuleto', v: 4, min: 0 }, { k: 'a', l: 'Aura', v: 3 }], v => {
      const base = v.p + v.hab + v.a;
      return { base, pifia: 1, res: () => 'Son los Puntos de Umbral que aporta.', lineas: [linea('Sin el dado:', sg(base))] };
    }, 'Viajan con el mago tantos como su puntuación en Magia feérica.'),
    calc('Pistas sobre el Guardián (p. 24)', [{ k: 'i', l: 'Inteligencia', v: 1 }, { k: 'c', l: 'Cultura feérica', v: 2, min: 0 }],
      v => tirada(v.i + v.c, 6, () => 'Entiendes qué elección lleva al Reino Feérico.', () => 'Sin pistas.')),
  ],
  'b-aventuras': () => [
    calc('Puntuación de Fábula (Story Score; p. 26)', [{ k: 'f', l: 'Puntuación de Fábula actual', v: 2, min: 0 }, { k: 'pt', l: 'Puntos de Fábula disponibles', v: 3, min: 0 }], v => {
      const f = pos(v.f), coste = f + 1, pt = pos(v.pt);
      return { base: null, lineas: [linea('Gastar 1 Punto de Fábula:', '+' + f + ' a una tirada.'),
        linea('Subir a ' + (f + 1) + ':', coste + (coste === 1 ? ' Punto' : ' Puntos') + (pt >= coste ? '; te quedarían ' + (pt - coste) + '.' : '; faltan ' + (coste - pt) + '.'))] };
    }),
  ],
  'b-creatividad': () => [
    calc('Total de Oferta (p. 27)', [
      { k: 'c', l: 'Comunicación', v: 3 }, { k: 'hab', l: 'Encanto, Profesión o Artesanía', v: 5, min: 0 },
      { k: 'of', l: 'Bono de la oferta (solo el más alto)', op: [[0, 'Ninguno'], [1, 'Bienes menores (pan, cerveza…): +1'], [2, 'Artesanías: +2'], [3, 'Creatividad o algo muy deseable: +3']], v: 3 },
      { k: 'ar', l: 'Reputación artística (+1 por cada 3)', v: 0, min: 0 }, { k: 'pa', l: 'Poder cedido por un patrón (+1 por cada 5)', v: 0, min: 0 },
      { k: 'pr', l: 'Promesa', op: [[-6, 'Acciones mundanas: −6'], [-3, 'Acciones simbólicas simples: −3'], [0, 'Una historia convencional: 0'], [3, 'Plan astuto y arriesgado: +3']], v: -6 },
      { k: 'ca', l: 'Cambio', op: [['3', 'Un objeto del entorno: +3'], ['0', 'El entorno inmediato: 0'], ['-3', 'Intenciones de un ser feérico (o su motivo): −3'], ['-6', 'Su forma de pensar (o su papel entero): −6']], v: '3' },
      { k: 'fd', l: 'Amenaza que se esquiva', op: [[6, 'Trivial: 6'], [9, 'Menor: 9'], [12, 'Seria: 12'], [15, 'Mayor: 15'], [18, 'Abrumadora: 18']], v: 12 },
      { k: 'el', l: 'Lugar', op: [['n', 'Arcadia o Eudokia'], ['e', 'Elíseo (−6 al total)'], ['r', 'Elíseo, para enderezar la historia (dificultad −3)']], v: 'n' }], v => {
      const base = v.c + v.hab + Number(v.of) + Math.ceil(Math.max(0, v.ar) / 3) + Math.ceil(Math.max(0, v.pa) / 5) + Number(v.pr) + Number(v.ca) + (v.el === 'e' ? -6 : 0);
      const fd = Number(v.fd) - (v.el === 'r' ? 3 : 0);
      return tirada(base, fd, () => 'La oferta se acepta: el cambio ocurre y la promesa obliga.', () => 'Rechazada: la promesa no obliga, pero el coste se paga.',
        [linea('Coste:', '1 Punto de Fábula y 1 nivel de Fatiga a largo plazo, se acepte o no.')]);
    }, 'El juglar de la p. 29 parte de 8 + 3 = 11: cabaña −3, cantar a la primavera −6, doncella de hielo −6, regalo a la Reina −3.'),
    calc('Salir con Viaje arcadiano merinita (p. 29)', [{ k: 'a', l: 'Modificador de aura del destino', v: 3 }, { k: 'x', l: 'Tienes una Conexión Arcana con el destino (−6)', chk: true }], v =>
      ({ base: null, lineas: [linea('Total de Viaje arcadiano que hace falta:', dec(Math.max(0, (13 - v.a) * 3 - (v.x ? 6 : 0))))] })),
  ],
  'b-salir': () => [
    calc('Cuánto tiempo ha pasado (p. 30)', [{ k: 'f', l: 'Puntuación de Fábula final (la menor del grupo)', v: 5, min: 0 }, { k: 'w', l: 'Puntos de Informidad que tomas', v: 3, min: 0 }, { k: 'd', l: 'Días pasados en el Reino Feérico', v: 4, min: 0 }], v => {
      const e = Math.max(0, pos(v.f) - pos(v.w)), t = TIEMPO[Math.min(7, e)], n = Math.max(0, v.d) * t[1];
      return { base: null, lineas: [linea('Puntuación efectiva:', String(e) + ' (1 día feérico = ' + t[0] + ').'), linea('En el mundo mortal:', dec(n) + ' ' + (n === 1 ? t[2] : PLURAL[t[2]]) + '.')] };
    }, 'En grupo, todos toman la Informidad necesaria para igualarse al de menor puntuación efectiva. Envejecen por el tiempo pasado allí, no por el mortal.'),
  ],
  'b-eliseo': () => [
    calc('Recompensa de una búsqueda Elísea (p. 38)', [{ k: 'p', l: 'Puntos de Fábula ganados', v: 7, min: 0 }], v =>
      ({ base: null, lineas: [linea('Resultado:', v.p >= 10 ? 'éxito absoluto (+3).' : v.p >= 7 ? 'éxito logrado (+2).' : v.p >= 4 ? 'éxito mediocre (+1).' : 'fracaso.')] })),
  ],
  'b-eudokia': () => [
    calc('Qué deja una historia de Eudokia (p. 39)', [{ k: 'b', l: 'Decisiones que acercan al tema', v: 3, min: 0 }, { k: 'm', l: 'Decisiones que alejan', v: 1, min: 0 }], v => {
      const b = pos(v.b), m = pos(v.m);
      const r = b > m ? 'Virtud ' + (m ? 'menor' : 'mayor') + ', compensada con un Defecto Amuleto ' + (m ? 'menor' : 'mayor') + '.'
        : m > b ? 'Defecto ' + (b ? 'menor' : 'mayor') + ', que dura tanto como el tiempo pasado en el Reino Feérico.' : 'el libro no dice qué pasa con un empate.';
      return { base: null, lineas: [linea('Resultado:', r)] };
    }),
  ],
  'b-elementos': () => [elementos()],
};
