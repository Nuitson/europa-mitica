/* Calculadoras de «Magia Rival», grupo c (muspelli): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   Gleipnir, Heipt y el gipt se tiran en la ficha («Reglas varias»). */
import { h } from '../base.js';
import { calc, linea, sg } from './tradiciones.js';
import { conSimple } from './tmcalc_a.js';
import { simple } from './labasist.js';
import { anotaTirada } from './registrotiradas.js';
import { ent, pos } from './rvcalc_a.js';

/* botón de dado simple que suma una hora de reunir poder al campo «Poder ya reunido» */
function conHora(sec) {
  const campo = lbl => Array.from(sec.querySelectorAll('input')).find(i => i.getAttribute('aria-label') === lbl);
  const dicho = h('p', { class: 'note', 'aria-live': 'polite' });
  const boton = h('button', { type: 'button', class: 'btn ghost', onclick: () => {
    const d = simple(), base = ent(campo('Característica de la forma gigante').value) + ent(campo('Habilidad − Gleipnir').value), p = Math.max(0, base + d - 9), c = campo('Poder ya reunido');
    c.value = String(ent(c.value) + p);
    c.dispatchEvent(new Event('input'));
    dicho.textContent = 'Dado simple ' + d + ': ' + (base + d) + ' − 9 = ' + p + ' puntos.';
    anotaTirada({ n: 'Reunir poder (utiseta)', tipo: 'simple', dados: [d], total: base + d });
  } }, 'Tirar una hora');
  sec.append(h('div', { class: 'actions' }, boton), dicho);
  return sec;
}

const tirada = (base, fd, si, no, lineas, pifia) => ({ base: base, pifia: pifia || 1, res: t => (t >= fd ? si : no), lineas: lineas || [linea('Tirada:', sg(base) + ' + dado contra ' + fd + '.')] });
const lista = (valores, textos) => valores.map((n, i) => [n, n + ': ' + textos[i]]);

/* una Habilidad sobrenatural muspelli usada sin ritual: Característica + Habilidad + aura + dado, contra la tabla */
function habilidad(titulo, car, hab, tabla, nota, extra) {
  return calc(titulo, [{ k: 'c', l: car, v: 2 }, { k: 'h', l: hab, v: 3, min: 0 }, { k: 'aura', l: 'Aura', v: 1 }, { k: 'fd', l: 'Efecto', op: tabla, v: tabla[0][0] }], v => {
    const base = ent(v.c) + pos(v.h) + ent(v.aura), fd = Number(v.fd);
    return tirada(base, fd, 'Lo consigue.' + (extra || ''), 'No lo consigue.', null, titulo.startsWith('Fuego') ? 3 : 1);
  }, nota);
}

const MEJORAS = [[18, 'Tamaño +1 (hasta +5): 18'], [30, 'Tamaño por encima de +5: 30'], [18, 'Característica +1 (hasta +5): 18'], [30, 'Característica por encima de +5: 30'], [18, 'Ataque o Defensa +2: 18'], [18, 'Iniciativa o Daño +3: 18'], [15, 'Cualidad nueva: 15'], [18, 'Virtud menor: 18'], [30, 'Virtud mayor: 30']];
const ANIMALES = ['1 de tamaño −2', '3 de tamaño −2', '5 de tamaño −2', '10 de tamaño −2', '30 de tamaño −2'];
const FRIO = { m: ['Menor', 'cada 3 horas', 6, '−3'], s: ['Seria', 'cada hora', 9, '+3'], y: ['Mayor', 'cada 30 minutos', 12, '+9'], c: ['Crítica', 'cada 15 minutos', 15, '+15'] };
const ORDEN = ['', 'm', 's', 'y', 'c'];
const ROPA = [['p', 'Armadura parcial acolchada o de pieles (+1)', 1], ['f', 'Armadura completa acolchada o de pieles (+3)', 3], ['g', 'Piel gruesa (+3)', 3], ['h', 'Húmedo (−3)', -3], ['e', 'Empapado (−6)', -6], ['mp', 'Metal parcial (−3)', -3], ['mc', 'Metal completo (−6)', -6]];

export const CALC = {
  'c-utiseta': () => [
    calc('Factor de Dificultad de un efecto utiseta', [{ k: 'b', l: 'Factor base de la Habilidad', v: 9, min: 0 }, { k: 'm', l: 'Magnitudes de Alcance, Duración y Objetivo añadidas', v: 6, min: 0 }, { k: 't', l: 'Aumentos de tamaño', v: 1, min: 0 }, { k: 'x', l: 'Otros (rayos +6, puntos de Virtud…)', v: 0 }], v => (
      { base: null, lineas: [linea('Factor de Dificultad:', String(pos(v.b) + 3 * pos(v.m) + 3 * pos(v.t) + ent(v.x)) + ' (+3 por magnitud y por aumento de tamaño).')] }),
    'Década cuenta 5 magnitudes y Vida 6. Ejemplo de Kotkill: 9 + Voz 6 + Lunar 6 + Grupo 6 + tamaño 3 = 30.'),
    calc('Total de Lanzamiento de la utiseta', [
      { k: 'c', l: 'Característica de la forma gigante', v: 4 }, { k: 'h', l: 'Habilidad', v: 7, min: 0 }, { k: 'g', l: 'Gleipnir', v: 0, min: 0 },
      { k: 'ha', l: 'Hamur', op: [[0, 'Nada'], [1, 'Defecto del patrón o etin-mod +5 (+1)'], [2, 'Mutilación (+2)']], v: 1 }, { k: 'on', l: 'Ond', op: [[0, 'Nada'], [1, 'Otra Habilidad del patrón a 5 (+1)'], [2, 'Aura alineada (+2)']], v: 0 },
      { k: 'la', l: 'Lacra', op: [[0, 'Nada'], [1, 'Herida media o herida fatal a una criatura (+1)'], [2, 'Destruir un gandur (+2)']], v: 1 }, { k: 'li', l: 'Litur', op: [[0, 'Nada'], [1, 'Gandur del patrón (+1)'], [2, 'Gandur encantado, 30 niveles (+2)']], v: 1 },
      { k: 'aura', l: 'Bono de aura (nivel + Trolldomur)', v: 2 }, { k: 'vis', l: 'Peones de vis (un dado de pifia cada uno)', v: 0, min: 0 }, { k: 'fd', l: 'Factor de Dificultad', v: 30, min: 0 }, { k: 'pen', l: 'Bono de Penetración', v: 0 }], v => {
      const mod = Math.max(1, Number(v.ha) + Number(v.on) + Number(v.la) + Number(v.li)), hab = Math.max(0, pos(v.h) - pos(v.g)), base = ent(v.c) + hab * mod + ent(v.aura), fd = pos(v.fd);
      const vis = Math.min(pos(v.vis), pos(v.h));
      return { base: base, pifia: 1 + vis, res: t => 'Penetración: ' + (t - fd + ent(v.pen)) + '.',
        lineas: [linea('Modificador de Poder:', 'x' + mod + ' (mínimo 1).'), linea('Total:', sg(base) + ' + dado.'), linea('Penetración:', 'Total − ' + fd + ' + ' + ent(v.pen) + '.'),
          linea('Vis:', vis ? vis + ' peones: la reunión empieza en ' + vis + ' y hay ' + (1 + vis) + ' dados de pifia (máximo, la Habilidad).' : 'ninguna.')] };
    }, 'Ejemplo de Kotkill: 4 + 7 x 3 + 2 + dado 7 = 34.'),
    conHora(calc('Reunir el poder, hora a hora', [{ k: 'c', l: 'Característica de la forma gigante', v: 4 }, { k: 'h', l: 'Habilidad − Gleipnir', v: 7, min: 0 }, { k: 'r', l: 'Poder ya reunido', v: 0, min: 0 }, { k: 'fd', l: 'Factor de Dificultad', v: 30, min: 0 }], v => {
      const falta = Math.max(0, pos(v.fd) - ent(v.r)), pif = Math.ceil(falta / 10);
      return { base: null, lineas: [linea('Cada hora:', sg(ent(v.c) + pos(v.h)) + ' + dado simple − 9.'), linea('Reunido:', ent(v.r) + ' de ' + pos(v.fd) + (falta ? '; faltan ' + falta + '.' : ': el ritual está completo.')),
        ...(falta ? [linea('Si se interrumpe ahora:', pif + ' pifias y ' + pif + ' puntos de Informidad (uno por cada 10 que faltan)' + (pif >= 2 ? '; toca Heipt (ficha, «Reglas varias»).' : '.'))] : [])] };
    }, 'Usar un gandur cargado suma una hora. Si se descarga solo al cabo de un año, 1 de Informidad por cada 10 de Factor.')),
    calc('Límites del etin-mod', [{ k: 'vit', l: 'Vitalidad', v: 0 }], v => (
      { base: null, lineas: [linea('Riesgo de agotamiento:', 'hacia las ' + Math.max(0, 7 + ent(v.vit)) + ' horas.'), linea('Vuelta forzosa a la forma humana:', 'hacia las ' + Math.max(0, 13 + ent(v.vit)) + ' horas.')] })),
    calc('Debilitar un aura', [{ k: 'r', l: 'Aura', op: [[10, 'Mágica (x10)'], [5, 'Feérica (x5)'], [20, 'Infernal (x20)'], [0, 'Divina']], v: 10 }, { k: 'n', l: 'Nivel', v: 3, min: 0 }], v => (
      { base: null, lineas: [linea('Factor necesario:', Number(v.r) ? String(Number(v.r) * pos(v.n)) + ' o más.' : 'las auras divinas son inmunes.')] })),
    calc('Convocar al patrón jotun', [{ k: 'int', l: 'Inteligencia', v: 2 }, { k: 'sab', l: 'Conocimiento muspelli', v: 4, min: 0 }, { k: 'b', l: 'Bono (aura o Guion)', v: 3 },
      { k: 'p', l: 'Para qué', op: [['fd', 'Factor escrito abajo'], ['s', 'Sacrificio de poder: 15 − Informidad'], ['e', 'Enseñanza: 6 + calidad, mínimo 9'], ['c', 'Consejo sin enseñanza: 9']], v: 'e' },
      { k: 'x', l: 'Factor, Informidad o calidad', v: 8, min: 0 }], v => {
      const base = ent(v.int) + pos(v.sab) + ent(v.b), x = pos(v.x), fd = v.p === 's' ? 15 - x : v.p === 'e' ? Math.max(9, 6 + x) : v.p === 'c' ? 9 : x;
      return { base: base, pifia: 1, res: t => (t >= fd ? 'El patrón responde.' + (v.p === 'e' ? ' Como enseñanza, el bono es el resultado del dado.' : '') : 'No responde.'), lineas: [linea('Tirada:', sg(base) + ' + dado contra ' + fd + '.')] };
    }, 'Con pifia, 1 de Informidad por cada cero y aparece una valquiria.'),
    calc('Mejorar el etin-mod', [{ k: 'int', l: 'Inteligencia', v: 2 }, { k: 'sab', l: 'Conocimiento muspelli', v: 4, min: 0 }, { k: 'g', l: 'Bono del Guion (con +3 intrínseco)', v: 9 }, { k: 'f', l: 'Mejora', op: MEJORAS.map((m, i) => [i, m[1]]), v: 0 }], v => {
      const base = ent(v.int) + pos(v.sab) + ent(v.g), fd = MEJORAS[Number(v.f)][0];
      return tirada(base, fd, 'Consigue la mejora.', 'No la consigue.');
    }, 'El Guion se hace como en la Iniciación mistérica (TMRE).')
  ],
  'c-habilidades': () => [
    calc('Maldición: Total', [{ k: 'int', l: 'Inteligencia', v: 2 }, { k: 'm', l: 'Maldición', v: 3, min: 0 }, { k: 'aura', l: 'Aura', v: 1 },
      { k: 'd', l: 'Cuándo se cumple', op: [[-12, 'Al momento (−12)'], [-9, 'En una hora (−9)'], [-6, 'En un día (−6)'], [-3, 'En una semana (−3)'], [0, 'En un mes (0)'], [3, 'En una estación (+3)'], [6, 'En un año (+6)'], [9, 'En una generación (+9)'], [12, 'En una vida (+12)']], v: 0 },
      { k: 's', l: 'Gravedad', op: [[6, 'Menor: 6 (1 dado de pifia)'], [12, 'Seria: 12 (2)'], [18, 'Mayor: 18 (3)'], [24, 'Crítica: 24 (4)'], [30, 'Terminal: 30 (5)']], v: 6 }], v => {
      const base = ent(v.int) + pos(v.m) + ent(v.aura) + Number(v.d), fd = Number(v.s), r = tirada(base, fd, 'La maldición prende.', 'No prende.');
      r.lineas.push(linea('En utiseta:', 'Factor ' + (fd - Number(v.d)) + ' (el modificador de plazo se invierte).'));
      return r;
    }, 'El efecto que la contrarresta tiene nivel igual a las pifias x 10.')
  ],
  'c-cambiaformas': () => [
    habilidad('Sjonhverfing', 'Inteligencia', 'Sjonhverfing', lista([9, 12, 15, 18, 21, 24], ['ilusión estática', 'movimiento simple', 'movimiento natural', 'hasta diez similares', 'diez distintos, simples', 'diez distintos, naturales']), 'La ve quien tenga Percepción mayor que (Total − Factor).'),
    calc('Spadomur', [{ k: 'per', l: 'Percepción', v: 2 }, { k: 'h', l: 'Spadomur', v: 3, min: 0 }, { k: 'aura', l: 'Aura', v: 1 }, { k: 'ref', l: 'Bono de reflexión (+3)', chk: true },
      { k: 'imp', l: 'Importancia', op: [[9, 'Mayor: 9'], [12, 'Menor: 12'], [15, 'Trivial: 15']], v: 12 }, { k: 'com', l: 'Complejidad', op: [[0, 'Una palabra (+0)'], [3, 'Frase corta o nombre propio (+3)'], [6, 'Larga explicación (+6)']], v: 0 }], v => (
      tirada(ent(v.per) + pos(v.h) + ent(v.aura) + (v.ref ? 3 : 0), Number(v.imp) + Number(v.com), 'Tiene la visión.', 'No ve nada.')), 'Cuesta 1 punto de Confianza y no da el +3.'),
    habilidad('Ojo de tormenta', 'Fuerza', 'Ojo de tormenta', lista([6, 9, 12, 15, 18], ['niebla o borrasca', 'lluvia ligera', 'lluvia fuerte', 'lluvia torrencial o vendaval', 'diluvio o tempestad']), 'Dura hasta que la despide o sale el sol.'),
    calc('Invocar animales', [{ k: 'com', l: 'Comunicación', v: 2 }, { k: 'h', l: 'Invocar animales', v: 3, min: 0 }], v => {
      const base = ent(v.com) + pos(v.h), n = Math.min(5, pos(v.h));
      return { base: base, pifia: 1, res: t => (t >= 15 ? 'Acuden en un asalto.' : t >= 12 ? 'Acuden en 2 minutos.' : t >= 9 ? 'Acuden en 1 hora.' : 'No acuden.'),
        lineas: [linea('Tirada:', sg(base) + ' + dado contra 9 (+3: 2 minutos; +6: un asalto).'), linea('Cuántos:', n ? ANIMALES[n - 1] + ', o masa equivalente.' : 'ninguno sin la Habilidad.')] };
    }, 'En utiseta, Factor 21 trae una criatura de Poder 5; cada +3, +5 de Poder.'),
    (() => {
      const sec = calc('Hilos del destino', [{ k: 'int', l: 'Inteligencia', v: 2 }, { k: 'h', l: 'Hilos del destino', v: 3, min: 0 }, { k: 'aura', l: 'Aura', v: 1 },
        { k: 'fd', l: 'Factor del hilo (tabla)', op: [3, 6, 9, 12, 15, 18].map(n => [n, String(n)]), v: 9 }, { k: 'd', l: 'Dado simple del director', v: 0, min: 0 }], v => {
        const base = ent(v.int) + pos(v.h) + ent(v.aura), d = pos(v.d), fd = Number(v.fd) + d;
        return tirada(base, fd, 'El hilo se cumple.', 'No puede volver a intentarlo para ese suceso.', [linea('Tirada:', sg(base) + ' + dado contra ' + fd + (d ? '.' : ' (falta sumar el dado simple).')), linea('Usos:', String(Math.ceil(pos(v.h) / 2)) + ', hasta que pasen luna nueva y luna llena.')]);
      });
      return conSimple(sec, 'Dado simple del director', 'Hilos del destino: Factor');
    })(),
    habilidad('Valgaldrar', 'Comunicación', 'Valgaldrar', lista([9, 12, 15, 18], ['hablar con los muertos', 'obligarlos a decir verdad', 'animar un cadáver', 'controlarlo']), 'Para que un cadáver andante (Poder 9) salga de la tumba, la Penetración (Total − Factor + bonos) debe superar su Poder.'),
    calc('Valgaldrar: mandar al cadáver', [{ k: 'com', l: 'Comunicación', v: 2 }, { k: 'l', l: 'Liderazgo (limitado por el idioma)', v: 3, min: 0 }, { k: 'fd', l: 'Orden', op: [[6, 'Una palabra: 6'], [9, 'Simple: 9'], [12, 'Compleja: 12 o más']], v: 9 }], v => (
      tirada(ent(v.com) + pos(v.l), Number(v.fd), 'Obedece.', 'Falla; a la tercera, el cadáver se hunde.'))),
    habilidad('Fuego salvaje', 'Presencia', 'Fuego salvaje', lista([9, 12, 15, 18], ['propagar el fuego', 'más intenso, +5 daño', 'doble de tamaño', '+10 daño']), 'Tiene 2 dados de pifia más.'),
    habilidad('Aliento de invierno', 'Vitalidad', 'Aliento de invierno', lista([6, 9, 12, 15, 18, 21], ['frío suave', 'helada', 'nieve: exposición menor', 'nevada: seria', 'tormenta: mayor', 'ventisca: crítica']), 'Dura 1 hora en verano, 3 en primavera u otoño y 12 en invierno.'),
    calc('Exposición al frío', [{ k: 'x', l: 'Exposición', op: ['m', 's', 'y', 'c'].map(k => [k, FRIO[k][0]]), v: 's' }, { k: 'int', l: 'Inteligencia', v: 1 }, { k: 'sup', l: 'Supervivencia', v: 3, min: 0 }, { k: 'sv', l: 'Total de la tirada de Supervivencia (0 = sin refugio)', v: 0 },
      { k: 'n', l: 'Personas que protege', v: 1, min: 0 }, { k: 'vit', l: 'Vitalidad', v: 1 }, ...ROPA.map(r => ({ k: 'r_' + r[0], l: r[1], chk: true }))], v => {
      const f = FRIO[v.x], ropa = ROPA.reduce((n, r) => n + (v['r_' + r[0]] ? r[2] : 0), 0), sup = pos(v.sup), n = pos(v.n);
      const pen = sup && n > sup ? 3 * (Math.ceil(n / sup) - 1) : 0, base = ent(v.int) + sup - pen;
      const tot = ent(v.sv), baja = tot >= f[2] + 6 ? 2 : tot >= f[2] ? 1 : 0, queda = ORDEN[Math.max(0, ORDEN.indexOf(v.x) - baja)];
      return { base: base, pifia: 1, res: t => (t >= f[2] + 6 ? 'Dos categorías menos.' : t >= f[2] ? 'Una categoría menos.' : 'No se protege.'),
        lineas: [linea('Supervivencia:', sg(base) + ' + dado contra ' + f[2] + (pen ? ' (−' + pen + ' por el grupo)' : '') + '.'),
          linea('Exposición que sufren:', queda ? FRIO[queda][0] + ': Carencia ' + FRIO[queda][1] + ', congelación ' + FRIO[queda][3] + '.' : 'ninguna.'),
          linea('Carencia:', sg(ent(v.vit) + ropa) + ' + dado.'), linea('Aguante contra congelación:', sg(ent(v.vit) + sup + ropa) + ' + dado (sin armadura).')] };
    }, 'El botón tira la Supervivencia; escribe el total arriba. Una Herida media por congelación suele costar dedos; una grave, una mano o un pie.')
  ],
  'c-raudskinna': () => [
    calc('Tarifas del hreppur', [{ k: 'd', l: 'Días de servicio en la estación', v: 3, min: 0 }, { k: 'p', l: 'Peones de vis usados', v: 0, min: 0 }, { k: 'u', l: 'Es de utgardar (la mitad)', chk: true }], v => {
      const onzas = Math.min(pos(v.d), 16) / (v.u ? 2 : 1), marcos = pos(v.p);
      return { base: null, lineas: [linea('Jornales:', onzas.toLocaleString('es-ES') + ' onzas de plata (tope ' + (v.u ? 8 : 16) + ' por estación).'), linea('Vis:', marcos + (marcos === 1 ? ' marco.' : ' marcos.'))] };
    }, 'Multas: 3 marcos más la tarifa por servir a alguien de la lista negra; 1 marco por peón de vis ajeno (y se devuelve). Quien no ayuda a guardar los caminos da al menos 3 peones al año.')
  ]
};
