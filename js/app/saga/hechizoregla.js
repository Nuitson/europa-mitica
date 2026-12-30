/* Reglas del capítulo IX «Hechizos» del libro básico, como funciones puras (no importa nada): alcances, duraciones y objetivos con sus
   magnitudes, nivel de una variante, límites de los hechizos formulaicos y espontáneos, tamaño de los objetivos, sentidos mágicos,
   protecciones, requisitos y daño de los hechizos. */

export const ALCANCES = [['Personal', 0], ['Toque', 1], ['Ocular', 1], ['Voz', 2], ['Visual', 3], ['Conexión Arcana', 4]];
export const DURACIONES = [['Momentánea', 0], ['Concentración', 1], ['Diámetro', 1], ['Solar', 2], ['Anillo', 2], ['Lunar', 3], ['Anual', 4]];
export const OBJETIVOS = [['Individuo', 0], ['Círculo', 0], ['Parte', 1], ['Grupo', 2], ['Sala', 2], ['Estructura', 3], ['Límite', 4]];
/* los sentidos mágicos son objetivos equivalentes (Intellego): el de la Vista, sin ritual */
export const SENTIDOS = [['Gusto', 'Individuo', 0, 'La información viene a través del sentido del gusto. El objetivo es equivalente a Individuo.'], ['Tacto', 'Parte', 1, 'Percibes la información a través del sentido del tacto. El objetivo es equivalente a Parte.'],
  ['Olfato', 'Grupo', 2, 'Percibes la información a través del sentido del olfato. El objetivo es equivalente a Grupo.'], ['Oído', 'Estructura', 3, 'Percibes la información a través del sentido del oído. El objetivo es equivalente a Estructura.'],
  ['Vista', 'Límite, pero sin Magia Ritual', 4, 'Percibes la información a través del sentido de la vista. El objetivo es equivalente a Límite, pero no requiere el uso de Magia Ritual.']];

const sinTilde = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const ALIAS = {
  alc: { personal: 0, toque: 1, ojo: 1, ocular: 1, voz: 2, vista: 3, visual: 3, 'conexion arcana': 4, conexion: 4, ca: 4 },
  dur: { momentaneo: 0, momentanea: 0, mom: 0, concentracion: 1, conc: 1, diametro: 1, diam: 1, sol: 2, solar: 2, anillo: 2, luna: 3, lunar: 3, anual: 4, ano: 4 },
  obj: { individuo: 0, ind: 0, circulo: 0, gusto: 0, parte: 1, tacto: 1, grupo: 2, habitacion: 2, sala: 2, olfato: 2, estructura: 3, oido: 3, limite: 4, vista: 4 }
};
/* magnitudes de un valor escrito a mano o del catálogo («Ojo», «Anual», «Habitación»…); null si no se reconoce */
export function mag(cat, txt) {
  const k = sinTilde(txt).replace(/[.,;(].*$/, '').trim(), t = ALIAS[cat];
  return k in t ? t[k] : null;
}
export const nombreCanon = (cat, txt) => {
  const m = mag(cat, txt), lista = cat === 'alc' ? ALCANCES : cat === 'dur' ? DURACIONES : OBJETIVOS;
  if (m == null) return String(txt || '');
  const k = sinTilde(txt);
  const e = lista.find(x => sinTilde(x[0]) === k) || lista.find(x => x[1] === m && (cat !== 'obj' || sinTilde(x[0]) !== 'circulo'));
  return e ? e[0] : String(txt || '');
};

/* sube o baja un nivel k magnitudes: por debajo de 5 una magnitud vale un nivel, y desde 5 vale cinco */
export function sube(n, k) {
  let r = Number(n) || 0;
  for (let i = 0; i < Math.max(0, k); i++) r = r < 5 ? r + 1 : r + 5;
  return r;
}
export function baja(n, k) {
  let r = Number(n) || 0;
  for (let i = 0; i < Math.max(0, k); i++) r = r <= 5 ? Math.max(1, r - 1) : r - 5;
  return Math.max(1, r);
}
export const cambia = (n, delta) => (delta >= 0 ? sube(n, delta) : baja(n, -delta));

/* nivel de la variante de un hechizo que cambia su alcance, duración u objetivo: { nivel, delta, de, a }. otra(cat, txt): las magnitudes de uno que no es de la
   lista común (los de un Misterio: rdomisterio.js) */
export function variante(nivel, de, a, otra) {
  const m = (k, v) => { const x = mag(k, v); return x == null && otra ? otra(k, v) || 0 : x || 0; };
  const g = o => m('alc', o.alc) + m('dur', o.dur) + m('obj', o.obj);
  const delta = g(a) - g(de);
  return { nivel: cambia(nivel, delta), delta: delta, de: g(de), a: g(a) };
}

/* lo que el libro prohíbe: avisos de un hechizo { nivel, alc, dur, obj, ritual } */
export function limites(o) {
  const av = [], rit = !!o.ritual, niv = Number(o.nivel) || 0;
  const dur = sinTilde(o.dur), obj = sinTilde(o.obj), esSentidoVista = obj === 'vista';
  if (!rit) {
    if (mag('dur', o.dur) === 4 && /anual|ano/.test(dur)) av.push('Los hechizos formulaicos y espontáneos no pueden tener duración Anual.');
    if (obj === 'limite') av.push('Los hechizos formulaicos y espontáneos no pueden tener Objetivo Límite.');
    if (niv > 50) av.push('Los hechizos formulaicos y espontáneos no pueden tener un nivel mayor a 50 (este tiene ' + niv + ').');
  }
  if (rit && niv > 0 && niv < 20) av.push('Los hechizos rituales son siempre al menos de nivel 20, incluso si el cálculo de su nivel fuera menor.');
  if (esSentidoVista && rit) av.push('Vista: Percibes la información a través del sentido de la vista. El objetivo es equivalente a Límite, pero no requiere el uso de Magia Ritual.');
  if (/anillo/.test(dur)) av.push('Anillo: El anillo debe dibujarse físicamente mientras se lanza el hechizo. El magus puede utilizar la magia para hacerlo, pero no debe tener un Alcance mayor que Toque. El magus no puede moverse más rápidamente que diez metros por asalto (un metro por segundo) mientras lo dibuja. El lanzamiento de un hechizo que no sea un ritual debe extenderse para permitir el dibujo de un anillo mayor. De todas maneras, el lanzador debe hacer tiradas de Inteligencia + Concentración de 6+ cada asalto para mantener la concentración en el hechizo, y si alguien destruye el anillo en cualquier momento antes de completarse, el hechizo pifia automáticamente.');
  const obligado = !rit && (/anual/.test(dur) || obj === 'limite' || niv > 50);
  return { av: av, ritualObligado: obligado, nivelRitual: rit ? Math.max(20, niv) : niv };
}

/* ---- tamaño del objetivo ---- */
/* Individuos estándar que caben en el tamaño base de cada objetivo */
export const TAM_BASE = { Individuo: 1, Parte: 1, Grupo: 10, Sala: 100, Estructura: 1000 };
export const TAM_TXT = { Individuo: 'Base Individuo: Lo determina la Forma.', Parte: 'Una Parte que sea el objetivo de un hechizo podría ser hasta de tamaño base Individuo.',
  Grupo: 'El tamaño base Grupo contiene tanta masa como diez Individuos estándar de la Forma dada.', Sala: 'El tamaño base Sala es lo suficientemente grande como para albergar a cien Individuos estándar algo apretujados.',
  Estructura: 'El tamaño base Estructura contiene diez Salas estándar, repartidas entre una o más plantas.', Límite: 'El tamaño base Límite es el mismo para todas las Formas, cien metros de diámetro.' };
/* magnitudes que hay que añadir para afectar «veces» veces el tamaño base del objetivo (Límite: veces es el diámetro en metros) */
export function magsDeTamano(tipo, veces) {
  const v = Number(veces) || 0;
  if (v <= 0) return 0;
  if (tipo === 'Límite') return Math.max(0, Math.ceil(2 * Math.log10(v / 100) - 1e-9));
  return Math.max(0, Math.ceil(Math.log10(v / (TAM_BASE[tipo] || 1)) - 1e-9));
}
/* cuánto cabe con k magnitudes añadidas: multiplicador del tamaño base (Límite: diámetro en metros) */
export function tamanoCon(tipo, k) {
  if (tipo === 'Límite') return 100 * Math.pow(10, Math.max(0, k) / 2);
  return (TAM_BASE[tipo] || 1) * Math.pow(10, Math.max(0, k));
}

/* ---- duraciones ---- */
export const minutosConcentracion = conc => 15 * Math.max(0, Number(conc) || 0);
export const DIAMETRO = 'casi dos minutos (veinte asaltos de combate)';

/* ---- protecciones ---- */
/* la guía de una protección se da con alcance Toque, duración Anillo y objetivo Círculo (tres magnitudes); devuelve el nivel de la variante */
export function proteccion(nivelGuia, alc, dur, obj) {
  return variante(nivelGuia, { alc: 'Toque', dur: 'Anillo', obj: 'Círculo' }, { alc: alc, dur: dur, obj: obj });
}

/* ---- requisitos ---- */
const TEC = ['Creo', 'Intellego', 'Muto', 'Perdo', 'Rego'], FOR = ['Animal', 'Aquam', 'Auram', 'Corpus', 'Herbam', 'Ignem', 'Imaginem', 'Mentem', 'Terram', 'Vim'];
export const esTec = a => TEC.includes(a);
export const esForma = a => FOR.includes(a);
/* los requisitos de un hechizo: la lista de la ficha, o las Artes que nombra el texto del catálogo («Animal») */
export function reqDe(s, cat) {
  if (s && Array.isArray(s.req)) return s.req.filter(a => esTec(a) || esForma(a));
  const t = cat && cat.req ? String(cat.req) : '';
  return TEC.concat(FOR).filter(a => new RegExp('\\b' + a + '\\b', 'i').test(t));
}
/* puntuación de una Técnica y una Forma con requisitos: de cada clase, la más baja entre la principal y los requisitos.
   pun(arte) → su puntuación; devuelve { tec, forma, usadaT, usadaF } */
export function conRequisitos(tec, forma, req, pun) {
  const ts = [tec].concat(req.filter(esTec)), fs = [forma].concat(req.filter(esForma));
  const bajo = lista => lista.reduce((m, a) => (pun(a) < pun(m) ? a : m), lista[0]);
  const ut = bajo(ts), uf = bajo(fs);
  return { tec: pun(ut), forma: pun(uf), usadaT: ut, usadaF: uf };
}

/* ---- daño ---- */
/* «+15 de daño» o «daño … +15» en la descripción de un hechizo; null si no causa un daño fijo */
export function danoDe(...textos) {
  const t = textos.filter(Boolean).join(' ');
  let m = t.match(/\+\s*(\d{1,3})\s*(?:puntos?\s+)?(?:de\s+|al\s+|a\s+la\s+)?da[ñn]o/i);
  if (!m) m = t.match(/da[ñn]o\s+(?:de\s+|igual\s+a\s+|del\s+)?(?:un\s+)?(?:dado\s+de\s+estr[eé]s\s+)?\+\s*(\d{1,3})/i);
  return m ? Number(m[1]) : null;
}
