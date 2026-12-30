/* Las casillas del laboratorio (laboratory.js, openLabEditor), como el inventario de un videojuego:
   - las casillas básicas: cada una es un mueble que un laboratorio corriente ya trae. Ocho son las actividades (las Especializaciones de actividad del
     libro) y cuatro, los almacenes, la decoración, la calefacción y la iluminación. Un Defecto deja la casilla vacía: «Equipamiento Faltante» y «Elemental», las de las actividades
     que no se pueden hacer; «Sin Almacenes», «Sin Decorar», «Calefacción Deficiente» y «Sin Iluminación», la suya. En las de actividad se ve lo que las mejora;
     los objetos y hechizos que no sirven a ninguna están en los almacenes;
   - el inventario: un hueco por punto de sitio (Tamaño + Perfeccionamiento, y uno más por cada punto de Defectos). Una Virtud Mayor ocupa tres,
     una Menor, uno; las Gratuitas y las que da un objeto, ninguno.
   No guarda nada suyo: es otra forma de ver y cambiar d.vd y d.obj. Todo se hace pulsando; con ratón, además, se arrastra una cosa a su casilla (de una actividad a otra, lo que da se mueve). */
import { h } from '../base.js';
import { field, sel as lista_, toast } from './core.js';
import { numv, sgn } from './rules.js';
import { conTextoVd, efectivo, efectoTxt, espDe, labCalc, opciones, sinActs, SOLAS } from './laboratory.js';
import { dibujo, dibujoVd, openLabVd } from './labmenus.js';
import { muebleDe } from './labmuebles.js';
import { dibujoForma } from './formaobjeto.js';

// a drawing of labmuebles.js as a little picture, like dibujo (labmenus.js)
const cuadro = ([q, f]) => h('span', { class: 'labt-ico', 'aria-hidden': 'true', html: '<svg viewBox="' + [-q, -q, 2 * q, 2 * q].join(' ') + '">' + f() + '</svg>' });
const ALM = 'Almacenes', FALTA = 'Equipamiento Faltante', ELEM = 'Elemental';
// each activity, with its piece of furniture: [activity, drawing (labdibujoscas.js), its name]
const ACT = [['Enseñanza', 'encerado', 'Encerado'], ['Experimentación', 'alambique', 'Alambiques'], ['Extracción de vis', 'balanza', 'Balanza'], ['Familiar', 'jaula', 'Jaula'],
  ['Objetos', 'herramientas', 'Herramientas'], ['Hechizos', 'atril', 'Atril'], ['Rituales de longevidad', 'caldero', 'Caldero'], ['Textos', 'escritorio', 'Escritorio']];
// the other basic slots: what leaves them empty and what may take the place of the usual thing
const BAS = [[ALM, 'estantes', 'Estantes', 'Sin Almacenes', ['Grandes Almacenes']], ['Decoración', 'adornos', 'Adornos', 'Sin Decorar', ['Decoración de Calidad', 'Vulgar']],
  ['Calefacción', 'chimenea', 'Chimenea', 'Calefacción Deficiente', ['Calefacción de Calidad', 'Calefacción Excesiva', 'Calefacción Mágica']],
  ['Iluminación', 'lampara', 'Lámparas', 'Sin Iluminación', ['Iluminación de Calidad', 'Iluminación Excesiva', 'Iluminación Mágica', 'Iluminación Defectuosa']]];
const CAS = ACT.concat(BAS), casDe = k => CAS.find(q => q[0] === k), basDe = n => BAS.find(q => q[3] === n || q[4].includes(n));

// a Virtue or Flaw as it works here, what a thing gives to each Specialization, its picture
const efecto = (x, D) => { const v = D.vd.find(q => q.n === x.n); return v && efectivo(v, x, D); };
function daDe(c, esObj, D) {
  const r = {};
  if (esObj) Object.keys(c.esp || {}).forEach(k => { r[k] = Math.round(numv(c.esp[k])); });
  else { const v = efecto(c, D); if (v) espDe(v, c).L.forEach(([k, n]) => { r[k] = (r[k] || 0) + n; }); }
  return r;
}
const imagenDe = (c, esObj) => (esObj ? ((c.tipo || 'objeto') === 'objeto' ? dibujoForma(c) : dibujo(c.tipo === 'ritual' ? 'circulo' : 'runas')) : dibujoVd(c.n)) || h('span', { class: 'labt-ico lc-letra', 'aria-hidden': 'true', text: String(c.n || '?').slice(0, 1) });
// what a laboratory has in a basic slot instead of the usual thing, and what leaves it empty
const puestoEn = (d, k) => (d.vd || []).filter(x => { const b = basDe(x.n); return b && b[0] === k; });
const vaciaEn = (d, k, D) => (casDe(k)[3] ? puestoEn(d, k).find(x => x.n === casDe(k)[3]) : (d.vd || []).find(x => (x.n === FALTA || x.n === ELEM) && sinActs(x, D).includes(k)));
// an activity that is crossed out: forbidden by «Restricción», or cramped by «Angosto» (all but the chosen one)
function tachaEn(d, k) {
  if (!ACT.some(q => q[0] === k)) return null;
  const R = (d.vd || []).find(x => x.n === 'Restricción' && (x.sel || []).includes(k)), A = (d.vd || []).find(x => x.n === 'Angosto' && (x.sel || [])[0] && x.sel[0] !== k);
  return R ? { x: R, t: 'prohibida' } : A ? { x: A, t: 'apretada' } : null;
}
/* la calidad de lo que hay: solo cambia el aspecto de los muebles (labmuebles.js). [de qué, clave, lo corriente, { Virtud o Defecto: estilo }] */
const CALIDAD = [['Equipamiento', 'eq', 'El corriente', { 'Equipamiento de Calidad': 'calidad', 'Equipamiento Perfecto': 'perfecto', 'Equipamiento de Mala Calidad': 'mala' }],
  ['Herramientas', 'her', 'Las corrientes (cobre)', { 'Herramientas de Calidad': 'calidad', 'Herramientas Perfectas': 'perfecto', 'Herramientas de Mala Calidad': 'mala' }],
  ['Ingredientes', 'ing', 'Los corrientes', { 'Ingredientes Preciosos': 'preciosos', 'Ingredientes de Valor Incalculable': 'incalculable', 'Ingredientes Feéricos': 'feericos', 'Ingredientes Pésimos': 'pesimos' }]];
const FALTAN = 'Ingredientes Faltantes';
function estiloLab(d) {
  const e = { falta: (d.vd || []).some(x => x.n === FALTAN) };
  CALIDAD.forEach(([, k, , Q]) => { const x = (d.vd || []).find(z => Q[z.n]); e[k] = x ? Q[x.n] : ''; });
  return e;
}

/* o: { d, D: las reglas, filaVd: x => su ficha con lo que se elige, filaObj: o => ídem, cambia: rehacer todo el editor, camaras: () => las habitaciones, anadir: los botones de objetos y hechizos }
   → { fijas, bolsa: los dos bloques; draw: rehacer casillas y ficha; pinta: solo las casillas (sin perder lo que se escribe en la ficha); elige(cosa) } */
function casillasLab(o) {
  const d = o.d, D = o.D;
  const fijas = h('div', { class: 'lc-b' }), bolsa = h('div', { class: 'lc-bolsa' });
  const ficha = h('div', { class: 'lc-ficha', hidden: true }), zonaF = h('div', {}, [fijas]), zonaB = h('div', {}, [bolsa]);
  let sel = null, lleva = null, sale = '';   // sel: el nombre de una casilla fija, o la Virtud, Defecto u objeto elegido (el propio dato)
  const ids = new WeakMap();
  let nId = 0;
  const clave = c => { if (typeof c === 'string') return c; if (!ids.has(c)) ids.set(c, 'c' + (++nId)); return ids.get(c); };
  const esObj = c => d.obj.includes(c), vdDe = x => D.vd.find(v => v.n === x.n), efDe = x => efecto(x, D);
  const nombre = c => c.n || (esObj(c) ? 'Sin nombre' : '');
  // what each thing gives to each Specialization: { name: points }
  const da = c => daDe(c, esObj(c), D);
  const enAct = k => d.vd.concat(d.obj).map(c => [c, da(c)[k] || 0]).filter(q => q[1]);
  const guardado = () => d.obj.filter(c => !D.actividades.some(k => da(c)[k]));
  const enCasilla = k => (k === ALM ? guardado().map(c => [c, 0]) : casDe(k)[3] ? [] : enAct(k));
  // what is in a basic slot instead of the usual thing, and what leaves an activity without its furniture
  const puesto = k => puestoEn(d, k), quienVacia = k => vaciaEn(d, k, D);
  function pone(k, n) {
    const q = puesto(k), ya = q.find(x => x.n === n);
    d.vd = d.vd.filter(x => !q.includes(x) || x.por || x === ya);
    if (n && !ya) d.vd.push({ n: n });
  }
  // «Equipamiento Faltante»: Objetos, Hechizos or Textos alone; the others, in twos; the Flaw, twice at most
  function vacia(k) {
    if (d.vd.some(x => x.n === ELEM)) { toast('Es la única actividad de un laboratorio «Elemental»: elige otra casilla para cambiarla.'); return; }
    const F = d.vd.filter(x => x.n === FALTA), libre = F.find(x => { const A = sinActs(x, D); return !A.length || (!SOLAS.includes(k) && A.length === 1 && !SOLAS.includes(A[0])); });
    if (libre) libre.sel = sinActs(libre, D).concat([k]);
    else if (F.length > 1) { toast('«Equipamiento Faltante» no se puede elegir más de dos veces.'); return; }
    else d.vd.push({ n: FALTA, sel: [k] });
  }
  function llena(k) {
    const x = quienVacia(k);
    if (x.n === ELEM) { x.sel = [k]; return; }   // (it is the only one it can do: this one, now)
    const A = sinActs(x, D).filter(a => a !== k);
    if (A.length) { x.sel = A; if (x.nota) x.nota = x.nota.replace(new RegExp(k, 'gi'), '').trim(); } else if (x.por) toast('Lo da un objeto: cámbialo en él.'); else d.vd = d.vd.filter(y => y !== x);
  }
  // the places of a Virtue or a Flaw where one may choose what it improves, and which take this activity
  const huecos = (x, k) => { const v = efDe(x), L = []; let i = 0; ((v && v.esp) || []).forEach(g => { if (!g.libre && g.de && g.de.length === 1) return; const vale = g.v > 0 && opciones(g, x, v, d, D).includes(k), n = g.libre ? g.v : 1; for (let j = 0; j < n; j++, i++) if (vale) L.push(i); }); return L; };
  const mejora = (v, k) => (efectivo(v, { n: v.n }, D).esp || []).some(g => g.v > 0 && opciones(g, { n: v.n }, v, d, D).includes(k));

  // de: the activity it is dragged from, if any: what it gives there goes to k (otherwise, it gives one more to k)
  function lleva_a(c, k, de) {
    if (de === k) return false;
    if (!esObj(c) && basDe(c.n)) { toast('«' + c.n + '» va en la casilla «' + basDe(c.n)[0] + '».'); return false; }
    if (k !== ALM && casDe(k)[3]) { toast('En «' + k + '» no va «' + nombre(c) + '».'); return false; }
    if ((c.n === ELEM || c.n === 'Restricción') && !esObj(c)) { c.sel = [k]; return true; }
    if (c.n === FALTA && !esObj(c)) { c.sel = SOLAS.includes(k) ? [k] : sinActs(c, D).filter(a => a !== k && !SOLAS.includes(a)).slice(-1).concat([k]); return true; }
    if (k === ALM) {
      if (!esObj(c)) { toast('En los almacenes solo se guardan objetos y hechizos.'); return false; }
      D.actividades.forEach(a => { delete (c.esp || {})[a]; });
      return true;
    }
    if (esObj(c)) {
      const n = D.actividades.includes(de) ? Math.round(numv((c.esp || {})[de])) : 0;
      c.esp = Object.assign({}, c.esp, { [k]: Math.round(numv((c.esp || {})[k])) + (n || 1) });
      if (n) delete c.esp[de];
      if (!c.esp[k]) delete c.esp[k];
      return true;
    }
    const L = huecos(c, k), s = c.sel || [], suya = L.find(j => de && s[j] === de), i = suya != null ? suya : L.find(j => !s[j]), va = i != null ? i : L.filter(j => s[j] !== k).pop();
    if (va == null) { toast(da(c)[k] ? '«' + c.n + '» ya mejora ' + k + '.' : '«' + c.n + '» no puede mejorar ' + k + '.'); return false; }
    c.sel = s.slice(); c.sel[va] = k;
    return true;
  }

  const imagen = c => imagenDe(c, esObj(c));
  const abre = c => { sel = sel === c ? null : c; draw(); if (sel) ficha.scrollIntoView({ block: 'nearest' }); };
  // one thing in its slot. mini: only its picture (in the nine)
  function pieza(c, mini, cls, extra) {
    const v = esObj(c) ? null : efDe(c);
    const b = h('button', { type: 'button', class: 'lc-p' + (mini ? ' mini' : '') + (cls ? ' ' + cls : '') + (v && v.clase === 'Defecto' ? ' def' : ''), draggable: 'true', 'data-k': (mini || '') + clave(c), 'aria-pressed': String(sel === c), 'aria-label': nombre(c) + (extra ? ', ' + extra : ''), onclick: () => abre(c) },
      [imagen(c), mini ? null : h('span', { class: 'lc-n', text: nombre(c) }), extra && !mini ? h('span', { class: 'lc-x', text: extra }) : null]);
    b.addEventListener('dragstart', e => { lleva = c; sale = mini || ''; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', nombre(c)); fijas.classList.add('suelta'); });
    b.addEventListener('dragend', () => { lleva = null; fijas.classList.remove('suelta'); });
    if (v) conTextoVd(b, v); else b.title = nombre(c);
    return b;
  }
  const mueble_ = m => cuadro(muebleDe(m, estiloLab(d)));
  function casilla([k, mueble, dicho, , con], c) {
    const tacha = !quienVacia(k) && tachaEn(d, k);
    const L = enCasilla(k), n = c.todas[k] || 0, fuera = n > 0 && !(k in c.esp), sin = quienVacia(k), mejor = con && puesto(k).filter(x => con.includes(x.n));
    const cosa = sin ? 'vacía, por «' + sin.n + '»' : mejor && mejor.length ? mejor.map(x => x.n).join(', ') : dicho, suma = (tacha ? (tacha.t === 'prohibida' ? 'Prohibida' : 'Apretada') + (n ? ' · ' : '') : '') + (n ? sgn(n) + (fuera ? ' (no cuenta)' : '') : '');
    const el = h('div', { class: 'lc-c' + (sin ? ' hueca' : '') + (tacha ? ' tacha ' + tacha.t : '') + (fuera ? ' fuera' : '') + (sel === k ? ' sel' : '') }, [
      h('button', { type: 'button', class: 'lc-c-b', 'data-k': k, 'aria-expanded': String(sel === k), 'aria-label': k + ': ' + cosa + (suma ? ', ' + suma : ''), onclick: () => abre(k) }, [
        sin ? h('span', { class: 'lc-hueco', 'aria-hidden': 'true' }) : (mejor && mejor.length && dibujoVd(mejor[0].n)) || mueble_(mueble),
        h('span', { class: 'lc-c-n', text: k }), h('span', { class: 'lc-q', text: sin ? 'Vacía' : cosa }), suma ? h('span', { class: 'lc-v', text: suma }) : null]),
      L.length ? h('div', { class: 'lc-c-l' }, L.map(([x, p]) => pieza(x, k, '', p ? sgn(p) : ''))) : null]);
    el.addEventListener('dragover', e => { if (lleva) { e.preventDefault(); el.classList.add('encima'); } });
    el.addEventListener('dragleave', e => { if (!el.contains(e.relatedTarget)) el.classList.remove('encima'); });
    el.addEventListener('drop', e => { if (!lleva) return; e.preventDefault(); const x = lleva; lleva = null; fijas.classList.remove('suelta'); el.classList.remove('encima'); if (lleva_a(x, k, sale)) { sel = x; o.cambia(); } });
    return el;
  }
  // Equipment, Tools and Ingredients: one of each kind; they change how all the furniture looks
  function calidades() {
    const uno = ([t, k, normal, Q]) => {
      const x = d.vd.find(z => Q[z.n]), s = lista_([['', normal]].concat(Object.keys(Q).map(n => [n, n + ' (' + (efectoTxt(D.vd.find(v => v.n === n)) || '') + ')'])), x ? x.n : '', n => {
        d.vd = d.vd.filter(z => !Q[z.n] || z.por || z.n === n); if (n && !d.vd.some(z => z.n === n)) d.vd.push({ n: n }); o.cambia(); });
      s.dataset.k = 'cal-' + k;
      return field(t, s);
    };
    const f = h('input', { type: 'checkbox', checked: d.vd.some(z => z.n === FALTAN) ? true : null, 'data-k': 'cal-falta', onchange: () => { if (f.checked) d.vd.push({ n: FALTAN }); else d.vd = d.vd.filter(z => z.n !== FALTAN || z.por); o.cambia(); } });
    return h('div', { class: 'lc-cal' }, CALIDAD.map(uno).concat([h('label', { class: 'chk' }, [f, h('span', { text: 'Ingredientes Faltantes' })])]));
  }
  const elegir = (op) => openLabVd(d, D, o.cambia, op);
  const vacio = (t, f) => h('button', { type: 'button', class: 'lc-p vacio', 'aria-label': t, title: t, onclick: f }, '+');
  function pinta() {
    const foco = document.activeElement && (fijas.contains(document.activeElement) || bolsa.contains(document.activeElement)) ? document.activeElement.dataset.k : null;
    const c = labCalc(d, D), P = c.puntos, val = x => ({ Mayor: 3, Menor: 1 })[(vdDe(x) || {}).valor] || 0;
    fijas.replaceChildren(h('div', { class: 'lc-act', role: 'group', 'aria-label': 'Actividades' }, ACT.map(q => casilla(q, c))), h('div', { class: 'lc-bas', role: 'group', 'aria-label': 'Almacenes, decoración, calefacción e iluminación' }, BAS.map(q => casilla(q, c))), calidades());
    const esV = x => (vdDe(x) || {}).clase === 'Virtud', mias = d.vd.filter(x => !x.por);
    const ocupan = mias.filter(x => esV(x) && val(x)), dan = mias.filter(x => vdDe(x) && !esV(x) && val(x)), libres = d.vd.filter(x => !ocupan.includes(x) && !dan.includes(x));
    const cap = Math.max(0, P.limite + P.defectos), hay = Math.max(0, cap - P.virtudes);
    let van = 0;
    const V = f => v => v.clase === 'Virtud' && f(v), paga = v => /^M/.test(v.valor);
    const fila = (t, n, L) => h('div', { class: 'lc-f' }, [h('div', { class: 'lc-f-h' }, [h('b', { text: t }), h('span', { class: 'fh', text: n })]), h('div', { class: 'lc-g' }, L)]);
    bolsa.replaceChildren(
      fila('Virtudes', P.virtudes + ' de ' + cap + (cap === 1 ? ' hueco' : ' huecos') + (P.virtudes > cap ? ': sobra' + (P.virtudes - cap === 1 ? ' 1' : 'n ' + (P.virtudes - cap)) : ''), ocupan.map(x => { van += val(x); return pieza(x, '', (val(x) === 3 ? 'tres' : '') + (van > cap ? ' sobra' : '')); })
        .concat(Array.from({ length: Math.min(hay, 40) }, () => vacio('Hueco libre: elegir una Virtud', () => elegir({ titulo: 'Virtudes que ocupan sitio', ayuda: 'Una Virtud Mayor ocupa tres huecos; una Menor, uno.', vale: V(paga) }))), hay || ocupan.length ? [] : [h('p', { class: 'note', text: 'No hay huecos: sube el Tamaño o el Perfeccionamiento, o añade un Defecto.' })])),
      fila('Defectos', dan.length ? 'Dan ' + P.defectos + (P.defectos === 1 ? ' hueco' : ' huecos') : 'Uno Menor da un hueco; uno Mayor, tres', dan.map(x => pieza(x, '', val(x) === 3 ? 'tres' : '')).concat([vacio('Añadir un Defecto', () => elegir({ titulo: 'Defectos que dan sitio', ayuda: 'Un Defecto Mayor da tres huecos; uno Menor, uno.', vale: v => v.clase === 'Defecto' && paga(v) }))])),
      fila('Sin ocupar sitio', 'Virtudes y Defectos Gratuitos, y lo que da un objeto', libres.map(x => pieza(x, '', '', x.por ? 'de un objeto' : '')).concat([vacio('Añadir una Virtud o Defecto Gratuito', () => elegir({ titulo: 'Virtudes y defectos gratuitos', ayuda: 'No ocupan ni dan huecos.', vale: v => !paga(v) }))])));
    // «Vacío», one for every 2 points by which the Size exceeds what is taken up (the book)
    const pide = Math.max(0, Math.floor((c.car['Tamaño'] - P.ocupado) / 2)), tiene = d.vd.filter(x => x.n === 'Vacío').length;
    if (pide > tiene) bolsa.appendChild(h('p', { class: 'fh' }, ['Sobra mucho espacio: al Tamaño que tiene le corresponde' + (pide === 1 ? ' 1 «Vacío»' : 'n ' + pide + ' «Vacío»') + (tiene ? ' y lleva ' + tiene : '') + ' (uno por cada 2 puntos sin ocupar). ', h('button', { type: 'button', class: 'lnk', onclick: () => { for (let i = tiene; i < pide; i++) d.vd.push({ n: 'Vacío' }); o.cambia(); } }, 'Añadir')]));
    else if (tiene > pide) bolsa.appendChild(h('p', { class: 'fh', text: 'Lleva ' + tiene + ' «Vacío» y le ' + (pide === 1 ? 'corresponde 1' : 'corresponden ' + pide) + ': según el libro, se pierde al llenar el espacio.' }));
    if (foco) { const b = [...fijas.querySelectorAll('[data-k]'), ...bolsa.querySelectorAll('[data-k]')].find(q => q.dataset.k === foco); if (b) b.focus({ preventScroll: true }); }
    if (typeof sel === 'string' && !ficha.contains(document.activeElement)) pintaFicha();
  }
  // the things that may be in a slot: one pressed. L: [[name, picture, what it does, whether it is the one, what to do]]
  const opcionesDe = (k, L) => h('div', { class: 'lc-ops', role: 'group', 'aria-label': 'Qué hay en la casilla ' + k }, L.map(([n, img, fx, on, f]) => h('button', { type: 'button', class: 'lc-op', 'aria-pressed': String(on), onclick: () => { if (on) return; f(); o.cambia(); const b = ficha.querySelector('.lc-op[aria-pressed="true"]'); if (b) b.focus({ preventScroll: true }); } },
    [img || h('span', { class: 'lc-hueco', 'aria-hidden': 'true' }), h('span', {}, [h('b', { text: n }), fx ? h('span', { class: 'lab-ef', text: fx }) : null])])));
  function fichaCasilla(k) {
    const [, mueble, dicho, vacio, con] = casDe(k), L = enCasilla(k), sin = quienVacia(k), boton = (t, f) => h('button', { type: 'button', class: 'btn ghost', onclick: f }, t);
    const fx = n => efectoTxt(D.vd.find(v => v.n === n)), P = con ? puesto(k) : [];
    const cab = h('div', { class: 'lab-vd-h' }, [h('b', { text: k }), h('button', { type: 'button', class: 'lnk', onclick: () => abre(k) }, 'Cerrar')]);
    const ops = con ? opcionesDe(k, [['Vacía: ' + vacio, null, fx(vacio), !!sin, () => pone(k, vacio)], [dicho, mueble_(mueble), 'Lo corriente', !P.length, () => pone(k, '')]].concat(con.map(n => [n, dibujoVd(n), fx(n) || 'Como la de Calidad o la Excesiva, sin su Mantenimiento', P.some(x => x.n === n), () => pone(k, n)])))
      : opcionesDe(k, [['Vacía: ' + (sin ? sin.n : FALTA), null, 'Esta actividad no se puede hacer. ' + fx(sin ? sin.n : FALTA), !!sin, () => vacia(k)], [dicho, mueble_(mueble), 'Lo corriente', !sin, () => llena(k)]]);
    const lista = L.length ? h('ul', { class: 'lc-ul' }, L.map(([x, p]) => h('li', {}, [imagen(x), h('button', { type: 'button', class: 'lnk', onclick: () => abre(x) }, nombre(x)), p ? h('b', { text: sgn(p) }) : null]))) : null;
    if (con) {
      const salas = k === ALM ? o.camaras().filter(x => x.t === 'almacen') : [];
      return [cab, ops, ...P.map(x => o.filaVd(x))].concat(k === ALM ? [h('b', { text: 'Objetos y hechizos guardados' }), lista || h('p', { class: 'note', text: 'Ninguno.' }), o.anadir,
        salas.length ? h('p', { class: 'fh', text: 'Habitaciones: ' + salas.map(x => (x.n || 'Almacén') + ' (' + Math.round(numv(x.sup)) + ' m²)').join(', ') + '. Se cambian más abajo, en «Habitaciones».' }) : null] : []);
    }
    return [cab, ops, h('b', { text: 'Lo que la mejora' }), lista || h('p', { class: 'note', text: 'Nada.' }),
      h('div', { class: 'lab-add' }, [boton('Poner una Virtud o Defecto', () => elegir({ titulo: 'Lo que mejora ' + k, ayuda: 'Al elegir una, su punto va a ' + k + '.', vale: v => mejora(v, k), nueva: x => { if (!da(x)[k] && huecos(x, k).length) lleva_a(x, k); } }))]
        .concat(d.obj.filter(x => !da(x)[k]).map(x => boton('+1 con «' + nombre(x) + '»', () => { lleva_a(x, k); o.cambia(); }))))];
  }
  function pintaFicha() {
    if (sel && typeof sel !== 'string' && !d.vd.includes(sel) && !d.obj.includes(sel)) sel = null;
    ficha.hidden = !sel;
    if (!sel) { ficha.replaceChildren(); return; }
    // (under the block it belongs to)
    const zona = typeof sel === 'string' || esObj(sel) ? zonaF : zonaB;
    if (ficha.parentNode !== zona) zona.appendChild(ficha);
    ficha.replaceChildren(...(typeof sel === 'string' ? fichaCasilla(sel) : [esObj(sel) ? o.filaObj(sel) : o.filaVd(sel)]).filter(Boolean));
  }
  function draw() { pintaFicha(); pinta(); }
  return { fijas: zonaF, bolsa: zonaB, draw: draw, pinta: pinta, elige: c => { sel = c; } };
}

/* ---------- las casillas del plano (labplanocas.js). Con Tamaño 0 hay doce, las básicas, y ninguna libre; cada punto de Tamaño o de Perfeccionamiento
   añade una y cada punto de Virtud ocupa una. El Defecto que vacía una básica deja la suya para una Virtud; los demás añaden una por punto.
   → { basicas: [{ k, mueble, dicho, sin: el Defecto que la vacía, otra: lo que hay en vez de lo corriente, tacha: { x: quien la tacha, t } }], virtudes: [{ x, n: cuántas ocupa, sobra }], libres, total } */
function repartoLab(lab, D) {
  const P = labCalc(lab, D).puntos, vd = lab.vd || [], val = x => { const v = D.vd.find(q => q.n === x.n); return !v || x.por ? 0 : { Mayor: 3, Menor: 1 }[v.valor] || 0; };
  let basicas = CAS.map(([k, mueble, dicho, , con]) => ({ k: k, mueble: mueble, dicho: dicho, sin: vaciaEn(lab, k, D), otra: con && puestoEn(lab, k).find(x => con.includes(x.n)), tacha: vaciaEn(lab, k, D) ? null : tachaEn(lab, k) }));
  // the emptied ones a Virtue may use: as many as points the Flaw that empties them gives
  const usables = [...new Set(basicas.map(b => b.sin).filter(x => x && val(x)))].flatMap(x => basicas.filter(b => b.sin === x).slice(0, val(x)));
  const nuevas = P.limite + P.defectos - usables.length, quita = Math.min(usables.length, Math.max(0, -nuevas) + Math.max(0, P.virtudes - Math.max(0, nuevas)));
  const fuera = new Set(usables.slice(0, quita));
  basicas = basicas.filter(b => !fuera.has(b));
  usables.forEach(b => { b.libre = true; });
  let van = 0;
  const cap = Math.max(0, P.limite + P.defectos);
  const virtudes = vd.filter(x => val(x) && D.vd.find(v => v.n === x.n).clase === 'Virtud').map(x => { van += val(x); return { x: x, n: val(x), sobra: van > cap }; });
  const libres = Math.max(0, nuevas - P.virtudes);
  return { basicas: basicas, virtudes: virtudes, libres: libres, huecos: Math.max(0, cap - P.virtudes), total: basicas.length + P.virtudes + libres };
}
/* en qué casilla está un objeto o hechizo: la primera actividad que mejora o los almacenes */
const casillaDe = (o, D) => D.actividades.find(k => daDe(o, true, D)[k]) || ALM;

export { casillaDe, casillasLab, estiloLab, repartoLab };
