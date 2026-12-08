/* Crear una criatura paso a paso con las reglas de su reino, en cinco pasos y con una comprobación de lo que no cuadra. Esta ventana es
   la de todos los reinos (pestañas, controles, comprobación); cada reino pone sus pasos:
   - Reino Mágico (aquí): «Reinos de Poder: La Magia», cap. IV «Creación de Personajes Mágicos» (Concepto, Estación y Habilidades, Poder
     y Cualidades, Poderes, Toques finales); reglas en criaturaregla.js y textos del libro en criaturadatos.js.
   - Reino Feérico: «Reinos de Poder: Feérico», cap. III, en criaturaasistf.js (reglas en criaturareglaf.js, textos en criaturadatosf.js).
   - Reino Infernal: «Realms of Power: The Infernal», caps. IV (demonios y fantasmas infernales) y VIII (bestias corruptas), en
     criaturaasisti.js (reglas y textos en criaturareglai.js).
   - Reino Divino: «Realms of Power: The Divine», cap. II (los ángeles y sus coros), en criaturaasistd.js (reglas y textos en
     criaturareglad.js).
   Al terminar, lo creado pasa a la ficha de la criatura (criaturas.js), que guarda la creación (criatura.crea) para poder rehacerla. */
import { ARTS_F, h } from '../base.js';
import { CHARS } from './state.js';
import { field, inp, openModal, sel, toast } from './core.js';
import { sgn } from './rules.js';
import { ARMAS_NOMBRES, ataqueNatural, EJEMPLOS_TAMANO } from './bestiarioregla.js';
import { heridasTxt } from './criaturas.js';
import * as R from './criaturaregla.js';
import { CUALIDADES_M, ESTATUS_M, PODERES_HAB_M, TIPOS_M } from './criaturadatos.js';
import { LISTAS_F, nuevaF, PAPELES_F } from './criaturareglaf.js';
import { reinoF } from './criaturaasistf.js';
import { LISTAS_I, nuevaI } from './criaturareglai.js';
import { reinoI } from './criaturaasisti.js';
import { LISTAS_D, nuevaD } from './criaturareglad.js';
import { reinoD } from './criaturaasistd.js';
import { AYUDA_VD, bloqueHab, bloqueVD, comoPj, cuadroReglas, efectosHab, nombreVD } from './criaturaelige.js';

const ABR = { Inteligencia: 'Int', Percepción: 'Per', Presencia: 'Pre', Comunicación: 'Com', Fuerza: 'Fue', Vitalidad: 'Vit', Destreza: 'Des', Rapidez: 'Rap' };
const nota = t => h('p', { class: 'fh', text: t });
const parrafos = t => String(t || '').split('\n').filter(Boolean).map(p => h('p', { class: 'fh', text: p }));
const copia = o => JSON.parse(JSON.stringify(o));
const nv = v => (isFinite(Number(v)) && v !== '' && v != null ? Number(v) : 0);
const limpio = v => String(v == null ? '' : v).trim();
const VALOR_TXT = { CM: 'Cualidad Mayor, 3 puntos', Cm: 'Cualidad Menor, 1 punto', IM: 'Inferioridad Mayor, da 3 puntos', Im: 'Inferioridad Menor, da 1 punto' };
const FUENTE_M = 'Reglas y textos de «Reinos de Poder: La Magia», cap. IV «Creación de Personajes Mágicos» («Realms of Power: Magic», Atlas Games; edición española de Holocubierta), licencia CC BY-SA 4.0.';
const mini = (cab, filas, titulo) => h('div', { class: 'tw' }, h('table', { class: 'mini' }, [titulo ? h('caption', { text: titulo }) : null,
  h('thead', null, h('tr', null, cab.map(t => h('th', { scope: 'col', text: t })))), h('tbody', null, filas.map(f => h('tr', null, f.map((x, i) => h(i ? 'td' : 'th', i ? { text: String(x) } : { scope: 'row', text: String(x) })))))].filter(Boolean)));
const tablaTam = (tabla, mas) => mini(['Tamaño actual', 'Tamaño', 'Fuerza', 'Rapidez'], tabla.map(([t, d]) => [t, (mas ? '+' : '−') + d, (mas ? '+' : '−') + 2 * d, (mas ? '−' : '+') + d]), mas ? 'Gigantesco' : 'Minúsculo');
const dato = v => (v == null ? 'n/a' : sgn(v));

/* lo que empieza una creación de cada reino: la creación vacía y sus listas */
const INICIO = { magica: { nueva: R.nuevaM, listas: ['vd', 'hab', 'cual', 'poderes', 'rasgos', 'armas'] }, feerica: { nueva: nuevaF, listas: LISTAS_F }, infernal: { nueva: nuevaI, listas: LISTAS_I },
  divina: { nueva: nuevaD, listas: LISTAS_D } };

/* reino: 'magica', 'feerica', 'infernal' o 'divina'; cr0: la creación guardada de la criatura (para rehacerla) o nada; pista: lo que ya tiene la ficha
   ({ nombre, concepto, car, tam, habilidades, ataques, cualidades, rasgos, apariencia, aguante, fatiga, ferocidad, y reglas: si ya la hizo una de estas
   creaciones }; y, desde «Nuevo personaje» (nuevo.js), papel, pnj y alPlantilla(e): lo que hace al elegir una plantilla del Bestiario);
   alTerminar(base): recibe la criatura hecha, en la forma de las plantillas ({ origen, nombre, concepto, tam, car, c }) */
function openCreacion(reino, cr0, pista, alTerminar) {
  const ini = INICIO[reino];
  if (!ini) { toast('La creación con las reglas de ese reino todavía no está.'); return; }
  const cr = Object.assign(ini.nueva(), cr0 ? copia(cr0) : {}, cr0 ? {} : { nombre: limpio((pista || {}).nombre), concepto: limpio((pista || {}).concepto) });
  // el papel elegido en «Nuevo personaje», en los reinos cuyas reglas dependen de él (un PNJ feérico no equilibra sus Virtudes y Defectos;
  // el Feérico no tiene grogs: va como compañero)
  if (!cr0 && pista && pista.papel) {
    const P = reino === 'magica' ? R.PAPELES : reino === 'feerica' ? PAPELES_F : null;
    const p = reino === 'feerica' ? (pista.pnj ? 'pnj' : pista.papel === 'grog' ? 'companero' : pista.papel) : pista.papel;
    if (P && P.some(x => x[0] === p)) cr.papel = p;
  }
  ['car'].forEach(k => { if (!cr[k] || typeof cr[k] !== 'object') cr[k] = {}; });
  ini.listas.forEach(k => { if (!Array.isArray(cr[k])) cr[k] = []; });
  /* def: los pasos y las reglas del reino ({ calcula, paneles, resumen, aFicha, titulo, fuente }) */
  let def = null, PAN = [], K = null, cambiado = false, vivos = [], armado = false, actual = 'concepto';
  const comprobacion = h('div', { class: 'note', 'aria-live': 'polite' });
  const pasar = h('button', { type: 'button', class: 'btn' }, 'Pasar a la ficha');
  function refresca() {
    K = def.calcula(cr);
    vivos.forEach(f => f());
    comprobacion.replaceChildren(h('p', null, [h('b', { text: def.resumen(K) })]), K.avisos.length ? h('ul', { class: 'ef-list' }, K.avisos.map(a => h('li', { text: a }))) : h('p', { text: 'Todo cuadra con las reglas del libro.' }));
    if (armado) { armado = false; pasar.textContent = 'Pasar a la ficha'; }
  }
  /* un texto o unos nodos que se rehacen cada vez que cambia algo */
  const vivo = (fn, tag) => {
    const el = h(tag || 'p', { class: 'fh' });
    const f = () => { const r = fn(K); if (r instanceof Node || Array.isArray(r)) el.replaceChildren(...[].concat(r).filter(Boolean)); else el.textContent = r == null ? '' : String(r); };
    vivos.push(f); f();
    return el;
  };
  const marca = () => { cambiado = true; refresca(); };
  const numero = (get, set, label, w, attrs) => inp(String(get() == null || get() === '' ? 0 : get()), v => { set(v === '' ? 0 : Number(v)); marca(); }, Object.assign({ type: 'number', inputmode: 'numeric', 'aria-label': label, style: 'width:' + (w || 4.5) + 'em' }, attrs || {}));
  const texto = (get, set, ph, w) => inp(get() || '', v => { set(v); marca(); }, { placeholder: ph, 'aria-label': ph, style: w ? 'width:' + w + 'em' : null });
  const area = (get, set, ph) => h('textarea', { rows: 2, placeholder: ph, 'aria-label': ph, oninput: ev => { set(ev.target.value); cambiado = true; } }, get() || '');
  const lab = (t, ctl) => h('label', { class: 'fh' }, [t + ' ', ctl]);
  const bloque = (t, kids) => h('div', { class: 'fld' }, [h('span', { class: 'fl', text: t })].concat(kids.filter(Boolean)));
  const lista = (opts, get, set, label, rehace) => sel(opts, get(), v => { set(v); cambiado = true; if (rehace) show(actual); else refresca(); }, { 'aria-label': label });
  const casilla = (t, get, set, rehace) => h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: !!get(), onchange: ev => { set(ev.target.checked); cambiado = true; if (rehace) show(actual); else refresca(); } }), ' ' + t]);
  /* filas que se pueden añadir y quitar; cols: [clave, etiqueta, tipo ('t' texto, 'n' número, 's' lista, 'c' casilla), ancho, opciones] */
  const filas = (arr, vacio, cols, extra) => {
    const cuerpo = h('div');
    const dib = () => cuerpo.replaceChildren(...arr.map((x, i) => h('div', { class: 'rep-row' }, cols.map(([k, ph, tipo, w, ops]) =>
      tipo === 'n' ? numero(() => x[k], v => { x[k] = v; }, ph, w)
        : tipo === 's' ? sel(ops, x[k], v => { x[k] = v; marca(); }, { 'aria-label': ph })
          : tipo === 'c' ? h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: !!x[k], onchange: ev => { x[k] = ev.target.checked; marca(); } }), ' ' + ph])
            : texto(() => x[k], v => { x[k] = v; }, ph, w))
      .concat(extra ? [extra(x)] : [], [h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar', onclick: () => { arr.splice(i, 1); cambiado = true; dib(); refresca(); } }, '×')]))));
    dib();
    return [cuerpo, h('button', { type: 'button', class: 'lnk', onclick: () => { arr.push(Object.assign({}, vacio)); cambiado = true; dib(); refresca(); } }, '+ Añadir')];
  };
  const sig = k => { const p = PAN.find(x => x[0] === k); return h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => show(k) }, 'Siguiente: ' + p[1])]); };
  const zona = h('div', { class: 'mg-panel' }), tabs = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Pasos de la creación' });
  function show(k) {
    actual = k;
    tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k ? 'true' : 'false'));
    vivos = [];
    K = def.calcula(cr); // el paso se dibuja con lo que hay ahora (un cambio de clase puede dejar un K de otro tipo de criatura)
    zona.replaceChildren((PAN.find(p => p[0] === k) || PAN[0])[2]());
    refresca();
  }
  const abr = k => (k === 'Inteligencia' && !cr.intel ? 'Ast' : ABR[k]);
  /* lo que necesitan los pasos de otro reino */
  const ctx = { cr: cr, pista: pista || {}, K: () => K, vivo: vivo, marca: marca, numero: numero, texto: texto, area: area, lab: lab, bloque: bloque, lista: lista, casilla: casilla, filas: filas,
    sig: sig, show: show, refresca: refresca, sucio: () => { cambiado = true; }, registra: f => { vivos.push(f); f(); } };
  def = reino === 'feerica' ? reinoF(ctx) : reino === 'infernal' ? reinoI(ctx) : reino === 'divina' ? reinoD(ctx) : {
    calcula: c => R.calculaM(c, CHARS, efectosHab(c)), aFicha: aFicha, fuente: FUENTE_M, titulo: rehacer => (rehacer ? 'Rehacer criatura mágica' : 'Crear criatura mágica'),
    resumen: K => 'Poder ' + K.poder + (cr.forma ? ' (' + cr.forma + ')' : '') + ' · Cualidades: ' + K.gasto + ' de ' + K.puntos + ' puntos · Experiencia: ' + K.xpGasto + ' de ' + K.xp + ' · Maestría: ' + K.maeGasto + ' de ' + K.maeTotal,
    paneles: [['concepto', 'Concepto', pConcepto], ['estacion', 'Estación y Habilidades', pEstacion], ['poder', 'Poder y Cualidades', pPoder], ['poderes', 'Poderes', pPoderes], ['final', 'Toques finales', pFinal]] };
  PAN = def.paneles;
  K = def.calcula(cr);
  PAN.forEach((p, i) => tabs.appendChild(h('button', { type: 'button', class: 'seg', 'data-k': p[0], onclick: () => show(p[0]) }, (i + 1) + '. ' + p[1])));

  /* ---------------------------------------------------------------- 1. Concepto */
  function pConcepto() {
    const tipo = TIPOS_M.find(t => t[0] === cr.tipo) || TIPOS_M[0], est = ESTATUS_M.find(e => e[0] === cr.estatus) || ESTATUS_M[2];
    return h('div', null, [
      field('Nombre', texto(() => cr.nombre, v => { cr.nombre = v; }, 'Aeolus, el caballo mágico')),
      field('En una frase', texto(() => cr.concepto, v => { cr.concepto = v; }, 'Qué es y qué papel juega')),
      bloque('Tipo de ser mágico (Virtud Especial)', [lista(TIPOS_M.map(t => [t[0], t[1]]), () => cr.tipo, v => { cr.tipo = v; }, 'Tipo de ser mágico', true), ...parrafos(tipo[2]), nota('De forma inherente: ' + R.INHERENTES_TXT[cr.tipo])]),
      casilla('Inteligente (con Inteligencia; si no, Astucia, como un animal)', () => cr.intel, v => { cr.intel = v; }, true),
      cr.intel ? null : nota('Sin inteligencia no aprende ni estudia salvo que lo entrene alguien inteligente, no puede subir Habilidades que no tenga por naturaleza y no usa Puntos de Confianza salvo con la Virtud Ferocidad.'),
      h('div', { class: 'fld-row' }, [lab('Papel en la saga', lista(R.PAPELES, () => cr.papel, v => { cr.papel = v; }, 'Papel en la saga', true)), lab('Nivel de poder de la saga', lista(R.NIVELES, () => cr.nivel, v => { cr.nivel = v; }, 'Nivel de poder de la saga'))]),
      nota('El papel marca su Poder: un grog tiene más o menos el poder de un grog y no puede tener Virtudes, Defectos, Cualidades ni Inferioridades Mayores; un compañero tiene un estatus especial (lo más apropiado para muchos familiares).'),
      bloque('Estatus Social', [lista(ESTATUS_M.map(e => [e[0], e[1] + ' (' + e[2] + ')']), () => cr.estatus, v => { cr.estatus = v; }, 'Estatus Social', true), ...parrafos(est[3])]),
      bloque('Características (7 puntos como en la creación detallada: +1 cuesta 1, +2 cuesta 3, +3 cuesta 6; las negativas dan esos puntos; entre −3 y +3)', [
        h('div', { class: 'fld-row' }, CHARS.map(k => lab(abr(k), numero(() => cr.car[k] || 0, v => { cr.car[k] = v; }, k, 4, { min: '-5', max: '5' })))),
        lab('Puntos de más por Virtudes (Características Mejoradas: +3)', numero(() => cr.extraCar, v => { cr.extraCar = v; }, 'Puntos de más por Virtudes', 4, { min: '0' })),
        vivo(K => 'Gastados ' + K.ptsCar + ' de ' + K.presCar + '. Con el Tamaño y las Cualidades: ' + CHARS.map(k => abr(k) + ' ' + sgn(K.car[k])).join(', ') + ' (Tamaño ' + sgn(K.tam) + ').')]),
      bloque('Tamaño natural', [numero(() => cr.tam, v => { cr.tam = v; }, 'Tamaño natural', 4.5),
        nota('El de su forma verdadera si no fuera mágico (0 es un humano adulto). Suma dos veces el Tamaño a la Fuerza y lo resta de la Rapidez; Gigantesco y Minúsculo lo cambian después. Ejemplos: ' + EJEMPLOS_TAMANO.map(x => x[0] + ' ' + String(x[1]).toLowerCase()).join(', ') + '.'),
        cr.tipo === 'inanime' ? mini(['Poder', 'Tamaño mínimo'], R.TABLA_INANIME.map(x => [x[0], typeof x[1] === 'number' ? sgn(x[1]) : x[1]]), 'Inánime Mágico: Tamaño mínimo según su Poder') : null]),
      bloque('Virtudes y Defectos (las de su forma verdadera; el Estatus Social ya cuenta)', [
        nota(AYUDA_VD),
        ...bloqueVD({ lista: cr.vd, cambio: marca, pj: () => comoPj(cr), balance: () => ({ pv: K.pv, pd: K.pd, cap: cr.papel === 'grog' ? 3 : 10 }), con: ' con el Estatus Social', reglas: reglasVD }),
        vivo(K => 'Virtudes: ' + K.pv + ' puntos · Defectos: ' + K.pd + ' puntos, con el Estatus Social. Tienen que valer lo mismo, hasta 10 puntos de Defectos (un grog, 3). La Afinidad y la Maña ya cuentan en las Habilidades; lo demás que hagan (Duro, Característica Excepcional…) se apunta en su sitio.')]),
      sig('estacion')]);
  }

  /* las reglas de la pestaña de Virtudes y Defectos: las de «Reinos de Poder: La Magia» (cap. IV, Concepto) y las del libro básico */
  const reglasVD = () => cuadroReglas([
    ['companero', 'Compañeros y magos', ['Defectos hasta 10 puntos (mayor = 3, menor = 1); las Virtudes cuestan lo mismo y tienen que valer lo mismo que los Defectos.', 'Pueden llevar Virtudes y Defectos Mayores.']],
    ['grog', 'Grogs', ['Defectos hasta 3 puntos, y solo Menores: Virtudes y Defectos, todos Menores (tampoco Maestro ni Monstruo Mágico como Estatus Social).']]],
    cr.papel === 'grog' ? 'grog' : 'companero',
    'El Estatus Social (de Maestro Mágico a Monstruo Mágico) ya cuenta, y el tipo de ser mágico es una Virtud Especial sin coste. Si su concepto pide alguna Virtud o Defecto, va antes que las demás. Son las de su forma verdadera, lo más básico de ella: lo mágico son Cualidades e Inferioridades (en «Poder y Cualidades»). Un animal mágico tiene sin coste lo mismo que Sin Manos y Mudo, y sus Defectos de Personalidad pueden ser Rasgos; muchos cogen Indiferente al Don. Ferocidad solo la pueden coger los grogs, los que no son inteligentes y los que tienen Poca Determinación.');

  /* ---------------------------------------------------------------- 2. Estación y Habilidades */
  function pEstacion() {
    return h('div', null, [
      bloque('Estación', [lista(R.ESTACIONES.map(e => [e[0], e[1] + ' (' + e[2] + ' puntos de experiencia)']), () => cr.estacion, v => { cr.estacion = v; }, 'Estación'),
        nota('La Estación sustituye a la edad. Primavera: poco desarrollado, como un niño de unos cinco años. Verano: joven, como alguien de unos veinte. Otoño: maduro, unos 35, centrado en dos o tres áreas. Invierno: antiguo (no menos de 50), sabio, poderoso y distante.')]),
      bloque('Habilidades', [
        nota('Escribe los PX de cada Habilidad, como al crear un personaje: el nivel y lo que falta para el siguiente salen solos (nivel L = 5·L·(L+1)/2 PX: 1 = 5, 2 = 15, 3 = 30, 4 = 50, 5 = 75). Con Afinidad los PX cuentan ×1,5 y la Maña suma +2 al nivel.'),
        vivo(K => 'Experiencia gastada: ' + K.xpGasto + ' de ' + K.xp + ' (' + R.xpEstacion(cr.estacion) + ' de la Estación' +
          (K.xp !== R.xpEstacion(cr.estacion) ? ', ' + sgn(K.xp - R.xpEstacion(cr.estacion)) + ' por Habilidades Mejoradas o Mermadas y la maestría' : '') + ').'),
        ...bloqueHab({ lista: cr.hab, cambio: marca, pj: () => comoPj(cr), fx: () => efectosHab(cr) })]),
      nota('Para Habilidades que no sean Generales necesita una Virtud o un Defecto apropiado (las que lo piden lo dicen junto a su categoría); si su concepto incluye Habilidades innatas (como muchos animales), gasta primero en ellas.'),
      nota('Pelea da los ataques de sus armas naturales (con especialidad en un arma, +1 con ella). Penetración se suma a la Penetración de todos sus poderes. Meditación Mágica y Resistencia a una Forma, si tiene esas Cualidades, se añaden solas a nivel 1.'),
      sig('poder')]);
  }

  /* ---------------------------------------------------------------- 3. Poder y Cualidades */
  function pPoder() {
    const elegidas = h('div');
    const dibElegidas = () => {
      const l = cr.cual.map((x, i) => {
        const d = R.CUAL_M[x.k] || {};
        let op = null;
        if (d.op === 'car') op = sel([['', 'Característica…']].concat(CHARS.map(k => [k, k])), x.o || '', v => { x.o = v; marca(); }, { 'aria-label': 'Característica de ' + x.k });
        else if (d.op === 'forma') op = sel([['', 'Forma…']].concat(ARTS_F.map(f => [f, f])), x.o || '', v => { x.o = v; marca(); }, { 'aria-label': 'Forma de ' + x.k });
        else if (d.op === 'arma') op = cr.armas.length ? sel([['', 'Arma natural…']].concat(cr.armas.map(a => [a, a])), x.o || '', v => { x.o = v; marca(); }, { 'aria-label': 'Arma natural de ' + x.k }) : texto(() => x.o, v => { x.o = v; }, 'arma (elígelas en Toques finales)', 14);
        else if (d.op === 'txt') op = texto(() => x.o, v => { x.o = v; }, /Virtud/.test(x.k) ? 'Vigoroso, Vista Aguda…' : 'Cojo, Compulsión…', 14);
        return h('div', { class: 'rep-row' }, [h('span', { text: x.k + ' (' + VALOR_TXT[d.g] + ')' }), op,
          h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar ' + x.k, onclick: () => { cr.cual.splice(i, 1); cambiado = true; dibElegidas(); refresca(); } }, '×')].filter(Boolean));
      });
      elegidas.replaceChildren(...(l.length ? l : [nota('Todavía ninguna: elígelas abajo.')]));
    };
    dibElegidas();
    const grupo = ([g, titulo]) => h('details', { class: 'cr-card' }, [h('summary', null, [h('b', { text: titulo })]),
      ...CUALIDADES_M.filter(q => q.g === g).map(q => {
        const add = h('button', { type: 'button', class: 'btn ghost' }, 'Añadir');
        add.addEventListener('click', () => { cr.cual.push({ k: q.n, o: '' }); cambiado = true; dibElegidas(); refresca(); });
        vivos.push(() => { const d = R.CUAL_M[q.n]; add.disabled = (R.INHERENTES[cr.tipo] || []).includes(q.n) || (!d.rep && cr.cual.some(x => x.k === q.n)) || (cr.papel === 'grog' && (g === 'CM' || g === 'IM')); });
        return h('details', null, [h('summary', null, q.n), ...parrafos(q.t), q.n === 'Gigantesco' ? tablaTam(R.TABLA_GIGANTESCO, true) : q.n === 'Minúsculo' ? tablaTam(R.TABLA_MINUSCULO, false) : null, h('div', { class: 'actions' }, [add])].filter(Boolean));
      })]);
    const papelN = () => (R.PAPELES.find(x => x[0] === cr.papel) || R.PAPELES[1])[1].toLowerCase(), nivelN = () => (R.NIVELES.find(x => x[0] === cr.nivel) || R.NIVELES[1])[1].toLowerCase();
    return h('div', null, [
      bloque('Forma de su Poder', [lista([['', '—']].concat(ARTS_F.map(f => [f, f])), () => cr.forma, v => { cr.forma = v; }, 'Forma del Poder'), nota('La Forma asociada a su naturaleza mágica (normalmente la de su forma verdadera): la de su vis y la que cuenta para la Resistencia Mágica.')]),
      vivo(K => {
        const aum = K.cual.filter(x => x.k === 'Poder Aumentado').length, red = K.cual.filter(x => x.k === 'Poder Reducido').length, t = Math.trunc(nv(cr.tam));
        return [h('b', { text: 'Poder Mágico ' + K.poder }), ': ' + K.pBase + ' por ser ' + papelN() + ' en una saga de nivel ' + nivelN() +
          (cr.tipo === 'animal' && t ? (t > 0 ? ' − ' : ' + ') + Math.abs(t) + ' por su Tamaño natural (Animal Mágico)' : '') + (aum ? ' + ' + aum + ' (Poder Aumentado)' : '') + (red ? ' − ' + red + ' (Poder Reducido)' : '') + '. Se resta de todos sus Totales de Avance.'];
      }),
      mini(['Papel', 'Bajo', 'Medio', 'Alto', 'Legendario'], R.PAPELES.map(p => [p[1]].concat(R.PODER_TABLA[p[0]])), 'Puntuación de Poder inicial según el nivel de poder de la saga'),
      vivo(K => { const inf = K.puntos - K.pBase; return [h('b', { text: 'Puntos de Cualidad: ' + K.puntos }), ' (' + K.pBase + ' del Poder de la tabla' + (inf ? ' + ' + inf + ' de las Inferioridades' : '') + '); gastados ' + K.gasto + '. Las Menores valen 1 y las Mayores 3; las Inferioridades dan esos puntos.']; }),
      bloque('Cualidades e Inferioridades elegidas', [elegidas, vivo(K => (K.inherentes.length ? 'De su tipo, sin coste ni puntos: ' + K.inherentes.join(', ') + '.' : ''))]),
      ...R.GRUPOS_M.map(grupo),
      sig('poderes')]);
  }

  /* ---------------------------------------------------------------- 4. Poderes */
  function pPoderes() {
    const caja = h('div');
    const dib = () => {
      caja.replaceChildren(...cr.poderes.map((p, i) => {
        const t = R.TIPOS_PODER[p.tipo] ? p.tipo : 'menor';
        return h('div', { class: 'cr-card' }, [
          h('div', { class: 'rep-row' }, [texto(() => p.n, v => { p.n = v; }, 'Nombre del poder', 14),
            sel(R.TIPOS_PODER_ORDEN.map(x => [x, R.TIPOS_PODER[x].n]), t, v => { p.tipo = v; cambiado = true; dib(); refresca(); }, { 'aria-label': 'Tipo de poder' }),
            lab('Nivel', numero(() => p.nivel, v => { p.nivel = v; }, 'Nivel del efecto', 4.5)),
            ['menor', 'mayor', 'personal'].includes(t) ? h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: !!p.cons, onchange: ev => { p.cons = ev.target.checked; marca(); } }), ' constante (+1 magnitud)']) : null,
            sel([['', 'Forma…']].concat(ARTS_F.map(f => [f, f])), p.forma || '', v => { p.forma = v; marca(); }, { 'aria-label': 'Forma del poder' }),
            h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar el poder', onclick: () => { cr.poderes.splice(i, 1); cambiado = true; dib(); refresca(); } }, '×')].filter(Boolean)),
          h('div', { class: 'rep-row' }, [lab('Maestría: +Iniciativa', numero(() => p.mIni, v => { p.mIni = v; }, 'Puntos de maestría en Iniciativa', 4)),
            t === 'focalizado' ? lab('+5 al nivel máximo', numero(() => p.mFoc, v => { p.mFoc = v; }, 'Puntos de maestría en nivel máximo', 4)) : lab('−coste', numero(() => p.mCoste, v => { p.mCoste = v; }, 'Puntos de maestría en coste', 4))]),
          vivo(K => {
            const r = K.poderes[i];
            if (!r) return '';
            return 'Nivel ' + r.niveles + ' (magnitud ' + r.mag + ') · ' + (r.tipo === 'focalizado' ? 'coste: la magnitud del efecto (hasta ' + r.coste + '), nivel máximo ' + r.maximo
              : 'coste ' + r.coste + (r.coste !== r.base ? ' (' + r.base + ' sin maestría' + (r.tipo === 'ritual' && r.coste === r.minimo ? '; un Ritual no baja de ' + r.minimo : '') + ')' : '')) + ' · Iniciativa ' + sgn(r.ini) + ' · Penetración ' + (r.pen < 0 ? '−' + Math.abs(r.pen) : r.pen) + (r.tipo === 'ritual' ? ' · al usarlo resta ' + r.coste + ' de la Puntuación de Poder (o de los Puntos de Confianza)' : '') + '.';
          }),
          texto(() => p.dis, v => { p.dis = v; }, 'Diseño Hermético: MuAn 15 (base 5, +2 Solar)', 26),
          area(() => p.desc, v => { p.desc = v; }, 'Qué hace: Alcance, Duración, Objetivo y efecto')]);
      }));
      if (!cr.poderes.length) caja.appendChild(nota('Todavía ningún poder.'));
    };
    dib();
    const habituales = h('details', { class: 'cr-card' }, [h('summary', null, [h('b', { text: 'Poderes Mágicos Habituales (del libro)' })]),
      ...PODERES_HAB_M.map(e => h('details', null, [h('summary', null, e.n + ' · ' + (e.coste == null ? 'puntos variables' : e.coste + (e.coste === 1 ? ' punto' : ' puntos')) + ', Ini Rap ' + (e.ini == null ? '− coste' : e.ini ? (e.ini > 0 ? '+ ' : '− ') + Math.abs(e.ini) : '') + ', ' + e.forma),
        nota('A: ' + e.a + ', D: ' + e.d + ', O: ' + e.o + (e.ritual ? ', Ritual' : '') + '.'), ...parrafos(e.t), e.dis ? nota(e.dis) : null,
        h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => { cr.poderes.push(R.poderDeLibro(e)); cambiado = true; dib(); refresca(); toast('Añadido: ' + e.n + '. Elige su tipo si no tiene esa Cualidad.'); } }, 'Añadir este poder')])].filter(Boolean)))]);
    return h('div', null, [
      vivo(K => {
        const l = R.TIPOS_PODER_ORDEN.filter(t => K.nivelesDe[t]).map(t => R.TIPOS_PODER[t].n + ': ' + K.nivelesDe[t] + ' niveles (usados ' + K.usados[t] + ')');
        if (!l.length) return 'No tiene ninguna Cualidad de poder: elígelas en «Poder y Cualidades» (Poder Focalizado, Mayor y Ritual son Mayores; Poder Menor y Personal, Menores).';
        const de = [['focalizado', 'Focalizados'], ['mm', 'Mayores y Menores'], ['ritual', 'Rituales'], ['personal', 'Personales']].filter(([g]) => K.maeDe[g]).map(([g, t]) => K.maeDe[g] + ' de niveles sobrantes de los ' + t);
        if (K.general) de.push(sgn(K.general) + ' de Poderes ' + (K.general > 0 ? 'Mejorados' : 'Mermados'));
        return l.join(' · ') + '. Cada 5 niveles sobrantes dan 1 punto de maestría (para poderes del mismo tipo). Puntos de maestría: ' + K.maeTotal + (de.length ? ' (' + de.join(', ') + ')' : '') + '; gastados ' + K.maeGasto + '.';
      }),
      lab('Puntos de maestría en experiencia (5 puntos de experiencia cada uno en Concentración, Precisión o Penetración)', numero(() => cr.maeXP, v => { cr.maeXP = v; }, 'Puntos de maestría en experiencia', 4, { min: '0' })),
      caja,
      h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => { cr.poderes.push({ n: '', tipo: R.TIPOS_PODER_ORDEN.find(t => K.nivelesDe[t]) || 'menor', nivel: 10, cons: false, mIni: 0, mCoste: 0, mFoc: 0, forma: '', dis: '', desc: '' }); cambiado = true; dib(); refresca(); } }, 'Añadir un poder')]),
      habituales,
      mini(['Cualidad', 'Niveles', 'Efecto', 'Coste de Poder', 'Iniciativa'], R.TIPOS_PODER_ORDEN.map(t => { const x = R.TIPOS_PODER[t]; return [x.n, x.niveles, x.efecto, x.costeTxt, x.iniTxt]; }), 'Tipos de poder'),
      nota('La mitad de la magnitud se redondea hacia abajo, como en los ejemplos del libro. Los Poderes Rituales son como poco de nivel 20, y todo efecto de nivel 50 o más tiene que ser Ritual. Un poder Menor, Mayor o Personal puede ser constante: duración Solar, se activa solo al amanecer y al anochecer, y cuesta una magnitud más. Un Poder Personal tiene que ser de Alcance Personal o constante. Cada punto de maestría sube 1 la Iniciativa o baja 1 el coste (los Menores y Mayores pueden llegar a 0; los Rituales no bajan de la mitad de la magnitud, redondeando hacia arriba; los Focalizados no bajan); en un Poder Focalizado, también sube 5 su nivel máximo. Penetración = Poder − 5 × coste + Penetración.'),
      sig('final')]);
  }

  /* ---------------------------------------------------------------- 5. Toques finales */
  const ataquesDe = K => {
    const mods = R.modsArma(K.cual), pelea = K.habilidades.find(x => /^pelea$/i.test(x.n));
    return cr.armas.map(a => {
      const at = ataqueNatural({ rap: K.car.Rapidez, des: K.car.Destreza, fue: K.car.Fuerza }, pelea ? pelea.v : 0, !!(pelea && pelea.esp && pelea.esp.toLowerCase() === a.toLowerCase()), a);
      const m = mods[a];
      if (at && m) { at.ini += m.ini; at.def += m.def; if (at.ata != null) at.ata += m.ata; if (at.dan != null) at.dan += m.dan; }
      return at;
    }).filter(Boolean);
  };
  function pFinal() {
    const [rCuerpo, rMas] = filas(cr.rasgos, { n: '', v: 1, es: false }, [['n', 'Caballo, Orgulloso…', 't', 14], ['v', 'Valor', 'n', 4], ['es', 'Esencial (*)', 'c']]);
    const armas = h('div', { class: 'fld-row', style: 'flex-wrap:wrap' }, ARMAS_NOMBRES.map(a => h('label', { class: 'fh' }, [h('input', { type: 'checkbox', checked: cr.armas.includes(a), onchange: ev => { cr.armas = cr.armas.filter(x => x !== a); if (ev.target.checked) cr.armas.push(a); marca(); } }), ' ' + a])));
    return h('div', null, [
      bloque('Rasgos de Personalidad', [rCuerpo, rMas, nota('Al menos tres. El Rasgo Esencial (*) describe su forma verdadera, normalmente a +3 («Cuervo», «Persona», «Árbol»): no puede actuar en su contra y la magia no puede obligarle a traicionarlo.')]),
      bloque('Confianza', [vivo(K => (K.confianza ? 'Confianza ' + K.confianza + '.' : 'Sin Confianza.') + ' Tiene Confianza 1 (3) si es inteligente, no es un grog y no tiene Poca Determinación, o si tiene la Virtud Ferocidad; Confianza Mejorada suma 1 y dos Puntos.'),
        lab('Si tiene Ferocidad, cuándo puede usar su Confianza', texto(() => cr.feroz, v => { cr.feroz = v; }, 'al defender su madriguera', 18))]),
      bloque('Combate', [nota('Armas naturales (con la Habilidad Pelea; las armas de un humano van en el Equipo de la ficha):'), armas,
        lab('Aguante de más (Duro, armadura natural…)', numero(() => cr.aguanteExtra, v => { cr.aguanteExtra = v; }, 'Aguante de más', 4)),
        vivo(K => { const l = ataquesDe(K); return l.length ? mini(['Ataque', 'Ini', 'Atq', 'Def', 'Daño'], l.map(a => [a.n, dato(a.ini), dato(a.ata), dato(a.def), dato(a.dan)])) : nota('Sin armas naturales.'); }, 'div'),
        vivo(K => 'Aguante ' + sgn(K.aguante) + ' · Fatiga: ' + K.fatiga + ' · Heridas (Tamaño ' + sgn(K.tam) + '): ' + heridasTxt(K.tam) + '.')]),
      bloque('Vis', [vivo(K => (K.vis ? K.vis + (K.vis === 1 ? ' peón' : ' peones') + ' de vis ' + (cr.forma || '') : 'Sin vis') + ' (la Puntuación de Poder entre 5, redondeando hacia arriba).'),
        texto(() => cr.visDonde, v => { cr.visDonde = v; }, 'Dónde está: en los ojos, en el corazón…', 24)]),
      bloque('Recuperación del Poder', [vivo(K => {
        if (K.temporal) return nota('Poder Temporal: no recupera la Reserva cada día; solo descansando en un aura Mágica de al menos ' + Math.ceil(K.poder / 5) + ', y tarda una estación entera en recuperarla toda. Con vis la recupera al momento: 5 Puntos de Poder por peón de la Forma de su Poder, 2 por peón de otra. Cada herida le quita Puntos de Poder (Leve 1, Media 3, Grave e Incapacitado 5).');
        const fil = [];
        for (let a = 0; a <= 10; a++) { const r = R.recuperacionM(K.poder, a, K.recMejorada); fil.push([a ? 'Mágica ' + a : 'Ninguna (u otro reino)', a ? r.sub : 0, R.tiempoTxt(r.min), K.poder ? R.tiempoTxt(r.porPunto) : '—']); }
        return [nota('Descansando, recupera toda su Reserva de Poder en un tiempo que depende del aura: Total parcial = Aura − Poder / 5' + (K.recMejorada ? '; con Recuperación Mejorada, la mitad de tiempo' + (K.recMejorada > 1 ? ' cada vez' : '') : '') + '.'),
          mini(['Aura', 'Total parcial', 'Toda la Reserva', '1 punto cada'], fil)];
      }, 'div')]),
      field('Apariencia', area(() => cr.apariencia, v => { cr.apariencia = v; }, 'Cómo se muestra y qué quiere')),
      nota('Reputaciones y equipo, en la ficha de la criatura.')]);
  }

  /* ---------------------------------------------------------------- lo creado, en forma de ficha */
  function aFicha() {
    K = R.calculaM(cr, CHARS, efectosHab(cr));
    const tipoN = (TIPOS_M.find(t => t[0] === cr.tipo) || TIPOS_M[0])[1], estN = (ESTATUS_M.find(e => e[0] === cr.estatus) || ESTATUS_M[2])[1];
    const agrupa = l => { const m = new Map(); l.forEach(t => m.set(t, (m.get(t) || 0) + 1)); return [...m].map(([t, k]) => t + (k > 1 ? ' ×' + k : '')); };
    const esCual = k => R.VALOR_G[R.CUAL_M[k].g] > 0;
    const cualis = agrupa(K.cual.filter(x => esCual(x.k)).map(R.cualTxt)).concat(K.inherentes.filter(esCual).map(k => k + ' (de su tipo)'));
    const infs = agrupa(K.cual.filter(x => !esCual(x.k)).map(R.cualTxt)).concat(K.inherentes.filter(k => !esCual(k)).map(k => k + ' (de su tipo)'));
    const partes = [[tipoN, estN].concat(cr.vd.map(nombreVD).filter(Boolean)).join(', ') + '.'];
    if (cualis.length) partes.push('Cualidades Mágicas: ' + cualis.join(', ') + '.');
    if (infs.length) partes.push('Inferioridades Mágicas: ' + infs.join(', ') + '.');
    const forma = cr.forma || '';
    const poderes = K.poderes.filter(p => limpio(p.n)).map(p => {
      const T = R.TIPOS_PODER[p.tipo], dis = limpio(p.dis);
      const diseno = /Poder (Focalizado|Menor|Mayor|Ritual|Personal)/.test(dis) ? dis : (dis || 'Efecto de nivel ' + p.niveles) + ': ' + T.n + (p.cons ? ', constante' : '');
      return { n: limpio(p.n), coste: p.coste, ini: p.ini, forma: p.forma || forma,
        desc: [limpio(p.desc), diseno + '.', p.tipo === 'focalizado' ? 'Cuesta la magnitud del efecto (hasta ' + p.coste + '); nivel máximo ' + p.maximo + '.' : '', p.tipo === 'ritual' ? 'Al usarlo resta su coste de la Puntuación de Poder (o de los Puntos de Confianza).' : ''].filter(Boolean).join(' ') };
    });
    const est = R.ESTACIONES.find(e => e[0] === cr.estacion) || R.ESTACIONES[0];
    return { origen: 'reglas', nombre: limpio(cr.nombre), concepto: limpio(cr.concepto), tam: K.tam, car: K.car,
      c: { reino: 'magica', poder: K.poder, forma: forma, animal: !cr.intel, edad: est[1] + ' (Estación)', confianza: K.confianza, ferocidad: K.ferocidad ? limpio(cr.feroz) : '',
        aguante: K.aguante, fatiga: K.fatiga, ataques: ataquesDe(K), habilidades: K.habilidades, poderes: poderes, cualidades: partes.join(' '),
        rasgos: K.rasgos.map(r => limpio(r.n) + (r.es ? '*' : '') + ' ' + sgn(nv(r.v))).join(', '),
        vis: K.vis ? K.vis + (K.vis === 1 ? ' peón' : ' peones') + ' de vis ' + forma + (limpio(cr.visDonde) ? ', ' + limpio(cr.visDonde) : '') : '',
        apariencia: limpio(cr.apariencia), penBono: K.penetracion, crea: copia(cr) } };
  }

  pasar.addEventListener('click', () => {
    K = def.calcula(cr);
    if (!limpio(cr.nombre)) { toast('Ponle un nombre (en Concepto).'); show('concepto'); return; }
    if (K.avisos.length && !armado) { armado = true; pasar.textContent = 'Pasar aunque no cuadre (' + K.avisos.length + (K.avisos.length === 1 ? ' aviso)' : ' avisos)'); toast('Hay cosas que no cuadran con las reglas: míralas en la comprobación.'); return; }
    cambiado = false; close(); alTerminar(def.aFicha());
  });
  const pie = h('p', { class: 'fh', text: def.fuente });
  // una nueva puede empezar desde una criatura de su reino del Bestiario: se deja este paso a paso y se abre su ficha ya rellena
  const plantilla = pista && pista.alPlantilla ? h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost',
    onclick: () => import('./bestiarioasist.js').then(m => m.plantillaCriatura(e => { cambiado = false; close(); pista.alPlantilla(e); }, cambiado, reino)) }, 'Empezar desde una plantilla'),
    h('span', { class: 'fh', text: 'Una de las criaturas de su reino del Bestiario del libro, con su ficha ya rellena (sin este paso a paso).' })]) : null;
  const close = openModal(def.titulo(!!cr0), [plantilla, tabs, zona, comprobacion, pie].filter(Boolean), [pasar, h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cancelar')],
    () => (cambiado ? 'La creación está a medias: si cierras, se pierde.' : ''));
  // tan ancha como el editor de personajes, para las filas de Virtudes y Defectos y la rejilla de Habilidades
  const card = [...document.querySelectorAll('.modal-card')].pop(); if (card) { card.classList.add('env-card'); card.style.width = 'min(1180px, 100%)'; card.style.maxWidth = 'none'; }
  show('concepto');
}

export { openCreacion };
