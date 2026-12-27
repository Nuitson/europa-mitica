/* Calculadoras de «The Mysteries, Revised Edition» (TMRE), grupo a (caps. 1-3, pp. 4-24): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   La Iniciación y sus Guiones: distracciones, Total de Iniciación contra la dificultad, bono del Guion, cambiarlo, experimentar uno nuevo y el trasfondo.
   `conSimple` añade a una calculadora el botón del dado simple (lo usan también tmcalc_b y tmcalc_c). */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';
import { simple, tiraExtraordinaria } from './labasist.js';
import { anotaTirada } from './registrotiradas.js';

/* botón que tira el dado simple y lo escribe en el campo `etiqueta` de la calculadora `sec` */
export function conSimple(sec, etiqueta, nombre) {
  const campo = Array.from(sec.querySelectorAll('input')).find(i => i.getAttribute('aria-label') === etiqueta);
  const boton = h('button', { type: 'button', class: 'btn ghost', onclick: () => {
    const d = simple();
    campo.value = String(d);
    campo.dispatchEvent(new Event('input'));
    anotaTirada({ n: nombre, tipo: 'simple', dados: [d], total: d });
  } }, 'Tirar el dado simple');
  sec.appendChild(h('div', { class: 'actions' }, boton));
  return sec;
}

const pos = n => Math.max(0, Math.floor(n));
// dificultad de la Iniciación según la Virtud (p. 14)
const VIRTUD = [[15, 'Menor que conoce el Mistagogo: 15'], [21, 'Mayor que conoce el Mistagogo: 21'], [18, 'Menor nueva (no la tiene): 18'], [30, 'Mayor nueva (no la tiene): 30']];
// rebaja por una Ordalía anterior (p. 14): [rebaja, texto]
const ORDALIAS = [[0, 'Ninguna'], [3, 'Menor; 1.ª Iniciación desde entonces: −3'], [2, 'Menor; 2.ª: −2'], [1, 'Menor; 3.ª: −1'], [6, 'Media; 1.ª: −6'], [4, 'Media; 2.ª: −4'], [2, 'Media; 3.ª: −2'],
  [9, 'Mayor; 1.ª: −9'], [6, 'Mayor; 2.ª: −6'], [3, 'Mayor; 3.ª: −3']].map((o, i) => [i, o[1], o[0]]);
const rebaja = i => ORDALIAS[Number(i)][2];
// Saber del culto mínimo del iniciado (pp. 11 y 13)
const GRADO = [[1, 'Primera Iniciación (Saber 1)'], [3, 'Segunda o posterior (Saber 3)'], [6, 'Círculo interior (Saber 6)']];

export const CALC = {
  'a-ingreso': () => [
    calc('Distracciones durante la Iniciación (p. 12)', [
      { k: 't', l: 'Total de Iniciación antes de distraerse', v: 22, min: 0 }, { k: 'm', l: 'Meses perdidos', v: 1, min: 0 }, { k: 'obj', l: 'Dificultad (Target Level)', v: 15, min: 0 }], v => {
      const t = Math.max(0, v.t), m = pos(v.m), tercio = Math.ceil(t / 3), queda = Math.max(0, t - m * tercio);
      return { base: null, lineas: [linea('Cada mes perdido resta:', tercio + ' (un tercio del total original, redondeado hacia arriba).'),
        linea('Total que queda:', dec(queda) + ' contra ' + v.obj + (queda >= v.obj ? ': la Iniciación sale bien.' : ': falla; no gana la Virtud, sí los Defectos de la Ordalía, y hay que repetirla.'))] };
    }, 'Si la distracción es al reflexionar sobre una Búsqueda ya superada, basta con dedicar más tiempo.'),
  ],
  'a-mecanica': () => [
    calc('Total de Iniciación (Initiation Total; pp. 13-14)', [
      { k: 'pre', l: 'Presencia del Mistagogo', v: 3 }, { k: 'sab', l: 'Saber del culto del Mistagogo', v: 7, min: 0 }, { k: 'gui', l: 'Bono del Guion (Script Bonus)', v: 12 },
      { k: 'vir', l: 'Virtud que se inicia', op: VIRTUD, v: 18 }, { k: 'o1', l: 'Ordalía anterior', op: ORDALIAS, v: 1 }, { k: 'o2', l: 'Otra Ordalía anterior', op: ORDALIAS, v: 0 },
      { k: 'gra', l: 'Grado', op: GRADO, v: 1 }, { k: 'ini', l: 'Saber del culto del iniciado', v: 1, min: 0 }], v => {
      const total = v.pre + v.sab + v.gui, menos = Math.max(rebaja(v.o1), rebaja(v.o2)), obj = Math.max(9, Number(v.vir) - menos), min = Number(v.gra);
      const L = [linea('Total:', dec(total) + ' (Presencia ' + v.pre + ' + Saber ' + v.sab + ' + Guion ' + sg(v.gui) + ').'),
        linea('Dificultad:', obj + ' (' + v.vir + (menos ? ' − ' + menos + ' de la mejor Ordalía' : '') + (Number(v.vir) - menos < 9 ? ', mínimo 9' : '') + ').'),
        linea('Resultado:', total >= obj ? 'la Iniciación sale bien (sin tirada).' : 'no llega: faltan ' + dec(obj - total) + '. Hay que cambiar o ampliar el Guion, o experimentar.')];
      if (v.ini < min) L.push(linea('Aviso:', 'el iniciado suele necesitar Saber del culto ' + min + ' y tiene ' + v.ini + '.'));
      return { base: null, lineas: L };
    }, 'Solo cuenta la Ordalía anterior que más rebaje. Basta igualar la dificultad (p. 18; la p. 13 dice «superarla»). Ejemplo de Darius (pp. 16-17): 3 + 7 + 12 = 22 contra 18 − 3 = 15.'),
  ],
  'a-guiones': () => {
    const extra = h('ul', { class: 'ef-list', 'aria-live': 'polite' });
    let ajustes = { r: 0, a: 0, p: 0 };
    const boton = h('button', { type: 'button', class: 'btn', onclick: () => {
      extra.replaceChildren(...tiraExtraordinaria({ riesgo: ajustes.r, aura: ajustes.a, per: ajustes.p }).lineas.map(x => h('li', { text: x.txt })));
    } }, 'Tirar en Resultados Extraordinarios');
    return [
      calc('Bono del Guion de Iniciación (pp. 15-16)', [
        { k: 'lug', l: 'Viaje a un lugar y momento especiales (+3)', chk: true }, { k: 'bus', l: 'Búsquedas (+3 cada una)', v: 1, min: 0 }, { k: 'uni', l: 'Búsquedas únicas (+6 cada una)', v: 0, min: 0 },
        { k: 'oma', l: 'Ordalías Mayores (+9)', v: 0, min: 0 }, { k: 'ome', l: 'Ordalías Medias (+6)', v: 0, min: 0 }, { k: 'omn', l: 'Ordalías Menores (+3)', v: 1, min: 0 },
        { k: 'sus', l: 'Pierde una Virtud Menor que la Mayor sustituye (+3)', chk: true }, { k: 'bie', l: 'Sacrifica bienes o riqueza (+1)', chk: true }, { k: 'tie', l: 'Sacrifica una estación sirviendo al culto (+1)', chk: true },
        { k: 'sim', l: 'Sacrificio de gran valor (talismán, familiar…)', op: [[0, 'No'], [3, '+3'], [4, '+4'], [5, '+5'], [6, '+6']], v: 5 },
        { k: 'mis', l: 'El Mistagogo dedica su tiempo (+3)', chk: true }, { k: 'afi', l: 'Simpatía del rito (de −5 a +5; lo normal, 0 a +3)', v: 1 }, { k: 'obj', l: 'Dificultad que hay que alcanzar', v: 15, min: 0 }], v => {
        const afi = Math.min(5, Math.max(-5, v.afi));
        const b = (v.lug ? 3 : 0) + 3 * pos(v.bus) + 6 * pos(v.uni) + 9 * pos(v.oma) + 6 * pos(v.ome) + 3 * pos(v.omn) + (v.sus ? 3 : 0) + (v.bie ? 1 : 0) + (v.tie ? 1 : 0) + Number(v.sim) + (v.mis ? 3 : 0) + afi;
        return { base: null, lineas: [linea('Bono del Guion:', sg(b) || '0'), linea('Presencia + Saber que necesita el Mistagogo:', dec(Math.max(0, v.obj - b)) + ' para llegar a ' + v.obj + '.')] };
      }, 'Cada parte tiene que costarle algo de verdad: si una no vale, no vale el Guion entero. Ejemplo de la p. 15 (Virtud Menor por Búsquedas): dos Búsquedas y el lugar especial, +9.'),
      calc('Cambiar un Guion (p. 17)', [
        { k: 'int', l: 'Inteligencia del Mistagogo', v: 3 }, { k: 'sab', l: 'Saber del culto', v: 7, min: 0 },
        { k: 'fd', l: 'Cambio (uno por Iniciación)', op: [[9, 'Añadir una parte: 9'], [12, 'Cambiar una parte (lugar, momento, Búsqueda): 12'], [15, 'Quitar una parte: 15']], v: 15 }], v => {
        const base = v.int + v.sab, fd = Number(v.fd);
        return { base: base, pifia: 1, res: t => (t >= fd ? 'El Guion cambiado sirve.' : 'El cambio no sirve (y el Mistagogo lo sabe); el Guion original sigue valiendo.'),
          lineas: [linea('Total sin el dado:', dec(base) + ' contra ' + fd + '.')] };
      }, 'No se puede cambiar la Virtud que enseña ni pasar de Menor a Mayor. Ejemplo (p. 18): Sebastiano, 3 + 7 + dado contra 15 para quitar el talismán (el Guion baja a +7).'),
      calc('Experimentar un Guion: primero, Resultados Extraordinarios (p. 18)', [
        { k: 'r', l: 'Modificador de Riesgo (0 a +3)', v: 1, min: 0 }, { k: 'a', l: 'Aura (dados de pifia de más)', v: 0, min: 0 }, { k: 'p', l: 'Percepción (si hay Desastre)', v: 0 }], v => {
        ajustes = { r: Math.min(3, pos(v.r)), a: pos(v.a), p: v.p };
        return { base: null, lineas: [h('div', { class: 'actions' }, boton), extra] };
      }, 'Dado de estrés + Riesgo en la tabla del manual básico. En un Guion: efectos secundarios y menores suelen ser Rasgos de Personalidad; un defecto mayor, un Defecto de Ordalía sin bono; un defecto fatal, Defecto y sin Virtud; un desastre, Defecto Mayor para Mistagogo e iniciado.'),
      conSimple(calc('Experimentar un Guion: validez y Total (pp. 18-19)', [
        { k: 'int', l: 'Inteligencia del Mistagogo', v: 3 }, { k: 'sab', l: 'Saber del culto', v: 9, min: 0 }, { k: 'pre', l: 'Presencia', v: 2 }, { k: 'r', l: 'Modificador de Riesgo (0 a +3)', v: 1, min: 0 },
        { k: 'bono', l: 'Bono propuesto del Guion', v: 6 }, { k: 'otro', l: 'Experimenta con otro iniciado', chk: true }, { k: 'd', l: 'Dado simple', v: 9, min: 0 },
        { k: 'afi', l: 'Simpatía que da el narrador', v: 1 }, { k: 'vir', l: 'Virtud', op: VIRTUD, v: 18 }, { k: 'o', l: 'Ordalía anterior', op: ORDALIAS, v: 0 }], v => {
        const r = Math.min(3, pos(v.r)), fd = (v.otro ? 15 : 9) + v.bono, val = v.d + r + v.int + v.sab, final = v.bono + v.afi, total = v.pre + v.sab + final + r, menos = rebaja(v.o), obj = Math.max(9, Number(v.vir) - menos);
        return { base: null, lineas: [
          linea('Validez del rito:', v.d > 0 ? dec(val) + ' contra ' + fd + (val >= fd ? ': es válido.' : ': falla; no hay Virtud, pero se sufren los Defectos de la Ordalía.') : 'falta el dado simple (hace falta un ' + Math.max(1, fd - r - v.int - v.sab) + ').'),
          linea('Bono final del Guion:', (sg(final) || '0') + ' (propuesto + simpatía).'),
          linea('Total de Iniciación:', dec(total) + ' contra ' + obj + (total >= obj ? (v.d > 0 && val < fd ? ' (no cuenta: el rito no es válido).' : ': sale bien y se puede escribir el Guion (sin el Riesgo).') : ': no llega.'))] };
      }, 'Ejemplo de Lucius (p. 19): 9 + 1 + 3 + 9 = 22 contra 15; total 2 + 9 + 7 + 1 = 19 contra 18.'), 'Dado simple', 'Validez de un Guion experimental'),
    ];
  },
  'a-aprendiz': () => [
    calc('Iniciaciones en el trasfondo (p. 20)', [
      { k: 'bus', l: 'Búsquedas que pide el Guion', v: 1, min: 0 }, { k: 'ini', l: 'Iniciaciones', v: 1, min: 0 }, { k: 'obj', l: 'Estaciones para fabricar lo que se sacrifica', v: 0, min: 0 }, { k: 'an', l: 'Años de trasfondo', v: 1, min: 0 }], v => {
      const est = pos(v.bus) + pos(v.ini) + pos(v.obj), an = pos(v.an), px = 30 * an - 10 * est;
      return { base: null, lineas: [linea('Estaciones:', est + ' (una por Búsqueda, una por Iniciación y las del objeto).'), linea('Experiencia que cuesta:', 10 * est + ' puntos de los 30 de cada año.'),
        linea('Experiencia que queda:', px >= 0 ? px + ' puntos en ' + an + (an === 1 ? ' año.' : ' años.') : 'no caben tantas estaciones en esos años.')] };
    }, 'Sale más a cuenta agrupar estas estaciones en años enteros.'),
  ],
};
