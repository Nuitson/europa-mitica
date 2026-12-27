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
import { dbWrite, field, inp, localPut, stamp } from './core.js';
import { S } from './state.js';
import { curSeason, entriesOf, humano, numv, pjCar, sprev } from './rules.js';
import { estres } from './combate.js';
import { LAB_RUTINAS } from './laboratoriolibro.js';
import { dibujo } from './elegiractividad.js';
import { anotaTirada } from './registrotiradas.js';

// q: what it is, in short (its card); img: its picture (img/actividades/rutina-*.svg); gr: only one of each group at a time
const RUTINAS = [
  { n: 'Tempranera', img: 'tempranera', gr: 'hora', q: 'Se levanta antes del amanecer y aprovecha la calma de las primeras horas.', bono: 1, i: 3, pif: 1, parte: 'de noche', efe: ['Pierde un nivel de Fatiga por Agotamiento al caer la noche y tira un dado de pifia más en todo lo que haga de noche.'] },
  { n: 'Nocturna', img: 'nocturna', gr: 'hora', q: 'Trabaja de noche, sin distracciones, y duerme de día.', bono: 2, i: 4, cv: 1, pif: 1, parte: 'de día', efe: ['Pierde un nivel de Fatiga por Agotamiento al amanecer y tira un dado de pifia más en todo lo que haga de día.'] },
  { n: 'Estimulada', img: 'estimulada', gr: 'est', q: 'Dos horas más al día a base de hierbas, vino feérico o hechizos.', bono: 3, i: 5, inf: 2, pif: 3, efe: ['Tres dados de pifia más en todo lo que haga esta estación, también en el laboratorio.', 'Al dejarla, tirada de Vitalidad − Adicto contra 3 × las estaciones Estimuladas seguidas.'] },
  { n: 'Prolongada', img: 'prolongada', gr: 'prol', q: 'Dos horas más al día y cinco días de descanso como mucho.', bono: 3, i: 7, cv: 1, inf: 4, prol: true, pif: 1, fat: 1, rec: -3, efe: ['Pasa la estación como mínimo Sofocado.', 'Un dado de pifia más en todo lo que haga esta estación.', '−3 a las tiradas de Recuperación de Heridas.'] },
  { n: 'Doble prolongada', img: 'doble', gr: 'prol', q: 'Cuatro horas más al día y dos días de descanso como mucho.', bono: 6, i: 8, cv: 2, envAnio: true, inf: 2, prol: true, pif: 2, fat: 2, rec: -6, efe: ['Pasa la estación como mínimo Fatigado.', 'Dos dados de pifia más en todo lo que haga esta estación.', '−6 a las tiradas de Recuperación de Heridas.', 'Una tirada de Envejecimiento más este año.'] },
  { n: 'Triple prolongada', img: 'triple', gr: 'prol', q: 'Seis horas más al día y ningún día de descanso.', bono: 9, i: 9, cv: 3, envEst: true, inf: 1, prol: true, pif: 3, fat: 3, rec: -9, efe: ['Pasa la estación como mínimo Cansado.', 'Tres dados de pifia más en todo lo que haga esta estación.', '−9 a las tiradas de Recuperación de Heridas.', 'Una tirada de Envejecimiento más por esta estación.'] }
];
const R_ = n => RUTINAS.find(r => r.n === n);
const esLab = t => /^Laboratorio/.test(t || '') || t === 'Traducir textos de laboratorio';
const sk = (a, e) => a * 4 + e;

const GRUPOS = [['hora', 'A qué hora trabaja'], ['prol', 'Horas de más'], ['est', 'Con estimulantes']];
/* lo que cuesta una rutina, en corto (su tarjeta) */
const cuesta = r => [r.cv ? '−' + r.cv + ' a Condiciones de Vida' : '', r.envAnio || r.envEst ? 'una tirada de Envejecimiento más' : '', r.inf ? '1 de Informidad ' + (r.inf === 1 ? 'por estación' : 'cada ' + r.inf + ' estaciones') : '',
  r.pif ? r.pif + (r.pif === 1 ? ' dado' : ' dados') + ' de pifia más' + (r.parte ? ' ' + r.parte : '') : '', r.fat || r.parte ? 'fatiga' : '', r.rec ? r.rec.toString().replace('-', '−') + ' a curar Heridas' : '', r.n === 'Estimulada' ? 'tirada al dejarla' : ''].filter(Boolean);
const lista = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1];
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

/* lo que las rutinas de una estación (su entrada de avance) hacen a la ficha mientras la saga está en ella:
   fat = nivel de fatiga mínimo (1 Sin aliento, 2 Cansado, 3 Fatigado; el de la Prolongada, la Doble y la Triple), y, al dejar la
   Estimulada, un nivel por cada 5 puntos o fracción que falla la tirada (más de 20: Aturdido, el último en pie); pif = dados de pifia
   de más en todo lo que haga esta estación (Estimulada, Prolongadas); noche / dia = el dado de pifia de la Tempranera / la Nocturna;
   rec = penalización a la Recuperación de Heridas */
function efectosEst(e) {
  const L = ((e && e.rut) || []).map(R_).filter(Boolean), falla = e && e.abst ? numv(e.abst.falla) : 0;
  const todo = L.filter(r => !r.parte);
  return { rut: L.map(r => r.n), abst: falla > 0 ? falla : 0,
    fat: Math.max(0, ...L.map(r => r.fat || 0), falla > 20 ? 4 : falla > 0 ? Math.ceil(falla / 5) : 0),
    pif: todo.reduce((s, r) => s + (r.pif || 0), 0), noche: L.some(r => r.n === 'Tempranera') ? 1 : 0, dia: L.some(r => r.n === 'Nocturna') ? 1 : 0,
    rec: L.reduce((s, r) => s + (r.rec || 0), 0) };
}
const CAMPOS = ['anio', 'est', 'fat', 'pif', 'noche', 'dia', 'rec', 'abst'];
/* escribe en la ficha (pj.rutEst) lo que las rutinas de la estación en curso le hacen, o lo quita; no escribe si ya está igual */
async function aplicaRutinas(pjId) {
  const pj = S.pj[pjId];
  if (!pj || !S.db) return true;
  const [a, e] = curSeason(), ent = entriesOf(pjId).find(x => numv(x.anio) === a && numv(x.est) === e), f = efectosEst(ent);
  const nuevo = f.rut.length || f.abst ? { anio: a, est: e, rut: f.rut, fat: f.fat, pif: f.pif, noche: f.noche, dia: f.dia, rec: f.rec, abst: f.abst } : null;
  const antes = pj.rutEst && typeof pj.rutEst === 'object' ? pj.rutEst : null;
  if (!nuevo && !antes) return true;
  if (nuevo && antes && CAMPOS.every(k => numv(nuevo[k]) === numv(antes[k])) && JSON.stringify(nuevo.rut) === JSON.stringify(antes.rut || [])) return true;
  const datos = stamp({ rutEst: nuevo }, false);
  const ok = await dbWrite(() => S.db.doc('personajes/' + pjId).update(datos), null);
  if (ok) localPut('pj', pjId, Object.assign({}, S.pj[pjId], datos));
  return ok;
}
/* las líneas del aviso de la ficha para las rutinas de esta estación (rs: pj.rutEst) */
function rutinaLineas(rs) {
  const L = [];
  if (rs.fat) L.push('Nivel de fatiga mínimo esta estación: ' + ['', 'Sin aliento', 'Cansado', 'Fatigado', 'Aturdido'][Math.min(4, rs.fat)] + ' (ya cuenta en el malus de la ficha).');
  if (rs.pif) L.push('+' + rs.pif + (rs.pif === 1 ? ' dado' : ' dados') + ' de pifia en todo lo que haga esta estación, también en el laboratorio.');
  if (rs.noche) L.push('Tempranera: pierde un nivel de Fatiga por Agotamiento al caer la noche y tira un dado de pifia más en lo que haga de noche.');
  if (rs.dia) L.push('Nocturna: pierde un nivel de Fatiga por Agotamiento al amanecer y tira un dado de pifia más en lo que haga de día.');
  if (rs.rec) L.push(rs.rec + ' a las tiradas de Recuperación de Heridas (ya se resta en «Recuperación»).');
  if (rs.abst) L.push('Deja la Estimulada y falla la recuperación por ' + rs.abst + (rs.abst > 20 ? ': pasa la estación debilitado y no puede hacer ningún trabajo de utilidad.' : ': −' + rs.abst + ' al Total de Laboratorio y −' + Math.ceil(rs.abst / 5) + ' al Total de Avance.'));
  return L;
}

/* el recuadro del editor de la estación. d: la estación que se edita (d.rut, d.horas, d.abst); onChange({ bono, horas }) avisa
   al panel de laboratorio; ponInf(px, nota) añade Informidad al reparto. Devuelve { box, draw(), lab() } */
function rutinaBox(d, pj, pjId, origId, onChange, ponInf, onReparto) {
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
    // (it is drawn again at each click: the focus and the book's text stay as they were)
    const foco = box.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null, libro = !!box.querySelector('details[open]');
    const st = estado(), kids = [];
    // an Informidad row of a routine that is no longer ticked (or no longer reaches its turn) goes away
    { const cuenta = n => st.L.filter(x => sk(x.anio, x.est) <= sk(numv(d.anio), numv(d.est)) && x.rut.includes(n)).length;
      const sobra = x => x.rut && !(esLab(d.tipo) && (d.rut || []).includes(x.rut) && R_(x.rut) && R_(x.rut).inf && cuenta(x.rut) % R_(x.rut).inf === 0);
      if ((d.reparto || []).some(sobra)) { d.reparto = d.reparto.filter(x => !sobra(x)); if (!d.reparto.length) d.reparto.push({ r: '', px: '', _in: '', _raw: true }); if (onReparto) onReparto(); } }
    if (esLab(d.tipo)) {
      d.rut = (d.rut || []).filter(R_);
      // a card for each routine; ticking one takes out the one of its group (they cannot go together)
      const pon = L => { d.rut = RUTINAS.map(r => r.n).filter(n => L.includes(n)); draw(); avisa(); };
      const carta = (k, img, n, bono, q, costes, on, click) => h('button', { type: 'button', class: 'act-t rut-c', 'data-k': k, 'aria-pressed': String(on), onclick: click }, [dibujo('rutina-' + img),
        h('span', { class: 'act-tx' }, [h('span', { class: 'rut-n' }, [h('b', { text: n }), h('span', { class: 'rut-b', text: bono })]), h('span', { class: 'act-da', text: q }), costes.length ? h('span', { class: 'act-hay' }, ['A cambio: '].concat(costes.flatMap((t, i) => [h('span', { class: 'rut-co', text: t + (i < costes.length - 1 ? ' ·' : '') }), ' ']))) : null])]);
      const cartaDe = r => { const on = d.rut.includes(r.n); return carta(r.n, r.img, r.n, '+' + r.bono, r.q, cuesta(r), on, () => pon(on ? d.rut.filter(n => n !== r.n) : d.rut.filter(n => R_(n).gr !== r.gr).concat(r.n))); };
      const hm = numv(d.horas);
      kids.push(h('p', { class: 'fh', text: 'Trabajar más horas de lo normal suma al Total de Laboratorio, pero tiene un precio. Puedes combinar una de cada grupo.' }),
        carta('normal', 'normal', 'Rutina normal', 'sin bono', 'Diez horas al día, seis días a la semana.', [], !d.rut.length, () => pon([])));
      GRUPOS.forEach(([g, t]) => kids.push(h('div', { class: 'rut-g', role: 'group', 'aria-label': t }, [h('span', { class: 'fl', text: t }), h('div', { class: 'rut-gr' }, RUTINAS.filter(r => r.gr === g).map(cartaDe))])));
      kids.push(h('div', { class: 'rut-g', role: 'group', 'aria-label': 'Horas de menos al día' }, [h('span', { class: 'fl', text: '¿Trabaja menos de diez horas al día?' }),
        h('div', { class: 'rut-h' }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => h('button', { type: 'button', 'data-k': 'h' + n, 'aria-pressed': String(hm === n), 'aria-label': n ? n + (n === 1 ? ' hora' : ' horas') + ' menos al día, −' + n * 10 + ' % del Total' : 'No, las diez horas', onclick: () => { d.horas = n; draw(); avisa(); } },
          [h('b', { text: n ? '−' + n + ' h' : 'No' }), h('small', { text: n ? '−' + n * 10 + ' %' : '10 h' })])))]));
      const err = rutErrores(d.rut), efe = [];
      if (d.rut.length) {
        // one line for each kind of effect, with all the routines together
        const RR = d.rut.map(R_), pif = RR.filter(r => !r.parte).reduce((s, r) => s + (r.pif || 0), 0), rec = RR.reduce((s, r) => s + (r.rec || 0), 0);
        if (pif) efe.push((pif === 1 ? 'Un dado' : pif + ' dados') + ' de pifia más en todo lo que haga, también en el laboratorio.');
        RR.filter(r => r.parte || r.fat).forEach(r => efe.push(r.efe[0]));
        if (rec) efe.push('−' + -rec + ' a las tiradas de Recuperación de Heridas.');
        if (RR.some(r => r.n === 'Estimulada')) efe.push(R_('Estimulada').efe[1].replace('dejarla', 'dejar la Estimulada'));
        RR.filter(r => r.envAnio || r.envEst).forEach(r => efe.push(r.efe[r.efe.length - 1]));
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
      if (err.length) kids.push(h('ul', { class: 'lab-warn' }, err.map(t => h('li', { text: t }))));
      if (d.rut.length || hm) kids.push(h('div', { class: 'rut-res' }, [h('b', { class: 'rut-tot', text: [d.rut.length && !err.length ? '+' + rutBono(d.rut) + ' al Total de Laboratorio' : '', hm ? '−' + hm * 10 + ' % del Total' : ''].filter(Boolean).join(' y ') || 'Sin bono: la combinación no vale' }),
        d.rut.length ? h('span', { class: 'fl', text: 'A cambio' }) : null, efe.length ? h('ul', { class: 'rut-efe' }, efe.map(t => h('li', null, t))) : null]));
    }
    // al dejar la Estimulada: la tirada de Vitalidad − Adicto
    if (st.deja) {
      const fd = 3 * st.r, vit = numv(pjCar(humano(pj)).Vitalidad), adi0 = ((pj.personalidad || []).find(t => /adict/i.test(t.n || '')) || {}).v;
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
        anotaTirada({ n: 'Recuperarse de la rutina Estimulada', d: r, total: t });
        d.abst.dado = r.txt; d.abst.tot = t; tot.value = String(t); pinta(); avisa();
        res.textContent = 'Dado ' + r.txt + ' + Vitalidad ' + vit + ' − Adicto ' + numv(adi.value) + ' = ' + t + '. ' + res.textContent;
      });
      kids.push(h('div', { class: 'rut-abs' }, [h('span', { class: 'fl', text: 'Deja la rutina Estimulada: recuperarse de sus excesos' }),
        h('div', { class: 'fld-row' }, [field('Adicto (Rasgo de Personalidad)', adi), field('Total (Vitalidad − Adicto + dado de estrés)', tot), tirar]), res]));
      pinta();
    } else if (d.abst) delete d.abst;
    kids.push(h('details', { class: 'rut-libro', open: libro ? true : null }, [h('summary', { text: 'Lo que dice el libro: rutinas poco frecuentes («Alianzas», págs. 146–147)' })].concat(LAB_RUTINAS.map(t => h('p', { class: 'fh', text: t })))));
    box.replaceChildren(...kids);
    if (foco) { const b = [...box.querySelectorAll('[data-k]')].find(x => x.getAttribute('data-k') === foco); if (b) b.focus({ preventScroll: true }); }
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
/* la línea del desplegable y su dibujo: «Nocturna y Prolongada: +5 al Total», «−2 h al día» */
const rutLinea = d => [(d.rut || []).length ? lista(d.rut) + (rutErrores(d.rut).length ? ': revísala' : ': +' + rutBono(d.rut) + ' al Total') : '', numv(d.horas) ? '−' + numv(d.horas) + ' h al día (−' + numv(d.horas) * 10 + ' %)' : ''].filter(Boolean).join(' · ');
const rutDibujo = d => 'rutina-' + ((R_((d.rut || [])[0]) || {}).img || 'normal');
const rutTxt = e => [(e.rut || []).length ? 'Rutina ' + lista(e.rut) : '', numv(e.horas) ? numv(e.horas) + ' h menos al día' : '', e.abst && numv(e.abst.falla) > 0 ? 'deja la Estimulada: falla por ' + numv(e.abst.falla) : ''].filter(Boolean).join(' · ');

export { RUTINAS, aplicaRutinas, efectosEst, rutBono, rutErrores, rutDibujo, rutGuarda, rutLinea, rutinaBox, rutinaLineas, rutinasAnio, rutTxt };
