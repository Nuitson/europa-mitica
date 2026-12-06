/* Efectos visuales, todos opcionales y sin librerías: un fondo de niebla y motas de luz (canvas fijo detrás de la página),
   destellos al tirar un dado o lanzar un hechizo, y el resplandor del aura sobre la cabecera de la alianza (CSS, en styles.css).
   Se apagan con el botón de la barra superior (se recuerda en el navegador) y empiezan apagados si el sistema pide menos movimiento. */
import { store } from './base.js';

const KEY = 'em:efectos';
const reducido = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const activo = () => { let v = null; try { v = localStorage.getItem(KEY); } catch (e) { /* storage unavailable */ } return v == null ? !reducido() : v === '1'; };

let cv = null, ctx = null, raf = 0, motas = [], nieblas = [], destellos = [], W = 0, H = 0, t0 = 0;
const rnd = (a, b) => a + Math.random() * (b - a);

function medida() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
/* as dense and as big on a computer screen as on a phone: one mote for every 18 000 px² (up to 140), motes a little larger on a
   big screen, and fog patches in proportion to the screen (on a phone they are as they were: 220 to 420 px) */
function crea() {
  const n = Math.round(Math.min(140, Math.max(18, W * H / 18000))), s = Math.min(1.5, Math.max(1, Math.min(W, H) / 700)), lado = Math.max(W, H);
  motas = Array.from({ length: n }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(0.8, 2.4) * s, vx: rnd(-0.12, 0.12), vy: rnd(-0.28, -0.06), f: rnd(0, 6.3), v: rnd(0.4, 1.4) }));
  nieblas = Array.from({ length: 6 }, (_, i) => ({ x: rnd(0, W), y: rnd(H * 0.2, H), r: Math.max(220, rnd(0.26, 0.5) * lado), vx: rnd(0.08, 0.22) * (i % 2 ? 1 : -1), a: rnd(0.035, 0.07) }));
}
function pinta(t) {
  raf = requestAnimationFrame(pinta);
  ctx.clearRect(0, 0, W, H);
  nieblas.forEach(n => {
    n.x += n.vx; if (n.x > W + n.r) n.x = -n.r; if (n.x < -n.r) n.x = W + n.r;
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, 'rgba(150,160,175,' + n.a + ')'); g.addColorStop(1, 'rgba(150,160,175,0)');
    ctx.fillStyle = g; ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  });
  motas.forEach(m => {
    m.x += m.vx; m.y += m.vy; if (m.y < -6) { m.y = H + 6; m.x = rnd(0, W); }
    const a = 0.25 + 0.25 * Math.sin(t / 900 * m.v + m.f);
    ctx.beginPath(); ctx.fillStyle = 'rgba(214,176,92,' + a + ')'; ctx.arc(m.x, m.y, m.r, 0, 6.283); ctx.fill();
  });
  destellos = destellos.filter(p => p.vida > 0);
  destellos.forEach(p => {
    p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.vida -= 1;
    ctx.beginPath(); ctx.fillStyle = p.c.replace('A', String(Math.max(0, p.vida / p.max))); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
  });
}
function arranca() {
  if (cv) return;
  cv = document.createElement('canvas'); cv.id = 'fx-fondo'; cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.9';
  document.body.insertBefore(cv, document.body.firstChild);
  ctx = cv.getContext('2d'); medida(); crea();
  window.addEventListener('resize', () => { medida(); crea(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (cv && !raf) raf = requestAnimationFrame(pinta); });
  raf = requestAnimationFrame(pinta);
}
function para() { if (raf) cancelAnimationFrame(raf); raf = 0; if (cv) { cv.remove(); cv = null; ctx = null; } }

/* a burst of sparks at a point (or the middle of the screen); color: 'dado' gold, 'hechizo' violet-blue */
function destello(donde, tipo) {
  if (!activo()) return;
  if (!cv) arranca();
  const r = donde && donde.getBoundingClientRect ? donde.getBoundingClientRect() : null;
  const x = r ? r.left + r.width / 2 : W / 2, y = r ? r.top + r.height / 2 : H / 2;
  const c = tipo === 'hechizo' ? 'rgba(140,150,255,A)' : 'rgba(240,200,90,A)';
  for (let i = 0; i < 36; i++) { const an = rnd(0, 6.283), v = rnd(1, 4.5); destellos.push({ x: x, y: y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 1.5, r: rnd(1, 2.8), vida: 38 + Math.round(rnd(0, 22)), max: 60, c: c }); }
}

/* the switch: in the phone's top bar and, on a computer (where that bar is hidden), fixed at the top right; both say the same */
const botones = [];
function pon() {
  botones.forEach(b => { b.textContent = activo() ? '✦' : '✧'; b.title = activo() ? 'Efectos de luz: activados (pulsa para apagarlos)' : 'Efectos de luz: apagados (pulsa para encenderlos)'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', activo() ? 'true' : 'false'); });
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
export { activo, destello, iniciaEfectos };
