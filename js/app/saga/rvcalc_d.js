/* Calculadoras de «Magia Rival», grupo d (hechiceros de Soqotra): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   La Transformación en árbol se tira en la ficha («Reglas varias»). */
import { calc, linea, sg } from './tradiciones.js';
import { ent, pos } from './rvcalc_a.js';

const ALCANCE = [[0, 'Personal'], [3, 'Toque (+3)'], [6, 'Voz (+6)'], [9, 'Visual (+9)']];
const DURACION = [['m', 'Momentánea o Regeneración'], ['c', 'Concentración (+3)'], ['d', 'Diámetro (+3)'], ['i', 'Incensario (+3)'], ['s', 'Solar (+6)'], ['a', 'Anillo (+6)'], ['p', 'Perpetuo (+12)']];
const DUR_MOD = { m: 0, c: 3, d: 3, i: 3, s: 6, a: 6, p: 12 };
const OBJETIVO = [['i', 'Individuo o Círculo'], ['n', 'Incienso (−3)'], ['g', 'Grupo (+6)'], ['e', 'Estructura (+9)']];
const OBJ_MOD = { i: 0, n: -3, g: 6, e: 9 };

export const CALC = {
  'd-poder': () => [
    calc('Lanzar un hechizo', [
      { k: 'com', l: 'Comunicación', v: 2 }, { k: 'h', l: 'Habilidad mágica', v: 4, min: 0 }, { k: 'aura', l: 'Aura', v: 3 },
      { k: 'cer', l: 'Ceremonia de incienso', op: [['s', 'Superficial'], ['m', 'Menor (+Artes Liberales)'], ['c', 'Completa (+Artes Liberales, con el aliado)']], v: 'm' }, { k: 'al', l: 'Artes Liberales', v: 2, min: 0 },
      { k: 'ch', l: 'Chispas de vis adicionales', v: 0, min: 0 }, { k: 'q', l: 'Espíritu', op: [[1, 'Aliado (hasta la Habilidad)'], [2, 'Ayudante (hasta el doble)']], v: 1 }, { k: 'pp', l: 'Puntos de poder del espíritu', v: 0, min: 0 }, { k: 'n', l: 'Nivel', v: 12, min: 0 }], v => {
      const hab = pos(v.h), ch = Math.min(pos(v.ch), hab), pp = Math.min(pos(v.pp), hab * Number(v.q)), n = pos(v.n);
      const base = ent(v.com) + hab + ent(v.aura) + (v.cer === 's' ? 0 : pos(v.al)) + ch + pp, pifia = 1 + (ch > 10 ? Math.ceil(ch / 10) : ch ? 1 : 0);
      const gasto = v.cer === 'c' ? Math.ceil(n / 3) : 1;
      const L = [linea('Total:', sg(base) + ' + dado, contra nivel ' + n + '.'), linea('Vis de la ceremonia:', gasto + (gasto === 1 ? ' chispa' : ' chispas') + (ch ? ', más ' + ch + ' adicionales' : '') + ' (10 chispas = 1 peón).')];
      if (pos(v.ch) > hab || pos(v.pp) > hab * Number(v.q)) L.push(linea('Tope:', 'cuentan ' + ch + ' chispas y ' + pp + ' puntos de poder.'));
      if (n >= 30 && v.cer !== 'c') L.push(linea('Aviso:', 'desde Factor 30 suele hacer falta la ceremonia completa.'));
      return { base: base, pifia: pifia, res: t => (t >= n ? 'Funciona.' : t >= n - 6 ? 'Funciona, pero pierde un nivel de Fatiga.' : 'Falla y pierde un nivel de Fatiga.'), lineas: L };
    }, 'Los hechizos de nivel superior a 18 dan Informidad al objetivo.')
  ],
  'd-magia': () => [
    calc('Nivel de un hechizo soqotrano', [{ k: 'b', l: 'Nivel base de la guía', v: 6, min: 0 }, { k: 'a', l: 'Alcance', op: ALCANCE, v: 3 }, { k: 'd', l: 'Duración', op: DURACION, v: 'm' }, { k: 'o', l: 'Objetivo', op: OBJETIVO, v: 'i' }, { k: 'x', l: 'Otros niveles', v: 0 }], v => (
      { base: null, lineas: [linea('Nivel:', String(Math.max(0, pos(v.b) + Number(v.a) + DUR_MOD[v.d] + OBJ_MOD[v.o] + ent(v.x))) + ' (cada magnitud, 3 niveles).')] }),
    'En el libro, Control del viento suma 21 + 9 + 6 = 36 y pone 33.'),
    calc('Cinabrio y envejecimiento', [{ k: 'c', l: 'Puntuación en magia Cinabrio', v: 6, min: 0 }], v => (
      { base: null, lineas: [linea('Modificador de Ritual de longevidad:', (pos(v.c) / 2).toLocaleString('es-ES') + ' (la mitad; el libro no dice cómo redondear).'), linea('Precio:', '1 de Informidad y esterilidad la primera vez; después, 1 de Informidad al año.')] })),
    calc('Cuchillo volador: aguantar en el aire', [{ k: 'f', l: 'Fuerza', v: 1 }, { k: 'm', l: 'Tiradas ya hechas', v: 0, min: 0 }], v => {
      const fd = 3 + pos(v.m), base = ent(v.f);
      return { base: base, pifia: 1, res: t => (t >= fd ? 'Aguanta otro minuto.' : 'Debe aterrizar el asalto siguiente o cae.'), lineas: [linea('Tirada (pasados 5 minutos, cada minuto):', sg(base) + ' + dado contra ' + fd + '.')] };
    })
  ],
  'd-recursos': () => [
    calc('Aprender un hechizo de un maestro', [
      { k: 'q', l: 'Maestro', op: [['h', 'Hechicero'], ['e', 'Espíritu']], v: 'h' }, { k: 'com', l: 'Comunicación del maestro', v: 2 }, { k: 'h', l: 'Habilidad mágica del maestro', v: 5, min: 0 },
      { k: 'ens', l: 'Enseñanza (espíritu)', v: 0, min: 0 }, { k: 'aura', l: 'Aura (espíritu)', v: 0 }, { k: 'p', l: 'Fuentes o puntos de poder', v: 0, min: 0 }, { k: 'fd', l: 'Nivel del hechizo', v: 12, min: 0 }], v => {
      const hab = pos(v.h), fd = pos(v.fd), gana = ent(v.com) + (v.q === 'h' ? hab : 3 * hab + pos(v.ens) + ent(v.aura)) + pos(v.p) - fd;
      return { base: null, lineas: [linea('Puntos por estación:', String(Math.max(0, gana)) + '.'), linea('Estaciones:', !fd ? 'ninguna.' : gana > 0 ? Math.ceil(fd / gana) + ' (hasta sumar ' + fd + ').' : 'no avanza.')] };
    }, 'Las chispas del maestro hechicero no pasan de su Habilidad; los puntos de poder, de la del alumno (el doble con un ayudante).')
  ],
  'd-orden': () => [
    calc('Avance: mayor longevidad (hermético)', [{ k: 'c', l: 'Corpus del receptor del ritual', v: 20, min: 0 }], v => (
      { base: null, lineas: [linea('Modificador adicional:', (pos(v.c) / 10).toLocaleString('es-ES') + ' (Corpus / 10; el libro no dice cómo redondear).')] }))
  ],
  'd-tribus': () => [
    calc('Creación del hechicero', [{ k: 'a', l: 'Años después de los 15 de aprendizaje', v: 0, min: 0 }, { k: 'n', l: 'Puntos extra gastados en niveles de hechizo', v: 0, min: 0 }], v => {
      const extra = 30 * pos(v.a), en = Math.min(pos(v.n), extra);
      return { base: null, lineas: [linea('Experiencia:', String(240 + extra - en) + '.'), linea('Niveles de hechizo:', String(72 + Math.floor(en / 5) * 3) + ' (3 por cada 5 puntos).')] };
    }, '10 puntos de Defectos; el árbol da 120 chispas de vis al año.')
  ]
};
