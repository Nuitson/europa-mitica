/* Los títulos y los autores de los libros que hace la web (alianzaazar.js, los de una alianza pregenerada al azar; generadores.js,
   «Generar libros»), de data/libros-nombres.json: los libros de la Biblioteca de Duxmollis (Saga de Arazas), con su autor, y títulos
   inventados con el mismo estilo para cada Arte y cada Habilidad (o: nuevo); en las Habilidades mundanas, además, obras reales escritas
   en Europa entre 700 y 1400 (o: real, con su autor, su año aproximado, a, su lugar y el idioma en que se escribió).
   - temas: cada Arte y cada Habilidad de la que puede haber un libro, con su estilo (h: título latino y autor «Nombre ex Casa»;
     m: libro mundano, título en castellano o en latín y autor mundano) y su grupo (Artes, Generales, Arcanas…); el Conocimiento de cada
     una de las trece Casas («Conocimiento de la Casa Merinita»…) lleva casa: lo escribe un magus de esa Casa.
   - Se elige un título del tema que no se haya usado. En una Habilidad mundana, primero las obras reales ya escritas en el año de la
     saga (las posteriores no salen nunca) y los libros mundanos de Duxmollis; gastados esos, o si aún no hay ninguno, los inventados.
     En un Arte o una Habilidad mágica, los de Duxmollis y los inventados, mezclados. El de Duxmollis y la obra real llevan su autor, y
     el inventado, uno al azar del estilo (en árabe, hebreo o griego en los temas de idiomaDeTema). Gastados todos, se repite uno como
     otro tomo («…, tomo II»). */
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
  // the lore of a House (casa) is written by one of its magi
  return { n: pick(A.magos) + ' ex ' + ((DB.temas[tema] || {}).casa || pick(A.casas)), idioma: 'Latín' };
}
/* a title for a book of tema that is not in usados (a Set of the titles already given, which this fills), among the ones written by
   the year anio (0: any): { n, autor, idioma, mundano, obra (of a real work: who wrote it, when and where) } */
function nombraLibro(tema, usados, anio) {
  const mund = esMundano(tema), T = DB.libros.filter(x => x.tema === tema && (!anio || !x.a || x.a <= anio));
  const A = T.filter(x => !mund || x.o !== 'nuevo'), B = mund ? T.filter(x => x.o === 'nuevo') : [], libre = x => !usados.has(x.n);
  const L = A.filter(libre).length ? A.filter(libre) : B.filter(libre);
  let x = L.length ? pick(L) : null, n = x ? x.n : '';
  if (!x) {
    // all used: another volume of one of them, or «Liber de …» if the subject has none
    x = T.length ? pick(T) : null;
    const base = x ? x.n : 'Liber de ' + tema;
    for (let k = 2; k < 60 && (!n || usados.has(n)); k++) n = base + ', tomo ' + (ROMANOS[k] || k);
  }
  usados.add(n);
  // a Duxmollis book keeps its author (in its language; the one in cipher, «Código», is written in Latin)
  const au = x && x.autor && x.autor !== '??' ? { n: x.autor, idioma: x.idioma && x.idioma !== 'Código' ? x.idioma : 'Latín' } : autorNuevo(tema);
  const obra = x && x.o === 'real' ? 'Obra real: ' + x.autor + ', hacia ' + x.a + (x.lugar ? ' (' + x.lugar + ')' : '') + ', en ' + String(x.idioma || 'latín').toLowerCase() + '.' : '';
  return { n: n, autor: au.n, idioma: au.idioma || 'Latín', mundano: esMundano(tema), obra: obra };
}

export { cargarNombres, esMundano, habilidadesLibro, nombraLibro };
