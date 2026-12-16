/* Calculadoras de «Lords of Men» (Señores de Hombres), grupo A (caps. II-IV: política, títulos e interferencia): CALC[id de pestaña] = () => [nodos]
   (con calc() de tradiciones.js). Las fórmulas y las cifras son las del libro (pp. 6-43; entre paréntesis, la página); donde el libro no aclara
   algo (redondeos, qué tiradas son de estrés, cómo se suman los modificadores), se dice en la nota de la calculadora. */
import { h } from '../base.js';
import { calc, dec, linea, sg, tablaDe } from './tradiciones.js';
import { stress } from './aura.js';

const nota = t => h('p', { class: 'fh', text: t });
const d10 = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % 10; };
const simple = () => d10() || 10; /* dado simple: el 0 cuenta como 10 */
const tri = n => (n * (n + 1)) / 2;
const pl = (n, s, p) => n + ' ' + (n === 1 ? s : p);
const lib = n => dec(n) + (n === 1 ? ' libra' : ' libras');
/* puntuación (Habilidad o Vínculo) según la experiencia: 5 × (1 + 2 + 3 …) (tabla de avance, ArM5 p. 31) */
const puntHab = xp => { let n = 0; while (5 * tri(n + 1) <= xp) n++; return n; };
const xpHab = n => 5 * tri(Math.max(0, n));

/* ---------- Gratitud (pp. 7-8) */
const ASC = [['5', 'De siervo a hombre libre'], ['5', 'De guerrero a caballero'], ['5', 'De caballero a bachiller'], ['5', 'De bachiller a «carissimus»'], ['10', 'De bachiller a señor de un feudo (manor)'],
  ['10', 'Cada feudo añadido'], ['10', 'De banneret a barón de un señor menor (más 15 feudos)'], ['20', 'De barón menor a barón del rey'], ['10', 'Nombramiento como barón'], ['10', 'Oficial']];
function gratitud() {
  return [calc('Puntos de Gratitud ganados con historias y requisito de ascenso (pp. 7-8)', [{ k: 'b', l: 'Historias de 1 punto', v: 0, min: 0 }, { k: 'c', l: 'de 2 puntos', v: 0, min: 0 }, { k: 'd', l: 'de 5 puntos', v: 0, min: 0 },
    { k: 'op', l: 'Ascenso', op: ASC.map((x, i) => [i, x[1] + ' (' + x[0] + ')']), v: 0 }], v => {
    const t = v.b + 2 * v.c + 5 * v.d, req = Number(ASC[v.op][0]), falta = Math.max(0, req - t);
    return { base: null, lineas: [linea('Gratitud ganada:', t + ' puntos (' + v.b + ' × 1 + ' + v.c + ' × 2 + ' + v.d + ' × 5)'), linea('Requisito del ascenso:', req + ' puntos'),
      linea('Resultado:', falta ? 'faltan ' + falta + ' puntos' : 'se cumple el requisito (sobran ' + (t - req) + ' puntos)')] };
  }, 'Puntos por historia: p. 7. Requisitos: Tabla de Requisitos de Ascenso, p. 8 (la tabla impresa no deja clara la columna de costes de cada fila; consúltala en el texto de la pestaña). Esta calculadora solo compara puntos: no comprueba tierras, equipo ni oficios.')];
}

/* ---------- séquito (p. 9) */
const SEQ = [[10, 'Señor de un feudo (manor)'], [16, 'Caballero con tierras'], [24, 'Banneret'], [40, 'Barón'], [140, 'Conde (earl)']];
function poder() {
  return [calc('Tamaño medio de un séquito (p. 9)', [{ k: 'r', l: 'Rango', op: SEQ.map((x, i) => [i, x[1] + ' (' + x[0] + ')']), v: 0 }, { k: 'n', l: 'Cuántos señores', v: 1, min: 0 }], v => {
    const m = SEQ[v.r][0];
    return { base: null, lineas: [linea('Séquito medio de uno:', pl(m, 'persona', 'personas')), linea('Total:', v.n + ' × ' + m + ' = ' + pl(v.n * m, 'persona', 'personas'))] };
  }, 'Son los promedios del libro; el séquito real varía con la riqueza del señor.')];
}

/* ---------- generador de familia noble (pp. 9-10) */
const arte = n => { if (n < 0) return -arte(-n); let s = 0; while (tri(s + 1) <= n && s < 3) s++; return s; };
function familia() {
  const sel = (l, o) => { const s = h('select', { 'aria-label': l }, o.map(x => h('option', { value: x[0] }, x[1]))); return { s, el: h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [l, s]) }; };
  const num = (l, v) => { const i = h('input', { type: 'number', value: String(v), style: 'width:5em', 'aria-label': l }); return { i, el: h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [l, i]) }; };
  const rd = sel('Redondeo al dividir por 2', [['abajo', 'hacia abajo'], ['arriba', 'hacia arriba']]);
  const rica = sel('Familia', [['no', 'normal (el apoyo va a los mayores)'], ['si', 'tan rica que mantiene a todos sus hijos']]);
  const mb = num('Rasgos de Personalidad de los padres (+/− para los bastardos)', 0);
  const guerra = sel('Guerra generalizada', [['no', 'no'], ['si', 'sí: la mitad de los varones adultos muere 10 años antes']]);
  const sal = h('div', { 'aria-live': 'polite' });
  const mit = n => (rd.s.value === 'arriba' ? Math.ceil(n / 2) : Math.floor(n / 2));
  const muerte = s => {
    if (Math.random() < 0.25) return 'antes de ser adulto';
    let e = 20; for (let i = 0; i < 6; i++) e += simple();
    if (guerra.s.value === 'si' && s === 'varón' && Math.random() < 0.5) return (e - 10) + ' años (por violencia)';
    return e + ' años';
  };
  const tira = () => {
    const vs = mit(d10()), ms = mit(d10());
    const hijos = [];
    for (let i = 0; i < vs; i++) hijos.push({ s: 'varón', b: false });
    for (let i = 0; i < ms; i++) hijos.push({ s: 'mujer', b: false });
    const nb = Math.max(0, mit(d10()) + (Number(mb.i.value) || 0));
    for (let i = 0; i < nb; i++) hijos.push({ s: d10() % 2 ? 'mujer' : 'varón', b: true });
    for (let i = hijos.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [hijos[i], hijos[j]] = [hijos[j], hijos[i]]; }
    const anios = hijos.map(() => Math.floor(Math.random() * 12)).sort((a, b) => b - a); /* el primero es el mayor; todos dentro de 12 años */
    let mayores = 0;
    const filas = hijos.map((x, i) => {
      let lealtad = '—';
      if (!x.b && x.s === 'varón') {
        const r = stress(0), t = r.v - (rica.s.value === 'si' ? 0 : mayores);
        lealtad = t === 0 ? 'implacablemente desleal' : 'Leal ' + sg(arte(t)) + ' (dado ' + r.v + (rica.s.value === 'si' ? '' : ' − ' + mayores + ' = ' + t) + ')';
        mayores++;
      }
      return [String(i + 1), x.s + (x.b ? ' (bastardo)' : ''), anios[i] ? anios[i] + ' años mayor que el menor' : 'el menor', lealtad, muerte(x.s)];
    });
    sal.replaceChildren(linea('Hermanos legítimos:', pl(vs, 'varón', 'varones') + ' y ' + pl(ms, 'mujer', 'mujeres') + '; bastardos: ' + nb),
      hijos.length ? tablaDe('Familia generada (por orden de nacimiento)', ['Nº', 'Sexo', 'Nacimiento', 'Lealtad al cabeza de familia', 'Muere a los'], filas) : nota('No hay hermanos vivos.'),
      nota('Los varones de más de 21 años y las mujeres de más de 18 están casi seguro casados o en la vida religiosa.'));
  };
  const out = h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: 'Generador de familia noble (pp. 9-10)' }),
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, [rd.el, rica.el, mb.el, guerra.el]), sal,
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: tira }, 'Generar / volver a tirar')),
    nota('Reglas del libro: dos dados de colores distintos, cada uno dividido por 2 (el 0 es ningún hijo), uno para los varones y otro para las mujeres (p. 9); bastardos: un dado dividido por 2 más o menos los rasgos de Personalidad de los padres, sexo por par o impar; el orden de nacimiento es al azar y todos nacen dentro de 12 años; Lealtad = dado de estrés menos los hermanos mayores de inclinación militar, pasada a puntuación con la tabla de Artes (ArM5 p. 31), máximo 3 y con negativos permitidos; un 0 es deslealtad implacable (p. 10). Edad de la muerte (recuadro, p. 10): 25 % antes de ser adulto; si no, 6 dados simples + 20 años. El libro no dice cómo redondear la mitad (se elige arriba), qué sexo es par e impar (aquí impar = mujer), cómo pasar un resultado negativo a puntuación (aquí, el negativo de la puntuación del valor absoluto) ni cuántos hijos son «de inclinación militar» (aquí, todos los varones legítimos anteriores). Es una ayuda: decide el máster.')]);
  tira();
  return out;
}

/* ---------- mesnie (p. 12) */
function militar() {
  return [calc('Recordar o descubrir a un señor y su mesnie (p. 12)', [{ k: 'i', l: 'Inteligencia', v: 0 }, { k: 'g', l: 'Intriga', v: 0, min: 0 }, { k: 'o', l: 'Qué busca', op: [[6, 'Rasgo común de la mesnie de un señor (dificultad 6)'], [12, 'Nombre de un señor que favorece una habilidad (dificultad 12)']], v: 6 }], v => {
    const b = v.i + v.g, fd = Number(v.o);
    return { base: b, pifia: 0, lineas: [linea('Base:', 'Inteligencia ' + sg(v.i) + ' + Intriga ' + v.g + ' = ' + b), linea('Dificultad:', String(fd)), linea('Hace falta en el dado:', Math.max(0, fd - b) + ' o más')], res: t => (t >= fd ? 'Lo recuerda o lo descubre.' : 'No lo consigue.') };
  }, 'Tirada de Inteligencia + Intriga contra la dificultad (p. 12). El libro no dice que sea de estrés; se usa el dado de estrés sin dados de pifia.')];
}

/* ---------- criminales e intriga indirecta (pp. 13-14) */
const TIPOS_SAB = [[0, 'Pintada (defacement), +0'], [3, 'Cita (rendezvous), +3'], [6, 'Incendio (arson), +6'], [9, 'Robo (burglary), +9']];
const EF_INT = [[3, 'Dificultad 3'], [6, 'Dificultad 6'], [9, 'Dificultad 9'], [12, 'Dificultad 12'], [15, 'Dificultad 15'], [18, 'Dificultad 18']];
function criminales() {
  return [
    calc('Precio de un crimen contratado (p. 13)', [{ k: 't', l: 'Servicio', op: [['a', 'Asesinato de un plebeyo (2 libras)'], ['v', 'Asesinato con veneno en una ciudad (5 libras, por adelantado)'], ['p', 'Paliza a una víctima rica (la mitad del asesinato)'], ['s', 'Secuestro (el doble del asesinato)'], ['x', 'Sabotaje (1 libra por intento, por adelantado)']], v: 'a' }, { k: 'n', l: 'Cuántos intentos o víctimas', v: 1, min: 0 }], v => {
      const u = { a: 2, v: 5, p: 1, s: 4, x: 1 }[v.t];
      return { base: null, lineas: [linea('Precio unitario:', lib(u)), linea('Total:', lib(u * v.n))] };
    }, 'Cifras de la p. 13: asesinato, 2 libras a un plebeyo; veneno, 5 libras por intento; sabotaje, 1 libra por intento, haya éxito o no. La paliza (mitad) y el secuestro (doble) se calculan sobre el asesinato de 2 libras. Los nobles pueden mandar matar a pobres gratis, a costa de una Reputación de crueldad.'),
    calc('Sabotaje contra un centinela (p. 13)', [{ k: 'd', l: 'Destreza', v: 0 }, { k: 's', l: 'Sigilo', v: 0, min: 0 }, { k: 'p', l: 'Percepción del mejor centinela', v: 0 }, { k: 'a', l: 'su Alerta', v: 0, min: 0 }, { k: 'c', l: 'Centinelas en total', v: 1, min: 1 }, { k: 'ty', l: 'Tipo de sabotaje', op: TIPOS_SAB, v: 0 }], v => {
      const atac = v.d + v.s, def = v.p + v.a + (v.c - 1) + Number(v.ty);
      return { base: atac, pifia: 0, lineas: [linea('Saboteador:', 'Destreza ' + sg(v.d) + ' + Sigilo ' + v.s + ' = ' + atac + ' + dado de estrés'),
        linea('Defensor (sin su dado de estrés):', 'Percepción ' + sg(v.p) + ' + Alerta ' + v.a + ' + ' + (v.c - 1) + ' por los centinelas añadidos + ' + Number(v.ty) + ' por el tipo = ' + def)], res: t => 'Total del saboteador: ' + t + '. Tiene éxito si supera el total del defensor (' + def + ' + su dado de estrés).' };
    }, 'p. 13: Destreza + Sigilo + estrés debe superar Percepción + Alerta + estrés del centinela más hábil; cada centinela añadido suma 1 al defensor y el tipo de sabotaje suma 0, 3, 6 o 9. Un saboteador descubierto huye con las reglas de combate.'),
    calc('Contratar a un profesional sin jugar la escena (p. 13)', [{ k: 'c', l: 'Comunicación', v: 0 }, { k: 'i', l: 'Intriga', v: 0, min: 0 }], v => ({ base: v.c + v.i, pifia: 0, lineas: [linea('Base:', 'Comunicación ' + sg(v.c) + ' + Intriga ' + v.i + ' = ' + (v.c + v.i))], res: t => 'Resultado ' + t + ': sustituye a la tirada del criminal para ver el grado de éxito.' }),
      'Si el crimen no se juega, quien contrata tira Comunicación + Intriga y usa el resultado en lugar de la tirada del criminal (p. 13). El libro no dice que sea de estrés; se usa el dado de estrés sin dados de pifia.'),
    calc('Intriga indirecta: tiempo y coste (p. 14)', [{ k: 'ef', l: 'Dificultad', op: EF_INT, v: 6 }, { k: 'i', l: 'Inteligencia', v: 0 }, { k: 'g', l: 'Intriga', v: 0, min: 0 }], v => {
      const ef = Number(v.ef), b = v.i + v.g, L = [linea('Base:', 'Inteligencia ' + sg(v.i) + ' + Intriga ' + v.g + ' = ' + b)];
      L.push(ef > 6 ? linea('Tiempo y coste:', (3 * ef) + ' días (3 × ' + ef + ') y al menos ' + lib(Math.round(ef / 3 * 100) / 100) + ' (' + ef + ' / 3)') : linea('Tiempo y coste:', 'con dificultad 6 o menos el libro no fija tiempo ni coste.'));
      return { base: b, pifia: 0, lineas: L, res: t => (t >= ef ? 'Consigue lo que da esa dificultad (listas de la p. 14).' : 'No lo consigue.') };
    }, 'Con dificultad mayor que 6 hay que entretener cotillas, pagar espías y sobornar sirvientes: 3 × dificultad días y al menos dificultad / 3 libras; los planes elaborados cuestan más, a criterio de la troupe (p. 14). Las listas de lo que se averigua con cada dificultad están en el texto de la pestaña.')];
}

/* ---------- vasallos (pp. 18-19) */
function vasallos() {
  return [calc('Obligaciones de un vasallo (pp. 18-19)', [{ k: 'm', l: 'Feudos (manors) de la concesión original', v: 5, min: 0 }, { k: 'r', l: 'Ingresos de un año del vasallo (libras)', v: 0, min: 0 }, { k: 'g', l: 'Gran barón (tope del relevo: 100 libras)', chk: true }, { k: 'p', l: 'Caballeros que lleva a la guerra', v: 0, min: 0 }, { k: 'c', l: 'Escutage por caballero (libras)', v: 2, min: 0 }], v => {
    const tope = v.g ? 100 : 5 * v.m, relevo = Math.min(v.r, tope), falta = Math.max(0, v.m - v.p);
    return { base: null, lineas: [linea('Relevo (relief) al heredar:', lib(relevo) + ' (ingresos de un año ' + dec(v.r) + ', con tope de ' + lib(tope) + ': ' + (v.g ? 'gran barón' : '5 libras × ' + v.m + ' feudos') + '); cinco años para pagarlo'),
      linea('Ayuda (aid):', 'unas ' + lib(v.m) + ' (1 libra por feudo; puede ser más) al armar caballero al hijo mayor, casar a la hija mayor o pagar el rescate del señor'),
      linea('Caballeros debidos:', pl(v.m, 'caballero', 'caballeros') + ' (uno por feudo de la concesión original); un gran terrateniente, al menos 20'),
      linea('Caballeros que faltan:', falta ? falta + ' → escutage de ' + lib(falta * v.c) + ' (' + falta + ' × ' + dec(v.c) + ')' : 'ninguno'), nota('Servicio de 40 días al año en Inglaterra (60 en Sicilia).')] };
  }, 'pp. 18-19: el relevo en Inglaterra es aproximadamente un año de ingresos, con tope de 5 libras por feudo o 100 libras para los grandes barones; ayuda de 1 libra por feudo; un caballero por feudo de la concesión original; escutage de 2 libras por caballero en Inglaterra en 1220 (menos si la fuerza es pequeña). No hay relevo si el señor ha criado al heredero. El libro no dice que se pague el menor de los dos importes; es la lectura natural del tope.')];
}

/* ---------- afinidad (pp. 21-22) */
const AFI = [[1, 'Banneret'], [2, 'Oficial o barón de un señor menor'], [3, 'Oficial o barón menor del rey'], [4, 'Gran barón'], [5, 'Noble de alto rango bajo el rey']];
function afinidad() {
  return [calc('Bono de Afinidad (p. 21)', [{ k: 'r', l: 'Posición', op: AFI.map(x => [x[0], x[1] + ' (+' + x[0] + ')']), v: 1 }, { k: 'd', l: 'La zona está dividida entre dos afinidades en guerra', chk: true }, { k: 'a', l: 'Reducción por descuidar a su afinidad', v: 0, min: 0 }], v => {
    let b = Number(v.r); if (v.d) b = Math.floor(b / 2);
    b = Math.max(0, b - v.a);
    return { base: null, lineas: [linea('Bono a las tiradas sociales de su región:', sg(b)), nota('Solo cuenta en Habilidades sociales ligadas a su papel de persona poderosa de la región y solo sobre nobles, eclesiásticos con tierras y consejeros de ciudades sin carta real.')] };
  }, 'Lista de bonos y mitad (redondeada hacia abajo) si hay dos afinidades en guerra: p. 21. El libro no da cifra para la reducción por descuidar a la afinidad: la pones tú.'),
  calc('Pulso político de una clase (recuadro de la p. 22)', [{ k: 'i', l: 'Inteligencia', v: 0 }, { k: 'g', l: 'Intriga', v: 0, min: 0 }], v => ({ base: v.i + v.g, pifia: 0, lineas: [linea('Base:', 'Inteligencia ' + sg(v.i) + ' + Intriga ' + v.g + ' = ' + (v.i + v.g))], res: t => 'Resultado ' + t + ': lo que se sabe del humor de la clase depende de la dificultad que fije el máster.' }), 'Dado de estrés + Inteligencia + Intriga, solo en un lugar donde el personaje conozca a la clase dirigente. El libro no da dificultad.')];
}

/* ---------- agentes (p. 22) */
function agentes() {
  return [calc('Cuántos agentes se pueden controlar (p. 22)', [{ k: 'p', l: 'Presencia', v: 0 }, { k: 'h', l: 'Intriga o Liderazgo (el que valga)', v: 0, min: 0 }, { k: 'g', l: 'Penalización social del Don', v: 0, min: 0 }], v => {
    const f = 2 * (v.p + v.h - v.g);
    return { base: null, lineas: [linea('Fórmula:', '2 × (Presencia ' + sg(v.p) + ' + ' + v.h + ' − ' + v.g + ') = ' + f), linea('Máximo de agentes:', String(Math.max(f, 1)) + ' (o 1, si es mayor)')] };
  }, 'Fórmula del libro (p. 22). Quien intenta controlar más agentes se va quedando sin control de su red.')];
}

/* ---------- reclutar agentes (pp. 23-25) */
const STAT = [[3, 'Virtud social Mayor (3)'], [1, 'Virtud social Menor (1)'], [0, 'Virtud social gratuita, salvo Mago Hermético (0)'], [-1, 'Defecto social Menor (−1)'], [-3, 'Defecto social Mayor (−3)']];
function reclutar() {
  return [
    calc('Resistencia inicial de un agente y coste de ganarlo (p. 24)', [{ k: 's', l: 'Posición social del posible agente', op: STAT, v: 1 }, { k: 'f', l: 'Modificadores por Defectos (−3, −1 o −6 sumados)', v: 0 }, { k: 'r', l: 'Recursos que aporta (suma de bonos)', v: 0 }], v => {
      const r = Math.max(1, Number(v.s) + v.f + v.r), xp = tri(r);
      return { base: null, lineas: [linea('Resistencia:', 'máx(1, ' + Number(v.s) + ' ' + (v.f < 0 ? '−' : '+') + ' ' + Math.abs(v.f) + ' + ' + v.r + ') = ' + r), linea('Experiencia de agencia para llevarla a 0:', xp + (xp === 1 ? ' punto' : ' puntos') + ' (suma de 1 a ' + r + ')'), nota('Entra al servicio cuando su resistencia llega a 0; empieza con Vínculo 0.')] };
    }, 'Tablas de la p. 24. La resistencia nunca baja de 1. Bajarla en 1 cuesta tantos puntos de experiencia de agencia como la resistencia actual, así que el total es la suma 1 + 2 + … + R. Modificadores: Defectos Mayores −3, Menores −1, uno usado para dominar al agente −6; recursos: Habilidad principal 6+ +1, 8+ +3, Virtud Menor +1, Mayor +3, sirve a un rival +9, subordinados +1 (media docena) o +3 (dos docenas), Defecto útil +1, más de tres selecciones +6, más de seis +9.'),
    calc('Impresionar a un posible agente (p. 24)', [{ k: 'p', l: 'Presencia', v: 0 }, { k: 'l', l: 'Liderazgo', v: 0, min: 0 }, { k: 'g', l: 'Penalización social del Don', v: 0, min: 0 }], v => {
      const b = v.p + v.l - v.g;
      return { base: b, pifia: 0, lineas: [linea('Base:', 'Presencia ' + sg(v.p) + ' + Liderazgo ' + v.l + ' − ' + v.g + ' = ' + b), linea('Dificultad:', '6')], res: t => (t >= 6 ? 'Lo impresiona.' : 'Fracasa: no se le puede impresionar hasta otra historia.') };
    }, 'Dado de estrés + Presencia + Liderazgo − penalización del Don contra 6 (p. 24). Un reclutador puede hacerlo con sus propias puntuaciones.'),
    calc('Encargar una tarea a un agente (pp. 24-25)', [{ k: 'c', l: 'Comunicación', v: 0 }, { k: 'a', l: 'Encanto, Intriga o Liderazgo (el que valga)', v: 0, min: 0 }, { k: 'b', l: 'Fuerza del Vínculo', v: 1, min: 0 }, { k: 'g', l: 'Penalización social del Don', v: 0, min: 0 },
      { k: 'ta', l: 'Tarea', op: [['i3', 'Información común y fácil de conseguir (3)'], ['i6', 'Información sensible y difícil (6)'], ['i9', 'Información secreta de unos pocos (9)'], ['t3', 'Tarea fácil, dificultad 6 o menos (3)'], ['t6', 'Tarea difícil, dificultad 12 o menos (6)'], ['t9', 'Tarea impresionante, dificultad 18 o menos (9)']], v: 'i3' },
      { k: 'ti', l: 'Plazo', op: [[0, 'Unas semanas (+0)'], [1, 'Unos días (+1)'], [3, 'Un día (+3)']], v: 0 }, { k: 'ri', l: 'Riesgo personal', op: [[0, 'Ninguno (+0; dado simple)'], [1, 'Vergüenza o reputación (+1; 1 dado de pifia)'], [3, 'Heridas o cárcel (+3; 3 dados de pifia)'], [6, 'Muerte (+6; 5 dados de pifia)']], v: 0 }], v => {
      const ef0 = Number(String(v.ta).slice(1)), ef = ef0 + Number(v.ti) + Number(v.ri), b = v.c + v.a + v.b - v.g, pif = { 0: 0, 1: 1, 3: 3, 6: 5 }[Number(v.ri)];
      const L = [linea('Base:', 'Comunicación ' + sg(v.c) + ' + ' + v.a + ' + Vínculo ' + v.b + ' − ' + v.g + ' = ' + b), linea('Dificultad:', ef0 + ' (tabla de Tareas) + ' + v.ti + ' (plazo) + ' + v.ri + ' (riesgo) = ' + ef)];
      if (v.b < 1) L.push(nota('Con Vínculo 0 el agente no puede hacer tareas: hace falta al menos +1.'));
      return { base: b, pifia: pif, lineas: L, res: t => (t >= ef ? 'El agente intenta la tarea.' : 'El agente no la intenta.') };
    }, 'Fórmula del libro (p. 24): dado de estrés + Comunicación + (Encanto, Intriga o Liderazgo) + Vínculo − Don, contra la dificultad de la tabla de Tareas (p. 25). El libro da los modificadores de plazo y de riesgo en las tablas «Persuasion Roll Modifiers» sin decir si se suman a la dificultad o a la tirada; aquí se suman a la dificultad (interpretación: confírmala con la troupe). El riesgo fija además los dados de pifia (0, 1, 3 o 5). Si el agente intenta la tarea, tira él con sus propias Características y Habilidades.'),
    calc('Reforzar el Vínculo de un agente (p. 25)', [{ k: 'v', l: 'Vínculo actual', v: 0, min: 0 }, { k: 'x', l: 'Puntos de experiencia de agencia gastados', v: 0, min: 0 }, { k: 'l', l: 'Libras gastadas en apoyarlo', v: 0, min: 0 }], v => {
      const xp = xpHab(v.v) + v.x + 5 * v.l, n = puntHab(xp);
      return { base: null, lineas: [linea('Experiencia total:', xpHab(v.v) + ' + ' + v.x + ' + 5 × ' + v.l + ' = ' + xp), linea('Vínculo resultante:', String(n)), linea('Para el siguiente nivel:', (xpHab(n + 1) - xp) + ' puntos más')] };
    }, 'El Vínculo avanza como una Habilidad (tabla de avance de ArM5 p. 31: 5, 15, 30, 50…). Se ganan puntos de agencia al mismo ritmo que la experiencia de aventura; el dinero da 5 puntos por libra, solo con agentes que no son ya prósperos (p. 25).')];
}

/* ---------- reputación noble (pp. 25-27) */
function reputacion() {
  return [
    calc('Tirada de Reputación noble (p. 26)', [{ k: 'r', l: 'Reputación noble del otro', v: 1, min: 0 }, { k: 'd', l: 'Distancia', op: [[3, 'Misma comarca (3)'], [6, 'Condados vecinos (6)'], [9, 'Mismo reino (9)'], [12, 'Reino rival (12)']], v: 3 },
      { k: 'e', l: 'Condición (solo una)', op: [[6, 'Plebeyo al servicio de un noble (+6)'], [3, 'Señor de rango inferior al que tira (+3)'], [0, 'Señor de rango equivalente (0)'], [-3, 'Señor de rango superior (−3)'], [-6, 'Vasallo del que tira (−6)']], v: 0 },
      { k: 'v', l: 'Viuda sin tierras propias o heredero (+3)', chk: true }, { k: 'a', l: 'Amante reconocido o bastardo (+6)', chk: true }], v => {
      const ef = Number(v.d) + Number(v.e) + (v.v ? 3 : 0) + (v.a ? 6 : 0);
      return { base: v.r, pifia: 0, lineas: [linea('Dificultad:', Number(v.d) + ' ' + (Number(v.e) < 0 ? '−' : '+') + ' ' + Math.abs(Number(v.e)) + (v.v ? ' + 3' : '') + (v.a ? ' + 6' : '') + ' = ' + ef), linea('Base:', 'Reputación ' + v.r)], res: t => (t >= ef ? 'Sabe lo que se dice de él.' : 'No sabe nada o casi nada.') };
    }, 'Las tres tablas son las de la p. 26. El libro no dice si los modificadores se suman a la dificultad ni cómo es la tirada: aquí la dificultad es la de distancia más los modificadores y se tira dado de estrés + Reputación del otro, como la Reputación de ArM5 (p. 19). Es una interpretación: confírmala con la troupe.'),
    calc('Experiencia de Reputación noble (p. 26)', [{ k: 's', l: 'Estaciones de grandes hechos', v: 0, min: 0 }, { k: 'g', l: 'Estaciones en guerra', v: 0, min: 0 }, { k: 'c', l: 'Estaciones de cruzada (lejos)', v: 0, min: 0 }, { k: 'e', l: 'Escuderos armados caballero', v: 0, min: 0 }, { k: 'n', l: 'Señores nobles ganados', v: 0, min: 0 }, { k: 'rr', l: 'Señores reales ganados', v: 0, min: 0 }, { k: 'm', l: 'Might de la criatura con la que estudia (0 si ninguna)', v: 0, min: 0 }, { k: 'x0', l: 'Experiencia previa', v: 0, min: 0 }], v => {
      const m = Math.floor(v.m / 5), gan = v.s + v.g + v.c + v.e + 3 * v.n + 6 * v.rr + m, xp = v.x0 + gan;
      return { base: null, lineas: [linea('Experiencia ganada:', gan + ' (1 por estación de hechos o de guerra, 1 más por estación de cruzada, 1 por escudero, 3 por señor noble, 6 por señor real, Might / 5)'), linea('Experiencia total:', String(xp)), linea('Reputación noble:', String(Math.max(1, puntHab(xp))) + ' (mínimo 1 al entrar en la vida feudal)')] };
    }, 'Puntos de la p. 26: se nace a la vida feudal con Reputación 1 y los hechos notables dan experiencia; la puntuación sale de la tabla de avance (ArM5 p. 31). Se toma 1 punto por estación de hechos notables, como en la guerra (el libro no da la cifra exacta para todos ellos).')];
}

/* ---------- mujeres (p. 28) */
function mujeres() {
  return [calc('Parte de la viuda (p. 28)', [{ k: 'b', l: 'Beneficio anual de las tierras del marido (libras)', v: 0, min: 0 }, { k: 'p', l: 'Ya tenía tierras al casarse y no tiene hijos adultos', chk: true }], v => (v.p ? { base: null, lineas: [linea('Resultado:', 'es probable que recupere la plena propiedad de sus propias tierras.')] } : { base: null, lineas: [linea('Beneficio que conserva:', lib(Math.round(v.b / 3 * 100) / 100) + ' al año (un tercio de ' + dec(v.b) + ')'), nota('Lo pierde, con toda probabilidad, si vuelve a casarse.')] }),
    'Regla práctica del libro (p. 28): una viuda se queda con el beneficio —no los ingresos— de un tercio de las tierras del marido hasta que se case de nuevo.')];
}

/* ---------- títulos (pp. 30-33) */
const TIT = {
  normal: ['Señor de un feudo sin Virtud ni Defecto', ['2 estaciones libres al año y 10 libras para largesse, guerra u otros gastos.', 'Un segundo feudo con servicio de un caballero (lo cumple un mercenario o se paga escutage), hasta 10 villanos para pelear (el doble si la guerra es defensiva) y un escudero-sargento por caballero.'], 'p. 31.'],
  pobre: ['Noble con tierras pobre', ['Normalmente sin ingresos sobrantes; solo 1 estación libre al año.'], 'p. 31.'],
  rico: ['Noble con tierras rico', ['5 feudos de media; el servicio de 4 caballeros (aparte de él), 5 sargentos y 50 villanos (el doble de villanos si pelea en el mismo condado).', '3 estaciones libres al año y 20 libras al año a su gusto.'], 'p. 31.'],
  banneret: ['Banneret', ['Se reclama con 10 caballeros con su librea; para crearlo hacen falta 5 feudos o más (o derechos de valor equivalente).', 'Económicamente casi igual a un noble rico, pero con otro estatus.'], 'p. 30.'],
  gran: ['Gran barón', ['Ingresos y gastos de al menos 400 libras al año (unos 20 feudos).', 'Mínimo: 20 caballeros, 20 sargentos y 200 infantes.', 'Sobrante: barón pobre 0, medio 40, rico 100 libras al año.'], 'p. 32.'],
  conde: ['Conde (earl)', ['Gasta al menos 1.000 libras al año; en media, 50 caballeros con sus sargentos y 500 infantes.', 'Libras para menudencias: 100 el medio, 250 el rico.'], 'p. 32.'],
  duque: ['Duque', ['Como mínimo, 75 caballeros con sus sargentos y 750 infantes, además de sus vasallos.', 'El conde inglés más poderoso gasta 6.000 libras al año.'], 'p. 33.'],
  rey: ['Rey de Inglaterra', ['Ingresos medios de 60.000 libras al año (los últimos cinco).', 'Más de 60 caballeros en su casa y unos 60 más en sentido legal; 45 grandes barones, cada uno con al menos 20 caballeros debidos.'], 'recuadros de las pp. 32-33.']
};
function titulos() {
  return [calc('Qué sostiene un título (pp. 30-33)', [{ k: 't', l: 'Título', op: Object.keys(TIT).map(k => [k, TIT[k][0]]), v: 'normal' }], v => {
    const t = TIT[v.t];
    return { base: null, lineas: t[1].map(x => h('p', { text: x })).concat([nota('Fuente: ' + t[2])]) };
  }, 'Son las cifras medias del libro, sin añadir nada. El orden de los títulos, las equivalencias entre países y la tabla comparativa están en el texto de las pestañas.')];
}

/* ---------- resistencia mágica de autoridades (p. 41) */
const AUT = [[25, 'Papa'], [20, 'Cardenal'], [10, 'Arzobispo'], [10, 'Rey ya coronado']];
function nobles() {
  return [calc('Resistencia Mágica de una autoridad (p. 41)', [{ k: 'a', l: 'Autoridad (o su marido)', op: AUT.map((x, i) => [i, x[1] + ' (' + x[0] + ')']), v: 0 }, { k: 'e', l: 'Es su esposa (iguala a su marido)', chk: true }, { k: 'r', l: 'Resistencia de una reliquia que lleva', v: 0, min: 0 }, { k: 'x', l: 'Excomulgado (anula la resistencia)', chk: true }], v => {
    const base = v.x ? 0 : AUT[v.a][0], tot = base + v.r;
    return { base: null, lineas: [linea('Resistencia Mágica:', v.x ? 'anulada por la excomunión' : base + (v.e ? ' (igual a la de su marido)' : '') + (v.r ? ' + ' + v.r + ' de la reliquia = ' + tot : '')), linea('Bono a la absorción (Soak):', '+' + Math.floor(base / 5) + ' (resistencia de la autoridad / 5; la reliquia no cuenta)')] };
  }, 'Resistencia: papa 25, cardenal 20, arzobispo 10, rey coronado 10; la esposa tiene la de su marido; la excomunión la anula; el bono a la absorción es la resistencia / 5 y no cuenta la de las reliquias (p. 41). Redondeo del bono hacia abajo (el libro no lo dice).')];
}

export const CALC = {
  'a-gratitud': gratitud, 'a-poder': poder, 'a-familia': () => [familia()], 'a-militar': militar, 'a-criminales': criminales, 'a-vasallos': vasallos, 'a-afinidad': afinidad,
  'a-agentes': agentes, 'a-reclutar': reclutar, 'a-reputacion': reputacion, 'a-mujeres': mujeres, 'a-fr-bajos': titulos, 'a-fr-altos': titulos, 'a-nobles': nobles
};
