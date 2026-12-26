/* Reglas para crear seres feéricos de «Reinos de Poder: Feérico», cap. III «Personajes feéricos», como funciones puras: Poder Feérico
   (5 y lo que den las Virtudes), forma física, Tamaño de los humanoides, cognición, interacción social, tabúes, Virtudes y Defectos
   (equilibrados según el papel), Simulaciones en lugar de Habilidades, poderes (Focus, Mayor, Menor, Personal y Ritual) con sus
   Puntos Intrincados, y la recuperación del Poder. Los textos del libro están en criaturadatosf.js y la ventana en criaturaasistf.js. */
import { fatigaM, fueraDeRango, habilidadesPx, magnitud, PUNTOS_CAR, puntosCarFx, VD_TIPOS, visM } from './criaturaregla.js';

const n = v => (isFinite(Number(v)) && v !== '' && v != null ? Number(v) : 0);
const sg = v => (n(v) < 0 ? '−' + Math.abs(n(v)) : '+' + n(v));
const limpio = v => String(v == null ? '' : v).trim();

/* ---------------------------------------------------------------- lo que tiene que elegir */
export const PAPELES_F = [['pnj', 'Personaje no jugador'], ['companero', 'Compañero'], ['magus', 'Magus']];
export const CUERPOS_F = [['humanoide', 'Feérico Humanoide'], ['hibrida', 'Forma Híbrida'], ['bestia', 'Bestia Feérica']];
export const COGNICION_F = [['incognoscente', 'Incognoscente', 'D', 1], ['ligera', 'Ligeramente Cognoscente', 'G', 0], ['alta', 'Altamente Cognoscente', 'V', 1]];
/* interacción social: [nombre, V/D/G, valor] (Infiltrador puede ser Menor o Mayor) */
export const SOCIAL_F = [['Pasar por Humano', 'G', 0], ['Cuentos Folclóricos Positivos', 'V', 1], ['Infiltrador', 'V', 1], ['Reacción Negativa', 'D', 1], ['Apariencia Monstruosa', 'D', 3]];
export const TABU_VALOR = { 'Protección Tradicional': 1, 'Protección Suprema': 3 };
/* ritmo al que suben sus Simulaciones: [nombre, V/D/G, valor, multiplicador de los puntos de Simulación] */
export const RITMOS_F = [['Observador', 'G', 0, 15], ['Distante', 'D', 1, 10], ['Pretencioso', 'V', 1, 20], ['Ostentoso', 'V', 3, 25]];
/* las demás Virtudes y Defectos que se eligen de la lista (las que se pueden coger más de una vez y las que piden algo) */
export const REPETIBLES_F = ['Poder Feérico Incrementado', 'Tiempo o Lugar de Poder', 'Poder Restringido', 'Inmune a (fuente de daño)', 'Vulnerable a (sustancia)',
  'Daño Mejorado', 'Iniciativa Mejorada', 'Daño Reducido', 'Iniciativa Reducida', 'Aguante Mejorado', 'Aguante Reducido', 'Maña en Simulación',
  'Focus en Poder', 'Poder Mayor', 'Poder Menor', 'Poder Personal', 'Poder Ritual', 'Poderes Incrementados', 'Poder Reducido', 'Poder Lento', 'Recién Nacido'];
export const OPCION_F = { 'Tiempo o Lugar de Poder': 'cuándo o dónde', 'Poder Restringido': 'en qué condiciones', 'Vis Externa': 'en qué Atrezzo',
  'Inmune a (fuente de daño)': 'a qué', 'Vulnerable a (sustancia)': 'a qué', 'Daño Mejorado': 'arma', 'Iniciativa Mejorada': 'arma', 'Daño Reducido': 'arma',
  'Iniciativa Reducida': 'arma', 'Maña en Simulación': 'qué Simulación', 'Poder Residual': 'qué poder', 'Poder Lento': 'qué poder' };
/* grupos de la lista, con su título */
export const GRUPOS_F = [['poder', 'Virtudes y Defectos del Poder'], ['forma', 'Virtudes y Defectos de la forma física'], ['poderes', 'Virtudes que dan poderes y Defectos que los limitan'],
  ['simulacion', 'Virtudes y Defectos de las Simulaciones'], ['otras', 'Otras (Confianza)']];
/* las del libro básico, con los Defectos de Personalidad aparte (un ser feérico puede tener hasta tres Menores y uno Mayor) */
export const VD_TIPOS_F = VD_TIPOS.filter(t => t[0] !== 'g').concat([['pm', 'Defecto de Personalidad Menor', 1], ['pM', 'Defecto de Personalidad Mayor', 3], ['g', 'Gratuita', 0]]);

/* ---------------------------------------------------------------- Tamaño de un humanoide (o de una forma híbrida)
   +1 Grande, −1 Estructura pequeña (del libro básico); +2 Enorme; +3 o más, Enorme (Tamaño − 1) veces; −2 o −3 Pequeño; −4 o menos,
   Pequeño dos veces. Desde ±2, Fuerza + 2 × Tamaño y Rapidez − Tamaño. */
export function vdTamano(tam) {
  const t = Math.trunc(n(tam));
  if (t >= 2) return [{ n: 'Enorme', d: 'V', v: 3, veces: t >= 3 ? t - 1 : 1 }];
  if (t === 1) return [{ n: 'Grande', d: 'V', v: 1, veces: 1 }];
  if (t === -1) return [{ n: 'Estructura pequeña', d: 'D', v: 1, veces: 1 }];
  if (t <= -2) return [{ n: 'Pequeño', d: 'D', v: 3, veces: t <= -4 ? 2 : 1 }];
  return [];
}
export const carTamanoF = (car, tam) => { const t = Math.trunc(n(tam)); return Math.abs(t) < 2 ? Object.assign({}, car) : Object.assign({}, car, { Fuerza: n(car.Fuerza) + 2 * t, Rapidez: n(car.Rapidez) - t }); };
export const TABLA_TAM_F = [['+3 o más', 'Enorme (Tamaño − 1) veces', '+2 × Tamaño', '− Tamaño'], ['+2', 'Enorme', '+4', '−2'], ['+1', 'Grande', '—', '—'], ['0', '—', '—', '—'],
  ['−1', 'Estructura pequeña', '—', '—'], ['−2 o −3', 'Pequeño', '−2 × |Tamaño|', '+ |Tamaño|'], ['−4 o menos', 'Pequeño dos veces', '−2 × |Tamaño|', '+ |Tamaño|']];

/* ---------------------------------------------------------------- poderes
   Cada Virtud de poder da niveles de hechizo; coste de Poder e Iniciativa según la magnitud del efecto. La mitad de la magnitud se
   redondea hacia arriba (el libro: «si el coste en niveles no es un múltiplo de diez, el coste y la iniciativa del Poder Mayor se
   redondean al alza»). Los niveles que sobran suben otros poderes del mismo tipo o se vuelven Puntos Intrincados (5 niveles = 1). */
const mitad = m => Math.ceil(m / 2);
export const TIPOS_PODER_F = {
  focus: { n: 'Focus en Poder', niveles: 25, valor: 'Mayor', efecto: 'espontáneo', coste: m => m, ini: m => -m, iniTxt: 'Rap − magnitud máxima', costeTxt: 'magnitud del efecto', sobra: 'otros Focus o Puntos Intrincados' },
  mayor: { n: 'Poder Mayor', niveles: 50, valor: 'Mayor', efecto: 'formulaico', coste: mitad, ini: m => -mitad(m), iniTxt: 'Rap − magnitud / 2', costeTxt: 'magnitud / 2', sobra: 'otros Poderes Mayores o Puntos Intrincados' },
  menor: { n: 'Poder Menor', niveles: 25, valor: 'Menor', efecto: 'formulaico', coste: m => m, ini: m => -2 * m, iniTxt: 'Rap − magnitud × 2', costeTxt: 'magnitud', sobra: 'otros Poderes Menores o Puntos Intrincados' },
  personal: { n: 'Poder Personal', niveles: 25, valor: 'Menor', efecto: 'limitado (Alcance Personal)', coste: mitad, ini: m => -mitad(m), iniTxt: 'Rap − magnitud / 2', costeTxt: 'magnitud / 2', sobra: 'otros Poderes Personales o Puntos Intrincados' },
  ritual: { n: 'Poder Ritual', niveles: 25, valor: 'Mayor', efecto: 'ritual', coste: m => m, ini: m => -2 * m, iniTxt: 'Rap − magnitud × 2', costeTxt: 'magnitud (y resta lo mismo de la Puntuación de Poder)', sobra: 'otros Poderes Rituales o Puntos Intrincados (solo para Poderes Rituales)' }
};
export const TIPOS_PODER_F_ORDEN = ['focus', 'mayor', 'menor', 'personal', 'ritual'];
export const PLURAL_F = { focus: 'Focus en Poder', mayor: 'Poderes Mayores', menor: 'Poderes Menores', personal: 'Poderes Personales', ritual: 'Poderes Rituales' };
/* un poder: { tipo, nivel, cons (constante: duración Solar y una magnitud más; Mayor, Menor o Personal), mIni, mCoste, mFoc (Puntos
   Intrincados: +1 Iniciativa, −1 coste o, en un Focus, +5 al nivel máximo; negativos, los que quita Poder Reducido) }.
   Penetración = Poder − 5 × coste + Simulación de Penetración. */
export function poderF(p, poder, rap, penetracion) {
  const tipo = TIPOS_PODER_F[p.tipo] ? p.tipo : 'mayor', t = TIPOS_PODER_F[tipo];
  const cons = !!p.cons && (tipo === 'mayor' || tipo === 'menor' || tipo === 'personal');
  const niveles = Math.max(0, Math.trunc(n(p.nivel))) + (cons ? 5 : 0), m = magnitud(niveles);
  const mIni = Math.trunc(n(p.mIni)), mCoste = tipo === 'focus' ? 0 : Math.trunc(n(p.mCoste)), mFoc = tipo === 'focus' ? Math.trunc(n(p.mFoc)) : 0;
  const base = t.coste(m), coste = Math.max(0, base - mCoste);
  return { tipo: tipo, niveles: niveles, mag: m, costeBase: base, coste: coste, ini: n(rap) + t.ini(m) + mIni, pen: n(poder) - 5 * coste + n(penetracion),
    maximo: tipo === 'focus' ? Math.min(niveles, n(poder) + 5 * mFoc) : null, intrincados: mIni + mCoste + mFoc, cons: cons };
}
/* un poder del catálogo del libro (criaturadatosf.js) como poder de la creación: están diseñados como Poderes Mayores */
export function poderDeCatalogo(e) {
  const tipo = e.sec === 'ritual' ? 'ritual' : e.sec === 'focus' ? 'focus' : e.sec === 'personal' ? 'personal' : 'mayor';
  let nivel = e.niveles != null ? e.niveles : tipo === 'focus' ? 25 : 5 * Math.max(1, n(e.coste)) * (tipo === 'mayor' || tipo === 'personal' ? 2 : 1);
  if (e.cons) nivel -= 5;
  let desc = String(e.t || '');
  if (e.dis) desc = desc.replace(e.dis, '');
  desc = desc.replace(/\s+/g, ' ').replace(/\s+([.,])/g, '$1').trim();
  return { n: e.n, tipo: tipo, nivel: Math.max(0, nivel), cons: !!e.cons, mIni: 0, mCoste: 0, mFoc: 0, forma: '', dis: e.dis || '', desc: desc };
}

/* ---------------------------------------------------------------- Simulaciones
   Puntos de Simulación = multiplicador × (edad media de los magi de la saga − 5) + 120; el multiplicador es 15 (Observador), 10 (Distante),
   20 (Pretencioso) o 25 (Ostentoso). Recién Nacido resta 50 cada vez. Se gastan como la experiencia de las Habilidades. */
export const puntosSimulacion = (mult, edad, recien) => Math.max(0, mult * (Math.trunc(n(edad)) - 5) + 120 - 50 * Math.max(0, Math.trunc(n(recien))));

/* ---------------------------------------------------------------- recuperación del Poder
   Un día para recuperar toda la Reserva; Recuperación Rápida, 6 horas; Recuperación Lenta, un punto al día; La recuperación de Poder
   requiere vitalidad: por cada 8 horas de descanso en una comunidad humana, tantos puntos como el aura (modificada por la Tabla de
   Interacción de Reinos), 1 como poco. Devuelve las horas para recuperarla toda y la explicación. */
export function recuperacionF(vf, poder, auraMod) {
  const tiene = k => (vf || []).some(x => x.k === k), p = Math.max(0, n(poder));
  if (tiene('La recuperación de Poder requiere vitalidad')) {
    const cada = Math.max(1, Math.trunc(n(auraMod)));
    return { horas: p ? 8 * Math.ceil(p / cada) : 0, txt: 'La recuperación de Poder requiere vitalidad: tiene que descansar toda la noche y comer dentro de una comunidad humana (pan con levadura, bebida fermentada, sangre humana, el canto o los gritos de los humanos); por cada 8 horas recupera tantos Puntos de Poder como el aura de ese lugar, modificada por la Tabla de Interacción de Reinos (1 como poco).' };
  }
  if (tiene('Recuperación Lenta de Poder')) return { horas: 24 * p, txt: 'Recuperación Lenta de Poder: recupera un solo Punto de Poder al día.' };
  if (tiene('Recuperación Rápida de Poder')) return { horas: 6, txt: 'Recuperación Rápida de Poder: recupera toda la Reserva en 6 horas.' };
  return { horas: 24, txt: 'Recupera toda la Reserva de Poder en un día.' };
}

/* ---------------------------------------------------------------- la creación entera */
export const LISTAS_F = ['tabues', 'vf', 'vd', 'sim', 'poderes', 'rasgos', 'armas'];
export function nuevaF() {
  return { reino: 'feerica', v: 1, nombre: '', concepto: '', papel: 'companero', cuerpo: 'humanoide', intel: true, cognicion: 'ligera', social: 'Pasar por Humano', socialMayor: false,
    tabues: [{ k: 'Protección Tradicional', tipo: '', o: '' }], car: {}, extraCar: 0, tam: 0, vf: [], vd: [], gratisMagus: '', ritmo: 'Observador', edad: 21, sim: [],
    forma: '', poderes: [], rasgos: [{ n: '', v: 0 }], reputaciones: '', repMax: 0, armas: [], aguanteExtra: 0, visDonde: '', apariencia: '' };
}
const cuenta = (l, k) => l.filter(x => x.k === k).length;
/* valor de una Virtud o Defecto feérico elegido: x = { k, M (si es «Mayor o Menor», true = Mayor), o } */
export const valorVF = (d, x) => (!d ? 0 : d.v === 'G' ? 0 : d.v === 'M' ? 3 : d.v === 'm' ? 1 : x.M ? 3 : 1);

/* cr: lo elegido (ver nuevaF); CH: las ocho Características; VD: la lista del libro (VD_F). Devuelve todo lo que sale de ello y los avisos. */
export function calculaF(cr, CH, VD, fx) {
  const av = [], dic = {};
  (VD || []).forEach(d => { dic[d.n] = d; });
  const vf = (cr.vf || []).filter(x => x && dic[x.k]), c = k => cuenta(vf, k), papel = cr.papel || 'companero', pj = papel !== 'pnj';
  const cuerpo = CUERPOS_F.some(x => x[0] === cr.cuerpo) ? cr.cuerpo : 'humanoide', humano = cuerpo !== 'bestia';
  // Virtudes y Defectos: todos, con lo que valen
  const lista = [];
  const pon = (nombre, d, v, extra) => lista.push(Object.assign({ n: nombre, d: d, v: v }, extra || {}));
  pon((CUERPOS_F.find(x => x[0] === cuerpo) || CUERPOS_F[0])[1], 'V', 1, { req: 'forma' });
  const cog = COGNICION_F.find(x => x[0] === cr.cognicion) || COGNICION_F[1];
  pon(cog[1], cog[2], cog[3], { req: 'cognición' });
  const soc = SOCIAL_F.find(x => x[0] === cr.social) || SOCIAL_F[0];
  pon(soc[0], soc[1], soc[0] === 'Infiltrador' && cr.socialMayor ? 3 : soc[2], { req: 'interacción social' });
  const tabues = (cr.tabues || []).filter(x => x && TABU_VALOR[x.k]);
  tabues.forEach(x => pon(x.k + (limpio(x.tipo) || limpio(x.o) ? ' (' + [limpio(x.tipo), limpio(x.o)].filter(Boolean).join(': ') + ')' : ''), 'D', TABU_VALOR[x.k], { req: 'tabú' }));
  const ritmo = RITMOS_F.find(x => x[0] === cr.ritmo) || RITMOS_F[0];
  pon(ritmo[0], ritmo[1], ritmo[2]);
  const tam = Math.trunc(n(cr.tam));
  if (humano) vdTamano(tam).forEach(x => { for (let i = 0; i < x.veces; i++) pon(x.n, x.d, x.v, { tam: true }); });
  if (cuerpo === 'bestia' && cr.intel) pon('Inteligencia en vez de Astucia', 'G', 0);
  vf.forEach(x => { const d = dic[x.k]; pon(x.k + (limpio(x.o) ? ' (' + limpio(x.o) + ')' : ''), d.d === 'D' ? 'D' : d.v === 'G' ? 'G' : 'V', valorVF(d, x), { k: x.k }); });
  const otras = (cr.vd || []).filter(x => limpio(x.n));
  otras.forEach(x => { const t = VD_TIPOS_F.find(y => y[0] === x.t) || VD_TIPOS_F[0]; pon(limpio(x.n), t[0][0] === 'v' ? 'V' : t[0] === 'g' ? 'G' : 'D', t[2], { pers: t[0][0] === 'p' ? t[2] : 0 }); });
  // el equilibrio, según el papel
  let pv = lista.filter(x => x.d === 'V').reduce((s, x) => s + x.v, 0), pd = lista.filter(x => x.d === 'D').reduce((s, x) => s + x.v, 0);
  const gratis = papel === 'magus' ? lista.find(x => x.d === 'V' && x.n === cr.gratisMagus) : null, libre = gratis ? gratis.v : 0;
  if (papel === 'companero') {
    if (pv !== pd) av.push('Compañero: las Virtudes valen ' + pv + ' puntos y los Defectos ' + pd + '; tienen que valer lo mismo.');
    if (pv > 10) av.push('Compañero: hasta 10 puntos de Virtudes (tiene ' + pv + ').');
  } else if (papel === 'magus') {
    const v = pv - libre;
    if (!gratis) av.push('Magus: elige su Virtud gratuita (en Virtudes y Defectos).');
    if (v !== 2 * pd) av.push('Magus: después de la Virtud gratuita, las Virtudes (' + v + ' puntos) valen el doble que los Defectos (' + pd + ' puntos, que piden ' + 2 * pd + ').');
    if (v > 20) av.push('Magus: hasta 20 puntos de Virtudes además de la gratuita (tiene ' + v + ').');
  }
  if (pj && pd > 10) av.push('Tiene ' + pd + ' puntos de Defectos: no se pasa de 10.');
  const persM = otras.filter(x => x.t === 'pM').length, persm = otras.filter(x => x.t === 'pm').length;
  if (persm > 3 || persM > 1) av.push('Un ser feérico puede tener hasta tres Defectos de Personalidad Menores y uno Mayor.');
  // las del compendio traen su tipo (cat): Hermética, Estatus Social…
  otras.forEach(x => {
    const nom = limpio(x.n);
    if (x.cat === 'Hermética' || /^(el )?don\b|^gift|mag(o|us) herm/i.test(nom)) av.push(nom + ': un ser feérico no puede tener El Don ni Virtudes o Defectos de la magia Hermética.');
    else if (x.cat === 'Estatus Social' && x.clase === 'virtud') av.push(nom + ': un ser feérico no tiene Virtudes de Estatus Social humano (las sustituye su Interacción social; si parece parte de la sociedad humana, Infiltrador).');
  });
  if (!tabues.length) av.push('Le falta un tabú: Protección Tradicional (Defecto Menor) o Protección Suprema (Defecto Mayor).');
  tabues.forEach(x => { if (!limpio(x.tipo) && !limpio(x.o)) av.push(x.k + ': falta decir contra qué protege (hierro, nombres, hierbas…).'); });
  vf.forEach(x => { if (!REPETIBLES_F.includes(x.k) && c(x.k) > 1 && vf.indexOf(x) === vf.findIndex(y => y.k === x.k)) av.push(x.k + ' no se puede coger más de una vez.'); if (OPCION_F[x.k] && !limpio(x.o)) av.push(x.k + ': falta decir ' + OPCION_F[x.k] + '.'); });
  if (c('Recuperación Rápida de Poder') && (c('Recuperación Lenta de Poder') || c('La recuperación de Poder requiere vitalidad'))) av.push('Recuperación Rápida de Poder no va con Recuperación Lenta ni con La recuperación de Poder requiere vitalidad.');
  if (cuerpo === 'bestia' && pj && !cr.intel) av.push('Los seres feéricos sin Inteligencia no sirven como personajes de jugador (una Bestia Feérica puede cambiar su Astucia por Inteligencia, gratis).');
  if (cuerpo !== 'bestia' && pj && !cr.intel) av.push('Los seres feéricos sin verdadera Inteligencia no sirven como personajes de jugador.');
  // Poder Feérico
  let poder = c('Disminución del Poder') ? 1 : 5;
  vf.filter(x => x.k === 'Poder Feérico Incrementado').forEach(x => { poder += x.M ? 15 : 5; });
  const lugar = c('Tiempo o Lugar de Poder') ? poder + 10 * c('Tiempo o Lugar de Poder') : null;
  // Características: 7 puntos los humanoides (y las formas híbridas); las bestias, las del animal
  const base = {};
  CH.forEach(k => { base[k] = Math.trunc(n((cr.car || {})[k])); });
  const adj = (fx && fx.car) || {}, ptsCar = puntosCarFx(base, adj), presCar = PUNTOS_CAR + Math.trunc(n(cr.extraCar)) + ((fx && fx.carPts) || 0);
  if (humano) {
    if (ptsCar !== presCar) av.push('Las Características gastan ' + ptsCar + ' puntos y tienen que ser ' + presCar + '.');
    fueraDeRango(base, adj).forEach(k => { av.push(k + ' ' + sg(base[k]) + ': al empezar ninguna Característica pasa de +3 ni baja de −3 (salvo por una Virtud o un Defecto).'); });
  }
  const car = humano ? carTamanoF(base, tam) : Object.assign({}, base);
  // Simulaciones
  const ptsSim = puntosSimulacion(ritmo[3], cr.edad, c('Recién Nacido'));
  if (c('Recién Nacido') && ritmo[3] * (Math.trunc(n(cr.edad)) - 5) + 120 - 50 * c('Recién Nacido') < 0) av.push('Recién Nacido: no puede quitarle más puntos de Simulación de los que tiene.');
  // las Simulaciones por sus PX, en la misma rejilla que las Habilidades de un personaje (las creaciones de antes, por su nivel)
  const HS = habilidadesPx(cr.sim, fx), habilidades = HS.habilidades, simGasto = HS.xpGasto;
  if (simGasto > ptsSim) av.push('Las Simulaciones cuestan ' + simGasto + ' puntos y tiene ' + ptsSim + '.');
  const pen = habilidades.find(x => /^penetraci/i.test(x.n)), penetracion = pen ? pen.v : 0;
  // poderes: niveles de cada Virtud y Puntos Intrincados
  const nivelesDe = {}, usados = {};
  TIPOS_PODER_F_ORDEN.forEach(t => { nivelesDe[t] = TIPOS_PODER_F[t].niveles * c(TIPOS_PODER_F[t].n); usados[t] = 0; });
  let gastoRit = 0, gasto = 0;
  const poderes = (cr.poderes || []).map(p => {
    const r = poderF(p, poder, car.Rapidez, penetracion), nom = limpio(p.n) || 'Un poder';
    usados[r.tipo] += r.niveles; gasto += r.intrincados; if (r.tipo === 'ritual') gastoRit += r.intrincados;
    if (!nivelesDe[r.tipo]) av.push(nom + ': es un ' + TIPOS_PODER_F[r.tipo].n + ' y no tiene esa Virtud.');
    if (r.tipo === 'ritual' && r.niveles < 20) av.push(nom + ': los Poderes Rituales son como poco de nivel 20.');
    if (r.tipo !== 'ritual' && r.niveles > 50) av.push(nom + ': un efecto de nivel superior a 50 tiene que ser un Poder Ritual.');
    if (r.tipo === 'focus' && r.niveles > poder + 5 * Math.trunc(n(p.mFoc))) av.push(nom + ': los efectos de un Focus no pasan de la Puntuación de Poder (' + poder + ') sin Puntos Intrincados (cada uno sube 5 su nivel máximo).');
    if (r.coste > poder) av.push(nom + ': el coste (' + r.coste + ') no puede pasar de la Puntuación de Poder.');
    if (r.tipo === 'focus' && Math.trunc(n(p.mCoste))) av.push(nom + ': los Puntos Intrincados no cambian el coste de un Focus.');
    return Object.assign({}, p, r);
  });
  const sobra = {}, intDe = {};
  TIPOS_PODER_F_ORDEN.forEach(t => { sobra[t] = nivelesDe[t] - usados[t]; intDe[t] = Math.floor(Math.max(0, sobra[t]) / 5); if (sobra[t] < 0) av.push('Los ' + PLURAL_F[t] + ' usan ' + (-sobra[t]) + ' niveles más de los que dan sus Virtudes.'); });
  const general = 5 * (c('Poderes Incrementados') - c('Poder Reducido'));
  const intTotal = TIPOS_PODER_F_ORDEN.reduce((s, t) => s + intDe[t], 0) + general;
  if (gasto > intTotal) av.push(general < 0 && gasto <= intTotal - general ? 'Poder Reducido quita ' + (-general) + ' Puntos Intrincados: ponlos en negativo en los poderes (cada uno sube 1 el coste o baja 1 la Iniciativa); faltan ' + (gasto - intTotal) + '.' : 'Gasta ' + gasto + ' Puntos Intrincados y tiene ' + intTotal + '.');
  else if (gasto - gastoRit > intTotal - intDe.ritual) av.push('Los Puntos Intrincados de los niveles sobrantes de los Poderes Rituales solo sirven para Poderes Rituales.');
  if (c('Poder Reducido') && !poderes.length) av.push('Poder Reducido: no tiene poderes a los que quitar Puntos Intrincados.');
  // toques finales
  const ag0 = n(car.Vitalidad) + 2 * c('Aguante Mejorado') + Math.trunc(n(cr.aguanteExtra));
  if (c('Aguante Reducido') && ag0 <= 0) av.push('Aguante Reducido solo resta si el Aguante es mayor que cero.');
  const aguante = ag0 > 0 ? ag0 - 2 * c('Aguante Reducido') : ag0;
  const rec = recuperacionF(vf, poder, 0);
  return { poder: poder, lugar: lugar, cuerpo: cuerpo, humano: humano, lista: lista, pv: pv, pd: pd, libre: libre, ptsCar: ptsCar, presCar: presCar, base: base, car: car, tam: tam,
    mult: ritmo[3], ptsSim: ptsSim, simGasto: simGasto, habilidades: habilidades, penetracion: penetracion, nivelesDe: nivelesDe, usados: usados, sobra: sobra, intDe: intDe,
    general: general, intTotal: intTotal, intGasto: gasto, poderes: poderes, aguante: aguante, fatiga: fatigaM(0), vis: visM(poder), rec: rec, vf: vf, avisos: av };
}
