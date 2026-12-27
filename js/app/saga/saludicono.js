/* Los dibujos de las heridas y de la fatiga de la ficha (characters.js, sheetHurt), y el cuadro que dice cuánto restan a las tiradas. */
import { h } from '../base.js';
import { sgn } from './rules.js';

const SV = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
const GOTA = 'M12 3c-3 4.200-6 7.300-6 10.800a6 6 0 0 0 12 0C18 10.300 15 7.200 12 3z';
const DIBUJOS = {
  // wounds, from a scratch to the skull
  ligera: SV('<path d="M5 19L19 5M7.500 13.500l3 3M13.500 7.500l3 3"/>'),
  media: SV('<path d="' + GOTA + '"/>'),
  grave: SV('<path d="M9 3c-2.500 3.500-5 6-5 9a5 5 0 0 0 10 0c0-3-2.500-5.500-5-9z"/><path d="M17.500 11c-1.500 2-3 3.600-3 5.200a3 3 0 0 0 6 0c0-1.600-1.500-3.200-3-5.200z"/>'),
  incapacitado: SV('<rect x="2.500" y="8.500" width="19" height="7" rx="3.500" transform="rotate(-45 12 12)"/><path d="M10.500 10.500l3 3M13.500 10.500l-3 3"/>'),
  muerto: SV('<path d="M12 3a8 8 0 0 0-8 8c0 2.800 1.400 4.600 3 5.500V20h10v-3.500c1.600-.9 3-2.700 3-5.500a8 8 0 0 0-8-8z"/><circle cx="9" cy="11.500" r="1.600"/><circle cx="15" cy="11.500" r="1.600"/><path d="M10.500 20v-2.500M13.500 20v-2.500"/>'),
  // fatigue, from rested to unconscious
  descansado: SV('<circle cx="12" cy="12" r="4"/><path d="M12 2.500V5M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700"/>'),
  aliento: SV('<path d="M3 8h9a2.500 2.500 0 1 0-2.500-2.500M3 12h14a3 3 0 1 1-3 3M3 16h6a2 2 0 1 1-2 2"/>'),
  cansado: SV('<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21.500 10.500v3M6.500 10v4M10 10v4"/>'),
  fatigado: SV('<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21.500 10.500v3M6.500 10v4"/>'),
  aturdido: SV('<path d="M12 13a1.500 1.500 0 0 1 3 0 3.500 3.500 0 0 1-7 0 5.500 5.500 0 0 1 9-4.300"/><path d="M6 3l.8 1.900L8.700 5.700 6.800 6.500 6 8.400l-.8-1.900L3.300 5.700l1.900-.8zM19 14l.6 1.400 1.400.6-1.400.6L19 18l-.6-1.400L17 16l1.400-.6z"/>'),
  inconsciente: SV('<path d="M4 13h7l-7 8h7M13 3h7l-7 8h7"/>'),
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
