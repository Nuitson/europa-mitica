/* La pestaña «Efectos mágicos» de un personaje, en tres partes:
   - Efectos perpetuos: rituales de Creo lanzados sobre él con vis, que hacen su efecto permanente: hechizo (propone los rituales de Creo
     del catálogo y trae su nivel), nivel, lanzador, beneficio (lo que escriba el usuario) y vis gastado.
   - Ritual de Longevidad (envejecimiento.js, pj.env.rit): lo que resta a las tiradas de envejecimiento y el lanzador; su Informidad es
     1 punto al año como efecto constante, que informidad.js propone cada invierno.
   - Hechizos formulaicos: se lanzan durante una partida en curso (partidas.js) y llevan el día de la partida; al «Pasar días» en la
     partida se van agotando según su Duración (efectosdur.js). El lanzador elige uno de sus hechizos y sobre quién lo lanza.
   La Informidad ganada se calcula sola con el nivel (infDe: 1 punto por un efecto poderoso, de nivel 30 o más, salvo si lo lanzó él o
   está diseñado para él) y se anota una vez en el reparto de la estación en curso (informidad.js, anotaInformidad).
   Todos pueden llevar modificadores a Características, Aguante, Iniciativa, Ataque, Defensa y Daño, que la ficha aplica mientras sigan
   (virtudesjuego.js, efectosDe: un formulaico agotado deja de contar).
   Se guardan en pj.efectos: [{ id, clase: 'perpetuo' | 'formulaico', n, nivel, lanzador, propio, disenado, inf, infAnotada, mods,
   perpetuo: desc, vis, anio, est; formulaico: lanId, arte, dur, fecha: {y, m, d}, par, parN, anio, est }]. */
import { h } from '../base.js';
import { fechaDe as fechaDeJd, MESES } from '../astro.js';
import { CHARS, S } from './state.js';
import { datalist, dbWrite, falta, field, inp, localPut, openModal, pjsSorted, sel, stamp, toast } from './core.js';
import { canWrite, curSeason, numv, sname } from './rules.js';
import { envDe, openRitual } from './envejecimiento.js';
import { anotaInformidad } from './informidad.js';
import { hechCat, spellCat } from '../info.js';
import { EF_COMBATE as COMBATE, efectosOf, modsEfectos, modsTxt } from './virtudesjuego.js';
import { diaDePartida, estadoHechizo, partidaEnCurso, tipoDur, TIPO_TXT } from './efectosdur.js';
import { autoGuardado, restaura } from './autoguardado.js';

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
// Warping («Informidad», Reglas básicas): a powerful mystical effect (magnitude 6 or more: level 30 or more, as informidad.js) gives
// 1 point to whoever is under it, unless they cast it or it was designed specifically for them. It goes into the current season once
const infDe = (nivel, propio, disenado) => (numv(nivel) >= 30 && !propio && !disenado ? 1 : 0);
const infTxt = x => (x.inf ? x.inf + ' (efecto poderoso, nivel ' + x.nivel + ')' : numv(x.nivel) >= 30 ? '0 (' + (x.propio ? 'lo lanzó él' : 'diseñado para él') + ')' : x.nivel ? '0 (nivel ' + x.nivel + ', menos de 30)' : '0 (sin nivel)');
async function anotaInf(id, x, nota) {
  const falta = Math.max(0, numv(x.inf) - numv(x.infAnotada));
  if (falta && await anotaInformidad(id, falta, nota)) x.infAnotada = numv(x.infAnotada) + falta;
}

/* an effect's editor drawn again from what is saved (after «Deshacer»): the same effect (by its id), where it was; not if it is gone */
// where an effect being edited is now: by its id (an older one without it, by what it said when last saved); -1 if it is gone
function sitioEf(L, x, i, cur) {
  if (x.id) return L.findIndex(e => e && e.id === x.id);
  if (L[i] && JSON.stringify(L[i]) === cur) return i;
  return L.findIndex(e => JSON.stringify(e) === cur);
}
function otraVez(abre, id, x, i, como) {
  const L = S.pj[id] ? efectosOf(S.pj[id]) : [], k = x.id ? L.findIndex(e => e.id === x.id) : i;
  if (k < 0 || !L[k]) return;
  abre(id, k);
  restaura([...document.querySelectorAll('.modal')].pop(), como);
}
/* ---------- a perpetual effect: a Creo ritual cast with vis on the character */
function openPerpetuo(id, i) {
  const pj = S.pj[id];
  if (!pj || !canWrite()) return;
  const [ca, ce] = curSeason(), L = efectosOf(pj);
  const x = i == null ? { id: nuevoId(), clase: 'perpetuo', n: '', lanzador: '', desc: '', inf: 0, infAnotada: 0, vis: 0, anio: ca, est: ce, mods: { car: {} } } : JSON.parse(JSON.stringify(L[i]));
  const rituales = hechCat().list.filter(s => s.tec === 'Creo' && s.rit);
  const desc = h('textarea', { rows: 2, maxlength: '600', 'aria-label': 'Beneficio', placeholder: 'Lo que le da: le devuelve el brazo, Fuerza +1…' }, x.desc || '');
  const infOut = h('p', { class: 'fh', 'aria-live': 'polite' });
  const nvIn = inp(x.nivel ? String(x.nivel) : '', v => { x.nivel = Math.max(0, numv(v)); calcInf(); }, { type: 'number', inputmode: 'numeric', min: '0', style: 'width:5em', 'aria-label': 'Nivel', placeholder: '0' });
  const disCk = h('input', { type: 'checkbox', checked: !!x.disenado, onchange: () => calcInf() });
  const calcInf = () => {
    x.disenado = disCk.checked; x.propio = !!x.lanzador && x.lanzador.trim() === pj.nombre;
    x.inf = infDe(x.nivel, x.propio, x.disenado);
    infOut.textContent = 'Informidad ganada: ' + infTxt(x) + (x.inf > numv(x.infAnotada) ? '. Se anota en ' + sname(ca, ce) + (i == null ? ' al guardar.' : ' al cerrar la ventana.') : x.infAnotada ? '. Ya anotada.' : '.');
  };
  const nIn = inp(x.n, v => {
    x.n = v;
    const s = rituales.find(r => r.n === v.trim());
    if (s && numv(s.nivel)) { nvIn.value = String(numv(s.nivel)); x.nivel = numv(s.nivel); calcInf(); }
  }, { placeholder: 'El hechizo: un ritual de Creo', maxlength: '120', list: datalist('ef-rituales', rituales.map(s => s.n)) });
  const lIn = inp(x.lanzador, v => { x.lanzador = v; calcInf(); }, { placeholder: 'Quién lo lanzó', maxlength: '120', list: listaMagos() });
  const vIn = inp(x.vis ? String(x.vis) : '', v => { x.vis = Math.max(0, numv(v)); }, { type: 'number', inputmode: 'numeric', min: '0', style: 'width:5em', placeholder: '0' });
  calcInf();
  const guardar = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  guardar.addEventListener('click', async () => {
    x.n = nIn.value.trim(); x.lanzador = lIn.value.trim(); x.desc = desc.value.trim(); calcInf();
    if (!x.n) { falta(nIn, 'Escribe el nombre del hechizo.'); return; }
    guardar.disabled = true;
    await anotaInf(id, x, 'Efecto perpetuo: ' + x.n);
    const nueva = efectosOf(S.pj[id]).slice();
    if (i == null) nueva.push(x); else nueva[i] = x;
    if (await guarda(id, nueva, i == null ? 'Efecto perpetuo añadido: ' + x.n : 'Efecto guardado: ' + x.n)) close(); else guardar.disabled = false;
  });
  // an existing effect is saved as it changes (autoguardado.js); a new one, with «Guardar»
  let auto = null;
  const close = openModal((i == null ? 'Nuevo efecto perpetuo' : 'Efecto perpetuo') + ' · ' + pj.nombre, [
    h('p', { class: 'fh', text: 'Un ritual de Creo lanzado sobre ' + pj.nombre + ': el vis que se gasta hace su efecto permanente.' }),
    h('div', { class: 'fld-row' }, [field('Hechizo', nIn, null, 'req'), field('Nivel', nvIn), field('Lanzador', lIn)]),
    field('Beneficio', desc),
    h('div', { class: 'fld-row' }, [field('Vis gastado', vIn, 'Peones (opcional).'), h('label', { class: 'chk' }, [disCk, h('span', { text: 'Diseñado específicamente para ' + pj.nombre })])]),
    infOut,
    modsGrid(x)],
  i == null ? [guardar, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')] : [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')],
  () => {
    if (!auto) return '';
    const m = auto.alCerrar();
    if (!m) anotaAlCerrar();
    return m;
  });
  if (i == null) return;
  const caja = [...document.querySelectorAll('.modal')].pop();
  const lee = () => { x.n = nIn.value.trim(); x.lanzador = lIn.value.trim(); x.desc = desc.value.trim(); calcInf(); };
  // the same write as «Guardar», over the same effect (found by its id: the list may have changed meanwhile); gone, not written
  let cur = JSON.stringify(L[i]);
  const escribe = async () => {
    const nueva = S.pj[id] ? efectosOf(S.pj[id]).slice() : null, k = nueva ? sitioEf(nueva, x, i, cur) : -1;
    if (k < 0) { if (auto) auto.apaga(); toast(nueva ? 'Otra persona lo ha quitado.' : 'Otra persona lo ha borrado.'); close(); return false; }
    const nw = JSON.parse(JSON.stringify(x));
    nueva[k] = nw;
    if (!(await guarda(id, nueva, null))) return false;
    cur = JSON.stringify(nw);
    return true;
  };
  auto = autoGuardado({ caja: caja, foto: () => { lee(); return JSON.stringify(x); }, valida: () => (nIn.value.trim() ? null : [nIn, 'Escribe el nombre del hechizo.']),
    guardar: () => escribe(), rutas: ['personajes/' + id], recargar: c => { close(); otraVez(openPerpetuo, id, x, i, c); }, cierra: () => close() });
  // its Warping goes into the season when the window closes, not on each change (a name half typed would give a point that is not there)
  const anotaAlCerrar = async () => {
    if (!(await auto.ya())) return;
    const antes = numv(x.infAnotada);
    await anotaInf(id, x, 'Efecto perpetuo: ' + x.n);
    if (numv(x.infAnotada) !== antes) await escribe();
  };
}

/* ---------- a formulaic spell cast in the game in course: the caster picks one of his spells and its target (this character by default) */
const durDe = s => (s && (s.dur || (spellCat(s) || {}).dur)) || '';
const nivelDe = s => numv(s && (numv(s.nivel) ? s.nivel : (spellCat(s) || {}).nivel));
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
  let lan = magos.find(p => p._id === id) || magos[0], obj = id, si = 0;
  const x = { mods: { car: {} } };
  const disCk = h('input', { type: 'checkbox', onchange: () => pinta() });
  const infDeLanz = s => infDe(nivelDe(s), lan._id === obj, disCk.checked);
  const estado = h('p', { class: 'fh', 'aria-live': 'polite' });
  const spBox = h('div');
  const hechizo = () => lanzables(lan)[si];
  const pinta = () => {
    const s = hechizo();
    if (!s) return;
    const d = durDe(s), st = estadoHechizo({ dur: d, fecha: dia, par: par._id }), nv = nivelDe(s);
    estado.textContent = 'Duración: ' + (TIPO_TXT[tipoDur(d)] || d || 'sin poner') + '. ' + (st.fin != null ? 'Se agota el ' + fechaTxt(fechaDeJd(st.fin)) + '.' : st.txt)
      + ' Informidad: ' + infTxt({ inf: infDeLanz(s), nivel: nv, propio: lan._id === obj, disenado: disCk.checked }) + '.';
  };
  const spSel = () => sel(lanzables(lan).map((s, k) => [String(k), s.n + ' (' + arteDe(s) + (durDe(s) ? ', ' + durDe(s) : '') + ')']), String(si), v => { si = Number(v); pinta(); }, { 'aria-label': 'Hechizo' });
  const ponHechizos = () => { si = 0; spBox.replaceChildren(field('Hechizo', spSel(), 'Sus hechizos con Duración (los Momentáneos no dejan efecto).')); pinta(); };
  const lanSel = sel(magos.map(p => [p._id, p.nombre]), lan._id, v => { lan = magos.find(p => p._id === v); ponHechizos(); }, { 'aria-label': 'Lanzador' });
  const objSel = sel(todos.map(p => [p._id, p.nombre]), obj, v => { obj = v; pinta(); }, { 'aria-label': 'Sobre quién' });
  ponHechizos();
  const guardar = h('button', { type: 'button', class: 'btn' }, 'Lanzar');
  guardar.addEventListener('click', async () => {
    const s = hechizo();
    if (!s) return;
    guardar.disabled = true;
    const [a, e] = temporadaDe(dia);
    const ef = { id: nuevoId(), clase: 'formulaico', n: s.n, lanzador: lan.nombre, lanId: lan._id, arte: arteDe(s), nivel: nivelDe(s), dur: durDe(s), fecha: { y: dia.y, m: dia.m, d: dia.d }, par: par._id, parN: par.n || '', anio: a, est: e,
      propio: lan._id === obj, disenado: disCk.checked, inf: infDeLanz(s), infAnotada: 0, mods: x.mods };
    await anotaInf(obj, ef, 'Hechizo: ' + s.n);
    const dest = S.pj[obj];
    if (await guarda(obj, efectosOf(dest).concat([ef]), lan.nombre + ' lanza «' + s.n + '» sobre ' + dest.nombre)) close(); else guardar.disabled = false;
  });
  const close = openModal('Lanzar un hechizo formulaico', [
    h('p', { class: 'fh', text: 'Partida en curso: «' + (par.n || 'sin nombre') + '», ' + fechaTxt(dia) + '. Ese es su día de lanzamiento; al pasar días en la partida, se va agotando.' }),
    h('div', { class: 'fld-row' }, [field('Lanzador', lanSel), field('Sobre', objSel)]),
    spBox, h('label', { class: 'chk' }, [disCk, h('span', { text: 'Diseñado específicamente para su objetivo' })]), estado,
    modsGrid(x)],
  [guardar, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
}
// the saga's season of a date (as escenas.js: the winter that runs into March is the year it began)
function temporadaDe(f) {
  const md = f.m * 100 + f.d, e = md >= 321 && md <= 620 ? 1 : md >= 621 && md <= 920 ? 2 : md >= 921 && md <= 1220 ? 3 : 4;
  return [e === 4 && f.m <= 3 ? f.y - 1 : f.y, e];
}

/* the modifiers of a formulaic spell, to change after casting it */
function openDetalle(id, i) {
  const pj = S.pj[id], L = efectosOf(pj);
  if (!pj || !canWrite() || !L[i]) return;
  const x = JSON.parse(JSON.stringify(L[i]));
  // saved as it changes (autoguardado.js)
  let auto = null;
  const close = openModal(x.n + ' · ' + pj.nombre, [modsGrid(x)], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  let cur = JSON.stringify(L[i]);
  auto = autoGuardado({ caja: [...document.querySelectorAll('.modal')].pop(), foto: () => JSON.stringify(x.mods),
    guardar: async () => {
      // (over the same effect, found by its id: the list may have changed meanwhile; gone, not written)
      const nueva = S.pj[id] ? efectosOf(S.pj[id]).slice() : null, k = nueva ? sitioEf(nueva, x, i, cur) : -1;
      if (k < 0) { if (auto) auto.apaga(); toast(nueva ? 'Otra persona lo ha quitado.' : 'Otra persona lo ha borrado.'); close(); return false; }
      const nw = JSON.parse(JSON.stringify(x));
      nueva[k] = nw;
      if (!(await guarda(id, nueva, null))) return false;
      cur = JSON.stringify(nw);
      return true;
    },
    rutas: ['personajes/' + id], recargar: c => { close(); otraVez(openDetalle, id, x, i, c); }, cierra: () => close() });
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
    x.desc && x.clase !== 'formulaico' ? h('p', { text: x.desc }) : null].filter(Boolean));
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
    [x.lanzador ? 'Lanzador: ' + x.lanzador : '', x.nivel ? 'Nivel ' + x.nivel : '', x.clase ? 'Informidad ganada: ' + infTxt(x) : '', x.vis ? x.vis + ' peones de vis' : '', x.anio ? 'desde ' + sname(x.anio, x.est || 1) : '', x.clase ? '' : x.dur ? 'Duración: ' + x.dur : ''].filter(Boolean).join(' · '),
    () => openPerpetuo(id, i)))));
  if (can) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', onclick: () => openPerpetuo(id, null) }, 'Añadir un efecto perpetuo')));

  // the longevity ritual
  const rit = envDe(pj).rit;
  content.appendChild(h('h3', { text: 'Ritual de Longevidad' }));
  if (rit) content.appendChild(h('ul', { class: 'ef-lista' }, h('li', { class: 'ef-item' }, [
    h('div', { class: 'ef-h' }, [h('b', { text: 'Resta ' + numv(rit.mod) + ' a las tiradas de envejecimiento' })]),
    h('p', { class: 'fh', text: (rit.lanzador ? 'Lanzador: ' + rit.lanzador : 'Lanzador sin poner') + ' · Informidad: 1 punto al año (efecto constante, se propone al pasar el invierno)' }),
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
    return tarjeta(pj, id, x, i, can, [x.arte, x.lanzador ? 'Lanzador: ' + x.lanzador : '', 'Informidad: ' + infTxt(x), 'Duración: ' + (TIPO_TXT[st.tipo] || x.dur || '—'), x.fecha ? 'lanzado el ' + fechaTxt(x.fecha) + (x.parN ? ' («' + x.parN + '»)' : '') : ''].filter(Boolean).join(' · '),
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
