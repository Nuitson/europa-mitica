/* Las Habilidades Sobrenaturales en el paso de estaciones (ArM5, «Aprender Habilidades Sobrenaturales»): solo las usa quien tiene su
   Virtud o ya las sabe. Quien tiene El Don puede aprender otras, de un libro o de un maestro, y la primera estación pide 5 PX (nivel 1)
   después de restar a la Calidad de la fuente la suma de sus otras Habilidades Sobrenaturales y, si está introducido en las Artes, 15 o
   la suma de sus Artes, lo que sea mayor. Una vez aprendida, sube como las demás. (El libro básico solo admite un maestro para
   empezarla; que valga también un libro es regla de la casa.)
     esSobre(n, habs)          si un nombre es una Habilidad Sobrenatural (habs: filas de una ficha, por si lo dice su categoría)
     malusSobre(pj, c, n, habs)  null si no lo es; { sabe } si ya la tiene; si no, { don, pen, otras, artes, sumaArtes, filas } */
import { ARTS } from '../base.js';
import { CAT_OF, tkey } from './state.js';
import { nivelHab, artLvl, numv } from './rules.js';
import { sobGranted, tieneDon } from '../creation/rules.js';

const clave = n => tkey(n).replace(/s$/, '');
/* las del compendio (data/habilidades.json) que no están en la lista de la ficha (ABIL_STD), con el nombre del libro y el de la web */
const MAS = new Set(`Clarividencia|Premoniciones|Sentir el Bien y el Mal|Mal de Ojo (sorginak)|Ceremony|Ceremonia (infernal)|Chthonic Magic|Magia Ctónica|Consumption|Consumición|Corruption|Corrupción|Debauchery|Libertinaje|Diablerie|Diablería|Effusion|Efusión|Incantation|Encantamiento|Malediction|Maldición|Phantasm|Fantasma|Psychomachia|Psicomaquia|Sense Passions|Sentir Pasiones|Adjuration|Abjuración (divina)|Blessing|Bendición|Ceremony (divine)|Ceremonia (divina)|Cursing|Maldecir|Holy Magic|Magia Sagrada|Intervention|Intervención|Invocation|Invocación|Meditation|Meditación|Purity|Pureza|Transcendence|Trascendencia|Understanding|Comprensión|Wonders|Maravillas|Ars Notoria|Holy Music|Música Sagrada|Craft Amulets|Crear Amuletos|Dream Interpretation|Interpretación de Sueños|Gematria|Kabbalah|Merkavah|Bestia Interior|Persona|Comprensión Mágica|Invocar Animales|Silbo de Viento|Fertilidad|Destierro|Herbología Mítica|Canto de Sirena|Meditación Mágica|Ceremonia (feérica)|Lanzar Maldiciones|Conocimiento Defixio|Mecánica de Herón|Himno Hiperbóreo|Ceremonia|Vuelo|Sanar|Sanar Animal|Sjonhverfing|Spadomur|Ojo de Tormenta|Hilos del Destino|Valgaldrar|Fuego Salvaje|Aliento de Invierno|Invocar Tormentas|Cabalgar Tormentas|Luchar con Tormentas|Viricultura Hermética`
  .split('|').map(clave));
Object.keys(CAT_OF).forEach(k => { if (CAT_OF[k] === 'Sobrenaturales') MAS.add(clave(k)); });

function esSobre(n, habs) {
  const k = clave(n || '');
  if (!k) return false;
  return MAS.has(k) || (habs || []).some(x => x && x.cat === 'Sobrenaturales' && clave(x.n) === k);
}

/* the Gift: a magus, whoever has the Virtue, or a being of Magic with the Quality «Dotado» */
const conDon = pj => tieneDon(pj) || (pj && pj.tipo === 'Criatura' && /"(Dotado|Dotada)"/.test(JSON.stringify(pj)));

function malusSobre(pj, c, n, habs) {
  const mias = c.hab || [], sob = sobGranted(pj);
  if (!esSobre(n, mias.concat(habs || [])) && !sob.has(n)) return null;
  const k = clave(n), suya = mias.find(x => clave(x.n) === k);
  if (sob.has(n) || (suya && numv(suya.xp) > 0)) return { sabe: true, pen: 0, filas: [] };
  const L = mias.filter(x => clave(x.n) !== k && numv(x.xp) > 0 && (esSobre(x.n, mias) || sob.has(x.n))).map(x => [x.n, nivelHab(x.n, x.xp, mias)]).filter(x => x[1] > 0);
  const otras = L.reduce((s, x) => s + x[1], 0), sumaArtes = ARTS.reduce((s, a) => s + artLvl(numv(c.arts && c.arts[a])), 0);
  // (a magus was introduced to the Arts; an apprentice, once he has some px in one of them)
  const artes = /^(Magus|Maga)$/.test((pj && pj.tipo) || '') || sumaArtes > 0 ? Math.max(15, sumaArtes) : 0;
  const filas = [];
  if (otras) filas.push(['Sus otras Habilidades Sobrenaturales', '−' + otras, L.map(x => x[0] + ' ' + x[1]).join(', ')]);
  if (artes) filas.push(['Introducido en las Artes', '−' + artes, 'Sus Artes suman ' + sumaArtes + (sumaArtes < 15 ? '; se resta 15 como mínimo' : '')]);
  return { sabe: false, don: conDon(pj), pen: otras + artes, otras, artes, sumaArtes, filas };
}
/* the px of the first season, or 0 if they do not reach level 1 */
const MIN_SOBRE = 5;
const llegaSobre = (m, px) => !m || m.sabe || (m.don && px >= MIN_SOBRE);

export { esSobre, llegaSobre, malusSobre, MIN_SOBRE };
