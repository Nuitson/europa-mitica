/* El generador de hechizos y la ayuda rápida de las guías.
   - openGuiaRapida: una ventana con los efectos de una Técnica y una Forma (js/app/guias.js), con los que están al alcance
     marcados y, para cada uno, cuántas magnitudes caben todavía sobre su base. Se abre desde la ficha (un hechizo, o una casilla
     de la tabla de totales) y desde el generador.
   - openGenerador: diseña un hechizo: Técnica y Forma, efecto de la guía (da la base), Alcance, Duración y Objetivo
     (cada uno suma magnitudes), complejidad, nombre, descripción y etiquetas. El nivel sale solo (base + magnitudes: 1 por
     magnitud hasta el nivel 5, 5 a partir de ahí). Se puede rellenar «paso a paso» o en un «formulario» con todo a la vista.
     No tiene maestría: un hechizo nuevo la empieza en 0.
   o: { tec, forma, totales(t, f) → { form, esp, espSin (null: herido, no puede) } | null, labTotal(t, f, { obj }) → el Total de laboratorio del mago al inventar | null, quien (nombre del personaje),
        pj y c (su ficha y su cálculo: de sus Virtudes salen los Alcances, Duraciones y Objetivos de sus Misterios, saga/rdomisterio.js; sin pj, los de todas), alAnadir(x) → true si se guardó,
        textoAnadir, master, pjId (el mago que sale elegido para «Añadir a los proyectos del mago»), sinProyectos (sin ese botón:
        desde un objetivo, donde el diseño vuelve al objetivo), poder (diseña el poder de una criatura, que se hace como un hechizo:
        sin el total de lanzamiento ni ritual pendiente del máster; saga/criaturaelige.js) }
   «Añadir a los proyectos del mago» (si hay una saga abierta con magos y se puede escribir) guarda el diseño como proyecto del
   mago elegido: un objetivo «Inventar un hechizo» con el hechizo entero (saga/proyectos.js). */
import { destello } from './efectos.js';
import { ABBR, apaga, ARTS_F, ARTS_T, artChip, h, load, norm, store } from './base.js';
import { conIcono } from './estandarte.js';
import { openModal, toast } from './saga/core.js';
import { conAvances, ritualAvance } from './saga/avances.js';
import { comoMisterio, duracionTxt, gruposMisterio, misteriosDe, paramDe, RECURRENTE } from './saga/rdomisterio.js';
import { anadirProyecto, magosProyecto } from './saga/proyectos.js';
import { limites } from './saga/hechizoregla.js';
import { afectaTxt, baseAfecta, vale } from './saga/afecta.js';
import { editorAfecta } from './saga/afectaed.js';
import { ALCANCES as ALC_L, basesDe, DURACIONES as DUR_L, ETQ, ETQ_TODAS, etiquetas, grupoDe, guiaDe, magsMax, nivelDe, OBJETIVOS as OBJ_L, SOLO_RITUAL } from './guias.js';

const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n);
const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
const fmt = n => String(Math.round(n * 10) / 10).replace('.', ',');
const mag = (lista, v) => { const x = lista.find(y => y[0] === v); return x ? x[1] : 0; };
const arrib5 = n => Math.ceil(n / 5) * 5;
/* «Individuo base: un humano de hasta tamaño +1»; vacío cuando la hoja solo trae imágenes */
const baseTxt = forma => { const b = basesDe(forma)[0]; const t = b ? b.x.replace(/^individuo base\s*[,:]?\s*(de\s+)?/i, '').replace(/[:\s]+$/, '') : ''; return t ? 'Individuo base: ' + t : ''; };

/* hasta dónde llega cada alcance (el libro no da metros: es lo que dice la regla) */
const DISTANCIA = { 'Personal': 'el propio lanzador', 'Toque': 'lo que toca', 'Ojo': 'lo que mira', 'Voz': 'hasta donde llega su voz', 'Vista': 'todo lo que ve', 'Conexión Arcana': 'a cualquier distancia, con una conexión' };
/* a quién alcanza cada Objetivo (tamaños base de hechizoregla.js: un Grupo son diez individuos, una Sala cien, una Estructura diez salas, un Límite cien metros de diámetro) */
const AFECTADOS = { 'Individuo': '1 individuo', 'Círculo': 'lo que cabe en un círculo', 'Parte': 'una parte de un individuo', 'Grupo': 'hasta ~10 individuos', 'Habitación': 'todos en una habitación (~100)', 'Sala': 'todos en una sala (~100)', 'Estructura': 'toda una estructura (~1000)', 'Límite': 'todo un lugar (~100 m)' };
const afectados = obj => { const n = String(obj).replace(/\s*\(.*$/, ''), d = AFECTADOS[n] || AFECTADOS[(/como ([^)]+)\)/.exec(obj) || [])[1]] || (comoMisterio('obj', n) ? n + ' (como ' + comoMisterio('obj', n) + ')' : ''); return 'Afecta a: ' + (d || n); };
const distancia = alc => { const n = String(alc).replace(/\s*\(.*$/, ''), d = DISTANCIA[n] || DISTANCIA[(/como ([^)]+)\)/.exec(alc) || [])[1]] || (comoMisterio('alc', n) ? 'como ' + comoMisterio('alc', n) : ''); return 'Alcance ' + n + (d ? ' (' + d + ')' : ''); };

/* ---------------------------------------------------------------- los efectos de una guía, como fichas */
/* tope: el nivel más alto que se puede lanzar (null: sin límite); pick(entrada, efecto): al elegir una, o null para solo mirar */
function fichasDeEfectos(g, tope, pick, sel) {
  const grid = h('div', { class: 'gl gl-modal' });
  if (!g) return grid;
  g.cats.forEach(c => {
    const card = h('section', { class: 'gl-c' });
    if (c.nombre) card.appendChild(h('h4', { class: 'gl-n', text: c.nombre }));
    if (c.nota) card.appendChild(h('p', { class: 'gl-nota', text: c.nota }));
    if (c.lead) card.appendChild(h('p', { class: 'gl-lead', text: c.lead }));
    if (c.ref) card.appendChild(h('p', { class: 'gl-ref', text: c.ref }));
    const ul = h('ul', { class: 'gl-l' });
    c.entradas.forEach(e => {
      if (e.ref) { ul.appendChild(h('li', { class: 'ref' }, h('span', { class: 'gl-t', text: e.txt }))); return; }
      const alcanza = e.num != null && (tope == null || e.num <= tope);
      const m = e.num != null && tope != null ? magsMax(e.num, tope) : null;
      const body = [h('span', { class: 'gl-lv', text: e.nivel === 'General' ? 'Gen.' : e.nivel }), h('span', { class: 'gl-t' }, [e.txt,
        m != null && m >= 0 ? h('small', { class: 'gl-m', text: m === 0 ? 'ya sin magnitudes de sobra' : 'caben ' + plural(m, 'magnitud', 'magnitudes') + ' más' }) : null])];
      const li = h('li', { class: (alcanza ? '' : 'lejos') + (sel && sel(e, c) ? ' on' : ''), 'data-n': e.num == null ? '' : String(e.num), 'data-e': c.nombre + ' ' + c.lead });
      if (pick && e.num != null) {
        const b = h('button', { type: 'button', class: 'gl-pick', 'aria-pressed': sel && sel(e, c) ? 'true' : 'false', title: 'Usar este efecto: base ' + e.num }, body);
        b.addEventListener('click', () => pick(e, c, li));
        li.appendChild(b);
      } else body.forEach(x => li.appendChild(x));
      ul.appendChild(li);
    });
    if (ul.children.length) card.appendChild(ul);
    grid.appendChild(card);
  });
  return grid;
}

/* ---------------------------------------------------------------- ayuda rápida */
/* o: { tec, forma, tope, que (a qué corresponde el tope), onGenerar() } */
function openGuiaRapida(o) {
  const g = guiaDe(o.tec, o.forma);
  const body = [h('div', { class: 'info-head' }, [artChip(o.tec), artChip(o.forma),
    o.tope != null ? h('span', { class: 'info-lv', text: 'hasta el nivel ' + fmt(Math.floor(o.tope)) }) : null])];
  if (o.que) body.push(h('p', { class: 'fh', text: o.que }));
  if (!g) { body.push(h('p', { class: 'note', text: 'No hay guía de ' + o.tec + ' ' + o.forma + ' en las hojas de la saga.' })); openModal('Guía de ' + o.tec + ' ' + o.forma, body, []); return; }
  const q = h('input', { type: 'search', placeholder: 'Buscar un efecto…', 'aria-label': 'Buscar un efecto' });
  const solo = h('input', { type: 'checkbox', id: 'gr-solo', checked: o.tope != null ? true : null });
  const soloL = h('label', { class: 'chk', for: 'gr-solo' }, [solo, h('span', { text: 'Solo los que llegan' })]);
  const cnt = h('span', { class: 'gl-cnt', 'aria-live': 'polite' });
  const bar = h('div', { class: 'gl-tools' }, [q].concat(o.tope != null ? [soloL] : [], [cnt]));
  const box = h('div');
  const bs = baseTxt(o.forma);
  function draw() {
    const w = norm(q.value).split(/\s+/).filter(Boolean);
    box.replaceChildren(fichasDeEfectos(g, o.tope, null));
    let n = 0, t = 0;
    box.querySelectorAll('.gl-c').forEach(c => {
      let vis = 0;
      c.querySelectorAll('.gl-l li').forEach(li => {
        if (li.classList.contains('ref')) return;
        const ok = (!solo.checked || !li.classList.contains('lejos')) && w.every(x => norm(li.textContent + ' ' + (li.dataset.e || '')).includes(x)) && (li.dataset.n !== '' || true);
        li.hidden = !ok; if (ok) vis++;
      });
      c.hidden = !vis; t++; if (vis) n++;
    });
    cnt.textContent = n + ' de ' + t + ' efectos';
  }
  q.addEventListener('input', draw); solo.addEventListener('change', draw);
  body.push(bar);
  if (bs) body.push(h('p', { class: 'fh', text: bs }));
  body.push(box);
  const acts = [];
  const ficha = h('a', { class: 'btn ghost', href: '#guias-hechizos--' + o.forma.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + '--' + g.id, text: 'Abrir la guía entera' });
  acts.push(ficha);
  if (o.onGenerar) acts.push(conIcono(h('button', { type: 'button', class: 'btn', onclick: () => { close(); o.onGenerar(); } }, 'Diseñar un hechizo'), 'pluma'));
  const close = openModal('Guía de ' + o.tec + ' ' + o.forma, body, acts);
  ficha.addEventListener('click', () => close());
  const card = document.querySelector('.modal-card');
  if (card) card.classList.add('info', 'gr');
  draw();
}

/* el botón «^» que minimiza el tarjetón (queda solo la cabecera); el estado se recuerda para todos los diseñadores */
function botonMinimizar(res) {
  const b = h('button', { type: 'button', class: 'sh-plg gn-min', html: '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d="M2 8.2 6 4l4 4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' });
  const pon = mini => { res.classList.toggle('gn-mini', mini); b.setAttribute('aria-expanded', String(!mini)); b.setAttribute('aria-label', mini ? 'Mostrar el resumen' : 'Minimizar el resumen'); b.title = mini ? 'Mostrar' : 'Minimizar'; };
  b.addEventListener('click', () => { const m = !res.classList.contains('gn-mini'); store('gen:tarjeton', m ? '1' : null); pon(m); });
  pon(load('gen:tarjeton') === '1');
  return b;
}

/* ---------------------------------------------------------------- generador */
const PASOS = ['Artes', 'Efecto', 'Alcance, duración y objetivo', 'Nombre y descripción'];
function openGenerador(o) {
  o = o || {};
  const g = { tec: o.tec || '', forma: o.forma || '', base: null, guia: '', alc: 'Personal', dur: 'Momentáneo', cond: '', dur2: 'Momentáneo', obj: 'Individuo', comp: 0, compTxt: '', rec: 0, n: '', desc: '', etq: null, ritual: false };
  let modo = load('gen:modo') === 'formulario' ? 'formulario' : 'pasos', paso = o.tec && o.forma ? 1 : 0;
  const ALCANCES = conAvances(ALC_L, 'alc'), DURACIONES = conAvances(DUR_L, 'dur'), OBJETIVOS = conAvances(OBJ_L, 'obj');   // (with those the saga has discovered)
  // those of his Mysteries and other Virtues (saga/rdomisterio.js), each group under the Virtue that gives it; a creature's power has none
  const MIST = o.poder ? [] : misteriosDe(o.pj, o.c), GR = { alc: gruposMisterio(MIST, 'alc'), dur: gruposMisterio(MIST, 'dur'), obj: gruposMisterio(MIST, 'obj') };
  const LISTA = { alc: ALCANCES, dur: DURACIONES, obj: OBJETIVOS }, propio = (k, n) => (LISTA[k].some(x => x[0] === n) ? null : paramDe(MIST, k, n));
  const magDe = k => { const p = propio(k, g[k]); return p ? p.m + (p.seg ? mag(DURACIONES, g.dur2) : 0) : mag(LISTA[k], g[k]); };
  const durTxt = () => { const p = propio('dur', g.dur); return p ? duracionTxt(p, g.cond, g.dur2) : g.dur; };
  const magsTot = () => magDe('alc') + magDe('dur') + magDe('obj') + g.comp + g.rec;
  const soloRit = (k, n) => { const p = propio(k, n); return p ? !!p.rit || (!!p.seg && n === g[k] && soloRit('dur', g.dur2)) : k !== 'alc' && (SOLO_RITUAL.has(n) || ritualAvance(n)); };
  const ritualForzado = () => soloRit('dur', g.dur) || soloRit('obj', g.obj) || soloRit('alc', g.alc) || g.rec > 0;
  const esRitual = () => g.ritual || ritualForzado();
  const nivelBruto = () => (g.base == null ? null : nivelDe(g.base, magsTot()));
  const nivel = () => { const l = nivelBruto(); return l == null ? null : esRitual() ? Math.max(20, arrib5(l)) : l; };
  const etqAct = () => g.etq || etiquetas({ n: g.n, tec: g.tec, forma: g.forma, desc: g.desc });

  /* 1 Artes */
  const optsArt = (arr, v, vacio) => [h('option', { value: '', text: vacio })].concat(arr.map(a => h('option', { value: a, text: a, selected: a === v ? true : null })));
  const tecS = h('select', { id: 'gn-tec', 'aria-label': 'Técnica' }, optsArt(ARTS_T, g.tec, 'Elige la Técnica'));
  const formaS = h('select', { id: 'gn-forma', 'aria-label': 'Forma' }, optsArt(ARTS_F, g.forma, 'Elige la Forma'));
  const sArtes = h('section', { class: 'gn-s' }, [h('h3', { text: 'Artes' }),
    h('p', { class: 'fh', text: 'La Técnica es lo que hace el hechizo (Crear, Entender, Transformar, Destruir, Controlar) y la Forma, sobre qué.' }),
    h('div', { class: 'gn-fila' }, [h('label', { for: 'gn-tec' }, [h('span', { class: 'fl', text: 'Técnica' }), tecS]), h('label', { for: 'gn-forma' }, [h('span', { class: 'fl', text: 'Forma' }), formaS])])]);

  /* 2 Efecto */
  const efQ = h('input', { type: 'search', placeholder: 'Buscar un efecto…', 'aria-label': 'Buscar un efecto de la guía' });
  const efBox = h('div');
  const baseIn = h('input', { type: 'number', min: '1', inputmode: 'numeric', 'aria-label': 'Base a mano', style: 'width:6em' });
  const efInfo = h('p', { class: 'fh' });
  const sEfecto = h('section', { class: 'gn-s' }, [h('h3', { text: 'Efecto' }), efInfo,
    h('div', { class: 'gl-tools' }, [efQ]), efBox,
    h('div', { class: 'gn-mano' }, [h('label', null, [h('span', { class: 'fl', text: '¿No está en la guía? Escribe su base a mano' }), baseIn])])]);
  function drawEfecto() {
    const gd = guiaDe(g.tec, g.forma);
    const bs = baseTxt(g.forma);
    efInfo.textoArtes = !g.tec || !g.forma ? 'Elige antes la Técnica y la Forma.' : gd
      ? 'El efecto que elijas da la base del hechizo: su nivel en la guía.' + (bs ? ' ' + bs : '')
      : 'No hay guía de ' + g.tec + ' ' + g.forma + ' en las hojas; escribe la base a mano.';
    const w = norm(efQ.value).split(/\s+/).filter(Boolean);
    efBox.replaceChildren(fichasDeEfectos(gd, null, (e, c) => { g.base = e.num; g.guia = (c.nombre ? c.nombre + ': ' : '') + (c.lead ? c.lead + ' ' : '') + e.txt; baseIn.value = ''; pend = false; drawEfecto(); ponAfecta(); drawRes(); avanza(); },
      (e, c) => g.guia && g.base === e.num && g.guia === (c.nombre ? c.nombre + ': ' : '') + (c.lead ? c.lead + ' ' : '') + e.txt));
    efBox.querySelectorAll('.gl-c').forEach(c => {
      let vis = 0;
      c.querySelectorAll('.gl-l li').forEach(li => { const ok = w.every(x => norm(li.textContent + ' ' + (li.dataset.e || '')).includes(x)); li.hidden = !ok; if (ok) vis++; });
      c.hidden = !vis;
    });
    efQ.hidden = !gd;
  }
  efQ.addEventListener('input', drawEfecto);
  // elegida la base, se pasa solo a Alcance, duración y objetivo (en el formulario, se desplaza hasta ahí); con la base a mano, al dar Intro o salir del campo
  let pend = false, avanza = () => {};
  baseIn.addEventListener('input', () => { const v = parseInt(baseIn.value, 10); g.base = v > 0 ? v : null; g.guia = ''; pend = g.base != null; efBox.querySelectorAll('.on').forEach(x => x.classList.remove('on')); ponAfecta(); drawRes(); });
  baseIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (pend) { pend = false; avanza(); } } });
  baseIn.addEventListener('blur', e => { if (pend && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('button'))) { pend = false; avanza(); } });
  const cambiaArte = () => { g.tec = tecS.value; g.forma = formaS.value; g.base = null; g.guia = ''; baseIn.value = ''; drawEfecto(); ponAfecta(); drawRes(); };
  tecS.addEventListener('change', cambiaArte); formaS.addEventListener('change', cambiaArte);

  /* 3 Alcance, duración, objetivo y complejidad */
  const selRDO = (lab, lista, k) => {
    const op = (n, t, rit) => h('option', { value: n, text: t + (rit ? ' · ritual' : ''), selected: n === g[k] ? true : null });
    const s = h('select', { 'aria-label': lab }, lista.map(([n, m]) => op(n, n + ' (+' + m + ')', soloRit(k, n))).concat(GR[k].map(([m, ps]) => [m, ps.filter(p => propio(k, p.n))]).filter(x => x[1].length).map(([m, ps]) =>
      h('optgroup', { label: m.n }, ps.map(p => op(p.n, p.n + (p.cond ? ' [condición]' : '') + ' (+' + p.m + (p.seg ? ' y otra Duración' : '') + ')', p.rit))))));
    s.addEventListener('change', () => { g[k] = s.value; drawMist(); drawRes(); });
    return h('label', null, [h('span', { class: 'fl', text: lab }), s]);
  };
  // what the ones of a Mystery ask for (a condition, a second Duration) and what they do, with their book
  const condIn = h('input', { type: 'text', maxlength: '80', placeholder: 'Toque el hierro, diga su nombre…', 'aria-label': 'Condición de la Duración' });
  condIn.addEventListener('input', () => { g.cond = condIn.value.replace(/[[\]]/g, ''); drawRes(); });
  const dur2S = h('select', { 'aria-label': 'Segunda Duración' }, DURACIONES.map(([n, m]) => h('option', { value: n, text: n + ' (+' + m + ')' + (soloRit('dur', n) ? ' · ritual' : '') })));
  dur2S.addEventListener('change', () => { g.dur2 = dur2S.value; drawRes(); });
  const condL = h('label', { class: 'gn-ancho' }, [h('span', { class: 'fl', text: 'Condición' }), condIn]), dur2L = h('label', null, [h('span', { class: 'fl', text: 'Al activarse, dura' }), dur2S]);
  const mistFila = h('div', { class: 'gn-fila', hidden: true }), mistTxt = h('div', { 'aria-live': 'polite' });
  function drawMist() {
    const d = propio('dur', g.dur);
    const f = [d && d.cond && condL, d && d.seg && dur2L].filter(Boolean);
    mistFila.replaceChildren(...f); mistFila.hidden = !f.length;
    mistTxt.replaceChildren(...['alc', 'dur', 'obj'].map(k => propio(k, g[k])).filter(Boolean).map(p => h('p', { class: 'fh' }, [h('b', { text: p.n }), ': ' + p.t + '. Como ' + p.como + ' (' + p.o.ref + ').'])));
  }
  const recS = MIST.some(m => m.recurrente) ? h('select', { 'aria-label': 'Hechizo recurrente' }, RECURRENTE.map(([n, m]) => h('option', { value: String(m), text: n + (m ? ' (+' + m + ') · ritual' : '') }))) : null;
  if (recS) recS.addEventListener('change', () => { g.rec = Number(recS.value); drawRes(); });
  const compIn = h('input', { type: 'number', inputmode: 'numeric', value: '0', style: 'width:6em', 'aria-label': 'Magnitudes de complejidad' });
  const compT = h('input', { type: 'text', placeholder: 'Tamaño, requisito de Rego, antinatural…', maxlength: '80', 'aria-label': 'Qué añade complejidad' });
  compIn.addEventListener('input', () => { g.comp = Math.max(0, parseInt(compIn.value, 10) || 0); drawRes(); });
  compT.addEventListener('input', () => { g.compTxt = compT.value; });
  /* what the spell changes (saga/afecta.js), when its base gives, improves or takes away something: it goes with the spell and, on casting it, onto whoever it is cast on */
  const afEd = editorAfecta({ piezas: [], sug: [] });
  const afH = h('p', { class: 'fh' });
  const sAfecta = h('div', { class: 'gn-afecta', hidden: true }, [h('h3', { text: '¿A qué afecta?' }), afH, afEd.el]);
  let afBase = '';
  function ponAfecta() {
    const b = o.poder || !g.tec || !g.forma || g.base == null ? null : baseAfecta(g.tec, g.forma, g.guia, g.base), k = b ? [g.tec, g.forma, g.guia, g.guia ? g.base : ''].join('|') : '';
    sAfecta.hidden = !b;
    if (k === afBase) return;   // (the same base: what was chosen stays)
    afBase = k;
    afH.textContent = g.guia ? 'Lo que esta base cambia en quien lo recibe. Al lanzarlo desde la ficha, eliges sobre quién y se suma solo.' : 'Con la base a mano: si otorga, mejora o quita algo, dilo aquí. Al lanzarlo desde la ficha, eliges sobre quién y se suma solo.';
    afEd.pon(b ? b.piezas : [], { sug: b ? b.sug : [] });
  }
  const sRdo = h('section', { class: 'gn-s' }, [sAfecta, h('h3', { text: 'Alcance, duración y objetivo' }),
    h('p', { class: 'fh', text: 'Cada uno suma las magnitudes que dice entre paréntesis.' }),
    h('div', { class: 'gn-fila' }, [selRDO('Alcance', ALCANCES, 'alc'), selRDO('Duración', DURACIONES, 'dur'), selRDO('Objetivo', OBJETIVOS, 'obj')]),
    mistFila, mistTxt, recS ? h('div', { class: 'gn-fila' }, [h('label', null, [h('span', { class: 'fl', text: 'Recurrente (Hechizos Cadentes)' }), recS])]) : null,
    h('div', { class: 'gn-fila' }, [h('label', null, [h('span', { class: 'fl', text: 'Magnitudes de complejidad' }), compIn]), h('label', { class: 'gn-ancho' }, [h('span', { class: 'fl', text: 'Qué las añade' }), compT])]),
    h('p', { class: 'fh', text: 'Como regla general, en el caso de que el hechizo aumentara su poder, cada requisito sumaría al menos una magnitud al nivel del hechizo.' })]);

  /* 4 Nombre, descripción y etiquetas */
  const que = o.poder ? 'poder' : 'hechizo';
  const nIn = h('input', { type: 'text', maxlength: '80', placeholder: 'Nombre del ' + que, 'aria-label': 'Nombre del ' + que, autocomplete: 'off' });
  const dIn = h('textarea', { rows: '4', 'aria-label': 'Descripción', placeholder: 'Qué hace, cómo se lanza, sus efectos…' });
  nIn.addEventListener('input', () => { g.n = nIn.value; drawRes(); });
  dIn.addEventListener('input', () => { g.desc = dIn.value; });
  const ritIn = h('input', { type: 'checkbox', id: 'gn-rit' });
  ritIn.addEventListener('change', () => { g.ritual = ritIn.checked; drawRes(); });
  const ritL = h('label', { class: 'chk', for: 'gn-rit' }, [ritIn, h('span', { text: 'Es un ritual' })]);
  const ritNota = h('p', { class: 'fh' });
  const etqBox = h('div', { class: 'gn-etq', role: 'group', 'aria-label': 'Etiquetas' });
  function drawEtq() {
    const act = etqAct();
    etqBox.replaceChildren(...Object.entries(ETQ).map(([gr, lista]) => h('div', { class: 'gn-gr' }, [h('span', { class: 'fl', text: gr })].concat(lista.map(e => {
      const b = h('button', { type: 'button', class: 'etq' + (act.includes(e) ? ' on' : ''), 'aria-pressed': String(act.includes(e)), text: e });
      b.addEventListener('click', () => { const cur = etqAct().slice(); const i = cur.indexOf(e); if (i >= 0) cur.splice(i, 1); else cur.push(e); g.etq = cur; drawEtq(); });
      return b;
    })))));
  }
  const sNombre = h('section', { class: 'gn-s' }, [h('h3', { text: 'Nombre y descripción' }),
    h('label', null, [h('span', { class: 'fl', text: 'Nombre' }), nIn]), h('label', null, [h('span', { class: 'fl', text: 'Descripción' }), dIn]),
    h('div', { class: 'gn-fila' }, [ritL]), ritNota,
    h('p', { class: 'fl', text: 'Etiquetas (para qué sirve)' }), etqBox]);

  /* el resumen, siempre a la vista */
  const res = h('div', { class: 'gn-res', 'aria-live': 'polite' });
  const minBtn = botonMinimizar(res);
  let detAbierto = false;
  function drawRes() {
    ritIn.checked = esRitual(); ritIn.disabled = ritualForzado();
    ritNota.textContent = ritualForzado() ? 'Un ' + que + (soloRit('dur', g.dur) ? ' con esta duración' : soloRit('obj', g.obj) ? ' con este objetivo' : soloRit('alc', g.alc) ? ' con este alcance' : ' recurrente') + ' debe ser un ritual.' : !esRitual() ? ''
      : o.poder ? 'Un efecto ritual es un Poder Ritual: como poco de nivel 20.' : 'Los hechizos rituales tardan más en lanzarse que los formulaicos y requieren el uso de vis. Un jugador necesita que el máster lo apruebe.';
    const L = nivel(), b = nivelBruto();
    res.replaceChildren(minBtn);
    if (!g.tec || !g.forma) { res.appendChild(h('p', { class: 'fh', text: 'Elige la Técnica y la Forma para empezar.' })); drawEtq(); return; }
    // el tarjetón: el nivel y si se lanza sin fatigarse; debajo la composición y, debajo, el texto de la base, la distancia y las magnitudes
    const tot = o.totales ? o.totales(g.tec, g.forma) : null, labT = o.labTotal && L != null ? o.labTotal(g.tec, g.forma, { obj: g.obj }) : null;
    const rit = esRitual(), need = tot && L != null ? Math.ceil(L - tot.form - 1e-9) : null;
    const labFrase = labT == null || L == null ? '' : labT <= L ? 'no se puede inventar (Total ' + labT + ', no supera ' + L + ')' : plural(Math.ceil(L / (labT - L)), 'estación', 'estaciones') + ' en el laboratorio (Total ' + labT + ')';
    // la cabecera, en una línea: «Nivel N» a la izquierda y, a la derecha, lo que cuesta lanzarlo de forma ESPONTÁNEA (sin fatiga, o el dado que hace falta con fatiga) y las estaciones de laboratorio
    const k = t => h('small', { class: 'gn-k', text: t }), n_ = (t, c) => h('b', { class: 'gn-n' + (c ? ' ' + c : ''), text: String(t) });
    const tr = (...x) => h('span', { class: 'gn-t' }, x.reduce((r, e, i) => r.concat(i ? [' ', e] : [e]), []));
    const izq = h('span', { class: 'gn-izq' }, [h('span', { class: 'fl', text: ABBR[g.tec] + ABBR[g.forma] }), h('b', { class: 'gn-nv', text: L == null ? 'Nivel —' : 'Nivel ' + L })]);
    const der = [];
    // espontáneo: sin fatiga con total ÷ 5 (sin dado); con fatiga, (total + dado) ÷ 2, o sea dado ≥ 2 × nivel − total
    const needEsp = tot && L != null ? Math.ceil(2 * L - tot.form - 1e-9) : null;
    if (L != null && tot && !o.poder) {
      if (rit) der.push(tr(k('ritual: cuesta Fatiga')));
      else if (tot.espSin != null && tot.espSin + 1e-9 >= L) der.push(tr(k('sin fatiga')));
      else if (tot.esp == null) der.push(tr(k(tot.espSin == null ? 'incapacitado: no puede lanzar' : 'herido: solo sin fatiga, y no llega')));
      else if (needEsp <= 0) der.push(tr(k('con fatiga, sin dado')));
      else if (needEsp > 50) der.push(tr(k('fuera de alcance')));
      else der.push(tr(k('un'), n_('+' + needEsp, 'dado'), k('en el dado' + (needEsp > 10 ? ' (doblando)' : ''))));
    }
    if (L != null && labT != null) der.push(labT <= L ? tr(k('no se puede inventar')) : (n => tr(n_(n, 'lab'), k(n === 1 ? 'estación de laboratorio' : 'estaciones de laboratorio')))(Math.ceil(L / (labT - L))));
    res.appendChild(h('div', { class: 'gn-niv gn-cab' }, [izq, h('span', { class: 'gn-der' }, der)]));
    if (b == null) { res.appendChild(h('p', { class: 'gn-lin', text: 'Elige un efecto de la guía (o escribe su base a mano) para ver el nivel.' })); drawEtq(); ok(); return; }
    const mm = m => '+' + m;
    res.appendChild(h('p', { class: 'gn-lin gn-comp', text: 'Base ' + g.base + ' + ' + durTxt() + ' ' + mm(magDe('dur')) + ' + ' + g.alc + ' ' + mm(magDe('alc')) + ' + ' + g.obj + ' ' + mm(magDe('obj'))
      + (g.rec ? ' + recurrente ' + mm(g.rec) : '')
      + (g.comp ? ' + ' + plural(g.comp, 'magnitud', 'magnitudes') + ' de más' : '') + ' = ' + b + (rit && L !== b ? ' · ritual: ' + L : '') }));
    const txtBase = g.guia ? g.guia : g.base != null ? 'base escrita a mano' : '';
    res.appendChild(h('p', { class: 'gn-lin gn-base', title: g.guia || null }, [h('span', { class: 'gn-bt', text: txtBase }), h('span', { class: 'gn-d', text: ' · ' + distancia(g.alc) + ' · ' + afectados(g.obj) })]));
    const det = [];
    if (L != null) {
      limites({ nivel: L, alc: g.alc, dur: g.dur, obj: g.obj, ritual: rit }).av.filter(t => !/^Anillo:/.test(t)).forEach(t => det.push(h('p', { class: 'fh', role: 'status', text: '⚠ ' + t })));
      ['alc', 'dur', 'obj'].forEach(k => { const p = propio(k, g[k]), t = p && p.av ? p.av(g) : ''; if (t && !det.some(e => e.textContent === '⚠ ' + t)) det.push(h('p', { class: 'fh', role: 'status', text: '⚠ ' + t })); });
      const nAv = det.length;
      if (!o.poder) {
        const llega = v => (v == null ? '— (herido)' : (v + 1e-9 >= L ? 'sí' : 'no') + ' (hasta ' + fmt(v) + ')');
        if (tot) det.push(h('p', { class: 'gn-puede' }, [h('b', { text: (o.quien || 'El personaje') + ': ' }),
          'formulaico ' + (tot.form + 1e-9 >= L ? 'sí' : 'no') + ' (' + fmt(tot.form) + ') · espontáneo con fatiga ' + llega(tot.esp) + ' · sin fatiga ' + llega(tot.espSin) + '.']));
        else det.push(h('p', { class: 'fh', text: 'Total de lanzamiento (sin el dado) que hace falta: formulaico ' + L + ' · espontáneo con fatiga ' + L * 2 + ' · sin fatiga ' + L * 5 + '. En el laboratorio, cada estación suma el Total de laboratorio menos el nivel hasta juntar el nivel; con un mago elegido, aquí sale la tirada y las estaciones.' }));
        if (tot && !rit) det.push(h('p', { class: 'fh', text: 'Formulaico: ' + (need <= 0 ? 'se lanza sin fatiga.' : 'sin fatiga hace falta un +' + need + ' en el dado; con 1 nivel de Fatiga, ' + (need > 10 ? 'basta un +' + (need - 10) : 'sirve cualquier dado') + '.') + ' Espontáneo: sin fatiga con el total ÷ 5 y sin dado; con fatiga, (total + dado) ÷ 2.' }));
        if (labFrase) det.push(h('p', { class: 'fh', text: 'Laboratorio: ' + labFrase + '.' }));
      }
      res._avisos = nAv;
    }
    if (det.length) {
      const dt = h('details', { class: 'gn-mas', open: detAbierto ? true : null }, [h('summary', { text: 'Más detalle' + (res._avisos ? ' · ⚠ ' + plural(res._avisos, 'aviso', 'avisos') : '') })].concat(det));
      dt.addEventListener('toggle', () => { detAbierto = dt.open; });
      res.appendChild(dt);
    }
    drawEtq();
    ok(); // refresh the buttons
  }
  const secs = [sArtes, sEfecto, sRdo, sNombre];
  const body = h('div', { class: 'gn' });
  const modoS = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Cómo rellenarlo' });
  [['pasos', 'Paso a paso'], ['formulario', 'Formulario']].forEach(([k, t]) => modoS.appendChild(h('button', { type: 'button', class: 'seg', 'data-m': k, 'aria-pressed': String(modo === k), onclick: () => { modo = k; store('gen:modo', k); vista(); } }, t)));
  const pasoT = h('p', { class: 'gn-paso' });
  body.append(modoS, pasoT, ...secs, res);

  const atras = h('button', { type: 'button', class: 'btn ghost' }, 'Atrás');
  const sigue = h('button', { type: 'button', class: 'btn' }, 'Siguiente');
  const anadir = h('button', { type: 'button', class: 'btn' }, o.textoAnadir || 'Añadir el hechizo');
  const copia = h('button', { type: 'button', class: 'btn ghost' }, 'Copiar');
  // the magus's projects: a magus to choose (the one whose sheet opened the generator, if he is one) and the button
  const magos = o.sinProyectos ? [] : magosProyecto();
  const magoS = magos.length ? h('select', { 'aria-label': 'Mago del proyecto', title: 'El mago a cuyos proyectos se añade' }, magos.map(([id, n]) => h('option', { value: id, text: n, selected: id === o.pjId ? true : null }))) : null;
  const proy = magos.length ? h('button', { type: 'button', class: 'btn ghost' }, 'Añadir a los proyectos del mago') : null;
  const proyBox = magos.length ? h('span', { class: 'gn-proy' }, [magoS, proy]) : null;
  const valido = () => !!(g.tec && g.forma && g.base != null && g.n.trim());
  const pasoOk = i => i === 0 ? !!(g.tec && g.forma) : i === 1 ? g.base != null : true;
  function ok() {
    atras.hidden = modo !== 'pasos' || paso === 0;
    sigue.hidden = modo !== 'pasos' || paso === secs.length - 1;
    apaga(sigue, pasoOk(paso) ? '' : paso === 0 ? 'Elige la Técnica y la Forma para seguir.' : 'Elige un efecto base para seguir.');
    anadir.hidden = copia.hidden = modo === 'pasos' && paso < secs.length - 1;
    anadir.hidden = anadir.hidden || !o.alAnadir;
    // what is missing, said once after the first of the buttons that need it
    const falta = valido() ? '' : 'Falta ' + [!g.tec && 'la Técnica', !g.forma && 'la Forma', g.base == null && 'el efecto base', !g.n.trim() && 'el nombre del hechizo'].filter(Boolean).join(', ') + '.';
    apaga(anadir.hidden ? copia : anadir, falta);
    const otro = anadir.hidden ? anadir : copia; otro.disabled = !!falta; otro.title = falta;
    if (proyBox) { proyBox.hidden = copia.hidden; proy.disabled = !valido(); proy.title = falta; }
  }
  function vista() {
    modoS.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === modo)));
    secs.forEach((s, i) => { s.hidden = modo === 'pasos' && i !== paso; });
    pasoT.hidden = modo !== 'pasos';
    pasoT.textContent = 'Paso ' + (paso + 1) + ' de ' + secs.length + ' · ' + PASOS[paso];
    ok();
  }
  avanza = () => {
    if (g.base == null) return;
    const suave = el => { try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch { el.scrollIntoView(); } };
    if (modo === 'pasos') {
      if (paso !== 1) return;
      paso = 2; vista();
      const f = sRdo.querySelector('select'); if (f) f.focus({ preventScroll: true });
      suave(pasoT);
    } else suave(sRdo);
  };
  atras.addEventListener('click', () => { paso = Math.max(0, paso - 1); vista(); });
  sigue.addEventListener('click', () => { if (pasoOk(paso)) { paso = Math.min(secs.length - 1, paso + 1); vista(); const f = secs[paso].querySelector('input,select,textarea'); if (f) f.focus(); } });

  const hechizo = () => {
    const L = nivel(), x = { n: g.n.trim(), tec: g.tec, forma: g.forma, nivel: L, alc: g.alc, dur: durTxt(), obj: g.obj, base: g.base, comp: g.comp + g.rec, nota: [g.compTxt.trim(), g.rec ? 'recurrente, ' + RECURRENTE.find(x => x[1] === g.rec)[0].toLowerCase() : ''].filter(Boolean).join(', ') };
    if (g.desc.trim()) x.desc = g.desc.trim();
    if (esRitual()) { x.ritual = true; if (!o.master && !o.poder) x.pendiente = true; }
    const et = etqAct();
    if (et.length) x.etq = et;
    if (!sAfecta.hidden) { const af = afEd.piezas().filter(vale); if (af.length) x.afecta = af; }
    return x;
  };
  anadir.addEventListener('click', async () => {
    if (!valido()) return;
    anadir.disabled = true;
    const r = await o.alAnadir(hechizo());
    if (r === false) { anadir.disabled = false; return; }
    destello(anadir, 'hechizo');
    toast((o.poder ? 'Poder' : 'Hechizo') + ' «' + g.n.trim() + '» añadido.');
    close();
  });
  if (proy) proy.addEventListener('click', async () => {
    if (!valido()) return;
    proy.disabled = true;
    const r = await anadirProyecto(magoS.value, 'hechizo', hechizo());
    if (!r) { proy.disabled = false; return; }
    destello(proy, 'hechizo');
    close();
  });
  copia.addEventListener('click', async () => {
    const x = hechizo();
    const t = x.n + ' (' + x.tec + ' ' + x.forma + ' ' + x.nivel + ')\nAlcance ' + x.alc + ' · Duración ' + x.dur + ' · Objetivo ' + x.obj + (x.nota ? '\nComplejidad: ' + x.nota : '') + (x.afecta ? '\nAfecta a: ' + afectaTxt(x.afecta) : '') + (x.desc ? '\n' + x.desc : '');
    try { await navigator.clipboard.writeText(t); toast('Copiado.'); } catch (e) { toast('No se pudo copiar.'); }
  });
  const sinGuardar = () => (g.n.trim() || g.desc.trim() || g.base != null) && !cerrando ? 'Hay un ' + que + ' a medias: si cierras, se pierde.' : '';
  let cerrando = false;
  const close = openModal(o.poder ? 'Diseñar un poder como un hechizo' : 'Diseñar un hechizo', [body], [atras, sigue, copia, proyBox, anadir].filter(Boolean), sinGuardar);
  const card = [...document.querySelectorAll('.modal-card')].pop();   // (it can open over another window)
  if (card) card.classList.add('gn-card');
  drawEfecto(); drawRes(); vista();
}

export { afectados, baseTxt, botonMinimizar, distancia, fichasDeEfectos, openGenerador, openGuiaRapida };
