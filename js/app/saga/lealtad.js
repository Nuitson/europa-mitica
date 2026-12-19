/* La lealtad de la alianza que cambia con lo que pasa («Alianzas», capítulo III, «Pérdida de Lealtad por acciones y sucesos» e
   «Incrementar la Lealtad mediante acciones y sucesos», pp. 52-56): los sucesos que el máster apunta (la actitud de un magus, los
   castigos, las heridas y los sucesos locales; el altruismo, las celebraciones y los sucesos locales que resuelven los magi),
   las Reputaciones que conocen los habitantes (5 puntos por cada punto) y un calendario de fiestas (1 punto al año).
   Va en saga/estado → ficha → hab: sucesos, reps y fiestas; los usa calcHab (saga/alianzahojas.js). */
import { h, R } from '../base.js';
import { SEASONS } from './state.js';
import { field, inp, openModal, sel } from './core.js';
import { curSeason, numv } from './rules.js';
import { ctxId } from './alianzactx.js';
import { autoGuardado, restaura } from './autoguardado.js';

const VALORES = [1, 3, 6, 9, 12, 15];
const TXT_RECOMPENSAS = 'Las alianzas que ofrecen recompensas a sus habitantes ven aumentada su lealtad hacia ella. El hecho de hacer una celebración puntual después de un suceso de cierta importancia conlleva la ganancia de 1 punto de lealtad; un calendario regular de días festivos que tenga al menos cuatro fechas en las que se realicen grandes eventos también proporciona 1 punto de lealtad al año, aunque, eso sí, le cuesta dinero a la alianza (ver el apartado de Gastos de la Sección 5: Riqueza y Pobreza).';
const NIVELES = {
  actitud: ['Irrespetuosa', 'Indiferente', 'Maliciosa', 'Trato Inhumano', 'Crueldad Deliberada', 'Iniquidad Absoluta'],
  castigo: ['Humillación Menor', 'Humillación Pública', 'Contención', 'Hacer Sufrir', 'Castigo Brutal', 'Castigo Brutal con Regocijo'],
  herida: ['Superficial', 'Leve', 'Media', 'Grave', 'Incapacitado', 'Muerte'],
  suceso: ['Pequeña Adversidad', 'Gran Adversidad', 'Suceso Trágico', 'Adversidad Prolongada', 'Adversidad a Gran Escala', 'Suceso Devastador']
};
// [key, name, levels of, sign, what the book says]
const CATS = [
  ['actitud', 'Actitud de un magus', 'actitud', -1, 'Las penalizaciones se aplican cada vez que un magus actúa de dicha forma, incluso aunque afecte a un único sirviente, ya que la noticia se difunde de boca en boca por toda la alianza. Sin embargo, el comportamiento de un solo magus no puede conllevar penalizaciones múltiples, en estos casos solo se aplica la penalización más severa.'],
  ['castigo', 'Castigo', 'castigo', -1, 'Los castigos que no son de naturaleza física tienen poco efecto sobre la lealtad (salvo cuando son consecuencia de la Actitud de un magus, como se explicó antes), y un castigo infligido por un capitán de la turba, un mayoral o un chambelán tampoco tiene ningún efecto. Sin embargo, si un magus ordena que uno de los habitantes sea castigado, se aplica la penalización correspondiente según la tabla. En alianzas con puntuaciones positivas de Lealtad Predominante, el castigo tiene que ser injusto para acarrear una penalización; en otros casos, la actitud de los habitantes de la alianza se ve afectada, tanto si el castigo está justificado, como si no. La penalización a los puntos de lealtad se tiene que modificar por cualquier Reputación que tenga la víctima: si es alguien a quien todos quieren, suma su Reputación a la penalización; por el contrario, si es un insolente reconocido o a muchos les cae mal, su Reputación se resta a la penalización.'],
  ['herida', 'Herida', 'herida', -1, 'Cualquier herida que haga un magus directamente a un habitante de la alianza otorga una penalización a los puntos de lealtad, independientemente de si se hizo o no de forma accidental. Si la herida es infligida mediante magia, la penalización se considera como si fuera una categoría superior en cuanto a severidad. Todo el mundo espera que los grogs sufran heridas al defender la alianza, aunque en estos casos lo más importante es saber en qué circunstancias las recibieron. Si las acciones que causaron las heridas no fueron deliberadas, la penalización a los puntos de lealtad se divide a la mitad. Al igual que antes, las heridas infligidas por la magia se consideran como si fueran una categoría superior en cuanto a severidad; si la herida no fue infligida de forma deliberada, primero aumenta la severidad y luego divide los puntos. La muerte de un miembro muy querido de la alianza puede ser un duro golpe a la moral, haya sido de forma accidental, intencionada o mágica. Además, cualquier Reputación positiva que posea un personaje fallecido se suma a la penalización de los puntos de lealtad.'],
  ['suceso', 'Suceso local', 'suceso', -1, 'Estas penalizaciones no desaparecen cuando los sucesos locales acaban por resolverse, a menos que los magi tengan algo que ver con dicha resolución (ver más adelante). Si estos sucesos se prolongan a lo largo de los años, los puntos de lealtad seguirán mermando, aunque no necesariamente a la misma velocidad.'],
  ['altruismo', 'Altruismo de un magus', 'herida', 1, 'Las acciones altruistas realizadas directamente por los magi en pos de los habitantes de la alianza hacen que aumente su devoción. Para que esto suceda, las acciones deben ser llevadas a cabo personalmente por los magi; ¡ordenar a un compañero que cure a un grog no servirá de nada! Sin embargo, curar personalmente una herida conlleva un incremento de puntos de lealtad igual al valor absoluto de las penalizaciones que otorgan las heridas causadas por los magi (es decir, +1 por curar una herida superficial, +3 por curar una herida leve, etc.). El uso de la magia de forma descarada en estos actos altruistas aumenta el bono al siguiente nivel de la tabla. Del mismo modo, que los magi reciban heridas para proteger a los mundanos conlleva una ganancia de puntos de lealtad igual al valor absoluto de los que se hubieran perdido si hubiera sido el mundano el que hubiera recibido la herida.'],
  ['resuelto', 'Suceso local que resuelven los magi', 'suceso', 1, 'La Lealtad Predominante no varía por el hecho de que la alianza esté prosperando, a menos que los magi sean los responsables de ello y actúen de forma manifiesta, por ejemplo, lanzando hechizos rituales sobre los cultivos, tomando partido públicamente en una guerra o curando una plaga. En estos casos, calcula la penalización a los puntos de lealtad que conllevarían estos sucesos y aplícala como si fuera un bono (huelga decir que estas acciones pueden por tanto cancelar las penalizaciones producidas por sucesos locales negativos acontecidos con anterioridad).'],
  ['celebracion', 'Celebración', null, 1, TXT_RECOMPENSAS],
  ['otro', 'Otro (a mano)', null, 1, 'Las acciones que, como las anteriores, benefician directamente a los habitantes de la alianza, también incrementan los puntos de lealtad en una cantidad determinada por el narrador, utilizando más o menos la misma escala.']
];
const CAT = Object.fromEntries(CATS.map(c => [c[0], c]));
const TXT_REP = 'Cuando una alianza consigue una mala Reputación y sus habitantes son conscientes de la misma, es posible que se lleguen a reconsiderar su empleo. La alianza pierde 5 puntos de lealtad por cada 1 de los puntos que tenga en estas Reputaciones. Si una alianza desarrolla una Reputación positiva en el área local, y los habitantes de la alianza han oído hablar de ella o se benefician de ella alguna forma, la alianza gana 5 puntos de lealtad por cada punto que tenga en dicha Reputación.';
const TXT_FIESTAS = TXT_RECOMPENSAS;

/* the points of one event: its level's value, one level up by magic (an attitude or a local event has no magic), half when it was
   not deliberate (after going up), and the Reputation of the victim (a punishment) or of the dead (a death). A row with its own
   points («pts») keeps them */
function ptsSuceso(x) {
  const c = CAT[x.cat] || CAT.otro;
  if (String(x.pts == null ? '' : x.pts).trim() !== '' || !c[2]) return c[0] === 'celebracion' && String(x.pts == null ? '' : x.pts).trim() === '' ? 1 : numv(x.pts);
  let i = Math.min(5, Math.max(0, parseInt(x.nivel, 10) || 0));
  if (x.magia && (c[2] === 'herida')) i = Math.min(5, i + 1);
  let v = VALORES[i];
  if (x.nodel && c[0] === 'herida') v = Math.round(v / 2);
  if (c[0] === 'castigo') v = Math.max(0, v + numv(x.rep));
  if (c[0] === 'herida' && i === 5) v += Math.max(0, numv(x.rep));
  return c[3] * v;
}
const sucesoTxt = x => {
  const c = CAT[x.cat] || CAT.otro, L = c[2] ? NIVELES[c[2]] : null;
  return [c[1] + (L ? ': ' + L[Math.min(5, Math.max(0, parseInt(x.nivel, 10) || 0))] : ''), x.magia && c[2] === 'herida' ? 'con magia' : '', x.nodel && c[0] === 'herida' ? 'no deliberada' : '',
    numv(x.rep) && (c[0] === 'castigo' || c[0] === 'herida') ? 'Reputación ' + numv(x.rep) : ''].filter(Boolean).join(', ');
};
const repPts = r => (r.buena === false ? -5 : 5) * numv(r.v);
const fiestasPts = hb => { const [a] = curSeason(), d = parseInt(hb.fiestas, 10); return d && a > d ? a - d : 0; };
function calcSucesos(hb) {
  const sucesos = (hb.sucesos || []).reduce((s, x) => s + ptsSuceso(x), 0);
  const reps = (hb.reps || []).reduce((s, r) => s + repPts(r), 0);
  return { sucesos: sucesos, reps: reps, fiestas: fiestasPts(hb), total: sucesos + reps + fiestasPts(hb) };
}
// the rows of the loyalty table
function filasSucesos(hb) {
  const c = calcSucesos(hb), n = (hb.sucesos || []).length, o = [];
  if (n) o.push(['Sucesos', String(c.sucesos), n + (n === 1 ? ' apuntado' : ' apuntados') + ' (abajo)']);
  (hb.reps || []).filter(r => String(r.n || '').trim() && numv(r.v)).forEach(r => o.push(['Reputación: ' + r.n, String(repPts(r)), (r.buena === false ? 'mala' : 'buena') + ', ' + numv(r.v) + ' × 5']));
  if (parseInt(hb.fiestas, 10)) o.push(['Calendario de fiestas', String(c.fiestas), '1 al año desde ' + parseInt(hb.fiestas, 10)]);
  return o;
}
const cuando = x => (x.a ? SEASONS[(parseInt(x.e, 10) || 1) - 1] + ' de ' + x.a : '');
const limpiaSucesos = hb => ({
  sucesos: (hb.sucesos || []).filter(x => x && CAT[x.cat]).map(x => {
    const o = { cat: x.cat, a: parseInt(x.a, 10) || '', e: Math.min(4, Math.max(1, parseInt(x.e, 10) || 1)) };
    if (CAT[x.cat][2]) o.nivel = Math.min(5, Math.max(0, parseInt(x.nivel, 10) || 0));
    const c = CAT[x.cat];
    if (x.magia && c[2] === 'herida') o.magia = true;
    if (x.nodel && c[0] === 'herida') o.nodel = true;
    if (numv(x.rep) && (c[0] === 'castigo' || (c[0] === 'herida' && o.nivel === 5))) o.rep = numv(x.rep);
    if (String(x.n || '').trim()) o.n = String(x.n).trim();
    if (String(x.pts == null ? '' : x.pts).trim() !== '') o.pts = numv(x.pts);
    if (numv(x.dis)) o.dis = numv(x.dis);
    return o;
  }),
  reps: (hb.reps || []).filter(r => r && String(r.n || '').trim()).map(r => ({ n: String(r.n).trim(), v: numv(r.v), buena: r.buena !== false })),
  fiestas: parseInt(hb.fiestas, 10) || '',
  disc: hb.disc && hb.disc.on ? { on: true, otros: (hb.disc.otros || []).filter(o => String(o.n || '').trim() || numv(o.pts)).map(o => ({ n: String(o.n || '').trim(), pts: numv(o.pts) })) } : null
});

/* the window: the events, the Reputations and the feasts */
function editSucesos(f, guarda) {
  const hb = f.hab;
  ['sucesos', 'reps'].forEach(k => { if (!Array.isArray(hb[k])) hb[k] = []; });
  const [ca, ce] = curSeason();
  const lista = h('div'), repBox = h('div'), nuevo = h('div');
  const st = { cat: 'actitud', nivel: '0', a: ca, e: ce, magia: false, nodel: false, rep: '', n: '', pts: '', dis: '' };
  const conDis = !!(hb.disc && hb.disc.on);
  const total = h('p', { class: 'fh', role: 'status' });
  function drawLista() {
    lista.replaceChildren(hb.sucesos.length ? h('div', { class: 'fa-rows hj-rows' }, hb.sucesos.map((x, i) => h('div', { class: 'fa-row' }, [
      h('span', { class: 'fa-m', text: cuando(x) }), h('span', { text: sucesoTxt(x) + (x.n ? ' · ' + x.n : '') }), h('span', { class: 'fa-n', text: (ptsSuceso(x) > 0 ? '+' : '') + ptsSuceso(x) }),
      conDis ? inp(x.dis, v => { x.dis = v; }, { type: 'number', class: 'fa-n', 'aria-label': 'Puntos de disciplina de ' + sucesoTxt(x), placeholder: 'disc.' }) : null,
      h('button', { type: 'button', class: 'lnk hj-q', onclick: () => { hb.sucesos.splice(i, 1); drawLista(); } }, 'Quitar')]))) : h('p', { class: 'note', text: 'No hay sucesos apuntados.' }));
    const c = calcSucesos(hb);
    total.textContent = 'Sucesos: ' + c.sucesos + ' · Reputaciones: ' + c.reps + ' · Fiestas: ' + c.fiestas + ' puntos de lealtad.';
  }
  function drawNuevo() {
    const c = CAT[st.cat], L = c[2] ? NIVELES[c[2]] : null;
    const prev = ptsSuceso(st);
    nuevo.replaceChildren(
      h('div', { class: 'fld-row tri' }, [field('Qué', sel(CATS.map(x => [x[0], x[1]]), st.cat, v => { st.cat = v; st.nivel = '0'; st.magia = false; st.nodel = false; st.rep = ''; drawNuevo(); }, { 'aria-label': 'Tipo de suceso' })),
        L ? field('Gravedad', sel(L.map((n, i) => [String(i), n + ' (' + (c[3] > 0 ? '+' : '−') + VALORES[i] + ')']), st.nivel, v => { st.nivel = v; drawNuevo(); }, { 'aria-label': 'Gravedad del suceso' })) : null,
        field('Estación', h('div', { class: 'fld-row' }, [sel(SEASONS.map((s, i) => [String(i + 1), s]), String(st.e), v => { st.e = Number(v); }, { 'aria-label': 'Estación del suceso' }),
          inp(st.a, v => { st.a = v; }, { type: 'number', class: 'fa-n', 'aria-label': 'Año del suceso' })]))]),
      c[2] === 'herida' ? h('div', { class: 'fld-row' }, [
        h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: st.magia ? true : null, onchange: ev => { st.magia = ev.target.checked; drawNuevo(); } }), h('span', { text: c[0] === 'altruismo' ? 'Con magia descarada (un nivel más)' : 'Infligida con magia (un nivel más)' })]),
        c[0] === 'herida' ? h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: st.nodel ? true : null, onchange: ev => { st.nodel = ev.target.checked; drawNuevo(); } }), h('span', { text: 'No fue deliberada (la mitad)' })]) : null]) : null,
      c[0] === 'castigo' || (c[0] === 'herida' && st.nivel === '5') ? field(c[0] === 'castigo' ? 'Reputación de la víctima' : 'Reputación positiva del fallecido', inp(st.rep, v => { st.rep = v; drawNuevo(); }, { type: 'number', inputmode: 'numeric', class: 'fa-n' }),
        c[0] === 'castigo' ? 'Positiva si todos la quieren (suma a la penalización); negativa si es un insolente reconocido o cae mal (se resta)' : 'Se suma a la penalización') : null,
      h('div', { class: 'fld-row tri' }, [field('Qué pasó', inp(st.n, v => { st.n = v; }, { placeholder: 'Quién, a quién, por qué…' })),
        field('Puntos a mano', inp(st.pts, v => { st.pts = v; drawNuevo(); }, { type: 'number', inputmode: 'numeric', class: 'fa-n', placeholder: String(prev) }), 'Vacío: los de la tabla'),
        conDis ? field('Puntos de disciplina', inp(st.dis, v => { st.dis = v; }, { type: 'number', inputmode: 'numeric', class: 'fa-n', placeholder: '0' }), 'Lo que hace en la Disciplina Predominante') : null]),
      h('p', { class: 'fh', text: c[4] }),
      h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => { hb.sucesos.push(Object.assign({}, st)); st.n = ''; st.pts = ''; st.rep = ''; st.dis = ''; drawLista(); drawNuevo(); } }, 'Añadir el suceso (' + (prev > 0 ? '+' : '') + prev + ')')]));
  }
  function drawReps() {
    repBox.replaceChildren(h('div', { class: 'fa-rows hj-rows' }, hb.reps.map((r, i) => h('div', { class: 'fa-row' }, [
      inp(r.n, v => { r.n = v; }, { placeholder: 'Reputación', 'aria-label': 'Reputación' }),
      inp(r.v, v => { r.v = v; drawLista(); }, { type: 'number', class: 'fa-n', 'aria-label': 'Puntuación de ' + (r.n || 'la reputación') }),
      sel([['1', 'Buena (+5 por punto)'], ['0', 'Mala (−5 por punto)']], r.buena === false ? '0' : '1', v => { r.buena = v === '1'; drawLista(); }, { class: 'fa-m', 'aria-label': 'Buena o mala' }),
      h('button', { type: 'button', class: 'lnk hj-q', onclick: () => { hb.reps.splice(i, 1); drawReps(); drawLista(); } }, 'Quitar')])).concat([
      h('div', { class: 'actions' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => { hb.reps.push({ n: '', v: 1, buena: true }); drawReps(); } }, 'Añadir una reputación'),
        (f.reputaciones || []).some(r => !hb.reps.some(x => x.n === r[0])) ? h('button', { type: 'button', class: 'lnk', onclick: () => { (f.reputaciones || []).filter(r => !hb.reps.some(x => x.n === r[0])).forEach(r => hb.reps.push({ n: r[0], v: numv(r[1]), buena: true })); drawReps(); drawLista(); } }, 'Traer las de la ficha') : null])])));
  }
  drawLista(); drawNuevo(); drawReps();
  const body = [h('h3', { text: 'Apuntados' }), lista, total, h('h3', { text: 'Nuevo suceso' }), nuevo,
    h('h3', { text: 'Reputaciones que conocen los habitantes' }), h('p', { class: 'fh', text: TXT_REP }), repBox,
    h('h3', { text: 'Calendario de fiestas' }), field('Desde el año', inp(hb.fiestas, v => { hb.fiestas = v; drawLista(); }, { type: 'number', class: 'fa-n', placeholder: 'sin calendario' }), 'Al menos cuatro fechas de grandes eventos al año'), h('p', { class: 'fh', text: TXT_FIESTAS })];
  // saved as it changes (autoguardado.js), into the covenant it was opened for; the new event's form is not saved until it is added
  const cid = ctxId();
  let auto = null;
  const close = openModal('Sucesos de la lealtad', body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  auto = autoGuardado({ caja: [...document.querySelectorAll('.modal')].pop(), foto: () => JSON.stringify([hb.sucesos, hb.reps, hb.fiestas, hb.disc || null]),
    // (guarda is bound to the covenant of the view that opened it: alianza.js)
    guardar: () => guarda(f, null), rutas: [cid ? 'alianzas/' + cid : 'saga/estado'], cierra: () => close(),
    // (after «Deshacer» or someone else's change: open again with the sheet as it is saved now)
    recargar: c => { close(); import('./alianza.js').then(m => { editSucesos(m.fichaDe(cid), guarda); restaura([...document.querySelectorAll('.modal')].pop(), c); }); } });

}
// the list on the page
function vistaSucesos(hb) {
  const L = (hb.sucesos || []).slice().sort((x, y) => (numv(x.a) * 10 + numv(x.e)) - (numv(y.a) * 10 + numv(y.e)));
  if (!L.length) return null;
  return h('details', { class: 'hj-g' }, [h('summary', { text: 'Sucesos de la lealtad · ' + L.length }),
    R.grid({ head: ['Estación', 'Suceso', 'Qué pasó', 'Puntos'].concat(hb.disc && hb.disc.on ? ['Disciplina'] : []), body: L.map(x => [cuando(x), sucesoTxt(x), x.n || '', (ptsSuceso(x) > 0 ? '+' : '') + ptsSuceso(x)].concat(hb.disc && hb.disc.on ? [numv(x.dis) ? sg(numv(x.dis)) : ''] : [])) })]);
}

/* what a score of Prevailing Loyalty means («Ejemplos de puntuaciones de Lealtad Predominante», p. 51), the crises of a low one
   («Relatos relacionados con la Lealtad Predominante», p. 55) and its effect on the covenant's productivity (−6 and +6) */
const NIVEL_TXT = {
  '-6': 'Los habitantes de la alianza son sumamente infelices, y el único motivo por el que siguen allí es por temor a ser represaliados. Se encuentran al borde de la rebelión, y si tienen la ocasión, relatarán a la nobleza y al clero el trato sufrido a manos de los magi. Si se da el caso, lo más seguro es que mencionen el uso de magia negra por su parte. El siervo o grog medio es una persona hosca y poco comunicativa que obedece a los magi solo bajo amenaza de violencia física. La productividad de la alianza (aquellos que tienen que ver con los ahorros e ingresos que dependen de los habitantes de la alianza; ver Sección 5: Riqueza y Pobreza) se reduce a la mitad debido a la deserciones y rebeliones del vulgo.',
  '-4': 'Aunque, en general, los habitantes de la alianza no están contentos trabajando para los magi, es una forma estable de empleo y con ella pueden satisfacer sus necesidades inmediatas, de forma que permanecen en la alianza por su propia conveniencia. No creen que sus amos les ayuden si se meten en líos y no se hacen ilusiones con respecto a su posición en la alianza.',
  '-2': 'Los habitantes de la alianza no están precisamente satisfechos con su suerte, aunque en la mayoría de las circunstancias no traicionarán a sus amos, a menos que les den unos buenos motivos para ello. El saber que la caída de la alianza conllevará la pérdida de su casa y sustento suele ser suficiente como para mantenerlos a raya. A este nivel, se siguen mostrando recelosos con respecto a los magi.',
  '0': 'Los habitantes de la alianza están relativamente satisfechos. Han acabado acostumbrándose al Don de sus amos, lo suficiente como para ignorar su rechazo social, al menos en lo fundamental, y los tratan como harían con los miembros de la aristocracia.',
  '2': 'Los habitantes de la alianza son extraordinariamente leales a sus amos. No desvelan sus secretos a los extraños y rechazan casi todos los sobornos para así evitar traicionarlos.',
  '4': 'Los habitantes de la alianza tratan a los magi como si fueran amigos leales, o los reverencian como buenos gobernantes; la mayoría de ellos les dispensa el mismo trato que a sus familiares más allegados. No traicionarán a la alianza, a menos que les sometan a una gran presión.',
  '6': 'Los habitantes de la alianza llevan el servicio hacia sus amos hasta el extremo; no sería la primera vez que uno de los grogs da la vida por uno de ellos. La productividad de la alianza se ve incrementada ya que sus habitantes desempeñan las tareas con entusiasmo. A este nivel de Lealtad Predominante, los magi de la alianza son vistos como dioses, y es probable que haya una gran cantidad de supersticiones y rituales asociados con el día a día en la alianza.'
};
const TXT_CRISIS = 'Una alianza con una puntuación de Lealtad Predominante de -3 o menos es propensa a pasar por crisis periódicas de lealtad, lo que creará relatos que obliguen a los personajes a arreglar sus relaciones. La mayoría de estas crisis serán menores: quizás un siervo descontento se confiese a un sacerdote con respecto a sus amos o eleve su queja al señor mundano de la localidad. La alianza podría perder habitantes cada año por su deserción, o vivir constantemente con malas cosechas y una baja productividad. De vez en cuando acontecerá una crisis de mayor gravedad, lo que acarreará un relato que los magi tendrán que abordar de inmediato; puede que el obispo decida investigar los rumores que ha escuchado, o que el señor del lugar decida liberar sus tierras de los brujos, por ejemplo. Por lo tanto, una Lealtad Predominante baja funciona como si fuera una Traba, y se puede resolver como tal, mediante relatos y eventos que sumen puntos de lealtad.';
// the book's example for a score: itself, or the nearest one towards 0 (the book gives the even ones, from −6 to +6)
const ejemploDe = p => { const c = Math.max(-6, Math.min(6, p)); return c % 2 ? c - Math.sign(c) : c; };
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
function vistaPuntuacion(pred) {
  const e = ejemploDe(pred);
  const kids = [h('p', { class: 'fh' }, [h('strong', { text: 'Lealtad Predominante ' + sg(pred) + (e !== pred ? ' (el ejemplo del libro más cercano es el de ' + sg(e) + ')' : '') + '. ' }), document.createTextNode(NIVEL_TXT[String(e)])])];
  if (pred <= -3) kids.push(h('p', { class: 'note warn', text: TXT_CRISIS }));
  return h('div', { class: 'leal-txt' }, kids);
}
// for the Finances sheet: what a −6 or a +6 does to the incomes that come from the inhabitants
const productividad = pred => (pred <= -6 ? 'Con la Lealtad Predominante en ' + sg(pred) + ', la productividad de la alianza (aquellos que tienen que ver con los ahorros e ingresos que dependen de los habitantes de la alianza) se reduce a la mitad debido a la deserciones y rebeliones del vulgo. La web no lo resta sola: cambia esas fuentes y esos ahorros a mano.'
  : pred >= 6 ? 'Con la Lealtad Predominante en ' + sg(pred) + ', la productividad de la alianza se ve incrementada ya que sus habitantes desempeñan las tareas con entusiasmo. El libro no dice cuánto: lo decide el narrador.' : '');

/* Prevailing Discipline («Lealtad Frente a Disciplina», p. 56), kept apart when the master wants it: what each event does to it, the
   specialists with their Leadership and other modifiers; its score as the loyalty's */
const TXT_DISCIPLINA = 'Algunas alianzas imponen estrictos sistemas disciplinarios para no preocuparse por la lealtad. Aunque las ejecuciones rigurosas de los castigos pueden conllevar la pérdida de puntos de lealtad, también conllevan un aumento de la disciplina en términos generales, ya que los habitantes de la alianza procurarán evitar cualquier tipo de castigo en el futuro. Por el contrario, los concilios demasiado indulgentes que colmen de dinero y bebida a sus habitantes, aunque les haga sentir más leales, mermarán su predisposición a llevar a cabo sus órdenes. Si lo ves necesario, la Disciplina Predominante se puede registrar de la misma forma que la Lealtad Predominante. Cada acción que normalmente afecte a los puntos de lealtad se tendrá que evaluar de acuerdo a los efectos que tenga tanto en la Lealtad como en la Disciplina, y aplicarse en cada caso. Para mantener la Disciplina Predominante los especialistas tienen que mantener el orden entre los habitantes de la alianza utilizando su Liderazgo, no su Habilidad de Profesión. Si la Disciplina Predominante se contabiliza por separado de la Lealtad Predominante, puede modificar las tiradas relacionadas con las obligaciones de los habitantes de la alianza. Por ejemplo, la Disciplina Predominante puede modificar la Atención de los grogs que están vigilando. Sin embargo, llevar los puntos de disciplina por separado de los puntos de lealtad es más complicado, por lo que solo debería realizarse cuando lealtad y disciplina difieran completamente.';
// esp: the specialists counted with Leadership ([{n, quien, pts, cuenta}])
function calcDisciplina(hb, esp) {
  const d = hb.disc || {};
  const filas = esp.map(x => [x.n, x.cuenta ? x.pts : 0, x.quien + ': Presencia ' + x.pre + ' + Liderazgo ' + x.hab + (x.cuenta ? '' : ' (no cuenta: una persona lleva dos tareas como mucho)')]);
  const suc = (hb.sucesos || []).filter(x => numv(x.dis));
  if (suc.length) filas.push(['Sucesos', suc.reduce((s, x) => s + numv(x.dis), 0), suc.length + (suc.length === 1 ? ' suceso' : ' sucesos')]);
  (d.otros || []).filter(o => String(o.n || '').trim() || numv(o.pts)).forEach(o => filas.push([o.n || 'Otro', numv(o.pts), '']));
  return { filas: filas, puntos: filas.reduce((s, r) => s + r[1], 0) };
}

export { calcDisciplina, TXT_DISCIPLINA, calcSucesos, editSucesos, filasSucesos, limpiaSucesos, productividad, ptsSuceso, vistaPuntuacion, vistaSucesos };
