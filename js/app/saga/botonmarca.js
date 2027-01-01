/* Las opciones de sí o no al lanzar un hechizo, como botones con su dibujo en vez de casillas. Por dentro siguen siendo una casilla:
   botonMarca(dibujo, nombre, detalle, {puesto, apagado, clase, title, onChange}) da el elemento; su .caja es la casilla. */
import { h } from '../base.js';

const DIBUJOS = {};   // img/iconos-ui.svg
'maestria ceremonial foco impio oscuro calma regio infernal'.split(' ').forEach(k => {
  DIBUJOS[k] = '<svg viewBox="0 0 480 480" aria-hidden="true" focusable="false"><use href="img/iconos-ui.svg#' + k + '"/></svg>';
});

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
