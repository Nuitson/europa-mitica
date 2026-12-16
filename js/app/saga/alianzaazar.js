/* Los libros y los textos de laboratorio de una alianza pregenerada, al azar (alianza.js, aplicaPregen, si el máster lo elige en vez de
   crearlos él). Lee las filas de los recursos del libro básico (PAQUETES):
   - «Summa de un Arte, nivel N, calidad C» (y «3 summae…»): una summa por cada una, de un Arte al azar (sin repetir mientras se pueda);
   - «Summa de una Habilidad…»: de cualquier Habilidad de las que puede haber libros (librosnombres.js), al azar;
   - «Tractatus de calidad C» (y «12 tractatus…»): de un Arte (dos de cada tres) o de una Habilidad, al azar;
   Los títulos y los autores salen de data/libros-nombres.json (los libros de la Biblioteca de Duxmollis y otros con su estilo); el de
   una Habilidad mundana (Generales, Marciales, Académicas, lenguas, la Iglesia, las áreas) es un libro mundano.
   - «N niveles de hechizos (ninguno por encima de M)»: hechizos del catálogo de la web, al azar y sin repetir, hasta sumar esos niveles.
   Cada libro va a la biblioteca (libros/{id}) y cada hechizo, a los textos de la biblioteca (textos/{id}); la fila de Puntos de
   Construcción se cambia por una fila enlazada a cada uno (pcedit.js: [categoría, '', puntos, 'libros:id' | 'textos:id', '']).
   Las demás filas (vis, objetos encantados) se quedan como están.
   recursosAlAzar hace lo mismo sin guardar nada: lo usan las demás alianzas de los Tribunales (alianzarecursos.js), que guardan sus
   libros y textos dentro de su propio documento. */
import { ARTS, artOf } from '../base.js';
import { S } from './state.js';
import { dbWrite, localPut, stamp } from './core.js';
import { curSeason, newId } from './rules.js';
import { hechCat } from '../info.js';
import { libroPts } from './libros.js';
import { cargarNombres, habilidadesLibro, nombraLibro } from './librosnombres.js';

const MAX_OPS = 300;   // the server takes at most 300 changes per request (api/lib.php, escribir)
const azar = n => Math.floor(Math.random() * n);
const baraja = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = azar(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// draws without repeating until the deck runs out, then shuffles it again
function mazo(l) { let m = []; return () => { if (!m.length) m = baraja(l); return m.pop(); }; }

/* the books and spells of the rows: { libros: [doc], textos: [doc], resto: [rows that stay] } */
function plan(pc) {
  const arte = mazo(ARTS), hab = mazo(habilidadesLibro()), libros = [], textos = [], resto = [];
  pc.forEach(r => {
    const cat = r[0], d = String(r[1] || '');
    let m;
    if (cat === 'Biblioteca' && (m = /^(?:(\d+) summae|Summa) de un Arte, nivel (\d+), calidad (\d+)/.exec(d))) {
      for (let i = 0; i < Number(m[1] || 1); i++) libros.push({ tipo: 'Summa', tema: arte(), nivel: Number(m[2]), calidad: Number(m[3]) });
    } else if (cat === 'Biblioteca' && (m = /^(?:(\d+) summae|Summa) de una Habilidad, nivel (\d+), calidad (\d+)/.exec(d))) {
      for (let i = 0; i < Number(m[1] || 1); i++) libros.push({ tipo: 'Summa', tema: hab(), nivel: Number(m[2]), calidad: Number(m[3]) });
    } else if (cat === 'Biblioteca' && (m = /^(?:(\d+) tractatus|Tractatus) de calidad (\d+)/.exec(d))) {
      for (let i = 0; i < Number(m[1] || 1); i++) libros.push({ tipo: 'Tractatus', tema: azar(3) ? arte() : hab(), calidad: Number(m[2]) });
    } else if (cat === 'Textos de laboratorio' && (m = /(\d+) niveles de hechizos/.exec(d))) {
      const tope = (/por encima de (\d+)/.exec(d) || [])[1];
      textos.push(...hechizos(Number(m[1]), tope ? Number(tope) : Infinity));
    } else resto.push(r);
  });
  return { libros: libros, textos: textos, resto: resto };
}
// spells of the catalogue with a level, none above the top, until the levels are reached
function hechizos(total, tope) {
  const vistos = new Set(), out = [];
  const L = baraja(hechCat().list.filter(s => s && s.n && artOf(s.tec) && artOf(s.forma) && Number(s.nivel) > 0 && Number(s.nivel) <= tope));
  let queda = total;
  for (const s of L) {
    const nv = Number(s.nivel);
    if (nv > queda || vistos.has(s.n)) continue;
    vistos.add(s.n); queda -= nv;
    out.push({ n: s.n, tec: artOf(s.tec), forma: artOf(s.forma), nivel: nv, alc: s.alc || '', dur: s.dur || '', obj: s.obj || '', cat: s.id || '' });
    if (queda < 5) break;
  }
  return out;
}

/* the books (named, as documents) and the texts of the rows, without saving them: { libros: [doc], textos: [doc], resto: [rows] }
   (the names must be loaded: cargarNombres) */
function recursosAlAzar(pc, nota) {
  const p = plan(pc || []), usados = new Set(), anio = Number(curSeason()[0]) || 0;
  const libros = p.libros.map(l => {
    const nm = nombraLibro(l.tema, usados, anio);
    const doc = { n: nm.n, tipo: l.tipo, tema: l.tema, calidad: l.calidad, autor: nm.autor, idioma: nm.idioma, nota: nota + (nm.obra ? ' ' + nm.obra : ''), prop: 'Alianza' };
    if (l.tipo === 'Summa') doc.nivel = l.nivel;
    if (nm.mundano) doc.mundano = true;
    return doc;
  });
  const textos = p.textos.map(t => Object.assign({}, t, { idioma: 'Latín', autor: '', prop: 'Alianza', nota: nota }));
  return { libros: libros, textos: textos, resto: p.resto };
}

/* makes them and changes f.pc; returns { libros, textos } made, or null if it could not write them */
async function librosAlAzar(f) {
  try { await cargarNombres(); } catch (e) { return null; }
  const p = recursosAlAzar(f.pc, 'Puntos de Construcción de la alianza (al azar).');
  if (!p.libros.length && !p.textos.length) return { libros: 0, textos: 0 };
  const ops = [], filas = [];
  p.libros.forEach(doc => {
    const id = newId('libro ' + doc.tema);
    ops.push(['li', 'libros/' + id, doc]);
    filas.push(['Biblioteca', '', String(libroPts(doc)), 'libros:' + id, '']);
  });
  p.textos.forEach(doc => {
    const id = newId('texto ' + doc.n);
    ops.push(['tx', 'textos/' + id, doc]);
    filas.push(['Textos de laboratorio', '', String(Math.ceil(doc.nivel / 5)), 'textos:' + id, '']);
  });
  for (let i = 0; i < ops.length; i += MAX_OPS) {
    const part = ops.slice(i, i + MAX_OPS);
    const ok = await dbWrite(() => { const b = S.db.batch(); part.forEach(([, ruta, doc]) => b.set(ruta, stamp(doc, true))); return b.commit(); }, null);
    if (!ok) return null;
    part.forEach(([key, ruta, doc]) => localPut(key, ruta.slice(ruta.indexOf('/') + 1), doc));
  }
  // the library's rows first, then the texts', then the rest (vis, items) as they were
  f.pc = filas.filter(r => r[0] === 'Biblioteca').concat(filas.filter(r => r[0] !== 'Biblioteca'), p.resto);
  return { libros: p.libros.length, textos: p.textos.length };
}

export { librosAlAzar, plan, recursosAlAzar };
