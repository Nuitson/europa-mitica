/* Calculadoras de «Art & Academe» (Arte y Academia), grupo E (cap. VII «Universities», pp. 90-113): CALC[id de pestaña] = () => [nodos]. Las fórmulas y las
   cifras son las del libro (entre paréntesis, la página impresa); donde el libro no aclara algo (redondeos, cuántos niveles se pierden en un ataque de
   disputatio, qué tiradas llevan pifia…), se dice en la nota de la calculadora, como «lectura». Es una ayuda: decide el máster. */
import { h } from '../base.js';
import { calc, dec, linea, tablaDe } from './tradiciones.js';
import { stress } from './aura.js';
import { anotaTirada } from './registrotiradas.js';

const nota = t => h('p', { class: 'fh', text: t });
const lineaOk = (t, ok) => h('p', { class: ok ? 'note' : 'warn', text: t });
const ent = n => Math.floor(Number(n) || 0);
const tri = n => (n * (n + 1)) / 2;
const pl = (n, s, p) => n + ' ' + (n === 1 ? s : p);
const lib = n => dec(n) + (n === 1 ? ' libra mítica' : ' libras míticas');
/* puntuación de una Habilidad (y de una Reputación) según la experiencia: 5 × (1 + 2 + 3 …) (tabla de avance de Ars Magica) */
const xpHab = n => 5 * tri(Math.max(0, n));
const puntHab = xp => { let n = 0; while (5 * tri(n + 1) <= xp) n++; return n; };

/* ------------------------------------------------------------------ controles sueltos para las tarjetas hechas a mano */
const lab = (t, el) => h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [t, el]);
const fila = els => h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, els);
function num(l, v, min) {
  const el = h('input', { type: 'number', inputmode: 'numeric', value: String(v), min: min != null ? String(min) : null, style: 'width:5em', 'aria-label': l });
  return { el, lab: lab(l, el), get: () => Number(el.value) || 0 };
}
function chk(l, v) {
  const el = h('input', { type: 'checkbox', 'aria-label': l });
  el.checked = !!v;
  return { el, lab: lab(l, el), get: () => el.checked };
}
function sel(l, ops, v) {
  const el = h('select', { 'aria-label': l }, ops.map(o => h('option', { value: String(o[0]) }, o[1])));
  el.value = String(v != null ? v : ops[0][0]);
  return { el, lab: lab(l, el), get: () => el.value };
}
const tarjeta = (titulo, hijos) => h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: titulo }), ...hijos]);
/* las calculadoras de calc() que no tiran dados: sin el botón del dado de estrés */
const sinDado = s => { const a = s.querySelector('.actions'); if (a) a.style.display = 'none'; return s; };
const btn = (t, f) => h('button', { type: 'button', class: 'btn ghost', onclick: f }, t);

/* ------------------------------------------------------------------ pestaña «Virtudes y Defectos nuevos» (pp. 90-92) */
/* nombre, edad mínima (30 − Int…), Habilidades mínimas, años en la universidad, px extra, Reputación académica, página */
const VIRT = [
  ['Baccalaureus (Virtud menor)', { edad: '16 a 19 años (lo normal, no es un mínimo)', pxPorAnio: 30, anios: 3, habs: 'Latín y Artes Liberales (los px se gastan en ellas)', rep: '1', pag: '90' }],
  ['Simple Student (Virtud menor)', { edad: '14 a 16 años (lo normal)', pxPorAnio: 30, anios: null, habs: 'Latín o Artes Liberales (los px se gastan en ellas)', rep: null, pag: '92', nota: 'Con dos cursos terminados ya puede buscar trabajo o seguir estudiando.' }],
  ['Cathedral School Master (Virtud mayor)', { edadBase: 30, px: 240, habs: 'Latín 5, Artes Liberales 5 y Enseñar 3 como mínimo', rep: '2', pag: '91', nota: 'Puede aprender y enseñar cualquier Habilidad académica; los px, en Habilidades académicas y Enseñar.' }],
  ['Doctor in (Faculty) (Virtud mayor)', { edadBase: 27, px: 300, anios: 10, habs: 'Latín 5, Artes Liberales 5 y la Habilidad de su facultad 5 como mínimo', rep: '3', pag: '91', nota: 'Dos estaciones al año de enseñanza o de trabajo en un tribunal; los px, en Latín y Habilidades académicas. Si es Pobre, recibe una Mala Reputación de nivel 2.' }],
  ['Magister in Artibus (Virtud mayor, existente)', { habs: 'lo de ArM5, p. 45', rep: '2', pag: '91', anios: 8, nota: 'Este libro solo añade la Reputación académica 2; el resto es la Virtud del libro básico (ArM5, p. 45). Los 8 años son los 3 de bachiller más los 5 de maestro-estudiante (p. 90).' }],
  ['University Dean (Defecto de historia mayor)', { edadBase: 40, fijo: true, habs: 'debe tener la Virtud Doctor in (Faculty); sin el Defecto Pobre ni otro que dé Mala Reputación', pag: '92' }],
];

function virtudes() {
  return [sinDado(calc('Requisitos de las Virtudes universitarias (pp. 90-92)', [{ k: 'i', l: 'Inteligencia', v: 0 }, { k: 'v', l: 'Virtud o Defecto', op: VIRT.map((x, i) => [i, x[0]]), v: 0 },
    { k: 'c', l: 'Cursos terminados (Baccalaureus: 3; Estudiante Simple: los que lleve)', v: 2, min: 0 }], v => {
    const [nombre, d] = VIRT[v.v], L = [];
    if (d.edadBase != null) {
      const e = Math.max(0, d.edadBase - v.i);
      L.push(linea('Edad mínima:', d.fijo ? 'al menos ' + d.edadBase + ' años.' : 'al menos (' + d.edadBase + ' − Inteligencia) = ' + e + ' años.'));
    } else if (d.edad) L.push(linea('Edad:', d.edad + '.'));
    if (d.px != null) L.push(linea('Experiencia extra:', d.px + ' px.'));
    if (d.pxPorAnio) {
      const cursos = d.anios != null ? d.anios : v.c;
      L.push(linea('Experiencia extra:', d.pxPorAnio + ' px por curso terminado × ' + cursos + ' = ' + d.pxPorAnio * cursos + ' px' + (d.anios != null ? ' (los tres años del programa)' : '') + '.'));
      if (d.anios == null && v.c >= 3) L.push(lineaOk('Con tres cursos terminados y el examen de bachiller aprobado ya es Baccalaureus (90 px).', false));
    }
    if (d.anios != null && !d.pxPorAnio) L.push(linea('Años en la universidad:', d.anios + (d.anios === 10 ? ' (diez en total)' : ' (en total)') + '.'));
    if (d.habs) L.push(linea('Habilidades:', d.habs + '.'));
    if (d.rep != null) L.push(linea('Reputación académica buena inicial:', d.rep + '.'));
    if (d.nota) L.push(nota(d.nota));
    return { base: null, lineas: [...L, nota(nombre + ': p. ' + d.pag + '.')] };
  }, 'Cifras de las entradas de las Virtudes y Defectos nuevos (pp. 90-92). La edad mínima de los dos maestros usa la Inteligencia del personaje, como dice el libro.'))];
}

/* ------------------------------------------------------------------ pestaña «Vida estudiantil» (pp. 96-97) */
const COSTE_ANUAL = 4, COSTE_PUBLICO = { b: 1, m: 3, d: 5 };
function estudiante() {
  const v = [];
  v.push(sinDado(calc('Coste de estudiar y vivir (p. 97)', [{ k: 'a', l: 'Años de estudio (incluidos los repetidos)', v: 3, min: 0 }, { k: 'p', l: 'Gastos extra (libras míticas)', v: 0, min: 0 }], x => {
    const man = 2 * x.a, lib2 = 2 * x.a, tot = man + lib2 + x.p;
    return { base: null, lineas: [linea('Matrícula, comida y alquiler:', '2 libras al año × ' + x.a + ' = ' + lib(man)), linea('Libros, pergamino y material de escribir:', '2 libras al año × ' + x.a + ' = ' + lib(lib2)),
      linea('Total:', lib(tot) + ' (' + dec(tot / Math.max(1, x.a)) + ' al año, ' + COSTE_ANUAL + ' si no hay extras).'), linea('Estaciones de estudio:', pl(2 * x.a, 'estación', 'estaciones') + ' (dos al año; las otras dos son libres).')] };
  }, 'Cifras de la p. 97: matrícula, comida y alquiler cuestan dos libras míticas al año y los libros, el pergamino y el material de escribir otras dos; el libro dice que los precios son algo más altos en Bolonia y París y más bajos en Salerno y Arezzo, sin dar cifras (usa «Gastos extra» para ajustarlos). Un curso repetido por suspender cuesta lo mismo (p. 98).')));
  v.push(sinDado(calc('Copiar textos mientras se estudia (p. 97)', [{ k: 'e', l: 'Profesión: Escriba', v: 0, min: 0 }, { k: 'r', l: 'Copia deprisa', chk: true, v: false }], x => {
    const L = x.r
      ? [linea('En una estación:', 'una tractatus y media, o ' + dec(9 + 1.5 * x.e) + ' puntos (9 + 1,5 × ' + x.e + ') hacia el nivel de una summa.'), linea('Calidad:', 'la copia deprisa reduce en 1 la Calidad del texto de origen.')]
      : [linea('En una estación:', 'media tractatus con cuidado, o ' + dec(3 + x.e / 2) + ' puntos (3 + ' + x.e + '/2) hacia el nivel de una summa.')];
    return { base: null, lineas: L };
  }, 'El estudiante tarda el doble que con las reglas normales de copia (ArM5, p. 166) porque a la vez asiste a clase (p. 97). El libro no dice cómo redondear Escriba/2 (aquí se muestra con decimales).')));
  v.push(calc('Falso escolar: hacerse pasar por estudiante (recuadro «False Scholars», p. 96)', [{ k: 'c', l: 'Comunicación', v: 0 }, { k: 'g', l: 'Astucia (Guile)', v: 0, min: 0 }, { k: 'd', l: 'Penalización del Don (0 si no lo tiene)', v: 0, min: 0 }], x => {
    const b = x.c + x.g - x.d;
    return { base: b, pifia: 1, lineas: [linea('Total antes del dado:', 'Comunicación ' + x.c + ' + Guile ' + x.g + (x.d ? ' − Don ' + x.d : '') + ' = ' + b + '. Dificultad 9: hace falta un dado de ' + Math.max(0, 9 - b) + ' o más.')],
      res: t => (t >= 9 ? 'Pasa por estudiante normal: gana la misma experiencia que uno de verdad.' : 'Falla: no asiste a las disputationes por miedo a que lo descubran y gana solo la mitad de la experiencia.') + ' (Una pifia: lo descubren y lo llevan ante los tribunales de la ciudad.)' };
  }, 'Cada estación, Comunicación + Guile + dado de estrés contra 9 (p. 96); las penalizaciones del Don se aplican a la tirada; el libro no da su valor para esta tirada (en las disputationes, p. 104, sugiere −3 si hay público).'));
  v.push(sinDado(calc('Reparto de la experiencia académica (recuadro, p. 96)', [{ k: 'x', l: 'Px ganados al ser enseñado', v: 0, min: 0 }, { k: 'h', l: 'Habilidad enseñada', op: [['o', 'Una Habilidad académica (no Latín)'], ['l', 'Latín']], v: 'o' },
    { k: 'a', l: 'Px que pasa de Latín a Artes Liberales', v: 0, min: 0 }], x => {
    const mit = Math.ceil(x.x / 2), L = [];
    if (x.h === 'o') {
      L.push(linea('En la Habilidad enseñada:', 'al menos ' + mit + ' px (la mitad, hacia arriba).'), linea('El resto (' + (x.x - mit) + ' px como mucho):', 'a la Habilidad enseñada, a Latín o a Enseñar, como quiera el jugador.'));
    } else {
      const max = Math.max(0, x.x - mit);
      L.push(linea('A Artes Liberales:', 'como mucho ' + max + ' px (al menos la mitad de los px de Latín, ' + mit + ', se quedan en Latín).'),
        x.a > max ? lineaOk('Con ' + x.a + ' px a Artes Liberales no llega a la mitad en Latín (' + (x.x - x.a) + ' de ' + x.x + ').', false) : lineaOk('Reparto válido: ' + (x.x - x.a) + ' en Latín y ' + x.a + ' en Artes Liberales.', true));
    }
    return { base: null, lineas: L };
  }, 'Regla de la p. 96: al menos la mitad en la Habilidad enseñada y el resto «como quiera»; si se enseña Latín, parte puede ir a Artes Liberales con al menos la mitad en Latín. El libro no dice cómo redondear la mitad (aquí, hacia arriba).')));
  return v;
}

/* ------------------------------------------------------------------ pestaña «Exámenes» (pp. 98-100) */
/* licencia: años totales, Reputación buena mínima, Factor de Dificultad, examen público */
const LICENCIAS = { b: ['Baccalaureus', 3, 1, 6, 1, 'Artes Liberales'], m: ['Magister in Artibus', 8, 2, 12, 3, 'Artes Liberales'], d: ['Doctor in (Faculty)', 10, 3, 12, 5, 'la de la facultad (Teología, Medicina o Derecho civil y canónico)'] };
function examenes() {
  return [calc('Examen privado de licencia (p. 100)', [{ k: 'l', l: 'Licencia', op: [['b', 'Baccalaureus (dificultad 6)'], ['m', 'Magister in Artibus (dificultad 12)'], ['d', 'Doctor in (Faculty) (dificultad 12)']], v: 'b' },
    { k: 'a', l: 'Años en la universidad', v: 3, min: 0 }, { k: 'c', l: 'Comunicación', v: 0 }, { k: 'h', l: 'Habilidad académica de la licencia', v: 0, min: 0 },
    { k: 'g', l: 'Reputación académica buena', v: 1, min: 0 }, { k: 'm', l: 'Reputación mala (académica)', v: 0, min: 0 }], x => {
    const [nom, anios, repMin, fd, pub] = LICENCIAS[x.l], base = x.c + x.h + x.g - x.m, netaRep = x.g - x.m;
    const okA = x.a >= anios, okR = netaRep >= repMin, L = [linea('Licencia:', nom + ' (Habilidad: ' + LICENCIAS[x.l][5] + ').'),
      lineaOk('Tiempo de estudio: ' + x.a + ' de ' + anios + ' años' + (x.l === 'm' ? ' (tres de bachiller y cinco más)' : x.l === 'd' ? ' (diez en total)' : '') + (okA ? ': cumple.' : ': le faltan ' + (anios - x.a) + ' años.'), okA),
      lineaOk('Reputación académica buena menos la mala: ' + netaRep + ' (mínimo ' + repMin + ')' + (okR ? ': cumple.' : ': no llega.'), okR),
      linea('Total de examen sin el dado:', 'Comunicación ' + x.c + ' + Habilidad ' + x.h + ' + Reputación buena ' + x.g + ' − Reputación mala ' + x.m + ' = ' + base + '. Contra ' + fd + ': hace falta un dado de ' + Math.max(0, fd - base) + ' o más.'),
      linea('Si aprueba:', 'el examen público (sin tirada) cuesta ' + lib(pub) + ' y es lo que le da el documento de la licencia.')];
    if (!okA || !okR) L.push(lineaOk('Los maestros no le dejarán presentarse al examen privado todavía.', false));
    return { base: okA && okR ? base : null, pifia: 0, lineas: L, res: t => (t >= fd ? 'Aprueba el examen privado.' : 'Suspende: tiene que estudiar otro año (otras 4 libras de matrícula y gastos, p. 98) antes de volver a intentarlo.') };
  }, 'Fórmulas de la p. 100: Comunicación + Habilidad académica + Reputación buena − Reputación mala + dado de estrés contra 6, 12 o 12. El libro dice además que la Reputación mala académica se resta de la buena para ver si llega al mínimo. No dice qué pasa con una pifia (aquí el 0 cuenta como 10). Si prefieres jugarlo entero, usa la disputatio avanzada (examen privado contra un tribunal).'),
  tablaDe('Requisitos de cada licencia (pp. 90 y 100)', ['Licencia', 'Años en la universidad', 'Reputación buena mínima', 'Dificultad del examen privado', 'Habilidad del examen', 'Examen público'],
    Object.values(LICENCIAS).map(l => [l[0], l[1] === 3 ? '3' : l[1] === 8 ? '3 + 5 = 8' : '10 en total', String(l[2]), String(l[3]), l[5], lib(l[4])]),
    'Años: bachiller, tres; Magister in Artibus, cinco más; doctor, diez en total (p. 100). Reputación: p. 100.')];
}

/* ------------------------------------------------------------------ pestaña «Carreras» (pp. 90, 98, 100) */
function carreras() {
  return [sinDado(calc('Años y coste hasta un título (pp. 90, 97, 98 y 100)', [{ k: 't', l: 'Título que busca', op: [['b', 'Baccalaureus'], ['m', 'Magister in Artibus'], ['d', 'Doctor in (Faculty)']], v: 'm' },
    { k: 's', l: 'Exámenes privados suspendidos hasta ahora', v: 0, min: 0 }, { k: 'p', l: 'Paga el examen público de cada título que saca', chk: true, v: true }, { k: 'f', l: 'Años cumplidos', v: 0, min: 0 }], x => {
    const anios = LICENCIAS[x.t][1], total = anios + x.s, pub = x.p ? (x.t === 'b' ? 1 : x.t === 'm' ? 1 + 3 : 1 + 3 + 5) : 0, gasto = COSTE_ANUAL * total + pub;
    const etapa = x.f < 3 ? 'Estudiante Simple (Simple Student)' : x.f < 8 ? 'Baccalaureus, ya estudiante de maestro (master-student)' : x.f < 10 ? 'Magister in Artibus, ya estudiante de especialidad (specialist student)' : 'puede examinarse de doctor (diez años)';
    return { base: null, lineas: [linea('Años de estudio:', anios + ' del programa' + (x.s ? ' + ' + x.s + ' repetidos' : '') + ' = ' + total + '.'),
      linea('Matrícula, comida, alquiler y libros:', COSTE_ANUAL + ' libras al año × ' + total + ' = ' + lib(COSTE_ANUAL * total) + '.'),
      linea('Exámenes públicos:', x.p ? lib(pub) + (x.t === 'b' ? ' (bachiller: 1)' : x.t === 'm' ? ' (1 + 3)' : ' (1 + 3 + 5)') + '.' : 'sin pagar: no recibe el documento de la licencia (p. 100).'),
      linea('Total:', lib(gasto) + '.'), linea('Con ' + x.f + ' años cumplidos está como:', etapa + '.'),
      nota('Estaciones de estudio: ' + 2 * total + ' (dos al año).')] };
  }, 'Etapas (p. 90): bachiller, tres años; maestro-estudiante, cinco años más hasta el título de Magister in Artibus; dos años más como estudiante de especialidad hasta doctor (diez en total, p. 100). Cada año repetido por suspender suma otro curso de gastos (p. 98). Los exámenes públicos cuestan 1, 3 y 5 libras (p. 100); aquí se suman los de los títulos que hay que sacar por el camino. El libro dice que solo termina una minoría de los que empiezan.'))];
}

/* ------------------------------------------------------------------ pestaña «La vida de un maestro» (p. 101) */
function maestro() {
  return [sinDado(calc('Maestros de una universidad (p. 101)', [{ k: 'f', l: 'Facultades', op: [[1, '1'], [2, '2'], [3, '3'], [4, '4']], v: 4 }, { k: 'c', l: 'Cátedras (resident masters) por facultad', v: 8, min: 6 }, { k: 'e', l: 'Estudiantes jurados a cada maestro (20 a 30)', v: 25, min: 0 }], x => {
    const res = x.f * x.c, vis = Math.ceil(res / 2);
    return { base: null, lineas: [linea('Maestros residentes:', pl(x.f, 'facultad', 'facultades') + ' × ' + x.c + ' cátedras = ' + res + '.'), linea('Maestros visitantes (la mitad otra vez):', vis + '.'),
      linea('Total de maestros:', (res + vis) + '.'), linea('Estudiantes que tendrán maestro (solo los residentes llevan registro):', res + ' × ' + x.e + ' = ' + res * x.e + '.'),
      nota('Un personaje maestro enseña dos estaciones al año y tiene otras dos libres; esas estaciones le dan puntos de exposición (p. 101).')] };
  }, 'Cátedras por facultad: de seis a una docena, y «half again as many» maestros visitantes (aquí la mitad de los residentes, hacia arriba) (p. 101). Incoherencia del libro: dice que una universidad grande con cuatro facultades podría tener hasta 30 residentes y otros tantos visitantes, y seis a doce por facultad dan de 24 a 48. Un maestro suele tener de veinte a treinta estudiantes jurados (p. 96); los maestros visitantes no los registran.'))];
}

/* ------------------------------------------------------------------ pestaña «Comentarios de lecciones» (p. 102) */
function comentarios() {
  return [sinDado(calc('Calidad de un comentario de lección (p. 102)', [{ k: 'c', l: 'Comunicación del maestro', v: 0 }, { k: 's', l: 'Profesión: Escriba del escriba', v: 0, min: 0 }, { k: 'b', l: 'Bonificación de Virtudes de escritura (al editar)', v: 0 },
    { k: 'a', l: 'Puntuación de la Habilidad académica enseñada', v: 4, min: 0 }], x => {
    const q = x.c + x.s / 2, qe = q + 1 + x.b;
    return { base: null, lineas: [linea('Calidad del comentario:', 'Comunicación ' + x.c + ' + Escriba ' + x.s + '/2 = ' + dec(q) + '.'), linea('Editado (otra estación, como glosar):', dec(q) + ' + 1 + ' + x.b + ' = ' + dec(qe) + '.'),
      linea('Comentarios que puede producir:', x.a + ' (tantos como su Habilidad académica), sin gastar sus tractatus normales.'), linea('Ejemplo del libro (Artes Liberales 4):', '2 tractatus y 4 comentarios; con ' + x.a + ': ' + Math.floor(x.a / 2) + ' tractatus (la mitad de la Habilidad, como en el ejemplo) y ' + x.a + ' comentarios.')] };
  }, 'Fórmulas de la p. 102: Calidad = Comunicación del maestro + Escriba/2; editado = Calidad + 1 + bonificaciones de Virtudes. El libro no dice cómo redondear Escriba/2 (aquí con decimales). Maestro y escriba cuentan como trabajando en la estación de la enseñanza y ganan exposición (ArM5, p. 165). Las Artes Herméticas no se pueden comentar así.'))];
}

/* ------------------------------------------------------------------ pestaña «Reputaciones académicas» (p. 103) */
const BUENAS = [['g1', 'Escribe una summa de nivel igual a la mitad de la Habilidad'], ['g2', 'Escribe un tractatus'], ['g3', 'Comentarios de lección escritos (dos dan 1 px)'], ['g4', 'Traduce un texto académico al latín'],
  ['g5', 'Sube su puntuación en Artes Liberales, Philosophiae, Theology o Civil and Canon Law'], ['g6', 'Glosa un texto del plan de estudios de una escuela'], ['g7', 'Una escuela o un maestro lo acepta como estudiante'],
  ['g8', 'Consigue un puesto de maestro'], ['g9', 'Consigue un cargo eclesiástico'], ['g10', 'Algo académico notable en una aventura (lo decide el grupo)']];
const MALAS = [['m1', 'Lo obligan a dejar un puesto académico', 5], ['m2', 'Períodos de cinco años sin escribir una summa', 5], ['m3', 'Períodos de dos años sin escribir un tractatus ni un comentario', 1], ['m4', 'Pierde un beneficio o prebenda', 5],
  ['m5', 'Pierde un puesto clerical', 10], ['m6', 'Lo pillan en actividades inmorales (mínimo)', 5], ['m7', 'Años estancado (un año sin px de Reputación buena)', 1]];
function reputaciones() {
  return [sinDado(calc('Reputación académica: experiencia y nivel (p. 103)', [{ k: 'g0', l: 'Reputación buena de partida (nivel)', v: 0, min: 0 }, ...BUENAS.map(b => ({ k: b[0], l: b[1], v: 0, min: 0 })), { k: 'b0', l: 'Reputación mala de partida (nivel)', v: 0, min: 0 },
    ...MALAS.map(b => ({ k: b[0], l: b[1] + ' (' + b[2] + ' px cada vez)', v: 0, min: 0 }))], x => {
    const gan = BUENAS.reduce((s, b) => s + (b[0] === 'g3' ? Math.floor(x[b[0]] / 2) : x[b[0]]), 0), per = MALAS.reduce((s, b) => s + x[b[0]] * b[2], 0);
    const xpG = xpHab(x.g0) + gan, xpM = xpHab(x.b0) + per, nG = puntHab(xpG), nM = puntHab(xpM), neta = nG - nM;
    const sigue = (xp, n) => xpHab(n + 1) - xp;
    const L = [linea('Reputación buena:', 'nivel ' + x.g0 + ' (' + xpHab(x.g0) + ' px) + ' + gan + ' px = ' + xpG + ' px → nivel ' + nG + ' (el siguiente, a ' + sigue(xpG, nG) + ' px).'),
      linea('Reputación mala:', 'nivel ' + x.b0 + ' (' + xpHab(x.b0) + ' px) + ' + per + ' px = ' + xpM + ' px → nivel ' + nM + (nM || xpM ? ' (el siguiente, a ' + sigue(xpM, nM) + ' px).' : '.')),
      linea('Reputación buena menos mala (lo que cuenta para exámenes y puestos):', String(neta) + '.'),
      lineaOk('Mínimo para el examen privado: bachiller 1, Magister in Artibus 2, doctor 3: ' + (neta >= 3 ? 'llega a los tres.' : neta >= 2 ? 'llega a bachiller y Magister.' : neta >= 1 ? 'llega a bachiller.' : 'no llega a ninguno.'), neta >= 1)];
    return { base: null, lineas: L };
  }, 'Una Reputación académica sube «como una Habilidad» (p. 103): la tabla de avance 5 × (1 + 2 + 3 …), con la experiencia que dan solo los hechos académicos. Cada hecho de la lista buena da 1 px; los de la lista mala, los px indicados. Una Reputación académica con Famous puede empezar en 4. Estudiar o escribir sobre las Artes Herméticas no da px, y la de un mago no cuenta en la Orden. Los comentarios de lección: dos dan 1 px.'))];
}

/* ------------------------------------------------------------------ el motor de la disputatio (pp. 103-105) */
const dado = () => stress(0).v;   /* dado de estrés sin pifia: el 0 cuenta como 10 (lectura) */
const PEN = [0, 0, -1, -3, -5];   /* Fatigue Levels: OK, 0, –1, –3, –5, Unconscious: los niveles perdidos dan 0, 0, −1, −3, −5 */
const TIPOS = [['d', 'Deliberativa (deliberative)'], ['e', 'Epidíctica (epideictic)'], ['f', 'Forense (forensic)']];
/* virtudes y defectos de la p. 104 (y los dos de la p. 92 y el Don de la p. 104): clave, texto */
const VIRTS = [['afl', 'Afflicted Tongue (−2 al Ataque)'], ['clear', 'Clear Thinker (−1 a las penalizaciones por niveles perdidos)'], ['enf', 'Enfeebled (−1 acumulativo desde la 2ª ronda)'], ['goodt', 'Good Teacher (+3 al Ataque si es deliberativa)'],
  ['incomp', 'Incomprehensible (−6 al Ataque)'], ['insp', 'Inspirational (+3 al Ataque si es epidíctica)'], ['pierc', 'Piercing Gaze (+3 al Debilitamiento)'], ['puiss', 'Puissant Ability en esa Habilidad (+2 a la tirada)'],
  ['short', 'Short Attention Span (−3 a la Defensa)'], ['strong', 'Strong-Willed (+3 a la Resistencia)'], ['poor', 'Poor Disputer (−3 a las tiradas)'], ['don', 'El Don en público (−3, a criterio del máster)']];

/* un disputador: sus campos; se lee con .leer() */
function disputador(titulo, v) {
  const c = { com: num('Comunicación', v.com || 0), per: num('Percepción', v.per || 0), int: num('Inteligencia', v.int || 0), pre: num('Presencia', v.pre || 0), sta: num('Aguante (Stamina)', v.sta || 0), hab: num('Habilidad del tema', v.hab || 0, 0),
    rep: num('Reputación académica buena más alta', v.rep || 0, 0), lt: num('Niveles de fatiga real perdidos', 0, 0), ex: num('Otros modificadores al Ataque', 0) };
  const vs = {};
  VIRTS.forEach(x => { vs[x[0]] = chk(x[1], false); });
  const caja = h('details', null, [h('summary', null, 'Virtudes y Defectos que influyen en la disputatio'), fila(VIRTS.map(x => vs[x[0]].lab))]);
  return { el: h('div', null, [h('p', { class: 'fh', style: 'margin:8px 0 2px' }, h('b', { text: titulo })), fila(Object.values(c).map(x => x.lab)), caja]),
    leer: () => { const o = { nom: titulo }; Object.keys(c).forEach(k => { o[k] = c[k].get(); }); o.v = {}; VIRTS.forEach(x => { o.v[x[0]] = vs[x[0]].get(); }); return o; } };
}
/* la penalización de un disputador en una ronda: niveles perdidos (simbólicos y reales), Clear Thinker, Enfeebled, Poor Disputer, el Don, Puissant Ability */
function penal(d, perdidos, ronda) {
  let p = PEN[Math.min(4, perdidos + d.lt)];
  if (d.v.clear && p < 0) p += 1;
  if (d.v.enf) p -= Math.max(0, ronda - 1);
  if (d.v.poor) p -= 3;
  if (d.v.don) p -= 3;
  if (d.v.puiss) p += 2;
  return p;
}
const niveles = (reg, deb, res) => (reg === 'c' ? 1 + Math.floor((deb - res - 1) / 5) : 1);
/* un ataque (el atacante x contra el defensor y): devuelve la fila del registro y los niveles que pierde y */
function ataque(x, y, px, py, ronda, cfg) {
  const ra = dado(), rd = dado();
  let ata = x.com + x.hab + ra + penal(x, px, ronda) + x.ex;
  if (x.v.afl) ata -= 2;
  if (x.v.incomp) ata -= 6;
  if (x.v.goodt && cfg.tipo === 'd') ata += 3;
  if (x.v.insp && cfg.tipo === 'e') ata += 3;
  let def = y.per + y.hab + rd + penal(y, py, ronda);
  if (y.v.short) def -= 3;
  const fila = { ata, def, ra, rd };
  if (cfg.ef && ata < cfg.ef) { fila.txt = 'el ataque no llega al factor de dificultad ' + cfg.ef + ': enunciado incorrecto, se pierde'; fila.perd = 0; return fila; }
  if (ata <= def) { fila.txt = 'no supera la defensa'; fila.perd = 0; return fila; }
  const ven = ata - def, deb = x.int + ven + (x.v.pierc ? 3 : 0), res = y.pre + y.rep + (y.v.strong ? 3 : 0);
  Object.assign(fila, { ven, deb, res });
  if (deb > res) { fila.perd = niveles(cfg.reg, deb, res); fila.txt = 'debilitamiento ' + deb + ' contra resistencia ' + res + ': pierde ' + pl(fila.perd, 'nivel', 'niveles'); }
  else { fila.perd = 0; fila.txt = 'debilitamiento ' + deb + ' no supera la resistencia ' + res; }
  return fila;
}
/* una disputatio entera: a es el oponente (ataca primero) y b el respondedor; devuelve el registro y el resultado */
function disputa(a, b, cfg) {
  let pa = 0, pb = 0, hecho = 0;
  const reg = [];
  for (let r = 1; r <= cfg.rondas; r++) {
    hecho = r;
    const f1 = ataque(a, b, pa, pb, r, cfg);
    pb += f1.perd; reg.push([r, a.nom, f1, Math.min(5, pb), 'b']);
    if (pb >= 5) break;
    const f2 = ataque(b, a, pb, pa, r, cfg);
    pa += f2.perd; reg.push([r, b.nom, f2, Math.min(5, pa), 'a']);
    if (pa >= 5) break;
  }
  pa = Math.min(5, pa); pb = Math.min(5, pb);
  const ganador = pa >= 5 ? 'b' : pb >= 5 ? 'a' : pa < pb ? 'a' : pb < pa ? 'b' : null;
  const esfuerzo = (d, sta) => { const r = stress(cfg.pif), tot = r.v + sta; return { tot, perd: tot < hecho ? 1 + (r.v === 0 ? r.pifia : 0) : 0, caras: r.caras.join(', '), pif: r.v === 0 && r.pifia > 0 }; };
  const ea = esfuerzo(a, a.sta), eb = esfuerzo(b, b.sta);
  for (const [x, e] of [[a, ea], [b, eb]]) anotaTirada({ n: 'Disputatio: aguante', pjN: x.nom, dados: e.caras.split(', ').map(Number), total: e.tot });
  return { reg, pa, pb, ganador, hecho, ea, eb };
}
const filaTxt = (n, f) => [String(n[0]), n[1], f.ata + ' (dado ' + f.ra + ')', f.def + ' (dado ' + f.rd + ')', f.ven != null ? String(f.ven) : '—', f.deb != null ? String(f.deb) : '—', f.res != null ? String(f.res) : '—', f.txt];

function resolutor() {
  const A = disputador('Oponente (ataca primero)', { com: 2, per: 2, int: 2, pre: 1, sta: 2, hab: 3, rep: 1 }), B = disputador('Respondedor', { com: 2, per: 2, int: 2, pre: 1, sta: 2, hab: 3, rep: 1 });
  const tipo = sel('Tipo de disputatio', TIPOS, 'd'), rondas = num('Intercambios (preguntas del juez)', 7, 1), ef = num('Factor de dificultad mínimo del Ataque (0: ninguno)', 0, 0), pif = num('Dados de pifia de la comprobación de esfuerzo', 1, 0);
  const reg = sel('Niveles que se pierden en un ataque', [['1', 'Uno por cada ataque que supera la Resistencia (lectura literal)'], ['c', 'Uno más por cada 5 de exceso (lectura del certamen)']], '1');
  const sal = h('div', { 'aria-live': 'polite' }), cola = h('p', { class: 'note', 'aria-live': 'polite' });
  const tira = () => {
    const a = A.leer(), b = B.leer(), cfg = { tipo: tipo.get(), rondas: Math.max(1, ent(rondas.get())), ef: ent(ef.get()), pif: ent(pif.get()), reg: reg.get() };
    const R = disputa(a, b, cfg), gan = R.ganador === 'a' ? a.nom : R.ganador === 'b' ? b.nom : null;
    const esf = (d, e) => d.nom + ': Aguante ' + d.sta + ' + dado (' + e.caras + ') = ' + e.tot + ' contra ' + R.hecho + (e.tot >= R.hecho ? ': aguanta.' : ': pierde ' + pl(e.perd, 'nivel de fatiga real a largo plazo', 'niveles de fatiga real a largo plazo') + (e.pif ? ' (¡pifia!)' : '') + '.');
    sal.replaceChildren(tablaDe('Registro de la disputatio', ['Ronda', 'Ataca', 'Ataque', 'Defensa', 'Ventaja', 'Debilitamiento', 'Resistencia', 'Resultado'], R.reg.map(x => filaTxt(x, x[2]))),
      linea('Niveles perdidos al final:', a.nom + ' ' + R.pa + ' de 5; ' + b.nom + ' ' + R.pb + ' de 5 (' + pl(R.hecho, 'intercambio', 'intercambios') + ').'),
      linea('Resultado:', gan ? 'gana ' + gan + (R.pa >= 5 || R.pb >= 5 ? ' (su rival se queda sin niveles)' : ' (perdió menos niveles)') + '.' : 'empate: ninguno gana de forma decisiva.'),
      linea('Comprobación de esfuerzo:', esf(a, R.ea) + ' ' + esf(b, R.eb)),
      nota('Recompensa (p. 105): el ganador de una epidíctica o deliberativa recibe 1 px para subir una Reputación académica buena, o hace que el perdedor gane 1 px de Reputación mala; no más de una vez por estación. Una forense prueba el caso del ganador.'));
    cola.textContent = '';
  };
  tira();
  return tarjeta('Resolutor de disputatio básica (pp. 103-105)', [fila([tipo.lab, rondas.lab, ef.lab, reg.lab, pif.lab]), A.el, B.el, sal, h('div', { class: 'actions' }, btn('Resolver la disputatio (tirar los dados)', tira)), cola,
    nota('Reglas del libro (pp. 103-105): Ataque = Comunicación + Habilidad + dado de estrés; Defensa = Percepción + Habilidad + dado; si el Ataque supera la Defensa, Ventaja = la diferencia y Debilitamiento = Inteligencia + Ventaja contra Resistencia = Presencia + la Reputación buena más alta; cada disputador tiene 5 niveles simbólicos de fatiga y gana quien deja al otro sin ellos o, si se acaban los intercambios, quien perdió menos. El oponente ataca primero y después ataca el respondedor, en cada intercambio. Al final, los dos tiran Aguante + dado de estrés contra el número de intercambios: si fallan, pierden 1 nivel de fatiga real (1 más por cada 0 de los dados de pifia). Los niveles perdidos (simbólicos y reales) dan 0, 0, −1, −3, −5 a las tiradas. Lecturas mías: el libro no dice cuántos niveles se pierden cuando el Debilitamiento supera la Resistencia (por defecto, uno; la otra opción es la del certamen), que el dado de estrés de los ataques no tiene pifia (el 0 cuenta como 10), que las penalizaciones se aplican a Ataque y Defensa, ni qué hacer en la ronda en la que alguien se queda sin niveles (se corta en el acto). Es una ayuda: decide el máster.')]);
}

/* ------------------------------------------------------------------ pestaña «Disputatio avanzada» (pp. 104-105) */
function publico() {
  const A = disputador('Disputador (el que contesta)', { per: 2, pre: 1, hab: 3, rep: 1 });
  const tipo = sel('Tipo', [['d', 'Deliberativa (+6)'], ['e', 'Epidíctica (+3)']], 'd'), adv = chk('Público de Adviento o Cuaresma (+3)', false), intg = num('Inteligencia de quien pregunta', 0), reg = sel('Niveles que se pierden', [['1', 'Uno (lectura literal)'], ['c', 'Uno más por cada 5 de exceso']], '1');
  let perdidos = 0, n = 0;
  const sal = h('div', { 'aria-live': 'polite' }), estado = h('p', { class: 'note', 'aria-live': 'polite' });
  const pinta = () => { estado.textContent = 'Preguntas recibidas: ' + n + '. Niveles simbólicos perdidos: ' + Math.min(5, perdidos) + ' de 5' + (perdidos >= 5 ? ' (se queda sin argumentos).' : '.'); };
  const pregunta = () => {
    const d = A.leer(), r = dado(), ata = r + (tipo.get() === 'd' ? 6 : 3) + (adv.get() ? 3 : 0);
    anotaTirada({ n: 'Pregunta del público', dados: [r], total: ata });
    const def = d.per + d.hab + dado() + penal(d, perdidos, 1) - (d.v.short ? 3 : 0), res = d.pre + d.rep + (d.v.strong ? 3 : 0);
    n++;
    let txt = 'Pregunta ' + n + ': Ataque del público ' + ata + ' (dado ' + r + ' + ' + (tipo.get() === 'd' ? 6 : 3) + (adv.get() ? ' + 3' : '') + ') contra Defensa ' + def + ': ';
    if (ata <= def) txt += 'la responde bien.';
    else { const ven = ata - def, deb = ent(intg.get()) + ven, pe = deb > res ? niveles(reg.get(), deb, res) : 0; perdidos += pe; txt += 'Ventaja ' + ven + ', Debilitamiento ' + deb + ' contra Resistencia ' + res + (pe ? ': pierde ' + pl(pe, 'nivel', 'niveles') + '.' : ': aguanta.'); }
    sal.prepend(h('p', { text: txt }));
    pinta();
  };
  const reinicia = () => { perdidos = 0; n = 0; sal.replaceChildren(); pinta(); };
  pinta();
  return tarjeta('Preguntas del público (pp. 105)', [fila([tipo.lab, adv.lab, intg.lab, reg.lab]), A.el, h('div', { class: 'actions' }, [btn('Una pregunta del público', pregunta), btn('Empezar de nuevo', reinicia)]), estado, sal,
    nota('Regla de la p. 105: el Ataque del público es un dado de estrés (sin pifia) más 6 si la disputatio es deliberativa o 3 si es epidíctica, y 3 más en las disputationes públicas de Adviento y Cuaresma, que duran todo el día: vence quien aguanta más. El público no responde: el disputador se defiende de cada pregunta. El libro no da la Inteligencia de quien pregunta (por defecto, 0) ni cuántos niveles se pierden (por defecto, uno).')]);
}

function panel() {
  const C = disputador('Candidato (respondedor)', { com: 2, per: 3, int: 2, pre: 2, sta: 2, hab: 6, rep: 3 }), M = disputador('Cada magister del tribunal', { com: 3, per: 3, int: 3, pre: 2, sta: 2, hab: 6, rep: 3 });
  const nm = num('Magisters en el tribunal (4 a 8)', 6, 1), ex = num('Intercambios con cada uno (7 a 10)', 8, 1), ef = num('Factor de dificultad del Ataque', 12, 0), pif = num('Dados de pifia de la comprobación de esfuerzo', 1, 0), reg = sel('Niveles que se pierden', [['1', 'Uno (lectura literal)'], ['c', 'Uno más por cada 5 de exceso']], '1');
  const sal = h('div', { 'aria-live': 'polite' });
  /* un examen: el candidato se enfrenta a cada magister; se queda con la fatiga real que acumula */
  const examen = (c, m, cfg, n) => {
    let lt = c.lt, caido = false;
    const filas = [];
    for (let i = 1; i <= n; i++) {
      const R = disputa(Object.assign({}, m, { nom: 'Magister ' + i }), Object.assign({}, c, { lt }), cfg);
      lt += R.eb.perd;
      const mantiene = R.pb < 5;
      filas.push([String(i), R.pa + ' / ' + R.pb, R.hecho + ' intercambios', mantiene ? 'mantiene su argumento «consciente»' : 'se queda sin niveles: suspende', lt + ' (acumulada)']);
      if (!mantiene) { caido = true; break; }
    }
    return { filas, aprobado: !caido };
  };
  const base = () => ({ c: C.leer(), m: M.leer(), n: Math.max(1, ent(nm.get())), cfg: { tipo: 'd', rondas: Math.max(1, ent(ex.get())), ef: ent(ef.get()), pif: ent(pif.get()), reg: reg.get() } });
  const una = () => { const b = base(), R = examen(b.c, b.m, b.cfg, b.n); sal.replaceChildren(tablaDe('Examen privado como disputatio', ['Magister', 'Niveles perdidos (magister / candidato)', 'Duración', 'Resultado', 'Fatiga real del candidato'], R.filas), lineaOk(R.aprobado ? 'Aprueba: aguanta con todos los magisters del tribunal.' : 'Suspende: otro año de estudio antes de volver a intentarlo (otras 4 libras, p. 98).', R.aprobado)); };
  const prob = () => { const b = base(); let ok = 0; for (let i = 0; i < 200; i++) if (examen(b.c, b.m, b.cfg, b.n).aprobado) ok++; sal.replaceChildren(lineaOk('De 200 exámenes simulados con estas cifras aprueban ' + ok + ' (' + dec(ok / 2) + ' %). El libro dice que solo aprueba una cuarta parte de los candidatos que pueden presentarse.', true)); };
  return tarjeta('Examen privado como disputatio contra un tribunal (p. 105)', [fila([nm.lab, ex.lab, ef.lab, reg.lab, pif.lab]), C.el, M.el, sal,
    h('div', { class: 'actions' }, [btn('Examinar al candidato', una), btn('Probabilidad (200 exámenes)', prob)]),
    nota('Regla de la p. 105: el examen privado es una disputatio contra un tribunal de magisters (de cuatro a ocho) en la que el candidato es el respondedor; no tiene que ganar, pero debe mantener su argumento «consciente» hasta el último intercambio, y después disputa con cada uno de los demás maestros (de siete a diez intercambios cada uno); la comprobación de esfuerzo cobra mucha importancia al pasar de un maestro a otro. Lecturas mías: los niveles simbólicos se recuperan al empezar con cada magister y solo se arrastra la fatiga real; todos los magisters tienen las mismas cifras (las de la tarjeta), y atacan primero. El Factor de dificultad 12 es el que el libro propone para un candidato que disputa con sus maestros por la licencia.')]);
}

/* ------------------------------------------------------------------ pestaña «Universidades concretas»: ficha comparativa (pp. 90-113) */
/* nombre, tipo, facultades, naciones, hospicios, fundación, tamaño, mujeres, página, nota */
const UNIVS = [
  ['París', 'maestros', ['artes', 'teología', 'derecho', 'medicina'], '4: Francia, Normandía, Picardía e Inglaterra (con los alemanes y los de otras regiones)', 'sí: los dominicos, Saint-Thomas du Louvre, St. Honoré y Dix-huits', 'desde el siglo XI (la leyenda dice que Carlomagno)', 'más de 5000 estudiantes', false, '105-108',
    'Solo da el doctorado en teología. En 1219 se prohibió enseñar derecho civil y no enseña el Nuevo Aristóteles.'],
  ['Bolonia', 'estudiantes', ['derecho', 'artes', 'medicina'], 'Ultramontanos y Cismontanos (lombardos, toscanos y romanos); los boloñeses no se agrupan', 'sí', 'leyenda: 433; el derecho, desde el siglo XI', 'casi 6000 estudiantes (ciudad de unos 40 000); hasta cien estudiantes por maestro', false, '108-109',
    'Una facultad de Derecho (civil y canónico) y otra de Artes y Medicina; no enseña teología. Sus maestros son todos ciudadanos de Bolonia.'],
  ['Montpellier', 'estudiantes', ['artes', 'medicina'], '3: Provenza, Borgoña y Cataluña', 'no', 'feudo independiente de Francia en 1204; la bula papal, en 1289', 'cientos de estudiantes', false, '109-111',
    'Da algún curso de derecho civil sin facultad; en 1220 todavía no concede licencias (el legado papal va a cambiarlo). Se apoya en Avicena.'],
  ['Oxford', 'maestros', ['artes', 'teología', 'derecho', 'medicina'], '2: Australes y Boreales', 'no', 'creció en el siglo XII; en 1209 muchos se fueron a Cambridge y volvieron en 1218', '—', false, '111',
    'Copia de París: sus cuatro facultades y su decano. Su canciller, nombrado por el obispo de Lincoln, no se ha nombrado en 1220 (será Robert Grosseteste en 1221).'],
  ['Cambridge', 'maestros', ['artes', 'teología'], 'ninguna', 'no', '1209 (los maestros y estudiantes que huyeron de Oxford)', 'va a más desde 1220', false, '111-112',
    'La supervisa el obispo de Ely. Aquí está la alianza Schola Pythagoranis (Jerbiton).'],
  ['Salerno', 'escuela (sin estructura de universidad)', ['medicina'], 'ninguna', 'no', 'antigua (medicina desde Roma; vínculo con Bizancio en los siglos IX y X)', 'una docena de maestros y un par de centenares de estudiantes', true, '112',
    'Enseña solo medicina (las otras materias, como preparación). Tiene un grupo de mujeres, «The Salernitarian Women». En 1224 Federico II fundará Nápoles con sus maestros.'],
  ['Arezzo', 'estudiantes', ['derecho', 'medicina', 'artes'], 'como Bolonia', 'no', '1215 (al sur de Florencia)', 'varios cientos de estudiantes', false, '112', 'Copia pequeña de Bolonia; compite con ella.'],
  ['Reggio', 'estudiantes', ['derecho'], 'como Bolonia', 'no', 'cuando los de Bolonia se fueron a vivir allí (sin fecha en el libro)', 'varios cientos de estudiantes', false, '112', 'Está al noroeste de Bolonia y enseña solo derecho.'],
  ['Vicenza', 'estudiantes', [], 'como Bolonia', 'no', '1204; acabó en 1210', '—', false, '112', 'Muy breve: terminó cuando los estudiosos volvieron a Bolonia (el libro no dice qué facultades tenía).'],
  ['Palencia', 'real, de maestros', ['artes', 'derecho', 'teología'], 'no se dice', 'no', '1208 (Alfonso VIII de Castilla)', 'varios cientos de estudiantes', false, '112',
    'Las licencias las da el obispo con la autoridad del rey; París y Bolonia no dejan enseñar a sus graduados. La facultad de derecho es de derecho canónico.'],
  ['Salamanca', 'real, de maestros', ['artes', 'derecho', 'teología', 'música'], 'no se dice', 'no', '1218 (Alfonso IX de León)', 'varios cientos de estudiantes; no es próspera', true, '112-113',
    'Da licencias solo con la autoridad del rey. El título de música solo vale para enseñar en Salamanca. Las mujeres estudian Artes y Música (no Derecho ni Teología).'],
];
function comparativa() {
  const fac = sel('Facultad', [['', 'Cualquiera'], ['artes', 'Artes'], ['teología', 'Teología'], ['derecho', 'Derecho'], ['medicina', 'Medicina'], ['música', 'Música']], '');
  const tipo = sel('Tipo', [['', 'Cualquiera'], ['maestros', 'De maestros'], ['estudiantes', 'De estudiantes'], ['real', 'Real'], ['escuela', 'Escuela (Salerno)']], '');
  const muj = chk('Solo las que admiten mujeres', false);
  const txt = h('input', { type: 'search', placeholder: 'Buscar…', 'aria-label': 'Buscar en la tabla', style: 'width:11em' });
  const out = h('div', { 'aria-live': 'polite' });
  const pinta = () => {
    const q = txt.value.trim().toLowerCase();
    const L = UNIVS.filter(u => (!fac.get() || u[2].includes(fac.get())) && (!tipo.get() || u[1].includes(tipo.get())) && (!muj.get() || u[7]) && (!q || (u.slice(0, 7).join(' ') + ' ' + u[9]).toLowerCase().includes(q)));
    out.replaceChildren(L.length ? tablaDe('Las universidades de 1220 que cumplen el filtro (' + L.length + ' de ' + UNIVS.length + ')', ['Universidad', 'Tipo', 'Facultades', 'Naciones', 'Hospicios', 'Fundación', 'Tamaño', 'Páginas', 'Notas'],
      L.map(u => [u[0], u[1], u[2].length ? u[2].join(', ') : 'no se dicen', u[3], u[4], u[5], u[6], u[8], u[9]]) ) : nota('Ninguna universidad cumple el filtro.'));
  };
  [fac, tipo, muj].forEach(c => c.el.addEventListener('change', pinta));
  txt.addEventListener('input', pinta);
  pinta();
  return tarjeta('Ficha comparativa de las universidades (pp. 92-113)', [fila([fac.lab, tipo.lab, muj.lab, lab('Texto', txt)]), out,
    nota('Resumen de Europa Mítica de lo que cuenta el libro de cada universidad (el texto literal, en las pestañas de cada una; entre paréntesis, las páginas). «Maestros» es una universidad de maestros (París, Oxford y Cambridge; las reales de España se organizan así) y «estudiantes» una dirigida por estudiantes (Bolonia y sus copias; Montpellier se parece más a Bolonia). Hay cuatro grandes (Bolonia, París, Oxford y Montpellier) y otras pequeñas (p. 105).')]);
}

/* ------------------------------------------------------------------ pestaña «Universidades futuras» (p. 113) */
const FUTURAS = [[1222, 'Padua', 'enjambrada', 'estudiosos de Bolonia'], [1224, 'Nápoles', 'plantada', 'Federico II'], [1229, 'Toulouse', 'plantada', 'por coacción, el conde Raimundo VII'], [1235, 'Orleans', 'plantada', 'Honorio III, sobre la famosa escuela catedralicia'],
  [1238, 'Salisbury', 'enjambrada', 'tras una disputa entre maestros y el legado papal; se abandonó enseguida al volver los estudiosos a Oxford'], [1245, 'la curia romana', 'plantada', 'el papa Inocencio IV'], [1245, 'Valencia', 'plantada', 'Jaime I el Conquistador'],
  [1246, 'Siena', 'enjambrada', 'estudiosos de Bolonia'], [1248, 'Piacenza', 'plantada', 'sobre una escuela municipal, por bula de Inocencio IV'], [1250, 'Angers', 'mixta', 'famosa escuela catedralicia que enseñaba derecho civil, reforzada por enjambres de París (allí está prohibido)'],
  [1254, 'Sevilla', 'plantada', 'sobre una escuela catedralicia, por el arcediano local'], [1261, 'Northampton', 'enjambrada', 'estudiosos de Oxford tras una disputa con los ciudadanos; muy breve (el rey los hizo volver en 1264)'], [1290, 'Lisboa', 'plantada', 'el rey Dinis']];
function futuras() {
  const tipo = sel('Cómo nace', [['', 'Cualquiera'], ['plantada', 'Plantada (la funda un poder político)'], ['enjambrada', 'Enjambrada (se van estudiosos de otra)'], ['mixta', 'Mixta']], '');
  const anio = num('Año de tu saga (0: todas)', 0, 0), out = h('div', { 'aria-live': 'polite' });
  const pinta = () => {
    const a = ent(anio.get()), L = FUTURAS.filter(f => (!tipo.get() || f[2] === tipo.get()) && (!a || f[0] <= a));
    out.replaceChildren(L.length ? tablaDe('Universidades de la lista del libro' + (a ? ' ya fundadas en ' + a : '') + ' (' + L.length + ' de ' + FUTURAS.length + ')', ['Año', 'Universidad', 'Cómo nace', 'Detalle'], L.map(f => [String(f[0]), f[1], f[2], f[3]])) : nota('Ninguna cumple el filtro.'));
  };
  tipo.el.addEventListener('change', pinta); anio.el.addEventListener('input', pinta); anio.el.addEventListener('change', pinta);
  pinta();
  return tarjeta('Fundaciones históricas posteriores a 1220 (p. 113)', [fila([tipo.lab, anio.lab]), out,
    nota('Las fechas son las de la lista del libro (p. 113), que deja a tu elección si ocurren en tu Europa Mítica. «Plantada»: la funda un poder político (como las españolas); «enjambrada»: un enjambre de estudiosos deja una universidad y funda otra en el pueblo donde se instala (como Cambridge, Arezzo o Vicenza). El libro no dice de Angers cuál de las dos es: aquí «mixta».')]);
}

export const CALC = {
  'e-virtudes': virtudes,
  'e-estudiante': estudiante,
  'e-examenes': examenes,
  'e-carreras': carreras,
  'e-maestro': maestro,
  'e-comentarios': comentarios,
  'e-reputaciones': reputaciones,
  'e-disputatio-basica': () => [resolutor()],
  'e-disputatio-avanzada': () => [publico(), panel()],
  'e-especificas': () => [comparativa()],
  'e-futuras': () => [futuras()],
};
