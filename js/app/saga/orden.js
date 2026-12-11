/* Orden de Hermes: la página (#orden) de Ayudas de juego que reúne las Casas de los magi, agrupadas como en «Casas de Hermes»: las
   Castas (Bonisagus, Guernicus, Mercere, Tremere), las Societates (Ex Miscellanea, Flambeau, Jerbiton, Tytalus) y los Cultos
   Mistéricos (Bjornaer, Criamon, Merinita, Verditius). Cada Casa con página tiene un botón que lleva a ella; las que aún no la tienen
   salen sin enlace. */
import { h } from '../base.js';
import { page } from '../views.js';

/* each House's colour, from the site palette (css/styles.css), so they work in the light and the dark theme */
const COLOR = { Bonisagus: 'in', Guernicus: 'me', Mercere: 'blood', Tremere: 'mu', 'Ex Miscellanea': 'te', Flambeau: 'ig', Jerbiton: 'au',
  Tytalus: 're', Bjornaer: 'an', Criamon: 'vi', Merinita: 'he', Verditius: 'cr' };
/* [grupo, texto, [[Casa, enlace o null, qué hay]]] */
const GRUPOS = [
  ['Castas', 'Las Casas que descienden en línea directa de su Fundador y se unen por el linaje hermético («Casas de Hermes: Castas»).', [
    ['Bonisagus', '#bonisagus', 'Investigación Original, Parma Magica, Prestigio de la Casa, Intriga…'],
    ['Guernicus', '#guernicus', 'Quaesitores, Código de Hermes, Tribunales, Rituales de Fenicil…'],
    ['Mercere', '#mercere', 'Boinas Rojas, cambio de vis, Mutantes, Portales Mercere…'],
    ['Tremere', '#tremere', 'Estructura de la Casa, Certamen y sus Escuelas, ajedrez Tremere…']]],
  ['Societates', 'Las Casas que se unen por una meta o un modo de vida común («Casas de Hermes: Societates»).', [
    ['Ex Miscellanea', '#exmiscellanea', 'Tradiciones de la Casa: columbae, donatores, culto a Orfeo, pharmacopolae…'], ['Flambeau', '#flambeau', 'Primus y Castra Solis, torneos, Guerras de Magi, escuelas de combate mágico, Prestigio, invisibilidad…'], ['Jerbiton', '#jerbiton', 'Vida exquisita, magia urbana, percepción y engaño, memoria…'], ['Tytalus', '#tytalus', 'Filosofía del conflicto, cultura, el arte del debate…']]],
  ['Cultos Mistéricos', 'Las Casas que se unen por sus Misterios, a los que se accede por iniciación («Casas de Hermes: Cultos Mistéricos»).', [
    ['Bjornaer', '#bjornaer', 'La Bestia Interior, costumbres, Misterios, Cazadoras del Bosque…'], ['Criamon', '#criamon', 'El Credo, la Caverna de las Sombras Danzantes, las Sendas…'], ['Merinita', '#merinita', 'La sociedad de la Casa, Misterios Merinitae, Alcances…'], ['Verditius', '#verditius', 'Los magi Verditius, el culto mistérico, Misterios interiores…']]],
];

function viewOrden() {
  page.innerHTML = '';
  document.title = 'Orden de Hermes — Europa Mítica';
  page.append(h('h1', { class: 'doc-title', text: 'Orden de Hermes' }),
    h('p', { class: 'doc-blurb', text: 'Las doce Casas de la Orden, agrupadas en Castas, Societates y Cultos Mistéricos. Pulsa una Casa para ir a su página.' }));
  // the three groups side by side, one column each (one under another on a narrow screen), and in each its four Houses, two by two
  page.append(h('div', { class: 'orden-grupos' }, GRUPOS.map(([g, txt, casas]) => h('section', { class: 'orden-g' }, [
    h('h2', { class: 'm-h', text: g }), h('p', { class: 'fh', text: txt }),
    h('div', { class: 'orden-casas', role: 'group', 'aria-label': g }, casas.map(([n, href, que]) => href
      ? h('a', { class: 'btn casa', href, title: que || '', style: '--c: var(--' + COLOR[n] + ')' }, 'Casa ' + n)
      : h('span', { class: 'btn casa sin', 'aria-disabled': 'true', title: 'Aún no tiene página', style: '--c: var(--' + COLOR[n] + ')' }, 'Casa ' + n)))]))));
  page.append(h('p', { class: 'fh' }, [h('a', { class: 'btn', href: '#cronologia' }, 'Cronología de las Castas'), ' Las fechas importantes de las cuatro Castas, del Apéndice de «Casas de Hermes: Castas».']));
  page.append(h('p', { class: 'fh' }, [h('a', { class: 'btn', href: '#misterios' }, 'Los Misterios'), ' La mecánica de la Iniciación, la Adivinación y las reglas generales de «Casas de Hermes: Cultos Mistéricos».']));
  page.append(h('p', { class: 'fh' }, [h('a', { class: 'btn', href: '#agencias' }, 'Agencias'), ' El apéndice de «Casas de Hermes: Societates».']));
  page.append(h('p', { class: 'fh', text: 'Las Casas sin enlace aún no tienen página en la web; sus magi de ejemplo están en el Bestiario, pestaña «Magos».' }));
}

export { viewOrden };
