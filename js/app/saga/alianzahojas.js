/* Las hojas de la ficha de la alianza (saga/alianza.js), como las de la «Ficha de Arazas»: Habitantes, Aura, Finanzas y
   Tesorería, con las reglas de «Alianzas»:
   - Habitantes (sección 4): el censo por grupos, los puntos de habitante de cada uno (según el tipo y la estación de la
     alianza), los sirvientes y transportistas que hacen falta y la Lealtad Predominante (sección 3: la Lealtad Base por
     el Don del concilio, la Familiaridad, los modificadores y la tabla de avance).
   - Aura: su nivel (el de la saga), su área, la regio y su historia año a año.
   - Finanzas (sección 5): las fuentes de ingresos, los gastos anuales calculados con los puntos de habitantes, de
     laboratorio y de armas y armaduras, el ahorro de costes y el balance.
   - Tesorería: los movimientos de antes de la web (los del archivo) y los que se apuntan en la web, con el saldo.
   - Vis: la reserva por Arte (la del archivo, si la saga lo tiene, y los movimientos de la web), el vis de la saga (lo elige el
     máster en «Opciones»), las fuentes de vis de Finanzas y todos los movimientos.
   Todo va en saga/estado → ficha (hab, aura, fin, tes). «Generar» lo rellena a partir de la creación: los personajes
   de la saga, las Ventajas y Trabas elegidas y los Puntos de Construcción. */
import { ABBR, ARTS, ARTS_F, ARTS_T, artVar, esc, fmt, h, norm, R, tipOn } from '../base.js';
import { S, SEASONS } from './state.js';
import { auraCtx as sagaAura, ctxId, DS, esAjena, fichaCruda } from './alianzactx.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { dbWrite, falta, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { visPermanentes } from './aegis.js';
import { calc, canWrite, curSeason, entriesOf, guessCat, habLevel, newId, numv, pjCar, skey, sname, VIS_NIVELES, VIS_NIVEL_TXT, VIS_PROD, VIS_PRODS, visAnual, visDeEstacion, visDeTabla, visEst, visEstTxt, visNivel, visNivelTxt, reservaVis } from './rules.js';
import { contabilidad, extrasEstudio, lsd, openTesEditor, openVisEditor, plataCreada, tesMiniTable, writeEstado } from './seasons.js';
import { VIS_AVISO, VIS_NOM, visContaminada } from './auras.js';
import { labCalc, labData } from './laboratory.js';
import { openCalculoAura } from './aura.js';
import { limpiaGob, normalizaGob, viewGobierno } from './gobierno.js';
import { viewConcilio } from './concilio.js';
import { retratoDe } from './imagenes.js';
import { auraVis } from './auravis.js';
import { EMERGENCIA_TXT, ENUMERUS_TXT, FUENTES_INTRO, MAGIA_AHORRO_TXT, NIVEL_BAJO_TXT, FUENTES_LIBRO, IDEAS_RIQUEZA, INFLACION_TXT, PLATA_TXT, MEJORAS_MAGICAS_TXT, MEJORAS_TXT, modPorDado, MOD_INGRESOS } from './finanzaslibro.js';
import { calcDisciplina, TXT_DISCIPLINA, calcSucesos, editSucesos, filasSucesos, limpiaSucesos, productividad, ptsSuceso, vistaPuntuacion, vistaSucesos } from './lealtad.js';

/* ---------- the inhabitants */
// [key, name, kind for the points table]
const GRUPOS = [['consejo', 'Miembros del Consejo', 'magus'], ['companeros', 'Compañeros', 'comp'], ['aprendices', 'Aprendices', 'esp'],
  ['especialistas', 'Especialistas', 'esp'], ['artesanos', 'Artesanos', 'esp'], ['turba', 'Turba', 'otro'], ['jornaleros', 'Jornaleros', 'otro'],
  ['sirvientes', 'Sirvientes', 'otro'], ['transportistas', 'Transportistas', 'otro'], ['dependientes', 'Dependientes', 'otro'],
  ['fuentes', 'Trabajadores de las Fuentes de Ingresos', 'nada'], ['nodep', 'No Dependientes', 'nada'], ['animales', 'Animales', 'caballo']];
const GRUPO = Object.fromEntries(GRUPOS.map(g => [g[0], g]));
// «Puntos de Habitantes»: a Spring or Winter covenant, and a Summer or Autumn one (points, Living Conditions modifier).
// Those who keep themselves and the workers of an income source do not count
const PTS_TABLA = { pv: { magus: [5, 1], comp: [3, 0], esp: [2, 0], otro: [1, 0], caballo: [1, 0], nada: [0, 0] },
  vo: { magus: [10, 2], comp: [5, 1], esp: [3, 1], otro: [2, 1], caballo: [1, 0], nada: [0, 0] } };
// the Gift of the council's members, for the Base Loyalty
const DONES = [['', 'Sin Don', 0], ['Silencioso', 'El Don Silencioso', 0], ['Estándar', 'El Don', -30], ['Estridente', 'El Don Estridente', -105]];
const donMod = d => (DONES.find(x => x[0] === d) || DONES[0])[2];
// Living Conditions (Covenants, section 3): their modifier to the loyalty points
const CV = [[-20, '−2 a Envejecimiento (−20)'], [-10, '−1 a Envejecimiento (−10)'], [0, 'Sin modificador (0)'], [10, '+1 a Envejecimiento (+10)'], [20, '+2 a Envejecimiento (+20)']];
/* the circumstantial modifiers of «Modificadores circunstanciales a la Lealtad» (Alianzas, p. 51): the equipment and the money.
   Cheap equipment gives 10 in the book, without a sign: as the rest of the table, it is a penalty (−10).
   A modifier that touches only a part of the inhabitants counts that part (a third of the covenant, a third of it) */
const EQUIPO = [[-10, 'Solo tienen equipo Barato (−10)'], [0, 'Equipo Estándar (0)'], [10, 'Equipo Estándar y derecho a un único objeto Caro (+10)'], [20, 'Acceso a cualquier equipo que necesiten, dentro de lo razonable (+20)']];
const DINERO = [[-20, 'No paga salarios (−20)', 0], [-10, 'Sueldos miserables: la mitad del Salario estándar (−10)', 0.5], [0, 'El sueldo estándar: el Salario estándar (0)', 1],
  [10, 'Sueldos generosos: el 150 % del Salario estándar (+10)', 1.5], [20, 'Sueldos opulentos: el doble del Salario estándar (+20)', 2]];
const PARTES = [['1', 'Toda la alianza'], ['0.75', 'Tres cuartos'], ['0.6667', 'Dos tercios'], ['0.5', 'La mitad'], ['0.3333', 'Un tercio'], ['0.25', 'Un cuarto']];
const TXT_PARTE = 'Si algunos de estos modificadores solo afectan a parte de los habitantes de la alianza, se reduce el modificador en consecuencia. Por ejemplo, si los modificadores afectan a un tercio de la alianza, reduce a un tercio el efecto que tengan sobre la Lealtad Predominante. Si las condiciones para cada uno de los grupos de habitantes son radicalmente distintas, entonces sería recomendable escoger la Traba Lealtad Dividida.';
const parteDe = (m, k) => { const v = Number((m.parte || {})[k]); return v > 0 && v <= 1 ? v : 1; };
const modPts = (m, k) => Math.round(numv(m[k]) * parteDe(m, k));
// what the wages cost against the Standard Wage: the book's level of money, over the part of the inhabitants it touches
const factorSalario = m => { const d = DINERO.find(x => x[0] === numv(m.finanzas)); return d ? 1 + (d[2] - 1) * parteDe(m, 'finanzas') : 1; };
/* the specialists who deal with the inhabitants for the magi (Alianzas, pp. 50 and 52): each adds Presence + their Ability
   to the loyalty points. Taken from a character of the saga (their sheet, as it is now) or written by hand */
const ESP = [['capitan', 'Capitán de la Turba', 'Liderazgo'], ['mayoral', 'Mayoral', 'Profesión: Mayoral'], ['chambelan', 'Chambelán', 'Profesión: Chambelán']];
const TXT_ESP = 'Por último, unos especialistas competentes y diligentes a cargo de los habitantes de la alianza pueden incrementar la lealtad si trabajan duramente. Los magi pueden contratar hasta tres especialistas que los representen para tratar con los habitantes de la alianza y así evitar relacionarse con ellos directamente (estos especialistas se adquieren con Puntos de Construcción, tal y como se describe en la página 115 de ArM5). El capitán de la turba media entre los magi y los grogs, el mayoral entre los magi y los especialistas, y el chambelán entre los magi y los sirvientes. Una sola persona puede realizar hasta dos de estas tareas (lo normal es que asuma las responsabilidades de mayoral y chambelán); a esta persona se la suele denominar autócrata. En este caso, se suman los puntos de lealtad generados por ambos papeles.';
// an Ability of a sheet by its name; a Profession by its trade («Profesión: Mayoral», «Profesión (mayoral)», «Mayoral»)
function habDePj(id, nombre) {
  const pj = DS().pj && DS().pj[id];
  if (!pj) return null;
  let c;
  try { c = calc(pj, entriesOf(id)); } catch (e) { return null; }
  const oficio = /^Profesión: /.test(nombre) ? norm(nombre.replace(/^Profesión: /, '')) : '';
  const x = oficio ? c.hab.find(hb => norm(hb.n).includes(oficio)) : null;
  return { pre: numv(pjCar(pj).Presencia), hab: habLevel(c, x ? x.n : nombre), n: pj.nombre || id, deHab: x ? x.n : nombre };
}
/* «Hacerle ficha»: the specialist of the census (bought with Build Points, ArM5 pág. 115) as a grog of the saga, from a
   grog template (first the ones that already have the role's Ability), with the row's name, Presencia and Ability */
const conHab = (t, habN) => (t.hab || []).some(x => norm(x.n).includes(norm(habN.replace(/^Profesión: /, ''))));
async function fichaEspecialista(n, habN, r, alCrear) {
  if (!canWrite()) { toast('Tu perfil no puede escribir en esta saga.'); return; }
  const m = await import('./plantillas.js');
  let lista;
  try { lista = (await (await fetch('data/plantillas.json')).json()).filter(t => t.grupo === 'grog'); } catch (e) { toast('No se pudieron cargar las plantillas.'); return; }
  const con = lista.filter(t => conHab(t, habN)), sin = lista.filter(t => !conHab(t, habN));
    const boton = t => h('button', { type: 'button', class: 'btn ghost', title: t ? t.nombre || t.n : 'Un grog en blanco', onclick: () => crear(t) }, t ? t.n + (t.libro ? ' («' + t.libro + '»)' : '') : 'Sin plantilla');
    const close = openModal('Ficha de grog: ' + n, [
      h('p', { class: 'fh', text: 'Se crea un grog de la saga con la plantilla que elijas, con el nombre' + (r.n ? ' «' + r.n + '»' : '') + ', la Presencia y ' + habN + ' que hayas puesto en esta fila, y queda puesto como ' + n + '. Después se puede cambiar como cualquier ficha.' }),
      con.length ? h('p', { class: 'fl', text: 'Con ' + habN.replace(/^Profesión: (.*)$/, 'Profesión ($1)') }) : null,
      con.length ? h('div', { class: 'actions' }, con.map(boton)) : null,
      h('p', { class: 'fl', text: 'Otras plantillas de grog' }), h('div', { class: 'actions' }, sin.map(boton).concat([boton(null)]))],
    [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cancelar')]);
    async function crear(t) {
      const d = t ? m.aBorrador(t) : { nombre: '', tipo: 'Grog', activo: true, car: {}, virtudes: [], defectos: [], hab: [], personalidad: [], notas: '', nacimiento: curSeason()[0] - 25 };
      d.tipo = 'Grog';
      d.nombre = String(r.n || '').trim() || n;
      d.concepto = n + (t ? ' (' + t.n + ')' : '');
      d.car = Object.assign({}, d.car);
      if (r.pre !== '' && r.pre != null && !isNaN(Number(r.pre))) d.car.Presencia = Number(r.pre);
      const habSheet = habN.replace(/^Profesión: (.*)$/, 'Profesión ($1)');
      if (r.hab !== '' && r.hab != null && !isNaN(Number(r.hab))) {
        const v = Math.max(0, Number(r.hab)), px = 5 * v * (v + 1) / 2;
        const x = d.hab.find(y => norm(y.n).includes(norm(habN.replace(/^Profesión: /, ''))));
        if (x) x.base = px; else d.hab.push({ n: habSheet, cat: guessCat(habSheet), esp: '', base: px });
      } else if (!d.hab.some(y => norm(y.n).includes(norm(habN.replace(/^Profesión: /, ''))))) d.hab.push({ n: habSheet, cat: guessCat(habSheet), esp: '', base: 0 });
      d.notas = [d.notas || '', n + ' de la alianza, adquirido con Puntos de Construcción (ArM5, pág. 115; «Alianzas», sección 3).'].filter(Boolean).join('\n');
      d.publicado = S.owner === true;
      const pid = newId(d.nombre);
      const ok = await dbWrite(() => S.db.doc('personajes/' + pid).set(stamp(d, true)), 'Ficha de ' + d.nombre + ' creada y puesta como ' + n);
      if (!ok) return;
      localPut('pj', pid, d);
      close();
      alCrear(pid);
    }
}

// [{k, n, quien, pre, hab, pts, cuenta}] of the roles that are filled; a person counts in two at most
function especialistas(hb, disciplina) {
  const e = hb.esp || {}, veces = {}, out = [];
  ESP.forEach(([k, n, habN]) => {
    const r = e[k] || {};
    let o = null;
    if (r.pj) { const x = habDePj(r.pj, disciplina ? 'Liderazgo' : habN); if (x) o = { quien: x.n, pre: x.pre, hab: x.hab, de: x.deHab, clave: 'pj:' + r.pj }; }
    else if (String(r.n || '').trim() || String(r.pre || '').trim() !== '' || String(r.hab || '').trim() !== '') o = { quien: String(r.n || '').trim() || n, pre: numv(r.pre), hab: numv(r.hab), de: disciplina ? 'Liderazgo' : habN, clave: 'n:' + norm(r.n || k) };
    if (!o) return;
    veces[o.clave] = (veces[o.clave] || 0) + 1;
    out.push(Object.assign(o, { k: k, n: n, pts: o.pre + o.hab, cuenta: veces[o.clave] <= 2 }));
  });
  return out;
}
const tablaDe = f => (/^(Verano|Otoño)$/.test(f.estacion || '') ? 'vo' : 'pv');
// a magus or companion living poorer («Alianzas», pág. 87): impoverished, 3 points (a magus); like the standard inhabitants, 2
const NV = [['', 'Normal'], ['pobre', 'Empobrecido (3 puntos, sin modificador)'], ['comun', 'Como los habitantes (2 puntos)']];
const nvDe = p => ((p.g === 'consejo' && (p.nv === 'pobre' || p.nv === 'comun')) || (p.g === 'companeros' && p.nv === 'comun') ? p.nv : '');
const ptsDe = (f, p) => (p.pts === '' || p.pts == null || !isFinite(Number(p.pts)) ? (nvDe(p) === 'pobre' ? 3 : nvDe(p) === 'comun' ? 2 : PTS_TABLA[tablaDe(f)][(GRUPO[p.g] || GRUPO.dependientes)[2]][0]) : Number(p.pts));
/* sex and birth of an inhabitant: what the census says, or else what the sheet of its character says (a character of the saga has them in «Género»
   and «Año de nacimiento», so the census does not have to repeat them); the neutral gender of the sheet is no sex: «» */
const genDe = p => p.gen || (p.pj && S.pj && S.pj[p.pj] ? (S.pj[p.pj].genero === 'f' ? 'Mujer' : S.pj[p.pj].genero === 'm' ? 'Hombre' : '') : '');
const nacDe = p => p.nac || (p.pj && S.pj && S.pj[p.pj] ? S.pj[p.pj].nacimiento : '');
const edadDe = p => { const [a] = curSeason(); const n = parseInt(nacDe(p), 10); return n ? a - n : null; };
// a score from its points, as the Abilities («Para Comprar» of the Advancement Table); negative points, a negative score
function puntuacion(x) { const v = Math.abs(x); let s = 0; while (5 * (s + 1) * (s + 2) / 2 <= v) s++; return x < 0 ? -s : s; }
const vacioHab = () => ({ personas: [], mods: { cv: 0, equipo: 0, finanzas: 0, pension: false, parte: {}, otros: [] }, natalidad: '' });
function calcHab(f) {
  const hb = f.hab, por = {};
  GRUPOS.forEach(([k]) => { por[k] = { n: 0, pts: 0 }; });
  let ph = 0, hombres = 0, mujeres = 0, fecundas = 0;   // (the magical animals have no sex here)
  hb.personas.forEach(p => {
    const g = por[p.g] || por.dependientes, pts = ptsDe(f, p);
    g.n++; g.pts += pts; ph += pts;
    if (genDe(p) === 'Hombre') hombres++;
    if (genDe(p) === 'Mujer') { mujeres++; const e = edadDe(p); if (e != null && e >= 15 && e <= 40 && !/muert/i.test(p.nota || '')) fecundas++; }
  });
  // a companion with a role (the covenant editor, «Habitantes») also counts as a grog, a servant or a carter; not for the points
  hb.personas.forEach(p => { if (p.g === 'companeros' && /^(turba|sirvientes|transportistas)$/.test(p.rol || '')) por[p.rol].n++; });
  const base1 = PTS_TABLA[tablaDe(f)].otro[0];
  const p1 = ph - por.jornaleros.pts - por.sirvientes.pts - por.transportistas.pts;
  // enchanted items doing the servants' or carters' work: each magnitude of their effect does for one («Alianzas», pág. 93)
  const objMag = k => (Array.isArray(hb.objSirv) ? hb.objSirv : []).filter(o => (o.para || 'sirvientes') === k).reduce((t, o) => t + Math.max(0, Math.floor(numv(o.mag))), 0);
  const sirvObj = objMag('sirvientes'), transObj = objMag('transportistas');
  const sirvReq = Math.max(0, Math.ceil(Math.max(0, p1) * 2 / 10) - sirvObj);
  const transReq = Math.max(0, Math.ceil(Math.max(0, p1 + sirvReq * base1 - 2 * por.jornaleros.n) / 10) - transObj);
  const consejo = hb.personas.filter(p => p.g === 'consejo');
  const mods = consejo.map(p => (p.lm === '' || p.lm == null || !isFinite(Number(p.lm)) ? donMod(p.don) : Number(p.lm)));
  const base = mods.length ? Math.floor(mods.reduce((s, x) => s + x, 0) / mods.length) : 0;
  const [a] = curSeason();
  const anos = Math.max(0, a - (parseInt(f.fundada, 10) || a));
  /* Familiarity («Familiaridad», p. 55): 2 points a year of the covenant, up to its negative Base Loyalty. The ones who come later
     («Llegada» in the census) are not used to the magi's Gift: each has had the years since they came, and the covenant has the
     mean of its inhabitants (if they double, it halves). Whoever has no arrival has been there since the foundation, or since birth */
  const tope = base < 0 ? -base : 0, gente = hb.personas.filter(p => p.g !== 'consejo' && p.g !== 'animales');
  const llegados = gente.filter(p => numv(p.llegada) > (parseInt(f.fundada, 10) || 0));
  const famDe = p => (numv(p.llegada) > (parseInt(f.fundada, 10) || 0) ? Math.min(Math.max(0, a - numv(p.llegada)) * 2, tope) : Math.min(anos * 2, tope));
  const familiaridad = !tope ? 0 : llegados.length && gente.length ? Math.round(gente.reduce((s, p) => s + famDe(p), 0) / gente.length) : Math.min(anos * 2, tope);
  const m = hb.mods, otros = (m.otros || []).reduce((s, o) => s + (numv(o.pts) || 0), 0);
  const pension = m.pension ? Math.round(10 * parteDe(m, 'finanzas')) : 0;
  const esp = especialistas(hb), espPts = esp.filter(x => x.cuenta).reduce((s, x) => s + x.pts, 0);
  const suc = calcSucesos(hb);
  const puntos = base + modPts(m, 'cv') + modPts(m, 'equipo') + modPts(m, 'finanzas') + pension + espPts + familiaridad + otros + suc.total;
  return { por: por, ph: ph, poblacion: hb.personas.length - por.animales.n, hombres: hombres, mujeres: mujeres, fecundas: fecundas, sirvReq: sirvReq, transReq: transReq, sirvObj: sirvObj, transObj: transObj, grogReq: consejo.length,
    disc: hb.disc && hb.disc.on ? (d => Object.assign(d, { pred: puntuacion(d.puntos) }))(calcDisciplina(hb, especialistas(hb, true))) : null,
    base: base, familiaridad: familiaridad, llegados: llegados.length, gente: gente.length, otros: otros, pension: pension, esp: esp, espPts: espPts, puntos: puntos, pred: puntuacion(puntos), consejo: consejo.length };
}

/* ---------- the standard of living (Covenants, «Puntos de Habitantes»): the Living Conditions modifier, added to Aging rolls, of each group.
   By the book it is what the table gives for the covenant's type (a magus +1 or +2, a companion 0 or +1, any other inhabitant 0 or +1);
   the Finances sheet can set another one for a group (a poor covenant, a rich one). */
const VIDA = [['magi', 'Magi', 'magus'], ['comp', 'Compañeros y aprendices', 'comp'], ['grogs', 'Grogs y otros habitantes', 'otro']];
function nivelVida(f) {
  const tb = PTS_TABLA[tablaDe(f)], o = {};
  VIDA.forEach(([k, , g]) => { const v = f.fin.vida && f.fin.vida[k], auto = tb[g][1], manual = v !== '' && v != null && isFinite(Number(v)); o[k] = { auto: auto, mod: manual ? Number(v) : auto, manual: manual }; });
  return o;
}
/* the modifier of a character from the saved sheet of the covenant: { mod, grupo, base, lab } or null while there is no sheet */
function vidaDePj(pj) {
  const st = S.estado && S.estado.ficha;
  if (!st || !st.estacion) return null;
  const f = normalizaHojas(JSON.parse(JSON.stringify(st))), tipo = pj.tipo || '';
  const k = /^(Magus|Maga)$/.test(tipo) ? 'magi' : /^(Compañero|Aprendiz)$/.test(tipo) ? 'comp' : 'grogs';
  const fila = k === 'grogs' ? null : f.hab.personas.find(p => (p.g === 'consejo' || p.g === 'companeros') && nvDe(p) && norm(p.n) === norm(pj.nombre || ''));
  const nv = fila ? nvDe(fila) : '';
  const base = nv === 'pobre' ? 0 : nv === 'comun' ? nivelVida(f).grogs.mod : nivelVida(f)[k].mod;
  let lab = 0;
  if (k === 'magi') { const l = (DS().lab || {})[Object.keys(DS().lab || {}).find(id => DS().lab[id] && DS().lab[id].dueno === pj._id)]; lab = l && l.calc && l.calc.car ? Math.floor(numv(l.calc.car['Salubridad']) / 2) : 0; }
  return { mod: base + lab, grupo: nv === 'pobre' ? 'Empobrecido' : nv === 'comun' ? 'Como los habitantes' : VIDA.find(v => v[0] === k)[1], base: base, lab: lab };
}

/* ---------- the finances */
const MANT = { '-5': 1, '-4': 2, '-3': 3, '-2': 5, '-1': 7, 0: 10, 1: 15, 2: 30, 3: 60, 4: 100, 5: 150 };
const mantPts = m => (m < -5 ? 1 : m > 5 ? 10 * m * (m + 1) / 2 : MANT[m]);
const USOS = [['0.5', 'Poco uso (×0,5)'], ['1', 'Uso normal (×1)'], ['1.5', 'Mucho uso (×1,5)']];
const ARMAS = [['arma', 'Arma o escudo', [1, 4, 16]], ['parcial', 'Armadura parcial', [2, 8, 32]], ['completa', 'Armadura completa', [4, 16, 64]],
  ['balista', 'Balista o catapulta ligera', [null, null, 16]], ['catapulta', 'Catapulta pesada o fundíbulo', [null, null, 32]]];
const CALIDAD = ['Barata', 'Estándar', 'Cara'];
const CATS_AHORRO = [['armas', 'Armas y armaduras', 0.5], ['consumibles', 'Consumibles', 0.2], ['edificios', 'Edificios', 0.5], ['laboratorios', 'Laboratorios', 0.2],
  ['escritura', 'Materiales de escritura', 0.5], ['provisiones', 'Provisiones', 0.2]];
const TIPOS_AHORRO = [['comun', 'Artesano común (1 + Habilidad/2)'], ['raro', 'Artesano raro (Habilidad)'], ['objeto', 'Objeto mágico (1 por magnitud)'], ['ritual', 'Ritual (5 por magnitud)'], ['libras', 'Otro (libras)']];
// the income categories (section 5)
const FUENTES = [['Exigua', 40], ['Normal', 100], ['Abundante', 250], ['Legendaria', 1000]];
/* Natural Disaster («Alianzas», p. 23): the Major one takes the main source of income, the Minor one halves it (the Depression modifier) */
const DESASTRE = {
  'desastre-natural-t3': { t: 'En los primeros cinco años de la saga, un desastre natural afecta gravemente al sistema económico (y posiblemente al paisaje) de toda la región en la que se encuentra la alianza. La alianza pierde su fuente principal de ingresos.',
    det: 'Desastre Natural: la perderá en los primeros cinco años de la saga', hecho: 'Desastre Natural: la alianza pierde su fuente principal de ingresos', f: () => 0 },
  'desastre-natural-t1': { t: 'En los primeros cinco años de la saga, un desastre natural altera gravemente la economía (y posiblemente el paisaje) de toda la región circundante. La fuente principal de ingresos de la alianza pierde la mitad de su valor (aplica el modificador a los ingresos de Depresión).',
    det: 'Desastre Natural: perderá la mitad de su valor en los primeros cinco años de la saga', hecho: 'Desastre Natural: pierde la mitad de su valor (Depresión)', f: x => x / 2 } };
const desastreDe = vt => vt.find(e => DESASTRE[e.id]) || null;
// the main source of income: the one generated with that name, or the first one
const fuentePrincipal = f => f.fin.fuentes.find(x => /fuente principal/i.test(String(x.n || ''))) || f.fin.fuentes[0] || null;
// a source's pounds this year: with the Income Modifier that lasts only this year («Alianzas», pág. 79)
const modDelAnio = x => (numv(x.anioA) && numv(x.anioA) === curSeason()[0] && numv(x.anioM) > 0 ? MOD_INGRESOS.find(m => m[0] === x.anioK) || [x.anioK, x.anioK, numv(x.anioM)] : null);
const librasFuente = x => (numv(x.libras) || 0) * (modDelAnio(x) ? numv(x.anioM) : 1);
const vacioFin = () => ({ vida: { magi: '', comp: '', grogs: '' }, fuentes: [], visf: [], labs: [], armas: {}, inflacion: 0, escritura: '', soldados: 0, fortif: '', varios: [], ahorro: [] });
const r2 = x => Math.round(x * 100) / 100;
function labPts(l) {
  const lab = l.id && DS().lab && DS().lab[l.id], D = labData();
  if (lab && D) { const m = Math.round(numv(labCalc(lab, D).car['Mantenimiento'])); return { m: m, pts: mantPts(m) }; }
  return { m: null, pts: numv(l.pts) || 0 };
}
/* the laboratories of the covenant's accounts: the ones written down, and the web's own that are not yet (each used once) */
const labsFin = fin => fin.labs.concat(Object.keys(DS().lab || {}).filter(id => !fin.labs.some(l => l.id === id)).map(id => ({ id: id, n: DS().lab[id].n || id, uso: 1 })));
function calcFin(f, hc, vt) {
  const fin = f.fin;
  const ingresos = fin.fuentes.reduce((s, x) => s + librasFuente(x), 0);
  const plab = labsFin(fin).reduce((s, l) => s + labPts(l).pts * (numv(l.uso) || 1), 0);
  const parmas = ARMAS.reduce((s, [k, , c]) => s + c.reduce((t, v, i) => t + (v ? v * (numv((fin.armas[k] || [])[i]) || 0) : 0), 0), 0);
  const ph = hc.ph;
  // the Boons of Fortifications that make the buildings bigger: 2 pounds a Minor one, 5 a Major one
  const fort = (vt || []).filter(e => e.tipo === 'Ventaja' && e.cat === 'Fortificaciones');
  const fortAuto = fort.reduce((s, e) => s + (e.valor === 'Mayor' ? 5 : e.valor === 'Menor' ? 2 : 0), 0);
  const fortif = fin.fortif === '' || fin.fortif == null ? fortAuto : numv(fin.fortif);
  const escrAuto = f.hab.personas.filter(p => p.g === 'consejo' && p.don && !/muert/i.test(p.nota || '')).length;
  const escritura = fin.escritura === '' || fin.escritura == null ? escrAuto : numv(fin.escritura);
  const fs = factorSalario(f.hab.mods);
  const g = {
    armas: ['Armas y armaduras', '1 libra por cada 320 puntos de armas y armaduras', parmas, parmas / 320],
    consumibles: ['Consumibles', '2 libras por cada 10 puntos de habitantes', ph, ph * 0.2],
    edificios: ['Edificios', '1 libra por cada 10 puntos de habitantes' + (fortif ? ', más ' + fortif + ' por las Ventajas de Fortificaciones' : ''), ph, ph * 0.1 + fortif],
    inflacion: ['Inflación', fin.sinInfl ? 'La alianza no sufre inflación' : 'Empieza en 0; sube 1 libra por cada 100 de gastos al año', '', fin.sinInfl ? 0 : numv(fin.inflacion) || 0],
    laboratorios: ['Laboratorios', '1 libra por cada 10 puntos de laboratorios', plab, plab / 10],
    escritura: ['Materiales de escritura', '1 libra por magus, escriba, encuadernador e iluminador', escritura, escritura],
    provisiones: ['Provisiones', '5 libras por cada 10 puntos de habitantes', ph, ph * 0.5],
    // «La Libra de Enumerus» («Alianzas», pág. 94): every year at least a pound of miscellaneous expenses nobody can account for
    enumerus: ['Libra de Enumerus', 'Gastos varios que nadie sabe explicar: al menos 1 libra al año', '', fin.enumerus === '' || fin.enumerus == null || !isFinite(Number(fin.enumerus)) ? 1 : Math.max(0, Number(fin.enumerus))],
    salarios: ['Salarios', '2 libras por cada 10 puntos de habitantes' + (fs !== 1 ? ', por ' + num(fs) + ' (los sueldos de la hoja de Habitantes)' : '') + (numv(fin.soldados) ? ', más ' + numv(fin.soldados) + ' por la paga de los soldados' : ''), ph, ph * 0.2 * fs + (numv(fin.soldados) || 0)]
  };
  const varios = fin.varios.filter(v => String(v.n || '').trim() || numv(v.libras)).map(v => [v.n || 'Otros', '', '', numv(v.libras) || 0]);
  const gastos = Object.values(g).concat(varios);
  const bruto = gastos.reduce((s, x) => s + x[3], 0);
  // the savings: each with its limit (labourers, half the Provisions; craftsmen, a part of their category)
  const jorn = hc.por.jornaleros.n, ahorro = [];
  if (jorn) ahorro.push(['Jornaleros', jorn + ' × 1 libra (como mucho ' + (fin.emergencia ? 'todas las Provisiones: ahorro en caso de emergencia' : 'la mitad de las Provisiones') + ')', Math.min(jorn, g.provisiones[3] * (fin.emergencia ? 1 : 0.5))]);
  const porCat = {};
  fin.ahorro.forEach(a => {
    const v = numv(a.v) || 0;
    let x = a.tipo === 'comun' ? 1 + Math.floor(v / 2) : a.tipo === 'raro' ? v : a.tipo === 'objeto' ? v : a.tipo === 'ritual' ? 5 * v : v;
    const cat = CATS_AHORRO.find(c => c[0] === a.cat);
    if (cat && (a.tipo === 'comun' || a.tipo === 'raro')) {
      const tope = g[cat[0]][3] * cat[2], ya = porCat[cat[0]] || 0;
      x = Math.max(0, Math.min(x, tope - ya));
      porCat[cat[0]] = ya + x;
    }
    ahorro.push([a.n || (TIPOS_AHORRO.find(t => t[0] === a.tipo) || TIPOS_AHORRO[4])[1], (TIPOS_AHORRO.find(t => t[0] === a.tipo) || TIPOS_AHORRO[4])[1] + (cat ? ' · ' + cat[1] : ''), x]);
  });
  const ahorrado = ahorro.reduce((s, x) => s + x[2], 0);
  const total = Math.ceil(bruto - ahorrado);
  return { ingresos: ingresos, plab: plab, parmas: parmas, gastos: gastos, bruto: bruto, ahorro: ahorro, ahorrado: ahorrado, total: total, balance: ingresos - total, fortAuto: fortAuto, escrAuto: escrAuto };
}

/* ---------- the treasury: the movements from before the web (the archive's) and the web's */
const vacioTes = () => ({ hist: [] });
function movimientos(f) {
  const hist = f.tes.hist.map((x, i) => ({ concepto: x.n, libras: numv(x.libras) || 0, anio: x.a, est: null, _h: i }));
  const web = Object.keys(DS().tes).map(id => Object.assign({ _id: id }, DS().tes[id], { libras: numv(DS().tes[id].libras) || 0 })).sort((x, y) => skey(x.anio, x.est) - skey(y.anio, y.est));
  let s = 0;
  return hist.concat(web).map(m => { s += m.libras; return Object.assign(m, { saldo: r2(s) }); });
}

/* ---------- the aura */
const vacioAura = () => ({ area: '', regio: '', tipo: '', enRegio: false, regiones: [], hist: [] });

function normalizaHojas(f) {
  f.hab = Object.assign(vacioHab(), f.hab || {});
  f.hab.mods = Object.assign({ cv: 0, equipo: 0, finanzas: 0, pension: false, parte: {}, otros: [] }, f.hab.mods || {});
  if (!f.hab.mods.parte || typeof f.hab.mods.parte !== 'object') f.hab.mods.parte = {};
  f.hab.esp = Object.assign({}, f.hab.esp || {});
  ['sucesos', 'reps'].forEach(k => { if (!Array.isArray(f.hab[k])) f.hab[k] = []; });
  f.hab.disc = f.hab.disc && typeof f.hab.disc === 'object' ? Object.assign({ on: false, otros: [] }, f.hab.disc) : { on: false, otros: [] };
  if (!Array.isArray(f.hab.disc.otros)) f.hab.disc.otros = [];
  if (!Array.isArray(f.hab.personas)) f.hab.personas = [];
  f.aura = Object.assign(vacioAura(), f.aura || {});
  if (!Array.isArray(f.aura.hist)) f.aura.hist = [];
  if (!Array.isArray(f.aura.regiones)) f.aura.regiones = [];
  f.fin = Object.assign(vacioFin(), f.fin || {});
  f.fin.vida = Object.assign({ magi: '', comp: '', grogs: '' }, f.fin.vida || {});
  ['fuentes', 'visf', 'labs', 'varios', 'ahorro'].forEach(k => { if (!Array.isArray(f.fin[k])) f.fin[k] = []; });
  if (!f.fin.armas || typeof f.fin.armas !== 'object') f.fin.armas = {};
  f.tes = Object.assign(vacioTes(), f.tes || {});
  if (!Array.isArray(f.tes.hist)) f.tes.hist = [];
  f.visres = Object.assign({}, f.visres && typeof f.visres === 'object' ? f.visres : {});
  // the raw vis the covenant's editor put into another covenant's stock (the keys of its rows of Build Points: creadoralianza.js)
  f.visPc = Array.isArray(f.visPc) ? f.visPc.filter(x => typeof x === 'string' && x) : [];   // another covenant's vis in stock, by Art (the saga's comes from its movements)
  // the pictures of the rows of Build Points that are not a document of the web (vis, money, other resources…): key of the row → id (imagenes.js)
  f.imgs = Object.fromEntries(Object.entries(f.imgs && typeof f.imgs === 'object' ? f.imgs : {}).filter(([k, v]) => k && typeof v === 'string' && v));
  return normalizaGob(f);
}
// what is saved: the rows with something in them, and numbers as numbers where they are
function limpiaHojas(f) {
  const t = v => String(v == null ? '' : v).trim();
  const n = v => (t(v) === '' ? '' : isFinite(Number(String(v).replace(',', '.'))) ? Number(String(v).replace(',', '.')) : t(v));
  const fila = (o, ks) => { const r = {}; ks.forEach(k => { const v = o[k]; if (v != null && t(v) !== '') r[k] = typeof v === 'number' ? v : t(v); }); return r; };
  return {
    hab: { personas: f.hab.personas.filter(p => t(p.n)).map(p => fila(p, ['g', 'n', 'pj', 'rol', 'vtRol', 'nac', 'llegada', 'gen', 'ocu', 'obj', 'nv', 'pts', 'cv', 'don', 'lm', 'nota'])),
      mods: { cv: numv(f.hab.mods.cv) || 0, equipo: numv(f.hab.mods.equipo) || 0, finanzas: numv(f.hab.mods.finanzas) || 0, pension: !!f.hab.mods.pension,
        parte: Object.fromEntries(['cv', 'equipo', 'finanzas'].map(k => [k, parteDe(f.hab.mods, k)]).filter(([, v]) => v !== 1)), otros: (f.hab.mods.otros || []).filter(o => t(o.n) || numv(o.pts)).map(o => ({ n: t(o.n), pts: numv(o.pts) || 0 })) },
      esp: Object.fromEntries(ESP.map(([k]) => [k, fila(f.hab.esp[k] || {}, ['pj', 'n', 'pre', 'hab'])]).filter(([, v]) => Object.keys(v).length)),
      objSirv: (Array.isArray(f.hab.objSirv) ? f.hab.objSirv : []).filter(o => t(o.n) || numv(o.mag)).map(o => ({ n: t(o.n) || 'Objeto encantado', mag: Math.max(0, Math.floor(numv(o.mag))), para: o.para === 'transportistas' ? 'transportistas' : 'sirvientes' })),
      natalidad: t(f.hab.natalidad), ...limpiaSucesos(f.hab) },
    aura: { area: t(f.aura.area), regio: t(f.aura.regio), tipo: t(f.aura.tipo), enRegio: !!f.aura.enRegio, regiones: (f.aura.regiones || []).filter(x => t(x.aura) !== '' || t(x.n)).map(x => ({ n: t(x.n), aura: t(x.aura), tipo: t(x.tipo) })), hist: f.aura.hist.filter(x => t(x.a)).map(x => fila(x, ['a', 'base', 'act', 'peones', 'mod', 'res', 'pifia', 'lat', 'nota'])) },
    fin: { vida: { magi: n(f.fin.vida.magi), comp: n(f.fin.vida.comp), grogs: n(f.fin.vida.grogs) }, fuentes: f.fin.fuentes.filter(x => t(x.n)).map(x => fila(x, ['n', 'tipo', 'clase', 'det', 'libras', 'anioA', 'anioK', 'anioM'])), visf: f.fin.visf.filter(x => t(x.n) || t(x.arte)).map(x => fila(x, ['n', 'arte', 'peones', 'prod', 'est', 'lib', 'pc', 'auto'])), labs: f.fin.labs.filter(x => t(x.n) || x.id).map(x => fila(x, ['n', 'id', 'pts', 'uso'])),
      armas: Object.fromEntries(ARMAS.map(([k]) => [k, [0, 1, 2].map(i => numv((f.fin.armas[k] || [])[i]) || 0)])), inflacion: numv(f.fin.inflacion) || 0,
      escritura: n(f.fin.escritura), visNivel: VIS_PROD[f.fin.visNivel] ? f.fin.visNivel : '', enumerus: n(f.fin.enumerus), sinInfl: !!f.fin.sinInfl, emergencia: !!f.fin.emergencia, inflAnio: numv(f.fin.inflAnio) || '', inflGastos: numv(f.fin.inflGastos) || '', soldados: numv(f.fin.soldados) || 0, fortif: n(f.fin.fortif), desastre: numv(f.fin.desastre) || '', modAnio: numv(f.fin.modAnio) || '',
      modHist: (Array.isArray(f.fin.modHist) ? f.fin.modHist : []).filter(x => x && numv(x.a)).slice(-200).map(x => fila(x, ['a', 'n', 'k', 'mult', 'solo', 'antes', 'despues'])),
      varios: f.fin.varios.filter(x => t(x.n) || numv(x.libras)).map(x => fila(x, ['n', 'libras'])), ahorro: f.fin.ahorro.filter(x => t(x.n) || numv(x.v)).map(x => fila(x, ['n', 'tipo', 'v', 'cat'])) },
    tes: { hist: f.tes.hist.filter(x => t(x.n) || numv(x.libras)).map(x => fila(x, ['n', 'libras', 'a', 'pc'])) },
    visres: Object.fromEntries(ARTS.map(a => [a, numv(f.visres[a]) || 0]).filter(([, v]) => v > 0)),
    visPc: (f.visPc || []).slice(),
    imgs: Object.assign({}, f.imgs || {}),
    gob: limpiaGob(f)
  };
}

/* ---------- from the archive's sheet (the «Ficha de Arazas») */
function hojasDesdeArchivo(doc, f) {
  const k = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim();
  const hoja = id => ((doc.sheets || []).find(s => s.id === id) || { blocks: [] }).blocks;
  const plano = (bl, out) => { (bl || []).forEach(b => { if (b && b.t === 'cols') (b.items || []).forEach(c => plano(c, out)); else if (b) out.push(b); }); return out; };
  const filas = b => (b.body || []).filter(r => r && String(r[0] || '').trim() && k(r[0]) !== 'total');
  const num = v => { const x = Number(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) && String(v).trim() !== '' ? x : ''; };
  // inhabitants: the census, the modifiers and the birth rate
  const GK = Object.fromEntries(GRUPOS.map(([key, n]) => [k(n), key]));
  plano(hoja('habitantes'), []).forEach(b => {
    if (b.t === 'table' && b.rows) b.rows.forEach(r => {
      const [grupo, n, nac, , gen, fec, ocu, pts, cv, det] = r.map(x => (x == null ? '' : String(x)));
      // an empty cell of points counted 0 in the old sheet
      const p = { g: GK[k(grupo)] || (k(grupo).startsWith('anim') ? 'animales' : 'dependientes'), n: n, nac: num(nac) || nac.trim(), gen: gen, ocu: ocu, pts: num(pts) === '' ? 0 : num(pts), cv: num(cv) };
      const d = det.match(/Don:\s*([^·]+)/i), m = det.match(/Mod\.?\s*lealtad:\s*(-?\d+)/i);
      if (d) { const x = k(d[1]); p.don = x.startsWith('estrid') ? 'Estridente' : x.startsWith('silen') ? 'Silencioso' : x.startsWith('ningun') || x.startsWith('sin') ? '' : 'Estándar'; }
      if (m) p.lm = Number(m[1]);
      if (fec && !/^(true|false|1|0|si|sí|no)$/i.test(fec.trim())) p.nota = fec.trim();
      f.hab.personas.push(p);
    });
    if (b.t === 'kv') (b.items || []).forEach(([kk, v]) => {
      const x = k(kk);
      if (x.startsWith('condiciones de vida')) f.hab.mods.cv = num(v) || 0;
      else if (x === 'equipo') f.hab.mods.equipo = num(v) || 0;
      else if (x === 'finanzas') f.hab.mods.finanzas = num(v) || 0;
      else if (x === 'probabilidad') f.hab.natalidad = String(v);
      else if (x.startsWith('nina')) f.hab.natalidad = (f.hab.natalidad ? f.hab.natalidad + '; ' : '') + 'niña/niño ' + v;
    });
  });
  // the aura: its area, its regio and its history
  plano(hoja('aura'), []).forEach(b => {
    if (b.t === 'stats') (b.items || []).forEach(it => { const x = k(it.l); if (x === 'area') f.aura.area = it.v; else if (x === 'regio') f.aura.regio = it.v; });
    if (b.t === 'grid') filas(b).forEach(r => f.aura.hist.push({ a: num(r[0]), base: num(r[1]), act: num(r[2]), peones: r[3] || '', mod: r[4] || '', res: r[5] || '', pifia: r[6] || '' }));
  });
  // the finances
  let tit = '';
  plano(hoja('finanzas'), []).forEach(b => {
    if (b.t === 'h3' || b.t === 'h4') { tit = k(b.x); return; }
    if (b.t !== 'grid') return;
    if (tit.startsWith('fuentes de ingresos')) filas(b).forEach(r => f.fin.fuentes.push({ n: r[0], tipo: r[1], det: [r[2], r[3] && r[3] !== '1' ? 'precio ' + r[3] : '', r[4] ? r[4] + ' estaciones' : '', r[5] && r[5] !== '1' ? 'bono ×' + r[5] : ''].filter(x => x && x !== '-' && x !== '- Libras').join(' · '), libras: num(r[6]) || 0 }));
    else if (tit.startsWith('gastos anuales')) filas(b).forEach(r => {
      const x = k(r[0]);
      if (x === 'inflacion') f.fin.inflacion = num(r[4]) || 0;
      else if (x.startsWith('materiales de escritura')) f.fin.escritura = num(r[3]);
      else if (!['armas y armaduras', 'consumibles', 'edificios', 'laboratorios', 'provisiones', 'salarios'].includes(x)) f.fin.varios.push({ n: r[0], libras: num(r[4]) || 0 });
    });
    else if (tit.startsWith('ahorro de costes')) filas(b).forEach(r => {
      const x = k(r[0]);
      if (x === 'jornaleros' || !num(r[3])) return;   // the labourers come from the census
      f.fin.ahorro.push({ n: r[0], tipo: 'libras', v: Math.abs(num(r[3])) });
    });
    else if (tit.startsWith('puntos de laboratorio')) filas(b).forEach(r => f.fin.labs.push({ n: r[0], pts: num(r[1]) || 0, uso: num(r[2]) || 1 }));
    else if (tit.startsWith('puntos de armas')) filas(b).forEach(r => {
      const a = ARMAS.find(([, n]) => k(n) === k(r[0]));
      if (a) f.fin.armas[a[0]] = [num(r[1]) || 0, num(r[3]) || 0, num(r[5]) || 0];
    });
  });
  // the treasury before the web
  plano(hoja('tesoreria'), []).forEach(b => { if (b.t === 'table' && b.rows) b.rows.forEach(r => f.tes.hist.push({ n: r[0], libras: num(r[1]) || 0, a: num(r[2]) })); });
  // the fortification Boons: the old sheet did not add them to the buildings
  f.fin.fortif = '';
  return f;
}

/* ---------- «Generar»: from the creation (the saga's characters, the Boons and Hooks, the Build Points) */
/* the core book's start of any covenant, with no Build Points: a stone building, an aura of 3 and, for each magus, a grog (a warrior)
   and two more inhabitants (a servant and a craftsman); Living Conditions 0 (the default). What is missing is added and nothing is
   deleted. Gives what it added */
function basico(f) {
  const [ca] = curSeason(), out = [];
  if (!f.aura.hist.length) { const a = sagaAura(); f.aura.hist.push({ a: parseInt(f.fundada, 10) || ca, base: a, act: a, res: 'Fundación' }); out.push('aura ' + a); }
  if (Array.isArray(f.tierras) && !f.tierras.some(r => /edificio/i.test(String(r[0] || '')))) {
    f.tierras.push(['Edificio de piedra de la alianza', '', '', 'Con habitaciones para los magi y los demás habitantes, apartado de la sociedad mundana. Es difícil asaltarlo, pero no aguantaría un asalto militar a gran escala sin magia.']);
    out.push('el edificio');
  }
  const P = f.hab.personas, magi = P.filter(p => p.g === 'consejo').length;
  let n = 0;
  [['turba', 'Grog', 'Guerrero'], ['sirvientes', 'Sirviente', 'Servicio de la casa'], ['artesanos', 'Artesano', 'Herrero, carpintero…']].forEach(([g, nom, ocu]) => {
    for (let i = P.filter(p => p.g === g).length; i < magi; i++) { P.push({ g: g, n: nom + ' ' + (i + 1), ocu: ocu }); n++; }
  });
  if (n) out.push(n + (n === 1 ? ' habitante' : ' habitantes'));
  return out;
}
/* a character of the saga as an inhabitant of a group (the editor's tab «Habitantes»), linked to its sheet */
function personaDe(g, pid, pj) {
  const v = (pj.virtudes || []).map(x => norm(x.n || '')).join(' | ');
  const p = { g: g, n: pj.nombre || 'Sin nombre', pj: pid, nac: parseInt(pj.nacimiento, 10) || '' };
  if (pj.genero === 'f' || pj.genero === 'm') p.gen = pj.genero === 'f' ? 'Mujer' : 'Hombre';
  if (g === 'consejo') { p.ocu = 'Magus' + (pj.casa ? ' de ' + pj.casa : ''); p.don = /don silencioso/.test(v) ? 'Silencioso' : /don estridente/.test(v) ? 'Estridente' : 'Estándar'; }
  else if (g === 'animales') p.ocu = 'Ser mágico' + (pj.concepto ? ': ' + pj.concepto : '');
  else p.ocu = pj.concepto || pj.tipo || '';
  return p;
}
function generar(f, vt, que) {
  const [ca] = curSeason();
  const ids = new Set(vt.map(e => e.id));
  const cuenta = id => vt.filter(e => e.id === id).length;
  const out = [];
  if (que.hab) {
    const ya = new Set(f.hab.personas.map(p => k2(p.n)));
    const pjs = Object.keys(DS().pj).map(id => DS().pj[id]).filter(p => p && p.nombre && p.publicado !== false);
    const donDe = p => { const v = (p.virtudes || []).map(x => k2(x.n)).join(' | '); return /don silencioso/.test(v) ? 'Silencioso' : /don estridente/.test(v) ? 'Estridente' : 'Estándar'; };
    const nac = p => parseInt(p.nacimiento, 10) || '';
    const gen = p => (p.genero === 'f' || p.genero === 'mujer' ? 'Mujer' : p.genero === 'm' || p.genero === 'hombre' ? 'Hombre' : '');
    let n = 0;
    pjs.forEach(p => {
      if (ya.has(k2(p.nombre))) return;
      const tipo = String(p.tipo || '');
      const g = /^(Magus|Maga)$/.test(tipo) ? 'consejo' : tipo === 'Aprendiz' ? 'aprendices' : tipo === 'Grog' ? 'turba' : 'companeros';
      const x = { g: g, n: p.nombre, nac: nac(p), gen: gen(p), ocu: g === 'consejo' ? 'Magus' + (p.casa ? ' de ' + p.casa : '') : tipo };
      if (g === 'consejo') x.don = donDe(p);
      f.hab.personas.push(x); n++;
    });
    // the core book's start: a grog for each magus
    const magi = f.hab.personas.filter(p => p.g === 'consejo').length, grogs = f.hab.personas.filter(p => p.g === 'turba').length;
    for (let i = grogs; i < magi; i++) { f.hab.personas.push({ g: 'turba', n: 'Grog ' + (i + 1), ocu: 'Soldado' }); n++; }
    // the servants and carters the covenant needs (section 4)
    for (let pasos = 0; pasos < 3; pasos++) {
      const c = calcHab(f);
      const fs = c.sirvReq - c.por.sirvientes.n, ft = c.transReq - c.por.transportistas.n;
      for (let i = 0; i < fs; i++) { f.hab.personas.push({ g: 'sirvientes', n: 'Sirviente ' + (c.por.sirvientes.n + i + 1), ocu: 'Servicio de la casa' }); n++; }
      for (let i = 0; i < ft; i++) { f.hab.personas.push({ g: 'transportistas', n: 'Transportista ' + (c.por.transportistas.n + i + 1), ocu: 'Traer suministros' }); n++; }
      if (fs <= 0 && ft <= 0) break;
    }
    // Living Conditions: a healthy or unhealthy place
    const cv = cuenta('ambiente-saludable-v1') - cuenta('ambiente-insalubre-t1');
    if (cv) f.hab.mods.cv = Math.max(-20, Math.min(20, cv * 10));
    if (ids.has('habitantes-leales-v1')) f.hab.mods.otros.push({ n: 'Habitantes Leales (hasta Lealtad Predominante +3)', pts: Math.max(0, 30 - calcHab(f).puntos) });
    if (ids.has('habitantes-rebeldes-t3')) f.hab.mods.otros.push({ n: 'Habitantes Rebeldes (hasta Lealtad Predominante −5)', pts: Math.min(0, -75 - calcHab(f).puntos) });
    out.push(n + (n === 1 ? ' habitante' : ' habitantes'));
  }
  if (que.aura) {
    // the start (core book): aura 3, and each Boon or Hook that changes it; or the one a Tribunal book gives the covenant (que.base)
    let nivel = que.base != null ? que.base : ids.has('sin-aura-t3') ? 0 : 3 + cuenta('aura-v1') - cuenta('aura-debil-t1');
    nivel = Math.max(0, nivel);
    if (!f.aura.hist.length) f.aura.hist.push({ a: parseInt(f.fundada, 10) || ca, base: nivel, act: nivel, res: 'Fundación' });
    if (!f.aura.area) f.aura.area = ids.has('aura-inmensa-v1') ? 'Inmensa (hasta unos 8 km)' : 'Normal';
    if (!f.aura.regio) f.aura.regio = ids.has('regio-v3') || ids.has('regio-v1') ? 'La alianza está en una regio' : ids.has('regio-t3') || ids.has('regio-t1') ? 'Regio cercana' : '';
    out.push('aura ' + nivel);
    que._aura = nivel;
  }
  if (que.fin) {
    if (!f.fin.fuentes.length) {
      // a Normal source; Wealth, Poverty and the Additional Source change it
      let cat = 'Normal';
      if (ids.has('riquezas-v3')) cat = 'Legendaria'; else if (ids.has('riquezas-v1')) cat = 'Abundante';
      if (ids.has('pobreza-t1')) cat = 'Exigua';
      // Natural Disaster: in the first five years of the saga (it is applied in Finanzas, when it happens); an Unknown one is not told
      const des = desastreDe(vt);
      if (!ids.has('pobreza-t3')) f.fin.fuentes.push(Object.assign({ n: 'Fuente principal de ingresos', tipo: cat, libras: FUENTES.find(x => x[0] === cat)[1] }, des && !des.desc ? { det: DESASTRE[des.id].det } : {}));
      if (des && !des.desc) out.push('Desastre Natural: aplícalo en Finanzas cuando ocurra');
      for (let i = 0; i < cuenta('fuente-de-ingresos-extra-v1'); i++) f.fin.fuentes.push({ n: 'Fuente de ingresos extra', tipo: 'Normal', libras: 100 });
      if (ids.has('deudas-t3') || ids.has('deudas-t1')) {
        const base = f.fin.fuentes.reduce((s, x) => s + numv(x.libras), 0);
        f.fin.varios.push({ n: 'Intereses de las Deudas', libras: Math.round(base * (ids.has('deudas-t3') ? 0.75 : 0.25)) });
      }
    }
    // the magi's labs in the web
    Object.keys(DS().lab || {}).forEach(id => { if (!f.fin.labs.some(l => l.id === id)) f.fin.labs.push({ id: id, n: DS().lab[id].n || id, uso: 1 }); });
    // the grogs: standard weapon and partial armour each
    if (!Object.keys(f.fin.armas).length) { const g = f.hab.personas.filter(p => p.g === 'turba').length; if (g) f.fin.armas = { arma: [0, g, 0], parcial: [0, g, 0] }; }
    if (ids.has('guerreros-veteranos-v1') || ids.has('ballesteros-v1')) out.push('recuerda la paga de los soldados');
    out.push('finanzas');
  }
  if (que.tes && !f.tes.hist.length) {
    // the money bought with Build Points: 10 pounds a point
    const dinero = f.pc.filter(r => /dinero|libras/i.test(String(r[0]) + ' ' + String(r[1]))).reduce((s, r) => s + (numv(r[2]) || 0) * 10, 0);
    if (dinero) { f.tes.hist.push({ n: 'Dinero inicial (Puntos de Construcción)', libras: dinero, a: parseInt(f.fundada, 10) || ca }); out.push('tesorería ' + dinero + ' £'); }
  }
  return out;
}
const k2 = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim();

/* ---------- the pages */
// in pounds with two decimals; with the very complex accounting, in pounds, shillings and pence
const num = x => (Math.round(x * 100) / 100).toLocaleString('es-ES', { maximumFractionDigits: 2 });
const libras = x => (contabilidad() === 'compleja' ? lsd(x) : num(x));
const unidad = t => (contabilidad() === 'compleja' ? t.replace(/^libras ?/, '') : t);   // «2 £ 5 s» already says it is money
function grid(head, body, cls) { return R.grid({ head: head, body: body, cls: cls || '' }); }
/* what the Tribunal book says of a magus of this covenant (data/alianzas.json and the generator sheets data/alianzas/gen-*.json):
   his House, age, favourite Arts and Ability and a short description, for the random generator; null when the book does not have him */
const nomN = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
async function prefsDelLibro(alianza, mago) {
  try {
    const B = await (await fetch('data/alianzas.json')).json();
    const b = (B.alianzas || []).find(x => nomN(x.n) === nomN(alianza) && (x.magos || []).some(m => nomN(m.n) === nomN(mago)));
    const lib = b && B.libros[b.ab];
    if (!lib || !lib.f) return null;
    const G = await (await fetch('data/alianzas/gen-' + lib.f + '.json')).json();
    const ms = (G[b.id] || {}).magos || {}, k = Object.keys(ms).find(n => nomN(n) === nomN(mago));
    const bm = b.magos.find(m => nomN(m.n) === nomN(mago)) || {};
    return k ? Object.assign({ casa: bm.casa || '', libro: lib.t }, ms[k]) : null;
  } catch (e) { return null; }
}
/* a magus of the census without a sheet: the random generator, with what the book says of him already chosen; the sheet made is his */
async function generaFicha(p, f, guarda, alianza) {
  const pref = Object.assign({ casa: (String(p.ocu || '').match(/de (\S.*)$/) || [])[1] || '', g: p.gen === 'Mujer' ? 'f' : p.gen === 'Hombre' ? 'm' : '' }, await prefsDelLibro(alianza, p.n) || {}, { nombre: p.n });
  const m = await import('./generapj.js');
  m.openGenerarPj('consejo', { pnj: esAjena(), para: alianza || 'la alianza', pref: pref, alCrear: async (pid, doc) => {
    p.pj = pid;
    if (!p.gen && doc.genero) p.gen = doc.genero === 'f' ? 'Mujer' : 'Hombre';
    if (!p.nac && doc.nacimiento) p.nac = doc.nacimiento;
    await guarda(f, 'Ficha de ' + (p.n || 'el magus') + ' creada y enlazada en el censo');
  } });
}
/* who lives in the covenant, by kind: a tall segmented bar (its share printed on each part that fits it) under the total, and a
   legend with how many of each (its table view). The parts go always in this order and colour (the categorical slots of the chart
   palette, css --hg-1…5), so a kind keeps its colour from one covenant to another */
const TIPOS_HAB = [['magos', 'Magos', g => g === 'consejo' || g === 'aprendices'], ['comp', 'Compañeros', g => g === 'companeros'],
  ['grogs', 'Grogs', g => ['turba', 'sirvientes', 'transportistas', 'jornaleros', 'especialistas', 'artesanos'].includes(g)],
  ['animales', 'Animales', g => g === 'animales'], ['otros', 'Otros habitantes', () => true]];
/* the grogs' and companions' roles, as the editor's tab «Habitantes» says them; the house of a magus is in his occupation («Magus de Flambeau») */
const ROL_NOM = { turba: 'Guerreros', sirvientes: 'Sirvientes', transportistas: 'Transportistas', jornaleros: 'Jornaleros', especialistas: 'Especialistas', artesanos: 'Especialistas' };
const subDe = (k, p) => {
  if (k === 'magos') { if (p.g === 'aprendices') return 'Aprendices'; const m = /^Magus de (.+)$/.exec(String(p.ocu || '').trim()); return m ? m[1].trim() : 'Sin casa'; }
  if (k === 'comp') return ROL_NOM[p.rol] || 'Sin rol';
  if (k === 'grogs') return ROL_NOM[p.g] || 'Otros';
  return null;
};
/* the chart of who lives in the covenant: a bar and a pie of two rings (the kinds inside; outside, each kind divided: the houses of the magi,
   the roles of the companions and of the grogs), a button to change from one to the other, and the legend with the numbers */
function graficoHabitantes(personas) {
  const P = (personas || []).filter(p => p && String(p.n || '').trim()), tot = P.length;
  const cuenta = TIPOS_HAB.map(([k, n, de]) => [k, n, 0, de, new Map()]);
  P.forEach(p => { const c = cuenta.find(x => x[3](p.g)); c[2]++; const sn = subDe(c[0], p) || c[1]; c[4].set(sn, (c[4].get(sn) || 0) + 1); });
  const partes = cuenta.map((x, i) => ({ k: x[0], n: x[1], v: x[2], i: i + 1, subs: [...x[4].entries()].map(([n, v]) => ({ n: n, v: v })).sort((a, b) => b.v - a.v || a.n.localeCompare(b.n, 'es')) })).filter(x => x.v > 0 || x.k !== 'otros');
  const pc = v => (tot ? Math.round(v / tot * 100) : 0);
  const bichos = cuenta.find(x => x[0] === 'animales')[2];
  const txt = x => x.n + ': ' + x.v + ' de ' + tot + ' (' + pc(x.v) + ' %)';
  const cabe = v => tot && v / tot >= 0.07;   // (a block too narrow for its share prints none: the legend says it)
  const tono = (x, j) => x.subs.length > 1 ? 'color-mix(in srgb, var(--hg-' + x.i + ') ' + Math.round(100 - j * 42 / (x.subs.length - 1)) + '%, var(--card))' : 'var(--hg-' + x.i + ')';
  const tipSub = (x, sb) => '<b>' + esc(x.n) + (x.subs.length > 1 ? ' · ' + esc(sb.n) : '') + '</b><br>' + sb.v + ' de ' + tot + ' · ' + pc(sb.v) + ' %';
  const box = h('figure', { class: 'hab-graf' }, [
    h('figcaption', { class: 'hab-graf-t' }, [h('b', { text: String(tot) }), h('span', { text: (tot === 1 ? ' habitante' : ' habitantes') + (bichos ? ': ' + (tot - bichos) + (tot - bichos === 1 ? ' persona y ' : ' personas y ') + bichos + (bichos === 1 ? ' animal' : ' animales') : '') })])]);   // (the sheet's «Población» counts the people only)
  if (!tot) { box.appendChild(h('p', { class: 'fh', text: 'Todavía no vive nadie en la alianza.' })); return box; }
  const aria = 'Habitantes por tipo: ' + partes.filter(x => x.v).map(txt).join('; ');
  // the bar: each kind in its colour, divided in tones of it
  const barra = h('div', { class: 'hab-graf-b', role: 'img', 'aria-label': aria }, partes.filter(x => x.v).map(x => h('div', { class: 'hab-graf-g', style: 'flex-grow:' + x.v }, x.subs.map((sb, j) =>
    h('span', { class: 'hab-graf-p', style: 'flex-grow:' + sb.v + ';background:' + tono(x, j) + (x.i === 4 ? ';color:var(--hg-t4)' : ''), tabindex: '0', 'data-tip': tipSub(x, sb), 'aria-label': (x.subs.length > 1 ? x.n + ', ' : '') + txt({ n: sb.n, v: sb.v }) }, cabe(sb.v) ? pc(sb.v) + ' %' : '')))));
  // the pie of two rings
  const CX = 110, CY = 110, pt = (r, a) => (CX + r * Math.cos(a)).toFixed(2) + ' ' + (CY + r * Math.sin(a)).toFixed(2);
  const anillo = (r0, r1, a0, a1) => {
    if (a1 - a0 >= Math.PI * 2 - 1e-6) { const m = a0 + Math.PI; return 'M' + pt(r1, a0) + ' A' + r1 + ' ' + r1 + ' 0 1 1 ' + pt(r1, m) + ' A' + r1 + ' ' + r1 + ' 0 1 1 ' + pt(r1, a0) + ' M' + pt(r0, a0) + ' A' + r0 + ' ' + r0 + ' 0 1 0 ' + pt(r0, m) + ' A' + r0 + ' ' + r0 + ' 0 1 0 ' + pt(r0, a0) + ' Z'; }
    const big = a1 - a0 > Math.PI ? 1 : 0;
    return 'M' + pt(r1, a0) + ' A' + r1 + ' ' + r1 + ' 0 ' + big + ' 1 ' + pt(r1, a1) + ' L' + pt(r0, a1) + ' A' + r0 + ' ' + r0 + ' 0 ' + big + ' 0 ' + pt(r0, a0) + ' Z';
  };
  let svg = '<svg viewBox="0 0 220 220" role="img" aria-label="' + esc(aria) + '">', a0 = -Math.PI / 2;
  partes.filter(x => x.v).forEach(x => {
    const g1 = a0 + x.v / tot * Math.PI * 2;
    svg += '<path class="hab-pie-s" d="' + anillo(40, 68, a0, g1) + '" fill-rule="evenodd" style="fill:var(--hg-' + x.i + ')" data-tip="' + esc('<b>' + esc(x.n) + '</b><br>' + x.v + ' de ' + tot + ' · ' + pc(x.v) + ' %') + '"/>';
    let s0 = a0;
    x.subs.forEach((sb, j) => { const s1 = s0 + sb.v / tot * Math.PI * 2; svg += '<path class="hab-pie-s" d="' + anillo(72, 104, s0, s1) + '" fill-rule="evenodd" style="fill:' + tono(x, j) + '" data-tip="' + esc(tipSub(x, sb)) + '"/>'; s0 = s1; });
    a0 = g1;
  });
  svg += '<text x="110" y="118" text-anchor="middle" class="hab-pie-n">' + tot + '</text></svg>';
  const tarta = h('div', { class: 'hab-graf-pie', html: svg, hidden: true });
  const vista = { barra: barra, tarta: tarta }, botones = {};
  const ver = k => { Object.keys(vista).forEach(x => { vista[x].hidden = x !== k; botones[x].setAttribute('aria-pressed', x === k ? 'true' : 'false'); }); };
  const sw = h('div', { class: 'hab-graf-sw', role: 'group', 'aria-label': 'Forma del gráfico' }, [['barra', 'Barra'], ['tarta', 'Tarta']].map(([k, t]) => (botones[k] = h('button', { type: 'button', class: 'btn ghost', onclick: () => ver(k) }, t))));
  box.firstChild.appendChild(sw);
  box.appendChild(barra); box.appendChild(tarta);
  tipOn(box); ver('barra');
  // the legend: each kind with its number and, under it, what it is made of
  box.appendChild(h('ul', { class: 'hab-graf-l' }, partes.map(x => h('li', null, [h('i', { class: 'hg-' + x.i, 'aria-hidden': 'true' }), h('span', { class: 'hg-l-t' }, [h('span', null, [document.createTextNode(x.n + ' '), h('b', { text: String(x.v) }), x.v && !cabe(x.v) ? h('span', { class: 'fh', text: ' · ' + pc(x.v) + ' %' }) : null]),
    x.subs.length > 1 ? h('span', { class: 'fh hg-l-s', text: x.subs.map(sb => sb.n + ' ' + sb.v).join(' · ') }) : null])]))));
  return box;
}
/* the inhabitants by sex: the whole (a pie), and by kind (magi, companions, grogs, others), with those whose sex is not written apart; the
   magical animals are left out. Under it, the average age of each sex */
function graficoGenero(personas) {
  const P = (personas || []).filter(p => p && String(p.n || '').trim() && p.g !== 'animales'), cuenta = k => P.filter(p => genDe(p) === k).length;
  const hm = cuenta('Hombre'), mj = cuenta('Mujer'), sin = P.length - hm - mj;
  const cajas = new Set(); // (a person is counted once, in the first kind that has it)
  const tipos = TIPOS_HAB.filter(x => x[0] !== 'animales' && x[0] !== 'otros').concat([TIPOS_HAB[4]]).map(([k, n, de]) => {
    const L = P.filter(p => !cajas.has(p) && de(p.g));
    L.forEach(p => cajas.add(p));
    return { n: n, h: L.filter(p => genDe(p) === 'Hombre').length, m: L.filter(p => genDe(p) === 'Mujer').length, s: L.filter(p => !genDe(p)).length };
  }).filter(x => x.h + x.m + x.s > 0);
  const media = k => { const E = P.filter(p => genDe(p) === k).map(edadDe).filter(e => e != null); return E.length ? Math.round(E.reduce((t, e) => t + e, 0) / E.length) : null; };
  const box = h('figure', { class: 'hab-graf hab-gen' }, [h('figcaption', { class: 'hab-graf-t' }, [h('b', { text: 'Por género' }), h('span', { text: ' · ' + P.length + (P.length === 1 ? ' persona' : ' personas') })])]);
  if (!P.length) return box;
  const C = { h: 'var(--hg-1)', m: 'var(--hg-5)', s: 'var(--ink-4, #999)' };
  const items = [{ n: 'Hombres', v: hm, c: C.h }, { n: 'Mujeres', v: mj, c: C.m }].concat(sin ? [{ n: 'Sin indicar', v: sin, c: C.s }] : []);
  const series = [{ n: 'Hombres', v: tipos.map(x => x.h), color: C.h }, { n: 'Mujeres', v: tipos.map(x => x.m), color: C.m }].concat(sin ? [{ n: 'Sin indicar', v: tipos.map(x => x.s), color: C.s }] : []);
  box.appendChild(h('div', { class: 'cov-graf-g' }, [R.pie({ items: items, unit: 'personas', cap: 'Hombres y mujeres' }), R.chart({ kind: 'bars', x: tipos.map(x => x.n), series: series, y: 'Personas', cap: 'Por tipo de habitante', zero: true })]));
  const eh = media('Hombre'), em = media('Mujer');
  box.appendChild(R.stats({ items: [{ l: 'Hombres', v: String(hm), s: eh != null ? 'edad media ' + eh : '' }, { l: 'Mujeres', v: String(mj), s: em != null ? 'edad media ' + em : '' }].concat(sin ? [{ l: 'Sin indicar', v: String(sin), s: 'ponlo en su ficha o en el censo' }] : []) }));
  return box;
}
function viewHabitantes(content, f, can, guarda, alianza) {
  const c = calcHab(f), hb = f.hab;
  if (!hb.personas.length) {
    content.appendChild(h('p', { class: 'note', text: can ? 'El censo está vacío: «Generar desde la creación» pone a los personajes de la saga, un grog por magus y los sirvientes y transportistas que hacen falta; luego se edita con «Editar habitantes».' : 'El máster aún no ha hecho el censo de la alianza.' }));
    return;
  }
  content.appendChild(graficoHabitantes(hb.personas));
  content.appendChild(graficoGenero(hb.personas));
  content.appendChild(R.stats({ items: [{ l: 'Población', v: String(c.poblacion) }, { l: 'Hombres', v: String(c.hombres) }, { l: 'Mujeres', v: String(c.mujeres), s: 'fecundas (15-40): ' + c.fecundas },
    { l: 'Puntos de habitantes', v: String(c.ph) }, { l: 'Grogs de partida', v: String(c.grogReq), s: 'tiene ' + c.por.turba.n }, { l: 'Sirvientes requeridos', v: String(c.sirvReq), s: 'tiene ' + c.por.sirvientes.n + (c.sirvObj ? '; ' + c.sirvObj + ' menos por objetos' : '') }, { l: 'Transportistas requeridos', v: String(c.transReq), s: 'tiene ' + c.por.transportistas.n + (c.transObj ? '; ' + c.transObj + ' menos por objetos' : '') }] }));
  const faltan = [c.grogReq > c.por.turba.n ? 'faltan ' + (c.grogReq - c.por.turba.n) + ' grogs (uno por magus en la turba, como al fundar la alianza)' : '', c.sirvReq > c.por.sirvientes.n ? 'faltan ' + (c.sirvReq - c.por.sirvientes.n) + ' sirvientes' : '', c.transReq > c.por.transportistas.n ? 'faltan ' + (c.transReq - c.por.transportistas.n) + ' transportistas' : ''].filter(Boolean);
  if (faltan.length) content.appendChild(h('p', { class: 'note warn', text: 'Para los puntos de habitantes que tiene, ' + faltan.join(' y ') + ' (Alianzas, sección 4).' }));
  const comp = GRUPOS.filter(([g]) => c.por[g].n).map(([g, n]) => [n, String(c.por[g].n), String(c.por[g].pts)]);
  const parteTxt = k => (parteDe(hb.mods, k) !== 1 ? 'sobre ' + (PARTES.find(x => Number(x[0]) === parteDe(hb.mods, k)) || ['', num(parteDe(hb.mods, k))])[1].toLowerCase() + ' de la alianza' : '');
  const nombre = (L, v) => { const x = L.find(o => o[0] === numv(v)); return x ? x[1].replace(/ \([^)]*\)$/, '') : ''; };
  const leal = [['Lealtad Base', String(c.base), 'media del Don de los ' + c.consejo + ' del concilio'], ['Condiciones de vida', String(modPts(hb.mods, 'cv')), parteTxt('cv')],
    ['Equipo', String(modPts(hb.mods, 'equipo')), [nombre(EQUIPO, hb.mods.equipo), parteTxt('equipo')].filter(Boolean).join(', ')],
    ['Dinero', String(modPts(hb.mods, 'finanzas')), [nombre(DINERO, hb.mods.finanzas), parteTxt('finanzas')].filter(Boolean).join(', ')]]
    .concat(c.pension ? [['Pensión a los retirados', String(c.pension), 'la mitad del Salario hasta su fallecimiento']] : [])
    .concat(c.esp.map(x => [x.n, x.cuenta ? String(x.pts) : '—', x.quien + ': Presencia ' + x.pre + ' + ' + x.de + ' ' + x.hab + (x.cuenta ? '' : ' (no cuenta: una persona lleva dos tareas como mucho)')]))
    .concat([['Familiaridad', String(c.familiaridad), '2 por año desde la fundación, hasta compensar la Lealtad Base' + (c.llegados ? '; la media de los ' + c.gente + ' habitantes, de los que ' + c.llegados + (c.llegados === 1 ? ' llegó' : ' llegaron') + ' más tarde y ' + (c.llegados === 1 ? 'lleva' : 'llevan') + ' menos años con los magi' : '')]])
    .concat((hb.mods.otros || []).map(o => [o.n || 'Otro', String(numv(o.pts)), ''])).concat(filasSucesos(hb)).concat([['Puntos de lealtad', String(c.puntos), ''], ['Lealtad Predominante', (c.pred > 0 ? '+' : '') + c.pred, '']]);
  content.appendChild(R.cols({ items: [[{ t: 'h3', x: 'Composición' }, { t: 'grid', head: ['Grupo', 'Personas', 'Puntos'], body: comp, cls: 'narrow' }],
    [{ t: 'h3', x: 'Lealtad' }, { t: 'grid', head: ['Concepto', 'Puntos', ''], body: leal, cls: 'narrow' }]] }));
  if (c.consejo) content.appendChild(vistaPuntuacion(c.pred));
  if (c.disc) content.appendChild(h('details', { class: 'hj-g', open: true }, [h('summary', { text: 'Disciplina Predominante · ' + (c.disc.pred > 0 ? '+' : '') + c.disc.pred }),
    grid(['Concepto', 'Puntos', ''], c.disc.filas.map(r => [r[0], String(r[1]), r[2]]).concat([['Puntos de disciplina', String(c.disc.puntos), ''], ['Disciplina Predominante', (c.disc.pred > 0 ? '+' : '') + c.disc.pred, 'modifica las tiradas de las obligaciones de los habitantes (la Atención de los grogs de guardia…)']]), 'narrow'),
    h('p', { class: 'fh', text: TXT_DISCIPLINA })]));
  const vs = vistaSucesos(hb); if (vs) content.appendChild(vs);
  const tb = tablaDe(f), T = PTS_TABLA[tb];
  content.appendChild(h('p', { class: 'fh', text: 'Puntos de habitante de una alianza de ' + (tb === 'vo' ? 'Verano u Otoño' : 'Primavera o Invierno') + ': magus ' + T.magus[0] + ', compañero ' + T.comp[0] + ', especialista o artesano ' + T.esp[0]
    + ', otro habitante ' + T.otro[0] + ', caballo 1; los que se mantienen solos y los trabajadores de las fuentes de ingresos no cuentan. Una cifra escrita en el censo manda sobre la tabla.' + (hb.natalidad ? ' Natalidad: ' + hb.natalidad + '.' : '') }));
  content.appendChild(h('h3', { text: 'Censo' }));
  if (hb.personas.some(p => p.obj)) content.appendChild(h('p', { class: 'fh', text: TXT_OBJ }));
  if (Array.isArray(hb.objSirv) && hb.objSirv.length) content.appendChild(h('p', { class: 'fh', text: 'Objetos que hacen de sirvientes o transportistas («Alianzas», pág. 93; cada magnitud de su efecto vale por uno): ' + hb.objSirv.map(o => (o.n || 'Objeto') + ' (' + numv(o.mag) + (numv(o.mag) === 1 ? ' magnitud' : ' magnitudes') + ', ' + (o.para === 'transportistas' ? 'transportistas' : 'sirvientes') + ')').join('; ') + '.' }));
  if (hb.personas.some(p => nvDe(p))) content.appendChild(h('p', { class: 'note warn', text: 'Hay magi o compañeros que viven peor para ahorrar («Alianzas», pág. 87): ' + NIVEL_BAJO_TXT }));
  GRUPOS.forEach(([g, n]) => {
    const L = hb.personas.filter(p => p.g === g);
    if (!L.length) return;
    const lleg = L.some(p => numv(p.llegada));
    const head = ['Nombre', 'Nacimiento', 'Edad'].concat(lleg ? ['Llegada'] : []).concat(['Género', g === 'consejo' ? 'Don' : 'Ocupación', 'Puntos', 'Notas']);
    const body = L.map(p => [p.n, String(nacDe(p) || ''), edadDe(p) != null ? String(edadDe(p)) : ''].concat(lleg ? [String(p.llegada || '')] : []).concat([genDe(p) || '—', g === 'consejo' ? ((DONES.find(d => d[0] === (p.don || '')) || DONES[0])[1] + (p.ocu ? ' · ' + p.ocu : '')) : [p.ocu || '', p.obj ? 'lo hace un objeto encantado: ' + p.obj : ''].filter(Boolean).join(' · '), String(ptsDe(f, p)) + (nvDe(p) ? ' (' + (nvDe(p) === 'pobre' ? 'empobrecido' : 'como los habitantes') + ')' : ''), p.nota || '']));
    const det = h('details', { class: 'hj-g', open: L.length <= 25 ? true : null }, [h('summary', { text: n + ' · ' + L.length + (L.length === 1 ? ' persona' : ' personas') + ' · ' + c.por[g].pts + (c.por[g].pts === 1 ? ' punto' : ' puntos') }), grid(head, body)]);
    // who has a character sheet (a player's or an NPC's): their name takes there
    det.querySelectorAll('tbody tr').forEach((tr, i) => {
      const p = L[i], td = tr.firstElementChild;
      if (p && p.pj && td) td.replaceChildren(h('a', { href: '#pj--' + p.pj, text: p.n || 'Sin nombre' }));
      // a magus without a sheet: «Generar ficha», with his preferences from the Tribunal book
      else if (p && td && g === 'consejo' && can && guarda && S.db && canWrite()) td.replaceChildren(h('span', { class: 'hj-nom' }, [p.n || 'Sin nombre', ' ',
        h('button', { type: 'button', class: 'btn ghost', title: 'Generar al azar la ficha de ' + (p.n || 'este magus') + ' (como PNJ), con lo que dice de él su libro de Tribunal', onclick: () => generaFicha(p, f, guarda, alianza) }, 'Generar ficha')]));
      // (their portrait, or the picture of their kind)
      if (p && td) { td.classList.add('hj-con-img'); td.prepend(retratoDe(p, 'img-xs')); }
    });
    content.appendChild(det);
  });
}
function viewAura(content, f) {
  const a = f.aura;
  content.appendChild(R.stats({ items: [{ l: 'Nivel', v: String(sagaAura()), s: esAjena() ? 'el aura de la alianza' : 'el aura de la saga' }, { l: 'Área', v: a.area || '—' }, { l: 'Regio', v: a.regio || '—' }] }));
  { const g = auraVis(); g.update({ nivel: sagaAura(), tipo: a.tipo || 'magica', enRegio: !!a.enRegio, regiones: a.regiones || [] }); content.appendChild(h('div', { class: 'hoja-aura hoja-aura-sola' }, g.el)); }
  if (!a.hist.length) { content.appendChild(h('p', { class: 'note', text: 'Sin historia del aura todavía.' })); return; }
  const H = a.hist.slice().sort((x, y) => numv(x.a) - numv(y.a));
  content.appendChild(R.chart({ kind: 'step', x: H.map(x => String(x.a)), series: [{ n: 'Nivel actual', v: H.map(x => numv(x.act !== '' && x.act != null ? x.act : x.base)) }], y: 'Nivel del aura', cap: 'Evolución del aura', ymin: 0 }));
  content.appendChild(grid(['Año', 'Nivel base', 'Nivel actual', 'Peones gastados', 'Modificador', 'Resultado', 'Dados de pifia'], H.map(x => [x.a, x.base, x.act, x.peones, x.mod, x.res, x.pifia].map(v => String(v == null ? '' : v)))));
}
/* the three ways to keep the accounts (Covenants, section 5): the master's choice, in saga/estado → contabilidad */
const MODOS = [
  ['ninguna', 'Simple: sin contabilidad', 'No se llevan cuentas: el narrador decide cuándo sobra o falta dinero y lo apunta en la tesorería. Va bien con alianzas muy ricas o sagas fantásticas; cuidado con que no parezca que hay fondos ilimitados.'],
  ['estandar', 'Estándar', 'La del libro: los ingresos de las fuentes y los gastos anuales por categorías, en libras enteras, calculados con los puntos de habitantes, de laboratorio y de armas.'],
  ['compleja', 'Compleja: hasta el último penique', 'Como la estándar y, además, cada gasto e ingreso se apunta al detalle, en libras, chelines y peniques y con su categoría; las cuentas del año se comparan con lo previsto. Para alianzas muy pobres o sagas mundanas o comerciales.']];
function contabilidadSec() {
  const cur = contabilidad();
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-cont-h' }, [h('h2', { class: 'm-h', id: 'm-cont-h', text: 'Contabilidad de la alianza' }),
    h('p', { class: 'doc-blurb', text: '«Alianzas» (sección 5: Riqueza y pobreza) trae las cuentas estándar y dos opciones: sin contabilidad o con una contabilidad extremadamente compleja. Elige cómo las lleváis; cambia la pestaña Finanzas de la ficha de la alianza y los movimientos de tesorería.' })]);
  const box = h('div', { class: 'cont-modos', role: 'radiogroup', 'aria-labelledby': 'm-cont-h' });
  MODOS.forEach(([k, t, d]) => {
    const r = h('input', { type: 'radio', name: 'cont-modo', value: k, checked: k === cur ? true : null, disabled: canWrite() ? null : true });
    r.addEventListener('change', async () => { if (r.checked && !(await writeEstado({ contabilidad: k }, 'Contabilidad: ' + t.toLowerCase()))) r.checked = false; marca(box); });
    box.appendChild(h('label', { class: 'cont-modo' + (k === cur ? ' on' : '') }, [r, h('span', null, [h('b', { text: t }), h('small', { text: d })])]));
  });
  sec.appendChild(box);
  return sec;
}
function estudioSec() {
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-est-h' }, [h('h2', { class: 'm-h', id: 'm-est-h', text: 'Estudio de libros' }),
    h('p', { class: 'doc-blurb', text: 'Una summa no da PX por encima de su nivel: al llegar a él, el personaje deja de ganar (si le faltan 5 PX y el estudio daría 8, entran 5). Aquí eliges qué pasa con los PX extra de las Virtudes (el Bono de Estudio) en esa estación: el Lector Perceptivo nunca los suma por encima del nivel.' })]);
  const c = h('input', { type: 'checkbox', checked: extrasEstudio() ? true : null, disabled: canWrite() ? null : true });
  c.addEventListener('change', async () => { if (!(await writeEstado({ extrasEstudio: c.checked }, 'Estudio de libros: ' + (c.checked ? 'los extras de Virtudes suman' : 'todo con el tope de la summa')))) c.checked = !c.checked; });
  sec.appendChild(h('label', { class: 'cont-modo' }, [c, h('span', null, [h('b', { text: 'Los PX extra de las Virtudes (Bono de Estudio) se suman aunque la summa llegue a su nivel' }), h('small', { text: 'Activada: la Calidad de la summa se corta en lo que falta para su nivel y el Bono de Estudio se suma encima. Desactivada: el tope vale para todo.' })])]));
  return sec;
}
// the option chosen, marked (the page of the options is not drawn again when the saga changes)
const marca = box => box.querySelectorAll('.cont-modo').forEach(l => l.classList.toggle('on', !!l.querySelector('input:checked')));
/* how much vis the saga has («Alianzas», pág. 98), in «Opciones» (master.js), beside the accounting: the master's (saga/estado
   visNivel; also chosen on creating the saga, js/cuenta.js). It gives the pawns of the covenant's vis sources that have none written */
function visSec() {
  const cur = visNivel((fichaCruda() || {}).fin);
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-vis-h' }, [h('h2', { class: 'm-h', id: 'm-vis-h', text: 'Vis de la saga' }),
    h('p', { class: 'doc-blurb', text: '«Alianzas» (pág. 98) deja al grupo decidir cuánto vis hay en la saga. Junto con lo productiva que sea cada fuente de vis de la ficha de la alianza, decide cuántos peones da al año la que no los tiene escritos. La reserva, las fuentes y los movimientos están en la hoja «Vis» de la ficha de la alianza.' })]);
  const box = h('div', { class: 'cont-modos', role: 'radiogroup', 'aria-labelledby': 'm-vis-h' });
  VIS_NIVELES.forEach(([k, t]) => {
    const r = h('input', { type: 'radio', name: 'vis-nivel', value: k, checked: k === cur ? true : null, disabled: canWrite() ? null : true });
    r.addEventListener('change', async () => { if (r.checked && !(await writeEstado({ visNivel: k }, 'Vis de la saga: ' + t.toLowerCase()))) r.checked = false; marca(box); });
    box.appendChild(h('label', { class: 'cont-modo' + (k === cur ? ' on' : '') }, [r, h('span', null, [h('b', { text: t }), h('small', { text: VIS_NIVEL_TXT[k] })])]));
  });
  sec.appendChild(box);
  sec.appendChild(tablaProd());
  sec.appendChild(h('p', { class: 'fh' }, [h('a', { href: '#alianza--propia--vis', text: 'La vis de la alianza' })]));
  return sec;
}
function viewFinanzas(content, f, vt, guarda) {
  labData();
  const modo = contabilidad();
  const saldo0 = (movimientos(f).slice(-1)[0] || { saldo: 0 }).saldo;
  content.appendChild(h('p', { class: 'fh cont-aviso' }, [h('b', { text: 'Contabilidad: ' + MODOS.find(m => m[0] === modo)[1] + '. ' }),
    document.createTextNode(S.owner === true ? 'Se cambia en la página «Opciones», pestaña «Contabilidad y vis».' : 'La elige el máster.')]));
  // without accounting: only the treasury, and the surpluses or deficits the storyguide puts in
  if (modo === 'ninguna') {
    content.appendChild(R.stats({ items: [{ l: 'Tesorería', v: libras(saldo0), s: unidad('libras') }] }));
    content.appendChild(h('p', { class: 'note', text: 'Sin contabilidad: no se calculan ingresos ni gastos. Cuando el narrador decida que hay un excedente o un déficit, se apunta como un movimiento de tesorería.' }));
    if (canWrite()) { const [ca, ce] = curSeason(); content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => openTesEditor(null, ca, ce) }, 'Apuntar un excedente o un déficit'))); }
    return;
  }
  const c = calcFin(f, calcHab(f), vt), saldo = saldo0;
  content.appendChild(R.stats({ items: [{ l: 'Ingresos', v: libras(c.ingresos), s: unidad('libras al año') }, { l: 'Gastos', v: libras(c.bruto), s: 'antes del ahorro' }, { l: 'Gastos totales', v: libras(c.total), s: 'tras el ahorro de costes' },
    { l: 'Balance', v: libras(c.balance), s: unidad('libras al año') }, { l: 'Tesorería', v: libras(saldo), s: unidad('libras') }] }));
  content.appendChild(R.stats({ items: [{ l: 'Puntos de habitantes', v: String(calcHab(f).ph) }, { l: 'Puntos de laboratorios', v: num(c.plab) }, { l: 'Puntos de armas y armaduras', v: String(c.parmas) }, { l: 'Ahorro de costes', v: '−' + libras(c.ahorrado) }] }));
  const ed = (parte, t) => { content.appendChild(h('h3', { text: t })); if (guarda && canWrite()) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => editFinanzas(f, guarda, vt, parte) }, 'Editar'))); };
  graficasFin(content, f, c);
  ed('vida', 'Nivel de vida');
  const nv = nivelVida(f);
  content.appendChild(grid(['Grupo', 'Condiciones de Vida', 'Origen'], VIDA.map(([k, n]) => [n, (nv[k].mod > 0 ? '+' : '') + nv[k].mod, nv[k].manual ? 'Puesto aquí (la tabla da ' + (nv[k].auto > 0 ? '+' : '') + nv[k].auto + ')' : 'La tabla de Puntos de Habitantes'])));
  content.appendChild(h('p', { class: 'fh', text: 'Se resta de las tiradas de Envejecimiento. En la ficha de cada personaje sale el de su grupo (y, en un magus, la mitad de la Salubridad de su laboratorio).' }));
  ed('fuentes', 'Fuentes de ingresos');
  const hc = calcHab(f), prod = hc.consejo ? productividad(hc.pred) : '';
  if (prod) content.appendChild(h('p', { class: 'note warn', text: prod }));
  // the Natural Disaster: the master applies it when it happens (an Unknown one is only shown to the master)
  const des = desastreDe(vt || []);
  if (des && (!des.desc || S.owner === true)) {
    const D = DESASTRE[des.id], fp = fuentePrincipal(f);
    const kids = [h('b', { text: 'Desastre Natural (Traba ' + des.valor + (des.desc ? ', Desconocida' : '') + '). ' }), document.createTextNode(D.t + ' ')];
    if (f.fin.desastre) kids.push(document.createTextNode('Ocurrió en ' + f.fin.desastre + '.'));
    else if (guarda && S.owner === true && fp) kids.push(h('button', { type: 'button', class: 'btn ghost', onclick: async () => {
      const [ca] = curSeason();
      fp.libras = Math.round(D.f(numv(fp.libras)) * 100) / 100; fp.det = D.hecho; f.fin.desastre = ca;
      await guarda(f, 'Desastre Natural aplicado: ' + (fp.n || 'la fuente principal') + (numv(fp.libras) ? ' da ahora ' + num(fp.libras) + ' libras al año' : ' ya no da ingresos'));
    } }, 'Aplicar el Desastre Natural ahora'));
    content.appendChild(h('p', { class: 'note' }, kids));
  }
  if (f.fin.fuentes.length) content.appendChild(grid(['Fuente', 'Tipo', 'Detalle', 'Beneficio anual (libras)'], f.fin.fuentes.map(x => { const md = modDelAnio(x); return [x.n, [x.tipo || '', (FUENTES_LIBRO.find(z => z.k === x.clase) || {}).n || ''].filter(Boolean).join(' · '), [x.det || '', md ? 'Este año: ' + md[1] + ' ×' + num(numv(x.anioM)) + ' (de ' + libras(numv(x.libras)) + ')' : ''].filter(Boolean).join(' · '), libras(librasFuente(x))]; }).concat([['Total', '', '', libras(c.ingresos)]]), 'total'));
  if (f.fin.fuentes.length) {
    const [ca] = curSeason(), hecho = numv(f.fin.modAnio) === ca;
    const ult = (f.fin.modHist || []).filter(x => numv(x.a) === ca);
    content.appendChild(h('p', { class: 'fh', text: 'Modificadores a los Ingresos («Alianzas», pág. 79): ' + (hecho ? 'los de ' + ca + ' ya están puestos' + (ult.length ? ' (' + ult.map(x => x.n + ': ' + x.k + (x.solo ? ', solo este año' : '')).join('; ') + ')' : ': Statu Quo en todas') + '.' : 'cada año, el narrador elige o tira el de cada fuente; aún no se han puesto los de ' + ca + '.') }));
    if (guarda && S.owner === true) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => openModIngresos(f, guarda) }, (hecho ? 'Cambiar los ' : 'Poner los ') + 'Modificadores a los Ingresos de ' + ca)));
  }
  else content.appendChild(h('p', { class: 'note', text: 'Sin fuentes de ingresos. Al crear la alianza tiene una Normal (unas 100 libras al año), que cambian Riquezas, Pobreza y Fuente de Ingresos Extra.' }));
  content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => openFuentesLibro(f.fin.fuentes.map(x => x.clase).filter(Boolean)) }, 'Las fuentes de ingresos del libro')));
  // (the vis sources are in the sheet of Vis, not here)
  ed('gastos', 'Gastos anuales');
  content.appendChild(grid(['Gasto', 'Regla', 'Puntos', 'Libras'], c.gastos.map(g => [g[0], g[1], g[2] === '' ? '' : num(g[2]), libras(g[3])]).concat([['Total', '', '', libras(c.bruto)]]), 'total'));
  content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', title: 'Los gastos varios: viajes, edificios, caballos, libros…', onclick: () => import('./precios.js').then(m => m.openPrecios()) }, 'Lista de precios')));
  const inf = propuestaInflacion(f, c);
  content.appendChild(h('p', { class: 'fh' }, [h('b', { text: 'Inflación («Alianzas», pág. 88): ' }), document.createTextNode(inf.txt)].concat(inf.sube != null && guarda && S.owner === true ? [document.createTextNode(' '), h('button', { type: 'button', class: 'btn ghost', onclick: async () => {
    const fin = f.fin, [ca] = curSeason();
    fin.inflacion = r2((numv(fin.inflacion) || 0) + inf.sube); fin.inflAnio = ca; fin.inflGastos = r2(inf.gastos);
    await guarda(f, inf.sube ? 'Inflación de ' + ca + ': sube ' + inf.sube + (inf.sube === 1 ? ' libra' : ' libras') + ', queda en ' + num(fin.inflacion) : 'Inflación de ' + ca + ': no sube');
  } }, inf.sube ? 'Subirla ' + inf.sube + (inf.sube === 1 ? ' libra' : ' libras') : 'Apuntar que este año no sube')] : [])));
  ed('ahorro', 'Ahorro de costes');
  if (c.ahorro.length) content.appendChild(grid(['Concepto', 'Regla', 'Ahorro'], c.ahorro.map(a => [a[0], a[1], '−' + libras(a[2])]).concat([['Total', '', '−' + libras(c.ahorrado)]]), 'total'));
  else content.appendChild(h('p', { class: 'note', text: 'Sin ahorro: los jornaleros y los artesanos del censo, y los objetos y rituales mágicos, lo dan.' }));
  const labs = labsFin(f.fin).map(l => { const p = labPts(l); return [l.n || (DS().lab[l.id] || {}).n || 'Laboratorio', p.m != null ? (p.m > 0 ? '+' : '') + p.m : '', num(p.pts), String(numv(l.uso) || 1), num(p.pts * (numv(l.uso) || 1))]; });
  const armas = ARMAS.map(([k, n, cs]) => [n].concat([0, 1, 2].map(i => (cs[i] == null ? '—' : String(numv((f.fin.armas[k] || [])[i]) || 0) + ' × ' + cs[i]))).concat([String(cs.reduce((t, v, i) => t + (v ? v * (numv((f.fin.armas[k] || [])[i]) || 0) : 0), 0))]));
  if (guarda && canWrite()) content.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => editFinanzas(f, guarda, vt, 'labs') }, 'Editar los laboratorios'), h('button', { type: 'button', class: 'btn ghost', onclick: () => editFinanzas(f, guarda, vt, 'armas') }, 'Editar las armas y armaduras')]));
  content.appendChild(R.cols({ items: [[{ t: 'h3', x: 'Puntos de laboratorio' }, labs.length ? { t: 'grid', head: ['Laboratorio', 'Mantenimiento', 'Puntos', 'Uso', 'Total'], body: labs.concat([['Total', '', '', '', num(c.plab)]]), cls: 'narrow total' } : { t: 'p', x: 'Sin laboratorios.' }],
    [{ t: 'h3', x: 'Puntos de armas y armaduras' }, { t: 'grid', head: ['Equipo'].concat(CALIDAD).concat(['Puntos']), body: armas.concat([['Total', '', '', '', String(c.parmas)]]), cls: 'narrow total' }]] }));
  if (modo === 'compleja') cuentasDelAnio(content, c);
  // the storyguide's hooks («Alianzas», pág. 81)
  if (S.owner === true) content.appendChild(h('details', { class: 'hj-g' }, [h('summary', { text: 'Ideas para historias: Riqueza y Pobreza («Alianzas», pág. 81; solo lo ve el máster)' }), h('ul', {}, IDEAS_RIQUEZA.map(t => h('li', { text: t })))]));
}
/* the charts of the economy: where the pounds go, income against expenses, and the treasury over the years */
function graficasFin(content, f, c) {
  const G = c.gastos.filter(g => numv(g[3]) > 0);
  if (G.length) content.appendChild(R.chart({ kind: 'bars', x: G.map(g => g[0]), series: [{ n: 'Libras al año', v: G.map(g => r2(numv(g[3]))) }], y: 'Libras', cap: 'Gastos anuales' }));
  const [ca] = curSeason(), L = movimientos(f);
  if (L.length > 1) {
    const porAnio = new Map(); L.forEach(m => { if (m.anio) porAnio.set(Number(m.anio), m.saldo); });
    const ys = [...porAnio.keys()].sort((a, b) => a - b);
    if (ys.length > 1) content.appendChild(R.chart({ kind: 'line', x: ys.map(String), series: [{ n: 'Tesorería a fin de año', v: ys.map(y => porAnio.get(y)) }], y: 'Libras', cap: 'Tesorería hasta ' + ca, zero: true }));
  }
}
/* the very complex accounting: this year's movements by category, to the penny, against what the year was expected to cost */
function cuentasDelAnio(content, c) {
  const [ca] = curSeason();
  const L = Object.keys(DS().tes).map(id => Object.assign({ _id: id }, DS().tes[id])).filter(m => Number(m.anio) === ca).sort((x, y) => skey(x.anio, x.est) - skey(y.anio, y.est));
  content.appendChild(h('h3', { text: 'Cuentas de ' + ca }));
  if (canWrite()) { const [, ce] = curSeason(); content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => openTesEditor(null, ca, ce) }, 'Apuntar un gasto o un ingreso'))); }
  if (!L.length) { content.appendChild(h('p', { class: 'note', text: 'Nada apuntado este año. Cada gasto e ingreso va con su categoría, en libras, chelines y peniques.' })); return; }
  const previsto = new Map(c.gastos.map(g => [g[0], g[3]]));
  const porCat = new Map();
  L.forEach(m => { const k = m.cat || (numv(m.libras) > 0 ? 'Ingresos' : 'Sin categoría'); const x = porCat.get(k) || { n: 0, v: 0 }; x.n++; x.v += numv(m.libras); porCat.set(k, x); });
  const body = [...porCat.entries()].sort((a, b) => a[1].v - b[1].v).map(([k, x]) => [k, String(x.n), lsd(x.v, true), previsto.has(k) ? '−' + lsd(previsto.get(k)) : k === 'Ingresos' ? lsd(c.ingresos, true) : '']);
  const tot = L.reduce((t, m) => t + numv(m.libras), 0);
  content.appendChild(grid(['Categoría', 'Movimientos', 'Este año', 'Previsto al año'], body.concat([['Total', String(L.length), lsd(tot, true), lsd(c.balance, true)]]), 'total'));
  content.appendChild(tesMiniTable(L, true));
}
/* the covenant's vis sources (Finanzas, fin.visf): their pawns a year and when they are collected, the rules of the book's ones and
   the book's list; in Finanzas and in the «Vis» sheet */
function fuentesVis(content, f, guarda) {
  // the master can leave a source's collection automatic: «Pasar a…» adds its movement without asking (estacion.js)
  const puede = !!guarda && canWrite() && S.owner === true;
  const autoSet = async (L, v, msg) => { const antes = L.map(x => x.auto); L.forEach(x => { x.auto = v ? '1' : ''; }); if (!(await guarda(f, msg))) L.forEach((x, i) => { x.auto = antes[i]; }); };
  if (f.fin.visf.length) {
    // each source a line: its Art (symbol and colour), the pawns a year with a thin bar, and when they are collected
    const L = f.fin.visf, max = Math.max(1, ...L.map(x => visAnual(x, f.fin))), total = L.reduce((s, x) => s + visAnual(x, f.fin), 0);
    content.appendChild(h('div', { class: 'vr' }, [h('ul', { class: 'vr-l vr-fu' }, L.map(x => { const n = visAnual(x, f.fin), c = ARTS.includes(x.arte);
      return h('li', { class: 'vr-f', style: '--a:' + artVar(c ? x.arte : '') }, [
        h('span', { class: 'vr-n' }, [c ? h('span', { class: 'art art-' + ABBR[x.arte].toLowerCase(), title: x.arte, 'aria-hidden': 'true' }) : null, document.createTextNode(x.n || (c ? 'Fuente de ' + x.arte : 'Fuente de vis'))]),
        h('span', { class: 'vr-b', 'aria-hidden': 'true' }, h('i', { style: 'width:' + Math.max(4, Math.round(100 * n / max)) + '%' })),
        h('span', { class: 'vr-v', text: n + (n === 1 ? ' peón' : ' peones') + ' al año' }),
        h('span', { class: 'vr-s', text: [c ? x.arte : '', 'Se recoge en ' + visEstTxt(x).toLowerCase() + (visEst(x) === 0 ? ' (' + [1, 2, 3, 4].map(e => visDeEstacion(x, e, f.fin)).join(' + ') + ')' : ''), x.auto ? 'automática: el movimiento se añade solo al pasar a esa estación' : '', visDeTabla(x, f.fin) != null ? 'productividad ' + (VIS_PRODS.find(p => p[0] === x.prod) || ['', ''])[1].toLowerCase() : ''].filter(Boolean).join(' · ') }),
        puede ? h('button', { type: 'button', class: 'btn ghost vr-auto', onclick: () => autoSet([x], !x.auto, (x.auto ? 'Fuente de vis sin automatizar: ' : 'Fuente de vis automatizada: ') + (x.n || x.arte || 'Fuente de vis')) }, x.auto ? 'Quitar lo automático' : 'Automatizar') : null]); })),
      h('p', { class: 'vr-tot', text: 'Total: ' + total + (total === 1 ? ' peón' : ' peones') + ' al año' })]));
  }
  else content.appendChild(h('p', { class: 'note', text: 'Sin fuentes de vis. Si las apuntas aquí, al pasar a la estación en que se recogen la web añade sola el movimiento de vis.' }));
  if (f.fin.visf.some(x => visDeTabla(x, f.fin) != null)) content.appendChild(h('p', { class: 'note', text: 'Las fuentes sin peones escritos dan los de la tabla de productividad de «Alianzas» (pág. 98) para una saga con ' + visNivelTxt(f.fin).toLowerCase() + ((S.estado && S.estado.visNivel) || f.fin.visNivel ? '' : ' (sin elegir)') + '. ' + (S.owner === true ? 'Se cambia en «Opciones», pestaña «Contabilidad y vis».' : 'La elige el máster.') }));
  const conRegla = f.fin.visf.filter(x => x.lib);
  if (conRegla.length) { const box = h('div'); content.appendChild(box); import('./visreglas.js').then(m => { const L = [...new Map(conRegla.filter(x => m.VIS_REGLAS[x.lib]).map(x => [x.lib, x])).values()];
    if (L.length) box.replaceChildren(h('details', { class: 'hj-g' }, [h('summary', { text: 'Reglas de las fuentes de vis de la alianza («Alianzas», cap. VI)' })].concat(L.map(x => h('div', {}, [h('p', {}, h('b', { text: x.n.replace(/ \([A-Za-z]+\)$/, '') })), m.reglaVis(x.lib)]))))); }); }
  if (puede && f.fin.visf.length) content.appendChild(h('div', { class: 'actions' }, [
    h('button', { type: 'button', class: 'btn', title: 'Al pasar de estación, el movimiento de vis de cada fuente se añade solo, sin preguntar', onclick: () => autoSet(f.fin.visf, true, 'Todas las fuentes de vis automatizadas') }, 'Automatizar todas'),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => autoSet(f.fin.visf, false, 'Fuentes de vis sin automatizar') }, 'Quitar lo automático de todas')]));
  content.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => openVisLibro(f.fin.visf, guarda && canWrite() ? async filas => { f.fin.visf.push(...filas); return guarda(f, 'Fuente de vis añadida: ' + filas.map(x => x.n).join(', ')); } : null) }, 'Las fuentes de vis del libro'),
    h('button', { type: 'button', class: 'btn ghost', title: 'El Registro de la Vis de «Alianzas», con estas fuentes y las reservas por Arte, en una pestaña nueva', onclick: () => import('./hojasimp.js').then(m => m.imprimirVis()) }, 'Imprimir el registro de la vis')]));
}
/* «Tesorería»: the former Finanzas and Tesorería in one sheet, in the order of the editor's «Tesorería»: the balance and its charts,
   the sources of income, the expenses and, at the end, the money (the movements) */
function viewTesoreriaUnida(content, f, can, vt, guarda) {
  viewFinanzas(content, f, vt, guarda);
  content.appendChild(h('h3', { text: 'Dinero' }));
  viewTesoreria(content, f, can, guarda, true);
}
function viewTesoreria(content, f, can, guarda, unida) {
  const L = movimientos(f), saldo = (L.slice(-1)[0] || { saldo: 0 }).saldo;
  const webN = Object.keys(DS().tes).length;
  if (!unida) content.appendChild(R.stats({ items: [{ l: 'Saldo actual', v: libras(saldo), s: unidad('libras de plata') || 'de plata' }, { l: 'Movimientos', v: String(L.length), s: webN ? webN + ' de la web' : '' }] }));
  const [ca, ce] = curSeason();
  // another covenant's treasury is kept by hand, in its sheet: the saga's comes from the movements of the web
  if (esAjena()) {
    if (can && guarda) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn', onclick: () => editTesoreriaAjena(f, guarda) }, 'Editar los movimientos')));
    if (!L.length) { content.appendChild(h('p', { class: 'note', text: 'Sin movimientos todavía.' })); return; }
    if (!unida && L.length > 1) content.appendChild(R.chart({ kind: 'line', x: L.map(m => String(m.anio || '')), series: [{ n: 'Saldo acumulado', v: L.map(m => m.saldo) }], y: 'Libras', cap: 'Saldo', zero: true }));
    content.appendChild(grid(['Movimiento', 'Libras', 'Año', 'Saldo'], L.map(m => [m.concepto || '', libras(m.libras), String(m.anio || ''), libras(m.saldo)])));
    return;
  }
  content.appendChild(h('div', { class: 'actions' }, [canWrite() ? h('button', { type: 'button', class: 'btn ghost', onclick: () => openTesEditor(null, ca, ce) }, 'Añadir movimiento de tesorería') : null,
    canWrite() ? h('button', { type: 'button', class: 'btn ghost', onclick: () => import('./seasons.js').then(m => m.openVisPlata(ca, ce)) }, 'Vender o comprar vis por plata') : null,
    h('button', { type: 'button', class: 'btn ghost', onclick: () => import('./precios.js').then(m => m.openPrecios()) }, 'Lista de precios')]));
  const pc = plataCreada(ca);
  if (pc.plata) content.appendChild(h('p', { class: 'note' + (pc.plata > pc.tope ? ' warn' : ''), title: PLATA_TXT, text: 'Plata creada con magia en ' + ca + ': ' + num(pc.plata) + ' libras, de ' + pc.tope + ' que permiten los Tribunales (2 por magus, ' + pc.magi + (pc.magi === 1 ? ' magus' : ' magi') + ').' + (pc.plata > pc.tope ? ' Se pasa: puede llamar la atención de los Boinas Rojas y los Quaesitores («Alianzas», pág. 78).' : '') }));
  if (!L.length) { content.appendChild(h('p', { class: 'note', text: 'Sin movimientos todavía.' })); return; }
  if (!unida && L.length > 1) content.appendChild(R.chart({ kind: 'line', x: L.map(m => String(m.anio || '')), series: [{ n: 'Saldo acumulado', v: L.map(m => m.saldo) }], y: 'Libras', cap: 'Saldo', zero: true }));
  const hist = L.filter(m => m._h != null);
  if (hist.length) { content.appendChild(h('h3', { text: 'Antes de la web' })); content.appendChild(grid(['Movimiento', 'Libras', 'Año', 'Saldo'], hist.map(m => [m.concepto || '', libras(m.libras), String(m.anio || ''), libras(m.saldo)]))); }
  const web = L.filter(m => m._id);
  if (web.length) { content.appendChild(h('h3', { text: 'Apuntados en la web' })); content.appendChild(tesMiniTable(web, true)); }
}

/* ---------- «Vis»: the covenant's vis. The stock by Art: the one of the saga's archive (its old spreadsheet of the vis, when it has
   one) and every movement put in the web; the vis of the saga, the sources of Finanzas and every movement, with their filters */
/* the stock by Art as a list of what there is: Techniques and Forms in two columns, from most to least, each with a thin bar in its
   colour; the Arts without vis are folded away */
function reservaPorArte(arte, o) {
  o = o || {};
  const v = a => Math.round((numv(arte[a]) || 0) * 10) / 10, max = Math.max(1, ...ARTS.map(a => Math.abs(v(a))));
  const hay = a => v(a) !== 0, sin = ARTS.filter(a => !hay(a));
  const col = (t, L) => {
    const con = L.filter(hay).sort((a, b) => v(b) - v(a));
    return h('div', { class: 'vr-c' }, [h('h4', { text: t }), con.length ? h('ul', { class: 'vr-l' }, con.map(a => h('li', { class: 'vr-f', style: '--a:' + artVar(a) }, [
      h('span', { class: 'vr-n' }, [o.simbolo ? h('span', { class: 'art art-' + ABBR[a].toLowerCase(), title: a, 'aria-hidden': 'true' }) : null, document.createTextNode(a)]), h('span', { class: 'vr-b', 'aria-hidden': 'true' }, h('i', { style: 'width:' + Math.max(4, Math.round(100 * Math.abs(v(a)) / max)) + '%' })),
      h('span', { class: 'vr-v' + (v(a) < 0 ? ' neg' : ''), text: (v(a) < 0 ? '−' : '') + fmt(Math.abs(v(a))) })]))) : h('p', { class: 'fh', text: o.sinCol || 'Sin vis.' })]);
  };
  if (sin.length === ARTS.length) return h('p', { class: 'note', text: o.vacio || 'No hay vis en la reserva.' });
  return h('div', { class: 'vr' }, [h('div', { class: 'vr-cols' }, [col('Técnicas', ARTS_T), col('Formas', ARTS_F)]),
    sin.length && !o.sinOtros ? h('details', { class: 'vr-sin' }, [h('summary', { text: 'Los otros ' + sin.length + ' Artes (' + (o.sin || 'sin vis') + ')' }), h('p', { class: 'fh', text: sin.join(', ') + '.' })]) : null]);
}
function viewVis(content, f, vt, guarda) {
  if (esAjena()) { viewVisAjena(content, f, vt, guarda); return; }
  const V = reservaVis(), A = V.archivo, anual = f.fin.visf.reduce((t, x) => t + visAnual(x, f.fin), 0);
  content.appendChild(R.stats({ items: [{ l: 'Vis en reserva', v: String(V.total), s: 'peones' }, { l: 'Técnicas', v: String(V.tec) }, { l: 'Formas', v: String(V.forma) },
    { l: 'Fuentes de vis', v: String(anual), s: 'peones al año' }].concat(visPermanentes(f) ? [{ l: 'Hechizos permanentes', v: String(visPermanentes(f)), s: 'peones al año (el Aegis y los demás)' }] : []) }));
  // (the permanent spells are counted in the editor's charts; the ledger only has what is written in it, so nothing is counted twice)
  if (visPermanentes(f)) content.appendChild(h('p', { class: 'fh', text: 'Los hechizos permanentes gastan ' + visPermanentes(f) + ' peones al año. No se restan solos de la reserva: apunta cada año el movimiento cuando se lancen.' }));
  content.appendChild(h('p', { class: 'fh' }, [h('b', { text: 'Vis de la saga: ' + visNivelTxt(f.fin).toLowerCase() + '. ' }),
    S.owner === true ? h('a', { href: '#opciones--contabilidad', text: 'Se cambia en «Opciones»' }) : document.createTextNode('La elige el máster.'),
    document.createTextNode(A ? ' La reserva suma la del archivo («' + A.doc.title + '») y los movimientos apuntados en la web.' : '')]));
  const con = visContaminada();
  Object.keys(con).forEach(k => content.appendChild(h('p', { class: 'note vis-con' }, [h('b', { text: 'Vis ' + VIS_NOM[k] + ' en la reserva: ' + con[k] + (con[k] === 1 ? ' peón. ' : ' peones. ') }), VIS_AVISO[k]])));
  const [ca, ce] = curSeason();
  if (canWrite()) content.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => openVisEditor(null, ca, ce) }, 'Añadir movimiento de vis'),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => import('./seasons.js').then(m => m.openVisPlata(ca, ce)) }, 'Vender o comprar vis por plata')]));
  content.appendChild(h('h3', { text: 'Reserva por Arte' }));
  content.appendChild(reservaPorArte(V.arte));
  content.appendChild(h('h3', { text: 'Fuentes de vis' }));
  if (guarda && canWrite()) content.appendChild(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => editFinanzas(f, guarda, vt, 'visf') }, 'Editar las fuentes de vis')));
  fuentesVis(content, f, guarda);
  content.appendChild(h('h3', { text: 'Movimientos' }));
  // the archive's ledger, which the web's movements follow, or only the web's
  content.appendChild(R.visledger(A && A.ledger ? Object.assign({}, A.ledger, { live: true }) : { id: 'vis-alianza', live: true, rows: [] }));
  if (A) content.appendChild(h('p', { class: 'fh' }, ['La hoja del archivo: ', h('a', { href: '#' + A.doc.id + '--' + A.sheet.id, text: A.doc.title + ' · ' + A.sheet.title }), '.']));
}

/* another covenant's vis: the stock by Art is written by hand (f.visres) and its sources are the ones of its Finanzas */
function viewVisAjena(content, f, vt, guarda) {
  const arte = {}; ARTS.forEach(a => { arte[a] = numv(f.visres[a]); });
  const total = ARTS.reduce((t, a) => t + arte[a], 0), tec = ARTS_T.reduce((t, a) => t + arte[a], 0), anual = f.fin.visf.reduce((t, x) => t + visAnual(x, f.fin), 0);
  content.appendChild(R.stats({ items: [{ l: 'Vis en reserva', v: String(total), s: 'peones' }, { l: 'Técnicas', v: String(tec) }, { l: 'Formas', v: String(total - tec) }, { l: 'Fuentes de vis', v: String(anual), s: 'peones al año' }] }));
  if (canWrite() && guarda) content.appendChild(h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn', onclick: () => editVisAjena(f, guarda) }, 'Editar la reserva'),
    h('button', { type: 'button', class: 'btn ghost', onclick: () => editFinanzas(f, guarda, vt, 'visf') }, 'Editar las fuentes de vis')]));
  content.appendChild(h('h3', { text: 'Reserva por Arte' }));
  content.appendChild(reservaPorArte(arte));
  content.appendChild(h('h3', { text: 'Fuentes de vis' }));
  fuentesVis(content, f, guarda);
}
function editVisAjena(f, guarda) {
  const body = [h('p', { class: 'fh', text: 'Los peones de vis que tiene guardados, por Arte.' }), h('div', { class: 'fld-row tri' }, ARTS.map(a => field(a, inp(f.visres[a] || '', v => { f.visres[a] = v; }, { type: 'number', min: '0', inputmode: 'numeric' }))))];
  modal('Reserva de vis', body, () => guarda(f, null), f, nf => editVisAjena(nf, guarda), () => JSON.stringify(f.visres));
}
function editTesoreriaAjena(f, guarda) {
  const rows = f.tes.hist;
  const body = [h('p', { class: 'fh', text: 'Cada movimiento de la tesorería de esta alianza, en libras (negativo si es un gasto), con el año.' }),
    tabla(rows, [['n', 'Movimiento', { cls: 'fa-w' }], ['libras', 'Libras', { n: true, cls: 'fa-n' }], ['a', 'Año', { n: true, cls: 'fa-n' }]], () => ({ n: '', libras: '', a: String(curSeason()[0]) }), 'Añadir un movimiento')];
  modal('Tesorería', body, () => guarda(f, null), f, nf => editTesoreriaAjena(nf, guarda), () => JSON.stringify(f.tes));
}

/* ---------- the editors */
// rows of objects to edit: cols [key, label, {ph, cls, n: number, o: options}]
function tabla(rows, cols, nuevo, add) {
  const box = h('div', { class: 'fa-rows hj-rows' });
  const ctl = (r, [k, l, o]) => {
    o = o || {};
    if (o.o) return sel(o.o, r[k] == null ? '' : String(r[k]), v => { r[k] = v; }, { 'aria-label': l, class: o.cls || 'fa-m' });
    return inp(r[k] == null ? '' : r[k], v => { r[k] = v; }, { placeholder: o.ph || l, 'aria-label': l, class: o.cls || null, type: o.n ? 'number' : null, inputmode: o.n ? 'decimal' : null, step: o.n ? 'any' : null });
  };
  const draw = () => {
    box.innerHTML = '';
    if (rows.length) box.appendChild(h('div', { class: 'fa-row hj-head', 'aria-hidden': 'true' }, cols.map(([, l, o]) => h('span', { class: (o && o.cls) || (o && o.o ? 'fa-m' : ''), text: l })).concat(h('span', { class: 'hj-q' }))));
    rows.forEach((r, i) => box.appendChild(h('div', { class: 'fa-row' }, cols.map(c => ctl(r, c)).concat(h('button', { type: 'button', class: 'lnk hj-q', onclick: () => { rows.splice(i, 1); draw(); } }, 'Quitar')))));
    box.appendChild(h('button', { type: 'button', class: 'btn ghost', onclick: () => { rows.push(nuevo()); draw(); const x = box.querySelectorAll('.fa-row:not(.hj-head)'); if (x.length) { const el = x[x.length - 1].querySelector('input, select'); if (el) el.focus(); } } }, add));
  };
  draw();
  return box;
}
/* a window of the sheets: it saves as it changes (autoguardado.js), with no message; what it saves is the covenant's ficha (f), which
   the window changes in place; foto: the part of it the window edits (what is compared to know if there is something to save). The
   guarda the windows get is bound to the covenant of the view that opened them (alianza.js), so they always save into that one; after
   «Deshacer» or someone else's change it opens again (reabre) with that covenant's sheet as it is saved now. Without f, a window with
   «Guardar» that does it once (guardar: true when done) */
function modal(titulo, body, guardar, f, reabre, foto) {
  if (!f) {
    const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
    const cerrar = openModal(titulo, body, [save, h('button', { type: 'button', class: 'btn ghost', onclick: () => cerrar() }, 'Cancelar')]);
    save.addEventListener('click', async () => { save.disabled = true; const ok = await guardar(); save.disabled = false; if (ok) cerrar(); });
    return cerrar;
  }
  const cid = ctxId();
  let auto = null;
  const close = openModal(titulo, body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  auto = autoGuardado({ caja: [...document.querySelectorAll('.modal')].pop(), foto: foto || (() => JSON.stringify(f)), guardar: () => guardar(), rutas: [cid ? 'alianzas/' + cid : 'saga/estado'], cierra: () => close(),
    recargar: c => { close(); import('./alianza.js').then(m => { reabre(m.fichaDe(cid)); restaura([...document.querySelectorAll('.modal')].pop(), c); }); } });
  return close;
}
const GEN = [['', '—'], 'Hombre', 'Mujer'];
const TXT_OBJ = 'Una tarea con «lo hace un objeto encantado» la hace un objeto de la armería en lugar de un habitante (como los de «Alianzas», págs. 71–75). Es solo una nota: los puntos de habitante, la lealtad y las cuentas no cambian; si ya no hace falta esa persona, quítala del censo. Un objeto que hace de sirviente o transportista se apunta en «Objetos que hacen de sirvientes o transportistas», y baja cuántos hacen falta.';
// [value, label] of the armería's enchanted items, and the ones the rows already name
function objetosArmeria(L) {
  const ns = Object.keys(DS().arm || {}).map(id => DS().arm[id]).filter(a => a && a.n && (a.tipo === 'Objeto mágico' || numv(a.nivel) > 0)).map(a => String(a.n));
  (L || []).forEach(p => { if (p.obj && !ns.includes(p.obj)) ns.push(p.obj); });
  return [['', '—']].concat([...new Set(ns)].sort((a, b) => a.localeCompare(b, 'es')).map(n => [n, n]));
}
function editHabitantes(f, guarda) {
  const hb = f.hab;
  const st = { g: 'consejo' };
  const grupoBox = h('div');
  function drawGrupo() {
    const L = hb.personas.filter(p => p.g === st.g);
    // the rows of one group are edited apart, and go back in their place when saved
    const otros = hb.personas.filter(p => p.g !== st.g);
    hb.personas.splice(0, hb.personas.length, ...otros, ...L);
    const cols = [['n', 'Nombre'], ['nac', 'Nacimiento', { cls: 'fa-n', n: true }], ['gen', 'Género', { o: GEN, cls: 'fa-n' }],
      st.g === 'consejo' ? ['don', 'Don', { o: DONES.map(d => [d[0], d[1]]) }] : ['ocu', 'Ocupación'], ['pts', 'Puntos', { cls: 'fa-n', n: true, ph: 'tabla' }], ['nota', 'Notas']];
    if (st.g !== 'consejo' && st.g !== 'animales') cols.splice(2, 0, ['llegada', 'Llegada', { cls: 'fa-n', n: true, ph: 'fundación' }]);
    if (st.g === 'consejo') cols.splice(4, 0, ['ocu', 'Cargos'], ['lm', 'Mod. lealtad', { cls: 'fa-n', n: true, ph: 'Don' }]);
    if (st.g === 'consejo' || st.g === 'companeros') cols.splice(cols.findIndex(c => c[0] === 'pts'), 0, ['nv', 'Nivel de vida', { o: st.g === 'consejo' ? NV : [NV[0], NV[2]] }]);
    // «Alianzas», págs. 71–75: the task of the row may be done by an enchanted item of the armería (only noted: the points stay)
    const objs = objetosArmeria(L);
    if (st.g !== 'consejo' && st.g !== 'animales' && objs.length > 1) cols.splice(cols.findIndex(c => c[0] === 'ocu') + 1, 0, ['obj', 'Lo hace un objeto', { o: objs }]);
    const sub = tabla(L, cols, () => ({ g: st.g }), 'Añadir a ' + GRUPO[st.g][1].toLowerCase());
    // what is added or removed in this group goes to the census
    const sync = () => { const otros2 = hb.personas.filter(p => p.g !== st.g); hb.personas.splice(0, hb.personas.length, ...otros2, ...L); };
    sub.addEventListener('click', () => setTimeout(sync, 0));
    grupoBox.replaceChildren(sub);
  }
  const gSel = sel(GRUPOS.map(([k, n]) => [k, n + ' (' + hb.personas.filter(p => p.g === k).length + ')']), st.g, v => { st.g = v; drawGrupo(); }, { 'aria-label': 'Grupo del censo' });
  drawGrupo();
  const m = hb.mods;
  if (!Array.isArray(m.otros)) m.otros = [];
  if (!m.parte || typeof m.parte !== 'object') m.parte = {};
  if (!hb.esp || typeof hb.esp !== 'object') hb.esp = {};
  if (!hb.disc || typeof hb.disc !== 'object') hb.disc = { on: false, otros: [] };
  if (!Array.isArray(hb.disc.otros)) hb.disc.otros = [];
  if (!Array.isArray(hb.objSirv)) hb.objSirv = [];
  const objBox = h('div');
  const drawObj = () => {
    const arm = Object.keys(DS().arm || {}).map(id => DS().arm[id]).filter(a => a && a.n && (a.tipo === 'Objeto mágico' || numv(a.nivel) > 0)).sort((a, b) => String(a.n).localeCompare(String(b.n), 'es'));
    const aSel = arm.length ? sel([['', 'Uno de la armería…']].concat(arm.map((a, i) => [String(i), a.n + (numv(a.nivel) ? ' (nivel ' + numv(a.nivel) + ')' : '')])), '', () => {}, { 'aria-label': 'Objeto de la armería' }) : null;
    objBox.replaceChildren(tabla(hb.objSirv, [['n', 'Objeto'], ['mag', 'Magnitudes', { cls: 'fa-n', n: true, ph: 'nivel/5' }], ['para', 'Hace de', { o: [['sirvientes', 'Sirvientes'], ['transportistas', 'Transportistas']] }]], () => ({ n: '', mag: '', para: 'sirvientes' }), 'Añadir un objeto'),
      aSel ? h('div', { class: 'actions' }, [aSel, h('button', { type: 'button', class: 'btn ghost', onclick: () => { const a = arm[Number(aSel.value)]; if (!aSel.value || !a) { falta(aSel, 'Elige primero el objeto.'); return; } hb.objSirv.push({ n: a.n, mag: Math.ceil(numv(a.nivel) / 5) || 1, para: 'sirvientes' }); drawObj(); } }, 'Añadirlo')]) : null);
  };
  drawObj();
  const espBox = h('div');
  const pjs = Object.keys(DS().pj || {}).filter(id => DS().pj[id] && DS().pj[id].nombre && DS().pj[id].activo !== false).sort((a, b) => String(DS().pj[a].nombre).localeCompare(String(DS().pj[b].nombre), 'es'));
  const drawEsp = () => {
    const repe = (m.otros || []).some(o => /capit[aá]n|mayoral|chambel[aá]n|aut[oó]crata|especialista/i.test(String(o.n || '')));
    espBox.replaceChildren(...ESP.map(([k, n, habN]) => {
      const r = hb.esp[k] || (hb.esp[k] = {});
      const x = r.pj ? habDePj(r.pj, habN) : null;
      const fila = h('div', { class: 'fld-row tri' }, [
        field(n, sel([['', '— Nadie o a mano —']].concat(pjs.map(id => [id, DS().pj[id].nombre])), r.pj || '', v => { r.pj = v; drawEsp(); }, {}), x ? x.n + ': Presencia ' + x.pre + ' + ' + x.deHab + ' ' + x.hab + ' = ' + (x.pre + x.hab) : 'De un personaje de la saga, o a mano'),
        r.pj ? null : field('Nombre', inp(r.n, v => { r.n = v; }, { placeholder: n })),
        r.pj ? null : h('div', { class: 'fld-row' }, [field('Presencia', inp(r.pre, v => { r.pre = v; }, { type: 'number', inputmode: 'numeric', class: 'fa-n' })), field(habN, inp(r.hab, v => { r.hab = v; }, { type: 'number', inputmode: 'numeric', class: 'fa-n' }))])]);
      if (r.pj || !S.db || !canWrite()) return fila;
      return h('div', {}, [fila, h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', title: 'Crea su ficha de grog desde una plantilla y lo pone aquí', onclick: () => {
        fichaEspecialista(n, habN, r, pid => {
        r.pj = pid;
        if (!pjs.includes(pid)) pjs.push(pid);
        drawEsp();
        });
      } }, 'Hacerle ficha de grog')])]);
    }).concat(repe ? [h('p', { class: 'note warn', text: 'En «Otros modificadores» hay una fila que parece de un especialista: quítala si lo pones aquí, o contará dos veces.' })] : []));
  };
  drawEsp();
  const body = [
    h('p', { class: 'fh', text: 'Elige el grupo y edita su gente. Los puntos vacíos salen de la tabla de puntos de habitante (según la estación de la alianza). En el concilio, el Don da la Lealtad Base; «Mod. lealtad» la cambia para uno (un muerto, un Boina Roja…).' + (objetosArmeria().length > 1 ? ' «Lo hace un objeto» apunta que esa tarea la hace un objeto encantado de la armería: es solo una nota, las cuentas no cambian.' : '') }),
    field('Grupo', gSel), grupoBox,
    h('h3', { text: 'Lealtad' }),
    h('div', { class: 'fld-row tri' }, [field('Condiciones de vida', sel(CV.map(x => [String(x[0]), x[1]]), String(numv(m.cv)), v => { m.cv = Number(v); })),
      field('Equipo', sel(EQUIPO.map(x => [String(x[0]), x[1]]), String(numv(m.equipo)), v => { m.equipo = Number(v); }), 'El libro pone «Barato 10», sin signo: como el resto de la tabla, resta'),
      field('Dinero', sel(DINERO.map(x => [String(x[0]), x[1]]), String(numv(m.finanzas)), v => { m.finanzas = Number(v); }), 'Cambia también los Salarios de la hoja de Finanzas')]),
    h('div', { class: 'fld-row tri' }, [['cv', 'Condiciones de vida'], ['equipo', 'Equipo'], ['finanzas', 'Dinero']].map(([k, n]) => field(n + ': afecta a', sel(PARTES, String(parteDe(m, k)).replace(/^(0\.\d{4})\d*$/, '$1'), v => { m.parte[k] = Number(v); })))),
    h('p', { class: 'fh', text: TXT_PARTE }),
    h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: m.pension ? true : null, onchange: ev => { m.pension = ev.target.checked; } }), h('span', { text: 'La alianza paga una pensión a los retirados (la mitad del Salario hasta su fallecimiento; es acumulativo con otros bonos producidos por altos salarios): +10' })]),
    h('h3', { text: 'Objetos que hacen de sirvientes o transportistas' }),
    h('p', { class: 'fh', text: 'Cada magnitud del efecto de un objeto encantado que hace el trabajo de los sirvientes o los transportistas vale por uno de ellos, y baja los que hacen falta (Semita Errabunda: dos escobas de nivel 10 que limpian y ordenan, cada una por 2 sirvientes). El que hace el trabajo de un artesano o un jornalero va en el ahorro de costes de Finanzas.' }),
    objBox,
    h('details', {}, [h('summary', { text: 'Magia («Alianzas», pág. 93)' })].concat(MAGIA_AHORRO_TXT.map(t => h('p', { class: 'fh', text: t })))),
    h('h3', { text: 'Especialistas' }), h('p', { class: 'fh', text: TXT_ESP }), espBox,
    h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Otros modificadores (sucesos…)' }), tabla(m.otros, [['n', 'Concepto'], ['pts', 'Puntos', { cls: 'fa-n', n: true }]], () => ({ n: '', pts: '' }), 'Añadir un modificador')]),
    h('h3', { text: 'Disciplina Predominante' }),
    h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: hb.disc.on ? true : null, onchange: ev => { hb.disc.on = ev.target.checked; } }), h('span', { text: 'Llevar la Disciplina Predominante aparte de la Lealtad (los especialistas cuentan con su Liderazgo y cada suceso dice lo que hace en ella)' })]),
    h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Otros modificadores de la disciplina' }), tabla(hb.disc.otros, [['n', 'Concepto'], ['pts', 'Puntos', { cls: 'fa-n', n: true }]], () => ({ n: '', pts: '' }), 'Añadir un modificador')]),
    field('Natalidad', inp(hb.natalidad, v => { hb.natalidad = v; }, { placeholder: '0,26 al año por mujer de 15 a 40' }))];
  modal('Habitantes', body, () => guarda(f, null), f, nf => editHabitantes(nf, guarda), () => JSON.stringify(f.hab));
}
function editAura(f, guarda) {
  const a = f.aura;
  const body = [h('div', { class: 'fld-row' }, [field('Área', inp(a.area, v => { a.area = v; }, { placeholder: 'Normal, Extensa, Inmensa…' })), field('Regio', inp(a.regio, v => { a.regio = v; }, { placeholder: 'Niveles, entradas…' }))]),
    h('p', { class: 'fh', text: 'El nivel de ahora es el de la última fila de la historia (el que usan las fichas y los laboratorios). «Calcular el año» añade la fila con las reglas del libro; aquí puedes corregirla a mano.' }),
    tabla(a.hist, [['a', 'Año', { cls: 'fa-n', n: true }], ['base', 'Base', { cls: 'fa-n', n: true }], ['act', 'Actual', { cls: 'fa-n', n: true }], ['peones', 'Peones', { cls: 'fa-n' }], ['mod', 'Modificador', { cls: 'fa-n' }], ['res', 'Resultado'], ['pifia', 'Pifia', { cls: 'fa-n' }]],
      () => { const [ca] = curSeason(); return { a: ca, base: sagaAura(), act: sagaAura() }; }, 'Añadir un año')];
  modal('Aura', body, () => guarda(f, null), f, nf => editAura(nf, guarda), () => JSON.stringify(f.aura));
}
function editFinanzas(f, guarda, vt, parte) {
  labData();
  const fin = f.fin, c = calcFin(f, calcHab(f), vt);
  const armas = ARMAS.map(([k, n, cs]) => h('div', { class: 'fa-row' }, [h('span', { class: 'hj-l', text: n })].concat(cs.map((v, i) => (v == null ? h('span', { class: 'hj-x', text: '—' })
    : inp((fin.armas[k] || [])[i] || 0, x => { if (!fin.armas[k]) fin.armas[k] = [0, 0, 0]; fin.armas[k][i] = x; }, { type: 'number', min: '0', class: 'fa-n', 'aria-label': n + ' de calidad ' + CALIDAD[i].toLowerCase(), title: CALIDAD[i] + ' (' + v + ' puntos)' }))))));
  const webLabs = () => [];
  const labsBox = h('div');
  const drawLabs = () => {
    labsBox.replaceChildren(tabla(fin.labs, [['n', 'Laboratorio'], ['pts', 'Puntos', { cls: 'fa-n', n: true, ph: 'por Mant.' }], ['uso', 'Uso', { o: USOS }]], () => ({ n: '', pts: '', uso: '1' }), 'Añadir un laboratorio'),
      webLabs().length ? h('button', { type: 'button', class: 'lnk', onclick: () => { webLabs().forEach(id => fin.labs.push({ id: id, n: DS().lab[id].n || id, uso: '1' })); drawLabs(); } }, 'Añadir los laboratorios de la web (' + webLabs().length + ')') : null);
  };
  drawLabs();
  const P = {};
  P.vida = [h('p', { class: 'fh', text: 'Por el libro: un magus +1 (alianza de Primavera o Invierno) o +2 (Verano u Otoño); un compañero 0 o +1; los demás habitantes 0 o +1. Déjalo vacío para usar el de la tabla, o pon otro si la alianza vive mejor o peor.' }),
    h('div', { class: 'fld-row tri' }, VIDA.map(([k, n]) => field(n, inp(fin.vida[k], v => { fin.vida[k] = v; }, { type: 'number', step: '1', inputmode: 'numeric', placeholder: String(nivelVida(f)[k].auto) }))))];
  P.fuentes = [
    h('p', { class: 'fh', text: 'Categorías del libro: Exigua 40 libras, Normal 100, Abundante 250, Legendaria 1000 (±15 por magus alrededor de 6).' }),
    tabla(fin.fuentes, [['n', 'Fuente'], ['tipo', 'Categoría', { o: [['', '—']].concat(FUENTES.map(x => [x[0], x[0] + ' (' + x[1] + ')'])).concat(fin.fuentes.filter(x => x.tipo && !FUENTES.some(y => y[0] === x.tipo)).map(x => [x.tipo, x.tipo])) }],
      ['clase', 'Clase', { o: [['', '—']].concat(FUENTES_LIBRO.map(x => [x.k, x.n])) }], ['det', 'Detalle'], ['libras', 'Libras', { cls: 'fa-n', n: true }]], () => ({ n: '', tipo: 'Normal', clase: '', libras: 100 }), 'Añadir una fuente'),
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => openFuentesLibro(fin.fuentes.map(x => x.clase).filter(Boolean)) }, 'Ver las fuentes de ingresos del libro')),
  ];
  fin.visf.forEach(x => { x.est = String(visEst(x)); });
  const visBox = h('div');
  const drawVis = () => visBox.replaceChildren(tabla(fin.visf, [['n', 'Fuente'], ['arte', 'Arte', { o: [['', '—']].concat(ARTS) }], ['prod', 'Productividad', { o: [['', '—']].concat(VIS_PRODS) }], ['peones', 'Peones al año', { cls: 'fa-n', n: true, ph: 'tabla' }], ['est', 'Se recoge en', { o: SEASONS.map((s, i) => [String(i + 1), s]).concat([['0', 'Cada estación']]) }]], () => ({ n: '', arte: '', peones: '', est: '3' }), 'Añadir una fuente de vis'));
  drawVis();
  P.visf = [
    h('p', { class: 'fh', text: 'Cada fuente da sus peones de un Arte al año, en la estación que elijas. Al pasar a esa estación, la web propone el movimiento de vis. Si se recoge cada estación, los peones del año se reparten entre las cuatro (los que sobran, desde la primavera).' }),
    h('p', { class: 'fh', text: 'Vis de la saga: ' + visNivelTxt(fin).toLowerCase() + '. Con la productividad de cada fuente da sus peones al año si no se escriben. ' + (S.owner === true ? 'Se cambia en «Opciones», pestaña «Contabilidad y vis».' : 'La elige el máster.') }),
    tablaProd(),
    visBox,
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => openVisLibro(fin.visf, async filas => { fin.visf.push(...filas); drawVis(); return true; }) }, 'Añadir del libro')),
  ];
  P.gastos = [
    h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: fin.sinInfl ? true : null, onchange: ev => { fin.sinInfl = ev.target.checked; } }), h('span', { text: 'La alianza no sufre inflación (por ejemplo, porque compra y vende por toda Europa, como Semita Errabunda)' })]),
    h('details', {}, [h('summary', { text: 'Inflación («Alianzas», pág. 88)' })].concat(INFLACION_TXT.map(t => h('p', { class: 'fh', text: t })))),
    h('div', { class: 'fld-row tri' }, [field('Inflación (libras)', inp(fin.inflacion, v => { fin.inflacion = v; }, { type: 'number', step: 'any' })),
      field('Materiales de escritura', inp(fin.escritura, v => { fin.escritura = v; }, { type: 'number', placeholder: String(c.escrAuto) }), 'Magi y especialistas de libros (vacío: los magi con Don)'),
      field('Paga de los soldados (libras)', inp(fin.soldados, v => { fin.soldados = v; }, { type: 'number', step: 'any' }), '1 por cada penique diario por soldado')]),
    field('Libra de Enumerus (libras)', inp(fin.enumerus, v => { fin.enumerus = v; }, { type: 'number', step: 'any', min: '0', placeholder: '1' }), 'Vacío: 1. Más si la alianza está maldita o tiene una gestión incompetente o fraudulenta.'),
    h('details', {}, [h('summary', { text: 'La Libra de Enumerus («Alianzas», pág. 94)' })].concat(ENUMERUS_TXT.map(t => h('p', { class: 'fh', text: t })))),
    field('Edificios: Ventajas de Fortificaciones (libras)', inp(fin.fortif, v => { fin.fortif = v; }, { type: 'number', placeholder: String(c.fortAuto) }), 'Vacío: 2 por cada Ventaja Menor y 5 por cada Mayor de Fortificaciones elegidas'),
    h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Otros gastos (diezmos, deudas, impuestos…)' }), tabla(fin.varios, [['n', 'Concepto'], ['libras', 'Libras', { cls: 'fa-n', n: true }]], () => ({ n: '', libras: '' }), 'Añadir un gasto')]),
  ];
  P.ahorro = [
    h('p', { class: 'fh', text: 'Los jornaleros salen del censo. Los artesanos ahorran en su categoría hasta su límite (50 % o 20 %).' }),
    h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: fin.emergencia ? true : null, onchange: ev => { fin.emergencia = ev.target.checked; } }), h('span', { text: 'Ahorro en caso de emergencia: los jornaleros pueden ahorrar más de la mitad de las Provisiones (los habitantes confían más en sus propios productos)' })]),
    h('details', {}, [h('summary', { text: 'Ahorro en Caso de Emergencia («Alianzas», pág. 93)' })].concat(EMERGENCIA_TXT.map(t => h('p', { class: 'fh', text: t })), [h('p', { class: 'fh', text: 'El nivel de vida de cada magus o compañero se cambia en «Editar habitantes», en su fila del censo.' })])),
    tabla(fin.ahorro, [['n', 'Concepto'], ['tipo', 'Tipo', { o: TIPOS_AHORRO }], ['v', 'Habilidad, magnitud o libras', { cls: 'fa-n', n: true, ph: 'valor' }], ['cat', 'Categoría', { o: [['', '—']].concat(CATS_AHORRO.map(x => [x[0], x[1]])) }]],
      () => ({ n: '', tipo: 'comun', v: '', cat: 'consumibles' }), 'Añadir un ahorro'),
  ];
  P.labs = [
    h('p', { class: 'fh', text: 'Los de la web calculan sus puntos con su Mantenimiento; los demás, con la cifra que se escriba.' }), labsBox,
  ];
  P.armas = [
    h('div', { class: 'fa-row hj-head', 'aria-hidden': 'true' }, [h('span', { class: 'hj-l', text: 'Equipo' })].concat(CALIDAD.map(q => h('span', { class: 'fa-n', text: q })))), ...armas
  ];
  const T = { vida: 'Nivel de vida', fuentes: 'Fuentes de ingresos', visf: 'Fuentes de vis', gastos: 'Gastos', ahorro: 'Ahorro de costes', labs: 'Laboratorios', armas: 'Armas y armaduras' };
  const body = P[parte] || [];
  modal(T[parte] || 'Finanzas', body, () => guarda(f, null), f, nf => editFinanzas(nf, guarda, vt, parte), () => JSON.stringify(f.fin));

}
/* the inflation of the year («Alianzas», pág. 88): 0 the first year of the covenant; then it goes up a pound for every hundred
   pounds of annual expenses, and not in a year when the expenses went down. {txt, sube (null: nothing to do), gastos} */
function propuestaInflacion(f, c) {
  const fin = f.fin, [ca] = curSeason(), fund = parseInt(f.fundada, 10) || ca;
  const actual = numv(fin.inflacion) || 0, gastos = c.bruto - (fin.sinInfl ? 0 : actual);
  if (fin.sinInfl) return { txt: 'la alianza no sufre inflación (se cambia en «Editar» de los gastos).', sube: null, gastos: gastos };
  if (ca <= fund) return { txt: 'el primer año de la alianza (' + fund + ') es 0.', sube: null, gastos: gastos };
  if (numv(fin.inflAnio) === ca) return { txt: 'la de ' + ca + ' ya está puesta: ' + num(actual) + (actual === 1 ? ' libra.' : ' libras.'), sube: null, gastos: gastos };
  const antes = numv(fin.inflGastos);
  if (antes && gastos < antes) return { txt: 'este año los gastos han bajado (' + num(gastos) + ' libras, antes ' + num(antes) + '): no sube. Ahora es ' + num(actual) + '.', sube: 0, gastos: gastos };
  const sube = Math.round(gastos / 100);
  if (!sube) return { txt: 'con ' + num(gastos) + ' libras de gastos al año (menos de 50), este año no sube: es ' + num(actual) + '.', sube: 0, gastos: gastos };
  return { txt: 'con ' + num(gastos) + ' libras de gastos al año, la propuesta para ' + ca + ' es subirla ' + sube + (sube === 1 ? ' libra' : ' libras') + ' (de ' + num(actual) + ' a ' + num(actual + sube) + '). En un año favorable puede no subir; en uno malo, varias libras más: el máster la cambia en «Editar».', sube: sube, gastos: gastos };
}
/* the productivity table of «Alianzas» (pág. 98): pawns a year by the saga's vis and how productive the source is */
function tablaProd() {
  return grid(['Tipo de saga'].concat(VIS_PRODS.map(p => p[1])), VIS_NIVELES.map(([k, n]) => [n].concat(VIS_PRODS.map(([p]) => String(VIS_PROD[k][p])))), 'narrow');
}
/* the 45 vis sources of «Alianzas» (cap. VI, págs. 97–112), by Art, with the book's text; «Añadir a la alianza» (when anadir is given)
   writes the Finanzas rows: one per Art the source gives, with its season when the book says it, and its key (lib) */
async function openVisLibro(visf, anadir) {
  const { VIS_INTRO, VIS_FUENTES, VIS_PROD_TXT } = await import('./visfuentes.js');
  const est = e => (e === '0' ? 'cada estación' : e ? SEASONS[Number(e) - 1].toLowerCase() : '');
  const fuente = x => {
    const tiene = () => (visf || []).some(y => y.lib === x.k);
    const btn = anadir ? h('button', { type: 'button', class: 'btn ghost', disabled: tiene() ? true : null, onclick: async () => {
      const filas = x.filas.map(r => ({ n: x.n + (x.filas.length > 1 ? ' (' + r.arte + ')' : ''), arte: r.arte, peones: '', est: r.est || '3', lib: x.k }));
      btn.disabled = true;
      if (!(await anadir(filas))) { btn.disabled = false; return; }
      btn.textContent = 'Añadida a la alianza';
      toast(x.filas.some(r => !r.est) ? 'Añadida. El libro no dice en qué estación se recoge: queda en otoño hasta que la cambies en «Editar».' : 'Añadida a las fuentes de vis de la alianza.');
    } }, tiene() ? 'Ya está en la alianza' : 'Añadir a la alianza') : null;
    return h('details', { class: 'hj-g' }, [h('summary', { text: x.n + (tiene() ? ' (en la alianza)' : '') }),
      h('p', { class: 'fh', text: 'Por ' + x.autor + '. Vis ' + x.filas.map(r => r.arte + (r.est ? ', ' + est(r.est) : '')).join('; ') + (x.filas.some(r => !r.est) ? ' (el libro no dice la estación)' : '') + '.' }),
      ...x.d.map(t => h('p', { text: t })), btn ? h('div', { class: 'actions' }, btn) : null]);
  };
  const body = VIS_INTRO.map(t => h('p', { class: 'fh', text: t })).concat([h('p', { class: 'fh', text: 'Productividad de las Fuentes de Vis. ' + VIS_PROD_TXT }), tablaProd()], ARTS.filter(a => VIS_FUENTES.some(x => x.arte === a)).map(a => h('details', { class: 'hj-g', open: VIS_FUENTES.some(x => x.arte === a && (visf || []).some(y => y.lib === x.k)) ? true : null }, [
    h('summary', { text: a }), ...VIS_FUENTES.filter(x => x.arte === a).map(fuente)])));
  const close = openModal('Fuentes de vis («Alianzas», págs. 97–112)', body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}
/* the sources of income of the book («Alianzas», págs. 80–86), with their pros, cons, magical options and examples; the ones the
   covenant has come open */
function openFuentesLibro(abiertas) {
  const body = FUENTES_INTRO.map(t => h('p', { class: 'fh', text: t })).concat(FUENTES_LIBRO.map(x => h('details', { class: 'hj-g', open: (abiertas || []).includes(x.k) ? true : null }, [
    h('summary', { text: x.n }), h('p', { text: x.d }),
    h('p', {}, [h('b', { text: 'Pros: ' }), document.createTextNode(x.pros)]),
    h('p', {}, [h('b', { text: 'Contras: ' }), document.createTextNode(x.contras)]),
    h('p', {}, [h('b', { text: 'Opciones Mágicas: ' }), document.createTextNode(x.magia)]),
    grid(['Ejemplos', ''], FUENTES.map(([c, lb]) => [c + ' (' + lb + ' libras)', x.ej[c] || '']), 'narrow'),
    x.nt ? h('p', { class: 'fh', text: x.nt }) : null])));
  const close = openModal('Fuentes de ingresos («Alianzas», págs. 80–86)', body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}
/* «Modificadores a los Ingresos» («Alianzas», pág. 79): the effect of the year on each source, chosen or rolled with a stress die;
   it changes the source for good (its base income), or only this year */
function openModIngresos(f, guarda) {
  const [ca] = curSeason(), fin = f.fin;
  if (!Array.isArray(fin.modHist)) fin.modHist = [];
  const prev = fin.modHist.filter(x => numv(x.a) === ca);
  // already set this year: they come back as they were, and a permanent one starts again from what the source gave before it
  const filas = fin.fuentes.map(x => {
    const y = prev.find(z => z.n === x.n);
    return { x: x, base: y && !y.solo ? numv(y.antes) : numv(x.libras) || 0, k: y ? (MOD_INGRESOS.find(m => m[1] === y.k) || MOD_INGRESOS[3])[0] : 'statu', solo: y ? !!y.solo : false, tirada: '' };
  });
  const box = h('div');
  const draw = () => box.replaceChildren(...filas.map(r => {
    const m = MOD_INGRESOS.find(z => z[0] === r.k) || MOD_INGRESOS[3];
    const base = r.base;
    return h('div', { class: 'fld-row tri' }, [
      field(r.x.n + ' (' + libras(base) + ' libras)', sel(MOD_INGRESOS.map(z => [z[0], z[1] + ' ×' + num(z[2]) + ' (dado: ' + z[3] + ')']), r.k, v => { r.k = v; r.tirada = ''; draw(); }, {}),
        r.tirada || (m[2] !== 1 ? 'Quedaría en ' + libras(r2(base * m[2])) + ' libras' + (r.solo ? ' este año' : '') : 'Sin cambio')),
      h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: async () => {
        const { estres } = await import('./combate.js');
        const d = estres(1), z = modPorDado(d.v, d.pifia);
        r.k = z[0]; r.tirada = 'Tirada: ' + d.txt + ' → ' + z[1]; draw();
      } }, 'Tirar el dado de estrés')]),
      h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: r.solo ? true : null, onchange: ev => { r.solo = ev.target.checked; draw(); } }), h('span', { text: 'Solo este año (una cosecha abundante, una plaga de langostas…)' })])]);
  }));
  draw();
  const body = [
    ...MEJORAS_TXT.map(t => h('p', { class: 'fh', text: t })),
    grid(['Efecto', 'Multiplicador a los Ingresos', 'Resultado del Dado de Estrés'], MOD_INGRESOS.map(m => [m[1], '×' + num(m[2]), m[3]]), 'narrow'),
    prev.length ? h('p', { class: 'note', text: 'Los de ' + ca + ' ya se pusieron: salen como quedaron, y al guardar se aplican otra vez sobre lo que daba cada fuente antes de ellos.' }) : null,
    box,
    h('details', {}, [h('summary', { text: 'Mejoras Mágicas («Alianzas», págs. 78–79)' })].concat(MEJORAS_MAGICAS_TXT.map(t => h('p', { class: 'fh', text: t }))))];
  modal('Modificadores a los Ingresos de ' + ca, body, () => {
    fin.modHist = fin.modHist.filter(x => numv(x.a) !== ca);
    const hecho = [];
    filas.forEach(r => {
      const m = MOD_INGRESOS.find(z => z[0] === r.k) || MOD_INGRESOS[3], x = r.x, antes = r.base;
      x.libras = antes;
      if (numv(x.anioA) === ca) { delete x.anioA; delete x.anioK; delete x.anioM; }
      if (m[2] === 1) return;
      if (r.solo) { x.anioA = ca; x.anioK = m[0]; x.anioM = m[2]; }
      else x.libras = r2(antes * m[2]);
      fin.modHist.push({ a: ca, n: x.n, k: m[1], mult: m[2], solo: r.solo ? 1 : '', antes: antes, despues: r.solo ? antes : x.libras });
      hecho.push(x.n + ': ' + m[1]);
    });
    fin.modAnio = ca;
    return guarda(f, 'Modificadores a los Ingresos de ' + ca + ': ' + (hecho.length ? hecho.join(', ') : 'Statu Quo en todas'));
  });
}
// «Generar desde la creación»: what to fill, and the saga's aura if it changes
function openGenerar(f, vt, guarda) {
  const que = { hab: !f.hab.personas.length, aura: !f.aura.hist.length, fin: !f.fin.fuentes.length, tes: !f.tes.hist.length };
  const chk = (k, t) => h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: que[k] ? true : null, onchange: ev => { que[k] = ev.target.checked; } }), h('span', { text: t })]);
  const body = [h('p', { class: 'fh', text: 'Rellena las hojas con lo elegido al crear la alianza: los personajes de la saga, las Ventajas y Trabas y los Puntos de Construcción. Lo que ya hay se queda; se añade lo que falta.' }),
    chk('hab', 'Habitantes: los personajes de la saga (magi al concilio, con su Don), un grog por magus y los sirvientes y transportistas que hacen falta'),
    chk('aura', 'Aura: 3 al fundarla, más o menos lo que den Aura, Aura Débil o Sin Aura (y pone ese nivel a la saga)'),
    chk('fin', 'Finanzas: una fuente Normal (o la que digan Riquezas, Pobreza y Fuente de Ingresos Extra), los laboratorios de la web y el equipo de la turba'),
    chk('tes', 'Tesorería: el dinero comprado con Puntos de Construcción (10 libras por punto)')];
  modal('Generar desde la creación', body, async () => {
    const hecho = generar(f, vt, que);
    if (!hecho.length) { toast('No había nada que generar.'); return true; }
    const extra = que.aura && que._aura != null && que._aura !== sagaAura() ? { aura: que._aura } : null;
    const ok = await guarda(f, 'Generado: ' + hecho.join(', '), extra);
    return ok;
  });
}

const HOJAS_AJENA = ['ficha', 'vt', 'tierras', 'sob', 'habitantes', 'tesoreria', 'gobierno'];   // the resumen and the concilio need the saga's play: the saga's covenant only
const hojasDe = () => (esAjena() ? HOJAS.filter(x => HOJAS_AJENA.includes(x[0])) : HOJAS);
const HOJAS = [['ficha', 'Principal'], ['vt', 'Ventajas y Trabas'], ['pc', 'Puntos de construcción'], ['tierras', 'Construcciones'], ['habitantes', 'Habitantes'], ['bib', 'Biblioteca'], ['sob', 'Sobrenatural'], ['tesoreria', 'Tesorería'], ['resumen', 'Resumen anual'], ['gobierno', 'Gobierno'], ['concilio', 'Concilio']];

/* ---------- «Resumen anual» («Alianzas», apéndice VI, «Hoja del Resumen Anual»): a year of the covenant, from what the web keeps:
   its inhabitants, its wealth (the treasury at the start and the end of the year, and its movements), its vis, the events of the
   chronicle and each character's activity in each season */
let RES_ANIO = null;
/* what the «Resumen anual» of a year has, for its tab and for its printed sheet (hojasimp.js) */
function resumenDe(f, a) {
  const [ca] = curSeason(), hab = calcHab(f);
  const nacen = f.hab.personas.filter(p => numv(p.nac) === a || numv(p.llegada) === a).map(p => p.n + (numv(p.llegada) === a ? ' (llega)' : ''));
  const cambios = (f.vtHist || []).filter(x => numv(x.a) === a);
  // the loyalty events of that year, and the Familiarity the covenant gains in it (2 a year up to its negative Base, without arrivals)
  const suc = (f.hab.sucesos || []).filter(x => numv(x.a) === a).map(ptsSuceso);
  const ganados = suc.filter(x => x > 0).reduce((t, x) => t + x, 0), perdidos = suc.filter(x => x < 0).reduce((t, x) => t - x, 0);
  const fund = parseInt(f.fundada, 10) || 0, tope = hab.base < 0 ? -hab.base : 0, famA = y => Math.min(Math.max(0, y - fund) * 2, tope);
  const familiaridad = hab.llegados || !fund ? null : famA(a) - famA(a - 1);
  const fiesta = parseInt(f.hab.fiestas, 10) && a > parseInt(f.hab.fiestas, 10) ? 1 : 0;
  const M = movimientos(f), antes = M.filter(m => numv(m.anio) < a), del = M.filter(m => numv(m.anio) === a);
  const ini = r2(antes.reduce((t, m) => t + m.libras, 0)), mov = r2(del.reduce((t, m) => t + m.libras, 0));
  const entra = del.filter(m => m.libras > 0).reduce((t, m) => t + m.libras, 0), sale = del.filter(m => m.libras < 0).reduce((t, m) => t - m.libras, 0);
  const V = {};
  Object.values(DS().vis || {}).filter(x => x && numv(x.anio) === a).forEach(x => Object.entries(x.v || {}).forEach(([art, n]) => { const o = V[art] || (V[art] = [0, 0]); if (numv(n) > 0) o[0] += numv(n); else o[1] -= numv(n); }));
  const cro = Object.values(DS().cro || {}).filter(x => x && numv(x.anio) === a).sort((x, y) => numv(x.est) - numv(y.est));
  const pjs = Object.keys(DS().pj || {}).map(id => Object.assign({ _id: id }, DS().pj[id])).filter(p => p.nombre && [1, 2, 3, 4].some(e => DS().av[p._id + '--' + a + '-' + e]))
    .sort((x, y) => String(x.nombre).localeCompare(String(y.nombre), 'es'));
  const act = pjs.map(p => [p.nombre].concat([1, 2, 3, 4].map(e => { const x = DS().av[p._id + '--' + a + '-' + e]; return x ? String(x.actividad || x.tipo || '—') : ''; })));
  return { a: a, actual: a === ca, hab: hab, nacen: nacen, cambios: cambios, ganados: ganados, perdidos: perdidos, familiaridad: familiaridad, fiesta: fiesta,
    ini: ini, mov: mov, entra: entra, sale: sale, del: del.slice().sort((x, y) => (numv(x.est) || 0) - (numv(y.est) || 0)), V: V, cro: cro, act: act,
    mods: (f.fin.modHist || []).filter(x => numv(x.a) === a), inflacion: numv(f.fin.inflAnio) === a || a === ca ? numv(f.fin.inflacion) || 0 : null };
}
function viewResumen(content, f, vt) {
  const [ca] = curSeason();
  const anios = new Set([ca]);
  [DS().av, DS().vis, DS().cro, DS().tes].forEach(col => Object.values(col || {}).forEach(x => { if (x && numv(x.anio) > 0) anios.add(numv(x.anio)); }));
  f.tes.hist.forEach(x => { if (numv(x.a) > 0) anios.add(numv(x.a)); });
  (f.vtHist || []).forEach(x => { if (numv(x.a) > 0) anios.add(numv(x.a)); });
  const L = [...anios].sort((a, b) => b - a);
  if (!RES_ANIO || !anios.has(RES_ANIO)) RES_ANIO = ca;
  const box = h('div');
  const pick = sel(L.map(a => [String(a), String(a) + (a === ca ? ' (el actual)' : '')]), String(RES_ANIO), v => { RES_ANIO = Number(v); draw(); }, { 'aria-label': 'Año del resumen' });
  content.appendChild(h('div', { class: 'fld-row' }, [field('Año', pick), h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', title: 'La Hoja del Resumen Anual de «Alianzas» de ese año, rellena, en una pestaña nueva', onclick: () => import('./hojasimp.js').then(m => m.imprimirResumen(RES_ANIO)) }, 'Imprimir el resumen'))]));
  content.appendChild(box);
  function draw() {
    const a = RES_ANIO, out = [], Rs = resumenDe(f, a);
    // Habitantes
    const hab = Rs.hab, sg = n => (n > 0 ? '+' : '') + n, nacen = Rs.nacen, cambios = Rs.cambios;
    out.push(h('h3', { text: 'Habitantes' }));
    out.push(R.stats({ items: [{ l: 'Habitantes', v: String(hab.poblacion), s: 'ahora' }, { l: 'Lealtad Predominante', v: hab.consejo ? sg(hab.pred) : '—', s: hab.consejo ? hab.puntos + ' puntos de lealtad, ahora' : 'sin concilio' }] }));
    out.push(h('p', { class: 'fh', text: 'Llegadas / Nacimientos: ' + (nacen.length ? nacen.join(', ') : 'nadie nacido ni llegado en ' + a + ' en el censo') + '. La web guarda la lealtad y el censo como están ahora, no su historia: las partidas y las muertes se apuntan en la crónica.' }));
    if (cambios.length) out.push(h('p', { class: 'fh', text: 'Ventajas y Trabas: ' + cambios.map(x => (x.q === 'pierde' ? 'pierde ' : 'gana ') + x.n + ' (' + SEASONS[(numv(x.e) || 1) - 1].toLowerCase() + ')').join(' · ') + '.' }));
    // Riqueza
    const { ini, mov, entra, sale, del } = Rs;
    out.push(h('h3', { text: 'Riqueza' }));
    out.push(R.stats({ items: [{ l: 'Tesorería (inicio de año)', v: libras(ini), s: unidad('libras') }, { l: 'Entradas', v: libras(entra), s: unidad('libras') }, { l: 'Salidas', v: libras(sale), s: unidad('libras') },
      { l: mov < 0 ? 'Déficit' : 'Superávit', v: libras(Math.abs(mov)), s: unidad('libras') }, { l: 'Tesorería (final de año)', v: libras(ini + mov), s: unidad('libras') }] }));
    if (del.length) out.push(grid(['Estación', 'Concepto', 'Libras'], del.map(m => [m.est ? SEASONS[m.est - 1] : '—', m.concepto || m.cat || m.tipo || '', libras(m.libras)])));
    if (contabilidad() !== 'ninguna' && f.fin.fuentes.length) { const c = calcFin(f, hab, vt || []); out.push(h('p', { class: 'fh', text: 'Las cuentas de la hoja de Finanzas (las de ahora, para un año): ingresos totales ' + num(c.ingresos) + ', gastos totales ' + num(c.total) + ', balance ' + num(c.balance) + ' libras.' })); }
    // vis
    const V = Rs.V;
    out.push(h('h3', { text: 'Vis' }));
    const artes = ARTS.filter(x => V[x]).concat(Object.keys(V).filter(x => !ARTS.includes(x)));
    out.push(artes.length ? grid(['Arte', 'Entra', 'Sale'], artes.map(x => [x, String(V[x][0]), String(V[x][1])])) : h('p', { class: 'note', text: 'Sin movimientos de vis en ' + a + '.' }));
    // Eventos y aventuras
    const cro = Rs.cro;
    out.push(h('h3', { text: 'Eventos y aventuras' }));
    out.push(cro.length ? grid(['Estación', 'Notas'], cro.map(x => [SEASONS[(numv(x.est) || 1) - 1], (x.titulo ? x.titulo + (x.texto ? ': ' : '') : '') + String(x.texto || '').slice(0, 300) + (String(x.texto || '').length > 300 ? '…' : '')]))
      : h('p', { class: 'note' }, ['Sin entradas en la ', h('a', { href: '#cronica', text: 'crónica' }), ' de ' + a + '.']));
    // Actividades estacionales
    out.push(h('h3', { text: 'Actividades estacionales' }));
    out.push(Rs.act.length ? grid(['Personaje'].concat(SEASONS), Rs.act)
      : h('p', { class: 'note', text: 'Nadie tiene estaciones apuntadas en ' + a + '.' }));
    box.replaceChildren(...out);
  }
  draw();
}
function viewHoja(tab, content, f, can, vt, guarda, alianza) {
  const acts = [];
  if (tab === 'habitantes') { if (can) { acts.push(['Editar habitantes', () => editHabitantes(f, guarda)]); acts.push(['Sucesos de la lealtad', () => editSucesos(f, guarda)]); } }
  if (tab === 'aura') { if (can) { acts.push(['Calcular el año', () => openCalculoAura(f, guarda, sagaAura)]); acts.push(['Editar el aura', () => editAura(f, guarda)]); } }
  if (can && !esAjena() && tab !== 'resumen' && tab !== 'gobierno' && tab !== 'concilio' && tab !== 'vis') acts.push(['Generar desde la creación', () => openGenerar(f, vt, guarda)]);
  if (acts.length) content.appendChild(h('div', { class: 'actions' }, acts.map(([t, fn], i) => h('button', { type: 'button', class: i ? 'btn ghost' : 'btn', onclick: fn }, t))));
  if (tab === 'habitantes') viewHabitantes(content, f, can, guarda, alianza);
  else if (tab === 'aura') viewAura(content, f);
  else if (tab === 'tesoreria' || tab === 'finanzas') viewTesoreriaUnida(content, f, can, vt, guarda);
  else if (tab === 'vis') viewVis(content, f, vt, guarda);
  else if (tab === 'resumen') viewResumen(content, f, vt);
  else if (tab === 'gobierno') viewGobierno(content, f, can, vt, guarda);
  else if (tab === 'concilio') viewConcilio(content, f, can);
}

export { genDe, nacDe, basico, reservaPorArte, graficoHabitantes, personaDe, hojasDe, ARMAS, CALIDAD, DONES, GRUPOS, movimientos, resumenDe, nivelVida, ptsDe, vidaDePj, calcFin, calcHab, contabilidadSec, estudioSec, generar, visSec, HOJAS, hojasDesdeArchivo, limpiaHojas, normalizaHojas, viewHoja };
