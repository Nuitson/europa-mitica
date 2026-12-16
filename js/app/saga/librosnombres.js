/* Los títulos y los autores de los libros que hace la web (alianzaazar.js, los de una alianza pregenerada al azar; generadores.js,
   «Generar libros»), de data/libros-nombres.json: los libros de la Biblioteca de Duxmollis (Saga de Arazas), con su autor, y títulos
   nuevos con el mismo estilo para cada Arte y cada Habilidad.
   - temas: cada Arte y cada Habilidad de la que puede haber un libro, con su estilo (h: título latino y autor «Nombre ex Casa»;
     m: libro mundano, título en castellano o en latín y autor mundano) y su grupo (Artes, Generales, Arcanas…).
   - Se elige un título del tema que no se haya usado; el de Duxmollis lleva su autor, y el nuevo, uno al azar del estilo (en árabe,
     hebreo o griego en los temas de idiomaDeTema). Gastados los del tema, se repite uno como otro tomo («…, tomo II»). */
import { artOf } from '../base.js';

let DB = null;
const pick = L => L[Math.floor(Math.random() * L.length)];
const ROMANOS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

async function cargarNombres() {
  if (!DB) {
    const r = await fetch('data/libros-nombres.json');
    if (!r.ok) throw new Error('data/libros-nombres.json: ' + r.status);
    DB = await r.json();
  }
  return DB;
}
// the Abilities there can be a book of (the Arts are ARTS)
const habilidadesLibro = () => Object.keys(DB.temas).filter(t => !artOf(t));
const esMundano = t => !!DB.temas[t] && DB.temas[t].e === 'm';

function autorNuevo(tema) {
  const A = DB.autores, idioma = A.idiomaDeTema[tema];
  if (idioma) { const L = A.extranjeros.filter(x => x.idioma === idioma); if (L.length) return pick(L); }
  if (esMundano(tema)) return { n: pick(A.mundanos), idioma: 'Latín' };
  return { n: pick(A.magos) + ' ex ' + pick(A.casas), idioma: 'Latín' };
}
/* a title for a book of tema that is not in usados (a Set of the titles already given, which this fills):
   { n, autor, idioma, mundano } */
function nombraLibro(tema, usados) {
  const L = DB.libros.filter(x => x.tema === tema), libres = L.filter(x => !usados.has(x.n));
  let x = libres.length ? pick(libres) : null, n = x ? x.n : '';
  if (!x) {
    // all used: another volume of one of them, or «Liber de …» if the subject has none
    x = L.length ? pick(L) : null;
    const base = x ? x.n : 'Liber de ' + tema;
    for (let k = 2; k < 60 && (!n || usados.has(n)); k++) n = base + ', tomo ' + (ROMANOS[k] || k);
  }
  usados.add(n);
  // a Duxmollis book keeps its author (in its language; the one in cipher, «Código», is written in Latin)
  const au = x && x.autor && x.autor !== '??' ? { n: x.autor, idioma: x.idioma && x.idioma !== 'Código' ? x.idioma : 'Latín' } : autorNuevo(tema);
  return { n: n, autor: au.n, idioma: au.idioma || 'Latín', mundano: esMundano(tema) };
}

export { cargarNombres, esMundano, habilidadesLibro, nombraLibro };
