/* Las Agencias: la página (#agencias, #agencias--<id>) con el Apéndice de «Casas de Hermes: Societates» (pp. 193-198): los agentes
   y sus superiores, cómo reclutarlos, utilizarlos y mantenerlos, con su texto entero, las tablas de Resistencia y de Encargos y
   calculadoras (máximo de agentes, Resistencia, reclutar, tirada de persuasión y Compromiso). El texto está en data/agencias.json
   (lo hace herramientas/agencias_societates.py).
   Texto de «Casas de Hermes: Societates» (Holocubierta Ediciones; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { page } from '../views.js';
import { calc, dec, linea, tablaDe } from './tradiciones.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/agencias.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const nota = t => h('p', { class: 'fh', text: t });
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

/* ---------- la Tabla de Resistencia de los agentes (p. 196) y los Encargos (p. 197) */
const CLASES = [['3', 'Virtud mayor de estatus social (Boina Roja, Magister in Artibus, Noble Hacendado*)'], ['1', 'Virtud menor de estatus social (Caballero, Sacerdote, Sabio…)'],
  ['0', 'Virtud gratuita de estatus social (Artesano, Campesino, Mercader…)'], ['-1', 'Defecto menor de estatus social (Criminal Marcado, Jefe de Banda*, Renegado)'],
  ['-3', 'Defecto mayor de estatus social (Extranjero, Forajido)']];
const ENCARGOS = [['3', 'Proporcionar información no sensible que se obtiene fácilmente'], ['6', 'Proporcionar información sensible que es difícil de conseguir'],
  ['9', 'Proporcionar información secreta que solo conocen unos pocos'], ['3', 'Realizar una tarea fácil (factor de dificultad de seis)'], ['6', 'Realizar una tarea difícil (factor de dificultad de doce)'],
  ['9', 'Realizar una tarea impresionante (factor de dificultad de dieciocho)']];
const TIEMPOS = [['0', 'Unas semanas'], ['1', 'Unos días'], ['3', 'Ese mismo día']];
const RIESGOS = [['0', 'Ningún riesgo (dado simple)', 0], ['1', 'Reputación o ridículo (un dado de pifia)', 1], ['3', 'Herido o cárcel (tres dados de pifia)', 3], ['6', 'Puede acabar muerto (cinco dados de pifia)', 5]];
const pifias = { 0: 0, 1: 1, 3: 3, 6: 5 };

/* ---------- las cuentas, que usa también «La red de espías» (espias.js) */
/* los campos de la Tabla de Resistencia (p. 196); corto: cómo se apunta entre los recursos del agente */
const CAMPOS_RESISTENCIA = [{ k: 'c', l: 'Clase social', op: CLASES }, { k: 'dm', l: 'Defectos mayores que incomodan al superior (−3 cada uno)', v: 0, min: 0 }, { k: 'dn', l: 'Defectos menores que incomodan al superior (−1 cada uno)', v: 0, min: 0 },
  { k: 'co', l: 'Lo coaccionas con un Defecto menor (−6)', chk: true }, { k: 'he', l: 'Habilidades extraordinarias, de 6 o más (+1)', v: 0, min: 0, corto: 'Habilidades extraordinarias' }, { k: 'hx', l: 'Habilidades excepcionales, de 8 o más (+3)', v: 0, min: 0, corto: 'Habilidades excepcionales' },
  { k: 'vm', l: 'Virtudes menores generales o sobrenaturales (+1)', v: 0, min: 0, corto: 'Virtudes menores' }, { k: 'vM', l: 'Virtudes mayores generales o sobrenaturales (+3)', v: 0, min: 0, corto: 'Virtudes mayores' },
  { k: 'ar', l: 'Sirve a una alianza rival (+9)', chk: true, corto: 'alianza rival' }, { k: 's', l: 'Subalternos', op: [['0', 'Ninguno'], ['1', 'Hasta media docena (+1)'], ['3', 'Muchos: hasta dos docenas (+3)']], corto: 'subalternos' }, { k: 'du', l: 'Defectos menores útiles (+1)', v: 0, min: 0, corto: 'Defectos útiles' }];
function resistenciaDe(v) {
  const rec = v.he + v.hx + v.vm + v.vM + (v.ar ? 1 : 0) + (Number(v.s) ? 1 : 0) + v.du, bono = rec > 6 ? 9 : rec > 3 ? 6 : 0;
  const bruto = Number(v.c) - 3 * v.dm - v.dn - (v.co ? 6 : 0) + v.he + 3 * v.hx + v.vm + 3 * v.vM + (v.ar ? 9 : 0) + Number(v.s) + v.du + bono;
  return { rec: rec, bono: bono, bruto: bruto, fin: Math.max(1, bruto) };
}
/* puntos de experiencia de agencia: bajar un nivel de Resistencia cuesta la que tiene; subir el Compromiso al nivel n cuesta n. x: lo que sobra */
function bajaResistencia(r, x) {
  while (r > 0 && x >= r) { x -= r; r--; }
  return { r: r, x: x };
}
function subeCompromiso(c, x, tope) {
  while (c < tope && x >= c + 1) { x -= c + 1; c++; }
  return { c: c, x: x };
}

/* ---------- las calculadoras de cada sección */
const CALC = {
  agentes: () => [
    calc('Número máximo de agentes que controla un superior', [{ k: 'p', l: 'Presencia', v: 1 }, { k: 'h', l: 'Intriga o Liderazgo (la mejor)', v: 2 }, { k: 'd', l: 'Penalización social del Don', v: 0, min: 0 }], v => {
      const n = Math.max(1, 2 * (v.p + v.h - v.d));
      return { base: null, lineas: [linea('Agentes bajo su control directo:', n + (n === 1 ? ' agente.' : ' agentes.')),
        nota('2 × (Presencia + Intriga o Liderazgo − penalización social del Don), mínimo 1. Los personajes de otros jugadores que forman parte de la agencia no cuentan, y un personaje siempre puede controlar a un agente. Si se pasa del máximo, se generan relatos y hay que dejar marchar a algún agente o reclutar a un comisionado.')] };
    })
  ],
  reclutar: () => [
    calc('Crear una agencia al empezar: puntos de agencia', [{ k: 'c', l: 'Compromiso que quieres', v: 1, min: 1 }, { k: 'r', l: 'Resistencia del agente (de la tabla)', v: 1 }, { k: 'g', l: 'Puntos de agencia ya gastados en otros agentes', v: 0, min: 0 }], v => {
      const coste = v.c + v.r, resta = 12 - v.g - coste;
      return { base: null, lineas: [linea('Cuesta:', coste + ' puntos de agencia (Compromiso ' + v.c + ' + Resistencia ' + v.r + ').'), linea('Te quedan:', resta + ' de los 12 puntos de agencia.'),
        resta < 0 ? h('p', { class: 'warn', text: 'Te pasas de los doce puntos de agencia.' }) : null, v.c < 1 ? h('p', { class: 'warn', text: 'El Compromiso mínimo es +1.' }) : null].filter(Boolean) };
    }),
    calc('Impresionar a un futuro agente', [{ k: 'p', l: 'Presencia', v: 1 }, { k: 'l', l: 'Liderazgo', v: 2 }, { k: 'd', l: 'Penalización social del Don', v: 0, min: 0 }, { k: 'o', l: 'Compromiso con el antiguo superior (solo si heredas la agencia)', v: 0, min: 0 }], v => {
      const tot = v.p + v.l - v.d, df = 6 + v.o, falta = df - tot;
      return { base: null, lineas: [linea('Total sin el dado:', tot + ' (Presencia + Liderazgo − penalización del Don).'), linea('Factor de dificultad:', df + (v.o ? ' (6 + ' + v.o + ' de Compromiso anterior).' : '.')),
        linea('Necesitas en el dado de estrés:', falta <= 0 ? 'nada: ya lo superas con cualquier resultado.' : falta + ' o más.')] };
    }),
    calc('Bajar la Resistencia con puntos de experiencia de agencia', [{ k: 'r', l: 'Resistencia actual del futuro agente', v: 3, min: 0 }, { k: 'x', l: 'Puntos de experiencia de agencia', v: 5, min: 0 }], v => {
      const { r, x } = bajaResistencia(v.r, v.x);
      return { base: null, lineas: [linea('Resistencia resultante:', String(r) + (r === 0 ? ' (el agente se rinde; hace falta un Compromiso de +1 como mínimo para usarlo).' : '.')), linea('Puntos sobrantes:', String(x) + '.'),
        nota('Bajar un nivel de Resistencia cuesta tantos puntos como la Resistencia que tiene: de +5 a +4 harán falta cinco puntos.')] };
    })
  ],
  utilizar: () => [
    calc('Resistencia de un futuro agente', CAMPOS_RESISTENCIA, v => {
      const { rec, bono, bruto, fin } = resistenciaDe(v);
      return { base: null, lineas: [linea('Resistencia:', String(fin) + (bruto < 1 ? ' (el mínimo es 1; la suma da ' + bruto + ').' : '.')),
        linea('Recursos contados:', rec + (bono ? ' (más de ' + (rec > 6 ? 'seis' : 'tres') + ': ' + sg(bono) + ').' : '.')),
        v.co ? nota('El agente odia al superior, que gana el Defecto Subordinados Complicados solo para este agente.') : null].filter(Boolean) };
    }),
    calc('Tirada de persuasión para un encargo', [{ k: 'e', l: 'Encargo', op: ENCARGOS.map((x, i) => [i, x[1]]) }, { k: 't', l: 'Tiempo disponible', op: TIEMPOS }, { k: 'r', l: 'Riesgo asociado', op: RIESGOS.map(x => [x[0], x[1]]) },
      { k: 'ca', l: 'Comunicación', v: 1 }, { k: 'h', l: 'Encanto, Intriga o Liderazgo (la mejor)', v: 2 }, { k: 'c', l: 'Compromiso del agente', v: 3, min: 0 }, { k: 'd', l: 'Penalización social del Don', v: 0, min: 0 }], v => {
      const df = Number(ENCARGOS[v.e][0]) + Number(v.t) + Number(v.r), tot = v.ca + v.h + v.c - v.d, falta = df - tot, pif = pifias[v.r];
      return { base: null, lineas: [linea('Factor de dificultad:', df + ' (' + ENCARGOS[v.e][0] + ' del encargo, ' + sg(Number(v.t)) + ' por el tiempo, ' + sg(Number(v.r)) + ' por el riesgo).'),
        linea('Tu total sin el dado:', tot + ' (Comunicación + Habilidad + Compromiso − Don).'), linea('Necesitas en el dado de estrés:', falta <= 0 ? 'nada: lo superas con cualquier resultado.' : falta + ' o más.'),
        linea('Dados de pifia de la tirada del agente:', pif + (pif === 1 ? ' dado.' : ' dados.')),
        nota('Para realizar el encargo el agente necesita un Compromiso de +1 como mínimo. Después el narrador resuelve la tarea con una tirada del agente contra el factor de dificultad fácil (6), difícil (12) o impresionante (18).')] };
    })
  ],
  mantener: () => [
    calc('Aumentar el Compromiso con puntos de experiencia de agencia', [{ k: 'c', l: 'Compromiso actual', v: 2, min: 0 }, { k: 'x', l: 'Puntos de experiencia de agencia', v: 3, min: 0 }, { k: 'd', l: 'Los puntos son de dinero (máximo +3)', chk: true }], v => {
      const n = subeCompromiso(v.c, v.x, Infinity).c;
      const tope = v.d ? 3 : 6, fin = Math.min(n, Math.max(tope, v.c));
      return { base: null, lineas: [linea('Compromiso resultante:', sg(fin) + (n > fin ? ' (el máximo es +' + tope + (v.d ? ' con dinero' : '') + ').' : '.')),
        nota('Se usa la misma progresión que las Artes (ArM5, pág. 62): subir al nivel n cuesta n puntos, contando desde el Compromiso actual. El máximo es +6, y con dinero solo se llega a +3.')] };
    }),
    calc('Dinero y Compromiso', [{ k: 'l', l: 'Libras míticas gastadas en bienes materiales', v: 1 }, { k: 'n', l: 'Suma de los niveles de Compromiso de todos los agentes', v: 10, min: 0 }], v => ({ base: null, lineas: [
      linea('Puntos de experiencia de agencia:', (v.l * 5) + ' (cinco por libra, cuatro chelines por punto).'),
      linea('Mantenimiento opcional:', Math.floor(v.n / 10) + ' veces lo que cuesta mantener a un sirviente de la alianza que no sea un especialista (uno por cada diez puntos de Compromiso, regla de «Alianzas»).'),
      nota('La equivalencia del dinero puede cambiar según el agente: el doble de puntos para un agente con pocos recursos, la mitad para uno adinerado.')] }))
  ]
};

/* ---------- el texto del libro */
function texto(S) {
  return S.bloques.map(b => {
    if (b.h) return h('h3', { class: 'm-sub', text: b.h });
    if (b.c) return h('h4', { class: 'm-sub4', text: b.c });
    if (b.f) return h('p', { style: 'border-left:3px solid var(--rule);padding:4px 10px;margin:8px 0' }, h('b', { text: b.f }));
    if (b.n) return h('p', { class: 'fh', text: b.n });
    if (b.l) return h('ul', { class: 'ef-list' }, b.l.map(x => h('li', { text: x })));
    if (b.caja != null) return h('aside', { class: 'cr-card', style: 'margin:10px 0' }, [b.caja ? h('p', null, h('b', { text: b.caja })) : null, ...b.p.map(x => h('p', { text: x }))].filter(Boolean));
    if (b.tabla) return tablaDe(b.tabla.t, b.tabla.cab, b.tabla.filas, b.tabla.nota);
    return h('p', { text: b.p });
  });
}

function viewAgencias(k) {
  page.innerHTML = '';
  document.title = 'Agencias — Europa Mítica';
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  page.append(h('h1', { class: 'doc-title', text: 'Agencias' }),
    h('p', { class: 'doc-blurb', text: 'El apéndice de «Casas de Hermes: Societates»: las redes de contactos mundanos de los magi. Cómo se reclutan, se utilizan y se mantienen los agentes, con las tablas de Resistencia y de Encargos y calculadoras de cada tirada.' }), area);
  area.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  return cargar().then(D => {
    const L = D.sec;
    const grupo = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Temas de las Agencias' }, L.map(t => h('button', { type: 'button', class: 'seg', 'data-k': t.id, onclick: () => show(t.id) }, t.n)));
    const panel = h('div');
    const show = (id, inicio) => {
      const t = L.find(x => x.id === id) || L[0], c = CALC[t.id] ? CALC[t.id](t) : null;
      grupo.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === t.id ? 'true' : 'false'));
      panel.replaceChildren(h('h2', { class: 'm-h', text: t.n }), h('p', { class: 'fh', text: 'Casas de Hermes: Societates, pp. ' + t.pags.replace('-', '–') + '.' }),
        ...(c ? [h('details', { class: 'cr-card', open: true }, [h('summary', null, h('b', { text: c.length > 1 ? 'Calculadoras' : 'Calculadora' })), ...c])] : []), ...texto(t));
      if (!inicio) history.replaceState(null, '', '#agencias--' + t.id);
    };
    area.replaceChildren(grupo, panel, h('p', { class: 'fh', text: 'Texto de ' + D.fuente + '. Las Virtudes y Defectos que se nombran (Contactos Sociales, Subordinados Complicados, Favores…) están en el compendio.' }));
    show(L.some(x => x.id === k) ? k : L[0].id, true);
  }).catch(() => { area.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el texto de las Agencias (data/agencias.json).' })); });
}

export { viewAgencias, bajaResistencia, CAMPOS_RESISTENCIA, ENCARGOS, resistenciaDe, RIESGOS, subeCompromiso, TIEMPOS };
