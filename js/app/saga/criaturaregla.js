/* Reglas para crear una criatura según su reino, como funciones puras (no importa nada). Las usa la creación paso a paso
   (criaturaasist.js); los textos del libro están en criaturadatos.js.
   Reino Mágico: «Reinos de Poder: La Magia», cap. IV «Creación de Personajes Mágicos». Concepto (tipo de ser mágico, inteligencia,
   Estatus Social, 7 puntos de Características, Virtudes y Defectos, Tamaño), Estación (experiencia inicial), Poder Mágico (según el
   papel y el nivel de poder de la saga), Cualidades e Inferioridades Mágicas (tantos puntos como Poder), poderes y toques finales
   (Rasgo Esencial, Confianza, vis, combate). */

const n = v => (isFinite(Number(v)) && v !== '' && v != null ? Number(v) : 0);
const sg = v => (n(v) > 0 ? '+' + n(v) : n(v) < 0 ? '−' + Math.abs(n(v)) : '0');
const cuenta = (l, k) => (l || []).filter(x => x && x.k === k).length;

/* ---------------------------------------------------------------- Concepto */
export const PUNTOS_CAR = 7;
/* coste de una Característica como en la creación detallada: +1 cuesta 1, +2 cuesta 3, +3 cuesta 6; las negativas dan esos puntos */
export const costeCar = v => { const x = Math.trunc(n(v)), a = Math.abs(x); return Math.sign(x) * a * (a + 1) / 2; };
export const puntosCar = car => Object.keys(car || {}).reduce((s, k) => s + costeCar(car[k]), 0);
/* con Característica Notable o Mediocre (adj: { Característica: ±1 }), el coste es el de la puntuación sin ellas, como en la hoja de un personaje */
export const puntosCarFx = (car, adj) => Object.keys(car || {}).reduce((s, k) => s + costeCar(n(car[k]) - ((adj || {})[k] || 0)), 0);
/* las Características que pasan de ±3 sin contar Notable ni Mediocre */
export const fueraDeRango = (car, adj) => Object.keys(car || {}).filter(k => Math.abs(n(car[k]) - ((adj || {})[k] || 0)) > 3);
/* el Tamaño se suma dos veces a la Fuerza y se resta a la Rapidez */
export const carConTamano = (car, tam) => Object.assign({}, car, { Fuerza: n(car.Fuerza) + 2 * n(tam), Rapidez: n(car.Rapidez) - n(tam) });

/* Virtudes y Defectos: valor de cada uno (como en la creación detallada) */
export const VD_TIPOS = [['vm', 'Virtud Menor', 1], ['vM', 'Virtud Mayor', 3], ['dm', 'Defecto Menor', 1], ['dM', 'Defecto Mayor', 3], ['g', 'Gratuita', 0]];
/* las Virtudes y Defectos de Estatus Social: [Virtud (v) o Defecto (d), puntos] */
export const ESTATUS_VALOR = { maestro: ['v', 3], campeon: ['v', 1], habitante: ['v', 0], amigo: ['d', 1], monstruo: ['d', 3] };
/* lo que cada tipo de ser mágico tiene de forma inherente, sin coste ni puntos a cambio */
export const INHERENTES = { animal: [], espiritu: [], humano: ['Apariencia Monstruosa'], inanime: ['Poder Temporal', 'Sin Fatiga'] };
export const INHERENTES_TXT = {
  animal: 'Equivalentes innatos a los Defectos Sin Manos y Mudo. Resta su Tamaño natural a la Puntuación de Poder (no a los puntos de Cualidad).',
  espiritu: 'El Defecto Aire Mágico, como si tuviera El Don (solo lo anula la Cualidad Aire Apacible; con Dotado, Aire Mágico Estridente).',
  humano: 'La Inferioridad Apariencia Monstruosa (−6 a las interacciones sociales con humanos mundanos y animales), sin puntos a cambio.',
  inanime: 'La Inferioridad Poder Temporal y la Cualidad Sin Fatiga, sin coste. Su Poder depende de su Tamaño.'
};
/* Inánime Mágico: Tamaño mínimo para su Poder (0 → −21, +3 por punto hasta 5; después +3 cada 5 de Poder) */
export const tamMinInanime = poder => { const p = Math.max(0, Math.floor(n(poder))); return p < 5 ? -21 + 3 * p : -6 + 3 * Math.floor((p - 5) / 5); };
export const TABLA_INANIME = [[0, -21], [1, -18], [2, -15], [3, -12], [4, -9], [5, -6], [10, -3], [15, 0], ['+5', '+3']];

/* ---------------------------------------------------------------- Estación */
export const ESTACIONES = [['primavera', 'Primavera', 120], ['verano', 'Verano', 360], ['otono', 'Otoño', 720], ['invierno', 'Invierno', 1200]];
export const xpEstacion = e => (ESTACIONES.find(x => x[0] === e) || ESTACIONES[0])[2];
export const costeHab = l => { const x = Math.max(0, Math.trunc(n(l))); return 5 * x * (x + 1) / 2; };
/* una Habilidad de la creación lleva sus puntos de experiencia (px), como en la creación de personajes; las creaciones de antes
   llevaban el nivel (v), que vale lo que cuesta */
export const pxHab = x => (x && x.px != null && x.px !== '' ? Math.max(0, Math.trunc(n(x.px))) : costeHab(x && x.v));
export const nivelHab = px => { let l = 0; while (costeHab(l + 1) <= px) l++; return l; };
/* las Habilidades de una creación por sus px, con la Afinidad (×1,5 los px), Lingüista (×1,25 en los idiomas) y la Maña (+2) de sus Virtudes si se saben (fx: { af(nombre, categoría),
   mana(nombre) }, efectosHab de criaturaelige.js): el nivel de cada fila (nivelDe), los px gastados y las que tienen nivel, como van en la
   ficha. Lo usan los reinos Mágico, Infernal y Divino. */
export function habilidadesPx(hab, fx) {
  const nivelDe = x => { const px = pxHab(x); return nivelHab(fx ? Math.ceil(px * fx.af(x.n, x.cat)) : px) + (fx ? fx.mana(x.n) : 0); };
  const conPx = (hab || []).filter(x => x && String(x.n || '').trim() && pxHab(x) > 0);
  return { nivelDe: nivelDe, xpGasto: conPx.reduce((s, x) => s + pxHab(x), 0),
    habilidades: conPx.map(x => ({ n: String(x.n).trim(), v: nivelDe(x), esp: String(x.esp || '').trim() })).filter(x => x.v > 0) };
}

/* ---------------------------------------------------------------- Poder Mágico */
export const PAPELES = [['grog', 'Grog'], ['companero', 'Compañero'], ['magus', 'Magus']];
export const NIVELES = [['bajo', 'Bajo'], ['medio', 'Medio'], ['alto', 'Alto'], ['legendario', 'Legendario']];
export const PODER_TABLA = { grog: [0, 3, 5, 10], companero: [5, 10, 15, 25], magus: [10, 20, 30, 50] };
export const poderTabla = (papel, nivel) => (PODER_TABLA[papel] || PODER_TABLA.companero)[Math.max(0, NIVELES.findIndex(x => x[0] === nivel))];

/* ---------------------------------------------------------------- Cualidades e Inferioridades Mágicas
   g: CM Cualidad Mayor, Cm Cualidad Menor, IM Inferioridad Mayor, Im Inferioridad Menor; rep: se puede coger más de una vez;
   op: lo que hay que elegir (car: una Característica, forma: una Forma, arma: un arma natural, txt: cuál); pod: el tipo de poder que da */
export const CUAL_M = {
  'Aire Apacible': { g: 'CM' }, 'Apariencia Natural': { g: 'CM' }, '(Característica) Mejorada': { g: 'CM', rep: 1, op: 'car' }, 'Dotado': { g: 'CM' },
  'Gigantesco': { g: 'CM', rep: 1 }, 'Maestría de la Fatiga': { g: 'CM' }, 'Maestría de la Vis': { g: 'CM' }, 'Meditación Mágica': { g: 'CM' },
  'Poder Focalizado': { g: 'CM', rep: 1, pod: 'focalizado' }, 'Poder Mayor': { g: 'CM', rep: 1, pod: 'mayor' }, 'Poder Ritual': { g: 'CM', rep: 1, pod: 'ritual' },
  'Sin Fatiga': { g: 'CM' }, 'Virtud Mayor': { g: 'CM', rep: 1, op: 'txt' },
  'Aguante Mejorado': { g: 'Cm', rep: 1 }, 'Ataque Mejorado': { g: 'Cm', rep: 1, op: 'arma' }, 'Confianza Mejorada': { g: 'Cm', rep: 1 },
  'Daño Mejorado': { g: 'Cm', rep: 1, op: 'arma' }, 'Defensa Mejorada': { g: 'Cm', rep: 1, op: 'arma' }, 'El Don de la Palabra': { g: 'Cm' },
  'Fatiga Mejorada': { g: 'Cm', rep: 1 }, 'Habilidades Mejoradas': { g: 'Cm', rep: 1 }, 'Iniciativa Mejorada': { g: 'Cm', rep: 1, op: 'arma' },
  'Poder Aumentado': { g: 'Cm', rep: 1 }, 'Poder Menor': { g: 'Cm', rep: 1, pod: 'menor' }, 'Poder Personal': { g: 'Cm', rep: 1, pod: 'personal' },
  'Poderes Mejorados': { g: 'Cm', rep: 1 }, 'Recuperación Mejorada': { g: 'Cm', rep: 1 }, 'Resistencia a (Forma)': { g: 'Cm', rep: 1, op: 'forma' },
  'Virtud Menor': { g: 'Cm', rep: 1, op: 'txt' },
  'Apariencia Monstruosa': { g: 'IM' }, '(Característica) Reducida': { g: 'IM', rep: 1, op: 'car' }, 'Defecto Mayor': { g: 'IM', rep: 1, op: 'txt' },
  'Minúsculo': { g: 'IM', rep: 1 }, 'Poder Temporal': { g: 'IM' }, 'Tendencia a la Aclimatación': { g: 'IM' },
  'Aguante Reducido': { g: 'Im', rep: 1 }, 'Ataque Reducido': { g: 'Im', rep: 1, op: 'arma' }, 'Daño Reducido': { g: 'Im', rep: 1, op: 'arma' },
  'Defecto Menor': { g: 'Im', rep: 1, op: 'txt' }, 'Defensa Reducida': { g: 'Im', rep: 1, op: 'arma' }, 'Fatiga Reducida': { g: 'Im', rep: 1 },
  'Gestos Limitados': { g: 'Im' }, 'Habilidades Mermadas': { g: 'Im', rep: 1 }, 'Habla Limitada': { g: 'Im' }, 'Iniciativa Reducida': { g: 'Im', rep: 1, op: 'arma' },
  'Movimiento Reducido': { g: 'Im' }, 'Poder Reducido': { g: 'Im', rep: 1 }, 'Poderes Mermados': { g: 'Im', rep: 1 }, 'Vulnerable a las Carencias': { g: 'Im' }
};
/* lo que vale cada grupo en puntos de Cualidad: las Cualidades gastan, las Inferioridades dan */
export const VALOR_G = { CM: 3, Cm: 1, IM: -3, Im: -1 };
export const GRUPOS_M = [['CM', 'Cualidades Mayores (3 puntos)'], ['Cm', 'Cualidades Menores (1 punto)'], ['IM', 'Inferioridades Mayores (dan 3 puntos)'], ['Im', 'Inferioridades Menores (dan 1 punto)']];
/* cómo se escribe una Cualidad elegida: «Fuerza Mejorada», «Resistencia a Ignem», «Ataque Mejorado (Mordisco)», «Virtud Mayor: Vigoroso» */
export function cualTxt(x) {
  const d = CUAL_M[x.k] || {}, o = String(x.o || '').trim();
  if (!o) return x.k;
  if (d.op === 'car') return x.k.replace('(Característica)', o);
  if (d.op === 'forma') return x.k.replace('(Forma)', o);
  if (d.op === 'txt') return x.k + ': ' + o;
  return x.k + ' (' + o + ')';
}

/* Gigantesco y Minúsculo: cuánto cambia el Tamaño según el que ya tiene (la Fuerza cambia el doble; la Rapidez, al revés) */
export const pasoGigantesco = t => (t <= -11 ? 5 : t <= -6 ? 4 : t <= -2 ? 3 : t <= 1 ? 2 : 1);
export const pasoMinusculo = t => (t <= -10 ? 5 : t <= -5 ? 4 : t <= -1 ? 3 : t <= 2 ? 2 : 1);
export const TABLA_GIGANTESCO = [['−11 o menos', 5], ['−10 a −6', 4], ['−5 a −2', 3], ['−1 a +1', 2], ['+2 o más', 1]];
export const TABLA_MINUSCULO = [['−10 o menos', 5], ['−9 a −5', 4], ['−4 a −1', 3], ['0 a +2', 2], ['+3 o más', 1]];
/* primero las Inferioridades (Minúsculo), después las Cualidades (Gigantesco), una a una */
export function tamanoFinal(tam, minusculo, gigantesco) {
  let t = Math.trunc(n(tam));
  for (let i = 0; i < minusculo; i++) t -= pasoMinusculo(t);
  for (let i = 0; i < gigantesco; i++) t += pasoGigantesco(t);
  return t;
}

/* niveles de Fatiga con k niveles de más (Fatiga Mejorada) o de menos (Fatiga Reducida): se añaden y se quitan en orden
   descendente (0, −1, −3, −5), sin contar Fresco ni Inconsciente */
export function fatigaM(k) {
  const niv = ['0', '−1', '−3', '−5'], rep = [1, 1, 1, 1];
  let x = Math.trunc(n(k));
  for (let i = 0; x > 0; i++, x--) rep[i % 4]++;
  for (let i = 0; x < 0 && i < 4; i++, x++) rep[i] = 0;
  const l = niv.map((v, i) => Array(rep[i]).fill(v).join('/')).filter(Boolean);
  return 'OK, ' + (l.length ? l.join(', ') + ', ' : '') + 'Inconsciente';
}

/* Confianza 1 (3) si es inteligente, no es un grog y no tiene Poca Determinación, o si tiene Ferocidad; Confianza Mejorada: +1 y 2 Puntos más */
export function confianzaM(o) {
  const base = (o.intel && o.papel !== 'grog' && !o.poca) || o.ferocidad ? 1 : 0, mej = Math.max(0, Math.trunc(n(o.mejorada)));
  if (!base && !mej) return '';
  return (base + mej) + ' (' + (3 * base + 2 * mej) + ')';
}
export const visM = poder => Math.ceil(Math.max(0, n(poder)) / 5);

/* recuperar el Poder en un aura Mágica: Total parcial = Aura − Poder / 5; con 0 o menos, un día entero.
   Recuperación Mejorada: la mitad de tiempo cada vez. */
export const TIEMPOS_REC = [1440, 720, 360, 180, 90, 45, 22, 10, 5, 2];
export function recuperacionM(poder, aura, mejorada) {
  const sub = Math.max(0, Math.min(9, Math.floor(n(aura) - n(poder) / 5)));
  const min = TIEMPOS_REC[sub] / Math.pow(2, Math.max(0, Math.trunc(n(mejorada))));
  return { sub: sub, min: min, porPunto: n(poder) > 0 ? min / n(poder) : 0 };
}
export function tiempoTxt(min) {
  const m = n(min);
  if (m >= 60) { const h = Math.floor(m / 60), r = Math.round(m - 60 * h); return h + (h === 1 ? ' hora' : ' horas') + (r ? ' y ' + r + ' min' : ''); }
  if (m >= 1) return Math.round(m) + ' min';
  return Math.max(1, Math.round(m * 60)) + ' s';
}

/* ---------------------------------------------------------------- poderes
   Cada tipo de poder es una Cualidad: niveles que da, tipo de efecto, coste de Poder e Iniciativa según la magnitud del efecto
   (la mitad de la magnitud se redondea hacia abajo, como en los ejemplos del libro); grupo: de dónde salen los niveles y la maestría
   que sobran (los Poderes Mayores y Menores comparten los suyos). */
export const TIPOS_PODER = {
  focalizado: { n: 'Poder Focalizado', niveles: 25, efecto: 'espontáneo', grupo: 'focalizado', coste: m => m, ini: m => -m, iniTxt: 'Rap − magnitud máxima', costeTxt: 'magnitud del efecto' },
  menor: { n: 'Poder Menor', niveles: 25, efecto: 'formulaico', grupo: 'mm', coste: m => m, ini: m => -2 * m, iniTxt: 'Rap − magnitud × 2', costeTxt: 'magnitud' },
  mayor: { n: 'Poder Mayor', niveles: 50, efecto: 'formulaico', grupo: 'mm', coste: m => Math.floor(m / 2), ini: m => -Math.floor(m / 2), iniTxt: 'Rap − magnitud / 2', costeTxt: 'magnitud / 2' },
  ritual: { n: 'Poder Ritual', niveles: 25, efecto: 'ritual', grupo: 'ritual', coste: m => m, ini: m => -2 * m, iniTxt: 'Rap − magnitud × 2', costeTxt: 'magnitud (y resta lo mismo de la Puntuación de Poder o de los Puntos de Confianza)' },
  personal: { n: 'Poder Personal', niveles: 25, efecto: 'limitado (Alcance Personal o constante)', grupo: 'personal', coste: m => Math.floor(m / 2), ini: m => -Math.floor(m / 2), iniTxt: 'Rap − magnitud / 2', costeTxt: 'magnitud / 2' }
};
export const TIPOS_PODER_ORDEN = ['focalizado', 'menor', 'mayor', 'ritual', 'personal'];
export const magnitud = nivel => Math.ceil(Math.max(0, n(nivel)) / 5);
/* un poder: { tipo, nivel, cons (constante: duración Solar y una magnitud más), mIni, mCoste, mFoc (maestría en Iniciativa, en coste y,
   en un Poder Focalizado, +5 al nivel máximo) }. La Penetración es Poder − 5 × coste + Penetración. */
export function poderM(p, poder, rap, penetracion) {
  const tipo = TIPOS_PODER[p.tipo] ? p.tipo : 'menor', t = TIPOS_PODER[tipo];
  const cons = !!p.cons && (tipo === 'menor' || tipo === 'mayor' || tipo === 'personal');
  const niveles = Math.max(0, Math.trunc(n(p.nivel))) + (cons ? 5 : 0), m = magnitud(niveles);
  const base = t.coste(m), minimo = tipo === 'ritual' ? Math.ceil(m / 2) : 0;
  const coste = tipo === 'focalizado' ? base : Math.max(minimo, base - Math.trunc(n(p.mCoste)));
  const maestria = Math.trunc(n(p.mIni)) + (tipo === 'focalizado' ? Math.trunc(n(p.mFoc)) : Math.trunc(n(p.mCoste)));
  return { tipo: tipo, niveles: niveles, mag: m, costeBase: base, coste: coste, minimo: minimo, ini: n(rap) + t.ini(m) + Math.trunc(n(p.mIni)), pen: n(poder) - 5 * coste + n(penetracion),
    maximo: tipo === 'focalizado' ? Math.min(niveles, n(poder) + 5 * Math.trunc(n(p.mFoc))) : null, maestria: maestria, cons: cons };
}
/* un poder habitual del libro (criaturadatos.js) como poder de la creación: tipo, nivel y maestría salen de su diseño Hermético */
export function poderDeLibro(e) {
  const dis = String(e.dis || ''), tm = dis.match(/Poder (Focalizado|Menor|Mayor|Ritual|Personal)/), tipo = tm ? tm[1].toLowerCase() : 'menor';
  const lm = dis.match(/^[A-Za-z()]+(?: o [A-Za-z()]+)? (\d+)/);
  const cons = /constante/.test(dis);
  let nivel = lm ? Number(lm[1]) : tipo === 'ritual' && e.coste ? 5 * e.coste : 25;
  if (cons) nivel -= 5;
  const mc = dis.match(/-(\d+) al coste/), mi = dis.match(/\+(\d+) Iniciativa/);
  return { n: e.n, tipo: tipo, nivel: nivel, cons: cons, mIni: mi ? Number(mi[1]) : 0, mCoste: mc ? Number(mc[1]) : 0, mFoc: 0, forma: '',
    alc: e.a || '', dur: e.d || '', obj: e.o || '', desc: e.t, dis: dis };
}

/* bonificadores de las Cualidades que mejoran o empeoran un arma natural: { arma: { ini, ata, def, dan } } */
export function modsArma(cual) {
  const m = {}, add = (a, k, v) => { if (!a) return; m[a] = m[a] || { ini: 0, ata: 0, def: 0, dan: 0 }; m[a][k] += v; };
  const T = { 'Ataque Mejorado': ['ata', 2], 'Ataque Reducido': ['ata', -2], 'Daño Mejorado': ['dan', 3], 'Daño Reducido': ['dan', -3], 'Defensa Mejorada': ['def', 2],
    'Defensa Reducida': ['def', -2], 'Iniciativa Mejorada': ['ini', 3], 'Iniciativa Reducida': ['ini', -3] };
  (cual || []).forEach(x => { if (T[x.k]) add(x.o, T[x.k][0], T[x.k][1]); });
  return m;
}

/* ---------------------------------------------------------------- la creación entera
   cr: lo que se ha elegido (ver nuevaM); CH: las ocho Características; fx: lo que sus Virtudes hacen a las Habilidades, si se sabe
   ({ af(nombre, categoría) → por cuánto se multiplican sus px (Afinidad ×1,5, Lingüista ×1,25 en los idiomas; 1 si nada), mana(nombre) → lo que suma su Maña }). Devuelve todo lo que sale de ello
   y los avisos de lo que no cuadra. */
export function nuevaM() {
  return { reino: 'magica', v: 1, nombre: '', concepto: '', tipo: 'animal', intel: false, papel: 'companero', nivel: 'medio', estatus: 'habitante', car: {}, extraCar: 0, tam: 0,
    vd: [], estacion: 'primavera', hab: [], forma: 'Animal', cual: [], poderes: [], maeXP: 0, rasgos: [{ n: '', v: 3, es: true }], armas: [], aguanteExtra: 0,
    feroz: '', visDonde: '', apariencia: '' };
}
export function calculaM(cr, CH, fx) {
  const av = [], cual = (cr.cual || []).filter(x => x && CUAL_M[x.k]), c = k => cuenta(cual, k), grog = cr.papel === 'grog', intel = !!cr.intel;
  // las Habilidades: el nivel de cada una, el de sus px (×1,5 con Afinidad) más su Maña
  const H = habilidadesPx(cr.hab, fx), nivelDe = H.nivelDe;
  const vdNom = (cr.vd || []).map(x => String(x.n || '').trim()).filter(Boolean);
  const tiene = re => vdNom.some(v => re.test(v));
  // Características: 7 puntos (más los que den las Virtudes), entre −3 y +3
  const base = {};
  CH.forEach(k => { base[k] = Math.trunc(n((cr.car || {})[k])); });
  const adj = (fx && fx.car) || {}, ptsCar = puntosCarFx(base, adj), presCar = PUNTOS_CAR + Math.trunc(n(cr.extraCar)) + ((fx && fx.carPts) || 0);
  if (ptsCar !== presCar) av.push('Las Características gastan ' + ptsCar + ' puntos y tienen que ser ' + presCar + '.');
  fueraDeRango(base, adj).forEach(k => { av.push(k + ' ' + sg(base[k]) + ': al empezar ninguna Característica pasa de +3 ni baja de −3 (salvo por una Virtud o un Defecto).'); });
  // Virtudes y Defectos, con el Estatus Social
  const est = ESTATUS_VALOR[cr.estatus] || ESTATUS_VALOR.habitante;
  let pv = est[0] === 'v' ? est[1] : 0, pd = est[0] === 'd' ? est[1] : 0, mayores = est[1] === 3;
  (cr.vd || []).filter(x => String(x.n || '').trim()).forEach(x => { const t = VD_TIPOS.find(y => y[0] === x.t) || VD_TIPOS[0]; if (t[0][0] === 'v') pv += t[2]; else if (t[0][0] === 'd') pd += t[2]; if (t[2] === 3) mayores = true; });
  if (pv !== pd) av.push('Las Virtudes valen ' + pv + ' puntos y los Defectos ' + pd + ': tienen que valer lo mismo.');
  if (pd > (grog ? 3 : 10)) av.push('Tiene ' + pd + ' puntos de Defectos: ' + (grog ? 'un grog no pasa de 3.' : 'no se pasa de 10.'));
  if (grog && mayores) av.push('Un grog no puede tener Virtudes ni Defectos Mayores (tampoco Maestro ni Monstruo Mágico).');
  // Poder Mágico y puntos de Cualidad
  const pBase = poderTabla(cr.papel, cr.nivel), tamNat = Math.trunc(n(cr.tam));
  const poder = Math.max(0, pBase - (cr.tipo === 'animal' ? tamNat : 0) + c('Poder Aumentado') - c('Poder Reducido'));
  let puntos = pBase, gasto = 0;
  const inh = INHERENTES[cr.tipo] || [];
  cual.forEach(x => { const v = VALOR_G[CUAL_M[x.k].g]; if (v > 0) gasto += v; else puntos -= v; });
  if (gasto > puntos) av.push('Las Cualidades cuestan ' + gasto + ' puntos y solo tiene ' + puntos + '.');
  if (gasto < puntos) av.push('Le quedan ' + (puntos - gasto) + (puntos - gasto === 1 ? ' punto' : ' puntos') + ' de Cualidad por gastar.');
  if (grog && cual.some(x => CUAL_M[x.k].g === 'CM' || CUAL_M[x.k].g === 'IM')) av.push('Un grog no puede tener Cualidades ni Inferioridades Mayores.');
  Object.keys(CUAL_M).forEach(k => { if (!CUAL_M[k].rep && c(k) > 1) av.push(k + ' no se puede coger más de una vez.'); if (inh.includes(k) && c(k)) av.push(k + ' ya la tiene por ser ' + (cr.tipo === 'humano' ? 'Humano' : 'Inánime') + ' Mágico, sin coste.'); });
  if (c('Dotado') && !intel) av.push('Solo los personajes mágicos inteligentes pueden coger Dotado.');
  if (c('Fatiga Reducida') > 4 + c('Fatiga Mejorada')) av.push('Fatiga Reducida no se puede coger más de cuatro veces (salvo con niveles de Fatiga de más).');
  cual.forEach(x => { const d = CUAL_M[x.k]; if (d.op && !String(x.o || '').trim()) av.push(x.k + ': falta elegir ' + ({ car: 'la Característica', forma: 'la Forma', arma: 'el arma natural', txt: 'cuál' })[d.op] + '.'); });
  // Características con sus Cualidades (antes del Tamaño) y Tamaño final
  const carQ = Object.assign({}, base);
  cual.forEach(x => {
    if (!CH.includes(x.o)) return;
    if (x.k === '(Característica) Mejorada') { if (carQ[x.o] < 5) av.push(x.o + ' Mejorada: solo sube una Característica de +5 o más.'); carQ[x.o]++; }
    if (x.k === '(Característica) Reducida') { if (carQ[x.o] > -5) av.push(x.o + ' Reducida: solo baja una Característica de −5 o menos.'); carQ[x.o]--; }
  });
  const tam = tamanoFinal(tamNat, c('Minúsculo'), c('Gigantesco')), car = carConTamano(carQ, tam);
  if (cr.tipo === 'inanime' && tam < tamMinInanime(poder)) av.push('Un Inánime Mágico con Poder ' + poder + ' necesita Tamaño ' + sg(tamMinInanime(poder)) + ' como poco (tiene ' + sg(tam) + ').');
  // poderes: niveles y maestría
  const nivelesDe = { focalizado: 25 * c('Poder Focalizado'), mayor: 50 * c('Poder Mayor'), menor: 25 * c('Poder Menor'), ritual: 25 * c('Poder Ritual'), personal: 25 * c('Poder Personal') };
  const habPen = (cr.hab || []).find(x => /^penetraci/i.test(String(x.n || '').trim()));
  const penetracion = habPen && pxHab(habPen) > 0 ? nivelDe(habPen) : 0;
  const usados = { focalizado: 0, mayor: 0, menor: 0, ritual: 0, personal: 0 }, gastoMae = { focalizado: 0, mm: 0, ritual: 0, personal: 0 };
  const poderes = (cr.poderes || []).map(p => {
    const r = poderM(p, poder, car.Rapidez, penetracion);
    usados[r.tipo] += r.niveles; gastoMae[TIPOS_PODER[r.tipo].grupo] += r.maestria;
    if (!nivelesDe[r.tipo]) av.push((p.n || 'Un poder') + ': es un ' + TIPOS_PODER[r.tipo].n + ' y no tiene esa Cualidad.');
    if (r.tipo === 'ritual' && r.niveles < 20) av.push((p.n || 'Un poder') + ': los Poderes Rituales son como poco de nivel 20.');
    if (r.tipo !== 'ritual' && r.niveles >= 50) av.push((p.n || 'Un poder') + ': un efecto de nivel 50 o más tiene que ser un Poder Ritual.');
    if (r.tipo === 'focalizado' && r.niveles > poder + 5 * Math.trunc(n(p.mFoc))) av.push((p.n || 'Un poder') + ': el nivel de un Poder Focalizado no pasa de la Puntuación de Poder (' + poder + ') sin puntos de maestría.');
    if (r.coste > poder && poder > 0) av.push((p.n || 'Un poder') + ': el coste (' + r.coste + ') no puede pasar de la Puntuación de Poder.');
    return Object.assign({}, p, r);
  });
  const sobra = { focalizado: nivelesDe.focalizado - usados.focalizado, mm: nivelesDe.mayor + nivelesDe.menor - usados.mayor - usados.menor, ritual: nivelesDe.ritual - usados.ritual, personal: nivelesDe.personal - usados.personal };
  if (nivelesDe.mayor < usados.mayor) av.push('Los Poderes Mayores usan ' + usados.mayor + ' niveles y la Cualidad da ' + nivelesDe.mayor + ' (los niveles de un Poder Menor no sirven para uno Mayor).');
  [['focalizado', 'Focalizados'], ['mm', 'Mayores y Menores'], ['ritual', 'Rituales'], ['personal', 'Personales']].forEach(([g, t]) => { if (sobra[g] < 0) av.push('Los Poderes ' + t + ' usan ' + (-sobra[g]) + ' niveles de más.'); });
  const maeDe = {}; Object.keys(sobra).forEach(g => { maeDe[g] = Math.floor(Math.max(0, sobra[g]) / 5); });
  const general = 5 * (c('Poderes Mejorados') - c('Poderes Mermados')), maeXP = Math.max(0, Math.trunc(n(cr.maeXP)));
  const maeTotal = maeDe.focalizado + maeDe.mm + maeDe.ritual + maeDe.personal + general, maeGasto = gastoMae.focalizado + gastoMae.mm + gastoMae.ritual + gastoMae.personal + maeXP;
  Object.keys(gastoMae).forEach(g => { if (gastoMae[g] > maeDe[g] + Math.max(0, general)) av.push('Los puntos de maestría de los niveles sobrantes solo sirven para poderes del mismo tipo.'); });
  if (maeGasto > maeTotal) av.push('Gasta ' + maeGasto + ' puntos de maestría y tiene ' + maeTotal + '.');
  if (maeXP && maeXP > Math.max(0, general)) av.push('La experiencia en Concentración, Precisión o Penetración sale de los puntos de Poderes Mejorados.');
  // experiencia y Habilidades
  const xp = xpEstacion(cr.estacion) + 50 * (c('Habilidades Mejoradas') - c('Habilidades Mermadas')) + 5 * maeXP;
  const xpGasto = H.xpGasto;
  if (xpGasto > xp) av.push('Las Habilidades cuestan ' + xpGasto + ' puntos de experiencia y tiene ' + xp + '.');
  const habilidades = H.habilidades;
  if (c('Meditación Mágica') && !habilidades.some(x => /^meditaci[oó]n m[aá]gica/i.test(x.n))) habilidades.push({ n: 'Meditación Mágica', v: 1, esp: '' });
  cual.filter(x => x.k === 'Resistencia a (Forma)' && String(x.o || '').trim()).forEach(x => { const nn = 'Resistencia a ' + String(x.o).trim(); if (!habilidades.some(y => y.n === nn)) habilidades.push({ n: nn, v: 1, esp: '' }); });
  // toques finales
  const rasgos = (cr.rasgos || []).filter(x => String(x.n || '').trim());
  if (rasgos.length < 3) av.push('Necesita al menos tres Rasgos de Personalidad.');
  if (!rasgos.some(x => x.es)) av.push('Le falta el Rasgo Esencial (su forma verdadera, normalmente a +3).');
  const ferocidad = tiene(/^ferocidad/i);
  if (ferocidad && intel && !grog && !tiene(/poca determinaci/i)) av.push('Ferocidad solo la pueden coger los grogs, los que no son inteligentes o los que tienen Poca Determinación.');
  if (ferocidad && !String(cr.feroz || '').trim()) av.push('Ferocidad: describe la situación en la que puede usar su Confianza (en Toques finales).');
  const confianza = confianzaM({ intel: intel, papel: cr.papel, poca: tiene(/poca determinaci/i), ferocidad: ferocidad, mejorada: c('Confianza Mejorada') });
  const sinFatiga = c('Sin Fatiga') > 0 || cr.tipo === 'inanime';
  const aguante = n(car.Vitalidad) + 2 * (c('Aguante Mejorado') - c('Aguante Reducido')) + Math.trunc(n(cr.aguanteExtra));
  if (c('Aguante Reducido') && n(car.Vitalidad) + Math.trunc(n(cr.aguanteExtra)) + 2 * c('Aguante Mejorado') <= 0) av.push('Aguante Reducido solo se puede coger si el Aguante es mayor que cero.');
  return { pBase: pBase, poder: poder, puntos: puntos, gasto: gasto, ptsCar: ptsCar, presCar: presCar, pv: pv, pd: pd, base: base, carQ: carQ, car: car, tam: tam,
    nivelesDe: nivelesDe, usados: usados, sobra: sobra, maeDe: maeDe, general: general, maeTotal: maeTotal, maeGasto: maeGasto, poderes: poderes, penetracion: penetracion,
    xp: xp, xpGasto: xpGasto, habilidades: habilidades, rasgos: rasgos, confianza: confianza, ferocidad: ferocidad, fatiga: sinFatiga ? 'n/a' : fatigaM(c('Fatiga Mejorada') - c('Fatiga Reducida')),
    aguante: aguante, vis: visM(poder), recMejorada: c('Recuperación Mejorada'), temporal: cr.tipo === 'inanime' || c('Poder Temporal') > 0, cual: cual, inherentes: inh, avisos: av };
}
