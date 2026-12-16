/* Calculadoras de «Art & Academe» (Arte y Academia), grupo C (cap. V «Experimental Philosophy», pp. 67-78: ligaduras, fórmulas, Total de Laboratorio,
   inceptiones astrológicas, reactivos alquímicos y triacas): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js). Las fórmulas son las del
   libro (entre paréntesis, la página); donde el libro no aclara algo, se dice en la nota. Es otra mecánica que la del laboratorio hermético de la web
   (laboratory.js, labasist.js…): el filósofo no usa Técnica ni Forma, ni auras, ni vis, y su Total es Inteligencia + Habilidad académica + bonos filosóficos. */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });

/* el nivel de una fórmula: una base y unas magnitudes, igual que un hechizo hermético (hasta 5 cada magnitud suma 1; a partir de ahí, 5) (p. 71) */
const sube = (base, m) => { let l = base; for (let i = 0; i < m; i++) l = l < 5 ? l + 1 : l + 5; return l; };
/* estaciones para terminar una fórmula: cada estación acumula lo que el Total supera al nivel (p. 71) */
function estaciones(total, nivel) {
  if (total < nivel) return 'no puede: el Total (' + total + ') no llega al nivel (' + nivel + ').';
  const p = total - nivel;
  if (!p) return 'el Total iguala el nivel: puede intentarla, pero no acumula puntos (0 por estación).';
  const n = Math.ceil(nivel / p);
  return n + (n === 1 ? ' estación' : ' estaciones') + ' (' + p + ' puntos por estación hasta ' + nivel + ').';
}
/* Labor Points de un apotecario: 1 por cada 5 puntos (o fracción) del nivel, multiplicando antes el nivel por las dosis (pp. 75 y 77) */
const labor = (nivel, dosis) => Math.ceil(nivel * Math.max(1, dosis) / 5);

/* ejemplos del libro: [nombre, nivel, parámetro, base, magnitudes que suman los modificadores, la fórmula tal cual] */
const EJ_INC = [["Is N in good health?", 3, "Binary", 3, 0, "base 3"], ["Is N inclined to love NA?", 4, "Binary", 4, 0, "base 4"], ["Has N told the truth?", 5, "Binary", 5, 0, "base 5"], ["What will the weather be like tomorrow at N?", 5, "Basic", 2, 3, "base 2, +1 Basic, +2 near future"], ["Will N wage war?", 10, "Binary", 5, 1, "base 5, +1 distant future"], ["What are the real feelings of N?", 10, "Basic", 5, 1, "base 5, +1 Basic"], ["How are the people of N reacting to NA?", 10, "Brief", 4, 2, "base 4, +2 Brief"], ["Where is the person N?", 10, "Brief", 4, 2, "base 4, +2 Brief"], ["How fares the battle N?", 10, "Thorough", 3, 3, "base 3, +3 Thorough"], ["Who is the maker of the object N?", 15, "Thorough", 4, 3, "Base 4, +3 Thorough"], ["Who was the cause of the death of N?", 20, "Brief", 5, 3, "base 5, +2 Brief, +1 Past"]];
const EJ_REA = [["Chromatic Flames", 4, "Minor", 3, 1, "base 3, +1 Minor"], ["Tinderdry", 5, "Slight", 5, 0, "base 5"], ["Cement", 5, "Substantial", 3, 2, "base 3, +2 Substantial"], ["Preservative", 10, "Slight", 5, 1, "base 5, + 1 Size"], ["Refrigerant Salt", 10, "Minor", 4, 2, "base 4, +1 Minor, +1 Size"], ["Calorific Stone", 10, "Substantial", 4, 2, "base 4, +2 Substantial"], ["Fire Damp", 10, "Substantial", 3, 3, "base 3, +2 Substantial, +1 Size"], ["Smoke Oil", 10, "Minor", 3, 3, "base 3, +1 Minor, +2 Size"], ["Greek Fire", 15, "Substantial", 4, 3, "base 4, +2 Substantial, +1 Size"], ["Vitriol", 15, "Substantial", 5, 2, "base 5, +2 Substantial"], ["Alchemical Steel", 20, "Substantial", 10, 2, "base 10, +2 Substantial"], ["Lapis Minor", 20, "Major", 5, 3, "base 5, +3 Major"]];
const EJ_TRI = [["Tonic of Gold", 5, "Weak", 5, 0, "base 5"], ["Troche of Colocynth", 5, "Weak", 5, 0, "base 5"], ["Cataplasm of Mandrake", 5, "Moderate", 3, 2, "base 3, +2 Moderate"], ["Mustard Plaster", 5, "Moderate", 3, 2, "base 3, +2 Moderate"], ["Tincture of Parsley", 10, "Strong", 3, 3, "base 3, +3 Strong"], ["Compress of Mallow", 15, "Mild", 10, 1, "base 10, +1 Mild"], ["Concoction of Litharge and Henbane", 15, "Strong", 4, 3, "base 4, +3 Strong"], ["Soporific Sponge", 15, "Mighty", 3, 4, "base 3, +4 Mighty"], ["Ointment for Congealing Blood", 20, "Moderate", 10, 2, "base 10, +2 Moderate"], ["Lochoch of Fox Lungs", 20, "Strong", 5, 3, "base 5, +3 Strong"]];
/* la Guía de conversión de volúmenes de la p. 76, tal cual (de 50 pulgadas cúbicas a 1000 pasos cúbicos) */
const VOL = ["50 cubic inches = 2 pints, 4-inch-diameter sphere, five base Individuals of Aquam (poison), a Small object on the Material and Size table (ArM5, page 97).", "500 cubic inches = 2 gallons, 1-foot-diameter sphere, three base Individuals of Terram (precious metal), a Medium object on the Material and Size table.", "3 cubic feet = 20 gallons, 2-foot-diameter sphere, three base Individuals of Terram (base metal), five base Individuals of Aquam (corrosive), a Large object on the Material and Size table", "1 cubic pace = 200 gallons, 4-foot-diameter sphere, base Individual of Ignem, base Individual of Terram (stone), five base Individuals of Aquam (processed liquid), a Huge object on the Material and Size table.", "10 cubic paces = 2, 000 gallons, 8-foot-diameter sphere, base Individual of Terram (dirt), five base Individuals of Aquam (natural liquid).", "100 cubic paces = 6-pace-diameter sphere, five base Individuals of Aquam (water).", "1000 cubic paces = 12-pace-diameter sphere, cylinder 20 paces high and half as wide, cylinder 8 paces high and twice as wide, pool 16 paces in diameter and half as deep."];
const VOL_ES = ['50 pulgadas cúbicas', '500 pulgadas cúbicas', '3 pies cúbicos', '1 paso cúbico', '10 pasos cúbicos', '100 pasos cúbicos', '1000 pasos cúbicos'];

const DETALLE = [['0', 'Binary (+0 magnitudes)'], ['1', 'Basic (+1 magnitud)'], ['2', 'Brief (+2 magnitudes)'], ['3', 'Thorough (+3 magnitudes)']];
const DETALLE_N = ['Binary', 'Basic', 'Brief', 'Thorough'];
const TIEMPO = [['presente', 'El presente (+0 magnitudes)'], ['pasado', 'El pasado (+1 magnitud)'], ['lejano', 'El futuro lejano, a más de un mes astrológico (+1 magnitud)'], ['cercano', 'El futuro cercano, dentro de un mes astrológico (+2 magnitudes)']];
const TIEMPO_M = { presente: 0, pasado: 1, lejano: 1, cercano: 2 };
const ALTERACION = [['0', 'Slight (+0 magnitudes; no cambia el daño)'], ['1', 'Minor (+1 magnitud; ±5 al daño)'], ['2', 'Substantial (+2 magnitudes; ±10 al daño)'], ['3', 'Major (+3 magnitudes; ±15 al daño)']];
const ALT_N = ['Slight', 'Minor', 'Substantial', 'Major'];
const POTENCIA = [['0', 'Weak (+0 magnitudes)'], ['1', 'Mild (+1 magnitud)'], ['2', 'Moderate (+2 magnitudes)'], ['3', 'Strong (+3 magnitudes)'], ['4', 'Mighty (+4 magnitudes)']];
const POT_N = ['Weak', 'Mild', 'Moderate', 'Strong', 'Mighty'];
const POT_AFECTA = ['dolor y otros síntomas de herida o enfermedad, o el nivel de Fatiga Winded', 'una herida Leve (Light), una enfermedad Menor (Minor) o el nivel de Fatiga Weary', 'una herida Media (Medium), una enfermedad Seria (Serious) o el nivel de Fatiga Tired',
  'una herida Grave (Heavy), una enfermedad Mayor (Major) o el nivel de Fatiga Dazed', 'una herida Incapacitante (Incapacitating), una enfermedad Crítica (Critical) o el nivel de Fatiga Unconscious'];

function ejemplos(titulo, L, nombre, lp, nt) {
  return calc(titulo, [{ k: 'e', l: 'Ejemplo del libro', op: L.map((x, i) => [i, x[0] + ' (nivel ' + x[1] + ')']) }].concat(lp ? [{ k: 'dos', l: 'Dosis que se hacen', v: 1, min: 1 }] : []), v => {
    const e = L[Number(v.e)], n = sube(e[3], e[4]), ls = [linea(nombre + ':', e[0] + ', nivel ' + e[1] + ', ' + e[2] + '.'), linea('Fórmula del libro:', '(' + e[5] + ').'),
      linea('Comprobación:', 'base ' + e[3] + ' y ' + e[4] + (e[4] === 1 ? ' magnitud' : ' magnitudes') + ' dan nivel ' + n + (n === e[1] ? ': coincide con el libro.' : ': NO coincide con el libro (' + e[1] + ').'))];
    if (lp) ls.push(linea('Labor Points del apotecario:', labor(e[1], v.dos) + ' (' + Math.max(1, v.dos) + ' dosis: nivel ' + e[1] + ' x ' + Math.max(1, v.dos) + ' / 5, redondeando hacia arriba).'));
    return { base: null, lineas: ls };
  }, nt);
}

const CALC = {
  'c-ligaduras': () => [
    calc('Crear una ligadura (p. 69)', [{ k: 'int', l: 'Inteligencia', v: 0 }, { k: 'hab', l: 'Habilidad académica de la ligadura (Artes Liberales, Philosophiae o Medicine)', v: 0, min: 0 }, { k: 'pif', l: 'Dados de pifia de la tirada', v: 1, min: 0 }], v => {
      const b = v.int + v.hab;
      return { base: b, pifia: v.pif, res: t => (t >= 24 ? 'Bono de +3 (el máximo) a la acción de la ligadura.' : t >= 15 ? 'Bono de +2 a la acción de la ligadura.' : t >= 9 ? 'Bono de +1 a la acción de la ligadura.' : 'Menos de 9: sin bono.'),
        lineas: [linea('Base:', 'Inteligencia ' + sg(v.int) + ' + Habilidad ' + v.hab + ' = ' + b + ' + dado de estrés'), linea('Tabla de bono:', '9 o más, +1; 15 o más, +2; 24 o más, +3 (máximo).'),
          linea('Si se pifia:', 'la acción recibe −2 y dos dados de pifia extra, y el personaje no sabe que la ligadura está pifiada.'), linea('Coste:', 'un Labor Point del apotecario (o el ingrediente comprado), unas horas de trabajo, y una ligadura solo vale una vez, en una ventana de seis horas del día señalado.')] };
    }, 'Solo se puede tener una ligadura activa a la vez (aunque esté pifiada). No sirve para actividades de estación (estudio, Totales de Laboratorio) ni para las tiradas de Recuperación. La Habilidad ha de ser al menos 1.')],

  'c-formulas': () => [
    calc('Aprender una fórmula (p. 70)', [{ k: 'ya', l: 'Puntos de experiencia ya puestos en la fórmula', v: 0, min: 0 }, { k: 'nuevos', l: 'Puntos de experiencia que se le añaden', v: 0, min: 0 }, { k: 'pra', l: 'Una estación de Práctica de la Habilidad académica (5 puntos)', chk: true }], v => {
      const t = v.ya + v.nuevos + (v.pra ? 5 : 0);
      return { base: null, lineas: [linea('Puntos en la fórmula:', t + (v.pra ? ' (incluye los 5 de la estación de Práctica, en lugar de los 4 habituales).' : '.')),
        linea('Estado:', t >= 5 ? 'aprendida (5 puntos o más): ya puede usarla para crear una empirica.' : 'le faltan ' + (5 - t) + ' puntos para aprenderla.')] };
    }, 'Los puntos de experiencia de Artes Liberales, Philosophiae o Medicine se pueden poner en una fórmula de esa Habilidad en lugar de en la Habilidad. Se puede aprender una fórmula que no se sabe crear.')],

  'c-total': () => [
    calc('Total de Laboratorio del filósofo (pp. 70-71)', [{ k: 'int', l: 'Inteligencia', v: 2 }, { k: 'hab', l: 'Habilidad académica (Artes Liberales, Philosophiae o Medicine)', v: 5, min: 0 }, { k: 'esp', l: 'La especialidad de la Habilidad se aplica (+1)', chk: true, v: true },
      { k: 'fm', l: 'Bonos de Forma y Material', v: 4 }, { k: 'rie', l: 'Modificador de Riesgo (Experimentar)', v: 0 }, { k: 'lab', l: 'Bonos de laboratorio (con las distracciones restadas)', v: 0 }, { k: 'niv', l: 'Nivel de la fórmula (0 si no se quiere comparar)', v: 5, min: 0 }], v => {
      const suma = v.fm + v.rie + v.lab, tope = Math.max(0, v.hab), bonos = Math.min(suma, tope), esp = v.esp ? 1 : 0, total = v.int + v.hab + esp + bonos;
      const ls = [linea('Bonos filosóficos:', suma + (suma > tope ? ', limitados a ' + tope + ' (la Habilidad usada)' : '') + '.'),
        linea('Total de Laboratorio:', 'Inteligencia ' + sg(v.int) + ' + Habilidad ' + v.hab + (esp ? ' + 1 de especialidad' : '') + ' + bonos ' + bonos + ' = ' + total + '.')];
      if (v.niv > 0) ls.push(linea('Con una fórmula de nivel ' + v.niv + ':', estaciones(total, v.niv)));
      return { base: null, lineas: ls };
    }, 'Los bonos filosóficos (de Forma y Material, de Riesgo y de laboratorio, con las Virtudes y Defectos del laboratorio salvo los sobrenaturales, de los que solo valen las desventajas) nunca superan la Habilidad. Sobre Riesgo no se suma un dado, solo su modificador. Los objetos de Forma y Material se destruyen al crear la fórmula. El libro no dice si la especialidad cuenta para el tope: aquí no cuenta. Caso del libro (p. 71): Martin tiene Inteligencia +2, Philosophiae 5 con especialidad en Reactivos y bono filosófico +4: Total 12 (los valores que trae la calculadora), con el cemento (nivel 5) a 7 puntos por estación: una estación.')],

  'c-replica': () => [
    calc('Replicar una fórmula con Rego Craft o Creo (p. 70)', [{ k: 'niv', l: 'Nivel de la fórmula (reactivo o triaca)', v: 5, min: 0 }, { k: 'fin', l: 'Total de la tirada de Finesse sin el dado', v: 0 }], v => {
      const fd = v.niv + 9;
      return { base: v.fin, pifia: 1, res: t => (t >= fd ? 'Lo consigue: reordena los ingredientes en la fórmula, una dosis.' : 'No lo consigue.'),
        lineas: [linea('Factor de dificultad de la Finesse:', fd + ' (nivel ' + v.niv + ' + 9: +3 por la magia de Rego Craft y +6 por hacer en un instante el trabajo de una estación entera).'), linea('Hechizo necesario:', 'uno distinto por cada pauta de fórmula, de nivel base 3: Rego Terram con requisitos Animal y Herbam (reactivos) o Rego Herbam con requisitos Animal y Terram (triacas); los requisitos no suman magnitudes. Con Creo, Creo Herbam o Creo Terram (nivel 3 con los otros dos requisitos), y ritual.'),
          linea('Condiciones:', 'el mago debe tener la fórmula (escrita o aprendida). No se pueden duplicar inceptiones.')] };
    }, 'El número de dados de pifia de la tirada de Finesse lo fija el narrador; aquí se usa 1. Aviso: el ejemplo del libro («Brew the Healing Tonic», que dice que el Mustard Plaster de nivel 5 pide Factor 16) no coincide con la fórmula del propio libro (nivel + 9 = 14); se aplica la fórmula.')],

  'c-textos': () => [
    calc('Dosis con un Texto de Laboratorio (p. 71)', [{ k: 'tot', l: 'Total de Laboratorio', v: 12, min: 0 }, { k: 'niv', l: 'Nivel de la fórmula', v: 5, min: 0 }], v => {
      if (v.niv > v.tot) return { base: null, lineas: [linea('Dosis:', 'ninguna: el nivel (' + v.niv + ') supera el Total (' + v.tot + '), ni siquiera con el Texto de Laboratorio puede reproducir la fórmula.')] };
      return { base: null, lineas: [linea('Dosis por estación con el Texto:', Math.ceil(v.tot / 5) + ' (Total ' + v.tot + ' / 5, redondeando hacia arriba).'), linea('Sin el Texto:', estaciones(v.tot, v.niv)), linea('Labor Points por las dosis:', 'consulta los reactivos y las triacas (nivel x dosis / 5).')] };
    }, 'Casos del libro (p. 71): Martin (Total 12, cemento de nivel 5) hace 3 dosis; Berenger (Total 8) hace 2, y sin el Texto acumularía 3 puntos por estación y tardaría 2 estaciones.'),
    calc('Convertir a un personaje ya hecho (p. 71)', [{ k: 'px', l: 'Puntos de experiencia que se le quitan a la Habilidad', v: 0, min: 0 }], v => ({ base: null, lineas: [linea('Fórmulas que recibe:', String(Math.floor(v.px / 5)) + ' (una por cada 5 puntos), del tipo de la Habilidad: inceptiones con Artes Liberales, reactivos con Philosophiae, triacas con Medicine.')] }), 'Los puntos que sobran no dan fórmula.'),
    calc('Texto de Laboratorio de una fórmula en una alianza (p. 72)', [{ k: 'niv', l: 'Nivel de la fórmula', v: 5, min: 0 }], v => ({ base: null, lineas: [linea('Build Points del Texto de Laboratorio:', dec(v.niv / 2) + ' (la mitad del nivel).'), linea('Para que el lector aprenda la fórmula:', 'junto al Texto, un tractatus de la Habilidad de Calidad 5 o más, y una estación de estudio.')] }), 'Los Textos de Laboratorio de fórmulas son muy raros. Copiarlos es igual que con los herméticos (ArM5, p. 102).')],

  'c-inceptiones': () => [
    calc('Nivel de una inception (pp. 72-73)', [{ k: 'base', l: 'Nivel base (2 a 5 en las pautas; o la «base» de un ejemplo)', v: 3, min: 0 }, { k: 'det', l: 'Detalle', op: DETALLE }, { k: 'tie', l: 'Tiempo de lo que pregunta', op: TIEMPO }, { k: 'dud', l: 'Fecha o lugar de nacimiento imprecisos (una semana o diez millas)', chk: true },
      { k: 'tot', l: 'Total de Laboratorio (0 si no se quiere comparar)', v: 0, min: 0 }], v => {
      const det = Number(v.det), tie = TIEMPO_M[v.tie], niv = sube(v.base, det + tie), ef = v.dud ? Math.max(0, det - 1) : det;
      const ls = [linea('Nivel de la inception:', niv + ' (base ' + v.base + ', ' + (det + tie) + (det + tie === 1 ? ' magnitud' : ' magnitudes') + ': Detalle ' + det + ' + tiempo ' + tie + ').'),
        linea('Al usarla:', niv + (niv === 1 ? ' minuto' : ' minutos') + ' de cálculo (uno por nivel), con material de escribir, y el horóscopo de natividad de cada objetivo (un día, una sola vez por objetivo; hasta dos objetivos).')];
      if (v.dud) ls.push(linea('Detalle que revela:', DETALLE_N[ef] + ' (una categoría menos que ' + DETALLE_N[det] + (det === 0 ? ', que ya es la más baja' : '') + ').'));
      if (v.tot > 0) ls.push(linea('Con ese Total de Laboratorio:', estaciones(v.tot, niv)));
      return { base: null, lineas: ls };
    }, 'Una inception copiada a mano, sin recrearla con el Texto de Laboratorio, solo acierta por azar. El libro marca el futuro cercano con +2 y el futuro lejano y el pasado con +1; el presente no suma.'),
    calc('Horóscopo de natividad (p. 72)', [{ k: 'int', l: 'Inteligencia', v: 0 }, { k: 'art', l: 'Artes Liberales', v: 0, min: 0 }], v => ({ base: v.int + v.art, pifia: 0, res: t => (t >= 9 ? 'Lo calcula (Factor 9): ya no hace falta repetirlo para ese objetivo.' : 'No lo consigue.'), lineas: [linea('Base:', 'Inteligencia ' + sg(v.int) + ' + Artes Liberales ' + v.art + ' = ' + (v.int + v.art) + ' + dado de estrés'), linea('Factor de dificultad:', '9. Se tarda un día y solo hay que hacerlo una vez por objetivo.')] }), 'Hace falta saber el lugar y la fecha de nacimiento (de creación, si es un objeto; de inicio, si es un suceso).')],

  'c-inc-ejemplos': () => [ejemplos('Ejemplos de inceptiones del libro (pp. 73-74)', EJ_INC, 'Inception', false, 'El nivel es la base más una magnitud por cada modificador, igual que en un hechizo: de 1 a 5, +1 cada una; a partir de 5, +5 cada una.')],

  'c-reactivos': () => [
    calc('Nivel y coste de un reactivo (pp. 74-75)', [{ k: 'base', l: 'Efecto (pauta)', op: [[3, 'Nivel 3: potenciar o disminuir una cualidad secundaria de materia simple, o purificarla'], [4, 'Nivel 4: potenciar o disminuir una cualidad principal de materia simple'], [5, 'Nivel 5: potenciar o disminuir una cualidad secundaria de materia compleja, o purificarla'], [10, 'Nivel 10: potenciar o disminuir una cualidad principal de materia compleja']] },
      { k: 'alt', l: 'Alteración', op: ALTERACION }, { k: 'tam', l: 'Magnitudes de tamaño (0 a 3)', v: 0, min: 0 }, { k: 'mat', l: 'Materia', op: [['s', 'Simple (tierra, roca, aire, agua, fuego)'], ['c', 'Compleja (vidrio, metal, madera, humo, aceite…)']] },
      { k: 'dos', l: 'Dosis que se hacen', v: 1, min: 1 }, { k: 'tot', l: 'Total de Laboratorio (0 si no se quiere comparar)', v: 0, min: 0 }], v => {
      const alt = Number(v.alt), base = Number(v.base), tam = Math.max(0, v.tam), niv = sube(base, alt + tam), sim = v.mat === 's';
      const VOLS = sim ? ['1 paso³', '10 pasos³', '100 pasos³', '1000 pasos³'] : ['50 pulgadas³', '500 pulgadas³', '3 pies³', '1 paso³'];
      const vol = tam <= 3 ? VOLS[tam] : 'más que la tabla del libro, que llega a +3 (cada magnitud multiplica por diez)';
      const ls = [linea('Nivel del reactivo:', niv + ' (base ' + base + ', ' + (alt + tam) + ((alt + tam) === 1 ? ' magnitud' : ' magnitudes') + ': alteración ' + alt + ' + tamaño ' + tam + ').'),
        linea('Alteración ' + ALT_N[alt] + ':', alt ? 'puede sumar o restar ' + 5 * alt + ' al daño de la materia.' : 'no puede cambiar el daño de la materia.'), linea('Cantidad por dosis (materia ' + (sim ? 'simple' : 'compleja') + '):', vol + '.'),
        linea('Labor Points del apotecario:', labor(niv, v.dos) + ' (nivel ' + niv + ' x ' + Math.max(1, v.dos) + ' dosis / 5, redondeando hacia arriba).')];
      if (v.tot > 0) ls.push(linea('Con ese Total de Laboratorio:', estaciones(v.tot, niv)));
      return { base: null, lineas: ls };
    }, 'El reactivo trabaja las cualidades primeras de la materia: no crea ni destruye materia ni cambia una sustancia por otra. Tiene la equivalencia de una Duración Momentánea. Una vez hecho, cada dosis se gasta en un uso.')],

  'c-reactivos-ej': () => [ejemplos('Ejemplos de reactivos del libro (pp. 75-77)', EJ_REA, 'Reactivo', true, 'Los Labor Points son los del libro: 1 por cada 5 puntos (o fracción) del nivel, multiplicando el nivel por las dosis.')],

  'c-purificacion': () => [
    calc('Purificación de un bono de Forma y Material (p. 76)', [{ k: 'bono', l: 'Bono de la materia (el que viene del material, no de la forma)', v: 3 }, { k: 'alt', l: 'Alteración que se le aplica', op: [['1', 'Minor (+1)'], ['2', 'Substantial (+2)'], ['3', 'Major (+3)']] }], v => ({ base: null, lineas: [linea('Bono tras la purificación:', sg(v.bono + Number(v.alt)) + ' (' + sg(v.bono) + ' ' + sg(Number(v.alt)) + ').')] }),
      'Solo se mejoran los bonos que vienen del material (el de la plata contra licántropos, sí; el de una vara para repeler, no). Un alquimista que prepara una fórmula difícil puede gastar tiempo en mejorar así sus ingredientes (el azufre antes del Lapis Minor).'),
    calc('Conversión de volúmenes (p. 76)', [{ k: 'vol', l: 'Volumen', op: VOL_ES.map((x, i) => [i, x]) }, { k: 'mat', l: 'Materia del reactivo', op: [['s', 'Simple'], ['c', 'Compleja']] }], v => {
      const i = Number(v.vol), tam = i - (v.mat === 's' ? 3 : 0);
      return { base: null, lineas: [linea('Magnitudes de tamaño del reactivo:', tam <= 0 ? '0 (cabe en el volumen base: ' + (v.mat === 's' ? '1 paso³' : '50 pulgadas³') + ').' : tam <= 3 ? '+' + tam + '.' : '+' + tam + ' (más allá de la tabla del libro, que llega a +3; cada magnitud multiplica el volumen por diez).'),
        linea('Equivalencias del libro (texto del libro):', VOL[i])] };
    }, 'Cada paso de la guía es, más o menos, diez veces el volumen del anterior. El reactivo afecta 1 paso³ de materia simple o 50 pulgadas³ de materia compleja, y cada magnitud de tamaño lo multiplica por diez.')],

  'c-triacas': () => [
    calc('Nivel y coste de una triaca (p. 77)', [{ k: 'base', l: 'Efecto (pauta)', op: [[2, 'Nivel 2: +1 a la siguiente tirada de Recuperación de heridas o de enfermedad (de un humor)'], [3, 'Nivel 3: aliviar el dolor, +3 a la Recuperación, o reducir un paso la potencia de un veneno'], [4, 'Nivel 4: +6 a la Recuperación, o causar una herida (Aguante contra 6)'],
      [5, 'Nivel 5: causar una herida (Aguante contra 9), curar una enfermedad concreta o restaurar Fatiga'], [10, 'Nivel 10: causar una herida (Aguante contra 12) o curar una herida de una fuente concreta']] },
      { k: 'pot', l: 'Potencia', op: POTENCIA }, { k: 'dos', l: 'Dosis que se hacen', v: 1, min: 1 }, { k: 'tot', l: 'Total de Laboratorio (0 si no se quiere comparar)', v: 0, min: 0 }], v => {
      const pot = Number(v.pot), base = Number(v.base), niv = sube(base, pot);
      const ls = [linea('Nivel de la triaca:', niv + ' (base ' + base + ', ' + pot + (pot === 1 ? ' magnitud' : ' magnitudes') + ' de Potencia).'), linea('Potencia ' + POT_N[pot] + ':', 'afecta a ' + POT_AFECTA[pot] + '.'),
        linea('Labor Points del apotecario:', labor(niv, v.dos) + ' (nivel ' + niv + ' x ' + Math.max(1, v.dos) + ' dosis / 5, redondeando hacia arriba).')];
      if (v.tot > 0) ls.push(linea('Con ese Total de Laboratorio:', estaciones(v.tot, niv)));
      return { base: null, lineas: ls };
    }, 'Una triaca hecha para personas no sirve para animales, y al revés. Cada triaca afecta a las tiradas de Recuperación de heridas o de enfermedades (de un humor, no de una enfermedad concreta) pero no a las funciones internas del alma sensitiva. Una triaca que da un bono solo afecta a las heridas que marca su Potencia (con dos Leves y una Media hace falta Moderate para las tres).')],

  'c-triacas-ej': () => [ejemplos('Ejemplos de triacas del libro (pp. 77-78)', EJ_TRI, 'Triaca', true, 'Los Labor Points son los del libro: 1 por cada 5 puntos (o fracción) del nivel, multiplicando el nivel por las dosis.')]
};
export { CALC };
