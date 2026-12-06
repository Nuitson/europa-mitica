/* Efectos visuales, todos opcionales y sin librerías. Siguen el aura del lugar donde está la saga: la de la escena que pone el máster
   o, si no ha puesto ninguna, la de la alianza (auraNow, en saga/rules.js; saga/core.js se la pasa a ponAura cada vez que cambia el
   estado de la saga). El reino decide qué se ve y el nivel, cuánto: con aura 1 casi no se nota y con 10 se nota mucho; sin aura (un
   lugar mundano, o sin saga) no hay nada.
     Infernal: humo violeta que sube, se retuerce y se deshace (de 6 en adelante, también por los bordes de la página).
     Mágica: nada flotando: la ficha gana contraste poco a poco y sus colores van a su estado más puro.
     Feérica: colores mucho más vivos: manchas de color que cambian de tono y luces que revolotean, titilan y cambian de color.
     Divina: luz blanca que crece desde las esquinas hacia el centro, más intensa y más lejos cuanto más fuerte es el aura.
   Al cambiar el aura, un reino se desvanece mientras aparece el otro. Además, chispas al tirar un dado o lanzar un hechizo (por encima
   de todo, también de una ventana abierta) y el resplandor del aura sobre la cabecera de la alianza (CSS, en styles.css). Se apagan
   con el botón ✦ (se recuerda en el navegador) y empiezan apagados si el sistema pide menos movimiento. */
import { store } from './base.js';

const KEY = 'em:efectos';
const reducido = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const activo = () => { let v = null; try { v = localStorage.getItem(KEY); } catch (e) { /* storage unavailable */ } return v == null ? !reducido() : v === '1'; };

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const signo = () => (Math.random() < 0.5 ? 1 : -1);
const lim = x => (x < 0 ? 0 : x > 1 ? 1 : x);
const curva = (a, b, x) => { const u = lim((x - a) / (b - a)); return u * u * (3 - 2 * u); };
/* a life seen whole (f from 0 to 1): it comes in, holds and goes out */
const vive = (f, ent, sal) => curva(0, ent, f) * (1 - curva(1 - sal, 1, f));
const lista = (e, n) => e[n] || (e[n] = []);

/* ---------- the aura */
const ADJ = { magica: 'mágica', feerica: 'feérica', divina: 'divina', infernal: 'infernal' };
let aura = null;
/* how much shows: nothing without aura; aura 1 → 0.16, 3 → 0.38, 5 → 0.57, 7 → 0.75, 10 → 1 */
const fuerza = a => (a && a.nivel > 0 ? Math.pow(Math.min(10, a.nivel) / 10, 0.8) : 0);

/* ---------- three canvases (for the Infernal and the Faerie, and the sparks): a soft one at half the screen's pixels behind the page
   (smoke, washes of color: the browser enlarges it, and blurred is what they are), a sharp one behind the page (lights) and one over
   everything that lets clicks through (a strong aura over the page, and the sparks of a die) */
const ESC = 0.5;
let suave = null, fino = null, frente = null, cs = null, cf = null, ct = null;
let raf = 0, ult = 0, W = 0, H = 0, L = 0, A = 1, tam = 1, DPR = 1, oscuro = false, mira = 0, escuchando = false;
let escenas = [], chispas = [];

function lienzo(id, z) {
  const c = document.createElement('canvas');
  c.id = id; c.className = 'fx-lienzo'; c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:' + z;
  return c;
}
/* the screen's size; A: its area against a laptop's (more of everything on a big screen), tam: a little larger on a big one */
function medida() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight; L = Math.max(W, H);
  A = Math.min(2.6, Math.max(0.3, W * H / 1024000)); tam = Math.min(1.5, Math.max(1, Math.min(W, H) / 700));
  [[suave, cs, ESC], [fino, cf, DPR], [frente, ct, 1]].forEach(([c, x, b]) => {
    c.width = Math.round(W * b); c.height = Math.round(H * b); c.style.width = W + 'px'; c.style.height = H + 'px'; x.setTransform(b, 0, 0, b, 0, 0);
  });
}
/* a light or a dark page (the theme can change while it is open): on light the colors go deeper; on dark the light adds up */
function tema() {
  const m = /(\d+)\D+(\d+)\D+(\d+)/.exec(getComputedStyle(document.body).backgroundColor || '');
  oscuro = !!m && 0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3] < 110;
}
function limpia(c, el, b) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.width, el.height); c.setTransform(b, 0, 0, b, 0, 0); }

/* keeps a list near its target: the dead go, and the missing are born little by little (all at once, already at some age, when the
   realm comes in: nace(true)) */
function cuida(l, meta, nace, dt, nuevo) {
  for (let i = l.length - 1; i >= 0; i--) if (l[i].edad >= l[i].vida) l.splice(i, 1);
  if (nuevo) { while (l.length < meta) l.push(nace(true)); return; }
  for (let n = (meta - l.length) * 0.03 * dt; n > 0; n -= 1) if (n >= 1 || Math.random() < n) l.push(nace(false));
}

/* ---------- pictures drawn once and stamped many times (far cheaper than a gradient per thing and frame) */
const SPR = {};
const lienzoDe = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
/* smooth noise: random values on a grid of the given cell, joined softly */
function ruido(n, celda) {
  const g = Math.ceil(n / celda) + 2, v = Array.from({ length: g * g }, Math.random);
  return (x, y) => {
    const gx = x / celda, gy = y / celda, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), a = v[y0 * g + x0], b = v[y0 * g + x0 + 1], c = v[(y0 + 1) * g + x0], d = v[(y0 + 1) * g + x0 + 1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
/* a cloud of smoke: noise at four scales, thinned to wisps, within a soft round edge */
function nubes(rgb) {
  if (SPR[rgb]) return SPR[rgb];
  const [r, g, b] = rgb.split(',').map(Number), n = 128;
  SPR[rgb] = [0, 1, 2, 3].map(() => {
    const c = lienzoDe(n), x = c.getContext('2d'), img = x.createImageData(n, n), oct = [[32, 0.5], [16, 0.27], [8, 0.15], [4, 0.08]].map(([s, w]) => [ruido(n, s), w]);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const dx = (i - n / 2) / (n / 2), dy = (j - n / 2) / (n / 2), d = dx * dx + dy * dy;
      if (d >= 1) continue;
      let v = 0;
      for (let o = 0; o < 4; o++) v += oct[o][0](i, j) * oct[o][1];
      const o4 = (j * n + i) * 4;
      img.data[o4] = r; img.data[o4 + 1] = g; img.data[o4 + 2] = b; img.data[o4 + 3] = Math.round(210 * lim((v - 0.3) * 2.2) * Math.pow(1 - d, 1.6));
    }
    x.putImageData(img, 0, 0);
    return c;
  });
  return SPR[rgb];
}
/* a point of light and its glow, per color (hue in steps of 10°, saturation of 20%, lightness of 4%) */
function halo(hh, ss, ll) {
  const h = (Math.round(hh / 10) * 10 + 360) % 360, s = Math.round(ss / 20) * 20, l = Math.round(ll / 4) * 4, k = h + '|' + s + '|' + l + (oscuro ? 'o' : 'c');
  if (SPR[k]) return SPR[k];
  const c = lienzoDe(48), x = c.getContext('2d'), g = x.createRadialGradient(24, 24, 0, 24, 24, 24), col = 'hsla(' + h + ',' + s + '%,' + l + '%,';
  g.addColorStop(0, oscuro ? 'hsla(' + h + ',' + s + '%,' + Math.min(96, l + 26) + '%,1)' : col + '1)');
  g.addColorStop(0.12, col + '0.9)'); g.addColorStop(0.25, col + '0.32)'); g.addColorStop(0.55, col + '0.08)'); g.addColorStop(1, col + '0)');
  x.fillStyle = g; x.fillRect(0, 0, 48, 48);
  return (SPR[k] = c);
}
/* stamps a picture turned, at a canvas whose scale is b */
function sello(c, b, img, x, y, rx, ry, rot, al) {
  const co = Math.cos(rot) * b, si = Math.sin(rot) * b;
  c.globalAlpha = Math.min(1, al); c.setTransform(co, si, -si, co, x * b, y * b); c.drawImage(img, -rx, -ry, 2 * rx, 2 * ry);
}
/* a point of light, without turning (the glow is round) */
function luz(c, img, x, y, r, al) { c.globalAlpha = Math.min(1, al); c.drawImage(img, x - r, y - r, 2 * r, 2 * r); }

/* ---------- Infernal: violet smoke that rises from below (and, the stronger the aura, also gathers anywhere), swells, twists and
   fades; from aura 6 it also creeps over the page by its edges */
const HUMO = { claro: ['84,34,116', '122,62,152'], oscuro: ['150,88,204', '116,60,170'] };
function infernal(e, dt, t, nuevo) {
  const k = e.k, ko = e.obj, fk = lim((ko - 0.5) * 2), fa = lim((k - 0.5) * 2);
  const tonos = HUMO[oscuro ? 'oscuro' : 'claro'], spr = tonos.map(nubes), vel = (0.8 + 0.5 * k) * Math.max(0.8, H / 800), viento = Math.sin(t * 0.00005) * 0.12;
  const humo = pre => {
    const suelto = Math.random() < 0.15 + 0.45 * ko, i = Math.floor(rnd(0, 4)), vida = rnd(700, 1200), p = {
      x: suelto ? rnd(0, W) : ((i + 0.5) / 4 + Math.sin(t * 0.00007 + i * 2.1) * 0.08 + rnd(-0.07, 0.07)) * W, y: suelto ? rnd(0.15, 1) * H : H + rnd(20, 90),
      r: rnd(60, 120) * tam, cre: rnd(0.7, 1.6), vy: -rnd(0.2, 0.45), dx: rnd(-0.08, 0.08), fase: rnd(0, TAU), rot: rnd(0, TAU), vr: rnd(-0.003, 0.003),
      tono: Math.random() < 0.6 ? 0 : 1, s: Math.floor(rnd(0, 4)), a: rnd(0.5, 1), vida: vida, edad: pre ? rnd(0, 0.9) * vida : 0 };
    if (pre && !suelto) p.y += p.vy * vel * p.edad;
    return p;
  };
  const borde = pre => {
    const bd = Math.floor(rnd(0, 3)), vida = rnd(600, 1000);   // 0 left, 1 right, 2 below
    return { x: bd === 2 ? rnd(0, W) : bd === 0 ? rnd(-0.06, 0.05) * W : W * (1 - rnd(-0.06, 0.05)), y: bd === 2 ? H * rnd(0.97, 1.08) : rnd(0.1, 1.05) * H,
      r: rnd(50, 100) * tam, cre: rnd(0.6, 1.3), vy: -rnd(0.12, 0.3), dx: bd === 0 ? 0.03 : bd === 1 ? -0.03 : rnd(-0.08, 0.08), fase: rnd(0, TAU), rot: rnd(0, TAU),
      vr: rnd(-0.003, 0.003), tono: Math.random() < 0.6 ? 0 : 1, s: Math.floor(rnd(0, 4)), a: rnd(0.5, 1), vida: vida, edad: pre ? rnd(0, 0.9) * vida : 0 };
  };
  cuida(lista(e, 'humo'), Math.round((12 + 34 * ko) * Math.sqrt(A)), humo, dt, nuevo);
  cuida(lista(e, 'borde'), Math.round(fk * 14 * Math.sqrt(A)), borde, dt, nuevo);
  // a haze that lies low and breathes
  const alto = H * (0.2 + 0.25 * k + 0.03 * Math.sin(t * 0.0004)), g = cs.createLinearGradient(0, H - alto, 0, H);
  g.addColorStop(0, 'rgba(' + tonos[0] + ',0)'); g.addColorStop(1, 'rgba(' + tonos[0] + ',' + (0.03 + 0.13 * k).toFixed(3) + ')');
  cs.globalCompositeOperation = 'source-over'; cs.fillStyle = g; cs.fillRect(0, H - alto, W, alto);
  const mueve = (c, b, l, m) => {
    l.forEach(p => {
      p.edad += dt; p.y += p.vy * vel * dt; p.x += (p.dx + viento + Math.sin(t * 0.00045 + p.fase + p.y * 0.005) * 0.4) * dt; p.rot += p.vr * dt;
      const f = p.edad / p.vida, al = m * p.a * Math.pow(Math.sin(Math.PI * lim(f)), 1.4), r = p.r * (1 + p.cre * f);
      if (al > 0.003) sello(c, b, spr[p.tono][p.s], p.x, p.y, r, r, p.rot, al);
    });
    c.globalAlpha = 1; c.setTransform(b, 0, 0, b, 0, 0);
  };
  mueve(cs, ESC, e.humo, 0.14 + 0.6 * k);
  ct.globalCompositeOperation = 'source-over';
  mueve(ct, 1, e.borde, 0.55 * fa);
}

/* ---------- Feérica: colors far more vivid: washes of color that change hue, and lights that flit about, twinkle and change color */
function feerica(e, dt, t, nuevo) {
  const k = e.k, ko = e.obj, fk = lim((ko - 0.5) * 2), fa = lim((k - 0.5) * 2);
  cuida(lista(e, 'velos'), Math.round(3 + 6 * ko), pre => {
    const vida = rnd(1100, 2200);
    return { x: rnd(0, W), y: rnd(0, H), r: rnd(0.2, 0.42) * L, vx: rnd(0.08, 0.25) * signo(), vy: rnd(-0.06, 0.06), h: rnd(0, 360), vh: rnd(0.1, 0.3) * signo(), vida: vida, edad: pre ? rnd(0, 0.9) * vida : 0 };
  }, dt, nuevo);
  cs.globalCompositeOperation = oscuro ? 'lighter' : 'source-over';
  e.velos.forEach(v => {
    v.edad += dt; v.x += v.vx * dt; v.y += v.vy * dt; v.h = (v.h + v.vh * dt + 360) % 360;
    const al = (0.04 + 0.16 * k) * vive(v.edad / v.vida, 0.15, 0.15);
    if (al < 0.003) return;
    const c = 'hsla(' + Math.round(v.h) + ',100%,' + (oscuro ? 55 : 52) + '%,', g = cs.createRadialGradient(v.x, v.y, 0, v.x, v.y, v.r);
    g.addColorStop(0, c + al.toFixed(3) + ')'); g.addColorStop(1, c + '0)');
    cs.fillStyle = g; cs.fillRect(v.x - v.r, v.y - v.r, 2 * v.r, 2 * v.r);
  });
  const nace = pre => {
    const vida = rnd(600, 1300);
    return { x: rnd(0, W), y: rnd(0, H), ang: rnd(0, TAU), vel: rnd(0.25, 0.9), giro: rnd(-0.02, 0.02), r: rnd(1, 2.8) * tam, h: rnd(0, 360), vh: rnd(0.3, 1.2) * signo(),
      fase: rnd(0, TAU), parp: rnd(0.002, 0.006), vida: vida, edad: pre ? rnd(0, 0.9) * vida : 0 };
  };
  cuida(lista(e, 'luces'), Math.round((10 + 70 * ko) * A), nace, dt, nuevo);
  cuida(lista(e, 'lucesF'), Math.round(fk * 16 * Math.sqrt(A)), nace, dt, nuevo);
  lucesVivas(cf, e.luces, k, 1, dt, t);
  lucesVivas(ct, e.lucesF, k, 0.8 * fa, dt, t);
}
function lucesVivas(c, l, k, m, dt, t) {
  c.globalCompositeOperation = oscuro ? 'lighter' : 'source-over';
  const v0 = 0.7 + 0.6 * k;
  l.forEach(o => {
    o.edad += dt; o.ang += (o.giro + Math.sin(t * 0.0013 + o.fase) * 0.025) * dt; o.h = (o.h + o.vh * dt + 360) % 360;
    o.x += Math.cos(o.ang) * o.vel * v0 * dt; o.y += (Math.sin(o.ang) * o.vel * v0 - 0.04) * dt;
    if (o.x < -12) o.x = W + 12; else if (o.x > W + 12) o.x = -12;
    if (o.y < -12) o.y = H + 12; else if (o.y > H + 12) o.y = -12;
    const tw = 0.5 + 0.5 * Math.sin(t * o.parp + o.fase), al = m * (0.35 + 0.65 * k) * (0.25 + 0.75 * tw * tw) * vive(o.edad / o.vida, 0.1, 0.15);
    if (al > 0.004) luz(c, halo(o.h, 100, oscuro ? 64 : 50), o.x, o.y, o.r * 6, al);
  });
  c.globalAlpha = 1;
}

const LIENZO = { infernal: infernal, feerica: feerica };

/* ---------- Mágica: nothing floating about: the sheet itself gains contrast and its colors go to their purest state, little by little
   (about 20 s; 3 to go back), the more the stronger the aura. A filter on the page's column (#main): nothing fixed hangs from it, so
   nothing moves, and the index and the windows stay as they are. Not when printing */
let kMagica = 0;
function filtroMagico(m, k, seg) {
  m.style.transition = seg ? 'filter ' + seg + 's ease-in-out' : 'none';
  m.style.filter = k > 0 ? 'contrast(' + (1 + 0.22 * k).toFixed(3) + ') saturate(' + (1 + 0.35 * k).toFixed(3) + ')' : '';
}
function contraste(k) {
  const m = document.getElementById('main');
  if (!m || k === kMagica) return;
  filtroMagico(m, k, k > kMagica ? 20 : 3);
  kMagica = k;
}

/* ---------- Divina: white light that grows from the four corners toward the middle, brighter and reaching further the stronger the
   aura, breathing slowly (it comes in and draws back). Two layers: one behind the page, which on a dark page lights its background
   (the text stays as it is), and one over the page (not over the buttons, panels and windows that float above it), which on a light
   page is what shows: what is near the corners whitens, as under a strong light. Plain elements that the browser composites: nothing
   is drawn per frame */
const ESQ = [['0 0', 'left:0;top:0'], ['100% 0', 'right:0;top:0'], ['0 100%', 'left:0;bottom:0'], ['100% 100%', 'right:0;bottom:0']];
const BLANCO = '#fff,rgba(255,255,255,.62) 15%,rgba(255,255,255,.36) 30%,rgba(255,255,255,.15) 50%,rgba(255,255,255,.05) 70%,rgba(255,255,255,0)';
let esquinas = [], kDivina = 0, quitaLuz = 0;
function luzDivina(k) {
  clearTimeout(quitaLuz);
  kDivina = k;
  if (!esquinas.length) {
    if (k <= 0) return;
    [-1, 26].forEach(z => ESQ.forEach(([o, sitio], i) => {   // 26: over the page and its top bar (25), under the floating buttons (30)
      const d = document.createElement('div');
      d.className = 'fx-lienzo fx-luz'; d.setAttribute('aria-hidden', 'true'); d.dataset.capa = z < 0 ? 'fondo' : 'frente';
      d.style.cssText = 'position:fixed;' + sitio + ';z-index:' + z + ';pointer-events:none;opacity:0;width:0;height:0;transform-origin:' + o +
        ';background:radial-gradient(circle farthest-side at ' + o + ',' + BLANCO + ');transition:opacity 3s ease,width 3s ease,height 3s ease';
      document.body.appendChild(d);
      if (d.animate) d.animate([{ transform: 'scale(.88)' }, { transform: 'scale(1.12)' }], { duration: 7000 + i * 1100, delay: -i * 1900, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
      esquinas.push(d);
    }));
    void document.body.offsetWidth;   // the first values grow from nothing
  }
  const r = (30 + 55 * k).toFixed(1) + 'vmax';
  esquinas.forEach(d => {
    const a = k <= 0 ? 0 : d.dataset.capa === 'fondo' ? 0.06 + 0.34 * k : oscuro ? 0.02 + 0.12 * k : 0.04 + 0.76 * k;
    if (k > 0) d.style.width = d.style.height = r;
    d.style.opacity = a.toFixed(3);
  });
  if (k <= 0) quitaLuz = setTimeout(() => { esquinas.forEach(d => d.remove()); esquinas = []; }, 3200);
}

/* ---------- the loop: each realm on the canvases comes in or goes out little by little (e.k toward e.obj); with nothing to draw it stops */
function pinta(t) {
  raf = 0;
  if (!suave) return;
  const dt = ult ? Math.min(3, (t - ult) / 16.67) : 1;
  ult = t;
  if ((mira -= dt) <= 0) { tema(); mira = 120; }
  limpia(cs, suave, ESC); limpia(cf, fino, DPR); limpia(ct, frente, 1);
  escenas.forEach(e => { e.k += (e.obj - e.k) * Math.min(1, 0.012 * dt); LIENZO[e.tipo](e, dt, t, e.nuevo); e.nuevo = false; });
  escenas = escenas.filter(e => e.obj > 0 || e.k > 0.004);
  ct.globalCompositeOperation = 'source-over';
  chispas = chispas.filter(p => p.vida > 0);
  chispas.forEach(p => {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.06 * dt; p.vida -= dt;
    ct.beginPath(); ct.fillStyle = p.c.replace('A', String(Math.max(0, p.vida / p.max))); ct.arc(p.x, p.y, p.r, 0, TAU); ct.fill();
  });
  [cs, cf, ct].forEach(c => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; });
  if (escenas.length || chispas.length) raf = requestAnimationFrame(pinta);
  else ult = 0;
}
function despierta() { if (suave && !raf && !document.hidden) { ult = 0; raf = requestAnimationFrame(pinta); } }
/* the realm of the aura comes in, at its strength; any other goes out */
function ajusta() {
  if (!suave) return;
  const k = fuerza(aura), tipo = aura ? aura.tipo : null;
  tema();
  escenas.forEach(e => { e.obj = e.tipo === tipo ? k : 0; });
  if (k > 0 && LIENZO[tipo] && !escenas.some(e => e.tipo === tipo)) escenas.push({ tipo: tipo, k: 0, obj: k, nuevo: true });
  contraste(tipo === 'magica' ? k : 0);
  luzDivina(tipo === 'divina' ? k : 0);
  despierta();
}
function arranca() {
  if (suave) return;
  suave = lienzo('fx-suave', -1); fino = lienzo('fx-fino', -1); frente = lienzo('fx-frente', 90);
  document.body.insertBefore(fino, document.body.firstChild);
  document.body.insertBefore(suave, document.body.firstChild);
  document.body.appendChild(frente);
  cs = suave.getContext('2d'); cf = fino.getContext('2d'); ct = frente.getContext('2d');
  medida(); tema();
  if (!escuchando) {
    escuchando = true;
    window.addEventListener('resize', () => { if (suave) medida(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else despierta(); });
    // the theme changes: the light over the page is fainter on a dark one
    const otroTema = () => { tema(); if (kDivina > 0) luzDivina(kDivina); };
    new MutationObserver(otroTema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (window.matchMedia) { const mq = window.matchMedia('(prefers-color-scheme: dark)'); if (mq.addEventListener) mq.addEventListener('change', otroTema); }
    // printing: the sheet as it is, without the Magic aura's contrast
    window.addEventListener('beforeprint', () => { const m = document.getElementById('main'); if (m && kMagica > 0) filtroMagico(m, 0, 0); });
    window.addEventListener('afterprint', () => { const m = document.getElementById('main'); if (m && kMagica > 0) filtroMagico(m, kMagica, 0); });
  }
  ajusta();
}
function para() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0; ult = 0;
  [suave, fino, frente].forEach(c => { if (c) c.remove(); });
  suave = fino = frente = cs = cf = ct = null;
  escenas = []; chispas = [];
  contraste(0); luzDivina(0);
}

/* the aura where the saga is now ({tipo, nivel}, as auraNow gives it); null or level 0: nothing */
function ponAura(a) {
  const n = a && ADJ[a.tipo] && isFinite(Number(a.nivel)) ? { tipo: a.tipo, nivel: Math.max(0, Math.min(10, Number(a.nivel))) } : null;
  if (aura && n ? aura.tipo === n.tipo && aura.nivel === n.nivel : !aura && !n) return;
  aura = n;
  pon(); ajusta();
}

/* a burst of sparks at a point (or the middle of the screen); color: 'dado' gold, 'hechizo' violet-blue */
function destello(donde, tipo) {
  if (!activo()) return;
  if (!suave) arranca();
  const r = donde && donde.getBoundingClientRect ? donde.getBoundingClientRect() : null;
  const x = r ? r.left + r.width / 2 : W / 2, y = r ? r.top + r.height / 2 : H / 2;
  const c = tipo === 'hechizo' ? 'rgba(140,150,255,A)' : 'rgba(240,200,90,A)';
  for (let i = 0; i < 36; i++) { const an = rnd(0, TAU), v = rnd(1, 4.5); chispas.push({ x: x, y: y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 1.5, r: rnd(1, 2.8), vida: 38 + Math.round(rnd(0, 22)), max: 60, c: c }); }
  despierta();
}

/* the switch: in the phone's top bar and, on a computer (where that bar is hidden), fixed at the top right; both say the same */
const botones = [];
function pon() {
  const que = aura && aura.nivel > 0 ? 'Efectos de luz del aura ' + ADJ[aura.tipo] + ' ' + aura.nivel : 'Efectos de luz (sin aura no hay efecto: solo las chispas de dados y hechizos)';
  botones.forEach(b => {
    b.textContent = activo() ? '✦' : '✧';
    b.title = que + (activo() ? ': activados (pulsa para apagarlos)' : ': apagados (pulsa para encenderlos)');
    b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', activo() ? 'true' : 'false');
  });
}
function nuevoBoton(id, cls) {
  const b = document.createElement('button');
  b.type = 'button'; b.id = id; b.className = cls;
  b.addEventListener('click', () => { store(KEY, activo() ? '0' : '1'); if (activo()) arranca(); else para(); pon(); });
  botones.push(b);
  return b;
}
function ponBoton() {
  const bar = document.querySelector('.topbar');
  if (bar && !document.getElementById('fx-btn')) bar.appendChild(nuevoBoton('fx-btn', 'fx-btn'));
  if (!document.getElementById('fx-btn-fijo')) document.body.appendChild(nuevoBoton('fx-btn-fijo', 'fx-btn fx-fijo'));
  pon();
}

function iniciaEfectos() { ponBoton(); if (activo()) arranca(); }
export { activo, destello, iniciaEfectos, ponAura };
