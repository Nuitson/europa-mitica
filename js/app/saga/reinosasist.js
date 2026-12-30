/* Reinos en la mesa (libro básico, cap. XII): «Reinos» en la página «Reglas» (librosreglas.js), con un personaje: regiones, Fe Verdadera y fuentes de vis.
   Las reglas están en reinosregla.js. */
import { h } from '../base.js';
import { S } from './state.js';
import { dbWrite, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { canWrite, numv } from './rules.js';
import { dadoEstres } from './envejecimiento.js';
import * as G from './reinosregla.js';
import { feDe } from './fe.js';
import { anotaTirada } from './registrotiradas.js';

const nota = t => h('p', { class: 'fh', text: t });
const salida = () => h('p', { class: 'note', 'aria-live': 'polite' });
function num(label, val, on, attrs) {
  const i = inp(val == null ? '' : String(val), v => on(v), Object.assign({ type: 'number', inputmode: 'numeric', style: 'width:5.5em', 'aria-label': label }, attrs || {}));
  return h('label', { class: 'fh' }, [label + ' ', i]);
}
const azar = n => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % n; };

function openReinos(pjId, panel) {
  const pj = pjId ? S.pj[pjId] : null, ctx = { id: pjId, pj: pj, can: !!pj && canWrite() };
  const PAN = [['reg', 'Regiones', pReg], ['fe', 'Fe Verdadera', pFe], ['vis', 'Fuentes de vis', pVis]];
  const area = h('div', { class: 'mg-panel' }), tabs = h('div', { class: 'cg-tools', role: 'group', 'aria-label': 'Reinos' });
  const show = k => { tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k ? 'true' : 'false')); area.replaceChildren((PAN.find(p => p[0] === k) || PAN[0])[2](ctx)); };
  PAN.forEach(p => tabs.appendChild(h('button', { type: 'button', class: 'seg', 'data-k': p[0], onclick: () => show(p[0]) }, p[1])));
  const pie = h('p', { class: 'fh', text: 'Texto de «Ars Magica» 5.ª edición, cap. XII «Reinos» (Atlas Games; edición española de Holocubierta), licencia CC BY-SA 4.0.' });
  const close = openModal('Reinos' + (pj ? ' · ' + pj.nombre : ''), [tabs, area, pie], [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
  show(PAN.some(p => p[0] === panel) ? panel : 'reg');
}

/* =================================================================== Regiones */
function pReg() {
  const root = h('div'), out = salida(), res = salida();
  const st = { actual: 0, objetivo: 1, mismo: true, hab: 0, per: 0 };
  function draw() {
    const df = G.dfAvistar(st.actual, st.objetivo, st.mismo);
    out.textContent = 'Factor de Dificultad para avistar el nivel ' + st.objetivo + ' de la regio: 5 + 2 × ' + (st.mismo ? 'la diferencia entre ' + st.actual + ' y ' + st.objetivo : 'la suma de las dos auras (' + st.actual + ' + ' + st.objetivo + ')') + ' = ' + df + '.';
  }
  const tira = h('button', { type: 'button', class: 'btn' }, 'Tirar para avistarla');
  tira.addEventListener('click', () => { const d = dadoEstres(), df = G.dfAvistar(st.actual, st.objetivo, st.mismo), t = d.v + st.per + st.hab; anotaTirada({ n: 'Avistar una regio', d: d, total: t, fd: df, exito: t >= df }); res.textContent = 'Dado ' + d.caras.map(x => x || 10).join(' → ') + ' + Percepción ' + st.per + ' + Habilidad ' + st.hab + ' = ' + t + ' contra ' + df + ': ' + (t >= df ? 'la avista, y puede guiar a cualquier número de personas a ese nivel.' : 'no la avista.'); });
  root.append(nota('A veces, en aquellos lugares sobrenaturales muy especiales, surgen tipos especiales de aura. Pueden existir dentro de grandes dominios o por sí mismas, y pueden ser de cualquier tipo. En latín se llaman “regiones” (en singular femenino “regio”, pronunciadas ambas con “g” sonora), que se traduce como “reinos”.'),
    nota('Las regiones están constituidas por auras de varios niveles, puestas una sobre otra en orden de poder creciente, y donde el nivel más bajo está conectado con el mundo. Para representar este fenómeno, imagina un edificio con muchas plantas. La planta baja es el nivel de la regio que está en contacto con lo mundano, mientras que las plantas superiores son los niveles superiores de la regio. Para subir tienes que utilizar las escaleras, y para ello tienes que saber dónde se encuentran o deambular hasta que des con ellas. Los pisos más altos tienen auras más altas, por lo que tendrán más características del reino de la regio.'),
    nota('Igual que todas las plantas de un edificio ocupan la misma superficie de terreno, todos los niveles de una regio ocupan la misma porción de espacio. Es perfectamente posible atravesar el nivel más bajo de una regio sin darse cuenta de que hay más niveles de lo que parece.'),
    nota('Las regiones tienen habitantes, igual que los demás lugares con auras sobrenaturales. Estos seres suelen agruparse en niveles específicos, aunque pueden atravesar los límites entre niveles libremente. Cuanto más arriba se llegue en una regio, más extraños y sobrenaturales serán sus habitantes.'),
    h('p', { class: 'fl', text: 'Entrar y Abandonar Regiones' }),
    nota('Cualquier personaje que cruce el límite de una regio se adentrará en un reino sobrenatural, desapareciendo del mundo. En la mayoría de las regiones se puede entrar de tres maneras: con un guía, de manera voluntaria o tras haberse perdido.'),
    nota('Cualquier nativo de una regio y que forme parte o sea afín a ese reino, puede guiar a tantos personajes como quiera a cualquier nivel de esa regio. Los magi están alineados con el reino Mágico, y si viven en una regio Mágica cuentan como nativos de esa regio.'),
    nota('Hay dos formas de entrar en una regio de forma voluntaria, y cada una, o ambas, pueden aplicarse a una regio en particular. La primera implica avistar la regio y entonces traspasar su límite. Para ello se necesita alguna habilidad sobrenatural. La Clarividencia permite a los personajes avistar cualquier regio, así como la Sensibilidad a la Magia. Sentir el Bien y el Mal permite al personaje avistar regiones Divinas e Infernales. Para avistar una regio, tira:'),
    nota('Tirada Para Avistar una Regio: Percepción + Habilidad (la que sea apropiada) + Dado de Estrés. Factor de Dificultad: 5 + (2 x la diferencia entre el nivel actual del aura y el nivel del aura que se intenta alcanzar)'),
    nota('Si estás en un aura distinta de la de la regio, suma las dos auras (el aura donde te encuentras y el aura del nivel de la regio que quieres avistar) para determinar el Factor de Dificultad. Por tanto, el Factor de Dificultad para avistar desde un aura Divina de nivel 3 una regio Mágica de nivel 5 será de 21, es decir, 5 + [2 x (3 + 5)] ; la diferencia entre estas dos auras es 8. El Factor de Dificultad se puede modificar enormemente en días particulares o por actividades concretas.'),
    nota('Cualquiera que vea el siguiente nivel de una regio podrá guiar a cualquier número de personas a dicho nivel.'),
    nota('La segunda forma de entrar implica seguir una senda o ritual en particular. A veces, con seguir el camino es suficiente, no siendo necesario hacer tiradas. En otros casos, las tiradas específicas para avistar una regio siguen siendo necesarias, y a menos que se siga la senda no se podrá tener éxito. El camino a seguir puede ser tan sencillo como rodear una colina siete veces (y hacerlo en sentido horario), o tan complejo como se quiera, por ejemplo que solo pueda ser accesible un día en particular o por un tipo de personas. Algunas regiones son casi imposibles de franquear.'),
    nota('Por último, si un personaje se pierde cerca del límite de una regio, puede entrar en ella de forma accidental. Tira como si quisieras entrar a la regio y el personaje no tuviera una Habilidad que se pudiera aplicar, dicha puntuación contaría simplemente como cero.'),
    nota('Hay regiones en las que para entrar tienes que ser guiado por un nativo, y otras en las que ni puedes ser guiado, ni puedes entrar de forma voluntaria, sino que tienes que perderte en ellas. Los nativos de una regio casi siempre pueden entrar y salir de ella, pero incluso en estos casos hay excepciones. La localización más segura para una alianza es una regio donde la gente no pueda entrar salvo con un guía, pero llegar a dicha regio nada más empezar es muy difícil. Al menos uno de estos métodos de entrada se tiene que aplicar a las regiones siempre que tengan algún impacto en el juego.'),
    h('div', { class: 'fld-row' }, [num('Aura donde estás', 0, v => { st.actual = Math.max(0, numv(v)); draw(); }), num('Nivel que quieres avistar', 1, v => { st.objetivo = Math.max(0, numv(v)); draw(); }),
      h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: true, onchange: ev => { st.mismo = ev.target.checked; draw(); } }), h('span', { text: 'Es el mismo tipo de aura' })]),
      num('Percepción', 0, v => { st.per = numv(v); }), num('Habilidad', 0, v => { st.hab = numv(v); }), tira]), out, res,
    nota('Los poderes sobrenaturales o los hechizos utilizados en un nivel de una regio se ven afectados, al igual que con las auras normales, según la tabla de Interacción de Reinos. Utiliza el valor del nivel del aura en la que te encuentres para modificar las tiradas de hechizos y habilidades sobrenaturales. Sin embargo, cualquier poder utilizado en una regio extraña hace que tires el doble de dados de pifia que tirarías normalmente.'),
    nota('Dos reinos podrían tener influencia sobre el mismo lugar. Cuando se da este caso, solo el más fuerte prevalece a la vez. Un cambio en las fuerzas relativas de los dos reinos puede hacer que un lugar pase de estar influenciado por uno a estarlo por el otro. Por ejemplo, un pueblo podría haberse construido en el mismo lugar que un antiguo túmulo feérico. Lo normal sería que el lugar tuviera un aura Divina (ya que los aldeanos son seguidores de la Iglesia). Sin embargo, por la noche (cuando el poder del Dominio mengua) o en los días de antiguas fiestas paganas, el aura Feérica se hace más poderosa y prevalece. A veces solo un pequeño lugar, como un sótano o una taberna, siente el toque de un poder diferente de aquel que le rodea.'));
  draw();
  return root;
}

/* =================================================================== Fe Verdadera */
function pFe(ctx) {
  const { pj } = ctx, root = h('div'), out = salida();
  if (!pj) { root.append(nota('Abre «Reinos» desde la ficha de un personaje para llevar sus Puntos de Fe.')); return root; }
  const { v: fe, porReliquia } = feDe(pj);
  let gastados = Math.max(0, numv(pj.feGastada));
  const dibuja = () => { out.textContent = fe ? 'Fe Verdadera ' + fe + (porReliquia ? ' (por una reliquia)' : '') + ': Resistencia Mágica ' + G.resistenciaFe(fe) + '. Puntos de Fe disponibles hoy: ' + G.feDisponible(fe, gastados) + ' de ' + fe + '. Cada uno suma +3 a una tirada, hasta ' + fe + ' a la vez, si se usa según la voluntad de Dios.' : 'Este personaje no tiene Puntos de Fe ni reliquia (se anotan en «Resistencia Mágica y Penetración»).'; };
  async function guarda(n, msg) {
    const patch = { feGastada: n };
    const ok = await dbWrite(() => S.db.doc('personajes/' + ctx.id).update(stamp(patch)), msg);
    if (ok) { localPut('pj', ctx.id, Object.assign({}, S.pj[ctx.id], patch)); Object.assign(pj, patch); gastados = n; dibuja(); } else toast('No se pudo guardar.');
  }
  const gasta = h('button', { type: 'button', class: 'btn', disabled: !ctx.can || !fe ? true : null }, 'Gastar un Punto de Fe'), amanece = h('button', { type: 'button', class: 'btn ghost', disabled: !ctx.can || !fe ? true : null }, 'Amanece: recuperar todos');
  gasta.addEventListener('click', () => { if (G.feDisponible(fe, gastados) < 1) { toast('No quedan Puntos de Fe hoy.'); return; } guarda(Math.min(gastados, fe) + 1, 'Punto de Fe gastado'); });
  amanece.addEventListener('click', () => guarda(0, 'Puntos de Fe recuperados'));
  root.append(nota('Solo aquellos que abandonen los objetivos mundanos por completo y se dediquen desinteresadamente a seguir una vida sagrada podrán beneficiarse de la Fe Verdadera. La Fe Verdadera se mide en Puntos de Fe, que representan la unión de las personas con Dios. Los que tienen Fe Verdadera pueden ser judíos, cristianos o musulmanes, y, al parecer, no tienen por qué ser fanáticos ni seguir a rajatabla todos los preceptos.'),
    nota('Los personajes con la Virtud Fe Verdadera empiezan la saga con un Punto de Fe. Los demás pueden conseguir un punto empleando al menos un año de servicio desinteresado a Dios, siempre que sus motivaciones sean puras. Aquellos únicamente preocupados por el reconocimiento, la reputación y el poder no ganan el Punto de Fe. Un personaje solo podrá ganar más Puntos de Fe a través de la completa devoción a Dios, y los perderá incluso si se desvía ligeramente del camino. Incluso las personas con un solo Punto de Fe son raras; alguien con cinco puntos o más es un santo y con toda probabilidad será canonizado tras su muerte. Pueden ser clérigos, aunque muchos son laicos extremadamente reverentes. La mayoría de los que tienen muchos Puntos de Fe los consiguen al final de sus vidas.'),
    nota('Los Puntos de Fe protegen de toda clase de poderes sobrenaturales. Un personaje con Fe Verdadera tiene una Resistencia Mágica igual a diez veces su número de Puntos de Fe.'),
    nota('Algunas reliquias sagradas tienen Puntos de Fe. Estas reliquias pueden proteger a los fieles sin Puntos de Fe. La puntuación de la reliquia funciona como la Fe Verdadera para aquellos que la lleven consigo, utilizando su valor como su número de Puntos de Fe. Solo te puedes proteger con una reliquia a la vez; los que intenten protegerse con muchas reliquias pierden la protección de todas ellas. Se puede confiar en una reliquia mientras llevas otras; el personaje consigue la protección de la reliquia en la que confíe. Un personaje con Fe Verdadera también consigue los beneficios de una reliquia.'),
    nota('La Fe Verdadera también es útil para aquellos que la poseen, bien por sí mismos o a través de una reliquia, cuando están siendo castigados duramente en el nombre de Dios. La Fe Verdadera se puede utilizar como la Confianza (ver página 28), siempre que su uso sea de acuerdo a la voluntad de Dios. La puntuación del personaje en Fe Verdadera actúa como su Puntuación de Confianza, y los Puntos de Fe pueden gastarse como los Puntos de Confianza. Los personajes recuperan todos sus Puntos de Fe cada amanecer, aunque podrían recuperarlos antes si Dios así lo quiere. Al gastar Puntos de Fe así, la Resistencia Mágica del personaje no se reduce. Un personaje con Fe Verdadera puede seguir utilizando sus Puntos de Confianza.'),
    out, h('div', { class: 'actions' }, [gasta, amanece]), nota('Los milagros son la intervención directa de Dios en el mundo. Como tales, pueden hacerlo todo, no pueden fallar y no se pueden resistir por ningún otro poder. Se pueden encontrar más cosas acerca de su papel en el juego en el capítulo de Europa Mítica, en la página 296.'));
  dibuja();
  return root;
}

/* =================================================================== Fuentes de vis */
function pVis() {
  const root = h('div'), lista = h('ul', { class: 'ef-list' });
  const gen = h('button', { type: 'button', class: 'btn' }, 'Generar una fuente de vis');
  gen.addEventListener('click', () => {
    const f = G.generaFuente(azar);
    lista.prepend(h('li', { text: f.que + ': vis de ' + f.arte + ', ' + (f.variable ? 'una cantidad variable cada año (de 1 a 10 peones)' : f.cantidad + (f.cantidad === 1 ? ' peón' : ' peones') + ' al año') + '. ' + f.recoleccion }));
  });
  root.append(nota('La vis en bruto (ver página 130) a menudo se puede encontrar en auras místicas. A veces está en los cuerpos de criaturas con puntuación de Poder, en ocasiones está en plantas o rocas, o incluso se puede encontrar en la brisa. Es frecuente que una vez se ha recolectado la vis, no se renueve por medios naturales. Sin embargo, a veces se puede recoger con seguridad un número de peones de vis de un lugar cada año. Estos lugares se conocen como «fuentes de vis», y se encuentran entre los recursos más importantes de las alianzas.'),
    nota('Una fuente de vis puede producir vis asociada con cualquier Arte, pero en general una única fuente de vis produce un único tipo de vis. Las fuentes de vis también pueden producir cualquier cantidad de vis, aunque aquellas que producen más de seis peones al año son raras. Algunas fuentes de vis producen un número variable de peones de vis cada año, normalmente entre uno y diez.'),
    nota('La vis producida por una fuente de vis tiene que ser recolectada. A veces es una tarea sencilla. La vis podría encontrarse en las tres bellotas de oro que produce un árbol, por lo que solo habría que recogerlas para obtenerla. Suele ser algo sencillo cuando puedes identificarla. La vis podría tener la forma de hojas ordinarias en un árbol, de forma que tendrías que saber cuáles de ellas son vis para cogerlas. Para terminar, podría ser necesario el uso de hechizos para recolectar la vis. Por ejemplo, la vis podría encontrarse en la brisa que sopla a través de las ramas de un árbol en el amanecer del solsticio de verano.'),
    h('div', { class: 'actions' }, [gen]), lista,
    h('p', { class: 'fl', text: 'Ejemplos del libro' }), h('ul', null, G.FUENTES.map(f => h('li', { text: f.n + ' (' + f.artes.join(', ') + ').' }))),
    h('p', { class: 'fl', text: 'Vis Contaminada' }),
    nota('La vis encontrada en auras que no son Mágicas puede estar manchada por el aura donde se originó. La vis Feérica suele ser segura para los magi, aunque a veces puede tener extraños efectos secundarios. Sin embargo, esta no suele distorsionar los hechizos o tener efectos nocivos para los magi que la utilicen.'),
    nota('La vis Divina pone nerviosos a la mayoría de los magi. Primero, porque al recolectarla es posible que se moleste a la Iglesia. Segundo, emplearla en la magia es algo así como un sacrilegio para muchos magi que prefieren no provocar un castigo Divino.'),
    nota('Todos los magi sensatos evitan la vis Infernal. Suele tornar cualquier logro en algo maligno, y a menudo corrompe la personalidad del magus mientras trabaja con ella. Como poco, utilizar vis Infernal duplica el número de dados de pifia cuando se lanzan hechizos, y obliga a tirar en la tabla de Resultados Extraordinarios cuando se utiliza en objetos encantados. Los magi deberán ser muy precavidos con los descubrimientos que hagan mientras trabajan con vis Infernal.'));
  return root;
}

export { openReinos };
