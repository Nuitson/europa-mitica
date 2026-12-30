/* El iconito de cada dato de la ficha (las ocho Características, Confianza, Informidad, Resistencia Mágica, Tamaño…), en toda la web.
   No se pone pantalla a pantalla: se mira lo que se dibuja y, donde un rótulo es el nombre de un dato («Fuerza», «Fue», «Informidad:»,
   «Tamaño +1»), se le pone delante. Una pantalla nueva lo tiene sin hacer nada. Los de Artes y Habilidades van aparte (iconos.js).
   - No se toca el texto corrido (solo un rótulo entero), ni las listas desplegables (no admiten dibujos), ni donde ya hay otro dibujo. */

const SV = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
const DIBUJOS = {
  // las Características
  inteligencia: SV('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.5 10.9c.7.6 1 1.3 1 2.1h5c0-.8.3-1.5 1-2.1A6 6 0 0012 3z"/>'),
  percepcion: SV('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/><circle cx="10.5" cy="10.5" r="2"/>'),
  fuerza: SV('<path d="M5 4l3-1 3 3-2 3 1 3c3-2 7-1.5 9 1.5v4c-3 3-9 4-15 2.500v-4z"/><path d="M10 12l2 2.500"/>'),
  vitalidad: SV('<path d="M12 20S4 14.500 4 9a4 4 0 018-1.500A4 4 0 0120 9c0 5.500-8 11-8 11z"/><path d="M4.500 12H9l1.500-3 3 6 1.500-3h4.500"/>'),
  presencia: SV('<circle cx="12" cy="10" r="3.500"/><path d="M6 20c.5-3.500 2.500-5 6-5s5.500 1.500 6 5"/><path d="M12 2v2M5 5l1.500 1.500M19 5l-1.500 1.500M3 11h2M19 11h2"/>'),
  comunicacion: SV('<path d="M3 4h12v9H8l-3 3v-3H3z"/><path d="M18 9h3v8h-2v3l-3-3h-5v-1.500"/>'),
  destreza: SV('<path d="M20 4C12 4 7 9 6 18c8 0 13-5 14-14z"/><path d="M3 21l11-11"/>'),
  rapidez: SV('<path d="M13 2L5 13h5l-1 9 9-12h-5z"/>'),
  // lo demás de la ficha
  confianza: SV('<path d="M12 3l2.600 5.600 6 .7-4.500 4.100 1.200 6-5.300-3-5.300 3 1.200-6L3.400 9.300l6-.7z"/>'),
  informidad: SV('<path d="M12 12a1.500 1.500 0 101.500-1.500c-3-1.500-6 1-5 4s5 4 7.500 1.500 2.500-8-1.500-10.500S5 4 3.500 9"/><path d="M3 5.500L3.500 9 7 8.500"/>'),
  resistencia: SV('<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/><path d="M12 8c.5 2.500 1.500 3.500 4 4-2.500.5-3.500 1.500-4 4-.5-2.500-1.500-3.500-4-4 2.500-.5 3.500-1.500 4-4z"/>'),
  tamano: SV('<path d="M4 20L20 4M13 4h7v7M11 20H4v-7"/>'),
  absorcion: SV('<path d="M8 3L4 5v6l2 1v9h12v-9l2-1V5l-4-2c-1 2-2 2.500-4 2.500S9 5 8 3z"/>'),
  aguante: SV('<path d="M3 5h18v14H3zM3 9.700h18M3 14.300h18M9 5v4.700M15 9.700v4.600M9 14.300V19"/>'),
  decrepitud: SV('<path d="M6 3h12M6 21h12M7 3c0 5 3 6 5 9-2 3-5 4-5 9M17 3c0 5-3 6-5 9 2 3 5 4 5 9M9.500 18.500h5"/>'),
  edad: SV('<path d="M4 6h16v15H4zM4 10.500h16M8 3v5M16 3v5"/>'),
  poder: SV('<circle cx="12" cy="12" r="5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'),
  reserva: SV('<path d="M9 3h6M10 3v4c-3 1-5 3.500-5 7a7 7 0 0014 0c0-3.500-2-6-5-7V3"/><path d="M5.500 13c2-1.500 4.500 1.500 6.500 0s4.500-1.500 6.500 0"/>'),
  fe: SV('<ellipse cx="12" cy="5" rx="5" ry="2"/><path d="M12 10v11M8 13.500h8"/>'),
  milagros: SV('<path d="M12 3v5M5 6l2.500 3.500M19 6l-2.500 3.500M3 13h4M21 13h-4"/><path d="M12 12l-3 9h6z"/>'),
  iniciativa: SV('<circle cx="12" cy="14" r="7"/><path d="M12 14l3-3M10 3h4M12 3v4"/>'),
  ataque: SV('<path d="M20 4l-9.500 9.500M20 4h-4l-.5 2.500L18 9l2.500-.5zM8 11.500l4.500 4.500M10.500 13.500l-5 5M4 20l1.500-1.500"/>'),
  defensa: SV('<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/>'),
  dano: SV('<path d="M12 3l1.800 5 5-2.500-2.500 5 5 1.800-5 1.800 2.500 5-5-2.500L12 21l-1.800-4.400-5 2.500 2.500-5-5-1.800 5-1.800-2.500-5 5 2.500z"/>'),
  carga: SV('<path d="M9 7h6c3 2 5 6 5 9.500S17.500 21 12 21s-8-1-8-4.500S6 9 9 7z"/><path d="M9 7L7.500 3h9L15 7z"/>')
};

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
