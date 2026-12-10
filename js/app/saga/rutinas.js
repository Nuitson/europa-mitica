/* Rutinas poco frecuentes de laboratorio («Alianzas», cap. IX, págs. 146–147 del PDF). En una estación de laboratorio el magus
   puede trabajar más horas (Tempranera, Nocturna, Estimulada, Prolongada, Doble o Triple prolongada) o menos (−10 % del Total
   por cada hora de menos). Se guarda en la estación (avance/{id}): rut: ['Nocturna', 'Prolongada'], horas: n (horas de menos)
   y abst: { fd, tot, falla } (la tirada para dejar la Estimulada).
   - Bono al Total de Laboratorio: +1, +2, +3, +3, +6, +9; las Prolongadas no se combinan entre sí, ni la Tempranera con la Nocturna.
   - Condiciones de Vida: −1 (Nocturna, Prolongada), −2 (Doble), −3 (Triple), una vez por año cada rutina; con menos de 35 años,
     cualquier penalización obliga a tirar el Envejecimiento (envejecimiento.js lee rutinasAnio).
   - Informidad: 1 punto cada 2 estaciones Estimuladas o Dobles, cada 4 Prolongadas y cada estación Triple.
   - Al dejar la Estimulada: Vitalidad − Adicto + dado de estrés contra 3 × las estaciones Estimuladas seguidas; por cada punto
     que falla, −1 al Total de Laboratorio; por cada 5 o fracción, −1 al Total de Avance y un nivel de Fatiga; más de 20, nada. */
import { h } from '../base.js';
import { field, inp, sel } from './core.js';
import { entriesOf, numv, pjCar, sprev } from './rules.js';
import { estres } from './combate.js';
import { LAB_RUTINAS } from './laboratoriolibro.js';

const RUTINAS = [
  { n: 'Tempranera', bono: 1, i: 3, efe: ['Pierde un nivel de Fatiga por Agotamiento al caer la noche y tira un dado de pifia más en todo lo que haga de noche.'] },
  { n: 'Nocturna', bono: 2, i: 4, cv: 1, efe: ['Pierde un nivel de Fatiga por Agotamiento al amanecer y tira un dado de pifia más en todo lo que haga de día.'] },
  { n: 'Estimulada', bono: 3, i: 5, inf: 2, efe: ['Tres dados de pifia más en todo lo que haga esta estación, también en el laboratorio.', 'Al dejarla, tirada de Vitalidad − Adicto contra 3 × las estaciones Estimuladas seguidas.'] },
  { n: 'Prolongada', bono: 3, i: 7, cv: 1, inf: 4, prol: true, efe: ['Pasa la estación como mínimo Sofocado.', 'Un dado de pifia más en todo lo que haga esta estación.', '−3 a las tiradas de Recuperación de Heridas.'] },
  { n: 'Doble prolongada', bono: 6, i: 8, cv: 2, envAnio: true, inf: 2, prol: true, efe: ['Pasa la estación como mínimo Fatigado.', 'Dos dados de pifia más en todo lo que haga esta estación.', '−6 a las tiradas de Recuperación de Heridas.', 'Una tirada de Envejecimiento más este año.'] },
  { n: 'Triple prolongada', bono: 9, i: 9, cv: 3, envEst: true, inf: 1, prol: true, efe: ['Pasa la estación como mínimo Cansado.', 'Tres dados de pifia más en todo lo que haga esta estación.', '−9 a las tiradas de Recuperación de Heridas.', 'Una tirada de Envejecimiento más por esta estación.'] }
];
const R_ = n => RUTINAS.find(r => r.n === n);
const esLab = t => /^Laboratorio/.test(t || '') || t === 'Traducir textos de laboratorio';
const sk = (a, e) => a * 4 + e;

/* qué falla en una combinación de rutinas */
function rutErrores(L) {
  const av = [];
  if (L.filter(n => (R_(n) || {}).prol).length > 1) av.push('Las rutinas Prolongadas no se pueden combinar entre sí.');
  if (L.includes('Tempranera') && L.includes('Nocturna')) av.push('La Tempranera no se puede combinar con la Nocturna.');
  return av;
}
/* el bono de las rutinas al Total de Laboratorio (0 si la combinación no vale) */
const rutBono = L => rutErrores(L || []).length ? 0 : (L || []).reduce((s, n) => s + ((R_(n) || {}).bono || 0), 0);

/* las estaciones del personaje con sus rutinas; la que se edita (origId) se cambia por la de ahora (cur: { anio, est, rut }) */
function estaciones(pjId, origId, cur) {
  const L = entriesOf(pjId).filter(e => e._id !== origId && !(cur && e.anio === cur.anio && e.est === cur.est)).map(e => ({ anio: numv(e.anio), est: numv(e.est), rut: e.rut || [] }));
  if (cur) L.push({ anio: numv(cur.anio), est: numv(cur.est), rut: cur.rut || [] });
  return L.sort((x, y) => sk(x.anio, x.est) - sk(y.anio, y.est));
}
/* las estaciones Estimuladas seguidas justo antes de (anio, est) */
function racha(L, anio, est) {
  let n = 0, [a, e] = sprev(anio, est);
  for (;;) { const x = L.find(z => z.anio === a && z.est === e); if (!x || !x.rut.includes('Estimulada')) return n; n++; [a, e] = sprev(a, e); }
}

/* lo que las rutinas de un año hacen al Envejecimiento de ese invierno: { cv: puntos que empeora el total, extra: tiradas de más, txt } */
function rutinasAnio(pjId, anio) {
  const L = entriesOf(pjId).filter(e => numv(e.anio) === numv(anio) && (e.rut || []).length);
  const usadas = [...new Set([].concat(...L.map(e => e.rut)))].map(R_).filter(Boolean);
  const cv = usadas.reduce((s, r) => s + (r.cv || 0), 0);
  const extra = (usadas.some(r => r.envAnio) ? 1 : 0) + L.filter(e => e.rut.includes('Triple prolongada')).length;
  const txt = usadas.length ? 'Rutinas de laboratorio este año (' + usadas.map(r => r.n).join(', ') + ')' + (cv ? ': −' + cv + ' a las Condiciones de Vida' : '') +
    (extra ? (cv ? ' y ' : ': ') + extra + (extra === 1 ? ' tirada de Envejecimiento más' : ' tiradas de Envejecimiento más') : '') + '.' : '';
  return { cv: cv, extra: extra, txt: txt };
}

/* el recuadro del editor de la estación. d: la estación que se edita (d.rut, d.horas, d.abst); onChange({ bono, horas }) avisa
   al panel de laboratorio; ponInf(px, nota) añade Informidad al reparto. Devuelve { box, draw(), lab() } */
function rutinaBox(d, pj, pjId, origId, onChange, ponInf) {
  const box = h('div', { class: 'rut-box' });
  const estado = () => {
    const L = estaciones(pjId, origId, { anio: numv(d.anio), est: numv(d.est), rut: esLab(d.tipo) ? d.rut || [] : [] });
    const r = racha(L, numv(d.anio), numv(d.est)), deja = r > 0 && !(esLab(d.tipo) && (d.rut || []).includes('Estimulada'));
    return { L, r, deja };
  };
  /* lo que suma o resta al Total de Laboratorio de esta estación */
  const lab = () => {
    const st = estado(), f = st.deja && d.abst ? numv(d.abst.falla) : 0;
    return { bono: (esLab(d.tipo) ? rutBono(d.rut) : 0) - (f > 0 ? Math.min(f, 99) : 0), horas: esLab(d.tipo) ? Math.max(0, Math.min(9, Math.round(numv(d.horas)))) : 0, nada: f > 20 };
  };
  const avisa = () => onChange && onChange(lab());
  function draw() {
    box.innerHTML = '';
    const st = estado(), kids = [];
    if (esLab(d.tipo)) {
      d.rut = (d.rut || []).filter(R_);
      const toggles = h('div', { class: 'rut-tg' }, RUTINAS.map(r => h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d.rut.includes(r.n) ? true : null, onchange: ev => {
        d.rut = d.rut.filter(n => n !== r.n);
        if (ev.target.checked) d.rut.push(r.n);
        draw(); avisa();
      } }), h('span', { text: r.n + ' (+' + r.bono + ')' })])));
      kids.push(h('span', { class: 'fl', text: 'Rutina de trabajo («Alianzas», págs. 146–147)' }), toggles,
        field('Horas de menos al día', sel([[0, 'Ninguna: las diez horas normales']].concat([1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => [n, n + (n === 1 ? ' hora' : ' horas') + ' (−' + n * 10 + ' % del Total)'])), d.horas || 0, v => { d.horas = Number(v) || 0; draw(); avisa(); })));
      const err = rutErrores(d.rut), efe = [];
      if (d.rut.length) {
        if (!err.length) efe.push('+' + rutBono(d.rut) + ' al Total de Laboratorio de esta estación.');
        d.rut.forEach(n => R_(n).efe.forEach(t => efe.push(n + ': ' + t)));
        const cvAnio = [...new Set(st.L.filter(x => x.anio === numv(d.anio)).flatMap(x => x.rut))].map(R_).filter(Boolean).reduce((s, r) => s + (r.cv || 0), 0);
        if (cvAnio) efe.push('−' + cvAnio + ' a las Condiciones de Vida este año (cada rutina, una vez por año); se aplica solo en la tirada de Envejecimiento del invierno.' + (pjEdad(pj, numv(d.anio)) != null && pjEdad(pj, numv(d.anio)) < 35 ? ' Con menos de 35 años, le obliga a tirar el Envejecimiento al final del año.' : ''));
        // la Informidad: cada cuántas estaciones de esa rutina
        d.rut.forEach(n => {
          const r = R_(n);
          if (!r.inf) return;
          const c = st.L.filter(x => sk(x.anio, x.est) <= sk(numv(d.anio), numv(d.est)) && x.rut.includes(n)).length;
          if (c % r.inf === 0) {
            const ya = (d.reparto || []).some(x => x.r === 'Informidad' && x.rut === n);
            efe.push(h('span', null, [n + ': con esta van ' + c + (c === 1 ? ' estación' : ' estaciones') + ', 1 Punto de Informidad. ',
              ya ? h('b', { text: 'Ya está en el reparto.' }) : h('button', { type: 'button', class: 'lnk', onclick: () => { ponInf(1, n); draw(); } }, 'Añadirlo al reparto')]));
          } else efe.push(n + ': ' + c + (c === 1 ? ' estación' : ' estaciones') + ' así; 1 Punto de Informidad cada ' + r.inf + '.');
        });
      }
      if (numv(d.horas)) efe.push('Trabaja ' + numv(d.horas) + (numv(d.horas) === 1 ? ' hora' : ' horas') + ' menos al día: −' + numv(d.horas) * 10 + ' % del Total de Laboratorio esta estación.');
      if (err.length) kids.push(h('ul', { class: 'lab-warn' }, err.map(t => h('li', { text: t }))));
      if (efe.length) kids.push(h('ul', { class: 'rut-efe' }, efe.map(t => h('li', null, t))));
    }
    // al dejar la Estimulada: la tirada de Vitalidad − Adicto
    if (st.deja) {
      const fd = 3 * st.r, vit = numv(pjCar(pj).Vitalidad), adi0 = ((pj.personalidad || []).find(t => /adict/i.test(t.n || '')) || {}).v;
      d.abst = d.abst || {};
      if (d.abst.adicto == null && adi0 != null) d.abst.adicto = adi0;
      const res = h('p', { class: 'fh', 'aria-live': 'polite' });
      const pinta = () => {
        const a = d.abst;
        if (a.tot == null || a.tot === '') { delete a.falla; res.textContent = 'Factor de Dificultad ' + fd + ' (3 × ' + st.r + (st.r === 1 ? ' estación Estimulada' : ' estaciones Estimuladas seguidas') + ').'; return; }
        const f = Math.max(0, fd - numv(a.tot));
        a.fd = fd; a.falla = f;
        res.textContent = 'Total ' + numv(a.tot) + ' contra ' + fd + ': ' + (f <= 0 ? 'se recupera de sus excesos.'
          : f > 20 ? 'falla por ' + f + ': pasa toda la estación debilitado (Extenuado) y no puede hacer ningún trabajo de utilidad.'
            : 'falla por ' + f + ': −' + f + ' al Total de Laboratorio, −' + Math.ceil(f / 5) + ' al Total de Avance y ' + Math.ceil(f / 5) + (Math.ceil(f / 5) === 1 ? ' nivel' : ' niveles') + ' de Fatiga por Agotamiento durante toda la estación.');
      };
      const adi = inp(d.abst.adicto != null ? d.abst.adicto : '', v => { d.abst.adicto = v; }, { type: 'number', step: '1', inputmode: 'numeric', 'aria-label': 'Adicto' });
      const tot = inp(d.abst.tot == null ? '' : d.abst.tot, v => { d.abst.tot = v === '' ? null : Number(v); pinta(); avisa(); }, { type: 'number', step: '1', inputmode: 'numeric', 'aria-label': 'Total de la tirada' });
      const tirar = h('button', { type: 'button', class: 'btn ghost' }, 'Tirar');
      tirar.addEventListener('click', () => {
        const r = estres(1), t = r.pifia ? 0 : r.v + vit - numv(adi.value);
        d.abst.dado = r.txt; d.abst.tot = t; tot.value = String(t); pinta(); avisa();
        res.textContent = 'Dado ' + r.txt + ' + Vitalidad ' + vit + ' − Adicto ' + numv(adi.value) + ' = ' + t + '. ' + res.textContent;
      });
      kids.push(h('div', { class: 'rut-abs' }, [h('span', { class: 'fl', text: 'Deja la rutina Estimulada: recuperarse de sus excesos' }),
        h('div', { class: 'fld-row' }, [field('Adicto (Rasgo de Personalidad)', adi), field('Total (Vitalidad − Adicto + dado de estrés)', tot), tirar]), res]));
      pinta();
    } else if (d.abst) delete d.abst;
    kids.push(h('details', {}, [h('summary', { text: 'Rutinas poco frecuentes («Alianzas», págs. 146–147)' })].concat(LAB_RUTINAS.map(t => h('p', { class: 'fh', text: t })))));
    box.replaceChildren(...kids);
    box.hidden = !esLab(d.tipo) && !st.deja;
  }
  return { box, draw: () => { draw(); avisa(); }, lab };
}
const pjEdad = (pj, anio) => { const n = parseInt(pj.nacimiento, 10); return n ? anio - n : null; };

/* lo que se guarda con la estación */
function rutGuarda(d, out) {
  if (esLab(out.tipo) && (d.rut || []).length) out.rut = d.rut.slice();
  if (esLab(out.tipo) && numv(d.horas)) out.horas = Math.max(1, Math.min(9, Math.round(numv(d.horas))));
  if (d.abst && d.abst.tot != null && d.abst.tot !== '') out.abst = { fd: numv(d.abst.fd), tot: numv(d.abst.tot), falla: numv(d.abst.falla), adicto: numv(d.abst.adicto) };
}
const rutTxt = e => [(e.rut || []).length ? 'Rutina ' + e.rut.join(' y ') : '', numv(e.horas) ? numv(e.horas) + ' h menos al día' : '', e.abst && numv(e.abst.falla) > 0 ? 'deja la Estimulada: falla por ' + numv(e.abst.falla) : ''].filter(Boolean).join(' · ');

export { RUTINAS, rutBono, rutErrores, rutGuarda, rutinaBox, rutinasAnio, rutTxt };
