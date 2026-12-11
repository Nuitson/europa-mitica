/* Las «Nuevas Guías» de «Alianzas» (sección 4, «Habitantes de la Alianza», pág. 69), que no traía la hoja de guías de
   data/ayudas.json. Se añaden al cargar la página como una tabla de niveles más al final de su pareja de Técnica y Forma,
   así salen en la guía, en la ayuda rápida y en el generador de hechizos. El texto es el del libro.
   La de Creo Animal 2 («Evita la putrefacción de un cadáver.») ya estaba en la hoja (Nigromancia), así que no se repite. */
import { GUIAS_CASTAS } from './guiascastas.js';
import { GUIAS_SOCIETATES } from './guiassocietates.js';

const REF = 'Alianzas, pág. 69';
const GUIAS = [
  { a: 'Rego', b: 'Animal', n: 'Manufactura de productos animales («Alianzas»)',
    nota: 'En el caso de una manipulación o procesado muy complicado, suma una o dos magnitudes (el aumento de la complejidad suele conllevar un aumento del Factor de Dificultad de la manufactura mundana y por tanto un aumento del Factor de Dificultad de la tirada de Precisión).',
    niveles: [['1', 'Manipula objetos manufacturados a partir de productos animales.'], ['2', 'Trata objetos manufacturados a partir de productos animales.'], ['3', 'Trata y procesa objetos manufacturados a partir de productos animales.']] },
  { a: 'Creo', b: 'Herbam', n: 'Conservar plantas muertas («Alianzas»)', nota: '',
    niveles: [['2', 'Evita que una planta muerta se descomponga.']] },
  { a: 'Rego', b: 'Herbam', n: 'Manufactura de productos vegetales («Alianzas»)',
    nota: 'En el caso de una manipulación o procesado muy complicado, suma una o dos magnitudes (por ejemplo, se puede establecer una Base de 15 para tejer una túnica a partir de hilo).',
    niveles: [['3', 'Manipula objetos manufacturados a partir de productos vegetales.'], ['4', 'Trata objetos manufacturados a partir de productos vegetales.'], ['5', 'Trata y procesa objetos manufacturados a partir de productos vegetales.']] },
  { a: 'Rego', b: 'Terram', n: 'Manufactura («Alianzas»)',
    nota: 'Suma una magnitud para piedra o cristal y dos para los metales o las piedras preciosas. Además, suma una o dos magnitudes en función de la complejidad.',
    niveles: [['2', 'Moldea y trabaja el barro como lo haría un artesano.']] }
];
const tabla = g => ({ t: 'levels', alianzas: true, _k: g.k || (g.ref ? 'castas-' : 'alianzas-') + g.a + g.b, cols: [g.n + (g.nota ? '\n' + g.nota : '')],
  rows: g.niveles.map(([n, t]) => [n, [[t]]]).concat([['', [[g.ref || REF]]]]) });

/* docs: los documentos de data/ayudas.json; cambia el de las guías de hechizos (solo una vez) */
function anadeGuias(docs) {
  const doc = docs.find(d => d.id === 'guias-hechizos');
  if (!doc || doc._alianzas) return;
  doc._alianzas = true;
  const norm = s => String(s || '').trim().toLowerCase();
  GUIAS.concat(GUIAS_CASTAS, GUIAS_SOCIETATES).forEach(g => {
    for (const s of doc.sheets) {
      const i = s.blocks.findIndex(b => b.t === 'sec' && norm(b.a) === norm(g.a) && norm(b.b) === norm(g.b));
      if (i < 0) continue;
      let fin = s.blocks.findIndex((b, j) => j > i && b.t === 'sec');
      if (fin < 0) fin = s.blocks.length;
      let pos = i + 1;
      for (let j = i + 1; j < fin; j++) if (s.blocks[j].t === 'levels') pos = j + 1;
      s.blocks.splice(pos, 0, tabla(g));
      return;
    }
  });
}

export { anadeGuias };
