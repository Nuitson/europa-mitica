/* El iconito de cada dato de la ficha (las ocho Características, Confianza, Informidad, Resistencia Mágica, Tamaño…), en toda la web.
   No se pone pantalla a pantalla: se mira lo que se dibuja y, donde un rótulo es el nombre de un dato («Fuerza», «Fue», «Informidad:»,
   «Tamaño +1»), se le pone delante. Una pantalla nueva lo tiene sin hacer nada. Los de Artes y Habilidades van aparte (iconos.js).
   - No se toca el texto corrido (solo un rótulo entero), ni las listas desplegables (no admiten dibujos), ni donde ya hay otro dibujo. */

const DIBUJOS = {};   // img/iconos-ui.svg
('inteligencia percepcion fuerza vitalidad presencia comunicacion destreza rapidez confianza informidad resistencia tamano ' +
  'absorcion aguante decrepitud edad poder reserva fe iniciativa ataque defensa dano carga').split(' ').forEach(k => {
  DIBUJOS[k] = '<svg viewBox="0 0 480 480" aria-hidden="true" focusable="false"><use href="img/iconos-ui.svg#' + k + '"/></svg>';
});

/* el rótulo de cada dato: las palabras enteras, con o sin mayúsculas en «mágica», y las abreviaturas de las Características */
const NOMBRES = [
  ['inteligencia', 'Inteligencia|Int|Astucia|Ast'], ['percepcion', 'Percepción|Per'], ['fuerza', 'Fuerza|Fue'], ['vitalidad', 'Vitalidad|Vit'],
  ['presencia', 'Presencia|Pre'], ['comunicacion', 'Comunicación|Com'], ['destreza', 'Destreza|Des'], ['rapidez', 'Rapidez|Rap'],
  ['confianza', 'Confianza'], ['informidad', 'Informidad'], ['resistencia', 'Resistencia [Mm]ágica'], ['tamano', 'Tamaño'], ['absorcion', 'Absorción'], ['aguante', 'Aguante'],
  ['decrepitud', 'Decrepitud'], ['edad', 'Edad|Edad aparente'], ['poder', 'Puntuación de Poder|Poder [Mm]ágico|Poder [Dd]ivino|Poder [Ff]eérico|Poder [Ii]nfernal'],
  ['reserva', 'Reserva de Poder'], ['fe', 'Fe [Vv]erdadera|Fe'], ['iniciativa', 'Iniciativa'], ['ataque', 'Ataque'], ['defensa', 'Defensa'], ['dano', 'Daño'], ['carga', 'Carga']
];
// lo que puede seguir al nombre en un rótulo: nada, «:», un paréntesis, su cifra («+1», «3 (1)») o «actual», «natural», «mínimo»
const COLA = '(?=\\s*$|\\s*:|\\s*\\(|\\s+[+−-]?\\d+\\*?(?:\\s*\\(.*\\))?\\s*$|\\s+(?:actual|natural|mínimo)\\s*$)';
const RE = NOMBRES.map(([k, n]) => [k, new RegExp('^\\s*(?:' + n + ')' + COLA)]);
const NO = 'script,style,option,select,textarea,svg,[contenteditable="true"],.sin-ico';

const claveDato = t => { if (!t || t.length > 60) return ''; const r = RE.find(([, re]) => re.test(t)); return r ? r[0] : ''; };
function iconoDato(k) {
  const s = document.createElement('span');
  s.className = 'dat-ico'; s.dataset.k = k; s.setAttribute('aria-hidden', 'true'); s.innerHTML = DIBUJOS[k] || '';
  return s;
}
// otro dibujo ya junto al rótulo (equipo, grupo, las Habilidades…): no se le pone un segundo
const conDibujo = el => [...el.children].some(x => !x.classList.contains('dat-ico') && (x.tagName.toLowerCase() === 'svg' || /(^|\s)\S*-(ico|ic)(\s|$)/.test(x.getAttribute('class') || '')));

function marca(t) {
  const el = t.parentElement;
  if (!el || el.closest(NO)) return;
  const prev = t.previousSibling, puesto = prev && prev.nodeType === 1 && prev.classList.contains('dat-ico') ? prev : null;
  const k = claveDato(t.data);
  if (puesto) { if (puesto.dataset.k !== k) { if (k) puesto.replaceWith(iconoDato(k)); else puesto.remove(); } return; }
  if (!k || conDibujo(el)) return;
  // en una caja flex o de rejilla el dibujo sería otra casilla: va con su texto en un mismo span
  if (/flex|grid/.test(getComputedStyle(el).display)) {
    const w = document.createElement('span');
    el.insertBefore(w, t); w.append(iconoDato(k), t);
  } else el.insertBefore(iconoDato(k), t);
}
function recorre(n) {
  if (n.nodeType === 3) { if (n.isConnected) marca(n); return; }
  if (n.nodeType !== 1 || !n.isConnected || n.closest(NO)) return;
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), L = [];
  while (w.nextNode()) L.push(w.currentNode);
  L.forEach(marca);
}

new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') recorre(m.target); else m.addedNodes.forEach(recorre); }))
  .observe(document.body, { childList: true, subtree: true, characterData: true });
recorre(document.body);

export { claveDato, iconoDato };
