/* What each user chose about their way around the web: the index (hidden entries and their order), «Al entrar», the favourites,
   the folds of the side panel and the last page visited. It is kept in this browser (so it is there at once, and without a
   connection) and in the account (api «preferencias»), so that it is the same on every device: on the way in, the account's wins.
   A guest, and a master seeing as a player, never write to the account. It imports nothing from saga/. */
import { load, store } from './base.js';

const W = () => window.EM_WEB;
const conCuenta = () => !!(W().uid && W().api && !W().guest && !W().offline && !W().vista);
const clave = () => 'em:prefs:' + (W().uid || 'invitado');

// { d: the choices, visto: the account's copy they come from, sucio: changed here and not sent yet }
let E = null;
function estado() {
  if (E) return E;
  try { E = JSON.parse(load(clave()) || '{}') || {}; } catch (e) { E = {}; }
  if (!E.d || typeof E.d !== 'object') E.d = {};
  return E;
}
// (seeing as a player, nothing is written, not even here)
function guardaLocal() { if (!W().vista) store(clave(), JSON.stringify(estado())); }
const prefs = () => estado().d;

let cambios = 0, reloj = null, sinAccion = false;   // sinAccion: a server that does not know «preferencias» yet
/* every change goes through here; sinPrisa: not worth a request of its own (the last page visited) */
function cambiaPrefs(fn, sinPrisa) {
  const e = estado();
  fn(e.d);
  cambios++;
  e.sucio = true;
  guardaLocal();
  if (!conCuenta() || sinAccion) return;
  if (sinPrisa && reloj) return;
  clearTimeout(reloj);
  reloj = setTimeout(envia, sinPrisa ? 20000 : 1500);
}
function envia() {
  clearTimeout(reloj);
  reloj = null;
  const e = estado(), n = cambios;
  if (!conCuenta() || sinAccion || !e.sucio) return;
  W().api('preferencias', { datos: e.d }).then(r => {
    e.visto = r.actualizado;
    if (n === cambios) e.sucio = false;
    guardaLocal();
  }, x => { if (x && x.code === 'accion') sinAccion = true; });
}
const enviaPrefs = () => { if (reloj) envia(); };   // (the page is going away: main.js)

/* on the way in: the account's choices replace the ones of this browser (alLlegar: only when they are different). The ones changed
   here and not sent, over the same copy of the account, are sent instead */
function sincroniza(alLlegar) {
  if (!conCuenta()) return;
  W().api('preferencias').then(r => {
    const e = estado();
    if (!r.datos) { if (Object.keys(e.d).length) { e.sucio = true; envia(); } return; }
    if (e.sucio && e.visto === r.actualizado) { envia(); return; }
    const antes = JSON.stringify(e.d);
    e.d = r.datos; e.visto = r.actualizado; e.sucio = false;
    guardaLocal();
    if (JSON.stringify(e.d) !== antes) alLlegar();
  }, x => { if (x && x.code === 'accion') sinAccion = true; });
}

/* ---------- the folds of the side panel (and of «Reglas») */
const MAX_PLIEGUES = 400;
// '1' open, '0' shut, null if it was never touched (the ones of before this were kept on their own, «em:pliegue:…»)
function pliegue(k) { const p = prefs().pliegues; return p && p[k] != null ? p[k] : load('em:pliegue:' + k); }
function ponPliegue(k, abierto) {
  cambiaPrefs(d => {
    const p = d.pliegues || (d.pliegues = {});
    delete p[k];   // (the last one touched, at the end)
    p[k] = abierto ? '1' : '0';
    Object.keys(p).slice(0, -MAX_PLIEGUES).forEach(x => delete p[x]);
  });
}

export { cambiaPrefs, enviaPrefs, pliegue, ponPliegue, prefs, sincroniza };
