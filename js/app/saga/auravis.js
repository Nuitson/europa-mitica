/* El aura y la regio de una alianza, dibujadas (el editor de alianzas, «Sobrenatural»), como un sello arcano.
   En una regio, una diana de bandas con el color de su reino (cada reino con su trazo: la mágica continua, la feérica de puntos, la divina
   de rayas, la infernal de dientes), con una corona de marcas alrededor, cuatro gemas, una medalla con el aura de cada banda y un astro en
   el centro. Sin regio, un astro que brilla con rayos cuya forma es la del reino (rombos, pétalos, rayos o llamas), tanto más largos
   cuanto más aura. El nombre de cada nivel, al pasar el ratón.
   auraVis() da { el, update(datos) }; datos = { nivel, tipo, enRegio, regiones: [{ n, aura, tipo }] }. El nivel que no se dice es 3,
   como en «Alianzas». */
import { esc, h, tipOn } from '../base.js';
import { AURA_TIPOS, numv } from './rules.js';

const COLOR = { magica: '#3f6fc4', feerica: '#2f9a5f', divina: '#c79a1d', infernal: '#b8382e' };
const ORO = '#c9a24a';
const NS = 'http://www.w3.org/2000/svg';
const s = (tag, at, kids) => { const e = document.createElementNS(NS, tag); Object.entries(at || {}).forEach(([k, v]) => { if (v != null) e.setAttribute(k, v); }); (kids || []).forEach(k => e.append(k)); return e; };
const col = t => COLOR[t] || COLOR.magica;
const nombreTipo = t => String((AURA_TIPOS.find(x => x[0] === t) || [, 'Mágica'])[1]).toLowerCase();   // (read when drawn: rules.js is still loading when this module is)
const tip = c => '<b>' + esc(c.nom) + '</b><br>Aura ' + nombreTipo(c.tipo) + ' ' + c.aura;
const rad = g => g * Math.PI / 180;
const pt = (r, g) => [150 + r * Math.sin(rad(g)), 150 - r * Math.cos(rad(g))];
const xy = p => p[0].toFixed(1) + ' ' + p[1].toFixed(1);

/* the layers from the outside in: the covenant's own aura (the surroundings, if it is in a regio) and each level of the regio */
function capas(d) {
  const sin = String(d.nivel == null ? '' : d.nivel).trim() === '', base = sin ? 3 : Math.max(0, numv(d.nivel));
  const out = [{ nom: d.enRegio ? 'Alrededores' : 'La alianza', aura: base, tipo: d.tipo || 'magica' }];
  if (d.enRegio) (d.regiones || []).forEach((r, i) => { if (String(r.aura).trim() !== '' || String(r.n || '').trim()) out.push({ nom: String(r.n || '').trim() || 'Nivel ' + (i + 1), aura: Math.max(0, numv(r.aura)), tipo: r.tipo || d.tipo || 'magica' }); });
  return out;
}
const marco = C => {
  const n = C.length, desc = c => c.nom + ': aura ' + nombreTipo(c.tipo) + ' ' + c.aura;
  return s('svg', { viewBox: '0 0 300 300', class: 'av-svg', role: 'img', 'aria-label': n > 1 ? 'La regio como círculos concéntricos, del exterior al centro. ' + C.map(desc).join('; ') : 'El aura de la alianza: ' + desc(C[0]) });
};
const numero = (y, t, cl) => s('text', { x: 150, y: y, class: cl, 'text-anchor': 'middle' }, [document.createTextNode(String(t))]);

let uid = 0;
const trazo = { magica: null, feerica: '1 6', divina: '9 4', infernal: '3 3' };   // (the inner line of each band, by realm)
function grad(defs, id, c, centro, borde, luz) {
  defs.append(s('radialGradient', { id: id, cx: '50%', cy: '50%', r: '50%' }, [
    s('stop', { offset: '0%', 'stop-color': luz || col(c.tipo), 'stop-opacity': centro }), s('stop', { offset: '100%', 'stop-color': col(c.tipo), 'stop-opacity': borde })]));
}
// a ray of the star of an aura without a regio, shaped by its realm
function rayo(tipo, g, r1, r2, i) {
  const c = col(tipo);
  if (tipo === 'feerica') return s('path', { d: 'M' + xy(pt(r1, g)) + ' Q' + xy(pt((r1 + r2) / 2, g - 16)) + ' ' + xy(pt(r2, g)) + ' Q' + xy(pt((r1 + r2) / 2, g + 16)) + ' ' + xy(pt(r1, g)) + 'Z', fill: c, 'fill-opacity': .7, stroke: c, 'stroke-width': 1 });
  if (tipo === 'divina') return s('g', null, [s('line', { x1: pt(r1, g)[0], y1: pt(r1, g)[1], x2: pt(r2, g)[0], y2: pt(r2, g)[1], stroke: c, 'stroke-width': i % 2 ? 1.6 : 2.6, 'stroke-linecap': 'round' }), s('circle', { cx: pt(r2 + 5, g)[0], cy: pt(r2 + 5, g)[1], r: i % 2 ? 1.6 : 2.6, fill: ORO })]);
  if (tipo === 'infernal') return s('path', { d: 'M' + xy(pt(r1, g - 9)) + ' L' + xy(pt(i % 2 ? (r1 + r2) / 2 : r2, g - 2)) + ' L' + xy(pt(r1 + (r2 - r1) * (i % 2 ? .35 : .55), g + 3)) + ' L' + xy(pt(i % 2 ? (r1 + r2) / 2 : r2 - 6, g + 5)) + ' L' + xy(pt(r1, g + 9)) + 'Z', fill: c, 'fill-opacity': .8 });
  return s('path', { d: 'M' + xy(pt(r1, g - 6)) + ' L' + xy(pt(r2, g)) + ' L' + xy(pt(r1, g + 6)) + ' L' + xy(pt(r1 - 5, g)) + 'Z', fill: c, 'fill-opacity': .78, stroke: c, 'stroke-width': .8 });
}
function dibuja(C) {
  const n = C.length, mx = Math.max(10, ...C.map(c => c.aura)), svg = marco(C), id = 'avg' + (++uid), defs = s('defs');
  svg.append(defs);
  defs.append(s('filter', { id: id + 'f', x: '-40%', y: '-40%', width: '180%', height: '180%' }, [s('feGaussianBlur', { stdDeviation: 4 })]));
  const astro = (c, r, y) => {   // the star of the centre: a glow, a bright core and the number
    grad(defs, id + 'c', c, 1, 0.9, '#fffdf3');
    return [s('circle', { cx: 150, cy: 150, r: r * 1.6, fill: col(c.tipo), 'fill-opacity': .55, filter: 'url(#' + id + 'f)' }),
      s('circle', { cx: 150, cy: 150, r: r, fill: 'url(#' + id + 'c)', stroke: '#fffdf3', 'stroke-opacity': .75, 'stroke-width': 1.5, 'data-tip': tip(c) }), numero(y, c.aura, 'av-num av-num-lum' + (r < 18 ? ' av-num-m' : ' av-num-c'))];
  };
  if (n === 1) {
    const c = C[0], f = Math.min(1, c.aura / mx), core = 24 + 14 * f, r1 = core + 8, r2 = r1 + 30 + 78 * f;
    grad(defs, id + 'h', c, 0.5, 0, col(c.tipo));
    svg.append(s('circle', { cx: 150, cy: 150, r: r2 + 8, fill: 'url(#' + id + 'h)' }));
    for (let i = 0; i < 12; i++) svg.append(rayo(c.tipo, i * 30, r1, i % 2 ? r1 + (r2 - r1) * .62 : r2, i));
    svg.append(...astro(c, core, 150 + (core > 30 ? 9 : 8)));
    return svg;
  }
  const R = 132, paso = R / n;
  // the crown of marks around the outside (the long ones every fifth)
  for (let i = 0; i < 60; i++) { const a = pt(R + 4, i * 6), b = pt(R + (i % 5 ? 8 : 13), i * 6); svg.append(s('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: ORO, 'stroke-width': i % 5 ? 1 : 1.8, 'stroke-opacity': .85 })); }
  C.forEach((c, i) => {
    const r = R * (1 - i / n), f = Math.min(1, c.aura / mx);
    grad(defs, id + i, c, 0.12 + .18 * f, 0.3 + .5 * f);
    svg.append(s('circle', { cx: 150, cy: 150, r: r, fill: 'url(#' + id + i + ')', stroke: col(c.tipo), 'stroke-width': 2.2, 'data-tip': tip(c) }));
    if (r > 26) svg.append(s('circle', { cx: 150, cy: 150, r: r - 5, fill: 'none', stroke: i ? col(c.tipo) : ORO, 'stroke-width': 1.2, 'stroke-opacity': .8, 'stroke-dasharray': trazo[c.tipo] || null, 'stroke-linecap': 'round', 'pointer-events': 'none' }));
  });
  // four gems on the outer ring
  [0, 90, 180, 270].forEach(g => { const p = pt(R, g); svg.append(s('path', { d: 'M' + xy([p[0], p[1] - 6]) + ' L' + xy([p[0] + 5, p[1]]) + ' L' + xy([p[0], p[1] + 6]) + ' L' + xy([p[0] - 5, p[1]]) + 'Z', fill: ORO, stroke: '#7a5a14', 'stroke-width': .8, 'pointer-events': 'none' })); });
  // the medals with the aura of each band but the centre
  C.slice(0, -1).forEach((c, i) => {
    const y = 150 - R * (1 - (i + .5) / n), rm = Math.max(8, Math.min(12, paso / 2 - 3));
    svg.append(s('circle', { cx: 150, cy: y, r: rm, class: 'av-chip', stroke: col(c.tipo), 'stroke-width': 1.8, 'data-tip': tip(c) }), numero(y + 5, c.aura, 'av-num av-num-m'));
  });
  { const ra = Math.max(15, Math.min(20, paso / 2 - 2)); svg.append(...astro(C[n - 1], ra, 150 + (ra < 18 ? 5 : 8))); }
  return svg;
}

// the star of an aura that is not known: no number, and neither the colour nor the shape of a realm
const DESCONOCIDA = '<svg viewBox="0 0 104 104" class="av-svg" role="img" aria-label="Aura desconocida"><g fill="none" stroke="var(--ink-3)" stroke-width="1.6" stroke-linecap="round">'
  + Array.from({ length: 12 }, (_, i) => '<path d="M52 27V' + (i % 2 ? 17 : 10) + '" transform="rotate(' + i * 30 + ' 52 52)"/>').join('')
  + '<circle cx="52" cy="52" r="19" stroke-dasharray="3 4"/></g><text x="52" y="52" text-anchor="middle" dominant-baseline="central" style="font:600 26px var(--f-body);fill:var(--ink-2)">?</text></svg>';
function auraVis() {
  const el = tipOn(h('div', { class: 'av' }));
  const update = d => { el.querySelectorAll('svg').forEach(x => x.remove()); el.prepend(dibuja(capas(d))); };   // (the tooltip stays)
  update({ nivel: '', tipo: 'magica', enRegio: false, regiones: [] });
  return { el: el, update: update };
}

export { auraVis, DESCONOCIDA };
