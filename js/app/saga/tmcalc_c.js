/* Calculadoras de «The Mysteries, Revised Edition» (TMRE), grupo c (caps. 5-6, pp. 39-57): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   Alquimia hermética y filosófica, los elixires, periaptos, horóscopos, duraciones astrológicas, encantamientos ligados a los astros y la esfera armilar.
   La extracción de vis, las distracciones y la tabla de Frecuencia del efecto son las del manual básico (labregla.js, formamaterial.js). */
import { calc, dec, linea, sg } from './tradiciones.js';
import { extraccion, limiteVis, penDistraccion } from './labregla.js';
import { FRECUENCIAS } from '../formamaterial.js';
import { conSimple } from './tmcalc_a.js';
import { horoscopo } from './tmcalc_b.js';

const pos = n => Math.max(0, Math.floor(n));
const peones = n => n + (n === 1 ? ' peón' : ' peones');
const veintavo = t => Math.max(0, Math.ceil(t / 20));
const SEL_VIS = [[10, 'Vim'], [20, 'De una Forma (rinde la mitad)']];
const BONO = [1, 2, 3, 4, 5].map(n => [n, '+' + n]);
// puntuación de Arte a partir de sus puntos: el nivel más alto cuyo coste (1, 3, 6, 10…) no los supera (p. 42)
const nivelElixir = p => Math.floor((Math.sqrt(8 * pos(p) + 1) - 1) / 2);
const frecuencia = n => (n < 0 ? 'no se puede usar' : FRECUENCIAS.filter(f => f[1] <= n).pop()[0].toLowerCase());

const CALC = {
  'c-alquimia': () => [
    calc('Extraer vis con Alquimia hermética (p. 40)', [
      { k: 'tipo', l: 'Vis', op: SEL_VIS, v: 10 }, { k: 'cr', l: 'Creo', v: 15, min: 0 }, { k: 'vim', l: 'Vim', v: 7, min: 0 }, { k: 'fo', l: 'La Forma que se quiere (si no es Vim)', v: 19, min: 0 },
      { k: 'int', l: 'Inteligencia', v: 3 }, { k: 'mt', l: 'Teoría Mágica', v: 7, min: 0 }, { k: 'aura', l: 'Aura', v: 5 }, { k: 'bo', l: 'Bonos de Forma y Material del objeto', v: 10, min: 0 },
      { k: 'ver', l: 'Verditius: Habilidad de Oficio y runas', v: 0, min: 0 }], v => {
      const forma = v.tipo === '20', vim = forma ? Math.min(v.vim, v.fo) : v.vim, b = Math.min(pos(v.bo), pos(v.mt)), sin = v.cr + vim + v.int + v.mt + v.aura, t = sin + b + pos(v.ver);
      const saca = x => (forma ? veintavo(x) : extraccion(x));
      return { base: null, lineas: [linea('Total de Laboratorio:', dec(t) + ' (objeto +' + b + (pos(v.bo) > b ? ', limitado por la Teoría Mágica' : '') + (forma && vim < v.vim ? '; Vim limitado a ' + vim + ' por la Forma' : '') + ').'),
        linea('Vis:', peones(saca(t)) + (forma ? ' de la Forma (un veinteavo, hacia arriba).' : ' de Vim (un décimo, hacia arriba).') + (forma ? '' : ' Sin Alquimia hermética: ' + peones(extraccion(sin)) + '.'))] };
    }, 'El objeto vale si sus componentes darían bono a un efecto de esa Forma. No se extrae vis de Técnica. Ejemplo de Rufus (p. 40): 44: 5 peones de Vim; con Ignem, 3.'),
  ],
  'c-filosofica': () => [
    calc('Extracción automática (Alquimia filosófica, p. 41)', [
      { k: 'm', l: 'Virtud', op: [[1, 'Mayor: una estación'], [4, 'Menor: un año (cuatro estaciones)']], v: 1 }, { k: 'tipo', l: 'Vis', op: SEL_VIS, v: 10 },
      { k: 't1', l: 'Total de Laboratorio (con el objeto), 1.ª estación', v: 71 }, { k: 'd1', l: 'Días fuera, 1.ª', v: 0, min: 0 }, { k: 't2', l: 'Total, 2.ª', v: 71 }, { k: 'd2', l: 'Días fuera, 2.ª', v: 0, min: 0 },
      { k: 't3', l: 'Total, 3.ª', v: 71 }, { k: 'd3', l: 'Días fuera, 3.ª', v: 0, min: 0 }, { k: 't4', l: 'Total, 4.ª', v: 71 }, { k: 'd4', l: 'Días fuera, 4.ª', v: 0, min: 0 }], v => {
      const n = Number(v.m), tot = [];
      for (let i = 1; i <= n; i++) {
        const p = penDistraccion(pos(v['d' + i]));
        if (p == null) return { base: null, lineas: [linea('Se estropea:', 'más de 20 días fuera en la estación ' + i + '; se abandona (se puede empezar otra la siguiente).')] };
        tot.push(v['t' + i] - p);
      }
      const t = Math.min(...tot), x = v.tipo === '20' ? veintavo(t) : extraccion(t);
      return { base: null, lineas: [linea(n > 1 ? 'Total más bajo de las cuatro estaciones:' : 'Total de Laboratorio:', dec(t) + (tot.some((x2, i) => x2 !== v['t' + (i + 1)]) ? ' (ya restadas las distracciones).' : '.')),
        linea('Vis:', peones(x) + '.')].concat(v.tipo === '10' ? [linea('O, en vez de vis, un objeto ya abierto:', x + (x === 1 ? ' espacio.' : ' espacios.'))] : []) };
    }, 'Cuenta como distracción de 7 días para las otras actividades; no se experimenta mientras tanto. El ejemplo de la p. 41 (11 días) deja 49 y 5 peones; con la penalización del básico, 71 − 12 = 59 y 6.'),
    calc('Abrir un objeto con espacios ya abiertos (p. 41)', [{ k: 'n', l: 'Peones de Vim que pide abrirlo', v: 24, min: 0 }, { k: 'e', l: 'Espacios ya abiertos', v: 8, min: 0 }, { k: 'mt', l: 'Teoría Mágica', v: 9, min: 0 }], v => {
      const q = Math.max(0, pos(v.n) - pos(v.e)), lim = limiteVis(v.mt);
      return { base: null, lineas: [linea('Faltan:', peones(q) + ' de Vim' + (q <= lim ? ' (puede manejar ' + lim + ').' : ': más de los ' + lim + ' que puede manejar.'))] };
    }, 'En vez de rebajar el coste, los espacios abiertos se pueden contar como espacios de más sobre lo que admite el objeto.'),
  ],
  'c-elixires': () => [
    calc('Elixir menor (pp. 42-43)', [
      { k: 'lr', l: 'Modificador del Ritual de Longevidad', v: 15 }, { k: 'edad', l: 'Edad', v: 53, min: 0 }, { k: 'mt', l: 'Teoría Mágica', v: 5, min: 0 },
      { k: 'b1', l: 'Ingrediente 1: bono', v: 4, min: 0 }, { k: 'p1', l: '1 es de su alquimia vulgar (doble)', chk: true }, { k: 'b2', l: 'Ingrediente 2', v: 3, min: 0 }, { k: 'p2', l: '2 es suyo (doble)', chk: true },
      { k: 'b3', l: 'Ingrediente 3', v: 3, min: 0 }, { k: 'p3', l: '3 es suyo (doble)', chk: true, v: true }, { k: 'mas', l: 'Puntos de otros ingredientes', v: 0, min: 0 }], v => {
      const mt = pos(v.mt), ep = pos(v.mas) + [1, 2, 3].reduce((s, i) => s + Math.min(mt, pos(v['b' + i]) * (v['p' + i] ? 2 : 1)), 0), n = Math.min(mt, nivelElixir(ep));
      return { base: null, lineas: [linea('Puntos de elixir:', ep + ' (ningún ingrediente pasa de su Teoría Mágica).'), linea('Nivel de elixir:', n + (nivelElixir(ep) > mt ? ' (limitado por la Teoría Mágica).' : '.')),
        linea('Bono de envejecimiento:', sg(v.lr + n) + ' (longevidad ' + v.lr + ' + elixir ' + n + ').'), linea('Vis para una dosis:', peones(Math.ceil(pos(v.edad) / 5)) + ' (uno por cada 5 años de edad).'),
        linea('Al diseñar el ritual en el laboratorio:', 'puede manejar ' + peones(limiteVis(mt)) + ' (hasta ' + 5 * limiteVis(mt) + ' años); repetir una dosis sigue los límites de un ritual.')] };
    }, 'El nivel no puede pasar de la Teoría Mágica que tenía al crear la fórmula. Ejemplo de Desperata (p. 43): 4 + 3 + 5 = 12 puntos, nivel 4, bono 19.'),
    calc('Gran elixir: espacios y Poder (pp. 43-44)', [{ k: 'lr', l: 'Nivel del Ritual de Longevidad', v: 75, min: 0 }, { k: 'gm', l: 'Nivel del efecto «Grant Might»', v: 80, min: 0 }], v => ({ base: null, lineas: [
      linea('Espacios que ocupa el Elixir menor:', dec(pos(v.lr) / 10) + ' (nivel / 10).'), linea('Poder mágico (Might):', dec(Math.max(0, (v.gm - 20) / 2)) + ' [la mitad de (nivel − 20)].')] }),
    'El libro no dice cómo redondear. Además hay que instilar «Become a Being of Magic» (nivel 50). Hacen falta las Virtudes Sin Edad (Unaging) y Elixir menor.'),
    conSimple(calc('Probar el Gran elixir (p. 44)', [
      { k: 'd', l: 'Dado simple', v: 4, min: 0 }, { k: 'res', l: 'Resistencia', v: 2 }, { k: 'n', l: 'Nivel del Elixir menor', v: 9, min: 0 }, { k: 'int', l: 'Intentos anteriores (+1 cada uno)', v: 0, min: 0 },
      { k: 'mt', l: 'Teoría Mágica', v: 10, min: 0 }, { k: 'edad', l: 'Edad (o la que tenía al transformarse)', v: 157, min: 0 }], v => {
      const rep = Math.min(pos(v.int), pos(v.mt)), fd = Math.ceil(pos(v.edad) / 10), base = v.res + v.n + rep, t = base + v.d;
      return { base: null, lineas: [linea('Dificultad:', fd + ' (edad / 10, hacia arriba).'), linea('Total:', v.d > 0 ? dec(t) + (t >= fd ? ': funciona.' : ': falla; hay que preparar otra dosis y otro Gran elixir.') : 'falta el dado (hace falta un ' + Math.max(1, fd - base) + ').')] };
    }, 'Ejemplo de Desperata (p. 44): 4 + 2 + 9 = 15 contra 16: falla. Al mejorar el Poder tras transformarse, la dificultad no sube y el bono por intentos empieza de cero.'), 'Dado simple', 'Gran elixir'),
  ],
  'c-astrologia': () => [
    calc('Horóscopo de periapto (p. 48)', [{ k: 'int', l: 'Inteligencia', v: 2 }, { k: 'ast', l: 'Artes Liberales (Astronomía)', v: 4, min: 0 }], v => {
      const base = v.int + v.ast;
      return { base: base, pifia: 1, res: t => (t >= 9 ? 'El horóscopo sirve esta estación.' : 'Está mal y lo sabe: puede dedicarse a otra cosa.'), lineas: [linea('Total sin el dado:', dec(base) + ' contra 9. Con una pifia no se entera y pierde la estación.')] };
    }, 'Se hace en una hora, el día del equinoccio o solsticio; uno por cada fórmula (misma Técnica y Forma).'),
    calc('Cargas de un periapto (p. 48)', [{ k: 'lt', l: 'Total de Laboratorio', v: 32 }, { k: 'niv', l: 'Nivel del efecto', v: 20, min: 0 }, { k: 'ast', l: 'Artes Liberales (Astronomía)', v: 4, min: 0 }], v => {
      const max = 5 * pos(v.ast), L = [linea('Nivel máximo:', max + ' (Astronomía × 5).')];
      if (v.niv > max) L.push(linea('Cargas:', 'ninguna: el efecto pasa del máximo.'));
      else if (v.lt < v.niv || v.lt <= 0) L.push(linea('Cargas:', 'ninguna: el Total no llega al nivel.'));
      else L.push(linea('Cargas:', String(Math.ceil(v.lt / 5)) + ' (Total / 5, hacia arriba).'));
      return { base: null, lineas: L };
    }),
    horoscopo('Horóscopo de laboratorio de Magia celeste (pp. 48-49)', 'Vale para cualquier actividad de laboratorio. Se pierde si falta un día entero. Ejemplo de Astra: 7 + 3 + 6 = 16 contra 12: +4.'),
    calc('Abrir un objeto con el horóscopo (p. 49)', [{ k: 'n', l: 'Peones que pide abrirlo', v: 10, min: 0 }, { k: 'b', l: 'Bono del horóscopo', op: [[0, 'Ninguno']].concat(BONO), v: 4 }], v => ({ base: null, lineas: [
      linea('Peones que hacen falta:', String(Math.max(1, pos(v.n) - Number(v.b))) + ' (mínimo 1; los espacios no cambian).')] })),
  ],
  'c-duraciones': () => [
    calc('Calcular una duración astrológica (pp. 49-50)', [
      { k: 'u', l: 'Duración', op: [['d', 'Diámetros (Minutos)'], ['h', 'Horas (como Sol)'], ['dia', 'Días (como Luna)'], ['mes', 'Meses o signos (como Año, ritual)']], v: 'h' }, { k: 'n', l: 'Cuántos', v: 10, min: 0 },
      { k: 'int', l: 'Inteligencia', v: 2 }, { k: 'ast', l: 'Artes Liberales (Astronomía)', v: 5, min: 0 }, { k: 'hor', l: 'Con horóscopo del día (−3)', chk: true }, { k: 'sig', l: 'Con la hora exacta medida (−3)', chk: true },
      { k: 'pre', l: 'Fin exacto al minuto (+3)', chk: true }, { k: 'arm', l: 'Con esfera armilar mágica (a la mitad)', chk: true }], v => {
      const n = v.u === 'mes' ? Math.min(12, pos(v.n)) : pos(v.n);
      let fd = 6 + n - (v.hor ? 3 : 0) - (v.sig ? 3 : 0) + (v.pre ? 3 : 0);
      if (v.arm) fd /= 2;
      const base = v.int + v.ast;
      const L = [linea('Total sin el dado:', dec(base) + ' contra ' + dec(fd) + '.')];
      if (v.u === 'mes' && v.n > 12) L.push(linea('Máximo:', 'un año (12 meses).'));
      if (v.sig && (v.hor || v.arm)) L.push(linea('Sin estrés:', 'observando un Diámetro entero puede usar un dado simple: hace falta un ' + dec(Math.max(1, Math.ceil(fd - base))) + '.'));
      if (v.pre && !v.hor && !v.arm) L.push(linea('Aviso:', 'el fin exacto exige el horóscopo de ese día o una esfera armilar.'));
      return { base: base, pifia: 1, res: t => (t >= fd ? 'Calculada bien.' : 'Mal calculada: puede fallar en hasta ' + dec(Math.ceil(fd - t)) + ' unidades (lo decide el narrador).'), lineas: L };
    }, 'Con pifia, el hechizo pifia. Vale en unos 500 pasos alrededor. Ejemplo de Erratus (p. 49): 10 horas, dificultad 16; con 11, dura de 5 a 15 horas.'),
    calc('Hora favorable para lanzar hechizos (pp. 49-50)', [{ k: 'int', l: 'Inteligencia', v: 2 }, { k: 'ast', l: 'Artes Liberales (Astronomía)', v: 5, min: 0 }, { k: 'b', l: 'Bono que se busca', op: BONO, v: 3 }], v => {
      const b = Number(v.b), fd = 3 * b, base = v.int + v.ast;
      return { base: base, pifia: 1, res: t => (t >= fd ? sg(b) + ' a las Puntuaciones de lanzamiento durante esa hora.' : 'Sin beneficio.'),
        lineas: [linea('Total sin el dado:', dec(base) + ' contra ' + fd + '.'), linea('Con pifia:', '−' + b + ' durante toda la hora.')] };
    }, 'Se calcula en una hora y solo hay una hora favorable al día; el resultado se conoce cuando empieza.'),
    calc('Horóscopo del día o natal (pp. 50 y 56)', [{ k: 'int', l: 'Inteligencia', v: 2 }, { k: 'ast', l: 'Artes Liberales (Astronomía)', v: 5, min: 0 }], v => {
      const base = v.int + v.ast;
      return { base: base, pifia: 1, res: t => (t >= 9 ? 'Horóscopo correcto.' : 'No sale.'), lineas: [linea('Total sin el dado:', dec(base) + ' contra 9 (del día: una hora; natal: un día, con hora y lugar de nacimiento).')] };
    }),
    calc('Encantamiento ligado a una persona (p. 50)', [{ k: 'ac', l: 'Bono de la Conexión Arcana (0 si no tiene)', v: 4, min: 0 }], v => ({ base: null, lineas: [
      linea('Al Total de Laboratorio:', '+' + (2 + pos(v.ac)) + ' (horóscopo natal +2 y la Conexión). El efecto queda limitado a esa persona sin subir de nivel.')] }),
    'Ejemplo de Notara (p. 50): +4 + 2 = +6.'),
    calc('Encantamiento ligado a las estaciones del cielo (pp. 50-51)', [
      { k: 'ast', l: 'Astronomía al abrir el objeto', v: 7, min: 0 }, { k: 'q', l: 'Ajusta', op: [['f', 'la frecuencia de uso'], ['p', 'la Penetración']], v: 'f' },
      { k: 'x', l: 'Niveles de frecuencia (o Penetración) del efecto', v: 3, min: 0 }], v => {
      const a = pos(v.ast), x = pos(v.x), di = n => (v.q === 'f' ? frecuencia(n) + ' (' + sg(n) + ' niveles)' : 'Penetración ' + dec(n));
      return { base: null, lineas: [linea('En los signos de su elemento:', di(x + a) + '.'), linea('En los del elemento opuesto:', di(x - a) + '.'), linea('El resto del año:', di(x) + '.')] };
    }, 'Fuego se opone a agua y aire a tierra. Por encima de +10 niveles no hay mejora. Ejemplo (p. 51): 7 y +3: ilimitado, inutilizable y 6 usos al día.'),
  ],
  'c-armilar': () => {
    const T = [['dis', 'Diseñar la esfera (Int + Astronomía): 12', 12], ['hac', 'Fabricarla (Des + Mecanismos o Relojes): 12', 12], ['dis2', 'Diseñar para que la haga otro: 15', 15], ['hac2', 'Fabricar un diseño ajeno: 15', 15],
      ['mdis', 'Diseñar para «Craft the Mechanism» (Int + Astronomía u Oficio): 18', 18], ['mgui', 'Guiar el hechizo a la forma (Per + Sutileza): 18', 18], ['aj', 'Ajustarla a otro lugar (Int + Astronomía): 9', 9]];
    return [calc('Esfera armilar (pp. 52-54)', [
      { k: 't', l: 'Tirada', op: T.map(x => [x[0], x[1]]), v: 'dis' }, { k: 'car', l: 'Característica', v: 2 }, { k: 'hab', l: 'Habilidad', v: 5, min: 0 },
      { k: 'sup', l: 'La hace un artesano bajo la supervisión del astrónomo (+3 a la dificultad, según el libro)', chk: true }, { k: 'cop', l: 'Copia de una esfera de precisión (−3 a las de 15)', chk: true },
      { k: 'her', l: 'Con Oficio de Herrero en vez de Mecanismos (−3 y tres pifias más)', chk: true }], v => {
      const sel = T.find(x => x[0] === v.t), otro = v.t === 'dis2' || v.t === 'hac2', her = v.her && (v.t === 'hac' || v.t === 'hac2');
      const fd = sel[2] + (v.sup && (v.t === 'dis' || v.t === 'hac') ? 3 : 0) - (v.cop && otro ? 3 : 0), base = v.car + v.hab - (her ? 3 : 0);
      const mal = v.t === 'aj' ? 'No se ajusta: puede repetir (con pifia, el hechizo pifia).' : v.t.startsWith('m') ? 'El mecanismo queda defectuoso (con pifia, el fallo no se ve hasta usarlo).' : v.t.startsWith('dis') ? 'El diseño sale defectuoso.' : 'El mecanismo sale defectuoso.';
      return { base: base, pifia: her ? 4 : 1, res: t => (t >= fd ? 'Sale bien.' : mal), lineas: [linea('Total sin el dado:', dec(base) + ' contra ' + fd + '.')] };
    }, 'Fabricarla lleva una estación. Para encantarla: 15 peones (metal base), 18 (plata) o 30 (oro); «Know the Heavens» y «Track the Heavens» ocupan 7 espacios y 7 peones.')];
  },
};
export { CALC };
