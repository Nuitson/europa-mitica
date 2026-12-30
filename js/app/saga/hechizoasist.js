/* Hechizos en la mesa (libro básico, cap. IX): el «Asistente de hechizos» de la ficha de un magus (junto a «Magia Hermética»).
   Variantes de un hechizo y sus límites, tamaño del objetivo, sentidos mágicos y protecciones, y duraciones. Las reglas están en hechizoregla.js. */
import { apaga, h } from '../base.js';
import { ARTS_F, ARTS_T } from '../base.js';
import { S } from './state.js';
import { dbWrite, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { calc, canWrite, entriesOf, habLevel, numv } from './rules.js';
import { basesDe } from '../guias.js';
import * as R from './hechizoregla.js';
import { gruposMisterio, leeMisterio, magMisterio, misteriosDe } from './rdomisterio.js';

const nota = t => h('p', { class: 'fh', text: t });
const notas = (...ts) => ts.map(nota);
const salida = () => h('p', { class: 'note', 'aria-live': 'polite' });
const nom = l => l.map(x => x[0]);
const lista = (l, v, on, lab) => sel(nom(l), v, on, { 'aria-label': lab });
function num(label, val, on, attrs) {
  const i = inp(val == null ? '' : String(val), v => on(v), Object.assign({ type: 'number', inputmode: 'numeric', style: 'width:5.5em', 'aria-label': label }, attrs || {}));
  return h('label', { class: 'fh' }, [label + ' ', i]);
}
const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);

function openHechizoAsist(pjId, panel) {
  const pj = pjId ? S.pj[pjId] : null, ctx = { id: pjId, pj: pj, can: !!pj && canWrite(), c: pj ? calc(pj, entriesOf(pjId)) : null };
  const PAN = [['var', 'Variantes y límites', pVar], ['tam', 'Tamaño del objetivo', pTam], ['sen', 'Sentidos y protecciones', pSen], ['dur', 'Duraciones', pDur]];
  const area = h('div', { class: 'mg-panel' }), tabs = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Asistente de hechizos' });
  function show(k) {
    tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k ? 'true' : 'false'));
    area.replaceChildren((PAN.find(p => p[0] === k) || PAN[0])[2](ctx));
  }
  PAN.forEach(p => tabs.appendChild(h('button', { type: 'button', class: 'seg', 'data-k': p[0], onclick: () => show(p[0]) }, p[1])));
  const pie = h('p', { class: 'fh', text: 'Texto de «Ars Magica» 5.ª edición, cap. IX «Hechizos» (Atlas Games; edición española de Holocubierta), licencia CC BY-SA 4.0.' });
  const close = openModal('Asistente de hechizos' + (pj ? ' · ' + pj.nombre : ''), [tabs, area, pie], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  show(PAN.some(p => p[0] === panel) ? panel : 'var');
}

/* =================================================================== Variantes y límites */
function pVar(ctx) {
  const { pj } = ctx, root = h('div'), out = salida(), av = h('ul', { class: 'ef-list' });
  const st = { nom: '', tec: '', forma: '', nivel: '', ritual: false, de: { alc: 'Personal', dur: 'Momentánea', obj: 'Individuo' }, a: { alc: 'Personal', dur: 'Momentánea', obj: 'Individuo' } };
  const al = h('div', { class: 'fld-row' }), nu = h('div', { class: 'fld-row' });
  // those of the Mysteries and Virtues he has (rdomisterio.js); a Duration with a second one, once with each
  const MIST = pj ? misteriosDe(pj, ctx.c) : [], magO = (k, v) => magMisterio(k, v, s => R.mag('dur', s)), leeM = (k, v) => (R.mag(k, v) == null ? leeMisterio(k, v) : null);
  const suyos = k => gruposMisterio(MIST, k).flatMap(([, ps]) => ps.flatMap(p => (p.seg ? R.DURACIONES.map(([s]) => p.n + ' + ' + s) : [p.n])));
  const ritM = o => ['alc', 'dur', 'obj'].some(k => { const r = leeM(k, o[k]); return r && (r.p.rit || R.mag('dur', r.seg) === 4); });
  const base = (cat, k, lab, o) => { const v = R.mag(k, o[k]) == null ? o[k] : R.nombreCanon(k, o[k]), L = cat.concat(suyos(k).map(n => [n])); return lista(L.some(x => x[0] === v) ? L : L.concat([[v]]), v, y => { o[k] = y; draw(); }, lab); };
  function pinta() {
    al.replaceChildren(h('span', { class: 'fl', text: 'Ahora' }), base(R.ALCANCES, 'alc', 'Alcance actual', st.de), base(R.DURACIONES, 'dur', 'Duración actual', st.de), base(R.OBJETIVOS, 'obj', 'Objetivo actual', st.de));
    nu.replaceChildren(h('span', { class: 'fl', text: 'Variante' }), base(R.ALCANCES, 'alc', 'Alcance nuevo', st.a), base(R.DURACIONES, 'dur', 'Duración nueva', st.a), base(R.OBJETIVOS, 'obj', 'Objetivo nuevo', st.a));
  }
  function draw() {
    const niv = numv(st.nivel), v = R.variante(niv, st.de, st.a, magO), lm = R.limites({ nivel: v.nivel, alc: st.a.alc, dur: st.a.dur, obj: st.a.obj, ritual: st.ritual }), ml = Math.abs(v.delta);
    out.textContent = !niv ? 'Escribe el nivel del hechizo de partida.'
      : 'De nivel ' + niv + ' a nivel ' + v.nivel + (v.delta === 0 ? ' (los parámetros están al mismo nivel: no cambia)' : (v.delta > 0 ? ': sube ' : ': baja ') + plural(ml, 'magnitud', 'magnitudes') + ' (' + (v.delta > 0 ? '+' : '−') + ')') + '.'
      + (lm.nivelRitual !== v.nivel ? ' Como ritual cuenta como nivel ' + lm.nivelRitual + '.' : '');
    av.replaceChildren(...lm.av.map(t => h('li', { text: t })));
    ['alc', 'dur', 'obj'].forEach(k => { const r = leeM(k, st.a[k]), t = r && r.p.av ? r.p.av(Object.assign({ tec: st.tec, forma: st.forma }, st.a)) : ''; if (t) av.appendChild(h('li', { text: t })); });
    if (lm.ritualObligado || (!st.ritual && ritM(st.a))) av.appendChild(h('li', { text: 'Con estos parámetros tiene que ser un ritual.' }));
    apaga(add, !ctx.can ? 'Solo quien puede editar la ficha añade variantes.' : !st.tec || !st.forma ? 'Elige la Técnica y la Forma.' : !niv ? 'Indica el nivel.' : '');
    add._n = !st.ritual && ritM(st.a) ? Math.max(20, lm.nivelRitual) : lm.nivelRitual;
  }
  const add = h('button', { type: 'button', class: 'btn' }, 'Añadir la variante a la ficha');
  add.addEventListener('click', async () => {
    const x = { n: (st.nom || 'Hechizo') + ' (variante)', tec: st.tec, forma: st.forma, nivel: String(add._n), alc: st.a.alc, dur: st.a.dur, obj: st.a.obj };
    if (st.ritual || ritM(st.a) || R.limites({ nivel: add._n, alc: st.a.alc, dur: st.a.dur, obj: st.a.obj, ritual: false }).ritualObligado) x.ritual = true;
    add.disabled = true;
    const patch = { hechizos: (pj.hechizos || []).concat([x]) };
    const ok = await dbWrite(() => S.db.doc('personajes/' + ctx.id).update(stamp(patch)), 'Variante añadida a la ficha');
    if (ok) { localPut('pj', ctx.id, Object.assign({}, S.pj[ctx.id], patch)); Object.assign(pj, patch); } else toast('No se pudo guardar.');
    add.disabled = false;
  });
  const carga = pj && (pj.hechizos || []).length ? sel([['', 'Cargar un hechizo de la ficha…']].concat(pj.hechizos.map((x, i) => [String(i), (x.n || 'Sin nombre') + (x.nivel ? ' (' + x.nivel + ')' : '')])), '', v => {
    const x = pj.hechizos[Number(v)]; if (!x) return;
    st.nom = x.n || ''; st.tec = x.tec || ''; st.forma = x.forma || ''; st.nivel = x.nivel || ''; st.ritual = !!x.ritual;
    ['alc', 'dur', 'obj'].forEach(k => { const c = R.nombreCanon(k, x[k]); st.de[k] = R.mag(k, x[k]) == null && magO(k, x[k]) == null ? st.de[k] : c; st.a[k] = st.de[k]; });
    nivIn.value = st.nivel; ritIn.checked = st.ritual; pinta(); draw();
  }, { 'aria-label': 'Hechizo de la ficha' }) : null;
  const nivIn = inp('', v => { st.nivel = v; draw(); }, { type: 'number', inputmode: 'numeric', style: 'width:5.5em', 'aria-label': 'Nivel del hechizo de partida' });
  const ritIn = h('input', { type: 'checkbox', onchange: ev => { st.ritual = ev.target.checked; draw(); } });
  root.append(...notas('Si quieres inventar un hechizo a partir de otro que utilice las mismas Artes, pero que tenga diferentes parámetros, tendrás que consultar las listas de Alcances, Duraciones y Objetivos para calcular su nivel. Por cada categoría que subas dentro de un parámetro, sumarás una magnitud (cinco niveles) al nivel del hechizo. Por cada categoría que bajes, restarás una magnitud (cinco niveles).',
      'Por debajo de nivel 5, añadir o quitar una magnitud solo suma o resta un nivel, respectivamente. Por lo tanto, quitar una magnitud a un nivel 5 es un nivel 4, y una magnitud por encima de nivel 2 es un nivel 3.',
      'Los parámetros de más abajo que se encuentren juntos pero separados por una barra (como Toque/Ocular) en realidad representan diferentes Alcances, pero comparten el mismo nivel de dificultad. No son intercambiables, solo equivalentes.'),
    carga ? h('div', { class: 'fld-row' }, [carga]) : null,
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Nivel de partida ', nivIn]), h('label', { class: 'chk' }, [ritIn, h('span', { text: 'Es un ritual' })])]), al, nu, out, av,
    ctx.can ? h('div', { class: 'actions' }, [add]) : null,
    ...notas('Los hechizos formulaicos y espontáneos no pueden tener duración Anual. Los hechizos formulaicos y espontáneos no pueden tener Objetivo Límite. Pueden tener objetivo Vista si son hechizos de sentidos mágicos. Los hechizos formulaicos y espontáneos no pueden tener un nivel mayor a 50. Los hechizos rituales son siempre al menos de nivel 20, incluso si el cálculo de su nivel fuera menor.',
      'Debes utilizar el Arte que tenga menor puntuación respecto al requisito, teniendo en cuenta que si el requisito es una Forma solo se comparan las Formas, y si es una Técnica solo se comparan las Técnicas.'));
  pinta(); draw();
  return root;
}

/* =================================================================== Tamaño del objetivo */
function pTam(ctx) {
  const root = h('div'), out = salida(), out2 = salida(), tipos = Object.keys(R.TAM_BASE).concat(['Límite']);
  const st = { tipo: 'Individuo', forma: 'Corpus', veces: '', k: 0 }, bs = h('p', { class: 'note' });
  function draw() {
    const b = basesDe(st.forma)[0], v = numv(st.veces), mg = R.magsDeTamano(st.tipo, v);
    bs.textContent = R.TAM_TXT[st.tipo] + (st.tipo !== 'Límite' && b ? ' ' + String(b.x).replace(/\s+/g, ' ') : '');
    const un = st.tipo === 'Límite' ? 'metros de diámetro' : 'veces el tamaño base';
    out.textContent = !v ? 'Escribe el tamaño que quieres afectar (' + un + ').' : 'Para afectar ' + (st.tipo === 'Límite' ? v + ' m de diámetro' : v + ' ' + (v === 1 ? 'vez' : 'veces') + ' el tamaño base de ' + st.tipo) + ' hacen falta ' + plural(mg, 'magnitud', 'magnitudes') + ' más sobre el nivel base de la guía (' + (mg * 5) + ' niveles desde 5 en adelante).' + (st.forma === 'Intellego' ? '' : '');
    const t = R.tamanoCon(st.tipo, st.k);
    out2.textContent = 'Con ' + plural(st.k, 'magnitud', 'magnitudes') + ' añadidas se afecta hasta ' + (st.tipo === 'Límite' ? Math.round(t) + ' m de diámetro' : (Math.round(t * 100) / 100) + ' veces el tamaño de un Individuo estándar (' + st.tipo + ')') + '.';
  }
  root.append(...notas('Los objetivos de los hechizos de Ars Magica dependen del tipo de objeto del que estamos hablando, no de su tamaño. Un guijarro y una de las piedras de Stonehenge son ambos Individuo, y el interior de una pequeña cabaña y la nave de una catedral son Sala.',
      'De todas formas, el tamaño del objetivo es importante a la hora de determinar el nivel del hechizo, con la única excepción de la magia de Intellego. Cada Forma tiene un tamaño base para el objetivo Individuo, y los objetivos de ese tamaño o menor pueden ser afectados por un hechizo con el nivel básico. Añadir una magnitud (cinco niveles) al hechizo multiplica por diez el tamaño máximo del objetivo. Depende de la masa del objetivo, por lo que un potenciador de cinco niveles para un hechizo de Corpus permitiría al magus afectar a un gigante de hasta cinco metros de alto, no de quince metros. Un hechizo diseñado para afectar a un tamaño concreto puede afectar a objetivos de dicho tamaño o más pequeños, pero no mayores. No es posible inventar hechizos de niveles inferiores que afecten objetivos más pequeños; el nivel del hechizo que afecte al objetivo base es un límite absoluto.',
      'Esta regla no debería aplicarse con precisión matemática. Una aproximación del narrador sería suficiente si a los jugadores les parece bien. En caso de discrepancia, se podría hacer un cálculo más preciso para resolver el hecho en sí, aunque como esto llevaría su tiempo sería mejor reservarlo para idear lo que un hechizo formulaico podría hacer exactamente.',
      'Hechizos de Intellego: No se ven afectados por el tamaño del objetivo. Incrementar Tamaño: Multiplica el tamaño por diez por cada magnitud añadida al hechizo.'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Objetivo ', sel(tipos, st.tipo, v => { st.tipo = v; draw(); }, { 'aria-label': 'Objetivo' })]), h('label', { class: 'fh' }, ['Forma ', sel(ARTS_F, st.forma, v => { st.forma = v; draw(); }, { 'aria-label': 'Forma' })])]), bs,
    h('div', { class: 'fld-row' }, [num('Tamaño que quieres afectar (veces el base; metros en Límite)', '', v => { st.veces = v; draw(); }, { style: 'width:6.5em' })]), out,
    h('div', { class: 'fld-row' }, [num('Magnitudes añadidas', 0, v => { st.k = Math.max(0, numv(v)); draw(); }, { min: '0' })]), out2,
    ...notas('Ten en cuenta que un hechizo que afecte a un Individuo es cinco niveles inferior que un hechizo que afecte a una Parte del mismo tamaño. Ten en cuenta que un hechizo que afecte a un Individuo grande es cinco niveles inferior que un hechizo que afecte a un Grupo con la misma masa total.',
      'El objetivo de un hechizo de Creo suele ser el objeto creado. El objetivo sería siempre Individuo o Grupo. Un hechizo de Creo con Objetivo Sala no se puede usar para llenar una habitación. En vez de ello, utiliza el objetivo Grupo con un modificador de tamaño adecuado.'));
  draw();
  return root;
}

/* =================================================================== Sentidos mágicos y protecciones */
function pSen(ctx) {
  const root = h('div'), out = salida();
  const st = { guia: '', alc: 'Toque', dur: 'Anillo', obj: 'Círculo' };
  function draw() {
    const g = numv(st.guia);
    if (!g) { out.textContent = 'Escribe el nivel de la guía de protección para ese tipo de ser.'; return; }
    const v = R.proteccion(g, st.alc, st.dur, st.obj), lm = R.limites({ nivel: v.nivel, alc: st.alc, dur: st.dur, obj: st.obj, ritual: false });
    out.textContent = 'Protección de nivel ' + v.nivel + (v.delta ? ' (' + (v.delta > 0 ? '+' : '−') + plural(Math.abs(v.delta), 'magnitud', 'magnitudes') + ' sobre la guía)' : ' (el de la guía)') + '.' + (lm.ritualObligado ? ' Con estos parámetros tiene que ser un ritual.' : '');
  }
  root.append(h('h4', { class: 'sh-rub', text: 'Sentidos mágicos (Intellego)' }),
    ...notas('Los hechizos de Intellego pueden otorgarle sentidos mágicos a una persona. Estos hechizos le permiten al receptor darse cuenta de cosas que no podría percibir normalmente, dependiendo del sentido que sea alterado por el lanzador. La distancia del hechizo es la distancia al receptor.',
      'Es posible otorgar sentidos mágicos a varias personas lanzando un solo hechizo, pero requeriría magia de Muto Mentem, con requisito de la Forma Intellego.',
      'Cada sentido mágico objetivo garantiza al receptor información a través de uno de sus sentidos. Es fácil distinguir esta información de la mundana que se percibe a través del mismo sentido, pero está sujeta a las mismas limitaciones que el sentido mundano. Así pues, un sentido mágico que mejore el olfato es bastante pobre indicando direcciones y puede burlarse dependiendo de la dirección del viento, mientras que un sentido mágico que afecte a la vista sería inútil en la oscuridad.',
      'Los sentidos mágicos deben penetrar la Resistencia Mágica de los objetivos sentidos, así como la del receptor (si la tuviera), por lo que es importante recordar la Penetración de un sentido mágico para futuras consultas. El sentido mundano a través del cual el sentido mágico proporciona información no necesita penetrar ninguna Resistencia Mágica. Un solo hechizo concede un único sentido mágico. Para conceder varios sentidos mágicos, debes lanzar múltiples hechizos.'),
    h('ul', null, R.SENTIDOS.map(s => h('li', { text: s[0] + ': ' + s[3] + ' (' + (s[2] ? '+' + s[2] : '+0') + (s[2] === 1 ? ' magnitud' : ' magnitudes') + ')' }))),
    h('h4', { class: 'sh-rub', text: 'Protecciones mágicas (Rego)' }),
    ...notas('Los hechizos de Rego pueden crear protecciones que salvaguarden al objetivo de cualquier peligro de una Forma en concreto. Se utilizan los objetivos usuales, pero teniendo en cuenta que el objetivo es aquello que se desea proteger en vez aquello contra lo que se desea proteger, y el alcance se mide por la distancia al objetivo, no a la fuente del peligro.',
      'Las protecciones con objetivo Círculo son especiales. Evitan que aquello contra lo que protegen abandone el círculo si se encuentra en su interior, así como que entre (o salga) al círculo aquello contra lo que protejan, no pudiendo dañarlo ni directa ni indirectamente. Es bastante común inventar hechizos con una duración de Anillo, por lo que la protección podría extenderse indefinidamente, con cuidado. De todas maneras, no es obligatorio, y el hechizo puede inventarse con cualquier duración.',
      'Las guías de hechizos de protección se muestran con un alcance base de Toque, una duración base de Anillo y tienen objetivo base de Círculo porque una protección con estos parámetros protege contra criaturas con un Poder igual o menor que su nivel. Los parámetros del hechizo pueden cambiarse normalmente, por lo que una protección que solo proteja al magus con duración Lunar (alcance Personal, objetivo Individuo), tendría el mismo nivel final.'),
    h('div', { class: 'fld-row' }, [num('Nivel de la guía', '', v => { st.guia = v; draw(); }), lista(R.ALCANCES, st.alc, v => { st.alc = v; draw(); }, 'Alcance'), lista(R.DURACIONES, st.dur, v => { st.dur = v; draw(); }, 'Duración'), lista(R.OBJETIVOS, st.obj, v => { st.obj = v; draw(); }, 'Objetivo')]), out);
  draw();
  return root;
}

/* =================================================================== Duraciones */
function pDur(ctx) {
  const root = h('div'), conc = ctx.c ? habLevel(ctx.c, 'Concentración') : 0, st = { conc: conc }, out = salida();
  function draw() { const m = R.minutosConcentracion(st.conc); out.textContent = 'Con Concentración ' + st.conc + ', sin distracciones, mantiene un hechizo de duración Concentración ' + m + ' minutos' + (m >= 60 ? ' (' + Math.floor(m / 60) + ' h ' + (m % 60 ? m % 60 + ' min' : '') + ')' : '') + '. Si hay distracciones, mira el panel «Concentración» de Magia Hermética.'; }
  root.append(...notas('Si un hechizo con una duración momentánea, como por ejemplo curar una herida, crear un fuego o abrir un pozo, se lanza con una duración mayor, generalmente mantiene el efecto durante todo el tiempo, en vez de repetir sus efectos varias veces mientras pasa el tiempo. Por lo que una herida sanada con Duración Solar permanece curada durante ese tiempo y reaparece cuando concluye, y eso no impediría que el objetivo recibiera otras heridas. Un fuego creado con duración Diámetro arde durante dos minutos y puede infligir daño cada asalto durante ese tiempo. Un pozo abierto con duración Lunar con un hechizo de Perdo Terram no puede rellenarse durante ese periodo de tiempo; cualquier cantidad de tierra vertida sobre él se destruye también. Se podría rellenar con madera, productos animales o agua, ya que no son de la misma Forma, pero la tierra destruida seguiría sin aparecer a la finalización del hechizo.'),
    h('ul', null, [
      'Momentáneo: El hechizo se mantiene durante un instante, y luego se disipa. En muchos casos los efectos del hechizo perdurarán después de que el propio hechizo concluya. Por ejemplo, un hechizo de Rego que mueva una roca desde la base de una colina hasta su cima podría tener una duración Momentánea, pero la roca permanecerá en lo alto. Se pueden aplicar las mismas consideraciones a la mayoría de los hechizo de Perdo; la magia dura un instante, pero el objetivo queda destruido. Los hechizos rituales de Creo con Duración Momentánea crean objetos que perduran tanto como los originales. La magia se volatiliza al instante por lo que no se puede disipar. Esto también se aplica a los hechizos rituales curativos.',
      'Concentración: El hechizo se mantendrá mientras el magus se concentre. En ausencia de distracciones, asume que un magus puede concentrarse durante quince minutos por cada punto que tenga en la habilidad Concentración. Si existen distracciones, consulta las reglas del capítulo de Magia Hermética, página 122.',
      'Diámetro: El hechizo permanece durante el tiempo que tarda el Sol en recorrer su diámetro en el cielo: ' + R.DIAMETRO + '. Concentración y Diámetro están al mismo “nivel”.',
      'Solar: El hechizo permanece hasta el siguiente orto u ocaso.',
      'Anillo: El hechizo se mantiene hasta que el objetivo del mismo se mueva fuera de un anillo dibujado en el momento del lanzamiento, o hasta que el anillo sea destruido o roto. El anillo debe dibujarse físicamente mientras se lanza el hechizo. El magus puede utilizar la magia para hacerlo, pero no debe tener un Alcance mayor que Toque. El magus no puede moverse más rápidamente que diez metros por asalto (un metro por segundo) mientras lo dibuja. El lanzamiento de un hechizo que no sea un ritual debe extenderse para permitir el dibujo de un anillo mayor. De todas maneras, el lanzador debe hacer tiradas de Inteligencia + Concentración de 6+ cada asalto para mantener la concentración en el hechizo, y si alguien destruye el anillo en cualquier momento antes de completarse, el hechizo pifia automáticamente. En realidad, los anillos grandes no suelen merecer la pena. El anillo puede existir con anterioridad, como por ejemplo una cinta colocada en el suelo. En ese caso, el magus debe trazar la circunferencia completa del anillo, moviéndose a una velocidad no superior a diez metros por asalto. Solar y Anillo están al mismo “nivel”.',
      'Lunar: El hechizo permanece activo hasta que pasan la siguiente luna nueva y llena.',
      'Anual: El hechizo permanece activo hasta el amanecer del cuarto equinoccio o solsticio después de su lanzamiento. Un hechizo con esta duración debe ser un ritual.'].map(t => h('li', { text: t }))),
    h('div', { class: 'fld-row' }, [num('Concentración', st.conc, v => { st.conc = Math.max(0, numv(v)); draw(); })]), out,
    ...notas('Un hechizo que tenga efectos continuos permanece activo incluso si el lanzador se sitúa más lejos del alcance estipulado. Un hechizo que permita al lanzador controlar el efecto solo admitirá ese control mientras que permanezca dentro del alcance estipulado. Aun así, no expira si el lanzador se mueve fuera del alcance, y puede controlarlo de nuevo si regresa a la distancia descrita.',
      'Personal: El hechizo solo afecta al magus lanzador o a los objetos que lleve o transporte. El Objetivo nunca será mayor que Individuo.',
      'Ocular: El magus puede elegir como objetivo a cualquier persona o criatura con quien haya establecido contacto visual. Un ser humano que no tenga motivos para evitar dicho contacto, lo hace automáticamente si está tratando con el magus en un ambiente social. El Don no hace que la gente evite el contacto visual, si bien es imposible establecer dicho contacto con una persona reticente sin contar con la ayuda de dos personas más que le obliguen a ello. Es, de todas formas, imposible establecer contacto ocular con un oponente en combate, pues en plena refriega nunca te mirará a los ojos. Normalmente se tarda un asalto de combate en establecer contacto visual con un animal calmado antes de que el magus pueda comenzar a lanzar el hechizo.'));
  draw();
  return root;
}

export { openHechizoAsist };
