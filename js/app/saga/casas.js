/* Las Casas de la Orden: su color (de la paleta de la web, css/styles.css, así vale en el tema claro y en el oscuro) y su página.
   Lo usan los botones de «Orden de Hermes» (saga/orden.js) y los puntos de la Crónica (saga/cronica.js), que pinta también los
   eventos históricos, los de la Orden que no son de una Casa y los de la saga con su color. Cada página de Casa lleva, desde
   tree.js (conCasa), un botón a la Crónica filtrada por esa Casa: #cronica--casa--<casa>. */
import { h } from '../base.js';
import { page } from '../views.js';

// the twelve Houses, and Diedne, destroyed in the Schism War, which is in the history of the Order
const CASAS = ['Bonisagus', 'Guernicus', 'Mercere', 'Tremere', 'Ex Miscellanea', 'Flambeau', 'Jerbiton', 'Tytalus', 'Bjornaer', 'Criamon', 'Merinita', 'Verditius', 'Diedne'];
const COLOR = { Bonisagus: 'in', Guernicus: 'me', Mercere: 'pe', Tremere: 'mu', 'Ex Miscellanea': 'te', Flambeau: 'ig', Jerbiton: 'au',
  Tytalus: 're', Bjornaer: 'an', Criamon: 'vi', Merinita: 'he', Verditius: 'cr', Diedne: 'aq' };
const PAGINA = { Bonisagus: '#bonisagus', Guernicus: '#guernicus', Mercere: '#mercere', Tremere: '#tremere', 'Ex Miscellanea': '#exmiscellanea',
  Flambeau: '#flambeau', Jerbiton: '#jerbiton', Tytalus: '#tytalus', Bjornaer: '#bjornaer', Criamon: '#criamon', Merinita: '#merinita', Verditius: '#verditius' };
// the Crónica's other colours: historical events, events of the whole Order (no House) and the saga's own chronicle
const COLOR_HISTORIA = 'ink-3', COLOR_ORDEN = 'ink', COLOR_SAGA = 'blood';
const color = c => 'var(--' + (COLOR[c] || COLOR_ORDEN) + ')';
// for the address: «Ex Miscellanea» → ex-miscellanea
const casaSlug = c => c.toLowerCase().replace(/\s+/g, '-');
const casaDeSlug = s => CASAS.find(c => casaSlug(c) === String(s || '').toLowerCase()) || null;
const sinSaga = () => !window.EM_WEB || window.EM_WEB.guest;

/* the button of a House page to its history in the Crónica, under the page's introduction; only with a saga open, because the
   Crónica belongs to the saga. p: the promise of the page being drawn */
function conCasa(casa, p) {
  return Promise.resolve(p).then(r => {
    if (sinSaga() || page.querySelector('.casa-cro')) return r;
    const tras = page.querySelector('.doc-blurb') || page.querySelector('.doc-title');
    if (!tras) return r;
    tras.after(h('p', { class: 'casa-cro' }, h('a', { class: 'btn ghost', href: '#cronica--casa--' + casaSlug(casa), style: '--c: ' + color(casa) },
      [h('span', { class: 'crn-sw', 'aria-hidden': 'true' }), 'Su historia en la Crónica'])));
    return r;
  });
}

/* #cronologia (the old page of the Castas' timeline, linked from «Orden de Hermes»): it is now in the Crónica */
function abreCronologia(k) {
  const casa = casaDeSlug(k) || CASAS.find(c => c === k) || null;
  if (!sinSaga()) { location.replace('#cronica--' + (casa ? 'casa--' + casaSlug(casa) : 'orden')); return Promise.resolve(); }
  page.innerHTML = '';
  document.title = 'Historia de la Orden — Europa Mítica';
  page.append(h('h1', { class: 'doc-title', text: 'Historia de la Orden' }),
    h('p', { class: 'doc-blurb', text: 'La cronología de las Casas de Hermes y los eventos históricos están en la Crónica de cada saga, junto a lo que pasa en ella.' }),
    h('p', null, h('button', { type: 'button', class: 'btn', onclick: () => window.EM_WEB.entrar() }, 'Entrar o crear cuenta')));
  return Promise.resolve();
}

export { abreCronologia, CASAS, casaDeSlug, casaSlug, COLOR, color, COLOR_HISTORIA, COLOR_ORDEN, COLOR_SAGA, conCasa, PAGINA };
