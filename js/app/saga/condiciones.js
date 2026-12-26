/* «Virtudes, Defectos y condiciones» en la actividad de una estación (seasons.js, openXpEditor): una tarjeta por cada Virtud o Defecto del
   personaje que toca la actividad elegida, con qué hace, si ya está contado, si falta algo para aplicarlo (y qué, según lo que estudia) o por
   qué no cuenta ahora. El texto del libro sale literal del compendio.
   condiciones(o) devuelve los elementos (vacío si nada toca la actividad); o:
     pj, base      la ficha y su calc() sin esta estación
     tipo          la actividad; aventura: true si la experiencia sale de una aventura
     tema          el Arte o la Habilidad que sube ('' si aún no se sabe); libro: el de la biblioteca, o null
     presente      si se ha confirmado que estudia en presencia del Arte; alPresente(v): al confirmarlo o quitarlo
     practica      qué practica ('hechizo'…) */
import { artOf, h } from '../base.js';
import { tkey } from './state.js';
import { habLevel, multNum, multPx, multTxt, traitLevel } from './rules.js';
import { vdEntry } from '../creation/rules.js';

/* «Ejemplos de Bono de Estudio» (libro básico, pág. 74), literal: [puntuación del Arte, [[ejemplo, Arte]]] */
const PRESENCIA = [
  [0, [['Una vela', 'Ignem'], ['un aura mágica', 'Vim'], ['un insecto moribundo', 'Perdo']]],
  [5, [['Un estanque', 'Aquam'], ['un cuadro', 'Imaginem'], ['una oruga y una mariposa', 'Muto']]],
  [10, [['Un lugar con brisa a cielo abierto', 'Auram'], ['un animal vivo del tamaño de al menos un gato', 'Animal'], ['media docena de plantas en diferentes etapas de su desarrollo', 'Creo']]],
  [15, [['Un área de roca desnuda como la ladera de una montaña', 'Terram'], ['un cadáver humano para diseccionar', 'Corpus'], ['al menos doce libros de diferentes materias mundanas', 'Imaginem']]],
  [20, [['En un bosque', 'Herbam'], ['en una reunión de estudiantes', 'Mentem'], ['en un tribunal de justicia', 'Rego']]],
  [25, [['En un barco sobre una gran superficie de agua', 'Aquam'], ['en una poderosa (6 o más) aura mágica', 'Vim'], ['en un hospital lleno de gente muriendo a causa de la Peste', 'Perdo']]],
  [30, [['En medio de un gran incendio', 'Ignem'], ['en un edificio recubierto con una elaborada decoración muy variada y donde suena música constantemente', 'Imaginem'], ['en la presencia de un cambiaformas mágico cuyas transformaciones puedas controlar', 'Muto']]],
  [35, [['Volando en medio de un huracán', 'Auram'], ['mientras diseccionas varios animales mágicos', 'Animal'], ['mientras permaneces rodeado de aparatos de observación que te muestran cada detalle del país en kilómetros a la redonda', 'Intellego']]]
];
/* los ejemplos de la mesa para lo que el libro deja sin ejemplo: { Arte: { puntuación: ejemplo } } */
const PRESENCIA_MESA = {
  Creo: { 0: 'Una semilla recién germinada', 5: 'Un nido con huevos a punto de eclosionar', 15: 'Un animal pariendo', 20: 'Un taller donde varios artesanos crean obras sin parar', 25: 'Una casa de partos donde nacen niños cada día', 30: 'Las obras de una gran catedral, con cientos de artesanos', 35: 'Un lugar mágico donde la vida brota ante tus ojos' },
  Intellego: { 0: 'Una lente o un espejo pequeño', 5: 'Una balanza y varias reglas de medir', 10: 'Un astrolabio, bajo un cielo despejado', 15: 'Lo alto de una torre que domina la comarca', 20: 'Un observatorio con instrumentos de gran precisión', 25: 'Un archivo con los registros de todo un reino', 30: 'Una cumbre desde la que se ven varias regiones, con instrumentos mágicos de observación' },
  Muto: { 0: 'Un trozo de hielo derritiéndose', 10: 'Una fragua donde se funde y se moldea metal', 15: 'Un taller de alquimia en pleno trabajo', 20: 'Una cueva donde las gotas se convierten en piedra', 25: 'Un lugar mágico que cambia de aspecto cada día', 35: 'Un paraje mágico donde todo se transforma sin cesar' },
  Perdo: { 5: 'Fruta pudriéndose', 10: 'El cadáver de un animal en descomposición', 15: 'Un edificio en ruinas que se desmorona', 20: 'Un matadero en plena faena', 30: 'Un campo de batalla durante el combate', 35: 'Una ciudad mientras es arrasada' },
  Rego: { 0: 'Una marioneta o un nudo corredizo', 5: 'Un perro bien adiestrado que obedece', 10: 'Un molino en marcha', 15: 'Un taller con un maestro y sus aprendices', 25: 'La corte de un gran señor mientras gobierna', 30: 'El mando de un ejército en campaña', 35: 'La corte de un rey mágico al que todos obedecen por su poder' },
  Animal: { 0: 'Una pluma, un hueso o un trozo de cuero', 5: 'Un ratón o un pájaro enjaulado', 15: 'Un establo con varios caballos o bueyes', 20: 'Un gran rebaño o una manada', 25: 'Un bosque lleno de fieras salvajes', 30: 'En presencia de un animal mágico vivo' },
  Aquam: { 0: 'Un vaso de agua', 10: 'Un arroyo', 15: 'Un río caudaloso', 20: 'La orilla de un gran lago o del mar', 30: 'En un barco durante una tempestad', 35: 'En el fondo del mar' },
  Auram: { 0: 'Un abanico o un fuelle', 5: 'Una ventana abierta con corriente', 15: 'Una colina azotada por el viento', 20: 'La cima de una montaña, entre las nubes', 25: 'A cielo abierto durante una tormenta', 30: 'En una cumbre, entre rayos y vendavales' },
  Corpus: { 0: 'Un mechón de pelo o un diente', 5: 'Un hueso humano', 10: 'Un esqueleto humano completo', 20: 'Una enfermería con varios pacientes', 25: 'Un hospital grande, con enfermos y cadáveres que diseccionar', 30: 'El hospital de un ejército después de una batalla', 35: 'Mientras diseccionas varios cuerpos humanos alterados por la magia' },
  Herbam: { 0: 'Frente a un objeto de madera', 5: 'Frente a una planta viva', 10: 'A la sombra de un árbol', 15: 'Un huerto o una arboleda', 25: 'En lo profundo de un bosque inmenso y antiguo', 30: 'Un bosque mágico', 35: 'El corazón de un bosque mágico, junto a un árbol vivo y consciente' },
  Ignem: { 5: 'Una chimenea encendida', 10: 'Una gran hoguera', 15: 'Una fragua a pleno rendimiento', 20: 'Un horno de fundición', 25: 'Una casa en llamas', 35: 'Al borde del cráter de un volcán en erupción' },
  Imaginem: { 0: 'Un dibujo sencillo o una campanilla', 10: 'Una sala con espejos y vidrieras de colores', 20: 'Una iglesia ricamente decorada, con coro e incienso', 25: 'Una gran feria, llena de colores, música y olores', 35: 'Un palacio de las hadas donde las ilusiones cambian sin cesar' },
  Mentem: { 0: 'Una carta personal', 5: 'Una persona con quien conversar', 10: 'Un debate entre dos eruditos', 15: 'Una clase o un sermón ante un público atento', 25: 'Una gran universidad en pleno curso', 30: 'Una multitud movida por una misma pasión', 35: 'En contacto directo con la mente de varios espíritus' },
  Terram: { 0: 'Un puñado de tierra o un guijarro', 5: 'Un bloque de piedra sin tallar', 10: 'Una colección de metales, piedras y gemas', 20: 'Una cantera o una cueva profunda', 25: 'Una mina en explotación, bajo tierra', 30: 'Lo más hondo de una gran red de cavernas', 35: 'Bajo tierra durante un terremoto' },
  Vim: { 5: 'Un aura mágica de 2', 10: 'Un aura mágica de 3', 15: 'Un aura mágica de 4', 20: 'Un aura mágica de 5', 30: 'Un aura mágica de 8', 35: 'Un aura mágica de 9 o más' }
};
const mayus = t => t[0].toUpperCase() + t.slice(1);
/* the scale of one Art: [[score, example, true if it is the table's own and not the book's]] */
const escala = arte => PRESENCIA.map(([n, L]) => { const x = L.find(y => y[1] === arte), m = (PRESENCIA_MESA[arte] || {})[n]; return [n, x ? mayus(x[0]) : m, !x]; });
const LEER_TXT = 'No puedes estudiar de un libro a menos que domines la lengua en la que está escrito de manera fluida (con una puntuación de 4 o más) y obviamente puedas leerla (lo que requiere tener alguna puntuación en Artes Liberales).';

const esTexto = t => /^Estudio: (summa|tractatus|textos)$/.test(t || '');
const ESTADOS = { falta: ['Depende de ti', 'warn'], mano: ['Aplícalo tú', 'warn'], si: ['Aplicado', 'ok'], no: ['No cuenta ahora', ''] };
const ORDEN = ['falta', 'mano', 'si', 'no'];
const p = t => h('p', { text: t });

/* what the environment has to be, for the Art studied and its score: what it asks for and the whole scale of that Art */
function entorno(arte, lv) {
  const E = escala(arte), fila = E.filter(x => x[0] <= lv).pop() || E[0], txt = 'Con ' + arte + ' a ' + lv + ', como mínimo: «' + fila[1] + '».';
  return [h('p', { class: 'cd-pide' }, [h('b', { text: 'Qué necesitas: ' }), 'estudiar en presencia de ' + arte + '. ' + txt]),
    h('div', { class: 'cd-tabla' }, [h('table', {}, [h('thead', {}, h('tr', {}, [h('th', { text: arte }), h('th', { text: 'Presencia mínima' })])),
      h('tbody', {}, E.map(x => h('tr', { class: x === fila ? 'on' : null }, [h('td', { text: String(x[0]) }),
        h('td', {}, [x[1], h('small', { text: x[2] ? ' · de la mesa' : ' · libro básico, pág. 74' }), x === fila ? h('small', { class: 'vtag', text: 'Tu puntuación: ' + lv }) : null])])))]),
      h('p', { class: 'fh', text: '«De la mesa»: ejemplos de vuestra partida para lo que el libro deja sin ejemplo.' })])];
}

function condiciones(o) {
  const { pj, base } = o, t = o.tipo || '', tema = String(o.tema || '').trim(), arte = artOf(tema), lv = tema ? traitLevel(base, tema).lv : 0, L = [];
  const texto = esTexto(t), vis = t === 'Estudio: vis', clase = /^(Aprender|Enseñanza)$/.test(t);
  const todas = (pj.virtudes || []).map(x => [x, 'virtud']).concat((pj.defectos || []).map(x => [x, 'defecto'])).filter(([x]) => x && typeof x === 'object');
  const con = re => todas.filter(([x]) => re.test(tkey(x.n || '')) || re.test(tkey(x.en || '')));
  // one card: the virtue, its state, what it does, and what is needed (elements)
  const pon = (v, estado, efecto, cuerpo) => {
    const [x, cl] = v, e = vdEntry(x, cl);
    L.push({ estado: estado, n: String(x.n || x.en) + (x.obj ? ' (' + x.obj + ')' : ''), clase: cl === 'virtud' ? 'Virtud' : 'Defecto', efecto: efecto, cuerpo: [].concat(cuerpo || []).filter(Boolean), libro: e && e.desc ? e.desc : '', pag: e ? e.pag : '' });
  };
  const una = (re, f) => { const v = con(re)[0]; if (v) f(v); };
  const sinTema = vis ? 'Elige el Arte que estudia para saber qué necesitas.' : 'Elige el libro para saber qué necesitas.';
  const soloArtes = 'Solo sirve al estudiar un Arte, y ' + tema + ' es una Habilidad.';

  if (texto || vis) {
    let tabla = false;
    const pres = (v, estado, efecto, si, no) => {
      if (!tema) { pon(v, 'falta', efecto, p(sinTema)); return; }
      if (!arte) { pon(v, 'no', efecto, p(soloArtes)); return; }
      const b = h('button', { type: 'button', class: 'btn' + (o.presente ? ' ghost' : ''), 'aria-pressed': o.presente ? 'true' : 'false', 'data-cd': 'presente', onclick: () => o.alPresente(!o.presente) }, o.presente ? no : si);
      pon(v, o.presente ? 'si' : estado, efecto, (tabla ? [p('Pide el mismo entorno que la anterior: al confirmarlo valen las dos.')] : entorno(arte, lv)).concat(tabla ? [] : h('div', { class: 'actions' }, b)));
      tabla = true;
    };
    una(/^(requerimientos-de-estudio|study-requirement)$/, v => pres(v, 'falta', 'Sin ese entorno no puede estudiar ' + (arte || 'un Arte') + (vis ? ' con vis.' : ' con un libro.'), 'Sí, estudia en ese entorno', 'Ya no estudia en ese entorno'));
    una(/^(bono-de-estudio|study-bonus)$/, v => pres(v, 'falta', vis ? '+2 a la tirada del dado.' : '+2 a la Calidad del libro.', 'Sí, estudia en ese entorno: aplicar +2', 'Quitar el +2'));
  }
  if (texto) {
    una(/^(lector-perceptivo|book-learner)$/, v => pon(v, 'si', '+3 a la Calidad del libro. Sin condiciones: ya está sumado.'));
    una(/^(estudiante-mediocre|poor-student)$/, v => pon(v, 'si', '−3 al total del libro, que nunca baja de 1. Ya está restado.'));
    const b = o.libro, idi = b && String(b.idioma || '').trim(), k = idi ? tkey(idi) : '';
    if (b) {
      const len = idi ? base.hab.filter(x => k.includes(tkey(x.n)) || tkey(x.n).includes(k)).map(x => [x.n, habLevel(base, x.n)]).sort((x, y) => y[1] - x[1])[0] : null, al = habLevel(base, 'Artes Liberales');
      const okL = !!len && len[1] >= 4, okA = al >= 1, li = (ok, tx) => h('li', { class: ok === null ? null : ok ? 'ok' : 'mal' }, tx);
      L.push({ estado: idi && okL && okA ? 'si' : 'falta', etq: idi && okL && okA ? 'Lo cumple' : idi ? 'No lo cumple' : 'Compruébalo', n: 'Leer el libro', clase: 'Requisito', efecto: 'Hace falta dominar su idioma y saber leer.', libro: LEER_TXT, pag: 'ArM 246',
        cuerpo: [h('ul', { class: 'cd-req' }, [idi ? li(okL, idi + ' a 4 o más: ' + (len ? 'tiene ' + len[1] : 'no lo tiene') + '.') : li(null, 'Su idioma a 4 o más: el libro no lo tiene apuntado en la biblioteca.'), li(okA, 'Artes Liberales a 1 o más: ' + (al ? 'tiene ' + al : 'no la tiene') + '.')])] });
    }
  }
  if (vis) {
    una(/^(experimentador|free-study)$/, v => pon(v, 'si', '+3 a la tirada al estudiar vis. Sin condiciones: ya está sumado.'));
    una(/^(obtuso|unimaginative-learner)$/, v => pon(v, 'si', '−3 a la tirada al estudiar vis. Ya está restado.'));
    una(/^(despilfarrador-de-vis|waster-of-vis)$/, v => pon(v, 'si', 'Gasta un tercio más de peones (redondeando hacia arriba). Ya está contado en los peones que se gastan.'));
  }
  if (clase) {
    una(/^(estudiante-competente|apt-student)$/, v => pon(v, 'si', '+5 al Total de Avance cuando le enseñan un Arte o una Habilidad. Ya está sumado en la clase elegida; aprender hechizos no cuenta.'));
    una(/^(estudiante-mediocre|poor-student)$/, v => pon(v, 'si', '−3 al Total de Avance cuando le enseñan, que nunca baja de 1. Ya está restado en la clase elegida.'));
  }
  if (t === 'Enseñar') una(/^(pedagogo|good-teacher)$/, v => pon(v, 'si', '+5 al Total de Avance de sus alumnos: lo ganan ellos, y ya se suma en su estación.'));
  if (t === 'Escribir un libro') una(/^(pedagogo|good-teacher)$/, v => pon(v, 'si', '+3 a la Calidad del libro que escribe. Ya está sumado.'));
  if (/^Laboratorio: aprender/.test(t)) {
    const q = 'Solo cuenta si el texto es de otro magus; con los suyos, no. Se aplica solo según el texto elegido.';
    una(/^(estudiante-aplicado|adept-laboratory-student)$/, v => pon(v, 'si', '+6 al Total de Laboratorio con textos de laboratorio ajenos.', p(q)));
    una(/^(mal-estudiante|weak-scholar)$/, v => pon(v, 'si', '−6 al Total de Laboratorio con textos de laboratorio ajenos.', p(q)));
  }
  if (t === 'Práctica' || o.aventura) {
    una(/^((estudio|estudiante)-independiente|independent-study)$/, v => pon(v, 'si', (o.aventura ? '+3 px por la aventura' : '+2 px por la Práctica') + ', en una fila aparte del reparto (puedes cambiarle el rasgo).'));
    if (!o.aventura) una(/^(sin-dominio-de-la-magia|loose-magic)$/, v => (o.practica === 'hechizo' ? pon(v, 'mano', 'Dominar un hechizo le da la mitad de los PX.', p('La web no lo resta sola: pon la mitad en el reparto.'))
      : pon(v, 'no', 'Dominar un hechizo le da la mitad de los PX.', p('Solo cuenta si practica para dominar un hechizo.'))));
  }
  if (texto || vis || clase) una(/^(estudio-polivalente|secondary-insight)$/, v => {
    const ef = 'Al estudiar una Técnica, 1 px en otras cuatro Formas; al estudiar una Forma, 1 px en dos Técnicas.';
    if (tema && !arte) pon(v, 'no', ef, p(soloArtes)); else pon(v, 'mano', ef, p('La web todavía no añade estos PX de más: acuérdalo con el narrador.'));
  });
  // Affinity and Lingüista: they count with what they are for
  const sube = texto || vis || clase || o.aventura || /^(Práctica|Exposición|Entrenamiento)$/.test(t) || /^Laboratorio/.test(t);
  if (sube && tema) {
    const m = multPx(base.fx, tema), ya = 'Los PX de ' + tema + ' se multiplican: ' + multTxt(m) + ' ' + multNum(m) + '. Ya está contado en el reparto.';
    con(/^(afinidad|affinity)(-|$)/).forEach(v => {
      const de = String(v[0].obj || (/\bcon\s+\(?([^()]+)\)?$/i.exec(v[0].n || '') || [])[1] || '').trim(), igual = de && (artOf(de) || tkey(de)) === (arte || tkey(tema));
      if (igual && m > 1) pon(v, 'si', ya); else pon(v, 'no', 'Multiplica los PX de ' + (de || 'su Arte o Habilidad') + ' ' + multNum(1.5) + '.', p('Ahora los PX van a ' + tema + '.'));
    });
    una(/^(linguista|linguist)$/, v => { if (/Lingüista/.test(multTxt(m))) pon(v, 'si', ya); else pon(v, 'no', 'Multiplica los PX de los idiomas ' + multNum(1.25) + '.', p('Ahora los PX van a ' + tema + ', que no es un idioma.')); });
  }
  if (sube) {
    una(/^(maestro-de-nada|master-of-none)$/, v => pon(v, 'mano', 'No puede poner PX en algo a lo que ya se los haya puesto este año.', p('Compruébalo en sus otras estaciones del año: la web no lo impide.')));
    if (!clase && t !== 'Entrenamiento') una(/^(aprendizaje-restringido|restricted-learning)$/, v => pon(v, 'mano', 'Por su cuenta solo puede subir las cinco Habilidades que eligió al crearse.', p('Para cualquier otra necesita un maestro o un entrenador: la web no lo impide.')));
  }
  if (!L.length) return [];
  L.sort((a, b) => ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado));
  return [h('h3', { class: 'cd-h', text: 'Virtudes, Defectos y condiciones' })].concat(L.map(c => h('section', { class: 'cd cd-' + c.estado }, [
    h('div', { class: 'cd-t' }, [h('b', { text: c.n }), h('small', { text: c.clase }), h('span', { class: 'vtag ' + ESTADOS[c.estado][1], text: c.etq || ESTADOS[c.estado][0] })]),
    h('p', { class: 'cd-ef', text: c.efecto })].concat(c.cuerpo, c.libro ? h('details', {}, [h('summary', { text: 'Lo que dice el libro' + (c.pag ? ' (' + c.pag + ')' : '') }), h('p', { class: 'cd-lib', text: c.libro })]) : []))));
}

export { condiciones, entorno, PRESENCIA };
