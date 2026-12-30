/* Resistencia Mágica y Penetración (Reglas básicas, «Reinos», pp. 269 y 276).
   - Resistencia de una criatura: Puntuación de Poder + modificador del aura; con Fe Verdadera o una reliquia: Puntos de Fe × 10;
     la hermética sale de la Parma Mágica (5 por punto, más la Forma). Todas las que dependen de un reino cambian con el aura.
   - Penetración de una criatura: Poder − 5 × puntos de Poder gastados + bono. De un personaje: tirada de efecto − dificultad + bono.
     Un magus: Total de Lanzamiento − nivel del hechizo + bono (el aura ya está en el Lanzamiento: no se aplica dos veces).
   Se guarda en la ficha: pj.fe (Puntos de Fe), pj.reliquia, pj.poder = { reino, puntos }, pj.penBono. */
import { AURA_TIPOS, artLvl, auraNow, auraOculta, auraTxt, calc, canWrite, domLvl, entriesOf, habLevel, manaArt, numv, realmMod, sgn } from './rules.js';
import { ABBR, artVar, h, fmt } from '../base.js';
import { S } from './state.js';
import { efectosDe } from './virtudesjuego.js';
import { vdFx, vdNormalize, vdTarget } from '../creation/rules.js';
import { dbWrite, field, inp, localPut, openModal, sel, stamp } from './core.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { AFINES, CONEXION, bonoForma, bonoPenetracion, multiplicador } from './magiaregla.js';
import { aegisAfecta } from './visitas.js';
import { feDe } from './fe.js';

const REINO_NOM = { magica: 'mágico', divina: 'divino', feerica: 'feérico', infernal: 'infernal' };
/* the pleats of the Parma Magica of «Casas de Hermes: Castas» (pp. 33-35): the Parma Magica each one leaves for the Magic Resistance (always rounded
   up, never below 0); Condensa doubles it against one Form and halves it against the rest, and Custodia leaves none */
const PLIEGUES = [['normal', 'Parma Mágica (sin pliegue)'], ['ablativa', 'Parma Ablativa'], ['absorbea', 'Parma Absorbea'], ['condensa', 'Parma Condensa'], ['custodia', 'Parma Custodia'],
  ['repercussa', 'Parma Repercussa'], ['restricta', 'Parma Restricta']];
const parmaDe = (k, p) => ({ normal: p, ablativa: 2 * p, absorbea: Math.ceil(p / 2), repercussa: Math.ceil(p / 2), custodia: 0, restricta: Math.max(0, p - 3), condensa: p }[k]);
const NOTA_PLIEGUE = { ablativa: 'Parma Ablativa: la Parma Mágica se dobla y cada hechizo resistido le resta su Total de Penetración (réstalo a mano). Tarda diez minutos.',
  absorbea: 'Parma Absorbea: la Parma Mágica se divide a la mitad; el hechizo resistido se mantiene un asalto y puede potenciar el siguiente.',
  custodia: 'Parma Custodia: no protege contra la magia (solo cuentan los bonos por Forma), pero suma dos veces la Parma Mágica (' + '× 2' + ') a cualquier Total de Defensa en combate.',
  repercussa: 'Parma Repercussa: la Parma Mágica se divide a la mitad; el hechizo resistido rebota hacia el lanzador.',
  restricta: 'Parma Restricta: la Parma Mágica se reduce en 3; envuelve a otro, que debe penetrarla para lanzar hechizos de Alcance mayor que Personal.' };
const pliegueDe = pj => (pj.pliegue && pj.pliegue.k && pj.pliegue.k !== 'normal' ? pj.pliegue : null);

/* the character's resistances against the aura given: [{ k, n, base, mod, total, nota }] */
function resistencias(pj, c, aura, protege) {
  aura = aura || auraNow();
  const out = [], parma = habLevel(c, 'Parma Mágica');
  if (parma > 0) {
    const mod = realmMod(aura.tipo, aura.nivel, 'magica');
    // protecting others takes 3 points off the Parma, for the magus and for them (with 3 or less, Resistance 0)
    const prot = Math.max(0, Math.min(numv(protege), parma)), ef = prot ? Math.max(0, parma - 3) : parma;
    const nom = 'Resistencia hermética (Parma Mágica ' + parma + (prot ? ', protegiendo a ' + prot + ': efectiva ' + ef : '') + ')', pl = pliegueDe(pj);
    if (pl && pl.k === 'condensa') {
      const f = pl.forma || 'la Forma elegida', art = pl.forma ? artLvl(c.arts[pl.forma]) + manaArt(c, pl.forma) : 0;
      out.push({ k: 'hermetica', n: nom + ', Parma Condensa contra ' + f, base: 10 * ef, mod: mod, total: 10 * ef + mod, nota: 'Parma Condensa: la Parma Mágica se dobla contra la Forma elegida y se divide a la mitad contra las demás.' + (pl.forma && art < 2 * ef ? ' El magus debe tener en ' + pl.forma + ' al menos el doble de su Parma Mágica (' + 2 * ef + ') y tiene ' + art + '.' : '') + parmaNota(pj) });
      out.push({ k: 'hermetica2', n: nom + ', Parma Condensa contra las demás Formas', base: 5 * Math.ceil(ef / 2), mod: mod, total: 5 * Math.ceil(ef / 2) + mod, nota: 'Más el nivel de la Forma del hechizo que resiste.' });
    } else if (pl) {
      const pn = parmaDe(pl.k, ef), nombre = (PLIEGUES.find(x => x[0] === pl.k) || [0, pl.k])[1];
      out.push({ k: 'hermetica', n: nom + ', ' + nombre, base: 5 * pn, mod: mod, total: 5 * pn + mod, nota: (NOTA_PLIEGUE[pl.k] || '') + (pl.k === 'custodia' ? ' Defensa: +' + 2 * ef + '.' : '') + ' Más el nivel de la Forma del hechizo que resiste.' + parmaNota(pj) });
    } else out.push({ k: 'hermetica', n: nom, base: 5 * ef, mod: mod, total: 5 * ef + mod, nota: '5 × Parma Mágica, más el nivel de la Forma del hechizo que resiste.' + parmaNota(pj) });
  }
  const fe = feDe(pj).v;
  if (fe > 0) {
    const mod = realmMod(aura.tipo, aura.nivel, 'divina');
    out.push({ k: 'fe', n: 'Fe Verdadera (' + fe + (fe === 1 ? ' punto' : ' puntos') + ')', base: 10 * fe, mod: mod, total: 10 * fe + mod, nota: 'Los Puntos de Fe protegen de toda clase de poderes sobrenaturales. Un personaje con Fe Verdadera tiene una Resistencia Mágica igual a diez veces su número de Puntos de Fe. Solo te puedes proteger con una reliquia a la vez; los que intenten protegerse con muchas reliquias pierden la protección de todas ellas.' });
  }
  const po = pj.poder && numv(pj.poder.puntos) > 0 ? pj.poder : null;
  if (po) {
    const mod = realmMod(aura.tipo, aura.nivel, po.reino || 'magica');
    out.push({ k: 'poder', n: 'Puntuación de Poder ' + numv(po.puntos) + ' (reino ' + (REINO_NOM[po.reino] || 'mágico') + ')', base: numv(po.puntos), mod: mod, total: numv(po.puntos) + mod, nota: 'La Resistencia Mágica basada en el Poder funciona como la resistencia Hermética, pudiendo resistir poderes de todos los reinos y todos los tipos de poderes místicos.' });
  }
  return out;
}
/* the two Flaws against one Form (ArM5 pp. 54-55), each of which may be taken for several: Parma Magica Defectuosa, half the Resistance of the Parma
   against it (rounded up); Resistencia Mágica Limitada, without the Form's score. { mitad, sin: the Forms, falta: the ones whose Form is not chosen } */
function defectosForma(pj) {
  const r = { mitad: new Set(), sin: new Set(), falta: [] };
  (Array.isArray(pj.defectos) ? pj.defectos : []).forEach(x0 => {
    const x = vdNormalize(x0), k = { parmaMitad: 'mitad', resSinForma: 'sin' }[vdFx(x, 'defecto')];
    if (!k) return;
    const f = vdTarget(x, vdFx(x, 'defecto'));
    if (f) r[k].add(f); else r.falta.push(String(x.n).trim());
  });
  return r;
}
const parmaNota = pj => { const d = defectosForma(pj); return (d.mitad.size ? ' Parma Magica Defectuosa: contra ' + [...d.mitad].join(', ') + ', solo la mitad.' : '') + (d.sin.size ? ' Resistencia Mágica Limitada: contra ' + [...d.sin].join(', ') + ', sin sumar la Forma.' : '') + faltaNota(d); };
const faltaNota = d => (d.falta.length ? ' Falta elegir la Forma de «' + [...new Set(d.falta)].join('» y «') + '»: hasta entonces no se descuenta. Se elige al editar la ficha, en «Se aplica a».' : '');
const penBase = (pj, c) => habLevel(c, 'Penetración') + numv(pj.penBono);

/* the sheet's rows (characters.js, sheetState): [{ l, n, v }]. The Hermetic resistance is always against the Form of the spell, so there is no single
   figure: the ten Forms are all in sight with their total (5 × Parma Magica + Form + aura; with Parma Condensa, the doubled one against its Form), less
   what the two Flaws take off theirs, in another colour. Fe Verdadera and Poder go in rows of their own. The Penetration bonus is not shown (it is in «Reglas») */
const FORMAS = ['Animal', 'Aquam', 'Auram', 'Corpus', 'Herbam', 'Ignem', 'Imaginem', 'Mentem', 'Terram', 'Vim'];
function cuadroFormas(pj, c, herm, otras, abre) {
  const pl = pliegueDe(pj), d = defectosForma(pj), falta = faltaNota(d).trim();
  const total = f => { const r = otras && f !== pl.forma ? otras : herm; return (d.mitad.has(f) ? Math.ceil(r.base / 2) : r.base) + r.mod + (d.sin.has(f) ? 0 : artLvl(c.arts[f]) + manaArt(c, f)); };
  return h('div', { class: 'res-box' }, [abre ? h('button', { type: 'button', class: 'info-btn res-h', onclick: abre }, 'Resistencia Mágica') : h('span', { class: 'res-h', text: 'Resistencia Mágica' }),
    h('div', { class: 'res-g', role: 'list', 'aria-label': 'Resistencia Mágica contra cada Forma' }, FORMAS.map(f => {
      const por = [d.mitad.has(f) ? 'Parma Magica Defectuosa' : '', d.sin.has(f) ? 'Resistencia Mágica Limitada' : ''].filter(Boolean).join(' y ');
      return h('div', { class: 'res-f' + (por ? ' menos' : ''), role: 'listitem', 'data-f': f, style: '--a:' + artVar(f), title: f + (por ? ': ' + por : '') }, [
        h('span', { class: 'res-ic art-ic art-' + ABBR[f].toLowerCase(), 'aria-hidden': 'true' }), h('b', { text: String(total(f)) }), h('small', { text: ABBR[f] })]);
    })), falta ? h('p', { class: 'res-av', text: falta }) : null]);
}
function filasFicha(pj, c, pjId) {
  const aura = auraNow(), rs = resistencias(pj, c, aura), rows = [];
  const herm = rs.find(r => r.k === 'hermetica');
  const auraN = r => (auraOculta() ? ' · con el aura' : r.mod ? ' · aura ' + auraTxt(aura.tipo, aura.nivel).toLowerCase() + ' ' + sgn(r.mod) : '');
  const abre = pjId ? () => openResistencia(pjId) : null;   // every row of the Resistance opens its window
  if (herm) rows.push({ l: cuadroFormas(pj, c, herm, rs.find(r => r.k === 'hermetica2'), abre) });
  rs.filter(r => !/^hermetica/.test(r.k)).forEach(r => rows.push({ l: 'Resistencia Mágica', n: (r.k === 'fe' ? 'Fe × 10' : 'Poder') + auraN(r), v: String(r.total), info: abre }));
  if (!rs.length && pj.tipo !== 'Criatura') rows.push({ l: 'Resistencia Mágica', v: '0', info: abre });
  // de visita en otra alianza sin acceso a su Aegis: sus hechizos tienen que penetrarlo (visitas.js)
  aegisAfecta(pjId).forEach(a => rows.push({ l: 'Aegis de ' + a.n, n: 'de visita: sus hechizos deben penetrarlo (Total de Penetración mayor que ' + a.nivel + ')', v: String(a.nivel) }));
  return rows;
}

function openResistencia(pjId, re) {
  const pj = S.pj[pjId];
  if (!pj) return;
  const can = canWrite(), c = calc(pj, entriesOf(pjId));
  const feIni = feDe(pj);   // (what the Virtues give is shown, and only kept if it is changed here)
  const d = { protege: 0, pliegue: Object.assign({ k: 'normal', forma: '' }, pj.pliegue || {}), fe: feIni.propia, reliquia: feIni.puntos, poder: Object.assign({ reino: 'magica', puntos: '' }, pj.poder || {}), penBono: numv(pj.penBono) };
  // (the players, without the aura until they try one: which it is, the master knows)
  const sinSaber = auraOculta(), aura = sinSaber ? { tipo: '', nivel: 0 } : { tipo: auraNow().tipo, nivel: auraNow().nivel };
  const tabla = h('div', { class: 'res-tab' });
  let fm;
  const tmp = () => Object.assign({}, pj, { fe: d.fe, reliquia: d.reliquia, poder: d.poder, penBono: d.penBono, pliegue: d.pliegue });
  const dibuja = () => {
    tabla.replaceChildren();
    const rs = resistencias(tmp(), c, aura, d.protege);
    if (!rs.length) tabla.appendChild(h('p', { class: 'note', text: 'Sin Parma Mágica, Fe Verdadera ni Puntuación de Poder: no tiene Resistencia Mágica.' }));
    rs.forEach(r => tabla.appendChild(h('div', { class: 'rep-row' }, [h('b', { text: r.n }), h('span', { class: 'fh', text: r.base + (r.mod ? ' ' + sgn(r.mod) + ' (aura)' : '') + ' = ' }), h('b', { text: String(r.total) }), h('small', { class: 'fh', text: r.nota })])));
    const fb = ['Animal', 'Aquam', 'Auram', 'Corpus', 'Herbam', 'Ignem', 'Imaginem', 'Mentem', 'Terram', 'Vim'].map(a => [a, artLvl(c.arts[a]) + manaArt(c, a)]).filter(x => x[1] > 0).map(x => x[0] + ' +' + bonoForma(x[1]));
    if (fb.length) tabla.appendChild(h('p', { class: 'fh', text: 'Bono por Forma (un quinto de la puntuación, no se acumulan) contra el daño y los venenos de cada Forma, y Vim contra el Crepúsculo: ' + fb.join(', ') + '.' }));
    tabla.appendChild(h('p', { class: 'fh', text: 'Penetración: bono de Penetración ' + sgn(penBase(tmp(), c)) + ' (Habilidad ' + habLevel(c, 'Penetración') + (d.penBono ? ', otras fuentes ' + sgn(d.penBono) : '') + ').' }));
  };
  const auraTipo = sel((sinSaber ? [['', 'Sin saber']] : []).concat(AURA_TIPOS), aura.tipo, v => { aura.tipo = v; dibuja(); });
  const auraNiv = inp(sinSaber ? '' : String(aura.nivel), v => { aura.nivel = numv(v); dibuja(); }, { type: 'number', inputmode: 'numeric', min: '0', max: '10', placeholder: sinSaber ? '?' : null, style: 'width:5em', 'aria-label': 'Nivel del aura' });
  const body = [h('p', { class: 'fh', text: 'La Resistencia que depende de un reino cambia con el aura del lugar (tabla de interacción de reinos). ' + (sinSaber ? 'Cuál es ahora lo sabe el máster: aquí sale sin contarla, y puedes probar una.' : 'Aquí se parte del aura de la escena; puedes probar otra.') }),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Aura ', auraTipo]), h('label', { class: 'fh' }, ['nivel ', auraNiv])]), tabla];
  body.push(field('Parma Mágica: personas a las que protege además de a sí mismo (hasta su puntuación)', inp('', v => { d.protege = numv(v); dibuja(); }, { type: 'number', inputmode: 'numeric', min: '0', placeholder: '0' }), 'Mientras protege a otros, su Parma efectiva baja 3 puntos, para él y para ellos; con 3 o menos, Resistencia 0 (más la de la Forma).'));
  if (can && habLevel(c, 'Parma Mágica') > 0) {
    const formas = ['Animal', 'Aquam', 'Auram', 'Corpus', 'Herbam', 'Ignem', 'Imaginem', 'Mentem', 'Terram', 'Vim'];
    body.push(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Pliegue de la Parma Mágica de hoy ', sel(PLIEGUES, d.pliegue.k || 'normal', v => { d.pliegue.k = v; fm.hidden = v !== 'condensa'; dibuja(); }, { 'aria-label': 'Pliegue de la Parma Mágica' })]),
      fm = h('label', { class: 'fh', hidden: d.pliegue.k !== 'condensa' ? true : null }, ['contra la Forma ', sel(formas.map(f => [f, f]), d.pliegue.forma || 'Animal', v => { d.pliegue.forma = v; dibuja(); }, { 'aria-label': 'Forma de la Parma Condensa' })])]));
    if (d.pliegue.k === 'condensa' && !d.pliegue.forma) d.pliegue.forma = 'Animal';
    body.push(h('p', { class: 'fh', text: 'Un pliegue (Casas de Hermes: Castas, pp. 33–35) se hace al amanecer o al anochecer y dura hasta entonces; un magus conoce tantos como su puntuación en Parma Mágica.' }));
  }
  if (can) {
    body.push(field('Puntos de Fe Verdadera', inp(String(d.fe || ''), v => { d.fe = numv(v); dibuja(); }, { type: 'number', inputmode: 'numeric', min: '0', placeholder: '0' })));
    body.push(field('Puntos de Fe de su reliquia (cuenta si va en la mochila; solo una)', inp(String(d.reliquia || ''), v => { d.reliquia = numv(v); dibuja(); }, { type: 'number', inputmode: 'numeric', min: '0', placeholder: '0' })));
    body.push(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Puntuación de Poder (criaturas) ', inp(String(d.poder.puntos || ''), v => { d.poder.puntos = v === '' ? '' : numv(v); dibuja(); }, { type: 'number', inputmode: 'numeric', min: '0', style: 'width:5.5em' })]),
      h('label', { class: 'fh' }, ['del reino ', sel(AURA_TIPOS, d.poder.reino || 'magica', v => { d.poder.reino = v; dibuja(); })])]));
    body.push(field('Otros bonos de Penetración (Virtudes…)', inp(String(d.penBono || ''), v => { d.penBono = numv(v); dibuja(); }, { type: 'number', inputmode: 'numeric', placeholder: '0' })));
  }
  dibuja();
  // penetration calculator
  const modo = sel([['hechizo', 'Hechizo hermético'], ['poder', 'Poder de criatura'], ['hab', 'Habilidad sobrenatural de un personaje']], 'hechizo', () => pinta());
  const a = inp('', () => calcP(), { type: 'number', inputmode: 'numeric', style: 'width:6em' }), b = inp('', () => calcP(), { type: 'number', inputmode: 'numeric', style: 'width:6em' }), r = inp('', () => calcP(), { type: 'number', inputmode: 'numeric', style: 'width:6em', placeholder: '0' });
  const la = h('label', { class: 'fh' }), lb = h('label', { class: 'fh' });
  const res = h('p', { class: 'note', 'aria-live': 'polite' });
  // Arcane Connections and sympathetic magic multiply the Penetration Ability; a mastered spell with the Penetración special ability adds to it
  const pn = { con: 0, af: new Set(), hz: '' };
  const hzDom = (pj.hechizos || []).map((s, i) => [i, s]).filter(([, s]) => domLvl(c, s) > 0);
  const domDe = () => { const s = pn.hz === '' ? null : (pj.hechizos || [])[Number(pn.hz)]; return s && Array.isArray(s.domEsp) && s.domEsp.includes('penetracion') ? domLvl(c, s) : 0; };
  const mult = () => multiplicador(pn.con, [...pn.af]);
  const conSel = sel(CONEXION.map((x, i) => [i, x.n + (x.b ? ' (+' + x.b + ')' : '')]), 0, v => { pn.con = Number(v); conNota.textContent = CONEXION[pn.con].ej; calcP(); }, { 'aria-label': 'Conexión Arcana' });
  const conNota = h('small', { class: 'fh' });
  const afBox = h('details', { class: 'vdr' }, [h('summary', { text: 'Magia afín (cada una suma al multiplicador)' })].concat(AFINES.map(a => h('label', { class: 'chk' }, [h('input', { type: 'checkbox', onchange: ev => { if (ev.target.checked) pn.af.add(a.k); else pn.af.delete(a.k); calcP(); } }), h('span', { text: a.n + ' (+' + a.b + ')' })]))));
  const hzSel = sel([['', 'Ninguno']].concat(hzDom.map(([i, s]) => [i, (s.n || 'Sin nombre') + ' (' + domLvl(c, s) + ')'])), '', v => { pn.hz = v; calcP(); }, { 'aria-label': 'Hechizo dominado' });
  const multBox = h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Multiplicador de la Habilidad de Penetración (solo hechizos)' }),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Conexión Arcana del objetivo ', conSel]), h('label', { class: 'fh' }, ['Hechizo dominado ', hzSel])]), conNota, afBox,
    h('p', { class: 'fh', text: 'Solo cuenta una Conexión Arcana a la vez; las afines se acumulan (ninguna da más de +2). Con una Conexión Arcana y el multiplicador, la Penetración sube mucho: una conexión imperecedera es ×5.' })]);
  function pinta() {
    const m = modo.value;
    la.replaceChildren(m === 'hechizo' ? 'Total de Lanzamiento (con aura) ' : m === 'poder' ? 'Puntuación de Poder ' : 'Tirada de efecto ', a);
    lb.replaceChildren(m === 'hechizo' ? 'nivel del hechizo ' : m === 'poder' ? 'puntos de Poder gastados ' : 'Factor de Dificultad ', b);
    calcP();
  }
  function calcP() {
    const m = modo.value, obj = numv(r.value), mu = m === 'hechizo' ? mult() : 1, dom = m === 'hechizo' ? domDe() : 0;
    const bono = m === 'hechizo' ? bonoPenetracion(habLevel(c, 'Penetración'), dom, mu, numv(d.penBono)) : penBase(tmp(), c);
    multBox.hidden = m !== 'hechizo';
    const div = m === 'hechizo' ? efectosDe(pj).penDiv : 1;
    const pen = m === 'hechizo' ? Math.floor((numv(a.value) - numv(b.value) + bono) / div) : m === 'poder' ? numv(a.value) - 5 * numv(b.value) + bono : numv(a.value) - numv(b.value) + bono;
    res.textContent = !a.value && !b.value ? '' : 'Penetración ' + fmt(pen) + (obj ? ' contra Resistencia ' + obj + ': ' + (pen > obj ? 'atraviesa (sobran ' + fmt(pen - obj) + ').' : 'no atraviesa.') : '.') + (m === 'hechizo' ? ' Bono de Penetración ' + sgn(bono) + (mu > 1 || dom ? ' ((Penetración ' + habLevel(c, 'Penetración') + (dom ? ' + ' + dom + ' del hechizo dominado' : '') + ') × ' + mu + (numv(d.penBono) ? ' ' + sgn(numv(d.penBono)) + ' de otras fuentes' : '') + ')' : '') + '. El aura ya está en el Lanzamiento: no se resta otra vez.' + (div > 1 ? ' Magia Débil: la Penetración se divide entre ' + div + '.' : '') : '');
  }
  body.push(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Calculadora de Penetración' }), h('div', { class: 'fld-row' }, [modo, la, lb, h('label', { class: 'fh' }, ['contra Resistencia ', r])]), multBox, res]));
  pinta();
  // what is kept in the sheet: saved as it changes (autoguardado.js); the aura, the people protected and the calculator are only tried here
  const patchDe = () => ({ fe: (d.fe === feIni.propia ? numv(pj.fe) : d.fe) || 0, reliquia: (d.reliquia === feIni.puntos ? numv(pj.reliquia) : d.reliquia) || 0, poder: numv(d.poder.puntos) > 0 ? { reino: d.poder.reino || 'magica', puntos: numv(d.poder.puntos) } : null, penBono: d.penBono || 0, pliegue: d.pliegue.k && d.pliegue.k !== 'normal' ? { k: d.pliegue.k, forma: d.pliegue.k === 'condensa' ? d.pliegue.forma || 'Animal' : '' } : null });
  let auto = null;
  if (re && re.antes) re.antes();   // (drawn again from what is saved: the old window goes away just now)
  const close = openModal('Resistencia y Penetración · ' + pj.nombre, body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  if (!can) return;
  const caja = [...document.querySelectorAll('.modal')].pop();
  if (re && re.como) restaura(caja, re.como);
  auto = autoGuardado({ caja: caja, foto: () => JSON.stringify(patchDe()), rutas: ['personajes/' + pjId], cierra: () => close(),
    guardar: async () => {
      const patch = patchDe();
      if (!(await dbWrite(() => S.db.doc('personajes/' + pjId).update(stamp(patch)), null))) return false;
      localPut('pj', pjId, Object.assign({}, S.pj[pjId], patch));
      return true;
    },
    recargar: como => { if (S.pj[pjId]) openResistencia(pjId, { como: como, antes: () => close() }); else close(); } });
}

export { PLIEGUES, filasFicha, openResistencia, parmaDe, penBase, resistencias };
