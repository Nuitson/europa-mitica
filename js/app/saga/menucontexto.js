/* El menú del botón derecho, como el de un ordenador: menuContexto(el, opciones) se lo pone a un elemento. opciones() → (o una promesa de)
   [{ n, sub, ico (un nodo), no (apagada: sub dice por qué), hace(), hijos: [lo mismo] }]; los hijos se despliegan dentro del mismo menú,
   así que también vale en el móvil. Se abre con el botón derecho, la tecla Menú o Mayús+F10, y en pantalla táctil manteniendo pulsado
   (iOS no manda «contextmenu»). Solo hay uno abierto a la vez. */
import { h } from '../base.js';

const ESCRIBE = 'textarea, select, [contenteditable]:not([contenteditable="false"]), input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit])';
let abierto = null, turno = 0;   // the menu on screen: { el, como, fin }

const tx = (cls, t) => { const s = h('span', { class: cls }); s.textContent = t; return s; };   // (as it is: h() would add the symbols of the Arts)

// the click that may follow a long press is not the element's: swallowed until a little after the finger is lifted
function tragaClic() {
  let reloj = 0;
  const traga = e => { e.preventDefault(); e.stopImmediatePropagation(); fin(); };
  const luego = () => { clearTimeout(reloj); reloj = setTimeout(fin, 400); };
  const oyentes = f => { window[f]('click', traga, true); window[f]('pointerdown', fin, true); window[f]('pointerup', luego, true); window[f]('pointercancel', luego, true); };
  function fin() { clearTimeout(reloj); oyentes('removeEventListener'); }
  oyentes('addEventListener');
}

// punto: [x, y] of the pointer; null, beside what has the focus
async function abre(el, opciones, punto, como) {
  if (abierto) abierto.fin(false);
  const mio = ++turno, activo = document.activeElement;
  const vuelve = el.contains(activo) ? activo : el.matches('button, [tabindex]') ? el : el.querySelector('button, input, a[href]');
  const L = await opciones();
  if (mio !== turno || !el.isConnected || !L || !L.length) return;
  if (!punto) { const r = (vuelve || el).getBoundingClientRect(); punto = [r.left + 8, r.bottom + 2]; }
  const menu = h('div', { class: 'dd-m ctx', role: 'menu', tabindex: '-1', popover: 'manual', 'aria-label': 'Acciones' });
  const sitio = () => {
    menu.style.left = Math.max(8, Math.min(punto[0], document.documentElement.clientWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(punto[1], window.innerHeight - menu.offsetHeight - 8)) + 'px';
  };
  const pliega = (b, abrir) => { b._g.hidden = !abrir; b.setAttribute('aria-expanded', String(abrir)); sitio(); };
  const item = o => {
    const b = h('button', { type: 'button', class: 'dd-o', role: 'menuitem', tabindex: '-1', 'aria-disabled': o.no ? 'true' : null },
      [h('span', { class: 'dd-ic', 'aria-hidden': 'true' }, o.ico || null), h('span', { class: 'dd-t' }, [tx('dd-n', o.n), o.sub ? tx('dd-s', o.sub) : null])]);
    if (o.no) return [b];
    if (!o.hijos) { b.addEventListener('click', () => { fin(true); o.hace(); }); return [b]; }   // (the focus goes back first: a window it opens returns it there)
    const g = h('div', { class: 'ctx-h', role: 'group', 'aria-label': o.n }, o.hijos.flatMap(item));
    g.hidden = true; g._b = b; b._g = g; b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => pliega(b, g.hidden));
    return [b, g];
  };
  menu.append(...L.flatMap(item));
  menu.addEventListener('contextmenu', e => e.preventDefault());
  const fuera = e => { if (!menu.contains(e.target)) fin(false); };
  const lejos = () => fin(false);
  const teclas = e => {
    const V = [...menu.querySelectorAll('[role=menuitem]')].filter(b => !b.closest('[hidden]')), b = document.activeElement, i = V.indexOf(b), n = V.length;
    const va = { ArrowDown: V[(i + 1) % n], ArrowUp: V[i <= 0 ? n - 1 : i - 1], Home: V[0], End: V[n - 1] }[e.key];
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); fin(true); }
    else if (va) { e.preventDefault(); va.focus(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); if (i >= 0 && b._g) { if (b._g.hidden) pliega(b, true); else { const p = b._g.querySelector('[role=menuitem]'); if (p) p.focus(); } } }
    else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const padre = i >= 0 && b.parentNode._b;
      if (i >= 0 && b._g && !b._g.hidden) pliega(b, false); else if (padre) { pliega(padre, false); padre.focus(); }
    } else if (e.key !== 'Enter' && e.key !== ' ') return;   // (Enter and Space press the button by themselves)
    e.stopPropagation();
  };
  const oyentes = f => { document[f]('pointerdown', fuera, true); document[f]('scroll', fuera, true); document[f]('keydown', teclas, true); window[f]('resize', lejos); window[f]('hashchange', lejos); };
  function fin(foco) {
    if (!abierto || abierto.fin !== fin) return;
    abierto = null; oyentes('removeEventListener'); menu.remove();
    if (foco && vuelve && vuelve.isConnected) vuelve.focus({ preventScroll: true });
  }
  abierto = { el: el, como: como, fin: fin };
  document.body.appendChild(menu);
  if (menu.showPopover) menu.showPopover();
  sitio();
  const primero = como === 'teclado' && menu.querySelector('[role=menuitem]');
  (primero || menu).focus({ preventScroll: true });
  oyentes('addEventListener');
}

function menuContexto(el, opciones) {
  let reloj = 0, desde = null, largo = false, tecla = 0;
  const suelta = () => { clearTimeout(reloj); desde = null; document.removeEventListener('scroll', suelta, true); };
  const pulsado = p => { largo = true; suelta(); tragaClic(); abre(el, opciones, p, 'tactil'); };
  el.classList.add('menu-pulsable');
  el.addEventListener('pointerdown', e => {
    largo = false;
    if (e.pointerType !== 'touch' || !e.isPrimary || e.target.closest(ESCRIBE)) return;
    suelta(); desde = [e.clientX, e.clientY];
    document.addEventListener('scroll', suelta, true);
    reloj = setTimeout(() => { if (el.isConnected) pulsado(desde); else suelta(); }, 500);
  });
  el.addEventListener('pointermove', e => { if (desde && Math.hypot(e.clientX - desde[0], e.clientY - desde[1]) > 10) suelta(); });
  el.addEventListener('pointerup', suelta);
  el.addEventListener('pointercancel', suelta);
  el.addEventListener('touchend', e => { if (largo) e.preventDefault(); });   // (no click after a long press)
  el.addEventListener('keydown', e => { if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) tecla = Date.now(); });
  el.addEventListener('contextmenu', e => {
    if (e.target.closest(ESCRIBE)) return;   // (a field keeps the browser's menu)
    e.preventDefault(); e.stopPropagation();
    const teclado = Date.now() - tecla < 1000 || (!e.clientX && !e.clientY);
    tecla = 0;
    // (Android sends it too, before or after the long press is up: once)
    if (!teclado && (largo || (abierto && abierto.el === el && abierto.como === 'tactil'))) return;
    if (!teclado && desde) { pulsado(desde); return; }
    abre(el, opciones, teclado ? null : [e.clientX, e.clientY], teclado ? 'teclado' : 'raton');
  });
}

export { menuContexto };
