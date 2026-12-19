/* La imagen de cada Ventaja, Traba y Elección Gratuita de las alianzas: un dibujo de lo que trata (img/vt/<tema>.svg), elegido a mano
   para cada una del libro «Alianzas». Una propia de la saga, que no está en el libro, lleva el de su categoría; la Traba Desconocida, el ojo.
   El marco dice qué es: rojo una Traba, dorado una Ventaja, azul una Elección Gratuita (styles.css, .img-vt). */
import { h, norm } from '../base.js';

const TEMAS = {
  aura: ['Aura', 'Aura Inmensa', 'Aura Débil', 'Aura Titilante'],
  sinaura: ['Sin Aura', 'Regio No Mágica'],
  regio: ['Regio', 'Regio con Accesos Inesperados'],
  portal: ['Portal Místico', 'Portal No Controlado', 'Espacio con Consciencia'],
  tiempo: ['Expansión o Contracción Temporal', 'Movimiento Errático', 'Movimiento Perpetuo'],
  remolino: ['Entorno Mutable', 'Entorno Altamente Mutable', 'Informidad Pautada', 'Leyes Contranaturales', 'Catástrofe Mágica', 'Entorno Fantástico'],
  castillo: ['Castillo', 'Castillo Cuadrangular', 'Castillo Sin Guarnición', 'Murallas y Torres', 'Fortaleza Mágica', 'Construcción Importante', 'Vasta y Laberíntica', 'Derecho de Almenaje', 'Chemise'],
  torre: ['Torre Maestra', 'Torre Pequeña', 'Torre del Homenaje Abierta', 'Torreón del Homenaje', 'Fuerte Circular'],
  puerta: ['Puerta Fortificada', 'Barbacanas y Fosos', 'Enclave Mal Defendible'],
  casa: ['Casa Señorial', 'Construcción', 'Construcción de Madera', 'Suburbios', 'Casa de Retiro', 'Lugar de Acogida', 'Refugiado'],
  ruinas: ['Alianza en Ruinas', 'Ruinas Romanas', 'Ruinosa', 'Templo Caído', 'Recurso Decadente'],
  roca: ['Basamento Rocoso', 'Fortaleza Natural', 'Entorno Defensivo', 'Acceso Complicado', 'Aislamiento', 'Ermitaño', 'Confinamiento'],
  isla: ['Isla'],
  artilleria: ['Artillería', 'Obra de Ingeniería'],
  arco: ['Armas de Proyectiles', 'Ballesteros', 'Cazadores o Marineros'],
  caballo: ['Jinetes', 'Caballería Pesada'],
  espada: ['Guerreros Veteranos', '(Soldados) Mágicos', 'Guardianes', 'Zona de Guerra', 'Zona de Riesgo', 'Rival', 'Lucha por los Recursos', 'Estratocracia', 'Habitantes Rebeldes', 'Criminales'],
  corona: ['Autocracia', 'Feudalismo Aparente', 'Noble Bajo Control', 'Reino Centralizado', 'Sede de Poder', 'Superiores', 'Protectorado'],
  consejo: ['Consejo', 'Democracia', 'Sufragio', 'Concilio en Desacuerdo', 'Anarquía', 'Autonomía', 'Tribunal No Democrático', 'Tribunal de Bienestar', 'Gerontocracia', 'Lealtad Dividida', 'Punto de Encuentro'],
  iglesia: ['Teocracia', 'Monasterio', 'Iglesia Doméstica', 'Sala Capitular', 'Terrenos Eclesiásticos', 'Beneficio Eclesiástico', 'Diezmo Milagroso', 'Santo Entrometido', 'Santuario', 'Lugar de Peregrinaje', 'Herejes'],
  demonio: ['Corrupción Diabolista', 'Interés Demoniaco', 'Poseído', 'Foco de Corrupción', 'Costumbres Impías', 'Secreto Oscuro'],
  hada: ['Corte Feérica', 'Señor Feérico', 'Aura Feérica', 'Aliados Místicos', 'Habitantes No Humanos', 'Residentes No Humanos'],
  luna: ['Tocados por Selene', 'Alumbramiento'],
  fantasma: ['Embrujada', 'Habitante Molesto', 'Fundador Desaparecido'],
  calavera: ['Átropos, la Segadora', 'Heraldo de Tánatos', 'Lugar de Masacres', 'Hazaña Funesta', 'Foco de Desgracias', 'Expedición Desaparecida'],
  monstruo: ['Monstruo', 'Lugar Legendario'],
  maldicion: ['Maldición', 'Maldición Beneficiosa', 'Error Ancestral', 'Infame', 'Habitantes Informes'],
  ciudad: ['Ciudad', 'Urbana', 'Gremio', 'Centro de Producción', 'Productos Regionales', 'Festival', 'Visitantes Itinerantes'],
  camino: ['Vía', 'Vado', 'Sendas Secretas', 'Casa Mercer'],
  monedas: ['Riquezas', 'Fuente de Ingresos Extra', 'Derechos de Explotación', 'Recursos Secretos', 'Recursos Indiscretos', 'Recursos Ilusorios', 'Recursos Defectuosos'],
  deudas: ['Deudas', 'Pobreza', 'Obligaciones', 'Favores', 'Deuda de Favores', 'Favores Prometidos', 'Tierras Enajenables', 'Derechos y Costumbres'],
  cadenas: ['Esclavitud'],
  vis: ['Derecho a Vis', 'Estipendio de Vis', 'Fuente de Vis Pública'],
  sello: ['Alianza de la (Casa Hermética)', 'Política Hermética', 'Servicios Herméticos', 'Frontera del Tribunal', 'Inmunidad', 'Predecesor Poco Sutil', 'Alianza Dedicada', 'Centro Ceremonial'],
  manos: ['Aliado Local', 'Aliado Poderoso', 'Política Mundana', 'Comunidad Unida', 'Habitantes Leales'],
  ojo: ['Espías', 'Informadores', 'Traba Desconocida'],
  gente: ['Campesinos', 'Habitantes Incompetentes', 'Indígenas', 'Desequilibrio de Géneros', 'Minoría', 'Idioma Local'],
  libro: ['Volumen Excepcional', 'Escuela', 'Habitantes Cultos'],
  bosque: ['Coto de Caza', 'Entorno Pintoresco', 'Ambiente Saludable', 'Paganos', 'Tradición Chamánica'],
  tormenta: ['Desastre Natural', 'Ambiente Hostil', 'Ambiente Insalubre'],
  laurel: ['Prestigio', 'Habitante de Renombre']
};
const POR_NOMBRE = new Map();
Object.keys(TEMAS).forEach(t => TEMAS[t].forEach(n => POR_NOMBRE.set(norm(n), t)));
// one of the saga's own, by its category
const POR_CAT = { Entorno: 'bosque', Fortificaciones: 'castillo', Habitantes: 'gente', 'Localización': 'regio', Recursos: 'monedas', 'Relaciones Exteriores': 'manos' };

/* the theme of a Boon or Hook: by its name in the book; else by its category (cat); else the seal */
const temaVt = (nombre, cat) => POR_NOMBRE.get(norm(nombre || '')) || POR_CAT[cat] || 'sello';
/* its small picture (tipo: 'Traba', 'Ventaja' or 'Gratuita', for the colour of its frame) */
function imgVt(nombre, cat, tipo) {
  return h('img', { class: 'img-mini img-vt' + (tipo === 'Traba' ? ' tr' : tipo === 'Gratuita' ? ' gr' : ''), src: 'img/vt/' + temaVt(nombre, cat) + '.svg', alt: '', loading: 'lazy', decoding: 'async' });
}

export { imgVt, temaVt, TEMAS };
