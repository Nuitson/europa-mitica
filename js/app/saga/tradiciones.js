/* Magia de Iberia: la página (#tradiciones, #tradiciones--<id>) con las tradiciones mágicas no herméticas de «El Tribunal
   de Iberia» (cap. «Tradiciones no herméticas», pp. 275-303): una pestaña por tradición (los distaurnanja, los hechiceros astrales
   de Córdoba, los riadiines, los tiryāqi, los saḥirs y los yinn, los tempestiarios), con su texto entero, sus tablas y una
   calculadora de sus tiradas. El texto está en data/tradiciones.json (lo hace herramientas/tradiciones_iberia.py); las mansiones
   de la Luna y los conjuros astrales, en data/iberia.json (como el calendario del máster).
   Texto de «El Tribunal de Iberia» (Holocubierta Ediciones), con licencia CC BY-SA 4.0. */
import { h } from '../base.js';
import { page } from '../views.js';
import { stress } from './aura.js';
import { anotaTirada } from './registrotiradas.js';

let DATOS = null;
const json = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
const cargar = () => DATOS || (DATOS = Promise.all([json('data/tradiciones.json'), json('data/iberia.json')]).then(([T, I]) => ({ T: T, I: I }))
  .catch(e => { DATOS = null; throw e; }));

const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const dec = n => (Math.round(n * 10) / 10).toLocaleString('es-ES');
const linea = (b, t) => h('p', null, [h('b', { text: b + ' ' }), t]);
/* the level of an effect: a base and some magnitudes, as in Hermetic magic (up to 5 a magnitude is +1, then +5) */
const sube = (base, m) => { let l = base; for (let i = 0; i < m; i++) l = l < 5 ? l + 1 : l + 5; return l; };
/* seasons to finish a lab project of that level: each season adds what the total exceeds the level by */
function estaciones(total, nivel) {
  if (total < nivel) return 'no se puede: el total (' + total + ') no llega al nivel (' + nivel + ').';
  const p = total - nivel;
  if (!p) return 'no se puede: el total iguala el nivel, pero no lo supera, y no acumula puntos.';
  const n = Math.max(1, Math.ceil(nivel / p));
  return n + (n === 1 ? ' estación' : ' estaciones') + ' (' + p + ' puntos por estación, hasta ' + nivel + ').';
}

/* a calculator: its fields and fn(values) -> { lineas: [nodes], base, pifia, fd, res(total) } (base, to roll the stress die) */
function calc(titulo, campos, fn, nota) {
  const out = h('div', { 'aria-live': 'polite' }), dado = h('p', { class: 'note', 'aria-live': 'polite' });
  const items = campos.map(c => {
    let el;
    if (c.op) { el = h('select', { 'aria-label': c.l }, c.op.map(o => h('option', { value: String(o[0]) }, o[1]))); el.value = String(c.v != null ? c.v : c.op[0][0]); }
    else if (c.chk) { el = h('input', { type: 'checkbox', 'aria-label': c.l }); el.checked = !!c.v; }
    else el = h('input', { type: 'number', inputmode: 'numeric', value: String(c.v || 0), min: c.min != null ? String(c.min) : null, style: 'width:5em', 'aria-label': c.l });
    el.addEventListener('input', pinta); el.addEventListener('change', pinta);
    return { k: c.k, get: () => (c.chk ? el.checked : c.op ? el.value : Number(el.value) || 0), el: h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [c.l, el]) };
  });
  let ult = null;
  function pinta() {
    const v = {};
    items.forEach(x => { v[x.k] = x.get(); });
    ult = fn(v);
    out.replaceChildren(...ult.lineas);
    dado.textContent = '';
    tirar.hidden = ult.base == null;
  }
  const tirar = h('button', { type: 'button', class: 'btn ghost', onclick: () => {
    if (!ult || ult.base == null) return;
    const r = stress(ult.pifia || 0);
    anotaTirada({ n: titulo, d: r, total: r.v === 0 && r.pifia ? 0 : ult.base + r.v, mod: ult.base, pifia: r.v === 0 ? r.pifia : 0 });
    const caras = r.caras.length > 1 ? ' (' + r.caras.join(', ') + ')' : '';
    if (r.v === 0) {
      dado.textContent = 'Dado de estrés: 0' + (r.pifia ? ' con ' + r.pifia + (r.pifia === 1 ? ' cero' : ' ceros') + ' en ' + ult.pifia + ' dados de pifia: ¡pifia!' : ' (' + (ult.pifia || 0) + ' dados de pifia, ningún cero): total ' + dec(ult.base) + '.') + (r.bd ? ' Dados de pifia: ' + r.bd.join(', ') + '.' : '');
      if (!r.pifia && ult.res) dado.textContent += ' ' + ult.res(ult.base);
      return;
    }
    const t = ult.base + r.v;
    dado.textContent = 'Dado de estrés: ' + r.v + caras + '. Total: ' + dec(t) + '.' + (ult.res ? ' ' + ult.res(t) : '');
  } }, 'Tirar el dado de estrés');
  const sec = h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: titulo }),
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, items.map(x => x.el)), out, h('div', { class: 'actions' }, tirar), dado,
    nota ? h('p', { class: 'fh', text: nota }) : null]);
  pinta();
  return sec;
}
const vsFd = (fd, ok, mal) => t => (t >= fd ? ok : mal);

/* ---------- the tables */
function tabla(t, I) {
  if (t === 'mansiones') return tablaDe('Las veintiocho mansiones de la Luna', ['Nº', 'Mansión', 'Zodiaco', 'Conjuros que se preparan en ella'],
    I.mansiones.map((m, i) => [String(i + 1), m[0], m[1], String(I.conjuros.filter(c => c[3].includes(m[0])).length)]));
  if (t === 'conjuros') return tablaDe('Los treinta conjuros de al-Qurṭubī', ['Conjuro', 'Técnica y Forma', 'Factor de dificultad', 'Mansión de la Luna'],
    I.conjuros.map(c => [c[0], c[1], String(c[2]), c[3].join(', ')]));
  return tablaDe(t.t, t.cab, t.filas, t.nota);
}
function tablaDe(cap, cab, filas, nota) {
  const tb = h('div', { class: 'tw', style: 'margin:8px 0' }, h('table', { class: 'mini' }, [h('caption', { text: cap }),
    h('thead', null, h('tr', null, cab.map(x => h('th', { scope: 'col', text: x })))),
    h('tbody', null, filas.map(f => h('tr', null, f.map((x, i) => (i ? h('td', { text: x }) : h('th', { scope: 'row', text: x }))))))]));
  return nota ? h('div', null, [tb, h('p', { class: 'fh', text: nota })]) : tb;
}

/* ---------- the text of the book */
function texto(T, I) {
  return T.bloques.map(b => {
    if (b.h) return h('h3', { class: 'm-sub', text: b.h });
    if (b.c) return h('h4', { class: 'm-sub4', text: b.c });
    if (b.s) return h('p', { class: 'fh' }, h('b', { text: b.s }));
    if (b.f) return h('p', { style: 'border-left:3px solid var(--rule);padding:4px 10px;margin:8px 0' }, h('b', { text: b.f }));
    if (b.n) return h('p', { class: 'fh', text: b.n });
    if (b.caja != null) return h('aside', { class: 'cr-card', style: 'margin:10px 0' }, [h('p', null, h('b', { text: b.caja || 'Recuadro' })), ...b.p.map(x => h('p', { text: x }))]);
    if (b.tabla) return tabla(b.tabla, I);
    return h('p', { text: b.p });
  });
}

/* ---------- the calculators of each tradition */
const AURAS = [['', 'Sin aura'], ['magica', 'Mágica'], ['divina', 'Divina'], ['feerica', 'Feérica'], ['infernal', 'Infernal']];
const CALC = {
  distaurnanja: () => [
    calc('Abjuración', [{ k: 'vit', l: 'Vitalidad' }, { k: 'abj', l: 'Abjuración' }, { k: 'pen', l: 'Penetración' }, { k: 'aura', l: 'Aura (modificador)' },
      { k: 'ca', l: 'Conexión arcana con la criatura', chk: true }], v => {
      const base = v.vit + v.abj + v.pen + v.aura, f = v.ca ? 2 : 1;
      return { base: base, pifia: 1, res: t => (v.ca ? 'Con la conexión arcana, el total se dobla: ' + t * f : 'Total de abjuración: ' + t) + '. Anula efectos de nivel ' + t * f + ' o menos y afecta a criaturas de Poder ' + t * f + ' o menos; tiene ' + t * f + ' puntos de Abjuración y es su total de penetración. Atacando a una criatura, le quita ' + Math.ceil(t * f / 5) + ' puntos de Poder.',
        lineas: [linea('Total sin el dado:', base + (v.ca ? ', y se dobla con la conexión arcana (después del dado).' : '.')),
          h('p', { class: 'fh', text: 'Imbuir la cinta cuesta un nivel de fatiga. El total es el nivel de efecto más alto que anula, el Poder más alto al que afecta, su penetración y sus puntos de Abjuración; atacando, quita un quinto del total (hacia arriba) de Poder. Solo una abjuración activa a la vez.' })] };
    }),
    calc('Ataduras de protección', [{ k: 'vit', l: 'Vitalidad' }, { k: 'adp', l: 'Ataduras de Protección' }, { k: 'aura', l: 'Aura (modificador)' }, { k: 'vis', l: 'Peones de vis' },
      { k: 'pen', l: 'Penetración' }, { k: 'ca', l: 'Conexión arcana', chk: true }], v => {
      const max = Math.ceil(v.adp / 2), vis = Math.min(Math.max(0, v.vis), max), base = v.vit + v.adp + v.aura + 2 * vis, f = v.ca ? 2 : 1;
      return { base: base, pifia: 1, res: t => 'Total de ataduras: ' + (t * f + v.pen) + (v.ca || v.pen ? ' (' + t + (v.ca ? ' × 2' : '') + (v.pen ? ' + ' + v.pen + ' de Penetración' : '') + ')' : '') + '. Contra un objeto natural o un material, es el total de un hechizo de protección de Rego; contra criaturas y hechizos, es su penetración (el nivel final del efecto).',
        lineas: [linea('Total sin el dado:', base + (vis ? ' (con ' + vis + ' peones de vis, +' + 2 * vis + ')' : '') + (v.ca ? '; con la conexión arcana se dobla' : '') + (v.pen ? (v.ca ? ' y luego' : ';') + ' se suma la Penetración (' + v.pen + ')' : '') + '.'),
          v.vis > max ? h('p', { class: 'warn', text: 'Con Ataduras de Protección ' + v.adp + ' se pueden gastar como mucho ' + max + ' peones.' }) : null,
          linea('Ataduras activas a la vez:', String(Math.ceil(v.adp / 5)) + ' (Ataduras de Protección/5, hacia arriba).'),
          h('p', { class: 'fh', text: 'Imbuir la cinta cuesta un nivel de fatiga. Vis: +2 por peón, hasta Ataduras de Protección/2 (hacia arriba). La Penetración se suma después de doblar por la conexión arcana.' })].filter(Boolean) };
    }),
  ],
  astral: I => [
    calc('Determinar la mansión de la Luna', [{ k: 'int', l: 'Inteligencia' }, { k: 'al', l: 'Artes Liberales' }], v => {
      const base = v.int + v.al;
      return { base: base, pifia: 1, res: vsFd(9, 'Determina la conjunción: puede hacer el talismán (los ingredientes se gastan ahora).', 'Pierde la estación. Con una pifia, cuatro estaciones y los ingredientes.'),
        lineas: [linea('Total sin el dado:', base + ' contra un factor de dificultad de 9.')] };
    }),
    calc('Ritual del zodiaco: total de lanzamiento', [{ k: 'cj', l: 'Conjuro', op: I.conjuros.map((c, i) => [i, c[0] + ' (' + c[1] + ' ' + c[2] + ')']) },
      { k: 'int', l: 'Inteligencia' }, { k: 'til', l: 'Ṭillasm' }, { k: 'dom', l: 'Conjuro dominado' }, { k: 'vis', l: 'Peones de vis' },
      { k: 'san', l: 'Animales sacrificados' }, { k: 'tam', l: 'Suma de sus Tamaños (+1 cada uno)' }, { k: 'ing', l: 'Ingredientes excepcionales (+5)', chk: true },
      { k: 'at', l: 'Aura', op: AURAS }, { k: 'an', l: 'Nivel del aura' }], v => {
      const c = I.conjuros[Number(v.cj)], fd = c[2], max = Math.max(0, v.til);
      const vis = Math.min(Math.max(0, v.vis), max), san = Math.min(Math.max(0, v.san), max);
      const sac = san ? Math.max(0, v.tam + san) : 0;
      const aura = { magica: v.an, divina: 3 * v.an, feerica: -v.an, infernal: -3 * v.an }[v.at] || 0;
      const base = v.int + v.til + v.dom + 2 * vis + sac + (v.ing ? 5 : 0) + aura, pifia = 1 + vis + san + Math.abs(aura);
      const res = t => (t >= fd ? 'Funciona; el hechicero pierde un nivel de fatiga.' : t >= fd - 10 ? 'Funciona, pero el hechicero pierde tres niveles de fatiga.' : 'No tiene efecto y el hechicero pierde tres niveles de fatiga.') + ' Penetración: ' + (t - fd) + '.';
      return { base: base, pifia: pifia, res: res, lineas: [
        linea('Total sin el dado:', base + ' contra un factor de dificultad de ' + fd + '. Dados de pifia: ' + pifia + ' (1 + ' + vis + ' por la vis + ' + san + ' por los sacrificios + ' + Math.abs(aura) + ' por el aura).'),
        linea('Mansiones del conjuro:', c[3].join(', ') + '.'),
        v.vis > max || v.san > max ? h('p', { class: 'warn', text: 'Con Ṭillasm ' + v.til + ', como mucho ' + max + ' peones de vis y ' + max + ' sacrificios.' }) : null,
        h('p', { class: 'fh', text: 'Vis: +2 por peón. Sacrificios: Tamaño + 1 cada animal (los de Tamaño menor que 0 no dan nada). Aura: divina +3 × nivel, mágica +nivel, feérica −nivel, infernal −3 × nivel, y tantos dados de pifia como el valor del modificador. Si llega al factor, funciona y cuesta un nivel de fatiga; si falla por 10 o menos, funciona y cuesta tres; si falla por más, no funciona y cuesta tres. La penetración es el total menos el factor de dificultad, sin bonos.' })].filter(Boolean) };
    }),
  ],
  riadiines: () => [
    calc('Ligatura', [{ k: 'int', l: 'Inteligencia' }, { k: 'al', l: 'Artes Liberales' }], v => {
      const base = v.int + v.al;
      return { base: base, pifia: 1, res: t => (t >= 24 ? 'Bono +3 (el máximo).' : t >= 15 ? 'Bono +2.' : t >= 9 ? 'Bono +1.' : 'Sin bono.'),
        lineas: [linea('Total sin el dado:', base + '. Bono: +1 con 9, +2 con 15, +3 con 24 (el máximo).')] };
    }),
    calc('Horóscopo natal', [{ k: 'int', l: 'Inteligencia' }, { k: 'al', l: 'Artes Liberales' }], v => {
      const base = v.int + v.al;
      return { base: base, pifia: 1, res: vsFd(9, 'Calcula el horóscopo.', 'No lo calcula.'), lineas: [linea('Total sin el dado:', base + ' contra un factor de dificultad de 9 (hace falta la fecha y el lugar de nacimiento).')] };
    }),
    calc('Carta astral', [{ k: 'g', l: 'Guía', op: [[2, 'Nivel 2: una propiedad visible'], [3, 'Nivel 3: una propiedad mundana'], [4, 'Nivel 4: un dato concreto'], [5, 'Nivel 5: información compleja']] },
      { k: 'd', l: 'Detalle', op: [[0, 'Binario (+0)'], [1, 'Básico (+1 magnitud)'], [2, 'Breve (+2)'], [3, 'Minucioso (+3)']] },
      { k: 't', l: 'Tiempo', op: [[0, 'El presente (+0)'], [1, 'El pasado o un futuro lejano (+1)'], [2, 'Un futuro cercano (+2)']] },
      { k: 'int', l: 'Inteligencia' }, { k: 'al', l: 'Artes Liberales' }, { k: 'bon', l: 'Bonificaciones filosóficas' }], v => {
      const nivel = sube(Number(v.g), Number(v.d) + Number(v.t)), bon = Math.min(Math.max(0, v.bon), Math.max(0, v.al)), total = v.int + v.al + bon;
      return { base: null, lineas: [linea('Nivel de la carta:', nivel + '.'), linea('Total de laboratorio:', total + (v.bon > bon ? ' (las bonificaciones no pueden pasar de Artes Liberales: ' + bon + ')' : '') + '.'),
        linea('Estaciones para prepararla:', estaciones(total, nivel)), h('p', { class: 'fh', text: 'Aprender la fórmula cuesta 5 puntos de experiencia de Artes Liberales. Con el horóscopo, consultar la carta lleva un minuto por nivel.' })] };
    }),
  ],
  tiryaqi: () => [
    calc('Teriaca', [{ k: 'g', l: 'Guía', op: [[2, 'Nivel 2: +1 a la recuperación'], [3, 'Nivel 3: alivia el dolor, +3 a la recuperación'], [4, 'Nivel 4: +6 a la recuperación'], [5, 'Nivel 5: cura una enfermedad o restaura fatiga'],
      [10, 'Nivel 10: cura una herida de un tipo'], [15, 'Nivel 15: +1 al envejecimiento'], [18, 'Nivel 18: +2 al envejecimiento'], [21, 'Nivel 21: +3 al envejecimiento']] },
      { k: 'p', l: 'Potencia', op: [[0, 'Débil (+0)'], [1, 'Leve (+1 magnitud)'], [2, 'Media (+2)'], [3, 'Fuerte (+3)'], [4, 'Formidable (+4)']] },
      { k: 'int', l: 'Inteligencia' }, { k: 'med', l: 'Medicina' }, { k: 'tir', l: 'Virtud Tiryāqi (Medicina dos veces)', chk: true }, { k: 'bon', l: 'Bonificaciones filosofales' }], v => {
      const nivel = sube(Number(v.g), Number(v.p)), bon = Math.min(Math.max(0, v.bon), Math.max(0, v.med)), total = v.int + v.med * (v.tir ? 2 : 1) + bon;
      return { base: null, lineas: [linea('Nivel de la teriaca:', nivel + '.'), linea('Total de laboratorio:', total + (v.bon > bon ? ' (las bonificaciones no pueden pasar de Medicina: ' + bon + ')' : '') + '.'), linea('Estaciones para la primera dosis:', estaciones(total, nivel)),
        h('p', { class: 'fh', text: 'Hecha la primera dosis, se preparan cinco dosis por estación. Con la Virtud Tiryāqi, solo teriacas de las guías del libro.' })] };
    }),
  ],
  sahirs: () => [
    calc('Inferir el Poder de un yinnī', [{ k: 'int', l: 'Inteligencia' }, { k: 'con', l: 'Conocimiento del reino apropiado' }], v => {
      const base = v.int + v.con;
      return { base: base, pifia: 1, res: vsFd(9, 'Infiere la magnitud de su Poder.', 'No lo adivina: invocarlo sería peligroso.'), lineas: [linea('Total sin el dado:', base + ' contra un factor de dificultad de 9 (con el Conocimiento equivocado, solo cuenta la Inteligencia).')] };
    }),
    calc('Invocar un yinnī', [{ k: 'pre', l: 'Presencia' }, { k: 'sihr', l: 'Siḥr' }, { k: 'aura', l: 'Aura (modificador)' }, { k: 'pod', l: 'Poder del yinnī' },
      { k: 'pen', l: 'Bono de penetración' }, { k: 'q', l: 'Cuartos de hora de más' }], v => {
      const base = v.pre + v.sihr + v.aura, q = Math.max(0, v.q), fd = v.pod, mag = Math.ceil(Math.max(0, v.pod) / 5);
      return { base: base, pifia: 1 + q, res: t => (t >= fd ? 'Fuerza de la invocación: ' + (t - fd) + '. Penetración: ' + (t + v.pen + 2 * q - v.pod) + ' (tiene que superar su resistencia mágica).' : 'No lo invoca.') + (q ? ' Pierde ' + q + (q === 1 ? ' nivel' : ' niveles') + ' de fatiga.' : ''),
        lineas: [linea('Total sin el dado:', base + ' contra un factor de dificultad igual a su Poder (' + fd + '). Dados de pifia: ' + (1 + q) + '.'),
          linea('Vis:', 'el coste estándar es ' + mag + (mag === 1 ? ' peón' : ' peones') + ' (uno por magnitud de Poder; mínimo uno, máximo tu Siḥr). Calidad de su fuente: ' + 3 * mag + '.'),
          h('p', { class: 'fh', text: 'Cada cuarto de hora de más: +2 a la penetración, un dado de pifia más y un nivel de fatiga después. Una pifia puede traer un yinnī enfurecido u otro espíritu.' })] };
    }),
    calc('Negociar con un yinnī', [{ k: 'com', l: 'Comunicación' }, { k: 'reg', l: 'Regatear' }, { k: 'fu', l: 'Fuerza de la invocación' },
      { k: 'ter', l: 'Términos', op: [[3, 'De ámbito general (+3)'], [0, 'De ámbito específico (+0)'], [-3, 'Una única tarea (−3)']], v: 0 },
      { k: 'ser', l: 'Servicio', op: [[-3, 'Un día (−3)'], [0, 'Una semana (+0)'], [3, 'Un mes (+3)'], [6, 'Una estación (+6)'], [9, 'Un año (+9)']], v: 0 },
      { k: 'tar', l: 'A cambio', op: [[0, 'Nada'], [-3, 'Una tarea sencilla (−3)'], [-6, 'Una tarea complicada (−6)']] },
      { k: 'vis', l: 'Peones de vis de más (o de menos, en negativo)' }], v => {
      const base = v.com + v.reg + v.fu, fd = 18 + Number(v.ter) + Number(v.ser) + Number(v.tar) - 2 * v.vis;
      return { base: base, pifia: 1, res: vsFd(fd, 'Hay acuerdo: la magia obliga al yinnī a cumplirlo.', 'No hay acuerdo: el yinnī se va (o se queda, si está en su morada).'),
        lineas: [linea('Total sin el dado:', base + ' contra un factor de dificultad de ' + fd + ' (18 ' + sg(fd - 18) + ').')] };
    }),
  ],
  tempestiarios: () => [
    calc('Invocar (o mover) una tormenta', [{ k: 'com', l: 'Comunicación' }, { k: 'tem', l: 'Tempestiario' }, { k: 'au', l: 'Auram' },
      { k: 'tam', l: 'Tamaño', op: [[3, 'Local, 5 km (+3, 1 peón)'], [6, 'Provincial, 30 km (+6, 2 peones)'], [12, 'Nacional, 250 km (+12, 4 peones)']] },
      { k: 'dur', l: 'Duración', op: [[3, 'Diámetro (+3)'], [6, 'Una hora (+6)'], [9, 'Solar (+9)'], [12, 'Lunar (+12)']] }, { k: 'mov', l: 'Moverla (solo cuenta el tamaño)', chk: true }], v => {
      const base = v.com + v.tem + Math.ceil(v.au / 5), fd = Number(v.tam) + (v.mov ? 0 : Number(v.dur)), vis = { 3: 1, 6: 2, 12: 4 }[v.tam];
      return { base: base, pifia: 1, res: vsFd(fd, v.mov ? 'La mueve un kilómetro por Diámetro (mientras se mueve, es un efecto sobrenatural a efectos de penetración).' : 'La tormenta aparece en ' + fd + ' asaltos y luego es del todo natural.', 'No lo consigue.'),
        lineas: [linea('Total sin el dado:', dec(base) + ' (Auram/5 = ' + dec(Math.ceil(v.au / 5)) + ') contra un factor de dificultad de ' + fd + '.'), v.mov ? null : linea('Vis Auram:', vis + (vis === 1 ? ' peón.' : ' peones.'))].filter(Boolean) };
    }),
    calc('Viajar en una tormenta', [{ k: 'per', l: 'Percepción' }, { k: 'tem', l: 'Tempestiario' }, { k: 'au', l: 'Auram' }, { k: 'den', l: 'Está dentro de la tormenta (+3)', chk: true }, { k: 'otro', l: 'Lleva a otra persona (15+)', chk: true }], v => {
      const base = v.per + v.tem + Math.ceil(v.au / 5) + (v.den ? 3 : 0), fd = v.otro ? 15 : 12;
      return { base: base, pifia: 1, res: vsFd(fd, 'Viaja (si no ve el destino, una distancia y una dirección dichas al tirar).', 'No viaja.'), lineas: [linea('Total sin el dado:', dec(base) + ' contra ' + fd + '.')] };
    }),
    calc('Atacar con una tormenta', [{ k: 'fue', l: 'Fuerza' }, { k: 'tem', l: 'Tempestiario' }, { k: 'pre', l: 'Precisión' }, { k: 'au', l: 'Auram' }], v => {
      const base = v.fue + v.tem + v.pre + Math.ceil(v.au / 5);
      const res = t => (t >= 12 ? 'Hasta un rayo (12): +20 de daño a un objetivo (sin la Precisión, y debe superar su resistencia mágica).' : t >= 9 ? 'Hasta desgaste (9): derriba una estructura.' : t >= 6 ? 'Hasta granizada (6): daño +3 en treinta metros.' : t >= 3 ? 'Diluvio (3): Destreza 6+ para moverse en treinta metros.' : 'Nada.');
      return { base: base, pifia: 1, res: res, lineas: [linea('Total sin el dado:', dec(base) + '. Ejemplos: 3 diluvio, 6 granizada, 9 desgaste, 12 rayo.')] };
    }),
  ],
};

function viewTradiciones(k) {
  page.innerHTML = '';
  document.title = 'Magia de Iberia — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'Magia de Iberia' }),
    h('p', { class: 'doc-blurb', text: 'Las tradiciones mágicas no herméticas de «El Tribunal de Iberia», cada una con su texto, sus tablas y una calculadora de sus tiradas, y sus lugares de poder (el templo púnico de Sancti Petri y el túmulo de Zalamea).' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(({ T, I }) => {
    const L = T.trad;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Tradiciones y lugares de poder' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0];
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'El Tribunal de Iberia, pp. ' + t.pags.replace('-', '–') + '.' }),
        CALC[t.id] ? h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: 'Calculadora' })), ...CALC[t.id](I)]) : null,
        ...texto(t, I));
      if (!inicio) history.replaceState(null, '', '#tradiciones--' + t.id);
    };
    area.replaceChildren(h('p', { text: T.intro }), grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + T.fuente }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de las tradiciones (data/tradiciones.json).' })); });
}

export { calc, dec, linea, sg, tabla, tablaDe, texto, viewTradiciones };
