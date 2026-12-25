/* The PNJ sorted by where they belong and by their standing there, for the side panel (home.js) and the PNJ page (characters.js):
   - the place is the one written in the sheet (pj.lugar) or, without it, the covenant that has them in its «Habitantes» (ficha.hab.personas, with pj);
   - the standing (pj.estatus, a key of ESTATUS) is the one chosen in the sheet, else their group in that covenant's «Habitantes», else what their type says.
   Nothing is written: a PNJ moves by itself when the covenant's sheet changes. */
import { S, tkey } from './state.js';
import { GRUPOS } from './alianzahojas.js';
import { otrasIds, otrasOcultas, sagaCov } from './covenant.js';

// the groups of the covenant's sheet that are people, with the short name used here
const CORTO = { fuentes: 'Trabajadores', nodep: 'No dependientes' };
const ESTATUS = GRUPOS.filter(g => g[0] !== 'animales').map(g => [g[0], CORTO[g[0]] || g[1]]).concat([['otros', 'Otros']]);
const DE_TIPO = { Magus: 'consejo', 'Compañero': 'companeros', Aprendiz: 'aprendices', Grog: 'turba' };
const clave = n => tkey(String(n || '').trim());

/* the covenants that can have people: the saga's own first, then the ones of «Otras alianzas» and the rest; a player does not get the hidden ones */
function alianzas() {
  const oc = S.owner === true ? new Set() : otrasOcultas(), otras = otrasIds(), propia = sagaCov();
  return [{ n: propia.n, href: propia.href, propia: true, ficha: (S.estado || {}).ficha }].concat(
    Object.keys(S.al || {}).filter(id => S.al[id] && S.al[id].n && !oc.has(id)).sort((a, b) => otras.includes(b) - otras.includes(a))
      .map(id => ({ n: S.al[id].n, href: '#alianza--' + id, ficha: S.al[id].ficha })));
}
const personas = a => (a.ficha && a.ficha.hab && Array.isArray(a.ficha.hab.personas) ? a.ficha.hab.personas : []);

/* where a PNJ is and with what standing: { k, n, al (the covenant, if it is one), est }; k is '' for one with no place */
function sitioDe(id, p, als) {
  const L = als || alianzas(), con = L.map(a => ({ a: a, x: personas(a).find(q => q && q.pj === id) })).filter(c => c.x);
  const k = clave(p.lugar) || (con.length ? clave(con[0].a.n) : '');
  const al = k ? L.find(a => clave(a.n) === k) || null : null, en = con.find(c => clave(c.a.n) === k);
  const est = [p.estatus, en && en.x.g, DE_TIPO[p.tipo]].find(e => ESTATUS.some(x => x[0] === e)) || 'otros';
  return { k: k, n: al ? al.n : String(p.lugar || '').trim(), al: al, est: est };
}

/* the list in groups: [{ k, n, al, lista, estatus: [{ k, n, lista }] }], the saga's covenant first, the other places by name and those with none last */
function pnjPorLugar(lista) {
  const als = alianzas(), G = new Map();
  lista.forEach(p => {
    const s = sitioDe(p._id, p, als);
    if (!G.has(s.k)) G.set(s.k, { k: s.k, n: s.k ? s.n : 'Sin lugar', al: s.al, lista: [] });
    G.get(s.k).lista.push([p, s.est]);
  });
  const orden = g => (g.al && g.al.propia ? 0 : g.k ? 1 : 2);
  return [...G.values()].sort((a, b) => orden(a) - orden(b) || a.n.localeCompare(b.n, 'es')).map(g => ({
    k: g.k, n: g.n, al: g.al, lista: g.lista.map(x => x[0]),
    estatus: ESTATUS.map(([k, n]) => ({ k: k, n: g.al ? n : k === 'consejo' ? 'Magi' : k === 'turba' ? 'Grogs' : n, lista: g.lista.filter(x => x[1] === k).map(x => x[0]) })).filter(e => e.lista.length),
  }));
}
const nombresLugares = () => alianzas().map(a => a.n).concat(Object.values(S.pj).filter(p => p.pnj && p.lugar).map(p => p.lugar));

export { ESTATUS, nombresLugares, pnjPorLugar, sitioDe };
