/* Calculadoras de «Magia Limítrofe» (HMRE), grupo c (cap. 4, gruagachan, pp. 62-88): CALC[id de pestaña] = () => [nodos]. La Transmutación ya se tira en la ficha (crepusculoslim.js). */
import { calc, dec, linea, sg } from './tradiciones.js';
import { ent, nivelDe, info, tira } from './hmcalc_a.js';

const resultado = (t, n) => (t >= n ? 'Sale sin Fatiga.' : n - t <= 10 ? 'Sale, pero pierde 1 nivel de Fatiga.' : 'Falla y pierde 1 nivel de Fatiga.');
const GEAS = [['4', 'Amplia'], ['2', 'General'], ['1', 'Específica']], LIMITE = [['1', 'Amplia'], ['2', 'General'], ['4', 'Específica']];
const GUION = [['Llamar al fetch', 13, 15, 18], ['Extraer el alma', 22, 21, 30], ['Técnica Dar (sin el Don)', 17, 21], ['Técnica Tomar (sin el Don)', 17, 21], ['Forma Bendición, Maldición, Transformación o Visión (sin el Don)', 11, 15]].map((g, i) => [i, g[0], g]);

export const CALC = {
  'c-gruagachan': () => [
    calc('Aprendizaje gruagach (pp. 62-64)', [{ k: 'd', l: 'Con el Don', chk: true }, { k: 'a', l: 'Años sin el Don (3 a 5)', v: 4, min: 0 }, { k: 'b', l: 'Veces «bien entrenado»', v: 0, min: 0 }, { k: 'm', l: 'Veces «pobremente entrenado»', v: 0, min: 0 }], v => {
      const a = ent(v.a), x = ent(v.b) - ent(v.m), px = (v.d ? 160 : 16 * a) + 50 * x, nv = (v.d ? 80 : 8 * a) + 25 * x;
      return info([linea('Experiencia:', Math.max(0, px) + ' puntos.'), linea('Niveles de hechizo:', String(Math.max(0, nv))), px <= 0 ? linea('Aviso:', 'el Defecto no puede dejar la experiencia en 0.') : null].filter(Boolean));
    }),
    calc('Picto y máximo de las Artes (p. 63)', [{ k: 'p', l: 'Picto', v: 2, min: 0 }], v => info([linea('Las Artes llegan como mucho a:', v.p >= 4 ? 'sin límite.' : String([0, 5, 15, 30][ent(v.p)]) + '.')])),
    calc('Alma Externa: redistribuir una herida (p. 64)', [{ k: 'v', l: 'Vitalidad', v: 2 }, { k: 'p', l: 'Picto', v: 3, min: 0 }], v => tira(v.v + v.p, 9, 'No gana Informidad.', 'Gana 1 Punto de Informidad.'), 'Una tirada por cada herida redistribuida.'),
  ],
  'c-magia': () => [
    calc('Lanzar un hechizo gruagach (pp. 66-68)', [{ k: 'm', l: 'Modo', op: [['f', 'Formulaico'], ['e', 'Espontáneo (÷ 2)']] }, { k: 't', l: 'Técnica', v: 3, min: 0 }, { k: 'f', l: 'Forma', v: 8, min: 0 }, { k: 'v', l: 'Vitalidad', v: 1 }, { k: 'a', l: 'Aura', v: 0 },
      { k: 'c', l: 'Magia de Cailleach (espontáneo)', chk: true }, { k: 'n', l: 'Nivel del hechizo', v: 15, min: 0 }], v => {
      const e = v.m === 'e', base = v.t + v.f + v.v + v.a + (e && v.c ? Math.min(v.t, v.f) : 0), n = ent(v.n);
      return { base, pifia: 1, res: t => (e ? 'Nivel que alcanza: ' + dec(t / 2) + '. Pierde Fatiga.' : resultado(t, n) + (t >= n - 10 ? ' Penetración sin bono: ' + dec(t - n) + '.' : '')),
        lineas: [linea('Sin el dado:', dec(base) + (e ? ' (luego ÷ 2).' : ' contra ' + n + '.'))] };
    }, 'El libro dice «+ Dado» en el formulaico sin decir cuál; el botón tira el de estrés.'),
    calc('Variar Alcance, Duración u Objetivo (p. 68)', [{ k: 'o', l: 'Nivel del hechizo conocido', v: 15, min: 0 }, { k: 'n', l: 'Nivel nuevo', v: 25, min: 0 }, { k: 'f', l: 'Flexibilidad', op: [[10, 'Normal: 10 niveles'], [15, 'Flexible: 15'], [5, 'Inflexible: 5']], v: 10 }, { k: 'm', l: 'Puntuación de maestría (Lanzamiento flexible)', v: 0, min: 0 }], v => {
      const max = Number(v.f) + ent(v.m), d = Math.abs(v.n - v.o);
      return info([linea('Resultado:', d <= max ? 'puede (cambia ' + d + ' de ' + max + ' niveles). Se tira contra ' + v.n + '.' : 'no puede: cambia ' + d + ' y llega a ' + max + '.')]);
    }),
    calc('Total de Laboratorio y tatuajes (pp. 68-69)', [{ k: 't', l: 'Técnica', v: 2, min: 0 }, { k: 'f', l: 'Forma', v: 14, min: 0 }, { k: 'i', l: 'Inteligencia', v: 2 }, { k: 'p', l: 'Picto', v: 3, min: 0 }, { k: 'a', l: 'Aura', v: 3 },
      { k: 's', l: 'Bono por hechizo similar', v: 5, min: 0 }, { k: 'b', l: 'Bono de Forma del animal', v: 4, min: 0 }, { k: 'd', l: 'Magia del tatuaje débil (÷ 2)', chk: true }, { k: 'n', l: 'Nivel del efecto', v: 15, min: 0 }], v => {
      const lab = v.t + v.f + v.i + v.p + v.a, forma = Math.min(ent(v.b), ent(v.p)), tot = (lab + ent(v.s) + forma) / (v.d ? 2 : 1), max = Math.floor(tot / 2);
      return info([linea('Total de Laboratorio:', String(lab)), linea('Para el tatuaje:', dec(tot) + ' (bono de Forma +' + forma + ', limitado por Picto).'),
        linea('Encantamiento menor:', ent(v.n) <= max ? 'cabe (máximo nivel ' + max + '; sobran ' + (max - ent(v.n)) + ').' : 'no cabe: máximo nivel ' + max + '.'), linea('Extraer vis Vim (Dar Visión):', dec(Math.max(0, lab / 10)) + ' peones.'), linea('Vis que puede usar por estación:', 2 * ent(v.p) + ' peones.')]);
    }, 'Ejemplo de Domhnall (p. 69): 24, +5 y +3 = 32; efecto de hasta 16. El máximo de la mitad del Total es la regla del encantamiento menor del manual básico.'),
    calc('Tamaño y coste de un tatuaje (p. 68)', [{ k: 'z', l: 'Zona', op: [[1, 'Como una oreja'], [2, 'Palma o frente'], [3, 'Extremidad o cuero cabelludo'], [4, 'Torso, por delante o por detrás']] }, { k: 'c', l: 'Peones de vis habituales', v: 2, min: 0 }, { k: 'd', l: 'Dominio del tatuaje', chk: true }, { k: 'p', l: 'Picto', v: 3, min: 0 }], v => {
      const c = ent(v.c);
      return info([linea('Material base:', 2 * Number(v.z) + ' (2 × ' + v.z + ').'), linea('Coste:', (v.d ? Math.max(Math.ceil(c / 2), c - ent(v.p)) : c) + ' peones.')]);
    }),
  ],
  'c-defensas': () => [
    calc('Total de Iniciación gruagach (pp. 69-71)', [{ k: 'g', l: 'Guion', op: GUION, v: 0 }, { k: 'p', l: 'Presencia', v: 2 }, { k: 'c', l: 'Conocimiento Gruagach', v: 4, min: 0 }, { k: 'auto', l: 'Autoiniciación (factor más alto)', chk: true }], v => {
      const [, bono, fd, solo] = GUION[Number(v.g)][2], obj = v.auto ? solo : fd, t = v.p + v.c + bono;
      if (obj == null) return info([linea('No puede:', 'sin el Don no hay autoiniciación.')]);
      return info([linea('Total:', t + ' (Guion +' + bono + ').'), linea('Factor:', obj + (t > obj ? ': éxito.' : t === obj ? ': lo iguala; la p. 15 pide excederlo.' : ': faltan ' + (obj - t) + '.'))]);
    }, 'Puntuaciones del Mistagogo, o las propias al autoiniciarse.'),
    calc('Ritual: tres pruebas seguidas de Concentración (pp. 69-71)', [{ k: 'v', l: 'Vitalidad', v: 2 }, { k: 'c', l: 'Concentración', v: 3, min: 0 }, { k: 'x', l: 'Modificador por carencia', v: 0 }], v => tira(v.v + v.c + v.x, 9, 'Supera este intento (hacen falta tres seguidos).', 'Falla este intento.'), 'Fetch y Visión. Cada intento, seis horas.'),
    calc('Nivel según las prohibiciones (p. 72)', [{ k: 'n', l: 'Nivel sin la duración Geas o Límite', v: 10, min: 0 }, { k: 'g', l: 'Geas (disparo)', op: [['0', 'Sin geas'], ...GEAS] }, { k: 'l', l: 'Límite (cómo se levanta)', op: LIMITE, v: '2' }], v => {
      const m = Math.max(Number(v.g), Number(v.l));
      return info([linea('Nivel del hechizo:', nivelDe(ent(v.n, 0, 1000), m) + ' (+' + m + (m === 1 ? ' magnitud' : ' magnitudes') + ': solo la mayor).')]);
    }, 'El ejemplo del libro dice que un geas amplio (+4) sube «+2 magnitudes»; con la tabla son +4.'),
  ],
  'c-guias': () => [
    calc('Resistir un geas o una maldición (pp. 72-78)', [{ k: 'v', l: 'Vitalidad', v: 1 }, { k: 'j', l: 'Justicia poética', op: [[-6, '−6: perfectamente apropiados'], [-3, '−3: apropiados'], [0, '0: uno solo levemente apropiado'], [3, '+3: ambos levemente inapropiados'], [6, '+6: uno inapropiado'], [9, '+9: ambos inapropiados']], v: 0 },
      { k: 'r', l: 'Rasgo de Personalidad (Tomar Transformación)', v: 0 }], v => tira(v.v + Number(v.j) + v.r, 9, 'Resiste.', 'Le afecta.'), 'Rasgo: en positivo si ayuda a resistir, en negativo si lo facilita (p. 76: Valiente +3 contra ratón, factor efectivo 6).'),
    calc('Averiguar o quitar un hechizo (pp. 76-78)', [{ k: 't', l: 'Qué hace', op: [['pre', 'Preguntar a la maldición (igualar el nivel)'], ['qui', 'Quitar maldición o transformación ajena (el doble)'], ['mio', 'Quitar la propia (igualar)']] }, { k: 'g', l: 'Nivel del hechizo gruagach', v: 20, min: 0 }, { k: 'n', l: 'Nivel del hechizo a afectar', v: 15, min: 0 }, { k: 'h', l: 'Es una Habilidad Sobrenatural (nivel = puntuación × 5)', chk: true }], v => {
      const n = ent(v.n) * (v.h ? 5 : 1), fd = v.t === 'qui' ? 2 * n : n;
      return tira(ent(v.g), fd, v.t === 'pre' ? 'Sabe quién la lanzó, su nivel, duración y límite.' : 'Lo quita.', 'No lo consigue.');
    }),
    calc('Notar que alguien no es quien parece (p. 77)', [{ k: 'p', l: 'Percepción', v: 1 }, { k: 'f', l: 'Familiaridad', op: [[0, 'Desconocido'], [1, 'Conocido casual (+1)'], [3, 'Amigo cercano (+3)'], [6, 'Familiar o amante (+6)']] }], v => tira(v.p + Number(v.f), 6, 'Nota algo raro.', 'No nota nada.'), '«Piel del doppelgänger». La Transmutación se tira en la ficha, en «Reglas varias».'),
  ],
};
