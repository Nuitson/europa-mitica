/* La pestaña «Personajes» de una partida (saga/partidas.js): quienes la juegan, cada uno con su Confianza, Fe, Resistencia Mágica, heridas, fatiga,
   rasgos de personalidad y Defectos, solo para leer. Salen los marcados en «Jugadores de la partida» (en «Pantalla», arriba de la partida;
   galeria.pres) y los que los jugadores han elegido para esta partida (mesa/j-{cuenta}, saga/mesaquien.js); sin unos
   ni otros, los que tienen jugador en su ficha. */
import { h } from '../base.js';
import { vdInfo } from '../info.js';
import { imgVd } from '../imagenvd.js';
import { vdLabel, vdNest } from '../creation/rules.js';
import { pjsSorted, portraitSrc, retratoPos } from './core.js';
import { conConfianza, puntosDe, puntuacion } from './confianza.js';
import { galeria, jugadoresPres } from './galeria.js';
import { defecto, tipoPj } from './imagenes.js';
import { comulga, comunionDe, feDe, fePuntos } from './fe.js';
import { resistencias } from './resistencia.js';
import { calc, entriesOf, estadoFisico, HER, sgn } from './rules.js';
import { S } from './state.js';
import { icoFatiga, icono } from './saludicono.js';
import { rasgosEf } from './virtudesjuego.js';

// the portrait with its framing; without one (or if it does not load), the figure of its kind
function retrato(pj) {
  const def = defecto(tipoPj(pj)), src = portraitSrc(pj);
  const img = h('img', { class: 'ppj-ret', src: src || def, alt: '', loading: 'lazy' });
  if (src) img.style.objectPosition = retratoPos(pj);
  img.addEventListener('error', () => { if (!img.src.endsWith(def)) { img.src = def; img.style.objectPosition = ''; } });
  return img;
}
// «Confianza 1» and its Points as dots (more than 10, the figure)
function confianza(pj) {
  if (!conConfianza(pj)) return null;
  const v = puntuacion(pj).v, n = puntosDe(pj), txt = 'Confianza: puntuación ' + v + ', ' + n + (n === 1 ? ' punto' : ' puntos');
  return h('div', { class: 'ppj-conf', role: 'img', 'aria-label': txt, title: txt }, [h('span', { class: 'ppj-conf-v', text: 'Confianza ' + v }),
    n > 10 || !n ? h('span', { class: 'ppj-conf-n', text: n + ' puntos' }) : h('span', { class: 'ppj-pts' }, Array.from({ length: n }, () => h('i')))]);
}
// the same figures as under Confianza in the sheet: Faith, Magic Resistance (the Hermetic one, before the Form)
function fuerzas(pj) {
  if (pj.tipo === 'Criatura') return null;
  const c = calc(pj, entriesOf(pj._id)), fe = feDe(pj).v, n = fePuntos(pj);
  const chip = (txt, mas, tit) => h('li', { class: 'ppj-rasgo', title: tit || null }, [h('span', { text: txt }), mas ? h('small', { text: ' ' + mas }) : null]);
  const L = fe ? [chip('Fe ' + fe, 'quedan ' + n + (comulga(pj) ? ' · comunión ' + comunionDe(pj) : ''))] : [];
  resistencias(pj, c).filter(r => r.k !== 'hermetica2').forEach(r => L.push(chip('Resistencia Mágica ' + r.total, r.k === 'hermetica' ? '+ Forma' : '', r.n)));
  return L.length ? h('ul', { class: 'ppj-chips', 'aria-label': 'Fe y Resistencia Mágica' }, L) : null;
}
function salud(pj) {
  const e = estadoFisico(pj);
  const heridas = h('ul', { class: 'ppj-her', 'aria-label': 'Heridas' }, HER.map(([k, t]) => {
    const n = e.n(k);
    return h('li', { class: n ? 'on' : null, title: t + ': ' + n, 'aria-label': t + ': ' + n }, [icono(k), h('b', { 'aria-hidden': 'true', text: String(n) })]);
  }));
  const fatiga = h('div', { class: 'ppj-fat' }, [h('ul', { 'aria-hidden': 'true' }, e.tr.map((x, i) => h('li', { class: i === e.fl ? 'on ahora' : i && i < e.fl ? 'on' : null, title: x.n }, icono(icoFatiga(e.tr, i))))),
    h('span', { text: e.tr[e.fl].n })]);
  const malus = e.fuera === e.tr[e.fl].n ? '' : e.fuera || (e.total ? 'Malus ' + sgn(e.total) : '');
  return h('div', { class: 'ppj-salud' }, [heridas, fatiga,
    e.contusiones ? h('p', { class: 'ppj-con' }, [icono('contusion'), 'Contusiones: ' + e.contusiones]) : null,
    malus ? h('p', { class: 'ppj-malus', text: malus }) : null]);
}
const seccion = (titulo, hijo) => h('section', { class: 'ppj-sec' }, [h('h4', { text: titulo }), hijo]);
function personalidad(pj) {
  const L = rasgosEf(pj);
  return L.length ? seccion('Personalidad', h('ul', { class: 'ppj-chips' }, L.map(t => h('li', { class: 'ppj-rasgo' + (t.v < 0 ? ' neg' : ''), text: t.n + ' ' + (sgn(t.v) || '0') })))) : null;
}
// every Flaw of the sheet, also those a Virtue grants (not the Virtues a Flaw grants); pressing one opens its text
function defectos(pj) {
  const N = vdNest(pj), vistos = new Set();
  const L = N.defecto.concat(N.virtud).filter(({ x, clase }) => clase === 'defecto' && !vistos.has(x) && vistos.add(x));
  return L.length ? seccion('Defectos', h('ul', { class: 'ppj-chips' }, L.map(({ x, clase }) => h('li', null,
    h('button', { type: 'button', class: 'ppj-def', onclick: () => vdInfo(x, clase, pj.genero) }, [imgVd(x, clase), h('span', { text: vdLabel(x, pj.genero) }), x.valor ? h('small', { text: x.valor }) : null]))))) : null;
}
// quien: the names of those who run it in this game; without any, the player of the sheet
function tarjeta(pj, quien) {
  const jugador = quien.join(', ') || pj.jugador;
  return h('article', { class: 'ppj' }, [
    h('header', { class: 'ppj-cab' }, [retrato(pj),
      h('div', { class: 'ppj-nom' }, [h('h3', null, h('a', { href: '#pj--' + pj._id, text: pj.nombre || 'Sin nombre' })), jugador ? h('small', { text: jugador }) : null]),
      confianza(pj)]),
    fuerzas(pj), salud(pj), personalidad(pj), defectos(pj)]);
}
// the last mesa documents received, and the one listener on them
let DOCS = [], SUELTA = null;
const suelta = () => { if (SUELTA) SUELTA(); SUELTA = null; };
// who has chosen whom for this game, in the order they did
const elegidosDe = (id, docs = DOCS) => docs.filter(d => d.par === id && S.pj[d.pj]).sort((a, b) => (a.t || 0) - (b.t || 0));
const firmaDe = id => JSON.stringify(elegidosDe(id).map(d => [d.pj, d.quien]));
/* who plays a game (docs: the mesa/j-* documents): those ticked first, then those chosen; with nothing ticked (null), only those chosen,
   and without them those of the sheets. Also the menu of an object, to hand it to another (equipo.js); the server has the same rule (lib.php, miembrosEnCurso) */
function miembrosPartida(id, docs) {
  const pres = galeria().pres, E = elegidosDe(id, docs), todos = pjsSorted(true);
  const marcados = pres.pjs || !E.length ? jugadoresPres(pres) : [];
  return [...new Set(marcados.map(p => p._id).concat(E.map(d => d.pj)))].map(x => todos.find(p => p._id === x)).filter(Boolean);
}
function lista(id) {
  const E = elegidosDe(id), L = miembrosPartida(id, DOCS);
  return L.length ? h('div', { class: 'ppj-lista' }, L.map(p => tarjeta(p, E.filter(d => d.pj === p._id).map(d => String(d.quien || '')).filter(Boolean))))
    : h('p', { class: 'note', text: 'Marca quién juega en «Jugadores de la partida», con el botón «Pantalla».' });
}
function viewPjsPartida(content, id) {
  suelta();
  const caja = h('div', null, lista(id));
  content.appendChild(caja);
  if (!S.db) return;
  // the first answer may come before the page is in the document: only the later ones let go when it has left
  let firma = firmaDe(id), primero = true, fuera = false;
  const soltar = S.db.collection('mesa').onSnapshot(s => {
    if (fuera) return;
    if (!primero && !caja.isConnected) { suelta(); return; }
    primero = false;
    DOCS = s.docs.filter(d => d.id.startsWith('j-')).map(d => d.data());
    const nueva = firmaDe(id);
    if (nueva === firma) return;
    firma = nueva;
    caja.replaceChildren(lista(id));
  });
  SUELTA = () => { fuera = true; soltar(); };
}

export { miembrosPartida, retrato, viewPjsPartida };
