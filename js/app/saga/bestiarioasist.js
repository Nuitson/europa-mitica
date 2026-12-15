/* Bestiario: la página del Bestiario (#bestiario), con una pestaña por reino (mágico, mundano, feérico, divino e infernal) con las criaturas
   del libro básico (cap. XIII) y las fichas de «Reinos de Poder: La Magia», «Reinos de Poder: Feérico» y «Realms of Power: The Divine»
   (las que no tienen Poder, en el reino mundano, con las bestias), y las herramientas: Cualidades de los animales, armas naturales,
   creador de bestias, cambio de Tamaño y guía para crear criaturas. Cada ficha se añade a la saga o como PNJ. Las reglas están en
   bestiarioregla.js y los datos en bestiariodatos.js, bestiariomagia.js, bestiariofeerico.js y bestiariodivino.js. */
import { h } from '../base.js';
import { page } from '../views.js';
import { CHARS, S } from './state.js';
import { dbWrite, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { canWrite, newId, numv, sgn } from './rules.js';
import { heridasTxt } from './criaturas.js';
import * as G from './bestiarioregla.js';
import { ANIMALES, CRIATURAS, REINOS_LIB, REINO_TXT } from './bestiariodatos.js';
import { MAGIA, MAGIA_LIBRO, MAGIA_SECS } from './bestiariomagia.js';
import { FEERICO, FEERICO_LIBRO, FEERICO_SECS } from './bestiariofeerico.js';
import { DIVINO, DIVINO_LIBRO, DIVINO_SECS } from './bestiariodivino.js';
import { INFERNAL, INFERNAL_LIBRO, INFERNAL_SECS } from './bestiarioinfernal.js';
import { CULTOS, CULTOS_LIBRO, CULTOS_SECS, MAGOS, MAGOS_SECS } from './bestiariocultos.js';
import { IBERIA, IBERIA_LIBRO, IBERIA_SECS, IBERIA_MAGOS } from './bestiarioiberia.js';
import { PROVENZA, PROVENZA_LIBRO, PROVENZA_SECS } from './bestiarioprovenza.js';
import { CASTAS, CASTAS_CRI_SECS, CASTAS_LIBRO, CASTAS_MAGOS, CASTAS_SECS } from './bestiariocastas.js';
import { TYTALUS, TYTALUS_CRI_SECS } from './bestiariotytalus.js';
import { EXMISC, EXMISC_CRI_SECS } from './bestiarioexmiscellanea.js';
import { HABITAT, HABITATS } from './bestiariohabitat.js';
import { aBorrador } from './plantillas.js';
import { equipoDeLibro } from './equipo.js';
import { vdEntry, vdNormalize } from '../creation/rules.js';
import { elegirPartida, pnjEnPartida } from './partidas.js';
import { TRIBUNALES } from '../tribunales.js';

const nota = t => h('p', { class: 'fh', text: t });
const notas = l => l.map(nota);
/* «Ejemplos de Tamaño» del libro */
const tablaTamano = () => h('div', { class: 'tw' }, h('table', { class: 'mini' }, [h('caption', { text: 'Ejemplos de Tamaño' }),
  h('thead', null, h('tr', null, ['Tamaño', 'Ejemplo'].map(t => h('th', { scope: 'col', text: t })))),
  h('tbody', null, G.EJEMPLOS_TAMANO.map(x => h('tr', null, [h('th', { scope: 'row', text: x[0] }), h('td', { text: x[1] })])))]));
const salida = () => h('p', { class: 'note', 'aria-live': 'polite' });
const ABR = { Inteligencia: 'Ast', Percepción: 'Per', Presencia: 'Pre', Comunicación: 'Com', Fuerza: 'Fue', Vitalidad: 'Vit', Destreza: 'Des', Rapidez: 'Rap' };
const REINO_NOM = { magica: 'Poder Mágico', divina: 'Poder Divino', feerica: 'Poder Feérico', infernal: 'Poder Infernal' };
const num = (label, val, on, attrs) => h('label', { class: 'fh' }, [label + ' ', inp(val == null ? '' : String(val), on, Object.assign({ type: 'number', inputmode: 'numeric', style: 'width:5.5em', 'aria-label': label }, attrs || {}))]);
const dato = v => (v == null || v === 'n/a' ? 'n/a' : /^[-+−]?\d+$/.test(String(v).trim()) ? sgn(numv(v)) : String(v));
const costeTxt = c => { const t = String(c == null ? '' : c).trim(), n = numv(t); return n || !t || t === '0' ? n + (n === 1 ? ' punto' : ' puntos') : /variable/i.test(t) ? 'coste variable' : t + ' puntos'; };
/* «Poder Mágico 22 (Animal)», or none (the animals touched by Warping) */
const POD_NOM = { magica: 'Mágico', feerica: 'Feérico', divina: 'Divino', infernal: 'Infernal' };
const poderTxt = e => (e.c.poder ? 'Poder ' + POD_NOM[e.reino] + ' ' + e.c.poder + (e.c.forma ? ' (' + e.c.forma + ')' : '') : 'Sin Poder ' + POD_NOM[e.reino]);
/* the books of «Reinos de Poder» whose sheets are in the Bestiary */
const LIBRO_DE = e => (e.id.startsWith('rpf-') ? '«Reinos de Poder: Feérico»' : e.id.startsWith('rpd-') ? '«Realms of Power: The Divine»' : e.id.startsWith('rpi-') ? '«Realms of Power: The Infernal»' : e.id.startsWith('hmc-') ? '«Casas de Hermes: Cultos Mistéricos»' : e.id.startsWith('htl-') ? '«Casas de Hermes: Castas»' : e.id.startsWith('tdi-') ? '«El Tribunal de Iberia: Finis Terrae»' : e.id.startsWith('ff-') ? '«Faith & Flame: The Provençal Tribunal»' : '«Reinos de Poder: La Magia»');
const carTxt = (car, animal) => CHARS.map(k => (k === 'Inteligencia' ? (animal ? 'Ast' : 'Int') : ABR[k]) + ' ' + sgn(numv((car || {})[k]))).join(', ');
const ataqueTxt = a => a.n + ': Ini ' + dato(a.ini) + ', Ataq ' + dato(a.ata) + ', Def ' + dato(a.def) + ', Daño ' + dato(a.dan);

/* una entrada (del libro, de la saga o construida) en forma de ficha de criatura: { nombre, concepto, tam, car, c } */
const copia = o => JSON.parse(JSON.stringify(o));
function deSaga(id) {
  const p = S.pj[id];
  return { id: 'saga-' + id, nombre: p.nombre, concepto: p.concepto || '', tam: numv(p.tam), car: copia(p.car || {}), c: copia(p.criatura || {}), saga: true };
}
/* a book's person (no Might, no Form, not an animal, with «Virtudes y Defectos:»): a character like the templates', not a creature,
   so its Virtues and Flaws, Abilities and equipment are the sheet's own and not text */
const esPersona = e => !numv(e.c.poder) && !e.c.forma && !e.c.animal && /^\s*Virtudes y Defectos:/i.test(e.c.cualidades || '');
// the top-level parts of a text (not inside brackets), cut at sep
function partes(t, sep) {
  const out = []; let cur = '', d = 0;
  for (const ch of String(t || '')) { if (ch === '(') d++; if (ch === ')') d = Math.max(0, d - 1); if (sep.includes(ch) && !d) { out.push(cur); cur = ''; } else cur += ch; }
  return out.concat(cur).map(x => x.trim()).filter(Boolean);
}
/* «Virtudes y Defectos: Letrado; Erudito del Dominio; Soberbio, Propósito elevado. Aguante 0…» → the list (the book's groups by «;»: the
   last are Flaws) and the rest of the text (Aguante, Combate…) */
function vdDeCualidades(txt) {
  const s = String(txt || '').replace(/^\s*Virtudes y Defectos:\s*/i, '');
  let d = 0, fin = s.length;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') d++; else if (s[i] === ')') d = Math.max(0, d - 1);
    else if (s[i] === '.' && !d && (i === s.length - 1 || /\s/.test(s[i + 1]))) { fin = i; break; }
  }
  const grupos = /^ningun[oa]s?$/i.test(s.slice(0, fin).trim()) ? [] : partes(s.slice(0, fin), ';');
  const vd = grupos.flatMap((g, gi) => partes(g, ',').map(x => {
    // a footnote («Propenso al Mareo * Virtudes y Defectos ganados…») is not part of the name
    x = x.replace(/\s*\*[\s\S]*$/, '').trim();
    const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(x), o = { n: (m ? m[1] : x).trim() };
    if (m && /^(mayor|menor)$/i.test(m[2].trim())) o.valor = m[2].trim().charAt(0).toUpperCase() + m[2].trim().slice(1).toLowerCase();
    // «Maña con (Ley Islámica)», «Negado con (Habilidades Marciales)»: the choice is part of the name, as the compendium reads it
    else if (m && /\b(con|de|del|en)$/i.test(o.n)) o.n += ' ' + m[2].trim();
    else if (m) o.detalle = m[2].trim();
    o.g = gi;
    return o;
  })).filter(o => o.n);
  // the book puts the Flaws last (social status, Virtues, Flaws): one the compendium does not know is a Flaw if it comes after the last
  // group with a Virtue it knows (the social status, the first group, may be either); with none known, from the first with a known Flaw
  const clase = o => { const x = vdNormalize({ n: o.n }), v = !!vdEntry(x, 'virtud'), f = !!vdEntry(x, 'defecto'); return v && !f ? 'v' : f && !v ? 'f' : ''; };
  const tras = vd.filter(o => o.g >= 1), conVir = tras.filter(o => clase(o) === 'v').map(o => o.g), conDef = tras.filter(o => clase(o) === 'f').map(o => o.g);
  const desde = grupos.length < 2 ? Infinity : Math.min(grupos.length - 1, conVir.length ? Math.max(...conVir) + 1 : conDef.length ? Math.min(...conDef) : grupos.length - 1);
  vd.forEach(o => { if (o.g >= desde) o.tipo = 'defecto'; delete o.g; });
  return { vd: vd, resto: s.slice(fin + 1).trim() };
}
const rasgosDe = t => partes(t, ',;').map(x => /^(.+?)\s*([+\-−–]\s*\d+)$/.exec(x)).filter(Boolean).map(m => ({ n: m[1].trim(), v: numv(m[2].replace(/[−–]/, '-').replace(/\s/g, '')) }));
const repsDe = t => (/^\s*ningun[oa]s?\.?\s*$/i.test(t || '') ? [] : partes(t, ',;').map(x => /^(.+?)\s+(\d+)\s*(?:\((.*)\))?\.?$/.exec(x)).filter(Boolean)
  .map(m => ({ n: m[1].trim(), v: numv(m[2]), tipo: (m[3] || '').trim() })));
async function añadePersona(e, opts) {
  const c = e.c, { vd, resto } = vdDeCualidades(c.cualidades), nombre = opts.nombre || e.nombre;
  const grog = vd.some(x => /habitante de la alianza|^grog/i.test(x.n));
  const d = aBorrador({ n: e.nombre, grupo: grog ? 'grog' : 'companero', nombre: e.concepto || e.nombre, edad: numv((/\d+/.exec(c.edad || '') || [25])[0]) || 25,
    car: Object.assign({}, e.car), tam: numv(e.tam), vd: vd, hab: (c.habilidades || []).map(x => ({ n: x.n, v: numv(x.v), esp: x.esp || '' })),
    rep: repsDe(c.reputaciones), pers: rasgosDe(c.rasgos) });
  // a Flaw by the book's order stays a Flaw, also when the compendium knows it by a name that sounds like a Virtue
  const def = new Set(vd.filter(x => x.tipo === 'defecto').map(x => x.n)), todas = d.virtudes.concat(d.defectos);
  const esDef = o => def.has(o.n) || d.defectos.includes(o);
  d.virtudes = todas.filter(o => !esDef(o));
  d.defectos = todas.filter(esDef);
  const combate = (/Combate:\s*([\s\S]*)$/.exec(resto) || [])[1] || '';
  d.equipo = equipoDeLibro(c.equipo, (c.ataques || []).map(a => a.n).concat(combate.split(/\.\s+/).map(x => x.split(':')[0])));
  d.nombre = nombre;
  d.publicado = opts.pnj ? false : S.owner === true;
  if (opts.pnj) d.pnj = true;
  d.notas = ['Ficha de ' + LIBRO_DE(e) + (e.pag ? ', página ' + e.pag : '') + ' (Bestiario).', resto, c.equipo && !/^\s*ningun/i.test(c.equipo) ? 'Equipo: ' + c.equipo : '',
    c.vis ? 'Vis: ' + c.vis : '', c.apariencia ? 'Apariencia: ' + c.apariencia : '', c.notas ? 'Notas: ' + c.notas : ''].filter(Boolean).join('\n');
  const pid = newId(nombre);
  const ok = await dbWrite(() => S.db.doc('personajes/' + pid).set(stamp(d, true)), opts.pnj ? 'PNJ creado: ' + nombre + ' (solo lo ves tú hasta que lo publiques)' : 'Personaje añadido: ' + nombre);
  if (ok) { localPut('pj', pid, d); return pid; }
  return false;
}
async function añade(e, opts) {
  opts = opts || {};
  if (!canWrite()) { toast('Tu perfil no puede escribir en esta saga.'); return false; }
  if (opts.pnj && S.owner !== true) { toast('Solo el máster de la saga puede crear PNJ.'); return false; }
  if (esPersona(e) && !opts.delta) return añadePersona(e, opts);
  const c = copia(e.c), nombre = opts.nombre || e.nombre, notas = c.notas;
  delete c.notas;
  const base = { nombre: e.nombre, car: e.car, tam: e.tam, ataques: c.ataques };
  const mod = opts.delta ? G.cambiaTamano(base, opts.delta) : { car: copia(e.car), tam: numv(e.tam), ataques: c.ataques };
  c.ataques = mod.ataques;
  c.poder = numv(c.poder);
  const doc = { activo: true, publicado: opts.pnj ? false : S.owner === true, nombre: nombre, tipo: 'Criatura', concepto: e.concepto || '', car: mod.car, tam: mod.tam, criatura: c, poder: c.reino && c.poder > 0 ? { reino: c.reino, puntos: c.poder } : null, penBono: numv(c.penBono) };
  // as a PNJ: on the PNJ page, unpublished (only the master sees it), like «Nuevo PNJ»
  if (opts.pnj) doc.pnj = true;
  if (notas) doc.notas = notas;
  const pid = newId(nombre);
  const ok = await dbWrite(() => S.db.doc('personajes/' + pid).set(stamp(doc, true)), opts.pnj ? 'PNJ creado: ' + nombre + ' (solo lo ves tú hasta que lo publiques)' : 'Criatura añadida: ' + nombre);
  if (ok) { localPut('pj', pid, doc); return pid; }
  return false;
}

/* the Bestiary is a page (#bestiario, #bestiario--<tab>; main.js): a tab per realm with its sheets, from the core book, from «Reinos de
   Poder» and from «Casas de Hermes» (the ones with no Might are in «El reino mundano», with the animals), a tab «Magos» with the books'
   Hermetic magi, and below them the tools of chapter XIII */
const REINOS_PAG = [['magico', 'El reino mágico', 'magica'], ['mundano', 'El reino mundano', null], ['feerico', 'El reino feérico', 'feerica'], ['divino', 'El reino divino', 'divina'], ['infernal', 'El reino infernal', 'infernal']];
const UTILES = [['cua', 'Cualidades', pCualidades], ['arm', 'Armas naturales', pArmas], ['crear', 'Crear bestia', pCrear], ['tam', 'Tamaño', pTamano], ['guia', 'Crear criaturas', pGuia]];
function viewBestiario(k) {
  page.innerHTML = '';
  document.title = 'Bestiario — Europa Mítica';
  const PAN = REINOS_PAG.map(([id, t, reino]) => [id, t, reino ? ctx => pReino(reino, ctx) : pMundano]).concat([['magos', 'Magos', pMagos]], UTILES);
  const area = h('div', { class: 'mg-panel', style: 'margin-top:14px' });
  const grupo = (l, label) => h('div', { class: 'cg-tools', role: 'group', 'aria-label': label }, l.map(p => h('button', { type: 'button', class: 'seg', 'data-k': p[0], onclick: () => show(p[0]) }, p[1])));
  // the realms, the magi and «Creación», which holds the tools to make and change creatures (UTILES), each a tab of its own
  const reinos = grupo(PAN.slice(0, REINOS_PAG.length + 1).concat([['creacion', 'Creación']]), 'Reinos, magos y creación'), utiles = grupo(UTILES, 'Creación de criaturas');
  const creacion = h('div', { class: 'bs-creacion' }, [h('p', { class: 'fh', text: 'Herramientas para crear y cambiar criaturas:' }), utiles]);
  const ctx = { ir: k => show(k), can: canWrite(), master: S.owner === true && canWrite(), cerrar: () => {} };
  const show = (k, inicio) => {
    if (k === 'creacion') k = UTILES[0][0];
    const crea = UTILES.some(u => u[0] === k);
    creacion.hidden = !crea;
    [reinos, utiles].forEach(g => g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k || (crea && b.dataset.k === 'creacion') ? 'true' : 'false')));
    area.replaceChildren((PAN.find(p => p[0] === k) || PAN[0])[2](ctx));
    if (!inicio) history.replaceState(null, '', '#bestiario--' + k);
  };
  page.append(h('h1', { class: 'doc-title', text: 'Bestiario' }),
    h('p', { class: 'doc-blurb', text: 'Las criaturas del libro básico (cap. XIII), de «Reinos de Poder», de «Casas de Hermes: Cultos Mistéricos», de «El Tribunal de Iberia» y de «Faith & Flame» (Provenza), por reinos. Las que no tienen Poder están en «El reino mundano», con los animales; los magi de los libros, en «Magos». Cada ficha se añade a la saga como Criatura o, si eres el máster, como PNJ.' }),
    h('details', { class: 'cr-card' }, [h('summary', null, h('b', { text: 'Introducción del capítulo XIII' })), ...notas(G.LIBRO.intro)]),
    reinos, creacion, area,
    h('p', { class: 'fh', text: 'Texto de «Ars Magica» 5.ª edición, cap. XIII «Bestiario» (Atlas Games; edición española de Holocubierta), de ' + MAGIA_LIBRO + ', de ' + FEERICO_LIBRO + ', de ' + DIVINO_LIBRO + ', de ' + INFERNAL_LIBRO + ', de ' + CULTOS_LIBRO + ', de ' + IBERIA_LIBRO + ', de ' + PROVENZA_LIBRO + ' y de ' + CASTAS_LIBRO + '.' }));
  show(PAN.some(p => p[0] === k) || k === 'creacion' ? k : 'magico', true);
}

/* «Empezar desde una plantilla» of a new creature (criaturas.js): the book's creatures, by realm, and its beasts; the chosen one goes to
   elegido(e). sustituye: something is written in the new creature already */
/* filtro: 'animal' (solo las bestias) o un reino (solo sus criaturas); sin él, todas */
function plantillaCriatura(elegido, sustituye, filtro) {
  const body = [nota((filtro === 'animal' ? 'Bestias' : filtro ? REINOS_LIB.find(r => r[0] === filtro)[1] : 'Criaturas y bestias') + ' del libro básico (cap. XIII)' + (!filtro || filtro === 'magica' ? ', y los habitantes de la alianza con Poder Mágico de «Alianzas» (sección 4)' : '') + '. Elige una y se abre la criatura nueva con todo rellenado: cámbiala a tu gusto antes de crearla.')];
  if (sustituye) body.push(h('p', { class: 'warn', text: 'Lo que ya has escrito en la criatura nueva se sustituye por la plantilla.' }));
  const boton = (e, titulo) => h('button', { type: 'button', class: 'btn ghost', title: titulo, onclick: () => { close(); elegido(e); } }, e.nombre);
  REINOS_LIB.filter(([k]) => !filtro || filtro === k).forEach(([k, titulo]) => {
    const l = CRIATURAS.filter(e => e.reino === k);
    if (l.length) body.push(h('h4', { text: titulo }), h('div', { class: 'actions' }, l.map(e => boton(e, REINO_NOM[k] + ' ' + e.c.poder + (e.c.forma ? ' (' + e.c.forma + ')' : '')))));
  });
  if (!filtro || filtro === 'magica') body.push(h('h4', { text: 'De «Reinos de Poder: La Magia»' }), h('div', { class: 'actions' }, MAGIA.map(e => boton(e, poderTxt(e) + ' · p. ' + e.pag))));
  if (!filtro || filtro === 'feerica') body.push(h('h4', { text: 'De «Reinos de Poder: Feérico»' }), h('div', { class: 'actions' }, FEERICO.map(e => boton(e, poderTxt(e) + ' · p. ' + e.pag))));
  if (!filtro || filtro === 'divina') body.push(h('h4', { text: 'De «Realms of Power: The Divine»' }), h('div', { class: 'actions' }, DIVINO.map(e => boton(e, poderTxt(e) + ' · p. ' + e.pag))));
  if (!filtro || filtro === 'infernal') body.push(h('h4', { text: 'De «Realms of Power: The Infernal»' }), h('div', { class: 'actions' }, INFERNAL.map(e => boton(e, poderTxt(e) + ' · p. ' + e.pag))));
  if (!filtro || filtro === 'animal') body.push(h('h4', { text: 'Bestias' }), h('div', { class: 'actions' }, ANIMALES.map(e => boton(e, e.lat + ' · Tamaño ' + sgn(e.tam)))));
  const close = openModal('Empezar desde una plantilla', body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
}

/* ficha completa de una entrada, plegable */
function detalle(e) {
  const c = e.c, animal = !!c.animal, partes = [];
  partes.push(h('p', null, [h('b', { text: 'Características: ' }), carTxt(e.car, animal) + '. Tamaño ' + sgn(numv(e.tam)) + (c.edad ? '. Edad ' + c.edad : '') + (c.confianza ? '. Confianza ' + c.confianza : '') + '.']));
  if (c.ataques && c.ataques.length) partes.push(h('p', null, [h('b', { text: 'Combate: ' }), c.ataques.map(ataqueTxt).join(' · ') + '. Aguante ' + sgn(numv(c.aguante)) + '.']));
  else partes.push(h('p', null, [h('b', { text: 'Aguante ' + sgn(numv(c.aguante)) }), '.']));
  partes.push(h('p', { class: 'fh', text: 'Fatiga: ' + (c.fatiga || '—') + '. Heridas con Tamaño ' + sgn(numv(e.tam)) + ': ' + heridasTxt(e.tam) + '.' }));
  if (c.habilidades && c.habilidades.length) partes.push(h('p', null, [h('b', { text: 'Habilidades: ' }), c.habilidades.map(x => x.n + ' ' + x.v + (x.esp ? ' (' + x.esp + ')' : '')).join(', ') + '.']));
  (c.poderes || []).forEach(p => partes.push(h('p', null, [h('b', { text: p.n }), ', ' + costeTxt(p.coste) + (p.tipo ? ', ' + p.tipo : '') + ', Ini ' + dato(p.ini) + (p.forma ? ', ' + p.forma : '') +
    (p.alc ? ' (A: ' + p.alc + ', D: ' + p.dur + ', O: ' + p.obj + ')' : '') + (p.desc ? ': ' + p.desc : '') + (p.dis ? (p.desc ? ' ' : '. ') + p.dis + '.' : p.desc ? '' : '.')])));
  [['Cualidades, Virtudes y Defectos', c.cualidades], ['Ferocidad', c.ferocidad || ''], ['Rasgos de personalidad', c.rasgos], ['Reputaciones', c.reputaciones], ['Equipo', c.equipo], ['Vis', c.vis], ['Poderes del Vínculo', c.vinculo], ['Apariencia', c.apariencia], [e.libro ? 'Notas para su Personalización' : 'Notas', c.notas || '']]
    .filter(x => String(x[1] || '').trim()).forEach(x => partes.push(h('p', null, [h('b', { text: x[0] + ': ' }), x[1]])));
  if (e.pag) partes.push(nota(LIBRO_DE(e) + ', página ' + e.pag + ': allí sigue su descripción.'));
  return h('div', { class: 'cr-det' }, partes);
}
/* «Añadir como PNJ»: a copy of the sheet among the saga's PNJ, unpublished (only the master creates them). dameE() gives the entry
   (null: nothing to add yet), extra() more options for añade (the Size change); listo === false: not yet (no name, no change). Once made,
   a link opens it */
function botonPnj(dameE, ctx, extra, listo, crea) {
  const b = h('button', { type: 'button', class: 'btn ghost', disabled: ctx.master && listo !== false ? null : true }, 'Añadir como PNJ');
  b.addEventListener('click', async () => {
    const e = dameE();
    if (!e) return;
    b.disabled = true;
    const r = await (crea || añade)(e, Object.assign({}, extra ? extra() : null, { pnj: true }));
    b.disabled = !ctx.master;
    if (!r) return;
    b.textContent = 'Añadir otra copia como PNJ';
    const prev = b.parentNode && b.parentNode.querySelector('.cr-ver');
    if (prev) prev.remove();
    b.after(h('a', { class: 'btn ghost cr-ver', href: '#pj--' + r, onclick: () => ctx.cerrar() }, 'Abrir el PNJ'));
  });
  return b;
}
/* «Añadir a partida»: the games in preparation in a window; the chosen one gets a PNJ of the sheet (master only) */
function botonPartida(e, ctx, crea) {
  return h('button', { type: 'button', class: 'btn ghost', disabled: ctx.master ? null : true,
    onclick: () => elegirPartida(e.nombre, async pid => {
      const r = await (crea || añade)(e, { pnj: true });
      return !!r && pnjEnPartida(pid, r, S.pj[r]);
    }) }, 'Añadir a partida');
}
/* each sheet is a card (bst-card): its name and, below it, its Form and Might (or what it is, when it has none); then a short summary and,
   at the foot, its book. A click opens the whole sheet in a window, with «Añadir a la saga» and «Añadir como PNJ» */
const BASICO = new Set(CRIATURAS.concat(ANIMALES).map(e => e.id));
const libroDe = e => (e.libro ? '«' + e.libro + '»: habitante de la alianza' : BASICO.has(e.id) ? 'Libro básico, cap. XIII' : LIBRO_DE(e).replace(/[«»]/g, '') + ', p. ' + e.pag);
/* the first sentence of a text (at most ~220 letters) */
function frase(t) {
  const s = String(t || '').replace(/\s+/g, ' ').trim(), m = s.match(/^.{30,}?[.!?»](?=\s+[A-ZÁÉÍÓÚÑ¿«(—]|$)/), f = m ? m[0] : s;
  return f.length > 230 ? f.slice(0, 220).replace(/\s+\S*$/, '') + '…' : f;
}
const resumenDe = e => [e.concepto, frase(e.c.apariencia) || frase(e.c.notas) || ((e.c.poderes || []).length ? 'Poderes: ' + e.c.poderes.map(p => p.n).join(', ') + '.' : frase(e.c.cualidades))]
  .filter(Boolean).join('. ').replace(/\.\. /g, '. ');
/* the mundane realm's classes: the animals (the core book's beasts and the other books' animals with no Might), the humans (the
   character sheets and templates) and the monstrous animals (the magical ones with no Might, of «Reinos de Poder: La Magia») */
const CLASES = [['animales', 'Animales', 'Animal', 'Las bestias del libro básico y los animales sin Poder de los demás libros.'], ['humanos', 'Humanos', 'Humano', 'Personajes y plantillas sin Poder.'],
  ['monstruos', 'Animales monstruosos', 'Animal monstruoso', 'Animales (y un árbol) mágicos sin Poder: los que tocó el Warping.']];
const claseDe = e => (!e.c.animal ? 'humanos' : e.reino === 'magica' ? 'monstruos' : 'animales');
const libroK = e => (e.libro ? e.libro : BASICO.has(e.id) ? 'basico' : LIBRO_DE(e));
/* its Form and its Might, or, with no Might, the animal's Latin name, its class and its Size */
const etiquetas = e => (conPoder(e) ? [e.c.forma || (e.c.animal ? 'Animal' : ''), 'Poder ' + POD_NOM[e.reino] + ' ' + e.c.poder]
  : [e.lat || '', CLASES.find(c => c[0] === claseDe(e))[2], 'Sin Poder', 'Tamaño ' + sgn(numv(e.tam))]).filter(Boolean);
function cartaBase(nombre, etiq, resumen, pie, abre) {
  return h('button', { type: 'button', class: 'bst-card', onclick: abre }, [h('span', { class: 'bst-n', text: nombre }),
    h('span', { class: 'bst-fp' }, etiq.map(t => h('span', { text: t }))), resumen ? h('span', { class: 'bst-res', text: resumen }) : null, h('span', { class: 'bst-lib', text: pie })]);
}
/* the whole sheet in a window: ctx.cerrar closes it (when «Abrir el PNJ» goes to the new one) */
function ventana(titulo, sub, det, botones) {
  let close = () => {};
  close = openModal(titulo, [h('p', { class: 'fh', text: sub }), det], botones(() => close()).concat(h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')));
}
/* where it lives (bestiariohabitat.js; only the sheets with Might have it) */
const habitatDe = e => HABITAT[e.id] || [];
const habitatTxt = e => habitatDe(e).map(k => HABITATS.find(x => x[0] === k)[1].replace(/:.*/, '')).join(', ');
function tarjeta(e, ctx, etqs) {
  const etiq = etqs || etiquetas(e), hab = habitatTxt(e);
  return cartaBase(e.nombre, etiq, resumenDe(e), libroDe(e), () => ventana(e.nombre, etiq.join(' · ') + ' · ' + libroDe(e) + (hab ? ' · Hábitat: ' + hab : ''), detalle(e), cierra => {
    const boton = h('button', { type: 'button', class: 'btn', disabled: !ctx.can ? true : null }, 'Añadir a la saga');
    boton.addEventListener('click', async () => { boton.disabled = true; const r = await añade(e); boton.disabled = !ctx.can; if (r) boton.textContent = 'Añadida otra vez'; });
    return [boton, botonPnj(() => e, Object.assign({}, ctx, { cerrar: cierra })), botonPartida(e, ctx)];
  }));
}
const rejilla = (l, f) => h('div', { class: 'bst-grid' }, l.map(x => f(x)));

/* =================================================================== the realms */
const LIBROS = [['«Reinos de Poder: La Magia»', MAGIA, MAGIA_SECS], ['«Reinos de Poder: Feérico»', FEERICO, FEERICO_SECS], ['«Realms of Power: The Divine»', DIVINO, DIVINO_SECS], ['«Realms of Power: The Infernal»', INFERNAL, INFERNAL_SECS], ['«Casas de Hermes: Cultos Mistéricos»', CULTOS, CULTOS_SECS], ['«El Tribunal de Iberia: Finis Terrae»', IBERIA, IBERIA_SECS], ['«Faith & Flame: The Provençal Tribunal»', PROVENZA, PROVENZA_SECS], ['«Casas de Hermes: Castas»', CASTAS, CASTAS_CRI_SECS], ['«Casas de Hermes: Societates»', TYTALUS.concat(EXMISC), TYTALUS_CRI_SECS.concat(EXMISC_CRI_SECS)]];
const conPoder = e => numv(e.c.poder) > 0;
/* a list with filters: a button for each group (grupos: [{ k, t, sub, txt, l }]; «Todas» shows every group, each under its title) and
   drop-downs (selects: [{ n, opts: [[valor, texto]], f: (e, valor) => bool }]; '' is «all»). carta(e) makes each card. Without
   botones, only the drop-downs (the groups are still the titles) */
function filtrable(grupos, selects, carta, botones) {
  const st = { g: '', v: selects.map(() => '') };
  const lista = h('div'), cuenta = h('p', { class: 'fh', 'aria-live': 'polite' });
  const pasa = e => selects.every((x, i) => !st.v[i] || x.f(e, st.v[i]));
  const pinta = () => {
    let n = 0;
    const out = [];
    grupos.filter(g => !st.g || g.k === st.g).forEach(g => {
      const l = g.l.filter(pasa);
      if (!l.length) return;
      n += l.length;
      out.push(h('h3', { class: 'bst-h', text: g.t }), g.sub || g.txt ? nota([g.sub, g.txt].filter(Boolean).join('. ')) : null, rejilla(l, carta));
    });
    cuenta.textContent = n === 1 ? '1 ficha' : n + ' fichas';
    lista.replaceChildren(...(n ? out : [h('p', { class: 'note', text: 'Ninguna ficha con estos filtros.' })]));
  };
  const bots = botones === false ? null : h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Clasificación' },
    [['', 'Todas']].concat(grupos.map(g => [g.k, g.t])).map(([k, t]) => h('button', { type: 'button', class: 'seg', 'data-k': k, 'aria-pressed': k === '' ? 'true' : 'false', onclick: () => {
      st.g = k;
      bots.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k ? 'true' : 'false'));
      pinta();
    } }, t)));
  const sels = selects.map((x, i) => field(x.n, sel([['', x.todos || 'Todos']].concat(x.opts), '', v => { st.v[i] = v; pinta(); })));
  pinta();
  return h('div', { class: 'bst-lista' }, [bots, sels.length ? h('div', { class: 'bst-filtros' }, sels.concat(cuenta)) : cuenta, lista]);
}
function finPanel(root, ctx) {
  if (!ctx.can) root.append(nota('Para añadir fichas hace falta poder escribir en la saga.'));
  else if (!ctx.master) root.append(nota('Solo el máster de la saga puede añadirlas como PNJ.'));
  return root;
}
/* the groups of a realm, its filter buttons: the core book's creatures, then each book's sections (those of «El Tribunal de Iberia»
   are its kingdoms and those of «Faith & Flame» its regions, so each of the two goes in one group) */
function gruposReino(reino) {
  const G = [], cri = CRIATURAS.filter(e => e.reino === reino && conPoder(e));
  const base = cri.filter(e => !e.libro);
  if (base.length) G.push({ k: 'basico', t: 'Libro básico', sub: 'Ars Magica, cap. XIII', l: base });
  /* the ones of other books in bestiariodatos.js (the covenant's inhabitants of «Alianzas»), each book its group */
  [...new Set(cri.filter(e => e.libro).map(e => e.libro))].forEach(l => G.push({ k: 'lib-' + l, t: '«' + l + '»', sub: 'Habitantes de la alianza', l: cri.filter(e => e.libro === l) }));
  LIBROS.forEach(([titulo, L, SECS], i) => {
    const l = L.filter(e => e.reino === reino && conPoder(e));
    if (L === IBERIA) { if (l.length) G.push({ k: 'iberia', t: 'El Tribunal de Iberia', sub: titulo, l }); return; }
    if (L === PROVENZA) { if (l.length) G.push({ k: 'provenza', t: 'El Tribunal de Provenza', sub: titulo, l }); return; }
    SECS.forEach(([k, t, txt]) => { const s = l.filter(e => e.sec === k); if (s.length) G.push({ k: i + '-' + k, t, sub: titulo, txt, l: s }); });
  });
  return G;
}
/* a realm: its creatures with Might, from the core book and from the other books, with a button for each group and a drop-down with
   the habitats its sheets have */
function pReino(reino, ctx) {
  const root = h('div'), lib = REINOS_LIB.find(r => r[0] === reino);
  if ((REINO_TXT[reino] || []).length) root.append(h('details', { class: 'cr-card' }, [h('summary', null, h('b', { text: (lib ? lib[1] : 'Este reino') + ' en el libro básico' })), ...notas(REINO_TXT[reino])]));
  const grupos = gruposReino(reino), todas = grupos.reduce((a, g) => a.concat(g.l), []);
  const habs = HABITATS.filter(([k]) => todas.some(e => habitatDe(e).includes(k)));
  root.append(filtrable(grupos, [{ n: 'Hábitat', opts: habs, f: (e, v) => habitatDe(e).includes(v) }], e => tarjeta(e, ctx)));
  root.append(nota('Cada ficha se puede añadir a la saga como ficha de Criatura (y editarla después) o como PNJ: sale en la página de PNJ, sin publicar (solo la ve el máster hasta que la publique). La descripción de las de «Reinos de Poder» sigue en la página del libro que se indica.'));
  return finPanel(root, ctx);
}
/* the mundane realm: the core book's beasts and every sheet with no Might */
function pMundano(ctx) {
  const root = h('div'), todas = ANIMALES.concat(CRIATURAS.filter(e => !conPoder(e)), ...LIBROS.map(([, L]) => L.filter(e => !conPoder(e) && !e.mago)));
  root.append(h('details', { class: 'cr-card' }, [h('summary', null, h('b', { text: 'Los animales mundanos en el libro básico' })),
    h('p', { class: 'fl', text: 'Animales Mundanos' }), ...notas(G.LIBRO.animales), h('p', { class: 'fl', text: 'Estadísticas de los Animales' }), ...notas(G.LIBRO.estadisticas)]));
  // a button for each class and a drop-down with the books that have some
  const libros = [['basico', 'Libro básico']].concat(LIBROS.map(([t]) => [t, t.replace(/[«»]/g, '')])).filter(([k]) => todas.some(e => libroK(e) === k));
  root.append(filtrable(CLASES.map(([k, t, , txt]) => ({ k, t, txt, l: todas.filter(e => claseDe(e) === k) })).filter(g => g.l.length),
    [{ n: 'Libro', todos: 'Todos los libros', opts: libros, f: (e, v) => libroK(e) === v }], e => tarjeta(e, ctx)));
  return finPanel(root, ctx);
}

/* =================================================================== the magi */
/* «Añadir como PNJ» of a magus: a Magus PNJ, unpublished (only the master sees it), made as a template of the core book is (plantillas.js),
   with all the book gives: Arts, Abilities, Virtues and Flaws, spells, and in the notes what the sheet has no place for */
async function añadeMago(m) {
  if (!canWrite()) { toast('Tu perfil no puede escribir en esta saga.'); return false; }
  if (S.owner !== true) { toast('Solo el máster de la saga puede crear PNJ.'); return false; }
  const d = aBorrador(Object.assign({}, m, { n: m.nombre, nombre: m.concepto }));
  // each goes where the book has it (the last groups of «Virtudes y Defectos» are the Flaws), also the ones the compendium does not know
  // or knows as the other kind (the book's new Flaw Eunuco); one the compendium renamed (Maña con Terram) stays where it was put
  const def = new Set(m.vd.filter(x => x.def).map(x => x.n)), vir = new Set(m.vd.filter(x => !x.def).map(x => x.n)), todas = d.virtudes.concat(d.defectos);
  const esDef = o => def.has(o.n) || (!vir.has(o.n) && d.defectos.includes(o));
  d.virtudes = todas.filter(o => !esDef(o));
  d.defectos = todas.filter(esDef);
  d.virtudes.forEach(o => { if (!o.valor && /^el don$/i.test(o.n)) o.valor = 'Gratuita'; });
  // the new spells keep their parameters and their text; the others, their notes (Mastery, a variant…)
  d.hechizos.forEach((s, i) => {
    const x = m.hechizos[i] || {};
    if (x.alc) Object.assign(s, { alc: x.alc, dur: x.dur, obj: x.obj });
    if (x.desc) s.desc = x.desc;
    if (x.nota) s.nota = x.nota;
  });
  if (m.grupo === 'aprendiz') d.tipo = 'Aprendiz';
  d.nombre = m.nombre;
  d.pnj = true;
  d.publicado = false;
  d.notas = ['Ficha de ' + LIBRO_DE(m) + ', página ' + m.pag + ' (Bestiario, «Magos»).',
    m.bestia ? 'Bestia interior: ' + m.bestia + (m.tamBestia ? ', Tamaño ' + m.tamBestia : '') + '.' : '', m.impronta ? 'Impronta: ' + m.impronta : '',
    m.combate ? 'Combate: ' + m.combate : '', 'Aguante ' + m.aguante + '. Niveles de fatiga: ' + m.fatiga + '.', m.equipo ? 'Equipo: ' + m.equipo : '',
    m.objetos ? 'Objetos mágicos: ' + m.objetos : '', m.apariencia ? 'Apariencia: ' + m.apariencia : '', m.notas ? 'Notas: ' + m.notas : ''].filter(Boolean).join('\n');
  const pid = newId(m.nombre);
  const ok = await dbWrite(() => S.db.doc('personajes/' + pid).set(stamp(d, true)), 'PNJ creado: ' + m.nombre + ' (solo lo ves tú hasta que lo publiques)');
  if (ok) { localPut('pj', pid, d); return pid; }
  return false;
}
const ARTES_ORD = ['Creo', 'Intellego', 'Muto', 'Perdo', 'Rego', 'Animal', 'Aquam', 'Auram', 'Corpus', 'Herbam', 'Ignem', 'Imaginem', 'Mentem', 'Terram', 'Vim'];
const hzTxt = s => s.n + ' (' + s.sec + ' ' + s.nivel + '/' + sgn(numv(s.total)) + ')' + (s.nota ? ', ' + s.nota : '');
/* a magus's whole sheet, folded */
function detalleMago(m) {
  const P = (t, v) => h('p', null, [h('b', { text: t + ': ' }), v]), partes = [];
  partes.push(P('Características', CHARS.map(k => (k === 'Inteligencia' ? 'Int' : ABR[k]) + ' ' + sgn(numv(m.car[k]))).join(', ') + '.' + (m.bestia ? ' En su bestia interior: ' + m.bestia + '.' : '')));
  if (m.carNota) partes.push(nota(m.carNota));
  partes.push(P('Tamaño', sgn(numv(m.tam)) + (m.tamBestia ? ' (' + m.tamBestia + ' en su bestia interior)' : '') + '. Edad: ' + m.edadTxt + (m.decrepitud ? ' Decrepitud: ' + m.decrepitud + '.' : '') + ' Informidad: ' + m.informidadTxt + '. Confianza: ' + m.confianzaTxt + '.'));
  const hab = m.hab.map(x => x.n + ' ' + x.v + (x.bono ? '+' + x.bono : '') + (x.esp ? ' (' + x.esp + ')' : '')).join(', ') + '.';
  const artes = ARTES_ORD.filter(a => m.artes[a]).map(a => a + ' ' + m.artes[a].v + (m.artes[a].bono ? '+' + m.artes[a].bono : '')).join(', ') + '.';
  [['Impronta', m.impronta], ['Virtudes y Defectos', m.vdTxt], ['', m.vdNotas], ['Rasgos de personalidad', m.pers.map(x => x.n + ' ' + sgn(x.v)).join(', ')], ['Reputaciones', m.repTxt],
    ['Combate', m.combate], ['Aguante', (m.aguante || '') + '. Niveles de fatiga: ' + (m.fatiga || '—') + '. Penalizaciones por heridas: ' + (m.heridas || '—')], ['Habilidades', hab], ['', m.habNotas],
    ['Artes', artes], ['Cicatrices del Crepúsculo', m.cicatrices], ['Equipo', m.equipo], ['Carga', m.carga],
    ['Hechizos conocidos', (m.hzNota ? '(' + m.hzNota + ') ' : '') + m.hechizos.map(hzTxt).join(' · ') + '.']]
    .filter(x => String(x[1] || '').trim()).forEach(x => partes.push(x[0] ? P(x[0], x[1]) : nota(x[1])));
  m.hechizos.filter(s => s.desc).forEach(s => partes.push(P('Nuevo hechizo, ' + s.n, s.sec + ' ' + s.nivel + '; A: ' + s.alc + ', D: ' + s.dur + ', O: ' + s.obj + '; ' + s.desc)));
  [['Objetos mágicos', m.objetos], ['Apariencia', m.apariencia], ['Notas', m.notas], ['Idea para relato', m.idea]].filter(x => x[1]).forEach(x => partes.push(P(x[0], x[1])));
  partes.push(nota(LIBRO_DE(m) + ', página ' + m.pag + '.'));
  return h('div', { class: 'cr-det' }, partes);
}
/* a magus's card: name, House (and «Aprendiz»), its concept and its looks, and the book */
/* the Tribunal of each magus: those of «El Tribunal de Iberia», Iberia; those of «Cultos Mistéricos», where their text puts them (Caronglo
   in Salama, in León; Ḏū al-ʿAynayn in Barzaj; Urgen in Crintera and Handri, in the Rhine; Muscaria, in the Great Alps; Conundrum, in
   Hibernia, where he was born and trained; Lana and Stouritus, in Thebes) */
const TRIB_MAGO = { 'hmc-caronglo': 'iberia', 'hmc-urgen': 'rin', 'hmc-wallada': 'iberia', 'hmc-muscaria': 'alpes', 'hmc-conundrum': 'hibernia', 'hmc-handri': 'rin', 'hmc-lana': 'tebas', 'hmc-stouritus': 'tebas', 'htl-glaucon': 'alpes' };
const tribMago = m => (m.id.startsWith('tdi-') ? 'iberia' : m.id.startsWith('ff-') ? 'provenza' : TRIB_MAGO[m.id] || '');
const tribNom = k => { const t = TRIBUNALES.find(x => x[0] === k); return t ? t[1].charAt(0).toUpperCase() + t[1].slice(1) : ''; };
const etiquetasMago = m => ['Casa ' + m.casa, tribMago(m) ? 'Tribunal: ' + tribNom(tribMago(m)) : '', m.grupo === 'aprendiz' ? 'Aprendiz' : ''].filter(Boolean);
function tarjetaMago(m, ctx) {
  // the ones with no Arts (mago: true) keep their character sheet, with its buttons
  if (m.mago) return tarjeta(m, ctx, etiquetasMago(m));
  const etiq = etiquetasMago(m), pie = LIBRO_DE(m).replace(/[«»]/g, '') + ', p. ' + m.pag;
  return cartaBase(m.nombre, etiq, [m.concepto, frase(m.apariencia)].filter(Boolean).join('. '), pie,
    () => ventana(m.nombre, etiq.join(' · ') + ' · ' + pie, detalleMago(m), cierra => [botonPnj(() => m, Object.assign({}, ctx, { cerrar: cierra }), null, undefined, añadeMago), botonPartida(m, ctx, añadeMago)]));
}
/* the magi of the books, by their sections (the Houses in «Cultos Mistéricos», the kingdoms in «El Tribunal de Iberia») */
const LIBROS_MAGOS = [['«Casas de Hermes: Cultos Mistéricos»', MAGOS, MAGOS_SECS], ['«El Tribunal de Iberia: Finis Terrae»', IBERIA_MAGOS.concat(IBERIA.filter(e => e.mago)), IBERIA_SECS], ['«Faith & Flame: The Provençal Tribunal»', PROVENZA.filter(e => e.mago), PROVENZA_SECS], ['«Casas de Hermes: Castas»', CASTAS_MAGOS, CASTAS_SECS]];
function pMagos(ctx) {
  const todos = LIBROS_MAGOS.reduce((a, [, L]) => a.concat(L), []);
  const root = h('div');
  root.append(nota('Magi Herméticos ya hechos, con sus Artes, Habilidades, Virtudes y Defectos y hechizos. «Añadir como PNJ» (solo el máster) crea un PNJ de tipo Magus (o Aprendiz) con todo eso rellenado: sale en la página de PNJ, sin publicar (solo lo ve el máster hasta que lo publique), y luego se edita como cualquier ficha. Yubal (Boina Roja) y Rebecca (sorgina) no tienen Artes: su ficha es la de personaje, sin ellas.'));
  // their sections are the titles (no buttons); two drop-downs, the Tribunal and the House
  const grupos = [];
  LIBROS_MAGOS.forEach(([titulo, L, SECS]) => SECS.forEach(([k, t, txt]) => { const l = L.filter(m => m.sec === k); if (l.length) grupos.push({ k: titulo + k, t, sub: titulo, txt, l }); }));
  const tribs = TRIBUNALES.filter(([k]) => todos.some(m => tribMago(m) === k)).map(([k]) => [k, tribNom(k)]);
  const casas = [...new Set(todos.map(m => m.casa))].sort((a, b) => a.localeCompare(b, 'es')).map(c => [c, c]);
  root.append(filtrable(grupos, [{ n: 'Tribunal', opts: tribs, f: (m, v) => tribMago(m) === v }, { n: 'Casa', todos: 'Todas', opts: casas, f: (m, v) => m.casa === v }], m => tarjetaMago(m, ctx), false));
  return finPanel(root, ctx);
}

/* =================================================================== Cualidades */
function pCualidades() {
  const root = h('div'), lista = h('ul', { class: 'ef-list' });
  const filtro = inp('', v => dibuja(v), { placeholder: 'Buscar una Cualidad…', 'aria-label': 'Buscar una Cualidad' });
  const dibuja = f => {
    const t = String(f || '').toLowerCase();
    lista.replaceChildren(...G.CUALIDADES.filter(q => !t || (q.n + ' ' + q.t).toLowerCase().includes(t)).map(q => h('li', null, [h('b', { text: q.n + (q.rep ? ' (repetible)' : '') + ': ' }), q.t])));
  };
  dibuja('');
  root.append(h('p', { class: 'fl', text: 'Virtudes, Defectos y Cualidades de los Animales' }), ...notas(G.LIBRO.virtudesAnimales), h('p', { class: 'fl', text: 'Cualidades' }), ...notas(G.LIBRO.cualidades), nota('Para aplicar las Cualidades a una bestia, usa «Crear bestia».'), h('div', { class: 'fld' }, [filtro]), lista);
  return root;
}

/* =================================================================== Armas naturales */
function pArmas() {
  const root = h('div');
  const fila = (n, a) => h('tr', null, [h('th', { scope: 'row', text: n })].concat(a.map(v => h('td', { class: 'num', text: v == null ? 'n/a' : sgn(v) }))));
  root.append(h('p', { class: 'fl', text: 'Las Bestias en el Combate' }), ...notas(G.LIBRO.combate),
    h('div', { class: 'tw' }, h('table', { class: 'mini' }, [h('caption', { text: 'Tabla de Armas Naturales' }), h('thead', null, h('tr', null, ['Armas Naturales', 'Ini', 'Ataq', 'Def', 'Daño'].map(t => h('th', { scope: 'col', text: t })))),
      h('tbody', null, G.ARMAS_NOMBRES.map(n => fila(n, G.ARMAS[n])))])),
    ...notas(G.LIBRO.armas),
    nota('En «Crear bestia», los valores del arma se suman a la Rapidez (Iniciativa y Defensa), a la Destreza + Pelea (Ataque) y a la Fuerza (Daño).'));
  return root;
}

/* =================================================================== Crear bestia */
function pCrear(ctx) {
  const root = h('div'), out = h('div', { 'aria-live': 'polite' });
  const st = { nombre: '', tam: 0, car: {}, pelea: 0, duro: 0, fatiga: 0, cual: {}, armas: [], alt: false };
  CHARS.forEach(k => { st.car[k] = 0; });
  const crear = () => {
    const b = G.construyeBestia({ car: st.car, cualidades: st.cual, armas: st.armas, pelea: st.pelea, duro: st.duro, fatiga: st.fatiga });
    return b;
  };
  function dibuja() {
    const b = crear(), tam = numv(st.tam);
    const c = [];
    c.push(h('p', null, [h('b', { text: 'Características: ' }), carTxt(b.car, true) + '. Tamaño ' + sgn(tam) + '.']));
    c.push(h('p', null, [h('b', { text: 'Aguante ' + sgn(b.aguante) }), ' (Vitalidad ' + sgn(numv(b.car.Vitalidad)) + (b.pro ? ' + Protección ' + b.pro : '') + (numv(st.duro) ? ' + Duro ' + numv(st.duro) : '') + '). Fatiga: ' + b.fatiga + '.']));
    c.push(h('p', { class: 'fh', text: 'Heridas: ' + heridasTxt(tam) + '.' }));
    if (b.ataques.length) c.push(h('div', { class: 'tw' }, h('table', { class: 'mini' }, [h('thead', null, h('tr', null, ['Ataque', 'Ini', 'Atq', 'Def', 'Daño'].map(t => h('th', { scope: 'col', text: t })))),
      h('tbody', null, b.ataques.map(a => h('tr', null, [h('td', { text: a.n }), h('td', { class: 'num', text: dato(a.ini) }), h('td', { class: 'num', text: dato(a.ata) }), h('td', { class: 'num', text: dato(a.def) }), h('td', { class: 'num', text: dato(a.dan) })])))])));
    else c.push(nota('Sin armas naturales: elige alguna o una Cualidad que la dé.'));
    if (b.habilidades.length) c.push(h('p', null, [h('b', { text: 'Habilidades: ' }), b.habilidades.map(x => x.n + ' ' + x.v + (x.esp ? ' (' + x.esp + ')' : '')).join(', ') + '.']));
    if (b.notas.length) c.push(h('ul', { class: 'ef-list' }, b.notas.map(t => h('li', { text: t }))));
    const nombre = String(st.nombre || '').trim();
    const add = h('button', { type: 'button', class: 'btn', disabled: !ctx.can || !nombre ? true : null }, 'Añadir a la saga');
    const laBestia = () => {
      const cual = Object.keys(st.cual).filter(k => st.cual[k] > 0).map(k => k + (st.cual[k] > 1 ? ' ×' + st.cual[k] : ''));
      return { nombre: nombre, concepto: '', tam: tam, car: b.car, c: { reino: '', poder: 0, animal: true, edad: '', confianza: '', aguante: b.aguante, fatiga: b.fatiga, carga: '', ataques: b.ataques, habilidades: b.habilidades, poderes: [], cualidades: cual.join(', '), rasgos: '', reputaciones: '', equipo: '', vis: '', apariencia: '', ferocidad: '', penBono: 0 } };
    };
    add.addEventListener('click', async () => {
      add.disabled = true;
      const r = await añade(laBestia());
      if (!r) add.disabled = false;
    });
    c.push(h('div', { class: 'actions' }, [add, botonPnj(() => nombre ? laBestia() : null, ctx, null, !!nombre)]));
    if (!nombre) c.push(nota('Ponle un nombre para poder añadirla.'));
    out.replaceChildren(...c);
  }
  const cualBox = h('div', { class: 'fld-row', style: 'flex-wrap:wrap' });
  G.CUALIDADES.forEach(q => {
    if (q.arma) { return; }
    if (q.rep) cualBox.append(h('label', { class: 'fh', title: q.t }, [q.n + ' ', inp('0', v => { st.cual[q.n] = Math.max(0, Math.min(5, Math.floor(numv(v)))); dibuja(); }, { type: 'number', min: '0', max: '5', style: 'width:3.5em', 'aria-label': q.n })]));
    else cualBox.append(h('label', { class: 'fh', title: q.t }, [h('input', { type: 'checkbox', 'aria-label': q.n, onchange: ev => { st.cual[q.n] = ev.target.checked ? 1 : 0; dibuja(); } }), ' ' + q.n]));
  });
  const armaBox = h('div', { class: 'fld-row', style: 'flex-wrap:wrap' });
  G.ARMAS_NOMBRES.forEach(n => armaBox.append(h('label', { class: 'fh' }, [h('input', { type: 'checkbox', 'aria-label': n, onchange: ev => { st.armas = st.armas.filter(x => x !== n); if (ev.target.checked) st.armas.push(n); dibuja(); } }), ' ' + n])));
  root.append(nota('Monta una bestia a partir de sus Características base y sus Cualidades: se aplican los efectos (Características, Protección, Habilidades, Fatiga) y salen los ataques con las armas naturales. Con Depredador Acechante o Persecutor, la especialidad de Pelea pasa al primer arma. Las Cualidades que dan un arma (Garras Grandes, Mordisco Potente, Astas Grandes, Presa) la añaden y sustituyen a la normal.'),
    h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Nombre' }), inp('', v => { st.nombre = v; dibuja(); }, { placeholder: 'Lobo, oso, gato…', 'aria-label': 'Nombre de la bestia' })]),
    h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Características base (la Astucia va en lugar de la Inteligencia)' }),
      h('div', { class: 'fld-row' }, CHARS.map(k => num(ABR[k], 0, v => { st.car[k] = v === '' ? 0 : Number(v); dibuja(); }, { style: 'width:4.5em' })))]),
    h('div', { class: 'fld-row' }, [num('Tamaño', 0, v => { st.tam = v === '' ? 0 : Number(v); dibuja(); }), num('Pelea', 0, v => { st.pelea = v === '' ? 0 : Number(v); dibuja(); }), num('Duro (Aguante +3)', 0, v => { st.duro = v === '' ? 0 : Number(v); dibuja(); }, { style: 'width:4.5em' }), num('Fatiga extra', 0, v => { st.fatiga = v === '' ? 0 : Number(v); dibuja(); }, { style: 'width:4.5em' })]),
    h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Armas naturales' }), armaBox]),
    h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Cualidades' }), cualBox]), out, ...notas(G.LIBRO.tamano), tablaTamano());
  dibuja();
  return root;
}

/* =================================================================== Tamaño */
function pTamano(ctx) {
  const root = h('div'), out = h('div', { 'aria-live': 'polite' });
  const entradas = () => {
    const l = ANIMALES.concat(CRIATURAS).map(e => [e.id, e.nombre + (e.lat ? ' (' + e.lat + ')' : ' · libro')]).concat(MAGIA.map(e => [e.id, e.nombre + ' · La Magia']), FEERICO.map(e => [e.id, e.nombre + ' · Feérico']), DIVINO.map(e => [e.id, e.nombre + ' · Divino']), INFERNAL.map(e => [e.id, e.nombre + ' · Infernal']), CULTOS.map(e => [e.id, e.nombre + ' · Cultos Mistéricos']), IBERIA.map(e => [e.id, e.nombre + ' · Iberia']), PROVENZA.map(e => [e.id, e.nombre + ' · Provenza']), CASTAS.map(e => [e.id, e.nombre + ' · Castas']), TYTALUS.concat(EXMISC).map(e => [e.id, e.nombre + ' · Societates']));
    Object.keys(S.pj).filter(id => S.pj[id].tipo === 'Criatura').forEach(id => l.push(['saga-' + id, S.pj[id].nombre + ' · en la saga']));
    return l;
  };
  const busca = id => (id.startsWith('saga-') ? (S.pj[id.slice(5)] ? deSaga(id.slice(5)) : null) : ANIMALES.concat(CRIATURAS, MAGIA, FEERICO, DIVINO, INFERNAL, CULTOS, IBERIA, PROVENZA, CASTAS, TYTALUS, EXMISC).find(e => e.id === id));
  const st = { id: ANIMALES[0].id, delta: 0 };
  function dibuja() {
    const e = busca(st.id);
    if (!e) { out.textContent = ''; return; }
    const m = G.cambiaTamano({ car: e.car, tam: e.tam, ataques: e.c.ataques }, st.delta);
    const c = [];
    c.push(h('p', null, [h('b', { text: e.nombre + ': Tamaño ' + sgn(numv(e.tam)) + ' → ' + sgn(m.tam) }), ' (' + (st.delta >= 0 ? '+' : '') + st.delta + ' al Tamaño: Fuerza ' + sgn(2 * st.delta) + ', Rapidez ' + sgn(-st.delta) + ').']));
    c.push(h('p', null, [h('b', { text: 'Características: ' }), carTxt(m.car, e.c.animal)]));
    if (m.ataques.length) c.push(h('p', null, [h('b', { text: 'Combate: ' }), m.ataques.map(ataqueTxt).join(' · ')]));
    c.push(h('p', { class: 'fh', text: 'Heridas: ' + heridasTxt(m.tam) + '. El Aguante no cambia (Vitalidad y Protección).' }));
    const add = h('button', { type: 'button', class: 'btn', disabled: !ctx.can || !st.delta ? true : null }, 'Añadir una copia con este Tamaño');
    const conTam = () => ({ delta: st.delta, nombre: e.nombre + ' (Tamaño ' + sgn(m.tam) + ')' });
    add.addEventListener('click', async () => { add.disabled = true; const r = await añade(e, conTam()); add.disabled = !ctx.can; if (!r) toast('No se pudo añadir.'); });
    c.push(h('div', { class: 'actions' }, [add, botonPnj(() => st.delta ? e : null, ctx, conTam, !!st.delta)]));
    out.replaceChildren(...c);
  }
  root.append(h('p', { class: 'fl', text: 'Modificar el Tamaño de los Animales' }), ...notas(G.LIBRO.modificarTamano),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Criatura ', sel(entradas(), st.id, v => { st.id = v; dibuja(); }, { 'aria-label': 'Criatura' })]), num('Cambio de Tamaño', 0, v => { st.delta = v === '' ? 0 : Math.round(Number(v)); dibuja(); }, { style: 'width:4.5em' })]),
    out, nota('La copia no toca la ficha original.'), ...notas(G.LIBRO.tamano), tablaTamano());
  dibuja();
  return root;
}

/* =================================================================== Crear criaturas (guía) */
function pGuia() {
  const root = h('div'), r1 = salida(), r2 = salida();
  const st = { poder: 40, coste: 1, pen: 25 };
  const dib = () => {
    r1.textContent = G.poderGuia(st.poder) + ' Un poder de coste ' + st.coste + ' tiene Penetración ' + G.penetracion(st.poder, st.coste) + ' (Poder − 5 × coste) y puede usarse ' + (G.usosPorDia(st.poder, st.coste) === Infinity ? 'tantas veces como quiera' : G.usosPorDia(st.poder, st.coste) + (G.usosPorDia(st.poder, st.coste) === 1 ? ' vez' : ' veces') + ' al día con la Reserva llena') + '.';
    const cc = G.costeParaPenetracion(st.poder, st.pen);
    r2.textContent = 'Para una Penetración de ' + st.pen + ' con Poder ' + st.poder + ': coste ' + cc + ' (Penetración ' + G.penetracion(st.poder, cc) + ').';
  };
  root.append(h('p', { class: 'fl', text: 'Crear Criaturas' }), ...notas(G.CONSEJOS.slice(0, 4)),
    h('p', { class: 'fl', text: 'Poder' }), ...notas(G.PODER_GUIA),
    ...notas(G.CONSEJOS.slice(4)),
    h('p', { class: 'fl', text: 'Calculadora de poderes' }),
    nota('Penetración del Poder de la Criatura: Puntuación de Poder – (5 x coste de Puntos de Poder del poder) + Bono de Penetración'),
    h('div', { class: 'fld-row' }, [num('Poder', st.poder, v => { st.poder = v === '' ? 0 : Number(v); dib(); }), num('Coste del poder', st.coste, v => { st.coste = v === '' ? 0 : Number(v); dib(); }), num('Penetración que busco', st.pen, v => { st.pen = v === '' ? 0 : Number(v); dib(); })]),
    r1, r2,
    h('p', { class: 'fl', text: 'Nueva Virtud para los Animales' }), nota(G.FEROCIDAD));
  dib();
  return root;
}

export { plantillaCriatura, viewBestiario };
