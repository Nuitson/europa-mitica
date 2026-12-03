/* Los tribunales de la Orden de Hermes: su nombre, una descripción corta y un esquema con su lugar en Europa. Sin dependencias:
   lo usan la creación de sagas (js/cuenta.js, antes de cargar la aplicación) y las alianzas (saga/covenant.js). */
const TRIBUNALES = [['hibernia', 'Hibernia'], ['loch-leglean', 'Loch Leglean'], ['stonehenge', 'Stonehenge'], ['normandia', 'Normandía'], ['rin', 'el Rin'],
  ['alpes', 'los Grandes Alpes'], ['provenza', 'Provenza'], ['iberia', 'Iberia'], ['roma', 'Roma'], ['tebas', 'Tebas'], ['levante', 'Levante'],
  ['transilvania', 'Transilvania'], ['novgorod', 'Nóvgorod']];
/* la descripción y el punto del esquema (x, y sobre un cuadro de 100 × 70) de cada tribunal */
const TRIB_INFO = {
  hibernia: ['Irlanda. Un tribunal de magia muy ligada a lo feérico y a las antiguas tradiciones celtas.', 12, 22],
  'loch-leglean': ['Escocia. Montañas y lagos con fuerte presencia feérica, tierras salvajes y pocas alianzas.', 22, 12],
  stonehenge: ['Inglaterra y Gales. Ricos en antiguos lugares de poder y en auras mágicas y feéricas.', 27, 27],
  normandia: ['Norte de Francia. Un reino poderoso con una Iglesia fuerte: la magia se hace con discreción cerca de ciudades y catedrales.', 33, 36],
  rin: ['Alemania y el valle del Rin. Bosques profundos, castillos y una de las comunidades herméticas más antiguas, con Durenmar.', 46, 29],
  alpes: ['Los Alpes y sus valles: Suiza, Austria y el norte de Italia. Montañas, pasos y rutas de comerciantes.', 46, 42],
  provenza: ['Sur de Francia. Ciudades comerciales, trovadores y herejías, con una Iglesia atenta.', 36, 50],
  iberia: ['Hispania y Portugal. La frontera de la Reconquista entre cristianos y musulmanes; el tribunal de Arazas.', 18, 57],
  roma: ['Italia central y del sur. Ciudades-estado, la Iglesia y el peso de las ruinas romanas.', 49, 54],
  tebas: ['Grecia y los Balcanes, bajo el Imperio bizantino: un tribunal distinto y apartado del resto.', 66, 58],
  levante: ['Tierra Santa y el Mediterráneo oriental: cruzadas, desierto y una cultura muy distinta.', 86, 64],
  transilvania: ['Hungría y los Cárpatos. Tierra de frontera y sede de la Casa Tremere.', 63, 40],
  novgorod: ['Rusia y las tierras eslavas: bosques inmensos, estepa y pocas alianzas.', 74, 15]
};
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(k => e.setAttribute(k, attrs[k])); if (text != null) e.textContent = text; return e; };
const cap = n => n.replace(/^(el|los) /, '').replace(/^./, c => c.toUpperCase());

/* un esquema de Europa (no a escala) con todos los tribunales y el elegido resaltado; devuelve { el, set(clave) } */
function mapaTribunales(sel, onPick) {
  const root = svg('svg', { viewBox: '0 0 100 70', class: 'trib-map', role: 'group', 'aria-label': 'Esquema de los tribunales de Europa, no a escala' });
  root.appendChild(svg('rect', { x: 0.5, y: 0.5, width: 99, height: 69, rx: 3, class: 'tm-frame' }));
  const dots = {};
  TRIBUNALES.forEach(([k, n]) => {
    const [, x, y] = TRIB_INFO[k];
    const g = svg('g', { class: 'tm-dot', tabindex: '0', role: 'button', 'aria-label': cap(n) });
    g.appendChild(svg('circle', { cx: x, cy: y, r: 2.6 }));
    g.appendChild(svg('text', { x: x, y: y - 4, 'text-anchor': 'middle' }, cap(n)));
    const pick = () => { if (onPick) onPick(k); };
    g.addEventListener('click', pick);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    root.appendChild(g); dots[k] = g;
  });
  root.appendChild(svg('text', { x: 98, y: 68, 'text-anchor': 'end', class: 'tm-note' }, 'Esquema, no a escala'));
  const set = k => Object.keys(dots).forEach(d => dots[d].classList.toggle('on', d === k));
  set(sel);
  return { el: root, set: set };
}

export { mapaTribunales, TRIB_INFO, TRIBUNALES };
