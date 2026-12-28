/* Los generadores de magia de cada tradición (no hermética): cada una se diseña con sus propias piezas, no con las Técnicas y Formas del hechizo hermético
   (generador.js). Se abren desde el botón «Diseñar …» de su guía en Ayudas de juego (blocks.js) y diseñan el efecto como un hechizo: un efecto de la guía da la
   base y cada Alcance, Duración y Objetivo suma magnitudes (1 por magnitud hasta el nivel 5, 5 a partir de ahí).
   - maleficio: Método (Libertinaje o Encantamiento) × Poder infernal (guías de maleficios), con los alcances, duraciones y objetivos infernales (RoP: Infernal,
     p. 103) y el Ars Goetia (Invocar, Ablación, Atadura y Mando, con sus calculadoras del libro).
   - milagro: Método santo (Invocación, Meditación o Pureza) × Poder (RoP: Divine, pp. 46-49), con los alcances, duraciones y objetivos santos (p. 68).
   - sueno: las guías de Intellego para la Interpretación de Sueños (RoP: Divine, pp. 137-138), que la ficha abre con «Diseñar la visión».
   - rito: Método (Evocación, Encantamiento o Empatía) × Técnica feérica (guías de hechicería feérica); los ritos son siempre espontáneos.
   Cada diseño se puede copiar como texto; el nivel que sale es el que hay que igualar con el Total de lanzamiento de la ficha (Maleficia, Milagros).
   La ficha lo abre con «Diseñar maleficio» y «Diseñar milagro» (openGeneradorMagia(trad, { a, b, alUsar })): «Usar este nivel» le devuelve el nivel y el Método y el Poder. */
import { DOCS, h, norm } from './base.js';
import { openModal, toast } from './saga/core.js';
import { afectados, botonMinimizar, distancia, fichasDeEfectos } from './generador.js';
import { ALCANCES, DURACIONES, indice, nivelDe, OBJETIVOS, paresDoc } from './guias.js';

const mag = (lista, v) => { const x = lista.find(y => y[0] === v); return x ? x[1] : 0; };
const cargar = url => fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });

const MET_EN = { Invocation: 'Invocación', Meditation: 'Meditación', Purity: 'Pureza' };
const POD_TAB = { 'b-abjuracion': 'Abjuración', 'b-bendicion': 'Bendición', 'b-maldicion': 'Maldición', 'b-intervencion': 'Intervención', 'b-trascendencia': 'Trascendencia', 'b-comprension': 'Comprensión', 'b-maravillas': 'Maravillas' };

/* lo que cada tradición pone: las dos listas, los efectos de las guías y las magnitudes que añade a las del libro básico */
const TRADICIONES = {
  maleficio: {
    titulo: 'Diseñar un maleficio', etA: 'Método', etB: 'Poder', fuente: 'Realms of Power: The Infernal, cap. 10, pp. 102-104',
    // la ficha dice Diablería y Psicomaquia (los nombres del libro); la guía, Diabolismo y Psicomania
    alias: { 'Diablería': 'Diabolismo', 'Psicomaquia': 'Psicomania' }, etiq: { Psicomania: 'Psicomanía' },
    alc: ALCANCES.concat([['Encrucijada (como Voz)', 2]]),
    dur: DURACIONES.concat([['Maldita (condición, como Solar) más una segunda Duración', 2], ['Abandonada (como Anual)', 4]]),
    obj: OBJETIVOS.concat([['Pasión (como Grupo)', 2]]),
    nota: 'El nivel que sale es el que tiene que igualar el Total del maleficium: Característica del Método + Método + Poder + aura + Confianza + vis… (en la ficha, «Maleficia»). Por debajo, cada diez niveles que faltan son una pifia.',
    async carga() {
      const P = paresDoc('guias-maleficios', ['ars-goetia', 'invocar', 'ablacion', 'atadura', 'mando']);
      return { pares: P };
    },
    goetia: true
  },
  milagro: {
    titulo: 'Diseñar un milagro', etA: 'Método', etB: 'Poder', fuente: 'Realms of Power: The Divine, cap. 3, pp. 46-49',
    alc: ALCANCES.concat([['Presencia (como Voz)', 2], ['Comunión (como Conexión Arcana)', 4]]),
    dur: DURACIONES.concat([['Recitación (como Concentración)', 1], ['Oficio (como Diámetro)', 1], ['Devoción (como Sol)', 2], ['Sabbat (como Sol)', 2], ['40 (como Luna)', 3], ['Ayuno (como Luna)', 3], ['Gracia (como Año)', 4]]),
    obj: OBJETIVOS.concat([['Pecado (como Individuo)', 0], ['Fe (como Grupo)', 2], ['Dominio (como Límite)', 4]]),
    permanente: true,
    // qué Poder activa cada Método (RoP: Divine, p. 46)
    combos: { 'Invocación': ['Abjuración', 'Bendición', 'Maldición', 'Maravillas'], 'Meditación': ['Bendición', 'Intervención', 'Trascendencia', 'Comprensión'], 'Pureza': ['Abjuración', 'Maldición', 'Intervención', 'Trascendencia'] },
    nota: 'Los efectos santos no tienen los límites herméticos de Duración y Objetivo (no hay rituales ni vis): Límite como Objetivo, Año como Duración o un efecto permanente suman cuatro magnitudes cada uno (RoP: Divine, p. 47). Gracia y Dominio no recargan. El nivel que sale es el que tiene que igualar la tirada (en la ficha, «Milagros»). Si no llega, hay una tragedia de soberbia.',
    async carga() {
      const D = await cargar('data/rd-b.json'), pares = {};
      (D.sec || []).filter(t => POD_TAB[t.id]).forEach(t => {
        let ult = null, filas = {};
        (t.bloques || []).forEach(b => {
          if (!b.tabla || !/Level/i.test((b.tabla.cab || [])[0] || '')) return;
          b.tabla.filas.forEach((f, i) => {
            const niv = f[0] === '' ? ult : f[0]; ult = niv;
            const mm = /(\d+)/.exec(String(niv || ''));
            const met = MET_EN[String(f[2] || '').trim()] || String(f[2] || '').trim();
            (filas[met] = filas[met] || []).push({ nivel: mm ? mm[1] : 'General', num: mm ? Number(mm[1]) : null, txt: f[1], ref: false, k: i });
          });
        });
        Object.keys(filas).forEach(m => { pares[m + '|' + POD_TAB[t.id]] = { a: m, b: POD_TAB[t.id], cats: [{ nombre: '', nota: '', lead: '', ref: '', entradas: filas[m] }] }; });
      });
      return { pares: pares };
    }
  },
  sueno: {
    titulo: 'Diseñar una visión en sueños', etA: 'Técnica', etB: 'Forma', fuente: 'Realms of Power: The Divine, pp. 137-138; guías de Intellego del libro básico',
    alc: ALCANCES.filter(x => x[0] !== 'Conexión Arcana').concat([['Conexión Arcana (como Toque)', 1]]), dur: [['Momentáneo', 0]], obj: OBJETIVOS,
    nota: 'El factor es el nivel del hechizo de Intellego equivalente, Momentáneo y sin ritual. Tener una conexión arcana con el objetivo cuenta como Toque, y el Objetivo Límite no pide ritual (RoP: Divine, p. 138). El nivel que sale es el que tiene que igualar la tirada de Inteligencia + Interpretación de Sueños.',
    async carga() {
      const P = indice().pares, pares = {};
      Object.keys(P).filter(k => P[k].tec === 'Intellego').forEach(k => { pares[k] = { a: 'Intellego', b: P[k].forma, cats: P[k].cats }; });
      return { pares: pares };
    }
  },
  rito: {
    titulo: 'Diseñar un rito feérico', etA: 'Método', etB: 'Técnica', fuente: 'Hechicería feérica (RoP: Faerie)',
    alc: ALCANCES, dur: DURACIONES, obj: OBJETIVOS,
    nota: 'Los ritos son siempre espontáneos: el Total de lanzamiento es Característica + Método + Técnica + aura + dado, y no puede pasar de los Rasgos de Simpatía × 5. Los de nivel ritual tardan 15 minutos por magnitud y no producen efectos permanentes.',
    async carga() {
      const P = paresDoc('guias-hechiceria-feerica', ['simpatia']);
      const doc = DOCS['guias-hechiceria-feerica'], pri = doc && doc.sheets.find(s => s.id === 'principal');
      const metodos = pri ? pri.blocks.filter(b => b.t === 'h3').map(b => b.x) : [];
      // a rite is any of the Methods with any of the Techniques: every guide is for each Method
      const pares = {};
      Object.keys(P).forEach(k => metodos.forEach(m => { pares[m + '|' + P[k].b] = { a: m, b: P[k].b, cats: P[k].cats }; }));
      return { pares: pares };
    }
  }
};

/* el diseñador de una tradición: pre = { a, b, modo, alUsar, textoUsar, total (el Total sin dado de la fila de la ficha, para decir la tirada que hace falta) }: el Método y el Poder con que se abre (con los nombres de la ficha), 'goetia' para abrir en el Ars Goetia
   y, si hay alUsar(nivel, diseño), el botón que devuelve el nivel a quien lo abrió */
export async function openGeneradorMagia(trad, pre) {
  const T = TRADICIONES[trad];
  if (!T) return;
  pre = pre || {};
  let datos;
  try { datos = await T.carga(); } catch (e) { toast('No se pudo cargar la guía.'); return; }
  const alias = T.alias || {}, inv = {};
  Object.keys(alias).forEach(k => { inv[alias[k]] = k; });
  const dea = x => alias[x] || x, afic = x => inv[x] || x, etq = x => (T.etiq && T.etiq[x]) || x;
  const pares = datos.pares, claves = Object.keys(pares).map(k => pares[k]);
  const As = T.combos ? Object.keys(T.combos) : [...new Set(claves.map(x => x.a))], BsTodos = [...new Set(claves.map(x => x.b))];
  const durSec = T.dur.filter(x => !/^Maldita/.test(x[0]));
  const g = { a: As.includes(dea(pre.a)) ? dea(pre.a) : As[0], b: '', base: null, ef: '', alc: T.alc[0][0], dur: T.dur[0][0], dur2: DURACIONES[0][0], obj: T.obj[0][0], extra: 0, perm: false, n: '', desc: '' };
  const Bs = () => T.combos ? T.combos[g.a] : BsTodos;
  g.b = Bs().includes(dea(pre.b)) ? dea(pre.b) : Bs()[0];
  const par = () => pares[g.a + '|' + g.b] || null;
  const maldita = () => /^Maldita/.test(g.dur);
  // el recargo santo (RoP: Divine, p. 47): Año como Duración y Límite como Objetivo suman cuatro magnitudes más (y también lo permanente)
  const recargos = () => T.permanente ? [g.dur === 'Año' ? 'Año' : '', g.obj === 'Límite' ? 'Límite' : ''].filter(Boolean) : [];
  const mags = () => mag(T.alc, g.alc) + mag(T.dur, g.dur) + (maldita() ? mag(durSec, g.dur2) : 0) + mag(T.obj, g.obj) + g.extra + (g.perm ? 4 : 0) + 4 * recargos().length;
  const nivel = () => (g.base == null ? null : nivelDe(g.base, mags()));
  const sel = (label, lista, key, on) => {
    const s = h('select', { 'aria-label': label }, lista.map(o => h('option', { value: o[0], text: o[1] })));
    s.value = g[key];
    s.addEventListener('change', () => { g[key] = s.value; if (on) on(); resumen(); });
    return h('label', { class: 'sob-f' }, [h('span', { text: label }), s]);
  };
  const lst = v => v.map(x => [x, etq(x)]);
  const lstM = L => L.map(x => [x[0], x[0] + ' (+' + x[1] + ')']);
  const efBox = h('div'), efInfo = h('p', { class: 'fh' }), q = h('input', { type: 'search', placeholder: 'Buscar un efecto…', 'aria-label': 'Buscar un efecto de la guía' });
  const baseIn = h('input', { type: 'number', min: '1', inputmode: 'numeric', 'aria-label': 'Base a mano', style: 'width:6em' });
  const salida = h('div', { class: 'gn-res gm-res', 'aria-live': 'polite' });
  const minBtn = botonMinimizar(salida);
  const nombre = h('input', { type: 'text', 'aria-label': 'Nombre', placeholder: 'Nombre', maxlength: '80' }), desc = h('textarea', { rows: '3', 'aria-label': 'Descripción', placeholder: 'Descripción' });
  nombre.addEventListener('input', () => { g.n = nombre.value; });
  desc.addEventListener('input', () => { g.desc = desc.value; });
  let usar = null, largo = '';
  const resumen = () => {
    const n = nivel(), rec = recargos(), txt = T.etA + ' ' + etq(g.a) + ' + ' + T.etB + ' ' + etq(g.b) + ', alcance ' + g.alc + ', duración ' + g.dur + (maldita() ? ' + ' + g.dur2 : '') + ', objetivo ' + g.obj + (g.perm ? ', permanente' : '') + (g.extra ? ', +' + g.extra + ' magnitudes' : '') +
      (rec.length ? ' (+4 magnitudes santas por ' + rec.join(' y ') + ')' : '');
    largo = n == null ? '' : 'Nivel ' + n + ' (base ' + g.base + ', ' + mags() + (mags() === 1 ? ' magnitud' : ' magnitudes') + '). ' + txt + '.';
    // el tarjetón: el nivel (y la tirada que hace falta si la ficha pasa su total), la composición y el texto de la base, la distancia y las magnitudes
    const corto = x => String(x).replace(/\s*\(.*$/, ''), mm = v => '+' + v;
    const k = t => h('small', { class: 'gn-k', text: t }), n_ = (t, c) => h('b', { class: 'gn-n' + (c ? ' ' + c : ''), text: String(t) });
    const tr = (...x) => h('span', { class: 'gn-t' }, x.reduce((r, e, i) => r.concat(i ? [' ', e] : [e]), []));
    const der = [];
    if (n != null && pre.total != null && g.a === dea(pre.a) && g.b === dea(pre.b)) {
      const falta = n - Math.round(Number(pre.total) || 0);
      der.push(falta <= 0 ? tr(k('llega con el total (' + pre.total + ')')) : tr(k('un'), n_('+' + falta, 'dado'), k('en el dado')));
    }
    salida.replaceChildren(minBtn, h('div', { class: 'gn-niv gn-cab' }, [h('span', { class: 'gn-izq' }, [h('b', { class: 'gn-nv', text: n == null ? 'Nivel —' : 'Nivel ' + n })]), h('span', { class: 'gn-der' }, der)]));
    if (n == null) salida.appendChild(h('p', { class: 'gn-lin', text: 'Elige un efecto de la guía (o escribe su base) para ver el nivel.' }));
    else {
      salida.appendChild(h('p', { class: 'gn-lin gn-comp', text: 'Base ' + g.base + ' + ' + corto(g.dur) + ' ' + mm(mag(T.dur, g.dur)) + (maldita() ? ' + ' + corto(g.dur2) + ' ' + mm(mag(durSec, g.dur2)) : '') + ' + ' + corto(g.alc) + ' ' + mm(mag(T.alc, g.alc)) + ' + ' + corto(g.obj) + ' ' + mm(mag(T.obj, g.obj))
        + (g.extra ? ' + ' + g.extra + (g.extra === 1 ? ' magnitud' : ' magnitudes') + ' de más' : '') + (g.perm ? ' + permanente +4' : '') + (rec.length ? ' + recargo santo ' + rec.join(' y ') + ' +' + 4 * rec.length : '') + ' = ' + n }));
      salida.appendChild(h('p', { class: 'gn-lin gn-base', title: g.ef || null }, [h('span', { class: 'gn-bt', text: g.ef || 'base escrita a mano' }), h('span', { class: 'gn-d', text: ' · ' + distancia(g.alc) + ' · ' + afectados(g.obj) })]));
    }
    if (usar) usar.disabled = n == null;
  };
  const dibujaEfectos = () => {
    const p = par();
    efInfo.textContent = p ? '' : 'No hay efectos de la guía para ' + etq(g.a) + ' con ' + etq(g.b) + ': escribe la base a mano.';
    const cats = p ? p.cats : [];
    const grid = fichasDeEfectos({ cats: cats }, null, (e) => { g.base = e.num; g.ef = e.txt; baseIn.value = ''; pend = false; dibujaEfectos(); resumen(); irMag(); }, e => e.num != null && e.num === g.base && e.txt === g.ef);
    const w = norm(q.value).split(/\s+/).filter(Boolean);
    grid.querySelectorAll('.gl-c').forEach(c => {
      let vis = 0;
      c.querySelectorAll('.gl-l li').forEach(li => { const ok = w.every(x => norm(li.textContent + ' ' + (li.dataset.e || '')).includes(x)); li.hidden = !ok; if (ok) vis++; });
      c.hidden = !vis;
    });
    efBox.replaceChildren(grid);
  };
  q.addEventListener('input', dibujaEfectos);
  // elegido el efecto (o escrita la base a mano y dado Intro / salido del campo), la vista baja sola hasta las magnitudes
  const hMag = h('h3', { text: 'Magnitudes' });
  let pend = false;
  const irMag = () => { try { hMag.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch { hMag.scrollIntoView(); } };
  baseIn.addEventListener('input', () => { const v = Number(baseIn.value); g.base = v > 0 ? Math.floor(v) : null; g.ef = ''; pend = g.base != null; dibujaEfectos(); resumen(); });
  baseIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (pend) { pend = false; irMag(); } } });
  baseIn.addEventListener('blur', e => { if (pend && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('button'))) { pend = false; irMag(); } });
  const durAlt = h('div', { class: 'sob-fila' });
  const dibujaDur = () => { durAlt.replaceChildren(...(maldita() ? [sel('Segunda Duración', lstM(durSec), 'dur2')] : [])); };
  // al cambiar el Método o el Poder, el efecto elegido ya no es de esta guía (una base escrita a mano se queda)
  const cambia = () => { g.base = baseIn.value ? g.base : null; g.ef = ''; dibujaEfectos(); };
  // con combos (milagros) cada Método tiene sus Poderes: el desplegable de Poder se vuelve a pintar
  const podBox = h('div', { style: 'display:contents' });
  const dibujaPoder = () => { const L = Bs(); if (!L.includes(g.b)) g.b = L[0]; podBox.replaceChildren(sel(T.etB, lst(L), 'b', cambia)); };
  dibujaPoder();
  const magia = [sel(T.etA, lst(As), 'a', () => { dibujaPoder(); cambia(); }), podBox];
  const sDis = h('div', {}, [
    h('p', { class: 'fh', text: 'Fuente: ' + T.fuente + '.' }),
    h('div', { class: 'sob-fila' }, magia),
    h('h3', { text: 'Efecto' }), efInfo, h('div', { class: 'gl-tools' }, [q]), efBox,
    h('div', { class: 'sob-fila' }, [h('label', { class: 'sob-f' }, [h('span', { text: '¿No está en la guía? Escribe su base a mano' }), baseIn])]),
    hMag,
    h('div', { class: 'sob-fila' }, [sel('Alcance', lstM(T.alc), 'alc'), sel('Duración', lstM(T.dur), 'dur', dibujaDur), sel('Objetivo', lstM(T.obj), 'obj'),
      h('label', { class: 'sob-f' }, [h('span', { text: 'Magnitudes de más (tamaño, otros)' }), (() => { const i = h('input', { type: 'number', min: '0', value: '0', inputmode: 'numeric' }); i.addEventListener('input', () => { g.extra = Math.max(0, Math.floor(Number(i.value) || 0)); resumen(); }); return i; })()])]),
    durAlt,
    T.permanente ? h('label', { class: 'sob-c' }, [(() => { const c = h('input', { type: 'checkbox' }); c.addEventListener('change', () => { g.perm = c.checked; resumen(); }); return c; })(), ' Efecto permanente (+4 magnitudes)']) : null,
    h('h3', { text: 'El diseño' }), salida, h('details', { class: 'gn-mas' }, [h('summary', { text: 'Reglas de este diseño' }), h('p', { class: 'fh', text: T.nota })]), h('div', { class: 'sob-fila' }, [nombre]), desc].filter(Boolean));
  const body = [sDis];
  if (T.goetia) {
    // Ars Goetia: its four Arts are not an effect with a Method and a Power: they have their own calculators of the book
    const sGoe = h('div', { hidden: true }), tabs = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Tipo de diseño' });
    const modos = [['m', 'Maleficium (Método y Poder)'], ['g', 'Ars Goetia']];
    modos.forEach(([k, t]) => tabs.appendChild(h('button', { type: 'button', class: 'seg', 'data-k': k, 'aria-pressed': k === 'm' ? 'true' : 'false', onclick: async () => {
      tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === k)));
      sDis.hidden = k !== 'm'; sGoe.hidden = k !== 'g';
      copia.hidden = k === 'g'; if (usar) usar.hidden = k === 'g';
      if (k === 'g' && !sGoe.childNodes.length) await goetia(sGoe);
    } }, t)));
    body.unshift(tabs);
    body.push(sGoe);
  }
  // lo que se entrega a quien abre el diseñador (con los nombres de la ficha) y el texto de «Copiar el diseño»
  const diseno = () => ({ nivel: nivel(), a: afic(g.a), b: afic(g.b), base: g.base, ef: g.ef, alc: g.alc, dur: g.dur, dur2: maldita() ? g.dur2 : '', obj: g.obj, extra: g.extra, perm: g.perm, n: g.n.trim(), desc: g.desc.trim(),
    texto: (g.n.trim() || 'Sin nombre') + ': ' + largo + (g.ef ? ' Efecto: ' + g.ef : '') + (g.desc.trim() ? ' ' + g.desc.trim() : '') });
  const copia = h('button', { type: 'button', class: 'btn', onclick: () => {
    if (nivel() == null) { toast('Elige primero un efecto.'); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(diseno().texto) : Promise.reject()).then(() => toast('Diseño copiado.'), () => toast('No se pudo copiar.'));
  } }, 'Copiar el diseño');
  if (typeof pre.alUsar === 'function') usar = h('button', { type: 'button', class: 'btn', disabled: true, onclick: () => {
    const n = nivel();
    if (n == null) { toast('Elige primero un efecto.'); return; }
    pre.alUsar(n, diseno()); toast('Nivel ' + n + ' puesto en la ficha.'); close();
  } }, pre.textoUsar || 'Usar este nivel');
  const close = openModal(T.titulo, body, [copia, usar, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')].filter(Boolean));
  dibujaEfectos(); dibujaDur(); resumen();
  if (pre.modo === 'goetia' && T.goetia) { const t = body[0].querySelector('[data-k="g"]'); if (t) t.click(); }
}

/* the four Goetic Arts: the calculators of the book (ricalc_e.js) for each, with their text unchanged in the guide */
async function goetia(caja) {
  caja.appendChild(h('p', { class: 'note', text: 'Cargando…' }));
  try {
    const [D, C] = await Promise.all([cargar('data/ri-e.json'), import('./saga/ricalc_e.js')]);
    const hojas = [['e-goetia', 'Ars Goetia'], ['e-invocar', 'Invocar'], ['e-ablacion', 'Ablación'], ['e-atadura', 'Atadura'], ['e-mandar', 'Mando']];
    const nodos = [];
    hojas.forEach(([id, t]) => {
      const S = (D.sec || []).find(x => x.id === id), f = C.CALC && C.CALC[id];
      if (!S || !f) return;
      const c = f(S);
      if (c && c.length) nodos.push(h('details', { class: 'cr-card', open: id !== 'e-goetia' }, [h('summary', null, h('b', { text: t + ': calculadora' })), ...c]));
    });
    caja.replaceChildren(h('p', { class: 'fh', text: 'Las cuatro Artes goéticas (Invocar, Ablación, Atadura y Mando) no se diseñan con un Método y un Poder: cada una tiene su fórmula en el libro (Realms of Power: The Infernal, cap. 11, pp. 112-125). El texto de cada una está en las hojas de las Guías de maleficios.' }), ...nodos);
  } catch (e) { caja.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar el Ars Goetia.' })); }
}
export { TRADICIONES };
