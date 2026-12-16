/* Calculadoras de «Señores de Hombres» («Lords of Men»), grupo c (cap. VI «Manorial Fiefs» y cap. VII «The Peasantry», pp. 71-101):
   CALC[id de pestaña] = (t) => [nodos] (con calc() de tradiciones.js). Las cifras son las del libro; cada calculadora dice de qué página. */
import { h } from '../base.js';
import { calc, dec, linea } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });
const num = n => (Math.round(n * 100) / 100).toLocaleString('es-ES');
const ent = n => Math.max(0, Math.floor(Number(n) || 0));
/* peniques -> «2 libras 3 chelines 4 peniques» (1 libra mítica = 20 chelines = 240 peniques, p. 70) */
const mon = d => {
  d = Math.round(d);
  const l = Math.floor(d / 240), s = Math.floor((d % 240) / 12), p = d % 12, r = [];
  if (l) r.push(l + (l === 1 ? ' libra' : ' libras'));
  if (s) r.push(s + (s === 1 ? ' chelín' : ' chelines'));
  if (p || !r.length) r.push(p + (p === 1 ? ' penique' : ' peniques'));
  return r.join(' ');
};
const libras = l => mon(l * 240) + ' (' + num(l) + ' libras)';
const rango = (a, b, f) => (a === b ? f(a) : f(a) + ' a ' + f(b));
const nCasos = (n, u1, u2) => n + ' ' + (n === 1 ? u1 : u2);

/* repartir n entre porcentajes (resto mayor): [20, 30, 50] -> enteros que suman n */
function reparte(n, pct) {
  const ex = pct.map(p => n * p / 100), base = ex.map(Math.floor);
  let falta = n - base.reduce((a, b) => a + b, 0);
  ex.map((e, i) => [e - base[i], i]).sort((a, b) => b[0] - a[0]).forEach(x => { if (falta > 0) { base[x[1]]++; falta--; } });
  return base;
}

/* unidades de tierra de «How Big is a…?» (p. 72): [id, nombre, acres mínimo, acres máximo, renta al señor en libras (o null)] */
const TIERRA = [
  ['acre', 'Acre (4.840 yardas cuadradas)', 1, 1, null],
  ['cottar', 'Cottar (diez acres o menos)', 0, 10, null],
  ['bovate', 'Bovate (la mitad de una virgate)', 12, 16, null],
  ['virgate', 'Virgate (yardland o rood)', 24, 32, 1],
  ['hide', 'Hide', 120, 144, 4],
  ['manor', 'Manor (unos seiscientos acres, un tercio arriba o abajo)', 400, 800, 20]];

/* el calendario del año agrícola (cap. VII, pp. 98-101): por mes, lo que dice el texto, en resumen y con su página */
const MESES = [
  ['Enero', 'January', 99, ['Se celebra la vuelta al trabajo; en los climas fríos hay poco que hacer en los campos.', 'Carreras de arados; en Britania, grupos de jóvenes piden dinero para el arado y destrozan los corrales de quien se niega.'], ['La cría de cerdos y el primer parto de las ovejas (en Inglaterra el parto es en marzo; en climas más suaves, antes).']],
  ['Febrero', 'February', 99, ['Con el suelo algo blando se extiende sobre la tierra la paja sucia del invierno, para enterrarla con el arado.', 'Mediados de febrero: Purificación de la Virgen (Candelaria): procesión con velas y fiesta; adivinación de las brujas; hay que retirar el verde de Navidad antes de ese día.'], ['Empiezan los partos de las vacas; en manors cálidos con muchas ovejas se esquila a las ovejas para el parto de marzo.']],
  ['Marzo', 'March', 100, ['Se siembra el cultivo principal (requiere toda la mano de obra) y se rastrilla el campo.', 'Inicio de la Cuaresma: en algunas zonas, gran fiesta para gastar los alimentos prohibidos (huevos, mantequilla, leche); carreras y fútbol de masas.'], ['Partos de las ovejas poco antes de la siembra (en el pasto, más trabajo que en el establo).']],
  ['Abril', 'April', 100, ['Pascua: procesiones; los campesinos creen que los poderes Infernales son más fuertes entre el Viernes Santo y el Domingo de Pascua; la semana siguiente es de fiesta según la Iglesia (casi ningún señor lo acepta).', 'Hocktide (lunes y martes de la semana siguiente, en partes de Inglaterra).', 'Arado superficial del campo en barbecho para matar las malas hierbas.'], ['Se empieza a destetar (y a ordeñar); nacen los lechones (farrowing).']],
  ['Mayo', 'May', 101, ['Labores según la costumbre del manor: construcción, mantenimiento o guerra; captura de enjambres para hacer colmenas.', '1 de mayo (May Day): fuegos y bailes, se «trae el mayo»; las hogueras de Beltaine.', 'Rogation Days, cuarenta días después de Pascua: se recorren los lindes del pueblo.', 'Pentecostés (49 días después de Pascua), en mayo o junio: fiesta, baile y carreras de caballos.'], ['Se pasa el ganado entre dos hogueras de mayo contra las maldiciones de las brujas.']],
  ['Junio', 'June', 101, ['Segundo arado superficial del barbecho (da mala suerte arar antes de Midsummer, 24 de junio).', 'Víspera de San Juan (23-24 de junio): noche mística (helechos, hogueras para ahuyentar dragones).', 'Midsummer: empieza la siega del heno.'], ['Esquileo de las ovejas.']],
  ['Julio', 'July', 101, ['El último día de julio acaba, por tradición, la siega del heno; en agosto se pasa a la cosecha.', 'Las mujeres cosechan, preparan e hilan lino; los hombres escardan los campos.', 'A final de mes se reabre la pradera al ganado.'], []],
  ['Agosto', 'August and September', 98, ['Es la cosecha (agosto y septiembre): cada siervo debe servicio extra al señor; los libres supervisan a los jornaleros.', 'Después, los pobres espigan; luego el ganado pasta en el rastrojo; el campesino lleva el diezmo a la Iglesia y la renta al señor.'], []],
  ['Septiembre', 'August and September', 98, ['La cosecha debe estar terminada para Michaelmas (29 de septiembre): día de cuentas de los impuestos del manor; el reeve rinde cuentas y es reemplazado o confirmado; empieza el año administrativo.', 'Después de Michaelmas, en muchos manors los cerdos deben llevar anillos en el hocico.'], ['El ganado vacuno se cría en septiembre (para parir al acabar el invierno).']],
  ['Octubre', 'October', 99, ['Tercer arado, más hondo, del barbecho; se prepara el invierno: leña, reparaciones, trabajos de artesanía y el trillado.', 'Termina con la Víspera de Todos los Santos (Hallowe’en), cuando se cree que caminan los muertos.'], ['Las ovejas se cubren en octubre (para parir tras lo peor del invierno).']],
  ['Noviembre', 'November', 99, ['Martinmas (11 de noviembre), la Fiesta del Arador, con banquete.', 'Matanza anual de las bestias que no se quieren alimentar en invierno (a veces desde Michaelmas).', 'Los campesinos libres pagan a la Iglesia el church-scot (noviembre, p. 90).'], ['Las vacas casi nunca se matan si aún pueden parir; los bueyes de más de seis años a menudo sí; las ovejas solo por falta de forraje, mala salud o ocasiones especiales.']],
  ['Diciembre', 'December', 99, ['La Navidad suele marcar el fin del trabajo de campo (salvo extender estiércol o cal agrícola) hasta enero; se hace artesanía y reparaciones.', 'Entre Navidad y la Epifanía, doce días de fiestas y oración; los señores reparten largueza y los campesinos deben sus respetos (usualmente aves de corral).'], []]];
const ORDEN_MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

/* los bloques de un mes en la pestaña (desde su subtítulo hasta el siguiente título) */
function delMes(t, titulo) {
  const B = t.bloques, i = B.findIndex(b => b.c === titulo);
  if (i < 0) return [];
  let j = i + 1;
  while (j < B.length && !B[j].c && !B[j].h) j++;
  return B.slice(i + 1, j);
}

const CALC = {
  'c-feudo': () => [
    calc('Conversor de unidades de tierra (p. 72, «How Big is a…?»)', [{ k: 'n', l: 'Cantidad', v: 1 }, { k: 'u', l: 'Unidad', op: TIERRA.map(x => [x[0], x[1]]), v: 'manor' }], v => {
      const u = TIERRA.find(x => x[0] === v.u), a0 = v.n * u[2], a1 = v.n * u[3], eq = [];
      TIERRA.filter(x => x[0] !== 'acre' && x[0] !== 'cottar' && x[0] !== v.u).forEach(x => {
        const c0 = a0 / x[3], c1 = a1 / x[2];
        eq.push(x[0].charAt(0).toUpperCase() + x[0].slice(1) + 's: ' + rango(Math.round(c0 * 100) / 100, Math.round(c1 * 100) / 100, num));
      });
      const renta = u[4] != null ? v.n * u[4] : null;
      return { base: null, lineas: [
        linea('Superficie:', rango(a0, a1, n => num(n) + (n === 1 ? ' acre' : ' acres'))),
        linea('En yardas cuadradas (1 acre = 4.840):', rango(a0 * 4840, a1 * 4840, n => n.toLocaleString('es-ES'))),
        linea('Lado de un acre cuadrado:', 'poco menos de setenta yardas (√4.840 = ' + dec(Math.sqrt(4840)) + ').'),
        linea('Equivale a:', eq.join('; ') + '.'),
        linea('Renta para el señor:', renta != null ? libras(renta) + (u[0] === 'virgate' ? ' (una familia de virgater vale al señor alrededor de una libra al año)' : u[0] === 'hide' ? ' (en dinero o bienes)' : ' (ingreso de un caballero con un manor típico)') + '.' : 'el libro no da una cifra para esta unidad.')] };
    }, 'Un acre es lo que ara una persona con un buey en un día; una virgate, lo que ara una yunta de dos bueyes (un cuarto o un sexto de una hide, entre 24 y 32 acres); una bovate es media virgate. Un cottar tiene diez acres o menos.'),
    calc('Aldea típica: familias y tierra (p. 72)', [{ k: 'f', l: 'Familias de la aldea', v: 60 }, { k: 'a', l: 'Años transcurridos', v: 10 }], v => {
      const f = ent(v.f), [vg, bv, ct] = reparte(f, [20, 30, 50]), pers = f * 5;
      const a0 = vg * 24 + bv * 12, a1 = vg * 32 + bv * 16 + ct * 10, crece = Math.floor(ent(v.a) / 2) * 5;
      return { base: null, lineas: [
        linea('Población:', pers + ' personas (cinco por familia)' + (pers > 500 ? '. Las aldeas de más de quinientas personas casi no existen.' : '.')),
        linea('Con una virgate completa (20 %):', nCasos(vg, 'familia', 'familias') + '.'),
        linea('Con una bovate (30 %):', nCasos(bv, 'familia', 'familias') + '.'),
        linea('Cottars (50 %):', nCasos(ct, 'familia', 'familias') + '.'),
        linea('Tierra que ocupan:', 'entre ' + num(a0) + ' y ' + num(a1) + ' acres (virgate 24-32, bovate 12-16, cottar hasta 10).'),
        linea('Campesinos libres:', 'menos del diez por ciento de la población (menos de ' + num(pers * 0.1) + ' personas); no se cuentan los sirvientes sin tierra.'),
        linea('Tras ' + ent(v.a) + ' años:', num(pers + crece) + ' personas (la aldea gana cinco personas cada dos años).')] };
    }, 'Una aldea media tiene unas sesenta familias de cinco miembros y crece muy despacio. Solo un puñado de familias tienen más de una virgate.'),
    h('div', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: 'Señor de un pueblo en Inglaterra (p. 72)' }), (() => {
      const out = h('p', { 'aria-live': 'polite', text: 'Pulsa para tirar un dado de cien.' });
      return h('div', null, [out, h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => {
        const d = 1 + Math.floor(Math.random() * 100);
        out.textContent = 'Resultado ' + d + ': ' + (d <= 40 ? 'el pueblo tiene su tierra del rey (40 %).' : d <= 75 ? 'la tiene de un señor vecino (35 %).' : 'la tiene de la Iglesia (25 %).');
      } }, 'Tirar d100')), nota('En Inglaterra el 40 % de los pueblos tienen su tierra del rey, el 35 % de un señor vecino y el 25 % de la Iglesia; en el resto de Europa, la proporción del rey es mucho mayor.')]);
    })()])],

  'c-mesuage': () => [
    calc('El salón señorial (p. 74)', [{ k: 'l', l: 'Largo (pies)', v: 60 }, { k: 'a', l: 'Ancho (pies)', v: 30 }], v => ({ base: null, lineas: [
      linea('Superficie:', num(v.l * v.a) + ' pies cuadrados' + (v.l < 60 || v.l > 75 || v.a < 30 || v.a > 40 ? ' (fuera de lo habitual: el salón medio tiene de 60 a 75 pies de largo y de 30 a 40 de ancho).' : '.')),
      linea('Gran salón (tres cuartas partes):', num(v.l * v.a * 0.75) + ' pies cuadrados.'),
      linea('Cámara del señor (el resto):', num(v.l * v.a * 0.25) + ' pies cuadrados.'),
      linea('Hogar:', 'sobre el eje largo, a un tercio de la distancia desde uno de los muros cortos: a unos ' + dec(v.l / 3) + ' pies.')] }), 'Un salón medio es rectangular; el gran salón ocupa unas tres cuartas partes del espacio de una casa larga señorial básica y el resto es la cámara del señor.')],

  'c-tierras': () => [
    calc('Cosecha por acre y pan (pp. 75-76)', [{ k: 'w', l: 'Acres de cultivo de invierno', v: 10 }, { k: 's', l: 'Acres de cultivo de primavera', v: 10 }, { k: 'b', l: 'Fanegas (bushels) de trigo a convertir en pan', v: 8 }], v => {
      const sem = 2 * v.w + 4 * v.s, cos = 8 * v.w + 16 * v.s;
      return { base: null, lineas: [
        linea('Semilla:', num(sem) + ' fanegas (invierno 2 por acre, primavera 4 por acre).'),
        linea('Cosecha:', num(cos) + ' fanegas (invierno 8 por acre, primavera 16 de media).'),
        linea('Cosecha menos semilla:', num(cos - sem) + ' fanegas' + (sem ? ' (rinde ' + dec(cos / sem) + ' por cada fanega sembrada).' : '.')),
        linea('Trigo:', num(v.b) + ' fanegas pesan unas ' + num(v.b * 60) + ' libras y dan unas ' + num(v.b * 70) + ' libras de pan.')] };
    }, 'Una fanega mide volumen, no peso: la de trigo pesa unas sesenta libras y se convierte en setenta de pan. La avena, el grano que menos rinde, crece en tierra marginal.'),
    calc('Rebaños del manor (p. 76)', [{ k: 'r', l: 'Rebaño de ovejas del demesne', v: 600 }, { k: 'c', l: 'Cerdos de un aldeano soltados en el bosque', v: 30 }, { k: 'hd', l: 'Hides que pagan renta en ovejas', v: 1 }], v => ({ base: null, lineas: [
      linea('Ovejas en el manor:', num(v.r * 1.5) + ' (el señor tiene dos tercios, en su rebaño del demesne).'),
      linea('Ovejas de los campesinos:', num(v.r * 0.5) + ' (un tercio del total).'),
      linea('Cerdos a cargo del porquero:', num(v.r / 4) + ' (la cuarta parte del rebaño del señor).'),
      linea('Pannage de ' + v.c + ' cerdos:', 'de uno por cada diez a uno por cada seis: ' + num(v.c / 10) + ' a ' + num(v.c / 6) + ' cerdos.'),
      linea('Renta en ovejas por ' + v.hd + ' hide(s):', num(12 * v.hd) + ' ovejas al año (en algunas zonas; en otras, seis ovejas permitidas y un cordero al año).')] }),
    'Un rebaño medio del demesne es de seiscientas ovejas; en zonas muy boscosas, trescientas, y en marismas, más de mil. Trescientas ovejas las vigila un solo pastor.')],

  'c-derechos': () => [
    calc('Tallage proporcional a la tierra (p. 79)', [{ k: 'T', l: 'Importe total pedido (libras)', v: 20 }, { k: 'nv', l: 'Familias con una virgate', v: 12 }, { k: 'av', l: 'Acres de una virgate', v: 28 }, { k: 'nb', l: 'Familias con una bovate', v: 18 }, { k: 'ab', l: 'Acres de una bovate', v: 14 }, { k: 'nc', l: 'Familias cottar', v: 30 }, { k: 'ac', l: 'Acres de un cottar', v: 5 }], v => {
      const tot = v.nv * v.av + v.nb * v.ab + v.nc * v.ac, d = v.T * 240, x = tot ? d / tot : 0;
      return { base: null, lineas: [
        linea('Tierra de los villanos:', num(tot) + ' acres.'),
        linea('Por acre:', tot ? mon(x) + '.' : 'sin tierra no hay a quién cobrar.'),
        linea('Cada familia con virgate:', mon(x * v.av) + '.'), linea('Cada familia con bovate:', mon(x * v.ab) + '.'), linea('Cada familia cottar:', mon(x * v.ac) + '.')] };
    }, 'Cada villano responde de una cantidad proporcional a su tierra en el manor; los hombres libres no pagan tallage. La cantidad la fija el señor (no hay tope). Los acres por defecto son un ejemplo (puntos medios de 24-32, 12-16 y 0-10).')],

  'c-tribunal': () => [
    calc('Costes del tribunal señorial (p. 81)', [{ k: 'r', l: 'Comprobaciones contra el rollo (cuentan «un par de peniques»)', v: 1 }, { k: 'rm', l: 'De ellas, el rollo no respalda al villano', v: 0 }, { k: 'g', l: 'Pleitos oídos por el tribunal que gana', v: 0 }, { k: 'p', l: 'Pleitos oídos que pierde', v: 0 }], v => {
      const r = ent(v.r), rm = Math.min(r, ent(v.rm)), d = (r - rm) * 2 + rm * 4 + ent(v.g) * 12 + ent(v.p) * 24;
      return { base: null, lineas: [linea('Total:', mon(d) + ' (' + d + ' peniques).'), linea('Reglas:', 'comprobar contra el rollo, 2 peniques, el doble (4) si el rollo no respalda al villano; que el tribunal oiga un caso, un chelín (12 peniques), dos chelines (24) si el caso va en su contra.')] };
    }, 'Si los villanos se ponen de acuerdo por su cuenta antes de que lo sepa el bailiff, o fuera del tribunal, la multa es menor.'),
    calc('Libras, chelines y peniques (p. 70)', [{ k: 'l', l: 'Libras', v: 0 }, { k: 's', l: 'Chelines', v: 0 }, { k: 'd', l: 'Peniques', v: 0 }], v => {
      const d = v.l * 240 + v.s * 12 + v.d;
      return { base: null, lineas: [linea('Total:', mon(d) + '.'), linea('En peniques:', num(d) + '.'), linea('En chelines:', num(d / 12) + '.'), linea('En libras:', num(d / 240) + '.')] };
    }, 'Cada libra mítica se divide en 20 chelines o 240 peniques.')],

  'c-mejoras': () => [
    calc('Roturación (assarting) (p. 84)', [{ k: 'ac', l: 'Acres de bosque ligero a roturar', v: 30 }, { k: 'n', l: 'Trabajadores fuertes con herramientas, dedicados solo a eso', v: 5 }], v => {
      const m = v.n > 0 ? v.ac / v.n : 0;
      return { base: null, lineas: [linea('Duración:', v.n > 0 ? num(m) + ' meses (cada trabajador despeja un acre de bosque ligero al mes).' : 'hacen falta trabajadores.')] };
    }, 'Los villanos, con sus otras obligaciones, roturan mucho más despacio que un acre al mes.'),
    calc('Compra de tierras (p. 85)', [{ k: 'r', l: 'Ingreso anual de la tierra (libras)', v: 20 }], v => ({ base: null, lineas: [
      linea('Precio:', 'de treinta a cincuenta veces el ingreso anual: ' + libras(v.r * 30) + ' a ' + libras(v.r * 50) + '.')] }),
    'Puede bajar si el comprador deja al vendedor conservar derechos de la tierra o asume algunas de sus cargas; pagar al contado da mejor precio (las grandes ventas suelen pagarse a plazos durante años); y si el señor del vendedor debe autorizar la venta, suele pedir una parte, que sube el precio. El libro no da cifras para esos ajustes.')],

  'c-clases': () => [
    calc('Servicios de un villano (p. 89)', [{ k: 'ac', l: 'Acres que renta', v: 30 }, { k: 'dias', l: '«Días» de week work por semana (2 a 5)', v: 4 }], v => {
      const d = Math.max(0, Math.min(5, v.dias));
      return { base: null, lineas: [
        linea('Renta (tradicionalmente un penique por acre y año):', mon(v.ac) + ' (' + num(v.ac) + ' peniques) al año, o más.'),
        linea('Week works:', num(d) + ' «días» por semana, cada uno de la salida del sol al mediodía (media jornada); en 52 semanas, ' + num(d * 52) + '.'),
        linea('Comparación:', 'una familia de virgater vale al señor alrededor de una libra (240 peniques) al año entre servicios, multas, tasas y otras formas de utilidad (p. 72).')] };
    }, 'Muchos siervos trabajan cuatro o cinco «días»; en zonas de ovejas, tan solo dos, pagando más renta. Deben más week work o boon work en la cosecha (agosto y septiembre). Pueden pagar un censum anual para librarse un año del week work.'),
    calc('Desempleo fuera de siembra y cosecha (p. 88)', [{ k: 'n', l: 'Personas en edad de trabajar', v: 100 }], v => ({ base: null, lineas: [linea('Sin empleo:', 'alrededor de ' + num(v.n * 0.2) + ' personas (veinte por ciento).')] }), 'En la mayoría de las zonas agrícolas, durante una saga normal, y fuera de las estaciones de siembra y cosecha.')],

  'c-oficios': () => [
    calc('Salario de un oficial del manor (p. 91)', [{ k: 'o', l: 'Oficial', op: [['s1', 'Steward, hombre libre en un manor (media libra al año)'], ['s2', 'Steward mantenido como caballero (veinte libras al año)'], ['b1', 'Bailiff de los feudos más pequeños (diez chelines al año)'], ['b2', 'Bailiff de territorios grandes y difíciles (hasta seis libras al año)']], v: 's1' }, { k: 'n', l: 'Cuántos', v: 1 }], v => {
      const L = { s1: 0.5, s2: 20, b1: 0.5, b2: 6 }[v.o], tot = L * v.n;
      return { base: null, lineas: [linea('Cada uno:', libras(L) + ' al año.'), linea('Total:', libras(tot) + ' al año (' + num(tot / 20 * 100) + ' % del ingreso de un manor típico, veinte libras).')] };
    }, 'El steward cobra de media libra al año (hombre libre en un manor) a veinte libras (si se mantiene como caballero), o enormes concesiones de tierra si sirve a un rey. El bailiff, de unos diez chelines en el feudo más pequeño a seis libras. No hay cifra para el reeve ni el hayward salvo lo siguiente.'),
    calc('Reeve: sueldo y exención (p. 90)', [{ k: 'j', l: 'Pago a un jornalero (peniques)', v: 12 }, { k: 'n', l: 'Villanos importantes que pagan para no tener reeve', v: 8 }], v => ({ base: null, lineas: [
      linea('Sueldo del reeve:', 'por lo general el doble de lo que se paga a los demás jornaleros, ' + mon(v.j * 2) + ', durante todo el año y no solo en la cosecha.'),
      linea('Cuota para no tener reeve:', 'hasta un chelín por cabeza y año: ' + mon(v.n * 12) + ' entre ' + nCasos(v.n, 'villano', 'villanos') + '.')] }),
    'Además suele perdonársele toda o parte de la renta, se le excusan servicios, a veces se le da el uso de tierras y come a costa del señor.')],

  'c-vida': () => [
    calc('Casa de campesino (p. 91)', [{ k: 'b', l: 'Bays (módulos de 15 pies de lado; 1 a 5)', v: 2 }], v => {
      const b = Math.max(1, Math.min(5, ent(v.b) || 1));
      return { base: null, lineas: [linea('Tamaño:', '15 x ' + 15 * b + ' pies, ' + num(225 * b) + ' pies cuadrados.'), linea('Referencia:', 'la casa media tiene dos bays (450 pies cuadrados); un salón señorial de 60 x 30 pies tiene 1.800.')] };
    }, 'El armazón, o bay, abarca unos quince pies cuadrados; las casas van de uno a cinco bays según la riqueza del constructor o la obligación del arrendatario.')],

  'c-pecados1': () => [
    calc('Diezmo y su reparto (p. 93)', [{ k: 'c', l: 'Cosecha total (fanegas)', v: 100 }, { k: 's', l: 'Semilla para el año siguiente (fanegas)', v: 25 }], v => {
      const d = v.c * 0.1, neto = v.c - v.s;
      return { base: null, lineas: [
        linea('Diezmo:', num(d) + ' fanegas (la décima parte de la cosecha).'),
        linea('Reparto por tradición:', 'un cuarto (' + num(d / 4) + ') al rector del manor, un cuarto al sostén del curate y otros sacerdotes, un cuarto al mantenimiento de la iglesia y un cuarto a alimentar a los pobres.'),
        linea('Sobre lo que queda tras la semilla:', neto > 0 ? num(d / neto * 100) + ' % de ' + num(neto) + ' fanegas (cálculo propio con tus cifras).' : 'no queda nada tras la semilla.'),
        linea('Según el libro:', 'el diezmo se lleva en la práctica el veinte por ciento de los ingresos de la mayoría de los campesinos, porque es el diez por ciento de la cosecha y no de lo que queda tras semilla, jornales e impuestos.')] };
    }, 'En gran parte de la Europa mítica la tierra media rinde menos de cuatro fanegas por cada una sembrada. Un campesino debe diezmo de todo lo que tiene valor.')],

  'c-manumision': () => [
    calc('Precio de la manumisión (p. 97)', [{ k: 'n', l: 'Siervos a liberar (cada uno, él y sus descendientes)', v: 1 },
      { k: 'ing', l: 'Tierra inglesa (agricultura de demesne): sube', chk: true }, { k: 'fra', l: 'Tierra francesa (se prefiere alquilar a hombres libres): baja', chk: true },
      { k: 'paz', l: 'Tierra en paz: sube', chk: true }, { k: 'guerra', l: 'Tierra en guerra: baja', chk: true }, { k: 'camp', l: 'Justo antes de una gran campaña: baja muchísimo', chk: true }, { k: 'mano', l: 'La mano de obra es barata: baja', chk: true },
      { k: 'sac', l: 'Un chico empieza a estudiar para sacerdote (en lugar de comprar la libertad)', chk: true }], v => {
      const sube = (v.ing ? 1 : 0) + (v.paz ? 1 : 0), baja = (v.fra ? 1 : 0) + (v.guerra ? 1 : 0) + (v.camp ? 2 : 0) + (v.mano ? 1 : 0), L = v.n;
      const lin = [];
      if (v.sac) lin.push(linea('Multa del padre:', 'diez chelines (' + mon(120) + ') y la obligación de decir misas por el alma del señor con regularidad; si el hijo deja de ser sacerdote (por ejemplo, por escándalo), en algunas zonas vuelve a ser siervo.'));
      lin.push(linea('Precio de la libertad:', 'entre seis y diez libras por siervo (' + libras(6 * L) + ' a ' + libras(10 * L) + ').'));
      lin.push(linea('Orientación:', sube === baja ? 'sin inclinación clara dentro de la horquilla.' : sube > baja ? 'más bien en la parte alta de la horquilla (' + sube + ' factores al alza, ' + baja + ' a la baja).' : 'más bien en la parte baja de la horquilla o por debajo (' + sube + ' factores al alza, ' + baja + ' a la baja).'));
      return { base: null, lineas: lin };
    }, 'Regla del libro: un personaje jugador puede comprar la libertad, para él y sus descendientes, por entre seis y diez libras. El precio es el que quiera el señor; la orientación es solo una ayuda para el narrador (el libro no da una fórmula). Si el señor lo sube demasiado, muchos campesinos alquilan más tierra en su lugar.')],

  'c-ano': t => [
    calc('Calendario agrícola por mes (pp. 98-101)', [{ k: 'm', l: 'Mes', op: ORDEN_MES.map(m => [m, m]), v: 'Enero' }], v => {
      const m = MESES.find(x => x[0] === v.m), B = delMes(t, m[1]), seeds = B.filter(b => b.caja != null).map(b => b.caja);
      return { base: null, lineas: [
        linea('Tareas y fiestas (resumen, p. ' + m[2] + '):', ''), h('ul', { class: 'ef-list' }, m[3].map(x => h('li', { text: x }))),
        m[4].length ? linea('Ganado y cría:', m[4].join(' ')) : null,
        seeds.length ? linea('Semillas de historia de este mes (en el texto de abajo):', seeds.join('; ') + '.') : null,
        v.m === 'Agosto' || v.m === 'Septiembre' ? nota('El libro trata agosto y septiembre en un solo apartado, «August and September».') : null,
        h('details', null, [h('summary', null, h('b', { text: 'Texto del libro de este mes (en inglés)' })), ...B.filter(b => b.p != null && typeof b.p === 'string').map(b => h('p', { text: b.p }))])].filter(Boolean) };
    }, 'El año administrativo empieza el 29 de septiembre. Las estaciones del libro: el invierno va del 29 de septiembre a Navidad; tras doce días de fiesta empieza la primavera, hasta Pascua; con la semana de fiestas de Pascua llega el verano, que acaba a primeros de agosto; el otoño dura hasta fin de septiembre. Elige el mes a mano: no se lee de la saga.'),
    calc('Henificación (p. 101)', [{ k: 'ac', l: 'Acres de pradera a segar', v: 40 }, { k: 'n', l: 'Jornaleros', v: 5 }], v => ({ base: null, lineas: [
      linea('Duración:', v.n > 0 ? num(v.ac / v.n) + ' días de buen tiempo (cada jornalero siega un acre al día).' : 'hacen falta jornaleros.'),
      linea('Plazo por tradición:', 'de Midsummer (24 de junio) al último día de julio.')] }), 'Hay que hacer heno mientras brilla el sol: el heno cortado se deja secar horas, y si se apila húmedo se pudre y puede incendiarse.')],
};

export { CALC };
