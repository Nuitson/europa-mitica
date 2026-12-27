/* Calculadoras de «The Mysteries, Revised Edition», grupo d (caps. 7-8, pp. 58-74: adivinación, sueños, espíritus, familiar espíritu, talismán del alma
   y fantasma viviente): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js). Entre paréntesis, la página. */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';

const ent = (n, max) => Math.max(0, Math.min(max || 1000, Math.floor(n)));
/* nivel = base + magnitudes: +1 cada una hasta el 5, +5 a partir de ahí */
const nivelDe = (base, m) => { let l = base; for (let i = 0; i < m; i++) l = l < 5 ? l + 1 : l + 5; return l; };
const vsFd = (fd, ok, mal) => t => (t >= fd ? ok : mal);
const enlace = (antes, href, t) => h('p', { class: 'fh' }, [antes + ' ', h('a', { href: href, text: t }), '.']);
const FREC = [[0, '1 al día (+0)'], [1, '2 al día (+1)'], [2, '3 al día (+2)'], [3, '6 al día (+3)'], [4, '12 al día (+4)'], [5, '24 al día (+5)'], [6, '50 al día (+6)'], [10, 'Sin límite (+10)']];

/* p. 61: [técnica, uso, bono] */
const FENOMENOS = [['Aeromancy', 'salud de nobles', 3, 'tiempo', 5], ['Alectryomancy', 'Corpus', 2, 'Mentem', 3], ['Aleuromancy', 'Herbam', 2, 'cosechas', 5], ['Alomancy', 'Aquam', 1, 'Terram', 2, 'tiempo', 3], ['Alphitomancy', 'culpa o inocencia', 5],
  ['Apantomancy', 'lugares y edificios', 3], ['Ashagalomancy', 'fantasmas', 3, 'Corpus', 4], ['Astrology', 'astrología (más el bono del horóscopo)', 5], ['Axinomancy', 'buscar tesoros', 3, 'descubrir ladrones', 5], ['Belomancy', 'Auram', 1, 'batalla', 3],
  ['Botanomancy', 'Herbam', 5], ['Capnomancy', 'Imaginem', 2, 'sueños', 2, 'males de la mente', 3], ['Causimomancy', 'maldiciones y ligaduras', 3, 'Ignem', 2], ['Cephalomancy', 'Animal', 5, 'viajes', 5], ['Ceroscopy', 'matrimonio', 1, 'felicidad', 3],
  ['Cleidomancy', 'pecado', 3, 'mentiras', 5], ['Cleromancy', 'tribunales de justicia', 2, 'negocios', 3, 'dinero', 5], ['Crystalomancy', 'amigos', 1, 'enemigos', 2, 'Vim', 3], ['Dream Interpretation', 'sueños', 5], ['Geomancy', 'reinos', 2, 'Terram', 5],
  ['Haruspicy', 'Animal', 4, 'enfermedad', 5], ['Hippomancy', 'nobles', 3, 'guerra', 4], ['Hydromancy', 'juicios', 3, 'Aquam', 5], ['Lecanomancy', 'fantasmas', 5, 'espíritus', 3], ['Myomancy', 'batalla', 2, 'desastres', 5],
  ['Onomancy', 'Mentem', 2, 'Corpus', 3, 'resolver conflictos', 5], ['Ooscopy', 'juventud', 4, 'hijos', 5], ['Ophiomancy', 'espíritus', 3, 'ciencias', 4], ['Phyllorhodomancy', 'amor', 3, 'deseo', 5], ['Pyromancy', 'Ignem', 5],
  ['Rhabdomancy', 'objetos ocultos', 4, 'cosas bajo tierra', 5], ['Scapulomancy', 'labranza', 2, 'rebaños', 5], ['Scrying', 'clarividencia', 5]];
const USOS = [['', 'Ninguno (o el libro de Numerología)']];
const BONO = { '': 0 };
FENOMENOS.forEach(f => { for (let i = 1; i < f.length; i += 2) { const k = f[0] + ':' + i; USOS.push([k, f[0] + ': ' + f[i] + ' +' + f[i + 1]]); BONO[k] = f[i + 1]; } });

const CALC = {
  'd-adivinacion': () => [
    calc('Factor de Dificultad de una pregunta (pp. 59-61)', [{ k: 'b', l: 'Nivel base de la guía (Intellego)', v: 3 },
      { k: 'r', l: 'Alcance', op: [[0, 'Personal'], ['1t', 'Toque (o Conexión Arcana en la mano)'], ['1o', 'Ojo'], [2, 'Voz'], [3, 'Vista'], [4, 'Conexión Arcana']], v: '1t' },
      { k: 't', l: 'Objetivo', op: [[0, 'Individuo'], [1, 'Parte'], ['2g', 'Grupo'], ['2h', 'Habitación'], [3, 'Estructura'], [4, 'Límite (sin ritual)']], v: 4 },
      { k: 'x', l: 'Magnitudes extra (tamaño, complejidad, requisitos)', v: 0 }], v => {
      const r = parseInt(v.r, 10), t = parseInt(v.t, 10), x = Math.max(-20, Math.min(40, Math.round(v.x))), m = r + t + x;
      return { base: null, lineas: [linea('Factor de Dificultad:', String(nivelDe(v.b, Math.max(0, m))) + ' (base ' + v.b + ', ' + sg(r) + ' Alcance, ' + sg(t) + ' Objetivo' + (x ? ', ' + sg(x) + ' extra' : '') + '; duración Momentánea).')] };
    }, 'Vale cualquier pregunta que sea un hechizo Intellego no ritual y Momentáneo. Ejemplo del libro (regio oculto): base 3, Toque y Límite = 20. El del Tribunal (base 15, Toque y Grupo de hasta 100 magi) suma en el libro 30; con las magnitudes que enumera sale 35.'),
    calc('Tirada de adivinación (pp. 60-63)', [{ k: 'm', l: 'Modo', op: [['cas', 'Informal (un asalto, con Percepción)'], ['cer', 'Ceremonial (con Inteligencia)']], v: 'cer' },
      { k: 'c', l: 'Percepción o Inteligencia', v: 3 }, { k: 'a', l: 'Adivinación', v: 7 }, { k: 'u', l: 'Aura', v: 5 }, { k: 'f', l: 'Factor de Dificultad', v: 20 },
      { k: 'n', l: 'Informal: presagios oportunos (0 a +5, narrador)', v: 0, min: 0 }, { k: 'fe', l: 'Ceremonial: fenómeno observado (p. 61)', op: USOS },
      { k: 'l', l: 'Ceremonial: bono del libro de Numerología', v: 4, min: 0 }, { k: 's', l: 'Ceremonial: magia simpática', v: 5, min: 0 },
      { k: 'd', l: 'Ceremonial: nivel del efecto del objeto adivinatorio (0 si no hay)', v: 35, min: 0 }, { k: 'p', l: 'Bono de Penetración', v: 0 }], v => {
      const cas = v.m === 'cas', cer = Math.max(BONO[v.fe] || 0, ent(v.l)), mag = Math.ceil(Math.max(0, v.d) / 10);
      const bon = cas ? Math.min(5, ent(v.n)) : cer + ent(v.s) + mag, base = v.c + v.a + v.u + bon;
      return { base: base, pifia: 1, res: t => (t >= v.f ? 'Hay respuesta verdadera. Penetración: ' + (t + v.p - v.f) + '.' : 'No llega al Factor de Dificultad (' + v.f + '): no hay respuesta.'),
        lineas: [linea('Total sin el dado:', base + ' (característica ' + v.c + ' + Adivinación ' + v.a + ' + aura ' + v.u + ' + bonos ' + bon + (cas ? ')' : ': ceremonial ' + cer + ', simpática ' + ent(v.s) + ', objeto ' + mag + ')') + '.'),
          linea('Tiempo:', cas ? 'un asalto.' : 15 * Math.max(1, Math.ceil(v.f / 5)) + ' minutos (15 por cada 5 de Factor de Dificultad).'),
          linea('Penetración:', 'total de la tirada − ' + v.f + (v.p ? ' ' + sg(v.p) + ' de bono' : '') + '.')] };
    }, 'No es abierta como la magia espontánea: se alcanza el Factor de Dificultad o no hay respuesta (se puede usar Confianza). Los horóscopos solo suman si se adivina por astrología. Ejemplo de Numera (p. 62): 3 + 7 + 5 + libro 4 + objeto 4 + simpática 5 = 28; el libro dice 29.')
  ],
  'd-suenos': () => [
    calc('Objeto adivinatorio (Scrying Device, p. 63)', [{ k: 'n', l: 'Nivel del efecto antes de los usos diarios', v: 31, min: 0 }, { k: 'u', l: 'Usos', op: FREC, v: 5 }, { k: 'lt', l: 'Total de Laboratorio', v: 54 }], v => {
      const niv = ent(v.n), fin = niv + Number(v.u), p = v.lt - fin;
      return { base: null, lineas: [linea('Bonificación Mágica:', '+' + Math.ceil(niv / 10) + ' (nivel ÷ 10, hacia arriba; los usos no cuentan).'), linea('Nivel final del efecto:', String(fin)),
        linea('Estaciones para instilarlo:', p > 0 ? Math.max(1, Math.ceil(fin / p)) + ' (' + p + ' puntos por estación).' : 'no se puede: el Total de Laboratorio no supera el nivel.')] };
    }, 'La misma página dice también «+1 por cada 2 magnitudes»; aquí se usa la fórmula. Ejemplo de Notarius: nivel 31 (+4), 24 usos = 36, Total 54: dos estaciones.'),
    calc('Interpretación adivinatoria: cuánto dura (p. 63)', [{ k: 'a', l: 'FD de la 1ª pregunta ceremonial', v: 20, min: 0 }, { k: 'b', l: 'FD de la 2ª (0 si no hay)', v: 0, min: 0 }, { k: 'c', l: 'FD de la 3ª (0 si no hay)', v: 0, min: 0 }], v => {
      const min = 15 * [v.a, v.b, v.c].reduce((s, f) => s + Math.ceil(Math.max(0, f) / 5), 0);
      return { base: null, lineas: [linea('Dormido (sueño propio):', 'al menos ' + min + ' minutos, tras media hora de preparación y hasta despertar solo.'), linea('Hablando (sueño ajeno):', Math.max(60, min) + ' minutos (al menos una hora).')] };
    }, '15 minutos por magnitud de cada pregunta ceremonial; las informales no cuentan. La tirada es la de Adivinación ceremonial.'),
    enlace('La interpretación simbólica y la evocación de sueños (mismas tiradas) están en', '#misterios--oniromancia', 'Los Misterios: Oniromancia')
  ],
  'd-espiritus': () => [
    calc('Alimentar un efecto ritual con un espíritu (p. 65)', [{ k: 'n', l: 'Nivel del efecto ritual (mínimo 20)', v: 25, min: 0 }, { k: 'm', l: 'Poder (Might Score) actual del espíritu', v: 13, min: 0 }], v => {
      const n = Math.max(20, ent(v.n)), coste = Math.ceil(n / 5);
      let m = ent(v.m), usos = 0;
      const puede = m * 2 >= n;
      while (m * 2 >= n) { m -= coste; usos++; }
      return { base: null, lineas: [linea('¿Puede alimentarlo?', puede ? 'Sí (Poder x 2 ≥ nivel).' : 'No: hace falta Poder ' + Math.ceil(n / 2) + '.'),
        linea('Cada uso drena:', coste + ' de Poder, para siempre (nivel ÷ 5, hacia arriba).'), linea('Tras un uso:', puede ? 'Poder ' + (ent(v.m) - coste) + '.' : 'no cambia.'),
        linea('Usos seguidos posibles:', String(usos))] };
    }, 'Ejemplo del libro (báculo de Medica): Poder 27 y dos curaciones de nivel 35 lo dejan en 13; ya no puede con la 35, pero sí una de 25, que lo deja en 8.'),
    calc('Empowering Prison of the Declining Spirit (p. 66)', [{ k: 'm', l: 'Poder del espíritu', v: 24, min: 0 }, { k: 'u', l: 'Usos', op: FREC, v: 2 }], v => {
      const b = 2 * ent(v.m);
      return { base: null, lineas: [linea('Nivel base mínimo:', b + ' (el doble del Poder).'), linea('Nivel final:', String(b + Number(v.u))),
        linea('Alimenta efectos:', 'de nivel hasta ' + ent(v.m) * 2 + ' mientras conserve su Poder (de las Formas que lleve como requisito).')] };
    }, 'Ejemplo del libro: nivel 50 con tres usos al día = base 48 (Poder 24 como máximo) + 2. El texto del encantamiento habla también del «doble del nivel»; aquí se sigue la p. 65: nivel ≤ Poder x 2.')
  ],
  'd-familiar': () => [
    calc('Vincular un familiar espíritu (p. 67)', [{ k: 't', l: 'Técnica', v: 8 }, { k: 'f', l: 'Forma', v: 8 }, { k: 'i', l: 'Inteligencia', v: 2 }, { k: 'mt', l: 'Teoría Mágica', v: 5 },
      { k: 'am', l: 'Modificador del aura para el magus', v: 0 }, { k: 'ae', l: 'Modificador del aura para el espíritu', v: 0 }, { k: 'p', l: 'Poder del espíritu', v: 10, min: 0 }], v => {
      const aura = Math.min(v.am, v.ae), lt = v.t + v.f + v.i + v.mt + aura, niv = ent(v.p) + 25;
      return { base: null, lineas: [linea('Total de Laboratorio:', lt + ' (con el peor modificador de aura: ' + sg(aura) + ').'), linea('Nivel del vínculo:', niv + ' (Poder + 25)' + (lt >= niv ? ': llega.' : ': no llega.')),
        linea('Vis:', Math.ceil(niv / 5) + ' peones de la Técnica o la Forma.'), linea('Características del espíritu:', dec(ent(v.p) / 5) + ' puntos piramidales (Poder ÷ 5) para Inteligencia, Percepción y Comunicación.')] };
    }, 'Los espíritus no tienen Tamaño. Lo demás, como el familiar animal (ArM5, p. 104).'),
    calc('Cordón de Hekate (p. 68)', [{ k: 'h', l: 'Puntuación del cordón de Hekate (bronce)', v: 2, min: 0 }, { k: 'm', l: 'Puntos de Poder que gasta el espíritu (máximo 5)', v: 3, min: 0 }], v => {
      const c = ent(v.h), m = ent(v.m, 5);
      return { base: null, lineas: [linea('Bono a la tirada de Resistencia (también de Fatiga):', '+' + c * m + ' (' + c + ' x ' + m + ').')] };
    }, 'El magus puede además dar al familiar Poder temporal (tanto como la puntuación del vínculo) gastando un nivel de Fatiga. Hermes suma a Sabiduría Enigmática; Isis, a los totales con espíritus.')
  ],
  'd-alma': () => [
    calc('Blending With Substance: incorporar un objeto (p. 69-70)', [{ k: 'a', l: 'Bono 1 del objeto', v: 3, min: 0 }, { k: 'b', l: 'Bono 2 (0 si no hay)', v: 2, min: 0 }, { k: 'c', l: 'Bono 3 (0 si no hay)', v: 2, min: 0 }, { k: 'd', l: 'Bono 4 (0 si no hay)', v: 0, min: 0 }], v => {
      const l = [v.a, v.b, v.c, v.d].map(x => ent(x)).sort((x, y) => y - x), niv = 5 * (l[0] + Math.ceil((l[1] + l[2] + l[3]) / 2));
      return { base: null, lineas: [linea('Nivel del efecto Rego Vim:', niv + ' (5 x (' + l[0] + ' + la mitad de ' + (l[1] + l[2] + l[3]) + ', hacia arriba)), con requisitos Muto, Corpus y la Forma del objeto.'),
        linea('Puntos de Deformación:', niv >= 30 ? '2 (uno por incorporar y otro por ser nivel 30 o más).' : '1.')] };
    }, 'Ejemplos del libro: zafiro (+2, +2, +3) nivel 25; lengua de serpiente (+6, +3) nivel 40. Abrir el alma cuesta 15 peones (Teoría Mágica 8).')
  ],
  'd-fantasma': () => [
    calc('Fantasma viviente: los dos rituales (p. 71)', [{ k: 'o', l: 'Objetivo de la Querencia (Haunt)', op: [[0, 'Círculo'], [2, 'Habitación'], [3, 'Estructura'], [4, 'Límite']], v: 4 }, { k: 's', l: 'Magnitudes extra de tamaño', v: 2, min: 0 },
      { k: 't', l: 'Mejor Técnica', v: 28 }, { k: 'f', l: 'Forma', v: 26 }, { k: 'fo', l: 'Foco Mágico aplicable', chk: true, v: true }, { k: 'n', l: 'Nivel final del ritual Transformation', v: 80 },
      { k: 'fam', l: 'Puntuación del vínculo con un familiar animal (0 si no hay)', v: 0, min: 0 }], v => {
      const tam = 5 * (Number(v.o) + ent(v.s, 40)), lim = v.t + v.f + (v.fo ? Math.min(v.t, v.f) : 0), might = Math.min(v.n, lim) - tam;
      const L = [linea('Bind the Living Ghost:', 'nivel ' + (30 + tam) + ' (30 + ' + tam + ' por el tamaño).'), linea('Límite de transformación:', lim + ' (Técnica + Forma' + (v.fo ? ' + la menor otra vez por el Foco' : '') + ').'),
        linea('Poder (Might) como fantasma:', might > 0 ? might + ' (' + Math.min(v.n, lim) + ' − ' + tam + ').' : 'ninguno: el tamaño se come todo el ritual.')];
      if (v.n < lim) L.push(linea('Ojo:', 'el libro exige que el nivel final del ritual sea al menos el límite (' + lim + ').'));
      if (v.fam > 0) L.push(linea('Familiar animal:', Math.ceil(v.fam / 5) + ' peones de vis más para que le acompañe (vínculo ÷ 5).'));
      return { base: null, lineas: L };
    }, 'Ejemplo de Graculus: Límite +2 magnitudes (nivel 60), Rego 28 y Mentem 26 con Foco (80) y ritual de nivel 80: Poder 50.'),
    calc('Gastar y recuperar el Poder (p. 74)', [{ k: 'm', l: 'Poder actual', v: 35, min: 0 }, { k: 'mx', l: 'Poder máximo (nivel del ritual − tamaño)', v: 50, min: 0 }, { k: 'e', l: 'Espacios nuevos abiertos en el talismán', v: 12, min: 0 },
      { k: 'n', l: 'Nivel del ritual que se repite', v: 80, min: 0 }, { k: 'h', l: 'Nivel de un hechizo que quiere hacer real', v: 20, min: 0 }], v => {
      const act = ent(v.m), usa = Math.max(0, Math.min(ent(v.e), ent(v.mx) - act));
      return { base: null, lineas: [linea('Poder tras el ritual:', act + usa + ' (cada espacio = 1 punto, hasta ' + ent(v.mx) + ').'), linea('Vis:', ent(v.e) + ' peones para abrir los espacios y ' + Math.ceil(ent(v.n) / 5) + ' para el ritual.'),
        linea('Hacer real un hechizo de nivel ' + ent(v.h) + ':', Math.ceil(ent(v.h) / 5) + ' de Poder temporal (1 por magnitud).')] };
    }, 'Cada punto de Poder permanente gastado vale como 1 peón de vis. Ejemplo de Graculus: de 35, con 12 espacios, a 47 (16 peones del ritual).')
  ]
};

export { CALC };
