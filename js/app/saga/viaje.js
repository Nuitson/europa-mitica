/* «Viaje» tab of the master's screen: the travel calculator (Roman roads, medieval roads, sea and river routes, costs) in viaje/index.html.
   It is a page of its own: the frame is created only when the master opens the tab, so it costs nothing until then
   (roads.json weighs 3 MB, so it is not in the service worker's FILES: it is kept the first time it is opened).
   The calculator follows the web's theme: when the master picks light or dark, the frame gets the same data-theme. */
import { h } from '../base.js';

export function masterViaje() {
  const box = h('div', { class: 'm-viaje' }, [
    h('p', { class: 'doc-blurb', text: 'Calculadora de viaje por las calzadas romanas y los caminos medievales (años 1000 a 1400), con rutas marítimas y fluviales, tiempos y costes, y con las alianzas, los lugares de poder y los reinos del Tribunal de Iberia en 1220. Se carga al pulsar el botón.' })]);
  const btn = h('button', { type: 'button', class: 'btn', style: 'margin-top:14px' }, 'Abrir la calculadora');
  btn.onclick = () => {
    const f = h('iframe', { src: 'viaje/index.html', title: 'Calculadora de viaje', style: 'width:100%;height:85vh;border:1px solid var(--rule,#888);border-radius:6px;background:var(--paper,#fff);margin-top:14px' });
    const tema = () => {
      try {
        const d = f.contentDocument && f.contentDocument.documentElement, t = document.documentElement.getAttribute('data-theme');
        if (!d) return;
        if (t) d.setAttribute('data-theme', t); else d.removeAttribute('data-theme');
      } catch (e) { /* same origin: never fails; if it does, the frame keeps the system's theme */ }
    };
    f.addEventListener('load', tema);
    new MutationObserver(tema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    btn.replaceWith(f);
  };
  box.appendChild(btn);
  return box;
}
