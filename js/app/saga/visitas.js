/* Lo que da estar de visita en otra alianza (alianzas/{id}.inter[personaje] = { visita, aegis, bib, lab }; la tabla es interacciones.js):
   - Aegis: de visita y sin la casilla «Aegis», el Aegis de esa alianza le afecta (aegisAfecta): sus hechizos tienen que penetrar su
     Resistencia Mágica (el nivel del Aegis, f.aegis de su hoja). Se enseña en «Efectos en juego» y en «Resistencia Mágica» de la ficha.
   - Biblioteca: con la casilla «Biblioteca», sus libros y textos se ofrecen en las estaciones (bibaliada.js, bibVisitas).
   - Laboratorio: con la casilla «Laboratorio», si no tiene el suyo, usa el mejor de los laboratorios vacíos de esa alianza (los de su hoja,
     «Construcciones», filas «lab:id» sin dueño) para sus Totales de Laboratorio (labPrestado, rules.js), con el aura de allí. En cada
     estación se elige en cuál trabaja (invitado.js): avance.labEn = { al, alN, lab, n }, que llega al cálculo como c.labEn (labElegido).
   Un laboratorio cuenta siempre con el aura de la alianza en cuya hoja está, sea de quien sea (labConSitio).
   Aquí está también qué ven los jugadores de las demás alianzas (VISION, veAl): el servidor (api/lib.php, velaAlianza) les manda solo lo básico y
   las partes que el máster ha revelado (alianzas/{id}.ver = { clave: true }, los botones de «Interacciones»).
   Solo depende de state.js: lo importan las reglas sin ciclos. */
import { S } from './state.js';

/* the parts of another covenant that can be revealed, [key, name, drawing of iconos.js]; the same keys as in api/lib.php */
const VISION = [['ficha', 'Datos generales', 'pergamino'], ['ventajas', 'Ventajas', 'estrella4'], ['trabas', 'Trabas', 'cadena'], ['tierras', 'Construcciones', 'iglesia'], ['habitantes', 'Habitantes', 'personas'],
  ['aura', 'Aura y regio', 'halo'], ['sob', 'Vis y Aegis', 'gota'], ['tesoreria', 'Tesorería', 'monedas'], ['gobierno', 'Gobierno', 'corona'], ['biblioteca', 'Biblioteca', 'libro']];
/* a saved «ver» with the old single part «vt» counts as both */
const verDe = ver => { const v = Object.assign({}, ver); if (v.vt) v.ventajas = v.trabas = true; delete v.vt; return v; };
/* whether who looks sees that part of the covenant id: the master, all; a player, what the server says it has sent (.ve) */
const veAl = (id, k) => S.owner === true || (((S.al || {})[id] || {}).ve || []).includes(k);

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
/* the covenant where the character is a guest: { id, n, lab: has access to its laboratories }, or null */
function invitadoEn(pid) {
  const id = pid ? ids().find(x => marca(x, pid).visita) : null;
  return id ? { id: id, n: S.al[id].n || 'otra alianza', lab: !!marca(id, pid).lab } : null;
}
/* the laboratories of another covenant: the rows «lab:id» of its Build Points (rec.pc; in old sheets, ficha.pc) */
function labsDe(id) {
  const d = S.al[id] || {}, vistos = new Set();
  return ((d.rec || {}).pc || []).concat((d.ficha || {}).pc || []).map(r => String((r && r[3]) || '')).filter(x => x.startsWith('lab:')).map(x => x.slice(4))
    .filter(k => S.lab && S.lab[k] && !vistos.has(k) && vistos.add(k)).map(k => Object.assign({}, S.lab[k], { _id: k }));
}
/* a laboratory with the covenant it is in ({ …, al, visita }): the one whose sheet has it («lab:id»), whoever its owner is; unchanged if it is in the saga's own */
function labConSitio(l) {
  if (!l || !l._id || l.al) return l;
  const ref = 'lab:' + l._id, esta = o => ((o || {}).pc || []).some(r => r && r[3] === ref);
  if (esta((S.estado || {}).ficha)) return l;
  const id = ids().find(x => esta(S.al[x].rec) || esta(S.al[x].ficha));
  return id ? Object.assign({}, l, { al: id, visita: S.al[id].n || 'otra alianza' }) : l;
}
/* Realm Interaction Table (ArM5, ch. 12 «Realms»): AURA_X[aura realm][power realm] multiplies the aura level */
const AURA_X = {
  magica: { magica: 1, feerica: 0.5, divina: 0, infernal: -1 },
  feerica: { magica: 0.5, feerica: 1, divina: 0, infernal: -1 },
  divina: { magica: -3, feerica: -4, divina: 1, infernal: -5 },
  infernal: { magica: -1, feerica: -2, divina: 0, infernal: 1 }
};
function realmMod(tipo, nivel, pow) { const x = (AURA_X[tipo] || AURA_X.magica)[pow || 'magica']; const v = x * (Number(nivel) || 0); return v > 0 ? Math.ceil(v - 1e-9) : Math.round(v); }
/* the row of the aura's history that counts now: the last one of the last year */
const ultimaAura = H => (Array.isArray(H) && H.length ? H.slice().sort((x, y) => (Number(x.a) || 0) - (Number(y.a) || 0))[H.length - 1] : null);
/* the aura of a covenant by its sheet: { tipo, nivel, lugar, lug, v }. nivel: the last of its history, else otro. v: what it gives to Hermetic magic.
   A mobile covenant settled in a place (asentar.js: lugar, and its id in lug) has the realm of that place; any other, magic */
function auraFicha(f, otro) {
  const a = (f && f.aura) || {}, r = ultimaAura(a.hist), n = r ? (r.act !== '' && r.act != null ? r.act : r.base) : null;
  const nivel = n !== '' && n != null && isFinite(Number(n)) ? Number(n) : otro, lugar = (r && r.lugar) || '', tipo = lugar && AURA_X[a.tipo] ? a.tipo : 'magica';
  return { tipo: tipo, nivel: nivel, lugar: lugar, lug: (r && r.lug) || '', v: tipo === 'magica' ? nivel : realmMod(tipo, nivel, 'magica') };
}
/* the aura of another covenant: the last year of its history, else its own level, else 3 («Alianzas», p. 115) */
function sedeDe(id) {
  const d = S.al[id] || {};
  return auraFicha(d.ficha, d.aura !== '' && d.aura != null && isFinite(Number(d.aura)) ? Number(d.aura) : 3);
}
const auraDe = id => sedeDe(id).v;
/* the laboratory chosen for a season (labEn): with the covenant it is in; one with no laboratory still works in that covenant's aura */
function labElegido(en) {
  const l = en.lab && S.lab ? S.lab[en.lab] : null;
  return Object.assign({}, l || {}, { _id: en.lab || '', al: en.al, visita: (S.al[en.al] || {}).n || en.alN || 'otra alianza' });
}
/* the best vacant laboratory of the covenants where the character has access to the laboratories (with the name of the covenant in .visita) */
function labPrestado(pid) {
  if (!pid) return null;
  let mejor = null, q = -1e9;
  ids().filter(id => marca(id, pid).lab).forEach(id => {
    labsDe(id).forEach(l => {
      if (l.dueno) return;
      const cal = Number(l.calc && l.calc.car && l.calc.car['Calidad General']) || 0;
      if (cal > q) { q = cal; mejor = Object.assign({}, l, { al: id, visita: S.al[id].n || 'otra alianza' }); }
    });
  });
  return mejor;
}
export { veAl, verDe, VISION, aegisAfecta, AURA_X, auraDe, auraFicha, bibVisitas, invitadoEn, labConSitio, labElegido, labPrestado, labsDe, nivelDe, realmMod, sedeDe, ultimaAura };
