/* Paquetes de experiencia (Grogs, págs. 66-73): el botón «Paquete de experiencia» de la pestaña Avance de un grog.
   Cada paquete aplicado es una entrada de avance/ (id {pj}--paq-xxxxx) con «paquete» ({id, key, anios, edad, v}): suma sus px
   como las estaciones, pero no es la actividad de ninguna.
   O se sigue por estaciones (pj.paqSeg = {id, key, v, desde}): al pasar de estación (estacion.js) recibe una entrada normal de
   esa estación ({pj}--{año}-{est}, con «seg» = {id, key, k}) con la parte que le toca de los px del paquete (px / (años × 4),
   en enteros por redondeo acumulado), hasta que se cambie o se deje. El contador no se guarda: es el de sus entradas.
   El catálogo está en data/grog-paquetes.json. */
import { esc, fmt, h } from '../base.js';
import { accessOf, vdEffects, vdEntry, vdFx } from '../creation/rules.js';
import { ABIL_STD, CAT_OF, claveHab, filaHab, S, tkey } from './state.js';
import { confirmButton, datalist, dbWrite, falta, field, inp, localDel, localPut, openModal, sel, stamp, toast } from './core.js';
import { nivelHab, afXp, calc, canWrite, curSeason, entriesOf, estadoFisico, habCanon, multNum, multPx, multTxt, newId, numv, skey, sname } from './rules.js';
import { cartasEn } from './correspondencia.js';

let DATOS = null;
const cargar = () => DATOS || (DATOS = fetch('data/grog-paquetes.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));

const GRUPOS = [['infancia', 'Infancia (los 5 primeros años)'], ['5', 'Oficio, 5 años'], ['3', 'Oficio, 3 años'], ['otros', 'Otros (sin oficio), 3 años']];
const REQ = { academica: ['Académicas', 'Habilidades académicas'], arcana: ['Arcanas', 'Habilidades arcanas'], marcial: ['Marciales', 'Habilidades marciales'] };
// the Ability category of what the player writes in a field, by its kind (the sheet's own categories)
const CAT_CAMPO = { area: 'Conocimientos de área', lengua: 'Idiomas vivos', oficio: 'Profesiones', manuf: 'Manufacturas', org: 'Conocimientos de Organización' };
const listaDe = pj => (pj.virtudes || []).map(x => [x, 'virtud']).concat((pj.defectos || []).map(x => [x, 'defecto'])).filter(([x]) => x && String(x.n || x.en || '').trim());
const tieneVd = (pj, nombres) => { const ks = nombres.map(tkey); return listaDe(pj).some(([x, c]) => { const e = vdEntry(x, c); return [x.n, x.en, e && e.n, e && e.en].some(v => v && ks.includes(tkey(v))); }); };

/* the name the sheet knows an Ability by: the one it already has, or the standard one */
function nombreHab(base, n) {
  const k = tkey(n), c = tkey(habCanon(n));
  const x = base.hab.find(y => tkey(y.n) === k) || base.hab.find(y => tkey(habCanon(y.n)) === c) || filaHab(base.hab, n);
  return x ? x.n : habCanon(n);
}

// the rows of the package with the names chosen: [{n, px, cat, falta}]
const filasDe = (P, v, base) => P.r.map(([spec, px], i) => {
  if (typeof spec === 'string') { const n = nombreHab(base, spec); return { n: n, px: px, cat: /^Conocimiento de la Alianza$/.test(spec) ? 'Conocimientos de área' : null }; }
  if (Array.isArray(spec)) return { n: nombreHab(base, v['o' + i] || spec[0]), px: px };
  let n = String(v[spec.k] || '').trim();
  if (!n) return { falta: spec.k, px: px };
  const tipo = spec.k.replace(/\d$/, '');
  if (tipo === 'manuf' && !/^(manufactura|artesan|craft)/i.test(n) && !filaHab(base.hab, n)) n = 'Manufactura (' + n + ')';
  n = nombreHab(base, n);
  return { n: n, px: px, cat: CAT_OF[tkey(n)] ? null : CAT_CAMPO[tipo] || null };
});
// one row per Ability (the same name twice adds up)
const unidas = filas => {
  const m = new Map();
  filas.forEach(f => { if (f.falta) return; const k = tkey(f.n), y = m.get(k); if (y) y.px += f.px; else m.set(k, Object.assign({}, f)); });
  return [...m.values()];
};

/* ---------- followed season by season */
const TIPO_SEG = 'Paquete de experiencia';
/* what season number k (from 0) of N gives of a total T: the running total rounded, so N seasons add up to T exactly */
const parte = (T, k, N) => Math.round(T * (k + 1) / N) - Math.round(T * k / N);
/* the rows of season k; the Affinity (and Lingüista) goes on the package's total (pág. 68), then it is shared out */
const repartoSeg = (P, v, base, fx, k) => unidas(filasDe(P, v, base)).map(f => {
  const row = { r: f.n, px: parte(afXp(f.px, multPx(fx, f.n, f.cat)), k, P.a * 4) };
  if (f.cat) row.cat = f.cat;
  return row;
}).filter(r => r.px);
// the entries a followed package has given, and the number of the next one
const dadas = (pjId, key) => entriesOf(pjId).filter(e => e.seg && e.seg.key === key);
const siguiente = (pjId, key) => dadas(pjId, key).reduce((n, e) => Math.max(n, numv(e.seg.k) + 1), 0);
// who receives it: a living, active grog that follows one
const sigue = p => !!(p && p.paqSeg && p.tipo === 'Grog' && p.activo !== false && !p.enterrado && !estadoFisico(p).muerto);
// an entry that only holds what the page notes by itself (Informidad, the letters) is not an activity
const sinActividad = e => !e || ((!e.tipo || e.tipo === 'Informidad') && !e.lab && (e.reparto || []).every(r => r.auto || r.corr || r.ahora));

/* what entering the next season gives for the season that ends (a, e): [{ pj, txt, run }] (estacion.js and seasons.js) */
async function propuestasPaq(a, e) {
  const quienes = Object.keys(S.pj).filter(id => sigue(S.pj[id]) && sinActividad(S.av[id + '--' + a + '-' + e]));
  if (!quienes.length || !canWrite()) return [];
  let CAT;
  try { CAT = (await cargar()).paquetes; } catch (err) { toast('No se pudieron cargar los paquetes de experiencia.'); return null; }
  return quienes.map(id => {
    const pj = S.pj[id], seg = pj.paqSeg, P = CAT.find(p => p.id === seg.id);
    if (!P) return null;
    const docId = id + '--' + a + '-' + e;
    const hacer = () => {
      const ex = S.av[docId], k = siguiente(id, seg.key);
      const reparto = repartoSeg(P, seg.v || {}, calc(S.pj[id], entriesOf(id), docId), vdEffects(S.pj[id]), k);
      return { ex: ex, k: k, reparto: reparto };
    };
    const ya = hacer(), N = P.a * 4;
    return { pj: id, tag: 'Paquete', txt: pj.nombre + ': ' + P.n + ', estación ' + (ya.k % N + 1) + ' de ' + N + ' (' + ya.reparto.map(r => r.r + ' +' + fmt(r.px)).join(', ') + ')',
      run: async () => {
        if (!sinActividad(S.av[docId])) return true;   // chosen meanwhile: it is that season's
        const { ex, k, reparto } = hacer();
        const doc = Object.assign({}, ex || {}, { pj: id, anio: a, est: e, tipo: TIPO_SEG, actividad: P.n + ' · estación ' + (k % N + 1) + ' de ' + N,
          reparto: reparto.concat(ex ? ex.reparto || [] : []), seg: { id: P.id, key: seg.key, k: k } });
        if (cartasEn(id, a, e).length && reparto.length && !doc.reparto.some(r => r.corr)) { doc.reparto.push({ r: reparto[0].r, px: 1, corr: true }); doc.corr = true; }
        const ok = await dbWrite(() => S.db.doc('avance/' + docId).set(stamp(doc, !ex)), null);
        if (ok) localPut('av', docId, doc);
        return ok;
      } };
  }).filter(Boolean);
}

/* the followed package, in the Avance of the grog */
async function pintaSeguido(caja, pjId) {
  const pj = S.pj[pjId], seg = pj && pj.paqSeg;
  if (!seg) return;
  let P;
  try { P = (await cargar()).paquetes.find(p => p.id === seg.id); } catch (e) { return; }
  if (!P) return;
  const N = P.a * 4, L = dadas(pjId, seg.key), hechas = L.length, enCiclo = hechas % N, vueltas = Math.floor(hechas / N);
  const total = P.r.reduce((s, r) => s + r[1], 0);
  const acts = canWrite() ? h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => openPaquete(pjId) }, 'Cambiar'),
    confirmButton('Dejar', 'Pulsa otra vez: deja de seguirlo (lo sumado se queda)', () => guardaSeg(pjId, null, 'Ya no sigue ningún paquete'))]) : null;
  caja.replaceChildren(...[
    h('h3', { class: 'sh-h', text: 'Sigue el paquete: ' + P.n + ' (' + P.a + ' años)' }),
    h('p', { class: 'fh', text: '≈ ' + fmt(Math.round(total / N * 100) / 100) + ' px por estación (' + total + ' en ' + N + '), desde ' + sname(seg.desde.anio, seg.desde.est) + '. ' +
      (sigue(pj) ? 'Los recibe al pasar de estación, si no ha elegido otra actividad.' : 'No los recibe mientras esté muerto o fuera de juego.') }),
    h('div', { class: 'est-prog' }, [h('div', { class: 'est-prog-t' }, [h('b', { text: enCiclo + ' de ' + N }), document.createTextNode(' estaciones' + (vueltas ? ' · ' + vueltas + (vueltas === 1 ? ' vuelta completa' : ' vueltas completas') : ''))]),
      h('div', { class: 'est-bar', role: 'progressbar', 'aria-label': 'Progreso del paquete', 'aria-valuemin': '0', 'aria-valuemax': String(N), 'aria-valuenow': String(enCiclo) }, h('span', { style: 'width:' + Math.round(100 * enCiclo / N) + '%' }))]),
    acts].filter(Boolean));
}
async function guardaSeg(pjId, paqSeg, msg) {
  const pj = S.pj[pjId];
  const ok = await dbWrite(() => S.db.doc('personajes/' + pjId).update(stamp({ paqSeg: paqSeg })), msg);
  if (ok) localPut('pj', pjId, Object.assign({}, pj, { paqSeg: paqSeg }));
  return ok;
}

/* avId: an entry to change or delete (from the Avance); without it, a new package */
async function openPaquete(pjId, avId) {
  const pj = S.pj[pjId];
  if (!pj || !canWrite()) return;
  let CAT;
  try { CAT = (await cargar()).paquetes; } catch (e) { toast('No se pudieron cargar los paquetes de experiencia.'); return; }
  const ex = avId ? S.av[avId] : null;
  const otras = entriesOf(pjId).filter(e => e._id !== avId), base = calc(pj, otras), fx = vdEffects(pj);
  const aplicados = otras.filter(e => e.paquete).map(e => CAT.find(p => p.id === e.paquete.id)).filter(Boolean);
  const vdFxs = listaDe(pj).map(([x, c]) => vdFx(x, c));
  // followed by seasons (the main way) or added whole; an entry already added whole is only edited
  const seg = !ex && pj.paqSeg || null;
  let modo = ex ? 'entero' : 'seguir';
  let P = CAT.find(p => p.id === (ex ? ex.paquete.id : seg && seg.id)) || null;
  const v = Object.assign({}, ex ? ex.paquete.v : seg ? seg.v : {});
  let edad = ex ? !!ex.paquete.edad : true, controles = {};

  const det = h('div', { class: 'paq-det' });
  const elige = h('select', { 'aria-label': 'Paquete' });
  // childhood is not followed: it is the first years of life, already lived
  const opciones = () => elige.replaceChildren(h('option', { value: '' }, 'Elige un paquete…'), ...GRUPOS.filter(([g]) => modo === 'entero' || g !== 'infancia').map(([g, t]) =>
    h('optgroup', { label: t }, CAT.filter(p => p.g === g).sort((a, b) => a.n.localeCompare(b.n, 'es')).map(p => h('option', { value: p.id, selected: P && P.id === p.id ? true : null }, p.n + ' · ' + p.en)))));
  opciones();
  elige.addEventListener('change', () => { P = CAT.find(p => p.id === elige.value) || null; dibuja(); });

  const maxIdioma = () => base.hab.filter(x => x.cat === 'Idiomas vivos').sort((a, b) => b.xp - a.xp)[0];
  const porDefecto = f => {
    if (f.d) return f.d;
    if (f.k === 'lengua') return (maxIdioma() || {}).n || '';
    if (f.k === 'area') { const L = base.hab.filter(x => x.cat === 'Conocimientos de área'); return L.length === 1 ? L[0].n : ''; }
    return '';
  };
  const opcionesDe = k => {
    const tipo = k.replace(/\d$/, '');
    const L = base.hab.filter(x => tipo === 'escrita' ? (x.cat === 'Idiomas vivos' || x.cat === 'Lenguas muertas') : x.cat === CAT_CAMPO[tipo]).map(x => x.n);
    const std = { org: 'Conocimientos de Organización', escrita: 'Lenguas muertas', oficio: 'Profesiones', manuf: 'Manufacturas' }[tipo], hay = new Set(L.map(claveHab));
    return std ? L.concat(ABIL_STD[std].filter(n => !hay.has(claveHab(n)))) : L;
  };
  const filas = () => filasDe(P, v, base);
  // one row per Ability, with the Affinity applied to what the package gives it (pág. 68)
  const reparto = () => unidas(filas()).map(f => {
    const m = multPx(fx, f.n, f.cat), row = { r: f.n, px: afXp(f.px, m) };
    if (m > 1) row.raw = f.px;
    if (f.cat) row.cat = f.cat;
    return row;
  });

  const avisos = h('div', { 'aria-live': 'polite' }), lista = h('div', { class: 'subj paq-rep' });
  const nac = parseInt(pj.nacimiento, 10) || 0;
  const antes = ex && ex.paquete.edad ? numv(ex.paquete.anios) : 0;   // years this entry already added to the age
  const porque = r => { const m = multPx(fx, r.r, r.cat); return r.raw != null ? ' (' + multTxt(m) + ': ' + fmt(r.raw) + ' ' + multNum(m) + ')' : ''; };
  const repasa = () => {
    const L = reparto();
    lista.replaceChildren(...L.map(r => {
      if (modo === 'seguir') return h('span', { html: esc(r.r) + ' ' + fmt(r.px) + ' px en ' + P.a * 4 + ' estaciones' + porque(r) });
      const x = base.hab.find(y => tkey(y.n) === tkey(r.r)), xp = x ? x.xp : 0;
      return h('span', { html: esc(r.r) + ' +' + fmt(r.px) + porque(r) + ' · nivel ' + nivelHab(r.r, xp, base.hab) + ' → ' + nivelHab(r.r, xp + r.px, base.hab) });
    }));
    const av = [];
    if (P.req && !(P.base === 'abogado' && tieneVd(pj, ['Jurista', 'Jurist']))) {
      const [g, t] = REQ[P.req];
      if (!tieneAcceso(pj, g)) av.push('Pide ' + t + ' y no tiene ninguna Virtud que las permita.');
    }
    if (P.vd && !tieneVd(pj, [P.vd.es, P.vd.en])) av.push('Es solo para quien tiene «' + P.vd.es + '» (' + P.vd.en + ').');
    if (modo === 'seguir') { avisos.replaceChildren(...av.map(t => h('p', { class: 'note warn', text: t }))); return; }
    if (P.g === 'infancia') av.push(aplicados.some(p => p.g === 'infancia') ? 'Ya tiene un paquete de infancia: la infancia son solo los 5 primeros años de vida.' : 'La infancia es solo para los 5 primeros años de vida.');
    const anios = aplicados.filter(p => p.base === P.base && P.g !== 'infancia').reduce((s, p) => s + p.a, 0) + P.a;
    if (P.g !== 'infancia' && anios > 15) av.push('Serían ' + anios + ' años en el mismo paquete: un personaje inicial no debe pasar de 15.');
    const ca = curSeason()[0], e1 = nac ? ca - nac + (edad ? P.a - antes : -antes) : 0;
    const altas = L.filter(r => { const x = base.hab.find(y => tkey(y.n) === tkey(r.r)); return r.raw == null && (x ? x.xp : 0) + r.px > 75; }).map(r => r.r);
    if (nac && e1 < 30 && altas.length) av.push('Con menos de 30 años un personaje inicial no pasa de 75 px (nivel 5) sin Afinidad: ' + altas.join(', ') + '.');
    avisos.replaceChildren(...av.map(t => h('p', { class: 'note warn', text: t })));
  };
  const dibuja = () => {
    controles = {};
    if (!P) { det.replaceChildren(h('p', { class: 'fh', text: 'Cada paquete suma años de edad y experiencia en ciertas Habilidades.' })); return; }
    const campos = [];
    P.r.forEach(([spec, px], i) => {
      if (typeof spec === 'string') return;
      if (Array.isArray(spec)) { campos.push(field('A elegir (' + px + ' px)', sel(spec, v['o' + i] || spec[0], x => { v['o' + i] = x; repasa(); }, { 'aria-label': 'A elegir, ' + px + ' px' }))); return; }
      if (v[spec.k] == null) v[spec.k] = porDefecto(spec);
      const dl = datalist('dl-paq-' + spec.k, opcionesDe(spec.k));
      const c = inp(v[spec.k], x => { v[spec.k] = x; repasa(); }, { list: dl, autocomplete: 'off', maxlength: '60' });
      controles[spec.k] = c;
      campos.push(field(spec.l + ' (' + px + ' px)', c, null, 'req'));
    });
    const chk = h('input', { type: 'checkbox', checked: edad && nac ? true : null, disabled: nac ? null : true });
    chk.addEventListener('change', () => { edad = chk.checked; repasa(); });
    const nuevoNac = nac ? nac + antes - P.a : 0;
    det.replaceChildren(...[
      h('p', { class: 'fh', text: P.a + ' años · Grogs, pág. ' + P.p + ' · ' + P.r.reduce((s, r) => s + r[1], 0) + ' px' +
        (modo === 'seguir' ? ' · ≈ ' + fmt(Math.round(P.r.reduce((s, r) => s + r[1], 0) / (P.a * 4) * 100) / 100) + ' px por estación' : '') }),
      modo === 'seguir' ? h('p', { class: 'fh', text: 'Al pasar de estación recibe la parte que le toca, como su actividad (si ya ha elegido otra, esa estación no cuenta). Al acabar las ' + P.a * 4 + ' estaciones vuelve a empezar, hasta que lo cambie o lo deje.' +
        (seg && seg.id !== P.id ? ' Cambiar no toca lo ya sumado.' : '') }) : null,
      P.nota ? h('p', { class: 'fh', text: P.nota }) : null,
      campos.length ? h('div', { class: 'fgrid' }, campos) : null,
      lista, avisos,
      modo === 'seguir' ? null : h('label', { class: 'chk' }, [chk, h('span', { text: 'Sumar ' + P.a + ' años a su edad' }),
        h('small', { class: 'fh', text: nac ? (nuevoNac === nac ? ' Ya contados (nacido en ' + nac + ').' : ' Nacimiento: ' + nac + ' → ' + nuevoNac + '.') : ' No tiene año de nacimiento en la ficha.' })]),
      vdFxs.includes('rico') ? h('p', { class: 'note', text: 'Rico (pág. 68): tras la infancia se le quita un cuarto de la edad (32 años de paquetes hacen 29 años, no 37). No se calcula solo: ajusta su año de nacimiento en la ficha.' }) : null,
      vdFxs.includes('pobre') ? h('p', { class: 'note', text: 'Pobre (pág. 68): la edad tras la infancia aumenta en la mitad (13 años de paquetes hacen 25, no 18). No se calcula solo: ajusta su año de nacimiento en la ficha.' }) : null].filter(Boolean));
    repasa();
  };

  const guardar = h('button', { type: 'button', class: 'btn' }, ex ? 'Guardar' : seg ? 'Cambiar' : 'Seguir');
  const acciones = [guardar, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')];
  if (ex) acciones.push(confirmButton('Borrar', antes ? 'Pulsa otra vez: se quitan los PX y ' + antes + ' años' : 'Pulsa otra vez: se quitan los PX', async () => {
    if (!await dbWrite(() => S.db.doc('avance/' + avId).delete(), antes ? null : 'Paquete borrado')) return;
    localDel('av', avId);
    if (antes) await sumaEdad(pjId, -antes, 'Paquete borrado y ' + antes + ' años quitados de su edad');
    close();
  }));
  dibuja();
  const elegirModo = ex ? null : h('div', { class: 'fld' }, [['seguir', 'Seguir este paquete por estaciones'], ['entero', 'Aplicar entero (años ya vividos)']].map(([m, t]) => {
    const r = h('input', { type: 'radio', name: 'paq-modo', value: m, checked: m === modo ? true : null });
    r.addEventListener('change', () => {
      modo = m;
      if (m === 'seguir' && P && P.g === 'infancia') P = null;
      guardar.textContent = m === 'entero' ? 'Aplicar' : seg ? 'Cambiar' : 'Seguir';
      opciones(); dibuja();
    });
    return h('label', { class: 'chk' }, [r, h('span', { text: t })]);
  }));
  const close = openModal('Paquete de experiencia · ' + pj.nombre, [elegirModo, field('Paquete', elige), det].filter(Boolean), acciones);
  guardar.addEventListener('click', async () => {
    if (!P) { falta(elige, 'Elige un paquete.'); return; }
    const sin = filas().find(f => f.falta);
    if (sin) { falta(controles[sin.falta], 'Escribe cuál.'); return; }
    if (v.area2 && tkey(v.area2) === tkey(v.area)) { falta(controles.area2, 'Tiene que ser otra zona.'); return; }
    if (v.manuf2 && tkey(v.manuf2) === tkey(v.manuf)) { falta(controles.manuf2, 'Tiene que ser otra manufactura.'); return; }
    const [ca, ce] = curSeason();
    const usados = {};
    P.r.forEach(([spec], i) => { const k = Array.isArray(spec) ? 'o' + i : typeof spec === 'string' ? null : spec.k; if (k && v[k] != null) usados[k] = v[k]; });
    if (modo === 'seguir') {
      // the same package with other names keeps its count; another one starts from the beginning
      const mismo = seg && seg.id === P.id;
      guardar.disabled = true;
      if (await guardaSeg(pjId, { id: P.id, key: mismo ? seg.key : newId('seg'), v: usados, desde: mismo ? seg.desde : { anio: ca, est: ce } }, 'Sigue el paquete: ' + P.n)) close();
      else guardar.disabled = false;
      return;
    }
    const key = ex ? ex.paquete.key : newId('paq'), id = avId || pjId + '--' + key;
    const conEdad = !!(edad && nac);
    const doc = { pj: pjId, anio: ex ? ex.anio : ca, est: ex ? ex.est : ce, tipo: 'Paquete de experiencia', actividad: P.n + ' (' + P.a + ' años)', nota: ex ? ex.nota || '' : '', reparto: reparto(),
      paquete: { id: P.id, key: key, anios: P.a, edad: conEdad, v: usados } };
    if (ex && ex.creado) doc.creado = ex.creado;
    const delta = (conEdad ? P.a : 0) - antes;
    guardar.disabled = true;
    if (!await dbWrite(() => S.db.doc('avance/' + id).set(stamp(doc, !ex)), delta ? null : 'Paquete guardado')) { guardar.disabled = false; return; }
    localPut('av', id, doc);
    if (delta) await sumaEdad(pjId, delta, 'Paquete guardado' + (delta > 0 ? ' y ' + delta + ' años sumados a su edad' : ' y ' + -delta + ' años quitados de su edad'));
    close();
  });
}
const tieneAcceso = (pj, g) => { const a = accessOf(pj); return !a || a.acc.has(g) || (a.custos && g === 'Marciales'); };
// more age is an earlier birth year
async function sumaEdad(pjId, anios, msg) {
  const pj = S.pj[pjId], patch = { nacimiento: parseInt(pj.nacimiento, 10) - anios };
  const ok = await dbWrite(() => S.db.doc('personajes/' + pjId).update(stamp(patch)), msg);
  if (ok) localPut('pj', pjId, Object.assign({}, pj, patch));
  else toast('El paquete se ha guardado, pero la edad no: cambia su año de nacimiento en la ficha.');
}

export { openPaquete, parte, pintaSeguido, propuestasPaq, repartoSeg, sigue, sinActividad };
