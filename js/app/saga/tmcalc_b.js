/* Calculadoras de «The Mysteries, Revised Edition» (TMRE), grupo b (cap. 4, pp. 25-38): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   Arte de la memoria, atar hechizos, magia de interpretación, magia planetaria, magia potente, alquimia vulgar, fatiga del lanzamiento y virtudes astrológicas.
   `horoscopo` (el Horóscopo de laboratorio) lo usa también tmcalc_c. */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';
import { stress } from './aura.js';
import { simple } from './labasist.js';
import { anotaTirada } from './registrotiradas.js';
import { conSimple } from './tmcalc_a.js';

const pos = n => Math.max(0, Math.floor(n));

/* Horóscopo de laboratorio: Magia planetaria (p. 30) y Magia celeste (p. 48) */
export function horoscopo(titulo, nota) {
  return calc(titulo, [{ k: 'int', l: 'Inteligencia', v: 3 }, { k: 'ast', l: 'Artes Liberales (Astronomía)', v: 6, min: 0 },
    { k: 'b', l: 'Bono astrológico que se busca', op: [1, 2, 3, 4, 5].map(n => [n, '+' + n]), v: 4 }], v => {
    const b = Number(v.b), fd = 3 * b, base = v.int + v.ast;
    return { base: base, pifia: b, res: t => (t >= fd ? 'Suma ' + sg(b) + ' al Total de Laboratorio esta estación.' : 'No hay bono, y no se puede repetir esta estación.'),
      lineas: [linea('Total sin el dado:', dec(base) + ' contra ' + fd + ' (tres veces el bono).'), linea('Si sale un 0:', b + (b === 1 ? ' dado' : ' dados') + ' de pifia; con un solo cero se pierde la estación entera y el vis gastado.')] };
  }, nota);
}

/* un botón propio (para tiradas que no son un dado de estrés normal) */
function boton(texto, tira) {
  const out = h('p', { class: 'note', 'aria-live': 'polite' });
  return [h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { out.textContent = tira(); } }, texto)), out];
}

const AMBITO = [[3, 'Como un Foco menor, o menor: +3'], [9, 'Como un Foco mayor: +9'], [9.1, 'Una Técnica + Forma: +9'], [12, 'Una Forma: +12'], [15, 'Una Técnica: +15']];

export const CALC = {
  'b-memoria': () => [
    calc('Memorizar (pp. 25-26)', [
      { k: 'int', l: 'Inteligencia', v: 2 }, { k: 'am', l: 'Arte de la memoria (o la Habilidad del tema)', v: 3, min: 0 },
      { k: 'fd', l: 'Qué se memoriza', op: [[9, 'Media (9): una carta de una página, 5 minutos de charla, una habitación'], [12, 'Difícil (12): 12 páginas, una hora, una casa solariega vista'], [18, 'Impresionante (18): 100 páginas, un día entero, un castillo en detalle']], v: 9 },
      { k: 'tec', l: 'Tema muy técnico', op: [[0, 'No'], [3, '+3'], [6, '+6']], v: 0 }], v => {
      const sin = v.am <= 0, base = v.int + (sin ? 0 : v.am), fd = Number(v.fd) + Number(v.tec);
      return { base: base, pifia: sin ? 4 : 1, res: t => (t >= fd ? (sin ? 'Lo memoriza; hay que repetir la tirada para recordarlo bien.' : 'Lo recuerda con todo detalle.') : (sin ? 'El recuerdo tiene errores, que se repetirán siempre.' : 'No lo memoriza bien.')),
        lineas: [linea('Total sin el dado:', dec(base) + ' contra ' + fd + (sin ? ' (sin Arte de la memoria: solo Inteligencia y tres dados de pifia más).' : '.'))] };
    }, 'Con la Habilidad del tema en lugar del Arte de la memoria, hay que tirar también para recordar. Para fijar para siempre un locus de «Enhance the Memory Palace»: 7 días de meditación e Inteligencia + Arte de la memoria contra 9.'),
    calc('Palacio de la memoria (p. 25)', [{ k: 'am', l: 'Puntuación en Arte de la memoria', v: 6, min: 0 }], v => ({ base: null, lineas: [
      linea('Habitaciones:', String(pos(v.am))), linea('Recuerdos (loci):', String(5 * pos(v.am)) + ' (cinco por habitación). Los creados con magia cuentan aparte.')] })),
    calc('Fortificar el palacio («Fortification», p. 27)', [{ k: 'n', l: 'Nivel del hechizo de Fortificación', v: 25, min: 0 }], v => ({ base: null, lineas: [
      linea('Para afectar a la memoria:', 'el hechizo enemigo debe tener un nivel mayor que ' + Math.max(0, 2 * (v.n - 15)) + ' [dos veces (nivel − 15)] y además penetrar la Resistencia mágica.')] })),
  ],
  'b-ataduras': () => [
    calc('Atar un hechizo a un recipiente (pp. 27-28)', [
      { k: 'cont', l: 'Nivel base del ritual contenedor', v: 25, min: 0 }, { k: 'tipo', l: 'Contenedor', op: [[0, 'El hechizo se lanza justo después'], [10, 'Espera (Delayed Sustenance, duración Sol)']], v: 10 },
      { k: 'hz', l: 'Nivel del hechizo a sostener', v: 15, min: 0 }, { k: 'mi', l: 'Poder (Might) del espíritu', v: 15, min: 0 }], v => {
      const max = Math.max(0, v.cont - Number(v.tipo));
      return { base: null, lineas: [linea('Hechizo más alto que admite:', max + (v.hz <= max ? ': el de nivel ' + v.hz + ' cabe.' : ': el de nivel ' + v.hz + ' no cabe.')),
        linea('Espíritu:', v.mi >= v.hz ? 'sirve (Poder ' + v.mi + ' ≥ ' + v.hz + ').' : 'no sirve: necesita Poder ' + v.hz + ' o más.'),
        linea('Ordenarle que salga:', 'un hechizo de mando con nivel mayor que ' + v.cont + ' (no necesita penetrar al espíritu).')] };
    }, 'Ni rituales ni duración Momentánea. El ejemplo de la p. 28 usa nivel 25 contra un contenedor de 25, pero la regla pide superarlo.'),
    calc('Amenazar al espíritu («Coerce», pp. 28-29)', [{ k: 'com', l: 'Comunicación', v: 0 }, { k: 'lid', l: 'Liderazgo', v: 0, min: 0 }, { k: 'am', l: 'Bono o penalizador por las amenazas', v: 0 }], v => {
      const base = v.com + v.lid + v.am;
      return { base: base, pifia: 1, res: t => 'Obedece al menos lo mínimo; con ' + dec(t) + ', cuanto más alto, más coopera.', lineas: [linea('Total sin el dado:', dec(base) + '. Primero el hechizo tiene que penetrar la Resistencia mágica.')] };
    }, 'Sin factor de dificultad: cualquier tirada que no sea pifia consigue obediencia.'),
  ],
  'b-musica': () => [
    calc('Lanzar con duración Actuación (Performance, p. 30)', [
      { k: 'car', l: 'Característica', v: 1 }, { k: 'hab', l: 'Habilidad', v: 3, min: 0 }, { k: 'com', l: 'En combate con Pelea o armas', chk: true }], v => {
      const base = v.car + v.hab, fd = 3, out = t => (t >= fd ? 'Sale: dura mientras siga la actuación.' : 'El hechizo falla.');
      if (v.com) {
        return { base: null, lineas: [linea('Total:', dec(base) + ' contra 3: en combate el dado vale 0 y lleva tres dados de pifia más. ' + out(base))].concat(boton('Tirar en combate', () => {
          const r = stress(4);
          anotaTirada({ n: 'Actuación en combate', d: r, total: r.pifia ? 0 : base, pifia: r.v === 0 ? r.pifia : 0 });
          return 'Dado: ' + r.caras[0] + (r.bd ? ' (dados de pifia: ' + r.bd.join(', ') + ')' : '') + '. ' + (r.pifia ? '¡Pifia! El hechizo pifia.' : out(base));
        })) };
      }
      return { base: base, pifia: 1, res: out, lineas: [linea('Total sin el dado:', dec(base) + ' contra 3 (dado simple o de estrés, según las circunstancias).')].concat(boton('Tirar el dado simple', () => {
        const d = simple(), t = base + d;
        anotaTirada({ n: 'Actuación', tipo: 'simple', dados: [d], total: t });
        return 'Dado simple: ' + d + '. Total: ' + dec(t) + '. ' + out(t);
      })) };
    }, 'Tocar o cantar bajo lleva el −5 normal. No se puede cantar en silencio.'),
    calc('Reconocer la Forma del efecto (p. 30)', [
      { k: 'per', l: 'Percepción', v: 1 }, { k: 'con', l: 'Atención (Awareness)', v: 2, min: 0 }, { k: 'mag', l: 'Magnitud del efecto', v: 4, min: 0 },
      { k: 'aj', l: 'Palabras y gestos del lanzador', op: [[-3, 'Se oyen las palabras herméticas: −3'], [0, 'Se ven los gestos herméticos: +0'], [3, 'Palabras y gestos mundanos: +3']], v: 3 }], v => {
      const base = v.per + v.con, fd = 15 - v.mag + Number(v.aj);
      return { base: base, pifia: 1, res: t => (t >= fd ? 'Reconoce la Forma.' : 'No la reconoce.'), lineas: [linea('Total sin el dado:', dec(base) + ' contra ' + fd + ' (15 − magnitud ' + sg(Number(v.aj)) + ').')] };
    }, 'Hablar muy alto o gesticular mucho cuenta como palabras y gestos exagerados. Con palabras y gestos herméticos, quien planea un lanzamiento rápido reconoce la Forma sin tirar.'),
  ],
  'b-planetas': () => [
    horoscopo('Horóscopo de laboratorio de Magia planetaria (p. 30)', 'Solo para crear objetos encantados; un planeta y un bono por estación. Se pierde el bono si falta un día entero del laboratorio. Ejemplo de Astra (p. 30): 3 + 6 + 2 = 11 contra 12: falla.'),
  ],
  'b-potente': () => [
    calc('Potencia de un hechizo potente (pp. 31-32)', [
      { k: 'b1', l: 'Objeto de lanzamiento 1: su bono', v: 4, min: 0 }, { k: 'b2', l: 'Objeto 2', v: 3, min: 0 }, { k: 'b3', l: 'Objeto 3', v: 0, min: 0 }, { k: 'mt', l: 'Teoría Mágica', v: 7, min: 0 },
      { k: 'v', l: 'Magia potente aplicable', op: [[0, 'Ninguna'], [3, 'Menor: +3'], [6, 'Mayor: +6']], v: 3 }, { k: 'niv', l: 'Nivel del hechizo', v: 10, min: 0 }], v => {
      const p = pos(v.b1) + pos(v.b2) + pos(v.b3), vi = Number(v.v);
      return { base: null, lineas: [linea('Potencia:', p + (p <= v.mt ? ' (cabe en su Teoría Mágica ' + v.mt + ').' : ': supera su Teoría Mágica ' + v.mt + '; no puede inventarlo ni aprenderlo.')),
        linea('A la Puntuación de lanzamiento:', p <= v.mt ? '+' + (p + vi) + ' (Potencia ' + p + (vi ? ' y Magia potente ' + vi : '') + '), tocando los objetos.' : 'nada con este diseño.'),
        linea('Al Total de Laboratorio:', '+' + vi + '.'), linea('Puntos de construcción en una biblioteca:', String(v.niv + p) + ' (nivel + Potencia).')] };
    }, 'El nivel del hechizo no cambia. Los bonos salen de la tabla de Forma y Material, uno por objeto. En el grimorio (pp. 32-33) dos no suman: «Pilum of Fire» dice 11 (sus objetos dan 14) y «Demon’s Eternal Oblivion» 12 (dan 13).'),
  ],
  'b-alquimia': () => [
    conSimple(calc('Bono de experimentación (p. 34)', [{ k: 'd', l: 'Dado simple', v: 6, min: 0 }, { k: 'r', l: 'Modificador de Riesgo', v: 2, min: 0 }], v => ({ base: null, lineas: [
      linea('Bono de experimentación:', v.d > 0 ? String(v.d + pos(v.r)) + ' puntos para repartir entre los componentes (si no hay desastre).' : 'falta el dado.')] })), 'Dado simple', 'Alquimia vulgar: experimentar'),
    conSimple(calc('Probar un componente (p. 34)', [
      { k: 'd', l: 'Dado simple', v: 8, min: 0 }, { k: 'per', l: 'Percepción', v: 1 }, { k: 'sm', l: 'Saber mágico (Magic Lore)', v: 5, min: 0 }, { k: 'b', l: 'Bono que se busca', v: 3, min: 0 },
      { k: 'h', l: 'Ajuste del narrador (encaja: baja hasta 5; no encaja: súbelo, en negativo)', v: 2 }], v => {
      const fd = 3 + 3 * pos(v.b) - Math.max(-5, Math.min(5, v.h)), t = v.d + v.per + v.sm;
      return { base: null, lineas: [linea('Dificultad:', fd + ' (3 + 3 × ' + pos(v.b) + (v.h ? ', ' + sg(-Math.max(-5, Math.min(5, v.h))) + ' del narrador' : '') + ').'),
        linea('Resultado:', v.d > 0 ? dec(t) + (t >= fd ? ': el componente da +' + pos(v.b) + ' (y gasta esos puntos del bono).' : ': no ha ayudado.') : 'falta el dado (hace falta un ' + Math.max(1, fd - v.per - v.sm) + ').')] };
    }, 'Ejemplo de Julius (p. 35): dedalera, 8 + 1 + 5 = 14 contra 10 (12 − 2): éxito. Los componentes de bono ya conocido aciertan y gastan puntos antes que los demás.'), 'Dado simple', 'Alquimia vulgar: probar un componente'),
    calc('Total de Laboratorio de alquimia vulgar (p. 35)', [
      { k: 'int', l: 'Inteligencia', v: 2 }, { k: 'mt', l: 'Teoría Mágica', v: 6, min: 0 }, { k: 'tec', l: 'Técnica', v: 0, min: 0 }, { k: 'for', l: 'Forma', v: 0, min: 0 }, { k: 'aura', l: 'Aura', v: 0 },
      { k: 'sm', l: 'Saber mágico', v: 5, min: 0 }, { k: 'comp', l: 'Suma de bonos de los componentes acertados', v: 6, min: 0 }, { k: 'exp', l: 'Bono de experimentación', v: 8, min: 0 }, { k: 'rep', l: 'Se repite sin experimentar', chk: true }], v => {
      const c = Math.min(pos(v.comp), pos(v.mt)), e = v.rep ? 0 : pos(v.exp), t = v.int + v.mt + v.tec + v.for + v.aura + v.sm + e + c;
      return { base: null, lineas: [linea('Total de Laboratorio:', dec(t) + ' (componentes +' + c + (pos(v.comp) > c ? ', limitados por la Teoría Mágica' : '') + (e ? '; experimentación +' + e : '') + ').')] };
    }, 'No vale para objetos con efectos instilados (invested) ni junto a las Runas de los Verditius. Quien copie el Texto de Laboratorio no recibe los bonos personales.'),
    calc('Pruebas para fijar una categoría (p. 34)', [{ k: 'b', l: 'Bono propuesto', v: 3, min: 0 }, { k: 'a', l: 'Amplitud', op: AMBITO, v: 3 }], v => ({ base: null, lineas: [
      linea('Pruebas con éxito (sugerido):', String(3 * pos(v.b) + Math.floor(Number(v.a))))] }), 'No caben amplitudes mayores.'),
    calc('Tractatus de Teoría Mágica que enseña un componente (p. 35)', [{ k: 'com', l: 'Comunicación del autor', v: 1 }, { k: 'bq', l: 'Otros bonos a la Calidad', v: 0 }, { k: 'b', l: 'Bono del componente', v: 3, min: 0 }], v => {
      const c = v.com + 6 + v.bq;
      return { base: null, lineas: [linea('Calidad al escribirlo:', dec(c) + (c >= 2 * pos(v.b) ? ': puede tener esa tesis (al menos ' + 2 * pos(v.b) + ').' : ': no llega a ' + 2 * pos(v.b) + ' (el doble del bono).'))] };
    }),
  ],
  'b-aguante': () => [
    calc('Fatiga al lanzar (Resistir y Lanzamiento vulnerable, pp. 36 y 38)', [
      { k: 'l', l: 'Fatiga por lanzar (espontáneo: 1)', v: 1, min: 0 }, { k: 'd', l: 'Fatiga por quedarse corto', v: 4, min: 0 }, { k: 'vu', l: 'Lanzamiento vulnerable (veces)', v: 1, min: 0 }, { k: 're', l: 'Resistir el lanzamiento (veces)', v: 3, min: 0 }], v => {
      const base = pos(v.l) + pos(v.d), con = base ? base + pos(v.vu) : 0, queda = base ? Math.max(1, con - pos(v.re)) : 0;
      return { base: null, lineas: [linea('Fatiga perdida:', queda + (base ? ' (' + base + (v.vu > 0 ? ' + ' + pos(v.vu) + ' de vulnerable' : '') + (v.re > 0 ? ' − ' + (con - queda) + ' resistidos' : '') + ').' : ' (si no costaba Fatiga, sigue sin costarla).'))] };
    }, 'Primero se suma la vulnerabilidad y luego se resiste, sin bajar de 1. En hechizos rituales es fatiga a largo plazo (y heridas). Con magia que usa la Fatiga como potencia (Life Boost), cada nivel resistido pierde su beneficio. Ejemplo de Vita (p. 36): 1 + 4 + 1 − 3 = 3.'),
  ],
  'b-modificadas': () => [
    calc('Magia cíclica astrológica (p. 37)', [{ k: 'c', l: 'Ciclo', op: [[3, 'Signos masculinos o femeninos (medio año)'], [5, 'Cardinales, fijos o mutables (un tercio)'], [6, 'Un elemento (un cuarto)']], v: 5 }], v => ({ base: null, lineas: [
      linea('Bono o penalización:', v.c + '. En el Total de Laboratorio, el bono solo si cubre toda la estación; la penalización, con que toque un momento.')] })),
    calc('Virtud o Defecto mutable (pp. 37-38)', [{ k: 't', l: 'La Virtud o el Defecto es', op: [['ma', 'Mayor'], ['me', 'Menor']], v: 'me' }, { k: 'x', l: 'Valor de la versión menor (p. ej. +3 de Arte potenciado)', v: 3 }], v => ({ base: null, lineas: [
      v.t === 'ma' ? linea('Queda:', 'como Menor, y solo en signos mutables (Sagitario, Piscis, Géminis y Virgo).') : linea('Queda:', 'con el doble de intensidad (' + sg(2 * v.x) + '), y solo en signos mutables (Sagitario, Piscis, Géminis y Virgo).')] }),
    'En las que se acumulan con límite (Característica excepcional), la mutable cuenta dos veces.'),
    calc('Iniciar magia de su nacimiento (p. 37)', [{ k: 'r', l: 'Signo, planeta o casa que se inicia', op: [[1, 'El de su nacimiento'], [-1, 'Otro'], [-3, 'El signo o la casa opuestos']], v: 1 }], v => ({ base: null, lineas: [
      linea('Simpatía para el Guion:', sg(Number(v.r)) + '.')] }), 'Los planetas no tienen opuesto. Con correspondencia de nacimiento, vale cualquier Mistagogo con la misma clase de Magia potente o Foco.'),
  ],
};
