/* La pantalla del máster. */
import { ABBR, artOf, DOCS, esc, h, LIBROS, load, R, scrollHint, store, toNum } from './base.js';
import { estandarte } from './estandarte.js';
import { castCarTxt, HB_KEY, hbActive, hbGroups, hbOn, HOMEBREW, homebrewOf, homebrewOn } from './saga/homebrew.js';
import { page } from './views.js';
import { KEYP, S, TIPOS, TIPOS_PL, tkey } from './saga/state.js';
import { retratoPj } from './saga/imagenes.js';
import { confirmButton, falta, field, monogram, openModal, pjsSorted, sagaCrumbs, statusNote, toast } from './saga/core.js';
import { delAnimal, formaTxt } from './saga/virtudesjuego.js';
import { edadTxt, AURA_TIPOS, AURA_X, auraNow, auraRevelada, auraVistaCon, auraTxt, botchDice, calc, canCeremony, canWrite, ceremonialOn, ceremonyToggle, curSeason, entriesOf, estadoFisico, estadoTxt, formaActiva, formaButtons, formasOf, isRitual, malusOf, numv, REALM_POW, realmMod, refocusCer, sagaAura, sgn, spellTotal, vdCards, vdTreeCards, impioToggle, magiaAura, magiaAuraTxt } from './saga/rules.js';
import { iconoReino } from './saga/reinos.js';
import { writeEstado } from './saga/seasons.js';
import { spellInfo } from './info.js';
import { GENERO_TXT } from './creation/rules.js';
import { masterTribunales } from './saga/covenant.js';
import { borrarPj } from './saga/pjfile.js';
import { cargarAstro, cargarIberia, cielo, coordsDe, coordsTxt, cuando, fechaError, hora, iberiaDia, lugarDe, MESES, sucesos } from './astro.js';
import { contabilidadSec, estudioSec, visSec } from './saga/alianzahojas.js';
import { seresSec } from './saga/nuevo.js';
import { principalSec } from './saga/alianzaprincipal.js';
import { cuantasOf, reglasOfSec } from './saga/reglasoficiales.js';
import { hayReglas, panelReglas } from './saga/reglaspanel.js';
import { viewGaleria } from './saga/galeria.js';
import { viewPartidas } from './saga/partidas.js';
import { ritualesSec } from './saga/rituales.js';
import { crepPendSec } from './saga/crepusculopend.js';
import { lanzMaster } from './saga/efectosmagicos.js';
import { auraReferencia } from './saga/auras.js';
import { masterTablas } from './saga/tablas.js';
import { masterViaje } from './saga/viaje.js';
import { openCombate, openPeligros } from './saga/combate.js';
import { masterCorrespondencia } from './saga/correspondenciamaster.js';
import { permisosSec } from './saga/permisos.js';
import { copiasSec } from './saga/copias.js';
import { borradasSec, refrescaBorradas } from './saga/historial.js';
import { botonMenos, conConfianza, openSesionConfianza, puntosDe, puntuacion } from './saga/confianza.js';

/* ================================================================== PANTALLA DEL MÁSTER
   Solo para el máster (quien es máster de la saga). El aura de la escena —reino y nivel— cambia los totales de lanzamiento
   de todas las fichas según la tabla de interacción de reinos de ArM5 (cap. 12, «Realms»): para la magia hermética,
   aura mágica ×1, feérica ×½ (redondeando hacia arriba), divina ×−3 e infernal ×−1, y en un aura de otro reino un dado de
   pifia más por cada punto de aura. El laboratorio sigue usando el aura de la alianza. Un desplegable muestra los rasgos
   de personalidad, virtudes y defectos de cualquier personaje, y sus hechizos con el aura elegida.
   La pestaña «Sesión» lo junta todo en una página: el aura y la fecha de la escena, la galería de la sesión con sus
   partidas (saga/galeria.js, saga/partidas.js) y los personajes. */
const MST = { tipo: null, nivel: null, lugar: null, redraw: null };

const M_TABS = [['escena', 'Sesión'], ['tribunales', 'Tribunales'], ['formulas', 'Fórmulas'], ['tablas', 'Tablas'], ['correspondencia', 'Correspondencia'], ['viaje', 'Viaje'], ['reglas', 'Nuevas reglas', 'reglas'], ['pendiente', 'Pendiente de mover y asignar'], ['libros', 'Libros', 'dev']];
/* «dev»: only for the developers of the web (accounts with the administrator level) */
const isDev = () => !!(window.EM_WEB && window.EM_WEB.user && window.EM_WEB.user.admin);
const mTabs = () => M_TABS.filter(t => (t[2] === 'reglas' ? hayReglas('master') : t[2] !== 'dev' || isDev()));   // «reglas»: only with one of them switched on (saga/reglaspanel.js)
// until when the «Sesión» page keeps going to its gallery (coming back from a game); scrolling or a key stops it
let IR_GAL = 0;
['wheel', 'touchstart', 'keydown'].forEach(t => window.addEventListener(t, () => { IR_GAL = 0; }, { passive: true }));

/* sub: what comes after the tab in the address. The scene and the session's gallery are one tab («Sesión», #master):
   #master--galeria is that page at its gallery, and #master--galeria--{partida} one of its games */
function viewMaster(tab, sub) {
  page.innerHTML = '';
  MST.redraw = null; MST.drawAura = null;
  page.appendChild(sagaCrumbs([['Pantalla del máster', null]]));
  page.appendChild(h('h1', { class: 'doc-title', text: 'Pantalla del máster' }));
  document.title = 'Pantalla del máster — Europa Mítica';
  const gal = tab === 'galeria';
  const cur = gal ? 'escena' : mTabs().some(t => t[0] === tab) ? tab : 'escena';
  if (S.owner === true) {
    const tabs = h('div', { class: 'tabs', role: 'navigation', 'aria-label': 'Pestañas de la pantalla del máster' },
      mTabs().map(([k, t]) => h('a', { class: 'tab', href: k === 'escena' ? '#master' : '#master--' + k, 'aria-current': k === cur ? 'page' : null,
        text: t })));
    page.appendChild(h('div', { class: 'tabs-wrap' }, tabs));
    scrollHint(tabs, tabs.querySelector('[aria-current="page"]'));
  }
  const content = h('div', { class: 'content fx' });
  page.appendChild(content);
  const note = statusNote(); if (note) content.appendChild(note);
  if (S.owner !== true) {
    content.appendChild(h('p', { class: 'note', text: window.EM_WEB.offline ? 'Sin conexión: la pantalla del máster necesita el servidor de la saga.' : S.owner == null && S.db ? 'Comprobando quién eres…' : 'Esta pantalla es solo para el máster: entra en la saga con el código de máster.' }));
    return;
  }
  // the rituals the players picked, waiting for approval (saga/rituales.js)
  const rit = ritualesSec();
  if (rit) content.appendChild(rit);
  // the Crepúsculos the players resolved, waiting for the scar and the rest (saga/crepusculopend.js)
  const crp = crepPendSec();
  if (crp) content.appendChild(crp);
  // the spells cast on another player's character, waiting to be accepted (saga/lanzapend.js)
  const lnz = lanzMaster();
  if (lnz) content.appendChild(lnz);
  if (gal && sub) { viewGaleria(content, sub); return; }   // one game (saga/partidas.js)
  if (cur === 'libros') { content.appendChild(masterHecho()); content.appendChild(masterLibros()); return; }
  if (cur === 'tribunales') { content.appendChild(masterTribunales()); return; }
  if (cur === 'formulas') { content.appendChild(masterFormulas()); return; }
  if (cur === 'tablas') { content.appendChild(masterTablas()); return; }
  if (cur === 'correspondencia') { content.appendChild(masterCorrespondencia()); return; }
  if (cur === 'viaje') { content.appendChild(masterViaje()); return; }
  if (cur === 'reglas') { content.appendChild(h('p', { class: 'doc-blurb', text: 'Las reglas opcionales de otros libros que tienes encendidas en «Opciones», «Nuevas reglas oficiales», y que usa el máster.' })); content.appendChild(panelReglas('master')); return; }
  if (cur === 'pendiente') { content.appendChild(masterPendiente()); return; }
  content.appendChild(h('p', { class: 'doc-blurb', text: 'La sesión de juego en una página: arriba, las partidas; después, el aura de la escena (al aplicarla cambian los totales de lanzamiento de todas las fichas) y la fecha con su cielo; luego, la galería de la sesión, con lo que ven los jugadores; y debajo, cualquier personaje con sus rasgos de personalidad, virtudes y defectos.' }));
  content.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => window.print() }, 'Imprimir la pantalla'),
    canWrite() ? h('button', { type: 'button', class: 'btn ghost', onclick: () => openSesionConfianza() }, 'Puntos de Confianza de la sesión') : null]));
  // the games, the first section (saga/partidas.js)
  foldable(viewPartidas(content), 'partidas');
  // the scene's aura on the left, the day and its sky on the right; each folds away
  content.appendChild(h('div', { class: 'm-duo' }, [foldable(masterAura(), 'aura'), foldable(masterFecha(), 'fecha')]));
  // the session's gallery: what the players see and the presentation (saga/galeria.js)
  const galSec = h('section', { class: 'm-sec m-gal', 'aria-labelledby': 'm-gal-h' }, [h('h2', { class: 'm-h', id: 'm-gal-h', text: 'Galería de la sesión' })]);
  viewGaleria(galSec);
  content.appendChild(foldable(galSec, 'galeria'));
  content.appendChild(masterPjs());
  // coming back from a game (#master--galeria): the page opens at the gallery, and stays there while the saga's data
  // arrive and draw it again (a few seconds), unless the master scrolls first. The address becomes #master
  if (gal) {
    history.replaceState(null, '', '#master');
    IR_GAL = Date.now() + 3000;
    if (galSec.classList.contains('folded')) galSec.querySelector('.m-fold-btn').click();
  }
  if (IR_GAL > Date.now()) {
    const ir = () => { const s = document.querySelector('.m-gal'); if (s && IR_GAL > Date.now()) s.scrollIntoView({ block: 'start' }); };
    queueMicrotask(ir);   // after the router's own scroll to the top
    requestAnimationFrame(() => requestAnimationFrame(ir));   // after it puts back where a page drawn again was
  }
}

/* «Pendiente de mover y asignar»: tools taken out of where they were (the armoury), until they get a place of their own */
const masterPendiente = () => h('section', { class: 'm-sec' }, [h('h2', { class: 'm-h', text: 'Pendiente de mover y asignar' }),
  h('p', { class: 'fh', text: 'Herramientas que estaban en la armería y que aún no tienen su sitio.' }),
  h('div', { class: 'actions' }, [estandarte({ k: 'combate', t: 'Asistente de combate', d: 'Iniciativa, turnos y ataques de todos', onclick: () => openCombate() }),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => openPeligros() }, 'Peligros y viajes')])]);

/* ---------- OPCIONES: lo que se ajusta de la saga y casi nunca cambia (solo el máster): sus miembros, la invitación y las copias de
   seguridad, cuál es la alianza principal, la contabilidad de la alianza y las reglas caseras con el material de blogs */
const O_TABS = [['saga', 'Miembros y copias'], ['alianza', 'Alianza principal'], ['contabilidad', 'Contabilidad y vis'], ['estudio', 'Estudio'], ['permisos', 'Permisos'], ['oficiales', 'Nuevas reglas oficiales'], ['homebrew', 'Homebrew']];
function viewOpciones(tab) {
  page.innerHTML = '';
  page.appendChild(sagaCrumbs([['Opciones', null]]));
  page.appendChild(h('h1', { class: 'doc-title', text: 'Opciones' }));
  document.title = 'Opciones — Europa Mítica';
  const cur = O_TABS.some(t => t[0] === tab) ? tab : 'saga';
  if (S.owner === true) {
    const tabs = h('div', { class: 'tabs', role: 'navigation', 'aria-label': 'Pestañas de las opciones' },
      O_TABS.map(([k, t]) => h('a', { class: 'tab', href: k === 'saga' ? '#opciones' : '#opciones--' + k, 'aria-current': k === cur ? 'page' : null,
        text: t + (k === 'homebrew' && hbCount() ? ' · ' + hbCount() : k === 'oficiales' && cuantasOf() ? ' · ' + cuantasOf() : '') })));
    page.appendChild(h('div', { class: 'tabs-wrap' }, tabs));
    scrollHint(tabs, tabs.querySelector('[aria-current="page"]'));
  }
  const content = h('div', { class: 'content fx' });
  page.appendChild(content);
  const note = statusNote(); if (note) content.appendChild(note);
  if (S.owner !== true) {
    content.appendChild(h('p', { class: 'note', text: window.EM_WEB.offline ? 'Sin conexión: las opciones de la saga necesitan el servidor.' : S.owner == null && S.db ? 'Comprobando quién eres…' : 'Las opciones de la saga son solo del máster.' }));
    return;
  }
  if (cur === 'saga') { content.appendChild(seresSec()); content.appendChild(masterWeb()); }   // seresSec: which beings the players may create
  else if (cur === 'alianza') content.appendChild(principalSec());   // which covenant is the characters'
  else if (cur === 'contabilidad') { content.appendChild(contabilidadSec()); content.appendChild(visSec()); }   // visSec: how much vis the saga has
  else if (cur === 'estudio') content.appendChild(estudioSec());
  else if (cur === 'permisos') content.appendChild(permisosSec());   // what the players may do by hand, section by section
  else if (cur === 'oficiales') content.appendChild(reglasOfSec((patch, msg) => writeEstado(patch(), msg), canWrite()));   // the optional rules of the official supplements
  else { content.appendChild(masterHomebrew()); content.appendChild(masterHbContent()); }
}

/* a section that folds away: the button by its heading hides the rest, and this browser remembers it */
function foldable(sec, key) {
  const head = sec.querySelector('h2.m-h');
  const body = h('div', { class: 'm-fold', id: 'm-fold-' + key });
  while (head.nextSibling) body.appendChild(head.nextSibling);
  let open = load(KEYP + 'm-fold-' + key) !== '0';
  const btn = h('button', { type: 'button', class: 'm-fold-btn', 'aria-controls': body.id });
  const set = () => { body.hidden = !open; btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Ocultar' : 'Mostrar'; sec.classList.toggle('folded', !open); };
  btn.addEventListener('click', () => { open = !open; store(KEYP + 'm-fold-' + key, open ? null : '0'); set(); });
  const hd = h('div', { class: 'm-sec-h' });
  head.replaceWith(hd);
  hd.appendChild(head);
  hd.appendChild(btn);
  sec.appendChild(body);
  set();
  return sec;
}

/* ---------- the date of the session and its sky (js/app/astro.js); kept in this browser, per saga */
// the sky of a day seen from a place is always the same: worked out once (the last few kept), not again each time the page is drawn
// again on a change of the saga. deps: what it comes from (the tables: loaded again, worked out again)
const ASTRO_MEMO = new Map();
function memoAstro(clave, deps, fn) {
  const x = ASTRO_MEMO.get(clave);
  if (x && x.deps.length === deps.length && x.deps.every((v, i) => v === deps[i])) return x.v;
  const v = fn();
  ASTRO_MEMO.delete(clave);
  ASTRO_MEMO.set(clave, { deps: deps, v: v });
  if (ASTRO_MEMO.size > 30) ASTRO_MEMO.delete(ASTRO_MEMO.keys().next().value);
  return v;
}
const diaClave = (y, m, d, lugar) => y + '-' + m + '-' + d + '|' + JSON.stringify(lugar || null);
const EST_DIA = { 1: [3, 21], 2: [6, 21], 3: [9, 21], 4: [12, 21] };
function masterFecha() {
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-fe-h' });
  sec.appendChild(h('h2', { class: 'm-h', id: 'm-fe-h', text: 'Fecha de la partida' }));
  sec.appendChild(h('p', { class: 'doc-blurb', text: 'El cielo del día de la partida visto desde la alianza: el Sol, la Luna y los planetas en los signos, la fase de la Luna y lo que cambia ese día; los eclipses, cometas, lluvias de estrellas y conjunciones de esos días y los próximos; y allí, las horas planetarias y el ascendente de cada hora. Calendario juliano hasta el 4 de octubre de 1582; horas en la hora solar del lugar.' }));
  let f = null;
  try { f = JSON.parse(load(KEYP + 'master-fecha') || 'null'); } catch (e) { f = null; }
  if (!f || !f.y) { const [y, est] = curSeason(), md = EST_DIA[est] || [3, 21]; f = { y: y, m: md[0], d: md[1] }; }
  const dia = h('input', { type: 'number', id: 'm-dia', min: '1', max: '31', step: '1', inputmode: 'numeric', value: String(f.d) });
  const mes = h('select', { id: 'm-mes' }, MESES.map((n, i) => h('option', { value: String(i + 1), selected: i + 1 === f.m ? true : null }, n)));
  const anio = h('input', { type: 'number', id: 'm-anio', min: '900', max: '1600', step: '1', inputmode: 'numeric', value: String(f.y) });
  sec.appendChild(h('div', { class: 'm-form' }, h('div', { class: 'm-fecha' }, [field('Día', dia), field('Mes', mes), field('Año', anio)])));
  const out = h('div', { class: 'm-astro-out', 'aria-live': 'polite' });
  sec.appendChild(out);
  const draw = () => {
    const y = parseInt(anio.value, 10), m = parseInt(mes.value, 10), d = parseInt(dia.value, 10);
    const err = fechaError(y, m, d);
    out.innerHTML = '';
    if (err) { out.appendChild(h('p', { class: 'note', text: err })); return; }
    store(KEYP + 'master-fecha', JSON.stringify({ y: y, m: m, d: d }));
    out.appendChild(h('p', { class: 'note', text: 'Cargando el calendario…' }));
    cargarAstro().then(A => {
      if (fechaError(parseInt(anio.value, 10), parseInt(mes.value, 10), parseInt(dia.value, 10)) || parseInt(anio.value, 10) !== y || parseInt(mes.value, 10) !== m || parseInt(dia.value, 10) !== d) return;
      out.innerHTML = '';
      // from the covenant's coordinates (its sheet: «Coordenadas», or the Google Maps link), else from Arazas
      const fi = (S.estado && S.estado.ficha) || {}, co = coordsDe(fi.coords) || coordsDe(fi.mapa);
      const W = window.EM_WEB || {}, lugar = lugarDe(A, co ? (W.saga && W.saga.alianza) || 'la alianza' : 'Arazas', co);
      out.appendChild(astroView(memoAstro('cielo|' + diaClave(y, m, d, lugar), [A], () => cielo(A, y, m, d, lugar)), y, m, d, A, lugar, !co && !!String(fi.mapa || '').trim()));
    }).catch(() => { out.innerHTML = ''; out.appendChild(h('p', { class: 'note', text: 'No se ha podido cargar el calendario astrológico (data/astro.json).' })); });
  };
  [dia, mes, anio].forEach(x => x.addEventListener(x === mes ? 'change' : 'input', draw));
  draw();
  return sec;
}
/* lugar: where it is seen from (astro.js, lugarDe); sinLeer: the covenant has a map link with no coordinates in it */
function astroView(c, y, m, d, A, lugar, sinLeer) {
  const box = h('div', { class: 'm-astro' });
  const P = lugar || lugarDe(A, 'Arazas', null);
  box.appendChild(h('p', { class: 'm-donde' }, [h('span', { class: 'fl', text: 'Visto desde' }), h('span', { text: P.co
    ? P.n + ' (' + coordsTxt(P.co) + '). Horas en su hora solar' + (P.off ? ', ' + Math.abs(P.off) + ' minutos ' + (P.off > 0 ? 'por delante' : 'por detrás') + ' de Arazas' : '') + (P.arazas ? '; en el valle de Arazas, con sus datos.' : '; salida del Sol, horas planetarias, ascendente y lluvias de estrellas de la latitud ' + P.tabla + ', y eclipses del punto de la rejilla más cercano.') + (P.fuera ? ' Queda fuera de las tablas (30–65° N, 20° O–40° E): se usa lo más cercano.' : '')
    : 'Arazas: ' + (sinLeer ? 'el enlace de Google Maps de la alianza no trae las coordenadas (los enlaces cortos no las llevan); escríbelas en su ficha, en «Coordenadas», para verlo desde allí.' : 'la alianza no tiene coordenadas en su ficha; con ellas, se ve desde allí.') })]));
  const cap = s => s[0].toUpperCase() + s.slice(1);
  box.appendChild(h('p', { class: 'm-now' }, [h('span', { class: 'fl', text: 'Ese día' }),
    h('span', { text: cap(c.dia) + ', ' + d + ' de ' + MESES[m - 1] + ' de ' + y + (c.gregoriano ? ' (gregoriano)' : '') + ' · día de ' + c.diaPl + (c.diaRef ? ': ' + c.diaRef.ambito : '') })]));
  const sol = c.sol, luna = c.luna, fa = luna && luna.fase;
  box.appendChild(R.stats({ items: [
    sol ? { l: 'Sol', v: sol.signo.n, s: ['1.er', '2.º', '3.er'][sol.dec] + ' decanato · ' + sol.signo.cualidad.toLowerCase() } : { l: 'Sol', v: '—' },
    luna ? { l: 'Luna', v: luna.signo.n, s: fa ? (fa.crece ? 'creciente' : 'menguante') : '' } : { l: 'Luna', v: '—' },
    { l: 'Día de', v: c.diaPl, s: c.diaRef ? c.diaRef.car : '' }] }));

  if (sol) {
    const g = sol.signo;
    box.appendChild(h('h3', { class: 'm-sub', text: 'El Sol en ' + g.n }));
    box.appendChild(R.kv({ cls: 'compact', items: [
      ['En el signo', 'desde el ' + cuando(sol.desde, y) + (sol.hasta != null ? '; entra en ' + sol.sigue + ' el ' + cuando(sol.hasta, y) : '')],
      ['Decanato', ['1.er', '2.º', '3.er'][sol.dec] + ': ' + sol.decTxt],
      ['Magia cíclica', g.genero + ' (±3), ' + g.cualidad.toLowerCase() + ' (±5), ' + g.elemento.toLowerCase() + ' (±6) · humor ' + g.humor.toLowerCase() + ' · regente ' + g.regente],
      g.cualidad === 'Mutable' ? ['Mutable', 'Signo mutable: actúan las virtudes y defectos mutables.'] : null,
      sol.est.length ? ['Duración Año', 'hasta la salida del Sol del ' + (sol.est[3] ? sol.est[3].n.toLowerCase() + ' del ' + cuando(sol.est[3].t, y, true) : '4.º equinoccio o solsticio') + ' (lanzado ese día). Próximo: ' + sol.est[0].n.toLowerCase() + ', ' + cuando(sol.est[0].t, y)] : null
    ].filter(Boolean) }));
  }
  if (luna) {
    box.appendChild(h('h3', { class: 'm-sub', text: 'La Luna en ' + luna.signo.n }));
    box.appendChild(R.kv({ cls: 'compact', items: [
      ['En el signo', 'desde el ' + cuando(luna.desde, y) + (luna.hasta != null ? ' hasta el ' + cuando(luna.hasta, y) : '')],
      fa ? ['Fase', (fa.crece ? 'Creciente' : 'Menguante') + ': ' + fa.ant.toLowerCase() + ' el ' + cuando(fa.antT, y) + '; ' + fa.sig.toLowerCase() + ' el ' + cuando(fa.sigT, y)] : null,
      fa && fa.nueva != null && fa.llena != null ? ['Duración Luna', 'hasta que se hayan puesto la próxima luna nueva (' + cuando(fa.nueva, y) + ') y la próxima luna llena (' + cuando(fa.llena, y) + ')'] : null
    ].filter(Boolean) }));
  }
  box.appendChild(h('h3', { class: 'm-sub', text: 'Los planetas' }));
  box.appendChild(R.grid({ _k: 'm-astro-pl', cls: 'm-astro-t', fcl: true, stack: true, head: ['Planeta', 'Signo', 'Desde', 'Hasta', 'Ámbito'],
    body: c.planetas.map(p => [p.n + (p.ref ? ' (' + p.ref.car + ')' : ''), p.signo ? p.signo.n + (p.retro ? ', entró retrógrado' : '') : '—',
      p.desde != null ? cuando(p.desde, y, true) : '—', p.hasta != null ? cuando(p.hasta, y, true) : '—', p.ref ? p.ref.ambito : '']) }));
  box.appendChild(h('h3', { class: 'm-sub', text: 'Durante el día' }));
  box.appendChild(c.hoy.length ? h('ul', { class: 'm-hoy' }, c.hoy.map(e => h('li', null, [h('b', { text: e.t == null ? 'Todo el día' : hora(e.t) }), document.createTextNode(e.txt)])))
    : h('p', { class: 'note', text: 'Ese día no cambia nada: ni signos ni fases.' }));
  // the events of the sheet: that day, a few days around, and what comes next (js/app/astro.js, sucesos)
  const su = A ? memoAstro('sucesos|' + diaClave(y, m, d, P), [A, c], () => sucesos(A, y, m, d, c, P)) : null;
  // El Tribunal de Iberia: the years of the three eras, the feasts, the five prayers, the fairs and the Moon's mansion (astro.js, iberiaDia)
  const ib = box.appendChild(h('div', { class: 'm-iberia', style: 'display: contents' }));
  cargarIberia().then(I => {
    const r = memoAstro('iberia|' + diaClave(y, m, d, P), [A, I, c, su], () => iberiaDia(A, I, c, su, P));
    ib.appendChild(h('h3', { class: 'm-sub', text: 'En Iberia' }));
    ib.appendChild(R.kv({ cls: 'compact', items: r.items }));
    ib.appendChild(h('p', { class: 'note', text: r.nota }));
  }).catch(() => {});
  if (su) {
    const lista = L => h('ul', { class: 'm-suc' }, L.map(e => h('li', null, [h('b', { text: e.tipo + (e.cuando ? ' · ' + e.cuando : '') }), h('span', { text: e.txt })])));
    box.appendChild(h('h3', { class: 'm-sub', text: 'Sucesos en el cielo' }));
    box.appendChild(su.hoy.length ? lista(su.hoy) : h('p', { class: 'note', text: 'Ese día no hay eclipses, cometas, lluvias de estrellas ni conjunciones.' }));
    if (su.cerca.length) { box.appendChild(h('h4', { class: 'm-sub4', text: 'Una semana antes o después' })); box.appendChild(lista(su.cerca)); }
    if (su.proximos.length) { box.appendChild(h('h4', { class: 'm-sub4', text: 'Lo próximo' })); box.appendChild(lista(su.proximos)); }
    if (su.horas) {
      const H = su.horas;
      box.appendChild(h('h3', { class: 'm-sub', text: 'Horas planetarias en ' + P.n }));
      box.appendChild(h('p', { class: 'note', text: 'Sale el Sol a las ' + H.sale + ' y se pone a las ' + H.pone + '. Las horas del día duran ' + H.hd + ' minutos y las de la noche, ' + H.hn + ' (horas desiguales, en hora solar verdadera). La primera la rige el planeta del día.' }));
      box.appendChild(R.grid({ _k: 'm-astro-hp', cls: 'm-astro-t m-hp', head: [''].concat(Array.from({ length: 12 }, (_, i) => (i + 1) + '.ª')),
        body: [['Día'].concat(H.dia.map(x => x.t + ' ' + x.p)), ['Noche'].concat(H.noche.map(x => x.t + ' ' + x.p))] }));
    }
    if (su.asc) {
      // the ascendant hour by hour, by runs: «0–1 h Sagitario · 2–3 h Capricornio…»
      const runs = [];
      su.asc.forEach((g, i) => { const r = runs[runs.length - 1]; if (r && r.g === g) r.b = i; else runs.push({ g: g, a: i, b: i }); });
      box.appendChild(h('h3', { class: 'm-sub', text: 'Ascendente en ' + P.n + ', hora a hora' }));
      box.appendChild(h('p', { class: 'm-asc' }, runs.map(r => h('span', null, [h('b', { text: (r.a === r.b ? r.a : r.a + '–' + r.b) + ' h' }), ' ' + r.g]))));
      box.appendChild(h('p', { class: 'note', text: 'Casas de signo entero: la casa I es el signo ascendente y las demás siguen en orden. Hora solar verdadera (las 12 h, el Sol en lo más alto).' }));
    }
  }
  box.appendChild(h('p', { class: 'note', html: 'Signos a mediodía. Magia cíclica, virtudes mutables y duraciones: <i>Ars Magica</i> 5.ª ed., p. 41, 52 y 112, y <i>The Mysteries</i>, cap. 4 y 6. Calculado con Swiss Ephemeris; cometas de D. K. Yeomans (JPL).' }));
  return box;
}

/* ---------- homebrew: fanmade rules the master switches on for the whole saga (saga/estado → homebrew) */
const hbCount = () => HOMEBREW.filter(r => homebrewOn(r.k)).length + hbActive().length;
/* the material from blogs: one button per type and author («Teotimus · Hechizos») adds it to the saga or takes it out */
function masterHbContent() {
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-hbc-h' });
  sec.appendChild(h('h2', { class: 'm-h', id: 'm-hbc-h', text: 'Material de blogs' }));
  sec.appendChild(h('p', { class: 'doc-blurb', text: 'Magos, aprendices, alianzas, objetos mágicos y hechizos fanmade, por tipo y autor. Lo que añadas sale en la barra lateral, en «Homebrew», para toda la saga; los hechizos entran además en el catálogo de las fichas.' }));
  const groups = hbGroups();
  if (!groups.length) { sec.appendChild(h('p', { class: 'note', text: 'No hay material de blogs en la web (data/homebrew/).' })); return sec; }
  const tipos = [];
  groups.forEach(g => { if (!tipos.includes(g.tipo)) tipos.push(g.tipo); });
  tipos.forEach(t => {
    const row = h('div', { class: 'hb-row', role: 'group', 'aria-label': t });
    groups.filter(g => g.tipo === t).forEach(g => {
      const on = hbOn(g.k);
      const n = [g.textos ? g.textos + (g.textos === 1 ? ' entrada' : ' entradas') : '', g.hechizos ? g.hechizos + ' hechizos' : ''].filter(Boolean).join(' · ');
      const b = h('button', { type: 'button', class: 'hb-tog', 'aria-pressed': on ? 'true' : 'false', disabled: canWrite() ? null : true,
        title: (on ? 'Quitar de la saga: ' : 'Añadir a la saga: ') + g.autor + ' · ' + t + ((g.blogs || []).length ? ' (' + g.blogs.join(', ') + ')' : '') },
        [h('span', { class: 'hb-tog-i', 'aria-hidden': 'true', text: on ? '✓' : '+' }), h('b', { text: g.autor + ' · ' + t }), h('small', { text: n })]);
      b.addEventListener('click', async () => {
        b.disabled = true;
        const next = Object.assign({}, homebrewOf());
        if (on) delete next[HB_KEY(g.k)]; else next[HB_KEY(g.k)] = true;
        if (!await writeEstado({ homebrew: next }, (on ? 'Quitado de la saga: ' : 'Añadido a la saga: ') + g.autor + ' · ' + t)) b.disabled = !canWrite();
      });
      row.appendChild(h('span', { class: 'hb-item' }, [b, h('a', { class: 'lnk hb-see', href: '#hb--' + g.k, text: on ? 'Ver' : 'Vista previa' })]));
    });
    sec.appendChild(h('h3', { class: 'm-sub', text: t }));
    sec.appendChild(row);
  });
  if (!canWrite()) sec.appendChild(h('p', { class: 'note', text: 'Sin permiso para guardar: no se puede cambiar.' }));
  return sec;
}
function masterHomebrew() {
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-hb-h' });
  sec.appendChild(h('h2', { class: 'm-h', id: 'm-hb-h', text: 'Reglas caseras' }));
  sec.appendChild(h('p', { class: 'doc-blurb', text: 'Reglas fanmade que no son de los libros de Ars Magica. Las que actives aquí se aplican a todas las fichas de la saga; las desactivadas no cambian nada.' }));
  if (!HOMEBREW.length) {
    sec.appendChild(h('p', { class: 'note', text: 'Todavía no hay reglas caseras. Cuando se añadan, aparecerán aquí para activarlas o desactivarlas.' }));
    return sec;
  }
  const on = homebrewOf();
  const list = h('div', { class: 'hb-list', role: 'list' });
  HOMEBREW.forEach(r => {
    const id = 'hb-' + r.k;
    const cb = h('input', { type: 'checkbox', id: id, checked: on[r.k] === true ? true : null, disabled: canWrite() ? null : true });
    cb.addEventListener('change', async () => {
      cb.disabled = true;
      const next = Object.assign({}, homebrewOf(), { [r.k]: cb.checked });
      if (!next[r.k]) delete next[r.k];
      if (!await writeEstado({ homebrew: next }, (cb.checked ? 'Regla casera activada: ' : 'Regla casera desactivada: ') + r.n)) cb.checked = !cb.checked;
      cb.disabled = !canWrite();
    });
    list.appendChild(h('div', { class: 'hb-rule', role: 'listitem' }, [
      h('label', { class: 'chk', for: id }, [cb, h('b', { text: r.n })]),
      r.desc ? h('p', { class: 'hb-desc', text: r.desc }) : null,
      r.fuente ? h('small', { class: 'xt', text: 'Fuente: ' + r.fuente }) : null]));
  });
  sec.appendChild(list);
  if (!canWrite()) sec.appendChild(h('p', { class: 'note', text: 'Sin permiso para guardar: no se pueden cambiar.' }));
  return sec;
}

/* ---------- books: what the web already has of each book, chapter by chapter (data/libros-hecho.json). It is kept by hand: whoever
   brings something of a book to the web updates its line in the same commit (CLAUDE.md, «Libros»), so both developers' Claude
   sessions know what is done before starting. Each chapter: [name, 'si' | 'parcial' | 'no', what there is or what is missing, link?] */
let HECHO = null;
const cargarHecho = () => HECHO || (HECHO = fetch('data/libros-hecho.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .catch(e => { HECHO = null; throw e; }));
const MARCA = { si: ['✓', 'Hecho'], parcial: ['◐', 'A medias'], no: ['☐', 'Falta'] };
function masterHecho() {
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-he-h' });
  sec.appendChild(h('h2', { class: 'm-h', id: 'm-he-h' }, ['Qué está hecho de cada libro', h('span', { class: 'vtag', text: 'Solo desarrolladores' })]));
  sec.appendChild(h('p', { class: 'doc-blurb', text: 'Cada libro, capítulo a capítulo: ✓ ya está en la web, ◐ está a medias (dice qué falta) y ☐ falta. Antes de pasar algo de un libro, mira aquí qué hay; al terminar, se marca en data/libros-hecho.json en el mismo commit.' }));
  const sum = h('div', { class: 'lib-sum' }), box = h('div', { class: 'he-list' }, h('p', { class: 'note', text: 'Cargando la lista…' }));
  sec.appendChild(sum); sec.appendChild(box);
  cargarHecho().then(D => {
    box.innerHTML = '';
    const all = D.libros.flatMap(b => b.caps), cnt = (caps, e) => caps.filter(c => c[1] === e).length;
    [['Libros', D.libros.length], ['Hecho', cnt(all, 'si')], ['A medias', cnt(all, 'parcial')], ['Falta', cnt(all, 'no')]]
      .forEach(([l, v]) => sum.appendChild(h('div', null, [h('span', { class: 'l', text: l }), h('b', { text: String(v) })])));
    const pdf = (href, t) => h('a', { class: 'ref-a' + (t === 'ES' ? ' ref-es' : ''), href: href, target: '_blank', rel: 'noopener', title: 'Abrir el PDF en ' + (t === 'ES' ? 'castellano' : 'inglés'), text: t });
    D.libros.forEach(b => {
      const bk = LIBROS.libros[b.ab] || {}, si = cnt(b.caps, 'si'), pa = cnt(b.caps, 'parcial'), no = cnt(b.caps, 'no'), n = b.caps.length;
      // the bar counts a half-done chapter as half
      const bar = h('span', { class: 'lib-bar', role: 'img', 'aria-label': si + ' hechos, ' + pa + ' a medias y ' + no + ' por hacer, de ' + n }, [
        h('span', { class: 'lib-bar-t' }, h('i', { style: 'width:' + Math.round(100 * (si + pa / 2) / n) + '%' })),
        h('span', { class: 'lib-bar-n', text: '✓ ' + si + ' · ◐ ' + pa + ' · ☐ ' + no })]);
      const caps = h('ul', { class: 'he-caps' }, b.caps.map(([t, e, que, href]) => h('li', null, [
        h('span', { class: 'he-m ' + e, title: MARCA[e][1], 'aria-label': MARCA[e][1] + ':', text: MARCA[e][0] }),
        h('b', { text: t }),
        h('span', null, [que, href ? ' ' : null, href ? h('a', { class: 'lnk', href: href, text: 'Ver' }) : null])])));
      box.appendChild(h('details', { class: 'he-libro' }, [
        h('summary', null, [h('b', { text: bk.nombre || b.ab }), h('small', { text: b.ab }), bar]),
        h('span', { class: 'lib-pdf' }, [bk.en ? pdf(bk.en, 'EN') : null, bk.es ? pdf(bk.es, 'ES') : null]),
        b.nota ? h('p', { class: 'fh', text: b.nota }) : null, caps]));
    });
  }).catch(() => { box.innerHTML = ''; box.appendChild(h('p', { class: 'note', text: 'No se ha podido leer data/libros-hecho.json.' })); });
  return sec;
}

/* ---------- books: how far the compendium of virtues and flaws is filled in, book by book (data/ayudas.json + data/libros.json) */
function librosEstado() {
  const doc = DOCS['virtudes-defectos'], by = new Map();
  if (!doc) return [];
  doc.sheets.filter(sh => sh.id === 'virtudes' || sh.id === 'defectos').forEach(sh => sh.blocks.filter(b => b.t === 'table').forEach(b => {
    const c = n => b.cols.indexOf(n);
    const [iN, iL, iP, iD] = [c('Nombre'), c('Libro'), c('Pág.'), c('Descripción')];
    b.rows.forEach(r => {
      const pag = String(r[iP] || ''), ab = pag.split(/\s+/)[0];
      const k = String(r[iL] || '') || ab || '—';
      if (!by.has(k)) by.set(k, { libro: k, abs: {}, v: 0, d: 0, desc: 0, es: 0 });
      const x = by.get(k);
      if (LIBROS.libros[ab]) x.abs[ab] = (x.abs[ab] || 0) + 1;
      x[sh.id === 'virtudes' ? 'v' : 'd']++;
      if (iD >= 0 && String(r[iD] || '').trim()) x.desc++;
      if (pag.split(/;\s*/).some(q => LIBROS.es[q.split(/\s+/)[0] + '|' + r[iN] + '|' + q])) x.es++;
    });
  }));
  // the books the web knows (data/libros.json) without any entry yet («El Tribunal de Iberia») are listed too
  const con = new Set([...by.values()].flatMap(x => Object.keys(x.abs)));
  const slugs = new Set([...con].map(ab => LIBROS.libros[ab].slug));
  Object.keys(LIBROS.libros).forEach(ab => {
    if (con.has(ab) || slugs.has(LIBROS.libros[ab].slug)) return;
    by.set('ab:' + ab, { libro: LIBROS.libros[ab].nombre, abs: { [ab]: 0 }, v: 0, d: 0, desc: 0, es: 0 });
  });
  const ORD = ['Completo', 'En curso', 'Pendiente', 'Sin libro en castellano', 'Sin entradas'];
  return [...by.values()].map(x => {
    const ab = Object.keys(x.abs).sort((a, b) => x.abs[b] - x.abs[a])[0] || '', bk = LIBROS.libros[ab] || null;
    const n = x.v + x.d, esPdf = !!(bk && bk.es);
    const estado = !n ? 'Sin entradas' : x.desc >= n ? 'Completo' : x.desc ? 'En curso' : esPdf ? 'Pendiente' : 'Sin libro en castellano';
    return Object.assign(x, { ab: ab, bk: bk, n: n, esPdf: esPdf, estado: estado, nombre: (bk && bk.nombre) || x.libro });
  }).sort((a, b) => ORD.indexOf(a.estado) - ORD.indexOf(b.estado) || (b.n && b.desc / b.n) - (a.n && a.desc / a.n) || b.n - a.n);
}
function masterLibros() {
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-lib-h' });
  sec.appendChild(h('h2', { class: 'm-h', id: 'm-lib-h' }, ['Virtudes y defectos por libro', h('span', { class: 'vtag', text: 'Solo desarrolladores' })]));
  sec.appendChild(h('p', { class: 'doc-blurb', html: 'Lo que tiene ya el <a class="lnk" href="#virtudes-defectos">compendio de virtudes y defectos</a> de cada libro: el texto completo del libro (columna «Descripción»), y el enlace a la página del PDF en castellano. Un libro está completo cuando todas sus entradas tienen el texto del libro.' }));
  const L = librosEstado();
  if (!L.length) { sec.appendChild(h('p', { class: 'note', text: 'No se ha podido leer el compendio de virtudes y defectos.' })); return sec; }
  const tot = L.reduce((s, x) => ({ n: s.n + x.n, desc: s.desc + x.desc }), { n: 0, desc: 0 });
  const cnt = e => L.filter(x => x.estado === e).length;
  sec.appendChild(h('div', { class: 'lib-sum' }, [
    ['Libros', String(L.length)], ['Completos', String(cnt('Completo'))], ['En curso', String(cnt('En curso'))],
    ['Entradas con texto', tot.desc + ' de ' + tot.n + ' (' + Math.round(100 * tot.desc / tot.n) + ' %)']].map(([l, v]) => h('div', null, [h('span', { class: 'l', text: l }), h('b', { text: v })]))));
  const bar = (a, n) => h('span', { class: 'lib-bar', role: 'img', 'aria-label': a + ' de ' + n }, [h('span', { class: 'lib-bar-t' }, h('i', { style: 'width:' + (n ? Math.round(100 * a / n) : 0) + '%' })), h('span', { class: 'lib-bar-n', text: a + '/' + n })]);
  const pdf = (href, t, title) => h('a', { class: 'ref-a' + (t === 'ES' ? ' ref-es' : ''), href: href, target: '_blank', rel: 'noopener', title: title, text: t });
  const tb = h('tbody');
  L.forEach(x => {
    const links = h('span', { class: 'lib-pdf' }, [x.bk && x.bk.en ? pdf(x.bk.en, 'EN', 'Abrir el PDF en inglés') : null, x.esPdf ? pdf(x.bk.es, 'ES', 'Abrir el PDF en castellano') : null]);
    tb.appendChild(h('tr', null, [
      h('td', { class: 'lib-n' }, [h('b', { text: x.nombre }), h('small', { text: [x.ab, x.nombre !== x.libro ? x.libro : ''].filter(Boolean).join(' · ') }), links]),
      h('td', { class: 'num', text: String(x.v) }),
      h('td', { class: 'num', text: String(x.d) }),
      h('td', null, x.n ? bar(x.desc, x.n) : h('span', { class: 'xt', text: 'Aún no hay entradas en el compendio' })),
      h('td', null, x.esPdf ? bar(x.es, x.n) : h('span', { class: 'xt', text: 'Sin PDF' })),
      h('td', null, h('span', { class: 'vtag lib-st' + (x.estado === 'Completo' ? ' ok' : x.estado === 'En curso' ? ' warn' : ''), text: x.estado }))]));
  });
  sec.appendChild(h('div', { class: 'tw' }, h('table', { class: 'mini lib-t' }, [
    h('thead', null, h('tr', null, ['Libro', 'Virtudes', 'Defectos', 'Texto del libro', 'Página en castellano', 'Estado'].map(t => h('th', { scope: 'col', text: t })))), tb])));
  return sec;
}

/* ---------- the rules' formulas of every book (data/formulas.json, made by herramientas/formulas_libros.py from the PDFs):
   by topic, each with the books and pages where it is; a page opens the book's PDF there when the web has that PDF.
   The label shows the printed page when the book numbers them; the link goes to the PDF's own page. */
let FORMULAS = null;
const cargarFormulas = () => FORMULAS || (FORMULAS = fetch('data/formulas.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .catch(e => { FORMULAS = null; throw e; }));
const sinAcentos = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function masterFormulas() {
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-fo-h' });
  sec.appendChild(h('h2', { class: 'm-h', id: 'm-fo-h', text: 'Fórmulas de los libros' }));
  sec.appendChild(h('p', { class: 'doc-blurb', text: 'Las fórmulas de reglas de todos los libros (los que hay en castellano, en su edición en castellano; el resto, en inglés), por tema. Cada una lleva el libro y la página: pulsa la página para abrir el PDF allí.' }));
  const q = h('input', { type: 'search', class: 'fo-q', placeholder: 'Buscar: penetración, aging, Total de Laboratorio…', 'aria-label': 'Buscar fórmulas' });
  const idi = h('select', { class: 'fo-idi', 'aria-label': 'Idioma de los libros' }, [['', 'Todos los libros'], ['es', 'En castellano'], ['en', 'En inglés']].map(([v, t]) => h('option', { value: v, text: t })));
  const n = h('span', { class: 'fo-n', 'aria-live': 'polite' });
  sec.appendChild(h('div', { class: 'fo-bar' }, [q, idi, n]));
  const nav = h('nav', { class: 'fo-nav', 'aria-label': 'Temas' });
  const box = h('div', { class: 'fo-box' }, h('p', { class: 'note', text: 'Cargando las fórmulas…' }));
  sec.appendChild(nav); sec.appendChild(box);
  cargarFormulas().then(D => {
    D.f.forEach(f => { f._k = sinAcentos(f.n + ' ' + f.f + ' ' + f.refs.map(r => r[0] + ' ' + ((D.libros[r[0]] || {}).t || '')).join(' ')); });
    const ref = r => {
      const [ab, pdfPag, imp] = r, bk = LIBROS.libros[ab], info = D.libros[ab] || { t: ab, idi: 'en' };
      const url = bk && (info.idi === 'es' ? bk.es : bk.en);
      const pg = imp != null ? imp : pdfPag;
      const tit = info.t + ', página ' + pg + (pg !== pdfPag ? ' (' + pdfPag + ' del PDF)' : '');
      const kids = [h('b', { text: ab }), ' p. ' + pg];
      return url ? h('a', { class: 'fo-ref', href: url + '#page=' + pdfPag, target: '_blank', rel: 'noopener', title: 'Abrir «' + tit + '»' }, kids)
        : h('span', { class: 'fo-ref', title: tit + ' (este PDF no está en la web)' }, kids);
    };
    const draw = () => {
      const t = sinAcentos(q.value.trim()), lang = idi.value;
      const ok = f => (!lang || f.idi === lang) && (!t || t.split(/\s+/).every(w => f._k.includes(w)));
      box.innerHTML = ''; nav.innerHTML = '';
      let total = 0;
      D.temas.forEach(([k, titulo]) => {
        const fs = D.f.filter(f => f.tema === k && ok(f)).sort((a, b) => a.n.localeCompare(b.n, 'es', { sensitivity: 'base' }));
        if (!fs.length) return;
        total += fs.length;
        nav.appendChild(h('a', { href: '#master--formulas', onclick: e => { e.preventDefault(); document.getElementById('fo-' + k).scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, [titulo, h('small', { text: ' ' + fs.length })]));
        box.appendChild(h('section', { class: 'fo-tema', id: 'fo-' + k }, [
          h('h3', { class: 'fo-th' }, [titulo, h('span', { class: 'fo-c', text: fs.length + (fs.length === 1 ? ' fórmula' : ' fórmulas') })]),
          h('ul', { class: 'fo-l' }, fs.map(f => h('li', { class: 'fo-i', lang: f.idi }, [
            h('span', { class: 'fo-nm', text: f.n }),
            h('span', { class: 'fo-ex', html: esc(f.f).replace(/(\s)([+×÷–−\-\/x=]|vs\.?|contra|versus)(?=\s)/g, '$1<i>$2</i>') }),
            h('span', { class: 'fo-refs' }, f.refs.map(ref))])))]));
      });
      n.textContent = total + (total === 1 ? ' fórmula' : ' fórmulas');
      if (!total) box.appendChild(h('p', { class: 'note', text: 'Ninguna fórmula con eso.' }));
    };
    let tm = null;
    q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(draw, 150); });
    idi.addEventListener('change', draw);
    draw();
  }).catch(() => { box.innerHTML = ''; box.appendChild(h('p', { class: 'note', text: 'No se han podido cargar las fórmulas (data/formulas.json).' })); });
  return sec;
}

/* ---------- the scene aura */
function masterAura() {
  let lugar_ = null;
  const now = auraNow();
  const raw = (S.estado && S.estado.escena) || null;   // the master edits what he set (the first aura), not the one that prevails now
  // the form follows the scene when it changes somewhere else (a place of a game, another master)
  const firma = JSON.stringify(raw);
  if (MST.tipo == null || MST.firma !== firma) { MST.firma = firma; MST.tipo = raw && now.escena ? raw.tipo : now.tipo; MST.nivel = raw && now.escena ? Number(raw.nivel) : now.nivel; MST.lugar = now.escena ? now.lugar : ''; const rv = raw && raw.rival; MST.rTipo = rv ? rv.tipo : ''; MST.rNivel = rv ? numv(rv.nivel) : 1; MST.prev = rv && rv.prevalece ? rv.prevalece : 'auto'; }
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-aura-h' });
  sec.appendChild(h('h2', { class: 'm-h', id: 'm-aura-h', text: 'Aura de la escena' }));
  const nowP = h('p', { class: 'm-now' });
  const modNow = realmMod(now.tipo, now.nivel, 'magica');
  nowP.appendChild(h('span', { class: 'fl', text: 'Ahora en la saga' }));
  nowP.appendChild(h('span', { text: (now.escena ? (now.lugar || 'Escena') : 'Alianza') + ': aura ' + auraTxt(now.tipo, now.nivel) + (now.doble ? ' (prevalece sobre la ' + auraTxt(now.otra.tipo, now.otra.nivel) + ')' : '') + ' → magia hermética ' + sgn(modNow) }));
  sec.appendChild(nowP);
  // the players do not know which aura it is until it is revealed (rules.js, auraOculta)
  const vista = auraRevelada();
  const revela = h('button', { type: 'button', class: 'btn' + (vista ? ' ghost' : ''), id: 'm-revela' }, vista ? 'Ocultar el aura a los jugadores' : 'Revelar el aura a los jugadores');
  revela.addEventListener('click', async () => {
    revela.disabled = true;
    await writeEstado(() => ({ auraVista: auraVistaCon(!vista) }), vista ? 'Los jugadores ya no ven el aura' : 'Aura revelada a los jugadores: ' + auraTxt(now.tipo, now.nivel));
    revela.disabled = false;
  });
  sec.appendChild(h('div', { class: 'actions' }, [h('span', { class: 'fh', text: vista ? 'Los jugadores ven esta aura en sus fichas.' : 'Los jugadores no saben qué aura es: en sus fichas sale «?».' }), canWrite() ? revela : null]));

  const segs = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Tipo de aura' });
  AURA_TIPOS.forEach(([k, t]) => segs.appendChild(h('button', { type: 'button', class: 'seg', 'data-t': k, onclick: () => { MST.tipo = k; draw(); } }, [iconoReino(k), t])));
  const nivel = h('input', { type: 'number', id: 'm-nivel', min: '0', max: '10', step: '1', inputmode: 'numeric', value: String(MST.nivel) });
  nivel.addEventListener('input', () => { const n = parseInt(nivel.value, 10); MST.nivel = isFinite(n) ? Math.max(0, Math.min(10, n)) : 0; draw(); });
  const lugar = lugar_ = h('input', { type: 'text', id: 'm-lugar', value: MST.lugar || '', placeholder: 'Por ejemplo, la iglesia de Boltaña', autocomplete: 'off' });
  lugar.addEventListener('input', () => { MST.lugar = lugar.value; });
  const rSegs = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Reino del segundo poder' });
  [['', 'Ninguno']].concat(AURA_TIPOS).forEach(([k, t]) => rSegs.appendChild(h('button', { type: 'button', class: 'seg', 'data-r': k, onclick: () => { MST.rTipo = k; draw(); } }, [iconoReino(k), t])));
  const rNivel = h('input', { type: 'number', min: '0', max: '10', step: '1', inputmode: 'numeric', value: String(MST.rNivel), 'aria-label': 'Nivel del segundo reino' });
  rNivel.addEventListener('input', () => { const n = parseInt(rNivel.value, 10); MST.rNivel = isFinite(n) ? Math.max(0, Math.min(10, n)) : 0; draw(); });
  const prev = h('select', { 'aria-label': 'Cuál prevalece' }, [['auto', 'La más fuerte'], ['a', 'La primera (la de arriba)'], ['b', 'La segunda']].map(([v, t]) => h('option', { value: v, text: t, selected: MST.prev === v ? '' : null })));
  prev.addEventListener('change', () => { MST.prev = prev.value; draw(); });
  sec.appendChild(h('div', { class: 'm-form' }, [
    field('Reino del aura', segs),
    h('div', { class: 'fld-row m-row' }, [field('Nivel (0 a 10)', nivel), field('Lugar', lugar, 'Opcional: sale en las fichas.')]),
    field('Otro reino sobre el mismo lugar', rSegs, 'Dos reinos pueden influir en un lugar, pero solo prevalece uno a la vez: el más fuerte, o el que tú digas (por la noche, en las fiestas paganas…).'),
    h('div', { class: 'fld-row m-row' }, [field('Nivel del segundo reino', rNivel), field('Prevalece', prev)])]));

  const eff = h('div', { class: 'm-eff' });
  sec.appendChild(eff);
  const apply = h('button', { type: 'button', class: 'btn', id: 'm-apply' }, 'Aplicar a la saga');
  apply.addEventListener('click', async () => {
    apply.disabled = true;
    const esc0 = { tipo: MST.tipo, nivel: MST.nivel, lugar: String(MST.lugar || '').trim() };
    if (MST.rTipo && MST.rTipo !== MST.tipo) esc0.rival = { tipo: MST.rTipo, nivel: MST.rNivel, prevalece: MST.prev };
    await writeEstado({ escena: esc0 }, 'Aura de la escena: ' + (esc0.lugar ? esc0.lugar + ', ' : '') + auraTxt(esc0.tipo, esc0.nivel));
    apply.disabled = false;
  });
  const back = h('button', { type: 'button', class: 'btn ghost', id: 'm-back' }, 'Volver a la alianza');
  back.addEventListener('click', async () => {
    back.disabled = true;
    if (await writeEstado({ escena: null }, 'De vuelta en la alianza: aura ' + auraTxt('magica', sagaAura()))) { MST.tipo = 'magica'; MST.nivel = sagaAura(); MST.lugar = ''; MST.rTipo = ''; }
    back.disabled = false;
  });
  const keep = h('button', { type: 'button', class: 'btn ghost', id: 'm-keep' }, 'Guardar lugar');
  keep.addEventListener('click', async () => {
    const n = String(MST.lugar || '').trim();
    if (!n) { falta(lugar, 'Escribe el nombre del lugar para guardarlo.'); return; }
    const list = lugaresOf().filter(x => tkey(x.n) !== tkey(n)).concat([Object.assign({ n: n, tipo: MST.tipo, nivel: MST.nivel }, MST.rTipo && MST.rTipo !== MST.tipo ? { rival: { tipo: MST.rTipo, nivel: MST.rNivel, prevalece: MST.prev } } : {})]);
    keep.disabled = true;
    await writeEstado({ lugares: list }, 'Lugar guardado: ' + n);
    keep.disabled = false;
  });
  sec.appendChild(h('div', { class: 'actions' }, canWrite() ? [apply, back, keep] : [h('p', { class: 'note', text: 'Sin permiso para guardar: los cambios solo se ven aquí.' })]));

  const places = lugaresOf();
  if (places.length) {
    const box = h('div', { class: 'm-places', role: 'list', 'aria-label': 'Lugares guardados' });
    places.forEach((x, i) => {
      const go = h('button', { type: 'button', class: 'chip m-place', title: 'Usar este lugar', onclick: () => { MST.tipo = x.tipo; MST.nivel = numv(x.nivel); MST.lugar = x.n; MST.rTipo = x.rival ? x.rival.tipo : ''; MST.rNivel = x.rival ? numv(x.rival.nivel) : 1; MST.prev = x.rival && x.rival.prevalece || 'auto'; rNivel.value = String(MST.rNivel); prev.value = MST.prev; nivel.value = String(MST.nivel); lugar.value = x.n; draw(); } },
        [document.createTextNode(x.n + ' '), h('small', { text: auraTxt(x.tipo, numv(x.nivel)) })]);
      const del = canWrite() ? h('button', { type: 'button', class: 'x m-del', 'aria-label': 'Quitar ' + x.n, title: 'Quitar', onclick: async () => {
        await writeEstado({ lugares: places.filter((_, j) => j !== i) }, 'Lugar quitado: ' + x.n);
      } }, '×') : null;
      box.appendChild(h('span', { class: 'm-pl', role: 'listitem' }, [go, del]));
    });
    sec.appendChild(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Lugares guardados' }), box]));
  }
  sec.appendChild(auraReferencia((tipo, n, lugar) => { MST.tipo = tipo; MST.nivel = n; MST.lugar = lugar; MST.rTipo = ''; nivel.value = String(n); lugar_.value = lugar; draw(); }));
  sec.appendChild(h('p', { class: 'note', html: 'Tabla de interacción de reinos de <i>Ars Magica</i> 5ª ed., cap. 12 (Reinos): el modificador se suma a los totales de lanzamiento; los medios se redondean hacia arriba. En un aura de otro reino se tira un dado de pifia más por cada punto de aura. El laboratorio usa el aura de la alianza (' + esc(auraTxt('magica', sagaAura())) + ').' }));

  function draw() {
    segs.querySelectorAll('.seg').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === MST.tipo ? 'true' : 'false'));
    rSegs.querySelectorAll('.seg').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === (MST.rTipo || '') ? 'true' : 'false'));
    const dob = MST.rTipo && MST.rTipo !== MST.tipo, quien = !dob ? 'a' : MST.prev === 'a' || MST.prev === 'b' ? MST.prev : (MST.rNivel > MST.nivel ? 'b' : 'a');
    const ef = quien === 'b' ? { tipo: MST.rTipo, nivel: MST.rNivel } : { tipo: MST.tipo, nivel: MST.nivel };
    const m = realmMod(ef.tipo, ef.nivel, 'magica'), bd = botchDice(ef.tipo, ef.nivel, 'magica');
    eff.innerHTML = '';
    eff.appendChild(R.stats({ items: [
      { l: 'Magia hermética', v: sgn(m), s: 'a los totales de lanzamiento' },
      { l: 'Dados de pifia', v: bd ? '+' + bd : '0', s: bd ? 'más al lanzar en esta aura' : 'sin dados extra' }] }));
    eff.appendChild(R.grid({ _k: 'm-realms', cls: 'narrow', head: ['Poder de reino', 'Modificador', 'Dados de pifia'], fcl: true,
      body: AURA_TIPOS.map(([k]) => [REALM_POW[k], sgn(realmMod(ef.tipo, ef.nivel, k)), String(botchDice(ef.tipo, ef.nivel, k) || '—')]) }));
    if (dob) eff.appendChild(h('p', { class: 'fh', text: 'Prevalece el aura ' + auraTxt(ef.tipo, ef.nivel) + '; la otra no se aplica.' }));
    if (MST.redraw) MST.redraw();
  }
  MST.drawAura = draw;
  draw();
  return sec;
}
function lugaresOf() { const l = S.estado && S.estado.lugares; return Array.isArray(l) ? l.filter(x => x && String(x.n || '').trim() && AURA_X[x.tipo]) : []; }

/* ---------- a character's personality, virtues, flaws and spells */
function masterPjs() {
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-pj-h' });
  sec.appendChild(h('h2', { class: 'm-h', id: 'm-pj-h', text: 'Personajes' }));
  const all = pjsSorted(true);
  if (!all.length) { sec.appendChild(h('p', { class: 'note', text: 'Todavía no hay personajes en la saga.' })); return sec; }
  let cur = load(KEYP + 'master-pj') || all[0]._id;
  if (cur !== '*' && !S.pj[cur]) cur = all[0]._id;
  const s = h('select', { id: 'm-pj' });
  s.appendChild(h('option', { value: '*', selected: cur === '*' ? true : null }, 'Todos los personajes'));
  TIPOS.forEach(t => {
    const list = all.filter(p => (TIPOS.includes(p.tipo) ? p.tipo : 'Otro') === t);
    if (list.length) s.appendChild(h('optgroup', { label: TIPOS_PL[t] }, list.map(p => h('option', { value: p._id, selected: p._id === cur ? true : null }, p.nombre))));
  });
  const out = h('div', { class: 'm-pjs' });
  const draw = () => {
    out.innerHTML = '';
    const list = cur === '*' ? all : all.filter(p => p._id === cur);
    list.forEach(p => out.appendChild(masterCard(p, cur === '*')));
  };
  s.addEventListener('change', () => { cur = s.value; store(KEYP + 'master-pj', cur); draw(); });
  sec.appendChild(h('div', { class: 'm-pick' }, field('Personaje', s)));
  sec.appendChild(out);
  MST.redraw = draw;
  draw();
  return sec;
}
function masterCard(p, compact) {
  const id = p._id, c = calc(p, entriesOf(id));
  const [ca] = curSeason();
  const card = h('article', { class: 'm-card', 'aria-label': p.nombre });
  card.appendChild(h('div', { class: 'm-card-h' }, [retratoPj(p, 'mono'), h('div', { class: 'm-id' }, [
    h('a', { class: 'm-name', href: '#pj--' + id, text: p.nombre }),
    h('div', { class: 'xt', text: [p.tipo, p.casa, GENERO_TXT[p.genero] ? 'género ' + GENERO_TXT[p.genero] : '', edadTxt(ca, p.nacimiento), p.jugador ? 'juega ' + p.jugador : ''].filter(Boolean).join(' · ') })])]));
  // wounds and fatigue marked on the sheet: the master sees the malus at a glance
  const et = estadoTxt(p);
  if (et) card.appendChild(h('p', { class: 'm-her' + (estadoFisico(p).fuera ? ' out' : ''), text: et }));
  if (conConfianza(p)) card.appendChild(h('p', { class: 'm-conf' }, ['Confianza ' + puntuacion(p).v + ' · ' + puntosDe(p) + (puntosDe(p) === 1 ? ' Punto' : ' Puntos'), ' ', botonMenos(id)]));
  const fa = formaActiva(p);
  if (formasOf(p).length) card.appendChild(h('div', { class: 'actions m-forma' }, [fa ? h('span', { class: 'badge-cur forma-on', text: formaTxt(p) }) : null].concat(formaButtons(id, p))));
  const pers = (p.personalidad || []).filter(t => t && String(t.n || '').trim());
  card.appendChild(h('h3', { class: 'm-sub', text: 'Rasgos de personalidad' }));
  card.appendChild(pers.length ? h('div', { class: 'pers-chips' }, pers.map(t => h('span', { class: 'rep', text: t.n + ' ' + sgn(numv(t.v)) })))
    : h('p', { class: 'note', text: 'Sin rasgos anotados en la ficha.' }));
  [['Virtudes', p.virtudes], ['Defectos', p.defectos]].forEach(([t, l]) => {
    const L = (Array.isArray(l) ? l : []).filter(x => x && String(x.n || '').trim());
    const pts = L.reduce((s, x) => s + (x.valor === 'Mayor' ? 3 : x.valor === 'Menor' ? 1 : 0), 0);
    card.appendChild(h('h3', { class: 'm-sub', text: t + (L.length ? ' · ' + L.length + ' (' + pts + ' puntos)' : '') }));
    if (L.length) card.appendChild(vdTreeCards(p, t === 'Virtudes' ? 'virtud' : 'defecto'));
    else card.appendChild(h('p', { class: 'note', text: 'Ninguno.' }));
  });
  if (fa && (fa.virtudes || []).concat(fa.defectos || []).length) {
    card.appendChild(h('h3', { class: 'm-sub', text: delAnimal(fa).replace(/^d/, 'D') + ', mientras está transformado' }));
    card.appendChild(vdCards((fa.virtudes || []).concat(fa.defectos || []), x => (fa.defectos || []).includes(x) ? 'defecto' : 'virtud', p.genero));
  }
  const sp = (p.hechizos || []).filter(x => x && String(x.n || '').trim());
  if (sp.length) {
    // the aura as this magus's magic takes it (Magia Sagrada, Verdadera Comprensión de los Reinos)
    const ma = magiaAura(p, c, { tipo: MST.tipo, nivel: MST.nivel }), m = ma.mod, cer = ceremonialOn() && canCeremony(c);
    const muerto = estadoFisico(p).muerto;
    const rows = sp.map(x => {
      const tot = muerto ? null : spellTotal(p, c, x, m, cer), lv = toNum(x.nivel);
      return { x: x, r: [x.n, [x.tec, x.forma].filter(Boolean).map(a => ABBR[artOf(a)] || a).join(''), x.nivel != null ? String(x.nivel) : '', muerto ? '—' : tot == null ? '' : String(tot),
        tot == null || !isFinite(lv) ? '' : sgn(tot - lv)] };
    }).sort((a, b) => { // highest total first; spells without a total (unknown Art) last
      const x = toNum(a.r[3]), y = toNum(b.r[3]), fx = isFinite(x), fy = isFinite(y);
      return fx && fy ? y - x : fx ? -1 : fy ? 1 : 0;
    });
    const body = rows.map(o => o.r);
    const wrap = h('details', { class: 'm-spells', open: compact ? null : true });
    wrap.appendChild(h('summary', null, [h('span', { class: 'm-sub', text: 'Hechizos con el aura elegida · ' + sp.length }), h('small', { text: magiaAuraTxt(ma) })]));
    wrap.appendChild(ceremonyToggle(c, refocusCer));
    const imp = impioToggle(p, refocusCer);
    if (imp) wrap.appendChild(imp);
    wrap.appendChild(R.grid({ _k: 'm-sp-' + id, head: ['Hechizo', 'Arte', 'Nivel', 'Lanzamiento', 'Margen'], body: body, fcl: true, info: i => spellInfo(id, (p.hechizos || []).indexOf(rows[i].x)) }));
    wrap.appendChild(h('p', { class: 'note', text: 'Lanzamiento: Técnica + Forma (con sus Mañas) + ' + castCarTxt() + ' + aura' + (sp.some(x => numv(x.maestria) > 0) ? ' + maestría' : '') + (malusOf(p) ? ' + malus por heridas y fatiga (' + sgn(malusOf(p)) + ')' : '') + (cer ? ' + Artes Liberales + Filosofía (ceremonial, 15 min por magnitud)' : sp.some(isRitual) ? '; los rituales suman además Artes Liberales + Filosofía' : '') + ', sin dado. Margen: lanzamiento menos nivel; con el dado, si llega a 0 el hechizo sale sin fatiga, y hasta −10 sale gastando un nivel de fatiga.' }));
    card.appendChild(wrap);
  }
  return card;
}

/* ================================================================== PANTALLA DEL MÁSTER · LA SAGA EN LA WEB
   The saga's members, who plays each character (and deleting one), a backup copy and importing one. */
function masterWeb() {
  const W = window.EM_WEB;
  const sec = h('section', { class: 'm-sec m-web', 'aria-labelledby': 'm-web-h' }, [h('h2', { class: 'm-h', id: 'm-web-h', text: 'Miembros y copias de seguridad' })]);
  const s = W.saga;
  sec.appendChild(h('p', { class: 'doc-blurb', text: 'Los datos de la ' + s.nombre + ' se guardan en la base de datos de la web.' }));

  // members: who is in the saga and with which role (the master adds people by their username)
  const lista = h('div', { class: 'members' });
  const avatarMini = (m, px) => {
    const a = h('span', { class: 'avatar', style: 'width:' + px + 'px;height:' + px + 'px;font-size:' + Math.round(px * 0.42) + 'px', 'aria-hidden': 'true' });
    if (m.avatar) a.appendChild(h('img', { src: m.avatar, alt: '' })); else a.textContent = String(m.nombre || m.usuario).slice(0, 1).toUpperCase();
    return a;
  };
  const yo = W.user ? W.user.usuario : null;
  let miembros = [];
  function pintaMiembros() {
    lista.innerHTML = '';
    miembros.forEach(m => {
      const rol = h('select', { 'aria-label': 'Rol de ' + m.nombre }, [h('option', { value: 'master', text: 'Máster' }), h('option', { value: 'jugador', text: 'Jugador' })]);
      rol.value = m.rol;
      rol.addEventListener('change', async () => {
        try { miembros = (await W.api('cambiarRol', { usuario: m.usuario, rol: rol.value })).miembros; toast(m.nombre + ' ahora es ' + (rol.value === 'master' ? 'máster' : 'jugador') + '.'); }
        catch (e) { toast(e.message || 'No se ha podido cambiar el rol.'); }
        pintaMiembros(); pintaAsignar();
      });
      const quitar = confirmButton('Quitar', 'Pulsa otra vez para quitar', async () => {
        try { miembros = (await W.api('quitarMiembro', { usuario: m.usuario })).miembros; toast(m.nombre + ' ya no está en la saga.'); }
        catch (e) { toast(e.message || 'No se ha podido quitar.'); }
        pintaMiembros(); pintaAsignar();
      });
      lista.appendChild(h('div', { class: 'member' }, [avatarMini(m, 36),
        h('div', { class: 'member-t' }, [h('b', { text: m.nombre + (m.usuario === yo ? ' (tú)' : '') }), h('small', { text: '@' + m.usuario })]), rol, quitar]));
    });
    if (!miembros.length) lista.appendChild(h('p', { class: 'note', text: 'Cargando los miembros…' }));
  }
  const nuevo = h('input', { type: 'text', id: 'm-nuevo', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'none', placeholder: 'usuario' });
  const nuevoRol = h('select', { id: 'm-nuevo-rol', 'aria-label': 'Rol' }, [h('option', { value: 'jugador', text: 'Jugador' }), h('option', { value: 'master', text: 'Máster' })]);
  const add = h('button', { type: 'button', class: 'btn' }, 'Añadir a la saga');
  add.addEventListener('click', async () => {
    const u = nuevo.value.trim().replace(/^@/, '');
    if (!u) { falta(nuevo, 'Escribe el usuario de quien quieras añadir.'); return; }
    add.disabled = true;
    try { miembros = (await W.api('anadirMiembro', { usuario: u, rol: nuevoRol.value })).miembros; nuevo.value = ''; toast('Añadido a la saga.'); pintaMiembros(); pintaAsignar(); }
    catch (e) { toast(e.message || 'No se ha podido añadir.'); }
    add.disabled = false;
  });
  // the invitation: a link (and its code) that lets a player in with their own account, without the master doing anything
  const inv = h('div', { class: 'm-inv' });
  let codigo = null;
  const conGuion = c => c.slice(0, 4) + '-' + c.slice(4);
  const enlace = () => location.origin + location.pathname + '#unirse=' + conGuion(codigo);
  async function copiar(texto, ok) {
    try { await navigator.clipboard.writeText(texto); toast(ok); return; } catch (e) { /* no clipboard API (an address without https): the old way */ }
    const t = h('textarea', { readonly: '', 'aria-hidden': 'true', style: 'position:fixed;top:0;left:-9999px' });
    t.value = texto;
    document.body.appendChild(t);
    t.select();
    let hecho = false;
    try { hecho = document.execCommand('copy'); } catch (e) { hecho = false; }
    t.remove();
    toast(hecho ? ok : 'No he podido copiarlo: selecciónalo y cópialo a mano.');
  }
  const cambiar = confirmButton('Cambiar el código', 'Pulsa otra vez: el actual dejará de valer', async () => {
    try { codigo = (await W.api('nuevaInvitacion')).codigo; pintaInv(); toast('Código cambiado: el anterior y su enlace ya no valen.'); }
    catch (e) { toast(e.message || 'No se ha podido cambiar el código.'); }
  });
  function pintaInv() {
    inv.innerHTML = '';
    if (!codigo) { inv.appendChild(h('p', { class: 'note', text: 'Cargando el código de invitación…' })); return; }
    inv.appendChild(h('div', { class: 'm-inv-cod' }, [h('span', { class: 'm-inv-l', text: 'Código de invitación' }), h('code', { text: conGuion(codigo) })]));
    inv.appendChild(h('p', { class: 'm-inv-url' }, h('code', { text: enlace() })));
    inv.appendChild(h('div', { class: 'actions' }, [
      h('button', { type: 'button', class: 'btn', onclick: () => copiar(enlace(), 'Enlace copiado: mándaselo a tus jugadores.') }, 'Copiar el enlace'),
      h('button', { type: 'button', class: 'btn ghost', onclick: () => copiar(conGuion(codigo), 'Código copiado.') }, 'Copiar el código'), cambiar]));
  }
  sec.appendChild(h('h3', { class: 'm-sub', text: 'Quién está en la saga' }));
  sec.appendChild(h('p', { class: 'note', text: 'Cada persona entra con su cuenta. Para que alguien juegue en la saga, mándale el enlace de invitación (o el código): al abrirlo entra con su cuenta, o se crea una, y queda dentro como jugador. Si el código llega a quien no debe, cámbialo y el anterior deja de valer. También puedes añadir a alguien tú, con su usuario. Un máster puede cambiar los roles y quitar a cualquiera; la saga siempre necesita al menos un máster.' }));
  sec.appendChild(inv);
  pintaInv();
  W.api('invitacion').then(r => { codigo = r.codigo; pintaInv(); }, e => { inv.innerHTML = ''; inv.appendChild(h('p', { class: 'note', text: e.message || 'No se ha podido cargar el código de invitación.' })); });
  sec.appendChild(lista);
  sec.appendChild(h('div', { class: 'fld-row fx' }, [field('Usuario', nuevo, null, 'req'), field('Rol', nuevoRol)]));
  sec.appendChild(h('div', { class: 'actions' }, [add]));

  // characters and their players: whose each character is (it appears in that account's «Mis creaciones»)
  const asig = h('div', { class: 'members' });
  let autores = {};
  function pintaAsignar() {
    asig.innerHTML = '';
    const pjs = pjsSorted(true);
    if (!pjs.length) { asig.appendChild(h('p', { class: 'note', text: 'Todavía no hay personajes.' })); return; }
    pjs.forEach(p => {
      const s = h('select', { 'aria-label': 'Jugador de ' + p.nombre }, [h('option', { value: '', text: 'De nadie' })].concat(miembros.map(m => h('option', { value: m.usuario, text: m.nombre + ' (@' + m.usuario + ')' }))));
      s.value = autores['personajes/' + p._id] || '';
      s.addEventListener('change', async () => {
        try { await W.api('asignar', { ruta: 'personajes/' + p._id, usuario: s.value || null }); autores['personajes/' + p._id] = s.value; toast(s.value ? p.nombre + ' asignado.' : p.nombre + ' ya no es de nadie.'); }
        catch (e) { toast(e.message || 'No se ha podido asignar.'); s.value = autores['personajes/' + p._id] || ''; }
      });
      const n = entriesOf(p._id).filter(e => !e.paquete).length;
      const borrar = confirmButton('Borrar', 'Pulsa otra vez para borrar', async () => { if (await borrarPj(p._id)) { pintaAsignar(); refrescaBorradas(); } });
      asig.appendChild(h('div', { class: 'member pj-row' }, [h('div', { class: 'member-t' }, [h('b', { text: p.nombre }),
        h('small', { text: [p.tipo, p.porElegir === true && p.publicado === false ? 'por elegir' : '', p.jugador ? 'jugador: ' + p.jugador : '', n ? (n === 1 ? '1 estación' : n + ' estaciones') : ''].filter(Boolean).join(' · ') })]), s, borrar]));
    });
  }
  sec.appendChild(h('h3', { class: 'm-sub', text: 'Personajes y jugadores' }));
  sec.appendChild(h('p', { class: 'note', text: 'Elige de quién es cada personaje: aparecerá en «Mis creaciones» de esa cuenta, junto con sus hechizos. Lo que cada uno crea desde ahora queda a su nombre sin hacer nada.' }));
  sec.appendChild(h('p', { class: 'note', text: '«Borrar» quita el personaje de la saga con sus estaciones y su retrato, y deja libre su laboratorio; los movimientos de vis y de tesorería se quedan. No se puede deshacer: si dudas, descarga antes una copia (abajo, en «Copia de seguridad»).' }));
  sec.appendChild(asig);
  pintaMiembros(); pintaAsignar();
  Promise.all([W.api('miembros'), W.api('autores')]).then(([m, a]) => { miembros = m.miembros; autores = a.autores || {}; pintaMiembros(); pintaAsignar(); },
    e => { lista.innerHTML = ''; lista.appendChild(h('p', { class: 'note', text: e.message || 'No se han podido cargar los miembros.' })); });

  // backup
  const down = h('button', { type: 'button', class: 'btn ghost' }, 'Descargar una copia');
  down.addEventListener('click', async () => {
    down.disabled = true;
    try {
      const r = await W.api('exportar');
      const blob = new Blob([JSON.stringify(r, null, 1)], { type: 'application/json' });
      const a = h('a', { href: URL.createObjectURL(blob), download: tkey(s.nombre) + '-' + new Date().toISOString().slice(0, 10) + '.json' });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      const hojas = r.archivo && Array.isArray(r.archivo.docs) ? r.archivo.docs.length : 0;
      toast('Copia descargada: ' + Object.keys(r.docs || {}).length + ' documentos' + (hojas ? ' y ' + hojas + (hojas === 1 ? ' hoja de cálculo' : ' hojas de cálculo') : '') + '.');
    } catch (e) { toast(e.message || 'No se ha podido descargar la copia.'); }
    down.disabled = false;
  });
  const file = h('input', { type: 'file', accept: 'application/json,.json', id: 'm-imp', hidden: true });
  const repl = h('input', { type: 'checkbox', id: 'm-repl' });
  const up = h('button', { type: 'button', class: 'btn ghost', onclick: () => file.click() }, 'Importar una copia');
  file.addEventListener('change', async () => {
    const f = file.files && file.files[0];
    file.value = '';
    if (!f) return;
    let d;
    try { d = JSON.parse(await f.text()); } catch (e) { toast('Ese archivo no es una copia de la saga.'); return; }
    if (!d || typeof d.docs !== 'object') { toast('Ese archivo no es una copia de la saga.'); return; }
    toast('Importando…');
    try {
      const r = await W.api('importar', { docs: d.docs, archivo: d.archivo || null, reemplazar: repl.checked });
      await W.refresh();
      toast('Importados ' + r.n + ' documentos.' + (d.archivo ? ' Recarga la página para ver las hojas de Excel.' : ''));
    } catch (e) { toast(e.message || 'No se ha podido importar.'); }
  });
  sec.appendChild(h('h3', { class: 'm-sub', text: 'Copia de seguridad' }));
  sec.appendChild(h('p', { class: 'note', text: 'Una copia de todos los personajes, estaciones y movimientos en un archivo, con las hojas de cálculo de la saga si las tiene. Importarla junta su contenido con el de la saga (las hojas que traiga sustituyen a las que hay); marca la casilla para sustituir todo lo demás.' }));
  sec.appendChild(h('div', { class: 'actions' }, [down, up, file, h('label', { class: 'chk', for: 'm-repl' }, [repl, h('span', { text: 'Sustituir lo que hay' })])]));
  sec.appendChild(copiasSec());     // the ones the server keeps (saga/copias.js)
  sec.appendChild(borradasSec());   // deleted sheets (saga/historial.js)
  // the images that nothing names (left over from an import or a save that failed halfway): found by the server, and deleted after asking
  const imgBox = h('div', { class: 'actions' });
  const mb = n => (n / 1048576).toLocaleString('es', { maximumFractionDigits: 1 }) + ' MB';
  const buscaImg = h('button', { type: 'button', class: 'btn ghost', onclick: async () => {
    buscaImg.disabled = true;
    let r;
    try { r = await W.api('imagenesSueltas'); } catch (e) { toast(e.message || 'No se ha podido buscar.'); buscaImg.disabled = false; return; }
    buscaImg.disabled = false;
    if (!r.n) { imgBox.replaceChildren(buscaImg, h('span', { class: 'fh', text: 'No hay ninguna imagen sin usar.' })); return; }
    imgBox.replaceChildren(buscaImg, h('span', { text: (r.n === 1 ? 'Hay 1 imagen' : 'Hay ' + r.n + ' imágenes') + ' sin usar (' + mb(r.bytes) + ').' }),
      confirmButton(r.n === 1 ? 'Borrar la imagen' : 'Borrar las ' + r.n + ' imágenes', 'Pulsa otra vez para borrar', async () => {
        try { const x = await W.api('imagenesSueltas', { borrar: true }); await W.refresh(); toast(x.n === 1 ? 'Borrada 1 imagen sin usar.' : 'Borradas ' + x.n + ' imágenes sin usar.'); imgBox.replaceChildren(buscaImg); }
        catch (e) { toast(e.message || 'No se han podido borrar.'); }
      }));
  } }, 'Buscar imágenes sin usar');
  imgBox.appendChild(buscaImg);
  sec.appendChild(h('h3', { class: 'm-sub', text: 'Imágenes sin usar' }));
  sec.appendChild(h('p', { class: 'note', text: 'Las imágenes que ya no usa ningún personaje, entrada de la crónica, laboratorio ni nada de la saga, subidas hace más de una hora. Se borran para siempre: «Deshacer» ya no las trae de vuelta.' }));
  sec.appendChild(imgBox);
  sec.appendChild(h('h3', { class: 'm-sub', text: 'Eliminar la saga' }));
  sec.appendChild(h('p', { class: 'note', text: 'Borra la saga entera, para siempre, con todo lo que contiene. Antes de hacerlo, descarga una copia.' }));
  sec.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn danger', onclick: () => eliminarSaga(W, s) }, 'Eliminar la saga…')]));
  return sec;
}

/* what the saga holds, by class of document (the first part of its path in the database) */
const CLASES = { personajes: ['personaje', 'personajes'], avance: ['reparto de estación', 'repartos de estación'], vis: ['movimiento de vis', 'movimientos de vis'], tesoreria: ['movimiento de tesorería', 'movimientos de tesorería'],
  retratos: ['retrato e imagen', 'retratos e imágenes'], virtudes: ['virtud o defecto propio', 'virtudes y defectos propios'], textos: ['texto de la biblioteca', 'textos de la biblioteca'], libros: ['libro', 'libros'], armeria: ['objeto de la armería', 'objetos de la armería'],
  cronica: ['entrada de la crónica', 'entradas de la crónica'], alianzas: ['alianza', 'alianzas'], laboratorios: ['laboratorio', 'laboratorios'], partidas: ['partida de la galería', 'partidas de la galería'], pnotas: ['nota de jugador', 'notas de jugadores'], plantillas: ['plantilla', 'plantillas'], lugares: ['lugar guardado', 'lugares guardados'],
  saga: ['estado de la saga (estación, aura, ficha de la alianza, homebrew y galería)', 'estado de la saga']};
async function eliminarSaga(W, s) {
  let r;
  try { r = await W.api('resumenSaga'); } catch (e) { toast(e.message || 'No se ha podido leer lo que contiene la saga.'); return; }
  const li = [];
  Object.keys(r.docs || {}).forEach(k => { const n = r.docs[k], c = CLASES[k]; li.push(h('li', { text: n + ' ' + (c ? (n === 1 ? c[0] : c[1]) : k) })); });
  if (r.hojas) li.push(h('li', { text: r.hojas + (r.hojas === 1 ? ' hoja de cálculo de su archivo' : ' hojas de cálculo de su archivo') }));
  li.push(h('li', { text: 'la pertenencia de ' + r.miembros + (r.miembros === 1 ? ' persona' : ' personas') + ' (sus cuentas no se borran) y el código de invitación' }));
  const del = h('button', { type: 'button', class: 'btn danger' }, 'Eliminar para siempre');
  const close = openModal('¿Eliminar la ' + s.nombre + '?', [
    h('p', { text: 'El borrado es permanente y no se puede deshacer: ni tú ni nadie podrá recuperar la saga desde la web. Se borra todo esto:' }),
    h('ul', { class: 'del-list' }, li),
    h('p', { class: 'fh', text: 'Si quieres conservar algo, cierra esta ventana y pulsa antes «Descargar una copia»: esa copia se puede importar en otra saga.' })],
    [del, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
  del.addEventListener('click', async () => {
    del.disabled = true;
    try { await W.api('eliminarSaga'); } catch (e) { del.disabled = false; toast(e.message || 'No se ha podido eliminar la saga.'); return; }
    W.zona('La ' + s.nombre + ' se ha eliminado.');
  });
}

export { astroView, viewMaster, viewOpciones };
