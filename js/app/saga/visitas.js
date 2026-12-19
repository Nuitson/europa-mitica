/* Lo que da estar de visita en otra alianza (alianzas/{id}.inter[personaje] = { visita, aegis, bib, lab }; la tabla es interacciones.js):
   - Aegis: de visita y sin la casilla «Aegis», el Aegis de esa alianza le afecta (aegisAfecta): sus hechizos tienen que penetrar su
     Resistencia Mágica (el nivel del Aegis, f.aegis de su hoja). Se enseña en «Efectos en juego» y en «Resistencia Mágica» de la ficha.
   - Biblioteca: con la casilla «Biblioteca», sus libros y textos se ofrecen en las estaciones (bibaliada.js, bibVisitas).
   - Laboratorio: con la casilla «Laboratorio», si no tiene el suyo, usa el mejor de los laboratorios vacíos de esa alianza (los de su hoja,
     «Construcciones», filas «lab:id» sin dueño) para sus Totales de Laboratorio (labPrestado, rules.js).
   Solo depende de state.js: lo importan las reglas sin ciclos. */
import { S } from './state.js';

const nivelDe = f => parseInt((String((f && f.aegis) || '').match(/\d+/) || [])[0], 10) || 0;
const marca = (id, pid) => ((S.al[id] && S.al[id].inter) || {})[pid] || {};
const ids = () => Object.keys(S.al || {}).filter(id => S.al[id]);

/* the covenants whose Aegis affects the character: it is visiting and has no access to the Aegis; [{ id, n, nivel }] */
function aegisAfecta(pid) {
  if (!pid) return [];
  return ids().filter(id => marca(id, pid).visita && !marca(id, pid).aegis).map(id => ({ id: id, n: S.al[id].n || 'otra alianza', nivel: nivelDe(S.al[id].ficha) })).filter(x => x.nivel > 0);
}
/* the covenants whose library the character can use (pid empty: anyone's: to find a book by its id) */
function bibVisitas(pid) {
  return ids().filter(id => (pid ? marca(id, pid).bib : Object.values(S.al[id].inter || {}).some(x => x && x.bib))).map(id => ({ _id: id, n: S.al[id].n || '' }));
}
/* the best vacant laboratory of the covenants where the character has access to the laboratories (with the name of the covenant in .visita) */
function labPrestado(pid) {
  if (!pid) return null;
  let mejor = null, q = -1e9;
  ids().filter(id => marca(id, pid).lab).forEach(id => {
    ((S.al[id].ficha || {}).pc || []).forEach(r => {
      const ref = String((r && r[3]) || '');
      if (!ref.startsWith('lab:')) return;
      const l = S.lab && S.lab[ref.slice(4)];
      if (!l || l.dueno) return;
      const cal = Number(l.calc && l.calc.car && l.calc.car['Calidad General']) || 0;
      if (cal > q) { q = cal; mejor = Object.assign({ _id: ref.slice(4), visita: S.al[id].n || 'otra alianza' }, l); }
    });
  });
  return mejor;
}
export { aegisAfecta, bibVisitas, labPrestado, nivelDe };
