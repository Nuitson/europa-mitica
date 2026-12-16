/* La pestaña «Efectos mágicos» de un personaje, en tres partes:
   - Efectos perpetuos: rituales de Creo lanzados sobre él con vis, que hacen su efecto permanente. Nombre del hechizo (propone los
     rituales de Creo del catálogo y copia su texto), beneficio, lanzador, vis gastado e Informidad ganada.
   - Ritual de Longevidad (envejecimiento.js, pj.env.rit): lo que resta a las tiradas de envejecimiento, el lanzador y la Informidad ganada.
   - Hechizos formulaicos: se lanzan durante una partida en curso (partidas.js) y llevan el día de la partida; al «Pasar días» en la
     partida se van agotando según su Duración (efectosdur.js). El lanzador elige uno de sus hechizos y sobre quién lo lanza.
   Los tres pueden llevar modificadores a Características, Aguante, Iniciativa, Ataque, Defensa y Daño, que la ficha aplica mientras sigan
   (virtudesjuego.js, efectosDe: un formulaico agotado deja de contar). La Informidad ganada se anota en el reparto de la estación en curso
   (informidad.js, anotaInformidad), como la de una pifia.
   Se guardan en pj.efectos: [{ id, clase: 'perpetuo' | 'formulaico', n, lanzador, desc, mods: { car: { Fuerza: 1 }, ag, ini, ata, def, dan },
   perpetuo: inf, infAnotada, vis, anio, est; formulaico: lanId, dur, fecha: {y, m, d}, par, parN, arte }]. */
import { h } from '../base.js';
import { fechaDe as fechaDeJd, MESES } from '../astro.js';
import { CHARS, S } from './state.js';
import { datalist, dbWrite, field, inp, localPut, openModal, pjsSorted, sel, stamp, toast } from './core.js';
import { canWrite, curSeason, numv, sname } from './rules.js';
import { envDe, openRitual } from './envejecimiento.js';
import { anotaInformidad } from './informidad.js';
import { hechCat, spellCat } from '../info.js';
import { EF_COMBATE as COMBATE, efectosOf, modsEfectos, modsTxt } from './virtudesjuego.js';
import { diaDePartida, estadoHechizo, partidaEnCurso, tipoDur, TIPO_TXT } from './efectosdur.js';

const fechaTxt = f => (f && f.y ? f.d + ' de ' + MESES[f.m - 1] + ' de ' + f.y : '');
const esMago = p => /^(Magus|Maga|Aprendiz)$/.test(p.tipo || '');
const nuevoId = () => 'ef' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
// the saga's magi, for «Lanzador»
const listaMagos = () => datalist('ef-magos', pjsSorted(true).filter(esMago).map(p => p.nombre));

async function guarda(id, efectos, msg) {
  const pj = S.pj[id], patch = { efectos: efectos };
  const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(patch)), msg);
  if (ok) localPut('pj', id, Object.assign({}, pj, patch)); else toast('No se pudo guardar.');
  return ok;
}

/* the modifiers, folded (they are not always there) */
function modsGrid(x) {
  x.mods = Object.assign({ car: {} }, x.mods);
  x.mods.car = Object.assign({}, x.mods.car);
  const numIn = (v, set, lbl) => inp(v ? String(v) : '', set, { type: 'number', inputmode: 'numeric', min: '-20', max: '20', style: 'width:5em', 'aria-label': lbl, placeholder: '0' });
  const cars = CHARS.map(k => field(k, numIn(x.mods.car[k], v => { if (numv(v)) x.mods.car[k] = numv(v); else delete x.mods.car[k]; }, k)));
  const comb = COMBATE.map(([k, l]) => field(l, numIn(x.mods[k], v => { if (numv(v)) x.mods[k] = numv(v); else delete x.mods[k]; }, l)));
  return h('details', { class: 'vdr', open: modsTxt(x.mods) ? true : null }, [h('summary', { text: 'Modificadores a sus tiradas' }),
    h('div', { class: 'ef-mods' }, cars.concat(comb)),
    h('p', { class: 'fh', text: 'Se suman a la ficha: Características (sin pasar de ±6), Aguante, Iniciativa, Ataque, Defensa y Daño de sus armas.' })]);
}
// «Informidad ganada»: the number and, for what has not been written down yet, whether it goes into the current season
function infCampo(x) {
  const [ca, ce] = curSeason();
  const ck = h('input', { type: 'checkbox', checked: true });
  const n = inp(x.inf ? String(x.inf) : '', v => { x.inf = Math.max(0, numv(v)); }, { type: 'number', inputmode: 'numeric', min: '0', style: 'width:5em', 'aria-label': 'Informidad ganada', placeholder: '0' });
  return { ck: ck, el: field('Informidad ganada', h('div', { class: 'fld-row' }, [n, h('label', { class: 'chk' }, [ck, h('span', { text: 'Anotar lo que falte en ' + sname(ca, ce) })])]),
    x.infAnotada ? 'Ya anotados: ' + x.infAnotada + '.' : 'Se anota en el reparto de la estación, como «Informidad».') };
}
async function anotaInf(id, x, ck, nota) {
  const falta = Math.max(0, numv(x.inf) - numv(x.infAnotada));
  if (!falta || !ck.checked) return;
  if (await anotaInformidad(id, falta, nota)) x.infAnotada = numv(x.infAnotada) + falta;
}

/* ---------- a perpetual effect: a Creo ritual cast with vis on the character */
function openPerpetuo(id, i) {
  const pj = S.pj[id];
  if (!pj || !canWrite()) return;
  const [ca, ce] = curSeason(), L = efectosOf(pj);
  const x = i == null ? { id: nuevoId(), clase: 'perpetuo', n: '', lanzador: '', desc: '', inf: 0, infAnotada: 0, vis: 0, anio: ca, est: ce, mods: { car: {} } } : JSON.parse(JSON.stringify(L[i]));
  const rituales = hechCat().list.filter(s => s.tec === 'Creo' && s.rit);
  const desc = h('textarea', { rows: 3, maxlength: '1500', 'aria-label': 'Beneficio', placeholder: 'Lo que le da: sana la herida, le devuelve el brazo, le hace más fuerte…' }, x.desc || '');
  const nIn = inp(x.n, v => {
    x.n = v;
    const s = rituales.find(r => r.n === v.trim());
    if (s && !desc.value.trim()) desc.value = (s.forma ? 'Creo ' + s.forma + ' ' + (s.nivel || '') + '. ' : '') + (s.desc || '');
  }, { placeholder: 'El hechizo: un ritual de Creo', maxlength: '120', list: datalist('ef-rituales', rituales.map(s => s.n)) });
  const lIn = inp(x.lanzador, v => { x.lanzador = v; }, { placeholder: 'Quién lo lanzó', maxlength: '120', list: listaMagos() });
  const vIn = inp(x.vis ? String(x.vis) : '', v => { x.vis = Math.max(0, numv(v)); }, { type: 'number', inputmode: 'numeric', min: '0', style: 'width:5em', placeholder: '0' });
  const inf = infCampo(x);
  const guardar = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  guardar.addEventListener('click', async () => {
    x.n = nIn.value.trim(); x.lanzador = lIn.value.trim(); x.desc = desc.value.trim();
    if (!x.n) { toast('Escribe el nombre del hechizo.'); nIn.focus(); return; }
    guardar.disabled = true;
    await anotaInf(id, x, inf.ck, 'Efecto perpetuo: ' + x.n);
    const nueva = efectosOf(S.pj[id]).slice();
    if (i == null) nueva.push(x); else nueva[i] = x;
    if (await guarda(id, nueva, i == null ? 'Efecto perpetuo añadido: ' + x.n : 'Efecto guardado: ' + x.n)) close(); else guardar.disabled = false;
  });
  const close = openModal((i == null ? 'Nuevo efecto perpetuo' : 'Efecto perpetuo') + ' · ' + pj.nombre, [
    h('p', { class: 'fh', text: 'Un ritual de Creo lanzado sobre ' + pj.nombre + ': el vis que se gasta hace su efecto permanente.' }),
    h('div', { class: 'fld-row' }, [field('Hechizo', nIn), field('Lanzador', lIn)]),
    field('Beneficio', desc),
    h('div', { class: 'fld-row' }, [inf.el, field('Vis gastado', vIn, 'Peones (opcional).')]),
    modsGrid(x)],
  [guardar, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
}

/* ---------- a formulaic spell cast in the game in course: the caster picks one of his spells and its target (this character by default) */
const durDe = s => (s && (s.dur || (spellCat(s) || {}).dur)) || '';
const descDe = s => (s && (s.nota || (spellCat(s) || {}).desc)) || '';
const arteDe = s => [s.tec, s.forma].filter(Boolean).join(' ') + (s.nivel ? ' ' + s.nivel : '');
const lanzables = p => (Array.isArray(p.hechizos) ? p.hechizos : []).filter(s => s && String(s.n || '').trim() && tipoDur(durDe(s)) !== 'mom');
function openLanzar(id) {
  const pj = S.pj[id];
  if (!pj || !canWrite()) return;
  const par = partidaEnCurso(), dia = diaDePartida(par);
  if (!par || !dia) { toast('Los hechizos formulaicos se lanzan durante una partida en curso: empieza una en Partidas.'); return; }
  const magos = pjsSorted(true).filter(p => lanzables(p).length);
  if (!magos.length) { toast('Nadie en la saga tiene hechizos con Duración en su ficha.'); return; }
  const todos = pjsSorted(true);
  let lan = magos.find(p => p._id === id) || magos[0], obj = id, si = 0, descTocada = false;
  const x = { mods: { car: {} } };
  const desc = h('textarea', { rows: 3, maxlength: '1500', 'aria-label': 'Qué hace' });
  desc.addEventListener('input', () => { descTocada = true; });
  const estado = h('p', { class: 'fh', 'aria-live': 'polite' });
  const spBox = h('div');
  const hechizo = () => lanzables(lan)[si];
  const pinta = () => {
    const s = hechizo();
    if (!descTocada) desc.value = descDe(s);
    const d = durDe(s), st = estadoHechizo({ dur: d, fecha: dia, par: par._id });
    estado.textContent = 'Duración: ' + (TIPO_TXT[tipoDur(d)] || d || 'sin poner') + '. ' + (st.fin != null ? 'Se agota el ' + fechaTxt(fechaDeJd(st.fin)) + '.' : st.txt);
  };
  const spSel = () => sel(lanzables(lan).map((s, k) => [String(k), s.n + ' (' + arteDe(s) + (durDe(s) ? ', ' + durDe(s) : '') + ')']), String(si), v => { si = Number(v); pinta(); }, { 'aria-label': 'Hechizo' });
  const ponHechizos = () => { si = 0; spBox.replaceChildren(field('Hechizo', spSel(), 'Sus hechizos con Duración (los Momentáneos no dejan efecto).')); pinta(); };
  const lanSel = sel(magos.map(p => [p._id, p.nombre]), lan._id, v => { lan = magos.find(p => p._id === v); ponHechizos(); }, { 'aria-label': 'Lanzador' });
  const objSel = sel(todos.map(p => [p._id, p.nombre]), obj, v => { obj = v; }, { 'aria-label': 'Sobre quién' });
  ponHechizos();
  const guardar = h('button', { type: 'button', class: 'btn' }, 'Lanzar');
  guardar.addEventListener('click', async () => {
    const s = hechizo();
    if (!s) return;
    guardar.disabled = true;
    const [a, e] = temporadaDe(dia);
    const ef = { id: nuevoId(), clase: 'formulaico', n: s.n, lanzador: lan.nombre, lanId: lan._id, arte: arteDe(s), dur: durDe(s), fecha: { y: dia.y, m: dia.m, d: dia.d }, par: par._id, parN: par.n || '', anio: a, est: e, desc: desc.value.trim(), mods: x.mods };
    const dest = S.pj[obj];
    if (await guarda(obj, efectosOf(dest).concat([ef]), lan.nombre + ' lanza «' + s.n + '» sobre ' + dest.nombre)) close(); else guardar.disabled = false;
  });
  const close = openModal('Lanzar un hechizo formulaico', [
    h('p', { class: 'fh', text: 'Partida en curso: «' + (par.n || 'sin nombre') + '», ' + fechaTxt(dia) + '. Ese es su día de lanzamiento; al pasar días en la partida, se va agotando.' }),
    h('div', { class: 'fld-row' }, [field('Lanzador', lanSel), field('Sobre', objSel)]),
    spBox, estado,
    field('Qué hace', desc),
    modsGrid(x)],
  [guardar, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
}
// the saga's season of a date (as escenas.js: the winter that runs into March is the year it began)
function temporadaDe(f) {
  const md = f.m * 100 + f.d, e = md >= 321 && md <= 620 ? 1 : md >= 621 && md <= 920 ? 2 : md >= 921 && md <= 1220 ? 3 : 4;
  return [e === 4 && f.m <= 3 ? f.y - 1 : f.y, e];
}

/* what a formulaic spell does and its modifiers, to change after casting it */
function openDetalle(id, i) {
  const pj = S.pj[id], L = efectosOf(pj);
  if (!pj || !canWrite() || !L[i]) return;
  const x = JSON.parse(JSON.stringify(L[i]));
  const desc = h('textarea', { rows: 3, maxlength: '1500', 'aria-label': 'Qué hace' }, x.desc || '');
  const guardar = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  guardar.addEventListener('click', async () => {
    x.desc = desc.value.trim(); guardar.disabled = true;
    const nueva = efectosOf(S.pj[id]).slice(); nueva[i] = x;
    if (await guarda(id, nueva, 'Guardado: ' + x.n)) close(); else guardar.disabled = false;
  });
  const close = openModal(x.n + ' · ' + pj.nombre, [field('Qué hace', desc), modsGrid(x)], [guardar, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
}

/* ---------- the tab */
function tarjeta(pj, id, x, i, can, lineas, editar, extra) {
  const quitar = h('button', { type: 'button', class: 'btn ghost' }, 'Quitar');
  quitar.addEventListener('click', async () => {
    if (!confirm('¿Quitar «' + x.n + '» de ' + pj.nombre + '? Sus modificadores dejan de contar.')) return;
    quitar.disabled = true;
    if (!(await guarda(id, efectosOf(S.pj[id]).filter((_, j) => j !== i), 'Quitado: ' + x.n))) quitar.disabled = false;
  });
  const mt = modsTxt(x.mods);
  return h('li', { class: 'ef-item' }, [
    h('div', { class: 'ef-h' }, [h('b', { text: x.n }), can ? h('span', { class: 'ef-acc' }, [editar ? h('button', { type: 'button', class: 'btn ghost', onclick: editar }, 'Editar') : null, quitar].filter(Boolean)) : null].filter(Boolean)),
    lineas ? h('p', { class: 'fh', text: lineas }) : null,
    extra || null,
    mt ? h('p', { class: 'ef-mod', text: mt }) : null,
    x.desc ? h('p', { text: x.desc }) : null].filter(Boolean));
}

function pjEfectos(content, pj, id) {
  const can = canWrite() && !!id, L = efectosOf(pj), totTxt = modsTxt(modsEfectos(pj));
  if (totTxt) content.appendChild(h('p', { class: 'ef-mod', text: 'En total, ahora: ' + totTxt + '.' }));
  const conI = L.map((x, i) => [x, i]);

  // perpetual effects (and the effects written before the three parts, which last until they are taken off)
  const perp = conI.filter(([x]) => x.clase !== 'formulaico');
  content.appendChild(h('h3', { text: 'Efectos perpetuos' }));
  content.appendChild(h('p', { class: 'fh', text: perp.length ? 'Rituales de Creo lanzados sobre ' + pj.nombre + ': el vis gastado los hace eternos.' : pj.nombre + ' no tiene efectos perpetuos.' }));
  if (perp.length) content.appendChild(h('ul', { class: 'ef-lista' }, perp.map(([x, i]) => tarjeta(pj, id, x, i, can,
    [x.lanzador ? 'Lanzador: ' + x.lanzador : '', x.inf ? 'Informidad ganada: ' + x.inf : 'Sin Informidad', x.vis ? x.vis + ' peones de vis' : '', x.anio ? 'desde ' + sname(x.anio, x.est || 1) : '', x.clase ? '' : x.dur ? 'Duración: ' + x.dur : ''].filter(Boolean).join(' · '),
    () => openPerpetuo(id, i)))));
  if (can) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', onclick: () => openPerpetuo(id, null) }, 'Añadir un efecto perpetuo')));

  // the longevity ritual
  const rit = envDe(pj).rit;
  content.appendChild(h('h3', { text: 'Ritual de Longevidad' }));
  if (rit) content.appendChild(h('ul', { class: 'ef-lista' }, h('li', { class: 'ef-item' }, [
    h('div', { class: 'ef-h' }, [h('b', { text: 'Resta ' + numv(rit.mod) + ' a las tiradas de envejecimiento' })]),
    h('p', { class: 'fh', text: [rit.lanzador ? 'Lanzador: ' + rit.lanzador : 'Lanzador sin poner', rit.inf ? 'Informidad ganada: ' + rit.inf : 'Sin Informidad'].join(' · ') }),
    h('p', { text: 'Cada invierno, hasta la próxima crisis por la edad, que lo agota.' })])));
  else content.appendChild(h('p', { class: 'fh', text: pj.nombre + ' no tiene ritual de longevidad.' }));
  if (can) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => openRitual(id) }, rit ? 'Cambiar el ritual de longevidad' : 'Poner un ritual de longevidad')));

  // formulaic spells
  const form = conI.filter(([x]) => x.clase === 'formulaico').map(([x, i]) => [x, i, estadoHechizo(x)]);
  const activos = form.filter(f => !f[2].agotado), agotados = form.filter(f => f[2].agotado);
  const par = partidaEnCurso(), dia = diaDePartida(par);
  content.appendChild(h('h3', { text: 'Hechizos formulaicos' }));
  content.appendChild(h('p', { class: 'fh', text: (par && dia ? 'Partida en curso: «' + (par.n || 'sin nombre') + '», ' + fechaTxt(dia) + '. ' : 'No hay ninguna partida en curso: los hechizos se lanzan durante una, con su día. ')
    + (activos.length ? '' : pj.nombre + ' no tiene ningún hechizo formulaico activo.') }));
  const tarjetaF = ([x, i, st]) => {
    const barra = st.total && !st.agotado ? h('div', { class: 'ef-barra', role: 'img', 'aria-label': st.txt }, h('span', { style: 'width:' + Math.max(3, Math.round(100 * st.quedan / st.total)) + '%' })) : null;
    return tarjeta(pj, id, x, i, can, [x.arte, x.lanzador ? 'Lanzador: ' + x.lanzador : '', 'Duración: ' + (TIPO_TXT[st.tipo] || x.dur || '—'), x.fecha ? 'lanzado el ' + fechaTxt(x.fecha) + (x.parN ? ' («' + x.parN + '»)' : '') : ''].filter(Boolean).join(' · '),
      () => openDetalle(id, i), h('div', null, [barra, h('p', { class: st.agotado ? 'fh' : 'ef-quedan', text: st.txt })].filter(Boolean)));
  };
  if (activos.length) content.appendChild(h('ul', { class: 'ef-lista' }, activos.map(tarjetaF)));
  if (can) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', disabled: par && dia ? null : true, title: par ? '' : 'Empieza una partida para lanzar hechizos', onclick: () => openLanzar(id) }, 'Lanzar un hechizo')));
  if (agotados.length) {
    const limpiar = can ? h('button', { type: 'button', class: 'btn ghost' }, 'Quitar los agotados') : null;
    if (limpiar) limpiar.addEventListener('click', async () => {
      limpiar.disabled = true;
      const fuera = new Set(agotados.map(f => f[0].id));
      if (!(await guarda(id, efectosOf(S.pj[id]).filter(y => !fuera.has(y.id)), agotados.length === 1 ? 'Hechizo agotado quitado' : agotados.length + ' hechizos agotados quitados'))) limpiar.disabled = false;
    });
    content.appendChild(h('details', { class: 'vdr' }, [h('summary', { text: 'Agotados (' + agotados.length + '): ya no cuentan' }), h('ul', { class: 'ef-lista' }, agotados.map(tarjetaF)), limpiar].filter(Boolean)));
  }
}

export { openLanzar, pjEfectos };
