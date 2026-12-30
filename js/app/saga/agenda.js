/* El calendario de partidas (#agenda): la próxima, en la vida real y en el juego, quién viene y los dos meses.
   sesiones/{id} {n, real: 'AAAA-MM-DDTHH:MM' (hora de España), dura (horas), juego: {y, m, d} | null, lugar, nota, par (partida
   preparada; los jugadores no la reciben), estado: 'prevista' | 'jugada' | 'anulada'}: las escribe el máster.
   asistencia/{sesion}--{cuenta} {r: 'si' | 'no' | 'quiza'}: cada uno la suya; el servidor pone «quien». */
import { h } from '../base.js';
import { page } from '../views.js';
import { fechaError, jdn, MESES } from '../astro.js';
import { S, SEASONS } from './state.js';
import { dbWrite, falta, field, inp, localPut, openModal, sagaCrumbs, sel, stamp, statusNote } from './core.js';
import { curSeason, newId, sname } from './rules.js';

const ZONA = 'Europe/Madrid';
const DURA = 4;   // hours, when none is said
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];   // jdn % 7: 0 = lunes
const RESP = [['si', '✓', 'Voy'], ['quiza', '?', 'Quizá'], ['no', '✕', 'No puedo']];
const ESTADO_TXT = { prevista: 'Sin marcar', jugada: 'Jugada', anulada: 'Anulada' };
// the month on show in each calendar (null: the next game's) and whether the past ones are unfolded: they survive a redraw
const VER = { real: null, juego: null, antes: false };

const mayus = s => s.replace(/^./, c => c.toUpperCase());
const dos = n => String(n).padStart(2, '0');
const W = () => window.EM_WEB || {};
const master = () => S.owner === true && !!S.db;

/* ---------- dates. Real ones: the time on the clock in Spain, without zone */
let fmtZona = null;
function enEspana(t) {
  if (!fmtZona) fmtZona = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const o = {};
  fmtZona.formatToParts(new Date(t)).forEach(p => { o[p.type] = Number(p.value); });
  return { y: o.year, m: o.month, d: o.day, h: o.hour % 24, mi: o.minute };
}
function partes(real) {
  const x = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(String(real || ''));
  return x ? { y: +x[1], m: +x[2], d: +x[3], h: +x[4], mi: +x[5] } : null;
}
const comoUtc = p => Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi);
const texto = p => p.y + '-' + dos(p.m) + '-' + dos(p.d) + 'T' + dos(p.h) + ':' + dos(p.mi);
// the moment that clock time is (tried twice: the offset changes the last Sundays of March and October)
function instante(p) {
  const u = comoUtc(p), off = t => comoUtc(enEspana(t)) - t;
  return u - off(u - off(u));
}
const unaSemanaDespues = real => { const p = partes(real), d = new Date(comoUtc(p) + 7 * 864e5); return d.toISOString().slice(0, 16); };
const diaSemana = (y, m, d) => DIAS[jdn(y, m, d) % 7];
const hora = p => dos(p.h) + ':' + dos(p.mi);
const fechaTxt = p => mayus(diaSemana(p.y, p.m, p.d)) + ', ' + p.d + ' de ' + MESES[p.m - 1];
// days from today (in Spain) to that day
function faltan(p) {
  const t = enEspana(Date.now());
  return Math.round((Date.UTC(p.y, p.m - 1, p.d) - Date.UTC(t.y, t.m - 1, t.d)) / 864e5);
}
const faltanTxt = n => (n < 0 ? '' : n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : 'Faltan ' + n + ' días');
// for someone whose browser is elsewhere: their own time
function miHora(p) {
  const d = new Date(instante(p));
  const l = { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), mi: d.getMinutes() };
  if (comoUtc(l) === comoUtc(p)) return '';
  return '(' + (l.d !== p.d ? l.d + ' de ' + MESES[l.m - 1] + ', ' : '') + hora(l) + ' tu hora)';
}

/* ---------- the game's dates (Julian, astro.js). Each season, three months; winter runs into the next year */
const estDe = m => (m >= 3 && m <= 5 ? 1 : m >= 6 && m <= 8 ? 2 : m >= 9 && m <= 11 ? 3 : 4);
const enEstacion = (y, m, a, e) => estDe(m) === e && (m <= 2 ? y - 1 : y) === a;
const inicioEstacion = () => { const [a, e] = curSeason(); return { y: a, m: e * 3, d: 1 }; };
const juegoDe = s => { const j = s && s.juego; return j && !fechaError(Number(j.y), Number(j.m), Number(j.d)) ? { y: Number(j.y), m: Number(j.m), d: Number(j.d) } : null; };
const juegoTxt = j => j.d + ' de ' + MESES[j.m - 1] + ' de ' + j.y;
// a finished game: its game prepared (only the master has it) or one of its own marked as played
const terminada = id => !!(id && S.par && S.par[id] && S.par[id].estado === 'terminada');

/* ---------- the sessions */
const sesiones = () => Object.entries(S.ses || {}).map(([id, x]) => Object.assign({}, x, { _id: id, _p: partes(x && x.real) }))
  .filter(s => s._p).sort((a, b) => comoUtc(a._p) - comoUtc(b._p));
const pendiente = s => (s.estado || 'prevista') === 'prevista' && instante(s._p) + (Number(s.dura) || DURA) * 36e5 > Date.now();
/* the next game planned (the one being played still counts), or null */
function proximaPartida() { return sesiones().find(pendiente) || null; }

/* ---------- the .ics: Spain's time, with its zone and its two changes a year */
const VTIMEZONE = ['BEGIN:VTIMEZONE', 'TZID:' + ZONA,
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE'];
const icsTxt = v => String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsFecha = p => texto(p).replace(/[-:]/g, '') + '00';
// lines of 75 bytes at most, without splitting a letter
function pliega(linea) {
  const enc = new TextEncoder();
  let out = '', n = 0;
  for (const c of linea) {
    const b = enc.encode(c).length;
    if (n + b > 74) { out += '\r\n '; n = 1; }
    out += c; n += b;
  }
  return out;
}
function icsDe(s) {
  const p = partes(s.real), fin = enEspana(instante(p) + (Number(s.dura) || DURA) * 36e5), j = juegoDe(s);
  const desc = [j ? 'En el juego: ' + juegoTxt(j) : '', s.nota || ''].filter(Boolean).join('\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Europa Mitica//Calendario//ES', 'CALSCALE:GREGORIAN'].concat(VTIMEZONE, ['BEGIN:VEVENT',
    'UID:' + s._id + '@europa-mitica', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d{3}/g, ''),
    'DTSTART;TZID=' + ZONA + ':' + icsFecha(p), 'DTEND;TZID=' + ZONA + ':' + icsFecha(fin),
    'SUMMARY:' + icsTxt(s.n || 'Partida'), s.lugar ? 'LOCATION:' + icsTxt(s.lugar) : '', desc ? 'DESCRIPTION:' + icsTxt(desc) : '',
    'END:VEVENT', 'END:VCALENDAR']).filter(Boolean).map(pliega).join('\r\n') + '\r\n';
}
function bajaIcs(s) {
  const url = URL.createObjectURL(new Blob([icsDe(s)], { type: 'text/calendar;charset=utf-8' }));
  const a = h('a', { href: url, download: 'partida-' + s.real.slice(0, 10) + '.ics' });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ---------- who comes */
let MIEMBROS = null, pedidos = 0;
function pideMiembros() {
  if (MIEMBROS && Date.now() - pedidos < 60000) return Promise.resolve(MIEMBROS);
  if (!W().api) return Promise.resolve([]);
  return W().api('miembros').then(r => { pedidos = Date.now(); return (MIEMBROS = r.miembros || []); }, () => MIEMBROS || []);
}
const soyYo = m => !!W().user && m.usuario === W().user.usuario;
function respuestaDe(sid, m) {
  const A = S.asi || {}, mia = sid + '--' + S.uid;
  if (soyYo(m)) return (A[mia] || {}).r || '';
  const k = Object.keys(A).find(x => x !== mia && x.startsWith(sid + '--') && ((m.id && x === sid + '--' + m.id) || A[x].quien === m.nombre || A[x].quien === m.usuario));
  return k ? A[k].r : '';
}
async function responde(sid, r) {
  const k = sid + '--' + S.uid, datos = { r: r };
  const ok = await dbWrite(() => S.db.doc('asistencia/' + k).set(datos), null);
  if (ok) localPut('asi', k, Object.assign({ quien: (W().user && W().user.nombre) || '' }, datos));
  return ok;
}
function cara(m) {
  return h('span', { class: 'ag-cara', 'aria-hidden': 'true' }, m.avatar ? h('img', { src: m.avatar, alt: '' }) : String(m.nombre || m.usuario || '?').trim().slice(0, 1).toUpperCase());
}
// the faces with their answer and, while the game is to come, my three buttons; it draws itself again after answering
function asisten(s) {
  const caja = h('div', { class: 'ag-asis' });
  const pinta = () => {
    const L = MIEMBROS || [], mia = ((S.asi || {})[s._id + '--' + S.uid] || {}).r || '';
    const van = L.filter(m => respuestaDe(s._id, m) === 'si').length;
    caja.replaceChildren(...[
      L.length ? h('ul', { class: 'ag-gente', 'aria-label': 'Quién viene: ' + van + ' de ' + L.length }, L.map(m => {
        const r = respuestaDe(s._id, m), x = RESP.find(v => v[0] === r);
        return h('li', { class: 'ag-p' + (r ? ' r-' + r : ''), title: (m.nombre || m.usuario) + ': ' + (x ? x[2] : 'sin responder') }, [cara(m),
          h('span', { class: 'ag-marca', 'aria-hidden': 'true', text: x ? x[1] : '·' }), h('span', { class: 'ag-nom', text: m.nombre || m.usuario }),
          h('span', { class: 'sr', text: x ? x[2] : 'sin responder' })]);
      })) : null,
      pendiente(s) && S.db && S.uid ? h('div', { class: 'ag-voy', role: 'group', 'aria-label': 'Tu respuesta' }, RESP.map(([v, ico, t]) =>
        h('button', { type: 'button', class: 'ag-r r-' + v, 'aria-pressed': mia === v ? 'true' : 'false', onclick: async () => { if (await responde(s._id, v)) pinta(); } }, ico + ' ' + t))) : null
    ].filter(Boolean));
  };
  pinta();
  pideMiembros().then(pinta);
  return caja;
}

/* ---------- a session, in full: the big card of the next one and the window of any other */
function ficha(s, alEditar) {
  const p = s._p, j = juegoDe(s), falt = pendiente(s) ? faltanTxt(faltan(p)) || 'Hoy' : '';
  const acc = h('div', { class: 'ag-acc' }, [
    s.estado !== 'anulada' && pendiente(s) ? h('button', { type: 'button', class: 'btn ghost', onclick: () => bajaIcs(s) }, 'Añadir a mi calendario') : null,
    master() ? h('button', { type: 'button', class: 'lnk', onclick: () => alEditar(s) }, 'Editar') : null,
    master() && (s.estado || 'prevista') === 'prevista' && instante(p) <= Date.now() ? h('button', { type: 'button', class: 'btn', onclick: () => jugada(s) }, 'Marcar como jugada') : null]);
  const mh = miHora(p);
  return h('div', { class: 'ag-ficha' }, [
    h('div', { class: 'ag-fechas' }, [
      h('div', { class: 'ag-f real' }, [h('span', { class: 'ag-k', text: 'En la vida real' }), h('span', { class: 'ag-sem', text: mayus(diaSemana(p.y, p.m, p.d)) }),
        h('b', { class: 'ag-num', text: String(p.d) }), h('span', { class: 'ag-mm', text: mayus(MESES[p.m - 1]) + (p.y !== enEspana(Date.now()).y ? ' de ' + p.y : '') }),
        h('span', { class: 'ag-h', text: hora(p) }), mh ? h('span', { class: 'ag-mh', text: mh }) : null,
        falt ? h('span', { class: 'ag-faltan', text: falt }) : h('span', { class: 'ag-est', text: ESTADO_TXT[s.estado || 'prevista'] })]),
      j ? h('div', { class: 'ag-f juego est-' + estDe(j.m) }, [h('span', { class: 'ag-k', text: 'En el juego' }), h('span', { class: 'ag-sem', text: mayus(diaSemana(j.y, j.m, j.d)) }),
        h('b', { class: 'ag-num', text: String(j.d) }), h('span', { class: 'ag-mm', text: mayus(MESES[j.m - 1]) }), h('span', { class: 'ag-h', text: String(j.y) }),
        h('span', { class: 'ag-faltan', text: SEASONS[estDe(j.m) - 1] })])
        : h('div', { class: 'ag-f juego' }, [h('span', { class: 'ag-k', text: 'En el juego' }), h('span', { class: 'ag-sem', text: 'Sin fecha' })])]),
    h('h2', { class: 'ag-t' + (s.estado === 'anulada' ? ' anulada' : ''), text: s.n || 'Partida' }),
    s.lugar ? h('p', { class: 'ag-lugar', text: '⌖ ' + s.lugar }) : null,
    s.nota ? h('p', { class: 'ag-nota', text: s.nota }) : null,
    s.estado === 'anulada' ? null : asisten(s),
    acc.childNodes.length ? acc : null]);
}
// the window of the games of a day, or of one of the past ones
function abre(lista, titulo) {
  let close = () => {};
  const editar = s => { close(); edita(s); };
  close = openModal(titulo, lista.map(s => ficha(s, editar)), [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* ---------- the master's writes */
async function guarda(id, s, msg, nueva) {
  const o = Object.assign({}, s);
  delete o._id; delete o._p;
  stamp(o, nueva);
  const ok = await dbWrite(() => S.db.doc('sesiones/' + id).set(o), msg);
  if (ok) localPut('ses', id, o);
  return ok;
}
// played: the next one is proposed, a week later at the same time
async function jugada(s) {
  document.querySelectorAll('.modal .x').forEach(x => x.click());
  if (!await guarda(s._id, Object.assign({}, s, { estado: 'jugada' }), 'Marcada como jugada')) return;
  if (!sesiones().some(pendiente)) edita(null, { real: unaSemanaDespues(s.real), dura: s.dura, lugar: s.lugar });
}
function edita(s, base) {
  const nueva = !s, x = Object.assign({ dura: DURA, estado: 'prevista' }, base, s);
  let real = x.real || (() => { const t = enEspana(Date.now() + 7 * 864e5); return texto(Object.assign(t, { h: 18, mi: 0 })); })();
  const j0 = nueva ? inicioEstacion() : juegoDe(x);
  const d = { n: x.n || '', dura: x.dura || DURA, lugar: x.lugar || '', nota: x.nota || '', par: x.par || '' };
  let tocado = false;
  const nIn = inp(d.n, v => { d.n = v; tocado = true; }, { maxlength: '90', placeholder: 'Partida' });
  const realIn = inp(real, v => { real = v; tocado = true; }, { type: 'datetime-local' });
  const duraIn = inp(d.dura, v => { d.dura = v; tocado = true; }, { type: 'number', min: '0.5', max: '48', step: '0.5', inputmode: 'decimal' });
  const dIn = inp(j0 ? j0.d : '', () => { tocado = true; }, { type: 'number', min: '1', max: '31', inputmode: 'numeric', 'aria-label': 'Día' });
  const mIn = sel([['', '—']].concat(MESES.map((m, i) => [i + 1, mayus(m)])), j0 ? j0.m : '', () => { tocado = true; }, { 'aria-label': 'Mes' });
  const yIn = inp(j0 ? j0.y : '', () => { tocado = true; }, { type: 'number', min: '900', max: '1600', inputmode: 'numeric', 'aria-label': 'Año' });
  const juego = h('div', { class: 'ag-juego-f', role: 'group', 'aria-label': 'Día en el juego' }, [dIn, mIn, yIn]);
  // the finished games are not offered; the one this session already had stays at the end, to be kept as it is
  const pars = Object.entries(S.par || {}).filter(([id]) => !terminada(id)).map(([id, p]) => [id, (p && p.n) || 'Sin título']).sort((a, b) => a[1].localeCompare(b[1], 'es'));
  const hecha = terminada(d.par);
  if (hecha) pars.push([d.par, (S.par[d.par].n || 'Sin título') + ' (terminada)']);
  const parIn = pars.length ? sel([['', 'Ninguna']].concat(pars), d.par, v => {
    d.par = v; tocado = true;
    const p = S.par[v];
    if (!p) return;
    if (!d.n) { d.n = nIn.value = p.n || ''; }
    if (p.fecha && p.fecha.y) { dIn.value = p.fecha.d; mIn.value = String(p.fecha.m); yIn.value = p.fecha.y; }
  }) : null;
  if (parIn && hecha) parIn.options[parIn.options.length - 1].disabled = true;
  const lugarIn = inp(d.lugar, v => { d.lugar = v; tocado = true; }, { maxlength: '90' });
  const notaIn = h('textarea', { rows: '2', maxlength: '500', oninput: e => { d.nota = e.target.value; tocado = true; } });
  notaIn.value = d.nota;
  const ok = h('button', { type: 'button', class: 'btn' }, nueva ? 'Añadir' : 'Guardar');
  const estado = (e, t) => h('button', { type: 'button', class: 'btn ' + (e === 'anulada' ? 'danger' : 'ghost'), onclick: async () => { if (await guarda(s._id, Object.assign({}, s, { estado: e }), t)) { close(); if (e === 'jugada' && !sesiones().some(pendiente)) edita(null, { real: unaSemanaDespues(s.real), dura: s.dura, lugar: s.lugar }); } } },
    e === 'anulada' ? 'Anular' : e === 'jugada' ? 'Jugada' : 'Recuperar');
  const close = openModal(nueva ? 'Añadir partida' : 'Editar partida', [
    field('Título', nIn),
    h('div', { class: 'fld-row' }, [field('Fecha y hora (España)', realIn, null, 'req'), field('Horas', duraIn)]),
    h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Día en el juego' }), juego]),
    field('Lugar', lugarIn), field('Nota', notaIn), parIn ? field('Partida preparada', parIn) : null].filter(Boolean),
  [ok].concat(nueva ? [] : [(s.estado || 'prevista') === 'prevista' ? estado('jugada', 'Marcada como jugada') : estado('prevista', 'Recuperada'),
    s.estado === 'anulada' ? null : estado('anulada', 'Anulada')].filter(Boolean)), () => (tocado ? 'No has guardado los cambios de la partida.' : ''));
  ok.addEventListener('click', async () => {
    const p = partes(realIn.value);
    if (!p) return falta(realIn, 'Pon la fecha y la hora.');
    if (comoUtc(enEspana(instante(p))) !== comoUtc(p)) return falta(realIn, 'Esa hora no existe: ese día se adelanta el reloj.');
    let j = null;
    if (dIn.value || mIn.value || yIn.value) {
      j = { y: Number(yIn.value), m: Number(mIn.value), d: Number(dIn.value) };
      const mal = fechaError(j.y, j.m, j.d);
      if (mal) return falta(juego, mal);
    }
    const o = Object.assign({}, s, { n: d.n.trim() || 'Partida', real: texto(p), dura: Number(d.dura) > 0 ? Number(d.dura) : DURA, juego: j, lugar: d.lugar.trim(), nota: d.nota.trim(), estado: x.estado });
    if (d.par) o.par = d.par; else delete o.par;
    ok.disabled = true;
    if (await guarda(nueva ? newId('sesion') : s._id, o, nueva ? 'Partida añadida' : 'Partida guardada', nueva)) close();
    else ok.disabled = false;
  });
}

/* ---------- a month, in the real world or in the game */
const acabada = s => s.estado === 'jugada' || terminada(s.par);
function mes(tipo, L, prox) {
  const juego = tipo === 'juego';
  const fechaS = s => (juego ? juegoDe(s) : s._p);
  const hoy = juego ? null : enEspana(Date.now()), [a, e] = curSeason();
  const inicial = () => { const f = prox && fechaS(prox); return f ? { y: f.y, m: f.m } : juego ? { y: a, m: e * 3 } : { y: hoy.y, m: hoy.m }; };
  const caja = h('section', { class: 'ag-mes' + (juego ? ' juego' : '') });
  const pinta = () => {
    const { y, m } = VER[tipo] || inicial();
    const mover = k => { let mm = m + k, yy = y; if (mm < 1) { mm = 12; yy--; } if (mm > 12) { mm = 1; yy++; } if (juego && (yy < 900 || yy > 1600)) return; VER[tipo] = { y: yy, m: mm }; pinta(); caja.querySelector(k < 0 ? '.ag-ant' : '.ag-sig').focus(); };
    const rej = h('div', { class: 'ag-rej' }, DIAS.map(x => h('span', { class: 'ag-ds', 'aria-hidden': 'true', text: x.slice(0, 2) })));
    let primero = true;
    for (let d = 1; d <= 31; d++) {
      // (the game's calendar is Julian, with the days that never were; the real one, Gregorian)
      if (juego ? fechaError(y, m, d) : d > new Date(Date.UTC(y, m, 0)).getUTCDate()) continue;
      const col = juego ? jdn(y, m, d) % 7 : (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
      const aqui = L.filter(s => { const f = s.estado !== 'anulada' && fechaS(s); return f && f.y === y && f.m === m && f.d === d; });
      const vivas = aqui.filter(s => !acabada(s));   // only these open from the day
      const esHoy = !juego && hoy.y === y && hoy.m === m && hoy.d === d;
      const cls = 'ag-d' + (esHoy ? ' hoy' : '') + (juego && enEstacion(y, m, a, e) ? ' actual' : '') + (aqui.length ? (vivas.some(pendiente) ? ' sesion' : ' sesion pasada') : '');
      const style = primero ? 'grid-column-start:' + (col + 1) : null;
      primero = false;
      const et = d + ' de ' + MESES[m - 1] + (esHoy ? ', hoy' : '') + (aqui.length ? ': ' + aqui.map(s => s.n || 'Partida').join(', ') : '');
      rej.appendChild(vivas.length ? h('button', { type: 'button', class: cls, style: style, title: et, 'aria-label': et, onclick: () => abre(vivas, d + ' de ' + MESES[m - 1]) }, String(d))
        : h('span', { class: cls, style: style, title: aqui.length ? et : null, text: String(d) }));
    }
    const ini = inicial();
    caja.className = 'ag-mes' + (juego ? ' juego est-' + estDe(m) : '');
    caja.replaceChildren(h('h3', { class: 'ag-k', text: juego ? 'En el juego' : 'En la vida real' }),
      h('div', { class: 'ag-cab' }, [h('button', { type: 'button', class: 'ag-fl ag-ant', 'aria-label': 'Mes anterior', onclick: () => mover(-1) }, '‹'),
        h('b', { text: mayus(MESES[m - 1]) + ' ' + y }),
        h('button', { type: 'button', class: 'ag-fl ag-sig', 'aria-label': 'Mes siguiente', onclick: () => mover(1) }, '›')]),
      rej,
      h('div', { class: 'ag-pie' }, [juego ? h('span', { class: 'ag-ahora', text: 'La saga está en ' + sname(a, e) }) : null,
        y !== ini.y || m !== ini.m ? h('button', { type: 'button', class: 'lnk', onclick: () => { VER[tipo] = null; pinta(); } }, 'Volver') : null]));
  };
  pinta();
  return caja;
}

/* ---------- the page */
function viewAgenda() {
  page.innerHTML = '';
  page.appendChild(sagaCrumbs([['Calendario', null]]));
  page.appendChild(h('h1', { class: 'doc-title', text: 'Calendario' }));
  document.title = 'Calendario — Europa Mítica';
  const nota = statusNote();
  if (nota) page.appendChild(nota);
  if (S.status === 'off' || S.status === 'revoked') return;
  const L = sesiones(), prox = L.find(pendiente) || null;
  if (master()) page.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => edita(null) }, 'Añadir partida')]));
  page.appendChild(prox ? h('section', { class: 'ag-prox', 'aria-label': 'Próxima partida' }, [h('p', { class: 'ag-kick', text: 'Próxima partida' }), ficha(prox, edita)])
    : h('p', { class: 'note', text: 'No hay ninguna partida prevista.' }));
  page.appendChild(h('div', { class: 'ag-meses' }, [mes('real', L, prox), mes('juego', L, prox)]));
  // the others to come, and the past ones, folded
  const fila = s => h('li', null, h('button', { type: 'button', class: 'ag-fila' + (s.estado === 'anulada' ? ' anulada' : ''), onclick: () => abre([s], s.n || 'Partida') }, [
    h('span', { class: 'ag-fd', text: s._p.d + ' ' + MESES[s._p.m - 1].slice(0, 3) + ' ' + s._p.y }), h('span', { class: 'ag-fn', text: s.n || 'Partida' }),
    h('span', { class: 'ag-fe', text: pendiente(s) ? hora(s._p) : ESTADO_TXT[s.estado || 'prevista'] })]));
  const luego = L.filter(s => s !== prox && (pendiente(s) || (s.estado === 'anulada' && instante(s._p) > Date.now())));
  if (luego.length) page.appendChild(h('section', { class: 'ag-lista' }, [h('h3', { class: 'ag-k', text: 'Después' }), h('ul', null, luego.map(fila))]));
  const antes = L.filter(s => s !== prox && !luego.includes(s)).reverse();
  if (antes.length) {
    const det = h('details', { class: 'ag-lista', open: VER.antes ? true : null, ontoggle: () => { VER.antes = det.open; } },
      [h('summary', { text: 'Partidas anteriores (' + antes.length + ')' }), h('ul', null, antes.map(fila))]);
    page.appendChild(det);
  }
}

/* ---------- the small block of the saga's cover and of the presentation: null when there is no game to come.
   sinEnlace: not a link (on the screen the players watch) */
function tarjetaProxima(sinEnlace) {
  const s = proximaPartida();
  if (!s) return null;
  const p = s._p, j = juegoDe(s), mh = miHora(p);
  return h(sinEnlace ? 'div' : 'a', { class: 'ag-mini', href: sinEnlace ? null : '#agenda' }, [
    h('span', { class: 'ag-mini-d' }, [h('b', { text: String(p.d) }), h('span', { text: MESES[p.m - 1].slice(0, 3) })]),
    h('span', { class: 'ag-mini-t' }, [h('span', { class: 'ag-k', text: 'Próxima partida · ' + faltanTxt(Math.max(0, faltan(p))).toLowerCase() }), h('b', { text: s.n || 'Partida' }),
      h('span', { text: [fechaTxt(p).split(',')[0] + ' ' + hora(p) + (mh ? ' ' + mh : ''), s.lugar].filter(Boolean).join(' · ') })]),
    j ? h('span', { class: 'ag-mini-j est-' + estDe(j.m) }, [h('span', { class: 'ag-k', text: 'En el juego' }), h('span', { text: juegoTxt(j) })]) : null]);
}

export { icsDe, proximaPartida, tarjetaProxima, viewAgenda };
