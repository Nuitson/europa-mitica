/* El trabajo de laboratorio de una estación (avance/{id}.lab): aprender hechizos de textos, inventar un hechizo, descifrar
   las notas de otro mago y traducir textos al latín (ArM5 p. 151–161), con los textos de la biblioteca de la saga
   (library.js). La página calcula el Total de Laboratorio y avisa de lo que no cumple las reglas, sin impedir guardar.
   Al guardar, lo aprendido o inventado pasa a la ficha (hechizos con est: la estación); lo que la estación hace en la
   biblioteca (agotar, traducir, el texto de lo inventado) lo calcula library.js a partir de ella. Borrar o cambiar la
   estación lo deshace. */
import { selectorTextos } from './tarjetalibro.js';
import { ARTS_F, ARTS_T, artOf, h, norm } from '../base.js';
import { S, tkey } from './state.js';
import { canWrite, clone, entriesOf, focoVd, habLevel, labTotal, labTxt, numv, pjCar, sagaAura, skey } from './rules.js';
import { datalist, field, inp, localPut, sel, stamp } from './core.js';
import { cifrasDe, first, hasUsed, ownNotes, tefo, txLabel, txList, txProblems } from './library.js';
import { hechCat } from '../info.js';
import { simple, tiraExtraordinaria } from './labasist.js';
import { ininterrumpida } from './actosbase.js';
import { anotaInformidad } from './informidad.js';
import { chipsTefo, conDescripcion, filtroArtes, ocultaDescripcion } from './hechizotip.js';
import { MEZCLA_TXT, artesMenores, barraNiveles, clave, matrizLab, mezclaArtes } from './matrizlab.js';

const LAB_KIND = { 'Laboratorio: extraer vis': 'extraer', 'Laboratorio: aprender de textos': 'aprender', 'Laboratorio: inventar un hechizo': 'inventar', 'Laboratorio: descifrar un texto': 'descifrar', 'Traducir textos de laboratorio': 'traducir' };
const POR_LATIN = 20; // levels of lab text translated per point of Latin in a season (ArM5 p. 161)
// base, comp, desc, etq: what the spell generator designs (a project of the magus, saga/proyectos.js) goes on to the sheet
const SPELL_KEYS = ['n', 'tec', 'forma', 'nivel', 'alc', 'dur', 'obj', 'cat', 'ritual', 'base', 'comp', 'desc', 'etq'];
const spellOf = t => { const s = {}; SPELL_KEYS.forEach(k => { if (t[k] != null && t[k] !== '' && t[k] !== false) s[k] = t[k]; }); s.nivel = numv(s.nivel); return s; };
const warnList = l => l.length ? h('ul', { class: 'lab-warn' }, l.map(t => h('li', { text: t }))) : null;
const okLine = t => h('p', { class: 'lab-ok', text: t });
const BLANK = () => ({ n: '', tec: '', forma: '', nivel: '', alc: '', dur: '', obj: '' });

/* the panel inside the season's editor. pj: the sheet; base: calc() without this season; origId: the entry being edited (or
   null); pre: for a new entry, what it starts from ({ proyecto }: the magus's project to invent, objetivos.js).
   Returns { box, draw(kind), collect() → { lab, add } or { error } } */
function labPanel(pjId, pj, base, origId, pre, hasta) {
  const ex = origId ? S.av[origId] : null;
  const prev = ex && ex.lab ? clone(ex.lab) : null;
  const w = { textos: [], mod: '', proyecto: '', texto: '', hechizo: BLANK(), q: '' };
  if (prev) {
    w.mod = prev.mod || '';
    w.foco = !!prev.foco;
    if (prev.exp) w.exp = clone(prev.exp);
    if (prev.tipo === 'aprender') w.textos = (prev.textos || []).slice();
    if (prev.tipo === 'traducir') w.textos = (prev.textos || []).map(x => x.id || x);
    if (prev.tipo === 'inventar') { w.proyecto = prev.proyecto || ''; w.hechizo = Object.assign(BLANK(), prev.hechizo || {}); }
    if (prev.tipo === 'descifrar') w.texto = prev.texto || '';
  } else if (pre) {
    // what an objective's proposal brings (objetivos.js, usa): its project, the spell to invent and the library text to learn it from
    if (pre.proyecto) w.proyecto = pre.proyecto;
    if (pre.hechizo) w.hechizo = Object.assign(BLANK(), pre.hechizo);
    if (Array.isArray(pre.textos)) w.textos = pre.textos.slice();
    if (pre.texto) w.texto = pre.texto;
  }
  // the library as it was before this season
  const lib = txList(origId, true, pjId, hasta), byId = new Map(lib.map(t => [t._id, t]));
  const cif = cifrasDe(pjId, origId, hasta);
  // (the spells of the earlier seasons that still wait on their entries, «dif», count as known: they will be on the sheet)
  const spells = new Set((pj.hechizos || []).filter(s => !(origId && s.est === origId)).map(s => tkey(s.n)));
  entriesOf(pjId).filter(e => e._id !== origId && Array.isArray(e.dif) && (hasta == null || skey(Number(e.anio), Number(e.est)) < hasta)).forEach(e => e.dif.forEach(s => spells.add(tkey(s.n))));
  const known = t => spells.has(tkey(t.n)) || hasUsed(pj, t);
  const ajeno = t => !(t.autor && first(t.autor) === first(pj.nombre));
  const problems = t => txProblems(pj, t, base, cif, habLevel);
  const others = entriesOf(pjId).filter(e => e._id !== origId && (hasta == null || skey(Number(e.anio), Number(e.est)) < hasta));
  const box = h('div', { class: 'lab-box' });
  let kind = '';
  const cont = () => (hasta == null ? 0 : ininterrumpida(pjId, Math.floor(hasta / 10), hasta % 10, w.proyecto));   // (nueva regla oficial)
  const modIn = () => field('Otros bonos al Total de Laboratorio', inp(w.mod, v => { w.mod = v; upd(); alMod(); }, { type: 'number', step: '1', inputmode: 'numeric', placeholder: '0' }), 'Calidad del laboratorio, familiar, especialidad de Teoría Mágica, hechizos parecidos…');
  const sum = h('div', { class: 'lab-sum', 'aria-live': 'polite' });
  let upd = () => {};
  // what the panel warns of keeps the entry from being saved (the one note that is not a requirement is left out)
  let bloq = [];
  const aviso = av => { bloq = av.filter(t => !/copia con errores/.test(t)); return warnList(av); };
  // las rutinas poco frecuentes de la estación (rutinas.js): su bono, o lo que resta dejar la Estimulada, y las horas de menos
  const rx = { bono: 0, horas: 0 };

  /* a searchable list of texts with a checkbox each; extra(t): the notes for one text */
  let redraw = () => {}, alMod = () => {};
  function textList(L, extra, pasa) {
    const list = h('div', { class: 'lab-list' });
    const draw = () => {
      ocultaDescripcion();
      list.innerHTML = '';
      const q = norm(w.q);
      // the ticked ones first, then the rest that match the search
      const shown = L.filter(t => w.textos.includes(t._id)).concat(L.filter(t => !w.textos.includes(t._id) && (!pasa || pasa(t)) && (!q || norm([t.n, tefo(t), t.autor, t.idioma, t.prop].join(' ')).includes(q))));
      if (!shown.length) list.appendChild(h('p', { class: 'fh', text: 'Ningún texto coincide con la búsqueda o los filtros.' }));
      shown.forEach(t => {
        const x = extra(t);
        list.appendChild(conDescripcion(h('label', { class: 'lab-it' + (x.length ? ' warn' : '') }, [
          h('input', { type: 'checkbox', checked: w.textos.includes(t._id) ? true : null, onchange: ev => { w.textos = w.textos.filter(id => id !== t._id); if (ev.target.checked) w.textos.push(t._id); draw(); upd(); } }),
          h('span', null, [h('span', { class: 'hz-n' }, [h('b', { text: t.n || 'Sin nombre' }), chipsTefo(t), h('span', { class: 'info-lv', text: 'nivel ' + (t.nivel || '?') })]), h('small', { text: [t.cifra ? (ownNotes(pj, t) ? 'sus notas cifradas' : 'notas cifradas de ' + t.cifra) : (t.idioma || 'Latín'), t.autor, t.prop && t.prop !== t.autor ? 'de ' + t.prop : '', t.errores ? 'con errores deliberados' : ''].filter(Boolean).concat(x).join(' · ') })])]), t));
      });
    };
    const q = h('input', { type: 'search', value: w.q, placeholder: 'Buscar por hechizo, arte (CrIg), autor…', 'aria-label': 'Buscar textos', autocomplete: 'off' });
    q.addEventListener('input', () => { w.q = q.value; draw(); });
    draw();
    redraw = draw;
    return [q, list];
  }

  /* ---- learn spells from lab texts: one Technique and Form, levels adding up to the Lab Total */
  function drawAprender() {
    if (!lib.length) { box.appendChild(h('p', { class: 'note', text: 'La saga no tiene biblioteca con textos de laboratorio.' })); return; }
    box.appendChild(h('span', { class: 'fl', text: 'Textos de la biblioteca que estudia' }));
    // un hechizo que el mago ya conoce no se ofrece (los que aprende en esta misma estación, al editarla, sí se ven)
    const nuevos = lib.filter(t => !known(t) || w.textos.includes(t._id)), conocidos = lib.length - nuevos.length;
    if (conocidos) box.appendChild(h('p', { class: 'fh', text: 'No salen ' + conocidos + (conocidos === 1 ? ' texto' : ' textos') + ' de hechizos que ' + pj.nombre + ' ya conoce.' }));
    if (!nuevos.length) { box.appendChild(h('p', { class: 'note', text: 'No hay en la biblioteca textos de hechizos que no conozca.' })); return; }
    /* filters by Technique, Form and level; and the spells its Lab Total for that Technique and Form does not reach are not offered
       (with the bonuses below: the list follows them) */
    const ltDe = t => labTotal(pj, base, t.tec, t.forma, { ajeno: ajeno(t), mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Hechizos', 'Textos'] }).total;
    const llega = t => numv(t.nivel) <= ltDe(t);
    const filtra = t => (!w.fT || t.tec === w.fT) && (!w.fF || t.forma === w.fF) && (!numv(w.fN) || numv(t.nivel) <= numv(w.fN)) && (w.todos || llega(t));
    const fueraTxt = h('p', { class: 'fh', 'aria-live': 'polite' });
    const cuentaFuera = () => { const n = nuevos.filter(t => !w.textos.includes(t._id) && (!w.fT || t.tec === w.fT) && (!w.fF || t.forma === w.fF) && (!numv(w.fN) || numv(t.nivel) <= numv(w.fN)) && !llega(t)).length; fueraTxt.textContent = n ? (w.todos ? n + (n === 1 ? ' texto está' : ' textos están') + ' por encima de su Total de Laboratorio (marcados).' : 'No salen ' + n + (n === 1 ? ' texto' : ' textos') + ' por encima de su Total de Laboratorio para esa Técnica y Forma.') : ''; fueraTxt.hidden = !n; };
    const reFiltra = () => { cuentaFuera(); redraw(); };
    alMod = reFiltra;
    box.appendChild(h('div', { class: 'lab-filtros' }, [
      filtroArtes('Técnica', ARTS_T, w.fT || '', v => { w.fT = v; reFiltra(); }),
      filtroArtes('Forma', ARTS_F, w.fF || '', v => { w.fF = v; reFiltra(); }),
      field('Nivel hasta', inp(w.fN || '', v => { w.fN = v; reFiltra(); }, { type: 'number', min: '1', step: '5', inputmode: 'numeric', placeholder: 'Cualquiera', 'aria-label': 'Nivel máximo' }))]));
    box.appendChild(h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: w.todos ? true : null, onchange: ev => { w.todos = ev.target.checked; reFiltra(); } }), h('span', { text: 'Ver también los que no alcanza su Total de Laboratorio' })]));
    box.appendChild(fueraTxt);
    textList(nuevos, t => problems(t).concat(known(t) ? ['ya lo conoce'] : []).concat(llega(t) ? [] : ['Total de Laboratorio ' + ltDe(t) + ', no llega']), filtra).forEach(n => box.appendChild(n));
    cuentaFuera();
    box.appendChild(modIn());
    box.appendChild(sum);
    upd = () => {
      ocultaDescripcion();
      sum.innerHTML = '';
      const chosen = w.textos.map(id => byId.get(id)).filter(Boolean);
      if (!chosen.length) { sum.appendChild(h('p', { class: 'fh', text: 'Marca los textos de los que aprende esta estación.' })); return; }
      // with the house rule, several Techniques and Forms against the Lab Total of the lowest ones
      const men = artesMenores(base, chosen), t0 = men || chosen[0];
      const LT = labTotal(pj, base, t0.tec, t0.forma, { ajeno: chosen.some(ajeno), mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Hechizos', 'Textos'] });
      const niv = chosen.reduce((s, t) => s + numv(t.nivel), 0), av = [];
      if (!mezclaArtes() && chosen.some(t => t.tec !== t0.tec || t.forma !== t0.forma)) av.push('En una estación solo se aprenden textos de la misma Técnica y Forma (salvo con la regla casera «Aprender hechizos de distintas Artes»).');
      if (niv > LT.total) av.push('Los niveles suman ' + niv + ' y el Total de Laboratorio es ' + LT.total + ': no le da para todos.');
      chosen.forEach(t => {
        const p = problems(t);
        if (p.length) av.push(txLabel(t) + ': ' + p.join('; ') + '.');
        if (t.errores) av.push(t.n + ': es una copia con errores deliberados sin corregir; si falla una tirada de Inteligencia + Teoría Mágica contra 12, tira como si hubiera pifiado una experimentación («Laboratorio» → «Textos con errores»).');
        if (known(t)) av.push(t.n + ': ya lo conoce.');
      });
      sum.appendChild(h('p', { class: 'fh', text: 'Total de Laboratorio de ' + tefo(t0) + (men ? ', ' + MEZCLA_TXT : '') + ': ' + labTxt(LT) + '. Niveles de esta estación: ' + niv + '.' }));
      // what each text takes from the Lab Total, one after the other
      let resto = LT.total;
      sum.appendChild(barraNiveles(niv, LT.total, 'Niveles aprendidos sobre el Total de Laboratorio de ' + tefo(t0)));
      sum.appendChild(h('ul', { class: 'lv-lista' }, chosen.map(t => { resto -= numv(t.nivel); return conDescripcion(h('li', { class: resto < 0 ? 'mal' : null }, [h('span', { class: 'hz-n' }, [h('b', { text: t.n || 'Sin nombre' }), chipsTefo(t), h('span', { text: '−' + numv(t.nivel) + ' → quedan ' + resto })])]), t); })));
      const usado = new Map(); chosen.forEach(t => { const k = clave(t.tec, t.forma); usado.set(k, (usado.get(k) || 0) + numv(t.nivel)); });
      sum.appendChild(matrizLab(pj, base, pjId, { opts: { ajeno: chosen.some(ajeno), mod: w.mod, rut: rx.bono, horas: rx.horas, act: ['Hechizos', 'Textos'] }, usado: usado, marca: new Set(usado.keys()), titulo: 'Matriz de laboratorio de ' + pj.nombre }));
      sum.appendChild(aviso(av) || okLine('Aprende ' + chosen.map(t => t.n).join(', ') + ': pasa' + (chosen.length > 1 ? 'n' : '') + ' a la ficha y a «Agotado por» al guardar.'));
    };
  }

  /* ---- invent a spell: each season adds Lab Total − level, until the points reach the level */
  function projects() {
    const m = new Map();
    others.forEach(e => {
      const L = e.lab;
      if (!L || L.tipo !== 'inventar' || !L.proyecto) return;
      const p = m.get(L.proyecto) || { id: L.proyecto, hechizo: L.hechizo || {}, acc: 0, fin: false };
      p.acc += numv(L.puntos);
      p.fin = p.fin || !!L.fin;
      m.set(L.proyecto, p);
    });
    return m;
  }
  // the spells the magus has among his projects (designed with the generator) and has not started yet: the id of the objective
  // becomes the id of the project, so the seasons that follow carry on with it
  const planes = () => (pj.objetivos || []).filter(o => o && o.tipo === 'hechizo' && o.hechizo && !o.hecho && o.via !== 'aprender');
  // Experimentación arcana (ArM5 p. 107): dado simple + riesgo al Total; la tirada en la tabla de Resultados Extraordinarios se guarda con la estación
  const expBono = () => w.exp && !['sinben', 'fracaso', 'pifia'].includes(w.exp.k) ? numv(w.exp.dado) + numv(w.exp.riesgo) : 0;
  const expPierde = () => !!w.exp && ['fracaso', 'pifia'].includes(w.exp.k);
  const expTira = riesgo => {
    const r = tiraExtraordinaria({ riesgo: riesgo, aura: Math.max(0, numv(sagaAura())), per: numv(pjCar(pj)['Percepción']) });
    w.exp = { riesgo: numv(riesgo), dado: simple(), k: r.k, fila: r.n, lineas: r.lineas };
  };
  function expBox() {
    const box2 = h('div', { class: 'lab-exp' });
    const chk = h('input', { type: 'checkbox', class: 'exp-in', checked: w.exp ? true : null });
    const dibuja = () => {
      box2.replaceChildren();
      const e = w.exp;
      box2.appendChild(h('label', { class: 'chk cer' }, [chk, h('span', { text: 'Experimentar' }), h('small', { class: 'fh', text: 'Experimentación arcana: suma un dado simple + el riesgo al Total de Laboratorio, y se tira en la tabla de Resultados Extraordinarios' })]));
      const riesgo = sel([[0, '0'], [1, '+1'], [2, '+2'], [3, '+3']], e ? e.riesgo : numv(w.riesgoSel), v => { w.riesgoSel = numv(v); if (e) { expTira(numv(v)); dibuja(); upd(); alMod(); } }, { 'aria-label': 'Modificador de riesgo' });
      if (e && S.owner !== true) riesgo.disabled = true;
      box2.appendChild(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Riesgo ', riesgo])]));
      if (!e) return;
      box2.appendChild(h('div', { class: 'fld-row' }, [h('span', { class: 'fh', text: 'Dado simple ' + e.dado + (e.riesgo ? ' + riesgo ' + e.riesgo : '') + ' = ' + (e.dado + e.riesgo) + ' → ' + e.fila + (expBono() ? ': suma ' + expBono() + ' al Total' : ': no suma al Total') + (expPierde() ? ' (pierde la estación: 0 puntos)' : '') }),
        S.owner === true ? h('button', { type: 'button', class: 'btn ghost', onclick: () => { expTira(w.exp.riesgo); dibuja(); upd(); alMod(); } }, 'Volver a tirar') : null]));
      if (S.owner !== true) box2.appendChild(h('p', { class: 'fh', text: 'El riesgo se elige antes de marcar; solo el máster puede volver a tirar o cambiarlo.' }));
      box2.appendChild(h('ul', { class: 'ef-list' }, e.lineas.map(x => {
        const li = h('li', { text: x.txt });
        if (x.z && canWrite() && pjId) { const a = h('button', { type: 'button', class: 'btn ghost' }, 'Anotar ' + x.z + (x.z === 1 ? ' punto' : ' puntos') + ' de Informidad'); a.addEventListener('click', async () => { a.disabled = true; if (!(await anotaInformidad(pjId, x.z, 'Experimentación arcana'))) a.disabled = false; }); li.appendChild(a); }
        return li;
      })));
      box2.appendChild(h('p', { class: 'fh', text: 'Descubrimientos y efectos secundarios: solo texto; el máster apunta la experiencia. En un proyecto de varias estaciones cada estación tiene su tirada y los resultados se acumulan.' }));
    };
    chk.addEventListener('change', () => { if (chk.checked) expTira(numv(w.riesgoSel)); else w.exp = null; dibuja(); upd(); alMod(); });
    dibuja();
    return box2;
  }
  function drawInventar() {
    const P = projects(), open = [...P.values()].filter(p => !p.fin);
    const plan = planes().filter(o => !P.has(o.id));
    const cur = P.get(w.proyecto), pl = cur ? null : plan.find(o => o.id === w.proyecto);
    if (pl && !String(w.hechizo.n || '').trim()) w.hechizo = Object.assign(BLANK(), pl.hechizo);
    if (open.length || cur || plan.length) box.appendChild(field('Proyecto', sel([['', 'Un hechizo nuevo']].concat(open.concat(cur && cur.fin ? [cur] : []).map(p => [p.id, txLabel(p.hechizo) + ' · lleva ' + p.acc + ' de ' + numv(p.hechizo.nivel) + ' puntos']),
      plan.map(o => [o.id, txLabel(o.hechizo) + ' · proyecto sin empezar'])),
      cur || pl ? w.proyecto : '', v => { w.proyecto = v; const p2 = plan.find(o => o.id === v); if (!v || p2) w.hechizo = p2 ? Object.assign(BLANK(), p2.hechizo) : BLANK(); draw(kind); })));
    if (!cur) {
      const x = w.hechizo, cat = hechCat();
      const dl = cat.list.length ? datalist('dl-lab-hech', cat.list.map(e => e.n)) : null;
      const tecS = sel([['', '—']].concat(ARTS_T), x.tec, v => { x.tec = v; upd(); }, { 'aria-label': 'Técnica' });
      const forS = sel([['', '—']].concat(ARTS_F), x.forma, v => { x.forma = v; upd(); }, { 'aria-label': 'Forma' });
      const nivI = inp(x.nivel, v => { x.nivel = v; upd(); }, { type: 'number', min: '1', inputmode: 'numeric', 'aria-label': 'Nivel' });
      const nameI = inp(x.n, v => { x.n = v; upd(); }, { list: dl, placeholder: dl ? 'Nombre (o elige del catálogo)' : 'Nombre del hechizo', autocomplete: 'off' });
      nameI.addEventListener('change', () => {
        const e = (cat.byKey.get(tkey(nameI.value)) || [])[0];
        if (!e) return;
        x.cat = e.id;
        if (!x.tec) { x.tec = e.tec; tecS.value = e.tec; }
        if (!x.forma) { x.forma = e.forma; forS.value = e.forma; }
        if (!x.nivel && String(e.nivel) !== 'Gen') { x.nivel = e.nivel; nivI.value = e.nivel; }
        ['alc', 'dur', 'obj'].forEach(k => { if (!x[k] && e[k]) x[k] = e[k]; });
        if (e.rit) x.ritual = true;
        upd();
      });
      box.appendChild(field('Hechizo que inventa', nameI, null, 'req'));
      box.appendChild(h('div', { class: 'fld-row tri' }, [field('Técnica', tecS, null, 'req'), field('Forma', forS, null, 'req'), field('Nivel', nivI, null, 'req')]));
    }
    box.appendChild(modIn());
    if (focoVd(pj)) {
      const chk = h('input', { type: 'checkbox', class: 'foco-in', checked: w.foco ? true : null });
      chk.addEventListener('change', () => { w.foco = chk.checked; upd(); alMod(); });
      box.appendChild(h('label', { class: 'chk cer' }, [chk, h('span', { text: 'Foco mágico' }), h('small', { class: 'fh', text: 'Si el hechizo entra en tu foco: el Total de Laboratorio suma otra vez el Arte más bajo' })]));
    }
    box.appendChild(expBox());
    box.appendChild(sum);
    upd = () => {
      sum.innerHTML = '';
      const x = cur ? cur.hechizo : w.hechizo, nivel = numv(x.nivel);
      // the matrix: pick the Technique and Form in it while the spell is not started
      const mx = (u) => matrizLab(pj, base, pjId, { opts: { inventar: true, cont: cont(), foco: w.foco, exp: expBono(), mod: w.mod, rut: rx.bono, horas: rx.horas, act: ['Hechizos'] }, usado: u, marca: artOf(x.tec) && artOf(x.forma) ? new Set([clave(artOf(x.tec), artOf(x.forma))]) : new Set(),
        titulo: 'Matriz de laboratorio de ' + pj.nombre + (cur ? '' : ' (pulsa una casilla para elegir Técnica y Forma)'), pick: cur ? null : (t, f) => { x.tec = t; x.forma = f; draw(kind); } });
      if (!artOf(x.tec) || !artOf(x.forma) || !nivel) { sum.appendChild(h('p', { class: 'fh', text: 'Elige el hechizo, su Técnica, su Forma y su nivel.' })); sum.appendChild(mx(new Map())); return; }
      const LT = labTotal(pj, base, x.tec, x.forma, { inventar: true, cont: cont(), foco: w.foco, exp: expBono(), mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Hechizos'] });
      const pts = expPierde() ? 0 : Math.max(0, LT.total - nivel), acc = (cur ? cur.acc : 0) + pts, av = [];
      if (expPierde()) av.push('La tirada de experimentación (' + w.exp.fila + ') hace perder la estación: 0 puntos.');
      else if (LT.total <= nivel) av.push('El Total de Laboratorio (' + LT.total + ') tiene que superar el nivel del hechizo (' + nivel + ').');
      if (spells.has(tkey(x.n))) av.push((x.n || 'Ese hechizo') + ': ya lo conoce.');
      sum.appendChild(h('p', { class: 'fh', text: 'Total de Laboratorio de ' + tefo(x) + ': ' + labTxt(LT) + '. Esta estación suma ' + pts + ' puntos' + (cur ? ' (lleva ' + cur.acc + ')' : '') + ': ' + acc + ' de ' + nivel + '.' }));
      const rest = nivel - acc, more = pts ? Math.ceil(rest / pts) : 0;
      sum.appendChild(barraNiveles(Math.min(acc, nivel), nivel, 'Puntos del hechizo (' + (cur ? cur.acc + ' antes + ' : '') + pts + ' esta estación)'));
      sum.appendChild(mx(new Map([[clave(artOf(x.tec), artOf(x.forma)), nivel]])));
      sum.appendChild(aviso(av) || okLine(rest <= 0 ? 'Lo termina esta estación: pasa a la ficha, y su texto, en sus notas cifradas, a la biblioteca.'
        : 'Faltan ' + rest + ' puntos' + (!pts ? '.' : more === 1 ? ': una estación más a este ritmo.' : ': unas ' + more + ' estaciones más a este ritmo.')));
    };
  }

  /* ---- decipher another magus' notes: each season adds the Lab Total in the text's Technique and Form */
  const decAcc = id => others.reduce((s, e) => s + (e.lab && e.lab.tipo === 'descifrar' && e.lab.texto === id ? numv(e.lab.puntos) : 0), 0);
  function drawDescifrar() {
    const L = lib.filter(t => t._id === w.texto || (t.cifra && !ownNotes(pj, t) && (cif[first(t.cifra)] || 0) < numv(t.nivel)));
    if (!L.length) { box.appendChild(h('p', { class: 'note', text: 'No hay en la biblioteca notas cifradas de otro mago que le falte descifrar.' })); return; }
    box.appendChild(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Notas cifradas que descifra' }), selectorTextos(L, w.texto || '', v => { w.texto = v; upd(); }, { rotulo: 'Elegir el texto', vacio: 'Elige el texto: verás su tarjeta.', titulo: 'Elige las notas que descifra' })]));
    box.appendChild(modIn());
    box.appendChild(sum);
    upd = () => {
      sum.innerHTML = '';
      const t = byId.get(w.texto);
      if (!t) { sum.appendChild(h('p', { class: 'fh', text: 'Elige las notas cifradas que estudia.' })); return; }
      const LT = labTotal(pj, base, t.tec, t.forma, { mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Textos'] }), before = decAcc(t._id), acc = before + LT.total, nivel = numv(t.nivel);
      sum.appendChild(h('p', { class: 'fh', text: 'Total de Laboratorio de ' + tefo(t) + ': ' + labTxt(LT) + '. Acumula ' + acc + ' de ' + nivel + (before ? ' (llevaba ' + before + ')' : '') + '.' }));
      sum.appendChild(okLine(acc >= nivel ? 'Lo descifra: puede usar y traducir las notas de ' + t.cifra + ' hasta nivel ' + nivel + '.' : 'Faltan ' + (nivel - acc) + ' puntos: necesita más estaciones.'));
    };
  }

  /* ---- translate into Latin: Latin × 20 levels a season; another magus' notes need his cipher first */
  function trProblems(t) {
    const out = [];
    if (t.cifra && !ownNotes(pj, t) && (cif[first(t.cifra)] || 0) < numv(t.nivel)) out.push('antes hay que descifrar las notas de ' + t.cifra);
    const idi = t.idioma || 'Latín';
    if (!t.cifra && tkey(idi) !== 'latin' && habLevel(base, idi) < 4) out.push('pide 4 en ' + idi + ' (tiene ' + habLevel(base, idi) + ')');
    return out;
  }
  function drawTraducir() {
    const L = lib.filter(t => w.textos.includes(t._id) || t.cifra || tkey(t.idioma || 'Latín') !== 'latin');
    if (!L.length) { box.appendChild(h('p', { class: 'note', text: 'Todos los textos de la biblioteca están ya en latín.' })); return; }
    box.appendChild(h('span', { class: 'fl', text: 'Textos que pasa al latín' }));
    textList(L, trProblems).forEach(n => box.appendChild(n));
    box.appendChild(sum);
    upd = () => {
      sum.innerHTML = '';
      const chosen = w.textos.map(id => byId.get(id)).filter(Boolean);
      const cap = habLevel(base, 'Latín') * POR_LATIN;
      if (!chosen.length) { sum.appendChild(h('p', { class: 'fh', text: 'Marca los textos que traduce. Le caben ' + cap + ' niveles esta estación (Latín × ' + POR_LATIN + ').' })); return; }
      const niv = chosen.reduce((s, t) => s + numv(t.nivel), 0), av = [];
      if (niv > cap) av.push('Los niveles suman ' + niv + ' y le caben ' + cap + ' (Latín × ' + POR_LATIN + ').');
      chosen.forEach(t => { const p = trProblems(t); if (p.length) av.push(txLabel(t) + ': ' + p.join('; ') + '.'); });
      sum.appendChild(h('p', { class: 'fh', text: 'Niveles: ' + niv + ' de ' + cap + '.' }));
      sum.appendChild(aviso(av) || okLine('Al guardar, ' + (chosen.length === 1 ? 'el texto queda' : 'los ' + chosen.length + ' textos quedan') + ' en latín en la biblioteca, legibles para cualquier mago.'));
    };
  }

  /* Extracción de vis (ArM5 p. 100): Total de Laboratorio de Creo Vim; un peón de vis Vim por cada diez puntos o fracción */
  function drawExtraer() {
    box.appendChild(modIn());
    box.appendChild(sum);
    upd = () => {
      sum.innerHTML = '';
      const LT = labTotal(pj, base, 'Creo', 'Vim', { mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Extracción de vis'] }), pe = Math.max(0, Math.ceil(Math.max(0, LT.total) / 10)), av = [];
      if (sagaAura() <= 0) av.push('Hace falta un aura mágica: la vis se extrae del ambiente mágico.');
      if (!pe) av.push('Con un Total de Laboratorio de ' + LT.total + ' no extrae ningún peón.');
      sum.appendChild(h('p', { class: 'fh', text: 'Total de Laboratorio de Creo Vim: ' + labTxt(LT) + '. Extrae ' + pe + (pe === 1 ? ' peón' : ' peones') + ' de vis Vim (uno por cada diez puntos o fracción).' }));
      sum.appendChild(aviso(av) || okLine('Al guardar, ' + (pe === 1 ? 'el peón entra' : 'los ' + pe + ' peones entran') + ' en la reserva de vis (Vim)' + (base.serv ? ' de ' + base.serv : '') + '.'));
    };
  }

  function draw(k) {
    kind = k || '';
    box.innerHTML = '';
    upd = () => {}; alMod = () => {}; bloq = [];
    box.hidden = !kind;
    if (!kind) return;
    if (!/^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '')) box.appendChild(h('p', { class: 'note', text: 'El trabajo de laboratorio es cosa de magos y aprendices.' }));
    ({ aprender: drawAprender, inventar: drawInventar, descifrar: drawDescifrar, traducir: drawTraducir, extraer: drawExtraer })[kind]();
    upd();
  }

  /* what the entry stores (lab) and the spells it puts on the sheet (add) */
  function collect() {
    if (!kind) return { lab: null, add: [] };
    if (bloq.length) return { error: 'No se cumplen los requisitos: ' + bloq[0] };
    if (kind === 'extraer') {
      const LT = labTotal(pj, base, 'Creo', 'Vim', { mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Extracción de vis'] });
      return { lab: { tipo: kind, total: LT.total, peones: Math.max(0, Math.ceil(Math.max(0, LT.total) / 10)), arte: 'Vim', mod: numv(w.mod) || 0 }, add: [] };
    }
    if (kind === 'aprender') {
      const chosen = w.textos.map(id => byId.get(id)).filter(Boolean);
      if (!chosen.length) return { error: 'Marca al menos un texto del que aprende.' };
      const t0 = artesMenores(base, chosen) || chosen[0], LT = labTotal(pj, base, t0.tec, t0.forma, { ajeno: chosen.some(ajeno), mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Hechizos', 'Textos'] });
      return { lab: { tipo: kind, textos: chosen.map(t => t._id), hechizos: chosen.map(txLabel), tec: t0.tec, forma: t0.forma, total: LT.total, mod: numv(w.mod) || 0 },
        add: chosen.filter(t => !spells.has(tkey(t.n))).map(spellOf) };
    }
    if (kind === 'inventar') {
      const cur = projects().get(w.proyecto), x = cur ? cur.hechizo : w.hechizo, nivel = numv(x.nivel);
      if (!String(x.n || '').trim() || !artOf(x.tec) || !artOf(x.forma) || !nivel) return { error: 'Escribe el hechizo que inventa, su Técnica, su Forma y su nivel.' };
      const hech = spellOf(Object.assign({}, x, { n: String(x.n).trim(), tec: artOf(x.tec), forma: artOf(x.forma) }));
      const LT = labTotal(pj, base, hech.tec, hech.forma, { inventar: true, cont: cont(), foco: w.foco, exp: expBono(), mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Hechizos'] });
      const pts = expPierde() ? 0 : Math.max(0, LT.total - nivel), acc = (cur ? cur.acc : 0) + pts, fin = acc >= nivel && !expPierde();
      const lab = { tipo: kind, proyecto: w.proyecto || ('p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), hechizo: hech, total: LT.total, puntos: pts, acumulado: acc, fin: fin, mod: numv(w.mod) || 0, foco: !!w.foco, exp: w.exp ? clone(w.exp) : null };
      return { lab: lab, add: fin && !spells.has(tkey(hech.n)) ? [hech] : [] };
    }
    if (kind === 'descifrar') {
      const t = byId.get(w.texto);
      if (!t) return { error: 'Elige las notas cifradas que descifra.' };
      const LT = labTotal(pj, base, t.tec, t.forma, { mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Textos'] }), acc = decAcc(t._id) + LT.total;
      return { lab: { tipo: kind, texto: t._id, nombre: txLabel(t), nivel: numv(t.nivel), autor: first(t.cifra), autorTxt: t.cifra, tec: t.tec, forma: t.forma, total: LT.total, puntos: LT.total, acumulado: acc, mod: numv(w.mod) || 0 }, add: [] };
    }
    const chosen = w.textos.map(id => byId.get(id)).filter(Boolean);
    if (!chosen.length) return { error: 'Marca al menos un texto que traduce.' };
    return { lab: { tipo: kind, textos: chosen.map(t => ({ id: t._id, n: txLabel(t) })) }, add: [] };
  }

  /* what there is to work on, for the cards that choose the activity (elegiractividad.js) */
  function hay() {
    const nuevos = lib.filter(t => !known(t)), P = [...projects().values()].filter(p => !p.fin), cif_ = lib.filter(t => t.cifra && !ownNotes(pj, t) && (cif[first(t.cifra)] || 0) < numv(t.nivel));
    const LT = labTotal(pj, base, 'Creo', 'Vim', { pjId: pjId, act: ['Extracción de vis'] }).total;
    return { nuevos: nuevos.length, alcanza: nuevos.filter(t => numv(t.nivel) <= labTotal(pj, base, t.tec, t.forma, { ajeno: ajeno(t), pjId: pjId, act: ['Hechizos', 'Textos'] }).total).length,
      proyectos: P.length, abiertos: P.map(p => ({ id: p.id, n: p.hechizo.n, acc: p.acc, nivel: numv(p.hechizo.nivel) })), cifrados: cif_.length, cifradosId: cif_.map(t => t._id),
      traducibles: lib.filter(t => t.cifra || tkey(t.idioma || 'Latín') !== 'latin').length, peones: sagaAura() > 0 ? Math.max(0, Math.ceil(Math.max(0, LT) / 10)) : 0 };
  }
  return { box: box, draw: draw, collect: collect, hay: hay, setRut: r => { rx.bono = r.bono || 0; rx.horas = r.horas || 0; upd(); alMod(); } };
}

/* adds to the batch the spells a season's lab work puts on the sheet, taking out what the entry put there before.
   oldId: the entry as saved (or null); next: { id, add } (or null when the entry is deleted). Returns the local updates */
function labOps(b, pjId, oldId, next) {
  const pj = S.pj[pjId];
  if (!pj) return [];
  const had = (pj.hechizos || []).some(s => oldId && s.est === oldId);
  const add = next ? next.add : [];
  if (!had && !add.length) return [];
  const doc = clone(pj);
  // a spell the entry gave before and gives again keeps what the sheet added to it (Mastery, notes…): only its own fields are renewed
  const antes = new Map((pj.hechizos || []).filter(s => oldId && s.est === oldId).map(s => [tkey(s.n), s]));
  doc.hechizos = (pj.hechizos || []).filter(s => !(oldId && s.est === oldId)).concat(add.map(s => Object.assign({}, antes.get(tkey(s.n)) || {}, s, { est: next.id })));
  b.set('personajes/' + pjId, stamp(doc));
  return [['pj', pjId, doc]];
}
function applyLocal(local) { local.forEach(([k, id, doc]) => localPut(k, id, doc)); }

export { applyLocal, LAB_KIND, labOps, labPanel };
