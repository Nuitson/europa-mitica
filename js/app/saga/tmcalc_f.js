/* Calculadoras de «The Mysteries, Revised Edition», grupo f (caps. 12-13, pp. 102-117: magia de sueños y magia mercuriana):
   CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js). Entre paréntesis, la página. */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';

const ent = (n, max) => Math.max(0, Math.min(max == null ? 1000 : max, Math.floor(n)));
const nivelDe = (base, m) => { let l = base; for (let i = 0; i < m; i++) l = l < 5 ? l + 1 : l + 5; return l; };
const enlace = (antes, href, t) => h('p', { class: 'fh' }, [antes + ' ', h('a', { href: href, text: t }), '.']);
const ALC = [['0', 'Personal'], ['1', 'Toque'], ['2', 'Voz'], ['3', 'Vista'], ['4', 'Conexión Arcana']];

const CALC = {
  'f-sueno': () => [
    calc('Muto Mentem de sueño (pp. 103-105)', [{ k: 'g', l: 'Guía', op: [[15, '15: tu sueño, con tu espíritu dentro'], [20, '20: el sueño de otro, contigo'], [25, '25: el sueño de uno, con el espíritu de otro'], [30, '30: el sueño de uno, con un grupo']], v: 30 },
      { k: 'r', l: 'Alcance (al soñador o a los viajeros)', op: ALC, v: '1' }, { k: 'x', l: 'Guía 30: magnitudes añadidas para más espíritus', v: 0, min: 0 }], v => {
      const g = Number(v.g), x = g === 30 ? ent(v.x, 6) : 0, niv = nivelDe(g, Number(v.r) + 1 + x);
      return { base: null, lineas: [linea('Nivel del hechizo:', niv + ' (' + g + ', Alcance +' + v.r + ', Duración Sueño +1' + (x ? ', tamaño +' + x : '') + ').'), ...(g === 30 ? [linea('Espíritus:', 'hasta ' + (10 * Math.pow(10, x)).toLocaleString('es-ES') + '.')] : [])] };
    }, 'Duración Sueño = Concentración; Objetivo Sueño = Individuo (solo Mentem). Requisito Intellego. Ejemplos: Lucid Dreamer 20, Path to Lemnos 30, Road to Lemnos 40.'),
    calc('Parma y Resistencia Mágica del viajero (p. 103)', [{ k: 'im', l: 'Imaginem', v: 20, min: 0 }, { k: 'p', l: 'Parma Magica', v: 3, min: 0 }, { k: 'a', l: 'Aura del sueño', v: 0 }, { k: 'dos', l: 'Extiende la Parma a cuerpo y espíritu (−3)', chk: true }], v => {
      const p = Math.max(0, ent(v.p) - (v.dos ? 3 : 0));
      return { base: null, lineas: [linea('Parma efectiva:', String(p)), linea('Resistencia Mágica en el sueño:', String(ent(v.im) + 5 * p + v.a) + ' (Imaginem sustituye a todas las Formas).')] };
    }, 'El viajero espiritual lanza cualquier hechizo con su Imaginem. El aura del cuerpo no cuenta; la del sueño, según el escenario.')
  ],
  'f-viajar': () => [
    calc('Heridas en el sueño (p. 106)', [{ k: 'l', l: 'Heridas leves (ya sufridas y esta)', v: 0, min: 0 }, { k: 'm', l: 'Medias', v: 2, min: 0 }, { k: 'g', l: 'Graves', v: 0, min: 0 }, { k: 'i', l: 'Esta herida es incapacitante', chk: true },
      { k: 's', l: 'Resistencia', v: 2 }, { k: 'x', l: 'Virtudes y Defectos (dolor, voluntad)', v: 3 }], v => {
      const fd = v.i ? 9 : ent(v.l) + 3 * ent(v.m) + 5 * ent(v.g), base = v.s + v.x;
      return { base: base, pifia: 1, res: t => (t >= fd ? (v.i ? 'No sale del sueño, pero queda incapacitado.' : 'Aguanta: sigue en el sueño.') : 'Despierta por el golpe: sale del sueño.'),
        lineas: [linea('Factor de Dificultad:', fd + (v.i ? ' (herida incapacitante).' : ' (penalizador total: leve 1, media 3, grave 5).')), linea('Total sin el dado:', String(base))] };
    }, 'Los penalizadores de heridas anteriores hacen más difícil la siguiente. Ejemplo de Morphea: dos medias, FD 3 y luego 6; con Resistencia 2 y Voluntad +3, 7 y 5 en el dado bastan.'),
    calc('Combate de espíritus en el sueño (p. 106-107)', [{ k: 'd', l: 'Resultado del dado', v: 9, min: 0 }, { k: 's', l: 'Resistencia del lanzador', v: 2 }, { k: 't', l: 'Técnica', v: 20 }, { k: 'f', l: 'Imaginem del lanzador', v: 20 }, { k: 'a', l: 'Aura del sueño', v: 2 },
      { k: 'n', l: 'Nivel del hechizo', v: 10, min: 0 }, { k: 'pen', l: 'Penetración', v: 3 }, { k: 'ri', l: 'Imaginem del objetivo', v: 20 }, { k: 'rp', l: 'Parma del objetivo', v: 3, min: 0 }], v => {
      const tot = ent(v.d) + v.s + v.t + v.f + v.a, p = tot - ent(v.n) + v.pen, rm = v.ri + 5 * ent(v.rp) + v.a;
      return { base: null, lineas: [linea('Total de Lanzamiento:', String(tot)), linea('Total de Penetración:', String(p)), linea('Resistencia Mágica del objetivo:', String(rm)),
        linea('Resultado:', p > rm ? 'penetra. Si reduce Poder (como Demon’s Eternal Oblivion), baja su Imaginem en el nivel del hechizo; a 0 sale del sueño.' : 'no penetra.')] };
    }, 'Los ataques Mentem y Vim contra un viajero se perciben como Imaginem. Ejemplo: el diabolista 53, Penetración 46 contra 37; Morphea (dado 7, Imaginem 10) 41, Penetración 34 contra 37.'),
    enlace('Detectar viajeros (Percepción + Atención, FD 9) y remodelar el sueño (Inteligencia, FD 9) son iguales en', '#misterios--onirica', 'Los Misterios: Magia Onírica')
  ],
  'f-grimorio': () => [
    calc('Dar sustancia a un objeto del sueño con Creo Imaginem (pp. 108-109)', [{ k: 't', l: 'Tamaño del objeto', v: -3 }, { k: 'e', l: 'Suma de niveles de sus encantamientos', v: 0, min: 0 }], v => {
      const t = Math.round(v.t), g = t <= -7 ? 15 : t <= -5 ? 20 : t <= -3 ? 25 : t <= -1 ? 30 : t <= 1 ? 35 : null;
      return { base: null, lineas: g == null ? [linea('Tamaño +2 o más:', 'el libro no da guía; usa Creo (Forma) o pacta el nivel.')] : [linea('Guía:', 'Creo Imaginem ' + g + '.'), linea('Con Toque:', 'nivel ' + (nivelDe(g, 1) + ent(v.e)) + (v.e > 0 ? ' (incluye ' + ent(v.e) + ' de encantamientos, con requisito Vim)' : '') + '.')] };
    }, 'Ritual Momentáneo con vis del mundo real; requisito Muto. Ejemplo (Oneiropomp’s Treasure): un objeto hasta Tamaño −3, CrIm 30.'),
    calc('Creo (Forma) 15 y Rego Terram 15 (pp. 108-109)', [{ k: 'm', l: 'Magnitudes añadidas por tamaño', v: 0, min: 0 }, { k: 'e', l: 'Suma de niveles de encantamientos', v: 0, min: 0 }, { k: 'f', l: 'Nivel del encantamiento más fuerte', v: 0, min: 0 }], v => {
      const m = ent(v.m, 20), cr = nivelDe(15, 1 + m) + ent(v.e);
      return { base: null, lineas: [linea('Dar sustancia (Substance Over Form, con Toque):', 'nivel ' + cr + '.'), linea('Enviar el objeto al sueño (Rego, con Toque):', 'al menos ' + Math.max(nivelDe(15, 1 + m), ent(v.f)) + ' (nunca menos que su encantamiento más fuerte).')] };
    }, 'Creo (Forma) lo lanza un viajero físico dentro del sueño. Ejemplos: Substance Over Form 20 = 15 + Toque; un barco suma 2 magnitudes. Portales de Rego Corpus: 35 (uno mismo), 40 (otro), 45 (un grupo).')
  ],
  'f-caminos': () => [
    calc('Magia de los caminos: nivel de un hechizo (p. 116)', [{ k: 'b', l: 'Nivel base', v: 3, min: 0 }, { k: 'r', l: 'Alcance', op: [['1', 'Toque'], ['2', 'Voz'], ['2c', 'Camino (como Voz)'], ['3', 'Vista'], ['4c', 'Red de caminos (como Conexión Arcana)']], v: '2c' },
      { k: 'd', l: 'Duración', op: [['0', 'Momentánea'], ['1', 'Concentración o Diámetro'], ['2', 'Sol'], ['3', 'Luna']], v: '0' }, { k: 't', l: 'Objetivo', op: [['0', 'Individuo'], ['2', 'Grupo'], ['2c', 'Camino (como Habitación)'], ['4c', 'Red de caminos (como Límite)']], v: '2c' }, { k: 'x', l: 'Magnitudes extra', v: 0, min: 0 }], v => {
      const niv = nivelDe(ent(v.b), parseInt(v.r, 10) + Number(v.d) + parseInt(v.t, 10) + ent(v.x, 30)), rit = v.r === '4c' || v.t === '4c';
      return { base: null, lineas: [linea('Nivel:', String(niv)), linea('Ritual:', rit ? 'sí (la Red de caminos lo exige).' : niv > 50 ? 'sí (pasa de 50).' : 'no.')] };
    }, 'Camino estándar: 100 pasos y hasta 10 de ancho; Red: 10 000 pasos. Puentes y vados rompen la red. No vale para magia espontánea.'),
    calc('Llaves de las arboledas (p. 116)', [{ k: 'h', l: 'Hechizo', op: [['k', 'Key to the Mystic Veil (InVi)'], ['m', 'Hiding the Mystic Key (MuTe)']] }], v => ({ base: null,
      lineas: [v.h === 'k' ? linea('InVi ' + (nivelDe(3, 6) + 5) + ':', 'base 3, +1 Toque, +1 Concentración, +4 Visión, +5 niveles por 24 usos.') : linea('MuTe(He) ' + nivelDe(3, 4) + ':', 'base 3, +1 Concentración, +1 Parte, +1 piedra, +1 requisito de madera.')] })),
    calc('Stalwart Casting y sacrificio hermético (p. 117)', [{ k: 'f', l: 'Niveles de Fatiga que costaría el ritual', v: 3, min: 0 }, { k: 'v', l: 'Peones de vis del ritual', v: 10, min: 0 }, { k: 's', l: 'Valor del sacrificio (1 cordero … 6 león)', v: 1, min: 0 }], v => {
      const f = ent(v.f), s = f ? Math.max(1, Math.ceil(f / 2)) : 0, sac = ent(v.s, 6);
      return { base: null, lineas: [linea('Con Stalwart Casting:', s + ' niveles de Fatiga normal (no a largo plazo).'), linea('Vis que queda por pagar:', Math.max(0, ent(v.v) - sac) + ' peones (el animal puro sustituye ' + sac + ').')] };
    }, 'El sacrificio vale de 1 a 6 peones según lo raro y noble del animal, en un altar y para rituales de invocar a la deidad. Las criaturas creadas o alteradas con magia no valen.'),
    calc('Otras especializaciones de Maestría (p. 117)', [{ k: 'm', l: 'Maestría del hechizo', v: 2, min: 0 }, { k: 'al', l: 'Artes Liberales', v: 2, min: 0 }, { k: 'ph', l: 'Filosofía', v: 2, min: 0 }, { k: 'lab', l: 'Total de Laboratorio de un efecto parecido', v: 30 }], v => ({ base: null,
      lineas: [linea('Ceremonial Casting:', '+' + (ent(v.al) + ent(v.ph)) + ' al total (más tiempo; no en rituales).'), linea('Lab Mastery:', 'Total de Laboratorio ' + (v.lab + ent(v.m)) + ' (además del bono por hechizo parecido).'),
        linea('Disguised Casting:', '+' + ent(v.m) + ' a la dificultad de reconocer el sigilo falso.'), linea('Learn From Mistakes:', '5 px de maestría la primera vez por sesión que pifie o falle por 1.')] }))
  ]
};

export { CALC };
