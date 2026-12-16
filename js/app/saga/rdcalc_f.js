/* Calculadoras de «Realms of Power: The Divine», grupo F (cap. 6 «Mythic Judaism», pp. 121-144): CALC[id de pestaña] = (tab) => [nodos].
   Las cifras y las listas salen de data/rd-f.json (el texto del libro, que hace herramientas/rd_f.py) y de las fórmulas explícitas del capítulo (con su página); donde una regla
   es del libro básico (ArM5), la nota lo dice. Lo único que no es del libro es la tabla de valores de las letras hebreas de la Gematría (los valores tradicionales: el libro
   no los da) y se marca como tal. «Realms of Power: The Divine» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { calc, dec, linea, tablaDe } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });
const sec = (titulo, hijos) => h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: titulo }), ...hijos]);
const fila = hijos => h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, hijos);
const sel = (etq, ops, v) => { const e = h('select', { 'aria-label': etq }, ops.map(o => h('option', { value: String(o[0]) }, o[1]))); if (v != null) e.value = String(v); return e; };

/* ---------- los datos: el texto del libro, ya montado */
let DATOS = null;
const datos = () => DATOS || (DATOS = fetch('data/rd-f.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));
/* una calculadora que necesita los datos: se pinta cuando llegan */
const conDatos = fn => {
  const c = h('div');
  c.append(nota('Cargando los datos del libro…'));
  datos().then(D => c.replaceChildren(...[].concat(fn(D)))).catch(() => c.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar data/rd-f.json.' })));
  return c;
};
const tab = (D, id) => D.sec.find(s => s.id === id);

/* estaciones para terminar un proyecto: cada estación acumula lo que el total supera al nivel (como en las demás calculadoras del laboratorio) */
function estac(total, nivel) {
  if (total < nivel) return 'no se puede: el total (' + total + ') no llega al nivel (' + nivel + ').';
  const p = total - nivel;
  if (!p) return 'no se puede: el total iguala el nivel, pero no lo supera, y no acumula puntos.';
  const n = Math.max(1, Math.ceil(nivel / p));
  return n + (n === 1 ? ' estación' : ' estaciones') + ' (' + p + ' puntos por estación, hasta ' + nivel + ').';
}

/* ---------- el calendario hebreo (p. 125) */
const MESES_J = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const ADAR2 = [3, 6, 8, 11, 14, 17, 19];          // años del ciclo de 19 con Adar II (p. 125)
const anioHebreo = (y, mes) => y + 3760 + (mes >= 9 ? 1 : 0);   // el año sube en Tishri (septiembre-octubre); 1 abr. 1220 = 26 Nisan 4980 (p. 125)
const cicloDe = a => ((a - 1) % 19) + 1;
const conAdar2 = y => ADAR2.includes(cicloDe(y + 3760));

/* ---------- la biblioteca judía (pp. 127-129): [libro, tipo, materia, nivel, calidad] */
const LIBROS = [
  ['The Torah', 'Summa', 'Theology: Judaism', 6, 8], ['The Torah', 'Summa', 'Judaic Lore', 4, 8], ['The Torah', 'Summa', 'Rabbinic Law', 4, 8],
  ['The Talmud', 'Summa', 'Judaic Lore', 6, 8], ['The Talmud', 'Summa', 'Theology: Judaism', 6, 8], ['The Talmud', 'Summa', 'Rabbinic Law', 6, 8], ['The Talmud', 'Tractatus', 'Canaan Lore', null, 5],
  ['The Nevi’im', 'Tractatus', 'Theology: Judaism', null, 8], ['The Nevi’im', 'Tractatus', 'Dream Interpretation', null, 8],
  ['The Ketuvim', 'Tractatus', 'Dream Interpretation', null, 8], ['The Ketuvim', 'Tractatus', 'Judaic Lore', null, 8], ['The Ketuvim', 'Tractatus', 'Rabbinic Law', null, 8],
  ['The Mishneh Torah', 'Summa', 'Rabbinic Law', 4, 9],
  ['Guide to the Perplexed', 'Summa', 'Philosophiae', 4, 9], ['Guide to the Perplexed', 'Summa', 'Theology: Judaism', 6, 9],
  ['Sefer Yetzirah', 'Summa', 'Kabbalah', 4, 6],
  ['Sefer ha-Bahir', 'Tractatus', 'Kabbalah', null, 8], ['Sefer ha-Bahir', 'Tractatus', 'Ceremony', null, 5],
  ['Sefer ha-Razim', 'Tractatus', 'Craft Amulets', null, 8], ['Sefer ha-Razim', 'Tractatus', 'Merkavah', null, 8], ['Sefer ha-Razim', 'Tractatus', 'Ceremony', null, 5], ['Sefer ha-Razim', 'Tractatus', 'Dominion Lore', null, 12],
  ['Sefer Raziel', 'Summa', 'Gematria', 4, 8], ['Sefer Raziel', 'Summa', 'Merkavah', 4, 8], ['Sefer Raziel', 'Summa', 'Intervention', 4, 8], ['Sefer Raziel', 'Summa', 'Transcendence', 4, 8],
  ['The Hechalot Texts', 'Tractatus', 'Merkavah or Summoning', null, 8],
  ['Sword of Moses', 'Summa', 'Infernal Lore', 5, 8],
  ['Sefer ha-Masa’ot', 'Summa', 'Mediterranean Lore', 4, 8]];
const REGLAS_LIBROS = {
  'The Torah': 'El Sefer Torah, hecho según el rito y la costumbre, es una reliquia con 1 Punto de Fe (p. 127).',
  'Guide to the Perplexed': 'Con Gematria 3 o más se estudia como Tractatus de Gematria de Calidad 8 (p. 127).',
  'Sefer Yetzirah': 'Solo quien lo ha estudiado puede intentar crear un golem (p. 128).',
  'Sefer ha-Razim': 'Los magos herméticos que lo leen para Craft Amulets acceden a los bonos de forma y material; un volumen incompleto da −1 al Total de estudio (p. 128).',
  'The Hechalot Texts': 'Estudiarlos en solitario da el Rasgo «Curious about the Infernal» a +1 (p. 128).',
  'Sword of Moses': 'Un trimestre de estudio sirve de fuente de insight para investigar la Magia antigua de la Nigromancia cananea (Ancient Magic, p. 30) (p. 128).',
  'Sefer ha-Masa’ot': 'Permite la especialidad «Jewish communities» en el Conocimiento de Área «Mediterranean Lore» (p. 129).'};

/* ---------- Virtudes y Defectos judíos (pp. 134-136): [nombre, tipo, categoría, valor, requisito/efecto] (el valor es el de la categoría: Mayor 3, Menor 1, Libre 0, como en el libro básico) */
const VD = [
  ['Astrological Magic', 'Virtud', 'Sobrenatural', 'Menor', 'Suma las Artes Liberales a los totales de Kabbalah (p. 134).'],
  ['Ba’al Shem', 'Virtud', 'Estatus social', 'Libre', 'Miembro de la tradición sagrada Ba’al Shem, con Adjuration, Blessing, Craft Amulets e Invocation como favorecidas (p. 134; el libro la rotula «Free, Social»).'],
  ['Craft Amulets', 'Virtud', 'Sobrenatural', 'Menor', 'Craft Amulets 1 (p. 134).'],
  ['Dream Interpretation', 'Virtud', 'Sobrenatural', 'Mayor', 'Dream Interpretation 1; sustituye a Meditation como Método sagrado (p. 134).'],
  ['Educated (Hebrew)', 'Virtud', 'General', 'Menor', '50 px extra para Hebrew, Aramaic, Theology: Judaism y Judaic Lore (y Arabic en Iberia o el Este); da acceso a las Habilidades académicas (p. 134).'],
  ['Gematria', 'Virtud', 'Sobrenatural', 'Mayor', 'Gematria 1; solo con Educated (Hebrew); sustituye a Meditation (p. 134).'],
  ['Kabbalah', 'Virtud', 'Sobrenatural', 'Mayor', 'Kabbalah 1; solo con Educated (Hebrew); sustituye a Invocation y permite construir un golem (pp. 134-135).'],
  ['Kabbalist', 'Virtud', 'Estatus social', 'Libre', 'Compañero mítico: la deben tomar todos los cabalistas; compatible con cualquier otro Estatus social (p. 135).'],
  ['Merkavah', 'Virtud', 'Sobrenatural', 'Mayor', 'Merkavah 1; solo con Educated (Hebrew); sustituye a Purity (p. 135).'],
  ['Philosophic Magic', 'Virtud', 'Sobrenatural', 'Menor', 'Suma Philosophiae a los totales de Kabbalah (p. 135).'],
  ['Rabbi', 'Virtud', 'Estatus social', 'Menor', 'Rabino ordenado; exige Educated (Hebrew); solo personajes masculinos (p. 135).'],
  ['Rosh Beth Din', 'Virtud', 'Estatus social', 'Mayor', 'Edad mínima 30 − Int; Hebrew, Rabbinic Law y Theology: Judaism a 5 o más; 50 px extra; Reputación buena +2 «Rosh Beth Din» y Social Contacts; solo masculinos (p. 135).'],
  ['Shadchan', 'Virtud', 'Estatus social', 'Menor', 'Casamentero, hombre o mujer; compatible con cualquier otra Virtud de Estatus social Menor o Libre; 50 px extra en Habilidades sociales y un Área Lore (p. 135).'],
  ['Shamash', 'Virtud', 'Estatus social', 'Libre', 'Servidor de la sinagoga; exige Educated (Hebrew) (p. 135).'],
  ['Sofer', 'Virtud', 'Estatus social', 'Libre', 'Escriba del Sefer Torah; exige Educated (Hebrew) (p. 135).'],
  ['The Evil Eye', 'Defecto', 'Sobrenatural', 'Menor', 'Un dado de pifia más a quien hace tiradas de estrés en su presencia; se evita con un amuleto o un rito, o con Resistencia mágica 0 o más (p. 135).'],
  ['Gabai', 'Defecto', 'Estatus social', 'Menor', 'Cobrador de impuestos de la comunidad: Reputación negativa −2 «Tax Collector»; compatible con cualquier Virtud de Estatus social Libre (p. 136).'],
  ['Karaite Magic', 'Defecto', 'Hermética', 'Mayor', 'Toda su magia se diseña con Holy Magic en lugar de Magic Theory; no acepta curación ni efectos de quien no sea caraíta (p. 136).'],
  ['Outsider (Minor)', 'Defecto', 'Estatus social', 'Menor', 'Para grogs; mala Reputación de nivel 1 a 3 entre la cultura dominante; no se puede perder (p. 136).'],
  ['Tzadik Nistar', 'Defecto', 'Historia', 'Mayor', 'Uno de los 36 justos ocultos; se enfrentará a una decisión moral de consecuencias decididas por el narrador (p. 136).'],
  ['Vulnerable to Folk Tradition', 'Defecto', 'Hermética', 'Menor', 'Los remedios populares dan Resistencia mágica 5 × Magic Lore al objetivo; los amuletos de un Ba’al Shem protegen (pp. 133-134).']];
const PTS = { Mayor: 3, Menor: 1, Libre: 0 };

/* ---------- las letras hebreas y sus valores (NO son del libro: valores tradicionales de la Gematría estándar, que el libro menciona sin dar la tabla) */
const LETRAS = [['א', 'Aleph', 1], ['ב', 'Bet', 2], ['ג', 'Gimel', 3], ['ד', 'Dalet', 4], ['ה', 'He', 5], ['ו', 'Vav', 6], ['ז', 'Zayin', 7], ['ח', 'Chet', 8], ['ט', 'Tet', 9], ['י', 'Yod', 10],
  ['כ', 'Kaf', 20], ['ל', 'Lamed', 30], ['מ', 'Mem', 40], ['נ', 'Nun', 50], ['ס', 'Samekh', 60], ['ע', 'Ayin', 70], ['פ', 'Pe', 80], ['צ', 'Tsadi', 90], ['ק', 'Qof', 100], ['ר', 'Resh', 200],
  ['ש', 'Shin', 300], ['ת', 'Tav', 400]];
const FINALES = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const VAL = {};
LETRAS.forEach(l => { VAL[l[0]] = l[2]; });

const CALC = {
  /* ------------------------------------------------------------------ observancias (pp. 124-125) */
  'f-observancias': () => [
    conDatos(D => {
      const M = tab(D, 'f-lugares-santos').bloques.find(b => b.tabla).tabla.filas, jul = m => (M.find(x => x[0] === m) || [])[2];
      const F = [['Shabbat', 'De la puesta de sol del viernes a la del sábado.', '—'],
        ['Rosh ha-Shanah (año nuevo)', 'El 1 de Tishri.', 'Tishri: ' + jul('Tishri')],
        ['Yom Kippur', 'Diez días después de Rosh ha-Shanah, al final de los Yamim Noraim.', 'Tishri: ' + jul('Tishri')],
        ['Sukkot', 'Cinco días después de Yom Kippur; dura siete días.', 'Tishri: ' + jul('Tishri')],
        ['Shemini Atzeret', 'Al final de Sukkot.', 'Tishri: ' + jul('Tishri')],
        ['Hanukkah', 'Hacia el final de Kislev; dura ocho días.', 'Kislev: ' + jul('Kislev')],
        ['Purim', 'El 14 de Adar.', 'Adar: ' + jul('Adar')],
        ['Pesach', 'Desde el 15 de Nisan; dura siete días.', 'Nisan: ' + jul('Nisan')],
        ['Shavu’ot', 'Siete semanas después del comienzo de Pesach (15 de Nisan + 49 días, con Nisan de 30 y Iyyar de 29 días, cae a principios de Sivan).', 'Sivan: ' + jul('Sivan')],
        ['Tisha B’Av', 'El 9 de Av.', 'Av: ' + jul('Av')]];
      return [sec('Consulta: las fiestas y los meses (pp. 124-125)', [tablaDe('Las fiestas del capítulo', ['Fiesta', 'Cuándo (según el libro)', 'Mes hebreo y equivalente juliano en 1220'], F,
        'La fecha exacta de cada fiesta la da el libro solo cuando dice un día del mes; los demás casos se dan como el libro los describe. El calendario (meses y años con Adar II) está en la pestaña «Lugares santos y el calendario hebreo».')])];
    })],

  /* ------------------------------------------------------------------ Halakha (pp. 130-131) */
  'f-halakha': () => [
    sec('Consulta: las sanciones de la Halakha (p. 131)', [tablaDe('Nezifah, cherem y karet', ['Sanción', 'Qué es', 'Delitos', 'Efectos'], [
      ['Nezifah', 'Sanción temporal, de un día como mucho.', '—', 'El castigado se confina en su casa y no hace nada de negocios ni de placer.'],
      ['Cherem', 'Ostracismo civil, temporal o indeterminado, que dura hasta enmendarse; es un acto público en la sinagoga y con ritual completo.', 'El Talmud identifica 24 delitos.',
        'Prohibiciones (niddui): vestir como de luto, no cortarse el pelo ni llevar zapatos; la comunidad lo rehúye, no cuenta para el minyan y, si muere bajo cherem, sin ritos funerarios. Sin más castigo en la otra vida.'],
      ['Karet', 'Muerte espiritual.', 'La Mishnah identifica 36 delitos.', 'Sus almas se convierten en dybbukim, espíritus cortados del cielo que poseen a los vivos. Se trata como un excomulgado del cap. 4.']],
      'Tanto el cherem como el karet se levantan con actos públicos de teshuva, el arrepentimiento (p. 131).')])],

  /* ------------------------------------------------------------------ glosario (p. 123) */
  'f-glosario': () => [
    conDatos(D => {
      const L = tab(D, 'f-glosario').bloques.find(b => b.l).l;
      const q = h('input', { type: 'search', placeholder: 'término o palabra (en inglés)', 'aria-label': 'Buscar en el glosario', style: 'width:16em' }), sal = h('div', { 'aria-live': 'polite' });
      const pinta = () => {
        const t = q.value.trim().toLowerCase(), r = L.filter(x => !t || x.toLowerCase().includes(t));
        sal.replaceChildren(...(r.length ? r.map(x => h('p', { text: x })) : [nota('Ningún término coincide.')]), nota(r.length + ' de ' + L.length + ' términos.'));
      };
      q.addEventListener('input', pinta);
      pinta();
      return [sec('Buscar en el glosario hebreo (p. 123)', [fila([h('label', { class: 'fh' }, ['Buscar: ', q])]), sal])];
    })],

  /* ------------------------------------------------------------------ lugares santos y calendario (pp. 125-126) */
  'f-lugares-santos': () => [
    conDatos(D => {
      const M = tab(D, 'f-lugares-santos').bloques.find(b => b.tabla).tabla.filas;
      return [calc('¿En qué año hebreo estamos y hay Adar II? (p. 125)', [{ k: 'y', l: 'Año juliano (cristiano)', v: 1220, min: 1 },
        { k: 'm', l: 'Mes juliano', op: MESES_J.map((x, i) => [i + 1, x]), v: 4 }], v => {
        const a = anioHebreo(v.y, Number(v.m)), c = cicloDe(v.y + 3760), lista = [];
        for (let y = v.y; y < v.y + 20; y++) if (conAdar2(y)) lista.push(y);
        return { base: null, lineas: [
          linea('Año hebreo:', a + ' (el año sube en Tishri, septiembre-octubre; el 1 de abril de 1220 es el 26 de Nisan del año 4980, p. 125).'),
          linea('Año del ciclo de 19:', 'el ' + cicloDe(a) + '.º' + (ADAR2.includes(cicloDe(a)) ? ' (año con Adar II).' : ' (año sin Adar II).')),
          linea('¿Adar II en la primavera de ' + v.y + '?', conAdar2(v.y) ? 'Sí: se añade Adar II, de 29 días, equivalente a marzo–abril (año ' + (v.y + 3760) + ', el ' + c + '.º del ciclo).' : 'No: ese año solo hay Adar (año ' + (v.y + 3760) + ', el ' + c + '.º del ciclo).'),
          linea('Próximos años con Adar II:', lista.join(', ') + '.'),
          nota('El libro da Adar II en el 3.º, 6.º, 8.º, 11.º, 14.º, 17.º y 19.º años del ciclo de 19 años y lista 1221, 1224, 1226, 1229, 1232, 1235 y 1237; los demás años se extrapolan con ese mismo ciclo.')] };
      }),
      calc('Un mes hebreo (p. 125)', [{ k: 'mes', l: 'Mes hebreo', op: M.map(x => [x[0], x[0]]), v: 'Nisan' }], v => {
        const x = M.find(y => y[0] === v.mes);
        return { base: null, lineas: [linea('Duración:', x[1] + '.'), linea('Equivale en 1220 a:', x[2] + ' (calendario juliano).'),
          nota(v.mes === 'Adar II' ? 'Adar II solo existe en los años con mes añadido (ver la calculadora de arriba).' : v.mes === 'Cheshvan' || v.mes === 'Kislev' || v.mes === 'Adar' ? 'Los meses de duración variable cambian de año en año, para que Nisan empiece siempre a su tiempo y las fiestas caigan donde deben.' : 'Mes de duración fija.')] };
      })];
    })],

  /* ------------------------------------------------------------------ materiales de los amuletos (p. 136) */
  'f-materiales': () => [
    conDatos(D => {
      const L = tab(D, 'f-materiales').bloques.filter(b => b.l), efectos = [];
      L.forEach((b, i) => b.l.forEach(x => {
        const m = x.match(/^([^:]+): (.*)$/);
        m[2].split(/, (?=[+–-]\d)/).forEach(e => { const k = e.match(/^([+–-])(\d+) (.*)$/); efectos.push([m[1], k[3], Number(k[2]), i ? 'color' : 'material']); });
      }));
      const ops = [['', 'Ninguno']].concat(efectos.map((e, i) => [i, e[0] + ': ' + e[1] + ' (+' + e[2] + ')' + (e[3] === 'color' ? ' [color]' : '')]));
      const COMB = [['', 'Ninguna'], ['10|descubrir dónde está la persona (cobre con su nombre, enterrado en los cuatro puntos cardinales)', 'Cobre con el nombre de una persona, enterrado en los cuatro puntos: +10 a encontrarla'],
        ['10|protección contra animales salvajes (cobre dentro de los zapatos)', 'Placas de cobre dentro de los zapatos: +10 contra animales salvajes'],
        ['10|proteger una estancia o edificio contra espíritus no Divinos (cuenco de cerámica boca abajo bajo la puerta)', 'Cuenco de cerámica invertido bajo la puerta: +10 contra espíritus no Divinos']];
      return [calc('Bono de forma y material de un amuleto (p. 136)', [{ k: 'ca', l: 'Craft Amulets (el tope del bono)', v: 3, min: 0 },
        { k: 'a', l: 'Primer material o color', op: ops }, { k: 'b', l: 'Segundo', op: ops }, { k: 'c', l: 'Tercero', op: ops },
        { k: 'moneda', l: 'Forma de moneda (+1)', chk: true }, { k: 'estrella', l: 'Estrella de David (+5 a protección)', chk: true }, { k: 'teraf', l: 'Terafim en un efecto de Understanding o Cursing (+5)', chk: true },
        { k: 'sello', l: 'Sello de cera o metal que restringe el efecto (+5)', chk: true }, { k: 'comb', l: 'Combinación especial', op: COMB }], v => {
        const E = [v.a, v.b, v.c].filter(x => x !== '').map(x => efectos[Number(x)]), suma = E.reduce((s, e) => s + e[2], 0) + (v.moneda ? 1 : 0), tope = Math.min(suma, v.ca);
        const aparte = (v.estrella ? 5 : 0) + (v.teraf ? 5 : 0) + (v.sello ? 5 : 0) + (v.comb ? Number(v.comb.split('|')[0]) : 0);
        return { base: null, lineas: [
          linea('Materiales y colores elegidos:', E.length ? E.map(e => e[0] + ' (' + e[1] + ', +' + e[2] + ')').join('; ') + (v.moneda ? '; moneda (+1)' : '') + '.' : 'ninguno.'),
          linea('Suma de formas, materiales y colores:', suma + (suma > v.ca ? ', pero el total está limitado a la puntuación de Craft Amulets (' + v.ca + '): ' + tope + '.' : '.')),
          linea('Combinaciones y rituales (aparte):', aparte ? '+' + aparte + '.' : 'ninguno.'),
          linea('Para el total de Craft Amulets:', '+' + tope + (aparte ? ' (y +' + aparte + ' de combinaciones y rituales)' : '') + '.'),
          nota('Las hierbas y verduras solo valen en amuletos menores; los minerales y gemas, también en los mayores (p. 136). El libro limita a la puntuación de Craft Amulets «el bono total de formas o materiales»; no dice si las combinaciones de abajo (el +10, el +5 del sello…) llevan ese mismo tope, y aquí se cuentan aparte. Los amuletos que dicen cómo se llevan o se entierran solo funcionan así. Los efectos de cada material valen para ese efecto concreto.')] };
      })];
    })],

  /* ------------------------------------------------------------------ Habilidades (pp. 137-138) */
  'f-habilidades': () => [
    calc('Amuleto menor (Craft Amulets, p. 137)', [{ k: 'des', l: 'Destreza' }, { k: 'ca', l: 'Craft Amulets', v: 3, min: 0 }, { k: 'fm', l: 'Bono de forma y material', min: 0 }, { k: 'aura', l: 'Aura del Dominio (bono)', min: 0 },
      { k: 'niv', l: 'Nivel del efecto', v: 5, min: 0 }, { k: 'lim', l: 'Objetivo Límite (suma 20 al nivel)', chk: true }, { k: 'pen', l: 'Puntos de penetración que se quieren (1 nivel por cada 2 puntos)', min: 0 }], v => {
      const total = v.des + v.ca + v.fm + v.aura, nivel = v.niv + (v.lim ? 20 : 0) + Math.ceil(v.pen / 2), horas = Math.max(1, 12 - v.ca);
      return { base: null, lineas: [
        linea('Total de Craft Minor Amulet:', total + ' (Destreza + Craft Amulets + bono de forma y material + bono de aura del Dominio).'),
        linea('Nivel final del efecto:', nivel + (v.lim || v.pen ? ' (' + v.niv + (v.lim ? ' + 20 del Límite' : '') + (v.pen ? ' + ' + Math.ceil(v.pen / 2) + ' de penetración' : '') + ').' : '.')),
        linea('¿Se puede?', total >= 2 * nivel ? 'sí: el total (' + total + ') es al menos el doble del nivel (' + 2 * nivel + ').' : 'no: hace falta un total de ' + 2 * nivel + ' (el doble del nivel) y tienes ' + total + '.'),
        linea('Nivel más alto que alcanzas:', Math.floor(total / 2) + '.'),
        linea('Tiempo de creación:', horas + (horas === 1 ? ' hora' : ' horas') + ' (12 − Craft Amulets, mínimo 1).'),
        nota('Todos los amuletos son de Toque y de duración Worn (equivale a Sol); el objetivo puede ser Individuo, Habitación, Estructura o Límite. Un amuleto menor es para un Individuo concreto y dura días o semanas según su calidad. La penetración base es 0; el redondeo de los puntos de penetración a niveles (hacia arriba) es nuestro: el libro solo dice «un nivel por cada dos puntos».')] };
    }),
    calc('Amuleto mayor (Craft Amulets, p. 137)', [{ k: 'des', l: 'Destreza' }, { k: 'ca', l: 'Craft Amulets', v: 5, min: 0 }, { k: 'met', l: 'Método sagrado', v: 3, min: 0 }, { k: 'pod', l: 'Poder sagrado', v: 3, min: 0 },
      { k: 'fm', l: 'Bono de forma y material', min: 0 }, { k: 'aura', l: 'Aura del Dominio (bono)', min: 0 }, { k: 'niv', l: 'Nivel del efecto', v: 20, min: 1 }, { k: 'lim', l: 'Objetivo Límite (suma 20 al nivel)', chk: true },
      { k: 'pen', l: 'Puntos de penetración que se quieren (1 nivel por cada 2 puntos)', min: 0 }], v => {
      const total = v.des + v.ca + v.met + v.pod + v.fm + v.aura, nivel = v.niv + (v.lim ? 20 : 0) + Math.ceil(v.pen / 2);
      return { base: null, lineas: [
        linea('Total de Craft Major Amulet:', total + ' (Destreza + Craft Amulets + Método sagrado + Poder sagrado + bono de forma y material + bono de aura del Dominio).'),
        linea('Nivel final del efecto:', nivel + '.'),
        linea('Estaciones seguidas de trabajo:', estac(total, nivel)),
        nota('Un amuleto mayor lleva una estación o más, seguidas: cada una acumula tantos puntos como el total supera al nivel del efecto, hasta llegar al nivel; solo se puede trabajar en un amuleto mayor por estación. Si usas las reglas de City & Guild, el amuleto suele tener 1 Nivel de Daño y los componentes no perecederos se pueden reutilizar (p. 137).')] };
    }),
    calc('Dream Interpretation: adivinar por los sueños (p. 137)', [{ k: 'int', l: 'Inteligencia' }, { k: 'di', l: 'Dream Interpretation', v: 5, min: 0 }, { k: 'prem', l: 'Premonitions (si la tiene)', min: 0 },
      { k: 'aura', l: 'Aura (bono; el caso del libro suma el Divino)', min: 0 }, { k: 'fd', l: 'Factor de Facilidad: nivel del hechizo Intellego momentáneo no ritual equivalente', v: 15, min: 0 }], v => {
      const base = v.int + v.di + v.prem + v.aura, horas = Math.max(1, 6 - v.di), falta = v.fd - base;
      return { base: null,
        lineas: [linea('Total sin el dado:', base + ' (Inteligencia + Dream Interpretation + Premonitions + aura).'),
          linea('Contra el Factor de Facilidad ' + v.fd + ':', falta <= 0 ? 'se supera aunque la tirada sea la más baja.' : falta > 10 ? 'hacen falta ' + falta + ' en la tirada: con un dado simple (1 a 10) no se logra.' : 'hace falta sacar ' + falta + ' o más en la tirada.'),
          linea('Meditación previa sobre las imágenes:', horas + (horas === 1 ? ' hora' : ' horas') + ' (6 − Dream Interpretation, mínimo 1), tras rezar una hora y dormir una noche entera de descanso.'),
          linea('Caso del libro (p. 137):', 'Inteligencia 2, Dream Interpretation 5, tirada 6 y aura Divina 3 = 16 contra el Factor 15 («Perception of the Conflicting Motives»): se logra.'),
          nota('Mantener una conexión arcana con el objetivo se trata como alcance Toque y el objetivo Límite no pide ritual; la penetración sigue ArM5, p. 184. Como «Método sagrado», Dream Interpretation sustituye a Meditation al activar poderes sagrados: reza una hora, duerme una noche entera y dedica (6 − Dream Interpretation, mínimo 1) horas a las imágenes, y tira el efecto milagroso como siempre.')] };
    }),
    calc('Estudiar con Gematria (pp. 137, 141)', [{ k: 'g', l: 'Gematria', v: 4, min: 0 }, { k: 'q', l: 'Calidad del libro', v: 8, min: 0 }, { k: 'torah', l: 'El texto es la Torá', chk: true, v: true }], v => {
      const horas = Math.max(1, 12 - v.g), medit = Math.min(v.g, v.q);
      return { base: null, lineas: [
        linea('Horas de estudio del texto:', horas + (horas === 1 ? ' hora' : ' horas') + ' (12 − Gematria, mínimo 1).'),
        linea('Puntuación que sustituye a Meditation:', medit + ' (la menor entre Gematria, ' + v.g + ', y la Calidad del libro, ' + v.q + ').'),
        linea('¿Sirve este texto?', v.torah ? 'sí: la Torá es la palabra de Dios sin cambios, y se puede repetir su estudio e interpretación (p. 141).' : 'las conclusiones sacadas de otros libros no son de fiar: requiere dado de estrés, y los libros de Artes o de Habilidades aceleradas no sirven (p. 141).')] };
    }, 'Gematria es la forma judía del Método sagrado Meditation y se usa igual (p. 137). Con ella el cabalista puede, además, cambiar su Nombre Verdadero (Shinnui Shem; pestaña «Misticismo judío»).')],

  /* ------------------------------------------------------------------ Virtudes y Defectos (pp. 134-136) */
  'f-virtudes': () => [
    (() => {
      const tipo = sel('Filtrar por categoría', [['', 'Todas las categorías'], ['Sobrenatural', 'Sobrenaturales'], ['Estatus social', 'Estatus social'], ['General', 'Generales']]), sal = h('div', { 'aria-live': 'polite' });
      const pinta = () => sal.replaceChildren(tablaDe('Virtudes judías nuevas', ['Virtud', 'Categoría', 'Valor', 'Requisitos y efecto'],
        VD.filter(x => x[1] === 'Virtud' && (!tipo.value || x[2] === tipo.value)).map(x => [x[0], x[2], x[3], x[4]]), 'El valor es el de la categoría de la Virtud (Mayor 3, Menor 1, Libre 0), como en el libro básico.'));
      tipo.addEventListener('change', pinta);
      pinta();
      return sec('Consulta: Virtudes judías (pp. 134-135)', [fila([h('label', { class: 'fh' }, ['Categoría: ', tipo])]), sal]);
    })(),
    calc('Revisar las Virtudes y Defectos de un personaje judío (pp. 134-136)', [
      { k: 'tipo', l: 'Tipo de personaje', op: [['mago', 'Mago o compañero'], ['grog', 'Grog']] }, { k: 'varon', l: 'Es varón', chk: true, v: true }, { k: 'int', l: 'Inteligencia' }, { k: 'edad', l: 'Edad', v: 30, min: 0 },
      { k: 'heb', l: 'Hebrew', min: 0 }, { k: 'rl', l: 'Rabbinic Law', min: 0 }, { k: 'tj', l: 'Theology: Judaism', min: 0 },
      { k: 'edu', l: 'Educated (Hebrew)', chk: true }, { k: 'rabbi', l: 'Rabbi', chk: true }, { k: 'rosh', l: 'Rosh Beth Din', chk: true }, { k: 'shad', l: 'Shadchan', chk: true }, { k: 'shamash', l: 'Shamash', chk: true },
      { k: 'sofer', l: 'Sofer', chk: true }, { k: 'baal', l: 'Ba’al Shem', chk: true }, { k: 'kabbalist', l: 'Kabbalist', chk: true }, { k: 'gem', l: 'Gematria', chk: true }, { k: 'kab', l: 'Kabbalah', chk: true },
      { k: 'mer', l: 'Merkavah', chk: true }, { k: 'dream', l: 'Dream Interpretation', chk: true }, { k: 'astro', l: 'Astrological Magic', chk: true }, { k: 'filo', l: 'Philosophic Magic', chk: true },
      { k: 'craft', l: 'Craft Amulets (Virtud)', chk: true }, { k: 'outM', l: 'Outsider (Major, Jew)', chk: true }, { k: 'outm', l: 'Outsider (Minor, Jew)', chk: true }, { k: 'gabai', l: 'Gabai', chk: true },
      { k: 'kara', l: 'Karaite Magic', chk: true }, { k: 'tzad', l: 'Tzadik Nistar', chk: true }, { k: 'ojo', l: 'The Evil Eye', chk: true }, { k: 'folk', l: 'Vulnerable to Folk Tradition', chk: true }], v => {
      const V = [['edu', 'Educated (Hebrew)', 'Menor'], ['rabbi', 'Rabbi', 'Menor'], ['rosh', 'Rosh Beth Din', 'Mayor'], ['shad', 'Shadchan', 'Menor'], ['shamash', 'Shamash', 'Libre'], ['sofer', 'Sofer', 'Libre'],
        ['baal', 'Ba’al Shem', 'Libre'], ['kabbalist', 'Kabbalist', 'Libre'], ['gem', 'Gematria', 'Mayor'], ['kab', 'Kabbalah', 'Mayor'], ['mer', 'Merkavah', 'Mayor'], ['dream', 'Dream Interpretation', 'Mayor'],
        ['astro', 'Astrological Magic', 'Menor'], ['filo', 'Philosophic Magic', 'Menor'], ['craft', 'Craft Amulets', 'Menor']];
      const D = [['outM', 'Outsider (Major)', 'Mayor'], ['outm', 'Outsider (Minor)', 'Menor'], ['gabai', 'Gabai', 'Menor'], ['kara', 'Karaite Magic', 'Mayor'], ['tzad', 'Tzadik Nistar', 'Mayor'], ['ojo', 'The Evil Eye', 'Menor'],
        ['folk', 'Vulnerable to Folk Tradition', 'Menor']];
      const pv = V.filter(x => v[x[0]]).reduce((s, x) => s + PTS[x[2]], 0), pd = D.filter(x => v[x[0]]).reduce((s, x) => s + PTS[x[2]], 0), av = [];
      const nec = (cond, txt) => { if (cond) av.push(txt); };
      nec((v.gem || v.kab || v.mer) && !v.edu, 'Gematria, Kabbalah y Merkavah solo están disponibles con Educated (Hebrew) (p. 134-135).');
      nec(v.rabbi && !v.edu, 'Rabbi exige Educated (Hebrew) (p. 135).');
      nec(v.shamash && !v.edu, 'Shamash exige Educated (Hebrew) (p. 135).');
      nec(v.sofer && !v.edu, 'Sofer exige Educated (Hebrew) (p. 135).');
      nec(v.rabbi && !v.varon, 'Rabbi solo está disponible para personajes masculinos (p. 135).');
      nec(v.rosh && !v.varon, 'Rosh Beth Din solo está disponible para personajes masculinos (p. 135).');
      nec(v.rosh && v.edad < 30 - v.int, 'Rosh Beth Din pide tener al menos (30 − Int) = ' + (30 - v.int) + ' años (tienes ' + v.edad + ') (p. 135).');
      nec(v.rosh && (v.heb < 5 || v.rl < 5 || v.tj < 5), 'Rosh Beth Din pide al menos 5 en Hebrew, Rabbinic Law y Theology: Judaism (p. 135).');
      nec(v.kabbalist && v.tipo === 'grog', 'Kabbalist es un Estatus social de Compañero mítico: no es para grogs (p. 135).');
      nec(v.tipo === 'mago' && !v.outM, 'Todos los personajes judíos deben tomar el Defecto Outsider: el Mayor para magos y compañeros (p. 135).');
      nec(v.tipo === 'grog' && !v.outm, 'Todos los personajes judíos deben tomar el Defecto Outsider: el Menor para grogs (p. 135).');
      nec(v.tipo === 'grog' && v.outM, 'El Outsider Mayor es para magos y compañeros; los grogs toman el Menor (p. 136).');
      nec(v.tipo === 'mago' && v.outm, 'El Outsider Menor suele ser solo para grogs; magos y compañeros toman el Mayor (p. 136).');
      nec(v.kara && v.tipo === 'grog', 'Karaite Magic es un Defecto Hermético: solo tiene sentido en un mago.');
      const xp = (v.edu ? 50 : 0) + (v.rosh ? 50 : 0) + (v.shad ? 50 : 0);
      const L = [linea('Puntos de Virtudes de lo marcado:', pv + ' (Mayor 3, Menor 1, Libre 0).'), linea('Puntos de Defectos de lo marcado:', pd + '.'),
        linea('Experiencia extra de las Virtudes:', xp + ' px (50 cada una por Educated (Hebrew), Rosh Beth Din y Shadchan; cada una con sus Habilidades en la pestaña).')];
      if (v.ojo) L.push(linea('The Evil Eye:', 'un dado de pifia más para quien hace tiradas de estrés en su presencia.'));
      if (v.gabai) L.push(linea('Gabai:', 'Reputación −2 «Tax Collector» en su comunidad.'));
      if (v.rosh) L.push(linea('Rosh Beth Din:', 'Reputación +2 «Rosh Beth Din» en todo su país y los beneficios de Social Contacts (contactos en toda comunidad con yeshivah).'));
      L.push(av.length ? h('ul', { class: 'ef-list' }, av.map(x => h('li', { text: x }))) : linea('Requisitos:', 'ninguno incumplido con lo marcado.'));
      L.push(nota('Prohibidas para un personaje judío: Caballero, Noble con tierras, Magister in Artibus (u otra posición escolástica estándar; se usa Educated (Hebrew)), Votos monásticos y cualquier cargo de la Iglesia cristiana, los Juramentos de fidelidad (y los gremios cristianos que los piden) y el Virtud Guerrero (p. 134).'));
      return { base: null, lineas: L };
    }, 'El coste de cada categoría (Mayor 3, Menor 1, Libre 0) es el del libro básico; el libro da la categoría de cada Virtud y Defecto.')],
  'f-defectos': () => [
    (() => {
      return sec('Consulta: Defectos judíos (pp. 135-136)', [tablaDe('Defectos judíos nuevos', ['Defecto', 'Categoría', 'Valor', 'Requisitos y efecto'],
        VD.filter(x => x[1] === 'Defecto').map(x => [x[0], x[2], x[3], x[4]]), 'Todos los personajes judíos toman una forma del Defecto Outsider: el Mayor, ya existente, para magos y compañeros, y el Menor, nuevo, para grogs (p. 135). Los Defectos judíos son compatibles con las Virtudes y Defectos judíos de Estatus social.')]);
    })()],

  /* ------------------------------------------------------------------ tradiciones (pp. 138-139) */
  'f-tradiciones': () => [
    sec('Consulta: tradiciones y Habilidades favorecidas (pp. 138-139)', [tablaDe('Tradiciones judías', ['Tradición', 'Habilidades favorecidas', 'Otros datos'], [
      ['Holy Tradition: Ba’al Shem', 'Adjuration, Blessing, Craft Amulets, Invocation', 'Las favorecidas son comunes a todos los Ba’al Shem; hay Iniciaciones que dan Métodos y Poderes sagrados adicionales. Se aprenden como un oficio, rara vez de libros.'],
      ['Holy Societates: Karaites', 'Craft Amulets, Holy Magic, Merkavah, Transcendence', 'Defectos obligatorios: Karaite Magic y Outsider (Major, Jew). Linaje en la Casa Ex Miscellanea: Holy Magic (Virtud no hermética Mayor), Craft Amulets (Virtud hermética Menor) y Karaite Magic. Solo aprendices Dotados de su religión.'],
      ['Mythic Companion: Kabbalist', 'Ceremony, Gematria, Kabbalah, Merkavah', 'Virtud libre Kabbalist, Virtudes de un Método favorecido y dos Poderes sagrados, Educated (Hebrew), y Outsider (Major, Jew).'],
      ['The Ba’al Ov (otra tradición)', 'Summoning, Commanding y Binding (Artes goéticas de Realms of Power: The Infernal, pp. 114-119)', 'Nigromantes: las criaturas se manifiestan en objetos (cadáveres, cráneos) y participantes del rito.']])]),
    calc('Crear un cabalista: ¿cumple el libro? (p. 139)', [
      { k: 'ed', l: 'Educated (Hebrew)', chk: true, v: true }, { k: 'met', l: 'Virtudes de Métodos favorecidos (Ceremony, Gematria, Kabbalah, Merkavah)', v: 1, min: 0 }, { k: 'pod', l: 'Virtudes de Poderes sagrados', v: 2, min: 0 },
      { k: 'out', l: 'Outsider (Major, Jew)', chk: true, v: true }, { k: 'soc', l: 'Otra Virtud de Estatus social', chk: true, v: true }, { k: 'def', l: 'Puntos de Defectos', v: 5, min: 0 },
      { k: 'al', l: 'Artes Liberales', v: 1, min: 0 }, { k: 'dl', l: 'Dominion Lore', v: 1, min: 0 }, { k: 'heb', l: 'Hebrew', v: 4, min: 0 }, { k: 'jl', l: 'Judaic Lore', v: 1, min: 0 },
      { k: 'tj', l: 'Theology: Judaism', v: 3, min: 0 }, { k: 'rl', l: 'Rabbinical Law', v: 1, min: 0 }], v => {
      const P = [];
      if (!v.ed) P.push('Falta Educated (Hebrew).');
      if (v.met < 1) P.push('Hace falta una Virtud de al menos uno de sus Métodos favorecidos.');
      if (v.pod < 2) P.push('Hacen falta Virtudes de dos Poderes sagrados.');
      if (!v.out) P.push('Falta el Defecto Outsider (Major, Jew).');
      if (!v.soc) P.push('Falta otra Virtud de Estatus social que muestre su posición en la comunidad.');
      if (v.def < 5) P.push('Para equilibrar Virtudes y Defectos hacen falta al menos 5 puntos de Defectos (son 5 contando solo lo que quede tras Outsider).');
      [['Artes Liberales', v.al, 1], ['Dominion Lore', v.dl, 1], ['Hebrew', v.heb, 4], ['Judaic Lore', v.jl, 1], ['Theology: Judaism', v.tj, 3], ['Rabbinical Law', v.rl, 1]].forEach(x => { if (x[1] < x[2]) P.push(x[0] + ' debe empezar en al menos ' + x[2] + ' (tienes ' + x[1] + ').'); });
      return { base: null, lineas: [linea('Reservado por el libro:', 'la Virtud libre Kabbalist, Virtudes de al menos un Método favorecido y de dos Poderes, y Educated (Hebrew); eso deja 10 puntos de Virtudes (p. 139).'),
        P.length ? h('ul', { class: 'ef-list' }, P.map(x => h('li', { text: x }))) : linea('Resultado:', 'cumple todo lo que pide el libro para el cabalista (p. 139).'),
        nota('Las Habilidades mínimas de inicio son las del libro: Artes Liberales 1, Dominion Lore 1, Hebrew 4, Judaic Lore 1, Theology: Judaism 3 y Rabbinical Law 1. Los 5 puntos de Defectos son el mínimo que el libro menciona para equilibrar.')] };
    })],

  /* ------------------------------------------------------------------ los libros (pp. 127-129) */
  'f-biblioteca': () => [
    (() => {
      const materias = [...new Set(LIBROS.map(x => x[2]))].sort(), m = sel('Filtrar por materia', [['', 'Todas las materias']].concat(materias.map(x => [x, x]))), tp = sel('Filtrar por tipo', [['', 'Summae y tractatus'], ['Summa', 'Summae'], ['Tractatus', 'Tractatus']]), sal = h('div', { 'aria-live': 'polite' });
      const pinta = () => {
        const L = LIBROS.filter(x => (!m.value || x[2] === m.value) && (!tp.value || x[1] === tp.value));
        const rg = [...new Set(L.map(x => x[0]))].filter(x => REGLAS_LIBROS[x]);
        sal.replaceChildren(L.length ? tablaDe('La biblioteca judía', ['Libro', 'Tipo', 'Materia', 'Nivel', 'Calidad'], L.map(x => [x[0], x[1], x[2], x[3] == null ? '—' : String(x[3]), String(x[4])]),
          'Una summa da Nivel y Calidad; un tractatus, solo Calidad. Los libros están en cualquier sinagoga o yeshivah (Torah, Talmud, Nevi’im, Ketuvim) o en las bibliotecas privadas de rabinos, filósofos, cabalistas, practicantes de Merkavah y Ba’al Shem (según el libro).') : nota('Ningún libro coincide.'),
          ...rg.map(x => linea(x + ':', REGLAS_LIBROS[x])));
      };
      [m, tp].forEach(e => e.addEventListener('change', pinta));
      pinta();
      return sec('Consulta: los libros de la biblioteca judía por materia', [fila([h('label', { class: 'fh' }, ['Materia: ', m]), h('label', { class: 'fh' }, ['Tipo: ', tp])]), sal]);
    })()],

  /* ------------------------------------------------------------------ regiones celestiales (p. 134) */
  'f-regiones': () => [
    calc('Salir de la Ciudad de Luz (p. 134)', [{ k: 'anios', l: 'Años pasados dentro de la ciudad', v: 1, min: 0 }, { k: 'edad', l: 'Edad real del personaje al salir', v: 30, min: 0 }], v => {
      const pen = Math.floor(v.anios / 5);
      return { base: null, lineas: [
        linea('Tirada de envejecimiento al salir:', v.anios > 1 ? 'inmediata, con la edad real (' + v.edad + ') y una penalización de −' + pen + ' (−1 por cada cinco años de estancia).' : 'ninguna: el libro la pide solo si se pasó más de un año dentro.'),
        nota('Dentro de la ciudad (una región de nivel 7, tras las murallas, de nivel 3) se envejece, pero no se muere; se puede salir cuando se quiera. Los heridos incapacitantes que llegan a Luz hacen las tiradas de recuperación normales (ArM5, p. 179), pero cualquier tirada de 0 o menos impone un Punto de Envejecimiento en una Característica física (p. 134).')] };
    }, 'Para llegar a la ciudad hace falta un efecto milagroso Purity (o Merkavah) + Intervention de base 35 que invoque un camino a las puertas, y antes una Conexión Sagrada con la ciudad o el almendro (p. 134). La Yeshivah shel Malah es una región de una capa y nivel 5.')],

  /* ------------------------------------------------------------------ folclore (pp. 132-134) */
  'f-folclore': () => [
    calc('Vulnerable to Folk Tradition: remedios populares contra el mago (pp. 133-134)', [{ k: 'ml', l: 'Magic Lore de quien se defiende (0 si no la tiene)', v: 2, min: 0 }, { k: 'sabe', l: 'Sabe que el mago acaba de usar su magia', chk: true, v: true },
      { k: 'amu', l: 'Toca un amuleto de un Ba’al Shem o de alguien con Craft Amulets (mago judío)', chk: true }, { k: 'mlam', l: 'Magic Lore del que hizo el amuleto', min: 0 },
      { k: 'int', l: 'Inteligencia de quien intenta romper un encantamiento duradero' }, { k: 'mag', l: 'Magnitud del hechizo (o el nivel de efecto ÷ 5)', v: 3, min: 0 }], v => {
      const rm = v.sabe ? 5 * v.ml : 0, ra = v.amu ? 5 * v.mlam : 0;
      const tot = v.int + v.ml, fd = 9 + v.mag, falta = fd - tot;
      return { base: null,
        lineas: [linea('Resistencia mágica por el ritual popular:', rm + ' (5 × Magic Lore, o 0 si no la tiene; solo contra la magia del mago).'),
          linea('Resistencia mágica del amuleto:', v.amu ? ra + ' (5 × el Magic Lore del que lo hizo; no hace falta que sea mágico).' : 'no lo lleva.'),
          linea('Romper un encantamiento duradero:', 'Inteligencia + Magic Lore (' + tot + ') contra un Factor de 9 + la magnitud del hechizo (' + fd + '): ' + (falta <= 0 ? 'se logra aunque la tirada sea la más baja.' : falta > 10 ? 'no se logra con un dado simple (1 a 10).' : 'hace falta sacar ' + falta + ' o más en la tirada.') + ' Por ejemplo, rociándolo con sal o durmiendo sobre una cama de hierro.')] };
    }, 'El libro dice que el Factor es «(9 + the spell’s magnitude) or greater» y la tirada, Inteligencia + Magic Lore; es un Defecto Hermético Menor (p. 133). El Mal de ojo (Evil Eye) como Defecto está en la pestaña «Personajes: Defectos judíos».')],

  /* ------------------------------------------------------------------ misticismo (pp. 141-142) */
  'f-misticismo': () => [
    (() => {
      const q = h('input', { type: 'text', value: 'אמת', dir: 'rtl', lang: 'he', 'aria-label': 'Palabra en hebreo', style: 'width:12em;font-size:1.2em' }), sal = h('div', { 'aria-live': 'polite' });
      const pinta = () => {
        const L = [...q.value.normalize('NFD').replace(/[֑-ׇ]/g, '')].map(c => FINALES[c] || c).filter(c => VAL[c]);
        const tot = L.reduce((s, c) => s + VAL[c], 0);
        sal.replaceChildren(linea('Letras:', L.length ? L.map(c => c + ' (' + VAL[c] + ')').join(' + ') + '.' : 'escribe una palabra con letras hebreas.'),
          L.length ? linea('Valor numérico:', String(tot)) : null,
          nota('Valores de la Gematría tradicional (las letras finales valen como las normales): NO son del libro, que solo dice que «each character of the Hebrew alphabet has a numeric value» (p. 141). Ejemplo del libro (p. 143): emet («verdad») es אמת = 441; si se borra la aleph queda met («muerte») = 440.'),
          tablaDe('Las 22 letras', ['Letra', 'Nombre', 'Valor'], LETRAS.map(l => [l[0], l[1], String(l[2])])));
      };
      q.addEventListener('input', pinta);
      pinta();
      return sec('Gematría: el valor de una palabra (p. 141)', [fila([h('label', { class: 'fh' }, ['Palabra en hebreo: ', q])]), sal]);
    })(),
    calc('Shinnui Shem: bono a las tiradas de envejecimiento (p. 141)', [{ k: 'dado', l: 'Dado simple (1 a 10)', v: 5, min: 0 }, { k: 'int', l: 'Inteligencia' }, { k: 'gem', l: 'Gematria', v: 4, min: 0 }, { k: 'und', l: 'Understanding', v: 3, min: 0 },
      { k: 'cal', l: 'Calidad del libro', v: 8, min: 0 }, { k: 'aura', l: 'Aura del Dominio', min: 0 }], v => {
      const b = (v.dado + v.int + v.gem + v.und + v.cal + v.aura) / 5;
      return { base: null, lineas: [linea('Bono a las tiradas de envejecimiento:', dec(b) + ' ((dado simple + Inteligencia + Gematria + Understanding + Calidad del libro + aura del Dominio) ÷ 5).'),
        nota('Se hace durante una estación, cambiando su Nombre Verdadero: se cortan todas las conexiones arcanas actuales con la persona. La protección acaba cuando el personaje gana su siguiente Punto de Envejecimiento; solo se puede renombrar a una persona una vez (el cabalista puede hacer el rito para otros), y el bono no se acumula con otros bonos sobrenaturales, ni con los rituales de longevidad herméticos. El libro no dice cómo redondear el resultado.')] };
    }),
    conDatos(D => {
      const T = tab(D, 'f-misticismo').bloques.find(b => b.tabla).tabla.filas;
      return calc('¿Qué Sefirah comprende un cabalista? (pp. 141-142)', [{ k: 'k', l: 'Puntuación en Kabbalah', v: 5, min: 0 }], v => {
        const n = Math.min(v.k, 10), x = T.find(y => Number(y[0]) === n);
        return { base: null, lineas: [linea('Ha comprendido:', n < 1 ? 'ninguna aún (se empieza por Malchut, con puntuación 1).' : x[1] + ' («' + x[2] + '»), la Sefirah número ' + n + '.'),
          nota(v.k >= 10 ? 'Con 10 o más ha alcanzado Keter. Más allá está el ein sof, lo infinito e incognoscible: los cabalistas soberbios que lo buscan caen más fácilmente en la tentación (p. 142).' : 'El Árbol de la Vida se recorre desde Malchut (1) hasta Keter (10); con 5 se ha comprendido Tiferet, como dice el libro (p. 142).')] };
      });
    })],

  /* ------------------------------------------------------------------ golems (pp. 142-144) */
  'f-golems': () => [
    calc('Despertar un golem: Awaken Golem Total (p. 142)', [{ k: 'int', l: 'Inteligencia del cabalista principal', v: 2 }, { k: 'kab', l: 'Kabbalah del cabalista principal', v: 6, min: 0 }, { k: 'won', l: 'Wonders', v: 3, min: 0 },
      { k: 'cer', l: 'Bono de Ceremonia', v: 20, min: 0 }, { k: 'aura', l: 'Aura del Dominio', v: 4, min: 0 }, { k: 'est', l: 'Estaciones de trabajo (tras la primera, que forma el cuerpo)', v: 3, min: 1 },
      { k: 'n', l: 'Cabalistas que participan (dados de pifia)', v: 4, min: 1 }], v => {
      const total = v.int + v.kab + v.won + v.cer + v.aura, ef = 30, pts = Math.max(0, total - ef) * v.est, tope = 5 * v.kab;
      return { base: pts, pifia: v.n, res: t => 'Might Divino del golem: ' + Math.min(t, tope) + (t > tope ? ' (recortado al tope de 5 × Kabbalah = ' + tope + ')' : '') + '.',
        lineas: [linea('Awaken Golem Total:', total + ' (Inteligencia + Kabbalah + Wonders + bono de Ceremonia + aura del Dominio).'),
          linea('Factor de Facilidad:', ef + '.'),
          linea('Puntos acumulados:', pts + ' (' + Math.max(0, total - ef) + ' por estación × ' + v.est + ' estaciones, antes del dado de estrés).'),
          linea('Tope del Might Divino:', tope + ' (Kabbalah × 5).'),
          linea('Pifia:', v.n + (v.n === 1 ? ' dado de pifia' : ' dados de pifia') + ' (uno por cabalista que participa).'),
          nota('Might Divino = puntos acumulados + dado de estrés de la última estación (p. 142). Caso del libro: Inteligencia 2 + Kabbalah 6 + Wonders 3 + aura 4 = 15; con Ceremonia 20, 35; 3 estaciones × 5 = 15 puntos; con un 8 en el dado de estrés, Might 23, bajo el tope de 5 × 6 = 30. El bono de Ceremonia sale de las reglas de Ceremonia (cap. 3); el libro dice solo que los cabalistas con Ceremony dirigen a otros y ganan «a Ceremony bonus equal to their Intelligence + Kabbalah scores». Solo un golem vivo por comunidad: crear un segundo hace que cada cabalista sufra una Tragedia Menor de Hubris y que el rito falle.')] };
    }),
    calc('Dar poderes a un golem: Empower Golem Total (pp. 142-143)', [{ k: 'int', l: 'Inteligencia', v: 2 }, { k: 'kab', l: 'Kabbalah', v: 6, min: 0 }, { k: 'won', l: 'Wonders', v: 3, min: 0 }, { k: 'cer', l: 'Bono de Ceremonia', min: 0 },
      { k: 'aura', l: 'Aura del Dominio', v: 4, min: 0 }, { k: 'quita', l: 'Nivel de un poder que se quita (suma al total)', min: 0 }, { k: 'niv', l: 'Nivel del poder que se diseña', v: 40, min: 1 }, { k: 'might', l: 'Might Divino del golem', v: 23, min: 0 },
      { k: 'ya', l: 'Magnitudes de poderes que ya tiene', min: 0 }], v => {
      const total = v.int + v.kab + v.won + v.cer + v.aura + v.quita, mag = Math.ceil(v.niv / 5);
      return { base: null, lineas: [
        linea('Empower Golem Total:', total + ' (Inteligencia + Kabbalah + Wonders + bono de Ceremonia + aura del Dominio' + (v.quita ? ' + ' + v.quita + ' por quitar un poder' : '') + ').'),
        linea('Estaciones para el poder (nivel ' + v.niv + '):', estac(total, v.niv)),
        linea('Magnitud del poder:', mag + ' (nivel ÷ 5, hacia arriba, como en la Magia Hermética).'),
        linea('¿Le cabe?', v.ya + mag <= v.might ? 'sí: ' + (v.ya + mag) + ' de ' + v.might + ' magnitudes (puede contener ' + v.might + ' en total; le quedarían ' + (v.might - v.ya - mag) + ').' : 'no: tiene ' + v.ya + ' magnitudes y esta suma ' + mag + ', y el límite es su Might Divino (' + v.might + ').'),
        nota('El total debe superar el nivel del poder: cada estación acumula lo que lo supera hasta llegar al nivel. Los poderes se diseñan con las pautas de los Métodos y Poderes sagrados, incluidos los que el cabalista no puede usar él mismo; el golem es quien los lanza (como si fuese el lanzador). Usar un poder gasta tantos puntos de Might Divino como su magnitud, tiene iniciativa igual a la Rapidez del golem y la penetración es la de ArM5, p. 191; el Might Pool se regenera cada día al ponerse el sol. Quitar un poder da un bono igual a su nivel (solo lo hace un cabalista que ya intervino al despertar o dar poderes). Caso del libro: nivel 20 (Meditation e Intervention), alcance Ojo y duración Luna = 40; 23 − 8 = 15 magnitudes libres. El libro dice que Moshe tarda tres estaciones con un total de 15 (35 con Ceremonia), cifras que con esta fórmula no superan el nivel 40; el libro no lo explica.')] };
    }),
    calc('Locura del golem (p. 143)', [], v => ({ base: 0, pifia: 1, res: t => t >= 15 ? '15 o más: tira dos veces más.' : t >= 10 ? '10–14: −1 al Rasgo «Loyal to Community».' : t >= 5 ? '5–9: +1 al Rasgo «Vengeful».' : '0–4: −1 al Rasgo «Trusting».',
      lineas: [linea('Cuándo se tira:', 'cuando un cabalista que despertó al golem sufre una Tragedia de Hubris, cuando se le ordena algo que contravendría un mitzvah o cuando se le saca de su comunidad.'),
        linea('Resultados:', 'pifia = locura; 0–4 = −1 a Trusting; 5–9 = +1 a Vengeful; 10–14 = −1 a Loyal to Community; 15 o más = tira dos veces más.'),
        nota('Los cambios en los Rasgos de Personalidad son permanentes (p. 143).')] }),
      'Pulsa «Tirar el dado de estrés»; el dado de pifia es uno.'),
    calc('Rasgos del golem tras la locura (pp. 142-143)', [{ k: 'conf', l: 'Veces que ha salido «−1 a Trusting»', min: 0 }, { k: 'venga', l: 'Veces que ha salido «+1 a Vengeful»', min: 0 }, { k: 'leal', l: 'Veces que ha salido «−1 a Loyal to Community»', min: 0 }], v => {
      const l = 3 - v.leal, c = 3 - v.conf, ve = -3 + v.venga;
      return { base: null, lineas: [linea('Loyal to its Community:', (l > 0 ? '+' : '') + l + ' (inicial +3).'), linea('Trusting:', (c > 0 ? '+' : '') + c + ' (inicial +3).'), linea('Vengeful:', (ve > 0 ? '+' : '') + ve + ' (inicial −3).'),
        linea('Consecuencias:', [ve > 0 ? 'más violento para resolver hasta desacuerdos menores y peligroso para quienes lo rodean' : '', c <= 0 ? 'ya no se le puede ordenar que duerma (necesita un Trusting positivo) y empieza a cuestionar las instrucciones' : '', l <= 0 ? 'se aleja de la comunidad y pierde el interés por su bienestar' : ''].filter(x => x).join('; ') || 'ninguna todavía.')] };
    }, 'Un golem humano tiene de partida Loyal to its Community +3, Trusting +3 y Vengeful −3 (p. 142). Un golem con Trusting positivo puede ser mandado a dormir por un miembro de la comunidad protegida: cae en un letargo en el que no come, no bebe, no respira y no envejece (pp. 143-144).'),
    sec('Consulta: el golem como compañero (p. 142)', [tablaDe('Rasgos de partida de un golem de forma humana', ['Apartado', 'Estándar'], [
      ['Características', 'El cabalista las reparte libremente, incluido el bono de la Virtud Improved Characteristics.'], ['Virtudes y Defectos', 'Unaging, Improved Characteristics y el Defecto Weak-Willed (por su confianza); más Virtudes o Defectos en el juego.'],
      ['Habilidades', '(Area) Lore 5, Awareness 1, Brawl 5, Charm 3, Concentration 1 y Hebrew 5; la troupe asigna las especialidades.'], ['Rasgos de Personalidad', 'Loyal to its Community +3, Trusting +3, Vengeful −3.'],
      ['Nombre Verdadero', 'Tiene uno, fijado al crearlo; no se puede cambiar con Shinnui Shem.'], ['Aprendizaje', 'No puede estudiar ni practicar, solo aprender de un maestro; no gana experiencia por exposición; recibe las cuatro estaciones del año para aprender.'],
      ['Destruirlo', 'Destruir su cuerpo, reducir su Might a cero o borrar la aleph de «emet» (verdad) de su frente para dejar «met» (muerte).']])])],

  /* ------------------------------------------------------------------ Merkavah (p. 144) */
  'f-merkavah': () => [
    calc('El Nombre Verdadero de un ángel, un demonio o un hada (p. 144)', [{ k: 'sta', l: 'Aguante', min: 0 }, { k: 'mer', l: 'Merkavah', v: 5, min: 0 }, { k: 'adj', l: 'Adjuration', v: 3, min: 0 }, { k: 'cer', l: 'Bono de Ceremonia', min: 0 },
      { k: 'aura', l: 'Aura del Dominio', min: 0 }, { k: 'might', l: 'Might del objetivo (Factor de Facilidad)', v: 15, min: 0 }], v => {
      const total = v.sta + v.mer + v.adj + v.cer + v.aura, ef = v.might, p = total - ef, est = p > 0 ? Math.ceil((v.might + 1) / p) : null;
      return { base: null, lineas: [
        linea('Merkavah Total (cada estación):', total + ' (Aguante + Merkavah + Adjuration + bono de Ceremonia + aura del Dominio).'),
        linea('Factor de Facilidad:', ef + ' (el Might del objetivo).'),
        linea('Puntos por estación:', p > 0 ? p + ' (lo que el total supera al Factor).' : 'ninguno: el total no supera el Factor de Facilidad.'),
        linea('Estaciones para el Nombre Verdadero:', est ? est + (est === 1 ? ' estación' : ' estaciones') + ' (los puntos acumulados deben superar el Might del objetivo, ' + v.might + ').' : 'imposible con este total.'),
        linea('Coste:', est ? est + ' niveles de fatiga de largo plazo (uno por estación, sin recuperar hasta acabar el rito).' : 'un nivel de fatiga de largo plazo por estación.'),
        nota('Antes hay que conocer algo de la entidad: haberla visto, haber leído de ella en un texto o que otro se la haya descrito. Con Ceremonia, dirige a otros y gana un bono igual a su Aguante + Merkavah; las estaciones de rito no tienen que penetrar la resistencia del objetivo. El Nombre Verdadero sirve de Conexión Sagrada, para afectarlo con Métodos y Poderes sagrados, y da +5 al modificador de Penetración contra ese ser.')] };
    }),
    calc('Los peligros del estudio: Disciplinado contra 9 (p. 144)', [{ k: 'dis', l: 'Rasgo Disciplined (Disciplinado)', v: 2 }], v => ({ base: v.dis, pifia: 1, res: t => t >= 9 ? 'Supera el Factor 9: sigue su camino sin tropiezos.' : 'Falla: la obsesión lo atrapa y la estación siguiente deberá seguir estudiando la misma fuente, sin beneficio. Con una pifia, los espíritus infernales se enteran de su búsqueda y el estudiante gana el Defecto de Historia «Plagued by Supernatural Entity».',
      lineas: [linea('Cuándo:', 'al final de cualquier estación en la que el estudiante estudia o usa Merkavah en solitario.'), linea('Tirada:', 'Rasgo Disciplined + dado de estrés contra Factor 9 (' + v.dis + ' antes del dado).')] }))],
};

export { CALC };
