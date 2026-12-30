/* «Magia no hermética» de la ficha (pestaña «Magia»): lanzar los poderes de cada tradición y diseñar sus efectos, como el maleficio (maleficia.js) y el milagro
   (milagros.js). Los poderes, con sus fórmulas y sus páginas, están en magiapropiadatos.js; aquí se pintan, se tiran y se guardan.
   - Arriba, los efectos guardados en la ficha (pj.efPropios: [{ p: el poder, n: su nombre, v: lo elegido }]): uno se pulsa y ya está listo para lanzar.
   - El poder se elige con tarjetas; lo suyo, con fichas. Se ve el total con su desglose, el factor y el dado que hace falta.
   - «Diseñar»: las runas (openDisenaRuna, con las guías del libro) y, con generadormagia.js y su tarjetón, las tradiciones con guías (p.disena); en los demás, el efecto es
     lo que se elige en las fichas. «Guardar» lo deja en la ficha con un nombre.
   Lo elegido y la última tirada se recuerdan mientras la página está abierta (ST), porque la ficha se vuelve a pintar al anotar la Fatiga. */
import { ARTS_T, h } from '../base.js';
import { S } from './state.js';
import { confirmar, dbWrite, localPut, openModal, stamp, toast } from './core.js';
import { auraNow, auraOculta, veloAura, botchDice, canWrite, esMio, estadoFisico, fichaCerrada, habAura, numv, saveHurt, sgn } from './rules.js';
import { habReino } from '../creation/rules.js';
import { estres } from './combate.js';
import { anotaTirada } from './registrotiradas.js';
import { anotaInformidad } from './informidad.js';
import { ICONOS } from './iconos.js';
import { tarjetasSel } from './tarjetasel.js';
import { cifras, fichas, fila, mas, num, plegable } from './sobreui.js';
import { guiaDe, nivelDe } from '../guias.js';
import { openGeneradorMagia } from '../generadormagia.js';
import { dadoQueFalta, entero, formasDeRunas, generico, otras, personaje, poderesDe, resuelve, RUNAS, suma, tieneMagiaPropia, valores } from './magiapropiadatos.js';
import { tradicionesDe } from './magiapropiatrad.js';
import { openArtesPropias } from './artespropias.js';

const ST = {};
const NIVELES_APRENDIZ = 120;   // las runas escritas con que se acaba el aprendizaje (HMRE, p. 138)
const txt = (o, ...a) => (typeof o === 'function' ? o(...a) : o);

const marca = (label, v, on) => { const c = h('input', { type: 'checkbox', checked: v ? true : null }); c.addEventListener('change', () => on(c.checked)); return h('label', { class: 'sob-c' }, [c, ' ' + label]); };
const texto = (label, v, on, ph) => { const i = h('input', { type: 'text', value: v || '', maxlength: '120', placeholder: ph || '', 'aria-label': label }); i.addEventListener('input', () => on(i.value)); return h('label', { class: 'sob-f mp-txt' }, [h('span', { text: label }), i]); };

/* la sección, o null si no tiene ningún poder que se lance aquí */
export function sheetMagiaPropia(pj, c, id) {
  if (!tieneMagiaPropia(pj, c)) return null;
  const cuerpo = h('div'), artes = h('div', { class: 'mp-artes' }), sec = h('section', { class: 'sh-sec s-mpropia sob', 'aria-labelledby': 'sh-mpropia' }, [h('h3', { class: 'sh-h', id: 'sh-mpropia', text: 'Magia no hermética' }), artes, cuerpo]);
  const x = personaje(pj, c), L = poderesDe(pj, c), sueltas = otras(c), st = ST[id || '-'] = ST[id || '-'] || { p: '', v: {}, mod: 0, mult: 1, res: {} };
  const puede = !!id && canWrite() && esMio(id), e = estadoFisico(pj), an = auraNow();
  const guardados = () => ((S.pj[id] || pj).efPropios || []).filter(g => g && g.n && L.some(p => p.id === g.p));

  /* las Artes de su tradición, si tiene: se ponen todas de una vez */
  if (puede && (S.owner === true || !fichaCerrada(pj))) artes.append(...tradicionesDe(x).map(t => h('button', { type: 'button', class: 'btn ghost', onclick: () => openArtesPropias(id, t) }, t.n)));

  /* el aura y los dados de pifia, según el reino del poder; la Magia Ctónica de las sorginak está en sintonía también con el Infernal (F&F, p. 93) */
  const entorno = p => {
    if (p.aura === false) return { aura: 0, pif: 1 };
    const re = x.magiaCtonica && an.tipo === 'infernal' ? 'infernal' : (p.hab && habReino(pj, p.hab)) || p.reino || 'magica';
    return { aura: habAura(pj, an.tipo, an.nivel, re), pif: 1 + botchDice(an.tipo, an.nivel, re) };
  };

  const guarda = async (lista, msg) => {
    const patch = { efPropios: lista }, ok = await dbWrite(() => S.db.doc('personajes/' + id).update(stamp(Object.assign({}, patch))), msg);
    if (ok) localPut('pj', id, Object.assign({}, S.pj[id] || pj, patch));
    return ok;
  };
  const guardaEfecto = (p, n, v) => { st.p = p.id; st.v[p.id] = v; st.ef = n; return guarda(guardados().filter(g => !(g.p === p.id && g.n === n)).concat({ p: p.id, n, v }), '«' + n + '» guardado en la ficha'); };

  function pinta() {
    const p = L.find(y => y.id === st.p) || L[0];
    if (!p) { cuerpo.replaceChildren(h('p', { class: 'note', text: sueltas.length ? 'Cargando…' : 'Pon sus Artes para poder lanzar.' })); return; }
    st.p = p.id;
    let v = st.v[p.id] = valores(p, st.v[p.id], x);
    const ent = entorno(p), aura = st.aura != null ? st.aura : ent.aura, sinDado = () => !!(p.sinDado && p.sinDado(v)), falta = () => p.runas && !v.r1;
    const calcula = () => suma(p, v, x, { aura, malus: e.total, mod: st.mod });
    // (what is shown while the aura is not known: without it, and says so; the roll counts it)
    const tapa = p.aura !== false && st.aura == null && auraOculta(), visto = { aura: tapa ? 0 : aura, malus: e.total, mod: st.mod }, ver = z => { z.base -= z.partes.reduce((n, q) => n + (q[2] ? q[1] : 0), 0); return z; }, aVer = () => ver(suma(p, v, x, visto));
    const velado = (si, el) => (si ? veloAura().campo(el) : el);   // (its botch dice also tell the aura)
    const pifias = () => Math.max(1, (st.pif != null ? st.pif : ent.pif) + (p.pif ? p.pif(v, x) : 0));
    const cambia = (k, val) => { v[k] = val; st.v[p.id] = v = valores(p, v, x); st.ef = ''; st.res[p.id] = null; pinta(); };
    const retoca = (k, val) => { v[k] = val; st.ef = ''; total(); };   // (se está escribiendo: no se vuelve a pintar el campo)

    /* ------- los guardados y el poder */
    const G = guardados(), nodos = [];
    if (G.length) nodos.push(h('div', { class: 'mp-g' }, [h('span', { class: 'mp-l', text: L.some(y => y.runas) ? 'Runas escritas · ' + G.filter(g => g.p === 'r-runas').reduce((s, g) => s + numv(g.v && g.v.niv), 0) + ' niveles' : 'Tus efectos' }),
      h('div', { class: 'mp-fs' }, G.map(g => h('button', { type: 'button', class: 'mp-f mp-ef', 'aria-pressed': String(st.p === g.p && st.ef === g.n), onclick: () => { st.p = g.p; st.v[g.p] = Object.assign({}, g.v); st.ef = g.n; st.res[g.p] = null; pinta(); } },
        [h('span', { text: g.n }), g.v && g.v.niv ? h('small', { text: String(g.v.niv) }) : null])))]));
    if (L.length > 1) nodos.push(tarjetasSel('Qué lanza', L.map(y => ({ v: y.id, n: y.n, ic: y.ic || 'estrella4' })), p.id, z => { st.p = z; st.ef = ''; pinta(); }));
    else nodos.push(h('p', { class: 'mp-uno' }, [h('span', { class: 'tjs-ic', 'aria-hidden': 'true', html: ICONOS[p.ic] || ICONOS.estrella4 }), h('b', { text: p.n })]));

    /* ------- lo que se elige */
    const campo = o => {
      if (o.si && !o.si(v, x)) return null;
      const l = txt(o.l, v);
      if (o.op) return fichas(l, typeof o.op === 'function' ? o.op(x) : o.op, v[o.k], z => cambia(o.k, z));
      if (o.chk) return marca(l, v[o.k], z => cambia(o.k, z));
      if (o.txt) return texto(l, v[o.k], z => retoca(o.k, z), txt(o.ph, v));
      return num(l, v[o.k], z => retoca(o.k, Math.max(o.min != null ? o.min : -Infinity, Math.min(o.max ? Math.max(0, o.max(v, x)) : Infinity, Math.round(z)))), o.min);
    };
    if (p.runas) nodos.push(v.r1 ? h('p', { class: 'mp-runas' }, [h('i', { 'aria-hidden': 'true', text: RUNAS[v.r1] + (v.r2 ? ' ' + RUNAS[v.r2] : '') }), h('span', null, [h('b', { text: v.r1 + (v.r2 ? ' + ' + v.r2 : '') + ' · nivel ' + v.niv }), h('small', { text: v.ef || '' })])])
      : h('p', { class: 'note', text: G.length ? 'Elige una de sus runas o diseña otra.' : 'Todavía no tiene runas escritas: diseña la primera.' }));
    if (!falta()) nodos.push(...p.ops.filter(o => !o.mas).map(campo).filter(Boolean));

    /* ------- el total */
    const tot = h('div', { class: 'mp-tot', 'aria-live': 'polite' });
    const total = () => {
      if (falta()) { tot.replaceChildren(); return; }
      if (sinDado()) { tot.replaceChildren(...p.texto(v, x).map(t => h('p', { text: t })), p.coste ? h('p', { class: 'fh', text: p.coste(v, x) }) : ''); return; }
      const s = aVer(), cu = [p.coste ? p.coste(v, x) : '', p.fatiga && p.fatiga(v) ? 'Fatiga: ' + p.fatiga(v) + (p.fatAl ? ' ' + p.fatAl : '') + (p.largo ? ' (a largo plazo)' : '') : ''].filter(Boolean);
      tot.replaceChildren(cifras(entero(s.base * s.por) + s.mas, s.fd, s.fd == null ? null : dadoQueFalta(s)),
        h('p', { class: 'fh', text: s.partes.filter((z, i) => z[1] || i < 2).map(z => z[0] + ' ' + (z[2] ? '? (sin contar)' : sgn(z[1]) || '0')).join(' · ') + (s.por > 1 ? ' · × ' + s.por : s.por < 1 ? ' · ÷ ' + Math.round(1 / s.por) : '') + (s.mas ? ' · Penetración ' + sgn(s.mas) : '') + (tapa ? ' · Aura ? (sin contar)' : '') }), cu.length ? h('p', { class: 'fh', text: cu.join(' · ') + '.' }) : '');
    };
    nodos.push(tot);

    /* ------- lanzar, diseñar y guardar */
    const out = h('div', { class: 'mg-res', 'aria-live': 'polite' });
    const lanza = () => {
      const s = calcula(), d = estres(pifias()), ceros = d.pifia ? d.dados.filter(n => n === 0).length : 0, r = resuelve(p, v, x, s, { v: d.v, pifia: d.pifia, ceros }, st.mult);
      anotaTirada({ n: st.ef || p.n, pj: id, d, total: r.total, mod: s.base, fd: s.fd, exito: r.sale });
      if (r.pon) Object.keys(r.pon).forEach(k => { st.v[k] = Object.assign({}, st.v[k], r.pon[k]); });
      st.res[p.id] = { d, s, r, ceros, fat: r.fat, inf: ceros, n: st.ef };
      dibujaRes();
    };
    const dibujaRes = () => {
      const R = st.res[p.id];
      if (!R) { out.replaceChildren(); return; }
      const { d, s, r } = R, acts = [];
      if (R.fat && puede) acts.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => {
        const q = S.pj[id] || pj, f = estadoFisico(q), nv = Math.min(f.tr.length - 1, f.fl + R.fat); R.fat = 0; toast(f.tr[nv].n); saveHurt(id, { fatiga: nv }); dibujaRes(); } }, 'Anotar ' + R.fat + (R.fat === 1 ? ' nivel' : ' niveles') + ' de Fatiga'));
      if (R.inf && p.aura !== false && puede) acts.push(h('button', { type: 'button', class: 'btn ghost', onclick: async ev => {
        const b = ev.currentTarget, n = R.inf; b.disabled = true; R.inf = 0; if (!(await anotaInformidad(id, n, 'Pifia: ' + p.n))) { R.inf = n; b.disabled = false; } else dibujaRes(); } }, 'Anotar ' + R.inf + (R.inf === 1 ? ' punto' : ' puntos') + ' de Informidad'));
      if (R.ceros >= 2 && x.hab('Magia Extática') && puede) acts.push(h('button', { type: 'button', class: 'btn', onclick: () => import('./crepusculos.js').then(m => m.openCrepNoHerm(id, 'cat', { pts: R.ceros, ya: !R.inf })) }, 'Resolver la Catarsis'));
      if (r.pon && r.sale) { const k = Object.keys(r.pon)[0], sig = L.find(y => y.id === k); if (sig) acts.push(h('button', { type: 'button', class: 'btn', onclick: () => { st.p = k; pinta(); } }, sig.n)); }
      out.replaceChildren(h('div', { class: 'mp-res' + (d.pifia ? ' mp-pifia' : r.sale ? ' mp-ok' : '') }, [
        h('p', { class: 'mp-num' }, [h('b', { text: d.pifia ? 'Pifia' : String(r.total) }), h('span', { text: 'Dado ' + d.txt + (s.fd == null ? '' : ' · contra ' + s.fd) }), r.pen != null ? h('span', null, ['Penetración ', h('b', { text: String(r.pen).replace('-', '−') })]) : null].filter(Boolean)),
        ...r.l.map(t => h('p', { text: t })), acts.length ? h('div', { class: 'actions' }, acts) : null].filter(Boolean)));
    };
    const guardaB = h('span', { class: 'mp-guarda' }), abreGuardar = () => {
      const i = h('input', { type: 'text', maxlength: '60', placeholder: 'Nombre del efecto', 'aria-label': 'Nombre del efecto', value: st.ef || '' });
      const ok = () => { const n = i.value.trim(); if (!n) { i.focus(); return; } guardaEfecto(p, n, Object.assign({}, v)).then(r => { if (r) pinta(); }); };
      i.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); ok(); } });
      guardaB.replaceChildren(i, h('button', { type: 'button', class: 'btn ghost', onclick: ok }, 'Guardar')); i.focus();
    };
    const elegido = G.find(g => g.p === p.id && g.n === st.ef);
    if (puede && !falta()) guardaB.append(elegido ? h('button', { type: 'button', class: 'lnk', onclick: async () => { if (await confirmar('Borrar «' + elegido.n + '»', 'Se quita de los efectos guardados de la ficha.', null, 'Borrar')) { st.ef = ''; if (p.runas) st.v[p.id] = {}; if (await guarda(guardados().filter(g => g !== elegido && !(g.p === elegido.p && g.n === elegido.n)), 'Efecto borrado')) pinta(); } } }, 'Borrar')
      : p.ops.length && !sinDado() ? h('button', { type: 'button', class: 'btn ghost', onclick: abreGuardar }, 'Guardar efecto') : '');
    const botones = [];
    if (!falta() && !sinDado()) botones.push(h('button', { type: 'button', class: 'btn', disabled: e.fuera ? true : null, title: e.fuera || null, onclick: lanza }, 'Lanzar'));
    if (p.runas) botones.push(h('button', { type: 'button', class: 'btn' + (falta() ? '' : ' ghost'), onclick: () => openDisenaRuna(x, { aura: visto.aura, tapa, malus: e.total, puede, niveles: G.filter(g => g.p === p.id).reduce((s, g) => s + numv(g.v && g.v.niv), 0),
      alUsar: (n, d) => { if (n && puede) guardaEfecto(p, n, d).then(pinta); else { st.v[p.id] = Object.assign({}, v, d); st.ef = ''; st.res[p.id] = null; pinta(); } } }) }, 'Diseñar runas'));
    if (p.disena) botones.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => { const z = aVer(); openGeneradorMagia(p.disena.trad, { a: p.disena.a(v), b: p.disena.b(v), total: entero(z.base * z.por), falta: n => dadoQueFalta(ver(suma(p, Object.assign({}, v, { niv: n }), x, visto))), alUsar: (n, d) => { p.disena.usa(v, n, d); st.v[p.id] = v; st.ef = ''; st.res[p.id] = null; pinta(); } }); } }, p.disena.btn));
    nodos.push(fila(botones.concat(guardaB)), out);

    /* ------- lo que casi nunca se toca */
    if (!falta() && !sinDado()) nodos.push(mas('Más opciones', p.ops.filter(o => o.mas).map(campo).filter(Boolean).concat([
      p.aura === false ? null : velado(st.aura == null, num('Aura (bonificación)', aura, z => { st.aura = z; pintaSuave(); })), num('Otros modificadores', st.mod, z => { st.mod = z; total(); }), velado(p.aura !== false && st.pif == null, num('Dados de pifia', st.pif != null ? st.pif : ent.pif, z => { st.pif = Math.max(1, z); }, 1)),
      p.pen ? num('Multiplicador de Penetración', st.mult, z => { st.mult = Math.max(0, z); }, 0) : null, h('p', { class: 'fh', text: 'Regla: ' + p.lib + '.' })].filter(Boolean))));
    const pintaSuave = () => { clearTimeout(st.t); st.t = setTimeout(pinta, 500); };
    cuerpo.replaceChildren(...nodos);
    total(); dibujaRes();
  }

  pinta();
  L.filter(p => p.carga).forEach(p => { const q = p.carga(); if (q) q.then(pinta, () => toast('No se pudo cargar la lista de ' + p.n + '.')); });
  // las demás Habilidades Sobrenaturales, con la Característica y los factores de su libro
  if (sueltas.length) import('./habilidades.js').then(async m => {
    try { await m.cargar(); } catch (err) { /* sin el libro: la Característica y el factor se eligen */ }
    sueltas.forEach(a => L.push(generico(a.n, m.entradaDe(a.n, a.cat)))); pinta();
  });
  return plegable(sec, id, 'mpropia');
}

/* ------------------------------------------------------------------ diseñar runas (HMRE, pp. 140-151): la runa del efecto y su guía dan el nivel; la del objetivo, a quién
   alcanza. «Base hermética»: en vez de la guía de la runa, las guías de hechizos de las Formas a las que hace referencia (FORMAS_RUNA), con +4 magnitudes (p. 143). op: { aura, malus, puede, niveles, alUsar(nombre, { r1, r2, met, niv, ef }) } */
let GUIAS = null;
const guiasRunas = () => GUIAS || (GUIAS = Promise.all([fetch('data/hm-f.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }), import('./hmcalc_f.js')]).then(([D, C]) => {
  const g = {};
  (D.sec || []).forEach(t => (t.bloques || []).forEach(b => {
    const m = /^Guías de (.+)$/.exec(b.caja || '');
    if (m && RUNAS[m[1]]) g[m[1]] = [].concat(b.p).map(p => { const y = /^(?:Nivel|Level) (\d+):\s*(.*)$/s.exec(p); return y ? { niv: Number(y[1]), t: y[2] } : { niv: null, t: p.replace(/^General:\s*/, '') }; });
  }));
  return { g, bono: Object.fromEntries(C.RUNAS) };
}).catch(e => { GUIAS = null; throw e; }));
const METODOS = [['I', 'Sobre sí o un objeto', 'una runa'], ['II', 'Sobre un objetivo', 'dos runas'], ['III', 'Crear una conexión arcana', 'la runa del objetivo']];

async function openDisenaRuna(x, op) {
  let G;
  try { G = await guiasRunas(); } catch (e) { toast('No se pudieron cargar las guías de las runas.'); return; }
  const sabe = Object.keys(RUNAS).filter(r => x.runa(r) > 0).sort((a, b) => x.runa(b) - x.runa(a) || a.localeCompare(b, 'es')), cero = Object.keys(RUNAS).filter(r => !sabe.includes(r));
  const d = { r1: sabe[0] || 'Ansuz', r2: '', met: 'I', g: null, niv: 0, modo: 'runa', tec: 'Creo', fo: '', e: null, base: 0, mags: 0 };
  const cuerpo = h('div', { class: 'mp-dis sob' }), pie = h('div', { class: 'gn-res mp-dres', 'aria-live': 'polite' });
  const nombre = h('input', { type: 'text', maxlength: '60', placeholder: 'Nombre de las runas', 'aria-label': 'Nombre de las runas' });
  const runas = (l, k) => { const f = R => R.map(r => Object.assign([r, r, x.runa(r)], { runa: RUNAS[r] })), on = r => { d[k] = r; if (k === 'r1' && d.modo === 'runa') { d.g = null; if (d.met !== 'III') d.niv = 0; } if (k === 'r2' && !formasDeRunas([r]).some(f => f[0] === d.fo)) d.fo = ''; pinta(); };
    return h('div', null, [fichas(l, f(sabe), d[k], on), cero.length ? h('details', { class: 'sob-mas', open: cero.includes(d[k]) ? true : null }, [h('summary', { text: 'Sin puntuación' }), fichas(l, f(cero), d[k], on)]) : null]); };
  const usadas = () => (d.met === 'II' ? [d.r1, d.r2] : [d.r1]).filter(Boolean);
  /* la base hermética: las Formas del objetivo y, detrás, las de la runa del efecto */
  const formas = () => formasDeRunas(d.met === 'II' ? [d.r2, d.r1] : [d.r1]);
  const nivelHerm = () => { d.niv = d.base > 0 ? nivelDe(d.base, 4 + d.mags) : 0; };
  const suelta = () => { d.e = null; d.g = null; d.base = 0; d.niv = 0; };
  const listo = () => d.niv > 0 && (d.met !== 'II' || !!d.r2);
  const total = () => {
    const baja = Math.min(...usadas().map(x.runa)), t = x.car('Vitalidad') + baja + op.aura + op.malus, f = d.niv - t;
    const bono = d.g && d.g.niv == null && d.niv && G.bono[d.r1] ? 'Magnitud ' + Math.ceil(d.niv / 5) + ': ' + G.bono[d.r1](Math.ceil(d.niv / 5), d.niv) : '';
    pie.replaceChildren(h('p', { class: 'mp-num' }, [h('span', null, ['Nivel ', h('b', { text: d.niv ? String(d.niv) : '—' })]), h('span', null, ['Total ', h('b', { text: String(t) })]),
      d.niv ? h('span', { class: f > 20 ? 'mp-lejos' : '' }, f <= 0 ? 'Sale, salvo pifia' : [h('b', { text: String(f) }), ' en el dado sin Fatiga', f > 10 ? ', ' + (f - 10) + ' con ella' : ', con ella siempre']) : null].filter(Boolean)),
    h('p', { class: 'fh', text: 'Vitalidad ' + (sgn(x.car('Vitalidad')) || '0') + ' + la runa más baja ' + baja + ' + aura ' + (op.tapa ? '? (sin contar)' : sgn(op.aura) || '0') + (d.niv >= 30 ? ' · nivel 30 o más: puede dar Informidad' : '') }), bono ? h('p', { text: bono }) : '',
    op.puede ? h('p', { class: 'fh', text: 'Runas escritas: ' + (op.niveles + (d.niv || 0)) + ' niveles con esta. Acaba el aprendizaje con ' + NIVELES_APRENDIZ + '; más, en el laboratorio.' }) : '');
    usar.disabled = !listo();
  };
  const hermetica = () => {
    const F = formas(), cats = (guiaDe(d.tec, d.fo) || { cats: [] }).cats;
    const tarjeta = (c, e) => h('button', { type: 'button', class: 'mp-guia', role: 'radio', 'aria-checked': String(!!d.e && d.e.k === e.txt + c.nombre), onclick: () => {
      d.e = { k: e.txt + c.nombre, gen: e.num == null, t: (c.nombre ? c.nombre + ': ' : '') + (c.lead ? c.lead + ' ' : '') + e.txt }; d.base = e.num || 0; nivelHerm(); pinta(); } },
    [h('b', { text: e.num == null ? 'General' : String(nivelDe(e.num, 4 + d.mags)) }), h('span', null, [e.txt, e.num == null ? null : h('small', { text: 'base ' + e.num })])]);
    const lista = cats.map(c => { const E = c.entradas.filter(e => !e.ref); return E.length ? [c.nombre || c.lead ? h('p', { class: 'mp-cat', text: [c.nombre, c.lead].filter(Boolean).join(': ') }) : null].concat(E.map(e => tarjeta(c, e))) : []; }).flat().filter(Boolean);
    return [fichas('Forma', F.map(f => [f[0], f[0], f[1]]), d.fo, f => { d.fo = f; suelta(); pinta(); }),
      fichas('Técnica', ARTS_T.map(t => [t, t]), d.tec, t => { d.tec = t; suelta(); pinta(); }),
      h('div', { class: 'mp-g', role: 'radiogroup', 'aria-label': 'Efecto de ' + d.tec + ' ' + d.fo }, [h('span', { class: 'mp-l', text: d.tec + ' ' + d.fo + ': nivel con las +4 magnitudes' }),
        lista.length ? h('div', { class: 'mp-guias' }, lista) : h('p', { class: 'fh', text: 'No hay guía de ' + d.tec + ' ' + d.fo + '.' })]),
      d.e && d.e.gen ? fila([num('Nivel base', d.base, z => { d.base = Math.max(0, Math.floor(z)); nivelHerm(); total(); }, 1)]) : null,
      recuerda(mas('Más opciones', [num('Magnitudes de más (rituales…)', d.mags, z => { d.mags = Math.max(0, Math.floor(z)); clearTimeout(d.reloj); d.reloj = setTimeout(pinta, 500); nivelHerm(); total(); }, 0),
        num('Otra base', d.e ? 0 : d.base, z => { d.e = null; d.base = Math.max(0, Math.floor(z)); nivelHerm(); cuerpo.querySelectorAll('.mp-guia').forEach(b => b.setAttribute('aria-checked', 'false')); total(); }, 0)]))];
  };
  const recuerda = el => { el.open = !!d.abre; el.addEventListener('toggle', () => { d.abre = el.open; }); return el; };
  let vista = '';
  const pinta = () => {
    clearTimeout(d.reloj);
    const herm = d.met !== 'III' && d.modo === 'herm';
    if (herm && !formas().some(f => f[0] === d.fo)) { d.fo = formas()[0][0]; suelta(); }
    const caja = cuerpo.querySelector('.mp-guias'), clave = [herm, d.r1, d.fo, d.tec].join('|'), y = caja && vista === clave ? caja.scrollTop : 0;
    vista = clave;
    const efectos = (G.g[d.r1] || []).slice().sort((a, b) => (a.niv || 0) - (b.niv || 0));
    cuerpo.replaceChildren(...[
      fichas('Qué hace', METODOS, d.met, m => { d.met = m; if (m === 'III') suelta(); pinta(); }),
      runas(d.met === 'III' ? 'Runa del objetivo' : 'Runa del efecto', 'r1'),
      d.met === 'II' ? runas('Runa del objetivo', 'r2') : null,
      d.met === 'III' ? null : fichas('Efecto', [['runa', 'Guía de la runa'], ['herm', 'Base hermética', '+4 magnitudes']], d.modo, m => { d.modo = m; suelta(); pinta(); }),
      d.met === 'III' || herm ? null : h('div', { class: 'mp-guias', role: 'radiogroup', 'aria-label': 'Efecto' }, efectos.map(g => h('button', { type: 'button', class: 'mp-guia', role: 'radio', 'aria-checked': String(d.g === g), onclick: () => { d.g = g; d.niv = g.niv || Math.max(5, Math.ceil(x.runa(d.r1) / 5) * 5 + 5); pinta(); } },
        [h('b', { text: g.niv == null ? 'A elegir' : String(g.niv) }), h('span', { text: g.t })]))),
      ...(herm ? hermetica() : []),
      (!herm && d.g && d.g.niv == null) || d.met === 'III' ? fila([num('Nivel', d.niv, z => { d.niv = Math.max(0, Math.round(z)); total(); }, 1)]) : null,
      pie, fila([h('label', { class: 'sob-f mp-txt' }, [h('span', { text: 'Nombre' }), nombre])]), h('p', { class: 'fh', text: 'Regla: Magia Limítrofe (HMRE), pp. 140-151.' })].filter(Boolean));
    const cj = cuerpo.querySelector('.mp-guias');
    if (cj) cj.scrollTop = y;
    total();
  };
  const usar = h('button', { type: 'button', class: 'btn', disabled: true, onclick: () => {
    const n = nombre.value.trim();
    if (op.puede && !n) { toast('Ponle un nombre.'); nombre.focus(); return; }
    close();
    op.alUsar(n, { r1: d.r1, r2: d.met === 'II' ? d.r2 : '', met: d.met, niv: d.niv, ef: d.met === 'III' ? 'Crea una conexión arcana con el objetivo.' : d.g ? d.g.t : (d.e ? d.tec + ' ' + d.fo + ', base ' + d.base + '. ' + d.e.t : 'Efecto de ' + d.tec + ' ' + d.fo + ' con base hermética ' + d.base + '.') });
  } }, op.puede ? 'Guardar en la ficha' : 'Usar');
  const close = openModal('Diseñar runas', cuerpo, [usar, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  pinta();
}
