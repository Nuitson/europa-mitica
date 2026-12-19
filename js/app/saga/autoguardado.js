/* Guardar sobre la marcha: el editor de algo que ya existe guarda cada cambio un momento después de hacerlo, sin botón «Guardar».
   (Lo que aún no existe, como un personaje o una alianza nuevos, se sigue creando con su botón «Crear»: después ya se guarda solo.)
   autoGuardado(o), con la ventana del editor ya abierta (openModal):
     o.caja      la ventana (.modal)
     o.foto()    lo que se guardaría, como texto (JSON): si cambia, hay algo que guardar
     o.guardar(antes, ahora)  lo guarda (antes y ahora: dos fotos); true si ha ido bien. Sin cerrar la ventana ni avisar con un mensaje
     o.valida()  opcional: [el campo, el motivo] si algo está mal; entonces no se guarda y se dice junto al campo (core.js, falta)
     o.rutas     los documentos que enseña (['pj/abc'], o una función): si otra persona los cambia, la ventana lo trae
     o.recargar(como)  opcional: dibujar el editor otra vez desde lo guardado (tras «Deshacer» o un cambio de otro); como: { tab, scroll,
                 foco } para dejarlo donde estaba (restaura()). Sin él, la ventana se cierra tras «Deshacer» y avisa del cambio de otro
     o.cierra()  cerrar la ventana sin preguntar
     o.boton     opcional: el botón «Guardar» de antes, que se esconde
   En el pie de la ventana pone cómo va (Guardando… / Guardado / Sin guardar: el motivo) y «Deshacer» (deshacer.js). Mientras está
   abierta, lo que guarda va encima de como estaba cada documento al abrirla (gate.js, db.fija): lo que otro cambie en lo demás se queda.
   Devuelve { ya: guardar ahora (hasta que no quede nada pendiente), alCerrar: para el guard de openModal (lo pendiente se guarda al
   cerrar), apaga: deja de guardar (una Promise: se resuelve cuando ha acabado el guardado que estuviera en marcha; antes de borrar el
   documento, await auto.apaga()), vivo(): false tras apagarlo, y estado y deshacer: el texto de cómo va y el botón «Deshacer», que un
   editor sin ventana pone donde le toque }.
   o.guardar devuelve true, false o una foto (texto) tomada ANTES de escribir: la de lo que de verdad ha quedado guardado. */
import { h } from '../base.js';
import { S } from './state.js';
import { marcaError, toast } from './core.js';
import { alDeshacer, deshacer, hayDeshacer, marcaToque } from './deshacer.js';

function autoGuardado(o) {
  const caja = o.caja, pie = caja && caja.querySelector('.modal-f');
  const estado = h('span', { class: 'auto-estado', role: 'status', 'aria-live': 'polite' });
  const desh = h('button', { type: 'button', class: 'btn ghost auto-desh', title: 'Deshace lo último que has hecho (Ctrl+Z)', onclick: () => deshacer() }, '↶ Deshacer');
  if (o.boton) o.boton.hidden = true;
  if (pie) pie.prepend(estado, desh);
  const rutas = () => (typeof o.rutas === 'function' ? o.rutas() : o.rutas || []).filter(Boolean);
  let suelta = S.db && S.db.fija ? S.db.fija(rutas()) : () => {};
  let fallos = 0, previa = o.foto(), tPend = null, guardando = null, error = '', espera = 0, ultima = Date.now(), fuera = false, apagado = false, cerrando = false;
  const vivo = () => !!caja && caja.isConnected;
  // (the editor is what the user has in front: the window on top, or, an editor in the page, with no window open over it)
  const arriba = () => { const top = [...document.querySelectorAll('.modal')].pop(); return caja.classList.contains('modal') ? top === caja : !top; };
  const pon = (t, mal) => { estado.textContent = t; estado.classList.toggle('mal', !!mal); };
  const pinta = () => { desh.disabled = !hayDeshacer(); };
  pinta();
  const programa = ms => { clearTimeout(tPend); tPend = setTimeout(ya, ms == null ? 900 : ms); };
  // saves what is pending, and again while something changed during the save; true when nothing is left to save
  async function ya() {
    clearTimeout(tPend); tPend = null;
    for (let vez = 0; vez < 5; vez++) {
      // (a save under way: waited for, then what changed meanwhile)
      if (guardando) { try { await guardando; } catch (e) { /* its own */ } continue; }
      const ahora = o.foto();
      if (ahora === previa) return true;
      const err = o.valida ? o.valida() : null;
      if (err) {
        // (said by the field, without taking the cursor away from where the user is writing)
        if (error !== err[1]) { error = err[1]; if (err[0] && err[0].isConnected) marcaError(err[0], err[1]); }
        pon('Sin guardar: ' + err[1], true);
        return false;
      }
      error = '';
      pon('Guardando…');
      marcaToque();   // (a save of the user's change, also a late retry: «Deshacer» sees it)
      let ok = false;
      guardando = (async () => { try { return await o.guardar(previa, ahora); } catch (e) { console.error(e); return false; } })();
      try { ok = await guardando; } finally { guardando = null; }
      if (ok) { fallos = 0; previa = typeof ok === 'string' ? ok : ahora; pon('Guardado'); }
      // (it failed: tried again in a while, up to three times; then only after the next change)
      else { fallos++; pon(fallos < 3 ? 'No se ha podido guardar: se intentará otra vez' : 'No se ha podido guardar: cambia algo para intentarlo otra vez', true); espera = Date.now() + 15000; }
      pinta();
      if (!ok || apagado) return !!ok;
    }
    return o.foto() === previa;
  }
  // (a change in the window: saved a moment after the last one; anything else, the clock below finds it)
  const alCambiar = e => { if (vivo() && caja.contains(e.target)) { ultima = Date.now(); fallos = 0; programa(); } };
  const alTocar = () => { ultima = Date.now(); };
  document.addEventListener('input', alCambiar);
  document.addEventListener('change', alCambiar);
  document.addEventListener('click', alCambiar);
  document.addEventListener('keydown', alTocar, true);
  document.addEventListener('pointerdown', alTocar, true);
  // (the tab closes or goes to the background: what is pending, saved now)
  const alIrse = () => { if (vivo() && o.foto() !== previa) ya(); };
  window.addEventListener('pagehide', alIrse);
  document.addEventListener('visibilitychange', alIrse);
  // (leaving the page with something that cannot be saved, or still saving: the browser asks first)
  const alSalir = e => { if (vivo() && (guardando || (o.foto() !== previa && o.valida && o.valida()))) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', alSalir);
  const offRem = S.db && S.db.onRemote ? S.db.onRemote(L => { const R = rutas(); if (L.some(x => R.includes(x))) fuera = true; }) : () => {};
  // («Deshacer»: first what is pending; it is not done while something here cannot be saved; after, drawn again only if it touched this)
  const offDesh = alDeshacer({ antes: () => ya(), rutas: rutas, bloquea: () => (vivo() && o.foto() !== previa && o.valida ? (o.valida() || [])[1] || '' : ''),
    despues: () => { if (vivo()) otraVez(true); }, pinta: pinta });
  const reloj = setInterval(() => {
    if (!vivo()) { if (cerrando) return; cerrando = true; const pend = o.foto() !== previa; if (pend) ya().finally(apaga); else apaga(); return; }   // (closed: what was pending, saved, then off)
    pinta();
    if (!tPend && !guardando && Date.now() > espera && fallos < 3 && o.foto() !== previa) programa(0);
    // someone else changed it: brought in when the user stops for a moment (and nothing is pending, and no other window is on top)
    if (fuera && !tPend && !guardando && o.foto() === previa && Date.now() - ultima > 2500 && arriba()) {
      fuera = false;
      if (o.recargar) { toast('Otra persona ha cambiado esto: ya ves sus cambios.'); otraVez(false); }
      else pon('Otra persona ha cambiado esto: ciérralo y vuelve a abrirlo para ver sus cambios.', true);
    }
  }, 1500);
  // drawn again from what is saved (keeping the tab, the scroll and the field), or closed when it cannot be
  async function otraVez(deshecho) {
    if (apagado) return;
    if (!deshecho) await ya();
    if (apagado) return;
    if (!o.recargar) { apaga(); o.cierra(); if (deshecho) toast('Deshecho. Vuelve a abrirlo para seguir.'); return; }
    const b = caja.querySelector('.modal-b'), L = [...caja.querySelectorAll('.modal-b input, .modal-b select, .modal-b textarea, .modal-b button')];
    const tab = caja.querySelector('.tab[aria-selected="true"]');
    const como = { tab: tab ? tab.textContent : '', scroll: b ? b.scrollTop : 0, foco: L.indexOf(document.activeElement) };
    apaga();
    o.recargar(como);
  }
  function apaga() {
    if (!apagado) {
      apagado = true;
      clearInterval(reloj); clearTimeout(tPend);
      document.removeEventListener('input', alCambiar); document.removeEventListener('change', alCambiar); document.removeEventListener('click', alCambiar);
      document.removeEventListener('keydown', alTocar, true); document.removeEventListener('pointerdown', alTocar, true);
      window.removeEventListener('pagehide', alIrse); document.removeEventListener('visibilitychange', alIrse); window.removeEventListener('beforeunload', alSalir);
      offRem(); offDesh(); suelta();
    }
    return Promise.resolve(guardando).catch(() => null).then(() => undefined);
  }
  // for openModal's guard: what is pending is saved as the window closes; if it cannot be (something wrong), it asks
  const alCerrar = () => {
    if (o.foto() === previa) return '';
    const err = o.valida ? o.valida() : null;
    if (err) return 'El último cambio no se ha guardado: ' + err[1];
    ya();
    return '';
  };
  return { ya: ya, alCerrar: alCerrar, apaga: apaga, vivo: () => !apagado, estado: estado, deshacer: desh };
}
/* an editor drawn again (o.recargar): back to the tab, the scroll and the field it was in */
function restaura(caja, como) {
  if (!caja || !como) return;
  if (como.tab) { const t = [...caja.querySelectorAll('.tab')].find(x => x.textContent === como.tab); if (t && t.getAttribute('aria-selected') !== 'true') t.click(); }
  const b = caja.querySelector('.modal-b');
  if (b && como.scroll) b.scrollTop = como.scroll;
  if (como.foco >= 0) { const L = [...caja.querySelectorAll('.modal-b input, .modal-b select, .modal-b textarea, .modal-b button')]; if (L[como.foco]) L[como.foco].focus({ preventScroll: true }); }
}

export { autoGuardado, restaura };
