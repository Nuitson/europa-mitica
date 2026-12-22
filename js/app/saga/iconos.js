/* Los dibujos de las Habilidades y de las armas (trazo fino, 24×24, del color del texto):
   - ICONOS: todos los dibujos, por clave (espada, libro, ojo…). Los usa también la pestaña «Combate y equipo» (equipo.js).
   - iconoHab(nombre, categoría): el dibujo de una Habilidad de la ficha, por su nombre (Atención → ojo, Nadar → olas…) y,
     si ninguno encaja, el de su categoría (Académicas → libro, Marciales → espada…).
   - iconoCat(categoría): el de la cabecera de cada grupo de Habilidades. */
import { h, norm } from '../base.js';

const SV = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
const ICONOS = {
  // armas y Habilidades marciales
  pelea: SV('<path d="M7 11V7.5a1.5 1.5 0 013 0V10m0-3.5a1.5 1.5 0 013 0V10m0-2.5a1.5 1.5 0 013 0V12m0-2a1.5 1.5 0 013 0v3.5c0 4-2.5 7-6.5 7H11c-2.5 0-4-1.5-5-3.5l-1.6-3a1.4 1.4 0 012.4-1.4L7 14.5z"/>'),
  espada: SV('<path d="M20 4l-9.5 9.5"/><path d="M20 4h-4l-.5 2.5L18 9l2.5-.5z"/><path d="M8 11.5l4.5 4.5"/><path d="M10.5 13.5L5.5 18.5"/><path d="M4 20l1.5-1.5"/>'),
  daga: SV('<path d="M19 4c-5 .5-9 4-10.5 9l2.5 2.5c5-1.5 8.5-5.5 9-10.5z"/><path d="M8.5 13.5L5 17"/><path d="M4 20l1.5-3"/>'),
  hacha: SV('<path d="M6 20L16 6"/><path d="M13 4c3-1.5 6-.5 7.5 1.5-1 3-4 5-7 4.5"/><path d="M13 4c1 2 1 3.5 0 5.5"/>'),
  lanza: SV('<path d="M4 20L17 7"/><path d="M15 9l.5-5.5L21 3l-1.5 5.5z"/>'),
  maza: SV('<path d="M5 20l8-8"/><path d="M12 8l4-4 4 4-4 4z"/><path d="M14 6l4 4"/>'),
  mayal: SV('<path d="M4 20l6-8"/><path d="M10 12c1.5-3 5-3.5 6-1.5"/><circle cx="18" cy="10" r="3"/><path d="M16.5 8.5l3 3"/>'),
  baston: SV('<path d="M7 21L16 6"/><path d="M16 6a3 3 0 115.5 1.5"/>'),
  arco: SV('<path d="M6 3c8 3 8 15 0 18"/><path d="M6 3v18"/><path d="M6 12h14"/><path d="M17 9l3 3-3 3"/>'),
  ballesta: SV('<path d="M3 13h17"/><path d="M8 5c-2.5 3-2.5 11 0 16"/><path d="M8 5l6 8-6 8"/><path d="M17 10l3 3-3 3"/>'),
  // el resto
  libro: SV('<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5z"/><path d="M12 6v13"/>'),
  charla: SV('<path d="M4 5h16v10H10l-4 4v-4H4z"/>'),
  corazon: SV('<path d="M12 20S4 14.5 4 9a4 4 0 018-1.5A4 4 0 0120 9c0 5.5-8 11-8 11z"/>'),
  mascara: SV('<path d="M4 6c5-2 11-2 16 0 0 7-3 12-8 13-5-1-8-6-8-13z"/><path d="M8.5 10h2M13.5 10h2"/><path d="M9 14c2 1.5 4 1.5 6 0"/>'),
  corona: SV('<path d="M4 18h16l1-10-5 4-4-6-4 6-5-4z"/>'),
  monedas: SV('<circle cx="9" cy="10" r="5"/><circle cx="15" cy="14" r="5"/>'),
  huella: SV('<path d="M12 12c-3 0-5 3-5 5 0 2 2 2.5 5 2.5s5-.5 5-2.5c0-2-2-5-5-5z"/><circle cx="6.5" cy="9" r="1.5"/><circle cx="10" cy="5.5" r="1.5"/><circle cx="14" cy="5.5" r="1.5"/><circle cx="17.5" cy="9" r="1.5"/>'),
  flecha: SV('<path d="M4 20L19 5"/><path d="M13 5h6v6"/><path d="M4 20l2.5-.5M4 20l.5-2.5"/>'),
  herradura: SV('<path d="M6 20V10a6 6 0 0112 0v10h-3V10a3 3 0 00-6 0v10z"/>'),
  nota: SV('<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'),
  olas: SV('<path d="M3 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>'),
  cartas: SV('<rect x="5" y="4" width="10" height="15" rx="1.5"/><path d="M15 7l4 1.5-3.5 11"/>'),
  luna: SV('<path d="M19 14.5A8 8 0 019.5 5 8 8 0 1019 14.5z"/>'),
  llama: SV('<path d="M12 3c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z"/>'),
  pesa: SV('<path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12"/>'),
  cruz: SV('<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>'),
  diana: SV('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>'),
  columna: SV('<path d="M5 20h14M7 20V9M10 20V9M14 20V9M17 20V9"/><path d="M4 9h16L12 4z"/>'),
  balanza: SV('<path d="M12 4v16M7 20h10M5 8h14"/><path d="M5 8l-2.5 6h5zM19 8l-2.5 6h5z"/>'),
  estrella6: SV('<path d="M12 3l8 14H4zM12 21L4 7h16z"/>'),
  pergamino: SV('<path d="M7 4h11v13a3 3 0 01-3 3H6a3 3 0 003-3V6a2 2 0 00-2-2z"/><path d="M11 9h5M11 13h5"/>'),
  sol: SV('<circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.5 5.5l2 2M16.5 16.5l2 2M5.5 18.5l2-2M16.5 7.5l2-2"/>'),
  hoja: SV('<path d="M5 19C5 10 10 5 20 4c0 10-5 15-14 15z"/><path d="M5 19l8-8"/>'),
  cuernos: SV('<path d="M5 4c0 6 2 9 7 10 5-1 7-4 7-10"/><path d="M12 14v6"/>'),
  estrella4: SV('<path d="M12 3c1 5 4 8 9 9-5 1-8 4-9 9-1-5-4-8-9-9 5-1 8-4 9-9z"/>'),
  escudo: SV('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>'),
  espiral: SV('<path d="M12 12a2 2 0 114 0 4 4 0 11-8 0 6 6 0 1112 0 8 8 0 11-16 0"/>'),
  cristal: SV('<circle cx="12" cy="10" r="6.5"/><path d="M7 20h10M8.5 16L7 20M15.5 16l1.5 4"/>'),
  ojo: SV('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  gota: SV('<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>'),
  halo: SV('<ellipse cx="12" cy="5" rx="4.5" ry="1.8"/><circle cx="12" cy="13" r="3.5"/><path d="M5 21c1-3.5 3-4 7-4s6 .5 7 4"/>'),
  mapa: SV('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>'),
  bandera: SV('<path d="M5 21V4"/><path d="M5 5h13l-3 4 3 4H5"/>'),
  medalla: SV('<circle cx="12" cy="9" r="5"/><path d="M8.5 13.5L7 21l5-3 5 3-1.5-7.5"/>'),
  ajedrez: SV('<path d="M8 20h8M9 20l1-6h4l1 6"/><path d="M10 14c-2-1-2-5 0-6a2.5 2.5 0 114 0c2 1 2 5 0 6"/>')
};

/* the name of an Ability → its drawing (the first rule that fits wins) */
const POR_NOMBRE = [
  [/ajedrez/, 'ajedrez'], [/atencion/, 'ojo'], [/atletismo/, 'pesa'], [/cazar/, 'flecha'], [/cirugia|medicina/, 'cruz'], [/concentracion|precision/, 'diana'],
  [/don de gentes|socializar/, 'charla'], [/embaucar|intriga/, 'mascara'], [/encanto/, 'corazon'], [/ensenanza|artes liberales|teoria magica/, 'libro'],
  [/etiqueta|liderazgo/, 'corona'], [/manejo de animales|empatia animal/, 'huella'], [/montar/, 'herradura'], [/musica/, 'nota'], [/nadar/, 'olas'],
  [/^pelea/, 'pelea'], [/prestidigitacion/, 'cartas'], [/regatear/, 'monedas'], [/sigilo|cambiaformas/, 'luna'], [/supervivencia/, 'llama'],
  [/^un arma/, 'espada'], [/^arma grande/, 'hacha'], [/^arco/, 'arco'], [/^arrojadiza/, 'lanza'],
  [/filosofia/, 'columna'], [/^ley |^derecho/, 'balanza'], [/teologia islamica/, 'luna'], [/teologia hebrea/, 'estrella6'], [/teologia/, 'cruz'], [/^conocimiento de los/, 'pergamino'],
  [/con\. divino|sentir lo santo/, 'sol'], [/con\. feerico|naturaleza/, 'hoja'], [/con\. infernal/, 'cuernos'], [/con\. magico|sensibilidad a la magia/, 'estrella4'],
  [/parma|abjuracion|ataduras|proteccion/, 'escudo'], [/penetracion/, 'flecha'], [/sab\. enigmatica|fascinacion/, 'espiral'], [/augurios/, 'cristal'], [/segunda vista/, 'ojo'], [/zahori/, 'gota'],
  [/orden de hermes/, 'bandera'], [/iglesia/, 'cruz']
];
const POR_CAT = { Generales: 'estrella4', Marciales: 'espada', 'Académicas': 'libro', Arcanas: 'estrella4', Sobrenaturales: 'espiral', 'Idiomas vivos': 'charla', 'Lenguas muertas': 'pergamino',
  'Conocimientos de área': 'mapa', 'Conocimientos de Organización': 'bandera', Profesiones: 'maza', Reputaciones: 'medalla', Otras: 'estrella4' };

const dibujo = k => { const s = h('span', { class: 'ab-ico', 'aria-hidden': 'true' }); s.innerHTML = ICONOS[k] || ''; return s; };
const claveHab = (nombre, cat) => { const n = norm(String(nombre || '')); const r = POR_NOMBRE.find(([re]) => re.test(n)); return r ? r[1] : POR_CAT[cat] || 'estrella4'; };
const iconoHab = (nombre, cat) => dibujo(claveHab(nombre, cat));
const iconoCat = cat => dibujo(POR_CAT[cat] || 'estrella4');

export { ICONOS, claveHab, iconoCat, iconoHab };
