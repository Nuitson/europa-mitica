/* La saga en la barra lateral, en el inicio y en las cifras vivas de las hojas. */
import { ARTS, ARTS_T, DOCS, esc, fmt, h, ICON, R, signed } from '../base.js';
import { foldLi, folderLabel } from '../tree.js';
import { covenantsOf, fichaArchivo, imgAlianzaDe, otrasList, TRIBUNALES, tribHidden } from './covenant.js';
import { archivoDe, S, SEASONS } from './state.js';
import { retratoDe, retratoPj } from './imagenes.js';
import { monogram, pjsSorted, sagaChanged, statusNote } from './core.js';
import { enfoca, focusPending, ladoInvitado } from '../views.js';
import { hbActive, hbSync, hbTitle } from './homebrew.js';
import { auraNow, auraTxt, canWrite, currentRaw, curSeason, entriesOf, esGrog, esReserva, porElegir, numv, puede, quedaArm, reservaVis, skey, sname } from './rules.js';
import { openTesEditor, openVisEditor, tesMiniTable } from './seasons.js';
import { VIS_AVISO, VIS_NOM, visContaminada } from './auras.js';
import { galeriaFlotante } from './galeria.js';
import { avisaCartas, sinLeerYo } from './correspondencia.js';
import { avisaRevisiones, marcadasDe } from './revision.js';
import { avisaCrepPend, cuantos as crepCuantos } from './crepusculopend.js';
import { avisaLanz } from './lanzapend.js';
import { criasPorDueno, criaturasSorted } from './criaturas.js';
import { pnjPorLugar } from './pnjlugar.js';
import { sigue } from './paquetes.js';
import { tarjetaProxima } from './agenda.js';
import { avisoPartida } from './mesa.js';

/* ---------- side panel, home and live figures on the Excel pages */
const SVG = {
  cal: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2.5 3.5h11v10h-11zM2.5 6.5h11M5.5 1.8v3M10.5 1.8v3"/></svg>',
  saga: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 1.2 9.6 6h5l-4 3 1.5 4.8L8 10.9l-4.1 2.9L5.4 9l-4-3h5z"/></svg>',
  est: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/></svg>',
  pj: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8" cy="5.5" r="2.8"/><path d="M2.8 14c.6-3 2.7-4.6 5.2-4.6s4.6 1.6 5.2 4.6"/></svg>',
  master: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2.5 13.5h11M4 13.5V7l4-3.5L12 7v6.5"/><path d="M6.5 13.5v-3h3v3"/></svg>',
  opc: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/><circle cx="5.5" cy="4.5" r="1.4" fill="var(--paper)"/><circle cx="10.5" cy="8" r="1.4" fill="var(--paper)"/><circle cx="6.5" cy="11.5" r="1.4" fill="var(--paper)"/></svg>',
  hb: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 2.5h7.5L13 5v8.5H3z"/><path d="M5.5 7h5M5.5 9.5h5M5.5 12h3"/></svg>',
  arm: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 13 11.5 4.5M10 3l3 3M4.5 9.5l2 2M2.5 13.5l1-1"/></svg>',
  cro: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 2.5h8v11H4z"/><path d="M6 5.5h4M6 8h4M6 10.5h2.5"/></svg>',
  grog: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M3 8.6a4 4 0 0 1 8 0z"/><path d="M1.8 8.6h10.4" stroke-linecap="round"/><path d="M3 14.5v-1.2c0-1.1 1.7-2 4-2s4 .9 4 2v1.2"/><path d="M13.8 14.5V3.6M13.8 1.2l1 2.4h-2z" stroke-linecap="round"/></svg>',
  pnj: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4.6 8.2V6.9a3.4 3.4 0 0 1 6.8 0v1.3"/><path d="M4.6 8.2c0 1.6 1.5 2.7 3.4 2.7s3.4-1.1 3.4-2.7"/><path d="M6.3 7.6h.01M9.7 7.6h.01" stroke-width="2" stroke-linecap="round"/><path d="M2.8 14.5c.6-2 2.7-3.3 5.2-3.3s4.6 1.3 5.2 3.3"/></svg>',
  vis: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M8 1.8c2.6 3.3 4.2 5.7 4.2 7.9a4.2 4.2 0 0 1-8.4 0c0-2.2 1.6-4.6 4.2-7.9z"/><path d="M6.2 10.2a1.9 1.9 0 0 0 1.8 1.6"/></svg>',
  trib: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2.5 6 8 2.5 13.5 6M3.5 6v6M6.5 6v6M9.5 6v6M12.5 6v6M2 13.5h12"/></svg>'
};
// the characters by kind, as the side panel groups them (an «Otro» goes with the companions)
const PJ_GRUPOS = [['magi', 'Magi', ['Magus', 'Aprendiz']], ['comp', 'Compañeros', ['Compañero', 'Otro']]];
const docLink = (href, icon, text, on, small) => h('a', { class: 't-doc', href: href, 'aria-current': on ? 'page' : null, html: icon + '<span>' + esc(text) + (small ? ' <small>' + esc(small) + '</small>' : '') + '</span>' });
const groupLabel = (icon, text) => h('div', { class: 't-folder t-group', html: icon + '<span>' + esc(text) + '</span>' });
const sheetLink = (d, raw, small) => h('a', { class: 't-doc', href: '#' + d.id, 'data-doc': d.id, 'aria-current': raw.split('--')[0] === d.id ? 'page' : null, html: ICON.sheet + '<span>' + esc(d.title) + (small ? ' <small>' + esc(small) + '</small>' : '') + '</span>' });
/* the saga's own spreadsheets (its archive): a character's goes with the characters, the rest with the covenant; the covenant's
   sheet first, then its library and its vis */
function sagaDocs() {
  const rank = d => /ficha|alianza-web/i.test(d.id) ? 0 : d.kind === 'biblioteca' ? 1 : /vis|reserva/i.test(d.id + ' ' + d.title) ? 2 : 3;
  const all = Object.values(DOCS).filter(d => d.saga);
  // (the library's is linked from the page «Biblioteca»; the ones that stayed with a covenant that is not the main one any more go with it: de)
  const de = d => archivoDe(['ficha', 'bib', 'vis'][rank(d)] || 'ficha'), cov = all.filter(d => d.kind !== 'personaje').sort((a, b) => rank(a) - rank(b));
  return { pj: all.filter(d => d.kind === 'personaje'), cov: cov.filter(d => !de(d) && d.kind !== 'biblioteca'), de: id => cov.filter(d => de(d) === id) };
}
function renderSagaSide() {
  // the session's gallery floats over every page of the saga (saga/galeria.js)
  galeriaFlotante();
  // a new letter (the master's answer): the toast, once per letter, for the characters that are this user's
  avisaCartas();
  // an activity the master marked as wrong: the toast, once per mark, for the player's own characters
  avisaRevisiones();
  // a Crepúsculo a player resolved and the master has to decide: the toast, once per new one
  avisaCrepPend();
  // a spell someone cast on a character of this player: the toast, once each
  avisaLanz();
  // a game in course: «Partida en curso · Entrar» on every page
  avisoPartida();
  const box = document.getElementById('sagaside'), mbox = document.getElementById('masterside');
  if (!box) return;
  box.innerHTML = '';
  if (mbox) mbox.innerHTML = '';
  if (window.EM_WEB.guest) { ladoInvitado(); return; }
  const raw = currentRaw();
  const [a, e] = curSeason();
  const sd = sagaDocs();
  box.appendChild(h('a', { class: 't-folder', href: '#saga', html: SVG.saga + '<span>Saga en curso</span>' }));
  const u = h('ul');
  u.appendChild(h('li', null, docLink('#estaciones', SVG.est, 'Estación actual', /^estaciones/.test(raw), sname(a, e))));
  u.appendChild(h('li', null, docLink('#agenda', SVG.cal, 'Calendario', raw === 'agenda', '')));
  // the chronicle is the saga's, not the covenant's
  const ncro = Object.keys(S.cro).length;
  u.appendChild(h('li', null, docLink('#cronica', SVG.cro, 'Crónica', raw === 'cronica' || raw.startsWith('cronica--'), ncro ? String(ncro) : '')));
  // the characters, in groups that fold, like the folder itself; the grogs (occasional characters) and the master's (PNJ) go in their own sections below
  const todos = pjsSorted(false), pjs = todos.filter(p => !p.pnj && !esGrog(p)), grogs = todos.filter(esGrog), pnjs = todos.filter(p => p.pnj);
  const groups = h('ul');
  // the tamed animals hang under their owner's row (rules.js, duenoDe); without a row (out of play), they stay under «Criaturas»
  const crias = criaturasSorted().filter(p => p.activo !== false), conFila = new Set(todos.map(p => p._id)), suyas = new Map(), colgadas = new Set();
  criasPorDueno().forEach((L, d) => {
    const act = L.filter(p => p.activo !== false);
    if (!conFila.has(d) || !act.length) return;
    suyas.set(d, act);
    act.forEach(p => colgadas.add(p._id));
  });
  const aqui = p => raw === 'pj--' + p._id || raw.startsWith('pj--' + p._id + '--');
  const simple = p => h('li', null, h('a', { class: 't-doc t-pj', href: '#pj--' + p._id, 'aria-current': aqui(p) ? 'page' : null }, [retratoDe(p, 'img-xs'), h('span', { text: p.nombre })]));
  const conSuyas = (li, p) => { const L = suyas.get(p._id); if (L) li.appendChild(h('ul', { class: 't-crias' }, L.map(simple))); return li; };
  const fila = p => conSuyas(h('li', null, h('a', { class: 't-doc t-pj', href: '#pj--' + p._id, 'aria-current': raw === 'pj--' + p._id || raw.startsWith('pj--' + p._id + '--') ? 'page' : null, title: esReserva(p) ? 'Grog de reserva: lo puede llevar cualquier jugador' : null, }, [retratoDe(p, 'img-xs'), h('span', { text: p.nombre + (esReserva(p) ? ' · reserva' : '') }), sinLeerYo(p._id).length ? h('span', { class: 't-carta', title: 'Carta nueva', 'aria-label': 'Carta nueva', text: '✉' }) : null, marcadasDe(p._id).length ? h('span', { class: 't-carta t-mal', title: 'El máster ha marcado una estación para revisar', 'aria-label': 'Estación para revisar', text: '⚠' }) : null])), p);
  PJ_GRUPOS.forEach(([k, name, tipos]) => {
    const L = pjs.filter(p => k === 'comp' ? !['Magus', 'Aprendiz'].includes(p.tipo) : tipos.includes(p.tipo));
    const sub = h('ul', null, L.map(fila));
    // the characters' own spreadsheets in the saga's archive (Astrid's…) go with the magi
    if (k === 'magi') sd.pj.forEach(d => sub.appendChild(h('li', null, sheetLink(d, raw))));
    if (!sub.children.length) sub.appendChild(h('li', { class: 't-none', text: 'Ninguno' }));
    groups.appendChild(foldLi('pj-' + k, groupLabel('', name + (L.length ? ' · ' + L.length : '')), sub));
  });
  // the creatures (pj.tipo 'Criatura') without an owner, in their own group, as on the Personajes page
  const sueltas = crias.filter(p => !colgadas.has(p._id));
  const subC = h('ul', null, sueltas.map(simple));
  if (!subC.children.length) subC.appendChild(h('li', { class: 't-none', text: 'Ninguna' }));
  groups.appendChild(foldLi('pj-cria', groupLabel('', 'Criaturas' + (sueltas.length ? ' · ' + sueltas.length : '')), subC));
  u.appendChild(foldLi('pjs', docLink('#personajes', SVG.pj, 'Personajes', raw === 'personajes' || raw === 'pj-nuevo'), groups));
  // the grogs and the PNJ, by place or covenant and, inside, by the work they do or their standing (pnjlugar.js); each of these opens by itself when the character on the page is in it
  const dentro = p => aqui(p) || (suyas.get(p._id) || []).some(aqui);
  const porLugar = (pre, G, li, subP) => {
    const estatusDe = (g, ul) => { g.estatus.forEach(t => ul.appendChild(foldLi(pre + '-' + g.k + '-' + t.k, groupLabel('', t.n + ' · ' + t.lista.length), h('ul', null, t.lista.map(li)), t.lista.some(dentro)))); return ul; };
    if (G.length === 1 && !G[0].k) estatusDe(G[0], subP);   // (nobody has a place yet)
    else G.forEach(g => {
      const txt = '<span>' + esc(g.n) + ' · ' + g.lista.length + '</span>';
      subP.appendChild(foldLi(pre + '-' + (g.k || 'sin'), g.al ? h('a', { class: 't-folder t-group', href: g.al.href, title: 'Ficha de ' + g.n, 'aria-current': '#' + raw === g.al.href ? 'page' : null, html: txt }) : h('div', { class: 't-folder t-group', html: txt }), estatusDe(g, h('ul'))));
    });
    if (!subP.children.length) subP.appendChild(h('li', { class: 't-none', text: 'Ninguno' }));
    return subP;
  };
  // (the covenant's grogs nobody has chosen yet: only how many, grogselegir.js)
  const nPor = S.owner === true ? Object.values(S.pj).filter(porElegir).length : canWrite() ? (S.grogs || []).length : 0;
  const subG = h('ul');
  if (nPor) subG.appendChild(h('li', null, h('a', { class: 't-doc t-pj', href: '#grogs', onclick: () => { enfoca('por-elegir'); if (raw === 'grogs') focusPending(); }, text: (S.owner === true ? 'Por elegir · ' : 'Elegir un grog · ') + nPor })));
  u.appendChild(foldLi('grogs', docLink('#grogs', SVG.grog, 'Grogs', raw === 'grogs', grogs.length ? String(grogs.length) : ''), porLugar('grog', pnjPorLugar(grogs, true), fila, subG)));
  if (pnjs.length || S.owner === true) {
    const subP = porLugar('pnj', pnjPorLugar(pnjs), p => conSuyas(simple(p), p), h('ul'));
    u.appendChild(foldLi('pnjs', docLink('#pnj', SVG.pnj, 'PNJ', raw === 'pnj' || raw === 'pnj-nuevo', pnjs.length ? String(pnjs.length) : ''), subP));
  }
  // the homebrew material switched on (and, for the master, the way to it); its spells must be here for the catalogue
  const hb = hbActive();
  if (hb.length || S.owner === true) {
    const li = h('li', null, docLink('#hb', SVG.hb, 'Homebrew', raw === 'hb', hb.length ? hb.length + (hb.length === 1 ? ' activo' : ' activos') : ''));
    if (hb.length) li.appendChild(h('ul', null, hb.map(g => h('li', null, h('a', { class: 't-doc t-pj', href: '#hb--' + g.k, 'aria-current': raw === 'hb--' + g.k || raw.startsWith('hb--' + g.k + '--') ? 'page' : null, text: hbTitle(g) })))));
    u.appendChild(li);
  }
  // the saga's settings, below the saga in progress: the master's
  if (S.owner === true) u.appendChild(h('li', null, docLink('#opciones', SVG.opc, 'Opciones', /^opciones(--|$)/.test(raw))));
  hbSync(sagaChanged);
  box.appendChild(h('div', { class: 'tree' }, u));
  // the covenant: its sheet in the web first (saga/alianza.js), then its spreadsheets in the archive (the old sheet, marked as
  // such, and its vis), and the armoury and the library kept in the web
  const narm = Object.values(S.arm).filter(quedaArm).length, fa = fichaArchivo();
  const cov = h('ul', null, sd.cov.map(d => h('li', null, sheetLink(d, raw, d === fa ? 'archivo' : ''))));
  cov.insertBefore(h('li', null, docLink('#alianza--propia', ICON.sheet, 'Ficha', raw === 'alianza--propia')), cov.firstChild);
  // the covenant's vis: its page (saga/vispagina.js), with the pawns in the stock
  const rv = reservaVis();
  cov.insertBefore(h('li', null, docLink('#vis', SVG.vis, 'Vis de la alianza', raw === 'vis' || raw.startsWith('vis--'), rv.total + (rv.total === 1 ? ' peón' : ' peones'))), cov.firstChild.nextSibling);
  cov.appendChild(h('li', null, docLink('#armeria', SVG.arm, 'Armería', raw === 'armeria' || raw.startsWith('armeria--'), narm ? String(narm) : '')));
  const nli = Object.keys(S.li).length + Object.keys(S.tx).length;
  cov.appendChild(h('li', null, docLink('#libros', ICON.sheet, 'Biblioteca', raw === 'libros' || raw.startsWith('libros--'), nli ? String(nli) : '')));
  box.appendChild(h('div', { class: 'tree t-sec' }, h('ul', null, foldLi('alianza', folderLabel('Alianza Principal'), cov))));
  // the other covenants that matter to the saga (the master picks them on its page: saga/covenant.js viewOtras)
  const otras = otrasList();
  if (S.owner === true || otras.length) {
    const ol = h('ul', null, otras.map(c => h('li', null, h('a', { class: 't-doc t-pj', href: c.href, 'aria-current': raw === 'alianza--' + c._id || raw.startsWith('alianza--' + c._id + '--') ? 'page' : null }, [imgAlianzaDe(c, 'img-xs'), h('span', { text: c.n + (c.oculta ? ' · oculta' : '') })]),
      sd.de(c._id).length ? h('ul', null, sd.de(c._id).map(d => h('li', null, sheetLink(d, raw, 'archivo')))) : null)));
    if (!otras.length) ol.appendChild(h('li', { class: 't-none', text: 'Ninguna' }));
    const lab = h('a', { class: 't-folder', href: '#otras-alianzas', 'aria-current': raw === 'otras-alianzas' ? 'page' : null, html: ICON.folder + '<span>Otras alianzas' + (otras.length ? ' · ' + otras.length : '') + '</span>' });
    box.appendChild(h('div', { class: 'tree t-sec' }, h('ul', null, foldLi('otras-alianzas', lab, ol))));
  }
  // the master's: the screen, and the Tribunals with their covenants (the master hides the ones the saga does not use)
  if (S.owner === true && mbox) {
    const m = h('ul', null, h('li', null, docLink('#master', SVG.master, 'Pantalla del máster', /^master(--|$)/.test(raw) && raw !== 'master--tribunales', (crepCuantos() ? '⚠ ' + crepCuantos() + (crepCuantos() === 1 ? ' Crepúsculo · ' : ' Crepúsculos · ') : '') + auraTxt(auraNow().tipo, auraNow().nivel))));
    const hidden = tribHidden(), tl = h('ul');
    TRIBUNALES.filter(([k]) => !hidden.has(k)).forEach(([k, n]) => {
      const L = covenantsOf(k), vivas = L.filter(c => !c.ruinas), ruinas = L.filter(c => c.ruinas);
      const es = c => c._id && (raw === 'alianza--' + c._id || raw.startsWith('alianza--' + c._id + '--'));
      const li = c => h('li', null, h('a', { class: 't-doc t-pj', href: c.href, 'aria-current': es(c) ? 'page' : null }, [imgAlianzaDe(c, 'img-xs'), h('span', { text: c.n })]));
      const sub = h('ul', null, vivas.map(li));
      // the ruined covenants of the books, in their own fold
      if (ruinas.length) sub.appendChild(foldLi('trib-' + k + '-ruinas', groupLabel('', 'En ruinas · ' + ruinas.length), h('ul', null, ruinas.map(li)), ruinas.some(es)));
      if (!L.length) sub.appendChild(h('li', { class: 't-none', text: 'Sin alianzas' }));
      tl.appendChild(foldLi('trib-' + k, groupLabel('', n.replace(/^(el|los) /, '') + (vivas.length ? ' · ' + vivas.length : '')), sub, L.some(es)));
    });
    tl.appendChild(h('li', null, h('a', { class: 't-doc t-more', href: '#master--tribunales', 'aria-current': raw === 'master--tribunales' ? 'page' : null,
      text: hidden.size ? 'Elegir tribunales (' + hidden.size + (hidden.size === 1 ? ' oculto)' : ' ocultos)') : 'Ocultar tribunales y añadir alianzas' })));
    m.appendChild(foldLi('tribunales', groupLabel(SVG.trib, 'Tribunales'), tl, false));
    mbox.appendChild(h('div', { class: 'tree t-sec' }, h('ul', null, foldLi('master', folderLabel('Máster', SVG.master), m))));
  }
}
function homeSaga() {
  const s = h('section', { class: 'folder-sec home-saga', id: 'home-saga' });
  const [a, e] = curSeason();
  s.appendChild(h('div', { class: 'folder-h' }, [h('h2', { text: 'Saga en curso' }), h('span', { class: 'path', text: 'Personajes y estaciones · crece cada estación' })]));
  const note = statusNote();
  if (S.status === 'off' || S.status === 'revoked') { s.appendChild(note); return s; }
  const pjs = pjsSorted(false).filter(p => !p.pnj && !esGrog(p));   // the grogs and the master's characters (PNJ) have their own sections
  const done = pjs.filter(p => S.av[p._id + '--' + a + '-' + e] || sigue(p)).length;
  const grid = h('div', { class: 'docs saga-cards' });
  grid.appendChild(h('a', { class: 'dcard season-card', href: '#estaciones' }, h('div', { class: 'in' }, [
    h('div', { class: 'dp', text: 'Estación actual' }),
    h('div', { class: 'dt1', text: sname(a, e) }),
    h('div', { class: 'db', text: pjs.length ? done + ' de ' + pjs.length + (pjs.length === 1 ? ' personaje' : ' personajes') + ' con el reparto de PX hecho.' : 'Crea los personajes y reparte la experiencia de cada estación.' }),
    h('div', { class: 'dm', text: 'Repartir la experiencia →' })])));
  pjs.slice(0, 7).forEach(p => {
    const ent = entriesOf(p._id).filter(e => !e.paquete);
    const last = ent[ent.length - 1];
    grid.appendChild(h('a', { class: 'dcard pj-card', href: '#pj--' + p._id }, [retratoPj(p, 'mono big'), h('div', { class: 'in' }, [
      h('div', { class: 'dp', text: [p.tipo, p.casa].filter(Boolean).join(' · ') }),
      h('div', { class: 'dt1', text: p.nombre }),
      h('div', { class: 'dm', text: last ? 'Última estación: ' + sname(last.anio, last.est) : 'Sin estaciones registradas' })])]));
  });
  if (pjs.length > 7) grid.appendChild(h('a', { class: 'dcard', href: '#personajes' }, h('div', { class: 'in' }, [h('div', { class: 'dt1', text: 'Ver los ' + pjs.length }), h('div', { class: 'dm', text: 'Personajes →' })])));
  if (canWrite()) grid.appendChild(h('a', { class: 'dcard add-card', href: '#pj-nuevo' }, h('div', { class: 'in' }, [h('div', { class: 'plus', 'aria-hidden': 'true', text: '+' }), h('div', { class: 'dt1', text: 'Nuevo personaje' }), h('div', { class: 'db', text: 'Magus, aprendiz, compañero o grog.' })])));
  const proxima = tarjetaProxima();
  if (proxima) s.appendChild(proxima);
  s.appendChild(grid);
  if (note) s.appendChild(note);
  return s;
}
function webVis() {
  const rows = Object.values(S.vis), sums = {};
  rows.forEach(v => ARTS.forEach(a => { const n = numv(v.v && v.v[a]); if (n) sums[a] = (sums[a] || 0) + n; }));
  return { n: rows.length, sums: sums, net: Object.values(sums).reduce((s, x) => s + x, 0) };
}
function webTes() { const rows = Object.values(S.tes); return { n: rows.length, sum: rows.reduce((s, r) => s + numv(r.libras), 0) }; }
function liveStats(b) {
  if (b.live === 'vis') {
    const w = webVis();
    if (!w.n) return b.items;
    const tech = ARTS_T.reduce((s, a) => s + (w.sums[a] || 0), 0);
    const add = [w.net, tech, w.net - tech];
    return b.items.map((it, i) => Object.assign({}, it, { v: fmt(numv(it.v) + (add[i] || 0)), s: i === 0 ? (it.s ? it.s + ' · ' : '') + 'con ' + w.n + ' de la web' : it.s }));
  }
  if (b.live === 'tes') {
    const w = webTes();
    if (!w.n) return b.items;
    return b.items.map((it, i) => Object.assign({}, it, i === 0 ? { v: fmt(numv(it.v) + w.sum), s: (it.s ? it.s + ' · ' : '') + 'con ' + w.n + ' de la web' } : { v: String(numv(it.v) + w.n) }));
  }
  return b.items;
}
function liveStock(v) { const add = webVis().sums, o = {}; ARTS.forEach(a => { o[a] = (v[a] || 0) + (add[a] || 0); }); return o; }
function liveGlance(g) {
  if (g.live === 'vis') { const w = webVis(); return w.n ? fmt(numv(g.v) + w.net) : g.v; }
  if (g.live === 'tes') { const w = webTes(); return w.n ? fmt(numv(g.v) + w.sum) : g.v; }
  return g.v;
}
function glanceNode(list) {
  const el = h('div', { class: 'glance' }, list.map(g => h('a', { href: '#' + g.href }, [h('div', { class: 'l', text: g.l }), h('div', { class: 'v', text: String(liveGlance(g)).replace(/^-/, '−') })])));
  el._g = list;
  return el;
}
function visDbRows() {
  return Object.keys(S.vis).map(id => { const v = S.vis[id]; return { y: String(v.anio || ''), s: SEASONS[(Number(v.est) || 1) - 1], tp: v.tipo || 'Movimiento', n: v.nota || '', v: v.v || {}, web: id, _o: skey(v.anio || 0, v.est || 1) }; })
    .sort((a, b) => a._o - b._o);
}
R.dynvis = b => {
  const w = webVis();
  const box = h('div', { class: 'dynbox' });
  if (w.n) box.appendChild(h('p', { class: 'note', text: (b.x ? b.x.replace(/\.\s*$/, '') + ', más ' : 'Incluye ') + w.n + (w.n === 1 ? ' movimiento añadido' : ' movimientos añadidos') + ' desde la web (neto ' + (signed(w.net) || '0') + ' peones).' }));
  else if (b.x) box.appendChild(h('p', { class: 'note', text: b.x }));
  const con = visContaminada();
  Object.keys(con).forEach(k => box.appendChild(h('p', { class: 'note vis-con' }, [h('b', { text: 'Vis ' + VIS_NOM[k] + ' en la reserva: ' + con[k] + (con[k] === 1 ? ' peón. ' : ' peones. ') }), VIS_AVISO[k]])));
  if (puede('vis')) { const [ca, ce] = curSeason(); box.appendChild(h('button', { type: 'button', class: 'btn ghost', onclick: () => openVisEditor(null, ca, ce) }, 'Añadir movimiento de vis')); box.appendChild(h('button', { type: 'button', class: 'btn ghost', onclick: () => import('./seasons.js').then(m => m.openVisPlata(ca, ce)) }, 'Vender o comprar vis por plata')); }
  return box.children.length ? box : null;
};
R.dyntes = () => {
  if (!S.db) return null;
  const rows = Object.keys(S.tes).map(id => Object.assign({ _id: id }, S.tes[id])).sort((x, y) => skey(x.anio, x.est) - skey(y.anio, y.est));
  if (!rows.length && !puede('tesoreria')) return null;
  const box = h('div', { class: 'dynbox' }, [h('h4', { text: 'Movimientos añadidos desde la web' })]);
  if (rows.length) box.appendChild(tesMiniTable(rows, true));
  else box.appendChild(h('p', { class: 'note', text: 'Todavía no hay ninguno: los nuevos ingresos y gastos se apuntan aquí o en cada estación.' }));
  if (puede('tesoreria')) { const [ca, ce] = curSeason(); box.appendChild(h('button', { type: 'button', class: 'btn ghost', onclick: () => openTesEditor(null, ca, ce) }, 'Añadir movimiento de tesorería')); }
  return box;
};
R.pjlink = b => {
  const pj = S.pj[b.pj];
  if (!pj) return null;
  return h('div', { class: 'dynbox pjlink' }, [h('p', { html: 'Esta es la hoja de Excel tal como estaba. La ficha viva de <b>' + esc(pj.nombre) + '</b>, que se actualiza con cada reparto de PX, está en la Saga en curso.' }), h('a', { class: 'btn ghost', href: '#pj--' + b.pj, text: 'Abrir la ficha viva' })]);
};

export { glanceNode, homeSaga, liveStats, liveStock, renderSagaSide, visDbRows };
