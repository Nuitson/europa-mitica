/* Hechizos en la mesa (libro básico, cap. IX): el «Asistente de hechizos» de la ficha de un magus (junto a «Magia Hermética»).
   Variantes de un hechizo y sus límites, tamaño del objetivo, sentidos mágicos y protecciones, y duraciones. Las reglas están en hechizoregla.js. */
import { h } from '../base.js';
import { ARTS_F, ARTS_T } from '../base.js';
import { S } from './state.js';
import { dbWrite, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { calc, canWrite, entriesOf, habLevel, numv } from './rules.js';
import { basesDe } from '../guias.js';
import * as R from './hechizoregla.js';

const nota = t => h('p', { class: 'fh', text: t });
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
  const pie = h('p', { class: 'fh', text: 'Resumen propio de «Ars Magica» 5.ª edición, cap. IX «Hechizos» (Atlas Games; edición española de Holocubierta), licencia CC BY-SA 4.0.' });
  const close = openModal('Asistente de hechizos' + (pj ? ' · ' + pj.nombre : ''), [tabs, area, pie], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  show(PAN.some(p => p[0] === panel) ? panel : 'var');
}

/* =================================================================== Variantes y límites */
function pVar(ctx) {
  const { pj } = ctx, root = h('div'), out = salida(), av = h('ul', { class: 'ef-list' });
  const st = { nom: '', tec: '', forma: '', nivel: '', ritual: false, de: { alc: 'Personal', dur: 'Momentánea', obj: 'Individuo' }, a: { alc: 'Personal', dur: 'Momentánea', obj: 'Individuo' } };
  const al = h('div', { class: 'fld-row' }), nu = h('div', { class: 'fld-row' });
  const base = (cat, k, lab, o) => lista(cat, R.nombreCanon(k, o[k]), v => { o[k] = v; draw(); }, lab);
  function pinta() {
    al.replaceChildren(h('span', { class: 'fl', text: 'Ahora' }), base(R.ALCANCES, 'alc', 'Alcance actual', st.de), base(R.DURACIONES, 'dur', 'Duración actual', st.de), base(R.OBJETIVOS, 'obj', 'Objetivo actual', st.de));
    nu.replaceChildren(h('span', { class: 'fl', text: 'Variante' }), base(R.ALCANCES, 'alc', 'Alcance nuevo', st.a), base(R.DURACIONES, 'dur', 'Duración nueva', st.a), base(R.OBJETIVOS, 'obj', 'Objetivo nuevo', st.a));
  }
  function draw() {
    const niv = numv(st.nivel), v = R.variante(niv, st.de, st.a), lm = R.limites({ nivel: v.nivel, alc: st.a.alc, dur: st.a.dur, obj: st.a.obj, ritual: st.ritual }), ml = Math.abs(v.delta);
    out.textContent = !niv ? 'Escribe el nivel del hechizo de partida.'
      : 'De nivel ' + niv + ' a nivel ' + v.nivel + (v.delta === 0 ? ' (los parámetros están al mismo nivel: no cambia)' : (v.delta > 0 ? ': sube ' : ': baja ') + plural(ml, 'magnitud', 'magnitudes') + ' (' + (v.delta > 0 ? '+' : '−') + ')') + '.' + (v.delta < 0 ? ' El nivel del efecto base es un límite absoluto: no se puede bajar de lo que pide el efecto.' : '')
      + (lm.nivelRitual !== v.nivel ? ' Como ritual cuenta como nivel ' + lm.nivelRitual + '.' : '');
    av.replaceChildren(...lm.av.map(t => h('li', { text: t })));
    if (lm.ritualObligado) av.appendChild(h('li', { text: 'Con estos parámetros tiene que ser un ritual.' }));
    add.disabled = !ctx.can || !st.tec || !st.forma || !niv;
    add._n = lm.nivelRitual;
  }
  const add = h('button', { type: 'button', class: 'btn' }, 'Añadir la variante a la ficha');
  add.addEventListener('click', async () => {
    const x = { n: (st.nom || 'Hechizo') + ' (variante)', tec: st.tec, forma: st.forma, nivel: String(add._n), alc: st.a.alc, dur: st.a.dur, obj: st.a.obj };
    if (st.ritual || R.limites({ nivel: add._n, alc: st.a.alc, dur: st.a.dur, obj: st.a.obj, ritual: false }).ritualObligado) x.ritual = true;
    add.disabled = true;
    const patch = { hechizos: (pj.hechizos || []).concat([x]) };
    const ok = await dbWrite(() => S.db.doc('personajes/' + ctx.id).update(stamp(patch)), 'Variante añadida a la ficha');
    if (ok) { localPut('pj', ctx.id, Object.assign({}, S.pj[ctx.id], patch)); Object.assign(pj, patch); } else toast('No se pudo guardar.');
    add.disabled = false;
  });
  const carga = pj && (pj.hechizos || []).length ? sel([['', 'Cargar un hechizo de la ficha…']].concat(pj.hechizos.map((x, i) => [String(i), (x.n || 'Sin nombre') + (x.nivel ? ' (' + x.nivel + ')' : '')])), '', v => {
    const x = pj.hechizos[Number(v)]; if (!x) return;
    st.nom = x.n || ''; st.tec = x.tec || ''; st.forma = x.forma || ''; st.nivel = x.nivel || ''; st.ritual = !!x.ritual;
    ['alc', 'dur', 'obj'].forEach(k => { const c = R.nombreCanon(k, x[k]); st.de[k] = R.mag(k, x[k]) == null ? st.de[k] : c; st.a[k] = st.de[k]; });
    nivIn.value = st.nivel; ritIn.checked = st.ritual; pinta(); draw();
  }, { 'aria-label': 'Hechizo de la ficha' }) : null;
  const nivIn = inp('', v => { st.nivel = v; draw(); }, { type: 'number', inputmode: 'numeric', style: 'width:5.5em', 'aria-label': 'Nivel del hechizo de partida' });
  const ritIn = h('input', { type: 'checkbox', onchange: ev => { st.ritual = ev.target.checked; draw(); } });
  root.append(nota('Para hacer un hechizo parecido a otro con distinto alcance, duración u objetivo, mira las listas: cada categoría que subes suma una magnitud y cada una que bajas la resta. Por debajo del nivel 5, una magnitud solo suma o resta un nivel. Entre «Personal / Toque / Ocular / Voz / Visual / Conexión Arcana» y los demás parámetros, algunos comparten nivel (Concentración y Diámetro, Solar y Anillo, Individuo y Círculo, Grupo y Sala): no son intercambiables, solo equivalentes.'),
    carga ? h('div', { class: 'fld-row' }, [carga]) : null,
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Nivel de partida ', nivIn]), h('label', { class: 'chk' }, [ritIn, h('span', { text: 'Es un ritual' })])]), al, nu, out, av,
    ctx.can ? h('div', { class: 'actions' }, [add]) : null,
    nota('Los hechizos formulaicos y espontáneos no pueden tener duración Anual ni objetivo Límite, ni pasar del nivel 50 (pueden tener objetivo Vista si son sentidos mágicos). Los rituales son siempre al menos de nivel 20. Al aprender o lanzar de otra manera un hechizo cuyas Artes se mezclan con Requisitos, se usa el Arte más baja de cada clase (ficha del hechizo → «Requisitos»).'));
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
  root.append(nota('Los objetivos dependen del tipo de objeto, no de su tamaño; el tamaño solo importa para el nivel. Cada magnitud (cinco niveles) multiplica por diez el tamaño máximo (el área, en la Sala y el Límite), según la masa del objetivo. Un hechizo diseñado para un tamaño afecta a ese tamaño o menores. El nivel del efecto base es un límite absoluto: no hay hechizos más baratos para objetivos más pequeños. Los hechizos de Intellego no se ven afectados por el tamaño. Es una aproximación del narrador, no una cuenta exacta.'),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Objetivo ', sel(tipos, st.tipo, v => { st.tipo = v; draw(); }, { 'aria-label': 'Objetivo' })]), h('label', { class: 'fh' }, ['Forma ', sel(ARTS_F, st.forma, v => { st.forma = v; draw(); }, { 'aria-label': 'Forma' })])]), bs,
    h('div', { class: 'fld-row' }, [num('Tamaño que quieres afectar (veces el base; metros en Límite)', '', v => { st.veces = v; draw(); }, { style: 'width:6.5em' })]), out,
    h('div', { class: 'fld-row' }, [num('Magnitudes añadidas', 0, v => { st.k = Math.max(0, numv(v)); draw(); }, { min: '0' })]), out2,
    nota('Un Individuo cuesta cinco niveles menos que una Parte del mismo tamaño, y que un Grupo con la misma masa total. Un hechizo de Creo con objetivo Sala no llena una habitación: usa Grupo con un modificador de tamaño. Los hechizos de Creo suelen afectar a un Individuo o un Grupo, que es el objeto creado.'));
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
    out.textContent = 'Protección de nivel ' + v.nivel + (v.delta ? ' (' + (v.delta > 0 ? '+' : '−') + plural(Math.abs(v.delta), 'magnitud', 'magnitudes') + ' sobre la guía)' : ' (el de la guía)') + '. Detiene a las criaturas de Poder igual o menor que ese nivel (su Poder tiene que superar la Resistencia Mágica del objetivo para hacerle algo).' + (lm.ritualObligado ? ' Con estos parámetros tiene que ser un ritual.' : '');
  }
  root.append(h('h4', { class: 'sh-rub', text: 'Sentidos mágicos (Intellego)' }),
    nota('Un hechizo de Intellego puede dar al receptor un sentido mágico: información que llega por uno de sus sentidos normales, con sus mismas limitaciones. El alcance es la distancia al receptor. Un solo hechizo da un único sentido; para varios hay que lanzar varios, o un Muto Mentem con requisito Intellego. Los sentidos mágicos tienen que penetrar la Resistencia Mágica de lo sentido y la del receptor. El objetivo de cada sentido equivale a:'),
    h('ul', null, R.SENTIDOS.map(s => h('li', { text: s[0] + ': equivale a ' + s[1] + ' (' + (s[2] ? '+' + s[2] : '+0') + (s[2] === 1 ? ' magnitud' : ' magnitudes') + ')' }))),
    h('h4', { class: 'sh-rub', text: 'Protecciones mágicas (Rego)' }),
    nota('El objetivo de una protección es lo que se quiere guardar, no el peligro; el alcance se mide al objetivo. Con objetivo Círculo no entra ni sale lo que protege, y no puede dañar directa ni indirectamente. Las guías de protección se dan con Alcance Toque, Duración Anillo y Objetivo Círculo (una protección así detiene a criaturas de Poder igual o menor que el nivel). Cambia los parámetros y mira el nivel:'),
    h('div', { class: 'fld-row' }, [num('Nivel de la guía', '', v => { st.guia = v; draw(); }), lista(R.ALCANCES, st.alc, v => { st.alc = v; draw(); }, 'Alcance'), lista(R.DURACIONES, st.dur, v => { st.dur = v; draw(); }, 'Duración'), lista(R.OBJETIVOS, st.obj, v => { st.obj = v; draw(); }, 'Objetivo')]), out);
  draw();
  return root;
}

/* =================================================================== Duraciones */
function pDur(ctx) {
  const root = h('div'), conc = ctx.c ? habLevel(ctx.c, 'Concentración') : 0, st = { conc: conc }, out = salida();
  function draw() { const m = R.minutosConcentracion(st.conc); out.textContent = 'Con Concentración ' + st.conc + ', sin distracciones, mantiene un hechizo de duración Concentración ' + m + ' minutos' + (m >= 60 ? ' (' + Math.floor(m / 60) + ' h ' + (m % 60 ? m % 60 + ' min' : '') + ')' : '') + '. Si hay distracciones, mira el panel «Concentración» de Magia Hermética.'; }
  root.append(nota('Todo hechizo con una duración mayor que Momentánea mantiene el efecto todo el tiempo, en vez de repetirlo: una herida curada con duración Solar sigue curada hasta que acaba y reaparece, salvo que se cure de otra manera. Duraciones:'),
    h('ul', null, [
      'Momentánea: un instante; muchos efectos duran después (una roca movida con Rego se queda en lo alto). Los rituales de Creo Momentáneos crean objetos que duran lo que los originales: la magia se volatiliza, no se disipa. Igual con los curativos.',
      'Concentración: mientras el magus se concentre; sin distracciones, quince minutos por cada punto de Concentración.',
      'Diámetro: lo que tarda el Sol en recorrer su diámetro: ' + R.DIAMETRO + '. Al mismo nivel que Concentración.',
      'Solar: hasta el siguiente orto u ocaso.',
      'Anillo: hasta que el objetivo salga del anillo trazado al lanzar, o se rompa. Hay que dibujarlo físicamente (con magia, de Alcance no mayor que Toque) a no más de diez metros por asalto; el lanzador tira Inteligencia + Concentración (6+) cada asalto, y si destruyen el anillo antes de acabar, pifia. Al mismo nivel que Solar.',
      'Lunar: hasta la siguiente luna nueva o llena.',
      'Anual: hasta el amanecer del cuarto equinoccio o solsticio tras el lanzamiento. Tiene que ser un ritual.'].map(t => h('li', { text: t }))),
    h('div', { class: 'fld-row' }, [num('Concentración', st.conc, v => { st.conc = Math.max(0, numv(v)); draw(); })]), out,
    nota('Un hechizo con efectos continuos sigue activo aunque el lanzador se aleje más que el alcance; los que se controlan solo se controlan dentro de él, y se retoma el control si vuelve a esa distancia. Personal afecta al magus o a lo que lleve (nunca más que un Individuo); con Ocular, a quien le mire a los ojos (el Don no hace que la gente evite la mirada).'));
  draw();
  return root;
}

export { openHechizoAsist };
