/* Calculadoras de «El Reino del Poder Mágico» (Reinos de Poder: La Magia), grupo a (cap. I, Lugares mágicos): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   El modificador anual del aura y las tablas de fortalecimiento y debilitamiento ya están en la calculadora del aura (js/app/saga/aura.js): aquí no se repiten. */
import { calc, dec, linea } from './tradiciones.js';

const FAMIL = [[0, 'Ninguna o explorar (0)'], [1, 'Conocer el nombre o la descripción (1)'], [3, 'Haberlo visto (3)'], [6, 'Haberlo visitado (6)'], [15, 'Conexión Arcana con el lugar (15)']];
const VELOC = [[-1, 'eterno'], [0, 'siete años más un dado de estrés'], [3, 'siete años'], [6, 'un año'], [9, 'una estación'], [12, 'una luna'], [15, 'un día (24 horas)'], [18, 'un sol (un día de luz)'], [21, 'dos horas'], [24, 'Diámetro (2 minutos)'], [27, 'un minuto'], [30, 'Momentáneo']];
const velocidad = n => { let r = VELOC[0]; VELOC.forEach(x => { if (n >= x[0]) r = x; }); return r[1]; };
const AVANCE = [[30, 'Gana una Virtud Mayor.'], [25, 'Gana una Virtud Mayor y un Defecto Menor.'], [20, 'Transforma una Virtud Menor en una Mayor, un Defecto Menor en una Virtud Menor, o un Defecto Mayor en uno Menor.'], [15, 'Gana una Virtud Mayor y un Defecto Mayor.'], [10, 'Gana una Virtud Menor.'], [5, 'Gana una Virtud Menor y un Defecto Menor.'], [0, 'Transforma una Virtud o un Defecto en otro del mismo tipo (Menor o Mayor).']];

const CALC = {
  'a-anclajes': () => [
    calc('Puntuación base del aura', [
      { k: 'nat', l: 'Suma de anclajes naturales (cada uno 1 o 2)' }, { k: 'pmax', l: 'Anclaje preternatural más poderoso (1 a 5; 0 si no hay)' }, { k: 'padd', l: 'Anclajes preternaturales adicionales' }], v => {
      const nat = Math.min(5, Math.max(0, v.nat)), pre = v.pmax > 0 ? Math.min(5, v.pmax + Math.max(0, v.padd)) : 0;
      return { base: null, lineas: [linea('Aura natural:', nat + (v.nat > 5 ? ' (tope de 5)' : '') + '.'), linea('Aura preternatural:', pre + (v.pmax > 0 && v.pmax + v.padd > 5 ? ' (tope de 5)' : '') + '.'), linea('Puntuación base del aura:', String(nat + pre) + '.')] };
    }, 'Natural: suma de los anclajes naturales (máximo 5). Preternatural: el más poderoso más uno por cada adicional (máximo 5).'),
    calc('Anclaje de un monumento mágico', [{ k: 'sig', l: 'Siglos completos en uso', v: 4 }], v => ({ base: null, lineas: [linea('Anclaje preternatural:', Math.max(0, Math.min(5, Math.floor(v.sig))) + '.')] }), 'Uno por cada siglo completo (máximo 5, como todo anclaje preternatural).'),
    calc('Anclaje de un residuo mágico', [{ k: 'niv', l: 'Nivel del Ritual o magia equivalente', v: 75 }], v => ({ base: null, lineas: [linea('Anclaje preternatural:', Math.max(0, Math.min(5, Math.floor((v.niv - 40) / 10))) + '.')] }), '(nivel − 40) / 10, redondeando hacia abajo.'),
    calc('Anclaje de un ser mágico', [{ k: 'pod', l: 'Puntuación de Poder del ser', v: 40 }, { k: 'morada', l: 'Es el lugar donde ha muerto, está enterrado o pasa la mitad de su vida', chk: true }], v => ({ base: null, lineas: [
      linea('Anclaje si lo habita al menos un año:', Math.min(5, Math.floor(v.pod / 10)) + '.'), linea('Anclaje permanente (donde murió, está enterrado o pasa media vida):', Math.min(5, Math.floor(v.pod / 20)) + '.'), linea('Si se marcha o muere:', 'el anclaje baja un punto por año hasta desaparecer.')] }), 'Poder / 10 mientras lo habita; Poder / 20 de forma permanente.'),
    calc('Anclaje de una fuente de vis', [{ k: 'peones', l: 'Peones recolectados al año', v: 6 }], v => ({ base: null, lineas: [linea('Anclaje preternatural:', Math.min(5, Math.floor(v.peones / 3)) + '.')] }), 'Peones / 3, redondeando hacia abajo; solo si la fuente no está ya junto a otro anclaje.'),
  ],
  'a-variacion': () => [h0('Para el modificador anual del aura y las tiradas de fortalecimiento y debilitamiento usa la calculadora del aura (Lugares y auras).')],
  'a-alineadas': () => [
    calc('Aura que potencia una emoción: ajuste al Rasgo', [{ k: 'niv', l: 'Nivel del aura', v: 3 }, { k: 'ras', l: 'Valor del Rasgo de Personalidad (de partida)', v: 2 }, { k: 'sent', l: 'El Rasgo es el de la naturaleza del aura (si no, es el contrario)', chk: true, v: true }], v => {
      const aj = v.niv <= 0 ? 0 : v.niv <= 3 ? 1 : v.niv <= 6 ? 2 : 3, fin = v.sent ? v.ras + aj : v.ras - aj;
      return { base: null, lineas: [linea('Ajuste del aura (Tabla de los Efectos del Aura):', '+' + aj + '.'), linea('Rasgo con el aura:', fin + (fin < 0 ? ' (queda en el sentido contrario)' : '') + '.')] };
    }, 'Los Rasgos Esenciales no cambian. Un personaje sin habilidad sobrenatural del Reino Mágico (como El Don) los sufre tras unos minutos.'),
    calc('Aura alineada con un Arte: bono a un hechizo', [{ k: 'niv', l: 'Nivel del aura', v: 4 }, { k: 'ar', l: 'El hechizo usa las Artes del alineamiento', chk: true, v: true }], v => ({ base: null, lineas: [
      linea('Bono del aura a la Puntuación de Lanzamiento:', '+' + (v.ar ? v.niv * 2 : v.niv) + (v.ar ? ' (el modificador del aura cuenta dos veces)' : '') + '.'), linea('Mismo bono:', 'al Total de Laboratorio de las actividades pertinentes; un ser con Poder del mismo tipo gasta 1 punto menos en sus Poderes (si cuestan más de 0).')] }), 'No penaliza las Artes opuestas.'),
    calc('Aura de curación', [{ k: 'niv', l: 'Fuerza del aura', v: 5 }], v => ({ base: null, lineas: [linea('Suma al Total de Recuperación:', Math.ceil(v.niv / 2) + '.')] }), 'La mitad de la fuerza, redondeando hacia arriba.'),
    calc('Aura de suerte', [{ k: 'niv', l: 'Fuerza del aura', v: 5 }], v => ({ base: null, lineas: [linea('Bono a las tiradas donde influye la suerte:', '+' + (v.niv >= 9 ? 3 : v.niv >= 5 ? 2 : 1) + '.')] }), '+1; +2 con fuerza de 5 a 8; +3 con más (a discreción del narrador).'),
  ],
  'a-fronteras': () => [
    calc('Frontera del reino: bono, dados de pifia y vis', [{ k: 'niv', l: 'Nivel de la frontera (0 a 10)', v: 4 }, { k: 'forma', l: 'El efecto es de la Forma de la frontera', chk: true, v: true }], v => {
      const n = Math.max(0, Math.min(10, v.niv)), bono = 10 + (v.forma ? n * 2 : n);
      return { base: null, lineas: [linea('Bono a la actividad mágica:', '+' + bono + (v.forma ? ' (10 del aura constante + ' + n + ' x 2)' : ' (10 del aura constante + ' + n + ')') + '.'), linea('Dados de pifia añadidos:', String(n) + '.'), linea('Vis por estación:', Math.ceil((n + 10) / 10) + ' (nivel modificado del aura / 10, redondeando hacia arriba).')] };
    }, 'Las actividades sobrenaturales de otros reinos no reciben el bono. La vis es del tipo de la frontera y se desvanece en una estación si no se recoge.'),
  ],
  'a-viajar': () => [
    calc('Viajar a través de una frontera o vestigio', [
      { k: 'niv', l: 'Nivel de la frontera o del vestigio (0 a 10)', v: 3 }, { k: 'fam', l: 'Familiaridad con el destino', op: FAMIL }, { k: 'pun', l: 'Puntuación de Sabiduría Enigmática / Conocimiento Mágico (si la usa en lugar de lo anterior)', v: 0 },
      { k: 'per', l: 'Percepción' }, { k: 'hab', l: 'Habilidad apropiada (Clarividencia, Sensibilidad a la Magia…)' }, { k: 'forma', l: 'Puntuación de la Forma de la frontera o vestigio' }], v => {
      const fam = Math.max(Number(v.fam), v.pun), fd = (10 - Math.max(0, Math.min(10, v.niv))) * 3 - fam, base = v.per + v.hab + v.forma / 5;
      return { base: base, pifia: 1, res: t => t >= fd ? 'Lo consigue: llega al Vacío Crepuscular con Nivel de Velocidad inicial ' + (t - fd) + ' (duración: ' + velocidad(t - fd) + ').' : 'No lo consigue.',
        lineas: [linea('Total sin el dado:', dec(base) + ' (Forma/5 = ' + dec(v.forma / 5) + ').'), linea('Factor de dificultad:', fd + ' (((10 − nivel) x 3) − familiaridad ' + fam + ').')] };
    }, 'La tirada no suma el bono del aura. El Nivel de Velocidad inicial es lo que la tirada supera la dificultad. Si hay varias familiaridades, solo cuenta la más alta (con Conocimiento del Reino Mágico la familiaridad es la puntuación x 3: pon ya el resultado).'),
    calc('Duración del viaje por el Vacío Crepuscular', [{ k: 'niv', l: 'Nivel de Velocidad', v: 6 }], v => ({ base: null, lineas: [linea('Duración máxima:', v.niv < 0 ? 'eterno: el grupo queda varado.' : velocidad(v.niv) + '.')] }), 'Las duraciones son constantes: se llega al destino al acabar el periodo.'),
    calc('Acelerar el viaje concentrándose', [{ k: 'vit', l: 'Vitalidad' }, { k: 'con', l: 'Concentración' }, { k: 'forma', l: 'Puntuación de la Forma de la frontera o vestigio' }, { k: 'ini', l: 'Nivel de Velocidad inicial', v: 0 }], v => {
      const base = v.vit + v.con + v.forma / 5;
      return { base: base, pifia: 1, res: t => { const n = Math.round(t); return 'Nuevo Nivel de Velocidad: ' + n + ' (' + velocidad(n) + ')' + (n > v.ini ? '.' : ', no mejora el inicial (' + v.ini + ').'); },
        lineas: [linea('Total sin el dado:', dec(base) + '.'), linea('Pifia:', 'cada dado que pifia baja un escalón el Nivel de Velocidad; por debajo de 0 el grupo queda varado.')] };
    }, 'Mientras se concentra no puede hacer otra cosa; si deja de hacerlo, vuelve el Nivel de Velocidad inicial.'),
    calc('Comprensión del Crepúsculo en el Vacío', [{ k: 'int', l: 'Inteligencia' }, { k: 'sab', l: 'Sabiduría Enigmática' }, { k: 'inf', l: 'Puntuación de Informidad (o de Poder / 5)', v: 3 }], v => ({ base: v.int + v.sab, pifia: 1,
      res: t => t >= v.inf ? 'Experiencia positiva: Rasgo Esencial apropiado a +1 (o sube uno en 1); tira un dado simple: gana el doble en puntos de experiencia (como vis si quiere) y los mismos Puntos de Informidad si no tiene Poder.' : 'Mala experiencia: Rasgo Esencial a −1 (o baja uno en 1); tira un dado simple: pierde el doble en puntos de experiencia.',
      lineas: [linea('Total sin el dado:', dec(v.int + v.sab) + ' contra ' + v.inf + ' + un dado de estrés.')] }), 'Si triunfa, resta la Sabiduría Enigmática de su total y, si supera el Nivel de Velocidad, usa esa puntuación. Cada pifia baja un escalón la velocidad.'),
  ],
  'a-avance': () => [
    calc('Avance: lo que transforma la vis', [{ k: 'vis', l: 'Vis acumulada en el Reino Mágico (peones)', v: 10 }], v => {
      const x = AVANCE.find(a => v.vis >= a[0]);
      return { base: null, lineas: [linea('Transformación posible:', x ? x[1] : 'Ninguna.'), linea('Límite:', 'una transformación por estación; no se pueden transformar Virtudes o Defectos de la creación del personaje.')] };
    }, 'Es la tabla del libro: se elige la fila de más vis que se pueda pagar.'),
    calc('Aprehensión: nivel del efecto', [{ k: 'peones', l: 'Peones de vis convertidos', v: 4 }, { k: 'lab', l: 'Total de Laboratorio del magus', v: 32 }], v => {
      const niv = v.peones * 5;
      return { base: null, lineas: [linea('Magnitudes del efecto:', String(v.peones) + '.'), linea('Puntos de Avance al crearlo:', String(v.peones) + ' (la magnitud del efecto).'), linea('Nivel del efecto:', niv + ' (una magnitud = 5 niveles).' + (niv > v.lab ? ' Su Total de Laboratorio es menor: tiene que subirlo antes de inventarlo.' : ''))] };
    }, 'El Avance Menor exige 30 puntos de Avance; el efecto debe inventarse tal como lo fija la Aprehensión.'),
  ],
};

function h0(t) { const p = document.createElement('p'); p.className = 'note'; p.textContent = t; return p; }

export { CALC };
