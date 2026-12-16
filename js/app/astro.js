/* El cielo de un día entre los años 900 y 1600, para la pantalla del máster: data/astro.json, que hace
   herramientas/calendario_astrologico.py con el calendario astrológico (Swiss Ephemeris) en hora solar de Arazas.
   Calendario juliano hasta el 4 de octubre de 1582 y gregoriano desde el 15 (del 5 al 14 no existen).
   Además del Sol, la Luna y los planetas, los sucesos de la hoja (eclipses, cometas y supernovas, lluvias de estrellas,
   alineaciones y conjunciones, los destacados) y, para Arazas, la salida y la puesta del Sol, las horas planetarias y el
   ascendente de cada hora (sucesos).
   Todo se calcula desde las coordenadas de la alianza (lugarDe), o desde Arazas si no las tiene.
   Y lo de El Tribunal de Iberia (data/iberia.json, iberiaDia): el año en la era hispánica, la Hiŷra y el calendario hebreo,
   las fiestas cristianas, musulmanas y judías, las cinco oraciones (desde la salida y la puesta del Sol), las ferias y la
   mansión de la Luna del día, con los conjuros astrales que se preparan en ella.
   astro.json (1,3 MB) se pide solo al abrir la pantalla del máster; el service worker lo guarda entonces. */

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']; // JDN % 7: 0 = lunes
const SIGNOS = ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'];
const FASES = ['Luna nueva', 'Cuarto creciente', 'Luna llena', 'Cuarto menguante'];
const PLANETAS = ['Mercurio', 'Venus', 'Marte', 'Júpiter', 'Saturno'];
const ESTACION = { 0: 'Equinoccio de primavera', 3: 'Solsticio de verano', 6: 'Equinoccio de otoño', 9: 'Solsticio de invierno' };
const ORD = ['1.er', '2.º', '3.er'];

/* día juliano: juliano hasta el 4-10-1582, gregoriano después */
function jdn(y, m, d) {
  const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
  const n = d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4);
  if (y < 1582 || (y === 1582 && (m < 10 || (m === 10 && d <= 4)))) return n - 32083;
  return n - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}
function fechaDe(jd) {
  let b = 0, c = jd + 32082;
  if (jd >= 2299161) { const a = jd + 32044; b = Math.floor((4 * a + 3) / 146097); c = a - Math.floor(146097 * b / 4); }
  const d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
  return { y: 100 * b + d - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1 };
}
const J0 = jdn(900, 1, 1);

/* null if the date exists in the calendar of the time, otherwise why not */
function fechaError(y, m, d) {
  if (!Number.isInteger(y) || y < 900 || y > 1600) return 'El calendario va del año 900 al 1600.';
  if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(d) || d < 1) return 'Elige el día y el mes.';
  const bis = y < 1582 ? y % 4 === 0 : y > 1582 && (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0));
  const dim = [31, bis ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  if (d > dim) return MESES[m - 1][0].toUpperCase() + MESES[m - 1].slice(1) + ' de ' + y + ' tiene ' + dim + ' días.';
  if (y === 1582 && m === 10 && d > 4 && d < 15) return 'Del 5 al 14 de octubre de 1582 no existen: el 4 (juliano) lo sigue el 15 (gregoriano).';
  return null;
}

/* ---------- data/astro.json, decoded once: each series as ascending minutes since 1-1-900 00:00 */
let ASTRO = null;
function serie(o, w) {
  const n = o.d.length / w, t = new Array(n + 1);
  t[0] = o.t;
  for (let i = 0; i < n; i++) t[i + 1] = t[i] + parseInt(o.d.substr(i * w, 3), 36);
  return t;
}
function decode(A) {
  const sol = { s: A.sol.s, t: serie(A.sol, 5), dec: [] };
  for (let i = 0; i < A.sol.d.length; i += 5) sol.dec.push(A.sol.d.substr(i + 3, 2));
  sol.dec.push(A.sol.u);
  const pl = {};
  PLANETAS.forEach(p => {
    const o = { t: [], s: [], r: [] };
    let t = A.planetas[p].t;
    A.planetas[p].d.split(',').forEach((x, i) => {
      const r = x.endsWith('r'), y = r ? x.slice(0, -1) : x;
      t = i ? t + parseInt(y.slice(0, -1), 36) : t;
      o.t.push(t); o.s.push(parseInt(y.slice(-1), 36)); o.r.push(r);
    });
    pl[p] = o;
  });
  const sucesos = {};
  ['ev', 'eclS', 'eclL', 'com', 'sn', 'leo', 'per', 'agr', 'gc', 'cj', 'lugares', 'leoL', 'perL', 'comoS', 'comoL', 'lats'].forEach(k => { sucesos[k] = A[k] || []; });
  ['casas', 'snL', 'eclSP', 'eclLP', 'rejilla'].forEach(k => { sucesos[k] = A[k] || {}; });
  return Object.assign(sucesos, { signos: A.signos, ref: A.planetasRef, sol: sol, luna: { s: A.luna.s, t: serie(A.luna, 3) }, fases: { f: A.fases.f, t: serie(A.fases, 3) }, pl: pl });
}
function cargarAstro() {
  if (!ASTRO) ASTRO = fetch('data/astro.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(decode)
    .catch(e => { ASTRO = null; throw e; });
  return ASTRO;
}

/* index of the last moment <= x (-1 when x is before the first) */
function antes(t, x) {
  let lo = 0, hi = t.length - 1, r = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (t[mid] <= x) { r = mid; lo = mid + 1; } else hi = mid - 1; }
  return r;
}

/* «15 de marzo de 1258, 17:44»; the year only when it is not the year of the chosen day */
function cuando(t, y0, sinHora) {
  const f = fechaDe(J0 + Math.floor(t / 1440)), mi = ((t % 1440) + 1440) % 1440;
  const hh = String(Math.floor(mi / 60)).padStart(2, '0') + ':' + String(mi % 60).padStart(2, '0');
  return f.d + ' de ' + MESES[f.m - 1] + (f.y !== y0 ? ' de ' + f.y : '') + (sinHora ? '' : ', ' + hh);
}
const hora = t => String(Math.floor((t % 1440) / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');

/* ---------- where the sky is seen from (the covenant's coordinates, saga/alianza.js): the sheet gives its figures for Arazas
   (meridian 0°, 42,6° N), by latitude (30° to 65° N, every 5°) and for a grid of 56 points; elsewhere, the local mean time is
   4 minutes ahead for each degree east, and the latitude and the point are the nearest */
/* «42.6409, -0.0306», «42,64 -0,03», «42°38′N 0°02′W», a Google Maps link with «@42.64,-0.03» or «!3d42.64!4d-0.03» or
   «q=42.64,-0.03» → { lat, lon } (lon positive to the east), or null */
function coordsDe(v) {
  let t = String(v || '').trim();
  if (!t) return null;
  const ok = (la, lo) => (isFinite(la) && isFinite(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180 ? { lat: la, lon: lo } : null);
  let m = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(t) || /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(t) || /[?&](?:q|query|ll|center)=(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i.exec(t);
  if (m) return ok(+m[1], +m[2]);
  if (/^https?:/i.test(t)) return null;
  // degrees, minutes and seconds, with N/S and E/O/W
  const dms = [...t.matchAll(/(\d+(?:[.,]\d+)?)\s*°\s*(?:(\d+(?:[.,]\d+)?)\s*['′]\s*)?(?:(\d+(?:[.,]\d+)?)\s*(?:"|″|'')\s*)?([NSEOW])/gi)];
  if (dms.length === 2) {
    const val = x => { const n = s => (s ? parseFloat(s.replace(',', '.')) : 0); const g = n(x[1]) + n(x[2]) / 60 + n(x[3]) / 3600; return /[SOW]/i.test(x[4]) ? -g : g; };
    const la = dms.find(x => /[NS]/i.test(x[4])), lo = dms.find(x => /[EOW]/i.test(x[4]));
    return la && lo ? ok(val(la), val(lo)) : null;
  }
  // two decimal numbers: «42.64, -0.03» or «42,64 -0,03»
  t = t.replace(/(\d),(\d)/g, '$1.$2');
  m = /^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/.exec(t);
  return m ? ok(+m[1], +m[2]) : null;
}
// «42,64° N, 0,03° O»
const grados = (g, pos, neg) => String(Math.abs(Math.round(g * 100) / 100)).replace('.', ',') + '° ' + (g < 0 ? neg : pos);
const coordsTxt = co => (co ? grados(co.lat, 'N', 'S') + ', ' + grados(co.lon, 'E', 'O') : '');
/* the place: { n, co, off (minutes ahead of the tables' time), arazas (the sheet's own figures for Arazas), li (latitude index),
   tabla (the table of houses), punto (the grid point), dPunto (minutes from that point's local time to the place's), fuera (outside
   the tables: 30–65° N, 20° W–40° E) } */
function lugarDe(A, n, co) {
  const nom = String(n || '').trim() || 'Arazas';
  if (!co) return { n: nom, co: null, off: 0, arazas: true, tabla: 'Arazas', li: 2, punto: null, dPunto: 0, fuera: false };
  const L = A.lats || [30, 35, 40, 45, 50, 55, 60, 65], G = (A.rejilla && A.rejilla.lons) || [-20, -10, 0, 10, 20, 30, 40];
  const cerca = (v, xs) => xs.reduce((b, x, i) => (Math.abs(x - v) < Math.abs(xs[b] - v) ? i : b), 0);
  const li = cerca(co.lat, L), gi = cerca(co.lon, G);
  // in the valley itself, the sheet's figures for Arazas
  const arazas = Math.abs(co.lat - 42.6) < 0.25 && Math.abs(co.lon) < 0.25;
  return { n: nom, co: co, off: Math.round(co.lon * 4), arazas: arazas, tabla: arazas ? 'Arazas' : L[li] + '° N', li: li, punto: li * G.length + gi,
    dPunto: Math.round((co.lon - G[gi]) * 4), fuera: co.lat < L[0] - 2.5 || co.lat > L[L.length - 1] + 2.5 || co.lon < G[0] - 5 || co.lon > G[G.length - 1] + 5 };
}

/* the sky of the day y-m-d, seen from a place (lugar: its local mean time; Arazas if none): at noon (the signs) and what
   changes during the day. Every moment it returns is already in the place's time */
function cielo(A, y, m, d, lugar) {
  const off = lugar ? lugar.off : 0, loc = t => (t == null ? t : t + off);
  const jd = jdn(y, m, d), t0 = (jd - J0) * 1440 - off, noon = t0 + 720, t1 = t0 + 1440;
  const dia = DIAS[jd % 7], diaPl = Object.keys(A.ref).find(p => A.ref[p].dia === dia);
  const hoy = [];
  const enDia = t => t >= t0 && t < t1;

  // the Sun: sign, decan, the next equinox or solstice
  const S = A.sol, si = antes(S.t, noon);
  let sol = null;
  if (si >= 0) {
    const sg = (S.s + si) % 12, ej = J0 + Math.floor(S.t[si] / 1440), dc = S.dec[si];
    const j2 = ej + parseInt(dc[0], 36), j3 = ej + parseInt(dc[1], 36), k = jd >= j3 ? 2 : jd >= j2 ? 1 : 0;
    const est = [];
    for (let i = antes(S.t, t0 - 1) + 1; i < S.t.length && est.length < 4; i++) {
      const g = (S.s + i) % 12;
      if (ESTACION[g] != null) est.push({ n: ESTACION[g], t: loc(S.t[i]) });
    }
    sol = { signo: A.signos[sg], desde: loc(S.t[si]), hasta: loc(S.t[si + 1]), sigue: SIGNOS[(sg + 1) % 12], dec: k, decTxt: A.signos[sg].decanatos[k], est: est };
    if (jd === j2 || jd === j3) hoy.push({ t: null, txt: 'Empieza el ' + ORD[k] + ' decanato de ' + SIGNOS[sg] + ': ' + A.signos[sg].decanatos[k] });
    [si, si + 1].forEach(i => { if (i < S.t.length && enDia(S.t[i])) { const g = (S.s + i) % 12; hoy.push({ t: loc(S.t[i]), txt: 'El Sol entra en ' + SIGNOS[g] + (ESTACION[g] ? ' (' + ESTACION[g].toLowerCase() + ')' : '') }); } });
  }

  // the Moon: sign at noon, phase between the last event and the next
  const L = A.luna, li = antes(L.t, noon);
  for (let i = Math.max(0, antes(L.t, t0)); i < L.t.length && L.t[i] < t1; i++) if (enDia(L.t[i])) hoy.push({ t: loc(L.t[i]), txt: 'La Luna entra en ' + SIGNOS[(L.s + i) % 12] });
  const F = A.fases, fi = antes(F.t, noon);
  let fase = null;
  if (fi >= 0 && fi + 1 < F.t.length) {
    const f = (F.f + fi) % 4;
    const prox = n => { for (let i = Math.max(fi, 0); i < F.t.length; i++) if ((F.f + i) % 4 === n && F.t[i] >= t0) return loc(F.t[i]); return null; };
    fase = { ant: FASES[f], antT: loc(F.t[fi]), sig: FASES[(f + 1) % 4], sigT: loc(F.t[fi + 1]), crece: f < 2, nueva: prox(0), llena: prox(2) };
  }
  for (let i = Math.max(0, antes(F.t, t0)); i < F.t.length && F.t[i] < t1; i++) if (enDia(F.t[i])) hoy.push({ t: loc(F.t[i]), txt: FASES[(F.f + i) % 4] });
  const luna = li >= 0 ? { signo: A.signos[(L.s + li) % 12], desde: loc(L.t[li]), hasta: loc(L.t[li + 1]), fase: fase } : null;

  // the planets
  const planetas = PLANETAS.map(p => {
    const o = A.pl[p], i = antes(o.t, noon);
    for (let j = Math.max(0, antes(o.t, t0)); j < o.t.length && o.t[j] < t1; j++)
      if (enDia(o.t[j])) hoy.push({ t: loc(o.t[j]), txt: p + ' entra en ' + SIGNOS[o.s[j]] + (o.r[j] ? ', retrógrado' : '') });
    return { n: p, ref: A.ref[p], signo: i >= 0 ? A.signos[o.s[i]] : null, desde: i >= 0 ? loc(o.t[i]) : null, retro: i >= 0 && o.r[i], hasta: i + 1 < o.t.length ? loc(o.t[i + 1]) : null };
  });
  hoy.sort((a, b) => (a.t == null ? -1 : a.t) - (b.t == null ? -1 : b.t));
  return { jd: jd, dia: dia, diaPl: diaPl, diaRef: A.ref[diaPl], gregoriano: jd >= 2299161, sol: sol, luna: luna, planetas: planetas, hoy: hoy };
}

/* ---------- the day's events (the sheet's other tabs): days counted from 1-1-900 */
const fechaD = (dd, y0) => { const f = fechaDe(J0 + dd); return f.d + ' de ' + MESES[f.m - 1] + (f.y !== y0 ? ' de ' + f.y : ''); };
const minutos = s => { const m = /^(\d{1,2}):(\d\d)/.exec(String(s || '')); return m ? +m[1] * 60 + +m[2] : null; };
const h24 = mi => hora(((Math.round(mi) % 1440) + 1440) % 1440);
// the Chaldean order, and the ruler of each day's first hour
const CALDEO = ['Saturno', 'Júpiter', 'Marte', 'Sol', 'Venus', 'Mercurio', 'Luna'];
const RECTOR = { domingo: 'Sol', lunes: 'Luna', martes: 'Marte', 'miércoles': 'Mercurio', jueves: 'Júpiter', viernes: 'Venus', 'sábado': 'Saturno' };
const DECANOS = ['0–10°', '10–20°', '20–30°'];
const VIS = { A: 'alta', M: 'media', B: 'baja', N: 'noche clara (no llega a oscurecer del todo)' };
const LUNA_COMO = { Entero: 'se ve entero', 'El máximo': 'se ve el máximo', 'Máximo': 'se ve el máximo', 'En parte': 'se ve solo en parte: sale o se pone la Luna' };
const lunaComo = t => LUNA_COMO[t] || (/^Solo en parte/.test(t) ? LUNA_COMO['En parte'] : '');
/* the entry of a grid point in a «por lugar» eclipse: { min (the point's local time), como (index) } or null */
function enPunto(cad, punto, ancho) {
  if (!cad || punto == null) return null;
  for (let i = 0; i + ancho <= cad.length; i += ancho) if (parseInt(cad.substr(i, 2), 36) === punto) return { min: parseInt(cad.substr(i + 2, 3), 36), como: parseInt(cad.substr(i + 5, ancho - 5), 36) };
  return null;
}
/* what happens in the sky around the day y-m-d, seen from the place (lugarDe): { hoy, cerca (a few days before or after),
   proximos (the next eclipses seen there and the next notable events), horas (sunrise, sunset and the planetary hours), asc
   (the ascendant hour by hour), tabla }. c: the day's sky (cielo), for the Sun's sign and decan */
function sucesos(A, y, m, d, c, lugar) {
  const P = lugar || lugarDe(A, null, null), n = P.n;
  const D = jdn(y, m, d) - J0, hoy = [], cerca = [], proximos = [];
  const lejos = dd => (dd === D ? hoy : Math.abs(dd - D) <= 7 ? cerca : null);
  const put = (dd, tipo, txt) => { const L = lejos(dd); if (L) L.push({ d: dd, cuando: dd === D ? '' : fechaD(dd, y), tipo: tipo, txt: txt }); };
  const aLocal = t => (minutos(t) == null ? t : h24(minutos(t) + P.off));
  // how an eclipse is seen there: the sheet's column for Arazas, or the nearest grid point («por lugar»); null if not seen
  const solVis = e => {
    if (P.arazas) {
      const mm = /^(<?\d+) % (\d\d:\d\d)( \*)?/.exec(String(e[5] || ''));
      return mm ? mm[1] + ' % del Sol tapado a las ' + mm[2] + (mm[3] ? ', con el Sol saliendo o poniéndose' : '') : null;
    }
    const x = enPunto((A.eclSP || {})[e[0]], P.punto, 7);
    return x ? String(A.comoS[x.como] || '').replace(/^./, ch => ch.toLowerCase()) + ', a las ' + h24(x.min + P.dPunto) : null;
  };
  const lunaVis = e => {
    if (P.arazas) return lunaComo(e[7]) || null;
    const x = enPunto((A.eclLP || {})[e[0]], P.punto, 6);
    return x ? lunaComo(A.comoL[x.como]) || null : null;
  };
  const solTxt = e => { const v = solVis(e); return v ? 'En ' + n + ', ' + v + '.' : 'No se ve en ' + n + '.'; };
  const lunaTxt = e => { const v = lunaVis(e); return v ? 'En ' + n + ' ' + v + '.' : /^Penumbral/.test(e[2]) ? 'Penumbral: apenas se nota.' : 'No se ve en ' + n + '.'; };
  const lat = (arr, i) => (P.arazas ? '' : (arr && arr[i] && arr[i][P.li]) || '');
  const veTxt = v => (v ? 'En ' + n + ', visibilidad ' + v + '.' : '');
  const lluvia = (e, L, i) => veTxt(P.arazas ? String(e[2] || '').toLowerCase() : VIS[lat(L, i)] || '');
  const hl = ' (hora ' + (P.arazas && !P.co ? 'de Arazas' : 'de ' + n) + ')';
  A.eclS.forEach(e => put(e[0], 'Eclipse de Sol', 'Eclipse ' + e[2].toLowerCase() + ' de Sol, máximo a las ' + aLocal(e[1]) + hl + (e[3] ? '. Franja total o anular: ' + e[3].charAt(0).toLowerCase() + e[3].slice(1) : '') + '. ' + solTxt(e)));
  A.eclL.forEach(e => put(e[0], 'Eclipse de Luna', 'Eclipse ' + e[2].toLowerCase() + ' de Luna, máximo a las ' + aLocal(e[1]) + hl + (e[3] != null ? ', magnitud ' + e[3] : '') + (e[6] ? '; totalidad ' + e[6].split(/[–-]/).map(aLocal).join('–') : '') + '. ' + lunaTxt(e)));
  A.leo.forEach((e, i) => put(e[0], 'Lluvia de estrellas', 'Leónidas' + (e[4] ? ' (' + e[4] + ')' : '') + (e[3] ? ': ' + e[3] : '') + (e[1] != null ? ' Luna iluminada al ' + e[1] + ' %.' : '') + ' ' + lluvia(e, A.leoL, i)));
  A.per.forEach((e, i) => put(e[0], 'Lluvia de estrellas', 'Perseidas: máximo la noche del ' + fechaD(e[0], y) + ' al siguiente, de 50 a 75 por hora con cielo oscuro; Luna iluminada al ' + e[1] + ' %. ' + lluvia(e, A.perL, i)));
  A.agr.forEach(e => put(e[0], 'Agrupación de planetas', 'Los cinco planetas en ' + String(e[1]).replace('.', ',') + '° (' + e[2] + '), a ' + e[3] + '° del Sol. ' + (e[4] ? '¿Se ven? ' + e[4] + (e[5] ? ', ' + e[5] : '') + '.' : '') + (e[6] ? ' ' + e[6] : '')));
  A.gc.forEach(e => put(e[0], 'Gran conjunción', 'Júpiter y Saturno a ' + String(e[1]).replace('.', ',') + '° en ' + e[2] + (e[3] ? ' (triple)' : '') + '. ' + (e[4] ? '¿Se ve? ' + e[4] + (e[5] ? ', ' + e[5] : '') + '.' : '') + (e[6] ? ' ' + e[6] : '')));
  A.cj.forEach(e => { if (Math.abs(e[0] - D) <= 3) put(e[0], 'Conjunción', e[1] + ' a ' + e[2] + '′ en ' + e[3] + '. ¿Se ve? ' + e[4] + (e[5] ? ', ' + e[5] : '') + '.'); });
  // comets and supernovae: while they are seen with the naked eye (a comet with no such days: a month around its perihelion)
  A.com.forEach(e => {
    const a = e[2] ? e[1] : e[1] - 30, b = e[2] ? e[1] + e[2] - 1 : e[1] + 30;
    if (D >= a && D <= b) hoy.push({ d: D, cuando: '', tipo: 'Cometa', txt: e[0] + (e[2] ? ': a simple vista del ' + fechaD(e[1], y) + ' al ' + fechaD(b, y) : ': perihelio el ' + e[3]) + (e[6] ? '; brillo máximo el ' + e[6] + (e[7] ? ' (magnitud ' + e[7] + ')' : '') : '') + '.' + (e[8] ? ' ' + e[8] : '') });
  });
  A.sn.forEach(e => {
    const alt = P.arazas ? e[5] : ((A.snL || {})[e[0]] || [])[P.li] || '';
    if (D >= e[1] && D <= e[6]) hoy.push({ d: D, cuando: '', tipo: 'Supernova', txt: e[0] + ' en ' + e[2] + ', vista desde el ' + fechaD(e[1], y) + ': ' + e[3] + (alt ? ' En ' + n + ': ' + alt.toLowerCase() + '.' : '') + (e[4] ? ' ' + e[4] : '') });
  });
  const orden = (a, b) => a.d - b.d;
  hoy.sort(orden); cerca.sort(orden);
  // what comes next: the next eclipses seen there (not the penumbral ones, which can hardly be seen), and the next notable events
  const sigS = A.eclS.find(e => e[0] > D && solVis(e)), sigL = A.eclL.find(e => e[0] > D && !/^Penumbral/.test(e[2]) && lunaVis(e));
  if (sigS) proximos.push({ d: sigS[0], cuando: fechaD(sigS[0], y), tipo: 'Eclipse de Sol visto en ' + n, txt: 'Eclipse ' + sigS[2].toLowerCase() + '. ' + solTxt(sigS) });
  if (sigL) proximos.push({ d: sigL[0], cuando: fechaD(sigL[0], y), tipo: 'Eclipse de Luna visto en ' + n, txt: 'Eclipse ' + sigL[2].toLowerCase() + '. ' + lunaTxt(sigL) });
  // the notable ones, but not an eclipse already there
  A.ev.filter(e => e[0] > D && !proximos.some(p => p.d === e[0] && /^Eclipse/.test(p.tipo) && /^Eclipse/.test(e[1]))).slice(0, 4).forEach(e => {
    // «Dónde y cómo se ve»: a place, or whether it can be seen («No (junto al Sol)»)
    const donde = e[3] && !/^Luna al/.test(e[3]) ? (/^(Sí|No|Difícil)/.test(e[3]) ? '¿Se ve? ' + e[3] : e[3]) : '';
    proximos.push({ d: e[0], cuando: e[4] || fechaD(e[0], y), tipo: e[1], txt: e[2].replace(/\.?$/, '.') + (donde ? ' ' + donde.replace(/\.?$/, '.') : '') });
  });
  proximos.sort(orden);
  // the row of the Sun's sign and decan in the table of houses of the place's latitude (true solar time: any longitude)
  let horas = null, asc = null;
  const fila = c && c.sol && (A.casas[P.tabla] || []).find(r => r[0] === c.sol.signo.n + ' ' + DECANOS[c.sol.dec]);
  if (fila) {
    const sale = minutos(fila[1]), pone = minutos(fila[2]), hd = Number(fila[3]), hn = Number(fila[4]);
    const k0 = CALDEO.indexOf(RECTOR[c.dia]);
    horas = { sale: fila[1], pone: fila[2], hd: hd, hn: hn,
      dia: Array.from({ length: 12 }, (_, i) => ({ t: h24(sale + i * hd), p: CALDEO[(k0 + i) % 7] })),
      noche: Array.from({ length: 12 }, (_, i) => ({ t: h24(pone + i * hn), p: CALDEO[(k0 + 12 + i) % 7] })) };
    asc = Array.from(fila[5], ch => SIGNOS[parseInt(ch, 36)]);
  }
  return { hoy: hoy, cerca: cerca, proximos: proximos, horas: horas, asc: asc, tabla: P.tabla };
}

/* ---------- Iberia (El Tribunal de Iberia: data/iberia.json): los años de las tres eras, las fiestas de las tres religiones,
   las cinco oraciones, las ferias y la mansión de la Luna del día */
let IBERIA = null;
function cargarIberia() {
  if (!IBERIA) IBERIA = fetch('data/iberia.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { IBERIA = null; throw e; });
  return IBERIA;
}
// the Islamic calendar, arithmetic (tabular): the real months began on seeing the new moon, a day or two apart
const islJd = (y, m, d) => 1948439 + (y - 1) * 354 + Math.floor((3 + 11 * y) / 30) + 29 * (m - 1) + Math.floor(m / 2) + d;
function islamDe(jd) {
  const y = Math.floor((30 * (jd - 1948440) + 10646) / 10631), m = Math.min(12, Math.floor((11 * (jd - islJd(y, 1, 1)) + 330) / 325));
  return { y: y, m: m, d: jd - islJd(y, m, 1) + 1 };
}
// the Hebrew calendar (the fixed one of Hillel II): the new year (1 of tishrí) of each year and the length of its months
function hebElapsed(y) {
  const me = Math.floor((235 * y - 234) / 19), parts = 12084 + 13753 * me, day = 29 * me + Math.floor(parts / 25920);
  return (3 * (day + 1)) % 7 < 3 ? day + 1 : day;
}
function hebNuevo(y) {
  const n0 = hebElapsed(y - 1), n1 = hebElapsed(y), n2 = hebElapsed(y + 1);
  return 347998 + n1 + (n2 - n1 === 356 ? 2 : n1 - n0 === 382 ? 1 : 0);
}
function hebreoDe(jd, I) {
  let y = fechaDe(jd).y + 3760;
  while (hebNuevo(y + 1) <= jd) y++;
  while (hebNuevo(y) > jd) y--;
  const L = hebNuevo(y + 1) - hebNuevo(y), bis = (7 * y + 1) % 19 < 7, M = I.calendario.mesesHebreo;
  const largo = [30, L % 10 === 5 ? 30 : 29, L % 10 === 3 ? 29 : 30, 29, 30].concat(bis ? [30, 29] : [29], [30, 29, 30, 29, 30, 29]);
  const nombres = bis ? M.slice(0, 5).concat(['adar I'], M.slice(6)) : M.slice(0, 6).concat(M.slice(7));
  let r = jd - hebNuevo(y), i = 0;
  while (r >= largo[i]) { r -= largo[i]; i++; }
  return { y: y, mes: nombres[i], i: i, d: r + 1, bis: bis };
}
// Easter: Julian computus until 1582, Gregorian after
function pascua(y) {
  let mo, da;
  if (y <= 1582) {
    const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
    mo = Math.floor((d + e + 114) / 31); da = ((d + e + 114) % 31) + 1;
  } else {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const hh = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - hh - k) % 7, m = Math.floor((a + 11 * hh + 22 * l) / 451);
    mo = Math.floor((hh + l - 7 * m + 114) / 31); da = ((hh + l - 7 * m + 114) % 31) + 1;
  }
  return jdn(y, mo, da);
}
const DOMINGO = 6;   // jd % 7
const domingoAntes = jd => jd - ((jd % 7) - DOMINGO + 7) % 7;   // that day if it is a Sunday
// the Christian feasts of the book (p. 19) of the liturgical year that ends in year y and of the next: [jd, name]
function fiestasCristianas(y) {
  const out = [];
  [y - 1, y, y + 1].forEach(a => {
    const E = pascua(a), ep = jdn(a, 1, 6), finNav = ep + 7 - ((ep % 7) - DOMINGO + 7) % 7;
    const adv = domingoAntes(jdn(a, 12, 24)) - 21;
    out.push([jdn(a, 1, 6), 'Aparición del Señor'], [finNav, 'Primer domingo tras la Aparición del Señor: acaba la Navidad'],
      [E - 49, 'Domingo de carnaval: días de juegos, máscaras y locura hasta la Cuaresma'], [E - 42, 'In Carnes Tollendas: empieza la Cuaresma (ayuno)'],
      [E, 'Pascua de Resurrección'], [E + 39, 'Ascensión'], [E + 49, 'Pentecostés'], [jdn(a, 6, 23), 'Víspera de san Juan: el rito de fuego'], [jdn(a, 6, 24), 'San Juan: empieza el verano'],
      [jdn(a, 8, 15), 'Asunción: la fertilidad de las cosechas'], [jdn(a, 9, 21), 'San Mateo: recaudación de las rentas'], [jdn(a, 9, 29), 'San Miguel: recaudación de las rentas'],
      [adv, 'Adviento: empieza el invierno'], [jdn(a, 12, 25), 'Navidad']);
  });
  return out.sort((p, q) => p[0] - q[0]);
}
// the time of the Christian year a day falls in, and whether its Sunday is «De Cotidiano»
function tiempoCristiano(jd) {
  const y = fechaDe(jd).y, E = pascua(y);
  const adv = domingoAntes(jdn(y, 12, 24)) - 21, ep = jdn(y, 1, 6), finNav = ep + 7 - ((ep % 7) - DOMINGO + 7) % 7;
  let t = '';
  if (jd >= adv && jd < jdn(y, 12, 25)) t = 'Adviento';
  else if (jd >= jdn(y, 12, 25) || jd <= finNav) t = 'Navidad';
  else if (jd >= E - 49 && jd < E - 42) t = 'Carnaval';
  else if (jd >= E - 42 && jd < E) t = 'Cuaresma' + (jd >= E - 7 ? ' (Semana Santa)' : '');
  else if (jd >= E && jd <= E + 49) t = 'Tiempo de Pascua';
  const cotidiano = jd % 7 === DOMINGO && !/^(Adviento|Cuaresma|Tiempo de Pascua)/.test(t) && !(jd === jdn(y, 12, 25));
  return { t: t, cotidiano: cotidiano };
}
// the Moon's longitude at a moment, from its sign ingresses (linear inside each sign: a degree or two of error)
function lunaLon(A, t) {
  const L = A.luna, i = antes(L.t, t);
  if (i < 0 || i + 1 >= L.t.length) return null;
  return 30 * ((L.s + i) % 12) + 30 * (t - L.t[i]) / (L.t[i + 1] - L.t[i]);
}
const mansionEn = (A, t) => { const g = lunaLon(A, t); return g == null ? null : Math.floor(g / (360 / 28)) % 28; };
function mansionDia(A, jd, off) {
  const t0 = (jd - J0) * 1440 - off, t1 = t0 + 1440, k = mansionEn(A, t0 + 720);
  if (k == null) return null;
  let a = t0, ka = mansionEn(A, t0);
  const cambios = [{ t: null, k: ka }];
  while (ka != null && a < t1 && cambios.length < 3) {
    const kb = mansionEn(A, t1);
    if (kb == null || kb === ka) break;
    let lo = a, hi = t1;
    while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (mansionEn(A, mid) === ka) lo = mid; else hi = mid; }
    ka = mansionEn(A, hi); cambios.push({ t: hi + off, k: ka }); a = hi;
  }
  return { k: k, tramos: cambios.filter(x => x.k != null) };
}
/* the lines of the day, for the master's screen: [[label, text]] and a note with the sources */
function iberiaDia(A, I, c, su, lugar) {
  const C = I.calendario, jd = c.jd, f = fechaDe(jd), off = lugar ? lugar.off : 0, items = [];
  const is = islamDe(jd), hb = hebreoDe(jd, I);
  items.push(['Años', 'Era hispánica ' + (f.y + 38) + ' (la de los reinos cristianos; la corona de Aragón cuenta ' + f.y + ', desde el nacimiento de Cristo) · Hiŷra: ' + is.d + ' de ' + C.mesesIslam[is.m - 1] + ' del ' + is.y +
    ' · calendario hebreo (desde la creación del mundo): ' + hb.d + ' de ' + hb.mes + ' del ' + hb.y]);
  // the feasts of that day and the time of the year
  const hoy = [], tc = tiempoCristiano(jd);
  fiestasCristianas(f.y).forEach(x => { if (x[0] === jd) hoy.push(x[1]); });
  if (is.m === 9) hoy.push('ramadān: mes del ayuno de los musulmanes (no comen, beben ni tienen relaciones durante el día)');
  if (is.m === 1 && is.d === 1) hoy.push('1 de muḥarram: año nuevo musulmán');
  if (is.m === 10 && is.d === 1) hoy.push('ʿĪd al-Fiṭr, la fiesta de la ruptura del ayuno');
  if (is.m === 12 && is.d === 10) hoy.push('ʿĪd al-aḍḥà, la fiesta del sacrificio');
  if (hb.i === 0 && hb.d === 1) hoy.push('Rosh ha-shaná, el año nuevo hebreo');
  if (hb.i === 0 && hb.d >= 2 && hb.d <= 9) hoy.push('yamim noraím, los días de arrepentimiento');
  if (hb.i === 0 && hb.d === 10) hoy.push('Yom Kippur, el día de la expiación: ayuno riguroso y nada de trabajo');
  const tiempo = [tc.t, tc.cotidiano ? 'domingo De Cotidiano' : ''].filter(Boolean).join('; ');
  items.push(['Fiestas', (hoy.length ? hoy.join(' · ') : 'Ninguna de las del libro') + (tiempo ? '. Tiempo: ' + tiempo : '') + '.']);
  // the next ones (the Christian ones, and the great dates of the other two faiths), in the next 60 days
  const prox = fiestasCristianas(f.y).filter(x => x[0] > jd && x[0] <= jd + 60).map(x => [x[0], x[1].split(':')[0]]);
  for (let d = jd + 1; d <= jd + 60; d++) {
    const i2 = islamDe(d), h2 = hebreoDe(d, I);
    if (i2.m === 9 && i2.d === 1) prox.push([d, 'empieza el ramadān']);
    if (i2.m === 10 && i2.d === 1) prox.push([d, 'ʿĪd al-Fiṭr']);
    if (i2.m === 12 && i2.d === 10) prox.push([d, 'ʿĪd al-aḍḥà']);
    if (i2.m === 1 && i2.d === 1) prox.push([d, 'año nuevo musulmán']);
    if (h2.i === 0 && h2.d === 1) prox.push([d, 'Rosh ha-shaná']);
    if (h2.i === 0 && h2.d === 10) prox.push([d, 'Yom Kippur']);
  }
  prox.sort((p, q) => p[0] - q[0]);
  if (prox.length) items.push(['Próximas', prox.slice(0, 5).map(x => { const g = fechaDe(x[0]); return x[1] + ' (' + g.d + ' de ' + MESES[g.m - 1] + ')'; }).join(' · ')]);
  // the five prayers, from the sunrise and the sunset of the place
  if (su && su.horas) {
    const H = su.horas, sale = minutos(H.sale), pone = minutos(H.pone), hd = Number(H.hd);
    if (sale != null && pone != null) {
      const t = [sale, (sale + pone) / 2, sale + 9 * hd, pone, pone + 90];
      const cu = ['antes de las ' + H.sale, 'hacia las ' + h24(t[1]), 'hacia las ' + h24(t[2]), 'tras las ' + H.pone, 'hacia las ' + h24(t[4])];
      items.push(['Oraciones', C.oraciones.map((o, i) => o[0] + ' ' + cu[i]).join(' · ') +
        ' (desde la salida y la puesta del Sol en ' + (lugar ? lugar.n : 'Arazas') + ').']);
    }
  }
  // the Christian fairs, in summer (their main activity)
  if (f.m >= 6 && f.m <= 9) {
    const fe = C.ferias.filter(x => f.y >= x[2] && (x[3] == null || f.y <= x[3]) && (x[4] == null || x[4] === f.m));
    if (fe.length) items.push(['Ferias', 'En verano, las ferias cristianas: ' + fe.map(x => x[0] + ', ' + x[1]).join('; ') + '.']);
  }
  // the Moon's mansion (the astral sorcery of Córdoba)
  const ma = A ? mansionDia(A, jd, off) : null;
  if (ma) {
    // the day by stretches: «Arrexhe (la 28.ª, en Piscis) hasta las 09:22; desde entonces, Alnath (la 1.ª, en Aries)»
    const M = I.mansiones, T = ma.tramos, nom = k => M[k][0] + ' (la ' + (k + 1) + '.ª, en ' + M[k][1] + ')';
    const txt = T.length === 1 ? nom(T[0].k) + ' todo el día' : T.map((x, i) => (i ? 'desde las ' + h24(x.t) + ', ' : '') + nom(x.k) + (i + 1 < T.length ? ' hasta las ' + h24(T[i + 1].t) : '')).join('; ');
    // the astral spells of each one (El Tribunal de Iberia, p. 286): «Conjuros de al-Qurṭubī en Arrexhe: …. En Alnath: …»
    const conj = T.map((x, i) => {
      const n = M[x.k][0], L = I.conjuros.filter(q => q[3].includes(n)).map(q => q[0] + ' (' + q[1] + ' ' + q[2] + ')');
      return (i ? 'En ' : 'Conjuros de al-Qurṭubī en ') + n + ': ' + (L.length ? L.join('; ') : 'ninguno') + '.';
    });
    items.push(['Mansión de la Luna', txt + '. ' + conj.join(' ')]);
  }
  return { items: items, nota: 'Del libro El Tribunal de Iberia (era hispánica y calendarios, pp. 12 y 19; oraciones, p. 13; ferias, p. 59; mansiones de la Luna, pp. 281-286). La Hiŷra va con el calendario tabular: el real empezaba cada mes al ver la luna nueva, así que puede variar un día o dos. Las oraciones son aproximadas, desde la salida y la puesta del Sol; la mansión, desde la Luna en los signos.' };
}

export { cargarAstro, cargarIberia, cielo, coordsDe, coordsTxt, cuando, fechaDe, fechaError, hora, iberiaDia, jdn, lugarDe, MESES, sucesos };
