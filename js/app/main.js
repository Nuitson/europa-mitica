/* Punto de entrada: rutas y arranque. js/gate.js lo importa cuando los datos están listos. */
import { DOCS, h, load, store } from './base.js';
import { abreTraspaso, abreReglas, abreReinoDivino, abreReinoInfernal, abreArtAcademe, abreLordsOfMen, abreCitiesGuilds, abreReinoMagico, abreLibroTexto, abreHechizos, abreBestiario, abreBonisagus, abreCronologia, abreFlambeau, abreMisterios, abreBjornaer, abreCriamon, abreMerinita, abreVerditius, abreJerbiton, abreTytalus, abreExMiscellanea, abreAgencias, abreNoHermetica, abreOrden, abreGuernicus, abreMercere, abreTremere, abreTradiciones, abreMagiaProvenza, renderTree } from './tree.js';
import { LIBROS_TEXTO } from './librostexto.js';
import { focusPending, ladoInvitado, page, pendingFocus, viewAyudas, viewDoc, viewHome, viewSaga } from './views.js';
import { disponibles, iniciaMarcas, PAGINAS, pintaSeccion, reordena, sigueAbierto } from './secciones.js';
import { enviaPrefs, prefs, sincroniza } from './prefs.js';
import { anota, iniciaFavoritos, repintaFavoritos } from './favoritos.js';
import { cargada, cargaSaga } from './carga.js';
import './search.js';
import { iniciaBuscador } from './buscador.js';
import { iniciaEfectos } from './efectos.js';

// como currentRaw de saga/rules.js, sin cargar la saga
const currentRaw = () => { const r = location.hash.replace(/^#/, ''); try { return decodeURIComponent(r); } catch (e) { return r; } };
let turno = 0, reposo = false;

/* con sesión, en un momento libre tras la portada, lo de la saga */
function enReposo() {
  if (reposo) return;
  reposo = true;
  const pide = () => cargaSaga().catch(() => null);
  if (window.requestIdleCallback) requestIdleCallback(pide, { timeout: 2000 }); else setTimeout(pide, 300);
}

function route(keep) {
  const raw = currentRaw();
  const y = window.scrollY;
  const n = ++turno;
  const parts = raw.split('--');
  const doc = DOCS[parts[0]];
  document.querySelectorAll('#tree .t-doc').forEach(a => a.setAttribute('aria-current', (doc ? a.dataset.doc === doc.id : a.getAttribute('href') === '#' + parts[0]) ? 'page' : 'false'));
  const guest = window.EM_WEB.guest;
  if (cargada()) cargada().home.renderSagaSide(); else if (guest) ladoInvitado();
  pintaSeccion(raw);
  // solo la portada y la de las ayudas se dibujan sin lo de la saga; lo demás lo espera
  const conSaga = !!doc || (guest ? Object.prototype.hasOwnProperty.call(PAGINAS, parts[0]) : raw !== '' && raw !== 'inicio' && raw !== 'ayudas');
  if (conSaga && !cargada()) {
    const aviso = setTimeout(() => { if (n === turno) page.replaceChildren(h('p', { class: 'note saga-note', role: 'status', text: 'Cargando…' })); }, 150);
    cargaSaga(!doc && PAGINAS[parts[0]] ? ['saga/' + PAGINAS[parts[0]] + '.js'] : null).then(() => { clearTimeout(aviso); if (n === turno) route(keep); }, () => clearTimeout(aviso));
    return;
  }
  if (!doc && raw === 'ayudas') {
    viewAyudas();
    if (!guest) enReposo();
    return;
  }
  if (!doc && !guest && raw === 'saga') { viewSaga(); return; }
  // «Tu perfil» needs an account and the server
  if (!doc && parts[0] === 'perfil' && disponibles().some(s => s.k === 'perfil')) { cargada().perfil.viewPerfil(parts[1], keep); return; }
  if (!doc && !guest && cargada() && cargada().characters.sagaRoute(raw)) {
    if (keep) requestAnimationFrame(() => window.scrollTo(0, y));
    else if (!pendingFocus) window.scrollTo(0, 0);
    focusPending();
    return;
  }
  if (!doc && parts[0] === 'reglas') { abreReglas(parts[1], parts[2], parts[3]).then(sec => { if (sec && !keep) sec.scrollIntoView({ block: 'start' }); else window.scrollTo(0, keep ? y : 0); }); return; }
  if (!doc && parts[0] === 'hechizos') { abreHechizos().then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'bestiario') { abreBestiario(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'bonisagus') { abreBonisagus(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'guernicus') { abreGuernicus(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'mercere') { abreMercere(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'tremere') { abreTremere(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'nohermetica') { abreNoHermetica(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'jerbiton') { abreJerbiton(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'tytalus') { abreTytalus(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'exmiscellanea') { abreExMiscellanea(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'agencias') { abreAgencias(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'misterios') { abreMisterios(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'bjornaer') { abreBjornaer(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'criamon') { abreCriamon(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'merinita') { abreMerinita(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'verditius') { abreVerditius(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'reino-infernal') { abreReinoInfernal(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'reino-divino') { abreReinoDivino(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'art-academe') { abreArtAcademe(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'lords-of-men') { abreLordsOfMen(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'cities-guilds') { abreCitiesGuilds(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && LIBROS_TEXTO[parts[0]]) { abreLibroTexto(parts[0], parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'reino-magico') { abreReinoMagico(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'flambeau') { abreFlambeau(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'cronologia') { abreCronologia(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'traspaso') { abreTraspaso().then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'orden') { abreOrden().then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'tradiciones') { abreTradiciones(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc && parts[0] === 'magiaprovenza') { abreMagiaProvenza(parts[1]).then(() => window.scrollTo(0, keep ? y : 0)); return; }
  if (!doc) {
    viewHome();
    if (!guest) enReposo();
    return;
  }
  viewDoc(doc, parts[1], parts[2], keep ? y : null);
}

// on a phone the index covers the page, so opening a page closes it (not a bookmark of a section); on a computer it stays open
function cierraEnMovil() {
  if (sigueAbierto() || window.matchMedia('(min-width: 901px)').matches) return;
  document.body.classList.remove('nav-open');
  document.getElementById('navbtn').setAttribute('aria-expanded', 'false');
}

/* «Al entrar»: opened with no address (or the sign-in one), the section the user chose; not «Europa Mítica», which is #inicio */
const SIN_DIRECCION = /^#?(entrar)?$/;
let sinDireccion = false, navegado = false;
function alAbrir() {
  const k = prefs().alEntrar;
  if (!disponibles().some(s => s.k === k)) return false;
  history.replaceState(null, '', '#' + k);
  return true;
}
// the account's preferences have arrived, and they were different from this browser's
function llegaDeLaCuenta() {
  renderTree();
  reordena();
  const raw = currentRaw();
  if (cargada()) cargada().home.renderSagaSide();
  pintaSeccion(raw);
  repintaFavoritos();
  if (sinDireccion && !navegado && raw !== prefs().alEntrar && alAbrir()) route();
  // (the pages that show them; not under someone typing)
  else if (/^(inicio|perfil(--\w+)?)?$/.test(raw) && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) route(true);
}

function init() {
  renderTree();
  iniciaMarcas();
  iniciaFavoritos();
  iniciaBuscador();
  sideToggle();
  sinDireccion = SIN_DIRECCION.test(location.hash);
  if (sinDireccion) alAbrir();
  let anterior = currentRaw();
  window.addEventListener('hashchange', () => {
    navegado = true;
    anota(anterior);   // (the page being left is still drawn)
    anterior = currentRaw();
    cierraEnMovil();
    route();
  });
  window.addEventListener('pagehide', () => { anota(currentRaw()); enviaPrefs(); });
  // (back to this tab: what was chosen on another device)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sincroniza(llegaDeLaCuenta); });
  route();
  sincroniza(llegaDeLaCuenta);
}

/* the side panel. On a phone, the top bar's button slides it in. On a computer it is hidden too, behind its own button; the
   pin keeps it in its column (remembered in this browser), and unpinned it hides 10 seconds after the pointer leaves it */
const PIN_KEY = 'em:indice-fijo';
const HIDE_MS = 10000;
const PIN_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M9.8 1.8 14.2 6.2 12.6 6.6 10.2 9 10.4 12 9.4 13 6.7 10.3 3 14 2 13l3.7-3.7L3 6.6 4 5.6l3 .2 2.4-2.4z"/></svg>';
function sideToggle() {
  const body = document.body, side = document.getElementById('side'), btn = document.getElementById('navbtn');
  const wide = window.matchMedia('(min-width: 901px)');
  const sbtn = h('button', { type: 'button', id: 'sidebtn', class: 'side-btn', 'aria-controls': 'side', 'aria-expanded': 'false',
    html: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 4h12M2 8h12M2 12h12"/></svg>Índice' });
  const pin = h('button', { type: 'button', class: 'side-pin', html: PIN_SVG });
  const dentro = side.querySelector('.side-in');
  dentro.insertBefore(pin, dentro.firstChild);
  document.querySelector('.shell').insertAdjacentElement('beforebegin', sbtn);
  let hideT = null;
  const isOpen = () => body.classList.contains('nav-open');
  const pinned = () => body.classList.contains('side-pinned');
  const setOpen = open => {
    clearTimeout(hideT);
    body.classList.toggle('nav-open', open);
    [btn, sbtn].forEach(b => b.setAttribute('aria-expanded', open ? 'true' : 'false'));
  };
  const setPin = on => {
    body.classList.toggle('side-pinned', on);
    store(PIN_KEY, on ? '1' : null);
    pin.setAttribute('aria-pressed', on ? 'true' : 'false');
    pin.setAttribute('aria-label', on ? 'Soltar el índice' : 'Fijar el índice');
    pin.title = on ? 'Soltar el índice: se oculta solo' : 'Fijar el índice: se queda abierto';
    setOpen(!on);   // unpinned, it stays open where it was until the pointer leaves it
  };
  body.classList.toggle('side-pinned', load(PIN_KEY) === '1');
  pin.setAttribute('aria-pressed', pinned() ? 'true' : 'false');
  pin.setAttribute('aria-label', pinned() ? 'Soltar el índice' : 'Fijar el índice');
  pin.title = pinned() ? 'Soltar el índice: se oculta solo' : 'Fijar el índice: se queda abierto';
  pin.addEventListener('click', () => setPin(!pinned()));
  btn.addEventListener('click', () => setOpen(!isOpen()));
  sbtn.addEventListener('click', () => setOpen(!isOpen()));
  document.getElementById('scrim').addEventListener('click', () => setOpen(false));
  side.addEventListener('mouseenter', () => clearTimeout(hideT));
  side.addEventListener('mouseleave', () => {
    if (!wide.matches || pinned() || !isOpen()) return;
    clearTimeout(hideT);
    hideT = setTimeout(() => setOpen(false), HIDE_MS);
  });
  // a click outside it hides it too (not pinned on a computer; its own buttons and an open dialog don't count).
  // composedPath: the click's path as it was, even if the clicked node is redrawn away meanwhile (the folds of the tree)
  document.addEventListener('click', e => {
    if (!isOpen() || (wide.matches && pinned()) || document.querySelector('.modal')) return;
    const path = e.composedPath();
    if (path.includes(side) || path.includes(btn) || path.includes(sbtn)) return;
    setOpen(false);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen() && !(wide.matches && pinned()) && !document.querySelector('.modal')) setOpen(false); });
}

export { route };

init();

iniciaEfectos();
