/* ================================================================== IDIOMA DE LA PÁGINA
   Tres modos, que cada quien elige en «Mi zona» → «Mi perfil» (se guarda en este navegador, em:idioma):
     hibrido  la web tal como es (de serie); no hace nada
     es       todo en castellano  (data/i18n/es.json)
     en       todo en inglés      (data/i18n/en.json)
   En es y en la página se traduce al vuelo: cada texto que la web pinta (nodos de texto y los atributos placeholder, title,
   aria-label y alt) se busca en el diccionario del modo. Un diccionario es { exact: { "texto": "traducción" }, re: [[patrón, plantilla]] };
   los patrones sirven para los textos con números o nombres dentro ($1, $2…). Lo que no está en el diccionario se queda como está y
   se apunta: en la consola, EM_I18N.faltan() da la lista de textos de esta página sin traducir (y EM_I18N.plantilla() la deja
   copiada como JSON para ir completando el diccionario página a página). Un texto con translate="no" no se toca. */
(function () {
'use strict';
var KEY = 'em:idioma', MODOS = [['hibrido', 'Híbrido (el original)'], ['es', 'Castellano'], ['en', 'English']];
function modo() { try { var m = localStorage.getItem(KEY); return m === 'es' || m === 'en' ? m : 'hibrido'; } catch (e) { return 'hibrido'; } }
function pon(m) { try { if (m === 'hibrido') localStorage.removeItem(KEY); else localStorage.setItem(KEY, m); } catch (e) { /* sin almacenamiento: no se guarda */ } }
var M = modo(), API = { modo: M, modos: MODOS, pon: pon, faltan: function () { return []; }, plantilla: function () { return '{}'; } };
window.EM_I18N = API;
if (M === 'hibrido') return;

var EX = Object.create(null), EXL = Object.create(null), RQ = null, QUITA = [], SAL = Object.create(null), RE = [], FALTA = Object.create(null), HECHO = new WeakMap(), LISTO = false;
var ATTR = ['placeholder', 'title', 'aria-label', 'alt'], SKIP = /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE|NOSCRIPT)$/;
document.documentElement.lang = M;

function tr(s) {
  var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), k = m[2].replace(/\s+/g, ' ');
  if (!k || !/[A-Za-zÁÉÍÓÚÑáéíóúñ]{2}/.test(k)) return null;
  var v = EX[k];
  if (v == null) v = EXL[k.toLowerCase()];
  if (v == null && RQ) { RQ.lastIndex = 0; if (RQ.test(k)) { RQ.lastIndex = 0; v = k.replace(RQ, ""); } }
  if (v == null) for (var i = 0; i < RE.length; i++) {
    var m2 = RE[i][0].exec(k);
    if (!m2) continue;
    // the groups that are texts of the dictionary are translated too; «(s)» is the plural: dropped after a 1
    v = RE[i][1].replace(/\$(\d)/g, function (_, d) { var g = m2[+d]; return g == null ? "" : EX[g] != null ? EX[g] : g; }).replace(/\b1 (\w+)\(s\)/g, "1 $1").replace(/\(s\)/g, "s");
    break;
  }
  if (v == null) { if (!SAL[k]) FALTA[k] = 1; return null; }
  SAL[v] = 1;
  return m[1] + v + m[3];
}
function noTocar(el) { return el && el.closest && el.closest('[translate="no"]'); }
function texto(n) {
  var p = n.parentNode;
  if (!p || SKIP.test(p.nodeName) || HECHO.get(n) === n.data || noTocar(p)) return;
  var v = tr(n.data);
  if (v != null && v !== n.data) { n.data = v; HECHO.set(n, v); } else HECHO.set(n, n.data);
}
function attrs(el) {
  if (!el.getAttribute || noTocar(el)) return;
  var h = HECHO.get(el) || {};
  ATTR.forEach(function (a) {
    var s = el.getAttribute(a);
    if (s == null || h[a] === s) return;
    var v = tr(s);
    if (v != null && v !== s) { el.setAttribute(a, v); h[a] = v; } else h[a] = s;
  });
  HECHO.set(el, h);
}
function recorre(n) {
  if (n.nodeType === 3) { texto(n); return; }
  if (n.nodeType !== 1 || SKIP.test(n.nodeName)) return;
  attrs(n);
  for (var c = n.firstChild; c; c = c.nextSibling) recorre(c);
}
function todo() { recorre(document.documentElement); var t = document.title && tr(document.title); if (t) document.title = t; }
var obs = new MutationObserver(function (L) {
  if (!LISTO) return;
  for (var i = 0; i < L.length; i++) {
    var r = L[i];
    if (r.type === 'characterData') texto(r.target);
    else if (r.type === 'attributes') attrs(r.target);
    else r.addedNodes.forEach(recorre);
  }
  if (document.title && !HECHO.get(document)) { var t = tr(document.title); if (t) document.title = t; }
});
obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });

API.faltan = function () { return Object.keys(FALTA).filter(function (k) { return EX[k] == null && !SAL[k]; }).sort(); };
API.plantilla = function () { var o = {}; API.faltan().forEach(function (k) { o[k] = ''; }); var j = JSON.stringify({ exact: o }, null, 1); try { navigator.clipboard.writeText(j); } catch (e) { /* sin portapapeles */ } return j; };

// the dictionary (data/i18n/<modo>.json, and the parts it lists in «mas»): the page works with what it has until it arrives, and is
// translated once it does
function junta(d) {
  Object.keys(d.exact || {}).forEach(function (k) {
    if (!d.exact[k]) return;
    var kk = k.replace(/\s+/g, ' ');
    EX[kk] = d.exact[k];
    if (d.ci) EXL[kk.toLowerCase()] = d.exact[k];   // «ci»: the part is also looked up ignoring capitals
  });
  // «quita»: English names that follow a Spanish one in brackets, «Nombre (English Name)»: in this mode the brackets are dropped
  if (d.quita && d.quita.length) {
    QUITA = QUITA.concat(d.quita);
    RQ = new RegExp('\\s*\\((?:' + QUITA.map(function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')\\)', 'gi');
  }
  (d.re || []).forEach(function (x) { RE.push([new RegExp(x[0]), x[1]]); });
}
function carga(f) { return fetch('data/i18n/' + f, { cache: 'no-cache' }).then(function (r) { return r.json(); }); }
carga(M + '.json').then(function (d) {
  junta(d);
  return Promise.all((d.mas || []).map(function (f) { return carga(f).then(junta).catch(function () { /* a part that is missing: the rest works */ }); }));
}).then(function () { LISTO = true; FALTA = Object.create(null); todo(); }).catch(function () { LISTO = true; });

})();
