/* Cuándo se agota un hechizo formulaico lanzado en una partida (efectosmagicos.js). El día de lanzamiento es el de la partida en curso
   (partidas/{id} → fecha) y el de hoy, el de la partida en curso ahora (o, sin ninguna, el de la partida donde se lanzó): al «Pasar días»
   en la partida, el hechizo se va agotando. Duraciones de ArM5 (pág. 112):
   - Momentánea: no dura; Concentración y Diámetro: minutos, se agotan al pasar el día; Solar: hasta el siguiente orto u ocaso (un día).
   - Lunar: hasta que pasan la siguiente luna nueva y la siguiente llena (fases medias de la luna).
   - Anual: hasta el amanecer del cuarto equinoccio o solsticio después del lanzamiento (21 de marzo, junio, septiembre y diciembre,
     los mismos días con los que la web cambia de estación).
   - Anillo y las demás: no se agotan con los días (hasta que se rompa el anillo, o lo que diga el hechizo): se quitan a mano. */
import { fechaDe, jdn } from '../astro.js';
import { S, tkey } from './state.js';

const MES_LUNAR = 29.530588861, LUNA_NUEVA = 2451550.09766;   // a mean new moon (6-1-2000), in Julian days

// the kind of a duration, from the text of the spell («Solar», «Sun», «Luna», «Diám»…)
function tipoDur(d) {
  const t = tkey(d || '');
  if (!t) return 'otra';
  if (/^mom/.test(t)) return 'mom';
  if (/^conc/.test(t)) return 'conc';
  if (/^(diam|diameter)/.test(t)) return 'diam';
  if (/^(sol|sun)/.test(t)) return 'sol';
  if (/^(anillo|ring|circ)/.test(t)) return 'anillo';
  if (/^(luna|moon)/.test(t)) return 'luna';
  if (/^(ano|anual|year)/.test(t)) return 'anual';
  return 'otra';
}
const TIPO_TXT = { mom: 'Momentánea', conc: 'Concentración', diam: 'Diámetro', sol: 'Solar', anillo: 'Anillo', luna: 'Lunar', anual: 'Anual', otra: '' };

const jdDe = f => (f && f.y ? jdn(Number(f.y), Number(f.m), Number(f.d)) : null);
const fechaTxtCorta = jd => { const f = fechaDe(jd); return f.d + '/' + f.m + '/' + f.y; };

// the game in course, and the day it has reached
function partidaEnCurso() {
  const id = S.estado && S.estado.enCurso && S.estado.enCurso.par, p = id && S.par && S.par[id];
  return p ? Object.assign({ _id: id }, p) : null;
}
const diaDePartida = p => (p ? p.fecha || p.inicio || null : null);
// today, for a spell: the day of the game in course; without one, the day reached by the game where it was cast; or the day it was cast
function hoyDe(x) {
  const p = partidaEnCurso();
  return jdDe(diaDePartida(p)) || jdDe(diaDePartida(x && x.par && S.par && S.par[x.par])) || jdDe(x && x.fecha);
}

// the day it ends (when it is reached, the spell is spent), or null when the days do not end it
function finDe(tipo, ini) {
  if (ini == null) return null;
  if (tipo === 'mom') return ini;
  if (tipo === 'conc' || tipo === 'diam' || tipo === 'sol') return ini + 1;
  if (tipo === 'luna') {
    const k = (ini + 0.5 - LUNA_NUEVA) / MES_LUNAR;    // noon of the day it is cast
    const nueva = LUNA_NUEVA + Math.ceil(k) * MES_LUNAR, llena = LUNA_NUEVA + (Math.ceil(k - 0.5) + 0.5) * MES_LUNAR;
    return Math.ceil(Math.max(nueva, llena) - 0.5);
  }
  if (tipo === 'anual') {
    const y = fechaDe(ini).y, out = [];
    [y, y + 1, y + 2].forEach(a => [3, 6, 9, 12].forEach(m => { const j = jdn(a, m, 21); if (j > ini) out.push(j); }));
    return out[3];
  }
  return null;
}

/* how a formulaic spell stands: { tipo, ini, fin, hoy, total, quedan, agotado, txt } */
function estadoHechizo(x) {
  const tipo = tipoDur(x && x.dur), ini = jdDe(x && x.fecha), fin = finDe(tipo, ini), hoy = hoyDe(x);
  const r = { tipo: tipo, ini: ini, fin: fin, hoy: hoy, total: fin != null && ini != null ? Math.max(1, fin - ini) : null, quedan: null, agotado: false, txt: '' };
  if (fin == null || hoy == null) { r.txt = tipo === 'anillo' ? 'Dura hasta que salga del anillo o se rompa: se quita a mano.' : 'Los días no lo agotan: se quita a mano.'; return r; }
  r.quedan = fin - hoy;
  r.agotado = r.quedan <= 0;
  if (r.agotado) r.txt = tipo === 'mom' ? 'Momentáneo: no dura.' : 'Agotado el ' + fechaTxtCorta(fin) + '.';
  else if (tipo === 'conc' || tipo === 'diam') r.txt = 'Dura unos minutos: se agota al pasar el día.';
  else if (tipo === 'sol') r.txt = 'Hasta el siguiente orto u ocaso: se agota al pasar el día.';
  else r.txt = (r.quedan === 1 ? 'Queda 1 día' : 'Quedan ' + r.quedan + ' días') + ' (se agota el ' + fechaTxtCorta(fin) + (tipo === 'luna' ? ', pasadas la luna nueva y la llena' : ', con el cuarto equinoccio o solsticio') + ').';
  return r;
}
const agotado = x => !!(x && x.clase === 'formulaico' && estadoHechizo(x).agotado);

export { agotado, diaDePartida, estadoHechizo, partidaEnCurso, tipoDur, TIPO_TXT };
