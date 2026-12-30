/* El trabajo de laboratorio de una estación (avance/{id}.lab): aprender hechizos de textos, inventar un hechizo, descifrar
   las notas de otro mago y traducir textos al latín (ArM5 p. 151–161), con los textos de la biblioteca de la saga
   (library.js). La página calcula el Total de Laboratorio; lo que no cumple las reglas se avisa y no deja guardar
   (el máster puede guardar de todos modos lo que es un requisito de la actividad).
   Al guardar, lo aprendido o inventado pasa a la ficha (hechizos con est: la estación); lo que la estación hace en la
   biblioteca (agotar, traducir, el texto de lo inventado) lo calcula library.js a partir de ella. Borrar o cambiar la
   estación lo deshace. */
import { ARTS_F, ARTS_T, artOf, h, norm } from '../base.js';
import { S, SEASONS, tkey } from './state.js';
import { canWrite, clone, entriesOf, focoVd, habLevel, labTotal, labTxt, numv, pjCar, lectoresTexto, skey, sname } from './rules.js';
import { datalist, field, inp, localPut, pjsSorted, sel, stamp } from './core.js';
import { auraLab, labUsado, auraOculta, curSeason, reservaVis } from './rules.js';
import { auraCalculada, extraccionesDe } from './aura.js';
import { sagaCov } from './covenant.js';
import { cifrasDe, first, hasUsed, ownNotes, tefo, textosDesc, txLabel, txList, txProblems } from './library.js';
import { hechCat } from '../info.js';
import { simple, tiraExtraordinaria } from './labasist.js';
import { ininterrumpida } from './actosbase.js';
import { ayudaDe } from './labregla.js';
import { anotaInformidad } from './informidad.js';
import { chipsTefo, conDescripcion, filtroArtes, ocultaDescripcion } from './hechizotip.js';
import { quiere } from './anadir.js';
import { conocidosAntes, magSim, selectorSimilar, simComun, simDe, similares } from './similar.js';
import { MEZCLA_TXT, artesMenores, clave, matrizLab, mezclaArtes } from './matrizlab.js';
import { conSigno, tarjetaCuenta, tarjetaCupo, tarjetaPuntos } from './tarjetaavance.js';
import { anotaTirada } from './registrotiradas.js';
import { vetaLab } from './labveta.js';

const LAB_KIND = { 'Laboratorio: extraer vis': 'extraer', 'Laboratorio: aprender de textos': 'aprender', 'Laboratorio: inventar un hechizo': 'inventar', 'Laboratorio: ayudar a otro mago': 'ayudar', 'Laboratorio: descifrar un texto': 'descifrar', 'Traducir textos de laboratorio': 'traducir' };
/* the works of the laboratory in which one magus can help another (seasons' types, state.js ACT_TIPOS). obra: the label of what it is
   about; req: it has to be written; sinTotal: the page works it out without a Lab Total, so the helper adds nothing */
const INVENTAR = 'Laboratorio: inventar un hechizo', OBJETO = 'Laboratorio: crear un objeto mágico';
const ABRE_NOTAS = [INVENTAR, OBJETO];   // helping his master with these, an apprentice comes to understand his notes
const AYUDAS = [
  { k: INVENTAR, n: 'Inventar un hechizo' },
  { k: 'Laboratorio: aprender de textos', n: 'Aprender hechizos de textos', obra: 'Hechizos que aprende' },
  { k: OBJETO, n: 'Crear un objeto mágico' },
  { k: 'Laboratorio: extraer vis', n: 'Extraer vis' },
  { k: 'Laboratorio: descifrar un texto', n: 'Descifrar un texto', obra: 'Texto que descifra' },
  { k: 'Laboratorio: fijar una Conexión Arcana', n: 'Fijar una Conexión Arcana', obra: 'Conexión con', sinTotal: true },
  { k: 'Laboratorio: crear o montar un laboratorio', n: 'Crear o montar un laboratorio', obra: 'Laboratorio', sinTotal: true },
  { k: 'Laboratorio: mejorar el laboratorio', n: 'Mejorar el laboratorio', obra: 'Mejora', sinTotal: true },
  { k: 'Laboratorio', n: 'Otro trabajo de laboratorio', obra: 'Qué trabajo es', req: true, ej: 'Ritual de Longevidad, vincular un familiar, preparar el talismán…' }];
const POR_LATIN = 20; // levels of lab text translated per point of Latin in a season (ArM5 p. 161)
// base, comp, desc, etq: what the spell generator designs (a project of the magus, saga/proyectos.js) goes on to the sheet
const SPELL_KEYS = ['n', 'tec', 'forma', 'nivel', 'alc', 'dur', 'obj', 'cat', 'ritual', 'base', 'comp', 'desc', 'etq'];
const spellOf = t => { const s = {}; SPELL_KEYS.forEach(k => { if (t[k] != null && t[k] !== '' && t[k] !== false) s[k] = t[k]; }); s.nivel = numv(s.nivel); return s; };
const warnList = l => l.length ? h('ul', { class: 'lab-warn' }, l.map(t => h('li', { text: t }))) : null;
const NIV = ['nivel', 'niveles'];
/* a text as a row of a card: its name with its Arts, its level, and its description on hover */
const filaTexto = (t, mal) => ({ n: h('span', { class: 'hz-n' }, [h('b', { text: t.n || 'Sin nombre' }), chipsTefo(t)]), v: numv(t.nivel), mal: mal, li: li => conDescripcion(li, t) });
const okLine = t => h('p', { class: 'lab-ok', text: t });
const BLANK = () => ({ n: '', tec: '', forma: '', nivel: '', alc: '', dur: '', obj: '' });

/* the panel inside the season's editor. pj: the sheet; base: calc() without this season; origId: the entry being edited (or
   null); pre: for a new entry, what it starts from ({ proyecto }: the magus's project to invent, objetivos.js).
   Returns { box, draw(kind), collect() → { lab, add } or { error } } */
function labPanel(pjId, pj, base, origId, pre, hasta) {
  const ex = origId ? S.av[origId] : null;
  const prev = ex && ex.lab ? clone(ex.lab) : null;
  const w = { ayuda: null, textos: [], mod: '', proyecto: '', hechizo: BLANK(), q: '', sims: {} };   // (sim: the similar spell of the one it invents, undefined until chosen; sims: that of each text)
  if (prev) {
    w.mod = prev.mod || '';
    w.foco = !!prev.foco;
    if (prev.exp) w.exp = clone(prev.exp);
    if (prev.tipo === 'aprender') { w.textos = (prev.textos || []).slice(); (prev.sims || []).forEach(x => { w.sims[x.id] = x.sim; }); }
    if (prev.tipo === 'traducir') w.textos = (prev.textos || []).map(x => x.id || x);
    if (prev.tipo === 'inventar') { w.proyecto = prev.proyecto || ''; w.hechizo = Object.assign(BLANK(), prev.hechizo || {}); w.sim = prev.sim || ''; }
    if (prev.tipo === 'descifrar') w.textos = textosDesc(prev).map(x => x.id);
    if (prev.tipo === 'ayudar') w.ayuda = { maestro: prev.maestro || '', otro: prev.maestro ? '' : prev.autorTxt || '', que: prev.que || INVENTAR, obra: prev.obra || '', proyecto: prev.proyecto || '', n: (prev.hechizo || {}).n || (prev.que === OBJETO && prev.obra) || '', nivel: prev.nivel, alumno: !!prev.alumno, fin: !!prev.fin };
  } else if (pre) {
    // what an objective's proposal brings (objetivos.js, usa): its project, the spell to invent and the library text to learn it from
    if (pre.proyecto) w.proyecto = pre.proyecto;
    if (pre.hechizo) w.hechizo = Object.assign(BLANK(), pre.hechizo);
    if (Array.isArray(pre.textos)) w.textos = pre.textos.slice();
    if (pre.sim) { w.sim = pre.sim; w.textos.forEach(id => { w.sims[id] = pre.sim; }); }
    if (pre.ayuda) w.ayuda = clone(pre.ayuda);
  }
  // the library as it was before this season
  const lib = txList(origId, true, pjId, hasta), byId = new Map(lib.map(t => [t._id, t]));
  const cif = cifrasDe(pjId, origId, hasta);
  // (the spells of the earlier seasons that still wait on their entries, «dif», count as known: they will be on the sheet)
  const spells = new Set((pj.hechizos || []).filter(s => !(origId && s.est === origId)).map(s => tkey(s.n)));
  entriesOf(pjId).filter(e => e._id !== origId && Array.isArray(e.dif) && (hasta == null || skey(Number(e.anio), Number(e.est)) < hasta)).forEach(e => e.dif.forEach(s => spells.add(tkey(s.n))));
  const sabe = conocidosAntes(pjId, pj, origId, hasta);   // (for the similar spells)
  const simTx = t => simDe(sabe, t, w.sims[t._id]);
  const known = t => spells.has(tkey(t.n)) || hasUsed(pj, t);
  const ajeno = t => !(t.autor && first(t.autor) === first(pj.nombre));
  const problems = t => txProblems(pj, t, base, cif, habLevel);
  const others = entriesOf(pjId).filter(e => e._id !== origId && (hasta == null || skey(Number(e.anio), Number(e.est)) < hasta));
  // a text another character uses this season (to learn, decipher or translate) is taken: it is not offered; one already ticked stays, with its
  // warning, and keeps the season from being saved. cuando: the season on the window, that may change
  let cuando = hasta;
  const cuandoTxt = () => sname(Math.floor(cuando / 10), cuando % 10);
  const lectores = t => (cuando == null ? [] : lectoresTexto(t._id, Math.floor(cuando / 10), cuando % 10, pjId));
  const libre = t => w.textos.includes(t._id) || !lectores(t).length;
  const cogidosTxt = L => { const C = L.filter(t => !libre(t)); return C.length ? h('p', { class: 'fh', text: 'Un texto solo lo usa un personaje por estación. Ocupados en ' + cuandoTxt() + ': ' + C.map(t => '«' + (t.n || 'Sin nombre') + '» (' + lectores(t).join(', ') + ')').join(', ') + '.' }) : null; };
  const avisaCogidos = L => L.filter(t => lectores(t).length).map(t => txLabel(t) + ': lo usa ' + lectores(t).join(', ') + ' en ' + cuandoTxt() + ', y un texto solo lo usa un personaje por estación.');
  const box = h('div', { class: 'lab-box' });
  let kind = '';
  const cont = () => (hasta == null ? 0 : ininterrumpida(pjId, Math.floor(hasta / 10), hasta % 10, w.proyecto));   // (nueva regla oficial)
  const modIn = () => field('Otros bonos al Total de Laboratorio', inp(w.mod, v => { w.mod = v; upd(); alMod(); }, { type: 'number', step: '1', inputmode: 'numeric', placeholder: '0' }), 'Calidad del laboratorio, familiar, especialidad de Teoría Mágica…');
  const sum = h('div', { class: 'lab-sum', 'aria-live': 'polite' });
  let upd = () => {};
  // what the panel warns of keeps the entry from being saved (the one note that is not a requirement is left out)
  let bloq = [];
  const aviso = av => { bloq = av.filter(t => !/copia con errores/.test(t)); return warnList(av); };
  // las rutinas poco frecuentes de la estación (rutinas.js): su bono, o lo que resta dejar la Estimulada, y las horas de menos
  const rx = { bono: 0, horas: 0 };

  /* a searchable list of texts with a checkbox each; extra(t): the notes for one text */
  let redraw = () => {}, alMod = () => {};
  const desea = t => quiere(pjId, 'tx', t._id);
  function textList(L, extra, pasa, neutro) {   // neutro: extra() only informs
    const list = h('div', { class: 'lab-list' });
    const draw = () => {
      ocultaDescripcion();
      list.innerHTML = '';
      const q = norm(w.q);
      // the ticked ones first, then those he wants to study (anadir.js) and the rest, that match the search
      const shown = L.filter(t => w.textos.includes(t._id)).concat(L.filter(t => !w.textos.includes(t._id) && (!pasa || pasa(t)) && (!q || norm([t.n, tefo(t), t.autor, t.idioma, t.prop].join(' ')).includes(q))));
      const orden = t => (w.textos.includes(t._id) ? 0 : desea(t) ? 1 : 2);
      shown.sort((a, b) => orden(a) - orden(b));
      if (!shown.length) list.appendChild(h('p', { class: 'fh', text: 'Ningún texto coincide con la búsqueda o los filtros.' }));
      shown.forEach(t => {
        const x = extra(t);
        list.appendChild(conDescripcion(h('label', { class: 'lab-it' + (x.length && !neutro ? ' warn' : '') }, [
          h('input', { type: 'checkbox', checked: w.textos.includes(t._id) ? true : null, onchange: ev => { w.textos = w.textos.filter(id => id !== t._id); if (ev.target.checked) w.textos.push(t._id); draw(); upd(); } }),
          h('span', null, [h('span', { class: 'hz-n' }, [h('b', { text: t.n || 'Sin nombre' }), chipsTefo(t), h('span', { class: 'info-lv', text: 'nivel ' + (t.nivel || '?') }), desea(t) ? h('span', { class: 'bk-mark bk-quiero', text: 'Quiero estudiarlo' }) : null]), h('small', { text: [t.cifra ? (ownNotes(pj, t) ? 'sus notas cifradas' : 'notas cifradas de ' + t.cifra) : (t.idioma || 'Latín'), t.autor, t.prop && t.prop !== t.autor ? 'de ' + t.prop : '', t.errores ? 'con errores deliberados' : ''].filter(Boolean).concat(x).join(' · ') })])]), t));
      });
    };
    const q = h('input', { type: 'search', value: w.q, placeholder: 'Buscar por hechizo, arte (CrIg), autor…', 'aria-label': 'Buscar textos', autocomplete: 'off' });
    q.addEventListener('input', () => { w.q = q.value; draw(); });
    draw();
    redraw = draw;
    return [q, list];
  }

  /* ---- learn spells from lab texts: one Technique and Form, levels adding up to the Lab Total */
  // several texts share one Lab Total: the similar spell counts if each of them has its own, and then the lowest
  function ltTextos(chosen) {
    const t0 = artesMenores(base, chosen) || chosen[0];
    return { t0: t0, sim: simComun(chosen.map(simTx)), LT: labTotal(pj, base, t0.tec, t0.forma, { ajeno: chosen.some(ajeno), sim: simComun(chosen.map(simTx)), mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Hechizos', 'Textos'] }) };
  }
  function drawAprender() {
    if (!lib.length) { box.appendChild(h('p', { class: 'note', text: 'La saga no tiene biblioteca con textos de laboratorio.' })); return; }
    box.appendChild(h('span', { class: 'fl', text: 'Textos de la biblioteca que estudia' }));
    // un hechizo que el mago ya conoce no se ofrece (los que aprende en esta misma estación, al editarla, sí se ven)
    const todos = lib.filter(t => !known(t) || w.textos.includes(t._id)), conocidos = lib.length - todos.length, nuevos = todos.filter(libre), cogidos = cogidosTxt(todos);
    if (conocidos) box.appendChild(h('p', { class: 'fh', text: 'No salen ' + conocidos + (conocidos === 1 ? ' texto' : ' textos') + ' de hechizos que ' + pj.nombre + ' ya conoce.' }));
    if (cogidos) box.appendChild(cogidos);
    if (!nuevos.length) { if (!cogidos) box.appendChild(h('p', { class: 'note', text: 'No hay en la biblioteca textos de hechizos que no conozca.' })); return; }
    /* filters by Technique, Form and level; and the spells its Lab Total for that Technique and Form does not reach are not offered
       (with the bonuses below: the list follows them) */
    const ltDe = (t, s) => labTotal(pj, base, t.tec, t.forma, { ajeno: ajeno(t), sim: s || simTx(t), mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Hechizos', 'Textos'] }).total;
    const llega = t => numv(t.nivel) <= ltDe(t);
    // (one it reaches only with the bonus of a similar spell is offered too, and says so)
    const mejor = t => (simTx(t) ? null : similares(sabe, t)[0] || null), podria = t => { const s = mejor(t); return !!s && numv(t.nivel) <= ltDe(t, s); };
    const alcanza = t => llega(t) || podria(t);
    const filtra = t => (!w.fT || t.tec === w.fT) && (!w.fF || t.forma === w.fF) && (!numv(w.fN) || numv(t.nivel) <= numv(w.fN)) && (w.todos || desea(t) || alcanza(t));   // (what he wants to study is always there, with its warning)
    const fueraTxt = h('p', { class: 'fh', 'aria-live': 'polite' });
    const cuentaFuera = () => { const n = nuevos.filter(t => !w.textos.includes(t._id) && (w.todos || !desea(t)) && (!w.fT || t.tec === w.fT) && (!w.fF || t.forma === w.fF) && (!numv(w.fN) || numv(t.nivel) <= numv(w.fN)) && !alcanza(t)).length; fueraTxt.textContent = n ? (w.todos ? n + (n === 1 ? ' texto está' : ' textos están') + ' por encima de su Total de Laboratorio (marcados).' : 'No salen ' + n + (n === 1 ? ' texto' : ' textos') + ' por encima de su Total de Laboratorio para esa Técnica y Forma.') : ''; fueraTxt.hidden = !n; };
    const reFiltra = () => { cuentaFuera(); redraw(); };
    alMod = reFiltra;
    box.appendChild(h('div', { class: 'lab-filtros' }, [
      filtroArtes('Técnica', ARTS_T, w.fT || '', v => { w.fT = v; reFiltra(); }),
      filtroArtes('Forma', ARTS_F, w.fF || '', v => { w.fF = v; reFiltra(); }),
      field('Nivel hasta', inp(w.fN || '', v => { w.fN = v; reFiltra(); }, { type: 'number', min: '1', step: '5', inputmode: 'numeric', placeholder: 'Cualquiera', 'aria-label': 'Nivel máximo' }))]));
    box.appendChild(h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: w.todos ? true : null, onchange: ev => { w.todos = ev.target.checked; reFiltra(); } }), h('span', { text: 'Ver también los que no alcanza su Total de Laboratorio' })]));
    box.appendChild(fueraTxt);
    textList(nuevos, t => problems(t).concat(known(t) ? ['ya lo conoce'] : []).concat(llega(t) ? [] : podria(t) ? ['Total de Laboratorio ' + ltDe(t) + ', solo llega si «' + mejor(t).n + '» (+' + magSim(mejor(t)) + ') es un hechizo similar: márcalo y elígelo abajo'] : ['Total de Laboratorio ' + ltDe(t) + ', no llega']), filtra).forEach(n => box.appendChild(n));
    cuentaFuera();
    const simBox = h('div', { class: 'fx' }); let simK = null;
    box.appendChild(simBox);
    box.appendChild(modIn());
    box.appendChild(sum);
    upd = () => {
      ocultaDescripcion();
      sum.innerHTML = '';
      const chosen = w.textos.map(id => byId.get(id)).filter(Boolean);
      // (made again only when the ticked texts change: choosing in one keeps the focus)
      if (simK !== w.textos.join('|')) {
        simK = w.textos.join('|');
        simBox.replaceChildren(...chosen.map((t, i) => selectorSimilar(sabe, t, w.sims[t._id], v => { w.sims[t._id] = v; upd(); reFiltra(); }, 'Hechizo similar a «' + (t.n || 'Sin nombre') + '» que conoce', i < chosen.length - 1)),
          ...(chosen.length > 1 ? [h('p', { class: 'fh', text: 'Con varios textos hay un solo Total de Laboratorio: el bono cuenta si todos tienen su hechizo similar, y suma el más bajo.' })] : []));
      }
      if (!chosen.length) { sum.appendChild(h('p', { class: 'fh', text: 'Marca los textos de los que aprende esta estación.' })); return; }
      // with the house rule, several Techniques and Forms against the Lab Total of the lowest ones
      const men = artesMenores(base, chosen), { t0, LT, sim } = ltTextos(chosen);
      const niv = chosen.reduce((s, t) => s + numv(t.nivel), 0), av = avisaCogidos(chosen);
      if (!mezclaArtes() && chosen.some(t => t.tec !== t0.tec || t.forma !== t0.forma)) av.push('En una estación solo se aprenden textos de la misma Técnica y Forma (salvo con la regla casera «Aprender hechizos de distintas Artes»).');
      if (niv > LT.total) av.push('Los niveles suman ' + niv + ' y el Total de Laboratorio es ' + LT.total + ': no le da para todos.');
      chosen.forEach(t => {
        const p = problems(t);
        if (p.length) av.push(txLabel(t) + ': ' + p.join('; ') + '.');
        if (t.errores) av.push(t.n + ': es una copia con errores deliberados sin corregir; si falla una tirada de Inteligencia + Teoría Mágica contra 12, tira como si hubiera pifiado una experimentación («Laboratorio» → «Textos con errores»).');
        if (known(t)) av.push(t.n + ': ya lo conoce.');
      });
      // what each text takes from the Lab Total, one after the other
      sum.appendChild(tarjetaCupo({ titulo: 'Niveles que aprende', uni: NIV, usa: niv, cabe: LT.total, tope: ['Total de Laboratorio de ' + tefo(t0) + (men ? ', ' + MEZCLA_TXT : ''), labTxt(LT)], L: chosen.map(t => filaTexto(t, problems(t).length > 0)) }));
      const usado = new Map(); chosen.forEach(t => { const k = clave(t.tec, t.forma); usado.set(k, (usado.get(k) || 0) + numv(t.nivel)); });
      sum.appendChild(matrizLab(pj, base, pjId, { opts: { ajeno: chosen.some(ajeno), mod: w.mod, rut: rx.bono, horas: rx.horas, act: ['Hechizos', 'Textos'] }, sims: new Map([[clave(artOf(t0.tec), artOf(t0.forma)), sim]]), usado: usado, marca: new Set(usado.keys()), titulo: 'Matriz de laboratorio de ' + pj.nombre }));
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
      p.sim = L.sim || '';   // (the last season's: the next one starts with it)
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
    const r = tiraExtraordinaria({ riesgo: riesgo, aura: Math.max(0, numv(auraLab(base, pjId).v)), per: numv(pjCar(pj)['Percepción']) });
    w.exp = { riesgo: numv(riesgo), dado: simple(), k: r.k, fila: r.n, lineas: r.lineas };
    anotaTirada({ n: 'Experimentación', pj: pjId, tipo: 'simple', dados: [w.exp.dado], total: w.exp.dado });
  };
  function expBox() {
    const box2 = h('div', { class: 'lab-exp' });
    const veta = vetaLab(labUsado(base, pjId), ['Experimentación']);   // (his laboratory does not allow it: no die is rolled)
    const chk = h('input', { type: 'checkbox', class: 'exp-in', checked: w.exp ? true : null, disabled: veta && !w.exp ? true : null });
    const dibuja = () => {
      box2.replaceChildren();
      const e = w.exp;
      box2.appendChild(h('label', { class: 'chk cer' }, [chk, h('span', { text: 'Experimentar' }), h('small', { class: 'fh', text: 'Experimentación arcana: suma un dado simple + el riesgo al Total de Laboratorio, y se tira en la tabla de Resultados Extraordinarios' })]));
      if (veta) box2.appendChild(h('p', { class: 'fh', style: 'color:var(--gold)', text: veta }));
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
  const simInv = x => simDe(sabe, x, w.sim);
  function drawInventar() {
    const P = projects(), open = [...P.values()].filter(p => !p.fin);
    const plan = planes().filter(o => !P.has(o.id));
    const cur = P.get(w.proyecto), pl = cur ? null : plan.find(o => o.id === w.proyecto);
    if (pl && !String(w.hechizo.n || '').trim()) w.hechizo = Object.assign(BLANK(), pl.hechizo);
    if (w.sim === undefined) w.sim = (cur || pl || {}).sim;
    if (open.length || cur || plan.length) box.appendChild(field('Proyecto', sel([['', 'Un hechizo nuevo']].concat(open.concat(cur && cur.fin ? [cur] : []).map(p => [p.id, txLabel(p.hechizo) + ' · lleva ' + p.acc + ' de ' + numv(p.hechizo.nivel) + ' puntos']),
      plan.map(o => [o.id, txLabel(o.hechizo) + ' · proyecto sin empezar'])),
      cur || pl ? w.proyecto : '', v => { w.proyecto = v; w.sim = undefined; const p2 = plan.find(o => o.id === v); if (!v || p2) w.hechizo = p2 ? Object.assign(BLANK(), p2.hechizo) : BLANK(); draw(kind); })));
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
    const simBox = h('div'); let simK = null;
    box.appendChild(simBox);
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
      if (simK !== [x.tec, x.forma, x.n].join('|')) { simK = [x.tec, x.forma, x.n].join('|'); simBox.replaceChildren(...(artOf(x.tec) && artOf(x.forma) ? [selectorSimilar(sabe, x, w.sim, v => { w.sim = v; upd(); })] : [])); }
      // the matrix: pick the Technique and Form in it while the spell is not started
      const mx = (u) => matrizLab(pj, base, pjId, { opts: { inventar: true, hz: x, cont: cont(), foco: w.foco, exp: expBono(), mod: w.mod, rut: rx.bono, horas: rx.horas, act: ['Hechizos'] }, sims: new Map([[clave(artOf(x.tec), artOf(x.forma)), simInv(x)]]), usado: u, marca: artOf(x.tec) && artOf(x.forma) ? new Set([clave(artOf(x.tec), artOf(x.forma))]) : new Set(),
        titulo: 'Matriz de laboratorio de ' + pj.nombre + (cur ? '' : ' (pulsa una casilla para elegir Técnica y Forma)'), pick: cur ? null : (t, f) => { x.tec = t; x.forma = f; draw(kind); } });
      if (!artOf(x.tec) || !artOf(x.forma) || !nivel) { sum.appendChild(h('p', { class: 'fh', text: 'Elige el hechizo, su Técnica, su Forma y su nivel.' })); sum.appendChild(mx(new Map())); return; }
      const LT = labTotal(pj, base, x.tec, x.forma, { inventar: true, hz: x, sim: simInv(x), cont: cont(), foco: w.foco, exp: expBono(), mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Hechizos'] });
      const pts = expPierde() ? 0 : Math.max(0, LT.total - nivel), acc = (cur ? cur.acc : 0) + pts, av = [];
      if (expPierde()) av.push('La tirada de experimentación (' + w.exp.fila + ') hace perder la estación: 0 puntos.');
      else if (LT.total <= nivel) av.push('El Total de Laboratorio (' + LT.total + ') tiene que superar el nivel del hechizo (' + nivel + ').');
      if (spells.has(tkey(x.n))) av.push((x.n || 'Ese hechizo') + ': ya lo conoce.');
      const rest = nivel - acc;
      sum.appendChild(tarjetaPuntos({ titulo: 'Avance del hechizo', antes: cur ? cur.acc : 0, gana: pts, total: nivel, meta: 'Puntos que hacen falta: el nivel del hechizo', mal: !pts,
        filas: [['Total de Laboratorio de ' + tefo(x), LT.total, labTxt(LT)], ['Nivel del hechizo', conSigno(-nivel)]].concat(expPierde() ? [['Experimentación: ' + w.exp.fila, 'pierde la estación']] : []) }));
      sum.appendChild(mx(new Map([[clave(artOf(x.tec), artOf(x.forma)), nivel]])));
      { const mal = aviso(av); if (mal || rest <= 0) sum.appendChild(mal || okLine('Pasa a la ficha, y su texto, en sus notas cifradas, a la biblioteca.')); }
    };
  }

  /* ---- help another magus in the laboratory, in any of its works (AYUDAS). If the magus is his master and what they make is a spell or
     a magic item, the apprentice understands his notes up to its level once it is finished (cifrasInfo, library.js) */
  const magos = () => pjsSorted(false).filter(p => p._id !== pjId && /^(Magus|Maga)$/.test(p.tipo || ''));
  // what that magus does in the laboratory in this same season: { que, obra, inv: the project of his spell or item, { proyecto, hechizo: { n, nivel } } } or null
  const trabajo = id => {
    const e = id && hasta != null ? entriesOf(id).find(x => skey(Number(x.anio), Number(x.est)) === hasta && AYUDAS.some(y => y.k === x.tipo)) : null;
    if (!e) return null;
    // (an item kept secret is not named)
    const l = e.lab || {}, o = e.obj && e.obj.uso !== 'secreto' ? e.obj : null;
    return { que: e.tipo, inv: l.tipo === 'inventar' && l.proyecto ? l : o && o.proyecto ? { proyecto: o.proyecto, hechizo: { n: o.n, nivel: numv(o.nivel) } } : null,
      obra: (e.ca || {}).uso === 'secreto' ? '' : String((e.ca && e.ca.con) || (e.mon && e.mon.n) || (l.hechizos || []).join(', ') || l.nombre || (e.tipo === 'Laboratorio' && e.actividad) || '') };
  };
  const ayudaIni = () => { if (!w.ayuda) w.ayuda = { maestro: '', otro: '', que: '', obra: '', proyecto: '', n: '', nivel: '', alumno: pj.tipo === 'Aprendiz', fin: true }; return w.ayuda; };
  /* what the season would keep, or what is missing: { lab } or { error } */
  function ayudaLab() {
    const a = ayudaIni(), n = a.maestro ? String((S.pj[a.maestro] || {}).nombre || '') : String(a.otro || '').trim(), q = AYUDAS.find(x => x.k === a.que);
    if (habLevel(base, 'Teoría Mágica') < 1) return { error: 'Para ayudar en el laboratorio hace falta al menos 1 en Teoría Mágica.' };
    if (!n) return { error: 'Elige a qué mago ayuda.' };
    if (first(n) === first(pj.nombre)) return { error: 'No puede ayudarse a sí mismo: elige a otro mago.' };
    if (!q) return { error: 'Elige en qué le ayuda.' };
    const l = { tipo: 'ayudar', que: q.k, autor: first(n), autorTxt: n, maestro: a.maestro || '', alumno: !!a.alumno };
    if (!ABRE_NOTAS.includes(q.k)) {
      const obra = String(a.obra || '').trim();
      return q.req && !obra ? { error: 'Escribe en qué trabajo le ayuda.' } : { lab: Object.assign(l, { obra: obra }) };
    }
    const t = trabajo(a.maestro), inv = t && t.que === q.k && t.inv, cosa = q.k === INVENTAR ? 'hechizo' : 'objeto';
    // (a project the magus no longer has in this season, on an entry saved before, stays as it was)
    const pr = a.proyecto ? (inv && inv.proyecto === a.proyecto ? inv : prev && prev.proyecto === a.proyecto ? prev : null) : null;
    const h_ = pr ? pr.hechizo || {} : { n: String(a.n || '').trim(), nivel: numv(a.nivel) };
    // (of an item, its name and its level are only needed for the master's notes; one being prepared has no level yet)
    if (!pr && (cosa === 'hechizo' || a.alumno)) {
      if (!h_.n) return { error: 'Escribe qué ' + cosa + ' ayuda a hacer.' };
      if (!(numv(h_.nivel) >= 1)) return { error: 'Escribe el nivel del ' + (cosa === 'hechizo' ? 'hechizo.' : 'efecto del objeto.') };
    }
    return { lab: Object.assign(l, { proyecto: pr ? a.proyecto : '', hechizo: { n: h_.n || '', nivel: numv(h_.nivel) }, nivel: numv(h_.nivel), fin: pr ? false : !!a.fin }) };
  }
  function drawAyudar() {
    const a = ayudaIni(), t = trabajo(a.maestro), M = magos().map(p => [p._id, p.nombre]);
    // (at the start, what that magus is doing this season)
    if (a.nuevo && t) { a.que = t.que; a.obra = t.obra; a.proyecto = t.inv ? t.inv.proyecto : ''; }
    delete a.nuevo;
    const q = AYUDAS.find(x => x.k === a.que), inv = t && t.inv;
    const otros = [...new Map(lib.filter(x => x.cifra && !ownNotes(pj, x)).map(x => [first(x.cifra), x.cifra])).values()];
    const sinFicha = !a.maestro && (a.otro !== '' || a.sinFicha);
    box.appendChild(field('Mago al que ayuda', sel([['', '— Elige el mago —']].concat(M, [['otro', 'Otro, sin ficha en la saga']]), a.maestro || (sinFicha ? 'otro' : ''), v => { a.sinFicha = v === 'otro'; a.maestro = v === 'otro' ? '' : v; a.otro = ''; a.que = a.obra = a.proyecto = a.n = a.nivel = ''; a.nuevo = true; draw(kind); }), null, 'req'));
    if (sinFicha) box.appendChild(field('Nombre del mago', inp(a.otro, v => { a.otro = v; upd(); }, { list: datalist('dl-ayuda', otros), autocomplete: 'off', placeholder: 'Escrito igual que en los textos de la biblioteca' }), null, 'req'));
    box.appendChild(field('En qué le ayuda', sel([['', '— Elige el trabajo —']].concat(AYUDAS.map(x => [x.k, x.n + (t && t.que === x.k ? ' · lo hace esta estación' : '')])), a.que, v => { a.que = v; a.obra = t && t.que === v ? t.obra : ''; a.proyecto = t && t.que === v && inv ? inv.proyecto : ''; draw(kind); }), null, 'req'));
    if (q && ABRE_NOTAS.includes(q.k)) {
      const hz = q.k === INVENTAR, req = hz || a.alumno ? 'req' : '', suyo = inv && t.que === q.k;
      if (suyo) box.appendChild(field(hz ? 'Hechizo' : 'Objeto', sel([[inv.proyecto, (hz ? txLabel(inv.hechizo || {}) : inv.hechizo.n + (inv.hechizo.nivel ? ' (nivel ' + inv.hechizo.nivel + ')' : '')) + ' · lo hace esta estación'], ['', 'Otro: escribirlo a mano']], a.proyecto, v => { a.proyecto = v; draw(kind); }), null, 'req'));
      else if (a.proyecto) box.appendChild(h('p', { class: 'fh', text: (hz ? 'Hechizo' : 'Objeto') + ': «' + a.n + '»' + (numv(a.nivel) ? ', de nivel ' + a.nivel : '') + '.' }));
      if (!a.proyecto) {
        box.appendChild(h('div', { class: 'fld-row' }, [field(hz ? 'Hechizo que ayuda a hacer' : 'Objeto que ayuda a hacer', inp(a.n, v => { a.n = v; upd(); }, { autocomplete: 'off', placeholder: hz ? 'Nombre del hechizo' : 'Nombre del objeto' }), null, req),
          field(hz ? 'Nivel' : 'Nivel del efecto', inp(a.nivel, v => { a.nivel = v; upd(); }, { type: 'number', min: '1', step: '1', inputmode: 'numeric' }), null, req)]));
        box.appendChild(h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: a.fin ? true : null, onchange: ev => { a.fin = ev.target.checked; upd(); } }), h('span', { text: (hz ? 'El hechizo' : 'El objeto') + ' queda terminado esta estación' })]));
      }
    } else if (q && q.obra) box.appendChild(field(q.obra, inp(a.obra, v => { a.obra = v; upd(); }, { autocomplete: 'off', placeholder: q.ej || '' }), null, q.req ? 'req' : ''));
    // (only a spell or an item opens the master's notes. Who is no longer an apprentice may only have been one in an old season: the master says so)
    const puede = pj.tipo === 'Aprendiz' || S.owner === true;
    if (q && ABRE_NOTAS.includes(q.k) && (puede || a.alumno)) box.appendChild(h('label', { class: 'chk cer' }, [h('input', { type: 'checkbox', checked: a.alumno ? true : null, disabled: puede ? null : true, onchange: ev => { a.alumno = ev.target.checked; draw(kind); } }), h('span', { text: 'Es su maestro' }), h('small', { class: 'fh', text: 'Un aprendiz que ayuda a su maestro a hacer un hechizo o un objeto mágico entiende sus notas cifradas hasta el nivel de ese hechizo o del efecto del objeto' })]));
    box.appendChild(sum);
    upd = () => {
      sum.innerHTML = '';
      const r = ayudaLab(), da = ayudaDe(numv(pjCar(pj).Inteligencia), habLevel(base, 'Teoría Mágica'));
      if (r.error) { sum.appendChild(aviso([r.error])); return; }
      bloq = [];
      const l = r.lab, ya = cif[l.autor] || 0;
      if (!q.sinTotal) sum.appendChild(tarjetaCuenta({ titulo: 'Lo que ayuda', dato: 'En el Total de Laboratorio de ' + l.autorTxt, filas: [['Inteligencia', numv(pjCar(pj).Inteligencia)], ['Teoría Mágica', habLevel(base, 'Teoría Mágica')]], total: [da < 0 ? 'Resta a su Total' : 'Suma a su Total', conSigno(da)], mal: da < 0 }));
      sum.appendChild(h('p', { class: 'fh', text: q.sinTotal ? 'Este trabajo no se calcula con un Total de Laboratorio: la ayuda queda anotada, sin bono.'
        : l.maestro ? 'No se aplica solo: apúntalo en la estación de ' + l.autorTxt + ', en «Otros bonos».' : 'Se apunta en la estación de ' + l.autorTxt + ', en «Otros bonos».' }));
      if (!l.alumno || !ABRE_NOTAS.includes(l.que)) return;
      const que = l.que === INVENTAR ? 'el hechizo' : 'el objeto';
      sum.appendChild(okLine(l.nivel && ya >= l.nivel ? 'Ya entiende las notas cifradas de ' + l.autorTxt + ' hasta nivel ' + ya + '.'
        : l.proyecto ? 'Entenderá las notas cifradas de ' + l.autorTxt + ' hasta ' + (l.nivel ? 'nivel ' + l.nivel : 'el nivel de su efecto') + ' cuando ' + l.autorTxt + ' termine ' + que + ' y pase la estación.'
          : l.fin ? 'Al pasar la estación entenderá las notas cifradas de ' + l.autorTxt + ' hasta nivel ' + l.nivel + '.' : 'Entenderá sus notas cuando ' + que + ' se termine: marca la casilla en la estación en que lo acaben.'));
    };
  }

  /* ---- decipher other magi's notes: the Lab Total in the texts' Technique and Form, as points towards the text's level. It starts with
     as many points as the highest level he already understands of that magus (ArM5 p. 162). One text takes the whole Lab Total and may need
     several seasons; several in one season (same Technique and Form) have to fit in it with what each one still lacks (ArM5, «Actividades
     Múltiples de Laboratorio») */
  const decAcc = id => others.reduce((s, e) => s + textosDesc(e.lab).reduce((n, x) => n + (x.id === id ? numv(x.puntos) : 0), 0), 0);
  const partida = t => Math.min(cif[first(t.cifra)] || 0, numv(t.nivel));
  const llevaDesc = t => partida(t) + decAcc(t._id), faltaDesc = t => Math.max(0, numv(t.nivel) - llevaDesc(t));
  const porDescifrar = t => !!t.cifra && !ownNotes(pj, t) && (cif[first(t.cifra)] || 0) < numv(t.nivel);
  const mismasArtes = (a, b) => artOf(a.tec) === artOf(b.tec) && artOf(a.forma) === artOf(b.forma);
  const ltDesc = t => labTotal(pj, base, t.tec, t.forma, { mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Textos'] });
  // the ticked texts, with the points each one gets this season
  function descifra() {
    const chosen = w.textos.map(id => byId.get(id)).filter(t => t && (porDescifrar(t) || antes.has(t._id)));
    if (!chosen.length) return null;
    const LT = ltDesc(chosen[0]), gasta = chosen.reduce((s, t) => s + faltaDesc(t), 0), av = avisaCogidos(chosen);
    if (chosen.some(t => !mismasArtes(t, chosen[0]))) av.push('En una estación solo se descifran juntos textos de la misma Técnica y Forma.');
    else if (chosen.length > 1 && gasta > LT.total) av.push('Entre todos les faltan ' + gasta + ' puntos y el Total de Laboratorio es ' + LT.total + ': no le da para todos. Quita alguno, o deja solo uno para descifrarlo en varias estaciones.');
    return { LT: LT, gasta: gasta, av: av, L: chosen.map(t => { const pts = chosen.length > 1 ? faltaDesc(t) : Math.max(0, LT.total); return { t: t, puntos: pts, acc: llevaDesc(t) + pts }; }) };
  }
  const antes = new Set(textosDesc(prev).map(x => x.id));   // (the ones of the season being edited)
  function drawDescifrar() {
    const T = lib.filter(t => antes.has(t._id) || porDescifrar(t)), L = T.filter(libre), cogidos = cogidosTxt(T);
    if (cogidos) box.appendChild(cogidos);
    if (!L.length) { if (cogidos) return; box.appendChild(h('p', { class: 'note', text: 'No hay en la biblioteca notas cifradas de otro mago que le falte descifrar.' })); return; }
    box.appendChild(h('span', { class: 'fl', text: 'Notas cifradas que descifra' }));
    box.appendChild(h('p', { class: 'fh', text: 'Puede marcar varios textos si son de la misma Técnica y Forma y el Total de Laboratorio le da para todos.' }));
    textList(L, t => { const n = llevaDesc(t); return n ? ['lleva ' + n + ' de ' + numv(t.nivel) + ' puntos'] : []; }, null, true).forEach(n => box.appendChild(n));
    box.appendChild(modIn());
    box.appendChild(sum);
    upd = () => {
      sum.innerHTML = ''; bloq = [];
      const d = descifra();
      if (!d) { sum.appendChild(h('p', { class: 'fh', text: 'Marca las notas cifradas que estudia.' })); return; }
      const varios = d.L.length > 1;
      // one text: its points, season after season; several: what they lack has to fit in the Lab Total
      const deLT = ['Total de Laboratorio de ' + tefo(d.L[0].t), labTxt(d.LT)];
      if (varios) sum.appendChild(tarjetaCupo({ titulo: 'Puntos que gasta', uni: ['punto', 'puntos'], usa: d.gasta, cabe: d.LT.total, tope: deLT, mal: d.av.length > 0,
        L: d.L.map(x => { const ll = llevaDesc(x.t); return Object.assign(filaTexto(x.t), { v: x.puntos, nota: 'nivel ' + numv(x.t.nivel) + (ll ? ', ya llevaba ' + ll : '') }); }) }));
      else {
        const x = d.L[0], sal = partida(x.t), pts = decAcc(x.t._id);
        sum.appendChild(conDescripcion(tarjetaPuntos({ titulo: 'Descifra «' + (x.t.n || 'Sin nombre') + '»', antes: sal + pts, gana: x.puntos, total: numv(x.t.nivel), meta: 'Puntos que hacen falta: el nivel del texto', mal: d.av.length > 0 || !x.puntos,
          filas: [[deLT[0], d.LT.total, deLT[1]]].concat(sal ? [['Parte de lo que ya entiende', sal, 'De las notas de ' + x.t.cifra + '; cuenta en lo que llevaba']] : []) }), x.t));
      }
      const mal = aviso(d.av);
      if (mal) { sum.appendChild(mal); return; }
      // (a forecast: he understands nothing new until the season is saved and passes)
      const M = new Map();
      d.L.filter(x => x.acc >= numv(x.t.nivel)).forEach(x => { const a = first(x.t.cifra), y = M.get(a) || { n: x.t.cifra, nivel: 0 }; y.nivel = Math.max(y.nivel, numv(x.t.nivel)); M.set(a, y); });
      [...M].forEach(([a, y]) => {
        const ya = cif[a] || 0;
        sum.appendChild(okLine(ya >= y.nivel ? 'Ya entiende las notas de ' + y.n + ' hasta nivel ' + ya + '.' : 'Con esta estación ' + (varios ? 'los' : 'lo') + ' descifra: cuando pase, entenderá las notas de ' + y.n + ' hasta nivel ' + y.nivel + '. Ahora ' + (ya ? 'solo las entiende hasta nivel ' + ya : 'todavía no las entiende') + '.'));
      });
      sum.appendChild(h('p', { class: 'fh', text: 'Descifrar un texto no lo pasa al latín. Para tener una versión que lea cualquier mago, alguien que lo entienda tiene que usar «Traducir textos de laboratorio»: crea un texto nuevo en latín y el original se queda como está.' }));
    };
  }

  /* ---- translate into Latin: Latin × 20 levels a season; another magus' notes need his cipher first */
  const porTraducir = t => !t.traducido && (!!t.cifra || tkey(t.idioma || 'Latín') !== 'latin');   // (once translated, its Latin version is another text)
  function trProblems(t) {
    const out = [];
    if (t.cifra && !ownNotes(pj, t) && (cif[first(t.cifra)] || 0) < numv(t.nivel)) out.push('antes hay que descifrar las notas de ' + t.cifra);
    const idi = t.idioma || 'Latín';
    if (!t.cifra && tkey(idi) !== 'latin' && habLevel(base, idi) < 4) out.push('pide 4 en ' + idi + ' (tiene ' + habLevel(base, idi) + ')');
    return out;
  }
  const suyos = new Set(prev && prev.tipo === 'traducir' ? w.textos : []);   // (the ones of the season being edited)
  const traduce = () => w.textos.map(id => byId.get(id)).filter(t => t && (suyos.has(t._id) || porTraducir(t)));
  function drawTraducir() {
    const T = lib.filter(t => suyos.has(t._id) || porTraducir(t)), L = T.filter(libre), cogidos = cogidosTxt(T);
    if (cogidos) box.appendChild(cogidos);
    if (!L.length) { if (cogidos) return; box.appendChild(h('p', { class: 'note', text: 'Todos los textos de la biblioteca están ya en latín o tienen su versión en latín.' })); return; }
    box.appendChild(h('span', { class: 'fl', text: 'Textos que traduce al latín' }));
    textList(L, trProblems).forEach(n => box.appendChild(n));
    box.appendChild(sum);
    upd = () => {
      sum.innerHTML = ''; bloq = [];
      const chosen = traduce();
      const lat = habLevel(base, 'Latín'), cap = lat * POR_LATIN;
      const cupo = (usa, L) => tarjetaCupo({ titulo: 'Niveles que traduce', uni: NIV, usa: usa, cabe: cap, L: L, tope: ['Niveles que puede traducir en una estación', 'Latín ' + lat + ' × ' + POR_LATIN] });
      if (!chosen.length) { sum.appendChild(cupo(0)); sum.appendChild(h('p', { class: 'fh', text: 'Marca los textos que traduce.' })); return; }
      const niv = chosen.reduce((s, t) => s + numv(t.nivel), 0), av = avisaCogidos(chosen);
      if (niv > cap) av.push('Los niveles suman ' + niv + ' y le caben ' + cap + ' (Latín × ' + POR_LATIN + ').');
      chosen.forEach(t => { const p = trProblems(t); if (p.length) av.push(txLabel(t) + ': ' + p.join('; ') + '.'); });
      sum.appendChild(cupo(niv, chosen.map(t => filaTexto(t, trProblems(t).length > 0))));
      sum.appendChild(aviso(av) || okLine('Cuando pase la estación, la biblioteca tendrá ' + (chosen.length === 1 ? 'un texto nuevo en latín, que podrá leer cualquier mago que sepa latín. El original se queda como está.' : chosen.length + ' textos nuevos en latín, que podrá leer cualquier mago que sepa latín. Los originales se quedan como están.')));
    };
  }

  /* Extracción de vis (ArM5 p. 100): Total de Laboratorio de Creo Vim; un peón de vis Vim por cada diez puntos o fracción, del aura del
     laboratorio donde trabaja (auraLab). El vis va a la reserva de su alianza o a la de la que sirve (servicio.js), y el aura lo nota al calcular el año (aura.js) */
  const tapa = au => (au.al ? S.owner !== true : auraOculta(true));   // (the aura only the master knows)
  const extrae = () => { const LT = labTotal(pj, base, 'Creo', 'Vim', { mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Extracción de vis'] }); return { LT: LT, pe: Math.max(0, Math.ceil(Math.max(0, LT.total) / 10)), au: auraLab(base, pjId) }; };
  function drawExtraer() {
    box.appendChild(modIn());
    box.appendChild(sum);
    const pn = n => n + (n === 1 ? ' peón' : ' peones');
    upd = () => {
      sum.innerHTML = '';
      const { LT, pe, au } = extrae(), av = [], k = base.estSel ? base.estSel() : hasta, anio = Math.floor(k / 10), suya = sagaCov().n;
      if (au.v <= 0) av.push('Hace falta un aura mágica: la vis se extrae del ambiente mágico, y el aura de ' + (au.n || suya) + (tapa(au) ? ' no basta.' : ' es ' + au.v + '.'));
      if (!pe) av.push('Con un Total de Laboratorio de ' + LT.total + ' no extrae ningún peón.');
      const avisos = aviso(av), al = base.servAl || '', futura = k >= skey(...curSeason());
      // (what the entry had already put in the reserve is not counted twice)
      const ya = al ? numv(((((S.av[origId] || {}).serv || {}).hecho || {})[al] || { vis: {} }).vis.Vim) : Object.values(S.vis || {}).filter(v => v.auto === 'extrae-' + origId).reduce((n, v) => n + numv(v.v && v.v.Vim), 0);
      const hay = Math.max(0, (al ? numv((((S.al[al] || {}).ficha || {}).visres || {}).Vim) : numv(reservaVis().arte.Vim)) - ya);
      const otras = extraccionesDe(au.al, anio).filter(x => x.id !== origId), n = otras.length + 1;
      sum.appendChild(h('div', { class: 'ts' + (avisos ? ' mal' : '') }, [h('div', { class: 'ts-t' }, [h('b', { text: avisos ? 'No puede extraer vis' : 'Extrae ' + pn(pe) + ' de vis Vim' }), h('span', { text: 'Un peón por cada diez puntos o fracción' })]),
        h('p', { text: 'Total de Laboratorio de Creo Vim: ' + labTxt(LT) + '.' }), avisos,
        avisos ? null : h('ul', { class: 'ts-c' }, [
          h('li', null, [h('span', null, ['Va a la reserva de vis de ' + (base.serv || suya), h('small', { text: (futura ? 'Entra al pasar de estación.' : 'Entra al guardar: la estación ya ha pasado.') + (base.serv ? ' Es para la alianza a la que sirve.' : ' Para que sea de otra, elígela en «Servicio a una alianza».') })]), h('b', { text: 'Vim ' + hay + ' → ' + (hay + pe) })]),
          h('li', null, [h('span', null, ['Sale del aura de ' + (au.n || suya) + (tapa(au) ? '' : ' (' + au.v + ')'), h('small', { text: 'Cada extracción resta 1 al modificador anual del aura. ' + (n === 1 ? 'Es la única de ' + anio : 'Con las otras de ' + anio + ' (' + otras.map(x => x.pj + ', ' + SEASONS[x.est - 1].toLowerCase()).join('; ') + '), −' + n) + '. '
            + (auraCalculada(au.al, anio) ? 'El aura de ' + anio + ' ya está calculada: habría que calcularla otra vez.' : 'El nivel no baja ahora: se decide al calcular el aura del año.') })]), h('b', { text: '−1' })])])].filter(Boolean)));
    };
  }

  function draw(k) {
    kind = k || '';
    box.innerHTML = '';
    upd = () => {}; alMod = () => {}; bloq = [];
    box.hidden = !kind;
    if (!kind) return;
    if (!/^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '')) box.appendChild(h('p', { class: 'note', text: 'El trabajo de laboratorio es cosa de magos y aprendices.' }));
    ({ aprender: drawAprender, inventar: drawInventar, ayudar: drawAyudar, descifrar: drawDescifrar, traducir: drawTraducir, extraer: drawExtraer })[kind]();
    upd();
  }

  /* what the entry stores (lab) and the spells it puts on the sheet (add) */
  function collect() {
    if (!kind) return { lab: null, add: [] };
    if (bloq.length) return { error: 'No se cumplen los requisitos: ' + bloq[0] };
    if (kind === 'extraer') {
      const { LT, pe, au } = extrae();
      return { lab: { tipo: kind, total: LT.total, peones: pe, arte: 'Vim', mod: numv(w.mod) || 0, aura: au.al }, add: [] };   // (aura: whose it is)
    }
    if (kind === 'aprender') {
      const chosen = w.textos.map(id => byId.get(id)).filter(Boolean);
      if (!chosen.length) return { error: 'Marca al menos un texto del que aprende.' };
      const { t0, LT } = ltTextos(chosen);
      return { lab: { tipo: kind, textos: chosen.map(t => t._id), hechizos: chosen.map(txLabel), tec: t0.tec, forma: t0.forma, total: LT.total, mod: numv(w.mod) || 0,
        sims: chosen.filter(simTx).map(t => ({ id: t._id, sim: simTx(t).n })) },
        add: chosen.filter(t => !spells.has(tkey(t.n))).map(spellOf) };
    }
    if (kind === 'inventar') {
      const cur = projects().get(w.proyecto), x = cur ? cur.hechizo : w.hechizo, nivel = numv(x.nivel);
      if (!String(x.n || '').trim() || !artOf(x.tec) || !artOf(x.forma) || !nivel) return { error: 'Escribe el hechizo que inventa, su Técnica, su Forma y su nivel.' };
      const hech = spellOf(Object.assign({}, x, { n: String(x.n).trim(), tec: artOf(x.tec), forma: artOf(x.forma) }));
      const LT = labTotal(pj, base, hech.tec, hech.forma, { inventar: true, hz: hech, sim: simInv(hech), cont: cont(), foco: w.foco, exp: expBono(), mod: w.mod, rut: rx.bono, horas: rx.horas, pjId: pjId, act: ['Hechizos'] });
      const pts = expPierde() ? 0 : Math.max(0, LT.total - nivel), acc = (cur ? cur.acc : 0) + pts, fin = acc >= nivel && !expPierde();
      const lab = { tipo: kind, proyecto: w.proyecto || ('p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), hechizo: hech, total: LT.total, puntos: pts, acumulado: acc, fin: fin, sim: (simInv(hech) || {}).n || '', mod: numv(w.mod) || 0, foco: !!w.foco, exp: w.exp ? clone(w.exp) : null };
      return { lab: lab, add: fin && !spells.has(tkey(hech.n)) ? [hech] : [] };
    }
    if (kind === 'ayudar') { const r = ayudaLab(); return r.error ? r : { lab: r.lab, add: [] }; }
    if (kind === 'descifrar') {
      const d = descifra();
      if (!d) return { error: 'Marca al menos un texto cifrado que descifra.' };
      const t = d.L[0].t;
      return { lab: { tipo: kind, textos: d.L.map(x => ({ id: x.t._id, n: txLabel(x.t), nivel: numv(x.t.nivel), autor: first(x.t.cifra), autorTxt: x.t.cifra, puntos: x.puntos, acumulado: x.acc })),
        nombre: d.L.map(x => txLabel(x.t)).join(', '), tec: t.tec, forma: t.forma, total: d.LT.total, mod: numv(w.mod) || 0 }, add: [] };
    }
    const chosen = traduce();
    if (!chosen.length) return { error: 'Marca al menos un texto que traduce.' };
    return { lab: { tipo: kind, textos: chosen.map(t => ({ id: t._id, n: txLabel(t) })) }, add: [] };
  }

  /* what there is to work on, for the cards that choose the activity (elegiractividad.js) */
  function hay() {
    const sinUsar = t => !lectores(t).length, N = lib.filter(t => !known(t)), C = lib.filter(porDescifrar), D = lib.filter(porTraducir);
    const nuevos = N.filter(sinUsar), P = [...projects().values()].filter(p => !p.fin), cif_ = C.filter(sinUsar);
    const LT = labTotal(pj, base, 'Creo', 'Vim', { pjId: pjId, act: ['Extracción de vis'] }).total;
    return { nuevos: nuevos.length, alcanza: nuevos.filter(t => numv(t.nivel) <= labTotal(pj, base, t.tec, t.forma, { ajeno: ajeno(t), pjId: pjId, act: ['Hechizos', 'Textos'] }).total).length,
      trabajan: magos().filter(p => trabajo(p._id)).map(p => p.nombre), proyectos: P.length, abiertos: P.map(p => ({ id: p.id, n: p.hechizo.n, acc: p.acc, nivel: numv(p.hechizo.nivel) })), cifrados: cif_.length, cifradosId: cif_.map(t => t._id),
      traducibles: D.filter(sinUsar).length, cogidos: { nuevos: N.length > nuevos.length, cifrados: C.length > cif_.length, traducibles: D.some(t => !sinUsar(t)) }, peones: auraLab(base, pjId).v > 0 ? Math.max(0, Math.ceil(Math.max(0, LT) / 10)) : 0 };
  }
  return { box: box, draw: draw, collect: collect, hay: hay, setEst: k => { cuando = k; if (/^(aprender|descifrar|traducir)$/.test(kind)) draw(kind); }, refresca: () => upd(), setRut: r => { rx.bono = r.bono || 0; rx.horas = r.horas || 0; upd(); alMod(); } };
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
