/* Calculadoras de «The Mysteries, Revised Edition», grupo g (cap. 14 y apéndices, pp. 118-140: cultos, magi inmortales y daimones):
   CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js). Entre paréntesis, la página. */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';
import { conSimple } from './tmcalc_a.js';

const ent = (n, max) => Math.max(0, Math.min(max == null ? 1000 : max, Math.floor(n)));
const vsFd = (fd, ok, mal) => t => (t >= fd ? ok : mal);
const enlace = (antes, href, t) => h('p', { class: 'fh' }, [antes + ' ', h('a', { href: href, text: t }), '.']);

/* un Guion de ejemplo: sus partes [texto, bono, marcada], la Presencia y el Saber del mistagogo y el Nivel Objetivo del ejemplo */
function guion(titulo, partes, pre, saber, obj, nota) {
  const campos = partes.map((p, i) => ({ k: 'x' + i, l: p[0] + ' (+' + p[1] + ')', chk: true, v: p[2] !== false }));
  return calc(titulo, campos.concat([{ k: 'p', l: 'Presencia del mistagogo', v: pre }, { k: 's', l: 'Saber del culto del mistagogo', v: saber, min: 0 }, { k: 'o', l: 'Nivel Objetivo', v: obj }]), v => {
    const b = partes.reduce((s, p, i) => s + (v['x' + i] ? p[1] : 0), 0), tot = v.p + v.s + b;
    return { base: null, lineas: [linea('Bono del Guion:', '+' + b + '.'), linea('Total de Iniciación:', tot + ' contra ' + v.o + (tot >= v.o ? ': éxito.' : ': faltan ' + (v.o - tot) + '.'))] };
  }, nota);
}

const DAIMONS = [['', 'Otro'], [30, 'Chnoubis the Serpent (30)'], [40, 'Gydrytykom the Giant (40)'], ['15h', 'Hipta the Nurse (15)'], ['30l', 'Lasa Vegoia the Matron (30)'], [25, 'Portunes (25)'], ['30o', 'Honos (30)'], [10, 'Pukis (10)'], ['15a', 'Aneirin the Bard (15)'], [35, 'Dietrich von Bern (35)']];
/* p. 135: [nivel de la guía, sanar como (0 leve … 4 muerto), Perdo Corpus, Perdo Mentem] */
const CAMBIOS = [[3, 0, '', 'Quitar un detalle menor de la memoria'], [4, 0, '', 'Quitar un detalle importante o mermar una capacidad mental'], [5, 0, 'Causar una herida leve', ''], [10, 1, '', 'Quitar un recuerdo menor o mermar todas las capacidades'],
  [15, 1, 'Lisiar un miembro', ''], [15, 2, 'Destruir un sentido menor', 'Quitar un recuerdo mayor o las emociones, o enloquecer'], [20, 2, 'Destruir un sentido mayor', ''], [20, 3, 'Herida incapacitante o amputar un miembro', ''], [25, 3, '', 'Dejar una cáscara sin mente'], [30, 4, 'Matar', '']];
const HERIDA = ['herida leve', 'herida media', 'herida grave', 'incapacitante', 'muerto'];

const CALC = {
  'g-mitra': () => [
    calc('Oír un rumor de un culto (p. 118)', [{ k: 'c', l: 'Comunicación', v: 1 }, { k: 's', l: 'Saber de la Orden de Hermes', v: 3, min: 0 }], v => ({ base: v.c + v.s, pifia: 1, res: vsFd(15, 'Ha oído hablar del culto.', 'No sabe nada.'),
      lineas: [linea('Factor de Dificultad:', '15.')] })),
    guion('Guion de un Cuervo (p. 121)', [['Búsqueda (Quest)', 3], ['Una estación de ejercicios', 1], ['Simpatía', 1], ['Siete años como León, a la siguiente Iniciación', 5, false]], 1, 6, 12,
      'Ejemplo: +5; con Presencia +1 y Saber 6 llega a 12 (15 menos 3 por una Ordalía menor).'),
    enlace('La cuenta completa de la Iniciación:', '#misterios-hermeticos--a-mecanica', 'La Iniciación')
  ],
  'g-filosofos': () => [guion('Guion de la Synthemata Hermética (p. 123)', [['Mil y un nombres bajo la luna llena', 1], ['Túnica, corona e incienso (riqueza)', 1], ['Una estación del mistagogo', 3], ['Una estación de trabajo del Iniciado', 1]], 3, 6, 15,
    'El libro dice «sobre +6»; no fija la Presencia ni el Nivel Objetivo (los de aquí son un supuesto: cámbialos).')],
  'g-hermes': () => [guion('Guion de Augurio (ofiomancia) (p. 126)', [['Búsqueda de la arboleda', 3], ['Una estación estudiando las serpientes', 1], ['Sacrificios', 1], ['Ordalía: Study Requirement', 9]], 0, 7, 21,
    'Ejemplo: +14 para un mistagogo con Presencia 0 y Saber 7 que conoce la Virtud (Mayor: 21).')],
  'g-samos': () => [
    guion('Guion de Numerología Hermética (p. 127)', [['Ya probó Artes Liberales y las demás Habilidades', 1], ['Una estación con el mistagogo', 3], ['Ordalía menor: voto', 3], ['Aprendiz formado (15 estaciones)', 6, false]], 1, 7, 15,
      'Ejemplo: +7 con Presencia +1 y Saber 7. El aprendiz (+6, p. 129) puede ser el sacrificio de grados superiores.'),
    calc('Ordalía de los Iniciadores (p. 128)', [{ k: 'p', l: 'Puntuación de Penetración de quien lo usa', v: 2, min: 0 }], v => ({ base: null, lineas: [linea('Bono al lanzar contra el Iniciado:', '+' + 8 * ent(v.p) + ' (8 x Penetración).')] }),
      'Con su mechón, su nombre, su firma y su horóscopo de nacimiento.')
  ],
  'g-gusano': () => [guion('Guion del segundo grado: Spell Binding (p. 130)', [['Una estación copiando textos', 1], ['Prueba en la catacumba', 3], ['Una estación de enseñanza', 3], ['Ofrendas', 1], ['Simpatía', 1]], 0, 6, 15,
    'Ejemplo: +9 con Presencia 0 y Saber 6.')],
  'g-piedra': () => [guion('Guion de Free Expression (p. 132)', [['Presentarse en Pentecostés', 3], ['Ordalía menor: Dutybound', 3], ['Equiparse de caballero', 1]], 1, 4, 12,
    'Ejemplo: +7 con Saber 4 y Presencia positiva; el Nivel Objetivo baja a 12.')],
  'g-inmortales': () => [
    calc('Binding the Immortal Memory: fijar experiencia (pp. 133-134)', [{ k: 'lt', l: 'Total de Laboratorio (Creo Mentem)', v: 90 }, { k: 'x', l: 'Puntos de experiencia ganados', v: 10, min: 0 }], v => {
      const x = ent(v.x), max = Math.max(0, Math.floor(v.lt / 2)), ret = Math.min(x, Math.floor(max / 10));
      return { base: null, lineas: [linea('Nivel para retener todo:', String(10 * x)), linea('Máximo en una estación:', 'nivel ' + max + ' (la mitad del Total).'), linea('Retiene:', ret + ' px (nivel ' + 10 * ret + '); pierde ' + (x - ret) + '.')] };
    }, 'Ejemplo: Total 90, tratado de Calidad 10: nivel 45, retiene 4 px (nivel 40) y pierde 6.'),
    calc('The Immortal’s Grimoire (p. 134)', [{ k: 'n', l: 'Nivel del hechizo', v: 30, min: 0 }, { k: 'lt', l: 'Total de Laboratorio (con el bono de hechizo parecido)', v: 60 }, { k: 'c', l: 'Total de Lanzamiento', v: 40 }, { k: 'p', l: 'Bono de Penetración', v: 0 }], v => {
      const n = ent(v.n);
      return { base: null, lineas: [linea('Nivel del efecto:', String(n)), linea('En una estación:', v.lt >= 2 * n ? 'sí.' : 'no llega (hace falta Total ' + 2 * n + '): usa el proceso por estaciones.'), linea('Penetración al lanzarlo:', String(v.c - n + v.p))] };
    }, 'Se lanza como siempre, sin límite de usos.'),
    calc('Reaprender para un hechizo de varias estaciones (p. 134)', [{ k: 'i', l: 'Inteligencia', v: 3 }, { k: 'mt', l: 'Teoría Mágica', v: 8 }, { k: 'n', l: 'Nivel del hechizo', v: 40, min: 0 }, { k: 'r', l: 'Modificador de Riesgo si experimenta', v: 0, min: 0 }], v => {
      const fd = 6 + Math.ceil(ent(v.n) / 5);
      return { base: v.i + v.mt, pifia: 1 + ent(v.r, 10), res: vsFd(fd, 'Coincide: se puede seguir la inversión.', 'No coincide: lo nota y abandona la estación.'),
        lineas: [linea('Factor de Dificultad:', fd + ' (6 + magnitud).'), linea('Con pifia:', 'no lo nota; por cada cero, tirada de Modified o Side Effect (ArM5, p. 109) sobre un efecto del talismán.')] };
    }),
    conSimple(calc('Heridas de un inmortal (p. 135)', [{ k: 'dd', l: 'Dado simple', v: 5, min: 0 }, { k: 's', l: 'Resistencia', v: 2 }, { k: 'm', l: 'Cirugía o Medicina de quien le cuida', v: 0, min: 0 }, { k: 'a', l: 'Ayuda mágica', v: 0 }, { k: 'b', l: 'Semanas estable (+3 cada una)', v: 0, min: 0 }], v => {
      const b = v.s + ent(v.m) + v.a + 3 * ent(v.b, 20), d = n => (n - b <= 1 ? 'seguro' : n - b > 10 ? 'no llega con un dado simple' : 'dado ' + (n - b) + ' o más');
      const t = b + ent(v.dd, 10), r = n => d(n) + (t >= n ? ' → mejora' : ' → sigue igual (+3 las siguientes)');
      return { base: null, lineas: [linea('Total de Recuperación:', t + ' (' + b + ' + dado ' + ent(v.dd, 10) + ').'), linea('Incapacitado → grave (9+, al amanecer y al ocaso):', d(9) + (t >= 9 ? ' → pasa a grave' : ' → estable pero incapacitado')),
        linea('Leve (10+):', r(10)), linea('Media (12+):', r(12)), linea('Grave (15+):', r(15))] };
    }, 'Se tira un dado simple (sin pifias) una vez por semana y las heridas nunca empeoran; en una estación desaparecen todas.'), 'Dado simple', 'Recuperación de un inmortal'),
    calc('Cambios mentales y corporales: sanar como (p. 135)', [{ k: 'e', l: 'Efecto', op: CAMBIOS.map((c, i) => [i, c[0] + ': ' + [c[2], c[3]].filter(Boolean).join(' / ')]), v: 5 }], v => {
      const c = CAMBIOS[Number(v.e)] || CAMBIOS[0];
      return { base: null, lineas: [linea('Se recupera como:', HERIDA[c[1]] + ' (nivel de la guía ' + c[0] + ').')] };
    }),
    calc('Llevarse al familiar animal (p. 134)', [{ k: 'f', l: 'Puntuación del vínculo', v: 15, min: 0 }], v => ({ base: null, lineas: [linea('Vis extra en el rito:', Math.ceil(ent(v.f) / 5) + ' peones (vínculo ÷ 5). Un familiar espíritu no paga nada.')] }))
  ],
  'g-daimones': () => [
    calc('Invoke the Pact of (Daimon) (pp. 80-81, 137-140)', [{ k: 'd', l: 'Daimon', op: DAIMONS, v: 30 }, { k: 'm', l: 'Poder (si es «Otro»)', v: 20, min: 0 }, { k: 'n', l: 'Nivel del ritual', v: 50, min: 0 }], v => {
      const m = v.d ? parseInt(v.d, 10) : ent(v.m), pt = ent(v.n) - m;
      return { base: null, lineas: [linea('Poder del Daimon:', String(m)), linea('Puntos por lanzamiento:', pt > 0 ? pt + ' (nivel − Poder).' : 'ninguno: el nivel debe superar el Poder.'),
        linea('Lanzamientos:', pt > 0 ? Math.max(1, Math.ceil(m / pt)) + ' (con nivel ' + 2 * m + ' basta uno).' : '—'), linea('Vis del vínculo como familiar:', Math.ceil(m / 5) + ' peones.')] };
    }, 'En cada lanzamiento hay que superar su Resistencia Mágica. Sin Teúrgia Hermética los puntos no se acumulan.')
  ]
};

export { CALC };
