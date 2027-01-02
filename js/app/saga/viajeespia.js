/* El viaje de un espía (regla Homebrew «Desplazamiento de los espías», espias.js): cuántos días y libras cuesta ir y volver de la
   alianza de la saga a otra, y en qué estación llega lo que averigua. Las cuentas las hace la calculadora de viaje, en un marco
   oculto (viaje/index.html?modo=ruta, window.calculaViaje), que solo se crea la primera vez que hace falta. */
import { h } from '../base.js';
import { coordsDe } from '../astro.js';
import { S } from './state.js';
import { sitiosLibro } from './mapaalianzas.js';

const MEDIOS = { pie: { n: 'A pie', kmd: 30, nb: 0 }, caballo: { n: 'A caballo', kmd: 45, nb: 1 } };

let LISTO = null, MARCO = null;   // the frame's window, once it is ready
function marco() {
  if (LISTO && MARCO.isConnected) return LISTO;
  const f = h('iframe', { class: 'esp-viaje-marco', src: 'viaje/index.html?modo=ruta', title: 'Cálculo del viaje', 'aria-hidden': 'true', tabindex: '-1' });
  MARCO = f;
  LISTO = new Promise((si, no) => {
    const fin = () => { window.removeEventListener('message', oye); clearTimeout(t); };
    const oye = e => { if (e.source !== f.contentWindow || e.origin !== location.origin || !e.data || e.data.em !== 'viaje-listo') return; fin(); si(f.contentWindow); };
    // (the map did not load: the next request tries again)
    const t = setTimeout(() => { fin(); f.remove(); LISTO = null; no(new Error('mapa')); }, 30000);
    window.addEventListener('message', oye);
    document.body.appendChild(f);
  });
  return LISTO;
}

/* ---------- where each covenant is: [lon, lat] or null */
const nombre = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
let NOMBRES = null;   // the books' covenants, to find one by its name
function libros() {
  if (!NOMBRES) NOMBRES = fetch('data/alianzas.json').then(r => (r.ok ? r.json() : Promise.reject(r.status))).then(d => d.alianzas || []).catch(() => { NOMBRES = null; return []; });
  return NOMBRES;
}
const deFicha = f => { const c = f && (coordsDe(f.coords) || coordsDe(f.mapa)); return c ? [c.lon, c.lat] : null; };
async function deLibro(id, n) {
  const [L, B] = await Promise.all([sitiosLibro(), libros()]);
  if (id && id.startsWith('l-') && L[id.slice(2)]) return L[id.slice(2)].p;
  const k = nombre(n), b = k && B.find(x => nombre(x.n) === k && L[x.id]);
  return b ? L[b.id].p : null;
}
async function sitioDe(id, n) {
  const a = (S.al || {})[id];
  return deFicha(a && a.ficha) || deLibro(id, n);
}
async function sitioPropio() {
  const E = S.estado || {}, W = window.EM_WEB || {};
  return deFicha(E.ficha) || deLibro(E.principal && E.principal.id, (W.saga && W.saga.alianza) || E.alianza);
}

/* ---------- the trip there and back: { km, dias, libras, aprox } or { falta: 'propia' | 'destino' | 'ruta' | 'mapa' } */
const HECHO = new Map();
async function calcula(c, medio, est) {
  try {
    const [a, b] = await Promise.all([sitioPropio(), sitioDe(c.id, c.n)]);
    if (!a) return { falta: 'propia' };
    if (!b) return { falta: 'destino' };
    const clave = [a, b, medio, est].join();
    if (HECHO.has(clave)) return HECHO.get(clave);
    const w = await marco(), o = { kmd: MEDIOS[medio].kmd, nb: MEDIOS[medio].nb, est: est };
    const ida = w.calculaViaje(a, b, o), vuelta = ida && w.calculaViaje(b, a, o);
    if (!vuelta) return { falta: 'ruta' };
    const r = { km: Math.round(ida.km + vuelta.km), dias: Math.ceil(ida.dias + vuelta.dias - 1e-9),
      libras: Math.max(0.01, Math.round((ida.libras + vuelta.libras) * 100) / 100), aprox: ida.aprox || vuelta.aprox };
    HECHO.set(clave, r);
    return r;
  } catch (e) { return { falta: 'mapa' }; }
}

/* the season it all arrives: up to 91 days, the same one; each further 91, one more */
function llegada(anio, est, dias) {
  const n = est - 1 + Math.max(0, Math.ceil(dias / 91) - 1);
  return [anio + Math.floor(n / 4), n % 4 + 1];
}

export { calcula, llegada, MEDIOS };
