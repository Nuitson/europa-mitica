/* El objeto que describe un texto de encantamiento (textos/{id}, clase 'enc'): quien encanta con él tiene que usar la misma forma y el mismo material
   (ArM5, pág. 161). Lo usan «crear un objeto mágico» (actividades.js), la tarjeta (tarjetalibro.js) y el editor del texto (biblioteca.js).
   - Sale de los campos del texto: cosa («Pico de bronce»), mat y tam (nombres de MATERIALES y TAMANOS, formamaterial.js) y fym (los bonos por forma y material).
   - Un texto que aún no los tiene (sin cosa) toma los de la hoja «Objetos Mágicos» del grupo, por su nombre (HOJA). Lo que la hoja no dice se queda vacío.
   objetoTexto(t) → { cosa, mat, tam, cap, fym }: mat y tam, su índice o -1; cap, los peones que caben si no son los de la tabla. */
import { MATERIALES, TAMANOS } from '../formamaterial.js';
import { fymDe } from '../fymselector.js';
import { tkey } from './state.js';

const MADERA = 'Madera o cuero', ZAFIRO = { cosa: 'Zafiro', mat: 'Piedra preciosa', tam: 'Diminuto', fym: ['Zafiro +3 curación'] };
const ARMARIO = { cosa: 'Armario' }, ESCOBA = { cosa: 'Escoba' }, HORNO = { cosa: 'Contenedor de basalto', mat: 'Piedra dura', fym: ['Basalto +3 Ignem', 'Contenedor +5 crear o transformar cosas en su interior'] };
const HOJA = new Map(Object.entries({
  'Studiosus Amicum': { cosa: 'Lámpara', fym: ['Lámpara +7 producir luz'] },
  'Incendior Homines': { cosa: 'Lámpara de madera', mat: MADERA, fym: ['Lámpara +4 crear fuego'] },
  'El Horno de Vulcano': HORNO, 'Los hornos de Vulcano': HORNO,
  'Vara de los Ayudantes': { cosa: 'Vara de madera muerta', mat: MADERA, tam: 'Grande', fym: ['Madera (muerta) +4 afectar madera muerta'] },
  'Varita Destructora del Mal': { cosa: 'Varita', tam: 'Pequeño' },
  'El Regalo de Nuit': ARMARIO, 'Armario de madera infinita': ARMARIO, 'Escoba voladora': ESCOBA,
  'El regalo de Ygrail': { cosa: 'Plumero' },
  'Primer Hermano': ZAFIRO, 'Segundo Hermano': ZAFIRO,
  'Macetero Prodigioso': { cosa: 'Tiesto de arcilla', fym: ['Contenedor +5 crear o transformar cosas en su interior', 'Almendro +3 Creo Herbam'] },
  'Perdición de Gelu': { cosa: 'Nogal', mat: MADERA, fym: ['Nogal +4 pensamiento'] },
  'La Miel Preservada': { cosa: 'Bote de arcilla', fym: ['Miel pura +2 preservación'] },
  'El pico de los Enanos': { cosa: 'Pico de bronce', mat: 'Metal', fym: ['Bronce +3 Terram', 'Pico +4 destruir piedra'] },
  'La perdición del bosque': { cosa: 'Hacha', fym: ['Hacha +4 destruir madera'] },
  'El desafío a Urano': { cosa: 'Arco', fym: ['Arco +5 destruir cosas a distancia'] },
  'La locura del actor': { cosa: 'Nuez' },
  'El Brazal de la Sabiduría': { cosa: 'Brazalete de hierro', mat: 'Metal', tam: 'Diminuto', cap: 4 }
}).map(([n, x]) => [tkey(n), x]));

function objetoTexto(t) {
  const x = t.cosa != null ? t : HOJA.get(tkey(t.n || '')) || {}, i = (L, n) => L.findIndex(y => y[0] === n);
  return { cosa: String(x.cosa || '').trim(), mat: i(MATERIALES, x.mat), tam: i(TAMANOS, x.tam), cap: x.cap || '', fym: fymDe(x.fym) };
}
/* what is not like the original, as warnings: none if it is all the same or the text does not say. o: what objetoTexto gives; w: { cosa, mat, tam } of the
   item, null what is not known of it. The words of the original have to be in it: «Pico de bronce» is in «Pico grande de bronce» */
function distintoTexto(o, w) {
  const out = [], pal = s => tkey(s || '').split('-').filter(p => p && !/^(de|del|la|el|un|una)$/.test(p)), W = pal(w.cosa);
  if (o.cosa && !pal(o.cosa).every(p => W.includes(p))) out.push('El objeto no es como el del texto: ' + o.cosa + '.');
  if (o.mat >= 0 && w.mat != null && Number(w.mat) !== o.mat) out.push('El material no es el del texto: ' + MATERIALES[o.mat][0] + '.');
  if (o.tam >= 0 && w.tam != null && Number(w.tam) !== o.tam) out.push('El tamaño no es el del texto: ' + TAMANOS[o.tam][0] + '.');
  return out;
}

export { distintoTexto, objetoTexto };
