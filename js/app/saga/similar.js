/* Hechizos similares (ArM5, pág. 160): quien conoce un hechizo parecido al efecto que crea suma su magnitud al Total de Laboratorio, una sola vez y con
   el de mayor nivel. Si dos hechizos se parecen lo decide la mesa: aquí se ofrecen los de la misma Técnica y Forma y el jugador elige (nada se suma solo).
   Lo usan inventar y aprender de textos (labwork.js), aprender de un maestro (actividades.js) y los objetivos (objetivos.js); lo suma labTotal (o.sim). */
import { artOf, h } from '../base.js';
import { S, tkey } from './state.js';
import { entriesOf, numv, skey } from './rules.js';
import { field, sel } from './core.js';

const magSim = s => Math.ceil(numv(s.nivel) / 5);
/* the spells a magus knew before a season: those on the sheet that no later season (nor this one, origId) put there, and those of the earlier seasons that
   still wait on their entries («dif»). hasta: the season (skey), or null for now */
function conocidosAntes(pjId, pj, origId, hasta) {
  const antes = e => hasta == null || skey(Number(e.anio), Number(e.est)) < hasta;
  const L = (pj.hechizos || []).filter(s => s && s.n && !(origId && s.est === origId) && !(s.est && S.av[s.est] && !antes(S.av[s.est])));
  entriesOf(pjId).filter(e => e._id !== origId && Array.isArray(e.dif) && antes(e)).forEach(e => e.dif.forEach(s => { if (s && s.n && !L.some(y => tkey(y.n) === tkey(s.n))) L.push(s); }));
  return L;
}
/* of them (L), the ones of the Technique and Form of x, but x itself; the highest level first */
const similares = (L, x) => (!artOf(x.tec) || !artOf(x.forma) ? [] : L.filter(s => artOf(s.tec) === artOf(x.tec) && artOf(s.forma) === artOf(x.forma) && numv(s.nivel) > 0 && tkey(s.n) !== tkey(x.n)).sort((a, b) => numv(b.nivel) - numv(a.nivel)));
/* the chosen one by its name, or null if it does not serve for x */
const simDe = (L, x, n) => (n ? similares(L, x).find(s => tkey(s.n) === tkey(n)) || null : null);
/* what counts for several spells made with one Lab Total: only if every one has its similar spell, and then the lowest */
const simComun = sims => (sims.length && sims.every(Boolean) ? sims.reduce((m, s) => (numv(s.nivel) < numv(m.nivel) ? s : m)) : null);

const REGLA = 'Suma su magnitud. Es similar si tiene el mismo efecto con otro Alcance, Duración u Objetivo, o un efecto muy parecido con los mismos (libro básico, pág. 160).';
/* the control: the list and, while none is chosen, a button that takes the one of the highest level. on(name) */
function selectorSimilar(L, x, valor, on, rotulo, sinNota) {
  const C = similares(L, x), hay = simDe(L, x, valor), b = C[0];
  const btn = b ? h('button', { type: 'button', class: 'lnk', hidden: hay ? true : null }, 'Usar el de mayor nivel: ' + b.n + ' (+' + magSim(b) + ')') : null;
  const s = sel([['', C.length ? 'Ninguno' : 'No conoce otro de esa Técnica y Forma']].concat(C.map(y => [y.n, y.n + ' (nivel ' + numv(y.nivel) + ', +' + magSim(y) + ')'])), hay ? hay.n : '', v => { if (btn) btn.hidden = !!v; on(v); });
  if (!C.length) s.disabled = true;
  if (btn) btn.addEventListener('click', () => { s.value = b.n; s.dispatchEvent(new Event('change', { bubbles: true })); });
  return h('div', { class: 'sim-hech' }, [field(rotulo || 'Hechizo similar que conoce', s, sinNota ? null : REGLA), btn]);
}

export { conocidosAntes, magSim, REGLA as SIM_REGLA, selectorSimilar, simComun, simDe, similares };
