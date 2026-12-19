/* Los hechizos permanentes de la alianza y, el primero, el Aegis de la Alianza («Ars Magica» 5.ª ed., pág. 239: Rego Vim General, Toque,
   Año, Límite, Ritual): se lanza cada año y un hechizo ritual gasta un peón de vis por magnitud (nivel ÷ 5, hacia arriba, pág. 130-131).
   - El nivel del Aegis se elige al empezar la alianza (ficha.aegis, «Nivel 30»): la plantilla propone el suyo (débil 20, media 30, poderosa 40).
   - Los demás hechizos permanentes están en ficha.perm: [{ n, nivel, tec, forma }].
   - La biblioteca de la alianza tiene que tener el texto de laboratorio del Aegis (nivel igual o mayor que el que se lanza).
   - Alguno de los magi tiene que poder lanzarlo: lo sabe (está en sus hechizos) con un nivel igual o mayor, y su total de lanzamiento de ritual
     (spellTotal: lo de la saga, con sus reglas de la casa) llega a nivel − 10 (con Fatiga), y sus peones de vis (Rego + Vim) llegan a la magnitud;
     o lo lanzan juntos con la Comunión de Hechiceros (pág. 160 de la edición en inglés: los que la saben suman su nivel hasta 2 × el nivel del
     hechizo, un magus más por cada 5 niveles, y quien lanza tira contra nivel ÷ número de magi). */
import { S } from './state.js';
import { dbWrite, localPut, stamp } from './core.js';
import { artLvl, calc, castAura, entriesOf, newId, numv, spellTotal } from './rules.js';

const AEGIS_NIVEL = { debil: 20, media: 30, poderosa: 40 };
const NOMBRE = 'Aegis de la Alianza';
const esAegis = n => /aegis/i.test(String(n || ''));
const nivelAegis = f => parseInt((String((f && f.aegis) || '').match(/\d+/) || [])[0], 10) || 0;
const magnitudDe = nivel => Math.max(1, Math.ceil(numv(nivel) / 5));
// the permanent spells: the Aegis (when it has a level) and the others of the sheet
const permanentes = f => (nivelAegis(f) ? [{ n: NOMBRE, nivel: nivelAegis(f), tec: 'Rego', forma: 'Vim', aegis: true }] : [])
  .concat(((f && f.perm) || []).filter(x => x && String(x.n || '').trim() && numv(x.nivel) > 0).map(x => ({ n: String(x.n).trim(), nivel: Math.round(numv(x.nivel)), tec: x.tec || '', forma: x.forma || '' })));
const visPermanentes = f => permanentes(f).reduce((t, s) => t + magnitudDe(s.nivel), 0);

/* the lab text of the Aegis in the covenant's library: the row of the Build Points that is a text of the web (textos:id) or says so; its level
   or 0 when it is only written in a row */
function textoDelAegis(f) {
  for (const r of f.pc || []) {
    if (String(r[0] || '').trim() !== 'Textos de laboratorio') continue;
    const ref = String(r[3] || ''), t = ref.startsWith('textos:') ? S.tx[ref.slice(7)] : null;
    if (t && esAegis(t.n)) return { id: ref.slice(7), nivel: numv(t.nivel) };
    if (!t && esAegis(r[1])) return { id: '', nivel: 0 };
  }
  return null;
}
/* writes the text of the Aegis in the library of the web and returns its row of Build Points ([cat, '', points, 'textos:id', '']) or null */
async function creaTextoAegis(nivel) {
  const id = newId('texto aegis'), doc = { n: NOMBRE, tec: 'Rego', forma: 'Vim', nivel: nivel, alc: 'Toque', dur: 'Año', obj: 'Límite', ritual: true, idioma: 'Latín', autor: '', prop: 'Alianza',
    nota: 'Ritual anual de la alianza: un peón de vis por magnitud (' + magnitudDe(nivel) + ' al año). Puntos de Construcción de la alianza.' };
  if (!(await dbWrite(() => S.db.doc('textos/' + id).set(stamp(doc, true)), null))) return null;
  localPut('tx', id, doc);
  return ['Textos de laboratorio', '', String(Math.ceil(nivel / 5)), 'textos:' + id, ''];
}

/* what each magus of the covenant (its council's characters with a sheet) can do with the Aegis */
function magiDe(f) {
  const out = [];
  ((f.hab || {}).personas || []).forEach(p => {
    if (p.g !== 'consejo' || !p.pj || !S.pj[p.pj]) return;
    const pj = S.pj[p.pj], hz = Array.isArray(pj.hechizos) ? pj.hechizos : [];
    const ae = hz.find(x => x && esAegis(x.n)), co = hz.find(x => x && /comuni[oó]n/i.test(String(x.n || '')));
    let c = null, aura = 0;
    try { c = calc(pj, entriesOf(p.pj)); aura = castAura(pj, c); } catch (e) { c = null; }
    out.push({ id: p.pj, n: pj.nombre || p.n, pj: pj, c: c, aura: aura, ae: ae || null, kn: ae ? numv(ae.nivel) : 0, comunion: co ? numv(co.nivel) : 0 });
  });
  return out;
}
// the casting total of a ritual spell of this magus for a level (its own «spellTotal»: the saga's rules), or null if it cannot be worked out
function totalDe(m, nivelHechizo) {
  if (!m.c) return null;
  const s = Object.assign({}, m.ae, { tec: (m.ae && m.ae.tec) || 'Rego', forma: (m.ae && m.ae.forma) || 'Vim', ritual: true, nivel: nivelHechizo });
  return spellTotal(m.pj, m.c, s, m.aura, true);
}
const visTope = m => (m.c ? artLvl(m.c.arts.Rego) + artLvl(m.c.arts.Vim) : 0);

/* the checks of the Aegis: [{ n: 'error'|'aviso', tit, t, fix }] (fix: 'texto' when the button can make the lab text) and, in ok, how it is cast */
function compruebaAegis(f) {
  const L = nivelAegis(f), out = [];
  let ok = null;
  if (!L) return { items: out, ok: ok };
  const mag = magnitudDe(L), tx = textoDelAegis(f);
  if (!tx) out.push({ n: 'error', tit: 'Falta el texto del Aegis en la biblioteca', t: 'La alianza lanza el Aegis de nivel ' + L + ' y su biblioteca no tiene el texto de laboratorio «' + NOMBRE + '».', fix: 'texto' });
  else if (tx.nivel && tx.nivel < L) out.push({ n: 'error', tit: 'El texto del Aegis es de nivel ' + tx.nivel, t: 'La alianza lo lanza a nivel ' + L + ': el texto de la biblioteca tiene que ser de ese nivel como mínimo.' });
  const mg = magiDe(f);
  if (!mg.length) return { items: out, ok: ok };
  const saben = mg.filter(m => m.ae);
  if (!saben.length) { out.push({ n: 'error', tit: 'Ningún magus conoce el Aegis', t: 'Hace falta que al menos uno tenga «' + NOMBRE + '» entre sus hechizos (nivel ' + L + ' o más) para poder lanzarlo cada año.' }); return { items: out, ok: ok }; }
  const aptos = saben.filter(m => m.kn >= L);
  if (!aptos.length) { out.push({ n: 'error', tit: 'Nadie conoce el Aegis a nivel ' + L, t: 'Lo conocen ' + saben.map(m => m.n + ' (nivel ' + m.kn + ')').join(', ') + ': ningún magus lo sabe al nivel que lanza la alianza.' }); return { items: out, ok: ok }; }
  const faltas = [];
  // alone: casting total of the ritual up to 10 below the level (it costs Fatigue), and pawns of Rego and Vim for the magnitude
  for (const m of aptos) {
    const t = totalDe(m, L), vis = visTope(m);
    if (t == null) { faltas.push(m.n + ': no se pudo calcular su total de lanzamiento'); continue; }
    if (t >= L - 10 && vis >= mag) { ok = { via: 'solo', quien: m.n, total: t, nivel: L, mag: mag }; break; }
    faltas.push(m.n + ': total ' + t + ' contra nivel ' + L + (t < L - 10 ? ' (le faltan ' + (L - 10 - t) + ' para el mínimo)' : '') + ', y puede usar ' + vis + ' peones de vis' + (vis < mag ? ' (necesita ' + mag + ')' : ''));
  }
  // together: Wizard's Communion
  if (!ok) {
    const com = mg.filter(m => m.comunion > 0).sort((a, b) => b.comunion - a.comunion), tope = 1 + Math.floor(L / 5);
    for (const m of aptos) {
      const grupo = [m].concat(com.filter(x => x.id !== m.id)).slice(0, tope), suma = grupo.reduce((s, x) => s + x.comunion, 0), n = grupo.length;
      if (n < 2 || suma < 2 * L) continue;
      const Lg = Math.ceil(L / n), t = totalDe(m, Lg), vis = visTope(m);
      if (t != null && t >= Lg - 10 && vis >= mag) { ok = { via: 'comunion', quien: m.n, total: t, nivel: Lg, mag: mag, grupo: grupo.map(x => x.n), suma: suma }; break; }
    }
    if (!ok && com.length) faltas.push('Con la Comunión de Hechiceros: ' + com.map(x => x.n + ' (nivel ' + x.comunion + ')').join(', ') + ' suman ' + com.reduce((s, x) => s + x.comunion, 0) + ' y hacen falta ' + 2 * L + ', o quien lo lanza no llega al nivel repartido');
  }
  if (!ok) out.push({ n: 'error', tit: 'Ningún magus puede lanzar el Aegis', t: 'Ni solo ni con la Comunión de Hechiceros. ' + faltas.join('. ') + '.' });
  return { items: out, ok: ok };
}

export { AEGIS_NIVEL, compruebaAegis, creaTextoAegis, esAegis, magnitudDe, nivelAegis, NOMBRE, permanentes, textoDelAegis, visPermanentes };
