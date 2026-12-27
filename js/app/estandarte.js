/* Los botones grandes de los momentos que cambian algo en la partida (entrar en combate, pasar de estación, lanzar un hechizo, el Crepúsculo…): un
   estandarte siempre oscuro, igual en claro y en oscuro, con un emblema dibujado que se mueve al pasar por encima (styles.css, .std).
   - estandarte({ k, t, d, onclick, compacto, clase, titulo }) → el botón; su .pon(t, d) le cambia el texto.
     k: combate, lanzar, presentacion, crepusculo, envejecimiento.
   - estandarteEstacion(e, o): el de pasar de la estación e (1 a 4) a la siguiente.
   - pintaLanzar(boton, tecnica, forma): el círculo mágico, con los colores y los signos del hechizo.
   - conIcono(boton, dibujo): un botón normal con su dibujo delante; iconoAnimal(nombre): el del animal.
   - tejaEstacion(e): el signo de una estación, solo.
   Los botones de guardar, editar, añadir o imprimir se quedan como están: si todos llaman la atención, no la llama ninguno. */
import { ABBR, h } from './base.js';

const svg = (d, vb) => '<svg viewBox="' + (vb || '0 0 64 64') + '" aria-hidden="true" focusable="false">' + d + '</svg>';

/* ---------------------------------------------------------------- los emblemas (64 × 64) */
const ESPADA = '<path class="ac1" d="M32 3l3.200 5V41H32z"/><path class="ac2" d="M32 3l-3.200 5V41H32z"/><path class="or" d="M23.500 40.500h17l1.500 2-1.500 2h-17l-1.500-2z"/><path class="cu" d="M30.200 44.500h3.600v9h-3.600z"/><circle class="or" cx="32" cy="55.500" r="2.800"/>';
/* two swords behind a shield; out of combat they stand almost together and, in it, they cross */
const EMBLEMA_COMBATE = svg('<g class="es es-i">' + ESPADA + '</g><g class="es es-d">' + ESPADA + '</g>'
  + '<path class="bo" d="M32 18c4.500 2.600 9 3.600 14 3.600 0 13-3.500 22.400-14 28.400-10.500-6-14-15.400-14-28.400 5 0 9.500-1 14-3.600z"/><path class="ca" d="M32 21.200c3.700 2 7.300 2.900 11.200 3.100-.4 10.300-3.400 17.500-11.200 22.500z"/><path class="ca2" d="M32 21.200c-3.700 2-7.300 2.900-11.200 3.100.4 10.300 3.400 17.500 11.200 22.500z"/>'
  + '<path class="or" d="M30.500 25.500h3v6h6v3h-6v8h-3v-8h-6v-3h6z"/>', '7 8 50 50');

// the sign of each season, about (32, 14)
const SIGNO = [
  '<g fill="#ffe3ee"><circle cx="32" cy="9.600" r="3.300"/><circle cx="36.200" cy="12.700" r="3.300"/><circle cx="34.600" cy="17.600" r="3.300"/><circle cx="29.400" cy="17.600" r="3.300"/><circle cx="27.800" cy="12.700" r="3.300"/></g><circle cx="32" cy="14" r="2.300" fill="#f0b83c"/>',
  '<circle cx="32" cy="14" r="4.200" fill="#fff0a8"/><path d="M32 5.500v2.600M32 19.900v2.600M23.500 14h2.600M37.900 14h2.600M26 8l1.800 1.800M36.200 18.200L38 20M38 8l-1.800 1.800M27.800 18.200L26 20" stroke="#fff0a8" stroke-width="1.700" stroke-linecap="round" fill="none"/>',
  '<path d="M25.500 19.500c-1.500-7.500 4-12.500 13.500-12 .5 9.500-4.500 14-11.500 12.300z" fill="#ffd9a0"/><path d="M24 22c3-4.500 6.500-8 11-11" stroke="#8a3f12" stroke-width="1.500" stroke-linecap="round" fill="none"/>',
  '<path d="M32 5.500v17M24.600 9.800l14.800 8.400M39.400 9.800l-14.800 8.400M30 7.300l2 1.700 2-1.700M30 20.700l2-1.700 2 1.700" stroke="#f2fbff" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
];
const COLOR_EST = ['#4f8a3c', '#c8891c', '#a8481c', '#3f78a8'];
/* the wheel of the year: the current season at the top, under the pointer; about to be pressed, it turns to the next one */
const RUEDA = svg('<circle cx="32" cy="33" r="30" fill="#e2b55a"/><g class="rueda" style="transform-origin:32px 33px">' + SIGNO.map((s, i) => '<g transform="translate(0 1) rotate(' + 90 * i + ' 32 32)"><path d="M32 32L12.200 12.200A28 28 0 0 1 51.800 12.200z" fill="' + COLOR_EST[i] + '" stroke="#e2b55a" stroke-width="1.200"/>' + s + '</g>').join('')
  + '<circle cx="32" cy="33" r="5.500" fill="#e2b55a"/><circle cx="32" cy="33" r="2.500" fill="#5b3a14"/></g><path d="M28 0h8l-4 7z" fill="#fff3d6" stroke="#5b3a14" stroke-width=".8"/>');
const tejaEstacion = e => h('span', { class: 'std-teja', 'aria-hidden': 'true', style: 'background:' + COLOR_EST[e - 1], html: svg(SIGNO[e - 1], '21 3 22 22') });

const RUNAS = Array.from({ length: 12 }, (x, i) => '<path transform="rotate(' + 30 * i + ' 32 32)" d="' + ['M32 3.500v4M30.500 5l3 1', 'M30.500 3.500l3 4M33.500 3.500l-3 4', 'M30.500 7.500l1.500-4 1.500 4'][i % 3] + '"/>').join('');
const CIRCULO = svg('<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g class="gira" stroke="var(--ta)" stroke-width="1.300"><circle cx="32" cy="32" r="30.500"/><circle cx="32" cy="32" r="24"/>' + RUNAS + '</g>'
  + '<g class="gira-r" stroke="var(--tf)" stroke-width="1.300"><path d="M32 8.500L52.300 43.700H11.700z"/><path d="M32 55.500L11.700 20.300h40.600z"/></g></g><circle cx="32" cy="32" r="17" fill="#0d0a18" stroke="var(--tf)" stroke-width="1.300"/>');

const TELON = svg('<path d="M4 12h56v46H4z" fill="#160a12"/><path d="M32 16L50 58H14z" fill="#ffe9a8" opacity=".5"/><ellipse cx="32" cy="55" rx="17" ry="3.500" fill="#ffe9a8" opacity=".75"/><path d="M29 38a3 3 0 116 0 3 3 0 01-6 0zM26.500 55c0-9 2-13 5.500-13s5.500 4 5.500 13z" fill="#2a1420"/>'
  + '<g class="tl tl-i"><path d="M4 12h28v46H4z" fill="#8e1f2c"/><path d="M9 12v46M16 12v46M23 12v46M30 12v46" stroke="#5e101c" stroke-width="2.600"/><path d="M12.500 12v46M26.500 12v46" stroke="#b93a45" stroke-width="1.600"/><path d="M4 55h28v3H4z" fill="#e0b050"/></g>'
  + '<g class="tl tl-d"><path d="M32 12h28v46H32z" fill="#8e1f2c"/><path d="M34 12v46M41 12v46M48 12v46M55 12v46" stroke="#5e101c" stroke-width="2.600"/><path d="M37.500 12v46M51.500 12v46" stroke="#b93a45" stroke-width="1.600"/><path d="M32 55h28v3H32z" fill="#e0b050"/></g>'
  + '<path d="M2 6h60v8c-3.300 5-8.700 5-12 0-3.300 5-8.700 5-12 0-3.300 5-8.700 5-12 0-3.300 5-8.700 5-12 0-3.300 5-8.700 5-12 0z" fill="#a62735" stroke="#e0b050" stroke-width="1.400"/><path d="M1 4h62v4H1z" fill="#e0b050"/>');

const ECLIPSE = svg('<g class="gira" fill="#c79bff">' + Array.from({ length: 12 }, (x, i) => '<path transform="rotate(' + 30 * i + ' 32 32)" d="M30.300 12L32 ' + (i % 2 ? 6 : 1) + 'l1.700 ' + (i % 2 ? 6 : 11) + 'z" opacity="' + (i % 2 ? '.6' : '.95') + '"/>').join('') + '</g>'
  + '<circle cx="32" cy="32" r="19" fill="#8b55d6"/><circle cx="32" cy="32" r="17.500" fill="#f6e4ff"/><circle class="luna" cx="32" cy="32" r="15.500" fill="#160b28"/>');

const RELOJ = svg('<g class="vuelta" style="transform-origin:32px 32px"><path d="M17 9h30c0 13-9 16-12 23 3 7 12 10 12 23H17c0-13 9-16 12-23-3-7-12-10-12-23z" fill="#dcebe6" opacity=".28" stroke="#e9e2cc" stroke-width="1.400"/><path d="M21 17h22c-2 6-8 9-11 14.500C29 26 23 23 21 17z" fill="#e8bd62"/><path d="M32 31v14" stroke="#e8bd62" stroke-width="1.500"/><path d="M19.500 54c.8-6 7-9 12.500-9s11.700 3 12.500 9z" fill="#e8bd62"/>'
  + '<path d="M13 4h38v5H13zM13 55h38v5H13z" fill="#b98436" stroke="#6b4518" stroke-width="1"/><path d="M15.500 9v46M48.500 9v46" stroke="#b98436" stroke-width="2.400"/></g>');

const EMBLEMA = { combate: EMBLEMA_COMBATE, lanzar: CIRCULO, presentacion: TELON, crepusculo: ECLIPSE, envejecimiento: RELOJ };

/* ---------------------------------------------------------------- lo que se ve al fondo, a la derecha (200 × 84) */
const esparce = (P, d) => P.map(([x, y, s, r]) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ') rotate(' + (r || 0) + ')">' + d + '</g>').join('');
const ESCENA = {
  e1: '<path d="M200 6C165 14 140 30 96 34M160 17c-6 14-16 22-26 28" stroke="#7a5230" stroke-width="3" fill="none" stroke-linecap="round"/>' + esparce([[100, 33, .9], [128, 27, 1.200], [136, 46, 1], [156, 18, 1.400], [178, 14, 1.100], [112, 62, .6], [168, 58, .7], [186, 40, .6]], '<g fill="#ffc9dd"><circle cy="-4" r="3.400"/><circle cx="4" cy="-1" r="3.400"/><circle cx="2.500" cy="4" r="3.400"/><circle cx="-2.500" cy="4" r="3.400"/><circle cx="-4" cy="-1" r="3.400"/></g><circle r="1.800" fill="#f3c04b"/>'),
  e2: '<circle cx="160" cy="30" r="17" fill="#ffe27a"/><g stroke="#ffe27a" stroke-width="2.500" stroke-linecap="round">' + Array.from({ length: 12 }, (x, i) => '<path transform="rotate(' + 30 * i + ' 160 30)" d="M160 5v-7"/>').join('') + '</g><path d="M60 84c30-24 70-26 140-14v14z" fill="#8c6a16"/><path d="M110 84c24-16 50-18 90-10v10z" fill="#c4952a"/>',
  e3: esparce([[92, 20, 1.100, 20], [120, 52, 1.500, -30], [148, 22, 1.700, 60], [176, 58, 1.900, 10], [188, 18, 1.200, -50], [142, 70, 1, 100], [104, 72, .8, 40]], '<path d="M-6 6c-2-8 4-14 14-13 0 10-5 15-12 13z" fill="#e8842f"/><path d="M-8 9C-4 3 0-1 5-4" stroke="#7a330c" stroke-width="1.300" fill="none"/>'),
  e4: '<path d="M70 84c26-20 50-14 70-4 18-14 40-16 60-10v14z" fill="#dcebf5" opacity=".55"/>' + esparce([[92, 22, 1], [122, 46, 1.300], [150, 20, 1.800], [182, 42, 1.400], [108, 64, .7], [168, 66, .7], [192, 12, .8]], '<path d="M0-7V7M-6-3.500L6 3.500M6-3.500L-6 3.500" stroke="#eaf6ff" stroke-width="1.500" stroke-linecap="round"/>'),
  lanzar: '<g fill="none" stroke="var(--tf)" stroke-width="1.400" opacity=".7"><circle cx="172" cy="42" r="54"/><circle cx="172" cy="42" r="44" stroke-dasharray="3 7" stroke="var(--ta)"/><path d="M172-6l41.600 72H130.400z"/><path d="M172 90l-41.600-72h83.200z"/></g>' + esparce([[96, 20, 1], [118, 60, .7], [82, 54, .6], [134, 14, .7]], '<path d="M0-6L1.500-1.500 6 0 1.500 1.500 0 6-1.500 1.500-6 0-1.500-1.500z" fill="var(--ta)"/>'),
  presentacion: '<path d="M96 0h104v84h-86c14-24 4-52-18-84z" fill="#8e1f2c"/><path d="M118 0c18 30 22 56 10 84M140 0c12 30 14 56 6 84M160 0c6 30 8 56 4 84M180 0v84" stroke="#5a0f1b" stroke-width="5" fill="none"/><path d="M129 0c16 30 18 56 9 84M150 0c9 30 11 56 5 84M170 0c3 30 4 56 2 84" stroke="#c24450" stroke-width="2" fill="none"/>',
  crepusculo: '<circle cx="164" cy="42" r="30" fill="#b78bff" opacity=".3"/><circle cx="164" cy="42" r="22" fill="#e9d2ff"/><circle cx="160" cy="40" r="22" fill="#22103d"/>' + esparce([[88, 18, .8], [112, 56, .6], [128, 20, .5], [194, 14, .7], [96, 72, .4], [190, 72, .5]], '<path d="M0-6L1.300-1.300 6 0 1.300 1.300 0 6-1.300 1.300-6 0-1.300-1.300z" fill="#e6d0ff"/>')
};

/* ---------------------------------------------------------------- los estandartes */
function hazlo(clase, emblema, escena, o) {
  const t = h('b', { text: o.t }), d = h('small', { text: o.d || '', hidden: o.d ? null : true });
  const b = h('button', { type: 'button', class: 'std std-' + clase + (o.compacto ? ' std-c' : '') + (o.clase ? ' ' + o.clase : ''), title: o.titulo || null, onclick: o.onclick || null }, [
    escena && !o.compacto ? h('span', { class: 'std-esc', 'aria-hidden': 'true', html: svg(escena, '0 0 200 84').replace('<svg ', '<svg preserveAspectRatio="xMaxYMid meet" ') }) : null,
    h('span', { class: 'std-em', 'aria-hidden': 'true', html: emblema }), h('span', { class: 'std-tx' }, [t, d])]);
  b.pon = (tt, dd) => { t.textContent = tt; d.textContent = dd || ''; d.hidden = !dd; };
  return b;
}
const estandarte = o => hazlo(o.k, EMBLEMA[o.k], ESCENA[o.k], o);
function estandarteEstacion(e, o) {
  const b = hazlo('est' + (e % 4 + 1), RUEDA, ESCENA['e' + (e % 4 + 1)], o);
  b.classList.add('std-est');
  b.style.setProperty('--r', -90 * (e - 1) + 'deg'); b.style.setProperty('--r2', -90 * e + 'deg');
  return b;
}
/* the Arts' colours over a dark ground (those of the dark theme, whatever the page has) */
const ARTE = { cr: '#e2b351', in: '#93b6d4', mu: '#bb93de', pe: '#caa3a3', re: '#cfae6c', an: '#df9469', aq: '#74ade0', au: '#8fcbe6', co: '#e5978f', he: '#93c473', ig: '#f2915f', im: '#c8a1e4', me: '#9ca8ea', te: '#c8ad83', vi: '#d886cd' };
function pintaLanzar(b, tec, forma) {
  const em = b.querySelector('.std-em'), k = [tec, forma].map(a => (a && ABBR[a] ? ABBR[a].toLowerCase() : ''));
  b.style.setProperty('--ta', ARTE[k[0]] || '#d9c08a'); b.style.setProperty('--tf', ARTE[k[1]] || '#a9a0d8');
  em.querySelectorAll('.std-art').forEach(x => x.remove());
  if (k[0] && k[1]) em.appendChild(h('span', { class: 'std-art' }, k.map(a => h('i', { class: 'art-ic art-' + a, style: 'color:' + ARTE[a] }))));
}

/* ---------------------------------------------------------------- los iconos de los botones normales (24 × 24, del color del texto) */
const SV = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
const ICO = {
  lacre: SV('<path d="M12 3c1.500 0 2.200 1.300 3.600 1.600 1.500.3 2.900-.2 3.800.9.900 1.200.1 2.500.5 3.900.4 1.300 1.600 2 1.600 3.500s-1.500 2.100-2 3.400c-.4 1.300.1 2.700-1.100 3.500-1.200.9-2.500-.1-3.900.1-1.200.2-1.900 1.300-3.200 1.300-1.400 0-2-1.400-3.400-1.700-1.300-.3-2.700.4-3.700-.7-.9-1.100 0-2.500-.4-3.800C3.300 13.700 2.500 13 2.500 11.700c0-1.500 1.500-2 1.900-3.300.4-1.200-.2-2.600.9-3.500 1.100-1 2.400-.1 3.700-.4C10.200 4.200 10.700 3 12 3z"/><circle cx="12" cy="12" r="5.200"/><path d="M12 9v6M9.500 12h5"/>'),
  pluma: SV('<path d="M20 3C11 4 6 9 5.500 17.500 13 17.500 19 12 20 3z"/><path d="M4 21c2-6 6-10 11-13M9.500 13h4M12 10h4"/>'),
  anillo: SV('<circle cx="12" cy="15" r="6.500"/><circle cx="12" cy="15" r="4"/><path d="M9 6l1.500-3h3L15 6l-3 3.500zM9 6h6"/>'),
  gota: SV('<path d="M12 3c3.500 5 6 8 6 11.500a6 6 0 01-12 0C6 11 8.500 8 12 3z"/><path d="M9.200 15a3 3 0 002.300 2.800"/>'),
  hoguera: SV('<path d="M12 3c.5 3.500 4.500 5 4.500 9a4.500 4.500 0 01-9 0c0-1.800.8-3 2-4 .2 1.300.8 2 1.500 2.300C10.700 7.800 11 5.300 12 3z"/><path d="M4 21l16-4M4 17l16 4"/>'),
  // the animals of a Cambiaformas
  huella: SV('<path d="M12 12c-3 0-5 3-5 5 0 2 2 2.500 5 2.500s5-.5 5-2.500c0-2-2-5-5-5z"/><circle cx="6.500" cy="9" r="1.500"/><circle cx="10" cy="5.500" r="1.500"/><circle cx="14" cy="5.500" r="1.500"/><circle cx="17.500" cy="9" r="1.500"/>'),
  ave: SV('<path d="M3 14c4 0 5-7 9.500-7 3 0 4.500 1.500 4.500 3.500l3.500 1-3.500 1.500c-.5 4-4 6-8 5.500L5 20z"/><path d="M13.500 10v.1M10 18.500V21"/>'),
  vibora: SV('<path d="M4 19c4 2 8 1 8-2s-6-3-6-6.500S10 6 14 6.500"/><path d="M14 4.500c3 0 5 1 5.500 2.700C19 9 17 10 14.500 9.500 13 9 13 5 14 4.500z"/><path d="M19.500 7.200l2.500-.7M16.300 6.500v.1"/>'),
  gato: SV('<path d="M5 4l4 4h6l4-4v9c0 4-3.500 7-7 7s-7-3-7-7z"/><path d="M9 12v1M15 12v1M11 15.500h2l-1 1zM2.500 14l4 .5M21.500 14l-4 .5M3 17.500l4-1M21 17.500l-4-1"/>'),
  lobo: SV('<path d="M4 4l4 3h8l4-3v8l-4 5-2.500 3.500h-3L8 17l-4-5z"/><path d="M8.500 11.500l1.500 1M15.500 11.500l-1.500 1M11 17h2"/>'),
  jabali: SV('<path d="M5 5l3.500 2.500h7L19 5l-.5 6c0 5-2.500 9-6.500 9s-6.500-4-6.500-9z"/><ellipse cx="12" cy="15.500" rx="3" ry="2.200"/><path d="M11 15.500v.1M13 15.500v.1M8.500 11v.1M15.500 11v.1M8 18c-1.500 0-2-1.500-1.800-3M16 18c1.500 0 2-1.500 1.800-3"/>'),
  perro: SV('<path d="M7 6c-3-1-4.500 1-4 5 .2 2 1.500 3 3 2.500M17 6c3-1 4.500 1 4 5-.2 2-1.500 3-3 2.500"/><path d="M7 6c3-2 7-2 10 0 1.500 4 1 8-1 11-1.500 3-6.500 3-8 0-2-3-2.500-7-1-11z"/><path d="M9.500 11v.1M14.500 11v.1M10.500 14.500h3L12 16z"/>'),
  caballo: SV('<path d="M9 21c.5-4 0-6-1.500-7.500L4 15.500 2.500 13 8 6.500 9 3l2.500 2.500C17 6 20.500 11 20 21"/><path d="M8.500 9.500v.1M13 8c3 2.500 4 6 3.500 10"/>'),
  ciervo: SV('<path d="M8.500 10h7c.5 5-1 11-3.500 11s-4-6-3.500-11z"/><path d="M9 10C5 9 4 6 4.500 3M5 6.500L2.500 5M6.500 8.500L8 5M15 10c4-1 5-4 4.500-7M19 6.500L21.500 5M17.500 8.500L16 5M10.500 14v.1M13.500 14v.1M11 18.500h2"/>'),
  leon: SV('<path d="M12 2.500l2.500 1.700 3-.2 1 2.800 2.500 1.700-.8 2.900.8 2.900-2.500 1.700-1 2.800-3-.2L12 21l-2.500-2.400-3 .2-1-2.800L3 14.300l.8-2.900L3 8.500l2.500-1.700 1-2.800 3 .2z"/><path d="M7.500 9.500c2-2 7-2 9 0 .5 4-1.500 7.500-4.500 7.500s-5-3.500-4.500-7.500zM10 11v.1M14 11v.1M11 13.500h2l-1 1z"/>'),
  oso: SV('<circle cx="6" cy="6.500" r="2.700"/><circle cx="18" cy="6.500" r="2.700"/><path d="M12 4.500c5 0 8 3.500 8 8s-3.500 7.500-8 7.500-8-3-8-7.500 3-8 8-8z"/><ellipse cx="12" cy="15" rx="3.200" ry="2.500"/><path d="M8.500 11v.1M15.500 11v.1M11.300 14.300h1.400"/>'),
  toro: SV('<path d="M7.500 8C4 8 2.500 6 3 3M16.500 8c3.500 0 5-2 4.500-5"/><path d="M7.500 8h9l-.8 7c-.5 3-2 5-3.700 5s-3.200-2-3.700-5zM7.500 9.500L4 11M16.500 9.500L20 11"/><path d="M10 11.500v.1M14 11.500v.1M10.500 17a1.500 1.500 0 003 0"/>')
};
const ANIMAL = [[/petirrojo|halcon|aguila|cuervo|buho|lechuza|ave|pajaro|gorrion|paloma|cisne/, 'ave'], [/vibora|serpiente|culebra/, 'vibora'], [/gato|lince|gata/, 'gato'], [/lobo|loba|zorr/, 'lobo'], [/jabali|cerdo/, 'jabali'], [/perr|mastin|galgo/, 'perro'],
  [/caballo|yegua|poni|asno|mula/, 'caballo'], [/cierv|corzo|gamo/, 'ciervo'], [/leon/, 'leon'], [/\boso|\bosa/, 'oso'], [/toro|vaca|buey/, 'toro']];
const iconoAnimal = n => { const t = String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); return (ANIMAL.find(([re]) => re.test(t)) || [0, 'huella'])[1]; };
function conIcono(b, k) {
  b.querySelectorAll(':scope > .btn-ico').forEach(x => x.remove());
  b.insertBefore(h('span', { class: 'btn-ico', 'aria-hidden': 'true', html: ICO[k] }), b.firstChild);
  return b;
}

export { conIcono, EMBLEMA_COMBATE, estandarte, estandarteEstacion, iconoAnimal, pintaLanzar, tejaEstacion };
