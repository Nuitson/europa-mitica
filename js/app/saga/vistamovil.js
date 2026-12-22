/* Vista móvil de la ficha del personaje (solo pantallas de 600 px o menos). Dos vistas: la «móvil» (cabecera compacta con el menú «⋯»,
   secciones plegables, tablas en tarjetas, Artes en tarjetas) y la «clásica» (la de siempre). Un botón las cambia y se recuerda en este
   aparato (em:vistamovil). Todas las reglas de la vista móvil cuelgan de la clase html.vm-nueva y de @media (max-width: 600px) (styles.css):
   sin la clase, o en escritorio, no cambia nada. */
import { h, load, store } from '../base.js';

const K = 'em:vistamovil', K_PLG = 'em:vm-plegadas';
const MQ = '(max-width: 600px)';
const raiz = document.documentElement;
if (load(K) !== 'clasica') raiz.classList.add('vm-nueva');   // por defecto, la nueva

export const esMovil = () => window.matchMedia(MQ).matches;
/* la vista móvil está en marcha: elegida y en pantalla estrecha */
export const vmOn = () => raiz.classList.contains('vm-nueva') && esMovil();

/* el botón «Vista móvil ↔ Vista clásica»: solo se ve en pantallas estrechas (css). Al cambiar, la página se dibuja otra vez */
export function vmBotonVista() {
  const b = h('button', { type: 'button', class: 'btn ghost vm-sw' });
  const pon = () => {
    const n = raiz.classList.contains('vm-nueva');
    b.textContent = n ? 'Vista clásica' : 'Vista móvil';
    b.title = n ? 'Volver a la vista de antes de esta ficha' : 'Ver la ficha pensada para el móvil';
  };
  pon();
  b.addEventListener('click', () => {
    const n = !raiz.classList.contains('vm-nueva');
    raiz.classList.toggle('vm-nueva', n);
    store(K, n ? null : 'clasica');
    const y = window.scrollY;
    window.dispatchEvent(new HashChangeEvent('hashchange'));   // dibuja la ficha otra vez con la vista elegida
    requestAnimationFrame(() => window.scrollTo(0, y));
  });
  return b;
}

/* la cabecera compacta: «Elegir actividad» y «⋯» (el menú con los demás botones, que son los de .actions); el menú se cierra al pulsar fuera, Escape o un botón */
export function vmCabecera(head, actsBox, rol, actBtn) {
  const mas = h('button', { type: 'button', class: 'btn ghost vm-mas', 'aria-haspopup': 'true', 'aria-expanded': 'false', 'aria-label': 'Más acciones', title: 'Editar ficha, imprimir, exportar…' }, '⋯');
  const bar = h('div', { class: 'vm-bar' }, [actBtn, mas].filter(Boolean));
  const cierra = () => { head.classList.remove('vm-open'); mas.setAttribute('aria-expanded', 'false'); };
  const abre = () => { head.classList.add('vm-open'); mas.setAttribute('aria-expanded', 'true'); const p = actsBox.querySelector('a, button'); if (p) p.focus({ preventScroll: true }); };
  mas.addEventListener('click', () => (head.classList.contains('vm-open') ? cierra() : abre()));
  document.addEventListener('click', function fuera(e) {
    if (!head.isConnected) { document.removeEventListener('click', fuera); return; }
    if (head.classList.contains('vm-open') && !head.contains(e.target)) cierra();
  });
  head.addEventListener('click', e => { if (e.target === head || (e.target.closest && e.target.closest('.actions') && e.target.closest('.btn, a, button') && !e.target.closest('.vm-sw'))) cierra(); });
  document.addEventListener('keydown', function esc(e) {
    if (!head.isConnected) { document.removeEventListener('keydown', esc); return; }
    if (e.key === 'Escape' && head.classList.contains('vm-open')) { cierra(); mas.focus(); }
  });
  // la tapa de la hoja (solo en móvil, css): cierra
  actsBox.prepend(h('button', { type: 'button', class: 'vm-cierra', 'aria-label': 'Cerrar el menú', onclick: cierra }, 'Cerrar'));
  head.appendChild(bar);
  return { abre, cierra, rol: rol };
}

/* ---------- secciones plegables de la ficha: el título con ⌃/⌄; se recuerda por sesión */
const PLEGADAS = ['sh-artes', 'sh-hab', 'sh-v', 'sh-d', 'sh-efectos', 'sh-her'];   // por defecto plegadas; el resto, abiertas
function estado() { try { return JSON.parse(sessionStorage.getItem(K_PLG) || '{}') || {}; } catch (e) { return {}; } }
function guarda(o) { try { sessionStorage.setItem(K_PLG, JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ } }
export function vmPlegables(raizEl, pjId) {
  if (!vmOn()) return;
  raizEl.querySelectorAll('.sh-sec, .sh-vdcol').forEach(sec => {
    const t = sec.querySelector(':scope > .sh-h, :scope > .sh-arts-h > .sh-h, :scope > .sh-tit > .sh-h');
    if (!t || !t.id || t.classList.contains('vm-plg')) return;
    const k = pjId + ':' + t.id, ya = estado();
    const pon = p => { sec.classList.toggle('vm-plegada', p); t.setAttribute('aria-expanded', String(!p)); };
    t.classList.add('vm-plg');
    t.setAttribute('role', 'button'); t.setAttribute('tabindex', '0');
    pon(k in ya ? !!ya[k] : PLEGADAS.includes(t.id));
    const cambia = () => { const p = !sec.classList.contains('vm-plegada'); pon(p); const o = estado(); o[k] = p ? 1 : 0; guarda(o); };
    t.addEventListener('click', cambia);
    t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cambia(); } });
  });
}

/* ---------- tablas anchas como tarjetas: cada celda lleva su rótulo (data-l); el primero es el título, el dato principal va a la derecha */
const PRINCIPAL = ['valor', 'daño', 'total', 'nivel', 'cantidad', 'precio', 'carga'];
function marcaTablas(raizEl) {
  raizEl.querySelectorAll('table.grid:not(.vm-t):not(.stack)').forEach(t => {
    const hs = [...t.querySelectorAll('thead th')].map(x => (x.textContent || '').trim());
    if (!hs.length) return;
    t.classList.add('vm-t');
    // el título es la primera columna (si no tiene rótulo ni texto, guarda una casilla o un icono: entonces, la primera con rótulo)
    const c0 = t.querySelector('tbody tr > :first-child');
    const ti = hs[0] || !c0 || (c0.textContent || '').trim() ? 0 : Math.max(0, hs.findIndex(x => x));
    let pr = hs.findIndex((x, i) => i !== ti && PRINCIPAL.includes(x.toLowerCase()));
    if (pr < 0) pr = hs.findIndex((x, i) => i > ti && x);
    t.querySelectorAll('tbody tr').forEach(tr => {
      [...tr.children].forEach((c, i) => {
        if (hs[i]) c.setAttribute('data-l', hs[i]);
        c.classList.toggle('vm-ti', i === ti);
        c.classList.toggle('vm-pr', i === pr && i !== ti);
        c.classList.toggle('vm-ad', i < ti);
        c.classList.toggle('vm-ac', !hs[i] && i > ti);   // columna sin rótulo después del título: los botones de editar o borrar
      });
    });
  });
}
let OBS = null;
/* además de las tablas, lo que se vuelve a dibujar (los efectos, al llegar los resúmenes; el equipo) recibe su pliegue y sus tarjetas */
export function vmTablas(raizEl, pjId) {
  if (OBS) OBS.disconnect();
  OBS = null;
  marcaTablas(raizEl);
  if (typeof MutationObserver !== 'function') return;
  let pend = false;
  OBS = new MutationObserver(() => {
    if (!raizEl.isConnected) { OBS.disconnect(); return; }
    if (pend) return;
    pend = true;
    requestAnimationFrame(() => { pend = false; marcaTablas(raizEl); vmPlegables(raizEl, pjId); });
  });
  OBS.observe(raizEl, { childList: true, subtree: true });
}

/* ---------- pestañas: la activa queda al centro de la barra */
export function vmPestana(tabs) {
  const t = tabs.querySelector('[aria-current]');
  if (!t || !vmOn()) return false;
  tabs.scrollLeft = Math.max(0, t.offsetLeft - (tabs.clientWidth - t.offsetWidth) / 2);
  return true;
}
