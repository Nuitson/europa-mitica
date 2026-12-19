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
   - «Fuentes de vis: N peones al año» (y «Tres fuentes de vis, cada una de un Arte: N peones al año»): fuentes de Artes distintos que
     suman esos peones; «Reservas de vis: N peones»: peones de varios Artes que suman N (cada fila lleva su clave «hoja:…», como las del
     editor: la fuente va a Finanzas y la reserva al vis de la saga).
   - «N niveles de efectos (hasta nivel M; al menos X en encantamientos menores…; al menos uno por encima de Y)»: objetos de la armería,
     cada uno con un efecto del catálogo, hasta sumar esos niveles.
   recursosAlAzar hace lo mismo sin guardar nada: lo usan las demás alianzas de los Tribunales (alianzarecursos.js), que guardan sus
   libros y textos dentro de su propio documento. */
import { ABBR, ARTS, artOf } from '../base.js';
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
  const arte = mazo(ARTS), hab = mazo(habilidadesLibro()), libros = [], textos = [], vis = [], objetos = [], resto = [];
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
    } else if (cat === 'Vis' && (m = /^(?:(un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez) )?fuentes? de vis.*?: (\d+) peones al año/i.exec(d))) {
      vis.push(...fuentesVis(Number(m[2]), m[1] ? NUM[m[1].toLowerCase()] : 1));
    } else if (cat === 'Vis' && (m = /^reservas? de vis: (\d+) peones/i.exec(d))) {
      vis.push(...reservasVis(Number(m[1])));
    } else if (cat === 'Objetos encantados' && (m = /(\d+) niveles de efectos/.exec(d))) {
      const g = x => (new RegExp(x).exec(d) || [])[1];
      objetos.push(...objetosAlAzar(Number(m[1]), g('hasta nivel (\\d+)') ? Number(g('hasta nivel (\\d+)')) : Infinity, Number(g('al menos (\\d+) en encantamientos menores')) || 0, Number(g('al menos uno por encima de (\\d+)')) || 0));
    } else resto.push(r);
  });
  return { libros: libros, textos: textos, vis: vis, objetos: objetos, resto: resto };
}
const NUM = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
// vis sources of different Arts that add up to the pawns a year
function fuentesVis(total, cuantas) {
  const a = baraja(ARTS).slice(0, Math.max(1, Math.min(cuantas, ARTS.length))), base = Math.floor(total / a.length), sobra = total - base * a.length;
  return a.map((arte, i) => ({ t: 'f', arte: arte, n: base + (i < sobra ? 1 : 0) })).filter(x => x.n > 0);
}
// a stock of vis: pawns of several Arts, in lots of 5 (1 Build Point each), that add up to the total
function reservasVis(total) {
  const unid = Math.floor(total / 5);
  if (unid < 1) return total > 0 ? [{ t: 'r', arte: ARTS[azar(ARTS.length)], n: total }] : [];
  const k = Math.max(1, Math.min(ARTS.length, Math.round(total / 25), unid)), a = baraja(ARTS).slice(0, k), cuenta = a.map(() => 1);
  for (let i = k; i < unid; i++) cuenta[azar(k)]++;
  return a.map((arte, i) => ({ t: 'r', arte: arte, n: cuenta[i] * 5 + (i === k - 1 ? total - unid * 5 : 0) }));
}
const OBJETOS = ['Anillo', 'Bastón', 'Amuleto', 'Espejo', 'Cáliz', 'Capa', 'Daga', 'Broche', 'Vara', 'Talismán', 'Cinturón', 'Yelmo', 'Collar', 'Cuerno', 'Lámpara'];
const tefoDe = s => (ABBR[artOf(s.tec)] || '?') + (ABBR[artOf(s.forma)] || '?');
/* enchanted items, each with one effect of the catalogue (never the same twice), until their levels add up to the total: none above the
   top; if asked, one above «alto» first and at least «menores» levels in effects of level 20 or less */
function objetosAlAzar(total, tope, menores, alto) {
  let mejor = null;
  for (let i = 0, n = total >= 100 ? 40 : 1; i < n; i++) { const r = objetos1(total, tope, menores, alto); if (!mejor || r.queda < mejor.queda) mejor = r; if (!r.queda) break; }
  return mejor.out;
}
function objetos1(total, tope, menores, alto) {
  const vistos = new Set(), out = [];
  const L = baraja(hechCat().list.filter(s => s && s.n && artOf(s.tec) && artOf(s.forma) && Number(s.nivel) > 0 && Number(s.nivel) <= tope));
  let queda = total;
  const toma = (ok, limite) => {
    for (const s of L) {
      const nv = Number(s.nivel);
      if (vistos.has(s.n) || nv > queda || nv > limite || !ok(nv)) continue;
      vistos.add(s.n); queda -= nv;
      out.push({ n: OBJETOS[azar(OBJETOS.length)] + ' de «' + s.n + '»', nivel: nv, nota: s.n + ' (' + tefoDe(s) + ' ' + nv + ')', tec: artOf(s.tec), forma: artOf(s.forma) });
      return nv;
    }
    return 0;
  };
  if (alto) toma(nv => nv > alto, tope);
  for (let m = menores; m > 0 && queda > 0;) { const nv = toma(() => true, 20); if (!nv) break; m -= nv; }
  while (queda > 0) if (!toma(() => true, tope)) break;
  return { out: out, queda: queda };
}
const claveHoja = (x, i) => 'hoja:k' + Date.now().toString(36) + i.toString(36) + ':' + x.t + x.n + ':' + x.arte;
// spells of the catalogue with a level, none above the top, until the levels are reached
function hechizos(total, tope) {
  let mejor = null;
  for (let i = 0, n = total >= 100 ? 40 : 1; i < n; i++) { const r = hechizos1(total, tope); if (!mejor || r.queda < mejor.queda) mejor = r; if (!r.queda) break; }
  return mejor.out;
}
function hechizos1(total, tope) {
  const vistos = new Set(), out = [];
  const L = baraja(hechCat().list.filter(s => s && s.n && artOf(s.tec) && artOf(s.forma) && Number(s.nivel) > 0 && Number(s.nivel) <= tope));
  let queda = total;
  for (const s of L) {
    const nv = Number(s.nivel);
    if (nv > queda || vistos.has(s.n)) continue;
    vistos.add(s.n); queda -= nv;
    out.push({ n: s.n, tec: artOf(s.tec), forma: artOf(s.forma), nivel: nv, alc: s.alc || '', dur: s.dur || '', obj: s.obj || '', cat: s.id || '' });
    if (queda <= 0) break;
  }
  return { out: out, queda: queda };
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
  return { libros: libros, textos: textos, vis: p.vis, objetos: p.objetos, resto: p.resto };
}

/* makes them and changes f.pc (and the sources of vis of f.fin); returns { libros, textos, vis, objetos } made, or null if it could not write them */
async function librosAlAzar(f) {
  try { await cargarNombres(); } catch (e) { return null; }
  const p = recursosAlAzar(f.pc, 'Puntos de Construcción de la alianza (al azar).');
  if (!p.libros.length && !p.textos.length && !p.vis.length && !p.objetos.length) return { libros: 0, textos: 0, vis: 0, objetos: 0 };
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
  // vis: a row for each source or stock (its key says what it is, as the editor's), a source into Finanzas and a stock into the saga's vis
  const [anio, est] = curSeason();
  p.vis.forEach((x, i) => {
    const k = claveHoja(x, i);
    filas.push(['Vis', x.arte, '', k, x.t + x.n]);
    if (x.t === 'f') f.fin.visf.push({ n: 'Fuente de vis de ' + x.arte, arte: x.arte, peones: x.n, prod: '', est: '', pc: k });
    else ops.push(['vis', 'vis/' + newId('vis ' + x.arte), { anio: Number(anio), est: Number(est), tipo: 'Puntos de Construcción', nota: 'Vis en bruto de los recursos de la alianza', v: { [x.arte]: x.n }, pc: k }]);
  });
  // enchanted items: each one into the armory, with its row
  p.objetos.forEach(o => {
    const id = newId('objeto ' + o.n);
    ops.push(['arm', 'armeria/' + id, { n: o.n, tipo: 'Objeto mágico', cant: 1, donde: 'En la armería', nota: o.nota, nivel: o.nivel }]);
    filas.push(['Objetos encantados', '', '', 'armeria:' + id, String(o.nivel)]);
  });
  for (let i = 0; i < ops.length; i += MAX_OPS) {
    const part = ops.slice(i, i + MAX_OPS);
    const ok = await dbWrite(() => { const b = S.db.batch(); part.forEach(([, ruta, doc]) => b.set(ruta, stamp(doc, true))); return b.commit(); }, null);
    if (!ok) return null;
    part.forEach(([key, ruta, doc]) => localPut(key, ruta.slice(ruta.indexOf('/') + 1), doc));
  }
  // the library's rows first, then the texts', then the rest (vis, items) as they were
  f.pc = filas.filter(r => r[0] === 'Biblioteca').concat(filas.filter(r => r[0] !== 'Biblioteca'), p.resto);
  return { libros: p.libros.length, textos: p.textos.length, vis: p.vis.length, objetos: p.objetos.length };
}

export { librosAlAzar, plan, recursosAlAzar };
