/* Los dibujos de las Habilidades y de las armas (grabados de un solo color, el del texto):
   - ICONOS: todos los dibujos, por clave (espada, libro, ojo…). Los usa también la pestaña «Combate y equipo» (equipo.js).
   - iconoHab(nombre, categoría): el dibujo de una Habilidad de la ficha, por su nombre (Atención → ojo, Nadar → olas…) y,
     si ninguno encaja, el de su categoría (Académicas → libro, Marciales → espada…).
   - iconoCat(categoría): el de la cabecera de cada grupo de Habilidades. */
import { h, norm } from '../base.js';

/* grabados de img/iconos-hab.svg (un solo color, el del texto), que solo se baja al verlos. Los nombres son los id de ese archivo:
   armas y Habilidades marciales, el resto, las estaciones (la del verano es el sol) y las lenguas muertas */
const HAB = 'pelea espada daga hacha lanza maza mayal baston arco ballesta alambique campana vidriera efusion libro charla corazon mascara corona monedas huella flecha herradura nota olas cartas luna llama pesa cruz diana columna balanza estrella6 pergamino sol flor hoja_seca copo hoja cuernos estrella4 escudo espiral cristal ojo gota halo mapa bandera medalla tijeras mortero vela personas jarra llave birrete matraz copa pajaro arpa capucha lobo mazo tablas sello ley_luna cruz_latina iglesia tienda mezquita arbol varita mano cadena cuerno ojo_vidente ojo_malo horquilla lampara nube amuleto rezo danza pendulo yunque latin griego hebreo ajedrez';
const ICONOS = {};
HAB.split(' ').forEach(k => { ICONOS[k] = '<svg viewBox="0 0 480 480" aria-hidden="true" focusable="false"><use href="img/iconos-hab.svg#' + k + '"/></svg>'; });

/* los de las magias no herméticas («m-…»): grabados de img/iconos-magia.svg, que solo se baja al verlos. Los nombres son los id de ese archivo */
const MAGIA = 'copa-serpiente boca-fuego flor-marchita diablo tridente muneco espectro garra-corazon mal-ojo circulo-vela hoz-espiritu demonio-cadenas mando-demonio corazon-ojo manzana lapida-clavo cuernos-nudo calavera-vela mano-tumba sello-salomon ojo-lampara genio pacto palma bolsa-candado alma-fuera bota-alada mano-difusa escoba piedra-runica hombre-lobo fantasma-farol senda-luna fantasmas voz-suenos robar-corazon laud sueno piedra-rostro abeja tercer-ojo alas-bien-mal cuervo elementos mano-llama cuenco-ojo mortero-hierbas pata-hoja brazo-tatuado pergamino-sello hacha-arpa templo libro-dados drago mascara-humo baston-bola huso hoguera viento-norte ojo-presa escudo-presa estaca saquito astrolabio zodiaco lira setas espinas libro-halo angel ojo-espiral sirena lupa zorro-pajaro oracion meditacion azucena bendicion espada-alada paloma horquilla-agua zarza langosta soplo mascaras cuerno-pajaro manos-luz corazon-alado lampara-halo piel-lobo caldero';
MAGIA.split(' ').forEach(k => { ICONOS['m-' + k] = '<svg class="ic-magia" viewBox="0 0 240 240" aria-hidden="true" focusable="false"><use href="img/iconos-magia.svg#' + k + '"/></svg>'; });

/* the name of an Ability → its drawing (the first rule that fits wins) */
const POR_NOMBRE = [
  [/ajedrez/, 'ajedrez'], [/atencion/, 'ojo'], [/atletismo/, 'pesa'], [/cazar/, 'cuerno'], [/cirugia/, 'tijeras'], [/medicina/, 'mortero'], [/concentracion/, 'vela'], [/precision/, 'diana'],
  [/don de gentes/, 'personas'], [/socializar/, 'jarra'], [/embaucar/, 'mascara'], [/intriga/, 'llave'], [/encanto/, 'corazon'], [/ensenanza/, 'birrete'], [/artes liberales/, 'libro'], [/teoria magica/, 'matraz'],
  [/etiqueta/, 'copa'], [/liderazgo/, 'corona'], [/manejo de animales/, 'huella'], [/empatia animal/, 'pajaro'], [/montar/, 'herradura'], [/musica encantada/, 'arpa'], [/musica/, 'nota'], [/nadar/, 'olas'],
  [/^pelea/, 'pelea'], [/prestidigitacion/, 'cartas'], [/regatear/, 'monedas'], [/sigilo/, 'capucha'], [/cambiaformas/, 'lobo'], [/supervivencia/, 'llama'],
  [/^un arma/, 'espada'], [/^arma grande/, 'hacha'], [/^arco/, 'arco'], [/^arrojadiza/, 'lanza'],
  [/filosofia/, 'columna'], [/^derecho islamico/, 'ley_luna'], [/^derecho rabinico/, 'tablas'], [/^derecho hermetico/, 'sello'], [/^ley civil/, 'mazo'], [/^ley |^derecho/, 'balanza'],
  [/teologia islamica/, 'luna'], [/teologia hebrea/, 'estrella6'], [/teologia/, 'cruz_latina'], [/distaurnanja/, 'tienda'], [/riadiines/, 'mezquita'], [/^conocimiento de los/, 'pergamino'],
  [/con\. divino/, 'sol'], [/sentir lo santo/, 'halo'], [/con\. feerico/, 'hoja'], [/naturaleza/, 'arbol'], [/con\. infernal/, 'cuernos'], [/con\. magico/, 'estrella4'], [/sensibilidad a la magia/, 'varita'],
  [/abjuracion/, 'mano'], [/ataduras/, 'cadena'], [/parma|proteccion/, 'escudo'], [/penetracion/, 'flecha'], [/sab\. enigmatica/, 'espiral'], [/fascinacion/, 'pendulo'], [/augurios/, 'cristal'], [/segunda vista/, 'ojo_vidente'], [/mal de ojo/, 'ojo_malo'],
  [/zahori/, 'horquilla'], [/^sihr/, 'lampara'], [/tempestiario/, 'nube'], [/^tillasm/, 'amuleto'], [/ayuda del santo/, 'rezo'], [/magia extatica/, 'danza'],
  [/^latin/, 'latin'], [/^griego/, 'griego'], [/^hebreo/, 'hebreo'],
  [/orden de hermes/, 'bandera'], [/iglesia/, 'iglesia'],
  [/orden de mercurio/, 'columna'], [/alquimia/, 'alambique'], [/^ceremonia/, 'campana'], [/cristaler|vidrier/, 'vidriera'], [/^efusion/, 'efusion'], [/\barea\b/, 'mapa']
];
const POR_CAT = { Generales: 'estrella4', Marciales: 'espada', 'Académicas': 'libro', Arcanas: 'estrella4', Sobrenaturales: 'espiral', 'Idiomas vivos': 'charla', 'Lenguas muertas': 'pergamino',
  'Conocimientos de área': 'mapa', 'Conocimientos de Organización': 'bandera', Manufacturas: 'yunque', Profesiones: 'maza', Reputaciones: 'medalla', Otras: 'estrella4' };

const dibujo = k => { const s = h('span', { class: 'ab-ico', 'aria-hidden': 'true' }); s.innerHTML = ICONOS[k] || ''; return s; };
const claveHab = (nombre, cat) => { const n = norm(String(nombre || '')); const r = POR_NOMBRE.find(([re]) => re.test(n)); return r ? r[1] : (!cat || cat === 'Otras') && /^conocimiento de /.test(n) ? 'mapa' : POR_CAT[cat] || 'estrella4'; };   // («Conocimiento de Castilla»: an area)
const iconoHab = (nombre, cat) => dibujo(claveHab(nombre, cat));
const iconoCat = cat => dibujo(POR_CAT[cat] || 'estrella4');

export { ICONOS, claveHab, iconoCat, iconoHab };
