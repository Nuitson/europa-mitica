/* Cambiaformas (Shapeshifter, ArM5 p. 48 y 104) y Cambiapieles (Skinchanger, p. 48): los animales en que se transforma el personaje.
   - Cambiaformas: un animal mundano por cada punto de la Habilidad; al subir un nivel se elige uno nuevo. El nivel sale de la
     ficha (pj.hab, con la Maña), no de cada escritura de px: «pendientes» = nivel − animales elegidos, y la ficha avisa mientras haya.
     Los animales van en pj.cfAnimales (nombres).
   - Cambiapieles: el animal sale de la lista de la Virtud (obj), que se elige en el editor.
   De cada animal se crea su forma en pj.formas (la que usa el botón «Transformarse en …», saga/rules.js): con los datos del Bestiario
   (Tamaño, Características físicas, armas naturales, Absorción) cuando el animal está en él; si no, solo el nombre (y el Tamaño de la
   lista, si lo hay) y el máster completa el resto. Las Habilidades siguen siendo las del personaje. */
import { h } from '../base.js';
import { conIcono, iconoAnimal } from '../estandarte.js';
import { S, tkey } from './state.js';
import { dbWrite, inp, localPut, openModal, stamp, toast } from './core.js';
import { calc, canWrite, entriesOf, formaActiva, formasOf, habLevel, numv, setForma } from './rules.js';
import { ANIMALES_FORMA, detalleOptsHtml, tamTxt } from '../creation/rules.js';

const esCf = n => tkey(n) === 'cambiaformas';
const animalesDe = pj => (Array.isArray(pj && pj.cfAnimales) ? pj.cfAnimales : []).map(x => String(x || '').trim()).filter(Boolean);
const mismo = (a, b) => tkey(a) === tkey(b);

/* the animal's form for pj.formas: tipo 'cp' (Cambiapieles: +3 to Stamina) or 'cf' (Cambiaformas). completa: false without Bestiary figures */
async function formaDe(nombre, tipo) {
  const f = { id: tipo + '-' + tkey(nombre), n: nombre, hab: 'Pelea' };
  const abs = tipo === 'cp' ? [['Cambiapieles', 3]] : [];
  if (tipo === 'cp') f.por = 'Cambiapieles: +3 al Aguante en forma animal (ArM5, p. 48)';
  let a = null;
  try { const m = await import('./bestiariodatos.js'); a = m.ANIMALES.find(x => mismo(x.nombre, nombre)) || null; } catch (e) { a = null; }
  const conocido = ANIMALES_FORMA.find(([n]) => mismo(n, nombre));
  if (!a) {
    if (conocido) f.tam = conocido[1];
    f.fuente = 'Sin datos del animal en el Bestiario: el máster completa su Tamaño, Características y armas.';
    if (abs.length) f.absorcion = abs;
    return { forma: f, completa: false };
  }
  const k = a.car || {}, c = a.c || {};
  f.tam = a.tam;
  f.car = { Fuerza: k.Fuerza, Vitalidad: k.Vitalidad, Destreza: k.Destreza, Rapidez: k.Rapidez };
  // the book's figures include the animal's Characteristic and its Pelea; the sheet adds the character's own, so they are taken off here
  const pel = (c.habilidades || []).find(x => tkey(x.n) === 'pelea'), lv = pel ? numv(pel.v) : 0;
  const cifra = (v, menos) => (v == null || !isFinite(Number(v)) ? null : Number(v) - menos);   // (null: «n/a», it does no damage or does not attack)
  f.armas = (c.ataques || []).map(x => ({ n: x.n, ini: numv(x.ini) - numv(k.Rapidez), atq: cifra(x.ata, numv(k.Destreza) + lv), def: cifra(x.def, numv(k.Rapidez) + lv), dano: cifra(x.dan, numv(k.Fuerza)) }));
  // its Virtues and Flaws: «Virtudes y Defectos: A, B (…); C, D Cualidades: …»
  const vd = /Virtudes y Defectos:\s*(.*?)\s*(?:Cualidades:|$)/.exec(String(c.cualidades || ''));
  const [vs, ds] = (vd ? vd[1] : '').split(';').map(t => t.split(/,(?![^(]*\))/).map(x => x.trim().replace(/\.$/, '')).filter(Boolean).map(x => { const m = /^(.*?)\s*\((.+)\)$/.exec(x); return m && !/^menor|^mayor/i.test(m[2]) ? { n: m[1], nota: m[2] } : { n: m ? m[1] : x, valor: m ? m[2].charAt(0).toUpperCase() + m[2].slice(1) : '' }; }));
  f.virtudes = vs || [];
  f.defectos = ds || [];
  let nat = numv(c.aguante) - numv(k.Vitalidad);
  if (nat >= 3 && f.virtudes.some(x => tkey(x.n) === 'duro')) { abs.push(['Duro', 3]); nat -= 3; }
  if (nat > 0) abs.push(['Aguante natural del animal', nat]);
  if (abs.length) f.absorcion = abs;
  if (/\//.test(String(c.fatiga || ''))) f.cansancio = c.fatiga;
  const q = /Cualidades:\s*(.+?)\.?\s*$/.exec(String(c.cualidades || '').replace(/ · .*$/, ''));
  if (q) f.cualidades = q[1].split(',').map(x => x.trim()).filter(Boolean);
  f.fuente = 'Bestiario de Ars Magica 5, capítulo 13 (' + a.nombre + '). Tamaño, Características físicas, armas y Absorción son del animal; las Habilidades, las del personaje.';
  return { forma: f, completa: true };
}

/* the sheet being saved (the editor): a Cambiapieles with its animal chosen has its form; the one that no longer is chosen loses it.
   Returns the names of the new forms made without Bestiary figures */
async function formasDeVirtudes(out) {
  const animales = (out.virtudes || []).filter(x => x && typeof x === 'object' && /^(skinchanger|cambiapieles)$/.test(tkey(x.en || x.n))).map(x => String(x.obj || '').trim()).filter(Boolean);
  const quiere = new Set(animales.map(a => 'cp-' + tkey(a)));
  const antes = Array.isArray(out.formas) ? out.formas : [];
  let formas = antes.filter(f => !(f && /^cp-/.test(String(f.id || '')) && !quiere.has(f.id)));
  let cambio = formas.length !== antes.length;
  const sin = [];
  for (const a of animales) {
    if (formas.some(f => f && f.id === 'cp-' + tkey(a))) continue;
    const r = await formaDe(a, 'cp');
    formas = formas.concat([r.forma]); cambio = true;
    if (!r.completa) sin.push(a);
  }
  if (cambio) {
    out.formas = formas;
    if (out.formaActiva && !formas.some(f => f && f.id === out.formaActiva)) out.formaActiva = null;
  }
  return sin;
}

const nivelDe = c => (c ? habLevel(c, 'Cambiaformas') : 0);
/* how many animals are still to be chosen (level − chosen) */
const pendientes = (pj, c) => Math.max(0, nivelDe(c) - animalesDe(pj).length);

async function guarda(id, patch, ok) {
  const bien = await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(patch, false)), ok);
  if (bien) localPut('pj', id, Object.assign({}, S.pj[id], patch));
  return bien;
}
async function aprende(id, nombre) {
  const pj = S.pj[id], an = animalesDe(pj);
  if (an.some(x => mismo(x, nombre))) { toast('Ya tiene ese animal.'); return false; }
  const r = await formaDe(nombre, 'cf');
  const formas = (Array.isArray(pj.formas) ? pj.formas : []).filter(f => f && f.id !== r.forma.id).concat([r.forma]);
  const ok = await guarda(id, { cfAnimales: an.concat([nombre]), formas: formas }, 'Cambiaformas: nuevo animal, ' + nombre.toLowerCase());
  if (ok && !r.completa) toast('«' + nombre + '» no está en el Bestiario: su forma solo lleva el nombre. El máster puede completar Tamaño, Características y armas.');
  return ok;
}
async function olvida(id, nombre) {
  const pj = S.pj[id], fid = 'cf-' + tkey(nombre);
  const patch = { cfAnimales: animalesDe(pj).filter(x => !mismo(x, nombre)), formas: (Array.isArray(pj.formas) ? pj.formas : []).filter(f => !(f && f.id === fid)) };
  if (pj.formaActiva === fid) patch.formaActiva = null;
  return guarda(id, patch, 'Se quita ' + nombre.toLowerCase() + ' de los animales de Cambiaformas');
}

/* the window: the animals learnt (to change into them), and the new ones to choose when the Ability has gone up */
function openCambiaformas(id) {
  if (!S.pj[id]) return;
  const root = h('div');
  const dibuja = () => {
    const pj = S.pj[id];
    if (!pj) return;
    const c = calc(pj, entriesOf(id)), L = nivelDe(c), an = animalesDe(pj), pend = Math.max(0, L - an.length), can = canWrite(), master = S.owner === true;
    const act = formaActiva(pj);
    const kids = [h('p', { class: 'note', 'aria-live': 'polite', text: 'Animales aprendidos: ' + an.length + ' de ' + L + (L ? ' (uno por cada punto de la Habilidad Cambiaformas; al subir un punto se elige un animal nuevo).' : '.') })];
    if (an.length) {
      kids.push(h('ul', { class: 'cf-lista' }, an.map(a => {
        const f = formasOf(pj).find(x => x.id === 'cf-' + tkey(a)), t = f && f.tam != null ? ' (' + tamTxt(numv(f.tam)) + ')' : '';
        const b = f && can && (!act || act.id === f.id) ? h('button', { type: 'button', class: 'btn ghost forma-btn', onclick: async e => { const bt = e.currentTarget; bt.disabled = true; await setForma(id, act ? null : f.id); dibuja(); } }, act ? 'Volver a forma humana' : 'Transformarse en ' + a.toLowerCase()) : null;
        if (b && !act) conIcono(b, iconoAnimal(a));
        const q = master && can ? h('button', { type: 'button', class: 'lnk', onclick: async e => { const bt = e.currentTarget; if (!window.confirm('¿Quitar «' + a + '» de los animales de ' + pj.nombre + '?')) return; bt.disabled = true; await olvida(id, a); dibuja(); } }, 'Quitar') : null;
        return h('li', null, [h('b', { text: a + t }), ' ', b, ' ', q]);
      })));
    } else kids.push(h('p', { class: 'fh', text: 'Todavía no ha elegido ningún animal.' }));
    if (an.length > L) kids.push(h('p', { class: 'note', text: 'Tiene más animales (' + an.length + ') que nivel de Cambiaformas (' + L + '): el máster decide si quita alguno.' }));
    if (pend && can) {
      const sl = h('select', { 'aria-label': 'Animal nuevo' }), otra = inp('', () => {}, { placeholder: 'Escribe el animal', class: 'vd-otra', 'aria-label': 'Otro animal', autocomplete: 'off' });
      sl.innerHTML = detalleOptsHtml('skinchanger');
      otra.hidden = true;
      sl.addEventListener('change', () => { otra.hidden = sl.value !== '__otra'; if (!otra.hidden) otra.focus(); });
      const ok = conIcono(h('button', { type: 'button', class: 'btn' }, 'Elegir este animal'), 'huella');
      const suDibujo = () => conIcono(ok, iconoAnimal(sl.value === '__otra' ? otra.value : sl.value));
      sl.addEventListener('change', suDibujo); otra.addEventListener('input', suDibujo);
      ok.addEventListener('click', async () => {
        const v = sl.value === '__otra' ? otra.value.trim() : sl.value;
        if (!v) { toast('Elige un animal de la lista o escribe el nombre.'); return; }
        ok.disabled = true;
        if (await aprende(id, v)) dibuja(); else ok.disabled = false;
      });
      kids.push(h('h3', { text: 'Ha subido Cambiaformas: elige ' + (pend === 1 ? 'un animal nuevo' : pend + ' animales nuevos') }), h('div', { class: 'cf-elige' }, [sl, otra, ok]),
        h('p', { class: 'fh', text: 'Cualquier animal mundano (no mágico), de un petirrojo a un oso. Los del Bestiario traen Tamaño, Características y armas; con «Otra…» la forma solo lleva el nombre.' }));
    } else if (pend) kids.push(h('p', { class: 'note', text: 'Faltan ' + pend + (pend === 1 ? ' animal' : ' animales') + ' por elegir: lo hace su jugador o el máster.' }));
    root.replaceChildren(...kids);
  };
  dibuja();
  const close = openModal('Cambiaformas · ' + S.pj[id].nombre, [root], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* by the Cambiaformas Ability on the sheet: «formas 1/2», and «¡elige!» when an animal is missing */
function cfCtl(id, c, pj) {
  if (!id || !pj) return null;
  const L = nivelDe(c), n = animalesDe(pj).length, pend = Math.max(0, L - n);
  return x => esCf(x.n) ? h('button', { type: 'button', class: 'esp-btn cf-btn' + (pend ? ' pend' : ''), title: pend ? 'Faltan ' + pend + ' animales por elegir' : 'Los animales en que se transforma', 'aria-label': 'Animales de Cambiaformas: ' + n + ' de ' + L + (pend ? ', falta elegir' : ''), onclick: () => openCambiaformas(id) }, 'formas ' + n + '/' + L + (pend ? ' ¡elige!' : '')) : null;
}
/* the notice on the sheet while an animal is missing (null when none is) */
const AVISADO = {};
function cfAviso(id, c, pj) {
  if (!id || !pj || !c) return null;
  const pend = pendientes(pj, c);
  if (!pend) { delete AVISADO[id]; return null; }
  // once per level reached: after an automatic advance (a package, a season) the player hears of it on the sheet
  if (canWrite() && AVISADO[id] !== pend) { AVISADO[id] = pend; setTimeout(() => toast('Cambiaformas ha subido: falta elegir ' + (pend === 1 ? 'un animal' : pend + ' animales') + ' en la ficha.'), 400); }
  return h('p', { class: 'sh-aside cf-aviso', role: 'status' }, ['Cambiaformas: falta elegir ' + (pend === 1 ? 'un animal' : pend + ' animales') + '. ', h('button', { type: 'button', class: 'lnk', onclick: () => openCambiaformas(id) }, 'Elegir')]);
}

/* the buttons that change the shape, floating at the side of the sheet (tabs Ficha, Magia and Combate y equipo) as those of the Characteristics do at its foot:
   one for the human shape and one for each animal, by its initials. The one it is in is pressed; an animal's, pressed again, goes back to human.
   On a phone only the pressed one shows, not to cover the figures: touched, it opens the rest */
function formaFlota(id, pj) {
  const L = formasOf(pj), act = formaActiva(pj);
  if (!L.length || !canWrite()) return null;
  const usadas = new Set(['Hu']);
  const ini = n => { const t = n.replace(/[^\p{L}]/gu, ''); for (let i = 1; i < t.length; i++) { const x = t[0].toUpperCase() + t[i].toLowerCase(); if (!usadas.has(x)) { usadas.add(x); return x; } } return t.slice(0, 2); };
  const caja = h('div', { class: 'forma-flota-in', role: 'group', 'aria-label': 'Transformarse' });
  const abre = si => { caja.classList.toggle('abierta', si); if (si) document.addEventListener('pointerdown', fuera); else document.removeEventListener('pointerdown', fuera); };
  const fuera = e => { if (!caja.contains(e.target)) abre(false); };
  const pon = async fid => {
    if (window.matchMedia('(max-width: 600px)').matches && !caja.classList.contains('abierta')) { abre(true); return; }
    abre(false);
    if ((act ? act.id : null) === fid) return;
    const B = [...caja.querySelectorAll('button')], antes = B.map(b => b.disabled);
    B.forEach(b => { b.disabled = true; });
    if (!(await setForma(id, fid))) B.forEach((b, i) => { b.disabled = antes[i]; });
  };
  const b = (txt, f, nombre, on, bloq, tit) => h('button', { type: 'button', class: 'hab-car', 'data-forma': f || 'humana', 'data-n': nombre, 'aria-pressed': String(on), disabled: bloq ? true : null, title: tit, 'aria-label': tit, onclick: () => pon(on ? null : f) }, txt);
  caja.append(b('Hu', null, 'Forma humana', !act, false, act ? 'Volver a forma humana' : 'Está en forma humana'),
    ...L.map(f => { const on = !!act && act.id === f.id; return b(ini(f.n), f.id, f.n, on, !!act && !on, on ? 'En forma de ' + f.n.toLowerCase() + ': pulsa para volver a forma humana' : (act ? 'Antes tiene que volver a forma humana: ' : 'Transformarse en ') + f.n.toLowerCase()); }));
  return h('div', { class: 'forma-flota' }, caja);
}

export { cfAviso, cfCtl, esCf, formaDe, formaFlota, formasDeVirtudes, openCambiaformas, pendientes };
