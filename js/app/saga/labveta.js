/* Lo que el laboratorio no deja hacer en una estación («Alianzas», Virtudes y Defectos de laboratorio): la actividad que falta por «Equipamiento
   Faltante», todas menos una en uno «Elemental» y la que prohíbe una «Restricción». La usan las tarjetas y la ventana de la estación
   (elegiractividad.js, seasons.js), el panel del laboratorio (labwork.js) y las propuestas de los objetivos (objetivos.js).
   «Angosto» no está aquí: dificulta las actividades, no las impide. */
import { sinActs } from './laboratory.js';
import { entriesOf, labDe, labUsado } from './rules.js';
import { invitadoEn } from './visitas.js';

const D8 = { actividades: ['Enseñanza', 'Experimentación', 'Extracción de vis', 'Familiar', 'Hechizos', 'Objetos', 'Rituales de longevidad', 'Textos'] };   // (as in data/laboratorio.json)
/* las que necesita cada trabajo de la estación (state.js y actosregla.js, ACT_TIPOS). Crear, montar o mejorar el laboratorio y fijar una
   Conexión Arcana no son ninguna de las ocho */
const PIDE = {
  'Estudio: vis': ['Experimentación'],   // («…o cuando se estudian las Artes a partir de vis en bruto»)
  'Laboratorio: extraer vis': ['Extracción de vis'],
  'Laboratorio: aprender de textos': ['Textos', 'Hechizos'],
  'Laboratorio: inventar un hechizo': ['Hechizos'],
  'Laboratorio: descifrar un texto': ['Textos'],
  'Traducir textos de laboratorio': ['Textos'],
  'Laboratorio: crear un objeto mágico': ['Objetos'],
  'Laboratorio: preparar un objeto con runas antiguas': ['Objetos'],
  'Laboratorio: objeto de calidad': ['Objetos'],
  'Laboratorio: reparar, reforjar o fundir': ['Objetos'],
  'Laboratorio: autómata': ['Objetos'],
  'Laboratorio: investigación original': ['Experimentación']
};
// «Otro trabajo de laboratorio»: por lo que se escribe
const DICHO = [[/longevidad/i, 'Rituales de longevidad'], [/familiar/i, 'Familiar'], [/objeto|talism[aá]n/i, 'Objetos'], [/experiment/i, 'Experimentación']];
const pideAct = (tipo, texto) => PIDE[tipo] || (tipo === 'Laboratorio' ? DICHO.filter(([re]) => re.test(texto || '')).map(x => x[1]) : []);

/* la primera de esas actividades que el laboratorio no deja hacer: el motivo, o '' */
function vetaLab(lab, acts) {
  for (const x of (lab && lab.vd) || []) {
    const no = x.n === 'Restricción' ? x.sel || [] : x.n === 'Equipamiento Faltante' || x.n === 'Elemental' ? sinActs(x, D8) : [], a = acts.find(k => no.includes(k));
    if (a) return 'En el laboratorio' + (lab.n ? ' «' + lab.n + '»' : '') + ' no se puede hacer «' + a + '», por «' + x.n + '».';
  }
  return '';
}
/* para elegir (tarjetas y propuestas). Quien está invitado con acceso a otros laboratorios elige después en cuál trabaja: no se le cierra nada aquí */
const vetaElegir = (pjId, tipo, texto) => { const i = invitadoEn(pjId); return i && i.lab ? '' : vetaLab(labDe(pjId), pideAct(tipo, texto)); };
/* para lo que lleva la estación. base: su cálculo (con el laboratorio elegido, labEn); d: la estación { tipo, actividad, anio, est }; lab, act: lo
   que guardarían los paneles (labwork.js y actividades.js), si ya están completos. El vis no dice en qué laboratorio se estudia */
function vetaEstacion(pjId, base, d, lab, act) {
  if (d.tipo === 'Estudio: vis') return vetaElegir(pjId, d.tipo);
  if (d.tipo === 'Laboratorio: ayudar a otro mago') {   // (it is done in the other's laboratory)
    if (!lab || !lab.maestro) return '';
    const e = entriesOf(lab.maestro).find(x => Number(x.anio) === Number(d.anio) && Number(x.est) === Number(d.est) && !x.paquete);
    return vetaLab(labUsado({ labEn: e && e.labEn }, lab.maestro), pideAct(lab.que, lab.obra));
  }
  const L = pideAct(d.tipo, d.actividad).slice();
  if (lab && lab.exp) L.push('Experimentación');
  if (d.tipo === 'Enseñar' && act && act.ense && act.ense.que === 'hech') L.push('Enseñanza', 'Hechizos');   // (Arts and Abilities are taught anywhere)
  return vetaLab(labUsado(base, pjId), L);
}

export { pideAct, vetaElegir, vetaEstacion, vetaLab };
