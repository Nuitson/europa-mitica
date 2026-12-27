/* Calculadoras de «Magia Limítrofe» (HMRE), grupo b (cap. 3, brujas rurales, pp. 38-61): CALC[id de pestaña] = () => [nodos]. La Luna de Bruja ya se tira en la ficha (crepusculoslim.js). */
import { calc, dec, linea } from './tradiciones.js';
import { ent, info, tira } from './hmcalc_a.js';

const MALD = [[9, 'Enfermedad (herida media): 9'], [9, 'Aborto espontáneo: 9'], [12, 'Envejecimiento: 12'], [12, 'Emoción: 12'], [15, 'Lengua: 15'], [15, 'Parálisis: 15'], [18, 'Bestia: 18'], [18, 'Reducción: 18']].map((m, i) => [i, m[1], m[0]]);
// sanar: [factor, herida o fatiga, peones]
const SANAR = [[6, 'Herida leve', 3], [9, 'Herida media', 4], [12, 'Herida grave', 5], [15, 'Incapacitado', 6], [6, 'Fatigado', 1], [9, 'Cansado', 2], [12, 'Extenuado', 3], [15, 'Inconsciente', 4]].map((s, i) => [i, s[1] + ': ' + s[0] + ', ' + s[2] + ' p.', s]);
const de = (L, i) => L[Number(i)][2];

export const CALC = {
  'b-brujas': () => [
    calc('Experiencia de una bruja rural (pp. 39-40)', [{ k: 'b', l: 'Veces «bien entrenada» (+50)', v: 0, min: 0 }, { k: 'm', l: 'Mal entrenada (−50)', chk: true }, { k: 'a', l: 'Años después del aprendizaje', v: 5, min: 0 }, { k: 'l', l: 'Estaciones de cocina en total', v: 0, min: 0 },
      { k: 'r', l: 'Fortuna', op: [[2, 'Normal (2 estaciones de cocina al año)'], [3, 'Rica (3)'], [1, 'Pobre (1)']], v: 2 }], v => {
      const a = ent(v.a), l = ent(v.l), max = a * Number(v.r);
      return info([linea('Aprendizaje:', String(Math.max(0, 200 + 50 * ent(v.b) - (v.m ? 50 : 0))) + ' puntos.'), linea('Después:', Math.max(0, 15 * a - 10 * Math.min(l, max)) + ' puntos (15 al año, −10 por estación de cocina).' + (l > max ? ' Solo caben ' + max + ' estaciones.' : ''))]);
    }, 'Rico y Pobre cambian además la experiencia anual (manual básico).'),
  ],
  'b-magia': () => [
    calc('Lanzamiento de bruja (pp. 42-43)', [{ k: 'c', l: 'Característica del poder', v: 1 }, { k: 'h', l: 'Habilidad Sobrenatural', v: 3, min: 0 }, { k: 'a', l: 'Aura', v: 0 }, { k: 'vis', l: 'Peones de vis (con el Don)', v: 0, min: 0 }, { k: 'x', l: 'Peones que ya cuesta el efecto', v: 0, min: 0 },
      { k: 'f', l: 'Niveles de Fatiga (Magia amplificada, +5)', v: 0, min: 0 }, { k: 'fd', l: 'Factor de Dificultad', v: 9, min: 0 }, { k: 'p', l: 'Bono de Penetración', v: 0, min: 0 }], v => {
      const max = ent(v.h) + ent(v.x), vis = Math.min(ent(v.vis), max), base = v.c + v.h + v.a + vis + 5 * ent(v.f);
      return { base, pifia: 1, res: t => (t >= v.fd ? 'Funciona. Penetración: ' + dec(t + v.p - v.fd) + '.' : 'No funciona.'),
        lineas: [linea('Sin el dado:', dec(base) + ' contra ' + v.fd + '.'), linea('Magnitud y nivel equivalente:', ent(v.h) + ' y ' + 5 * ent(v.h) + '.'), v.vis > max ? linea('Vis:', 'como mucho ' + max + ' (Habilidad + coste).') : null].filter(Boolean) };
    }, 'Una pifia da 1 Punto de Informidad por cada 0 y el efecto se descontrola.'),
    calc('Sanar (pp. 43-44)', [{ k: 's', l: 'Qué cura', op: SANAR, v: 0 }, { k: 'c', l: 'Vitalidad', v: 1 }, { k: 'h', l: 'Sanar', v: 3, min: 0 }, { k: 'a', l: 'Aura', v: 0 }, { k: 'p', l: 'Bono de Penetración', v: 0, min: 0 }], v => {
      const [fd, , p] = de(SANAR, v.s), base = v.c + v.h + v.a + p;
      return tira(base, fd, 'Cura (si penetra la Resistencia Mágica).', 'No cura.', [linea('Cuesta:', p + ' peones de vis Corpus (Animal en animales); sin ellos no hay efecto.'), linea('Penetración:', 'total − ' + fd + ' + ' + ent(v.p) + '.')]);
    }, 'El Total incluye +1 por cada peón gastado. No restaura fatiga a un Inconsciente (la tabla del libro lo lista).'),
    calc('Maldición (pp. 42-43)', [{ k: 'm', l: 'Maldición', op: MALD, v: 0 }, { k: 'c', l: 'Destreza', v: 1 }, { k: 'h', l: 'Maldición', v: 3, min: 0 }, { k: 'a', l: 'Aura', v: 0 }, { k: 'vis', l: 'Peones de vis', v: 0, min: 0 }], v => {
      const fd = de(MALD, v.m), base = v.c + v.h + v.a + Math.min(ent(v.vis), ent(v.h));
      return tira(base, fd, 'La maldición prende (penetrando durante toda la preparación).', 'Falla.');
    }, 'Fetiche: una estación de cocina y Conexión Arcana.'),
  ],
  'b-cocina': () => [
    calc('Total de Laboratorio de cocina (pp. 45-46)', [{ k: 'h', l: 'Habilidad Sobrenatural (si la hay)', v: 5, min: 0 }, { k: 'i', l: 'Inteligencia', v: 1 }, { k: 't', l: 'Teoría Mágica Bruja Rural', v: 4, min: 0 }, { k: 'a', l: 'Aura', v: 3 },
      { k: 'fi', l: 'Familiar: Inteligencia', v: 0 }, { k: 'ft', l: 'Familiar: Teoría Mágica Bruja Rural', v: 0, min: 0 }], v => {
      const fam = v.fi + ent(v.ft), sin = v.i + v.t + v.a + fam, con = sin + v.h;
      return info([linea('Total de Laboratorio:', con + ' (sin Habilidad, ' + sin + ').'), linea('Extraer vis Vim:', Math.max(0, Math.ceil(sin / 10)) + (Math.ceil(sin / 10) === 1 ? ' peón.' : ' peones.')), linea('Fijar una Conexión Arcana:', 'de semanas a ' + Math.max(0, sin) + ' meses, o de meses a ' + Math.max(0, sin) + ' años (1 peón Vim).'),
        linea('Vis por estación:', 'hasta ' + 2 * ent(v.t) + ' peones (' + 4 * ent(v.t) + ' con Pociones concentradas).')]);
    }, 'Experimentar suma dado simple + riesgo (manual básico).'),
    calc('Destilar pociones (pp. 46-47)', [{ k: 'p', l: 'Total de Laboratorio (Potencia)', v: 13 }, { k: 't', l: 'Teoría Mágica Bruja Rural', v: 4, min: 0 }, { k: 'x', l: 'Nivel del texto de laboratorio (0: sin él)', v: 0, min: 0 }, { k: 'e', l: 'Peones que cuesta el efecto', v: 3, min: 0 },
      { k: 'c', l: 'Pociones concentradas', chk: true }, { k: 'n', l: 'Dosis que quiere', v: 4, min: 0 }], v => {
      const max = ent(v.t) + ent(v.x), tope = (v.c ? 4 : 2) * ent(v.t), e = ent(v.e), n = Math.max(0, Math.min(ent(v.n), max, tope - e)), usa = Math.ceil(Math.max(0, v.p) / 5);
      return info([linea('Dosis:', n + ' de ' + max + ' posibles; cuestan ' + (n ? n + e : 0) + ' de ' + tope + ' peones que puede usar.'), linea('Si imita una Habilidad:', 'la usa a ' + usa + ' (Potencia / 5); Empatía, Clarividencia y Cambiaformas duran ' + Math.max(0, v.p) + ' días.')]);
    }, 'Ejemplo p. 47: Potencia 13, Teoría 4: 4 dosis por 7 peones; con su texto (nivel 4), 5 dosis por 8.'),
    calc('Beber una poción (p. 47)', [{ k: 'p', l: 'Potencia', v: 13 }, { k: 'fd', l: 'Factor del efecto', v: 6, min: 0 }], v =>
      tira(v.p, v.fd, 'Hace efecto (si penetra la Resistencia Mágica de quien bebe).', 'No hace efecto.'), 'Sin aura ni bono de Penetración. Las maldiciones en poción: el libro cita 18 en su ejemplo de Bestia.'),
    calc('Investigar una poción (p. 47)', [{ k: 'i', l: 'Inteligencia', v: 1 }, { k: 't', l: 'Teoría Mágica Bruja Rural', v: 4, min: 0 }], v => tira(v.i + v.t, 9, 'Averigua su Potencia y su efecto.', 'No lo averigua.')),
    calc('Vincular un familiar (pp. 49-50)', [{ k: 't', l: 'Total de Laboratorio de Empatía animal', v: 10 }, { k: 's', l: 'Tamaño del animal', v: -3 }, { k: 'p', l: 'Poder Mágico del animal', v: 0, min: 0 }], v => {
      const fd = 10 + v.s + ent(v.p);
      return info([linea('Total de Vinculación:', String(fd)), linea('Resultado:', v.t > fd ? 'lo vincula (una estación).' : 'no lo supera: faltan ' + (fd - v.t + 1) + '.')]);
    }),
    calc('Seguir en el trance del familiar ante una distracción (p. 50)', [{ k: 'v', l: 'Vitalidad', v: 1 }, { k: 'c', l: 'Concentración', v: 2, min: 0 }], v => tira(v.v + v.c, 9, 'Sigue en trance.', 'Sale del trance.'), 'Entrar en el trance es Empatía animal contra 6. La Luna de Bruja se tira en la ficha, en «Reglas varias».'),
  ],
  'b-aquelarres': () => [
    calc('Total de Iniciación de bruja (pp. 49-52)', [{ k: 'p', l: 'Presencia del Mistagogo', v: 2 }, { k: 't', l: 'Teoría Mágica Bruja Rural del Mistagogo', v: 4, min: 0 },
      { k: 'g', l: 'Guion', op: [['0', 'Rima de la bestia (15, +6)'], ['1', 'Dardos venenosos (21, +10)'], ['2', 'Sentido del lugar (15, +6)'], ['3', 'Sin atar por la tierra (15, +6)'], ['4', 'Manos de la vida (21, +10)'], ['5', 'El ojo del diablo (15, +7)'], ['6', 'Segunda vida (21, +13)']] },
      { k: 'm', l: 'El Mistagogo no conoce el poder', op: [[0, 'Lo conoce'], [3, 'No: Virtud Menor (+3 al factor)'], [9, 'No: Virtud Mayor (+9)']] }, { k: 's', l: 'Brujas que asisten en el sabbat', v: 0, min: 0 }, { k: 'a', l: 'Aura del sabbat', v: 3, min: 0 }], v => {
      const [fd, bono] = [[15, 6], [21, 10], [15, 6], [15, 6], [21, 10], [15, 7], [21, 13]][Number(v.g)], s = Math.min(ent(v.s), ent(v.a)), t = v.p + v.t + bono + s, obj = fd + Number(v.m);
      return info([linea('Total:', t + ' (Presencia + Teoría + Guion ' + bono + ' + sabbat ' + s + ').'), linea('Factor:', obj + (t > obj ? ': la iniciación sale bien.' : t === obj ? ': lo iguala; la p. 15 pide excederlo.' : ': no llega.'))]);
    }, 'Asistentes: como mucho el aura mágica del lugar.'),
    calc('Sabbat: Apertura y destilado (p. 52)', [{ k: 'i', l: 'Inteligencia', v: 2 }, { k: 't', l: 'Teoría Mágica Bruja Rural', v: 4, min: 0 }, { k: 'd', l: 'Asistentes con el Don (Apertura)', v: 2, min: 0 }, { k: 'p', l: 'Potencia del destilado', v: 13 }, { k: 'b', l: 'Brujas que asisten (destilado)', v: 2, min: 0 }, { k: 'a', l: 'Aura del sabbat', v: 3, min: 0 }], v => {
      const a = ent(v.a);
      return info([linea('Total de Apertura:', String(v.i + v.t + Math.min(ent(v.d), a)) + ' (compáralo en «Reglas comunes»).'), linea('Potencia del destilado:', String(v.p + Math.min(ent(v.b), a)))]);
    }),
    calc('Poder del aquelarre (p. 53)', [{ k: 'pc', l: 'Puntos de Construcción', v: 143, min: 0 }], v => info([linea('Nivel:', v.pc >= 600 ? 'legendario.' : v.pc >= 300 ? 'alto.' : v.pc >= 150 ? 'medio.' : 'bajo.')]), 'Cada Guion cuesta tantos puntos como su bono.'),
  ],
};
