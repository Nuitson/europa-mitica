/* Calculadoras de «El Reino del Poder Mágico», grupo B (cap. IV, «Creación de Personajes Mágicos»): CALC[id de pestaña] = () => [nodos]:
   la recuperación de Poder en un aura, la Penetración y la Iniciativa de un poder, Gigantesco y Minúsculo, el Total de Avance, la
   Transformación (con y sin vis) y la Aclimatación. Reglas de «Reinos de Poder: La Magia» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });
const entero = n => Math.round(Number(n) || 0);
const horas = m => (m >= 60 ? (m % 60 ? Math.floor(m / 60) + ' h ' + Math.round(m % 60) + ' min' : m / 60 + ' h') : dec(m) + ' min');

/* ---------- recuperación de Puntos de Poder en un aura (pág. 38): tiempo para la recuperación completa, en minutos */
const TIEMPOS = [1440, 720, 360, 180, 90, 45, 22, 10, 5, 2];
const TXT_T = ['24 horas', '12 horas', '6 horas', '3 horas', '90 minutos', '45 minutos', '22 minutos', '10 minutos', '5 minutos', '2 minutos'];
function recupera() {
  return calc('Recuperar Puntos de Poder en un aura', [{ k: 'a', l: 'Fuerza del aura Mágica', v: 3, min: 0 }, { k: 'p', l: 'Puntuación de Poder', v: 10, min: 1 }], v => {
    const parcial = v.a - Math.ceil(v.p / 5), p = Math.max(1, v.p), L = [linea('Total parcial:', v.a + ' − (' + p + ' / 5, redondeado hacia arriba) = ' + parcial)];
    if (parcial < 0) L.push(nota('El Total parcial es negativo: queda fuera de la tabla del libro (el aura es más débil que Poder / 5, así que no se acelera la recuperación; un personaje con Poder Temporal necesita un aura de al menos Poder / 5).'));
    else if (parcial > 9) L.push(linea('Recuperación completa:', 'menos de 2 minutos (el Total parcial pasa de 9: casi al instante; la tabla del libro llega hasta 9).'), nota('«En auras poderosas, los personajes con Puntuaciones de Poder bajas se recuperan casi al instante.»'));
    else { const t = TIEMPOS[parcial]; L.push(linea('Tiempo para la recuperación completa:', TXT_T[parcial] + '.'), linea('Tasa de recuperación:', '1 Punto de Poder por cada ' + horas(t / p) + ' de descanso (' + TXT_T[parcial] + ' / ' + p + ').')); }
    return { base: null, lineas: L };
  }, 'El libro da un ejemplo: aura 3 y Poder 10 → 12 horas, o 1 Punto de Poder por cada hora y 12 minutos.');
}

/* ---------- Penetración e Iniciativa de un poder (págs. 45-46) */
const TIPOS = [['f', 'Poder Focalizado'], ['m', 'Poder Menor'], ['y', 'Poder Mayor'], ['r', 'Poder Ritual'], ['p', 'Poder Personal']];
const magnitud = n => Math.max(1, Math.ceil(Math.max(0, n) / 5));
function poderes() {
  return calc('Penetración e Iniciativa de un poder', [{ k: 't', l: 'Tipo', op: TIPOS, v: 'm' }, { k: 'n', l: 'Nivel del efecto', v: 15, min: 1 }, { k: 'o', l: 'Puntos de maestría gastados en bajar el coste', v: 0, min: 0 },
    { k: 'p', l: 'Puntuación de Poder', v: 10, min: 0 }, { k: 'b', l: 'Bono de Penetración', v: 0 }, { k: 'r', l: 'Rapidez', v: 0 }], v => {
    const m = magnitud(v.n), mitad = v.t === 'y' || v.t === 'p';
    let coste = mitad ? Math.ceil(m / 2) : m;
    const base = coste, min = v.t === 'r' ? Math.ceil(m / 2) : 0;
    coste = Math.max(min, coste - Math.max(0, entero(v.o)));
    const ini = v.t === 'f' ? v.r - m : (v.t === 'm' || v.t === 'r') ? v.r - 2 * m : v.r - m / 2;
    const pen = v.p - 5 * coste + v.b, L = [linea('Magnitud del efecto:', m + ' (nivel ' + v.n + ' / 5, redondeado hacia arriba).'),
      linea('Coste en Puntos de Poder:', coste + (coste !== base ? ' (' + base + ' sin maestría; mínimo ' + min + ')' : '') + (mitad ? ' (magnitud / 2, redondeado hacia arriba)' : '') + '.'),
      linea('Total de Penetración:', v.p + ' − (5 × ' + coste + ')' + (v.b ? (v.b > 0 ? ' + ' : ' − ') + Math.abs(v.b) : '') + ' = ' + pen + '.'),
      linea('Iniciativa:', dec(ini) + ' (' + (v.t === 'f' ? 'Rap − magnitud' : v.t === 'm' || v.t === 'r' ? 'Rap − (magnitud × 2)' : 'Rap − (magnitud / 2)') + ').')];
    if (v.t === 'r' && v.n < 20) L.push(nota('Un Poder Ritual es de nivel 20 como mínimo.'));
    if (v.n >= 50 && v.t !== 'r') L.push(nota('Todo efecto de nivel 50 o más se diseña como Poder Ritual.'));
    if (v.t === 'y' && v.n > 50 || v.t !== 'y' && v.t !== 'r' && v.n > 25) L.push(nota('Pasa de los ' + (v.t === 'y' ? 50 : 25) + ' niveles de efecto de este tipo de poder.'));
    return { base: null, lineas: L };
  }, 'Penetración = Puntuación de Poder − (5 × coste en Puntos de Poder) + bono de Penetración (Ars Magica 5.ª ed., p. 278). Cada punto de maestría baja el coste 1 (mínimo 0; en un Poder Ritual, mínimo magnitud / 2). Un poder constante se diseña con duración Solar.');
}

/* ---------- Gigantesco y Minúsculo (págs. 46 y 51) */
const gig = t => (t <= -11 ? 5 : t <= -6 ? 4 : t <= -2 ? 3 : t <= 1 ? 2 : 1);
const min = t => (t <= -10 ? 5 : t <= -5 ? 4 : t <= -1 ? 3 : t <= 2 ? 2 : 1);
function tamanos() {
  return calc('Gigantesco y Minúsculo', [{ k: 'c', l: 'Cualidad o Inferioridad', op: [['g', 'Gigantesco'], ['m', 'Minúsculo']], v: 'g' }, { k: 'v', l: 'Veces', v: 1, min: 1 }, { k: 't', l: 'Tamaño de partida', v: 0 },
    { k: 'f', l: 'Fuerza (con las Características ya repartidas)', v: 0 }, { k: 'r', l: 'Rapidez', v: 0 }], v => {
    let t = v.t, f = v.f, r = v.r;
    const L = [], n = Math.max(1, Math.min(10, entero(v.v)));
    for (let i = 1; i <= n; i++) {
      const d = v.c === 'g' ? gig(t) : min(t);
      if (v.c === 'g') { t += d; f += 2 * d; r -= d; } else { t -= d; f -= 2 * d; r += d; }
      L.push(linea('Vez ' + i + ':', (v.c === 'g' ? 'Tamaño +' : 'Tamaño −') + d + ', Fuerza ' + (v.c === 'g' ? '+' : '−') + 2 * d + ', Rapidez ' + (v.c === 'g' ? '−' : '+') + d + ' → Tamaño ' + sg(t) + ', Fuerza ' + sg(f) + ', Rapidez ' + sg(r) + '.'));
    }
    L.push(linea('Resultado:', 'Tamaño ' + sg(t) + ', Fuerza ' + sg(f) + ', Rapidez ' + sg(r) + '.'));
    return { base: null, lineas: L };
  }, 'Cada vez se aplica sobre el Tamaño ya modificado. Orden de modificadores: primero los Defectos, luego las Inferioridades, a continuación las Virtudes y por último las Cualidades; las Características se reparten antes, para aplicar bien sus modificadores.');
}

/* ---------- Avance (pág. 64) */
function avance() {
  return calc('Total de Avance de un personaje mágico', [{ k: 'g', l: 'Puntos de experiencia ganados', v: 15, min: 0 }, { k: 'p', l: 'Puntuación de Poder', v: 10, min: 0 }, { k: 'v', l: 'Peones de vis consumidos', v: 0, min: 0 },
    { k: 'd', l: 'Dotado', chk: true, v: false }, { k: 's', l: 'Suma de sus otras Habilidades Sobrenaturales', v: 0, min: 0 }], v => {
    const pen = v.p + (v.d ? v.s : 0), maxV = v.d ? v.p : Infinity, usa = Math.min(v.v, maxV), red = 2 * usa;
    const total = Math.max(0, Math.min(v.g, v.g - pen + red)), L = [linea('Penalización:', pen + (v.d ? ' (Poder ' + v.p + ' + otras Habilidades Sobrenaturales ' + v.s + ')' : ' (la Puntuación de Poder)') + '.'),
      linea('Reducción por vis:', usa + ' peones × 2 = ' + red + (usa < v.v ? ' (un Dotado solo puede usar por estación tantos peones como su Puntuación de Poder)' : '') + '.'),
      linea('Total de Avance:', total + ' de los ' + v.g + ' puntos de experiencia.')];
    if (v.g - pen > 0 && v.v > 0) L.push(nota('La vis reduce la penalización; en ningún caso aumenta el Total de Avance por encima de la experiencia ganada.'));
    return { base: null, lineas: L };
  }, 'Ejemplo del libro: Poder 10 y 15 puntos de experiencia → quedan 5; con 5 peones de vis, los 15; con 4 peones, 13.');
}

/* ---------- Transformación (pág. 65) */
const PX = [[0, 'Transforma una Virtud en una Cualidad Mágica del mismo tipo (Mayor o menor), un Defecto en una Inferioridad Mágica del mismo tipo, una Cualidad Mágica en otra Cualidad distinta del mismo tipo, o una Inferioridad Mágica en otra Inferioridad del mismo tipo.'],
  [5, 'Gana una Cualidad Mágica Menor y una Inferioridad Mágica Menor.'], [10, 'Gana una Cualidad Mágica Menor.'], [15, 'Gana una Cualidad Mágica Mayor y una Inferioridad Mágica Mayor.'],
  [20, 'Transforma una Cualidad Mágica Menor en una Cualidad Mágica Mayor, una Inferioridad Mágica Menor en una Cualidad Mágica Menor, o una Inferioridad Mágica Mayor en una Inferioridad Mágica Menor.'],
  [25, 'Gana una Cualidad Mágica Mayor y una Inferioridad Mágica Menor.'], [30, 'Gana una Cualidad Mágica Mayor.']];
const tramo = t => PX.filter(x => x[0] <= t).pop();
function transformacion() {
  return calc('Transformación: lo que dan los puntos de experiencia', [{ k: 'x', l: 'Puntos de experiencia gastados', v: 10, min: 0 }], v => {
    const L = [], hechos = PX.filter(x => x[0] <= v.x);
    L.push(linea('Con ' + v.x + ' puntos de experiencia:', hechos.length ? 'el mayor tramo que alcanza es el de ' + tramo(v.x)[0] + ' puntos.' : 'no alcanza ningún tramo.'));
    L.push(h('ul', { class: 'ef-list' }, hechos.map(x => h('li', null, [h('b', { text: x[0] + ' PX: ' }), x[1]]))));
    const sig = PX.find(x => x[0] > v.x);
    if (sig) L.push(nota('El siguiente tramo está en ' + sig[0] + ' puntos.'));
    return { base: null, lineas: L };
  }, 'Los puntos se ganan por práctica, aventuras o con un profesor que tenga la Cualidad (practicar una que ya se tiene para mejorarla da un Total de Avance de 5); al Total de Avance se le resta la Puntuación de Poder (se compensa con vis).');
}
function estudioVis() {
  return calc('Transformación estudiando con vis', [{ k: 'p', l: 'Puntuación de Poder (= peones de vis consumidos)', v: 10, min: 0 }, { k: 'a', l: 'Bono del aura en que estudia', v: 3 }], v => {
    const dp = Math.floor(v.p / 5);
    return { base: v.a, pifia: dp, lineas: [linea('Vis consumida:', v.p + ' peones de cualquier tipo.'), linea('Dados de pifia si sale 0:', dp + ' (uno por cada 5 peones; cada pifia da una Inferioridad Menor, o una Mayor por cada tres pifias).'),
      linea('Puntos de experiencia:', 'dado de estrés + ' + v.a + ' (no se resta el Poder; un Dotado solo en Habilidades Sobrenaturales).')],
      res: t => { const x = tramo(t); return t >= 0 && x ? 'Con ' + dec(t) + ' puntos: tramo de ' + x[0] + ' PX: ' + x[1] : ''; } };
  }, 'Se consumen tantos peones de cualquier tipo de vis como la Puntuación de Poder, se tira un dado de estrés y se suma el bono del aura: el resultado es la experiencia que se gana.');
}

/* ---------- Aclimatación (págs. 65-67) */
const AURA = [[0, 1, 5, 8], [5, 1, 6, 9], [10, 2, 7, 10], [15, 3, 8, 0], [20, 4, 9, 0], [25, 5, 10, 0], [30, 6, 0, 0], [35, 7, 0, 0], [40, 8, 0, 0], [45, 9, 0, 0], [50, 10, 0, 0]];
const EFECTOS = [[0, 0, 0, 0], [10, 4, 0, 0], [20, 3, 0, 0], [30, 2, 4, 0], [40, 1, 2, 4], [50, 1, 1, 2], [Infinity, 1, 1, 1]];
const fila = (T, p) => (p > 50 && T === AURA ? null : T.find(x => p <= x[0]));
const est = n => (n ? n + (n === 1 ? ' estación' : ' estaciones') : 'no basta');
function aclimatacion() {
  return calc('Aclimatación: ¿cómo la evita el personaje?', [{ k: 'p', l: 'Puntuación de Poder', v: 15, min: 0 }, { k: 't', l: 'Tendencia a la Aclimatación', chk: true, v: false }, { k: 'm', l: 'Meditación Mágica (concentrado en el aura)', chk: true, v: false }], v => {
    const p = v.p, doble = v.t ? 2 : 1, L = [], pa = Math.ceil((v.m ? p / 2 : p) * doble);
    if (v.t) L.push(nota('Tendencia a la Aclimatación: la Puntuación de Poder cuenta el doble en el aura y en la vis, y se duplican las estaciones de efectos.'));
    const fa = pa > 50 ? null : fila(AURA, pa);
    L.push(linea('Por aura' + (v.m ? ' (con Meditación Mágica, a la mitad)' : '') + ' (Poder efectivo ' + pa + '):', !fa ? 'no se puede evitar en un aura (más de 50): hay que vivir en el Vacío Crepuscular.'
      : 'aura mínima ' + fa[1] + ' si está siempre dentro (menos de 40 días fuera al año), ' + (fa[2] || 'no sirve') + ' la mitad del tiempo, ' + (fa[3] || 'no sirve') + ' con visitas frecuentes (un cuarto de la vida o una estación al año).'));
    const fe = fila(EFECTOS, p);
    L.push(linea('Por efectos:', p === 0 ? 'no basta ningún efecto (Poder 0).' : 'efecto constante ' + est(fe[1] * doble) + '; habitual ' + (fe[2] ? est(fe[2] * doble) : 'no basta') + '; ocasional ' + (fe[3] ? est(fe[3] * doble) : 'no basta') + ' (al año; mismas cifras con el nivel del efecto de un personaje sin Poder).'));
    L.push(linea('Por vis:', Math.ceil((p * doble) / 2) + ' peones al año (Poder' + (v.t ? ' doblado' : '') + ' / 2, redondeado hacia arriba); cada año hay que tirar en la tabla de Consumo de Vis.'));
    const half = Math.ceil((p * doble) / 2), fr = half > 50 ? null : fila(AURA, half);
    L.push(linea('Por visitas al Reino Mágico (aura 10, Poder / 2 = ' + half + '):', !fr ? 'no basta (Poder efectivo de más de 50).' : fr[1] <= 10 && fr[1] ? 'siempre dentro: sí' + (fr[2] && fr[2] <= 10 ? '; la mitad del tiempo: sí (dos estaciones al año)' : '') + (fr[3] && fr[3] <= 10 ? '; visitas frecuentes: sí (una estación al año)' : '') + '.' : 'no basta.'));
    return { base: null, lineas: L };
  }, 'Al final de cada año basta con cumplir una de las tres maneras (aura, efectos o vis). Si no, el personaje pierde una Cualidad Mágica o 1 de Poder (a elección del jugador, para siempre); si no puede perder ninguna, deja de ser un personaje mágico.');
}

const CALC = {
  'b-estacion': () => [recupera()],
  'b-poderes': () => [poderes()],
  'b-cualidades': () => [tamanos()],
  'b-avance': () => [avance(), transformacion(), estudioVis()],
  'b-aclimatacion': () => [aclimatacion()]
};

export { CALC };
