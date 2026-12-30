/* El esquema del laboratorio: una planta como la de «Alianzas» (pág. 142), dibujada con lo que el laboratorio tiene.
   - El Tamaño da la superficie de todo el laboratorio, con sus habitaciones (50 m² con Tamaño 0 y unos 6 m² por punto, como en las fichas
     de la saga: Tamaño 4, unos 75 m²); la forma de la sala, sus muros y sus alrededores salen de las Virtudes y los Defectos de estructura.
   - Todo va a escala: un mueble mide siempre lo mismo (labplanodibujos.js) y nunca se dibuja más pequeño para que quepa. Las habitaciones
     le quitan sitio a la sala (como mucho, PARTE_HAB del total) y en la sala hay que poder pasar (LLENO). Lo que no tiene sitio no se dibuja:
     va en noCabe, y el esquema lo dice. El «Estudio» y la «Entrada Majestuosa», según el libro, no le quitan sitio al laboratorio.
   - Dentro va el equipo sin el que no hay laboratorio (EQUIPO), menos lo que falte por un Defecto, y lo que ponen los Distintivos, las demás
     Virtudes y Defectos (PINTA y, según su Especialización, DE_ESP) y los objetos mágicos, cada uno con su forma y su material (formaobjeto.js). Nada sale sin
     una Virtud, un Defecto o un objeto que lo diga, salvo los otros elementos que el jugador ponga.
     El Perfeccionamiento y el orden se ven en lo rectos que están los muebles. Lo que no tiene sitio en una planta
     (una leyenda, una maldición…) va en un sello, debajo.
   - Las cámaras de alrededor son las del laboratorio (lab.camaras: [{ n, t, sup, d }], de su editor), las que el sanctum tenga apuntadas
     o, si no, las del plano del libro. La forma de la sala, la que se elija (lab.forma, FORMAS_SALA) o la de sus Virtudes y Defectos.
   - lab.extras ([{ t, n, q, nota }]) son otros muebles y figuras de adorno, sin puntos: t, un dibujo de DIB.
   Cada cosa lleva su número, su línea en la leyenda y su tooltip, con el texto del libro. Todo es determinista: el mismo laboratorio sale
   siempre igual. modeloLab() da { svg, tres, leyenda, noCabe, espacio }; esquemaLab(), el elemento con la leyenda y los tooltips; los dibujos, en labplanodibujos.js. */
import { esc, h, tipOn } from '../base.js';
import { efectivo, efectoTxt, labCalc, modsTxt, tipoTxt } from './laboratory.js';
import { COMPACTOS, DIB, FUERA, SUELO } from './labplanodibujos.js';
import { aspecto, dibLab, enEsquema } from './formaobjeto.js';

const U = 40, M2 = 50, M2_PUNTO = 6.25, RAD = Math.PI / 180, ORO = 137.508;
const num = v => { const n = Number(v); return isFinite(n) ? n : 0; };
const n1 = v => (Math.round(v * 10) / 10).toString();
const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
const pol = (q, g) => [q * Math.cos(g * RAD), q * Math.sin(g * RAD)];
const mod = (a, n) => ((a % n) + n) % n;
const difA = (a, b) => Math.abs(mod(a - b + 180, 360) - 180);
const azar = s => { let x = 2166136261; for (const ch of String(s)) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return ((x >>> 0) % 1000) / 1000; };
const linea = L => 'M' + L.map(q => n1(q[0]) + ' ' + n1(q[1])).join('L');

/* ---------- el equipo necesario, el que tiene cualquier laboratorio: [clave, nombre, dibujo, dónde, ángulo, distancia al centro, texto del libro].
   Los ángulos, en grados desde la derecha y hacia abajo, siguen el plano del libro */
const L143 = ' («Alianzas», págs. 143–144)';
const EQUIPO = [
  ['escritorio', 'Escritorio', 'escritorio', 'muro', 146, 0, 'Como la creación o estudio de los Textos de Laboratorio es una parte importante del proceso del trabajo en el laboratorio, cada laboratorio suele estar equipado con un escritorio y un atril, y cuenta con material de escritura, como pergaminos, tintas y plumas.'],
  ['estanteria', 'Estantería para Libros', 'estanteria', 'muro', 168, 0, ''],
  ['alambique', 'Alambiques', 'alambique', 'muro', 92, 0, 'Los alambiques se utilizan para ayudar a purificar las mezclas de líquidos. En ellos se utiliza una gran red de tubos de vidrio o metal para producir vapor por calentamiento y condensarlo por enfriamiento.'],
  ['caldero', 'Caldero', 'caldero', 'libre', 62, .66, 'Se suele utilizar un gran caldero de latón o cobre para calentar o mezclar sustancias en grandes cantidades.'],
  ['ingredientes', 'Ingredientes', 'ingredientes', 'muro', 66, 0, 'Entre los ingredientes básicos están la arena, el carbón vegetal, pequeñas cantidades de plata, muchos líquidos (incluyendo agua), alcohol destilado (utilizado como disolvente) y aceite, así como diversos polvos y engrudos.'],
  ['atril', 'Atril', 'atril', 'libre', 140, .42, '=escritorio']
];
// para qué actividad sirve cada cosa: lo que falta con «Equipamiento Faltante» y lo que queda con «Elemental»
const DE_ACT = { 'Textos': ['escritorio', 'estanteria', 'atril'], 'Extracción de vis': ['alambique', 'caldero'], 'Objetos': ['alambique'], 'Hechizos': ['atril'], 'Experimentación': ['alambique', 'caldero', 'ingredientes'],
  'Rituales de longevidad': ['caldero', 'ingredientes', 'alambique'], 'Familiar': ['caldero'], 'Enseñanza': ['estanteria'] };
const FALTA_BASICO = ['alambique', 'atril'];
// el equipo especializado que traen «Gran Expansión» y «Pequeña Expansión», según la Especialización elegida
const DE_ESP = { 'Textos': 'tablillas', 'Extracción de vis': 'balanza', 'Objetos': 'herramientas', 'Hechizos': 'circulo', 'Experimentación': 'alambique', 'Rituales de longevidad': 'caldero', 'Familiar': 'jaula', 'Enseñanza': 'encerado',
  'Creo': 'maceta', 'Intellego': 'orbe', 'Muto': 'caldero', 'Perdo': 'brasero', 'Rego': 'balanza', 'Animal': 'adornos', 'Aquam': 'pila', 'Auram': 'cartas', 'Corpus': 'quirurgica', 'Herbam': 'maceta', 'Ignem': 'brasero', 'Imaginem': 'espejo',
  'Mentem': 'orbe', 'Terram': 'mapa', 'Vim': 'astrolabio' };
// los Distintivos: su dibujo y, si es una cosa del equipo, cuál sustituyen
const DIST = { 'Agua Corriente': 'aguacorriente', 'Alambique': 'alambique', 'Aljibe': 'aljibe', 'Altar': 'altar', 'Antecámara': 'antecamara', 'Árbol': 'arbol', 'Balanza': 'balanza', 'Balcón': 'balcon', 'Caldero': 'caldero',
  'Chimenea': 'chimenea', 'Círculo de Invocación': 'circulo', 'Encerado': 'encerado', 'Escritorio': 'escritorio', 'Espejo': 'espejo', 'Estanque': 'estanque', 'Estatua': 'estatua', 'Forja': 'forja', 'Ingenio Astronómico': 'astrolabio',
  'Jaula': 'jaula', 'Mapa': 'mapa', 'Mecanismo': 'mecanismo', 'Mesa Quirúrgica': 'quirurgica', 'Monolito': 'monolito', 'Muro': 'muro', 'Orbe': 'orbe', 'Portal': 'portal', 'Potro de Tortura': 'potro', 'Pozo': 'pozo', 'Redil Animal': 'redil',
  'Rueda': 'rueda', 'Techo Elevado': 'techo', 'Telar': 'telar', 'Trono': 'trono', 'Tumba': 'tumba', 'Vacío': 'vacio', 'Ventana': 'ventana' };
const AL_MURO = /^(alambique|altar|balcon|chimenea|encerado|escritorio|espejo|forja|mapa|muro|orbe|portal|astrolabio|telar|trono|ventana|aguacorriente|rueda|redil|jaula|tumba)$/;
const MUEBLE_MURO = /^(ob_retrato|basura|balanza|tablillas|quirurgica|estanteria|ingredientes|armario|cama|cofre|banco|herramientas|especimenes|hongos|retrato|sofa|pila|adornos|cartas|maceta)$/;

/* ---------- qué pinta cada Virtud o Defecto: m, muebles o figuras ([dibujo, dónde, cuántos]); y, otro mueble más; s, en el suelo ([dibujo, cuántos]);
   f, alrededor ([dibujo, cuántos]); g, un arreglo propio (muros, cámaras, luces…: en modeloLab); sin nada, un sello */
const PINTA = {
  'Amplio': { s: ['flechas', 2] }, 'Cima Montañosa': { f: ['pico', 9] }, 'Edificio Dedicado': { g: 'cerca' }, 'Elevado': { f: ['ave', 6] }, 'Móvil': { g: 'movil' },
  'Entorno Repugnante': { f: ['cienaga', 8] }, 'Expuesto': { f: ['viento', 6] }, 'Inestable': { s: ['grieta', 2] }, 'Piso Desigual': { s: ['piedras', 9] }, 'Vacío': { s: ['tela', 2] },
  'Angosto': { g: 'pasillos' }, 'Diminuto': { s: ['figura', 1] }, 'Mal Aislamiento': { f: ['eco', 6] },
  'Gran Expansión': { m: ['banco', 'muro', 3] }, 'Pequeña Expansión': { m: ['banco', 'muro', 1] }, 'Palaciego': { g: 'alfombra', m: ['sofa', 'libre', 2] }, 'Opulento': { g: 'alfombra', m: ['sofa', 'libre', 1] },
  'Calefacción de Calidad': { m: ['chimenea', 'muro', 2] }, 'Calefacción Excesiva': { m: ['chimenea', 'muro', 4] }, 'Calefacción Mágica': { m: ['brasero', 'libre', 3] }, 'Calefacción Deficiente': { s: ['copo', 4] },
  'Esclavos': { m: ['esclavo', 'libre', 3] }, 'Especímenes': { m: ['especimenes', 'muro', 1] }, 'Parque Zoológico': { m: ['jaula', 'muro', 2], z: 1 }, 'Plantas en Maceteros': { m: ['maceta', 'muro', 6] }, 'Vivienda': { m: ['cama', 'muro', 1], y: ['armario', 'muro', 1] },
  'Ayudante': { m: ['ayudante', 'libre', 1] }, 'Equipamiento de Calidad': { m: ['banco', 'muro', 1] }, 'Guardia': { m: ['guardia', 'puerta', 1] }, 'Herramientas de Calidad': { m: ['herramientas', 'muro', 1] }, 'Impecable': { s: ['chispa', 7], y: ['pila', 'muro', 1] },
  'Ingredientes Preciosos': { m: ['cofre', 'muro', 1] }, 'Ingredientes de Valor Incalculable': { m: ['tesoro', 'muro', 1] }, 'Ocupante': { m: ['persona', 'libre', 1] }, 'Sirviente': { m: ['sirviente', 'libre', 1] },
  'Sumamente Organizado': { g: 'cuadricula' }, 'Básico': { m: ['cajas', 'libre', 2] }, 'Dañado': { s: ['quemado', 1] }, 'Deficiencia Oculta': { s: ['aviso', 1] }, 'Desorganizado': { s: ['papeles', 6] }, 'Destrozado': { s: ['quemado', 3], m: ['roto', 'libre', 2] },
  'Equipamiento de Mala Calidad': { s: ['cristales', 4] }, 'Herramientas de Mala Calidad': { m: ['roto', 'muro', 1] }, 'Humedades': { s: ['charco', 5] }, 'Infestado': { g: 'plaga' }, 'Ingredientes Faltantes': { m: ['vacia', 'muro', 1] }, 'Ingredientes Pésimos': { m: ['saco', 'muro', 2] },
  'Ruinoso': { s: ['grieta', 4] }, 'Sucio': { s: ['mancha', 7], y: ['basura', 'muro', 1] }, 'Cuchitril': { s: ['basurero', 6] }, 'Elemental': { s: ['libre', 2] }, 'Equipamiento Faltante': { s: ['libre', 1] },
  'Guardián Mayor': { m: ['bestiamayor', 'libre', 1] }, 'Guardián Menor': { m: ['bestia', 'libre', 1] }, 'Horda Mayor': { m: ['duende', 'libre', 7] }, 'Horda Menor': { m: ['duende', 'libre', 3] }, 'Familiar': { m: ['familiar', 'libre', 1] },
  'Fuente de Vis': { m: ['fuentevis', 'libre', 1] }, 'Portal': { m: ['portal', 'muro', 1] }, 'Consciente': { m: ['ojo', 'muro', 1] }, 'Encantamiento': { m: ['runas', 'libre', 1] },
  'Equipamiento Perfecto': { m: ['banco', 'muro', 1], s: ['chispa', 3] }, 'Herramientas Perfectas': { m: ['herramientas', 'muro', 1] }, 'Ingredientes Feéricos': { m: ['hongos', 'muro', 1] }, 'Objeto Mágico': { m: ['magico', 'libre', 1] },
  'Preservado': { s: ['arena', 1] }, 'Suministros Inagotables': { m: ['cornucopia', 'muro', 1] }, 'Ubicuo': { f: ['brujula', 4] }, 'Velado': { f: ['bruma', 9] }, 'Volador': { f: ['nube', 9] },
  'Abismo': { m: ['vacio', 'libre', 1] }, 'Ardiente': { s: ['fuego', 12] }, 'Caótico': { s: ['caos', 4] }, 'Cubil': { m: ['dormida', 'muro', 1] }, 'Degenerativo': { s: ['moscas', 5] }, 'Embrujado': { m: ['fantasma', 'libre', 1] }, 'Gremlins': { m: ['gremlin', 'libre', 4] },
  'Habitantes': { m: ['criatura', 'libre', 3] }, 'Maldito': { s: ['calavera', 1] }, 'Precario': { f: ['peligro', 7] }, 'Predecesor': { m: ['retrato', 'muro', 1] }, 'Restricción': { s: ['prohibido', 1] }, 'Sacrificios': { m: ['sacrificio', 'libre', 1] },
  'Vía de Paso': { s: ['huellas', 3] }, 'Ilusión Menor': { s: ['ilusion', 1] }, 'Ilusión Mayor': { s: ['ilusion', 3] },
  'Decoración de Calidad': { g: 'tapices', y: ['adornos', 'muro', 1] }, 'Vulgar': { g: 'tapices', y: ['adornos', 'muro', 1] }, 'Buen Aislamiento': { g: 'cortina' }, 'Galería': { g: 'galeria' }, 'Construcción de Calidad': { g: 'sillares' }, 'Defensas': { g: 'almenas' }, 'Construcción Propicia': { g: 'contorno' },
  'Forma Inadecuada': { g: 'contorno' }, 'Al Raso': { g: 'contorno' }, 'Viviente': { g: 'contorno' }, 'Construcción Mental': { g: 'contorno' }, 'Caverna de Hielo': { g: 'contorno' }, 'Ilimitado': { g: 'infinito' }, 'Regio': { g: 'regio' }, 'Laberíntico': { g: 'laberinto' },
  'Subterráneo': { g: 'tierra' }, 'Deformado': { g: 'derrumbe' }, 'Arquitectura Nefasta': { g: 'puntas' }, 'Techos Bajos': { g: 'vigas' }, 'Pequeño Foco': { g: 'foco' }, 'Gran Foco': { g: 'foco' }, 'Subacuático': { g: 'agua' },
  'Entorno Natural': { g: 'paisaje' }, 'Entorno Idílico': { g: 'paisaje' },
  'Iluminación de Calidad': { g: 'luz' }, 'Iluminación Excesiva': { g: 'luz' }, 'Iluminación Mágica': { g: 'luz' }, 'Iluminación Defectuosa': { g: 'luz' },
  'Grandes Almacenes': { g: 'camara' }, 'Estudio': { g: 'camara' }, 'Entrada Majestuosa': { g: 'camara' }, 'Oculto': { g: 'entrada' }, 'Vulnerable': { g: 'entrada' }, 'Impenetrable': { g: 'entrada' }, 'Sin Marca de Sanctum': { g: 'marca' }
};
/* el paisaje de «Entorno Natural» e «Idílico»: por su nota o, si no, por la Especialización elegida */
const PAISAJES = [[/desierto|arena|duna/i, 'duna'], [/lago|r[ií]o|mar\b|agua|costa|isla|playa/i, 'ola'], [/monta|roca|pe[ñn]|cueva|caverna|barranc|sierra/i, 'roca'], [/bosque|[áa]rbol|selva|jard[ií]n|valle/i, 'arbol'],
  [/volc/i, 'peligro'], [/Aquam/, 'ola'], [/Ignem/, 'duna'], [/Terram/, 'roca'], [/Auram/, 'nube']];
const paisaje = x => (PAISAJES.find(q => q[0].test(x.nota || '')) || PAISAJES.find(q => q[0].test((x.sel || []).join(' '))) || [0, 'arbol'])[1];

/* ---------- las cámaras: [clave, nombre, m², dibujo, texto] */
const T_SALA = 'Muchos magi tienen una sala de reuniones antes de entrar en sus sancta, para así poder saludar y recibir a sus visitantes sin tener que invitarlos a pasar dentro. («Alianzas», pág. 140)';
const CAMARAS = [
  ['almacen', 'Almacén', 4, 'estantes', 'Por lo general, los almacenes de vis y otros ingredientes de gran valor se colocan en un rincón seguro del laboratorio. («Alianzas», pág. 144)'],
  ['dormitorio', 'Dormitorio', 6, 'dormitorio', 'Es más habitual que un magus tenga sus habitaciones en un espacio separado, que suele estar cerca o adyacente a la cámara principal del laboratorio. («Alianzas», pág. 144)'],
  ['sala', 'Sala de Reuniones', 5, 'mesareunion', T_SALA],
  ['entrada', '', 2.6, '', ''],
  ['letrina', 'Letrina', 2, 'letrina', '']
];
const DIB_CAMARA = [[/dormi|alcoba|habitaci/i, 'dormitorio'], [/bibliot|script|lectura/i, 'biblioteca'], [/almac|despensa|bodega/i, 'estantes'], [/reuni|sala|recib|ante/i, 'mesareunion'], [/cocina/i, 'cocina'], [/letrina|ba[ñn]o/i, 'letrina'], [/estudio|galer|exposi/i, 'vitrinas']];

// lo que puede ser una habitación añadida en el editor: [clave, nombre, dibujo, m² de partida]
const TIPOS_CAMARA = [['almacen', 'Almacén', 'estantes', 4], ['dormitorio', 'Dormitorio', 'dormitorio', 6], ['sala', 'Sala de Reuniones', 'mesareunion', 5], ['biblioteca', 'Biblioteca', 'biblioteca', 8],
  ['cocina', 'Cocina', 'cocina', 6], ['letrina', 'Letrina', 'letrina', 2], ['galeria', 'Estudio', 'vitrinas', 7], ['otra', 'Otra', 'camara', 6]];
// lo que lleva una habitación donde no caben todos sus muebles
const LO_JUSTO = { dormitorio: 'cama', estantes: 'estanteria', alacena: 'estantes', mesareunion: 'pedestal', biblioteca: 'estanteria', cocina: 'chimenea', vitrinas: 'estanteria', camara: 'cofre', columnas: 'vestibulo' };
const tipoCamara = n => (TIPOS_CAMARA.find(t => t[2] === (DIB_CAMARA.find(q => q[0].test(n)) || [0, 'camara'])[1]) || TIPOS_CAMARA[7])[0];

/* ---------- el texto de cada tooltip (HTML ya escapado) */
const tip = (n, tag, ef, txt, mas) => '<b>' + esc(n) + '</b>' + (tag ? '<i>' + esc(tag) + '</i>' : '') + (ef ? '<span class="lpt-e">' + esc(ef) + '</span>' : '') + (mas || []).filter(Boolean).map(t => '<span>' + esc(t) + '</span>').join('') + (txt ? '<span class="lpt-t">' + esc(txt) + '</span>' : '');

/* ---------- la geometría: ρ(ángulo), la distancia del centro al muro. Todas las salas son «estrelladas»: desde el centro se ve todo el muro */
const FORMAS = {
  circulo: () => 1,
  poligono: k => g => { const s = 360 / k, a = mod(g + 90 + s / 2, s) - s / 2; return Math.cos(Math.PI / k) / Math.cos(a * RAD); },
  larga: g => Math.min(1.6 / Math.max(1e-6, Math.abs(Math.cos(g * RAD))), 1.6 * Math.tan(24 * RAD) / Math.max(1e-6, Math.abs(Math.sin(g * RAD)))),
  viva: g => 1 + .07 * Math.sin(3 * g * RAD + .5) + .05 * Math.sin(5 * g * RAD + 1.2),
  cueva: g => 1 + .05 * Math.sin(4 * g * RAD) + .035 * Math.sin(9 * g * RAD + 2) + .02 * Math.sin(17 * g * RAD),
  casco: g => 1 / Math.sqrt((Math.cos(g * RAD) / 1.5) ** 2 + (Math.sin(g * RAD) / .78) ** 2),
  // (the corners fall on multiples of 3 degrees, the step the walls are drawn with)
  rectangulo: g => Math.min(1 / Math.max(1e-6, Math.abs(Math.cos(g * RAD))), Math.tan(36 * RAD) / Math.max(1e-6, Math.abs(Math.sin(g * RAD)))),
  ovalo: g => 1 / Math.sqrt(Math.cos(g * RAD) ** 2 + (Math.sin(g * RAD) / .72) ** 2),
  cruz: g => { const c = Math.abs(Math.cos(g * RAD)), s = Math.abs(Math.sin(g * RAD)), a = Math.tan(33 * RAD); return Math.max(Math.min(1 / Math.max(1e-6, c), a / Math.max(1e-6, s)), Math.min(a / Math.max(1e-6, c), 1 / Math.max(1e-6, s))); }
};
/* las que se eligen en el editor (lab.forma): [clave, nombre, ρ]; sin ninguna, la que digan sus Virtudes y Defectos o la circular */
const FORMAS_SALA = [['circular', 'Circular', FORMAS.circulo], ['ovalada', 'Ovalada', FORMAS.ovalo], ['cuadrada', 'Cuadrada', FORMAS.poligono(4)], ['rectangular', 'Rectangular', FORMAS.rectangulo], ['alargada', 'Alargada', FORMAS.larga],
  ['pentagonal', 'Pentagonal', FORMAS.poligono(5)], ['hexagonal', 'Hexagonal', FORMAS.poligono(6)], ['octogonal', 'Octogonal', FORMAS.poligono(8)], ['cruz', 'En cruz', FORMAS.cruz], ['irregular', 'Irregular (cueva)', FORMAS.cueva]];
/* el tipo de laboratorio: de qué está hecho y qué lo rodea. Los de siempre se eligen en el editor (lab.tipo, solo el aspecto: ni puntos ni reglas);
   los demás solo salen de sus Virtudes y Defectos, que mandan. [clave, nombre, forma de partida al elegirlo, dibujo de la tarjeta] */
const TIPOS_LAB = [
  ['torre', 'Torre', FORMAS.circulo, '<path d="M14 40V14H34V40Z"/><path d="M11 14V6H16V9H21.5V6H26.5V9H32V6H37V14Z"/><path d="M21 40V32Q24 28 27 32V40M24 18V24"/>'],
  ['casa', 'Casa', FORMAS.rectangulo, '<path d="M10 40V22H38V40Z"/><path d="M6 23L24 7L42 23Z"/><path d="M20 40V29H28V40M13 27H17V32H13ZM31 27H35V32H31Z"/>'],
  ['salon', 'Salón', FORMAS.poligono(8), '<path d="M7 40V36H41V40Z"/><path d="M6 17L24 6L42 17Z"/><path d="M10 36V17H15V36M21.5 36V17H26.5V36M33 36V17H38V36"/>'],
  ['cripta', 'Cripta', FORMAS.cruz, '<path d="M4 12H44V41H4Z"/><path d="M11 41V27Q11 17 24 17T37 27V41Z"/><path d="M24 22V33M19.5 26H28.5M4 12L10 7M15 12L21 7M26 12L32 7M37 12L43 7"/>'],
  ['cueva', 'Cueva', FORMAS.cueva, '<path d="M3 41L9 22L17 15L25 6L34 14L40 25L45 41Z"/><path d="M13 41Q12 26 24 24T35 41Z"/><path d="M19 25L21 31L23 24M27 24L28.5 29L31 26"/>']
];
const NOMBRE_TIPO = { raso: 'Al raso', hielo: 'Caverna de hielo', mental: 'Construcción mental', viviente: 'Viviente', agua: 'Bajo el agua', barco: 'Barco', carro: 'Laboratorio móvil', nube: 'Volador' };
function tipoLab(lab, sc) {
  lab = lab || {}; sc = sc || {};
  const V = lab.vd || [], hay = n => V.some(x => x.n === n), texto = String(lab.desc || '') + ' ' + V.map(x => x.nota || '').join(' ');
  const k = hay('Al Raso') ? 'raso' : hay('Caverna de Hielo') ? 'hielo' : hay('Construcción Mental') ? 'mental' : hay('Viviente') ? 'viviente' : hay('Subacuático') ? 'agua'
    : hay('Móvil') ? (/barco|nave|nav[ií]o|galera|buque/i.test(texto) ? 'barco' : 'carro') : hay('Volador') ? 'nube' : '';
  if (k) return { k: k, n: NOMBRE_TIPO[k], fijo: true };
  const t = TIPOS_LAB.find(q => q[0] === lab.tipo) || TIPOS_LAB.find(q => q[0] === (hay('Subterráneo') ? (/cueva|caverna|gruta/i.test(texto) ? 'cueva' : 'cripta') : lab.forma === 'irregular' ? 'cueva' : hay('Palaciego') ? 'salon'
    : sc.donde === 'torre' || hay('Elevado') ? 'torre' : sc.donde === 'cabana' || hay('Edificio Dedicado') ? 'casa' : 'torre'));
  return { k: t[0], n: t[1] };
}
const choca = (a, b, m) => {   // two turned rectangles { x, y, w, d, g } closer than m
  const ejes = [a.g, a.g + 90, b.g, b.g + 90], dx = b.x - a.x, dy = b.y - a.y;
  return ejes.every(g => {
    const cx = Math.cos(g * RAD), sy = Math.sin(g * RAD), ext = o => (o.w / 2) * Math.abs(Math.cos((o.g - g) * RAD)) + (o.d / 2) * Math.abs(Math.sin((o.g - g) * RAD));
    return Math.abs(dx * cx + dy * sy) < ext(a) + ext(b) + m;
  });
};
const metros = t => { const m = /(\d+(?:[.,]\d+)?)/.exec(t || ''); return m ? Number(m[1].replace(',', '.')) : 0; };

const areaDe = tam => Math.max(12, M2 + M2_PUNTO * tam);
/* las cuentas del sitio: la parte del laboratorio que pueden ocupar las habitaciones, la del suelo de la sala que pueden ocupar las cosas (el
   resto es para pasar), los m² que la sala se queda antes de poner las habitaciones de siempre y desde cuántos m² hay una entrada aparte */
const PARTE_HAB = .5, LLENO = .6, SALA_MIN = 26, CON_ENTRADA = 30, M2_ENTRADA = 2.6, M2_GRANDES = 12;
/* el Perfeccionamiento: cada punto deja llenar algo más el suelo (hasta LLENO_MAX) y cambiar dos muebles por otros más pequeños (COMPACTOS), que
   solo se usan si sin ellos algo no cabe */
/* y, antes que eso, subir cosas, también solo si falta sitio: con +1, a baldas en la pared; con +2, a una viga; con +3, a un altillo, más largo con
   cada punto. Lo que se sube no ocupa suelo: queda para los muebles de las Virtudes. Primero, lo corriente (el equipo y los otros elementos) */
const SUBE = { pared: [1, 'en una balda alta'], techo: [2, 'colgado de una viga'], altillo: [3, 'en el altillo'] };
const DONDE_SUBE = { estanteria: 'pared', ingredientes: 'pared', herramientas: 'pared', especimenes: 'pared', tablillas: 'pared', adornos: 'pared', hongos: 'pared', vacia: 'pared', caldero: 'techo', maceta: 'techo', jaula: 'techo',
  cofre: 'altillo', tesoro: 'altillo', cajas: 'altillo', saco: 'altillo', armario: 'altillo', cama: 'altillo', sofa: 'altillo', roto: 'altillo' };
const ALTOS = /^(estanteria|k_estanteria|armario|chimenea|k_chimenea|espejo|forja|trono|portal|ventana|mapa|encerado|arbol|estatua|monolito|telar|techo|balcon|muro|aguacorriente|rueda|potro|mecanismo|observatorio|bestiamayor|vacia|hongos|especimenes|herramientas)$/;
const LLENO_PERF = .03, LLENO_MAX = .8, COMPACTOS_PERF = 2;
/* «Angosto»: el pasillo, de pared a pared, y los cuartos a sus lados: [cuánto se aparta de la puerta, cuántos tabiques de través (dos, a los dos lados)],
   del mejor al más sencillo. Se queda el primero con el que cabe lo mismo que sin él (calculaLab) */
const PASILLOS = [2, 1, -1, 0].flatMap(t => (t ? [0, 28, -28] : [0, 28, -28, 56, -56, 80, -80]).map(v => [v, t]));
const ANCHO_PASILLO = 44, HUECO = 28;
/* las habitaciones que son una Virtud: [Virtud, clave, dibujo, m²]. La Virtud trae la suya o, si el laboratorio ya tiene una de esa clase, es esa.
   En un laboratorio sin sitio para una alcoba, la «Vivienda» es una cama y un armario en la propia sala */
const HAB_VD = [['Vivienda', 'dormitorio', 'dormitorio', 6], ['Grandes Almacenes', 'almacen', 'estantes', M2_GRANDES], ['Estudio', 'galeria', 'vitrinas', 7]];
const supVd = (q, area) => (q[0] === 'Estudio' ? Math.min(q[3], area * .16) : q[3]);
const conVd = (lab, n) => (lab.vd || []).some(x => x.n === n);
/* las del plano del libro que caben sin quitarle a la sala lo que necesita: en un laboratorio pequeño, ninguna */
function estandarDe(lab, area) {
  let queda = area - SALA_MIN - M2_ENTRADA - (conVd(lab, 'Grandes Almacenes') ? M2_GRANDES : 0) - (conVd(lab, 'Vivienda') ? 6 : 0);
  const si = new Set(['entrada']);
  ['letrina', 'almacen', 'sala'].forEach(k => {
    const q = CAMARAS.find(z => z[0] === k);
    if ((k === 'almacen' && (conVd(lab, 'Sin Almacenes') || conVd(lab, 'Grandes Almacenes'))) || q[2] > queda) return;
    queda -= q[2]; si.add(k);
  });
  return CAMARAS.filter(q => si.has(q[0]));
}
const delSanctum = sc => ((sc || {}).camaras || []).filter(x => x && x.n && !/laborator/i.test(x.n));
/* las habitaciones que el esquema dibuja si el laboratorio no tiene las suyas, como lab.camaras: con ellas empieza el editor */
function camarasDe(lab, D, sc) {
  const L = delSanctum(sc);
  if (L.length) return L.map(x => ({ n: x.n, t: tipoCamara(x.n), sup: Math.round(metros(x.sup) || 6), d: x.d || '' }));
  return estandarDe(lab, areaDe(labCalc(lab, D).car['Tamaño'])).filter(q => q[0] !== 'entrada').map(q => ({ n: q[1], t: q[0], sup: q[2], d: '' }));
}

/* para el editor: las habitaciones de sus Virtudes, [{ vd, t, sup, i }]; i, cuál de las suyas es (-1: la pone la Virtud; sup 0: no es un cuarto aparte) */
function habitacionesVd(lab, D, sc) {
  const L = Array.isArray(lab.camaras) ? lab.camaras : camarasDe(lab, D, sc), area = areaDe(labCalc(lab, D).car['Tamaño']);
  return HAB_VD.filter(q => conVd(lab, q[0])).map(q => ({ vd: q[0], t: q[1], sup: q[0] === 'Vivienda' && area < CON_ENTRADA ? 0 : supVd(q, area), i: L.findIndex(x => x.t === q[1]) }));
}

let uid = 0;
/* lab: el laboratorio (o null: uno estándar); D: las reglas (data/laboratorio.json); sc: el sanctum del magus, si lo hay */
// (the last ones, kept: the editor asks for the same one several times to know whether something else fits)
const hechos = new Map();
function modeloLab(lab, D, sc) {
  const k = JSON.stringify([lab, sc]);
  let m = hechos.get(k);
  if (!m) { m = calculaLab(lab, D, sc); if (hechos.size > 24) hechos.delete(hechos.keys().next().value); hechos.set(k, m); }
  return m;
}
function calculaLab(lab, D, sc) {
  // when something is left out, other ways of arranging the room, and the one that leaves out the least
  let mejor = null;
  for (let i = 0; i < 8; i++) { const m = trazaLab(lab, D, sc, i); if (!mejor || m.pena < mejor.pena) mejor = m; if (!m.pena || (m.espacio.ocupado > m.espacio.tope * .98 && m.noCabe.every(x => !x.mueb))) break; }
  // still something out: up go as few things as is enough, as high as its Refinement allows; first the ordinary ones
  const perf = Math.max(0, Math.round(labCalc(lab || {}, D).car['Perfeccionamiento']));
  let alto = null;
  if (mejor.pena && perf && mejor.tres.tipo !== 'raso') {
    const S = mejor.subibles, prueba = L => {
      if (!L.length) return;
      for (let i = 0; i < 5 && mejor.pena; i++) { const a = { n: perf, L: new Map(L.map(q => [q.id, q])) }, m = trazaLab(lab, D, sc, i, null, null, a); if (m.pena < mejor.pena) { mejor = m; alto = a; } }
    };
    let antes = 0;
    for (const suyo of [false, true]) for (let n = 1; n <= Math.min(perf, 3) && mejor.pena; n++) {
      const L = S.filter(q => SUBE[q.a][0] <= n && (suyo || q.comun));
      if (L.length > antes) { antes = L.length; prueba(L); }
    }
  }
  // still something out: the compact furniture its Refinement allows, as little as is enough (first where the usual one does not fit, then the
  // k that save the most space)
  const max = mejor.pena ? perf * COMPACTOS_PERF : 0;
  if (max && mejor.piezas.length) {
    const P = mejor.piezas.slice().sort((a, b) => b[1] - a[1]).map(q => q[0]), tope = Math.min(max, P.length);
    for (let k = 0; mejor.pena; k = k ? Math.min(tope, k * 2) : 1) {
      for (let i = 0; i < 4 && mejor.pena; i++) { const m = trazaLab(lab, D, sc, i, { max: max, ya: new Set(P.slice(0, k)) }, null, alto); if (m.pena < mejor.pena) mejor = m; }
      if (k >= tope) break;
    }
  }
  if (((lab || {}).vd || []).some(x => x.n === 'Angosto')) for (const q of PASILLOS) { const m = trazaLab(lab, D, sc, 1, null, q, alto); if (m.pena <= mejor.pena && m.conPasillo) return m; }
  return mejor;
}
function trazaLab(lab, D, sc, intento, comp, pasillo, alto) {
  lab = lab || {}; sc = sc || {};
  const id = 'lp' + (++uid), calc = labCalc(lab, D), car = calc.car, vds = (lab.vd || []).filter(x => D.vd.some(v => v.n === x.n));
  const tiene = n => vds.some(x => x.n === n || (/Mágica$/.test(x.n) && x.alt === n)), cuantos = n => vds.filter(x => x.n === n).length;
  const luzM = vds.find(x => x.n === 'Iluminación Mágica');
  const texto = String(lab.desc || '') + ' ' + vds.map(x => x.nota || '').join(' ');
  const tipo = tipoLab(lab, sc), delTipo = !tipo.fijo && TIPOS_LAB.find(q => q[0] === lab.tipo);
  const raso = tiene('Al Raso'), sotano = tiene('Subterráneo'), hielo = tiene('Caverna de Hielo');
  const barco = tiene('Móvil') && /barco|nave|nav[ií]o|galera|buque/i.test(texto);

  // ---- la sala y sus cámaras
  const area = areaDe(car['Tamaño']), elegida = FORMAS_SALA.find(q => q[0] === lab.forma);
  const forma = elegida ? elegida[2] : tiene('Forma Inadecuada') ? FORMAS.larga : tiene('Construcción Propicia') ? FORMAS.poligono(/pent[aá]/i.test(texto) ? 5 : /oct[aóo]g/i.test(texto) ? 8 : 6) : tiene('Viviente') || tiene('Construcción Mental') ? FORMAS.viva
    : hielo || (sotano && /cueva|caverna|gruta/i.test(texto)) ? FORMAS.cueva : barco ? FORMAS.casco : delTipo ? delTipo[2] : FORMAS.circulo;
  const aPie = !tiene('Elevado') && !sotano && !tiene('Volador') && sc.donde !== 'torre' && (tiene('Edificio Dedicado') || tiene('Vulnerable') || tiene('Móvil') || sc.donde === 'cabana');
  const suyas = Array.isArray(lab.camaras) ? lab.camaras.filter(Boolean) : null, propias = delSanctum(sc);
  let cams = [];
  const camFuera = [];   // the rooms there is no space for
  if (!raso) {
    const base = k => CAMARAS.find(q => q[0] === k).slice();
    if (suyas) {
      cams = suyas.map((x, i) => { const t = TIPOS_CAMARA.find(q => q[0] === x.t) || TIPOS_CAMARA[7], m2 = Math.min(60, Math.max(1.5, num(x.sup) || t[3])); return ['c' + i, x.n || t[1], m2, t[2], x.d || '', n1(m2) + ' m²', true]; });
      cams.push(base('entrada'));
    } else if (propias.length) {
      cams = propias.map((x, i) => ['c' + i, x.n, Math.min(60, Math.max(1.5, metros(x.sup) || 6)), (DIB_CAMARA.find(q => q[0].test(x.n)) || [0, 'camara'])[1], x.d || '', x.sup || '6 m²']);
      cams.push(base('entrada'));
    } else cams = estandarDe(lab, area).map(q => q.slice());
    if (tiene('Sin Almacenes')) cams = cams.filter(q => q[3] !== 'estantes' || !(q[6] || /almac/i.test(q[1])));
    // (q[7]: the Virtue a room is)
    HAB_VD.filter(v => tiene(v[0])).forEach(v => {
      let q = cams.find(z => z[3] === v[2]);
      if (!q) {
        if (v[0] === 'Vivienda' && area < CON_ENTRADA) return;
        q = [v[1], v[0] === 'Vivienda' ? 'Dormitorio' : v[0], supVd(v, area), v[2], ''];
        if (v[0] === 'Estudio') cams.splice(Math.max(0, cams.length - 2), 0, q); else cams.unshift(q);
      }
      q[7] = v[0];
      if (v[0] === 'Grandes Almacenes') { q[2] = Math.max(q[2], M2_GRANDES); q[3] = 'alacena'; }
    });
    const en = cams.find(q => q[0] === 'entrada');
    if (tiene('Entrada Majestuosa')) { en[1] = en[7] = 'Entrada Majestuosa'; en[2] = Math.min(8, area * .16); en[3] = 'columnas'; }
    else if (aPie) { en[1] = 'Vestíbulo'; en[3] = 'vestibulo'; en[4] = '#puerta'; }
    else { en[1] = 'Escalera'; en[3] = 'escalera'; en[4] = '#escalera'; }
  }
  // the outer ones take no space from the laboratory (the book, in both Virtues); the rest, up to their part of it: the last ones stay out
  const aparte = q => q[7] === 'Estudio' || q[7] === 'Entrada Majestuosa', deLaCasa = q => q[0] === 'entrada' || !!q[7];
  if (area < CON_ENTRADA) cams = cams.filter(q => q[0] !== 'entrada' || aparte(q));   // (in a very small one the door opens into the room itself)
  const aFuera = () => cams.reduce((s, q) => s + (aparte(q) ? q[2] : 0), 0), aDentro = () => cams.reduce((s, q) => s + (aparte(q) ? 0 : q[2]), 0);
  const saca = () => { let i = cams.length - 1; while (i >= 0 && deLaCasa(cams[i])) i--; if (i < 0) i = cams.findIndex(q => q[0] !== 'entrada'); if (i < 0) return false; camFuera.unshift(cams.splice(i, 1)[0]); return true; };
  while (aDentro() > area * PARTE_HAB + .01 && saca());
  let a2 = 0;
  for (let g = 0; g < 360; g++) a2 += forma(g) ** 2 * RAD / 2;
  // the outline holds the laboratory with its rooms, side by side along the outer wall; each has its inner wall at Qs[i] of the way to it
  const PROF = [.46, .5, .54, .58, .62, .66, .7, .76, .42, .38, .34, .3];
  const INI = -118 + [0, 0, -9, 9, 0, -14, 14, 5][intento];   // where the first one begins
  let k = 1, R = 1, arcos = [], enseres = [], Qs = [];
  const rho = g => k * forma(g);
  const arcoDe = (q, a, Q) => { let g = a, s = 0; while ((s < q[2] * U * U || (q[0] === 'entrada' && g - a < 13)) && g < a + 300) { s += rho(g) ** 2 * (1 - Q * Q) * RAD / 2; g++; } return [a, g]; };
  // the furniture of a room, at its size: where it goes, or null if the room is too small or too narrow for it
  const amuebla = (q, [a, b], Q, dib) => {
    const m = (a + b) / 2, re = rho(m), rm = re * (1 + Q) / 2;
    if (q[3] === 'escalera') { const [x, y] = pol(rm + 2, m); return { x: x, y: y, g: 0, r: Math.min(34, re * (1 - Q) / 2 - 8, rm * Math.sin(Math.min(80, (b - a) / 2) * RAD) - 7) }; }
    const [w, d] = DIB[dib], p1 = pol(rho(m - 3), m - 3), p2 = pol(rho(m + 3), m + 3), muro = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) / RAD;
    // the places to try, from the middle of the room outwards; against the wall first, then turned little by little
    const P = [], pr = Math.max(5, re * (1 - Q) / 12), pg = (b - a) / 12;
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) P.push([Math.hypot(i * pr, j * pg * RAD * rm), pol(rm + 2 + i * pr, m + j * pg)]);
    P.sort((u, v) => u[0] - v[0]);
    for (const t of [muro, m + 90, muro + 90, m, muro + 15, muro - 15, muro + 30, muro - 30, muro + 45, muro + 60, muro - 60, muro + 75, muro - 75]) {
      const cs = Math.cos(t * RAD), sn = Math.sin(t * RAD);
      for (const [, [x, y]] of P) if ([[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]].every(([u, v]) => { const px = x + u * w / 2 * cs - v * d / 2 * sn, py = y + u * w / 2 * sn + v * d / 2 * cs, g = Math.atan2(py, px) / RAD, l = Math.hypot(px, py), mg = 5 / l / RAD; return l < rho(g) - 2 && l > rho(g) * Q + 5 && mod(g - a, 360) > mg && mod(g - a, 360) < b - a - mg; })) return { x: x, y: y, g: t, dib: dib };
    }
    return null;
  };
  // each room as deep as its furniture needs; the entrance, as the meeting room it opens into. → whether they leave room for the wall
  const traza = () => {
    k = U * Math.sqrt((area + aFuera()) / a2); R = Math.max(...Array.from({ length: 72 }, (_, i) => rho(i * 5)));
    const junta = (i, j) => cams[i] && cams[j] && [cams[i], cams[j]].some(q => q[0] === 'entrada') && [cams[i], cams[j]].some(q => q[0] === 'sala' || q[3] === 'mesareunion');
    for (const max of [.76, .54, .46, .34]) {
      let g = INI;
      arcos = []; enseres = []; Qs = [];
      cams.forEach((q, i) => {
        let mejor = null;
        for (const dib of [q[3], LO_JUSTO[q[3]]].filter(Boolean)) {
          for (const z of junta(i, i - 1) ? [Qs[i - 1]] : PROF.filter(z => z <= max)) {
            const a = arcoDe(q, g, z), e = amuebla(q, a, z, dib);
            if (!mejor || e) mejor = [a, e, z];
            if (e) break;
          }
          if (mejor[1]) break;
        }
        arcos.push(mejor[0]); enseres.push(mejor[1]); Qs.push(mejor[2]); g = mejor[0][1];
      });
      if (g - INI <= 240) return true;
    }
    return false;
  };
  while (!traza() && saca());
  const c0 = cams.length ? arcos[0][0] : 0, c1 = cams.length ? arcos[arcos.length - 1][1] : 0;
  const enCam = g => cams.length > 0 && mod(g - c0, 360) < c1 - c0;
  const qEn = g => { const x = mod(g - c0, 360) + c0, i = arcos.findIndex(q => x < q[1]); return Qs[i < 0 ? Qs.length - 1 : i]; };
  const rl = g => (enCam(g) ? qEn(g) * rho(g) - 5 : rho(g));   // the wall of the laboratory itself: the inner one before the chambers
  const dentro = (x, y, m) => Math.hypot(x, y) <= rl(Math.atan2(y, x) / RAD) - m;
  const cabe = (o, m) => { const cs = Math.cos(o.g * RAD), sn = Math.sin(o.g * RAD); return [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].every(([a, b]) => { const u = a * o.w / 2, v = b * o.d / 2; return dentro(o.x + u * cs - v * sn, o.y + u * sn + v * cs, m); }); };

  // ---- lo mismo, sin dibujar: con esto se levanta la vista en 3D (lab3d.js). Medidas en px del plano (U por metro); e, su entrada en la leyenda
  const tres = { tipo: tipo.k, U: U, piezas: [], suelo: [], fuera: [], camaras: [], tabiques: [], puertas: [], gestos: [] };
  // ---- lo que se numera: { n, k: grupo, nom, tip }
  const entradas = [];
  const apunta = (grupo, nom, t) => { const x = { n: 0, k: grupo, nom: nom, tip: t }; entradas.push(x); return x; };
  const g_ = (x, dentroT, tr, cls) => '<g class="lp-e' + (cls ? ' ' + cls : '') + '" data-e="' + entradas.indexOf(x) + '"' + (tr ? ' transform="' + tr + '"' : '') + '>' + dentroT + '</g>';
  const puestos = [], marcas = [], capas = { fuera: '', muro: '', piso: '', suelo: '', camaras: '', cosas: '', encima: '' };
  const marca = (x, px, py, o) => { if (!marcas.some(m => m.x === x)) marcas.push({ x: x, px: px, py: py, o: o }); };
  const defDist = n => D.distintivos.find(z => z.n === n);
  const infoVd = x => {
    const d0 = D.vd.find(v => v.n === x.n), d = efectivo(d0, x, D), o = x.por && (lab.obj || []).find(z => z.id === x.por), di = x.dist && defDist(x.dist);
    const L = (x.sel || []).filter(Boolean);
    return { d: d0, nom: x.dist ? x.dist + ' (' + x.n + ')' : x.n, t: tip(x.dist || x.n, (x.dist ? x.n + ' · ' : '') + tipoTxt(d0), efectoTxt(d), d0.txt, [
      di ? di.txt : '', L.length ? 'Especialización: ' + L.join(', ') + '.' : '', x.alt && /Mágica$/.test(x.n) ? 'Funciona como ' + x.alt + '.' : '', o ? 'Por ' + (o.n || 'un objeto') + ', sin ocupar sitio.' : '', x.nota ? 'Nota: ' + x.nota : '']) };
  };

  // the doors: [angle, radius, kind], with their swing kept free
  const puertas = [];
  const iSala = cams.findIndex(q => q[0] === 'sala' || q[3] === 'mesareunion'), iEnt = cams.findIndex(q => q[0] === 'entrada'), porSala = iSala >= 0 && Math.abs(iSala - iEnt) === 1;
  let entrada = null;
  cams.forEach((q, i) => {
    const g = (arcos[i][0] + arcos[i][1]) / 2;
    if (i === iEnt && porSala) return;
    puertas.push(g);
    if (i === (porSala ? iSala : iEnt)) entrada = g;
  });
  // without a chamber for the entrance, the door is in the wall of the laboratory itself, out of the chambers, and the mark beside it
  const gPuerta = iEnt >= 0 ? (arcos[iEnt][0] + arcos[iEnt][1]) / 2 : raso ? -72 : cams.length ? c0 - 34 / rho(c0 - 10) / RAD : -90;
  if (iEnt < 0) entrada = raso ? -90 : gPuerta - 38 / rho(gPuerta) / RAD;
  // (the floor by a door, free: a step in front of it)
  puertas.concat(iEnt < 0 && !raso ? [gPuerta] : []).forEach(g => { const [x, y] = pol(rl(g) - 15, g); puestos.push({ x: x, y: y, w: 30, d: 30, g: g }); });

  // ---- colocar: contra el muro, suelto o en el centro
  const desorden = tiene('Desorganizado') || tiene('Cuchitril') ? 13 : tiene('Destrozado') || tiene('Caótico') ? 18 : tiene('Sumamente Organizado') || car['Perfeccionamiento'] >= 3 ? 0 : Math.max(0, 3 - car['Perfeccionamiento'] * 1.5);
  let aSala = 0, ocupa = 0;   // the floor of the room and what stands on it, in m²
  for (let g = 0; g < 360; g++) aSala += rl(g) ** 2 * RAD / 2 / (U * U);
  const perf = Math.max(0, car['Perfeccionamiento']), tope = aSala * Math.min(LLENO_MAX, (tiene('Angosto') ? .75 : LLENO) + perf * LLENO_PERF);
  // the guards, always at the entrance: at both sides of its door, in its chamber or, without one, against the wall of the laboratory;
  // where there is no room left inside, outside. They keep their place before the furniture
  const guardias = [];
  {
    const n = vds.filter(x => ((PINTA[x.n] || {}).m || [])[1] === 'puerta').length + (Array.isArray(lab.extras) ? lab.extras : []).reduce((t, x) => t + (x && x.t === 'guardia' ? Math.min(12, Math.max(1, Math.round(num(x.q)) || 1)) : 0), 0);
    const [w, d] = DIB.guardia, cs = Math.cos(gPuerta * RAD), sn = Math.sin(gPuerta * RAD), r0 = rho(gPuerta), paso = tiene('Entrada Majestuosa') ? 30 : 19, en = iEnt >= 0 && enseres[iEnt];
    const mueble = en && (en.dib && DIB[en.dib] ? { x: en.x, y: en.y, w: DIB[en.dib][0], d: DIB[en.dib][1], g: en.g } : { x: en.x, y: en.y, w: 2 * (en.r || 0), d: 2 * (en.r || 0), g: 0 });
    const enCuarto = (x, y) => { const g = Math.atan2(y, x) / RAD, h = Math.hypot(x, y), [a, b] = arcos[iEnt], z = mod(g - a, 360), m = 6 / h / RAD; return z > m && z < b - a - m && h < rho(g) - 2 && h > rho(g) * Qs[iEnt] + 6; };
    const vale = o => (iEnt < 0 ? cabe(o, 1) : [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]].every(([a, b]) => { const u = a * o.w / 2, v = b * o.d / 2, c = Math.cos(o.g * RAD), z = Math.sin(o.g * RAD); return enCuarto(o.x + u * c - v * z, o.y + u * z + v * c); }) && !(mueble && choca(o, mueble, 1)));
    const C = [];
    for (let v = 6; v <= 90; v += 3) for (let u = d / 2 + 2; u <= 80; u += 3) for (const l of [1, -1]) C.push([Math.hypot(v, u * 1.4) + (v < w / 2 + 9 ? 60 : 0), r0 - u, v * l]);
    C.sort((a, b) => a[0] - b[0]);
    const sitio = (u, v) => ({ x: u * cs - v * sn, y: u * sn + v * cs, w: w, d: d, g: gPuerta + 90 });
    for (let i = 0; i < n; i++) {
      const libre = o => !guardias.some(q => choca(o, q, 2)) && !(iEnt < 0 && puestos.some(q => choca(o, q, 1)));
      const c = C.find(q => { const o = sitio(q[1], q[2]); return vale(o) && libre(o); });
      const o = c ? sitio(c[1], c[2]) : (() => { const k = guardias.filter(q => q.fuera).length, v = (k % 2 ? -1 : 1) * (paso + w / 2 + 6 + (w + 3) * (k >> 1)), g = gPuerta + v / r0 / RAD, [x, y] = pol(rho(g) + (raso ? 3 : 15) + d / 2 + 4, g); return { x: x, y: y, w: w, d: d, g: g + 90, fuera: true }; })();
      guardias.push(o);
    }
    if (iEnt < 0) puestos.push(...guardias.filter(o => !o.fuera));
  }
  let golpe = 0;
  // «Angosto»: el pasillo, con sus dos paredes de muro a muro, los tabiques de través, hasta el muro, y la entrada de cada cuarto
  // en las puntas: junto a la puerta y al fondo.
  // En el plano girado: u, hacia la puerta; v, de lado
  const eje = entrada == null ? 90 : entrada, paredes = [];
  if (pasillo) {
    const cs = Math.cos(eje * RAD), sn = Math.sin(eje * RAD), xy = (u, v) => [u * cs - v * sn, u * sn + v * cs], hay = (u, v) => dentro(...xy(u, v), -2);
    const caja = (u, v, w, d) => { const [x, y] = xy(u, v); return { x: x, y: y, w: w, d: d, g: eje }; };
    const pasos = puestos.slice(), tapa = (u, v) => pasos.some(q => choca(caja(u, v, 8, 8), q, 2));
    const libreHasta = (f, a, paso) => { let t = a; while (Math.abs(t) < 3 * R && f(t)) t += paso; return t - paso; };
    // a wall along one of the two axes, without the pieces in front of a door or in a gap
    const levanta = (f, a, b, fuera, alLargo) => {
      let ini = null, fin = null;
      const cierra = () => { if (ini != null && fin - ini > 14) { const m = f((ini + fin) / 2); paredes.push(alLargo ? caja(m[0], m[1], fin - ini, 8) : caja(m[0], m[1], 8, fin - ini)); } ini = null; };
      for (let t = a; t <= b; t += 2) { const [u, v] = f(t); if (fuera(t) || tapa(u, v)) cierra(); else { if (ini == null) ini = t; fin = t; } }
      cierra();
    };
    const [v0, tr] = pasillo;
    [-1, 1].forEach(s => {
      const v = v0 + s * ANCHO_PASILLO / 2;
      if (!hay(0, v)) return;
      const a = libreHasta(t => hay(t, v), 0, -2), b = libreHasta(t => hay(t, v), 0, 2), fondo = u => (hay(u, v) ? Math.abs(libreHasta(t => hay(u, t), v, s * 2) - v) : 0);
      let cortes = [a, b];
      if (tr === 2 || tr === s) {
        const m = (a + b) / 2, uc = [0, 8, -8, 16, -16, 24, -24, 32, -32, 40, -40].map(q => m + q).find(u => { const h = fondo(u); if (h < 46) return false; for (let t = 0; t <= h; t += 4) if (tapa(u, v + s * t)) return false; return true; });
        if (uc != null) { const h = fondo(uc); levanta(t => [uc, v + s * t], 0, h, () => false, false); cortes = [a, uc, b]; }
      }
      // (by the doors, the gap begins where the floor in front of one does)
      const huecos = [], medio = cortes[cortes.length - 2];
      let cerca = b - HUECO;
      for (let t = Math.max(medio, (a + b) / 2) + 12; t < cerca; t += 2) if (tapa(t, v)) cerca = t;
      huecos.push([cerca, b]);
      if (cortes.length > 2) huecos.push([a, a + HUECO]);
      levanta(t => [t, v], a, b, t => huecos.some(q => t > q[0] && t < q[1]), true);
      huecos.forEach(([p, q]) => puestos.push(caja((p + q) / 2, v + s * 14, q - p, 20)));
    });
    puestos.push(...paredes);
    const u1 = libreHasta(t => hay(t, v0), 0, 2), u0 = libreHasta(t => hay(t, v0), 0, -2);
    puestos.push(caja((u0 + u1) / 2, v0, u1 - u0, ANCHO_PASILLO - 8));
  }
  // what is up: { x, y, w, d, g }, over the furniture that is not tall
  const arriba = [];
  function busca(w, d, modo, ang, fr, clave, dib) {
    const ladeo = (azar(clave) - .5) * 2 * desorden, sep = tiene('Angosto') ? 1 : Math.max(1.5, 4 - perf * .5);
    const sube = dib === '^', alta = !sube && ALTOS.test(dib || '');
    const libre = o => !puestos.some(q => !(sube && q.bajo) && choca(o, q, sep)) && !((sube || alta) && arriba.some(q => choca(o, q, 1)));
    if (modo === 'muro') {
      const pref = ang == null ? 20 + (golpe++) * ORO : ang;
      for (let i = 0; i <= 90; i++) {
        const g = pref + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 4, a = pol(rl(g - 2), g - 2), b = pol(rl(g + 2), g + 2), p = pol(rl(g), g);
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (Math.abs(rl(g - 2) - rl(g + 2)) > 12 * (L > 30 ? .5 : 1)) continue;
        let nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L;
        if (nx * p[0] + ny * p[1] < 0) { nx = -nx; ny = -ny; }
        const gira = Math.atan2(nx, -ny) / RAD;
        for (let h_ = 2; h_ < 26; h_ += 4) {
          const o = { x: p[0] - nx * (d / 2 + h_), y: p[1] - ny * (d / 2 + h_), w: w, d: d, g: gira };
          if (!cabe(o, .5)) continue;
          if (libre(o)) { o.g += Math.max(-4, Math.min(4, ladeo / 2)); return o; }
          break;
        }
      }
      return null;
    }
    const base = ang == null ? 60 + (golpe++) * ORO : ang, px = pol((fr == null ? .55 : fr) * rl(base), base), C = [];
    const paso = Math.max(6, R / 26);
    for (let x = -R; x <= R; x += paso) for (let y = -R; y <= R; y += paso) if (dentro(x, y, 6)) C.push([Math.hypot(x - px[0], y - px[1]), x, y]);
    C.unshift([-1, px[0], px[1]]);
    C.sort((a, b) => a[0] - b[0]);
    for (const [, x, y] of C) for (const g of [0, 90]) { const o = { x: x, y: y, w: w, d: d, g: ladeo * 1.6 + g }; if (cabe(o, 5) && libre(o)) return o; }
    return null;
  }
  // puts one drawing at its size, or counts that it does not fit: cuenta: thing → [how many are in, how many there should be]
  const cuenta = new Map();
  const quiere = (x, n) => { const c = cuenta.get(x) || [0, 0]; c[1] += n; cuenta.set(x, c); return c; };
  const piezas = [];   // what could be compact: [key, m² it saves]
  let nComp = 0;
  const subibles = [];   // what could go up: { id, a: where, w, d, comun }
  let nAlto = 0, altillo = null;
  // the loft and the beam, before the furniture: the loft against the wall, as long as what goes on it, with its ladder
  if (alto) {
    const L = [...alto.L.values()].filter(q => q.a === 'altillo').map(q => ({ id: q.id, w: Math.max(q.w, q.d), d: Math.min(q.w, q.d), gira: q.d > q.w })), max = 100 + 60 * (alto.n - 3);
    for (; L.length && !altillo; L.pop()) {
      const w = L.reduce((t, q) => t + q.w + 4, 30), d = Math.max(34, ...L.map(q => q.d)) + 8;
      if (w > max && L.length > 1) continue;
      for (const g of [212, 160, 110, 60]) {
        const o = busca(w, d, 'muro', g, null, 'altillo', '^');
        if (!o) continue;
        const cs = Math.cos(o.g * RAD), sn = Math.sin(o.g * RAD), en = (u, v) => [o.x + u * cs - v * sn, o.y + u * sn + v * cs], [ex, ey] = en(-w / 2 + 14, d / 2 + 12), esc_ = { x: ex, y: ey, w: 20, d: 22, g: o.g };
        if (!cabe(esc_, 1) || puestos.some(q => choca(esc_, q, 1))) continue;
        let u = -w / 2 + 28;
        altillo = Object.assign(o, { sitios: new Map(L.map(q => { const [x, y] = en(u + q.w / 2, -(d - q.d) / 2 + 3); u += q.w + 4; return [q.id, { x: x, y: y, g: o.g + (q.gira ? 90 : 0) }]; })) });
        arriba.push(o); puestos.push(esc_); tres.altillo = { x: o.x, y: o.y, w: w, d: d, g: o.g };
        capas.alto = '<g transform="translate(' + n1(o.x) + ' ' + n1(o.y) + ') rotate(' + n1(o.g) + ')"><rect x="' + n1(-w / 2) + '" y="' + n1(-d / 2) + '" width="' + n1(w) + '" height="' + n1(d) + '" fill="#b5703c" fill-opacity=".28" stroke="#5e3520" stroke-width="2" stroke-dasharray="6 4"/>'
          + '<path d="M' + n1(-w / 2 + 6) + ' ' + n1(d / 2 - 4) + 'v24M' + n1(-w / 2 + 22) + ' ' + n1(d / 2 - 4) + 'v24' + [2, 8, 14, 20].map(z => 'M' + n1(-w / 2 + 6) + ' ' + n1(d / 2 - 4 + z) + 'h16').join('') + '" fill="none" stroke="#7f4a28" stroke-width="2.4"/></g>';
        break;
      }
    }
  }
  // a place along a beam from wall to wall
  function enViga(w, d) {
    for (const fr of [.08, -.3, .42]) {
      const y = R * fr, V = tres.vigas || [], v = V.find(q => q.y === y);
      if (!v && V.length >= Math.max(1, alto.n - 1)) continue;
      let a = 0, b = 0; while (dentro(a - 2, y, 0) && a > -2 * R) a -= 2; while (dentro(b + 2, y, 0) && b < 2 * R) b += 2;
      for (let i = 0; i < 40; i++) {
        const o = { x: (a + b) / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 12, y: y, w: w, d: d, g: 0 };
        if (o.x - w / 2 < a + 8 || o.x + w / 2 > b - 8 || !cabe(o, 2) || arriba.some(q => choca(o, q, 3)) || puestos.some(q => q.bajo === false && choca(o, q, 1))) continue;
        if (!v) (tres.vigas = V).push({ y: y, a: a, b: b });
        return o;
      }
    }
    return null;
  }
  function aLoAlto(x, dib, q, ang, cls, c, asp) {
    const [w, d] = DIB[dib], f = asp ? enEsquema(asp, dib, w, d) : DIB[dib][2], o = q.a === 'altillo' ? altillo && altillo.sitios.get(q.id) : q.a === 'techo' ? enViga(w, d) : busca(w, d, 'muro', ang == null ? 200 : ang, null, q.id, '^');
    if (!o) return null;
    Object.assign(o, { w: w, d: d });
    if (q.a !== 'altillo') arriba.push(o);
    c[0]++; nAlto++; x.alto = SUBE[q.a][1];
    capas.alto = (capas.alto || '') + g_(x, '<rect x="' + (-w / 2 - 2) + '" y="' + (-d / 2 - 2) + '" width="' + (w + 4) + '" height="' + (d + 4) + '" rx="3" fill="#fff" fill-opacity="0"/><g opacity=".82">' + f(o.g) + '</g><rect x="' + (-w / 2 - 2) + '" y="' + (-d / 2 - 2) + '" width="' + (w + 4) + '" height="' + (d + 4) + '" rx="3" fill="none" stroke="#1d1614" stroke-width="1.6" stroke-dasharray="4 3"/>', 'translate(' + n1(o.x) + ' ' + n1(o.y) + ') rotate(' + n1(o.g) + ')', cls);
    (tres.altos = tres.altos || []).push({ e: x, k: dib, a: q.a, x: o.x, y: o.y, w: w, d: d, g: o.g, asp: asp });
    marca(x, o.x, o.y, o);
    return o;
  }
  function pon(x, dib, modo, ang, fr, esc_, clave, cls, asp) {   // asp: the look of a magic item (formaobjeto.js)
    const c = quiere(x, 1), K = (esc_ || 1) === 1 && COMPACTOS[dib], id_ = entradas.indexOf(x) + '|' + (clave || dib);
    if ((esc_ || 1) === 1 && DONDE_SUBE[dib] && !/^lp-(foco|dist)$/.test(cls || '')) {
      const q = { id: id_, a: DONDE_SUBE[dib], w: DIB[dib][0], d: DIB[dib][1], comun: x.k === 'equ' || x.k === 'ele' || x.k === 'def' };
      subibles.push(q);
      const o = alto && alto.L.has(id_) && aLoAlto(x, dib, q, modo === 'muro' ? ang : null, cls, c, asp);
      if (o) return o;
    }
    if (K) piezas.push([id_, DIB[dib][0] * DIB[dib][1] - DIB[K[0]][0] * DIB[K[0]][1]]);
    const queda = K && comp && nComp < comp.max, o = (queda && comp.ya.has(id_) ? null : coloca(x, dib, modo, ang, fr, esc_, clave, cls, c, asp));
    if (o || !queda) return o;
    const z = coloca(x, K[0], modo, ang, fr, 1, clave || dib, cls, c, asp);
    if (z) { nComp++; x.compacto = K[1]; }
    return z;
  }
  function coloca(x, dib, modo, ang, fr, esc_, clave, cls, c, asp) {
    const [w, d] = DIB[dib], f = asp ? enEsquema(asp, dib, w, d) : DIB[dib][2], s = esc_ || 1, m2 = w * d * s * s / (U * U);
    let modos = [modo];
    const puesto = dib === 'guardia' && guardias.shift();
    if (modo === 'muro') modos.push('libre');
    if (!puesto && ocupa + m2 > tope) return null;
    for (const m of modos) {
      const o = puesto || busca(w * s, d * s, m, ang, fr, clave || dib, dib);
      if (!o) continue;
      if (!puesto) { puestos.push(o); ocupa += m2; }
      o.bajo = !ALTOS.test(dib);
      c[0]++;
      capas.cosas += g_(x, '<rect x="' + -w / 2 + '" y="' + -d / 2 + '" width="' + w + '" height="' + d + '" fill="#fff" fill-opacity="0"/>' + (cls === 'lp-mag' && dib !== 'runas' ? '<ellipse rx="' + n1(w / 2 + 5) + '" ry="' + n1(d / 2 + 5) + '" fill="#8656cf" fill-opacity=".3"/>' : '') + f(o.g), 'translate(' + n1(o.x) + ' ' + n1(o.y) + ') rotate(' + n1(o.g) + ') scale(' + s + ')', cls);
      tres.piezas.push({ e: x, k: dib, x: o.x, y: o.y, w: w, d: d, g: o.g, s: s, mag: cls === 'lp-mag', foco: cls === 'lp-foco', fuera: !!o.fuera, asp: asp });
      marca(x, o.x, o.y, o);
      return o;
    }
    return null;
  }

  // ---- lo que hay: primero las cámaras y el equipo en la leyenda; al colocar, lo grande y propio del laboratorio antes que lo estándar
  const eCam = cams.map(q => {
    const v = q[7] && vds.find(x => x.n === q[7]);
    if (v) { const i = infoVd(v); v._hecho = true; return apunta(i.d.clase === 'Virtud' ? 'vir' : 'def', q[1] === q[7] || (q[7] === 'Grandes Almacenes' && q[1] === 'Almacén') ? i.nom : q[1] + ' (' + i.nom + ')', i.t); }
    const m2 = q[5] || '';
    const T = { '#puerta': 'Donde da la puerta de la calle.', '#escalera': sotano ? 'La escalera por la que se baja al laboratorio.' : 'La escalera de la torre.' }[q[4]];
    return apunta('cam', q[1], tip(q[1], q[5] !== undefined ? (q[6] ? 'Habitación del laboratorio' : 'Cámara del sanctum') + (m2 ? ' · ' + m2 : '') : 'Como en el sanctum estándar («Alianzas», pág. 142)', '', T || q[4]));
  });
  const distL = vds.filter(x => x.dist && DIST[x.dist]), cubre = new Set(distL.map(x => DIST[x.dist]));
  const actDe = x => D.actividades.filter(a => (x.sel || []).includes(a) || (x.nota || '').toLowerCase().includes(a.toLowerCase()));
  const falta = new Set(tiene('Básico') ? FALTA_BASICO : []);
  vds.filter(x => x.n === 'Equipamiento Faltante').forEach(x => actDe(x).forEach(a => DE_ACT[a].forEach(z => falta.add(z))));
  const elem = vds.find(x => x.n === 'Elemental');
  if (elem) { const A = actDe(elem).concat(Object.keys(calc.esp).filter(q => DE_ACT[q])).slice(0, 1), queda = A.length ? ['escritorio'].concat(DE_ACT[A[0]]) : ['escritorio', 'caldero', 'ingredientes']; EQUIPO.forEach(q => { if (!queda.includes(q[0])) falta.add(q[0]); }); }
  const equipo = EQUIPO.filter(q => !falta.has(q[0]) && !cubre.has(q[2])), eq = {};
  const txtEq = q => (q[6][0] === '=' ? EQUIPO.find(z => z[0] === q[6].slice(1))[6] : q[6]);
  equipo.forEach(q => { eq[q[0]] = apunta('equ', q[1], tip(q[1], 'Equipo necesario', '', txtEq(q) && txtEq(q) + L143)); });
  const eVd = vds.map(x => { if (x._hecho) { delete x._hecho; return null; } const i = infoVd(x); return { x: x, i: i, e: apunta(i.d.clase === 'Virtud' ? 'vir' : 'def', i.nom, i.t) }; }).filter(Boolean);
  const eObj = (lab.obj || []).filter(o => o && o.n).map(o => ({ o: o, e: apunta('mag', o.n, tip(o.n, { ritual: 'Hechizo Ritual', hechizo: 'Hechizo no Ritual' }[o.tipo] || 'Objeto mágico', [o.vd ? 'Da ' + o.vd : '', modsTxt(o.car), modsTxt(o.esp)].filter(Boolean).join('; '), '', [o.artes, o.nota])) }));
  const eExt = (Array.isArray(lab.extras) ? lab.extras : []).filter(x => x && DIB[x.t]).map(x => ({ x: x, e: apunta('ele', x.n || 'Elemento', tip(x.n || 'Elemento', 'Otro elemento del laboratorio', '', '', [x.nota])) }));

  // the centre: the focus of the laboratory or the circle for casting
  const foco = tiene('Gran Foco') ? distL.find(x => x.n === 'Distintivo Mayor') || distL[0] : tiene('Pequeño Foco') ? distL.find(x => x.n === 'Distintivo Menor') || distL[0] : null;
  const eDe = x => eVd.find(q => q.x === x).e;
  let oFoco = null;
  const aspX = x => { const q = juntos.get(x); return q ? aspO(q.o) : null; };
  // an item that is itself what it gives (an orb that is the Feature «Orbe», the «Objeto Mágico») is drawn once, with both numbers
  const HZ = o => o.tipo === 'hechizo' || o.tipo === 'ritual', dibO = o => (HZ(o) ? (/c[íi]rculo/i.test(o.n) ? 'circulo' : 'runas') : dibLab(o)), aspO = o => (HZ(o) ? null : aspecto(o)), dibDe = x => (x.dist ? DIST[x.dist] : (PINTA[x.n] || { m: 0 }).m && PINTA[x.n].m[0]);
  const juntos = new Map();
  eObj.forEach(q => { const v = q.o.vd && eVd.find(z => z.x.por && z.x.por === q.o.id); if (v && !HZ(q.o) && (v.x.n === 'Objeto Mágico' || dibDe(v.x) === dibO(q.o))) juntos.set(v.x, q); });
  const junta2 = (x, o) => { const q = juntos.get(x); if (!q) return; quiere(q.e, 1); if (o) { cuenta.get(q.e)[0]++; marca(q.e, o.x, o.y, o); } };
  if (foco) { oFoco = pon(eDe(foco), DIST[foco.dist], 'libre', 180, .05, foco.n === 'Distintivo Mayor' ? 1.7 : 1.35, 'foco', 'lp-foco', aspX(foco)); junta2(foco, oFoco); }
  distL.filter(x => x !== foco).forEach(x => { const dd = DIST[x.dist], q = EQUIPO.find(z => z[2] === dd); junta2(x, pon(eDe(x), dd, AL_MURO.test(dd) ? 'muro' : 'libre', q ? q[4] : null, q && q[5] ? q[5] : null, x.n === 'Distintivo Mayor' ? 1.5 : 1.15, x.dist, 'lp-dist', aspX(x))); });
  vds.filter(x => /^Distintivo/.test(x.n) && !distL.includes(x)).forEach(x => pon(eDe(x), 'pedestal', 'libre', null, null, 1, x.n));
  const grandes = q => { const m = (PINTA[q.x.n] || {}).m; return m ? DIB[m[0]][0] * DIB[m[0]][1] : 0; };
  const conM = eVd.filter(q => (PINTA[q.x.n] || {}).m).sort((a, b) => grandes(b) - grandes(a));
  // («Objeto Mágico»: what its item or its note says it is)
  const dibM = q => (q.x.n !== 'Objeto Mágico' ? PINTA[q.x.n].m[0] : juntos.has(q.x) ? dibO(juntos.get(q.x).o) : dibLab({ nota: q.x.nota })), aspM = q => (juntos.has(q.x) ? aspO(juntos.get(q.x).o) : q.x.n === 'Objeto Mágico' ? aspecto({ nota: q.x.nota }) : null);
  conM.forEach(q => { const P = PINTA[q.x.n]; if (P.m[1] !== 'puerta') junta2(q.x, pon(q.e, dibM(q), P.m[1], null, null, 1, q.x.n + 0, q.x.n === 'Objeto Mágico' ? 'lp-mag' : '', aspM(q))); });
  // the specialized equipment of the Expansions, and the second piece of furniture of others
  eVd.forEach(q => {
    const P = PINTA[q.x.n] || {}, L = /Expansión$/.test(q.x.n) ? [...new Set((q.x.sel || []).map(k => DE_ESP[k]).filter(Boolean))] : [];
    if (P.y) pon(q.e, P.y[0], P.y[1], null, null, 1, q.x.n + 'y');
    L.forEach(d => pon(q.e, d, AL_MURO.test(d) || MUEBLE_MURO.test(d) ? 'muro' : 'libre', null, null, 1, q.x.n + d));
  });
  conM.filter(q => PINTA[q.x.n].m[1] === 'puerta').forEach(q => pon(q.e, PINTA[q.x.n].m[0], 'puerta', null, null, 1, q.x.n));
  const yaEsta = new Set([...juntos.values()]);
  eObj.filter(q => !yaEsta.has(q)).forEach(q => { const d = dibO(q.o); pon(q.e, d, AL_MURO.test(d) || MUEBLE_MURO.test(d) ? 'muro' : 'libre', null, null, q.o.tipo === 'hechizo' && d === 'runas' ? .7 : 1, q.o.n, 'lp-mag', aspO(q.o)); });
  eExt.slice().sort((a, b) => DIB[b.x.t][0] * DIB[b.x.t][1] - DIB[a.x.t][0] * DIB[a.x.t][1]).forEach(({ x, e }) => {
    const n = Math.min(12, Math.max(1, Math.round(num(x.q)) || 1));
    for (let i = 0; i < n; i++) if (!pon(e, x.t, AL_MURO.test(x.t) || MUEBLE_MURO.test(x.t) ? 'muro' : 'libre', null, null, 1, x.t + i)) { quiere(e, n - i - 1); break; }
  });
  equipo.map((q, i) => { const [w, d] = DIB[q[2]]; return [intento ? -w * d : i, q]; }).sort((a, b) => a[0] - b[0]).forEach(([, q]) => pon(eq[q[0]], q[2], q[3], q[4], q[5], 1, q[0]));
  conM.forEach(q => { const m = PINTA[q.x.n].m; for (let i = 1; i < m[2]; i++) if (!pon(q.e, m[0], m[1], null, null, 1, q.x.n + i)) break; });

  // the floor won by going up, for the Virtues its points still allow: a marked place for each
  if (nAlto && calc.puntos && ![...cuenta.values()].some(c => c[0] < c[1])) {
    const e = apunta('car', 'Sitio para otra Virtud', tip('Sitio para otra Virtud', 'Perfeccionamiento ' + sg(car['Perfeccionamiento']), '', 'Quedan puntos libres (Tamaño + Perfeccionamiento): al subir cosas, aquí cabe el mueble de una Virtud nueva.'));
    for (let i = 0; i < Math.min(3, Math.round(car['Perfeccionamiento']), calc.puntos.limite - calc.puntos.neto); i++) {
      const w = 48, d = 26, m2 = w * d / (U * U), o = ocupa + m2 <= tope && (busca(w, d, 'muro', 200, null, 'hueco') || busca(w, d, 'libre', 200, .6, 'hueco'));
      if (!o) break;
      o.bajo = true; puestos.push(o); ocupa += m2; (tres.huecos = tres.huecos || []).push({ e: e, x: o.x, y: o.y, w: w, d: d, g: o.g });
      capas.suelo += g_(e, '<rect x="-24" y="-13" width="48" height="26" rx="4" fill="#d2a63c" fill-opacity=".22" stroke="#a9762c" stroke-width="2" stroke-dasharray="5 4"/><path d="M0 -6V6M-6 0H6" stroke="#a9762c" stroke-width="2.4"/>', 'translate(' + n1(o.x) + ' ' + n1(o.y) + ') rotate(' + n1(o.g) + ')');
      marca(e, o.x, o.y, o);
    }
    if (!tres.huecos) entradas.pop();
  }

  // ---- el suelo y los alrededores
  const pisar = (x, dib, n) => {
    const s = 1.05;
    for (let i = 0; i < n; i++) {
      const [q, f] = SUELO[dib], j = golpe++;
      let best = null;   // of a few places, the one farthest from what is already there
      for (let t = 0; t < 26; t++) { const g = (j * 26 + t) * ORO, fr = Math.sqrt(.06 + .8 * mod((j * 26 + t) * .618, 1)), [px, py] = pol(rl(g) * fr, g); if (!dentro(px, py, q * s * .7)) continue; const lejos = Math.min(60, ...puestos.map(o => Math.hypot(o.x - px, o.y - py) - Math.max(o.w, o.d) * .45)); if (!best || lejos > best[0]) best = [lejos, px, py]; }
      if (!best) continue;
      const o = { x: best[1], y: best[2], w: q * 1.5 * s, d: q * 1.5 * s, g: 0 };
      puestos.push(o);
      tres.suelo.push({ e: x, k: dib, x: o.x, y: o.y, r: q * s, g: Math.round(azar(dib + i) * 50 - 25) });
      capas.suelo += g_(x, f(), 'translate(' + n1(o.x) + ' ' + n1(o.y) + ') rotate(' + (dib === 'aviso' || dib === 'figura' || dib === 'calavera' || dib === 'arena' ? 0 : Math.round(azar(dib + i) * 50 - 25)) + ') scale(' + (Math.round(s * 100) / 100) + ')');
      marca(x, o.x, o.y, o);
    }
  };
  const alrededor = [];
  const T = raso ? 3 : 15;   // the thickness of the wall
  const vuelta = (f, a, b, paso) => { const L = []; for (let g = a; g <= b + .01; g += paso || 3) L.push(pol(f(g), g)); return L; };
  const aro = (dr, a, b) => linea(vuelta(g => rho(g) + dr, a == null ? 0 : a, b == null ? 360 : b)) + (a == null ? 'Z' : '');
  const trazo = (d, col, w, o) => '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linejoin="round"' + (o || '') + '/>';
  // what is on the walls: every n degrees along the wall of the laboratory, out of the chambers
  const porMuro = (n, desfase, f) => { let s = '', prim = null; for (let i = 0; i < n; i++) { const g = desfase + i * 360 / n; const q = f(g, pol(rl(g), g), i); if (q) { s += q; prim = prim || pol(rl(g), g); } } return [s, prim]; };
  const luces = { n: 9, col: '#ffe98a' };
  let anillosFuera = 0, infinito = false, oscuro = 0;

  eVd.forEach(({ x, e }) => {
    const P = PINTA[x.n] || {};
    if (P.s) pisar(e, P.s[0], P.s[1]);
    if (P.f) alrededor.push([e, P.f[0], P.f[1]]);
    const en = d => { capas.encima += g_(e, d); };
    tres.gestos.push({ g: P.g || '', n: x.n, e: e, t: (x.nota || '') + ' ' + (x.sel || []).join(' ') });
    switch (P.g) {
      case 'paisaje': { const q = paisaje(x); alrededor.push([e, q, x.n === 'Entorno Natural' ? 12 : 7]); if (x.n === 'Entorno Idílico') alrededor.push([e, 'flor', 6]); break; }
      case 'movil': if (barco) { capas.muro += g_(e, trazo(aro(T + 9), '#7a4a2a', 7)); marca(e, ...pol(rho(150) + T + 9, 150)); } else alrededor.push([e, 'rueda', 4]); break;
      case 'cerca': capas.muro += g_(e, trazo(aro(T + 13), '#8a6a44', 5, ' stroke-dasharray="3 7"') + trazo(aro(T + 13), '#8a6a44', 1.6)); marca(e, ...pol(rho(118) + T + 13, 118)); break;
      case 'luz': {
        const cual = x.n === 'Iluminación Mágica' ? x.alt || 'Iluminación de Calidad' : x.n;
        luces.e = e; luces.n = cual === 'Iluminación Excesiva' ? 34 : cual === 'Iluminación de Calidad' ? 18 : 3;
        if (x === luzM) luces.col = '#a9d8ff';
        if (cual === 'Iluminación Defectuosa') oscuro = Math.max(oscuro, .34);
        break;
      }
      case 'alfombra': { const [px, py] = oFoco ? [oFoco.x, oFoco.y] : pol(R * .06, 180), q = x.n === 'Palaciego' ? 78 : 58;
        Object.assign(tres.gestos[tres.gestos.length - 1], { x: px, y: py, r: Math.min(q, .43 * rho(-60)) });
        capas.suelo = g_(e, '<circle cx="' + n1(px) + '" cy="' + n1(py) + '" r="' + n1(Math.min(q, .43 * rho(-60))) + '" fill="#8f2a20" fill-opacity=".72" stroke="#d2a63c" stroke-width="4"/><circle cx="' + n1(px) + '" cy="' + n1(py) + '" r="' + n1(Math.min(q, .43 * rho(-60)) - 9) + '" fill="none" stroke="#d2a63c" stroke-width="1.5" stroke-dasharray="6 4"/>') + capas.suelo; break; }
      case 'cuadricula': { let s = ''; for (let v = -Math.ceil(R / U) * U; v <= R; v += U) s += 'M' + v + ' ' + -R + 'V' + R + 'M' + -R + ' ' + v + 'H' + R; capas.suelo = '<g clip-path="url(#' + id + 'c)">' + g_(e, trazo(s, '#8a6414', 1.2, ' opacity=".42"')) + '</g>' + capas.suelo; marca(e, ...pol(rl(172) * .66, 172)); break; }
      case 'plaga': {
        const t = (x.nota || '') + ' ' + (x.sel || []).join(' ');
        if (/herbam|musgo|planta|enredad|hongo|hiedra/i.test(t)) { const [s] = porMuro(26, 7, (g, q, i) => '<g transform="translate(' + n1(q[0] * .975) + ' ' + n1(q[1] * .975) + ')"><circle r="' + (4 + i % 3 * 2) + '" fill="' + (i % 2 ? '#5e8c48' : '#3f6a30') + '" stroke="#28461f"/></g>'); en(trazo(linea(vuelta(g => rl(g) - 5 + 4 * Math.sin(g / 5), c1 + 4, (cams.length ? c0 : 0) + 356, 2)), '#3f6a30', 2.5) + s); marca(e, ...pol(rl(76) - 6, 76)); }
        else if (/telara|ara[ñn]a/i.test(t)) pisar(e, 'tela', 6);
        else pon(e, 'criatura', 'libre', null, null, .7, 'plaga', '') && [1, 2, 3].every(i => pon(e, 'criatura', 'libre', null, null, .7, 'plaga' + i, ''));
        break; }
      case 'tapices': { const C = x.n === 'Vulgar' ? ['#e0559a', '#7be04a', '#ffb300'] : ['#8f2a20', '#2f4d7c', '#3f6a30']; const [s, q] = porMuro(16, 11, (g, p, i) => { const a = pol(rl(g - 3.4) - 3, g - 3.4), b = pol(rl(g + 3.4) - 3, g + 3.4); if (puertas.some(d => difA(d, g) < 9) || Math.hypot(a[0] - b[0], a[1] - b[1]) > 60) return ''; return trazo(linea([a, b]), '#d2a63c', 8) + trazo(linea([a, b]), C[i % 3], 5); }); en(s); if (q) marca(e, q[0] * .97, q[1] * .97); break; }
      case 'cortina': en(trazo(linea(vuelta(g => rl(g) - 2, c1 + 2, (cams.length ? c0 : 0) + 358)), '#5b4a86', 5, ' stroke-dasharray="7 2"')); marca(e, ...pol(rl(130) - 4, 130)); break;
      case 'galeria': { const a = 70, b = 200, L = vuelta(g => rl(g) - 2, a, b).concat(vuelta(g => rl(g) * .8, a, b).reverse()); let s = '<path d="' + linea(L) + 'Z" fill="#b98a5c" fill-opacity=".26" stroke="#7a4a2a" stroke-width="1.6" stroke-dasharray="7 4" pointer-events="stroke"/>'; for (let g = a; g <= b; g += 5) { const q = pol(rl(g) * .8, g); s += '<circle cx="' + n1(q[0]) + '" cy="' + n1(q[1]) + '" r="2.6" fill="#7a4a2a"/>'; } en(s); marca(e, ...pol(rl(a) * .82, a)); break; }
      case 'sillares': { let s = ''; for (let g = 0; g < 360; g += 7.5) s += linea([pol(rho(g), g), pol(rho(g) + T, g)]); capas.piso += g_(e, trazo(aro(T / 2), '#a89a8c', T) + trazo(s + aro(T / 2), '#4a403a', 1.5)); marca(e, ...pol(rho(205) + T / 2, 205)); break; }
      case 'almenas': { let s = ''; for (let g = 0; g < 360; g += 9) { const q = pol(rho(g) + T + 5, g); s += '<rect x="-6" y="-5" width="12" height="10" fill="#6d625b" stroke="#1d1614" stroke-width="1.3" transform="translate(' + n1(q[0]) + ' ' + n1(q[1]) + ') rotate(' + (g + 90) + ')"/>'; } capas.muro += g_(e, s); marca(e, ...pol(rho(225) + T + 6, 225)); break; }
      case 'contorno': { const col = { 'Construcción Propicia': '#d2a63c', 'Forma Inadecuada': '#a82a1e', 'Al Raso': '#8a6a44', 'Viviente': '#5e8c48', 'Construcción Mental': '#8656cf', 'Caverna de Hielo': '#bfe6f2' }[x.n];
        capas.piso += g_(e, trazo(aro(T / 2), col, x.n === 'Al Raso' || x.n === 'Construcción Propicia' ? 4 : T - 2, x.n === 'Al Raso' ? ' stroke-dasharray="4 14" stroke-linecap="round"' : x.n === 'Construcción Mental' ? ' stroke-dasharray="16 9" opacity=".85"' : x.n === 'Forma Inadecuada' ? ' opacity=".6" stroke-dasharray="12 5"' : x.n === 'Viviente' || x.n === 'Caverna de Hielo' ? ' opacity=".85"' : ''));
        marca(e, ...pol(rho(108) + T / 2, 108)); break; }
      case 'regio': { const i = ++anillosFuera; capas.muro += g_(e, trazo(aro(T + 6 + i * 10), '#8656cf', 3, ' stroke-dasharray="10 6" opacity=".8"')); marca(e, ...pol(rho(60 + i * 12) + T + 6 + i * 10, 60 + i * 12)); break; }
      case 'infinito': infinito = true; capas.piso += g_(e, trazo(aro(T / 2), '#e9dcc0', T, ' stroke-dasharray="26 18"')); marca(e, ...pol(rho(100) + T / 2, 100)); break;
      case 'laberinto': { let s = ''; [0, 1].forEach(i => { for (let a = i * 23; a < 360; a += 52) s += linea(vuelta(g => rho(g) + T + 12 + i * 13, a, a + 41)) + linea([pol(rho(a) + T + 12 + i * 13, a), pol(rho(a) + T + 12 + i * 13 + (i ? -13 : 13), a)]); }); capas.muro += g_(e, trazo(s, '#4a403a', 4)); marca(e, ...pol(rho(98) + T + 18, 98)); break; }
      case 'tierra': { let s = ''; for (let i = 0; i < 150; i++) { const g = i * ORO, q = pol(rho(g) + T + 7 + mod(i * 7.3, 32), g); s += '<path d="M' + n1(q[0]) + ' ' + n1(q[1]) + 'l' + (3 + i % 4) + ' ' + (i % 3 - 3) + 'l3 ' + (3 + i % 3) + 'z" fill="' + ['#6b5138', '#8a6c4b', '#54402d'][i % 3] + '"/>'; } capas.fuera += g_(e, trazo(aro(T + 21), '#a9865c', 44, ' opacity=".55"') + s); marca(e, ...pol(rho(80) + T + 20, 80)); break; }
      case 'derrumbe': { const g0 = 150; let s = trazo(linea(vuelta(g => rho(g) + T / 2, g0 - 9, g0 + 9)), '#dcc7a0', T + 2); for (let i = 0; i < 16; i++) { const g = g0 - 10 + mod(i * 7.7, 20), q = pol(rho(g) + T / 2 - 4 - mod(i * 5.3, 26) + 8, g); s += '<path d="M' + n1(q[0]) + ' ' + n1(q[1]) + 'l6 -4l5 4l-3 6l-6 1z" fill="' + (i % 2 ? '#6d625b' : '#93877d') + '" stroke="#1d1614"/>'; } en(s); marca(e, ...pol(rho(g0) - 12, g0)); break; }
      case 'puntas': { const [s] = porMuro(30, 4, g => { if (puertas.some(d => difA(d, g) < 9)) return ''; const a = pol(rl(g - 2) + 1, g - 2), b = pol(rl(g + 2) + 1, g + 2), q = pol(rl(g) - 11, g); return '<path d="' + linea([a, q, b]) + 'Z" fill="#2f2725"/>'; }); en(s); marca(e, ...pol(rl(155) - 8, 155)); break; }
      case 'vigas': { let s = ''; for (let v = -R + 34; v < R - 10; v += 62) s += 'M' + -R + ' ' + v + 'H' + R; capas.encima += '<g clip-path="url(#' + id + 'c)">' + g_(e, trazo(s, '#7a4a2a', 7, ' opacity=".34"')) + '</g>'; marca(e, -.62 * R, 34 + 62 * Math.floor(R / 62) - R + 62); break; }
      case 'foco': if (oFoco) { const q = Math.max(oFoco.w, oFoco.d) / 2 + 12; Object.assign(tres.gestos[tres.gestos.length - 1], { x: oFoco.x, y: oFoco.y, r: q }); let s = '<circle cx="' + n1(oFoco.x) + '" cy="' + n1(oFoco.y) + '" r="' + n1(q) + '" fill="#d2a63c" fill-opacity=".2" stroke="#d2a63c" stroke-width="2"/>'; for (let g = 0; g < 360; g += 20) { const a = pol(q + 3, g), b = pol(q + (g % 40 ? 9 : 15), g); s += trazo(linea([[oFoco.x + a[0], oFoco.y + a[1]], [oFoco.x + b[0], oFoco.y + b[1]]]), '#d2a63c', 2.4); } capas.suelo = g_(e, s) + capas.suelo; marca(e, oFoco.x - q, oFoco.y - q * .7); } break;
      case 'agua': { let s = ''; for (let i = 0; i < 26; i++) { const g = i * ORO, q = pol(rl(g) * Math.sqrt(mod(i * .618, 1)) * .93, g); s += '<circle cx="' + n1(q[0]) + '" cy="' + n1(q[1]) + '" r="' + (2 + i % 4) + '" fill="#fff" fill-opacity=".55" stroke="#2f6a88"/>'; } capas.suelo = g_(e, '<path d="' + aro(0) + '" fill="#5fa3c4" fill-opacity=".55"/>') + capas.suelo; en(s); marca(e, ...pol(rl(170) * .72, 170)); break; }
      default:
    }
  });
  // las paredes del pasillo son del «Angosto»; no añade muebles
  const eAng = eVd.find(q => q.x.n === 'Angosto');
  if (eAng && paredes.length) {
    capas.camaras += g_(eAng.e, paredes.map(o => '<rect x="' + -(o.w / 2 + 1) + '" y="' + -(o.d / 2 + 1) + '" width="' + (o.w + 2) + '" height="' + (o.d + 2) + '" rx="3" fill="#2f2725" transform="translate(' + n1(o.x) + ' ' + n1(o.y) + ') rotate(' + n1(o.g) + ')"/>').join(''));
    paredes.forEach(o => tres.piezas.push({ e: eAng.e, k: 'pared', x: o.x, y: o.y, w: Math.max(o.w, o.d) + 2, d: 8, g: o.w >= o.d ? o.g : o.g + 90, s: 1 }));
    const o = paredes.reduce((a, b) => (Math.max(b.w, b.d) > Math.max(a.w, a.d) ? b : a));
    marca(eAng.e, o.x, o.y, o);
  }
  if (tiene('Sin Iluminación')) { luces.n = 0; oscuro = .62; }
  // las Características que se ven
  const carE = (kk, t) => apunta('car', kk + ' ' + sg(car[kk]), tip(kk + ' ' + sg(car[kk]), 'Característica del laboratorio', '', '', [t]));
  if (car['Informidad'] > 0) pisar(carE('Informidad', 'Las volutas del aire: cuantas más, más Informidad.'), 'volutas', Math.min(7, car['Informidad']));
  if (car['Seguridad'] < 0) pisar(carE('Seguridad', 'Los cristales rotos por el suelo: cuantos más, menos Seguridad.'), 'cristales', Math.min(6, -car['Seguridad']));
  if (car['Salubridad'] < 0) pisar(carE('Salubridad', 'El aire viciado: cuanto más, menos Salubridad.'), 'vaho', Math.min(5, -car['Salubridad']));
  if (car['Estética'] !== 0) {
    const v = car['Estética'], e = carE('Estética', v > 0 ? 'La cenefa del suelo: cuanto más rica, más Estética.' : 'El suelo gastado y con manchas: cuantas más, menos Estética.');
    if (v < 0) pisar(e, 'mancha', Math.min(6, -v));
    else if (!raso) { tres.cenefa = { e: e, v: v }; const f = d => linea(vuelta(g => rl(g) - d, c1 + 2, (cams.length ? c0 : 0) + 358)); capas.suelo = g_(e, trazo(f(9), '#a9762c', 1.6 + Math.min(3, v * .5)) + (v >= 3 ? trazo(f(16), '#a9762c', 5, ' stroke-dasharray="1 9" stroke-linecap="round"') : '') + (v >= 6 ? trazo(f(23), '#8f2a20', 2) : '')) + capas.suelo; const q = pol(rl(200) - 12, 200); marca(e, q[0], q[1]); }
  }

  // ---- las cámaras: suelo, muebles, tabiques y puertas
  if (cams.length) {
    let tab = '';
    const muro = L => { tres.tabiques.push(L); return linea(L); };
    const hueco = (g, Q) => { const d = 13 / (Q * rho(g)) / RAD; return [g - d, g + d]; };
    cams.forEach((q, i) => {
      const Q = Qs[i], [a, b] = arcos[i], m = (a + b) / 2, L = vuelta(g => rho(g), a, b, 1).concat(vuelta(g => rho(g) * Q, a, b, 1).reverse()), re = rho(m), en = enseres[i], [cx, cy] = en ? [en.x, en.y] : pol(re * (1 + Q) / 2 + 2, m);
      let s = '<path d="' + linea(L) + 'Z" fill="' + (tiene('Construcción Mental') ? '#e6d8ff' : '#e3cba4') + '"/>';
      if (en && q[3] === 'escalera') { const t = Math.max(6, en.r); for (let g = 0; g < 360; g += 30) s += trazo(linea([[cx, cy], [cx + t * Math.cos(g * RAD), cy + t * Math.sin(g * RAD)]]), '#3a1a10', 1.3); s += '<circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(t) + '" fill="none" stroke="#3a1a10" stroke-width="2"/><circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="4" fill="#1d1614"/>'; }
      else if (en) s += '<g transform="translate(' + n1(cx) + ' ' + n1(cy) + ') rotate(' + n1(en.g) + ')">' + DIB[en.dib][2]() + '</g>';
      tres.camaras.push({ e: eCam[i], k: en && q[3] === 'escalera' ? 'escalera' : en ? en.dib : '', x: cx, y: cy, g: en ? en.g : 0, r: en && en.r, suelo: L });
      capas.camaras += g_(eCam[i], s);
      marca(eCam[i], ...pol(re * Q + 13, a + (b - a) * (b - a > 20 ? .2 : .5)), { x: cx, y: cy, w: 1, d: 1, g: 0 });
      // its walls: the inner one, with the gap of its door, and those at its sides (between the entrance and the meeting room, with a way through)
      let g0 = a;
      puertas.filter(g => g > a && g < b).forEach(g => { const [u, v] = hueco(g, Q); if (u > g0) tab += muro(vuelta(z => rho(z) * Q, g0, u, 2).concat([pol(rho(u) * Q, u)])); g0 = v; });
      if (b > g0) tab += muro(vuelta(z => rho(z) * Q, g0, b, 2).concat([pol(rho(b) * Q, b)]));
      if (!i) tab += muro([pol(rho(a) * Q - 3, a), pol(rho(a) - 1, a)]);
      const q1 = Math.min(Q, i < cams.length - 1 ? Qs[i + 1] : 1), comun = porSala && ((i === iSala && iEnt === i + 1) || (i === iEnt && iSala === i + 1));
      tab += comun ? muro([pol(rho(b) * q1 - 3, b), pol(rho(b) * (q1 + (1 - q1) * .4), b)]) + muro([pol(rho(b) * (q1 + (1 - q1) * .85), b), pol(rho(b) - 1, b)]) : muro([pol(rho(b) * q1 - 3, b), pol(rho(b) - 1, b)]);
    });
    capas.camaras += trazo(tab, '#2f2725', 10, ' stroke-linecap="round"');
    puertas.forEach(g => { const Q = qEn(g), [a, b] = hueco(g, Q), p = pol(rho(a) * Q, a), q = pol(rho(b) * Q, b), L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = pol(-L, g + 18); tres.puertas.push({ a: p, b: q, f: [p[0] + n[0], p[1] + n[1]] }); capas.camaras += trazo('M' + n1(p[0]) + ' ' + n1(p[1]) + 'l' + n1(n[0]) + ' ' + n1(n[1]), '#8a3f22', 4) + trazo('M' + n1(p[0] + n[0]) + ' ' + n1(p[1] + n[1]) + 'A' + n1(L) + ' ' + n1(L) + ' 0 0 0 ' + n1(q[0]) + ' ' + n1(q[1]), '#3a1a10', 1, ' stroke-dasharray="3 3"'); });
  }
  // the door of the laboratory, in the outer wall: in its entrance or staircase or, in the open air, by itself beside the mark
  {
    const m = gPuerta, gran = tiene('Entrada Majestuosa');
    const medio = Math.min((gran ? 30 : 19) / rho(m) / RAD, iEnt >= 0 ? Math.max(3, (arcos[iEnt][1] - arcos[iEnt][0]) / 2 - 1.5) : 20), a = m - medio, b = m + medio;
    const e = apunta('cam', 'Puerta de Entrada', tip('Puerta de Entrada', '', '', 'Por aquí se entra al laboratorio.'));
    const P0 = [pol(rho(a) - 1, a), pol(rho(b) - 1, b)], P1 = [pol(rho(a) + T + 1, a), pol(rho(b) + T + 1, b)], L = Math.hypot(P1[1][0] - P1[0][0], P1[1][1] - P1[0][1]), dx = (P1[1][0] - P1[0][0]) / L, dy = (P1[1][1] - P1[0][1]) / L;
    // (outwards: across the opening, on the side away from the centre)
    const sg0 = (dy * P1[0][0] - dx * P1[0][1]) >= 0 ? 1 : -1, nx = dy * sg0, ny = -dx * sg0;
    tres.entrada = { e: e, a: a, b: b, gran: gran, x: P1[0][0], y: P1[0][1], x2: P1[1][0], y2: P1[1][1], nx: nx, ny: ny, como: ['Impenetrable', 'Oculto', 'Vulnerable'].filter(tiene) };
    // a leaf from its hinge, open outwards, and the arc of its swing
    const hoja = (h0, ux, uy, l) => { const f = [h0[0] + l * (nx * .94 + ux * .34), h0[1] + l * (ny * .94 + uy * .34)], c = [h0[0] + l * ux, h0[1] + l * uy];
      return '<path d="M' + n1(f[0]) + ' ' + n1(f[1]) + 'A' + n1(l) + ' ' + n1(l) + ' 0 0 ' + ((f[0] - h0[0]) * (c[1] - h0[1]) - (f[1] - h0[1]) * (c[0] - h0[0]) > 0 ? 1 : 0) + ' ' + n1(c[0]) + ' ' + n1(c[1]) + '" fill="none" stroke="#3a1a10" stroke-width="1.2" stroke-dasharray="3 3"/>' + trazo(linea([h0, f]), '#3a1a10', 7, ' stroke-linecap="round"') + trazo(linea([h0, f]), '#b0562f', 4.4, ' stroke-linecap="round"'); };
    capas.camaras += g_(e, '<path d="' + linea([P0[0], P0[1], P1[1], P1[0]]) + 'Z" fill="#e3cba4"/>' + trazo(linea([P0[0], P1[0]]) + linea([P0[1], P1[1]]), '#8a3f22', 4.5, ' stroke-linecap="round"') + trazo(linea(P1), '#8a3f22', 1.6)
      + (gran ? hoja(P1[0], dx, dy, L / 2) + hoja(P1[1], -dx, -dy, L / 2) : hoja(P1[0], dx, dy, L)));
    const [cx, cy] = [(P1[0][0] + P1[1][0]) / 2 + nx * L * .4, (P1[0][1] + P1[1][1]) / 2 + ny * L * .4];
    marca(e, cx, cy, { x: cx, y: cy, w: L, d: L * .8, g: Math.atan2(dy, dx) / RAD });
  }
  // the mark of the sanctum, by the door, and what the Flaws do to that door
  if (entrada != null) {
    const [mx, my] = pol(raso ? rho(entrada) : rl(entrada) - 2, entrada), eM = x => eVd.find(q => q.x.n === x), sinM = eM('Sin Marca de Sanctum');
    if (sc.marca === false || sinM) { if (sinM) { capas.encima += g_(sinM.e, '<g transform="translate(' + n1(mx) + ' ' + n1(my) + ')"><circle r="15" fill="#fff" fill-opacity="0"/><path d="M-12 0L0 -12L12 0L0 12Z" fill="none" stroke="#a82a1e" stroke-width="2" stroke-dasharray="4 3"/><path d="M-7 -7L7 7M7 -7L-7 7" stroke="#a82a1e" stroke-width="2.6"/></g>'); marca(sinM.e, mx, my, { x: mx, y: my, w: 26, d: 26, g: 0 }); } }
    else { const e = apunta('cam', 'Marca de Sanctum', tip('Marca de Sanctum', '', sc.nombres ? 'Con ' + sc.nombres : '', 'Los sancta deben estar claramente señalizados con el símbolo de un círculo inscrito en un cuadrado cruzado por dos líneas diagonales y con el nombre de su propietario. («Alianzas», pág. 140)'));
      tres.marca = { e: e, x: mx, y: my, g: entrada };
      capas.encima += g_(e, '<g transform="translate(' + n1(mx) + ' ' + n1(my) + ')"><path d="M-14 0L0 -14L14 0L0 14Z" fill="#f4e6c6" fill-opacity=".75" stroke="#1d1614" stroke-width="1.8"/><circle r="9.9" fill="none" stroke="#1d1614" stroke-width="1.5"/><path d="M-14 0H14M0 -14V14" stroke="#1d1614" stroke-width="1.5"/></g>'); marca(e, mx, my, { x: mx, y: my, w: 26, d: 26, g: 0 }); }
    const [ex, ey] = iEnt >= 0 ? pol(rho(arcos[iEnt][0] / 2 + arcos[iEnt][1] / 2) + T / 2, arcos[iEnt][0] / 2 + arcos[iEnt][1] / 2) : pol(rho(gPuerta) + T / 2, gPuerta), gE = gPuerta;
    [['Impenetrable', '<rect x="-24" y="-9" width="48" height="18" fill="#8d8279" stroke="#1d1614" stroke-width="1.6"/><path d="M-24 0H24M-12 -9V0M8 -9V0M-2 0V9M15 0V9" stroke="#1d1614" stroke-width="1.4"/>'], ['Oculto', '<rect x="-22" y="-9" width="44" height="18" rx="4" fill="#4a403a" stroke="#f4e6c6" stroke-width="1.8" stroke-dasharray="4 3"/><path d="M-4 -3Q-4 -6 0 -6T4 -3Q4 -1 0 1M0 4.6V5" stroke="#f4e6c6" stroke-width="2" fill="none" stroke-linecap="round"/>'], ['Vulnerable', '<rect x="-20" y="-9" width="40" height="18" fill="#dcc7a0"/><path d="M-20 -9V9M20 -9V9" stroke="#a82a1e" stroke-width="3"/><path d="M0 14V-10M-5 -4L0 -10L5 -4" stroke="#a82a1e" stroke-width="2.4" fill="none" transform="rotate(180)"/>']]
      .forEach(([n, d]) => eVd.filter(q => q.x.n === n).forEach(q => { capas.encima += g_(q.e, d, 'translate(' + n1(ex) + ' ' + n1(ey) + ') rotate(' + n1(gE + 90) + ')'); marca(q.e, ex, ey, { x: ex, y: ey, w: 44, d: 20, g: gE + 90 }); }));
  }

  // ---- los alrededores, repartidos por turnos en un anillo
  const extra = (tiene('Edificio Dedicado') ? 17 : 0) + (tiene('Laberíntico') ? 36 : 0) + (tiene('Defensas') ? 11 : 0) + anillosFuera * 10 + (barco ? 13 : 0);
  if (alrededor.length) {
    const cola = [], tot = Math.max(...alrededor.map(q => q[2]));
    for (let i = 0; i < tot; i++) alrededor.forEach(q => { if (i < q[2]) cola.push(q); });
    const n = cola.length, sE = (R < 130 ? .8 : 1) * (n > 22 ? .8 : 1);
    cola.forEach(([x, dib], i) => { const g = 100 + i * 360 / n, q = pol(rho(g) + T + extra + 21 * sE + (i % 2 ? 6 : 0), g); tres.fuera.push({ e: x, k: dib, x: q[0], y: q[1], s: sE }); capas.fuera += g_(x, FUERA[dib][1](), 'translate(' + n1(q[0]) + ' ' + n1(q[1]) + ') scale(' + (Math.round(sE * 100) / 100) + ')'); marca(x, q[0], q[1], { x: q[0], y: q[1], w: 26, d: 26, g: 0 }); });
  }
  // las luces
  if (luces.n) {
    const [s, q] = porMuro(luces.n, 14, (g, p) => { if (puertas.some(d => difA(d, g) < 7)) return ''; const u = pol(rl(g) - 4, g); return '<g transform="translate(' + n1(u[0]) + ' ' + n1(u[1]) + ')"><circle r="17" fill="url(#' + id + 'l)"/><circle r="3.4" fill="' + luces.col + '" stroke="#8a6414" stroke-width="1"/></g>'; });
    if (!luces.e) { const e = apunta('equ', 'Puntos de Luz', tip('Puntos de Luz', 'Equipo necesario', '', 'La zona de escritura o lectura tiene que estar bien iluminada, por lo que se suelen utilizar muchas velas.' + L143)); luces.e = e; }
    capas.luces = g_(luces.e, s);
    if (q) marca(luces.e, q[0] * .97, q[1] * .97);
  }
  const muestra = f => Array.from({ length: 361 }, (_, g) => f(g));
  Object.assign(tres, { rho: muestra(rho), rl: muestra(rl), T: T, R: R, c0: c0, c1: cams.length ? c1 : c0, luces: { e: luces.e, n: luces.n, col: luces.col }, oscuro: oscuro, invisible: tiene('Invisible'), rampas: puertas,
    ruina: tiene('Ruinoso') || tiene('Destrozado'), lujo: tiene('Palaciego') || tiene('Opulento'), elevado: tiene('Elevado'), paisaje: raso || tiene('Entorno Natural') ? paisaje(vds.find(x => x.n === 'Entorno Natural') || {}) : '' });
  if (tiene('Invisible')) capas.cosas = '<g opacity=".32">' + capas.cosas + '</g>';

  // ---- lo que no se puede situar, en sellos
  // (what does not fit is no seal: it goes apart, in noCabe)
  const DE_CADA = new Set(['equ', 'ele']), noCabe = camFuera.filter(q => q[7] !== 'Vivienda').map(q => ({ hab: true, faltan: 1, nom: q[1] + ' (' + n1(q[2]) + ' m²)' }));
  cams.forEach((q, i) => { if (!enseres[i] && (!deLaCasa(q) || q[7] === 'Vivienda')) noCabe.push({ mueb: true, faltan: 1, nom: 'los muebles de ' + q[1] }); });
  const fuera = new Set();
  entradas.forEach(x => {
    const c = cuenta.get(x);
    if (!c || c[0] >= c[1] || (c[0] && !DE_CADA.has(x.k))) return;
    if (!c[0] && !marcas.some(m => m.x === x)) fuera.add(x);
    if (c[0] || fuera.has(x)) noCabe.push({ e: x, k: x.k, faltan: c[1] - c[0], nom: x.nom + (c[1] > 1 && DE_CADA.has(x.k) ? ' (' + (c[0] ? 'solo ' + (c[0] === 1 ? 'cabe 1' : 'caben ' + c[0]) + ' de ' + c[1] : c[1]) + ')' : '') });
  });
  const pesa = x => { const q = EQUIPO.find(z => eq[z[0]] === x.e); return !q ? 3 : q[0] === 'escritorio' ? 4 : 2; };
  const pena = noCabe.reduce((s, x) => s + (x.mueb ? 1.5 : x.e ? x.faltan * pesa(x) : 0), 0);
  entradas.filter(x => x.alto).forEach(x => { x.nom += ': ' + x.alto; x.tip += '<span>' + esc('No ocupa suelo, gracias al Perfeccionamiento: ' + x.alto + '.') + '</span>'; });
  entradas.filter(x => x.compacto).forEach(x => { x.nom += ': ' + x.compacto; x.tip += '<span>' + esc('Un mueble más pequeño, gracias al Perfeccionamiento: ' + x.compacto + '.') + '</span>'; });
  const sellos = entradas.filter(x => !fuera.has(x) && !marcas.some(m => m.x === x));
  // the numbers, in the order of the legend
  const ORDEN = ['cam', 'equ', 'ele', 'vir', 'def', 'mag', 'car'];
  const enOrden = ORDEN.map(q => entradas.filter(x => x.k === q && !fuera.has(x))).flat();
  enOrden.forEach((x, i) => { x.n = i + 1; x.sello = sellos.includes(x); });

  // ---- el lienzo
  const borde = T + extra + (alrededor.length ? 52 : 0) + (sotano && !alrededor.length ? 34 : 0) + (alrededor.length || sotano ? 14 : 50);
  const P = vuelta(g => rho(g) + borde, 0, 359), xs = P.map(q => q[0]), ys = P.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), W = x1 - x0, z = Math.max(W, (y1 - y0) * .9) / 760;
  const COLN = { cam: '#2a1d17', equ: '#2a1d17', ele: '#2a1d17', vir: '#6b4600', def: '#9c1f12', mag: '#5a2ea6', car: '#2f5d6e' };
  const txt = (x, y, t, col, tam, mas) => '<text x="' + n1(x) + '" y="' + n1(y) + '" font-family="\'EB Garamond\',Georgia,serif" font-size="' + n1(tam) + '" font-weight="600" fill="' + col + '" text-anchor="middle"' + (mas || '') + '>' + t + '</text>';
  // each number beside its thing, where it does not step on another
  const F = 21 * z, rot = [];
  let numeros = '';
  marcas.sort((a, b) => a.x.n - b.x.n).forEach(m => {
    const o = m.o, q = o && o.w > 1 ? Math.max(o.w, o.d) / 2 : 0, w = F * (m.x.n > 9 ? 1.05 : .6), cand = [];
    const haciaC = Math.atan2(-m.py, -m.px) / RAD;
    if (o && o.w > 1) [0, 45, -45, 90, -90, 135, -135, 180].forEach(g => { const u = haciaC + g, ex = o.w === o.d ? o.w / 2 : (o.w / 2) * Math.abs(Math.cos((o.g - u) * RAD)) + (o.d / 2) * Math.abs(Math.sin((o.g - u) * RAD)); cand.push([m.px + (ex + F * .62) * Math.cos(u * RAD), m.py + (ex + F * .62) * Math.sin(u * RAD)]); });
    cand.push([m.px, m.py]);
    [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1.8, 0], [-1.8, 0], [0, 1.9], [0, -1.9]].forEach(u => cand.push([m.px + u[0] * F, m.py + u[1] * F]));
    let mejor = null;
    cand.forEach(([x, y], i) => {
      const caja = { x: x, y: y, w: w, d: F * .8, g: 0 };
      const pega = rot.filter(t => choca(caja, t, 1)).length * 10 + (o && o.w > 1 ? puestos.filter(t => t !== o && t.w < 200 && choca(caja, t, -2)).length * 3 : 0) + (Math.hypot(x, y) > rho(Math.atan2(y, x) / RAD) && !(Math.hypot(m.px, m.py) > rho(Math.atan2(m.py, m.px) / RAD)) ? 4 : 0) + i * .12;
      if (!mejor || pega < mejor[0]) mejor = [pega, caja];
    });
    rot.push(mejor[1]);
    numeros += g_(m.x, txt(mejor[1].x, mejor[1].y + F * .33, m.x.n, COLN[m.x.k], F, ' stroke="#f7ead0" stroke-width="' + n1(F * .22) + '" paint-order="stroke" stroke-linejoin="round"'), '', 'lp-n');
  });
  // below: the scale and the seals
  const yE = y1 + 16 * z, mTot = Math.max(3, Math.floor((Math.min(2 * R, W - 2 * borde) / U) / 3) * 3), eX = -mTot * U / 2;
  let pie = '';
  for (let i = 0; i < 6; i++) pie += '<rect x="' + n1(eX + i * U * .5) + '" y="' + n1(yE) + '" width="' + U * .5 + '" height="' + n1(9 * z) + '" fill="' + (i % 2 ? '#2f2725' : '#e3cba4') + '" stroke="#2f2725" stroke-width="' + n1(1.4 * z) + '"/>';
  for (let i = 3; i < mTot; i += 3) pie += '<rect x="' + n1(eX + i * U) + '" y="' + n1(yE) + '" width="' + 3 * U + '" height="' + n1(9 * z) + '" fill="' + ((i / 3) % 2 ? '#e3cba4' : '#2f2725') + '" stroke="#2f2725" stroke-width="' + n1(1.4 * z) + '"/>';
  for (let i = 0; i <= mTot; i += 3) pie += txt(eX + i * U, yE + 28 * z, i + (i === mTot ? ' m' : ''), '#2a1d17', 18 * z);
  let yF = yE + 38 * z;
  if (sellos.length) {
    const rS = 17 * z, por = Math.max(1, Math.floor((W - 20 * z) / (rS * 2.6)));
    sellos.sort((a, b) => a.n - b.n).forEach((x, i) => {
      const fila = Math.floor(i / por), enF = Math.min(por, sellos.length - fila * por), cx = (x0 + x1) / 2 + (i % por - (enF - 1) / 2) * rS * 2.6, cy = yF + rS + 6 * z + fila * rS * 2.5, col = { vir: '#a9762c', def: '#a82a1e', mag: '#6a3fb4' }[x.k] || '#6d625b';
      let b = ''; for (let g = 0; g < 360; g += 15) { const q = pol(rS * (g % 30 ? 1.06 : .95), g); b += (g ? 'L' : 'M') + n1(cx + q[0]) + ' ' + n1(cy + q[1]); }
      pie += g_(x, '<path d="' + b + 'Z" fill="' + col + '" stroke="#3a1a10" stroke-width="' + n1(z) + '" stroke-linejoin="round"/><circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(rS * .74) + '" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="' + n1(z) + '"/>' + txt(cx, cy + 6 * z, x.n, '#fff', 18 * z, ' class="lp-n"'));
    });
    yF += Math.ceil(sellos.length / por) * rS * 2.5 + 10 * z;
  }
  const H = yF - y0 + 4 * z, piso = raso ? { ola: '#d9e6e0', duna: '#f0d9a0', roca: '#d9cfc2', arbol: '#d5dcb0' }[paisaje(vds.find(x => x.n === 'Entorno Natural') || {})] || '#e2dbb4' : hielo ? '#dceff4' : tiene('Construcción Mental') ? '#ece2fb' : '#ecd7b2';
  const sombra = '<filter id="' + id + 's" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="1.5" dy="2.5" stdDeviation="1.8" flood-color="#2a1208" flood-opacity=".45"/></filter>';
  const conMuro = !raso && !tiene('Construcción Mental');
  const desc = 'Esquema del laboratorio' + (lab.n ? ' «' + lab.n + '»' : '') + ', de unos ' + Math.round(area) + ' m². ' + enOrden.map(x => x.n + ', ' + x.nom).join('; ') + '.' + (noCabe.length ? ' No caben: ' + noCabe.map(x => x.nom).join('; ') + '.' : '');
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" class="lp-svg" viewBox="' + [x0, y0, W, H].map(n1).join(' ') + '" role="img" aria-label="' + esc(desc) + '"><defs>'
    + '<radialGradient id="' + id + 'p"><stop offset="0" stop-color="#fff6df" stop-opacity=".75"/><stop offset="1" stop-color="#b98d5a" stop-opacity=".3"/></radialGradient>'
    + '<radialGradient id="' + id + 'l"><stop offset="0" stop-color="' + luces.col + '" stop-opacity=".95"/><stop offset="1" stop-color="' + luces.col + '" stop-opacity="0"/></radialGradient>'
    + '<pattern id="' + id + 'm" width="17" height="13" patternUnits="userSpaceOnUse"><rect width="17" height="13" fill="#2a2321"/><path d="M1 1h6l1 4-6 1zM10 1h6v5l-6-1zM5 8l6-1 1 5-7 .5zM13.5 8h3v4.5h-3zM0 8h3v4.5h-3z" fill="#5a4f4a"/></pattern>'
    + '<clipPath id="' + id + 'c"><path d="' + linea(vuelta(g => rl(g), 0, 359, 1)) + 'Z"/></clipPath>' + sombra + '</defs>'
    + capas.fuera + capas.muro
    + (conMuro ? trazo(aro(T / 2), '#1d1614', T + 3, ' filter="url(#' + id + 's)"') + trazo(aro(T / 2), 'url(#' + id + 'm)', T) : '')
    + '<path d="' + aro(1) + '" fill="' + piso + '"' + (infinito ? ' fill-opacity=".85"' : '') + '/><path d="' + aro(1) + '" fill="url(#' + id + 'p)"/>'
    + capas.piso + capas.suelo + '<g filter="url(#' + id + 's)">' + capas.camaras + '</g><g filter="url(#' + id + 's)">' + capas.cosas + '</g>' + (capas.alto ? '<g filter="url(#' + id + 's)">' + capas.alto + '</g>' : '') + capas.encima
    + (oscuro ? '<path d="' + aro(0) + '" fill="#0d1026" fill-opacity="' + oscuro + '" pointer-events="none"/>' : '') + (capas.luces || '') + numeros + pie + '</svg>';
  svg = svg.replace(/data-e="(\d+)"/g, (_, i) => 'data-n="' + entradas[i].n + '" data-tip="' + esc(entradas[i].tip) + '"');
  return { id: lab._id || '', svg: svg, tres: tres, conPasillo: paredes.length > 1, tipo: tipo, leyenda: enOrden, noCabe: noCabe, pena: pena, piezas: piezas, subibles: subibles, espacio: { compactos: nComp, altos: nAlto,  total: area + aFuera(), sala: aSala, hab: area + aFuera() - aSala, ocupado: ocupa, tope: tope } };
}

/* cuántas cosas del laboratorio no tienen sitio: para saber si algo más cabe (el editor) */
const faltaSitio = (lab, D, sc) => modeloLab(lab, D, sc).noCabe.reduce((s, x) => s + x.faltan, 0);
const lista = L => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1]);
const GRUPOS = [['cam', 'Cámaras'], ['equ', 'Equipo necesario'], ['ele', 'Otros elementos'], ['vir', 'Virtudes'], ['def', 'Defectos'], ['mag', 'Objetos mágicos y hechizos'], ['car', 'Características que se ven']];
/* el esquema con su leyenda y sus tooltips: al señalar algo se marca también en el otro sitio. d: { lab, D, sc } */
const K_NUM = 'em-lab-numeros';
/* the schema that is in 3D, { id, el }: when the page is drawn again the new one goes on in 3D; once it has really gone (lab3d.js says so), it starts in 2D */
let en3 = null;
function esquemaLab() {
  const plano = h('div', { class: 'lp-plano' }), ley = h('div', { class: 'lp-ley' }), pie = h('p', { class: 'fh' }), sitio = h('div', { class: 'lp-sitio' }), no = h('div', { class: 'lp-no', role: 'status' });
  const el = tipOn(h('div', { class: 'lp' }, [sitio, no, plano, ley, pie]), { clase: 'lp-tip', bajo: true });
  const senala = n => { el.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', n != null && x.dataset.n === n)); if (v3) v3.senala(n == null ? 0 : Number(n)); };
  // the two views: the plan, always the first, and the 3D one (lab3d.js, loaded when it is asked for and closed on going back to the plan).
  // The numbers can be hidden in both and in the legend: that is kept in this browser
  let v3 = null, m = null, vista = 'plano', pide = 0, num_ = true;
  try { num_ = localStorage.getItem(K_NUM) !== '0'; } catch (e) { /* sin almacén */ }
  const bot = [['plano', '2D'], ['3d', '3D']].map(([k, t]) => h('button', { type: 'button', 'data-v': k, onclick: () => { vista = k; en3 = k === '3d' ? { id: m.id, el: el } : null; pinta(); } }, t));
  const vistas = h('div', { class: 'lp-vistas', role: 'group', 'aria-label': 'Vista del laboratorio' }, bot), sitio3 = h('div', { class: 'lp-3d', hidden: true });
  const bNum = h('button', { type: 'button', class: 'lp-bnum', title: 'Mostrar u ocultar los números', onclick: () => { num_ = !num_; try { localStorage.setItem(K_NUM, num_ ? '1' : '0'); } catch (e) { /* sin almacén */ } conNum(); } }, 'Números');
  const conNum = () => { el.classList.toggle('sin-num', !num_); bNum.setAttribute('aria-pressed', String(num_)); if (v3) v3.numeros(num_); };
  const mandos = h('div', { class: 'lp-mandos' }, [bNum, vistas]);
  plano.before(sitio3); sitio.append(mandos); conNum();
  const marcaBot = v => bot.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  const enPlano = () => { plano.hidden = false; sitio3.hidden = true; marcaBot('plano'); textoPie(false); };
  const textoPie = en3 => { const sellos = m.leyenda.filter(x => x.sello).length; pie.textContent = en3 ? 'Arrastra para girarlo; rueda o dos dedos para acercarte. Toca algo para saber qué es.'
    : 'A escala. Al pasar el ratón por el esquema o por la leyenda sale lo que es cada cosa.' + (sellos ? ' Los sellos de abajo son lo que no tiene un sitio en la planta.' : ''); };
  async function pinta() {
    const yo = ++pide;
    if (vista !== '3d') { enPlano(); if (v3) { v3.cierra(); v3 = null; } return; }
    if (!v3) {
      enPlano(); marcaBot('3d');
      try { const M = await import('./lab3d.js'); if (yo !== pide) return; v3 = M.vistaLab(sitio3, { senala: n => senala(n ? String(n) : null), ido: () => { if (en3 && en3.el === el) en3 = null; } }); v3.numeros(num_); }
      catch (e) { if (yo !== pide) return; console.warn('Laboratorio en 3D:', e); vista = 'plano'; vistas.hidden = true; enPlano(); return; }
    }
    plano.hidden = true; sitio3.hidden = false; marcaBot('3d'); textoPie(true); v3.pon(m);
  }
  const de = ev => { const x = ev.target.closest && ev.target.closest('[data-n]'); return x ? x.dataset.n : null; };
  el.addEventListener('pointerover', ev => senala(de(ev)));
  el.addEventListener('pointerleave', () => senala(null));
  el.addEventListener('focusin', ev => senala(de(ev)));
  el.addEventListener('focusout', () => senala(null));
  const update = d => {
    const nuevo = !m;
    m = modeloLab(d.lab, d.D, d.sc);
    if (nuevo && en3 && en3.id === m.id && !en3.el.isConnected) { vista = '3d'; en3 = { id: m.id, el: el }; }
    plano.innerHTML = m.svg;
    const E = m.espacio, r = v => Math.round(v) + ' m²', dato = (t, v) => h('span', {}, [t + ' ', h('b', { text: v })]);
    sitio.replaceChildren(h('b', { class: 'lp-tipo', text: m.tipo.n }), dato('Superficie', r(E.total)), dato('Sala', r(E.sala)), dato('Habitaciones', r(E.hab)), dato('Cosas en la sala', r(E.ocupado) + ' de ' + r(E.tope)), ...(E.compactos ? [dato('Muebles compactos', String(E.compactos))] : []), mandos);
    no.hidden = !m.noCabe.length;
    no.replaceChildren(...(m.noCabe.length ? [h('b', { text: m.noCabe.length === 1 ? 'No cabe una cosa' : 'No caben ' + m.noCabe.length + ' cosas' }), h('p', { text: lista(m.noCabe.map(x => x.nom)) + '.' }),
      h('p', { class: 'fh', text: 'No salen en el esquema. Para que quepan, quita otras cosas o habitaciones, o sube el Tamaño o el Perfeccionamiento.' })] : []));
    ley.replaceChildren(...GRUPOS.map(([k, t]) => {
      const L = m.leyenda.filter(x => x.k === k);
      return L.length ? h('div', { class: 'lp-g lp-g-' + k }, [h('h4', { text: t }), h('ul', {}, L.map(x => h('li', { tabindex: '0', 'data-n': String(x.n), 'data-tip': x.tip }, [h('b', { text: String(x.n) }), ' ' + x.nom])))]) : null;
    }).filter(Boolean));
    pinta();
  };
  return { el: el, update: update };
}

export { areaDe, camarasDe, esquemaLab, faltaSitio, FORMAS_SALA, habitacionesVd, modeloLab, PINTA, TIPOS_CAMARA, TIPOS_LAB, tipoLab };
