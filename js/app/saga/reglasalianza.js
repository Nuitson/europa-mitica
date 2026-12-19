/* Lo que las Ventajas y Trabas, los habitantes y las cuentas de una alianza piden unos de otros, como datos y sin pantalla: lo usan el editor
   (creadoralianza.js, con sus botones de arreglo) y la ficha (fichaalianza.js, que solo los cuenta). Todo recibe la ficha (fichaDe). */
import { numv } from './rules.js';
import { calcFin, calcHab, normalizaHojas } from './alianzahojas.js';
import { compruebaAegis, visPermanentes } from './aegis.js';
import { visAnual } from './rules.js';

const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
const CAT_FUENTE = { Exigua: 40, Normal: 100, Abundante: 250, Legendaria: 1000 };
// the Boons and Hooks whose text says that they bring money; the book gives no figure, so the category is a modest guess to change
const ING_VT = { 'noble-bajo-control-v3': ['Rentas de los vasallos', 'Normal'], 'servicios-hermeticos-t3': ['Servicios a otras alianzas', 'Normal'], 'alianza-dedicada-v3': ['Ayuda de otras alianzas', 'Exigua'],
  'productos-regionales-t1': ['Productos regionales', 'Exigua'], 'vado-t1': ['Peaje del vado', 'Exigua'], 'lugar-de-peregrinaje-t3': ['Peregrinos', 'Exigua'], 'visitantes-itinerantes-t1': ['Visitantes itinerantes', 'Exigua'],
  'casa-de-retiro-t1': ['Pagos por los ancianos acogidos', 'Exigua'] };
const VIS_VT = { 'derecho-a-vis-v1': 'Derecho a Vis', 'fuente-de-vis-publica-t1': 'Fuente de Vis Pública', 'estipendio-de-vis-t1': 'Estipendio de Vis', 'alianza-dedicada-v3': 'Alianza Dedicada', 'servicios-hermeticos-t3': 'Servicios Herméticos' };
// buildings that Boons and Hooks give: the castle's core counts once (its options are alternatives), each Construction is one more
const EDI_NUCLEO = { 'torreon-del-homenaje-v1': 'Torreón del homenaje', 'torre-del-homenaje-abierta-v1': 'Torre del homenaje con mota', 'murallas-y-torres-v3': 'Murallas y torres', 'torre-pequena-g0': 'Torre pequeña', 'casa-senorial-g0': 'Casa señorial', 'fuerte-circular-g0': 'Fuerte circular' };
// people of the covenant that some Boons and Hooks ask for (the field «vtRol» of an inhabitant). [name, where it is made (turba: a grog; companeros: a companion), speciality in generapj.js]
const ROLES_VT = {
  'ballesteros-v1': ['Ballesteros', 'turba', 'guerrero'], 'guerreros-veteranos-v1': ['Guerreros veteranos', 'turba', 'guerrero'], 'jinetes-v1': ['Jinetes', 'turba', 'guerrero'],
  'caballeria-pesada-v3': ['Caballería pesada', 'companeros', 'guerrero'], 'criminales-v1': ['Criminales', 'turba', 'guerrero'], 'soldados-magicos-v3': ['Soldados mágicos', 'turba', 'guerrero'],
  'campesinos-g0': ['Defensores campesinos', 'turba', 'guerrero'], 'cazadores-o-marineros-g0': ['Cazadores o marineros', 'turba', 'guerrero'],
  'habitante-de-renombre-v1': ['Habitante de renombre', 'companeros', 'erudito'], 'informadores-v1': ['Informador', 'companeros', 'social'], 'refugiado-t1': ['Noble refugiado', 'companeros', 'social'],
  'residentes-no-humanos-v1': ['Residente no humano', 'companeros', 'especialista'], 'tradicion-chamanica-v3': ['Chamán o curandero', 'companeros', 'especialista'],
  'espias-t1': ['Espía infiltrado', 'companeros', 'social'], 'aliado-local-v1': ['Aliado local', 'companeros', 'social']
};
const idsVT = f => (f.vt || []).map(p => p.id);

/* the sources of income the Boons and Hooks ask for («Alianzas», «Finanzas»): a Normal one at the start (Wealth makes it Abundant or
   Legendary, Poverty Exigua, a Major Poverty leaves none) and a Normal one more for each Additional Source of Income */
function fuentesEsperadas(f) {
  const ids = idsVT(f), n = id => ids.filter(x => x === id).length, out = [];
  let cat = ids.includes('riquezas-v3') ? 'Legendaria' : ids.includes('riquezas-v1') ? 'Abundante' : 'Normal';
  if (ids.includes('pobreza-t1')) cat = 'Exigua';
  if (!ids.includes('pobreza-t3')) out.push({ n: 'Fuente principal de ingresos', tipo: cat, libras: CAT_FUENTE[cat] });
  for (let i = 0; i < n('fuente-de-ingresos-extra-v1'); i++) out.push({ n: 'Fuente de ingresos extra', tipo: 'Normal', libras: CAT_FUENTE.Normal });
  if (!ids.includes('pobreza-t3')) Object.keys(ING_VT).filter(k => ids.includes(k)).forEach(k => out.push({ n: ING_VT[k][0], tipo: ING_VT[k][1], libras: CAT_FUENTE[ING_VT[k][1]], vt: k }));
  return out;
}
// what the Boons and Hooks ask and the sheet lacks: the sources missing and, if the main one is not of its category, which one
function ingresosPendientes(f) {
  const esp = fuentesEsperadas(f), L = (f.fin || {}).fuentes || [], faltan = esp.slice(L.length), cat = esp.length && esp[0].n === 'Fuente principal de ingresos' ? esp[0].tipo : '';
  const catMal = cat && cat !== 'Normal' && L.length && !L.some(x => x.tipo === cat) ? cat : '';
  return { esp: esp, faltan: faltan, catMal: catMal };
}
function edificiosEsperados(f) {
  const ids = idsVT(f), out = [], nuc = Object.keys(EDI_NUCLEO).find(k => ids.includes(k));
  if (nuc) out.push(EDI_NUCLEO[nuc]);
  ids.filter(k => k === 'construccion-v1').forEach(() => out.push('Construcción importante'));
  ids.filter(k => k === 'construccion-importante-v1').forEach(() => out.push('Edificio grande e importante'));
  if (ids.includes('portal-mistico-v1')) out.push('Portal místico');
  return out;
}
// a row of the lands and possessions is a land if it says an area or is a kind of terrain
const esTierraFila = r => /\b(km|hect[aá]reas?|ha|acres?|leguas?|fanegas?|jornales?)\b|km²/i.test(String(r[1] || '')) || /^(el |la |los |las )?(valles?|bosques?|pastos?|vega|tierras?|prados?|campos?|monte|sierra|r[ií]o|lago|dehesa|selva|huertas?|vi[nñ]edos?|marjal|ribera)\b/i.test(String(r[0] || '').trim());
// the roles asked and nobody fills: one id for each missing person
function rolesFaltan(f) {
  const P = (f.hab || {}).personas || [], out = [], ids = idsVT(f).filter(k => ROLES_VT[k]);
  [...new Set(ids)].forEach(k => { const pide = ids.filter(x => x === k).length, hay = P.filter(p => p.vtRol === k).length; for (let i = hay; i < pide; i++) out.push(k); });
  return out;
}
/* the grogs the covenant lacks: a warrior for each magus in the turba and the servants and carters its inhabitants need («Alianzas», section 4:
   calcHab). Each one added raises the points of inhabitants, and with them the servants and carters needed: counted one by one until nothing is missing */
const ROL_ESP = { guerrero: 'turba', sirviente: 'sirvientes', transportista: 'transportistas' };
function faltanGrogsDe(f, personas) {
  const out = [], g = Object.assign({}, f, { hab: Object.assign({}, f.hab, { personas: personas.map(p => Object.assign({}, p)) }) });
  for (let i = 0; i < 500; i++) {
    const c = calcHab(g);
    const esp = c.grogReq > c.por.turba.n ? 'guerrero' : c.sirvReq > c.por.sirvientes.n ? 'sirviente' : c.transReq > c.por.transportistas.n ? 'transportista' : '';
    if (!esp) break;
    out.push(esp); g.hab.personas.push({ g: ROL_ESP[esp], n: 'Grog ' + i });
  }
  return out;
}

/* every warning of a sheet, as data: [{ sec, n: 'aviso' | 'error' | 'ok', tit, txt }]; sec is the tab of the editor that mends it.
   o: { propia, balance(vt) → {t, v}, niv (the power level of the sheet), pres (the Build Points to spend) } */
function avisosDe(f, o) {
  const out = [], add = (sec, n, tit, txt) => out.push({ sec: sec, n: n, tit: tit, txt: txt }), P = (f.hab || {}).personas || [];
  const lb = x => plural(Math.round(x * 10) / 10, 'libra', 'libras');
  if (o.propia && !P.some(p => p.g === 'consejo')) add('Habitantes', 'aviso', 'Consejo vacío', 'No hay ningún magus en la alianza: de ellos salen los grogs, sirvientes y transportistas que hacen falta.');
  try {
    const fg = faltanGrogsDe(f, P);
    if (fg.length) {
      const n = k => fg.filter(x => x === k).length, txt = [[n('guerrero'), 'guerrero', 'guerreros'], [n('sirviente'), 'sirviente', 'sirvientes'], [n('transportista'), 'transportista', 'transportistas']].filter(x => x[0]).map(x => plural(x[0], x[1], x[2]));
      add('Habitantes', 'error', 'Faltan ' + new Intl.ListFormat('es').format(txt), 'Hace falta un guerrero por magus y los sirvientes y transportistas que piden los habitantes.');
    }
  } catch (e) { /* the inhabitants cannot be worked out yet */ }
  try {
    const rf = rolesFaltan(f);
    if (rf.length) add('Habitantes', 'aviso', rf.length === 1 ? 'Falta una función' : 'Faltan ' + rf.length + ' funciones', 'Por sus Ventajas y Trabas la alianza tiene ' + new Intl.ListFormat('es').format(rf.map(k => ROLES_VT[k][0].toLowerCase())) + ', y ningún habitante tiene esa función.');
  } catch (e) { /* the sheet cannot be read yet */ }
  if (f.vt && f.vt.length && !f.enJuego && o.balance) {
    const b = o.balance(f.vt), dd = b.t - b.v;
    if (dd) add('Ventajas y Trabas', 'aviso', dd > 0 ? 'Faltan Ventajas' : 'Faltan Trabas', 'Las ' + (dd > 0 ? 'Trabas pasan de las Ventajas' : 'Ventajas pasan de las Trabas') + ' en ' + plural(Math.abs(dd), 'punto', 'puntos') + ': la alianza de los personajes tiene que estar compensada.');
  }
  try {
    const gg = normalizaHojas(JSON.parse(JSON.stringify(f))), fin = calcFin(gg, calcHab(gg), gg.vt);
    if (!gg.fin.fuentes.length && fin.total > 0) add('Tesorería', 'error', 'Sin ingresos', 'Gasta ' + lb(fin.total) + ' al año y no tiene ninguna fuente de ingresos.');
    else if (fin.balance < 0) add('Tesorería', 'error', 'No se sostiene', 'Ingresa ' + lb(fin.ingresos) + ' y gasta ' + lb(fin.total) + ' al año: le faltan ' + lb(-fin.balance) + '.');
    else if (fin.total > 0 && fin.balance < fin.total * 0.1) add('Tesorería', 'aviso', 'Se sostiene por poco', 'Ingresa ' + lb(fin.ingresos) + ', gasta ' + lb(fin.total) + ' y le sobran ' + lb(fin.balance) + '.');
  } catch (e) { /* the accounts cannot be worked out yet */ }
  try {
    const r = ingresosPendientes(f);
    if (r.faltan.length) add('Tesorería', 'aviso', r.faltan.length === 1 ? 'Falta una fuente de ingresos' : 'Faltan ' + r.faltan.length + ' fuentes de ingresos', 'Por sus Ventajas y Trabas la alianza tiene ' + plural(r.esp.length, 'fuente', 'fuentes') + ' de ingresos (' + r.esp.map(x => x.n.toLowerCase() + ': ' + x.tipo.toLowerCase()).join(', ') + ') y en Tesorería hay ' + (((f.fin || {}).fuentes || []).length || 'ninguna') + '.');
    else if (r.catMal) add('Tesorería', 'aviso', 'La fuente principal no es ' + r.catMal.toLowerCase(), 'Por sus Ventajas y Trabas la fuente principal es ' + r.catMal.toLowerCase() + ' (' + CAT_FUENTE[r.catMal] + ' libras al año) y en Tesorería no hay ninguna de esa categoría.');
  } catch (e) { /* the sheet cannot be read yet */ }
  try {
    const ed = edificiosEsperados(f), pos = (f.tierras || []).filter(r => !esTierraFila(r)).length;
    if (ed.length > pos) add('Construcciones', 'aviso', ed.length - pos === 1 ? 'Falta una posesión' : 'Faltan ' + (ed.length - pos) + ' posesiones', 'Por sus Ventajas y Trabas la alianza tiene ' + plural(ed.length, 'edificio', 'edificios') + ' (' + ed.map(x => x.toLowerCase()).join(', ') + ') y hay ' + (pos || 'ninguna') + ' posesión' + (pos === 1 ? '' : 'es') + '.');
  } catch (e) { /* the buildings cannot be worked out yet */ }
  try {
    const vv = idsVT(f).filter(k => VIS_VT[k]);
    if (vv.length && !((f.fin || {}).visf || []).length) add('Sobrenatural', 'aviso', 'Sin fuentes de vis', 'Por ' + new Intl.ListFormat('es').format([...new Set(vv)].map(k => VIS_VT[k])) + ' la alianza tiene vis, y no hay ninguna fuente de vis en la hoja de Finanzas.');
  } catch (e) { /* the sheet cannot be read yet */ }
  if (o.pres > 0 && o.niv) {
    const quedan = o.pres - o.niv.tot;
    if (quedan > 0) add('Biblioteca', 'aviso', 'Puntos sin repartir', 'Quedan ' + plural(quedan, 'Punto de Construcción', 'Puntos de Construcción') + ' sin repartir (de ' + o.pres + ').');
    else if (quedan < 0) add('Biblioteca', 'error', 'Te pasas de puntos', 'Se reparten ' + plural(-quedan, 'Punto de Construcción', 'Puntos de Construcción') + ' de más.');
  }
  if (o.propia) {
    try {
      const r = compruebaAegis(f);
      r.items.forEach(i => add('Sobrenatural', i.n, i.tit, i.t));
      if (r.ok) add('Sobrenatural', 'ok', 'El Aegis se puede lanzar', r.ok.quien + (r.ok.via === 'solo' ? ' lo lanza él solo (total ' + r.ok.total + ' contra nivel ' + r.ok.nivel + ')' : ' lo lanza con la Comunión de Hechiceros junto a ' + r.ok.grupo.filter(x => x !== r.ok.quien).join(', ') + ' (a nivel ' + r.ok.nivel + ' cada uno, total ' + r.ok.total + ')') + ' y gasta ' + plural(r.ok.mag, 'peón', 'peones') + ' de vis al año.');
    } catch (e) { /* the Aegis cannot be checked yet */ }
    try {
      const perm = visPermanentes(f), fuentes = ((f.fin || {}).visf || []).reduce((t, x) => t + visAnual(x, f.fin), 0);
      if (perm > 0 && fuentes < perm) add('Sobrenatural', 'aviso', 'Las fuentes de vis no cubren los hechizos permanentes', 'Gastan ' + plural(perm, 'peón', 'peones') + ' de vis al año y las fuentes dan ' + fuentes + '.');
    } catch (e) { /* the sources cannot be worked out yet */ }
  }
  return out;
}

export { avisosDe, CAT_FUENTE, edificiosEsperados, EDI_NUCLEO, esTierraFila, faltanGrogsDe, fuentesEsperadas, ING_VT, ingresosPendientes, ROL_ESP, ROLES_VT, rolesFaltan, VIS_VT };
