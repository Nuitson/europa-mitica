/* La pestaña «Efectos mágicos» de un personaje, en tres partes:
   - Efectos perpetuos: rituales de Creo lanzados sobre él con vis, que hacen su efecto permanente: hechizo (a mano o en la ventana de
     eligehechizo.js, que trae su nivel y lo que cambia), nivel, lanzador, beneficio (lo que escriba el usuario) y vis gastado.
   - Ritual de Longevidad (envejecimiento.js, pj.env.rit): lo que resta a las tiradas de envejecimiento y el lanzador; su Informidad es
     1 punto al año como efecto constante, que informidad.js propone cada invierno.
   - Hechizos lanzados: desde aquí o desde la pestaña Hechizos (openLanzar). El lanzador elige sobre quién (un personaje, una criatura, un familiar; varios si el
     Objetivo es Grupo o más) y a qué afecta (afecta.js lo propone). Con una partida en curso (partidas.js) llevan su día y al «Pasar días» se van agotando según
     su Duración (efectosdur.js); sin ella, se quitan a mano. Sobre el personaje de otro jugador, esperan a que lo acepte (lanzapend.js).
   La Informidad ganada se calcula sola con el nivel (infDe: 1 punto por un efecto poderoso, de nivel 30 o más, salvo si lo lanzó él o
   está diseñado para él) y se anota una vez en el reparto de la estación en curso (informidad.js, anotaInformidad).
   Todos llevan lo que cambian (mods: Características, Aguante, Iniciativa, Ataque, Defensa, Daño y, en mas, lo demás), que la ficha aplica mientras sigan
   (virtudesjuego.js, efectosDe: un formulaico agotado deja de contar). Con fam, el efecto es sobre el familiar y no cuenta en la ficha del magus.
   Se guardan en pj.efectos: [{ id, clase: 'perpetuo' | 'formulaico', n, nivel, lanzador, propio, disenado, inf, infAnotada, mods,
   perpetuo: desc, vis, anio, est; formulaico: lanId, arte, dur, fecha: {y, m, d}, par, parN, anio, est }]. */
import { h } from '../base.js';
import { fechaDe as fechaDeJd, MESES } from '../astro.js';
import { S, tkey } from './state.js';
import { datalist, dbWrite, falta, field, inp, localPut, openModal, pjsSorted, sel, stamp, toast } from './core.js';
import { canWrite, curSeason, esMio, isRitual, numv, sname } from './rules.js';
import { envDe, openRitual } from './envejecimiento.js';
import { anotaInformidad } from './informidad.js';
import { spellCat, spellInfo } from '../info.js';
import { openEligeLanzar, openEligeRitual, resumenHechizo, resumenRitual, ritualDe } from './eligehechizo.js';
import { efectosDe, efectosOf, modsEfectos, modsTxt, repetidos } from './virtudesjuego.js';
import { afectaDe, afectaTxt, modsDe, piezasDe } from './afecta.js';
import { editorAfecta } from './afectaed.js';
import { deja, lanzNota, lanzPendSec } from './lanzapend.js';
import { criaturasSorted } from './criaturas.js';
import { equipoDe } from './equipo.js';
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

/* what it changes: the rows of afectaed.js, kept in x.mods (x.mods is rebuilt on each change) */
function modsGrid(x, o) {
  const ed0 = { ed: null };
  const ed = editorAfecta(Object.assign({ piezas: piezasDe(x.mods), lanza: true, cambia: () => { if (ed0.ed) x.mods = modsDe(ed0.ed.piezas()); }, pie: 'Se suma a la ficha mientras dure. Las Características, sin pasar de ±6.' }, o || {}));
  ed0.ed = ed;
  return { el: h('fieldset', { class: 'afe-caja' }, [h('legend', { text: '¿A qué afecta?' }), ed.el]), ed: ed };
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

/* a Characteristic never goes above what the ritual can reach (los Adeptos, 0; los Héroes, +5): each casting gives its point until there. What counts is the sheet's score
   with the rituals already cast (the perpetual effects), not a spell that will wear out */
const conTope = (pj, L) => L.map(p => {
  if (!p.k.startsWith('car:') || p.max == null || !pj) return p;
  const c = p.k.slice(4), hay = numv((pj.car || {})[c]) + efectosOf(pj).filter(x => !x.fam && x.clase !== 'formulaico').reduce((s, x) => s + numv(((x.mods || {}).car || {})[c]), 0);
  return Object.assign({}, p, { v: Math.max(0, Math.min(numv(p.v), p.max - hay)) });
});
const enTope = (pj, L) => L.some(p => p.max != null && numv(p.v) > 0) && conTope(pj, L).every(p => p.max == null || !numv(p.v));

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
  const mg = modsGrid(x, { armas: equipoDe(pj).armas.map(w => w.n || w.t) });
  const desc = h('textarea', { rows: 2, maxlength: '600', 'aria-label': 'Beneficio', placeholder: 'Lo que le da: le devuelve el brazo, Fuerza +1…' }, x.desc || '');
  const infOut = h('p', { class: 'fh', 'aria-live': 'polite' });
  const nvIn = inp(x.nivel ? String(x.nivel) : '', v => { x.nivel = Math.max(0, numv(v)); calcInf(); }, { type: 'number', inputmode: 'numeric', min: '0', style: 'width:5em', 'aria-label': 'Nivel', placeholder: '0' });
  const disCk = h('input', { type: 'checkbox', checked: !!x.disenado, onchange: () => calcInf() });
  const calcInf = () => {
    x.disenado = disCk.checked; x.propio = !!x.lanzador && x.lanzador.trim() === pj.nombre;
    x.inf = infDe(x.nivel, x.propio, x.disenado);
    infOut.textContent = 'Informidad ganada: ' + infTxt(x) + (x.inf > numv(x.infAnotada) ? '. Se anota en ' + sname(ca, ce) + (i == null ? ' al guardar.' : ' al cerrar la ventana.') : x.infAnotada ? '. Ya anotada.' : '.');
  };
  // the ritual: written by hand, or chosen in its window (eligehechizo.js); under it, what is known of it
  const hzBox = h('div', { class: 'er-de', 'aria-live': 'polite' });
  let puesto = '';   // what the last chosen ritual changes, to take it off if another one is chosen
  const deRitual = s => {
    hzBox.replaceChildren(...(s ? [resumenRitual(s)] : []));
    if (s && numv(s.nivel)) { nvIn.value = String(numv(s.nivel)); x.nivel = numv(s.nivel); }
    calcInf();
    // what the ritual changes, if nothing was written by hand
    const hay = mg.ed.piezas(), F = s ? formasDe(s)[0] : null;
    if (i != null || (hay.length && JSON.stringify(hay) !== puesto)) return;
    if (F || hay.length) mg.ed.pon(F || []);
    puesto = F ? JSON.stringify(mg.ed.piezas()) : '';
  };
  const nIn = inp(x.n, v => { x.n = v; deRitual(ritualDe(v)); }, { placeholder: 'Elígelo o escribe su nombre', maxlength: '120', 'aria-label': 'Hechizo' });
  const elegir = h('button', { type: 'button', class: 'btn', onclick: () => openEligeRitual({ para: pj.nombre, elegido: nIn.value, alElegir: s => {
    nIn.value = s.n; x.n = s.n;
    if (!numv(s.nivel)) { nvIn.value = ''; x.nivel = 0; }   // a general one: its level is for whoever casts it
    deRitual(s);
    nIn.dispatchEvent(new Event('change', { bubbles: true }));
    setTimeout(() => (numv(s.nivel) ? elegir : nvIn).focus(), 0);
  } }) }, 'Elegir un ritual');
  { const s = ritualDe(x.n); if (s) hzBox.append(resumenRitual(s)); }
  const lIn = inp(x.lanzador, v => { x.lanzador = v; calcInf(); }, { placeholder: 'Quién lo lanzó', maxlength: '120', list: listaMagos(), 'data-dd': 'pj' });
  const vIn = inp(x.vis ? String(x.vis) : '', v => { x.vis = Math.max(0, numv(v)); }, { type: 'number', inputmode: 'numeric', min: '0', style: 'width:5em', placeholder: '0' });
  calcInf();
  const guardar = h('button', { type: 'button', class: 'btn' }, 'Guardar');
  guardar.addEventListener('click', async () => {
    x.n = nIn.value.trim(); x.lanzador = lIn.value.trim(); x.desc = desc.value.trim(); calcInf();
    if (!x.n) { falta(nIn, 'Escribe el nombre del hechizo.'); return; }
    if (mg.ed.falta()) { falta(mg.ed.el, mg.ed.falta()); return; }
    if (i == null) {
      if (enTope(S.pj[id], mg.ed.piezas())) { falta(mg.ed.el, pj.nombre + ' ya tiene esa Característica en el máximo que da este ritual.'); return; }
      x.mods = modsDe(conTope(S.pj[id], mg.ed.piezas()));
    }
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
    h('div', { class: 'er-campo' }, [field('Hechizo', nIn, null, 'req'), elegir]), hzBox,
    h('div', { class: 'fld-row' }, [field('Nivel', nvIn), field('Lanzador', lIn)]),
    field('Beneficio', desc),
    h('div', { class: 'fld-row' }, [field('Vis gastado', vIn, 'Peones (opcional).'), h('label', { class: 'chk' }, [disCk, h('span', { text: 'Diseñado específicamente para ' + pj.nombre })])]),
    infOut,
    mg.el],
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

/* ---------- a spell cast on someone: the caster picks one of his spells, on whom, and what it changes (what afecta.js knows of it, or by hand). With a game in course it
   carries its day and wears out with the days; without one, it stays until it is taken off by hand */
const durDe = s => (s && (s.dur || (spellCat(s) || {}).dur)) || '';
const objDe = s => (s && (s.obj || (spellCat(s) || {}).obj)) || '';
const nivelDe = s => numv(s && (numv(s.nivel) ? s.nivel : (spellCat(s) || {}).nivel));
const arteDe = s => [s.tec, s.forma].filter(Boolean).join(' ') + (s.nivel ? ' ' + s.nivel : '');
const formasDe = s => afectaDe(s, spellCat(s));
// a Momentary ritual that leaves something for good (a Characteristic raised with vis): a perpetual effect
const eterno = s => tipoDur(durDe(s)) === 'mom' && isRitual(s) && formasDe(s).length > 0;
const dejaEfecto = s => !!s && !!String(s.n || '').trim() && (tipoDur(durDe(s)) !== 'mom' || eterno(s));
const lanzables = p => (Array.isArray(p.hechizos) ? p.hechizos : []).filter(dejaEfecto);
const VARIOS = /grupo|group|circulo|circle|habitacion|room|estructura|structure|limite|boundary|vista|vision|oido|hearing|olor|olfato|smell|sonido|tacto|touch|gusto|taste|espectro|sentido/;
const resumenConNombre = s => { const r = resumenHechizo(s); r.lastElementChild.prepend(h('b', { class: 'er-res-n', text: s.n })); return r; };
/* o.s: the spell, already chosen on the sheet (of id's own); without it, one of the spells of any magus on the character id */
function openLanzar(id, o) {
  const pj = S.pj[id], fijo = o && o.s;
  if (!pj || !canWrite()) return;
  const par = partidaEnCurso(), dia = diaDePartida(par), conDia = !!(par && dia);
  const magos = fijo ? [Object.assign({ _id: id }, pj)] : pjsSorted(true).filter(p => lanzables(p).length);
  if (!magos.length) { toast('Nadie en la saga tiene hechizos con Duración en su ficha.'); return; }
  // on whom: the characters, the creatures and the familiars (kept on their magus' sheet, 'fam:' + id)
  const gente = pjsSorted(true), bestias = criaturasSorted(), fams = gente.filter(p => p.familiar && String(p.familiar.n || '').trim() && esMio(p._id));
  const nomDe = k => (k.startsWith('fam:') ? S.pj[k.slice(4)].familiar.n + ', familiar de ' + S.pj[k.slice(4)].nombre : S.pj[k].nombre), docDe = k => k.replace(/^fam:/, '');
  const hecho = new Set();   // (on whom it is already written, if a later one fails)
  let lan = fijo ? magos[0] : magos.find(p => p._id === id) || magos[0], si = 0, obj = id, mas = [], forma = 0, piezas0 = [];
  const disCk = h('input', { type: 'checkbox', onchange: () => pinta() });
  const hechizo = () => fijo || lanzables(lan)[si];
  const infDeLanz = (s, k) => (k.startsWith('fam:') || (S.pj[k] || {}).tipo === 'Criatura' ? 0 : infDe(nivelDe(s), lan._id === k, disCk.checked));
  const estado = h('p', { class: 'fh', 'aria-live': 'polite' }), spBox = h('div'), formaBox = h('div'), masBox = h('div');
  const armasDe = k => (k.startsWith('fam:') || !S.pj[k] ? [] : equipoDe(S.pj[k]).armas.map(w => w.n || w.t)), rasgosK = k => (k.startsWith('fam:') || !S.pj[k] ? [] : (S.pj[k].personalidad || []).map(t => t && t.n).filter(Boolean));
  const ed = editorAfecta({ piezas: [], lanza: true, armas: armasDe(obj), rasgos: rasgosK(obj), pie: 'Se suma a su ficha mientras dure el hechizo. Si no tiene números, basta con un estado, o con dejarlo sin nada.' });
  const pinta = () => {
    const s = hechizo();
    if (!s) { estado.textContent = 'Elige el hechizo para poder lanzarlo.'; return; }
    const d = durDe(s), st = eterno(s) ? null : estadoHechizo({ dur: d, fecha: conDia ? dia : null, par: conDia ? par._id : null }), nv = nivelDe(s);
    const ajenos = [obj].concat(mas).filter(k => !esMio(docDe(k)));
    const ya = eterno(s) ? [] : [obj].concat(mas).filter(k => efectosOf(S.pj[docDe(k)]).some(x => !!x.fam === k.startsWith('fam:') && x.clase === 'formulaico' && tkey(x.n) === tkey(s.n) && !estadoHechizo(x).agotado));
    estado.textContent = (st ? 'Duración: ' + (TIPO_TXT[tipoDur(d)] || d || 'sin poner') + '. ' + (st.fin != null ? 'Se agota el ' + fechaTxt(fechaDeJd(st.fin)) + '.' : st.txt) : 'Es un ritual: el vis lo hace permanente.')
      + (obj.startsWith('fam:') || (S.pj[obj] || {}).tipo === 'Criatura' ? '' : ' Informidad: ' + infTxt({ inf: infDeLanz(s, obj), nivel: nv, propio: lan._id === obj, disenado: disCk.checked }) + '.')
      + (ajenos.length ? ' ' + ajenos.map(nomDe).join(', ') + (ajenos.length === 1 ? ' lo lleva' : ' los lleva') + ' otra persona: quedará pendiente hasta que lo acepte, o el máster.' : '')
      + (ya.length ? ' ' + ya.map(nomDe).join(', ') + (ya.length === 1 ? ' ya está' : ' ya están') + ' bajo este hechizo: lanzarlo otra vez no suma más, solo cuenta el más fuerte.' : '');
  };
  const ponForma = () => { const s = hechizo(), F = s ? formasDe(s) : []; piezas0 = F[forma] || []; ed.pon(piezas0, { armas: armasDe(obj), rasgos: rasgosK(obj) }); };
  const ponMas = () => {
    const s = hechizo(), v = !!s && VARIOS.test(tkey(objDe(s)));
    if (!v) mas = [];
    masBox.replaceChildren(...(v ? [h('details', { class: 'vdr' }, [h('summary', { text: 'También sobre… (Objetivo ' + objDe(s) + ')' }), h('div', { class: 'afe-quien' }, gente.concat(bestias).filter(p => p._id !== obj).map(p =>
      h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: mas.includes(p._id), onchange: ev => { mas = mas.filter(k => k !== p._id).concat(ev.target.checked ? [p._id] : []); pinta(); } }), h('span', { text: p.nombre })])))])] : []));
  };
  const cambiaHechizo = () => {
    forma = 0;
    const F = hechizo() ? formasDe(hechizo()) : [];
    formaBox.replaceChildren(...(F.length > 1 ? [field('De qué forma lo lanza', sel(F.map((l, k) => [String(k), afectaTxt(l)]), '0', v => { forma = Number(v); ponForma(); }, { 'data-dd': 'forma' }))] : []));
    ponForma(); ponMas(); pinta();
  };
  // the spell: chosen in its window (eligehechizo.js); already chosen if the caster has only one
  const guardar = h('button', { type: 'button', class: 'btn' }, 'Lanzar');
  const elegir = fijo ? null : h('button', { type: 'button', class: 'btn', onclick: () => openEligeLanzar({ de: lan.nombre, hechizos: lanzables(lan), elegido: hechizo(), ver: s => spellInfo(lan._id, lan.hechizos.indexOf(s)),
    alElegir: s => { si = lanzables(lan).indexOf(s); ponHechizo(); setTimeout(() => elegir.focus(), 0); } }) });
  const ponHechizo = () => {
    const s = hechizo();
    if (fijo) spBox.replaceChildren(resumenConNombre(fijo));
    else {
      elegir.textContent = s ? 'Cambiar de hechizo' : 'Elegir un hechizo'; elegir.classList.toggle('ghost', !!s);
      spBox.replaceChildren(h('div', { class: 'fld' }, [h('span', { class: 'fl' }, [document.createTextNode('Hechizo'), h('abbr', { class: 'req-m', title: 'Obligatorio' }, ' *')]), s ? resumenConNombre(s) : null, h('div', null, elegir),
        s ? null : h('span', { class: 'fh', text: 'Sus hechizos con Duración (los Momentáneos no dejan efecto), y los rituales que suben una Característica.' })].filter(Boolean)));
    }
    guardar.disabled = !s;
    cambiaHechizo();
  };
  const ponHechizos = () => { si = lanzables(lan).length === 1 ? 0 : -1; ponHechizo(); };
  const lanSel = fijo ? null : sel(magos.map(p => [p._id, p.nombre]), lan._id, v => { lan = magos.find(p => p._id === v); ponHechizos(); }, { 'aria-label': 'Lanzador', 'data-dd': 'pj' });
  const op = (k, t) => h('option', { value: k, selected: k === obj ? true : null }, t);
  const objSel = h('select', { 'aria-label': 'Sobre quién', 'data-dd': 'pj' }, [h('optgroup', { label: 'Personajes' }, gente.map(p => op(p._id, p.nombre)))].concat(bestias.length ? [h('optgroup', { label: 'Criaturas y animales' }, bestias.map(p => op(p._id, p.nombre)))] : [],
    fams.length ? [h('optgroup', { label: 'Familiares' }, fams.map(p => op('fam:' + p._id, nomDe('fam:' + p._id))))] : []));
  objSel.addEventListener('change', () => { obj = objSel.value; mas = mas.filter(k => k !== obj); ed.pon(ed.piezas(), { armas: armasDe(obj), rasgos: rasgosK(obj) }); ponMas(); pinta(); });
  ponHechizos();
  const pjTope = k => (k.startsWith('fam:') ? null : S.pj[k]);
  guardar.addEventListener('click', async () => {
    const s = hechizo(), L = ed.piezas(), f = ed.falta();
    if (!s) return;
    if (f) { falta(ed.el, f); return; }
    const quien = [obj].concat(mas), ajenos = quien.filter(k => !esMio(docDe(k))), topes = quien.filter(k => pjTope(k) && enTope(pjTope(k), L));
    if (topes.length) { falta(ed.el, nomDe(topes[0]) + ' ya tiene esa Característica en el máximo que da este hechizo.'); return; }
    if (ajenos.length && !esMio(lan._id)) { falta(objSel, 'Ni el lanzador ni ' + nomDe(ajenos[0]) + ' son tuyos: lo tiene que lanzar quien lleva a ' + lan.nombre + ', o el máster.'); return; }
    guardar.disabled = true;
    const [a, e] = conDia ? temporadaDe(dia) : curSeason(), perp = eterno(s), pend = [], hechos = [];
    for (const k of quien) {
      const P = conTope(pjTope(k), L), ef = Object.assign({ id: nuevoId(), clase: perp ? 'perpetuo' : 'formulaico', n: s.n, lanzador: lan.nombre, nivel: nivelDe(s), anio: a, est: e, propio: lan._id === k, disenado: disCk.checked, inf: infDeLanz(s, k), infAnotada: 0, mods: modsDe(P) },
        perp ? { desc: '', vis: 0 } : { lanId: lan._id, arte: arteDe(s), dur: durDe(s), fecha: conDia ? { y: dia.y, m: dia.m, d: dia.d } : null, par: conDia ? par._id : null, parN: conDia ? par.n || '' : '' }, k.startsWith('fam:') ? { fam: true } : {});
      if (hecho.has(k)) continue;
      if (!esMio(docDe(k))) { pend.push({ obj: k, ef: ef }); continue; }
      await anotaInf(docDe(k), ef, 'Hechizo: ' + s.n);
      if (!(await guarda(docDe(k), efectosOf(S.pj[docDe(k)]).concat([ef]), null))) { guardar.disabled = false; return; }
      hechos.push(nomDe(k)); hecho.add(k);
    }
    if (pend.length && !(await deja(lan._id, pend))) { toast('No se pudo dejar pendiente.'); guardar.disabled = false; return; }
    toast(lan.nombre + ' lanza «' + s.n + '»' + (hechos.length ? ' sobre ' + hechos.join(', ') : '') + (pend.length ? (hechos.length ? '; ' : ' sobre ') + pend.map(p => nomDe(p.obj)).join(', ') + ' (pendiente de que lo acepte)' : '') + '.');
    close();
  });
  const close = openModal(fijo ? 'Aplicar el efecto del hechizo' : 'Lanzar un hechizo', [
    h('p', { class: 'fh', text: conDia ? 'Partida en curso: «' + (par.n || 'sin nombre') + '», ' + fechaTxt(dia) + '. Ese es su día de lanzamiento; al pasar días en la partida, se va agotando.' : 'No hay ninguna partida en curso: el efecto se queda hasta que lo quites a mano, en su pestaña «Efectos mágicos».' }),
    h('div', { class: 'fld-row' }, [lanSel ? field('Lanzador', lanSel) : null, field('Sobre quién', objSel)].filter(Boolean)), spBox, masBox,
    formaBox, h('fieldset', { class: 'afe-caja' }, [h('legend', { text: '¿A qué afecta?' }), ed.el]),
    h('label', { class: 'chk' }, [disCk, h('span', { text: 'Diseñado específicamente para su objetivo' })]), estado],
  [guardar, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
}
/* on the sheet, above everything: the spells waiting for an answer and, with no figures of their own, the states it is in now (invisible, flying…) */
function efNota(id) {
  const pj = S.pj[id];
  if (!pj) return null;
  const L = efectosDe(pj).est, pend = lanzNota(id, (k, ef) => (ef.fam ? null : anotaInf(k, ef, 'Hechizo: ' + ef.n)));
  if (!L.length && !pend) return null;
  return h('div', null, [pend, L.length ? h('p', { class: 'note ef-est' }, [h('b', { text: 'Ahora: ' }), ...L.flatMap((x, i) => [i ? ' · ' : '', x.t, h('small', { text: ' (' + x.de + ')' })])]) : null].filter(Boolean));
}
const lanzMaster = () => lanzPendSec((k, ef) => (ef.fam ? null : anotaInf(k, ef, 'Hechizo: ' + ef.n)));
// the saga's season of a date (as escenas.js: the winter that runs into March is the year it began)
function temporadaDe(f) {
  const md = f.m * 100 + f.d, e = md >= 321 && md <= 620 ? 1 : md >= 621 && md <= 920 ? 2 : md >= 921 && md <= 1220 ? 3 : 4;
  return [e === 4 && f.m <= 3 ? f.y - 1 : f.y, e];
}

/* the modifiers of a formulaic spell, to change after casting it */
function openDetalle(id, i) {
  const pj = S.pj[id], L = efectosOf(pj);
  if (!pj || !canWrite() || !L[i]) return;
  const x = JSON.parse(JSON.stringify(L[i])), o = x.fam ? {} : { armas: equipoDe(pj).armas.map(w => w.n || w.t), rasgos: (pj.personalidad || []).map(t => t && t.n).filter(Boolean) };
  // saved as it changes (autoguardado.js)
  let auto = null;
  const close = openModal(x.n + ' · ' + pj.nombre, [modsGrid(x, o).el], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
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
    h('div', { class: 'ef-h' }, [h('b', { text: x.n + (x.fam ? ' · sobre su familiar' + (pj.familiar && pj.familiar.n ? ' ' + pj.familiar.n : '') : '') }), can ? h('span', { class: 'ef-acc' }, [editar ? h('button', { type: 'button', class: 'btn ghost', onclick: editar }, 'Editar') : null, quitar].filter(Boolean)) : null].filter(Boolean)),
    lineas ? h('p', { class: 'fh', text: lineas }) : null,
    extra || null,
    mt ? h('p', { class: 'ef-mod', text: mt }) : null,
    mt && repetidos(pj).has(x) ? h('p', { class: 'fh', text: 'Repetido: no se suma, ya cuenta otro igual o más fuerte.' }) : null,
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

  // the longevity ritual (not for a creature)
  const rit = envDe(pj).rit;
  if (pj.tipo !== 'Criatura') {
  content.appendChild(h('h3', { text: 'Ritual de Longevidad' }));
  if (rit) content.appendChild(h('ul', { class: 'ef-lista' }, h('li', { class: 'ef-item' }, [
    h('div', { class: 'ef-h' }, [h('b', { text: 'Resta ' + numv(rit.mod) + ' a las tiradas de envejecimiento' })]),
    h('p', { class: 'fh', text: (rit.lanzador ? 'Lanzador: ' + rit.lanzador : 'Lanzador sin poner') + ' · Informidad: 1 punto al año (efecto constante, se propone al pasar el invierno)' }),
    h('p', { text: 'Cada invierno, hasta la próxima crisis por la edad, que lo agota.' })])));
  else content.appendChild(h('p', { class: 'fh', text: pj.nombre + ' no tiene ritual de longevidad.' }));
  if (can) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => openRitual(id) }, rit ? 'Cambiar el ritual de longevidad' : 'Poner un ritual de longevidad')));
  }

  // formulaic spells
  const form = conI.filter(([x]) => x.clase === 'formulaico').map(([x, i]) => [x, i, estadoHechizo(x)]);
  const activos = form.filter(f => !f[2].agotado), agotados = form.filter(f => f[2].agotado);
  const par = partidaEnCurso(), dia = diaDePartida(par);
  content.appendChild(h('h3', { text: 'Hechizos lanzados' }));
  content.appendChild(h('p', { class: 'fh', text: (par && dia ? 'Partida en curso: «' + (par.n || 'sin nombre') + '», ' + fechaTxt(dia) + '. ' : 'No hay ninguna partida en curso: los que lances ahora se quitan a mano. ')
    + (activos.length ? '' : pj.nombre + ' no tiene ningún hechizo activo.') }));
  const tarjetaF = ([x, i, st]) => {
    const barra = st.total && !st.agotado ? h('div', { class: 'ef-barra', role: 'img', 'aria-label': st.txt }, h('span', { style: 'width:' + Math.max(3, Math.round(100 * st.quedan / st.total)) + '%' })) : null;
    return tarjeta(pj, id, x, i, can, [x.arte, x.lanzador ? 'Lanzador: ' + x.lanzador : '', pj.tipo === 'Criatura' || x.fam ? '' : 'Informidad: ' + infTxt(x), 'Duración: ' + (TIPO_TXT[st.tipo] || x.dur || '—'), x.fecha ? 'lanzado el ' + fechaTxt(x.fecha) + (x.parN ? ' («' + x.parN + '»)' : '') : ''].filter(Boolean).join(' · '),
      () => openDetalle(id, i), h('div', null, [barra, h('p', { class: st.agotado ? 'fh' : 'ef-quedan', text: st.txt })].filter(Boolean)));
  };
  if (activos.length) content.appendChild(h('ul', { class: 'ef-lista' }, activos.map(tarjetaF)));
  if (can) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', onclick: () => openLanzar(id) }, 'Lanzar un hechizo')));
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

export { dejaEfecto, efNota, lanzMaster, openLanzar, pjEfectos };
