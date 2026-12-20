/* El final del Crepúsculo de un magus (magiaasist.js, el panel «Crepúsculo»): la ventana en la que el máster decide qué le pasa al salir
   (libro básico, cap. VII). Si lo comprende, efectos buenos; si no, malos (magiaregla.js, crepEfectos). Aquí el máster elige y se aplica:
   - la cicatriz del Crepúsculo (se añade a las de la ficha);
   - experiencia: gana (o pierde, sin bajar de 0) 2 × los puntos de Informidad en un Arte, en Teoría Mágica o en Sabiduría Enigmática,
     en el reparto de la estación en curso (informidad.js, anotaAvance);
   - una Virtud o un Defecto místico (Menor si ganó de 7 a 10 puntos de Informidad, Mayor si más de 10);
   - un hechizo nuevo (de magnitud igual a los puntos: 5 niveles por punto) o los que pierde (de magnitud total igual a los puntos).
   Todo es opcional: el máster marca lo que quiere y pulsa «Aplicar». */
import { ARTS, ARTS_F, ARTS_T, artOf, h } from '../base.js';
import { S, tkey } from './state.js';
import { dbWrite, falta, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { calc, entriesOf, numv } from './rules.js';
import { hechCat } from '../info.js';
import { anotaAvance } from './informidad.js';

const SAB = 'Sab. Enigmática';
const CIC_BUENAS = ['Huele a rosas', 'Los ojos le cambian de color según la hora', 'Camina sin hacer ruido sobre cualquier suelo', 'Una mecha de pelo plateada que nunca se despeina', 'Las flores se abren a su paso',
  'Su sombra baila un instante cuando se alegra', 'Le brilla la piel con la luna llena', 'Habla con un eco armonioso', 'Las velas arden con más fuerza a su lado', 'Le crecen pequeñas hojas en el pelo en primavera'];
const CIC_MALAS = ['Huele a azufre', 'Su toque deja manchas negras', 'No proyecta sombra', 'Los espejos le devuelven un reflejo tardío', 'Las plantas se marchitan donde se sienta',
  'Su voz suena a veces con un eco ajeno', 'Siempre tiene las manos heladas', 'Los animales lo evitan', 'Le sangra una lágrima de tinta de vez en cuando', 'Su pelo cambia de color con el humor'];
const nivelesDe = pts => 5 * Math.max(1, pts);

/* the name the sheet uses for an Ability: the one it has already, or the standard one */
function nombreHab(c, std, largo) {
  const k = tkey(largo || std), hb = (c.hab || []).find(x => tkey(x.n) === k || tkey(x.n) === tkey(std));
  return hb ? hb.n : std;
}
function xpDe(c, rasgo) {
  const art = artOf(rasgo);
  if (art) return numv(c.arts[art]);
  const hb = (c.hab || []).find(x => tkey(x.n) === tkey(rasgo));
  return hb ? numv(hb.xp) : 0;
}

/* pjId: the magus; o: { comprende, pts } (pts: the Warping points of this Twilight, with the botch's) */
function openDecideCrep(pjId, o) {
  const pj = S.pj[pjId];
  if (!pj) return;
  const bueno = !!o.comprende, pts = Math.max(1, numv(o.pts)), tipo = pts > 10 ? 'Mayor' : pts >= 7 ? 'Menor' : '';
  const c = calc(pj, entriesOf(pjId));
  const rasgos = ARTS.map(a => [a, a]).concat([['Teoría Mágica', 'Teoría Mágica'], [nombreHab(c, SAB, 'Sabiduría Enigmática'), 'Sabiduría Enigmática']]);
  const D = { cic: '', px: false, rasgo: ARTS[0], cant: String(2 * pts), vd: false, vdN: '', vdV: tipo || 'Menor', vdC: 'Mistérica', hz: false, tec: ARTS_T[0], forma: ARTS_F[0], hzN: '', hzNv: String(nivelesDe(pts)), hzX: {}, quita: new Set() };
  const ctl = {};   // the inputs a ticked box needs filled in (to point at the empty one)
  const body = [h('p', { class: 'fh', text: (bueno ? 'Lo ha comprendido: efectos buenos.' : 'No lo ha comprendido: efectos malos.') + ' Ganó ' + pts + (pts === 1 ? ' punto' : ' puntos') + ' de Informidad. Marca lo que decides para ' + pj.nombre + ' (todo es opcional) y pulsa «Aplicar».' })];

  // the scar (always)
  const cicIn = inp('', v => { D.cic = v; }, { placeholder: bueno ? 'Algo menor, mágico y neutral o beneficioso (huele a rosas…)' : 'Algo menor, mágico y molesto (huele a azufre…)' });
  const sug = h('button', { type: 'button', class: 'btn ghost' }, 'Sugerir una');
  sug.addEventListener('click', () => { const l = bueno ? CIC_BUENAS : CIC_MALAS; D.cic = l[Math.floor(Math.random() * l.length)]; cicIn.value = D.cic; });
  body.push(field('Cicatriz del Crepúsculo', h('div', { class: 'fld-row' }, [cicIn, sug]), 'La decide el máster: escríbela, pide una sugerencia o déjalo vacío. Se añade a las de la ficha.'));

  // experience
  const lim = h('p', { class: 'fh' });
  const upd = () => {
    const n = numv(D.cant), cur = xpDe(c, D.rasgo);
    lim.textContent = 'Ahora tiene ' + cur + ' puntos de experiencia en ' + D.rasgo + (!bueno && n > cur ? '; no puede bajar de 0: se quitarán ' + cur + '.' : '.');
  };
  body.push(h('label', { class: 'fh' }, [h('input', { type: 'checkbox', onchange: ev => { D.px = ev.target.checked; } }), bueno ? ' Gana experiencia (2 × puntos)' : ' Pierde experiencia (2 × puntos)']));
  body.push(h('div', { class: 'fld-row' }, [field('En', sel(rasgos, D.rasgo, v => { D.rasgo = v; upd(); })),
    field('Puntos de experiencia', ctl.px = inp(D.cant, v => { D.cant = v; upd(); }, { type: 'number', min: '0', inputmode: 'numeric', style: 'width:6em' }))]));
  body.push(lim);
  upd();

  // a mystic Virtue or Flaw
  body.push(h('label', { class: 'fh' }, [h('input', { type: 'checkbox', disabled: !tipo, onchange: ev => { D.vd = ev.target.checked; } }),
    bueno ? ' Nueva Virtud mística' + (tipo ? ' ' + tipo : '') : ' Nuevo Defecto místico' + (tipo ? ' ' + tipo : '')]));
  if (!tipo) body.push(h('p', { class: 'fh', text: 'No puede: ganó menos de 7 puntos de Informidad.' }));
  else body.push(h('div', { class: 'fld-row' }, [field(bueno ? 'Virtud' : 'Defecto', ctl.vd = inp('', v => { D.vdN = v; }, { placeholder: 'nombre' })),
    field('Valor', sel(['Menor', 'Mayor'], D.vdV, v => { D.vdV = v; }))]));

  // a new spell, or the lost ones
  const hz = h('div');
  if (bueno) {
    const nombres = hechCat().list.filter(s => s && s.n && Number(s.nivel) > 0).map(s => s.n);
    const dl = h('datalist', { id: 'crep-hz' }, nombres.slice(0, 4000).map(n => h('option', { value: n })));
    const tecS = sel(ARTS_T, D.tec, v => { D.tec = v; }), formaS = sel(ARTS_F, D.forma, v => { D.forma = v; }), nv = inp(D.hzNv, v => { D.hzNv = v; }, { type: 'number', min: '1', inputmode: 'numeric', style: 'width:5em' });
    const nom = inp('', v => {
      D.hzN = v; D.hzX = {};
      const s = hechCat().list.find(x => x && x.n === v);
      if (s && artOf(s.tec) && artOf(s.forma)) {
        D.tec = artOf(s.tec); D.forma = artOf(s.forma); D.hzNv = String(s.nivel || D.hzNv);
        D.hzX = { alc: s.alc || '', dur: s.dur || '', obj: s.obj || '' };
        tecS.value = D.tec; formaS.value = D.forma; nv.value = D.hzNv;
      }
    }, { list: 'crep-hz', placeholder: 'nombre del hechizo (del catálogo o uno nuevo)' });
    body.push(h('label', { class: 'fh' }, [h('input', { type: 'checkbox', onchange: ev => { D.hz = ev.target.checked; } }), ' Nuevo hechizo formulaico (magnitud ' + pts + ', unos ' + nivelesDe(pts) + ' niveles)']));
    ctl.nom = nom; ctl.nv = nv;
    hz.append(dl, field('Hechizo', nom), h('div', { class: 'fld-row' }, [field('Técnica', tecS), field('Forma', formaS), field('Nivel', nv)]));
    hz.appendChild(h('p', { class: 'fh', text: 'No tiene por qué poder lanzarlo; el hechizo se añade a su ficha.' }));
  } else {
    const lista = pj.hechizos || [], suma = h('p', { class: 'fh' });
    const upS = () => { const t = [...D.quita].reduce((s, i) => s + numv(lista[i] && lista[i].nivel), 0); suma.textContent = 'Pierde ' + t + ' niveles de los ' + nivelesDe(pts) + ' que le tocan (magnitud ' + pts + ').'; };
    body.push(h('p', { class: 'fh', text: 'Hechizos perdidos: marca los que pierde, de magnitud total ' + pts + ' (unos ' + nivelesDe(pts) + ' niveles).' }));
    if (!lista.length) hz.appendChild(h('p', { class: 'note', text: 'No tiene hechizos anotados en su ficha.' }));
    lista.forEach((x, i) => hz.appendChild(h('label', { class: 'fh chk' }, [h('input', { type: 'checkbox', onchange: ev => { if (ev.target.checked) D.quita.add(i); else D.quita.delete(i); upS(); } }),
      ' ' + x.n + ' (' + (artOf(x.tec) ? String(x.tec).slice(0, 2) : '') + (artOf(x.forma) ? String(x.forma).slice(0, 2) : '') + ' ' + x.nivel + ')'])));
    hz.appendChild(suma); upS();
  }
  body.push(hz);

  const ok = h('button', { type: 'button', class: 'btn' }, 'Aplicar');
  const close = openModal((bueno ? 'Crepúsculo comprendido' : 'Crepúsculo no comprendido') + ' · ' + pj.nombre, body,
    [ok, h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'No cambiar nada')]);
  ok.addEventListener('click', async () => {
    const cur = S.pj[pjId] || pj, datos = {}, hechos = [];
    if (String(D.cic || '').trim()) { datos.cicatrices = (String(cur.cicatrices || '').trim() ? String(cur.cicatrices).trim() + '\n' : '') + D.cic.trim(); hechos.push('cicatriz'); }
    if (D.vd) {
      const n = String(D.vdN || '').trim();
      if (!n) { falta(ctl.vd, 'Escribe el nombre de la ' + (bueno ? 'Virtud' : 'Defecto') + ' o desmarca la casilla.'); return; }
      const e = { n: n, cat: D.vdC, valor: D.vdV, nota: 'Crepúsculo' };
      datos[bueno ? 'virtudes' : 'defectos'] = (cur[bueno ? 'virtudes' : 'defectos'] || []).concat([e]); hechos.push(bueno ? 'Virtud' : 'Defecto');
    }
    if (bueno && D.hz) {
      const n = String(D.hzN || '').trim(), nv = Math.round(numv(D.hzNv));
      if (!n || nv < 1) { falta(!n ? ctl.nom : ctl.nv, 'Escribe el nombre y el nivel del hechizo o desmarca la casilla.'); return; }
      datos.hechizos = (cur.hechizos || []).concat([Object.assign({ n: n, tec: D.tec, forma: D.forma, nivel: String(nv), nota: 'Crepúsculo' }, D.hzX || {})]); hechos.push('hechizo');
    }
    if (!bueno && D.quita.size) {
      const lista = cur.hechizos || [];
      datos.hechizos = lista.filter((x, i) => !D.quita.has(i)); hechos.push(D.quita.size + (D.quita.size === 1 ? ' hechizo perdido' : ' hechizos perdidos'));
    }
    let px = D.px ? Math.round(numv(D.cant)) : 0;
    if (D.px && px < 1) { falta(ctl.px, 'Escribe los puntos de experiencia o desmarca la casilla.'); return; }
    if (px && !bueno) px = -Math.min(px, xpDe(c, D.rasgo));
    ok.disabled = true;
    let bien = true;
    if (Object.keys(datos).length) {
      const d = stamp(datos, false);
      bien = await dbWrite(() => S.db.doc('personajes/' + pjId).update(d), null);
      if (bien) localPut('pj', pjId, Object.assign({}, S.pj[pjId] || cur, d));
    }
    if (bien && px) { bien = await anotaAvance(pjId, D.rasgo, px, 'Crepúsculo: ' + (bueno ? 'lo comprende' : 'no lo comprende')); if (bien) hechos.push((px > 0 ? '+' : '') + px + ' px en ' + D.rasgo); }
    ok.disabled = false;
    if (!bien) return;
    if (typeof o.alAplicar === 'function') o.alAplicar();   // (the master's pending note goes: crepusculopend.js)
    toast(hechos.length ? 'Crepúsculo de ' + pj.nombre + ': ' + hechos.join(', ') : 'Sin cambios');
    close();
  });
}

export { openDecideCrep };
