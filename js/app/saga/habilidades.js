/* Las Habilidades del libro (Reglas básicas, «Habilidades», pp. 102-110, las nuevas de El Tribunal de Iberia, pp. 310-311, y las de Faith & Flame: Ayuda del Santo, Magia Extática y el Mal de Ojo de las sorginak): la guía de cada una (descripción, tipo, especialidades sugeridas,
   Característica con que se usa, dificultades de las sobrenaturales, tabla de fluidez de los idiomas) y las reglas de uso:
   - una Habilidad con asterisco no se puede usar sin puntuación; sin asterisco se usa con 0 y 3 dados extra de pifia; con 1 px, con 0 y sin dados extra;
   - con especialidad, +1 a la puntuación en lo que cubre.
   Los datos están en data/habilidades.json (nombres del libro; «web» es el nombre con que la web guarda la Habilidad en las fichas). */
import { h } from '../base.js';
import { CHARS, claveHab, claveOficio, tkey } from './state.js';
import { auraNow, auraOculta, habLevel, numv, sgn } from './rules.js';
import { estres } from './combate.js';
import { openModal } from './core.js';
import { S } from './state.js';
import { anotaTirada } from './registrotiradas.js';

/* the short name of a book out of a «lib» text: what goes before the first «, «» or comma */
const LIB_ALIAS = { 'Art & Academe': 'Arte y Academia' };
const libCorto = lib => { const n = String(lib || '').split(/,\s*[«(]|,\s/)[0].replace(/\s*\(.*$/, '').trim(); return LIB_ALIAS[n] || n; };
const libros = x => [x.lib].concat((x.ampliaciones || []).map(a => a.lib)).filter(Boolean).map(libCorto);
const parrafos = t => String(t || '').split('\n').filter(Boolean).map(l => h('p', { text: l }));
let DATOS = null, INDICE = null;
async function cargar() {
  if (DATOS) return DATOS;
  const r = await fetch('data/habilidades.json');
  if (!r.ok) throw new Error('habilidades');
  DATOS = await r.json();
  INDICE = new Map();
  DATOS.hab.forEach(x => { INDICE.set(tkey(x.web), x); INDICE.set(tkey(x.n), x); });
  // a trade is found however it is written («Escriba», «Profesión: Escriba»)
  DATOS.hab.forEach(x => { const of = claveOficio(x.web) || claveOficio(x.n); if (of && !INDICE.has(of)) INDICE.set(of, x); });
  return DATOS;
}
/* the book's entry for an Ability of a sheet: by its name, or by its category («Idiomas vivos» → (Lenguaje)) */
function entradaDe(name, cat) {
  if (!DATOS) return null;
  const e = INDICE.get(tkey(name)) || INDICE.get(claveOficio(name));
  if (e) return e;
  const k = tkey(name);
  if (/^manufactura/.test(k) || cat === 'Manufacturas') return DATOS.hab.find(x => x.cat === 'Manufacturas') || null;
  if (/^profesion/.test(k)) return DATOS.hab.find(x => x.cat === 'Profesiones') || null;
  return DATOS.hab.find(x => x.cat && x.cat === cat) || null;
}
/* does the Ability have an asterisk (it cannot be used with no points)? by name or category */
const CAT_AST = ['Académicas', 'Sobrenaturales', 'Lenguas muertas', 'Idiomas vivos', 'Conocimientos de área', 'Conocimientos de Organización'];
function llevaAsterisco(name, cat) {
  const k = tkey(name);
  if (/^(cirugia|prestidigitacion)$/.test(k)) return true;
  if (cat === 'Arcanas') return !/^(penetracion|precision)$/.test(k);
  return CAT_AST.includes(cat);
}
/* what an Ability with no level may do: { ok, dados (extra botch dice), txt } */
function usoSinNivel(name, cat, xp) {
  if (numv(xp) > 0) return { ok: true, dados: 0, txt: 'Con alguna experiencia (aunque sea menos de 5 px) la usa con puntuación 0 y sin dados extra de pifia: tiene nociones básicas.' };
  if (llevaAsterisco(name, cat)) return { ok: false, dados: 0, txt: 'Tiene asterisco: sin ninguna experiencia no puede usarla.' };
  return { ok: true, dados: 3, txt: 'Sin experiencia la usa con puntuación 0 y 3 dados extra de pifia.' };
}
function fluidezDe(lv) { return DATOS ? (DATOS.fluidez.find(x => x[0] === Math.min(6, Math.max(0, lv))) || [0, ''])[1] : ''; }

const d10 = () => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % 10; };

/* ctx: { c: the sheet's totals (calc), car: the Characteristics, malus: wounds and fatigue (number), pj } */
function openHabilidad(name, ctx) {
  cargar().then(() => abre(name, ctx)).catch(() => abre(name, ctx));
}
function abre(name, ctx) {
  const c = ctx.c, hb = c && c.hab.find(x => claveHab(x.n) === claveHab(name)), cat = hb ? hb.cat : '';
  const e = entradaDe(name, cat);
  const lv = c ? habLevel(c, name) : 0, xp = hb ? hb.xp : 0, esp = hb && String(hb.esp || '').trim();
  const body = [];
  const ast = e ? e.ast : llevaAsterisco(name, cat);
  body.push(h('p', { class: 'fh', text: (e ? e.tipo + (ast ? ' · lleva asterisco (no se puede usar sin puntuación)' : '') : 'Habilidad que el libro no describe: es de la saga o de otra fuente.') + (e && e.web !== e.n && tkey(e.web) !== tkey(e.n) ? ' · en el libro: «' + e.n + '»' : '') }));
  if (e) parrafos(e.desc).forEach(p => body.push(p));
  const espAll = e ? e.esp.concat(...(e.ampliaciones || []).map(a => a.esp || [])).filter((t, i, v) => v.findIndex(u => tkey(u) === tkey(t)) === i) : [];
  if (espAll.length) body.push(h('p', { class: 'fh' }, [h('b', { text: 'Especialidades sugeridas: ' }), espAll.join(', ') + '. Con especialidad, la puntuación cuenta +1 en esa actividad.']));
  // the accelerated Abilities of Iberia: they advance like an Art (the sheet still counts them like an Ability)
  if (e && e.acel && DATOS && DATOS.aceleradas) body.push(h('details', { class: 'ef-bonos' }, [h('summary', { text: 'Habilidad acelerada: avanza como un Arte' }), h('p', { class: 'fh', text: DATOS.aceleradas }), h('p', { class: 'fh', text: 'En la ficha de la web su nivel se cuenta todavía con la tabla de las Habilidades: con la de las Artes, cada nivel cuesta tantos px como el nivel (1, 2, 3…), en lugar de 5 × el nivel.' })]));
  if (e && e.lib) body.push(h('p', { class: 'fh', text: 'Del libro ' + e.lib + '.' }));
  // what the other books add to it
  if (e && e.ampliaciones) e.ampliaciones.forEach(a => {
    const cuerpo = [];
    parrafos(a.desc).forEach(p => cuerpo.push(p));
    if (a.esp && a.esp.length) cuerpo.push(h('p', { class: 'fh' }, [h('b', { text: 'Especialidades: ' }), a.esp.join(', ') + '.']));
    if (a.df) cuerpo.push(h('ul', { class: 'ef-list' }, a.df.map(x => h('li', null, [x[0] + ': ', h('b', { text: String(x[1]) })]))));
    if (a.tabla) cuerpo.push(h('table', { class: 'tbl' }, [h('thead', null, h('tr', null, a.tabla.cab.map(t => h('th', { scope: 'col', text: t })))), h('tbody', null, a.tabla.filas.map(f => h('tr', null, f.map(t => h('td', { text: t })))))]));
    cuerpo.push(h('p', { class: 'fh', text: 'Del libro ' + a.lib + '.' }));
    body.push(h('details', { class: 'ef-bonos' }, [h('summary', { text: 'Ampliado en ' + libCorto(a.lib) }), ...cuerpo]));
  });
  if (e && e.car) body.push(h('p', { class: 'fh', text: 'Se tira con ' + e.car + '.' }));
  const uso = usoSinNivel(name, cat, xp);
  body.push(h('p', { class: 'ef-bonos' }, [h('b', { text: c ? 'Su nivel: ' + lv + (esp ? ' (especialidad: ' + esp + ')' : '') + '. ' : '' }), c && lv < 1 ? uso.txt : '']));
  // tables and difficulties of the book
  if (e && e.df) {
    body.push(h('h4', { text: 'Dificultades' }));
    const an = auraNow();
    body.push(h('ul', { class: 'ef-list' }, e.df.map(x => h('li', null, [x[0] + ': ', h('b', { text: String(x[1]) })]))));
    if (tkey(e.n) === 'sensibilidad-a-la-magia' && !auraOculta()) body.push(h('p', { class: 'fh', text: 'Con el aura de la escena (nivel ' + an.nivel + '): aura mágica ' + (12 - an.nivel) + '.' }));
  }
  if (e && e.tabla) {
    body.push(h('table', { class: 'tbl' }, [h('thead', null, h('tr', null, e.tabla.cab.map(t => h('th', { scope: 'col', text: t })))),
      h('tbody', null, e.tabla.filas.map(f => h('tr', null, f.map(t => h('td', { text: t })))))]));
  }
  if (e && e.idioma && DATOS) {
    const al = c ? habLevel(c, 'Artes Liberales') : 0;
    body.push(h('h4', { text: 'Fluidez' }));
    body.push(h('table', { class: 'tbl' }, [h('thead', null, h('tr', null, [h('th', { text: 'Puntos' }), h('th', { text: 'Qué sabes hacer' })])),
      h('tbody', null, DATOS.fluidez.map(f => h('tr', { class: f[0] === Math.min(6, lv) && c ? 'sel' : null }, [h('td', { text: String(f[0]) }), h('td', { text: f[1] })])))]));
    body.push(h('p', { class: 'fh', text: c ? 'Ahora: ' + fluidezDe(lv) + (al < 1 ? ' Sin Artes Liberales es analfabeto.' : ' Con Artes Liberales ' + al + ' lee y escribe ' + al + (al === 1 ? ' sistema' : ' sistemas') + ' de escritura (latino, griego, árabe…), si conoce una lengua que lo use.') : '' }));
  }
  if (c) body.push(roller(name, e, ctx, lv, uso, ast, !!esp));
  const close = openModal(e ? (tkey(e.web) === tkey(e.n) ? e.n : name) : name, body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* the roll: Characteristic + Ability (+1 specialty) + the extras, against a Difficulty if there is one */
function roller(name, e, ctx, lv, uso, ast, tieneEsp) {
  const car = ctx.car || {};
  const selCar = h('select', { 'aria-label': 'Característica' }, [h('option', { value: '', text: 'Sin Característica' })].concat(CHARS.map(n => h('option', { value: n, text: n + ' (' + sgn(numv(car[n])) + ')', selected: e && e.car === n ? true : null }))));
  const espC = h('input', { type: 'checkbox', 'aria-label': 'Con especialidad', checked: tieneEsp ? true : null });
  const malusC = h('input', { type: 'checkbox', 'aria-label': 'Aplicar el malus por heridas y fatiga', checked: ctx.malus ? true : null });
  const extra = h('input', { type: 'number', inputmode: 'numeric', placeholder: '0', style: 'width:5em', 'aria-label': 'Otros bonos' });
  const df = h('input', { type: 'number', inputmode: 'numeric', placeholder: '—', style: 'width:5em', 'aria-label': 'Factor de Dificultad' });
  const dfSel = e && e.df && e.df.some(x => typeof x[1] === 'number') ? h('select', { 'aria-label': 'Dificultades del libro', onchange: ev => { df.value = ev.target.value; } },
    [h('option', { value: '', text: 'Dificultad…' })].concat(e.df.filter(x => typeof x[1] === 'number').map(x => h('option', { value: String(x[1]), text: x[1] + ' · ' + x[0] })))) : null;
  const emb = e && tkey(e.n) === 'embaucar' ? h('input', { type: 'checkbox', 'aria-label': 'Comprende a la víctima' }) : null;
  const secreta = e && tkey(e.n) === 'don-de-gentes' ? h('input', { type: 'checkbox', 'aria-label': 'Tirada secreta' }) : null;
  const out = h('p', { class: 'fh', 'aria-live': 'polite' });
  const go = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar');
  if (!uso.ok) { go.disabled = true; out.textContent = 'No puede usarla: ' + uso.txt; }
  go.addEventListener('click', () => {
    const botch = uso.dados + 1;
    const sv = d10() || 10, d = e && e.dado === 'simple' ? { v: sv, txt: 'dado simple ' + sv, pifia: false } : estres(botch);
    const cv = selCar.value ? numv(car[selCar.value]) : 0, esp = espC.checked ? 1 : 0, mal = malusC.checked ? numv(ctx.malus) : 0, ex = numv(extra.value) + (emb && emb.checked ? 1 : 0);
    const tot = d.v + cv + lv + esp + mal + ex, ob = df.value === '' ? null : numv(df.value);
    const txt = d.pifia ? 'PIFIA (' + d.txt + ')' : 'Dado ' + d.txt + ' + ' + (selCar.value ? selCar.value + ' ' + sgn(cv) + ' + ' : '') + 'nivel ' + lv + (esp ? ' + 1 (especialidad)' : '') + (mal ? ' ' + sgn(mal) + ' (heridas y fatiga)' : '') + (ex ? ' ' + sgn(ex) : '') + ' = ' + tot + (ob != null ? ' contra ' + ob + ': ' + (tot >= ob ? 'lo consigue' + (tot - ob >= 3 ? ' (por ' + (tot - ob) + ')' : '') : 'no llega') : '') + '.';
    const quien = ctx.id || Object.keys(S.pj || {}).find(k => ctx.pj && (S.pj[k] === ctx.pj || S.pj[k].nombre === ctx.pj.nombre));
    anotaTirada({ n: name + (selCar.value ? ' + ' + selCar.value : ''), pj: quien, tipo: e && e.dado === 'simple' ? 'simple' : 'estres', d: d, total: tot, mod: tot - d.v, fd: ob, exito: ob == null ? null : !d.pifia && tot >= ob, oculta: secreta && secreta.checked ? true : undefined });
    if (secreta && secreta.checked) {
      out.replaceChildren(h('button', { type: 'button', class: 'btn ghost', onclick: () => { out.textContent = 'Resultado secreto (solo para el narrador): ' + txt; } }, 'Mostrar el resultado (tirada secreta)'));
    } else out.textContent = txt;
  });
  const fila = [h('label', { class: 'fh' }, [selCar]), h('label', { class: 'fh chk' }, [espC, ' especialidad']), ctx.malus ? h('label', { class: 'fh chk' }, [malusC, ' malus ' + sgn(ctx.malus)]) : null,
    h('label', { class: 'fh' }, ['Otros ', extra]), h('label', { class: 'fh' }, ['Dificultad ', df]), dfSel, emb ? h('label', { class: 'fh chk' }, [emb, ' comprende a la víctima (+1)']) : null, secreta ? h('label', { class: 'fh chk' }, [secreta, ' tirada secreta']) : null, go];
  return h('div', { class: 'ef-bonos' }, [h('h4', { text: 'Tirar' }), h('div', { class: 'fld-row' }, fila.filter(Boolean)), out]);
}

/* the guide: every Ability of the book, filtered by type and by what is typed */
function openGuiaHabilidades(ctx) {
  cargar().then(draw).catch(() => draw());
  function draw() {
    if (!DATOS) return;
    let tipo = '', q = '', libro = '';
    const lista = h('div', { class: 'guia-hab' });
    const pinta = () => {
      lista.replaceChildren();
      DATOS.hab.filter(x => (!tipo || x.tipo === tipo) && (!libro || libros(x).includes(libro)) && (!q || tkey(x.n + ' ' + x.web + ' ' + x.desc + ' ' + (x.ampliaciones || []).map(a => a.desc || '').join(' ')).includes(tkey(q)))).forEach(x => {
        const hb = ctx && ctx.c ? ctx.c.hab.find(y => claveHab(y.n) === claveHab(x.web)) : null;
        lista.appendChild(h('button', { type: 'button', class: 'lnk', style: 'display:block', onclick: () => abre(x.web, ctx || {}) }, x.n + (x.ast ? '*' : '') + ' · ' + x.tipo + (x.acel ? ' (acelerada)' : '') + (x.lib ? ' · ' + libCorto(x.lib) : '') + (x.ampliaciones ? ' (ampliada)' : '') + (hb ? ' · nivel ' + habLevel(ctx.c, x.web) : '')));
      });
      if (!lista.childNodes.length) lista.appendChild(h('p', { class: 'fh', text: 'Ninguna coincide.' }));
    };
    const sel = h('select', { 'aria-label': 'Tipo', onchange: ev => { tipo = ev.target.value; pinta(); } }, [h('option', { value: '', text: 'Todos los tipos' })].concat(['Académica', 'Arcana', 'General', 'Marcial', 'Sobrenatural'].map(t => h('option', { value: t, text: t }))));
    const nombresLib = [...new Set(DATOS.hab.flatMap(libros))].sort((a, b) => a.localeCompare(b, 'es'));
    const selLib = h('select', { 'aria-label': 'Libro', onchange: ev => { libro = ev.target.value; pinta(); } }, [h('option', { value: '', text: 'Todos los libros' })].concat(nombresLib.map(t => h('option', { value: t, text: t }))));
    const busca = h('input', { type: 'search', placeholder: 'Buscar…', 'aria-label': 'Buscar una Habilidad', oninput: ev => { q = ev.target.value; pinta(); } });
    pinta();
    const close = openModal('Guía de Habilidades', [h('p', { class: 'fh', text: 'El asterisco (*) marca las que no se pueden usar sin puntuación. Sin asterisco se usan con 0 y 3 dados extra de pifia; con 1 px, con 0 y sin dados extra.' }), h('div', { class: 'fld-row' }, [sel, selLib, busca]), lista],
      [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  }
}
/* the small button by an Ability of the sheet */
const botonInfo = (x, ctx) => h('button', { type: 'button', class: 'esp-btn', 'aria-label': 'Qué es ' + x.n, title: 'Qué es, cómo se usa y tirar', onclick: () => openHabilidad(x.n, ctx) }, '?');

export { botonInfo, cargar, entradaDe, fluidezDe, llevaAsterisco, openGuiaHabilidades, openHabilidad, usoSinNivel };
