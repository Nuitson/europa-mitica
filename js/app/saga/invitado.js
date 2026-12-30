/* El personaje que está invitado (de visita) en otra alianza, en las estaciones (alianzas/{id}.inter[personaje], visitas.js):
   - la marca de la lista de actividades y el aviso del editor de la estación: «está invitado en la alianza de …»;
   - «En qué laboratorio trabaja»: en las actividades de laboratorio, uno de esa alianza (con su aura) o el suyo. Se guarda en la estación
       labEn: { al, alN, lab, n }   (lab vacío: trabaja allí sin un laboratorio de la lista; sin labEn, en el suyo)
     y llega a los Totales de Laboratorio y a la mejora como base.labEn (rules.js, mejoralab.js).
   Crear un laboratorio en la alianza que lo invita es de montalab.js. */
import { h } from '../base.js';
import { S } from './state.js';
import { field, sel } from './core.js';
import { curSeason, labDe, numv, sgn, skey } from './rules.js';
import { auraDe, invitadoEn, labConSitio, labsDe } from './visitas.js';

const invTxt = i => 'Este personaje está invitado en la alianza de ' + i.n + '.';
const deLab = t => /^Laboratorio|^Traducir textos de laboratorio/.test(t || '') && t !== 'Laboratorio: crear o montar un laboratorio';
const calidad = l => sgn(numv(l.calc && l.calc.car && l.calc.car['Calidad General']));

/* d: la estación; ex: la guardada; base: el cálculo del personaje; alCambiar(): otro laboratorio. { aviso, box, draw(), collect() } */
function invitadoBox(d, pjId, ex, base, alCambiar) {
  const inv = invitadoEn(pjId), prev = ex && ex.labEn ? ex.labEn : null, suyo = labConSitio(labDe(pjId));
  const aviso = h('p', { class: 'note warn inv-aviso', role: 'status' }), box = h('div', { class: 'inv-lab' });
  const esAhora = () => skey(numv(d.anio), numv(d.est)) >= skey(...curSeason());
  // la alianza de la lista: la de la estación guardada o la que lo invita ahora
  const al = prev && S.al[prev.al] ? { id: prev.al, n: S.al[prev.al].n || prev.alN } : inv && inv.lab ? inv : null;
  const L = al ? labsDe(al.id).sort((a, b) => (a.dueno ? 1 : 0) - (b.dueno ? 1 : 0) || numv(b.calc && b.calc.car && b.calc.car['Calidad General']) - numv(a.calc && a.calc.car && a.calc.car['Calidad General'])) : [];
  let v = null, elegido = false;   // '' el suyo; 'al' allí, sin laboratorio de la lista; o el id de uno de allí
  const inicial = () => {
    if (prev) return prev.lab && L.some(l => l._id === prev.lab) ? prev.lab : 'al';
    if (ex && deLab(ex.tipo) || suyo) return '';
    const libre = L.find(l => !l.dueno);
    return libre ? libre._id : 'al';
  };
  const pon = () => {
    if (al && v == null) v = inicial();
    const l = L.find(x => x._id === v);
    if (al && v && deLab(d.tipo)) base.labEn = { al: al.id, alN: al.n, lab: l ? l._id : '', n: l ? l.n || 'Laboratorio' : '' };
    else if (al && deLab(d.tipo)) base.labEn = { al: '', lab: '' };   // (away from there: his own laboratory, or none)
    else delete base.labEn;
  };
  function draw() {
    pon();
    aviso.hidden = !inv || !esAhora();
    aviso.textContent = inv ? invTxt(inv) : '';
    box.hidden = !deLab(d.tipo) || !(al || inv);
    if (box.hidden) { box.replaceChildren(); return; }
    if (!al) { box.replaceChildren(h('p', { class: 'fh', text: 'No tiene acceso a los laboratorios de ' + inv.n + ': lo marca el máster en la pestaña «Interacciones» de esa alianza.' })); return; }
    const op = L.map(l => [l._id, 'En ' + al.n + ': «' + (l.n || 'Laboratorio') + '» (' + (l.dueno ? 'de ' + ((S.pj[l.dueno] || {}).nombre || 'otro magus') : 'libre') + ', Calidad ' + calidad(l) + ')'])
      .concat([['al', 'En ' + al.n + ', sin laboratorio de la lista (solo su aura)'], ['', suyo ? 'En su laboratorio: «' + (suyo.n || 'Laboratorio') + '» (Calidad ' + calidad(suyo) + ')' : 'Fuera de ' + al.n + ', sin laboratorio propio']]);
    box.replaceChildren(field('En qué laboratorio trabaja', sel(op, v, x => { v = x; elegido = true; draw(); alCambiar(); }, { 'aria-label': 'En qué laboratorio trabaja' }),
      (v ? 'Cuenta el aura de ' + al.n + (S.owner === true ? ' (' + auraDe(al.id) + ')' : '') + '.' : suyo && suyo.al ? 'Cuenta el aura de ' + suyo.visita + (S.owner === true ? ' (' + auraDe(suyo.al) + ')' : '') + '.' : 'Cuenta el aura de vuestra alianza.') + (L.length ? '' : ' ' + al.n + ' no tiene laboratorios en su hoja: se añaden en su ficha o montando uno allí.')));
  }
  /* al servicio de la alianza que lo invita: se propone uno de allí */
  const sirveA = id => { if (al && al.id === id && !prev && !elegido) { const l = L.find(x => !x.dueno); v = l ? l._id : 'al'; } };
  return { aviso, box, draw, sirveA, collect: () => { pon(); return base.labEn && base.labEn.al ? { labEn: Object.assign({}, base.labEn) } : {}; } };
}
const labEnTxt = e => (e && e.labEn ? 'Trabaja en ' + (e.labEn.n ? 'el laboratorio «' + e.labEn.n + '» de ' : 'la alianza de ') + e.labEn.alN : '');

export { invitadoBox, invTxt, labEnTxt };
