/* Reinos en la mesa (libro básico, cap. XII): «Reinos» en la ficha de un personaje: regiones, Fe Verdadera y fuentes de vis.
   Las reglas están en reinosregla.js. */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { canWrite, numv } from './rules.js';
import { dadoEstres } from './envejecimiento.js';
import * as G from './reinosregla.js';

const nota = t => h('p', { class: 'fh', text: t });
const salida = () => h('p', { class: 'note', 'aria-live': 'polite' });
function num(label, val, on, attrs) {
  const i = inp(val == null ? '' : String(val), v => on(v), Object.assign({ type: 'number', inputmode: 'numeric', style: 'width:5.5em', 'aria-label': label }, attrs || {}));
  return h('label', { class: 'fh' }, [label + ' ', i]);
}
const azar = n => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % n; };

function openReinos(pjId, panel) {
  const pj = pjId ? S.pj[pjId] : null, ctx = { id: pjId, pj: pj, can: !!pj && canWrite() };
  const PAN = [['reg', 'Regiones', pReg], ['fe', 'Fe Verdadera', pFe], ['vis', 'Fuentes de vis', pVis]];
  const area = h('div', { class: 'mg-panel' }), tabs = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Reinos' });
  const show = k => { tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k ? 'true' : 'false')); area.replaceChildren((PAN.find(p => p[0] === k) || PAN[0])[2](ctx)); };
  PAN.forEach(p => tabs.appendChild(h('button', { type: 'button', class: 'seg', 'data-k': p[0], onclick: () => show(p[0]) }, p[1])));
  const pie = h('p', { class: 'fh', text: 'Resumen propio de «Ars Magica» 5.ª edición, cap. XII «Reinos» (Atlas Games; edición española de Holocubierta), licencia CC BY-SA 4.0.' });
  const close = openModal('Reinos' + (pj ? ' · ' + pj.nombre : ''), [tabs, area, pie], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  show(PAN.some(p => p[0] === panel) ? panel : 'reg');
}

/* =================================================================== Regiones */
function pReg() {
  const root = h('div'), out = salida(), res = salida();
  const st = { actual: 0, objetivo: 1, mismo: true, hab: 0, per: 0 };
  function draw() {
    const df = G.dfAvistar(st.actual, st.objetivo, st.mismo);
    out.textContent = 'Factor de Dificultad para avistar el nivel ' + st.objetivo + ' de la regio: 5 + 2 × ' + (st.mismo ? 'la diferencia entre ' + st.actual + ' y ' + st.objetivo : 'la suma de las dos auras (' + st.actual + ' + ' + st.objetivo + ')') + ' = ' + df + '.';
  }
  const tira = h('button', { type: 'button', class: 'btn' }, 'Tirar para avistarla');
  tira.addEventListener('click', () => { const d = dadoEstres(), df = G.dfAvistar(st.actual, st.objetivo, st.mismo), t = d.v + st.per + st.hab; res.textContent = 'Dado ' + d.caras.map(x => x || 10).join(' → ') + ' + Percepción ' + st.per + ' + Habilidad ' + st.hab + ' = ' + t + ' contra ' + df + ': ' + (t >= df ? 'la avista, y puede guiar a cualquier número de personas a ese nivel.' : 'no la avista.'); });
  root.append(nota('Una regio son auras de varios niveles superpuestos en el mismo espacio, como las plantas de un edificio: la planta baja toca lo mundano y los pisos altos tienen auras mayores, con habitantes cada vez más extraños. Quien cruza su límite desaparece del mundo. Los reinos Mágico, Feérico, Infernal y Divino pueden tenerlas.'),
    h('p', { class: 'fl', text: 'Cómo se entra' }),
    h('ul', null, ['Con un guía: cualquier nativo de la regio, afín a su reino, puede guiar a tantos personajes como quiera a cualquier nivel. Un magus que vive en una regio Mágica cuenta como nativo.',
      'De forma voluntaria: avistándola y traspasando su límite (hace falta una Habilidad sobrenatural: Clarividencia o Sensibilidad a la Magia las avistan todas; Sentir el Bien y el Mal, las Divinas e Infernales), o siguiendo una senda o ritual concreto (a veces sin tirada).',
      'Perdiéndose cerca de su límite: se tira como para entrar, con la Habilidad en 0 si no tiene ninguna.'].map(t => h('li', { text: t }))),
    h('div', { class: 'fld-row' }, [num('Aura donde estás', 0, v => { st.actual = Math.max(0, numv(v)); draw(); }), num('Nivel que quieres avistar', 1, v => { st.objetivo = Math.max(0, numv(v)); draw(); }),
      h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: true, onchange: ev => { st.mismo = ev.target.checked; draw(); } }), h('span', { text: 'Es el mismo tipo de aura' })]),
      num('Percepción', 0, v => { st.per = numv(v); }), num('Habilidad', 0, v => { st.hab = numv(v); }), tira]), out, res,
    nota('La magia y los poderes se afectan como en cualquier aura (tabla de Interacción de Reinos, con el nivel donde estés), pero cualquier poder usado en una regio extraña tira el doble de dados de pifia: marca «regio extraña» en «Lanzar el hechizo». Un lugar de aura puede ser de dos reinos a la vez: prevalece el más fuerte, y los cambios (de noche, en días de fiesta pagana) pueden cambiar cuál.'));
  draw();
  return root;
}

/* =================================================================== Fe Verdadera */
function pFe(ctx) {
  const { pj } = ctx, root = h('div'), out = salida();
  if (!pj) { root.append(nota('Abre «Reinos» desde la ficha de un personaje para llevar sus Puntos de Fe.')); return root; }
  const fe = Math.max(numv(pj.fe), numv(pj.reliquia));
  let gastados = Math.max(0, numv(pj.feGastada));
  const dibuja = () => { out.textContent = fe ? 'Fe Verdadera ' + fe + (numv(pj.fe) < numv(pj.reliquia) ? ' (por una reliquia)' : '') + ': Resistencia Mágica ' + G.resistenciaFe(fe) + '. Puntos de Fe disponibles hoy: ' + G.feDisponible(fe, gastados) + ' de ' + fe + '. Cada uno suma +3 a una tirada, hasta ' + fe + ' a la vez, si se usa según la voluntad de Dios.' : 'Este personaje no tiene Puntos de Fe ni reliquia (se anotan en «Resistencia Mágica y Penetración»).'; };
  async function guarda(n, msg) {
    const patch = { feGastada: n };
    const ok = await dbWrite(() => S.db.doc('personajes/' + ctx.id).update(stamp(patch)), msg);
    if (ok) { localPut('pj', ctx.id, Object.assign({}, S.pj[ctx.id], patch)); Object.assign(pj, patch); gastados = n; dibuja(); } else toast('No se pudo guardar.');
  }
  const gasta = h('button', { type: 'button', class: 'btn', disabled: !ctx.can || !fe ? true : null }, 'Gastar un Punto de Fe'), amanece = h('button', { type: 'button', class: 'btn ghost', disabled: !ctx.can || !fe ? true : null }, 'Amanece: recuperar todos');
  gasta.addEventListener('click', () => { if (G.feDisponible(fe, gastados) < 1) { toast('No quedan Puntos de Fe hoy.'); return; } guarda(gastados + 1, 'Punto de Fe gastado'); });
  amanece.addEventListener('click', () => guarda(0, 'Puntos de Fe recuperados'));
  root.append(nota('La Fe Verdadera la tienen quienes abandonan por completo los objetivos mundanos y se dedican sin interés a una vida sagrada (cristianos, judíos o musulmanes; no hace falta ser fanático). Quien tiene la Virtud empieza con un Punto; los demás lo ganan con al menos un año de servicio desinteresado y motivos puros. Más puntos solo con completa devoción, y se pierden con desvíos pequeños. Cinco o más es un santo.'),
    nota('Los Puntos de Fe protegen de todo poder sobrenatural: Resistencia Mágica igual a diez veces los puntos. Una reliquia con Puntos de Fe protege igual a quien la lleva (solo una a la vez; con muchas se pierden todas). Además se usan como la Confianza, solo de acuerdo con la voluntad de Dios: la puntuación de Fe es la Puntuación de Confianza y los puntos se gastan como Puntos de Confianza, sin reducir la Resistencia Mágica; se recuperan al amanecer. Un personaje con Fe Verdadera sigue pudiendo usar sus Puntos de Confianza.'),
    out, h('div', { class: 'actions' }, [gasta, amanece]), nota('Los milagros son la intervención directa de Dios: pueden hacerlo todo, no fallan y ningún poder los resiste.'));
  dibuja();
  return root;
}

/* =================================================================== Fuentes de vis */
function pVis() {
  const root = h('div'), lista = h('ul', { class: 'ef-list' });
  const gen = h('button', { type: 'button', class: 'btn' }, 'Generar una fuente de vis');
  gen.addEventListener('click', () => {
    const f = G.generaFuente(azar);
    lista.prepend(h('li', { text: f.que + ': vis de ' + f.arte + ', ' + (f.variable ? 'una cantidad variable cada año (de 1 a 10 peones)' : f.cantidad + (f.cantidad === 1 ? ' peón' : ' peones') + ' al año') + '. ' + f.recoleccion }));
  });
  root.append(nota('Una fuente de vis da vis cada año sin agotarse (la vis en bruto, una vez recogida, no se renueva). Suele dar un solo tipo de vis, y rara vez más de seis peones al año; algunas varían entre uno y diez. La vis hay que recolectarla: a veces basta con cogerla, a veces hay que saber cuál es, y a veces hace falta un hechizo.'),
    h('div', { class: 'actions' }, [gen]), lista,
    h('p', { class: 'fl', text: 'Ejemplos del libro' }), h('ul', null, G.FUENTES.map(f => h('li', { text: f.n + ' (' + f.artes.join(', ') + ').' }))),
    nota('Vis de otros reinos: la Feérica suele ser segura. La Divina pone nerviosos a los magi (molestar a la Iglesia al recogerla, y usarla es casi un sacrilegio). La Infernal la evitan los sensatos: corrompe la personalidad, duplica los dados de pifia al lanzar hechizos y obliga a tirar en la tabla de Resultados Extraordinarios al encantar objetos.'));
  return root;
}

export { openReinos };
