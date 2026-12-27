/* La creación de un animal mundano con las reglas del Bestiario del libro básico (cap. XIII), en la página de creación de criaturas
   (criaturaasist.js pone la página, la comprobación y los controles: ctx): Concepto y Tamaño, Características, Cualidades y Virtudes,
   Combate, y Habilidades y toques finales. Los animales no se compran con puntos: sus Características son las de su nicho y sus
   Cualidades las de su especie; la página calcula lo que sale de ellas (Características finales, Habilidades, Protección, Aguante,
   Fatiga, heridas y ataques con sus armas naturales) y avisa de lo que no cuadra. Las reglas están en bestiarioregla.js. */
import { imgSer } from '../imagenvd.js';
import { h } from '../base.js';
import { CHARS } from './state.js';
import { field } from './core.js';
import { sgn } from './rules.js';
import { heridasTxt } from './criaturas.js';
import * as G from './bestiarioregla.js';
import { AYUDA_HAB, AYUDA_VD, bloqueHab, bloqueVD, comoPj, efectosHab, lineaDato, lineaVD } from './criaturaelige.js';
import { habilidadesPx } from './criaturaregla.js';

const ABR = { Inteligencia: 'Ast', Percepción: 'Per', Presencia: 'Pre', Comunicación: 'Com', Fuerza: 'Fue', Vitalidad: 'Vit', Destreza: 'Des', Rapidez: 'Rap' };
const nota = t => h('p', { class: 'fh', text: t });
const parrafos = l => [].concat(l || []).map(nota);
const copia = o => JSON.parse(JSON.stringify(o));
const nv = v => (isFinite(Number(v)) && v !== '' && v != null ? Number(v) : 0);
const limpio = v => String(v == null ? '' : v).trim();
const dato = v => (v == null ? 'n/a' : sgn(v));
const mini = (cab, filas, titulo) => h('div', { class: 'tw' }, h('table', { class: 'mini' }, [titulo ? h('caption', { text: titulo }) : null,
  h('thead', null, h('tr', null, cab.map(t => h('th', { scope: 'col', text: t })))), h('tbody', null, filas.map(f => h('tr', null, f.map((x, i) => h(i ? 'td' : 'th', i ? { text: String(x) } : { scope: 'row', text: String(x) })))))].filter(Boolean)));
const FUENTE_A = 'Reglas y textos del capítulo XIII «Bestiario» de Ars Magica 5.ª edición (Atlas Games; edición española de Holocubierta), licencia CC BY-SA 4.0.';
const PAPEL_N = { magus: 'mago', companero: 'compañero', grog: 'grog' };
// las Virtudes y Defectos del compendio, por puntos (tipoFila: 'vm', 'vM', 'dm', 'dM' o 'g')
const puntosVD = l => {
  const pts = x => (/M$/.test(x.t || '') ? 3 : /m$/.test(x.t || '') ? 1 : 0);
  const ok = (l || []).filter(x => x && limpio(x.n));
  return { pv: ok.filter(x => /^v/.test(x.t || '')).reduce((s, x) => s + pts(x), 0), pd: ok.filter(x => /^d/.test(x.t || '')).reduce((s, x) => s + pts(x), 0) };
};

export function nuevaA() {
  return { reino: 'animal', v: 1, nombre: '', concepto: '', tam: 0, dTam: 0, car: {}, cual: [], vd: [], armas: [], otras: [], pelea: 0, duro: 0, fatiga: 0, hab: [],
    feroz: false, ferozCuando: '', conf: 1, confPts: 3, rasgos: [{ n: '', v: 2 }], apariencia: '' };
}

/* lo que sale de lo elegido: Características finales, Cualidades aplicadas, combate, Habilidades, Confianza y los avisos */
export function calculaA(cr) {
  const av = [];
  const veces = {};
  (cr.cual || []).forEach(q => { if (q && G.CUALIDAD(q.k)) veces[q.k] = Math.max(1, Math.trunc(nv(q.veces)) || 1); });
  // un ejemplar más grande o más pequeño que los de su especie: +2 Fuerza y −1 Rapidez por punto de Tamaño (o al revés)
  const dTam = Math.trunc(nv(cr.dTam)), base = {};
  CHARS.forEach(k => { base[k] = Math.trunc(nv((cr.car || {})[k])); });
  base.Fuerza += 2 * dTam; base.Rapidez -= dTam;
  // Pelea: la suya, o la de una fila de Habilidades con ese nombre
  // (las Habilidades van por PX, como las de un personaje; las de antes, por su nivel)
  const H = habilidadesPx(cr.hab, efectosHab(cr));
  const filaPelea = (cr.hab || []).find(x => limpio(x.n).toLowerCase() === 'pelea');
  const pelea = Math.max(Math.trunc(nv(cr.pelea)), filaPelea ? H.nivelDe(filaPelea) : 0);
  const B = G.construyeBestia({ car: base, cualidades: veces, armas: cr.armas || [], pelea: pelea, duro: cr.duro, fatiga: cr.fatiga });
  const car = B.car;
  // las demás armas naturales (coz, pico, cornamenta…): como las del libro, sobre la Rapidez, la Destreza + Pelea y la Fuerza
  const peleaFinal = (B.habilidades.find(x => x.n === 'Pelea') || {}).v || 0;
  const otras = (cr.otras || []).filter(a => limpio(a.n)).map(a => ({ n: limpio(a.n), ini: nv(car.Rapidez) + Math.trunc(nv(a.ini)), ata: a.sinAtq ? null : nv(car.Destreza) + peleaFinal + Math.trunc(nv(a.ata)),
    def: nv(car.Rapidez) + peleaFinal + Math.trunc(nv(a.def)), dan: a.sinDan ? null : nv(car.Fuerza) + Math.trunc(nv(a.dan)) }));
  const ataques = B.ataques.concat(otras);
  // Habilidades: las de sus Cualidades y las suyas; si coinciden, la más alta (como dice el libro)
  const habilidades = B.habilidades.map(x => Object.assign({}, x));
  (cr.hab || []).forEach(x => {
    const n = limpio(x.n), v = n ? H.nivelDe(x) : 0;
    if (!n || n.toLowerCase() === 'pelea') return;
    const o = habilidades.find(y => y.n.toLowerCase() === n.toLowerCase());
    if (o) { if (v > o.v) { o.v = v; if (limpio(x.esp)) o.esp = limpio(x.esp); } } else if (v > 0) habilidades.push({ n: n, v: v, esp: limpio(x.esp) });
  });
  if (veces.Domesticado && (cr.hab || []).some(x => /^supervivencia$/i.test(limpio(x.n)))) av.push('Domesticado: la bestia pierde sus Habilidades de Supervivencia; quítala de sus Habilidades.');
  if (pelea > 0 && !ataques.length) av.push('Tiene Pelea ' + pelea + ' pero ningún arma natural: elige alguna en Combate (o una Cualidad que la dé).');
  if (!ataques.length && !veces['Tímido'] && !veces['Luchador Defensivo']) av.push('Sin armas naturales no tiene ataques: elige alguna en Combate (las criaturas tímidas no suelen tenerlas: Tímido).');
  if ((veces['Depredador Acechante'] || veces['Depredador Persecutor']) && !ataques.length) av.push('Depredador: su especialidad de Pelea pasa a una de sus armas naturales, y no tiene ninguna.');
  if (veces['Apariencia Repugnante'] && veces['Aspecto Imponente']) av.push('Apariencia Repugnante y Aspecto Imponente se contradicen: la Presencia queda en −6 con la primera.');
  if (veces['Volador Veloz'] && !veces['Volador Consumado'] && !/vol|ave|pájaro|halc|águila|cuervo|búho|murciél/i.test(limpio(cr.concepto) + ' ' + limpio(cr.nombre))) av.push('Volador Veloz: la criatura tiene que poder volar (dilo en su concepto).');
  // Ferocidad (Virtud Menor de los animales): la que da Confianza, solo en su situación
  const feroz = !!cr.feroz, conf = Math.max(0, Math.trunc(nv(cr.conf))), confPts = Math.max(0, Math.trunc(nv(cr.confPts)));
  if (feroz && !limpio(cr.ferozCuando)) av.push('Ferocidad: di en qué situación puede gastar su Confianza (al defender su madriguera, acorralado…).');
  if (feroz && !conf) av.push('Ferocidad: con ella tiene Puntuación de Confianza (los animales del libro, 1 con 3 puntos).');
  const vd = puntosVD(cr.vd);
  return { car: car, base: base, tam: Math.trunc(nv(cr.tam)) + dTam, dTam: dTam, veces: veces, pro: B.pro, aguante: B.aguante, fatiga: B.fatiga, ataques: ataques, habilidades: habilidades,
    notas: B.notas, pelea: peleaFinal, feroz: feroz, conf: conf, confPts: confPts, pv: vd.pv, pd: vd.pd, avisos: av };
}

export function reinoA(ctx) {
  const { cr, pista, vivo, marca, numero, texto, area, lab, bloque, filas } = ctx;
  const calcula = calculaA;
  const pista2 = (t, l) => h('details', null, [h('summary', null, t)].concat(parrafos(l)));
  const vecesDe = k => { const q = cr.cual.find(x => x.k === k); return q ? Math.max(1, Math.trunc(nv(q.veces)) || 1) : 0; };
  const ponVeces = (k, v) => { cr.cual = cr.cual.filter(x => x.k !== k); if (v > 0) cr.cual.push({ k: k, veces: v }); marca(); };

  /* ---------------------------------------------------------------- 1. Concepto y Tamaño */
  function pConcepto() {
    return h('div', null, [
      ...parrafos(G.LIBRO.animales),
      field('Nombre', texto(() => cr.nombre, v => { cr.nombre = v; }, 'Lobo gris, el perro del molinero…'), null, 'req'),
      field('En una frase', texto(() => cr.concepto, v => { cr.concepto = v; }, 'Qué animal es y qué papel juega en la saga')),
      pista.papel ? nota('Papel en la saga: ' + (PAPEL_N[pista.papel] || pista.papel) + '. Las reglas de los animales no cambian con el papel; se guarda con la ficha.') : null,
      bloque('Tamaño de su especie', [numero(() => cr.tam, v => { cr.tam = v; }, 'Tamaño de su especie', 4.5), ...parrafos(G.LIBRO.tamano),
        mini(['Tamaño', 'Ejemplo'], G.EJEMPLOS_TAMANO, 'Ejemplos de Tamaño')]),
      bloque('Este ejemplar, más grande o más pequeño que los de su especie', [numero(() => cr.dTam, v => { cr.dTam = v; }, 'Diferencia de Tamaño', 4.5),
        ...parrafos(G.LIBRO.modificarTamano),
        vivo(K => 'Tamaño ' + sgn(K.tam) + (K.dTam ? ' (' + sgn(K.dTam) + ' sobre su especie: Fuerza ' + sgn(2 * K.dTam) + ', Rapidez ' + sgn(-K.dTam) + ')' : '') + '. Heridas: ' + heridasTxt(K.tam) + '.')])
    ].filter(Boolean));
  }

  /* ---------------------------------------------------------------- 2. Características */
  function pCar() {
    return h('div', null, [
      ...parrafos(G.LIBRO.estadisticas),
      bloque('Características de su especie (la Astucia va en lugar de la Inteligencia; pueden salirse de −5 a +5)', [
        h('div', { class: 'fld-row' }, CHARS.map(k => lab(ABR[k], numero(() => cr.car[k] || 0, v => { cr.car[k] = v; }, k, 4))))]),
      vivo(K => [h('b', { text: 'Con el Tamaño y las Cualidades: ' }), CHARS.map(k => ABR[k] + ' ' + sgn(K.car[k]) + (K.car[k] !== Math.trunc(nv(cr.car[k])) ? '*' : '')).join(', ') + '.',
        CHARS.some(k => K.car[k] !== Math.trunc(nv(cr.car[k]))) ? ' (* cambiada por el Tamaño del ejemplar o por sus Cualidades.)' : ''])
    ]);
  }

  /* ---------------------------------------------------------------- 3. Cualidades y Virtudes */
  function pCualidades() {
    const caja = h('div', { class: 'fld-row', style: 'flex-wrap:wrap' });
    G.CUALIDADES.forEach(q => {
      if (q.rep) caja.appendChild(h('label', { class: 'fh con-dib', title: q.t }, [imgSer(q, 'cualidad'), q.n + ' ', numero(() => vecesDe(q.n), v => { ponVeces(q.n, Math.max(0, Math.min(5, Math.trunc(nv(v))))); }, q.n, 3.5, { min: '0', max: '5' })]));
      else caja.appendChild(h('label', { class: 'fh con-dib', title: q.t }, [h('input', { type: 'checkbox', checked: vecesDe(q.n) ? true : null, onchange: ev => ponVeces(q.n, ev.target.checked ? 1 : 0) }), imgSer(q, 'cualidad'), ' ' + q.n]));
    });
    return h('div', null, [
      ...parrafos(G.LIBRO.cualidades),
      bloque('Cualidades (pasa el ratón por encima para leer cada una)', [caja,
        vivo(K => {
          const l = Object.keys(K.veces);
          if (!l.length) return nota('Sin Cualidades: elige las de su especie.');
          return h('ul', { class: 'ef-list' }, l.map(n => h('li', { class: 'con-dibli' }, [imgSer({ n: n }, 'cualidad'), h('b', { text: n + (K.veces[n] > 1 ? ' ×' + K.veces[n] : '') + ': ' }), G.CUALIDAD(n).t])));
        }, 'div')]),
      bloque('Virtudes y Defectos de su especie', [...parrafos(G.LIBRO.virtudesAnimales), nota(AYUDA_VD),
        ...bloqueVD({ lista: cr.vd, cambio: marca, pj: () => comoPj(cr), balance: balanceVD }),
        nota('Ferocidad (la Virtud que da Confianza a un animal) va en Habilidades y toques finales.')])
    ]);
  }
  const balanceVD = () => Object.assign(puntosVD(cr.vd), { cap: null, st: 'ok', msg: 'No tienen que equilibrarse: son las de su especie, no se dan para equilibrar el juego.' });

  /* ---------------------------------------------------------------- 4. Combate */
  function pCombate() {
    const armas = h('div', { class: 'fld-row', style: 'flex-wrap:wrap' }, G.ARMAS_NOMBRES.map(a => {
      const v = G.ARMAS[a], t = 'Ini ' + dato(v[0]) + ', Atq ' + dato(v[1]) + ', Def ' + dato(v[2]) + ', Daño ' + dato(v[3]);
      return h('label', { class: 'fh', title: t }, [h('input', { type: 'checkbox', checked: cr.armas.includes(a) ? true : null, onchange: ev => { cr.armas = cr.armas.filter(x => x !== a); if (ev.target.checked) cr.armas.push(a); marca(); } }), ' ' + a]);
    }));
    const [oCuerpo, oMas] = filas(cr.otras, { n: '', ini: 0, ata: 0, def: 0, dan: 0 }, [['n', 'Coz, pico, cornamenta…', 't', 12], ['ini', 'Ini', 'n', 4], ['ata', 'Atq', 'n', 4], ['def', 'Def', 'n', 4], ['dan', 'Daño', 'n', 4]]);
    return h('div', null, [
      bloque('Armas naturales del libro (todas usan Pelea, sin Fuerza, peso ni coste)', [armas,
        mini(['Arma', 'Ini', 'Atq', 'Def', 'Daño'], G.ARMAS_NOMBRES.map(a => [a].concat(G.ARMAS[a].map(dato)))),
        nota('Garras Grandes, Mordisco Potente, Astas/Cuernos Grandes y Presa, como Cualidades, ya dan su arma y sustituyen a la normal.')]),
      bloque('Otras armas naturales (lo que suman a la Rapidez, a la Destreza + Pelea y a la Fuerza)', [oCuerpo, oMas]),
      h('div', { class: 'fld-row' }, [lab('Pelea', numero(() => cr.pelea, v => { cr.pelea = v; }, 'Pelea', 4, { min: '0' })),
        lab('Duro (lo que suma al Aguante)', numero(() => cr.duro, v => { cr.duro = v; }, 'Duro', 4, { min: '0' })),
        lab('Niveles de Fatiga de más (Vigoroso…)', numero(() => cr.fatiga, v => { cr.fatiga = v; }, 'Niveles de Fatiga de más', 4, { min: '0' }))]),
      nota('Agresivo da Pelea 5 y Luchador Defensivo, Pelea 4: cuenta la más alta. Con Depredador Acechante o Persecutor, la especialidad de Pelea pasa a su primera arma natural.'),
      vivo(K => (K.ataques.length ? mini(['Ataque', 'Ini', 'Atq', 'Def', 'Daño'], K.ataques.map(a => [a.n, dato(a.ini), dato(a.ata), dato(a.def), dato(a.dan)]), 'Sus ataques (Pelea ' + K.pelea + ')') : nota('Sin ataques.')), 'div'),
      vivo(K => 'Aguante ' + sgn(K.aguante) + ' (Vitalidad ' + sgn(K.car.Vitalidad) + (K.pro ? ' + Protección ' + K.pro : '') + (nv(cr.duro) ? ' + Duro ' + nv(cr.duro) : '') + ') · Fatiga: ' + K.fatiga + ' · Heridas (Tamaño ' + sgn(K.tam) + '): ' + heridasTxt(K.tam) + '.'),
      pista2('Las bestias en el combate', G.LIBRO.combate.concat(G.LIBRO.armas))
    ]);
  }

  /* ---------------------------------------------------------------- 5. Habilidades y toques finales */
  function pFinal() {
    const [rCuerpo, rMas] = filas(cr.rasgos, { n: '', v: 2 }, [['n', 'Leal, Feroz, Asustadizo…', 't', 14], ['v', 'Valor', 'n', 4]]);
    return h('div', null, [
      bloque('Habilidades', [vivo(K => (K.habilidades.length ? [h('b', { text: 'Tiene: ' }), K.habilidades.map(x => x.n + ' ' + x.v + (x.esp ? ' (' + x.esp + ')' : '')).join(', ') + '.'] : 'Todavía sin Habilidades.')),
        nota('Las de sus Cualidades salen solas. Añade las de su especie con sus PX (los animales del libro no las compran con experiencia: pon los PX de su nivel); si una ya la da una Cualidad, cuenta la más alta. ' + AYUDA_HAB),
        ...bloqueHab({ lista: cr.hab, cambio: ctx.marca, pj: () => comoPj(cr), fx: () => efectosHab(cr), libre: true })]),
      bloque('Ferocidad', [ctx.casilla('Tiene la Virtud Ferocidad (menor, solo animales)', () => cr.feroz, v => { cr.feroz = v; if (v && !nv(cr.conf)) { cr.conf = 1; cr.confPts = 3; } }, true),
        cr.feroz ? texto(() => cr.ferozCuando, v => { cr.ferozCuando = v; }, 'Cuándo: al defender su madriguera, acorralado…', 24) : null,
        cr.feroz ? h('div', { class: 'fld-row' }, [lab('Puntuación de Confianza', numero(() => cr.conf, v => { cr.conf = v; }, 'Puntuación de Confianza', 4, { min: '0' })),
          lab('Puntos de Confianza', numero(() => cr.confPts, v => { cr.confPts = v; }, 'Puntos de Confianza', 4, { min: '0' }))]) : null,
        nota(G.FEROCIDAD)]),
      bloque('Rasgos de personalidad', [rCuerpo, rMas]),
      field('Apariencia', area(() => cr.apariencia, v => { cr.apariencia = v; }, 'Cómo es y cómo se comporta')),
      nota('Equipo (arreos, collar…) y Reputaciones, en la ficha de la criatura.')
    ]);
  }

  /* ---------------------------------------------------------------- los cálculos de cada paso */
  function lineas(K) {
    const nCual = Object.keys(K.veces).length, nAt = K.ataques.length;
    return [lineaDato('concepto', 'Tamaño', 'Tam.', sgn(K.tam), K.dTam ? 'el de su especie ' + sgn(K.tam - K.dTam) + ', y este ejemplar ' + sgn(K.dTam) : 'el de su especie'),
      lineaDato('car', 'Características', 'Car.', 'Fue ' + sgn(K.car.Fuerza) + ' · Vit ' + sgn(K.car.Vitalidad) + ' · Rap ' + sgn(K.car.Rapidez), 'sin presupuesto: las de su nicho, con el Tamaño y las Cualidades', 'libres'),
      lineaDato('cual', 'Cualidades', 'Cual.', nCual === 1 ? '1 Cualidad' : nCual + ' Cualidades', 'las de su especie: no se compran con puntos', String(nCual)),
      lineaVD(balanceVD(), 'cual'),
      Object.assign(lineaDato('combate', 'Ataques', 'Atq.', nAt ? K.ataques.map(a => a.n).join(', ') : 'ninguno', nAt ? 'Pelea ' + K.pelea + '; los valores salen solos' : 'sin armas naturales', String(nAt)), { st: nAt || K.veces['Tímido'] || K.veces['Luchador Defensivo'] ? 'ok' : 'warn' }),
      lineaDato('combate', 'Aguante', 'Ag.', sgn(K.aguante), 'Vitalidad' + (K.pro ? ', Protección ' + K.pro : '') + (nv(cr.duro) ? ', Duro' : '')),
      lineaDato('final', 'Habilidades', 'Hab.', K.habilidades.length === 1 ? '1 Habilidad' : K.habilidades.length + ' Habilidades', 'las de sus Cualidades y las de su especie', String(K.habilidades.length)),
      Object.assign(lineaDato('final', 'Confianza', 'Conf.', K.feroz ? K.conf + ' (' + K.confPts + ')' : 'ninguna', K.feroz ? 'por la Ferocidad, solo en su situación' : 'sin Ferocidad, un animal no tiene Confianza', K.feroz ? K.conf + ' (' + K.confPts + ')' : '—'),
        { st: K.feroz && (!K.conf || !limpio(cr.ferozCuando)) ? 'warn' : 'ok' })];
  }

  /* ---------------------------------------------------------------- lo creado, en forma de ficha */
  function aFicha() {
    const K = calcula(cr), partes = [];
    const vd = (cr.vd || []).filter(x => x && limpio(x.n)).map(x => limpio(x.n) + (x.detalle ? ' (' + limpio(x.detalle) + ')' : ''));
    if (K.feroz) vd.unshift('Ferocidad (' + limpio(cr.ferozCuando) + ')');
    partes.push('Virtudes y Defectos: ' + (vd.length ? vd.join(', ') : 'Ninguno') + '.');
    const cual = Object.keys(K.veces).map(n => n + (K.veces[n] > 1 ? ' ×' + K.veces[n] : ''));
    partes.push('Cualidades: ' + (cual.length ? cual.join(', ') : 'Ninguna') + '.');
    if (K.notas.length) partes.push(K.notas.join(' '));
    if (K.pro) partes.push('Protección ' + K.pro + ' (en el Aguante).');
    return { origen: 'reglas', nombre: limpio(cr.nombre), concepto: limpio(cr.concepto), tam: K.tam, car: K.car,
      c: { reino: '', poder: 0, forma: '', animal: true, edad: '', confianza: K.feroz ? K.conf + ' (' + K.confPts + ')' : '', ferocidad: K.feroz ? limpio(cr.ferozCuando) : '',
        aguante: K.aguante, fatiga: K.fatiga, ataques: K.ataques, habilidades: K.habilidades, poderes: [], cualidades: partes.join(' '),
        rasgos: (cr.rasgos || []).filter(r => limpio(r.n)).map(r => limpio(r.n) + ' ' + sgn(nv(r.v))).join(', '), vis: '', apariencia: limpio(cr.apariencia), penBono: 0, crea: copia(cr) } };
  }

  return { calcula: calcula, aFicha: aFicha, fuente: FUENTE_A, lineas: lineas, titulo: rehacer => (rehacer ? 'Rehacer animal' : 'Crear animal'),
    resumen: K => 'Tamaño ' + sgn(K.tam) + ' · Aguante ' + sgn(K.aguante) + ' · ' + K.ataques.length + ' ataques',
    paneles: [['concepto', 'Concepto y Tamaño', pConcepto], ['car', 'Características', pCar], ['cual', 'Cualidades y Virtudes', pCualidades], ['combate', 'Combate', pCombate], ['final', 'Habilidades y toques finales', pFinal]] };
}
