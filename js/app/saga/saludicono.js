/* Los dibujos de las heridas y de la fatiga de la ficha (characters.js, sheetHurt), y el cuadro que dice cuánto restan a las tiradas. */
import { h } from '../base.js';
import { sgn } from './rules.js';

const SV = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
const GOTA = 'M12 3c-3 4.200-6 7.300-6 10.800a6 6 0 0 0 12 0C18 10.300 15 7.200 12 3z';
// a man: the head (x, y), the trunk, the limbs and whatever goes around him
const HOMBRE = (x, y, tronco, miembros, extra) => SV('<circle cx="' + x + '" cy="' + y + '" r="2.500" fill="currentColor" stroke="none"/><path d="' + tronco + '" stroke-width="3.600"/><path d="' + miembros + '" stroke-width="2.200"/>' + (extra || ''));
const ESTRELLAS = '<path d="M18.500 5l.7 1.800 1.800.7-1.800.7-.7 1.800-.7-1.800-1.800-.7 1.800-.7zM11.500 3l.6 1.400 1.400.6-1.400.6-.6 1.400-.6-1.400L9.500 5l1.400-.6z" fill="currentColor" stroke-width=".6"/>';
const DIBUJOS = {
  // wounds, from a scratch to the skull
  ligera: SV('<path d="M5 19L19 5M7.500 13.500l3 3M13.500 7.500l3 3"/>'),
  media: SV('<path d="' + GOTA + '"/>'),
  grave: SV('<path d="M9 3c-2.500 3.500-5 6-5 9a5 5 0 0 0 10 0c0-3-2.500-5.500-5-9z"/><path d="M17.500 11c-1.500 2-3 3.600-3 5.200a3 3 0 0 0 6 0c0-1.600-1.500-3.200-3-5.200z"/>'),
  incapacitado: SV('<rect x="2.500" y="8.500" width="19" height="7" rx="3.500" transform="rotate(-45 12 12)"/><path d="M10.500 10.500l3 3M13.500 10.500l-3 3"/>'),
  muerto: SV('<path d="M12 3a8 8 0 0 0-8 8c0 2.800 1.400 4.600 3 5.500V20h10v-3.500c1.600-.9 3-2.700 3-5.500a8 8 0 0 0-8-8z"/><circle cx="9" cy="11.500" r="1.600"/><circle cx="15" cy="11.500" r="1.600"/><path d="M10.500 20v-2.500M13.500 20v-2.500"/>'),
  // fatigue: a man who runs, then stands, bends over, sits down, falls on all fours and lies unconscious
  descansado: HOMBRE(14.8, 3.9, 'M13 8.200l-2.600 5.600', 'M13 8.200l3.400 3.200 3.600-1.400M12.600 8L8 8.200l-2 3.300M10.400 13.800l4.700 2L14 21M10.400 13.800L8.600 18l-5 .4'),
  aliento: HOMBRE(12, 3.900, 'M12 8.400v5.400', 'M12 8.200l-4.600 2.600 2.800 2.800M12 8.200l4.600 2.600-2.800 2.800M12 13.800L9.300 21.500M12 13.800l2.700 7.700'),
  cansado: HOMBRE(18.600, 8.600, 'M14.200 8L8 11', 'M14.200 8.200l.4 4.600-2.400 3M8 11l4.200 4.800-1.900 5.700M8 11l-.9 5.200-2.600 5.300'),
  fatigado: HOMBRE(12.600, 7.600, 'M8.200 10.800L6 18.800', 'M8.200 10.800l6.200 2M6 19.500l8.400-6.300 2.200 7.300h3.400'),
  aturdido: HOMBRE(18.700, 15, 'M14.300 12.300L7 12.800', 'M14.300 12.300l.4 8.200M7 12.800l.9 7.700H3', ESTRELLAS),
  inconsciente: HOMBRE(4.500, 17.900, 'M8.700 18.700h5.600', 'M14.300 18.700l3.400-3.200 3.800 4.200', '<path d="M8 8.500h4l-4 4.500h4M15 3h5l-5 5.500h5" stroke-width="1.600"/>'),
  // the box
  sano: SV('<path d="M12 20s-8-4.700-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15.300 12 20 12 20z"/><path d="M8.500 12l2.500 2.500 4.500-4.500"/>'),
  herido: SV('<path d="M12 20s-8-4.700-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15.300 12 20 12 20z"/><path d="M12 7l-2 4 4 2-2 4"/>'),
  contusion: SV('<circle cx="12" cy="12" r="8.500"/><path d="M8.500 10.500h.01M13 8.500h.01M15 13h.01M10 15h.01" stroke-width="2.600"/>')
};

const icono = (k, cls) => h('span', { class: 'sal-ic' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true', html: DIBUJOS[k] });
// the icon of the level i of the fatigue track (an animal's shape has its own levels in between)
function icoFatiga(tr, i) {
  const p = tr[i].p;
  if (i === 0) return 'descansado';
  if (p === null) return 'inconsciente';
  return p === 0 ? 'aliento' : p >= -1 ? 'cansado' : p >= -3 ? 'fatigado' : 'aturdido';
}

/* the box of the penalties: a drawing and a colour for how bad it is, the figure, a bar (full at −15) and what each thing takes away.
   e: estadoFisico(pj); sinMalus: the spells that take the penalty away */
function pintaMalus(box, e, sinMalus) {
  const m = -e.total;
  const nivel = e.muerto ? 'muerto' : e.fuera ? 'fuera' : m >= 9 ? 'critico' : m >= 4 ? 'mal' : m > 0 ? 'tocado' : 'sano';
  const dib = e.muerto ? 'muerto' : e.fuera ? (/^Inconsciente/.test(e.fuera) ? 'inconsciente' : 'incapacitado') : m > 0 ? 'herido' : 'sano';
  const titulo = e.fuera || (sinMalus.length ? 'Sin malus, por ' + sinMalus.join(', ') : 'Malus a las tiradas');
  const partes = [['Heridas', e.her, 'media'], ['Fatiga', e.fat, 'cansado'], ['Contusiones', e.con, 'contusion']].filter(x => x[1]);
  const nota = e.total ? 'No se aplica a la absorción' : sinMalus.length ? 'Las heridas y la fatiga se siguen apuntando y volverán a contar cuando acabe el hechizo' : e.fuera ? '' : 'Sin heridas ni cansancio que resten';
  box.className = 'her-sum ' + nivel;
  box.replaceChildren(...[icono(dib, 'her-cara'),
    h('span', { class: 'her-txt' }, [h('span', { class: 'her-k', text: titulo }), nota ? h('small', { text: nota }) : null]),
    h('b', { text: e.fuera ? '—' : e.total ? sgn(e.total) : '0' }),
    h('span', { class: 'her-barra', 'aria-hidden': 'true' }, h('i', { style: 'width:' + (e.fuera ? 100 : Math.min(100, Math.max(0, m) / 15 * 100)) + '%' })),
    partes.length ? h('span', { class: 'her-partes' }, partes.map(([n, v, k]) => h('span', { class: 'her-parte' }, [icono(k), n + ' ' + sgn(v)]))) : null].filter(Boolean));
}

export { icoFatiga, icono, pintaMalus };
