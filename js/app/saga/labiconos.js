/* Las dos láminas de dibujos del laboratorio, hechas con Copilot, y dónde está cada uno:
   - img/lab/iconos.webp: los iconos de las fichas, las listas y las ventanas de elegir (labmenus.js), en casillas de 128 px, COLS por fila.
     ICONO: su casilla, por la clave de su dibujo en DIB, SUELO o FUERA (labplanodibujos.js) o por el nombre de la Virtud o el Defecto.
   - img/lab/planta.webp: los muebles del esquema, vistos desde arriba. PLANTA: [x, y, ancho, alto] de cada uno, por su clave en DIB. */
const COLS = 14, FILAS = 15;
const ICONO = {
  circulo: 0, escritorio: 1, estanteria: 2, atril: 3, tablillas: 4, orbe: 5, astrolabio: 6, cartas: 7, caldero: 8, balanza: 9, alambique: 10, ingredientes: 11, pila: 12,
  espejo: 13, basura: 14, adornos: 15, observatorio: 16, chimenea: 17, aguacorriente: 18, aljibe: 19, altar: 20, antecamara: 21, arbol: 22, balcon: 23, encerado: 24,
  estanque: 25, estatua: 26, forja: 27, jaula: 28, mapa: 29, mecanismo: 30, quirurgica: 31, monolito: 32, muro: 33, portal: 34, potro: 35, pozo: 36, redil: 37, rueda: 38,
  techo: 39, telar: 40, trono: 41, tumba: 42, vacio: 43, ventana: 44, cama: 45, armario: 46, especimenes: 47, herramientas: 48, banco: 49, sofa: 50, maceta: 51, cofre: 52,
  tesoro: 53, cajas: 54, roto: 55, vacia: 56, saco: 57, persona: 58, sirviente: 59, ayudante: 60, guardia: 61, esclavo: 62, familiar: 63, bestia: 64, bestiamayor: 65,
  dormida: 66, duende: 67, gremlin: 68, criatura: 69, fantasma: 70, fuentevis: 71, brasero: 72, magico: 73, runas: 74, cornucopia: 75, hongos: 76, sacrificio: 77,
  retrato: 78, ojo: 79, pedestal: 80, mesareunion: 81, letrina: 82, estantes: 83, alacena: 84, vitrinas: 85, biblioteca: 86, cocina: 87, camara: 88, dormitorio: 89,
  columnas: 90, ob_lampara: 91, ob_vela: 92, ob_varita: 93, ob_baston: 94, ob_anillo: 95, ob_amuleto: 96, ob_corona: 97, ob_libro: 98, ob_pergamino: 99, ob_pluma: 100,
  ob_copa: 101, ob_frasco: 102, ob_bolsa: 103, ob_capa: 104, ob_botas: 105, ob_mascara: 106, ob_llave: 107, ob_campana: 108, ob_musica: 109, ob_reloj: 110, ob_gema: 111,
  ob_figurilla: 112, ob_calavera: 113, ob_herramienta: 114, ob_cuerda: 115, ob_espada: 116, ob_daga: 117, ob_hacha: 118, ob_lanza: 119, ob_arco: 120, ob_escudo: 121,
  ob_armadura: 122, ob_alfombra: 123, ob_escoba: 124, ob_automata: 125, flechas: 126, Angosto: 127, piedras: 128, charco: 129, mancha: 130, chispa: 131, quemado: 132,
  papeles: 133, grieta: 134, tela: 135, copo: 136, basurero: 137, fuego: 138, caos: 139, huellas: 140, prohibido: 141, calavera: 142, arena: 143, figura: 144,
  ilusion: 145, aviso: 146, moscas: 147, cristales: 148, libre: 149, pico: 150, nube: 151, cienaga: 152, bruma: 153, brujula: 154, peligro: 155, ave: 156, eco: 157,
  viento: 158, 'Entorno Natural': 159, 'Entorno Idílico': 160, 'Móvil': 161, 'Edificio Dedicado': 162, 'Sumamente Organizado': 163, 'Decoración de Calidad': 164,
  Vulgar: 165, 'Buen Aislamiento': 166, 'Galería': 167, 'Construcción de Calidad': 168, Defensas: 169, 'Construcción Propicia': 170, 'Forma Inadecuada': 171,
  'Al Raso': 172, Viviente: 173, 'Construcción Mental': 174, 'Caverna de Hielo': 175, Ilimitado: 176, Regio: 177, 'Laberíntico': 178, 'Subterráneo': 179, Deformado: 180,
  'Arquitectura Nefasta': 181, 'Techos Bajos': 182, 'Pequeño Foco': 183, 'Gran Foco': 184, 'Subacuático': 185, 'Iluminación de Calidad': 186, 'Iluminación Excesiva': 187,
  'Iluminación Mágica': 188, 'Iluminación Defectuosa': 189, 'Sin Iluminación': 190, Oculto: 191, Vulnerable: 192, Impenetrable: 193, 'Sin Marca de Sanctum': 194,
  'Distintivo Mayor': 195, 'Distintivo Menor': 196, 'Sin Almacenes': 197, 'Sin Decorar': 198, Invisible: 199, 'Lugar de Leyenda': 200, Infestado: 201,
  'Grandes Almacenes': 84, Estudio: 85, 'Entrada Majestuosa': 90, Palaciego: 41, 'Calefacción Excesiva': 138
};
const PLANTA_TAM = [1500, 1286];
const PLANTA = {
  escritorio: [1267, 216, 210, 203], estanteria: [644, 1150, 210, 100], atril: [216, 430, 210, 199], tablillas: [2, 1150, 210, 134], orbe: [1072, 636, 210, 178],
  astrolabio: [858, 823, 210, 155], cartas: [1072, 996, 210, 136], caldero: [216, 636, 210, 182], balanza: [430, 996, 210, 143], alambique: [430, 1150, 210, 118],
  ingredientes: [1072, 1150, 210, 80], pila: [2, 2, 209, 210], chimenea: [2, 823, 210, 169], adornos: [858, 1150, 210, 100], cama: [215, 2, 177, 210],
  armario: [1286, 996, 210, 136], quirurgica: [216, 1150, 210, 132], monolito: [396, 2, 186, 210], portal: [644, 996, 210, 138], potro: [644, 823, 210, 157],
  redil: [586, 2, 210, 210], telar: [800, 2, 209, 210], trono: [1013, 2, 165, 210], tumba: [858, 996, 210, 138], vacio: [430, 636, 210, 180], circulo: [1182, 2, 210, 210],
  mesareunion: [2, 636, 210, 183], brasero: [1286, 636, 210, 177], fuentevis: [839, 216, 210, 209], estantes: [858, 636, 210, 179], cocina: [430, 430, 210, 198],
  dormitorio: [644, 430, 210, 196], banco: [2, 996, 210, 150], sofa: [1286, 823, 210, 152], tesoro: [1072, 430, 210, 188], cofre: [216, 996, 210, 145],
  cajas: [644, 636, 210, 180], maceta: [2, 216, 206, 210], arbol: [1053, 216, 210, 209], altar: [1072, 823, 210, 155], aljibe: [212, 216, 208, 210],
  estanque: [1286, 430, 210, 185], pozo: [424, 216, 205, 210], estatua: [2, 430, 210, 202], forja: [858, 430, 210, 192], jaula: [633, 216, 202, 210],
  mapa: [430, 823, 210, 160], mecanismo: [216, 823, 210, 165]
};
const ruta = n => new URL('../../../img/lab/' + n, import.meta.url).href;
const F_ICONOS = ruta('iconos.webp'), F_PLANTA = ruta('planta.webp');

/* para HTML: el estilo de un elemento cuadrado que enseña ese icono (.labt-dibujo, css) */
const estiloIcono = k => { const i = ICONO[k], x = i % COLS, y = Math.floor(i / COLS); return 'background-image:url("' + F_ICONOS + '");background-size:' + COLS * 100 + '% ' + FILAS * 100 + '%;background-position:' + (x * 100 / (COLS - 1)).toFixed(3) + '% ' + (y * 100 / (FILAS - 1)).toFixed(3) + '%'; };
/* para el esquema (SVG), centrado en el origen */
const trozo = (f, tam, [x, y, w, h], an, al) => '<svg x="' + (-an / 2).toFixed(1) + '" y="' + (-al / 2).toFixed(1) + '" width="' + an.toFixed(1) + '" height="' + al.toFixed(1) + '" viewBox="' + [x, y, w, h].join(' ') + '" preserveAspectRatio="none"><image href="' + f + '" width="' + tam[0] + '" height="' + tam[1] + '"/></svg>';
const svgIcono = (k, lado) => trozo(F_ICONOS, [COLS * 128, FILAS * 128], [ICONO[k] % COLS * 128, Math.floor(ICONO[k] / COLS) * 128, 128, 128], lado, lado);
// un mueble en su sitio de an × al: llena el hueco si para eso no hay que deformarlo más de la cuenta (ESTIRA)
const ESTIRA = 1.6;
function svgPlanta(k, an, al) {
  const q = PLANTA[k], r = (an / al) / (q[2] / q[3]);
  if (r > ESTIRA) an *= ESTIRA / r; else if (r < 1 / ESTIRA) al *= r * ESTIRA;
  return trozo(F_PLANTA, PLANTA_TAM, q, an, al);
}

export { estiloIcono, ICONO, PLANTA, svgIcono, svgPlanta, trozo };
