/* Resistencia Mágica y Penetración (Reglas básicas, «Reinos», pp. 269 y 276).
   - Resistencia de una criatura: Puntuación de Poder + modificador del aura; con Fe Verdadera o una reliquia: Puntos de Fe × 10;
     la hermética sale de la Parma Mágica (5 por punto, más la Forma). Todas las que dependen de un reino cambian con el aura.
   - Penetración de una criatura: Poder − 5 × puntos de Poder gastados + bono. De un personaje: tirada de efecto − dificultad + bono.
     Un magus: Total de Lanzamiento − nivel del hechizo + bono (el aura ya está en el Lanzamiento: no se aplica dos veces).
   Se guarda en la ficha: pj.fe (Puntos de Fe), pj.reliquia, pj.poder = { reino, puntos }, pj.penBono. */
import { AURA_TIPOS, auraNow, auraTxt, calc, canWrite, entriesOf, habLevel, numv, realmMod, sgn } from './rules.js';
import { h, fmt } from '../base.js';
import { S } from './state.js';
import { efectosDe } from './virtudesjuego.js';
import { dbWrite, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';

const REINO_NOM = { magica: 'mágico', divina: 'divino', feerica: 'feérico', infernal: 'infernal' };

/* the character's resistances against the aura given: [{ k, n, base, mod, total, nota }] */
function resistencias(pj, c, aura, protege) {
  aura = aura || auraNow();
  const out = [], parma = habLevel(c, 'Parma Mágica');
  if (parma > 0) {
    const mod = realmMod(aura.tipo, aura.nivel, 'magica');
    // protecting others takes 3 points off the Parma, for the magus and for them (with 3 or less, Resistance 0)
    const prot = Math.max(0, Math.min(numv(protege), parma)), ef = prot ? Math.max(0, parma - 3) : parma;
    out.push({ k: 'hermetica', n: 'Resistencia hermética (Parma Mágica ' + parma + (prot ? ', protegiendo a ' + prot + ': efectiva ' + ef : '') + ')', base: 5 * ef, mod: mod, total: 5 * ef + mod, nota: '5 × Parma Mágica, más el nivel de la Forma del hechizo que resiste.' + parmaNota(pj) });
  }
  const fe = Math.max(numv(pj.fe), numv(pj.reliquia));
  if (fe > 0) {
    const mod = realmMod(aura.tipo, aura.nivel, 'divina');
    out.push({ k: 'fe', n: 'Fe Verdadera (' + fe + (fe === 1 ? ' punto' : ' puntos') + ')', base: 10 * fe, mod: mod, total: 10 * fe + mod, nota: 'Puntos de Fe × 10; protege contra todo poder sobrenatural. Una reliquia (solo una) vale como los Puntos de Fe de quien la lleva.' });
  }
  const po = pj.poder && numv(pj.poder.puntos) > 0 ? pj.poder : null;
  if (po) {
    const mod = realmMod(aura.tipo, aura.nivel, po.reino || 'magica');
    out.push({ k: 'poder', n: 'Puntuación de Poder ' + numv(po.puntos) + ' (reino ' + (REINO_NOM[po.reino] || 'mágico') + ')', base: numv(po.puntos), mod: mod, total: numv(po.puntos) + mod, nota: 'Funciona como la hermética: resiste poderes de todos los reinos, pero no los milagros.' });
  }
  return out;
}
const sinAc = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const parmaNota = pj => { const n = efectosDe(pj).it.map(x => sinAc(x.n)); return (n.some(x => x.startsWith('parma magica defectuosa')) ? ' Parma Magica Defectuosa: contra su Forma concreta, solo la mitad.' : '') + (n.some(x => x.startsWith('resistencia magica limitada')) ? ' Resistencia Mágica Limitada: sin el bono de su Forma concreta.' : ''); };
const penBase = (pj, c) => habLevel(c, 'Penetración') + numv(pj.penBono);

/* a short summary for the sheet: [{ l, n, v }] */
function filasFicha(pj, c) {
  const aura = auraNow(), rs = resistencias(pj, c, aura), rows = [];
  const mejor = rs.slice().sort((a, b) => b.total - a.total)[0];
  if (mejor) rows.push({ l: 'Resistencia Mágica', n: mejor.n + (mejor.mod ? ' · aura ' + auraTxt(aura.tipo, aura.nivel).toLowerCase() + ' ' + sgn(mejor.mod) : ''), v: String(mejor.total) });
  const pen = penBase(pj, c);
  if (pen) rows.push({ l: 'Penetración', n: 'bono' + (numv(pj.penBono) ? ' (incluye ' + sgn(numv(pj.penBono)) + ' de otras fuentes)' : ''), v: sgn(pen) });
  return rows;
}

function openResistencia(pjId) {
  const pj = S.pj[pjId];
  if (!pj) return;
  const can = canWrite(), c = calc(pj, entriesOf(pjId));
  const d = { protege: 0, fe: numv(pj.fe), reliquia: numv(pj.reliquia), poder: Object.assign({ reino: 'magica', puntos: '' }, pj.poder || {}), penBono: numv(pj.penBono) };
  const aura = { tipo: auraNow().tipo, nivel: auraNow().nivel };
  const tabla = h('div', { class: 'res-tab' });
  const tmp = () => Object.assign({}, pj, { fe: d.fe, reliquia: d.reliquia, poder: d.poder, penBono: d.penBono });
  const dibuja = () => {
    tabla.replaceChildren();
    const rs = resistencias(tmp(), c, aura, d.protege);
    if (!rs.length) tabla.appendChild(h('p', { class: 'note', text: 'Sin Parma Mágica, Fe Verdadera ni Puntuación de Poder: no tiene Resistencia Mágica.' }));
    rs.forEach(r => tabla.appendChild(h('div', { class: 'rep-row' }, [h('b', { text: r.n }), h('span', { class: 'fh', text: r.base + (r.mod ? ' ' + sgn(r.mod) + ' (aura)' : '') + ' = ' }), h('b', { text: String(r.total) }), h('small', { class: 'fh', text: r.nota })])));
    tabla.appendChild(h('p', { class: 'fh', text: 'Penetración: bono de Penetración ' + sgn(penBase(tmp(), c)) + ' (Habilidad ' + habLevel(c, 'Penetración') + (d.penBono ? ', otras fuentes ' + sgn(d.penBono) : '') + ').' }));
  };
  const auraTipo = sel(AURA_TIPOS, aura.tipo, v => { aura.tipo = v; dibuja(); });
  const auraNiv = inp(String(aura.nivel), v => { aura.nivel = numv(v); dibuja(); }, { type: 'number', inputmode: 'numeric', min: '0', max: '10', style: 'width:5em', 'aria-label': 'Nivel del aura' });
  const body = [h('p', { class: 'fh', text: 'La Resistencia que depende de un reino cambia con el aura del lugar (tabla de interacción de reinos). Aquí se parte del aura de la escena; puedes probar otra.' }),
    h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Aura ', auraTipo]), h('label', { class: 'fh' }, ['nivel ', auraNiv])]), tabla];
  body.push(field('Parma Mágica: personas a las que protege además de a sí mismo (hasta su puntuación)', inp('', v => { d.protege = numv(v); dibuja(); }, { type: 'number', inputmode: 'numeric', min: '0', placeholder: '0' }), 'Mientras protege a otros, su Parma efectiva baja 3 puntos, para él y para ellos; con 3 o menos, Resistencia 0 (más la de la Forma).'));
  if (can) {
    body.push(field('Puntos de Fe Verdadera', inp(String(d.fe || ''), v => { d.fe = numv(v); dibuja(); }, { type: 'number', inputmode: 'numeric', min: '0', placeholder: '0' })));
    body.push(field('Puntos de Fe de la reliquia que lleva (solo cuenta una)', inp(String(d.reliquia || ''), v => { d.reliquia = numv(v); dibuja(); }, { type: 'number', inputmode: 'numeric', min: '0', placeholder: '0' })));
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
  function pinta() {
    const m = modo.value;
    la.replaceChildren(m === 'hechizo' ? 'Total de Lanzamiento (con aura) ' : m === 'poder' ? 'Puntuación de Poder ' : 'Tirada de efecto ', a);
    lb.replaceChildren(m === 'hechizo' ? 'nivel del hechizo ' : m === 'poder' ? 'puntos de Poder gastados ' : 'Factor de Dificultad ', b);
    calcP();
  }
  function calcP() {
    const m = modo.value, bono = penBase(tmp(), c), obj = numv(r.value);
    const div = m === 'hechizo' ? efectosDe(pj).penDiv : 1;
    const pen = m === 'hechizo' ? Math.floor((numv(a.value) - numv(b.value) + bono) / div) : m === 'poder' ? numv(a.value) - 5 * numv(b.value) + bono : numv(a.value) - numv(b.value) + bono;
    res.textContent = !a.value && !b.value ? '' : 'Penetración ' + fmt(pen) + (obj ? ' contra Resistencia ' + obj + ': ' + (pen > obj ? 'atraviesa (sobran ' + fmt(pen - obj) + ').' : 'no atraviesa.') : '.') + (m === 'hechizo' ? ' El aura ya está en el Lanzamiento: no se resta otra vez.' + (div > 1 ? ' Magia Débil: la Penetración se divide entre ' + div + '.' : '') : '');
  }
  body.push(h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Calculadora de Penetración' }), h('div', { class: 'fld-row' }, [modo, la, lb, h('label', { class: 'fh' }, ['contra Resistencia ', r])]), res]));
  pinta();
  const actions = [];
  if (can) {
    const save = h('button', { type: 'button', class: 'btn' }, 'Guardar');
    save.addEventListener('click', async () => {
      save.disabled = true;
      const patch = { fe: d.fe || 0, reliquia: d.reliquia || 0, poder: numv(d.poder.puntos) > 0 ? { reino: d.poder.reino || 'magica', puntos: numv(d.poder.puntos) } : null, penBono: d.penBono || 0 };
      const ok = await dbWrite(() => S.db.doc('personajes/' + pjId).update(stamp(patch)), 'Resistencia guardada');
      if (ok) { localPut('pj', pjId, Object.assign({}, S.pj[pjId], patch)); close(); } else { save.disabled = false; toast('No se pudo guardar.'); }
    });
    actions.push(save);
  }
  actions.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, can ? 'Cancelar' : 'Cerrar'));
  const close = openModal('Resistencia y Penetración · ' + pj.nombre, body, actions);
}

export { filasFicha, openResistencia, penBase, resistencias };
