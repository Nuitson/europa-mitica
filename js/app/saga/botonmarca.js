/* Las opciones de sí o no al lanzar un hechizo, como botones con su dibujo en vez de casillas. Por dentro siguen siendo una casilla:
   botonMarca(dibujo, nombre, detalle, {puesto, apagado, clase, title, onChange}) da el elemento; su .caja es la casilla. */
import { h } from '../base.js';

const SV = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
const DIBUJOS = {
  maestria: SV('<path d="M12 3l2.700 5.600 6.100.8-4.500 4.200 1.100 6.100L12 16.800l-5.400 2.900 1.100-6.100-4.500-4.200 6.100-.8z"/>'),   // estrella
  ceremonial: SV('<path d="M12 3c2 2.4 2 4 0 5.200-2-1.200-2-2.800 0-5.200zM5 7c1.400 1.700 1.400 2.800 0 3.600C3.600 9.800 3.600 8.700 5 7zM19 7c1.400 1.700 1.400 2.800 0 3.600-1.400-.8-1.400-1.900 0-3.600zM12 11v10M5 13v1a4 4 0 0 0 4 4h6a4 4 0 0 0 4-4v-1M8 21h8"/>'),   // candelabro
  foco: SV('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.500"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'),   // diana
  impio: SV('<path d="M7 8C4.500 7 3.500 5 4 3c1.500 2 3 2.600 5 2.600M17 8c2.500-1 3.500-3 3-5-1.500 2-3 2.600-5 2.600"/><path d="M6.500 11c0-3.500 2.500-5.500 5.500-5.500s5.500 2 5.500 5.500c0 5-3 6-5.500 10-2.500-4-5.500-5-5.500-10z"/><path d="M9 11l2 1M15 11l-2 1"/>'),   // cuernos
  oscuro: SV('<path d="M19.500 15.500A8.500 8.500 0 0 1 8.500 4.500a8.500 8.500 0 1 0 11 11z"/><path d="M16 4v3M14.500 5.500h3"/>'),   // luna
  calma: SV('<path d="M6 3h12M6 21h12M7.500 3v3c0 3 4.500 4 4.500 6s-4.500 3-4.500 6v3M16.500 3v3c0 3-4.500 4-4.500 6s4.500 3 4.500 6v3"/><path d="M10 19h4"/>'),   // reloj de arena
  regio: SV('<path d="M12 12a1.500 1.500 0 0 1 3 0 3.500 3.500 0 0 1-7 0 5.500 5.500 0 0 1 11 0 7.500 7.500 0 0 1-15 0 9.500 9.500 0 0 1 9.500-9.500"/>'),   // espiral
  infernal: SV('<path d="M12 2.500c1 4 6 6 6 11.500a6 6 0 0 1-12 0c0-2.500 1-4 2.500-5.500.2 2 1 3 2 3.500-.5-3.500.2-6.500 1.500-9.500z"/><path d="M12 20c-1.700 0-3-1.200-3-2.800 0-1.700 1.700-2.700 3-4.200 1.300 1.500 3 2.500 3 4.200 0 1.600-1.300 2.800-3 2.800z"/>')   // llama
};

function botonMarca(dibujo, nombre, detalle, o) {
  o = o || {};
  const caja = h('input', { type: 'checkbox', class: o.clase || null, checked: o.puesto ? true : null, disabled: o.apagado ? true : null, id: o.id || null });
  if (o.onChange) caja.addEventListener('change', () => o.onChange(caja.checked));
  const el = h('label', { class: 'mk', title: o.title || null }, [caja, h('span', { class: 'mk-ic', 'aria-hidden': 'true', html: DIBUJOS[dibujo] }),
    h('span', { class: 'mk-t' }, [h('span', { class: 'mk-n', text: nombre }), detalle ? h('small', { class: 'mk-d', text: detalle }) : null])]);
  el.caja = caja;
  return el;
}

export { botonMarca };
