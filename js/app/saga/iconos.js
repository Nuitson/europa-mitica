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
  alambique: SV('<path d="M9 5a4 4 0 00-4 4v2a5.500 5.500 0 108 0V9a4 4 0 00-4-4z"/><path d="M12 6.500c4 0 6 3 7.500 8M17.500 15h4v5h-4zM4 14.500h10"/>'),
  campana: SV('<path d="M12 3v2M12 5c-4 0-5.500 3-5.500 7 0 3-1 4-2.500 5.500h16c-1.500-1.500-2.500-2.500-2.500-5.500 0-4-1.500-7-5.500-7z"/><path d="M10 20a2 2 0 004 0"/>'),
  vidriera: SV('<path d="M5 21V10c0-4 3-6 7-7 4 1 7 3 7 7v11zM12 3v18M5 11h14M5 16h14"/>'),
  efusion: SV('<circle cx="12" cy="17" r="3.500"/><path d="M12 10V3M7.500 12L4 7M16.500 12L20 7M9.500 5.500L12 3l2.500 2.500"/>'),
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
  // las estaciones (la del verano es el sol)
  flor: SV('<circle cx="12" cy="8" r="1.700"/><circle cx="12" cy="4.300" r="2"/><circle cx="15.600" cy="6.900" r="2"/><circle cx="14.200" cy="11" r="2"/><circle cx="9.800" cy="11" r="2"/><circle cx="8.400" cy="6.900" r="2"/><path d="M12 13.500V22M12 20c-3 0-5-1.500-5.500-4 3 0 5 1.500 5.500 4zM12 21.500c2.500 0 4.500-1.300 5-3.500-2.700 0-4.500 1.300-5 3.500z"/>'),
  hoja_seca: SV('<path d="M12 21v-6M12 15l-6 1 1-3-4-3 3-1-1-3 4 1 3-4 3 4 4-1-1 3 3 1-4 3 1 3z"/>'),
  copo: SV('<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9"/><path d="M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500M4 11l3.500-1-1-3.500M20 13l-3.500 1 1 3.500M20 11l-3.500-1 1-3.500M4 13l3.500 1-1 3.500"/>'),
  hoja: SV('<path d="M5 19C5 10 10 5 20 4c0 10-5 15-14 15z"/><path d="M5 19l8-8"/>'),
  cuernos: SV('<path d="M5 3c0 4 1.5 6 4 6.5h6c2.5-.5 4-2.5 4-6.5M7 9.5C6 15.500 9 21 12 21s6-5.500 5-11.500"/><path d="M9.500 13.500l1.500 1M14.500 13.500l-1.500 1M10.500 17.500h3"/>'),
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
  tijeras: SV('<circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="18" r="2.5"/><path d="M8 16L16 4M16 16L8 4"/>'),
  mortero: SV('<path d="M4 11h16c0 4-2.5 7-5 8H9c-2.5-1-5-4-5-8z"/><path d="M7 21.5h10M12.5 11L18 3"/>'),
  vela: SV('<path d="M9 21V11h6v10zM6 21h12"/><path d="M12 8.5c-2 0-2.5-2 0-5.5 2.5 3.5 2 5.5 0 5.5z"/>'),
  personas: SV('<circle cx="8.5" cy="8" r="3"/><path d="M3 20c0-4 2-6.5 5.5-6.5S14 16 14 20"/><circle cx="16.5" cy="9" r="2.5"/><path d="M16 14c3 0 5 2 5 6"/>'),
  jarra: SV('<path d="M6 7h10v13H6zM16 10h3a1 1 0 011 1v4a1 1 0 01-1 1h-3"/><path d="M6 7c0-3 3-3.5 4-2 1-1.5 5-1.5 6 2M9.5 11v5M12.5 11v5"/>'),
  llave: SV('<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M16 16l2.5-2.5M18.5 18.5L21 16"/>'),
  birrete: SV('<path d="M2 9l10-4 10 4-10 4z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/>'),
  matraz: SV('<path d="M9.5 3h5M10.5 3v6L5 19a1.3 1.3 0 001.2 2h11.6A1.3 1.3 0 0019 19L13.5 9V3"/><path d="M7.5 15h9"/>'),
  copa: SV('<path d="M7 4h10v4a5 5 0 01-10 0zM12 13v7M8 20h8"/>'),
  pajaro: SV('<path d="M3 14c4 0 5-7 9.5-7 3 0 4.5 1.5 4.5 3.5l3.5 1-3.5 1.5c-.5 4-4 6-8 5.5L5 20z"/><path d="M13.5 10v.1M10 18.5V21"/>'),
  arpa: SV('<path d="M6 20C4 12 5 5 8 4c3-.5 3 4 6 4s4-2 5-2c0 6-6 11-13 14z"/><path d="M9 8v9.5M12 8.5v7.5M15 8v5.5"/>'),
  capucha: SV('<path d="M12 3C7 5 5 10 5 20h14c0-10-2-15-7-17z"/><path d="M9 14c0-3 1-5 3-5s3 2 3 5-1 4-3 4-3-1-3-4z"/>'),
  lobo: SV('<path d="M4 4l4 3h8l4-3v8l-4 5-2.5 3.5h-3L8 17l-4-5z"/><path d="M8.5 11.5l1.5 1M15.5 11.5l-1.5 1M11 17h2"/>'),
  mazo: SV('<path d="M10.5 3.5l6 6-4 4-6-6z"/><path d="M14.5 11.5l6 6M4 21h10M6 18h6"/>'),
  tablas: SV('<path d="M4 20V8a4 4 0 018 0v12zM12 20V8a4 4 0 018 0v12z"/><path d="M6.5 11h3M6.5 14.5h3M14.5 11h3M14.5 14.5h3"/>'),
  sello: SV('<path d="M9 16H5V3h14v13h-4"/><path d="M8.5 7h7M8.5 10.5h7"/><circle cx="12" cy="16" r="3"/><path d="M10.5 18.8L10 22l2-1.2 2 1.2-.5-3.2"/>'),
  ley_luna: SV('<path d="M5 3h14v18H5z"/><path d="M14.5 10A3.4 3.4 0 1111 5.5a2.7 2.7 0 003.5 4.5zM8.5 15h7M8.5 18h5"/>'),
  cruz_latina: SV('<path d="M10.5 3h3v5H18v3h-4.5v10h-3V11H6V8h4.5z"/>'),
  iglesia: SV('<path d="M12 2v5M10 4h4"/><path d="M7 21v-9l5-5 5 5v9zM7 15H3v6h18v-6h-4"/><path d="M10.5 21v-4a1.5 1.5 0 013 0v4"/>'),
  tienda: SV('<path d="M12 5L3 20h18zM12 5V2.5M12 11l-3.5 9M12 11l3.5 9"/>'),
  mezquita: SV('<path d="M6 21v-9c0-3 3-4 6-7 3 3 6 4 6 7v9M12 5V2.5M3 21V9M21 21V9M2 21h20"/><path d="M10 21v-4a2 2 0 014 0v4"/>'),
  arbol: SV('<path d="M12 21v-9M12 16l3.5-3M12 14l-3-2.5"/><path d="M8 17a5 5 0 01-2-9.5 6 6 0 0112 0A5 5 0 0116 17"/>'),
  varita: SV('<path d="M4 20L14 10"/><path d="M17 3l.8 3.2L21 7l-3.2.8L17 11l-.8-3.2L13 7l3.2-.8z"/><path d="M8 4v3M6.5 5.5h3M19 14v3M17.5 15.5h3"/>'),
  mano: SV('<path d="M7 12V6.5a1.3 1.3 0 012.6 0V11 4.5a1.3 1.3 0 012.6 0V11 5.5a1.3 1.3 0 012.6 0V12 8a1.3 1.3 0 012.6 0v7c0 4-2.5 6-5.5 6-3 0-4.5-1.5-6-4L4 13.5a1.3 1.3 0 012.2-1.3z"/>'),
  cadena: SV('<rect x="2.5" y="9" width="9" height="6" rx="3"/><rect x="12.5" y="9" width="9" height="6" rx="3"/><path d="M8.5 12h7"/>'),
  cuerno: SV('<path d="M20 4c1 9-4 15-12 15-3 0-5-1.5-5-3.5S5 12 7 13c5 1 9-2 9-8z"/><path d="M7 13c-1 2-1 4 1 6M15 9l5 2"/>'),
  ojo_vidente: SV('<path d="M2 14s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z"/><circle cx="12" cy="14" r="2.6"/><path d="M12 2v3M6 3.5L7.3 6M18 3.5L16.7 6"/>'),
  ojo_malo: SV('<path d="M2 10s4-6 10-6 10 6 10 6-4 6-10 6S2 10 2 10z"/><path d="M12 6.5v7M8 18l-1 3M12 18.5V22M16 18l1 3"/>'),
  horquilla: SV('<path d="M5 3c0 5 3 7 7 9 4-2 7-4 7-9M12 12v5"/><path d="M12 18.2c1 1.2 1.5 1.8 1.5 2.5a1.5 1.5 0 01-3 0c0-.7.5-1.3 1.5-2.5z"/>'),
  lampara: SV('<path d="M5 12h11c2 0 3-2 5-3-1 5-4 8-8 8h-2c-3 0-5-2-6-5zM8.5 20h7M12 17v3"/><path d="M5 12c-2-2-3.5 0-2.5 1.5.5 1 2 1.5 3.5 1.5M9 12c0-2.5 5-2.5 5 0M11.5 10V8"/>'),
  nube: SV('<path d="M7 14a4 4 0 010-8 5.5 5.5 0 0110.5 1A3.5 3.5 0 0118 14"/><path d="M13 11l-3 5h4l-3 5"/>'),
  amuleto: SV('<path d="M5 3c1 5 4 7 7 7s6-2 7-7"/><circle cx="12" cy="15.5" r="5.5"/><path d="M12 12.5l2.6 4.5H9.4z"/>'),
  rezo: SV('<path d="M12 4c-1 3-4 7-5 11l3 5h4l3-5c-1-4-4-8-5-11zM12 4v12"/><path d="M4 6l1.5 1M20 6l-1.5 1M3 11h2M21 11h-2"/>'),
  danza: SV('<circle cx="13" cy="4.5" r="2"/><path d="M13 7l-1 6 3 3-1 5M12 13l-4 3-3-1M5 7l7.5 2L18 5"/>'),
  pendulo: SV('<path d="M6 3h12M12 3v9"/><circle cx="12" cy="15.5" r="3.5"/><path d="M4 14c.5 3 2 5 4 6M20 14c-.5 3-2 5-4 6"/>'),
  yunque: SV('<path d="M7 7h13v2c-3 0-5 1.5-5 4v2h2v3H8v-3h2v-2.5C6.5 12 4 10 3 7z"/>'),
  // las lenguas muertas, por una letra de su alfabeto
  latin: SV('<text x="12" y="19" text-anchor="middle" font-family="Georgia, serif" font-size="20" fill="currentColor" stroke="none">Æ</text>'),
  griego: SV('<text x="12" y="19" text-anchor="middle" font-family="Georgia, serif" font-size="20" fill="currentColor" stroke="none">Ω</text>'),
  hebreo: SV('<text x="12" y="19" text-anchor="middle" font-family="Georgia, serif" font-size="20" fill="currentColor" stroke="none">א</text>'),
  ajedrez: SV('<path d="M8 20h8M9 20l1-6h4l1 6"/><path d="M10 14c-2-1-2-5 0-6a2.5 2.5 0 114 0c2 1 2 5 0 6"/>')
};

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
