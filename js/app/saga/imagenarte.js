/* Las imágenes por defecto con los símbolos de las Técnicas y las Formas (img/artes/*.png, los de «Ars Magica» 5.ª ed.): el vis en bruto
   es solo el símbolo de su Arte, grande y en su color; una fuente de vis, el símbolo en una placa sobre el agua; y un magus lleva los de su mejor Técnica y su mejor Forma. Se dibujan
   en un canvas sobre la imagen de su tipo (img/defecto/<tipo>.svg) y salen como una dirección de datos (null si no se puede). */
import { ABBR, ARTS, ARTS_F, ARTS_T } from '../base.js';
import { numv } from './rules.js';

const CACHE = new Map(), PX = 240;
const cargaImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
/* the colour of an Art as the light theme has it (styles.css): the pictures are always on parchment, so the dark theme's pale ones would not show */
const COLOR = { cr: '#8c6209', in: '#3f6584', mu: '#6e4592', pe: '#5a3b3b', re: '#765a24', an: '#8e4524', aq: '#255f8c', au: '#2f7499', co: '#9a463d', he: '#3f6a2b',
  ig: '#a93a14', im: '#7a4f93', me: '#3f4c94', te: '#65512f', vi: '#7f2f74' };
const colorDe = a => COLOR[String(ABBR[a] || '').toLowerCase()] || '#6b4a2b';
// the SVG of a kind, with a size of its own so that every browser draws it into a canvas
async function base(tipo) {
  try {
    const t = await (await fetch('img/defecto/' + tipo + '.svg')).text();
    return cargaImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t.replace('<svg ', '<svg width="' + PX + '" height="' + PX + '" ')));
  } catch (e) { return null; }
}
// the symbol of an Art as a mask painted with a colour
async function simbolo(a, px, col) {
  const im = await cargaImg('img/artes/' + ABBR[a].toLowerCase() + '.png');
  if (!im) return null;
  const c = document.createElement('canvas'); c.width = c.height = px;
  const g = c.getContext('2d'), k = Math.min(px / im.width, px / im.height);
  g.drawImage(im, (px - im.width * k) / 2, (px - im.height * k) / 2, im.width * k, im.height * k);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, px, px);
  return c;
}
// a round plaque with the symbol of an Art
async function medallon(g, a, x, y, r) {
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#f8eed6'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#4a3221'; g.stroke();
  g.beginPath(); g.arc(x, y, r - 5, 0, 7); g.lineWidth = 1.5; g.strokeStyle = colorDe(a); g.stroke();
  const s = await simbolo(a, Math.round(r * 1.25), colorDe(a));
  if (s) g.drawImage(s, x - s.width / 2, y - s.height / 2);
}
function marco(g) {
  const gr = g.createRadialGradient(PX / 2, PX * 0.4, 0, PX / 2, PX * 0.4, PX * 0.75);
  gr.addColorStop(0, '#f8eed6'); gr.addColorStop(1, '#e6d3a8');
  g.beginPath(); g.roundRect(4, 4, PX - 8, PX - 8, 28); g.fillStyle = gr; g.fill(); g.lineWidth = 4; g.strokeStyle = '#cbb27c'; g.stroke();
  g.beginPath(); g.roundRect(16, 16, PX - 32, PX - 32, 20); g.lineWidth = 2; g.strokeStyle = '#d9c393'; g.setLineDash([4, 6]); g.stroke(); g.setLineDash([]);
}
/* tipo: 'vis' | 'fuente' (o: { a: 'Creo' }) or 'mago' / 'mago-<casa>' (o: { t: 'Creo', f: 'Ignem' }); the data address of the picture, or null */
async function defectoArte(tipo, o) {
  const key = tipo + '|' + (o && (o.a || '') + '|' + (o.t || '') + '|' + (o.f || ''));
  if (CACHE.has(key)) return CACHE.get(key);
  let url = null;
  try {
    const c = document.createElement('canvas'); c.width = c.height = PX;
    const g = c.getContext('2d');
    // (raw vis: only the symbol of its Art, big and in the Art's colour, on the parchment; a source: the symbol in a plaque over water)
    if (tipo === 'vis' && o && o.a) {
      marco(g);
      const s = await simbolo(o.a, Math.round(PX * 0.82), colorDe(o.a));
      if (s) g.drawImage(s, (PX - s.width) / 2, (PX - s.height) / 2);
      url = c.toDataURL('image/png');
    } else if (tipo === 'fuente' && o && o.a) {
      marco(g);
      g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = '#7aa7b8';
      [176, 196, 216].forEach((y, i) => { g.beginPath(); g.moveTo(40 + i * 8, y); for (let x = 0; x < 5; x++) g.quadraticCurveTo(52 + i * 8 + x * 30, y - 10, 64 + i * 8 + x * 30, y); g.stroke(); });
      await medallon(g, o.a, PX / 2, 100, 70);
      url = c.toDataURL('image/png');
    } else if (/^mago/.test(tipo) && o && (o.t || o.f)) {   // (the magus of its House: mago-<house>)
      const im = await base(tipo);
      if (!im) return null;
      g.drawImage(im, 0, 0, PX, PX);
      if (o.t) await medallon(g, o.t, 40, 200, 26);
      if (o.f) await medallon(g, o.f, 200, 200, 26);
      url = c.toDataURL('image/png');
    }
  } catch (e) { url = null; }
  CACHE.set(key, url);
  return url;
}
// the Art a text names («Fuente de Creo», «Vis de Ignem»…)
const arteDeTexto = t => ARTS.find(a => new RegExp('\\b' + a + '\\b', 'i').test(String(t || ''))) || '';
// the best Technique and Form of a magus, by the points of its sheet (null with none)
function artesDePj(pj) {
  const mejor = L => L.map(a => [a, numv(pj && pj.artes && pj.artes[a])]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1])[0];
  const t = mejor(ARTS_T), f = mejor(ARTS_F);
  return t || f ? { t: t ? t[0] : '', f: f ? f[0] : '' } : null;
}
export { arteDeTexto, artesDePj, defectoArte };
