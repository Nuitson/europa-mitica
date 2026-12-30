/* Lo que usa el editor del laboratorio (laboratory.js, openLabEditor): el icono de cada una de sus Características y las ventanas donde se
   elige lo que lleva. Todas son como la de Virtudes y Defectos de los personajes (creation/vdtab.js): a pantalla completa, con buscador y
   filtros arriba y una ficha con su casilla por cada cosa.
   - openLabVd: las Virtudes y los Defectos del laboratorio, con la cuenta de puntos.
   - openLabVdObj: la Virtud o el Defecto que otorga un objeto mágico: una sola.
   - openLabArmeria: los objetos mágicos que ya hay en la saga (armeria/{id}).
   - openLabHechizos: los hechizos de la ficha del magus.
   - openLabElementos: muebles y adornos para el esquema, sin puntos ni bonos. */
import { ABBR, h, norm } from '../base.js';
import { S } from './state.js';
import { openModal, sel } from './core.js';
import { esMagico, numv, quedaArm } from './rules.js';
import { efectoTxt, labCalc } from './laboratory.js';
import { areaDe, PINTA, TIPOS_CAMARA } from './labplano.js';
import { DIB, enCuadro, FUERA, OBJETOS, queObjeto, SUELO, VD_DIB } from './labplanodibujos.js';

/* ---------- los iconos de las ocho Características */
const SV = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
const ICONOS = {
  'Tamaño': SV('<path d="M4 4h16v16H4z"/><path d="M8 16l8-8M12 8h4v4M12 16H8v-4"/>'),
  'Perfeccionamiento': SV('<path d="M4 20h4v-5h4v-5h4V5h4"/><path d="M5 9l3-4 3 4M8 5v6"/>'),
  'Calidad General': SV('<path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3"/><path d="M7.500 14.500h9"/>'),
  'Mantenimiento': SV('<ellipse cx="12" cy="6.500" rx="7" ry="3"/><path d="M5 6.500V12c0 1.700 3.100 3 7 3s7-1.300 7-3V6.500M5 12v5.500c0 1.700 3.100 3 7 3s7-1.300 7-3V12"/>'),
  'Seguridad': SV('<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>'),
  'Informidad': SV('<path d="M12 12a1.500 1.500 0 101.500-1.500c-3-1.500-6 1-5 4s5 4 7.500 1.500 2.500-8-1.500-10.500S5 4 3.500 9"/><path d="M3 5.500L3.500 9 7 8.500"/>'),
  'Salubridad': SV('<path d="M5 20C4 11 9 5 20 4c0 11-6 16-15 16z"/><path d="M5 20L14 10"/>'),
  'Estética': SV('<path d="M12 3a9 9 0 100 18c2 0 2-1.500 1.300-2.500-.8-1.300 0-2.500 1.500-2.500H17a4 4 0 004-4c0-5-4-9-9-9z"/><circle cx="7.500" cy="11.500" r="1"/><circle cx="10.500" cy="7.500" r="1"/><circle cx="15.500" cy="7.500" r="1"/>')
};
const icoLab = k => (ICONOS[k] ? h('span', { class: 'lab-ico', 'aria-hidden': 'true', html: ICONOS[k] }) : null);
/* a cada rótulo (.l de las cifras, .fl de los campos) que sea el nombre de una Característica, su icono delante */
function conIconos(el) {
  el.querySelectorAll('.l, .fl').forEach(x => { const i = !x.querySelector('.lab-ico') && icoLab(x.textContent.trim()); if (i) x.prepend(i); });
  return el;
}

/* ---------- el Tamaño base: cada uno con algo de hoy que ocupa lo mismo, a unos pocos m² (de −6 a +10: 50 m² y 6,25 por punto).
   Solo cosas de medida fija o casi: plaza de aparcamiento 5 × 2,5 m; carromato 7,5 × 2,5 (uno corriente, de unos 3,5 × 2, no llega a 7 m²); valla 8 × 3;
   contenedor 12,2 × 2,44; ring 6,1 × 6,1; camión 16,5 × 2,55; squash 9,75 × 6,4; vagón 26,4 × 2,8; bádminton 13,4 × 6,1; tranvía 33 × 2,65;
   autobús 12 × 2,55; área pequeña de fútbol 18,3 × 5,5; media pista de pádel 10 × 10; coche 4,6 × 2 con los espejos */
const DT = d => '<svg viewBox="0 0 64 40" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
const bus = (y, k) => '<g transform="translate(0 ' + y + ') scale(1 ' + k + ')"><rect class="r" x="6" y="0" width="52" height="17" rx="3"/><path d="M6 9H58M16 0V9M26 0V9M36 0V9M46 0V9"/><circle class="f" cx="17" cy="17" r="3"/><circle class="f" cx="47" cy="17" r="3"/></g>';
const TAMANOS = {
  '-6': ['Una plaza de aparcamiento', DT('<path d="M8 6V34M56 6V34M8 6H56"/><rect class="r" x="13" y="11" width="38" height="18" rx="6"/><path d="M22 12Q19 20 22 28M41 12Q45 20 41 28M24 14H39M24 26H39"/>')],
  '-5': ['Un carromato grande', DT('<path class="r" d="M7 22C3 14 5 5 10 4Q32 1 54 4C59 5 61 14 57 22z"/><path d="M20 3Q17 12 20 22M32 2.500V22M44 3Q47 12 44 22"/><path class="r" d="M4 22H60L57 28H7z"/><circle class="f" cx="17" cy="30" r="7.500"/><circle class="f" cx="47" cy="30" r="7.500"/><path d="M17 22.500V37.500M9.500 30H24.500M47 22.500V37.500M39.500 30H54.500"/>')],
  '-4': ['Una valla publicitaria de carretera', DT('<path class="r" d="M4 4H60V25H4z"/><path d="M16 25V37M48 25V37M10 37H54M10 11H30M10 16H24"/><circle class="f" cx="46" cy="14.500" r="5.500"/>')],
  '-3': ['Un contenedor de barco', DT('<path class="r" d="M4 12H60V32H4z"/><path d="M11 12V32M18 12V32M25 12V32M32 12V32M39 12V32M46 12V32M53 12V32M2 35H62"/>')],
  '-2': ['Un ring de boxeo', DT('<path class="r" d="M12 22H52L60 34H4z"/><path d="M12 22V6M52 22V6M4 34V13M60 34V13M12 9H52M12 15H52M4 17L12 9M4 25L12 15M60 17L52 9M60 25L52 15"/>')],
  '-1': ['Un camión con su remolque', DT('<path class="r" d="M2 7H44V28H2z"/><path class="r" d="M47 13H55L61 21V30H47z"/><path d="M51 16H54L58 21H51zM44 28H47M2 30H61"/><circle class="f" cx="9" cy="31" r="3.500"/><circle class="f" cx="18" cy="31" r="3.500"/><circle class="f" cx="42" cy="31" r="3.500"/><circle class="f" cx="54" cy="31" r="3.500"/>')],
  '0': ['Un aula de colegio', DT('<rect class="r" x="14" y="3" width="36" height="13"/><path d="M20 8H32M20 12H40"/><path d="M6 22H18V26H6zM26 22H38V26H26zM46 22H58V26H46zM8 26V35M16 26V35M28 26V35M36 26V35M48 26V35M56 26V35"/>')],
  '1': ['Un piso de un dormitorio', DT('<path class="r" d="M6 4H58V36H6z"/><path d="M34 4V14M34 22V36M6 22H20M28 22H34"/><rect x="40" y="8" width="14" height="16" rx="1"/><path d="M40 13H54M10 8H24V13H10zM10 27H16V33H10z"/>')],
  '2': ['Una pista de squash', DT('<path class="r" d="M6 5H58V35H6z"/><path d="M34 5V35M34 20H58M34 5M34 12H42V5M34 28H42V35"/><circle class="f" cx="18" cy="15" r="1.600"/>')],
  '3': ['Un piso de dos dormitorios', DT('<path class="r" d="M4 4H60V36H4z"/><path d="M24 4V13M24 19V36M42 4V13M42 19V36M4 19H12M18 19H24M42 19H48M54 19H60"/><rect x="46" y="7" width="10" height="9"/><rect x="46" y="24" width="10" height="9"/><path d="M28 8H38V12H28zM8 7H16V12H8z"/>')],
  '4': ['Un vagón de tren', DT('<path class="r" d="M3 9H61V29H3z"/><path d="M3 22H61M8 13H14V19H8zM26 13H32V19H26zM35 13H41V19H35zM50 13H56V19H50zM18 12V29M23 12V29M18 12H23M44 12V29M47 12V29M44 12H47M1 35H63"/><circle class="f" cx="11" cy="31" r="2.600"/><circle class="f" cx="19" cy="31" r="2.600"/><circle class="f" cx="45" cy="31" r="2.600"/><circle class="f" cx="53" cy="31" r="2.600"/>')],
  '5': ['Una pista de bádminton', DT('<path class="r" d="M3 6H61V34H3z"/><path d="M3 10H61M3 30H61M7 6V34M57 6V34M23 10V30M41 10V30M7 20H23M41 20H57"/><path d="M32 2V38" stroke-width="3" stroke-dasharray="1.500 3"/>')],
  '6': ['Un tranvía', DT('<path class="r" d="M2 28V17Q3 11 9 11H55Q61 11 62 17V28z"/><path d="M22 11V28M42 11V28M6 15H18V21H4M26 15H38V21H26zM46 15H58L60 21H46zM28 11L32 5L36 11M27 5H37M1 2H63M1 34H63"/><circle class="f" cx="12" cy="30" r="2.600"/><circle class="f" cx="32" cy="30" r="2.600"/><circle class="f" cx="52" cy="30" r="2.600"/>')],
  '7': ['Tres autobuses', DT(bus(1, .5) + bus(14, .5) + bus(27, .5))],
  '8': ['El área pequeña de un campo de fútbol', DT('<path class="r" d="M8 24H56L62 36H2z"/><path d="M18 24V6H46V24M18 6L22 10H42L46 6M22 10V24M42 10V24M27 10V24M32 10V24M37 10V24M22 15H42M22 20H42"/><circle class="f" cx="32" cy="31" r="2.600"/>')],
  '9': ['Media pista de pádel', DT('<path class="r" d="M14 4H50V36H14z"/><path d="M14 13H50M32 13V36"/><path d="M10 36H54" stroke-width="3" stroke-dasharray="1.500 3"/><path d="M14 4V18M50 4V18M14 4H50" stroke-width="3.400"/><circle class="f" cx="41" cy="24" r="2.200"/>')],
  '10': ['Doce coches aparcados en dos filas', DT([3, 21].map(y => [0, 1, 2, 3, 4, 5].map(i => '<rect class="r" x="' + (3 + i * 10) + '" y="' + y + '" width="8" height="16" rx="2.500"/><path d="M' + (4.5 + i * 10) + ' ' + (y + 5) + 'h5M' + (4.5 + i * 10) + ' ' + (y + 12) + 'h5"/>').join('')).join(''))]
};
/* un desplegable con dibujos: el botón con lo elegido y, al pulsarlo, las fichas de todas las opciones. → { boton, panel }
   o: { valor, ops: [valores], cont: v => lo de dentro, dice: v => el texto para el lector de pantalla, nombre, alElegir, cls } */
function despliega(o) {
  let v = o.valor;
  const boton = h('button', { type: 'button', class: 'lab-tam-b' + (o.cls ? ' ' + o.cls : ''), 'aria-expanded': 'false' }), panel = h('div', { class: 'lab-tams' + (o.cls ? ' ' + o.cls + 's' : ''), role: 'group', 'aria-label': o.nombre, hidden: true });
  const abre = y => { panel.hidden = !y; boton.setAttribute('aria-expanded', String(y)); if (y) { const s = panel.querySelector('[aria-pressed="true"]') || panel.firstChild; s.focus({ preventScroll: true }); s.scrollIntoView({ block: 'nearest' }); } else boton.focus({ preventScroll: true }); };
  function pinta() {
    boton.replaceChildren(...o.cont(v)); boton.setAttribute('aria-label', o.dice(v));
    panel.replaceChildren(...o.ops.map(n => h('button', { type: 'button', class: 'lab-tam', 'aria-pressed': String(n === v), onclick: () => { v = n; pinta(); abre(false); o.alElegir(n); } }, o.cont(n))));
  }
  boton.addEventListener('click', () => abre(panel.hidden));
  // (Escape folds the list, not the window)
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); abre(false); } });
  pinta();
  return { boton: boton, panel: panel, pinta: pinta };
}
/* qué es una habitación, con el dibujo que lleva en el esquema */
function eligeCamara(t, de, alElegir) {
  const q = k => TIPOS_CAMARA.find(x => x[0] === k) || TIPOS_CAMARA[TIPOS_CAMARA.length - 1];
  return despliega({ valor: q(t)[0], ops: TIPOS_CAMARA.map(x => x[0]), cont: k => [dibujo(q(k)[2]), h('span', { class: 'lab-cam-t', text: q(k)[1] })], dice: k => de + q(k)[1], nombre: de, alElegir: alElegir, cls: 'lab-cam' });
}
/* qué es un objeto mágico, con su dibujo: '' es lo que diga su nombre. o: el objeto; pinta(), al cambiarle el nombre */
function eligeObjeto(o, alElegir) {
  const q = k => OBJETOS[k || queObjeto(o)];
  return despliega({ valor: OBJETOS[o.dib] ? o.dib : '', ops: [''].concat(Object.keys(OBJETOS)), nombre: 'Qué objeto es', alElegir: alElegir, cls: 'lab-cam',
    cont: k => [dibujo(q(k)[2]), h('span', { class: 'lab-cam-t' }, k ? q(k)[0] : [q(k)[0] + ' ', h('small', { text: 'por su nombre' })])], dice: k => 'Qué objeto es: ' + q(k)[0] });
}
/* el botón con el Tamaño elegido y, al pulsarlo, la lista con todos. → { boton, panel } */
function eligeTam(valor, alElegir) {
  const v = Math.round(numv(valor));
  const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n), igual = n => (TAMANOS[n] || [''])[0];
  const cont = n => [h('span', { class: 'lab-tam-i', 'aria-hidden': 'true', html: (TAMANOS[n] || [0, DT('<path class="r" d="M12 6H52V34H12z"/>')])[1] }),
    h('span', { class: 'lab-tam-t' }, [h('span', { class: 'lab-tam-c' }, [h('b', { text: sg(n) }), h('span', { text: 'unos ' + Math.round(areaDe(n)) + ' m²' }), n ? null : h('span', { class: 'vtag', text: 'estándar' })]), igual(n) ? h('span', { class: 'lab-tam-e', text: 'Como ' + igual(n)[0].toLowerCase() + igual(n).slice(1) }) : null])];
  const NS = Object.keys(TAMANOS).map(Number).concat(TAMANOS[v] ? [] : [v]).sort((a, b) => a - b);
  return despliega({ valor: v, ops: NS, cont: cont, dice: n => 'Tamaño base: ' + sg(n) + ', unos ' + Math.round(areaDe(n)) + ' m²' + (igual(n) ? '. Como ' + igual(n).toLowerCase() : ''), nombre: 'Tamaño base', alElegir: alElegir });
}

/* ---------- la ventana de elegir, común a las cuatro
   o: { titulo, ayuda, items: () => [{ n, grupo, k (tipo, en la ficha), meta, desc, fx, aviso, def, fijo (por qué no se puede quitar), no (por qué no se puede elegir), varias, dib, key }],
        filtros: [{ l, ops, f: (item, valor) => bool }], cuenta: item => cuántos hay, pon: (item, cuántos) → el motivo, si no se puede; cifras: () => { L, cls, msg } | null, arriba, vacio, unica: elegir una cierra la ventana } */
function abreFichas(o) {
  const st = { q: '', solo: false, v: (o.filtros || []).map(() => '') };
  const ul = h('ul', { class: 'vdt-list labt' + (o.dibujos ? ' labt-dib' : '') }), bal = h('div', { class: 'vdt-bal', 'aria-live': 'polite' }), count = h('p', { class: 'vdt-count', 'aria-live': 'polite' });
  const suma = h('span', { class: 'vdt-count', 'aria-live': 'polite' });
  function cifras() {
    const L = o.items(), n = L.reduce((s, it) => s + o.cuenta(it), 0), c = o.cifras && o.cifras();
    suma.textContent = n ? n + (n === 1 ? ' elegido' : ' elegidos') : 'Nada elegido';
    bal.hidden = !c;
    if (!c) return;
    bal.className = 'vdt-bal ' + c.cls;
    bal.replaceChildren(...c.L.map(([l, v]) => h('span', { class: 'vdt-bal-n' }, [h('small', { text: l }), h('b', { text: v })])), h('span', { class: 'vdt-bal-st', text: c.msg }));
  }
  function ficha(it) {
    const li = h('li', { class: 'vdt-it' + (it.def ? ' def' : '') + (it.no ? ' blq' : '') });
    const cb = h('input', { type: 'checkbox', class: 'vdt-cb', disabled: it.fijo || it.no ? true : null });
    const num = h('b', { 'aria-live': 'polite' });
    // (what may not be done is said in its card)
    const no = h('p', { class: 'vdt-lock', role: 'alert', hidden: true }), cambia = n => { const m = o.pon(it, n); no.hidden = typeof m !== 'string'; no.textContent = no.hidden ? '' : m; };
    const paso = d => h('button', { type: 'button', class: 'vdt-pg', 'aria-label': (d > 0 ? 'Uno más de ' : 'Uno menos de ') + it.n, onclick: () => { cambia(Math.max(0, o.cuenta(it) + d)); pinta(); if (!o.cuenta(it)) cb.focus(); } }, d > 0 ? '+' : '−');
    const pasos = it.varias ? h('span', { class: 'labt-n' }, [paso(-1), num, paso(1)]) : null;
    function pinta() {
      const n = o.cuenta(it), on = n > 0 || !!it.fijo;
      li.classList.toggle('on', on); cb.checked = on;
      cb.setAttribute('aria-label', (on ? 'Quitar ' : 'Elegir ') + it.n);
      if (pasos) { pasos.hidden = !n; num.textContent = n; }
      cifras();
    }
    cb.addEventListener('change', () => { cambia(cb.checked ? 1 : 0); if (o.unica && cb.checked) { if (o.alCerrar) o.alCerrar(); close(); return; } pinta(); });
    const desc = String(it.desc || '').trim();
    let dEl = null;
    if (desc.length > 170) {
      const corto = desc.slice(0, 150).replace(/\s\S*$/, '').replace(/[\s,;:.]+$/, '') + '…', txt = document.createTextNode(corto), mas = h('span', { class: 'more', text: ' Leer entera' });
      let abierta = false;
      dEl = h('button', { type: 'button', class: 'vdt-d', 'aria-expanded': 'false', onclick: () => { abierta = !abierta; txt.textContent = abierta ? desc : corto; mas.textContent = abierta ? ' Leer menos' : ' Leer entera'; dEl.setAttribute('aria-expanded', String(abierta)); } }, [txt, mas]);
    } else if (desc) dEl = h('p', { class: 'vdt-d', text: desc });
    const cuerpo = [h('div', { class: 'vdt-h' }, [h('b', { text: it.n }), pasos]), it.k || it.meta ? h('div', { class: 'vdt-m' }, [it.k ? h('span', { class: 'k', text: it.k }) : null, it.meta ? h('span', { text: it.meta }) : null]) : null,
      dEl, it.fx ? h('p', { class: 'vdt-fx', text: it.fx }) : null, it.aviso || it.fijo || it.no ? h('p', { class: 'vdt-lock', text: it.fijo || it.no || it.aviso }) : null, no];
    if (it.dib) cuerpo.unshift(dibujo(it.dib));
    if (it.img) li.classList.add('labt-img');
    li.append(cb, ...(it.img ? [it.img] : []), h('div', { class: 'vdt-b' }, cuerpo));
    // the whole card chooses, but for its own buttons
    li.addEventListener('click', e => { if (!e.target.closest('button, input') && !it.fijo && !it.no && !String(getSelection())) cb.click(); });
    pinta();
    return li;
  }
  function draw() {
    const T = norm(st.q).split(/\s+/).filter(Boolean), todos = o.items();
    const hits = todos.filter(it => T.every(t => norm([it.n, it.k, it.meta, it.desc, it.fx].filter(Boolean).join(' ')).includes(t)) && (o.filtros || []).every((f, i) => !st.v[i] || f.f(it, st.v[i])) && (!st.solo || o.cuenta(it) > 0 || it.fijo));
    const hijos = [];
    let g = null;
    hits.forEach(it => { if (it.grupo && it.grupo !== g) { g = it.grupo; hijos.push(h('li', { class: 'labt-g' }, h('h3', { text: g }))); } hijos.push(ficha(it)); });
    ul.replaceChildren(...hijos);
    count.textContent = !todos.length ? o.vacio || 'No hay nada que elegir.' : hits.length ? hits.length + (hits.length === 1 ? ' resultado' : ' resultados') : 'Nada coincide con la búsqueda.';
    limpia.hidden = !(st.q.trim() || st.solo || st.v.some(Boolean));
    cifras();
  }
  const q = h('input', { type: 'search', placeholder: 'Buscar…', autocomplete: 'off', 'aria-label': 'Buscar' });
  let tm = 0;
  q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { st.q = q.value; draw(); }, 120); });
  const F = (o.filtros || []).map((f, i) => sel(f.ops, '', v => { st.v[i] = v; draw(); }, { 'aria-label': f.l }));
  const solo = h('input', { type: 'checkbox', onchange: () => { st.solo = solo.checked; draw(); } });
  const limpia = h('button', { type: 'button', class: 'lnk', onclick: () => { st.q = q.value = ''; st.solo = solo.checked = false; st.v = st.v.map(() => ''); F.forEach(s => { s.value = ''; }); draw(); q.focus(); } }, 'Quitar los filtros');
  const barra = h('div', { class: 'vdt-f' }, [bal, o.arriba ? o.arriba(draw) : null, q].concat(F, [h('label', { class: 'chk' }, [solo, h('span', { text: 'Solo lo elegido' })]), limpia, h('div', { class: 'vdt-cnt' }, [count])]));
  const close = openModal(o.titulo, [barra, o.ayuda ? h('p', { class: 'fh vdt-help', text: o.ayuda }) : null, ul].filter(Boolean), [suma, h('button', { type: 'button', class: 'btn', onclick: () => close() }, 'Listo')], () => { if (o.alCerrar) o.alCerrar(); return ''; });
  // («Listo» closes without the guard: what the editor redraws, done here too)
  const caja = [...document.querySelectorAll('.modal')].pop();
  caja.classList.add('vd-tab');
  caja.querySelector('.modal-f .btn').addEventListener('click', () => { if (o.alCerrar) o.alCerrar(); });
  draw();
  if (matchMedia('(hover: hover)').matches) q.focus();
}
/* one drawing of the plan by itself */
const cuadro = ([q, f]) => h('span', { class: 'labt-ico', 'aria-hidden': 'true', html: '<svg viewBox="' + [-q, -q, 2 * q, 2 * q].join(' ') + '">' + f() + '</svg>' });
const dibujo = t => cuadro(enCuadro(t));
/* the picture of a Virtue or a Flaw: its own (VD_DIB) or what it puts in the plan */
function dibujoVd(n) {
  const P = PINTA[n] || {}, t = P.m || P.s || P.f;
  return VD_DIB[n] ? cuadro(VD_DIB[n]) : !t ? null : P.m ? dibujo(t[0]) : cuadro((P.s ? SUELO : FUERA)[t[0]]);
}

/* ---------- lo común a las dos ventanas de Virtudes y Defectos: el orden, la ficha de cada una y los filtros */
const CAT = { Estructura: 'de estructura', Equipamiento: 'de equipamiento', Sobrenatural: 'sobrenaturales' };
const ordenVd = D => D.vd.map((v, i) => [(v.clase === 'Virtud' ? 0 : 10) + Object.keys(CAT).indexOf(v.cat), i, v]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(q => q[2]);
const fichaVd = v => ({ n: v.n, v: v, img: dibujoVd(v.n), grupo: (v.clase === 'Virtud' ? 'Virtudes ' : 'Defectos ') + CAT[v.cat], def: v.clase === 'Defecto', k: v.clase + ' · ' + v.valor, meta: v.cat, desc: v.txt, fx: efectoTxt(v) });
const filtrosVd = D => [
      { l: 'Virtudes o Defectos', ops: [['', 'Virtudes y defectos'], ['Virtud', 'Solo virtudes'], ['Defecto', 'Solo defectos']], f: (it, x) => it.v.clase === x },
      { l: 'Tipo', ops: [['', 'Todos los tipos'], ['Estructura', 'Estructura'], ['Equipamiento', 'Equipamiento'], ['Sobrenatural', 'Sobrenatural']], f: (it, x) => it.v.cat === x },
      { l: 'Valor', ops: [['', 'Cualquier valor'], ['Mayor', 'Mayor (3)'], ['Menor', 'Menor (1)'], ['Gratuit', 'Gratuita']], f: (it, x) => it.v.valor.startsWith(x) },
      { l: 'Qué cambia', ops: [['', 'Cambia cualquier cosa']].concat(D.car.filter(k => k !== 'Perfeccionamiento').map(k => ['+' + k, 'Sube ' + k]), D.car.filter(k => k !== 'Perfeccionamiento').map(k => ['-' + k, 'Baja ' + k]), [['esp', 'Da Especialización']]),
        f: (it, x) => (x === 'esp' ? (it.v.esp || []).some(g => g.v > 0) : ((it.v.mods || {})[x.slice(1)] || 0) * (x[0] === '+' ? 1 : -1) > 0) }];

/* ---------- Virtudes y Defectos. d: el laboratorio del editor (se cambia su d.vd); alCambiar: tras cada cambio */
const signos = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
// op: solo una parte de ellas: { titulo, ayuda, vale: v => bool, nueva: x => al añadir una }
function openLabVd(d, D, alCerrar, op) {
  const q = op || {};
  const guardadas = {};   // what is taken off, with its choices, in case it is ticked again
  const mias = n => d.vd.filter(x => x.n === n && !x.por);
  abreFichas({
    titulo: q.titulo || 'Virtudes y defectos del laboratorio', ayuda: q.ayuda, alCerrar: alCerrar,
    items: () => ordenVd(D).filter(q.vale || (() => true)).map(v => {
      const por = d.vd.find(x => x.n === v.n && x.por), o = por && (d.obj || []).find(z => z.id === por.por);
      return Object.assign(fichaVd(v), { varias: !!v.multi, fijo: por && !v.multi ? 'La da «' + ((o || {}).n || 'un objeto') + '», sin ocupar sitio.' : '' });
    }),
    filtros: filtrosVd(D),
    cuenta: it => mias(it.n).length,
    pon: (it, n) => {
      const L = mias(it.n), G = guardadas[it.n] = guardadas[it.n] || [];
      while (L.length > n) { const x = L.pop(); G.push(x); d.vd.splice(d.vd.indexOf(x), 1); }
      for (let i = L.length; i < n; i++) { const x = G.pop() || { n: it.n }; d.vd.push(x); if (q.nueva) q.nueva(x); }
    },
    cifras: () => {
      const p = labCalc(d, D).puntos, r = p.limite - p.neto;
      return { cls: r < 0 ? 'over' : r ? 'under' : 'ok', L: [['Defectos', String(p.defectos)], ['Virtudes', String(p.virtudes)], ['Sitio ocupado', signos(p.neto) + ' / ' + signos(p.limite)]],
        msg: r < 0 ? (r === -1 ? 'Sobra 1 punto' : 'Sobran ' + -r + ' puntos') + ' de Virtudes' : r ? (r === 1 ? 'Queda 1 punto' : 'Quedan ' + r + ' puntos') : 'Lleno' };
    }
  });
}

/* the one an item gives, without taking up space (o.vd; in d.vd it carries por: the item). elige(n): n, or '' for none */
function openLabVdObj(o, d, D, elige, alCerrar) {
  abreFichas({
    titulo: 'Qué otorga ' + (o.n ? '«' + o.n + '»' : 'el objeto'), ayuda: 'Elige una. El laboratorio la gana sin ocupar sitio.', unica: true, alCerrar: alCerrar,
    items: () => ordenVd(D).map(v => Object.assign(fichaVd(v), { no: !v.multi && v.n !== o.vd && d.vd.some(x => x.n === v.n && x.por !== o.id) ? 'El laboratorio ya la tiene.' : '' })),
    filtros: filtrosVd(D),
    cuenta: it => (o.vd === it.n ? 1 : 0),
    pon: (it, n) => elige(n ? it.n : '')
  });
}

/* ---------- los objetos mágicos de la saga. nuevo(o): lo añade al laboratorio; quita(o) */
const RE_NV = new RegExp('(?:^|[^\\wáéíóúñ])((?:Cr|In|Mu|Pe|Re)\\s?(?:' + ['Animal', 'Aquam', 'Auram', 'Corpus', 'Herbam', 'Ignem', 'Imaginem', 'Mentem', 'Terram', 'Vim'].map(a => ABBR[a]).join('|') + '))(?:\\s+(\\d+))?(?![\\wáéíóúñ])');
const deArmeria = () => Object.keys(S.arm || {}).map(k => Object.assign({ _id: k }, S.arm[k])).filter(x => esMagico(x) && quedaArm(x)).sort((a, b) => String(a.n).localeCompare(String(b.n), 'es'));
function openLabArmeria(d, nuevo, quita, alCerrar) {
  const L = deArmeria(), tipos = [...new Set(L.map(x => x.tipo))];
  abreFichas({
    titulo: 'Objetos mágicos de la saga', alCerrar: alCerrar, vacio: 'En la armería de la saga no hay ningún objeto mágico.',
    items: () => L.map(x => ({ n: x.n || 'Sin nombre', x: x, k: x.tipo, meta: [numv(x.nivel) ? 'Nivel ' + numv(x.nivel) : '', x.donde].filter(Boolean).join(' · '), desc: x.nota,
      aviso: x.uso === 'secreto' ? 'Es un secreto: si lo pones en el laboratorio, lo verá quien vea el laboratorio.' : '' })),
    filtros: tipos.length > 1 ? [{ l: 'Tipo', ops: [['', 'Todos los tipos']].concat(tipos), f: (it, v) => it.x.tipo === v }] : [],
    cuenta: it => (d.obj.some(o => o.arm === it.x._id) ? 1 : 0),
    pon: (it, n) => {
      const x = it.x, m = RE_NV.exec(String(x.nota || ''));
      if (!n) quita(d.obj.find(o => o.arm === x._id));
      else nuevo({ n: x.n || '', tipo: 'objeto', arm: x._id, clase: x.tipo || '', nivel: numv(x.nivel) || (m && Number(m[2])) || '', artes: m ? m[1].replace(/\s/, '') : '', nota: x.nota || '' });
    }
  });
}

/* ---------- los hechizos del magus (o, en un laboratorio sin dueño, de quien se elija) */
const hechizosDe = id => (((S.pj || {})[id] || {}).hechizos || []).filter(x => x && x.n);
const conHechizos = () => Object.keys(S.pj || {}).filter(k => S.pj[k] && hechizosDe(k).length).sort((a, b) => String(S.pj[a].nombre).localeCompare(String(S.pj[b].nombre), 'es'));
function openLabHechizos(d, pjId, nuevo, quita, alCerrar) {
  const magos = pjId ? [pjId] : conHechizos();
  let de = magos[0] || '';
  const clave = x => [de, x.n, x.tec, x.forma].join('|');
  abreFichas({
    titulo: pjId ? 'Hechizos de ' + ((S.pj[pjId] || {}).nombre || 'su magus') : 'Hechizos', alCerrar: alCerrar, vacio: 'No tiene ningún hechizo en su ficha.',
    arriba: pjId || magos.length < 2 ? null : pinta => sel(magos.map(k => [k, 'De ' + (S.pj[k].nombre || 'magus')]), de, v => { de = v; pinta(); }, { 'aria-label': 'De quién' }),
    items: () => hechizosDe(de).map(x => ({ n: x.n, x: x, k: /ritual/i.test(x.nota || '') ? 'Ritual' : 'Hechizo', meta: [[x.tec, x.forma].filter(Boolean).join(' '), x.nivel ? 'Nivel ' + x.nivel : ''].filter(Boolean).join(' · '),
      desc: x.desc || '', fx: [x.alc && 'Alcance: ' + x.alc, x.dur && 'Duración: ' + x.dur, x.obj && 'Objetivo: ' + x.obj].filter(Boolean).join(' · ') })),
    filtros: [{ l: 'Rituales o no', ops: [['', 'Todos los hechizos'], ['Ritual', 'Solo rituales'], ['Hechizo', 'Sin los rituales']], f: (it, v) => it.k === v }],
    cuenta: it => (d.obj.some(o => o.hz === clave(it.x)) ? 1 : 0),
    pon: (it, n) => {
      const x = it.x, c = clave(x);
      if (!n) quita(d.obj.find(o => o.hz === c));
      else nuevo({ n: x.n, tipo: it.k === 'Ritual' ? 'ritual' : 'hechizo', hz: c, nivel: numv(x.nivel) || '', artes: (ABBR[x.tec] || '') + (ABBR[x.forma] || ''), nota: '' });
    }
  });
}

/* ---------- otros elementos: muebles, instrumentos, seres… que solo cambian el esquema (d.extras) */
const ELEMENTOS = [
  ['Muebles', [['banco', 'Mesa de trabajo'], ['escritorio', 'Escritorio'], ['atril', 'Atril'], ['estanteria', 'Estantería'], ['armario', 'Armario'], ['cama', 'Cama'], ['sofa', 'Diván'], ['trono', 'Trono'], ['cofre', 'Cofre'], ['cajas', 'Cajas'], ['encerado', 'Encerado'], ['pedestal', 'Pedestal'], ['pila', 'Pila de agua'], ['adornos', 'Adornos y muestras'], ['basura', 'Basura']]],
  ['Instrumentos', [['alambique', 'Alambique'], ['caldero', 'Caldero'], ['balanza', 'Balanza'], ['orbe', 'Orbe'], ['astrolabio', 'Astrolabio'], ['mapa', 'Mapa'], ['mecanismo', 'Mecanismo'], ['espejo', 'Espejo'], ['herramientas', 'Herramientas'], ['ingredientes', 'Ingredientes'], ['especimenes', 'Especímenes'], ['telar', 'Telar'], ['forja', 'Forja'], ['cartas', 'Cartas astronómicas'], ['observatorio', 'Observatorio'], ['tablillas', 'Tablillas de cera'], ['quirurgica', 'Mesa quirúrgica'], ['potro', 'Potro de tortura']]],
  ['Arquitectura', [['chimenea', 'Chimenea'], ['brasero', 'Brasero'], ['ventana', 'Ventana'], ['balcon', 'Balcón'], ['muro', 'Muro'], ['altar', 'Altar'], ['estatua', 'Estatua'], ['monolito', 'Monolito'], ['pozo', 'Pozo'], ['aljibe', 'Aljibe'], ['estanque', 'Estanque'], ['aguacorriente', 'Agua corriente'], ['rueda', 'Rueda'], ['tumba', 'Tumba'], ['retrato', 'Retrato']]],
  ['Plantas, animales y gente', [['maceta', 'Maceta'], ['arbol', 'Árbol'], ['hongos', 'Hongos'], ['jaula', 'Jaula'], ['redil', 'Redil'], ['familiar', 'Familiar'], ['bestia', 'Bestia'], ['persona', 'Persona'], ['ayudante', 'Ayudante'], ['sirviente', 'Sirviente'], ['guardia', 'Guardia']]],
  ['Magia', [['circulo', 'Círculo mágico'], ['runas', 'Runas'], ['magico', 'Objeto mágico'], ['fuentevis', 'Fuente de vis'], ['portal', 'Portal']]]
];
/* sitio: { cabe: extras => si caben, espacio: () => los m² (modeloLab), no: qué hacer si no caben } */
function openLabElementos(d, alCerrar, sitio) {
  const L = ELEMENTOS.flatMap(([g, E]) => E.map(([t, n]) => ({ t: t, n: n, grupo: g, dib: t, varias: true })));
  const mio = it => d.extras.find(x => x.t === it.t);
  let clave = '', E = null;   // the space, worked out again only when something has changed
  const espacio = () => { const k = JSON.stringify(d.extras); if (k !== clave) { clave = k; E = sitio.espacio(); } return E; };
  abreFichas({
    titulo: 'Otros elementos', ayuda: 'Salen en el esquema. No dan puntos ni bonos.', dibujos: true, alCerrar: alCerrar,
    items: () => L, cuenta: it => { const x = mio(it); return x ? Math.max(1, Math.round(numv(x.q)) || 1) : 0; },
    filtros: [{ l: 'Tipo', ops: [['', 'Todos']].concat(ELEMENTOS.map(q => q[0])), f: (it, v) => it.grupo === v }],
    cifras: () => { const e = espacio(), q = Math.max(0, e.tope - e.ocupado); return { cls: q < 1 ? 'over' : 'under', L: [['Ocupado en la sala', Math.round(e.ocupado) + ' / ' + Math.round(e.tope) + ' m²']], msg: q < 1 ? 'Casi no queda sitio' : 'Quedan unos ' + Math.floor(q) + ' m²' }; },
    pon: (it, n) => {
      const x = mio(it), q = Math.min(12, n);
      if (!n) { if (x) d.extras.splice(d.extras.indexOf(x), 1); return null; }
      const L = x ? d.extras.map(y => (y === x ? Object.assign({}, x, { q: q }) : y)) : d.extras.concat({ t: it.t, n: it.n, q: q, nota: '' });
      if ((!x || q > (Math.round(numv(x.q)) || 1)) && !sitio.cabe(L)) return (x ? 'No cabe otro. ' : 'No cabe. ') + sitio.no;
      if (x) x.q = q; else d.extras.push(L[L.length - 1]);
      return null;
    }
  });
}

export { cuadro, conHechizos, conIconos, deArmeria, dibujo, dibujoVd, eligeCamara, eligeObjeto, eligeTam, hechizosDe, icoLab, openLabArmeria, openLabElementos, openLabHechizos, openLabVd, openLabVdObj };
