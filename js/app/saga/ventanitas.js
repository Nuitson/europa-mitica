/* Las ventanitas del modo presentación (saga/presentacion.js): dónde va cada una y cuánto mide, y los gestos para moverla y
   cambiar su tamaño (arrastrar, el tirador de la esquina, la rueda, pellizcar, las flechas y + −). Cada uno coloca las suyas:
   el sitio no va al servidor, se guarda en este navegador, por saga, en fracciones de la escena. La que no se ha movido se
   coloca sola: los PNJ en filas abajo; lugares, imágenes y mapas, más grandes, arriba. */
import { KEYP } from './state.js';

const CLAVE = KEYP + 'pres-vent';
const AR = .75;   // a portrait, until its picture says otherwise
const HUECO = 10;

/* esc: the scene. op: { abre(cell), cierra(), movida(cell) }. A cell: { id, el, pnj, ar, sin (no picture) } */
export function ventanitas(esc, op) {
  let pos = {}, G = null, toque = null, celdas = [], area = { arriba: 0, abajo: 0 };
  try { pos = JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch (e) { pos = {}; }
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(pos)); } catch (e) { /* not kept */ } };
  const recuerda = c => {
    const W = esc.clientWidth, H = esc.clientHeight;
    if (W && H && c.g) { pos[c.id] = { x: c.g.x / W, y: c.g.y / H, w: c.g.w / W }; guarda(); }
    c.el.classList.remove('auto');
  };
  const pon = (c, w) => {
    c.el.style.width = w + 'px';
    c.el.style.setProperty('--fs', Math.max(10, Math.min(30, w * .085)) + 'px');
  };
  // puts one where asked, inside the scene and no bigger than it
  function aplica(c, g) {
    const W = esc.clientWidth, H = esc.clientHeight;
    let w = Math.max(Math.min(56, W), Math.min(W, g.w));
    pon(c, w);
    for (let k = 0; k < 3 && c.el.offsetHeight > H && w > 40; k++) { w = Math.max(40, w * H / c.el.offsetHeight); pon(c, w); }
    const x = Math.max(0, Math.min(W - w, g.x)), y = Math.max(0, Math.min(H - c.el.offsetHeight, g.y));
    c.el.style.left = x + 'px'; c.el.style.top = y + 'px';
    c.g = { x: x, y: y, w: w };
    op.movida(c);
  }
  // another size, around the same centre
  function escala(c, w, g0, h0) {
    aplica(c, { x: g0.x + (g0.w - w) / 2, y: g0.y + (g0.w - w) / 2 * (h0 / g0.w), w: w });
  }
  // where those nobody has moved go
  function reparto() {
    const W = esc.clientWidth, H = esc.clientHeight, out = new Map();
    const pnj = celdas.filter(c => c.pnj), otros = celdas.filter(c => !c.pnj);
    const t = Math.max(HUECO, area.arriba), Hu = Math.max(80, H - t - Math.max(HUECO, area.abajo)), Wu = W - HUECO * 2;
    const pie = c => (c.sin ? 0 : c.el.querySelector('.pr-nom') ? Math.max(18, Math.min(44, Hu * .09)) : 0);
    // a row of them, centred; each as tall as `alto` lets it and no wider than its share
    const fila = (L, y, alto, ancho, abajo) => {
      const ws = L.map(c => Math.max(48, c.sin ? Math.min(ancho, 200) : Math.min(ancho, (alto - pie(c)) * c.ar)));
      let x = (W - ws.reduce((a, b) => a + b, 0) - HUECO * (L.length - 1)) / 2;
      const hs = L.map((c, i) => { pon(c, ws[i]); return c.el.offsetHeight; }), alta = Math.max(...hs);
      // (level by their tops; with abajo, the tallest rests on the bottom of the row)
      L.forEach((c, i) => {
        out.set(c.id, { x: x, y: abajo ? y + alto - alta : y, w: ws[i] });
        x += ws[i] + HUECO;
      });
      return alta;
    };
    if (otros.length) {
      const filas = otros.length > 3 ? 2 : 1, cols = Math.ceil(otros.length / filas);
      const ancho = Math.min(W * .6, (Wu - HUECO * (cols - 1)) / cols), zona = Hu * (pnj.length ? .56 : .86), alto = (zona - HUECO * (filas - 1)) / filas;
      const y0 = pnj.length ? t : t + (Hu - zona) / 2;
      for (let i = 0; i < filas; i++) fila(otros.slice(i * cols, (i + 1) * cols), y0 + i * (alto + HUECO), alto, ancho);
    }
    if (pnj.length) {
      const zona = Hu * (H < 420 ? .82 : otros.length ? .54 : .64);   // (a low scene, a phone's: they need it)
      let mejor = { s: 0 };
      for (let r = 1; r <= Math.min(3, pnj.length); r++) {
        const cols = Math.ceil(pnj.length / r), ancho = Math.min(W * .28, (Wu - HUECO * (cols - 1)) / cols), alto = (zona - HUECO * (r - 1)) / r;
        const s = Math.min(alto, ancho / AR + pie(pnj[0]));
        if (s > mejor.s + 2) mejor = { s: s, r: r, cols: cols, ancho: ancho };
      }
      // from the bottom row up: a name in two lines makes its row taller
      let base = t + Hu;
      for (let i = mejor.r - 1; i >= 0; i--) base -= fila(pnj.slice(i * mejor.cols, (i + 1) * mejor.cols), base - mejor.s, mejor.s, mejor.ancho, true) + HUECO;
    }
    return out;
  }
  function coloca(L, a) {
    if (L) celdas = L;
    if (a) area = a;
    const W = esc.clientWidth, H = esc.clientHeight;
    if (!W || !H) return;
    const auto = reparto();
    celdas.forEach(c => {
      if (G && G.c === c) return;   // (the one in the hand stays there)
      const p = pos[c.id];
      c.el.classList.toggle('auto', !p && !!c.g);
      aplica(c, p ? { x: p.x * W, y: p.y * H, w: p.w * W } : auto.get(c.id));
    });
  }

  /* ---------- the gestures: one window at a time, with one pointer or two */
  const medio = () => { const p = [...G.pts.values()]; return p.length > 1 ? { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1 } : { x: p[0].x, y: p[0].y, d: 0 }; };
  // starts again from how it is now (a finger more, or one less)
  const parte = () => { G.m = medio(); G.g0 = Object.assign({}, G.c.g); G.h0 = G.c.el.offsetHeight; };
  function suma(c, e) {
    G.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { c.el.setPointerCapture(e.pointerId); } catch (k) { /* gone meanwhile */ }
    parte();
  }
  function baja(c, e) {
    if (e.button !== 0) return;
    e.preventDefault();
    if (G && !G.c.el.isConnected) G = null;
    if (G) { if (G.c === c && G.pts.size < 2) { suma(c, e); G.movida = true; } return; }
    c.el.focus({ preventScroll: true });
    G = { c: c, pts: new Map(), movida: false, tira: !!e.target.closest('.pr-tira') };
    suma(c, e);
  }
  function mueve(e) {
    if (!G || !G.pts.has(e.pointerId)) return;
    G.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const m = medio(), dx = m.x - G.m.x, dy = m.y - G.m.y, c = G.c, g = G.g0;
    if (!G.movida && Math.hypot(dx, dy) < 6) return;
    G.movida = true;
    c.el.classList.remove('auto');
    c.el.classList.add('cogida');
    if (G.pts.size > 1) {
      const w = g.w * m.d / G.m.d;
      escala(c, w, Object.assign({}, g, { x: g.x + dx, y: g.y + dy }), G.h0);
    } else if (G.tira) aplica(c, { x: g.x, y: g.y, w: g.w + (Math.abs(dx) > Math.abs(dy * c.ar) ? dx : dy * c.ar) });
    else aplica(c, { x: g.x + dx, y: g.y + dy, w: g.w });
  }
  function sube(e) {
    if (!G || !G.pts.delete(e.pointerId)) return;
    if (G.pts.size) { parte(); return; }
    const { c, movida, tira } = G;
    G = null;
    c.el.classList.remove('cogida');
    if (movida) { recuerda(c); return; }
    if (e.type !== 'pointerup' || tira) return;
    // a click opens its notes; a double one puts it back where it was at first
    if (toque && toque.id === c.id && Date.now() - toque.t < 300) {
      clearTimeout(toque.reloj); toque = null;
      delete pos[c.id]; guarda(); op.cierra(); coloca();
      return;
    }
    if (toque) clearTimeout(toque.reloj);
    toque = { id: c.id, t: Date.now(), reloj: setTimeout(() => { if (c.el.isConnected) op.abre(c); }, 260) };
  }
  // a second finger anywhere on the scene pinches the one already held
  esc.addEventListener('pointerdown', e => {
    if (!G || e.pointerType !== 'touch' || G.pts.size > 1 || !G.c.el.isConnected) return;
    e.preventDefault(); e.stopPropagation();
    suma(G.c, e); G.movida = true;
  }, true);
  /* the listeners of one window */
  function atiende(c) {
    const el = c.el;
    el.addEventListener('pointerdown', e => baja(c, e));
    el.addEventListener('pointermove', mueve);
    el.addEventListener('pointerup', sube);
    el.addEventListener('pointercancel', sube);
    el.addEventListener('dragstart', e => e.preventDefault());
    el.addEventListener('wheel', e => {
      e.preventDefault();
      c.el.classList.remove('auto');
      escala(c, c.g.w * Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * .0015), c.g, el.offsetHeight);
      recuerda(c);
    }, { passive: false });
    el.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const paso = e.shiftKey ? 40 : 10, d = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] }[e.key];
      const f = e.key === '+' || e.key === '=' ? 1.1 : e.key === '-' ? 1 / 1.1 : 0;
      if (e.key === 'Enter') { e.preventDefault(); op.abre(c); return; }
      if (!d && !f) return;
      e.preventDefault();
      c.el.classList.remove('auto');
      if (d) aplica(c, { x: c.g.x + d[0], y: c.g.y + d[1], w: c.g.w }); else escala(c, c.g.w * f, c.g, el.offsetHeight);
      recuerda(c);
    });
  }
  // forgets those no longer in the gallery
  function poda(ids) {
    const fuera = Object.keys(pos).filter(id => !ids.has(id));
    if (!fuera.length) return;
    fuera.forEach(id => delete pos[id]);
    guarda();
  }
  return { atiende: atiende, coloca: coloca, poda: poda };
}
