/* La pestaña «Calendario» de una partida (#master--galeria--{id}--calendario): el mes del día en que se juega, con la fase de la
   Luna de cada día y lo que pasa en el cielo (eclipses, cometas, lluvias de estrellas, conjunciones, equinoccios y solsticios,
   cambios de fase). Al elegir un día sale debajo el cielo de ese día, como en «Fecha de la partida» de la pantalla del máster
   (master.js, astroView). Visto desde las coordenadas de la alianza, o desde Arazas si no las tiene (astro.js, lugarDe). */
import { h } from '../base.js';
import { S } from './state.js';
import { cargarAstro, cielo, coordsDe, fechaError, lugarDe, MESES, sucesos } from '../astro.js';

const LUNAS = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
const LUNA_TXT = ['Luna nueva', 'Creciente', 'Cuarto creciente', 'Gibosa creciente', 'Luna llena', 'Gibosa menguante', 'Cuarto menguante', 'Menguante'];
const FASE_I = { 'Luna nueva': 0, 'Cuarto creciente': 1, 'Luna llena': 2, 'Cuarto menguante': 3 };
const SEMANA = ['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'];
const DIA_I = { lunes: 0, martes: 1, 'miércoles': 2, jueves: 3, viernes: 4, 'sábado': 5, domingo: 6 };
// the markers of the grid: what kind of thing happens that day
const MARCAS = [[/^Eclipse de Sol/, '☀', 'eclipse de Sol'], [/^Eclipse de Luna/, '◐', 'eclipse de Luna'], [/^Cometa/, '☄', 'cometa'], [/^Supernova/, '✶', 'supernova'],
  [/^Lluvia/, '✧', 'lluvia de estrellas'], [/^(Conjunción|Gran conjunción|Agrupación)/, '☌', 'conjunción']];

const diasMes = (y, m) => { for (let d = 31; d > 27; d--) if (!fechaError(y, m, d)) return d; return 28; };
// where the sky is seen from: the covenant (its sheet's «Coordenadas» or map link), or Arazas
function lugarSaga(A) {
  const fi = (S.estado && S.estado.ficha) || {}, co = coordsDe(fi.coords) || coordsDe(fi.mapa);
  const W = window.EM_WEB || {};
  return { lugar: lugarDe(A, co ? (W.saga && W.saga.alianza) || 'la alianza' : 'Arazas', co), sinLeer: !co && !!String(fi.mapa || '').trim() };
}
/* the Moon that day: one of the eight phases, by where it is between its last quarter and the next */
function lunaDia(c) {
  const f = c.luna && c.luna.fase;
  if (!f) return null;
  const ev = c.hoy.find(e => FASE_I[e.txt] != null);
  if (ev) { const i = FASE_I[ev.txt] * 2; return { i: i, txt: ev.txt }; }
  const i = (FASE_I[f.ant] * 2 + 1) % 8;   // between two quarters: the phase in the middle
  return { i: i, txt: LUNA_TXT[i] };
}

/* p: the game (saga/partidas.js, partidaDe); its date chooses the month, and the day is marked */
function viewCalendario(content, p) {
  const f = p.fecha && p.fecha.y ? p.fecha : null;
  const sec = h('section', { class: 'par-cal', 'aria-labelledby': 'par-cal-h' }, [h('h3', { id: 'par-cal-h', text: 'Calendario' }),
    h('p', { class: 'fh', text: 'La fase de la Luna de cada día y lo que pasa en el cielo, visto desde la alianza. Pulsa un día para ver su cielo entero: el Sol, la Luna y los planetas en los signos, las horas planetarias y los sucesos.' })]);
  content.appendChild(sec);
  if (!f) { sec.appendChild(h('p', { class: 'note', text: 'La partida no tiene fecha: no se sabe qué mes enseñar.' })); return; }
  let y = f.y, m = f.m, sel = { y: f.y, m: f.m, d: f.d };
  const cab = h('div', { class: 'cal-cab' });
  const rej = h('div', { class: 'cal-rej', role: 'grid', 'aria-labelledby': 'par-cal-h' });
  const ley = h('p', { class: 'fh cal-ley', text: MARCAS.map(x => x[1] + ' ' + x[2]).join(' · ') + ' · ◆ equinoccio o solsticio' });
  const det = h('div', { class: 'cal-det', 'aria-live': 'polite' });
  sec.append(cab, rej, ley, det);
  rej.appendChild(h('p', { class: 'note', text: 'Cargando el calendario…' }));
  let A = null, L = null;
  const mover = k => { m += k; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } pinta(); };
  function pinta() {
    cab.replaceChildren(...[h('button', { type: 'button', class: 'btn ghost', 'aria-label': 'Mes anterior', disabled: y <= 900 && m <= 1 ? true : null, onclick: () => mover(-1) }, '‹'),
      h('b', { class: 'cal-mes', text: MESES[m - 1].replace(/^./, c => c.toUpperCase()) + ' de ' + y }),
      h('button', { type: 'button', class: 'btn ghost', 'aria-label': 'Mes siguiente', disabled: y >= 1600 && m >= 12 ? true : null, onclick: () => mover(1) }, '›'),
      y !== f.y || m !== f.m ? h('button', { type: 'button', class: 'lnk', onclick: () => { y = f.y; m = f.m; pinta(); } }, 'Volver al mes de la partida') : null].filter(Boolean));
    rej.replaceChildren(...SEMANA.map(s => h('span', { class: 'cal-sem', role: 'columnheader', text: s })));
    const n = diasMes(y, m);
    for (let d = 1; d <= n; d++) {
      if (fechaError(y, m, d)) continue;   // October 1582: the days that never were
      const c = cielo(A, y, m, d, L.lugar), su = sucesos(A, y, m, d, c, L.lugar), lu = lunaDia(c);
      const marcas = [...new Set(su.hoy.map(e => { const x = MARCAS.find(r => r[0].test(e.tipo)); return x ? x[1] : ''; }).filter(Boolean))];
      if (c.hoy.some(e => /equinoccio|solsticio/i.test(e.txt))) marcas.push('◆');
      const titulo = [d + ' de ' + MESES[m - 1] + ': ' + (lu ? lu.txt.toLowerCase() : '')].concat(su.hoy.map(e => e.tipo), c.hoy.filter(e => /equinoccio|solsticio/i.test(e.txt)).map(e => e.txt)).join(' · ');
      const es = (o) => o && o.y === y && o.m === m && o.d === d;
      const b = h('button', { type: 'button', role: 'gridcell', class: 'cal-dia' + (es(f) ? ' partida' : '') + (es(sel) ? ' sel' : '') + (lu && (lu.i === 0 || lu.i === 4) ? ' fase' : ''),
        title: titulo, 'aria-label': titulo + (es(f) ? ' · día de la partida' : ''), 'aria-pressed': es(sel) ? 'true' : 'false',
        style: d === 1 || !rej.querySelector('.cal-dia') ? 'grid-column-start:' + (DIA_I[c.dia] + 1) : null,
        onclick: () => { sel = { y: y, m: m, d: d }; pinta(); } }, [
        h('span', { class: 'cal-n', text: String(d) }), h('span', { class: 'cal-luna', 'aria-hidden': 'true', text: lu ? LUNAS[lu.i] : '' }),
        marcas.length ? h('span', { class: 'cal-m', 'aria-hidden': 'true', text: marcas.join('') }) : null]);
      rej.appendChild(b);
    }
    detalle();
  }
  // the chosen day, in full (the master's sky view)
  function detalle() {
    det.replaceChildren();
    if (sel.y !== y || sel.m !== m) return;
    import('../master.js').then(mm => {
      det.replaceChildren(h('h4', { class: 'm-sub', text: 'El ' + sel.d + ' de ' + MESES[sel.m - 1] + ' de ' + sel.y + (f.y === sel.y && f.m === sel.m && f.d === sel.d ? ', día de la partida' : '') }),
        mm.astroView(cielo(A, sel.y, sel.m, sel.d, L.lugar), sel.y, sel.m, sel.d, A, L.lugar, L.sinLeer));
    });
  }
  cargarAstro().then(a => { A = a; L = lugarSaga(A); pinta(); })
    .catch(() => rej.replaceChildren(h('p', { class: 'note', text: 'No se ha podido cargar el calendario astrológico (data/astro.json).' })));
}

export { viewCalendario };
