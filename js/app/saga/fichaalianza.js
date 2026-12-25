/* Lo que la ficha de la alianza (alianza.js, viewFicha) enseña además de la cabecera, al nivel del editor (creadoralianza.js): los avisos de
   cada parte (con el botón que abre el editor en esa pestaña) y, cada una en su pestaña de la ficha, los laboratorios, las fuentes de ingresos
   (con el gráfico del dinero), las fuentes de vis y los hechizos permanentes (con el gráfico del vis), la biblioteca y la armería. Las listas se pueden
   buscar, ordenar y filtrar (filtros.js). Todo recibe la ficha del momento (fichaDe) y devuelve nodos; no guarda nada.
   o: { AJ, id, can, propia, niv, pres, balance(vt), abre(pestaña) } */
import { ABBR, artOf, artVar, h } from '../base.js';
import { S } from './state.js';
import { ARM_CLASES, claseArm, esMagico, numv, quedaArm, visAnual } from './rules.js';
import { pcFila } from './pcedit.js';
import { lista } from './filtros.js';
import { avisosDe, ROLES_VT } from './reglasalianza.js';
import { nodosDinero, nodosVis } from './graficasalianza.js';
import { magnitudDe, permanentes, visPermanentes } from './aegis.js';
import { miniatura, miniFila, retratoDe } from './imagenes.js';

const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
// the symbol of an Art (Technique or Form), as in the vis panels
const simbolo = a => (artOf(a) ? h('span', { class: 'art-ic art-' + ABBR[artOf(a)].toLowerCase(), style: 'color:' + artVar(artOf(a)), 'aria-hidden': 'true', title: artOf(a) }) : null);
const abreEn = (o, pestana) => (o.can ? h('button', { type: 'button', class: 'lnk cov-edita', title: 'Abre el editor de la alianza en «' + pestana + '»', onclick: () => o.abre(pestana) }, 'Editar «' + pestana + '»') : null);
const titulo = (t, o, pestana) => h('h2', { class: 'sheet-h hoja-h' }, [t, abreEn(o, pestana) ? document.createTextNode(' ') : null, abreEn(o, pestana)].filter(Boolean));

// the warnings of every part, with the button that goes to the tab that mends them (only the master sees them)
function avisosNodos(f, o, extra) {
  let L = [];
  // (the master sees all of them; the players, only the rules that the sheet breaks: extra)
  if (o.can) { try { L = avisosDe(f, { propia: o.propia, balance: o.balance, niv: o.niv, pres: o.pres }); } catch (e) { console.error(e); } }
  L = L.concat(extra || []);
  if (!L.length) return null;
  const nota = { error: '✖', ok: '✔', aviso: '!' };
  return h('div', { class: 'cov-avisos' }, L.map(a => h('div', { class: 'cov-aviso cv-' + a.n, role: 'status' }, [h('span', { class: 'cv-ico', 'aria-hidden': 'true', text: nota[a.n] || '!' }),
    h('div', null, [h('b', { text: a.tit }), h('p', { text: a.txt })]),
    a.n === 'ok' || !a.sec || !o.can ? null : h('button', { type: 'button', class: 'btn ghost', onclick: () => o.abre(a.sec) }, 'Arreglar en «' + a.sec + '»')])));
}

const GRUPOS = [['consejo', 'Magos'], ['companeros', 'Compañeros'], ['turba', 'Grogs'], ['animales', 'Seres mágicos']];
const ROL = { turba: 'Guerrero', sirvientes: 'Sirviente', transportistas: 'Transportista', jornaleros: 'Jornalero', especialistas: 'Especialista', artesanos: 'Especialista' };
const enGrupo = (k, p) => (k === 'turba' ? !!ROL[p.g] : k === 'consejo' ? p.g === 'consejo' || p.g === 'aprendices' : p.g === k);
function personajes(f, o) {
  const P = (f.hab || {}).personas || [];
  if (!P.length) return [];
  const cards = GRUPOS.map(([k, t]) => {
    const gente = P.filter(p => p && enGrupo(k, p) && String(p.n || '').trim());
    if (!gente.length) return null;
    const fl = lista([{ k: 'Nombre', t: 'texto' }, { k: 'Rol', t: 'lista' }, { k: 'Ocupación', t: 'lista' }, { k: 'Función', t: 'lista' }], { tag: 'ul', cls: 'cov-pj-l' });
    fl.pon(gente.map(p => {
      const rol = k === 'turba' ? ROL[p.g] : k === 'companeros' && p.rol ? ROL[p.rol] || '' : '', fn = p.vtRol && ROLES_VT[p.vtRol] ? ROLES_VT[p.vtRol][0] : '';
      const ocu = String(p.ocu || '').replace(/^Magus de /, '');
      return { v: { Nombre: p.n, Rol: rol, Ocupación: /^(Magus|Compañero|Grog|Animal mágico)$/.test(ocu) ? '' : ocu, Función: fn },
        el: h('li', null, [h('span', { class: 'cov-pj-nom' }, [retratoDe(p, 'img-xs'), p.pj && S.pj[p.pj] ? h('a', { href: '#pj--' + p.pj, text: p.n }) : document.createTextNode(p.n),
          ocu && !/^(Magus|Compañero|Grog|Animal mágico)$/.test(ocu) ? h('span', { class: 'fh', text: ' · ' + ocu }) : null]),
          rol ? h('span', { class: 'fh', text: rol }) : null, fn ? h('span', { class: 'cov-fn-tag', text: fn }) : null].filter(Boolean)) };
    }), 'Ninguno.');
    return h('div', { class: 'cov-pj' }, [h('h3', null, [t, h('span', { class: 'cov-pj-n', text: String(gente.length) })]), fl.el]);
  }).filter(Boolean);
  return [titulo('Habitantes', o, 'Habitantes'), h('div', { class: 'cov-pjs' }, cards)];
}

function laboratorios(f, o) {
  const rs = (o.propia ? f.pc : []).filter(r => /^(lab|sinlab):/.test(String(r[3] || '')));
  if (!rs.length) return [];
  const fl = lista([{ k: 'Nombre', t: 'texto' }, { k: 'Puntos', t: 'num' }]);
  fl.pon(rs.map(r => { const x = pcFila(r); return { v: { Nombre: String(r[1] || ''), Puntos: x.pts }, el: h('div', { class: 'rp-row sc' }, [h('span', { class: 'rp-lig', text: String(r[1] || '') }), h('span', { class: 'rp-ptx', text: plural(x.pts, 'punto', 'puntos') })]) }; }), 'Ninguno.');
  return [titulo('Laboratorios', o, 'Construcciones'), fl.el, h('p', { class: 'fh', text: 'Los laboratorios de más de la alianza cuestan Puntos de Construcción; cada magus ya tiene uno estándar sin coste.' })];
}

function fuentesIngresos(f, o) {
  const I = (f.fin || {}).fuentes || [], out = [];
  if (I.length) {
    const fl = lista([{ k: 'Nombre', t: 'texto' }, { k: 'Tipo', t: 'lista' }, { k: 'Libras', t: 'num' }]);
    fl.pon(I.map(x => ({ v: { Nombre: x.n, Tipo: x.tipo, Libras: numv(x.libras) || 0 }, el: h('div', { class: 'rp-row sc' }, [h('span', { class: 'rp-lig', text: [x.n, x.tipo].filter(Boolean).join(' · ') + (x.det ? ' (' + x.det + ')' : '') }), h('span', { class: 'rp-ptx', text: plural(numv(x.libras) || 0, 'libra', 'libras') + ' al año' })]) })), 'Ninguna.');
    out.push(titulo('Fuentes de ingresos', o, 'Tesorería'), fl.el, h('p', { class: 'fh', text: 'Ingresan ' + plural(I.reduce((t, x) => t + (numv(x.libras) || 0), 0), 'libra', 'libras') + ' al año.' }));
  }
  if (I.length || (f.hab && f.hab.personas && f.hab.personas.length)) out.push(h('div', { class: 'cov-graf' }, nodosDinero(f)));
  return out;
}

function fuentesVis(f, o) {
  const V = (f.fin || {}).visf || [], out = [];
  if (V.length) {
    const fl = lista([{ k: 'Nombre', t: 'texto' }, { k: 'Arte', t: 'lista' }, { k: 'Peones', t: 'num' }]);
    fl.pon(V.map(x => { const p = visAnual(x, f.fin); return { v: { Nombre: x.n, Arte: x.arte, Peones: p }, el: h('div', { class: 'rp-row sc' }, [simbolo(x.arte), h('span', { class: 'rp-lig', text: x.n || 'Fuente de vis' }), h('span', { class: 'rp-ptx', text: plural(p, 'peón', 'peones') + ' al año' })].filter(Boolean)) }; }), 'Ninguna.');
    out.push(titulo('Fuentes de vis', o, 'Sobrenatural'), fl.el);
  }
  return out.concat(permanentesNodos(f, o), V.length ? [h('div', { class: 'cov-graf' }, nodosVis(f, o.propia))] : []);
}

// the Aegis of the Covenant and the other permanent spells, with the vis they take every year
function permanentesNodos(f, o) {
  if (!o.propia) return [];
  const L = permanentes(f);
  if (!L.length) return [];
  const fl = lista([{ k: 'Nombre', t: 'texto' }, { k: 'Nivel', t: 'num' }, { k: 'Técnica', t: 'lista' }, { k: 'Forma', t: 'lista' }, { k: 'Peones', t: 'num' }]);
  fl.pon(L.map(s => ({ v: { Nombre: s.n, Nivel: s.nivel, Técnica: artOf(s.tec) ? s.tec : '', Forma: artOf(s.forma) ? s.forma : '', Peones: magnitudDe(s.nivel) },
    el: h('div', { class: 'rp-row sc' }, [simbolo(s.tec), simbolo(s.forma), h('span', { class: 'rp-lig', text: s.n + ' · nivel ' + s.nivel }), h('span', { class: 'rp-ptx', text: plural(magnitudDe(s.nivel), 'peón', 'peones') + ' de vis al año' })].filter(Boolean)) })), 'Ninguno.');
  return [titulo('Hechizos permanentes', o, 'Sobrenatural'), fl.el, h('p', { class: 'fh', text: 'En total, ' + plural(visPermanentes(f), 'peón', 'peones') + ' de vis al año.' })];
}

// the library of the covenant: summae, tractatus and laboratory texts with what they teach, their level and their quality
const C_N = { k: 'Nombre', t: 'texto' }, C_P = { k: 'Puntos', t: 'num' }, C_NIV = { k: 'Nivel', t: 'num' }, C_AUT = { k: 'Autor', t: 'lista' };
const C_TEMA = { k: 'Tema', l: 'Arte o habilidad', t: 'lista' }, C_CAL = { k: 'Calidad', t: 'num' };
function biblioteca(f, o) {
  if (!o.propia) return [];
  const ctx = { imgs: f.imgs || {}, rec: {} }, S1 = [], T1 = [], X1 = [];
  (f.pc || []).forEach(r => {
    const cat = String(r[0] || '').trim(), ref = String(r[3] || '');
    if (cat !== 'Biblioteca' && cat !== 'Textos de laboratorio') return;
    const x = pcFila(r);
    // a row as the editor draws it: its picture (the book's, the text's or the one of its kind), what it is and what it costs; the books go to their page
    const fila = (v, simb, sub) => ({ v: Object.assign({ Nombre: x.texto, Puntos: x.coste != null ? x.coste : x.pts }, v), el: h('div', { class: 'rp-row sc con-img' }, [miniFila(r, ctx, 'img-s'),
      h('span', { class: 'rp-lig' }, [simb, simb ? document.createTextNode(' ') : null, x.href && !x.falta ? h('a', { href: x.href, text: x.texto }) : document.createTextNode(x.falta ? 'Ya no existe: ' + (r[1] || cat) : x.texto), sub ? h('span', { class: 'fh', text: ' · ' + sub }) : null].filter(Boolean)),
      h('span', { class: 'rp-ptx', text: x.coste != null ? 'no cuesta puntos' : plural(x.pts, 'punto', 'puntos') })].filter(Boolean)) });
    if (x.libro) { const b = x.libro, e = fila({ Tema: b.tema, Nivel: b.nivel, Calidad: b.calidad, Autor: b.autor }, simbolo(b.tema), [b.tema, b.nivel ? 'nivel ' + b.nivel : '', b.calidad ? 'calidad ' + b.calidad : '', b.autor ? 'de ' + b.autor : ''].filter(Boolean).join(', ')); (b.tipo === 'Tractatus' ? T1 : S1).push(e); }
    else if (ref.indexOf('textos:') === 0) { const t = (S.tx || {})[ref.slice(7)] || {}; X1.push(fila({ Técnica: t.tec, Forma: t.forma, Nivel: t.nivel }, h('span', null, [simbolo(t.tec), simbolo(t.forma)].filter(Boolean)), t.nivel ? 'nivel ' + t.nivel : '')); }
    else (cat === 'Biblioteca' ? S1 : X1).push(fila({}, null, ''));
  });
  const caja = (t, L, cols) => {
    const fl = lista(cols);
    fl.pon(L, 'Ninguno todavía.');
    const pts = L.reduce((n, i) => n + (numv(i.v.Puntos) || 0), 0);
    return h('div', { class: 'cov-pj' }, [h('h3', null, [t, h('span', { class: 'cov-pj-n', text: String(L.length) })]), L.length ? h('p', { class: 'fh', text: plural(pts, 'punto', 'puntos') + ' de Construcción' }) : null, fl.el,
      o.can ? h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', title: 'Abre el editor en «Biblioteca»: allí se crean, se asignan de la web o salen al azar', onclick: () => o.abre('Biblioteca') }, 'Añadir…')) : null].filter(Boolean));
  };
  const cs = [caja('Summae', S1, [C_N, C_TEMA, C_NIV, C_CAL, C_AUT, C_P]), caja('Tractatus', T1, [C_N, C_TEMA, C_CAL, C_AUT, C_P]), caja('Textos de laboratorio', X1, [C_N, { k: 'Técnica', t: 'lista' }, { k: 'Forma', t: 'lista' }, C_NIV, C_P])];
  return S1.length + T1.length + X1.length || o.can ? [titulo('Biblioteca', o, 'Biblioteca'), h('div', { class: 'cov-cats' }, cs)] : [];
}

/* the armoury of the saga's covenant (armeria/{id}), live: all it holds, by kind, with who carries it; an enchanted item says too what it
   costs in the Build Points, if it is in them. The rows of enchanted items written by hand, or whose item is gone, go with them */
function armeria(f, o) {
  if (!o.propia) return [];
  const filas = (f.pc || []).filter(r => String(r[0] || '').trim() === 'Objetos encantados'), deFila = {}, sueltas = [];
  filas.forEach(r => { const id = /^armeria:/.test(String(r[3] || '')) ? String(r[3]).slice(8) : ''; if (id && S.arm[id]) deFila[id] = pcFila(r); else sueltas.push(r); });
  const L = {};
  ARM_CLASES.forEach(c => { L[c[0]] = []; });
  const fila = (v, img, nom, sub, pts) => ({ v: v, el: h('div', { class: 'rp-row sc con-img' }, [img, h('span', { class: 'rp-lig' }, [nom, sub ? h('span', { class: 'fh', text: ' · ' + sub }) : null].filter(Boolean)), pts ? h('span', { class: 'rp-ptx', text: pts }) : null].filter(Boolean)) });
  const ptx = x => (x.coste != null ? 'no cuesta puntos' : plural(x.pts, 'punto', 'puntos'));
  Object.keys(S.arm || {}).map(id => [id, S.arm[id]]).filter(([, x]) => x && x.n && quedaArm(x)).sort((a, b) => String(a[1].n).localeCompare(String(b[1].n), 'es')).forEach(([id, x]) => {
    const n = x.cant === '' || x.cant == null ? 1 : numv(x.cant), p = deFila[id], magico = esMagico(x), cl = claseArm(x)[0];
    L[cl].push(fila({ Nombre: x.n, Tipo: x.tipo || 'Otro', Cantidad: n, Lleva: x.donde || '', Puntos: p ? p.pts : '' }, miniatura(x.img, magico ? 'objeto' : 'otros', 'img-s', ''),
      h('a', { href: '#armeria--' + cl, text: x.n }), [magico ? (numv(x.nivel) ? 'efectos de nivel ' + numv(x.nivel) : '') : x.tipo || '', n === 1 ? '' : '× ' + n, x.donde || ''].filter(Boolean).join(', '), p ? ptx(p) : ''));
  });
  sueltas.forEach(r => { const x = pcFila(r), nom = x.falta ? 'Ya no existe: ' + (r[1] || 'objeto encantado') : x.texto || 'Objeto encantado';
    L.objetos.push(fila({ Nombre: nom, Tipo: 'Objeto mágico', Puntos: x.pts }, miniFila(r, { imgs: f.imgs || {}, rec: {} }, 'img-s'), document.createTextNode(nom), x.falta ? '' : 'sin enlazar a la armería', ptx(x))); });
  const COLS = [{ k: 'Nombre', t: 'texto' }, { k: 'Tipo', t: 'lista' }, { k: 'Cantidad', t: 'num' }, { k: 'Lleva', l: 'Quién lo lleva', t: 'lista' }];
  const cs = ARM_CLASES.map(([k, t, tipos]) => {
    const enc = k === 'objetos', mag = !!tipos && k !== 'conexiones', fl = lista(mag ? COLS.filter(c => c.k !== 'Tipo').concat([{ k: 'Puntos', t: 'num' }]) : COLS);
    fl.pon(L[k], 'Ninguno todavía.');
    const pts = L[k].reduce((n, i) => n + (numv(i.v.Puntos) || 0), 0);
    return h('div', { class: 'cov-pj' }, [h('h3', null, [t, h('span', { class: 'cov-pj-n', text: String(L[k].length) })]), pts ? h('p', { class: 'fh', text: plural(pts, 'punto', 'puntos') + ' de Construcción' }) : null, fl.el,
      o.can ? h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', title: enc ? 'Abre el editor en «Sobrenatural»: allí se crean, se asignan de la armería o salen al azar' : 'Lo guarda en la armería de la alianza',
        onclick: () => (enc ? o.abre('Sobrenatural') : import('./armeria.js').then(m => m.openArmEditor(null, { tipo: tipos ? tipos[0] : 'Arma' }))) }, 'Añadir…')) : null].filter(Boolean));
  });
  if (!Object.values(L).some(x => x.length) && !o.can) return [];
  return [h('h2', { class: 'sheet-h hoja-h', text: 'Armería' }), h('p', { class: 'fh' }, h('a', { href: '#armeria', text: 'Abrir la armería' })), h('div', { class: 'cov-cats' }, cs)];
}

// a gallery of cards that can be searched, sorted and filtered: items [{ card, v }]
function galeriaFiltrada(items, cols) {
  const fl = lista(cols, { cls: 'img-gal' });
  fl.pon(items.map(i => ({ el: i.card, v: i.v })), 'Ninguno.');
  return fl.el;
}


// «Sobrenatural»: the vis as in the editor (figures, verdict and pies), and the sources and the permanent spells as cards with their count
const tarjeta = (t, n, lista) => h('div', { class: 'cov-pj' }, [h('h3', null, [t, h('span', { class: 'cov-pj-n', text: String(n) })]), lista]);
function graficoVis(f, o) {
  const fin = f.fin || {};
  if (!(fin.visf || []).length && !ROOT_RESERVA(f, o)) return null;
  return h('div', { class: 'cov-graf' }, nodosVis(f, o.propia));
}
const ROOT_RESERVA = (f, o) => (o.propia ? true : Object.values(f.visres || {}).some(v => numv(v) > 0));
function tarjetasVis(f, o) {
  const V = (f.fin || {}).visf || [], out = [];
  const fl = lista([{ k: 'Nombre', t: 'texto' }, { k: 'Arte', t: 'lista' }, { k: 'Peones', t: 'num' }]);
  fl.pon(V.map(x => { const p = visAnual(x, f.fin); return { v: { Nombre: x.n, Arte: x.arte, Peones: p }, el: h('div', { class: 'rp-row sc' }, [simbolo(x.arte), h('span', { class: 'rp-lig', text: x.n || 'Fuente de vis' }), h('span', { class: 'rp-ptx', text: plural(p, 'peón', 'peones') + ' al año' })].filter(Boolean)) }; }), 'Ninguna.');
  out.push(tarjeta('Fuentes de vis', V.length, fl.el));
  const perm = o.propia ? permanentes(f) : [];
  if (perm.length) {
    const fp = lista([{ k: 'Nombre', t: 'texto' }, { k: 'Nivel', t: 'num' }, { k: 'Peones', t: 'num' }]);
    fp.pon(perm.map(s => ({ v: { Nombre: s.n, Nivel: s.nivel, Peones: magnitudDe(s.nivel) }, el: h('div', { class: 'rp-row sc' }, [simbolo(s.tec), simbolo(s.forma), h('span', { class: 'rp-lig', text: s.n + ' · nivel ' + s.nivel }), h('span', { class: 'rp-ptx', text: plural(magnitudDe(s.nivel), 'peón', 'peones') + ' al año' })].filter(Boolean)) })), 'Ninguno.');
    out.push(tarjeta('Hechizos permanentes', perm.length, fp.el));
  }
  return h('div', { class: 'cov-cats' }, out);
}

export { armeria, avisosNodos, galeriaFiltrada, personajes, laboratorios, fuentesIngresos, fuentesVis, biblioteca, graficoVis, tarjetasVis, permanentesNodos };
