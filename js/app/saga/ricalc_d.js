/* Calculadoras de «Realms of Power: The Infernal» (El Reino Infernal), grupo D (cap. 9 «Infernal Characters», pp. 80-101): CALC[id de pestaña] = () => [nodos]
   (con calc() de tradiciones.js). Las fórmulas y las cifras son las del libro (entre paréntesis, la página impresa); donde el libro no aclara algo (redondeos,
   empates, a qué se aplica un límite), se dice en la nota de la calculadora, como «lectura». Son una ayuda: decide el máster. Complementan, sin repetirlas, las
   herramientas de crear una criatura infernal del Bestiario, las auras infernales (auras.js) y la vis infernal (visfuentes.js). */
import { h } from '../base.js';
import { calc, linea, sg } from './tradiciones.js';

const nota = t => h('p', { class: 'fh', text: t });
const aviso = (t, ok) => h('p', { class: ok ? 'note' : 'warn', text: t });
const pl = (n, s, p) => n + ' ' + (n === 1 ? s : p);
/* las calculadoras que no tiran dados: sin el botón del dado de estrés */
const sinDado = s => { const a = s.querySelector('.actions'); if (a) a.style.display = 'none'; return s; };
/* el nivel de un efecto: una base y unas magnitudes, como en la magia hermética (hasta 5, cada magnitud suma 1; a partir de ahí, 5) */
const sube = (base, m) => { let l = base; for (let i = 0; i < m; i++) l = l < 5 ? l + 1 : l + 5; return l; };

/* ------------------------------------------------------------------ pestaña «Introducción y falsos poderes» (pp. 80-82) */
function presupuesto() {
  return [sinDado(calc('Presupuesto de Virtudes y Defectos, y cuántos pueden ser manchados (Tainted) (p. 82)', [
    { k: 't', l: 'Tipo de personaje', op: [['n', 'Personaje normal'], ['c', 'Compañero mítico']], v: 'n' }, { k: 'df', l: 'Puntos de Defectos (hasta 10)', v: 10, min: 0 },
    { k: 'vm', l: 'Puntos de Virtudes manchadas (Tainted)', v: 0, min: 0 }, { k: 'dm', l: 'Puntos de Defectos manchados (Tainted)', v: 0, min: 0 }], v => {
    const mc = v.t === 'c', df = Math.min(10, Math.max(0, v.df)), L = [];
    if (mc) L.push(linea('Virtudes que da el Compañero mítico:', 'cada punto de Defecto vale el doble: ' + df + ' × 2 = ' + df * 2 + ' puntos, más el punto de bono de su Virtud gratuita = ' + (df * 2 + 1) + ' (con 10 de Defectos, 21; p. 82).'));
    else L.push(linea('Defectos:', 'hasta diez puntos (lo normal del libro básico; este libro no da la cuenta de las Virtudes de un personaje normal).'));
    const tv = mc ? 10 : 5;
    L.push(linea('Tope de Virtudes manchadas al empezar:', tv + ' puntos' + (mc ? ' (diez para un Compañero mítico)' : '') + ' (p. 82).'), linea('Tope de Defectos manchados al empezar:', '5 puntos (p. 82).'));
    L.push(v.vm > tv ? aviso('Demasiadas Virtudes manchadas: ' + v.vm + ' puntos (el tope es ' + tv + ').', false) : aviso('Virtudes manchadas: ' + v.vm + ' de ' + tv + ' (bien).', true));
    L.push(v.dm > 5 ? aviso('Demasiados Defectos manchados: ' + v.dm + ' puntos (el tope es 5).', false) : aviso('Defectos manchados: ' + v.dm + ' de 5 (bien).', true));
    if (v.dm > df) L.push(aviso('Más puntos de Defectos manchados (' + v.dm + ') que de Defectos en total (' + df + ').', false));
    return { base: null, lineas: L };
  }, 'Lectura de la p. 82: «no más de la mitad de las Virtudes o Defectos de partida manchados», o sea cinco puntos de Defectos manchados y cinco de Virtudes manchadas (diez de Virtudes para un Compañero mítico). Los Compañeros míticos no pueden tener El Don y su Virtud gratuita puede imponer más reglas (el ejemplo, el Devil Child, está en su pestaña).'))];
}

/* ------------------------------------------------------------------ consulta de las Virtudes y los Defectos nuevos (pp. 82-90) */
/* [nombre, V o D, tamaños, tipos, página, qué hace (resumen del texto del libro)] */
const VYD = [
  ['Ablating', 'V', ['Major'], ['Goetic Art'], '82-83', 'Arte goético: abre Ablating a 0; con Summoning, absorbe el poder de un demonio u otro espíritu (cap. 11).'],
  ['Amorphous', 'V', ['Major', 'Minor'], ['Supernatural', 'Tainted'], '83', 'Cualquier forma humana que no sea la de una persona concreta (los cambios son solo aparentes). Mayor: elige forma a medianoche; Menor: solo tras un acto ligado a la Obsesión de su creador.'],
  ['Aptitude for (Sin)', 'V', ['Minor'], ['General', 'Tainted'], '83', '+3 a todas las tiradas en una circunstancia muy limitada ligada a la Obsesión de un demonio.'],
  ['Binding', 'V', ['Major'], ['Goetic Art'], '83', 'Arte goético: abre Binding a 0; con Summoning, encierra a un demonio o espíritu incorpóreo en un objeto o una persona (cap. 11).'],
  ['Chthonic Magic', 'V', ['Major'], ['Hermetic', 'Supernatural'], '83', 'Da la Habilidad Chthonic Magic 1 (cap. 12): sustituye a Magic Theory en el laboratorio para magia oscura y suma a la vis que puede usar si es infernal (p. 91).'],
  ['Command Animals', 'V', ['Major'], ['Supernatural', 'Tainted'], '83', 'Ordena mentalmente hasta 12 animales corrientes de tamaño humano de la especie del demonio (más si son más pequeños), incluso a cosas suicidas.'],
  ['Commanding', 'V', ['Major'], ['Goetic Art'], '83', 'Arte goético: abre Commanding a 0; con Summoning, demonios que obedecen (cap. 11).'],
  ['Consumption', 'V', ['Major'], ['Unholy Power'], '83', 'Da la Habilidad Consumption 1 (Poder impío, cap. 10).'],
  ['Convoluted Mind', 'V', ['Minor'], ['General', 'Tainted'], '83', '+3 a las tiradas de Infernal Lore para saber qué hará un demonio, y un presentimiento como el de Common Sense ante los demonios.'],
  ['Corruption', 'V', ['Major'], ['Supernatural'], '83', 'Da la Habilidad Corruption 1: corromper a quien escucha o lee, y enseñar Habilidades y Artes corruptas (p. 91).'],
  ['Ceremony', 'V', ['Major'], ['Supernatural'], '84', 'Da la Habilidad Ceremony 1: dirigir o unirse a rituales de grupo (p. 91).'],
  ['Debauchery', 'V', ['Major'], ['Unholy Method'], '84', 'Da la Habilidad Debauchery 1 (Método impío, cap. 10).'],
  ['Demonic Blood', 'V', ['Major'], ['Supernatural', 'Tainted'], '84', 'Un padre es un demonio: Infernal Might (Corpus) 5, Resistencia Mágica, 30 niveles de Poderes infernales, vida corta; obliga a Tragic Life.'],
  ['Demonic Might', 'V', ['Minor'], ['Supernatural'], '84', 'Solo con Demonic Blood: +2 a su Infernal Might; vis de Corpus al morir = Might/5 hacia arriba; no más de la mitad de sus Virtudes.'],
  ['Demonic Powers', 'V', ['Minor'], ['Supernatural'], '84-85', 'Solo con Demonic Blood: 20 niveles más de Poderes infernales; no más de la mitad de sus Virtudes.'],
  ['Devil Child', 'V', ['Special'], [], '85', 'Sin coste; Virtud gratuita del Compañero mítico hijo de demonios (p. 100).'],
  ['Diablerie', 'V', ['Major'], ['Unholy Power'], '85', 'Da la Habilidad Diablerie 1 (Poder impío, cap. 10).'],
  ['Diabolist', 'V', ['Special'], [], '85', 'Sin coste; solo para un Compañero mítico que ha entregado su alma al reino infernal (cap. 10).'],
  ['Effusion', 'V', ['Major'], ['Unholy Power'], '85', 'Da la Habilidad Effusion 1 (Poder impío, cap. 10).'],
  ['Enticer of Multitudes', 'V', ['Minor'], ['General', 'Tainted'], '85', 'Como Inspirational, pero solo para llevar a la gente al mal; el grupo hace tiradas de Rasgo de Personalidad del pecado con bono de +5 o más.'],
  ['Gender Shift', 'V', ['Minor'], ['Supernatural', 'Tainted'], '85', 'Cada medianoche puede cambiar de sexo; no funciona embarazada.'],
  ['Hermetic Sorcery', 'V', ['Major'], ['Hermetic', 'Tainted'], '85', 'Al estudiar un Arte goético gana la mitad de esa experiencia en Rego; al estudiar un Saber sobrenatural, la mitad en Vim.'],
  ['Hex', 'V', ['Major'], ['Supernatural'], '85', 'Da la Habilidad Hex 1 (maldecir a los enemigos, p. 92).'],
  ['Immune to Disease', 'V', ['Major'], ['Supernatural', 'Tainted'], '85', 'Las enfermedades no le afectan (salvo las que envía Dios como azote).'],
  ['Infernal Blessing', 'V', ['Major', 'Minor'], ['Supernatural', 'Tainted'], '85-86', 'Menor: 60 niveles de efectos impíos (ninguno de más de nivel 40); Mayor: 120 (máximo nivel 60); 3 puntos de Warping al tomarla; hasta 5 veces (10 un Compañero mítico).'],
  ['Infernal Heirloom', 'V', ['Minor'], ['Supernatural', 'Tainted'], '86', 'Un objeto mágico hecho por un diabolista: un efecto al día equivalente a un hechizo de nivel 25.'],
  ['Incantation', 'V', ['Major'], ['Unholy Method'], '86', 'Da la Habilidad Incantation 1 (Método impío, cap. 10).'],
  ['Malediction', 'V', ['Major'], ['Unholy Power'], '86', 'Da la Habilidad Malediction 1 (Poder impío, cap. 10).'],
  ['Mentored by Demons', 'V', ['Minor'], ['General', 'Tainted'], '86', '+50 puntos de experiencia en cualquier Habilidad (+50 más cada vez que se compra); puede pasar del máximo por edad.'],
  ['Phantasm', 'V', ['Major'], ['Unholy Power'], '86', 'Da la Habilidad Phantasm 1 (Poder impío, cap. 10).'],
  ['Psychomachia', 'V', ['Major'], ['Unholy Power'], '86', 'Da la Habilidad Psychomachia 1 (Poder impío, cap. 10).'],
  ['Sense Passions', 'V', ['Major'], ['Supernatural'], '86', 'Da la Habilidad Sense Passions 1: ve las pasiones y debilidades de los demás (p. 94).'],
  ['Summoner', 'V', ['Special'], [], '86-87', 'Sin coste; solo para un Compañero mítico formado como aprendiz de un hechicero (cap. 11).'],
  ['Summoning', 'V', ['Major'], ['Goetic Art'], '87', 'Arte principal del Ars Goetia: Summoning a 0; con las demás Artes goéticas, ata, destruye y controla demonios (cap. 11).'],
  ['Tainted Treasure', 'V', ['Minor'], ['General', 'Tainted'], '87', 'Un gran tesoro maldito (equivale a Wealthy) que solo se deja gastar en pecado y acaba por destruir lo que compra.'],
  ['Corrupted Abilities', 'D', ['Minor'], ['Supernatural', 'Tainted'], '87', '+3 al usar la Habilidad con fines egoístas o pecaminosos (5 px si el +3 decide el éxito); −3 si el uso es neutral o altruista (−5 px si por eso falla). Acto impío.'],
  ['Corrupted Arts', 'D', ['Minor'], ['Hermetic', 'Tainted'], '87-88', 'Lo mismo con un Arte: +3 al Total de Lanzamiento y de Penetración con fines egoístas o pecaminosos; −3 si no; la magia parece impía.'],
  ['Corrupted Spells', 'D', ['Minor'], ['Hermetic', 'Tainted'], '88', 'Lo mismo con al menos 30 niveles de hechizos formulaicos: ±3 y ±5 px de dominio; con experiencia negativa, olvida el hechizo.'],
  ['Demonic Familiar', 'D', ['Minor'], ['Story'], '88', 'Ligado a un famulus (demonio familiar que posee a un animal): presta sus sentidos u oculta la mancha de sus Poderes, pero tiene sus propios fines.'],
  ['Depraved', 'D', ['Major', 'Minor'], ['Personality'], '88', 'Intenta socavar la religión y evita el Dominio; no tiene por qué ser infernalista.'],
  ['Evil Destiny', 'D', ['Major'], ['Story'], '88', 'El reino infernal se interesa por él sin que lo sepa; el máster lo usa con sutileza.'],
  ['False Power', 'D', ['Major'], ['Supernatural', 'Tainted'], '88-89', 'Una Virtud Sobrenatural suya está ligada también al reino infernal y parece impía; una vez por cada Virtud, las siguientes como Defecto Menor.'],
  ['Impious Friend', 'D', ['Minor'], ['Story', 'Tainted'], '89', 'Un demonio menor se hace pasar por amigo suyo y lo guía hacia un destino trágico.'],
  ['Manufactured Ignorance', 'D', ['Minor'], ['Story', 'Tainted'], '89', 'Una Ilusión (Delusion) sostenida por demonios menores que le dan pruebas; una pequeña casualidad afortunada por historia.'],
  ['No Tradition', 'D', ['Minor'], ['General'], '89', 'Infernalista sin tradición infernal: aprende Habilidades infernales de quien las enseñe, siempre con penalización a su Total de Avance.'],
  ['Repellent', 'D', ['Major'], ['General', 'Tainted'], '89', '−6 a todas las tiradas que requieren confianza; a cambio, una ventaja menor del rasgo demoníaco.'],
  ['Tainted Offspring', 'D', ['Major'], ['Story', 'Tainted'], '89-90', 'Un hijo suyo ha sido marcado por un demonio poderoso para cosas grandes y desagradables.'],
  ['Tragic Life', 'D', ['Major'], ['Story'], '90', 'Los demonios han manipulado su vida: es un personaje manchado, con un Rasgo de Personalidad pecaminoso.'],
  ['Vengeful Powers', 'D', ['Major'], ['Story', 'Tainted'], '90', 'Un Poder no infernal suyo atrae la venganza infernal: cada uso no pecaminoso tiene un efecto secundario dañino.'],
  ['Witch Marks', 'D', ['Minor'], ['General', 'Tainted'], '90', 'Pequeñas deformidades que se reconocen como marcas de diabolista; si se descubren, lo toman por bruja.']];

function consulta(inicial) {
  const tipos = ['Goetic Art', 'Hermetic', 'General', 'Personality', 'Story', 'Supernatural', 'Tainted', 'Unholy Method', 'Unholy Power'];
  return [sinDado(calc('Consulta de las Virtudes y Defectos nuevos (pp. 82-90)', [
    { k: 'k', l: 'Virtudes o Defectos', op: [['t', 'Los dos'], ['V', 'Virtudes'], ['D', 'Defectos']], v: inicial },
    { k: 's', l: 'Tamaño', op: [['t', 'Todos'], ['Major', 'Major (Mayor)'], ['Minor', 'Minor (Menor)'], ['Special', 'Special (sin coste)']], v: 't' },
    { k: 'c', l: 'Categoría', op: [['t', 'Todas']].concat(tipos.map(x => [x, x])), v: 't' }], v => {
    const L = VYD.filter(x => (v.k === 't' || x[1] === v.k) && (v.s === 't' || x[2].includes(v.s)) && (v.c === 't' || x[3].includes(v.c)));
    return { base: null, lineas: [aviso(L.length + ' de ' + VYD.length + ' entradas.', true), ...L.map(x => h('p', null, [h('b', { text: x[0] + ' ' }),
      h('span', { class: 'fh', text: '(' + (x[1] === 'V' ? 'Virtud' : 'Defecto') + ' ' + x[2].join(' o ') + (x[3].length ? ', ' + x[3].join(', ') : '') + '; ' + (x[4].includes('-') ? 'pp. ' : 'p. ') + x[4] + '): ' }), x[5]]))] };
  }, 'Las categorías son las del recuadro «New Virtues» (p. 82) y «New Flaws» (p. 87), con las líneas de tipo de cada entrada («Major, Supernatural, Tainted»); «Tainted» marca las que se pueden tomar por haber sido manchado por demonios, y siempre llevan además otra categoría. Corruption figura como Major, Supernatural en su entrada, aunque falta en la lista del recuadro. El resumen de cada una es mío (mira el texto del libro para los detalles).'))];
}

/* ------------------------------------------------------------------ pestaña «Sangre demoníaca» (pp. 84-85) */
function sangre() {
  return [sinDado(calc('Sangre demoníaca: Might, vis y Poderes infernales (pp. 84-85)', [
    { k: 'm', l: 'Veces que tiene Demonic Might', v: 0, min: 0 }, { k: 'p', l: 'Veces que tiene Demonic Powers', v: 0, min: 0 },
    { k: 'vt', l: 'Puntos de Virtudes en total (para el tope de la mitad)', v: 10, min: 0 }], v => {
    const mg = 5 + 2 * v.m, vis = Math.ceil(mg / 5), niv = 30 + 20 * v.p, mitad = Math.floor(v.vt / 2), L = [];
    L.push(linea('Infernal Might (Corpus):', '5 de Demonic Blood + 2 × ' + v.m + ' = ' + mg + '.'), linea('Vis de Corpus en su cuerpo al morir:', 'Might / 5 hacia arriba = ' + vis + (vis === 1 ? ' peón' : ' peones') + ' (con Demonic Blood solo: 1 peón).'),
      linea('Niveles de Poderes infernales:', '30 + 20 × ' + v.p + ' = ' + niv + '.'));
    if (v.m > mitad) L.push(aviso('Demonic Might ' + v.m + ' veces pasa de la mitad de sus Virtudes (' + mitad + ' puntos).', false));
    if (v.p > mitad) L.push(aviso('Demonic Powers ' + v.p + ' veces pasa de la mitad de sus Virtudes (' + mitad + ' puntos).', false));
    return { base: null, lineas: L };
  }, 'Cifras de la p. 84: Demonic Blood da Infernal Might (Corpus) 5 y 30 niveles de Poderes infernales; cada Demonic Might suma +2 al Might y cada Demonic Powers, 20 niveles. Lectura: «no más de la mitad de sus Virtudes» se compara aquí con los puntos de Virtudes (cada una de estas Virtudes vale 1, es Menor) y por separado para Might y para Powers; el libro dice «it» sin aclarar si las dos juntas. Con Demonic Blood no se puede tener Infernal Blessing y no hay hijos (p. 84).')),
  sinDado(calc('Coste en Might de un Poder infernal de la Sangre demoníaca (p. 84)', [{ k: 'n', l: 'Nivel del efecto (base más magnitudes)', v: 30, min: 1 }], v => {
    const mag = Math.ceil(v.n / 5), c = Math.max(1, Math.ceil(mag / 2));
    return { base: null, lineas: [linea('Magnitud:', 'nivel / 5 = ' + mag + (v.n % 5 ? ' (hacia arriba)' : '') + '.'), linea('Coste en puntos de Might:', 'magnitud / 2 = ' + c + ' (siempre al menos 1).'),
      nota('Caso de la ficha de Malachi (p. 101): «Free the Devil’s Servant», base 15, +1 Toque, +2 Sol: nivel ' + sube(15, 3) + ', magnitud 6, 3 puntos.')] };
  }, 'El libro dice «la magnitud dividida entre dos (pero siempre al menos un punto)» y no explica el redondeo (aquí, hacia arriba). Si el Poder es constante (duración Sol, dos usos al día y Desencadenante ambiental, ArM5, p. 99) su coste se resta siempre de la reserva de Might y no se puede apagar.')),
  sinDado(calc('Envejecimiento de la Sangre demoníaca (p. 84)', [{ k: 'e', l: 'Edad efectiva ahora', v: 25, min: 0 }, { k: 'a', l: 'Años que pasan', v: 10, min: 0 }], v => {
    let e = v.e, tiradas = 0;
    for (let i = 0; i < v.a; i++) { if (e >= 35) tiradas += 2; e += 2; }
    return { base: null, lineas: [linea('Edad efectiva al final:', v.e + ' + 2 × ' + v.a + ' = ' + e + ' años.'), linea('Tiradas de envejecimiento:', tiradas + ' (dos por año mientras su edad efectiva, al empezar el año, sea de 35 o más).'),
      nota('No muestra los efectos del envejecimiento en las Características; los puntos de envejecimiento cuentan hacia la Decrepitud.')] };
  }, 'Regla de la p. 84: la edad efectiva sube dos años por cada año que pasa y hace dos tiradas de envejecimiento al año cuando llega a 35; solo los rituales de longevidad lo detienen o lo frenan. Lectura: la edad efectiva de partida es la que se escribe (el libro no dice desde cuándo cuenta el doble).'))];
}

/* ------------------------------------------------------------------ pestaña «Bendición infernal» (pp. 85-86) */
const BEND = [['Infernal Ability', 'Debauchery', 'Phantasm', 20], ['Infernal Confidence', 'Debauchery', 'Psychomachia', 20], ['Infernal Device', 'Incantation', 'Effusion', 40], ['Infernal Greatness', 'Incantation', 'Diablerie', 60],
  ['Infernal Health', 'Incantation', 'Consumption', 40], ['Infernal Powers', 'Incantation', 'Diablerie', 40], ['Infernal Protection', 'Incantation', 'Diablerie', 40], ['Infernal Prowess', 'Debauchery', 'Consumption', 40]];
function bendicion() {
  return [sinDado(calc('Niveles que da Infernal Blessing (pp. 85-86)', [{ k: 'n', l: 'Veces tomada como Virtud Menor', v: 1, min: 0 }, { k: 'm', l: 'Veces tomada como Virtud Mayor', v: 0, min: 0 },
    { k: 'c', l: 'Tipo de personaje', op: [['n', 'Personaje normal'], ['c', 'Compañero mítico']], v: 'n' }, { k: 'g', l: 'Niveles de efectos ya repartidos', v: 0, min: 0 }], v => {
    const tot = 60 * v.n + 120 * v.m, max = v.m > 0 ? 60 : v.n > 0 ? 40 : 0, veces = v.n + v.m, tope = v.c === 'c' ? 10 : 5, L = [];
    L.push(linea('Niveles de efectos impíos:', '60 × ' + v.n + ' + 120 × ' + v.m + ' = ' + tot + '.'), linea('Nivel máximo de un solo efecto:', max ? max + (v.m > 0 ? ' (hay una Mayor)' : ' (solo Menores)') + '.' : 'ninguno.'),
      linea('Quedan por repartir:', Math.max(0, tot - v.g) + ' niveles.'), linea('Al tomarla:', '3 puntos de Warping y 1 punto de experiencia en una Reputación infernal adecuada.'));
    if (v.g > tot) L.push(aviso('Has repartido ' + (v.g - tot) + ' niveles de más.', false));
    L.push(veces > tope ? aviso('Se puede tomar como mucho ' + tope + ' veces (Virtud manchada' + (v.c === 'c' ? ', diez para un Compañero mítico' : '') + '): llevas ' + veces + '.', false) : aviso(pl(veces, 'toma', 'tomas') + ' de ' + tope + ' como mucho.', true));
    return { base: null, lineas: L };
  }, 'Cifras de la p. 85: Menor, 60 niveles con ninguno de más de 40; Mayor, 120 con ninguno de más de 60; los niveles de varias tomas se suman, pero el límite de nivel sigue siendo el de 40 con Menores (p. 85). Los efectos se diseñan como si se lanzaran sobre el personaje con alcance Toque, probablemente con duración Forsaken (cap. 10). Lectura: con una Mayor y una Menor, el máximo de un efecto es 60. Los 3 puntos de Warping se cuentan al tomar la Virtud (el libro no dice si cada vez).')),
  sinDado(calc('Una bendición de las del libro (p. 86)', [{ k: 'b', l: 'Bendición', op: BEND.map((x, i) => [i, x[0] + ' (nivel ' + x[3] + ')']), v: 0 }, { k: 'v', l: 'Virtud con la que se toma', op: [['n', 'Menor (60 niveles, máx. 40)'], ['m', 'Mayor (120 niveles, máx. 60)']], v: 'n' }], v => {
    const b = BEND[Number(v.b)], max = v.v === 'm' ? 60 : 40;
    return { base: null, lineas: [linea(b[0] + ':', 'Método ' + b[1] + ', Poder ' + b[2] + ', nivel ' + b[3] + '.'), b[3] > max ? aviso('El nivel ' + b[3] + ' pasa del máximo por efecto de esa Virtud (' + max + ').', false) : aviso('Cabe: nivel ' + b[3] + ' de un máximo de ' + max + ' por efecto.', true),
      linea('Veces que cabe en la Virtud:', Math.floor((v.v === 'm' ? 120 : 60) / b[3]) + ' (de ' + (v.v === 'm' ? 120 : 60) + ' niveles).')] };
  }, 'Nombre, Método, Poder y nivel de la lista del libro (p. 86); cada una está sujeta a la aprobación del máster.'))];
}

/* ------------------------------------------------------------------ pestaña «Virtudes nuevas (Infernal Heirloom a Tainted Treasure)» (pp. 86-87) */
function entrenado() {
  return [sinDado(calc('Mentored by Demons: experiencia extra (p. 86)', [{ k: 'n', l: 'Veces tomada', v: 1, min: 0 }], v => ({ base: null, lineas: [linea('Experiencia extra:', '50 × ' + v.n + ' = ' + 50 * v.n + ' puntos para gastar en cualquier Habilidad.'),
    nota('Puede superar el máximo de nivel por edad de la creación de personajes y dar Habilidades normalmente reservadas a trasfondos oportunos. Quien llega a este extremo sabe que sus maestros son sobrenaturales.')] }),
  'Cifra de la p. 86: 50 puntos de experiencia adicionales cada vez que se compra la Virtud.'))];
}

/* ------------------------------------------------------------------ pestaña «Defectos nuevos (Corrupted Abilities a Evil Destiny)» (pp. 87-88) */
function corruptos() {
  return [sinDado(calc('Habilidades, Artes y hechizos corruptos (pp. 87-88)', [{ k: 'k', l: 'Defecto', op: [['hab', 'Corrupted Abilities (una Habilidad)'], ['arte', 'Corrupted Arts (un Arte)'], ['hech', 'Corrupted Spells (un hechizo)']], v: 'hab' },
    { k: 'u', l: 'Uso', op: [['p', 'Egoísta o pecaminoso'], ['n', 'Neutral o altruista']], v: 'p' }, { k: 't', l: 'Total de la tirada sin el ±3 (con el dado)', v: 9 }, { k: 'f', l: 'Dificultad (Factor de Dificultad, o nivel del hechizo)', v: 12, min: 0 }], v => {
    const mod = v.u === 'p' ? 3 : -3, t2 = v.t + mod, ok0 = v.t >= v.f, ok1 = t2 >= v.f;
    const que = v.k === 'hab' ? 'la Habilidad' : v.k === 'arte' ? 'el Arte' : 'ese hechizo';
    const L = [linea('Modificador:', sg(mod) + (v.k === 'arte' || v.k === 'hech' ? ' al Total de Lanzamiento y al de Penetración' : ' a la tirada') + '.'), linea('Total:', v.t + ' ' + sg(mod) + ' = ' + t2 + ' (dificultad ' + v.f + '): ' + (ok1 ? 'sale bien.' : 'falla.'))];
    if (v.u === 'p' && !ok0 && ok1) L.push(aviso('El +3 decide el éxito: gana 5 puntos de experiencia en ' + que + (v.k === 'hech' ? ' (hacia su dominio)' : '') + '.', true));
    else if (v.u === 'n' && ok0 && !ok1) L.push(aviso('El −3 hace fallar: pierde 5 puntos de experiencia en ' + que + (v.k === 'hech' ? '; si quedan en negativo, olvida el hechizo del todo' : '') + '.', false));
    else L.push(nota('No cambia la experiencia: el modificador no decide el resultado.'));
    L.push(nota('Cualquier uso de lo corrupto es impío y lo notan los Poderes divinos.'));
    return { base: null, lineas: L };
  }, 'Reglas de pp. 87-88 (mismo patrón en los tres Defectos): +3 si el uso es egoísta o pecaminoso, −3 si es neutral o altruista; ±5 puntos de experiencia cuando el modificador decide el éxito o el fallo. En los hechizos también cuenta si el −3 hace perder Fatiga. Solo se toman una vez, pero pueden afectar a varias Habilidades, Artes o hechizos.'))];
}

/* ------------------------------------------------------------------ pestaña «Defecto: Falso Poder» (pp. 88-89) */
function falsoPoder() {
  return [sinDado(calc('Falso Poder: puntos de Defecto (pp. 88-89)', [{ k: 'n', l: 'Virtudes Sobrenaturales con Falso Poder', v: 1, min: 0 }], v => {
    const pts = v.n > 0 ? 3 + (v.n - 1) : 0;
    return { base: null, lineas: [linea('Puntos de Defecto:', v.n > 0 ? '3 (la primera, Mayor) + 1 × ' + (v.n - 1) + ' (las demás, Menores) = ' + pts + '.' : 'ninguno.'),
      nota('No se aplica a Virtudes ya afiliadas al reino infernal, y el grupo puede no permitirlo con las derivadas del reino divino.')] };
  }, 'Regla de la p. 89: una vez por cada Virtud Sobrenatural, la primera como Defecto Mayor y las siguientes como Menores.'))];
}

/* ------------------------------------------------------------------ pestaña «Habilidades nuevas (Ceremony a Effusion)» (pp. 91-92) */
function ceremonia() {
  return [sinDado(calc('Ceremonia infernal: Total de un grupo (p. 91)', [{ k: 'j', l: 'El grupo', op: [['sin', 'Sin jefe'], ['con', 'Con jefe']], v: 'sin' }, { k: 'ce', l: 'Suma de las puntuaciones de Ceremony de los participantes (sin jefe)', v: 0, min: 0 },
    { k: 'n', l: 'Participantes (con el personaje focal; en un ritual infernal, 13)', v: 13, min: 1 }, { k: 'lj', l: 'Ceremony del jefe (con jefe)', v: 0, min: 0 }, { k: 'f', l: 'Total del personaje focal', v: 0 },
    { k: 'ap', l: 'Suma de (Característica + Habilidad o Método) de los que aportan', v: 0 }], v => {
    const L = [];
    let tot = v.f + v.ap;
    if (v.j === 'sin') {
      const gm = v.ce - 13;
      tot += gm;
      L.push(linea('Modificador de grupo:', 'suma de Ceremony ' + v.ce + ' − 13 = ' + sg(gm) + '.'));
    } else L.push(linea('Con jefe:', 'su Ceremony (' + v.lj + ') dice cuántos otros pueden aportar: ' + pl(v.lj, 'persona', 'personas') + '; no se aplica modificador de grupo.'));
    L.push(linea('Total del personaje focal:', v.f + ' + ' + v.ap + (v.j === 'sin' ? ' + (' + sg(v.ce - 13) + ')' : '') + ' = ' + tot + '.'));
    if (v.j === 'sin' && v.n !== 13) L.push(aviso('El libro dice que en un ritual infernal son siempre 13 (12 participantes y el personaje focal): ahora hay ' + v.n + '.', false));
    L.push(nota('Cada participante cuenta como el lanzador; si el Poder usa un Método, todos lo realizan. Quien no tiene la Habilidad o el Método solo aporta su Característica. Los que tienen una Puntuación de Jerarquía mayor que la de todos los demás deben dirigir.'));
    return { base: null, lineas: L };
  }, 'Reglas de la p. 91: sin jefe, el modificador de grupo es «Total Ceremony scores – 13» y se suma al Total del personaje focal; todos los participantes suman su (Característica + Habilidad) o (Característica + Método). Con jefe, el libro no da modificador de grupo y la Ceremony del jefe limita cuántos otros cuentan (el resto puede participar, pero no suma ni cuenta como lanzador).')),
  calc('Corruption: corromper a quien escucha o lee (p. 91)', [{ k: 'co', l: 'Comunicación', v: 0 }, { k: 'cr', l: 'Corruption', v: 1, min: 0 }, { k: 'pe', l: 'Percepción del objetivo', v: 0 }, { k: 'il', l: 'Infernal Lore del objetivo', v: 0, min: 0 }], v => {
    const b = v.co + v.cr, r = v.pe + v.il;
    return { base: b, pifia: 0, res: t => 'Total de Corruption: ' + t + '. El objetivo que sospecha o se resiste tira Percepción + Infernal Lore (+ dado) = ' + r + ' + dado contra este total.',
      lineas: [linea('Total de Corruption:', 'Comunicación ' + sg(v.co) + ' + Corruption ' + v.cr + ' = ' + b + ' + dado (de estrés o simple, según la situación).'),
        linea('Resistencia del objetivo:', 'Percepción ' + sg(v.pe) + ' + Infernal Lore ' + v.il + ' = ' + r + ' + su dado.'), nota('Si lo resiste, evita ganar el Defecto o el Rasgo de Personalidad pero gana la experiencia; si falla, la estación se pierde; si pifia, quizá gane el Defecto de todos modos.')] };
  }, 'Fórmula de la p. 91: «roll a die (stress or simple, depending on the situation) and add her Communication and Corruption scores». Lectura: el libro dice «contra este total» y no aclara el empate. La pifia depende del tipo de dado; aquí el botón tira sin dado de pifia.')];
}

/* ------------------------------------------------------------------ pestaña «Habilidad: Hex» (p. 92) */
const RETRASO = [['-12', 'momento (moment)'], ['-9', 'hora (hour)'], ['-6', 'día (day)'], ['-3', 'semana (week)'], ['0', 'mes (month)'], ['3', 'estación (season)'], ['6', 'año (year)'], ['9', 'generación (generation)'], ['12', 'toda una vida (lifetime)']];
const GRAVEDAD = [[30, 'Terminal (5 botches)', 'muerte repentina', 5], [24, 'Critical (4 botches)', 'todas las Características se reducen en 3', 4], [18, 'Major (3 botches)', 'una enfermedad debilitante', 3],
  [12, 'Serious (2 botches)', 'quedar ciego', 2], [6, 'Minor (1 botch)', 'fracaso automático en una tarea importante', 1]];
function hex() {
  return [calc('Hex: maldecir a un enemigo (p. 92)', [{ k: 'i', l: 'Inteligencia', v: 0 }, { k: 'x', l: 'Hex', v: 1, min: 0 }, { k: 'a', l: 'Bono del aura', v: 0 }, { k: 'd', l: 'Plazo del maleficio', op: RETRASO, v: '0' }], v => {
    const b = v.i + v.x + v.a + Number(v.d);
    return { base: b, pifia: 1, res: t => {
      const g = GRAVEDAD.find(x => t >= x[0]);
      return g ? 'Gravedad ' + g[1] + ' (ejemplo del libro: ' + g[2] + '). Para deshacerlo con Perdo Vim, un milagro, etc.: nivel ' + g[3] * 10 + '; la absolución lo anula.' : 'Menos de 6: no pasa nada.';
    }, lineas: [linea('Total antes del dado:', 'Inteligencia ' + sg(v.i) + ' + Hex ' + v.x + ' + aura ' + sg(v.a) + ' + plazo ' + sg(Number(v.d)) + ' = ' + b + '.'),
      linea('Tabla Hex Effects:', '6+ Minor (1 botch), 12+ Serious (2), 18+ Major (3), 24+ Critical (4), 30+ Terminal (5).'), nota('Si pifia, el maleficio puede ocurrir con resultados imprevistos (quizá contra ella o alguien cercano), con Warping o pérdida de Fatiga.')] };
  }, 'Fórmula de la p. 92: «stress die + Intelligence + Hex + aura bonus + modifiers» (el plazo entre «moment −12» y «lifetime +12» siempre se suma). Lectura: el libro no dice cuántos dados de pifia (aquí, uno, como en las tiradas habituales). El nivel para deshacer un maleficio es el número de dados de pifia que equivale × 10 (un maleficio serio, nivel 20; uno crítico, 40).')];
}

/* ------------------------------------------------------------------ pestaña «Habilidades: Sense Passions y True Name» (p. 94) */
function sentir() {
  return [calc('Sense Passions: sentir las pasiones (p. 94)', [{ k: 'p', l: 'Percepción', v: 0 }, { k: 's', l: 'Sense Passions', v: 1, min: 0 }, { k: 'a', l: 'Aura (modificador)', v: 0 },
    { k: 'o', l: 'Qué intenta', op: [['9', 'La emoción más poderosa de una persona (9)'], ['15', 'Su Rasgo de Personalidad dominante (15)'], ['12', 'La fuente de emoción más poderosa a la vista (12)'], ['6', 'Si un aura tiene pátina (tarnish) o temple, y de qué tipo (6)']], v: '9' }], v => {
    const b = v.p + v.s + v.a, fd = Number(v.o);
    return { base: b, pifia: 1, res: t => (t >= fd ? 'Lo siente (dificultad ' + fd + ').' : 'Falla (dificultad ' + fd + ').') + ' Debe superar la Resistencia Mágica del objetivo si la tiene (es una Habilidad Sobrenatural: la afectan las auras).',
      lineas: [linea('Total antes del dado:', 'Percepción ' + sg(v.p) + ' + Sense Passions ' + v.s + ' + aura ' + sg(v.a) + ' = ' + b + '. Dificultad ' + fd + '.')] };
  }, 'Fórmula y dificultades de la p. 94: «stress die + Perception + Sense Passions + aura»; 9 para la emoción más poderosa de una persona, 15 para su Rasgo dominante, 12 o más para la fuente de emoción más fuerte a la vista, 6 para la pátina o el temple de un aura. Lectura: el libro no dice cuántos dados de pifia (aquí, uno).')];
}

/* ------------------------------------------------------------------ pestaña «Afiliaciones de reino» (p. 93) */
function afiliacion(t) {
  const tb = t.bloques.find(b => b.tabla).tabla.filas;
  return [sinDado(calc('Afiliación de reino de una Virtud, Defecto o Habilidad (p. 93)', [{ k: 'a', l: 'Virtud, Defecto o Habilidad', op: tb.map((f, i) => [i, f[0]]), v: 0 }], v => {
    const f = tb[Number(v.a)], r = f[1], L = [linea(f[0] + ':', 'afiliada al reino ' + r + ' (referencia del libro: ' + f[2] + ').')];
    if (/or|and|,/.test(r)) L.push(nota('Con varias afiliaciones, el máster elige con cuál se juega y qué columna de la tabla de interacción de reinos se usa (Mágica, Feérica o Infernal); aun así se lee como impía ante una investigación divina.'));
    else if (r === 'Infernal') L.push(nota('Usa la columna de Poder infernal de la tabla de interacción de reinos (bono en auras infernales).'));
    return { base: null, lineas: [...L, nota('Todas se leen como impías ante una investigación divina y se pueden obtener por Warping infernal o de un maestro de una tradición infernal (p. 93). Las que no llevan tirada ni Total (Command Animals, Amorphous…) siguen afiliadas al reino infernal aunque las penalizaciones del aura no importen.')] };
  }, 'Datos de la tabla «Realm Affiliations» (p. 93); la columna «Reference» dice dónde se explica cada una.'))];
}

/* ------------------------------------------------------------------ pestaña «Infernalistas y jerarquía» (pp. 94-95) */
function jerarquia() {
  return [sinDado(calc('Puntuación de Jerarquía (Hierarchy Score) (p. 95)', [{ k: 'a', l: 'Reputación 1', v: 1, min: 0 }, { k: 'b', l: 'Reputación 2', v: 0, min: 0 }, { k: 'c', l: 'Reputación 3', v: 0, min: 0 }, { k: 'd', l: 'Reputación 4', v: 0, min: 0 }], v => {
    const m = Math.max(v.a, v.b, v.c, v.d);
    return { base: null, lineas: [linea('Puntuación de Jerarquía:', m + ' (la de la Reputación más alta).'), nota('Una Reputación infernal inicial de nivel 1 la tiene todo el que empieza con Habilidades, Virtudes o Defectos infernales o manchados. Las Reputaciones infernales siempre cuentan como beneficiosas (no se llevan con Defectos de mala Reputación como Infamous) y suben y bajan como dice ArM5, p. 167.')] };
  }, 'Regla de la p. 95: «la puntuación de la Reputación más alta que tenga el personaje». Lectura: se toma la mayor de las que se escriban (lo normal es que sean las infernales). Se usa en muchas fórmulas de los Poderes, en la Vituperación y en las Ceremonias (quien tiene más Jerarquía que el resto debe dirigir).'))];
}

/* ------------------------------------------------------------------ pestaña «Vituperación» (p. 95) */
function vituperacion() {
  return [calc('Vituperación: evitar el castigo del Infierno (p. 95)', [{ k: 'st', l: 'Vitalidad (Stamina)', v: 0 }, { k: 'co', l: 'Concentración', v: 0, min: 0 }, { k: 'cf', l: 'Puntuación de Confianza', v: 0, min: 0 },
    { k: 'ws', l: 'Warping Score', v: 0, min: 0 }, { k: 'wp', l: 'Puntos de Warping ganados', v: 2, min: 0 }, { k: 'hj', l: 'Puntuación de Jerarquía', v: 0, min: 0 }, { k: 'au', l: 'Aura local (modificador)', v: 0 },
    { k: 'di', l: 'Dado de la fuerza infernal (tíralo aparte; sin pifia)', v: 0 }, { k: 'dc', l: 'Decrepitud', v: 0, min: 0 }], v => {
    const A = v.st + v.co + v.cf, Bq = v.ws + v.wp + v.hj + v.au;
    return { base: A, pifia: 1, res: t => {
      const ok = t >= Bq + v.di;
      return (ok ? 'Lo logra (' + t + ' contra ' + (Bq + v.di) + '): a los dos minutos controla las fuerzas y no sufre secuelas.' : 'Falla (' + t + ' contra ' + (Bq + v.di) + '): sufre la Vituperación (según su Warping Score, de unos minutos a muchos años).')
        + ' Confianza: ' + (v.cf < v.ws || v.cf < v.dc ? 'sube en 1 (es menor que su Warping Score o su Decrepitud)' : 'no sube (no es menor que su Warping Score ni su Decrepitud)') + '; gana ' + v.wp + ' puntos de Confianza (no si pifió la tirada).';
    }, lineas: [linea('Del personaje:', 'Vitalidad ' + sg(v.st) + ' + Concentración ' + v.co + ' + Confianza ' + v.cf + ' = ' + A + ' + dado de estrés.'), linea('De la fuerza infernal:', 'Warping Score ' + v.ws + ' + puntos ganados ' + v.wp + ' + Jerarquía ' + v.hj + ' + aura ' + sg(v.au) + ' = ' + Bq + ' + dado de estrés (sin pifia)' + (v.di ? ' (' + v.di + ' ya tirado) = ' + (Bq + v.di) : '') + '.'),
      nota('Se hace al ganar 2 o más puntos de Warping de golpe o al fallar al canalizar el poder infernal. Si falla, la duración se saca de la tabla del Crepúsculo del mago (ArM5, p. 88), que no está en este libro.')] };
  }, 'Fórmulas de la p. 95 (el libro las pone una encima de otra, la primera acaba en «vs.»): [Stamina + Concentration + Confidence Score + dado de estrés] contra [Warping Score + puntos de Warping ganados + Hierarchy Score + aura local + dado de estrés (sin pifia)]. Lectura: el libro no dice quién gana el empate (aquí gana el personaje). La Confianza sube en 1 si es menor que su Warping Score o su Decrepitud (el libro dice «either», se lee «cualquiera de las dos»), y gana tantos puntos de Confianza como puntos de Warping ganó, salvo si pifió la tirada de evitarlo.'),
  sinDado(calc('Tirada de envejecimiento al terminar la Vituperación (p. 95)', [{ k: 'e', l: 'Edad', v: 30, min: 0 }, { k: 'cv', l: 'Modificador de condiciones de vida del año anterior (solo si duró una estación o menos)', v: 0 }, { k: 'ws', l: 'Warping Score modificado', v: 0, min: 0 }], v => {
    const b = Math.ceil(v.e / 10) - v.cv + v.ws;
    return { base: null, lineas: [linea('Total sin el dado:', '(edad / 10, hacia arriba) ' + Math.ceil(v.e / 10) + ' − condiciones de vida ' + v.cv + ' + Warping Score ' + v.ws + ' = ' + b + '.'), nota('Se le suma un dado de estrés sin pifia; el resultado se lee en la Tabla de Envejecimiento (ArM5). Los rituales de longevidad no cuentan durante la Vituperación.')] };
  }, 'Fórmula de la p. 95: «stress die (no botch) + (age / 10, rounded up) − living conditions modifier + Warping Score».'))];
}

/* ------------------------------------------------------------------ pestaña «Sacrificio» (p. 95) */
const SACRIF = [['2', 'efigie del objetivo (effigy of target)'], ['4', 'animal'], ['6', 'animal negro (animal, black)'], ['8', 'humano (human)'], ['10', 'humano inocente (human, innocent)']];
function sacrificio() {
  return [sinDado(calc('Sacrificio ritual (p. 95)', [{ k: 'f', l: 'Total del efecto sin el sacrificio', v: 0 }, { k: 's', l: 'Sacrificio', op: SACRIF, v: '4' }], v => {
    const b = Number(v.s);
    return { base: null, lineas: [linea('Bono por el sacrificio:', sg(b) + '.'), linea('Total del efecto:', v.f + ' ' + sg(b) + ' = ' + (v.f + b) + '.'), nota('Dura una hora más de ritual, más o menos. La víctima se sujeta y se mata, a menudo despacio y con crueldad; es un acto impío.')] };
  }, 'Tabla «Sacrifice / Bonus» de la p. 95: efigie +2, animal +4, animal negro +6, humano +8, humano inocente +10. Lo puede hacer cualquier infernalista y se suma al Total del efecto.'))];
}

/* ------------------------------------------------------------------ pestaña «Profanar lo santo» (p. 96) */
function profanar() {
  return [sinDado(calc('Profanar un objeto santo para sacar vis (p. 96)', [{ k: 'o', l: 'Objeto', op: [['n', 'Objeto bendecido o símbolo de fe'], ['r', 'Reliquia santa']], v: 'n' }, { k: 'cf', l: 'Puntuación de Confianza del personaje', v: 2, min: 0 }, { k: 'fe', l: 'Puntuación de Fe de la reliquia', v: 1, min: 0 }], v => {
    const L = [];
    if (v.o === 'n') {
      L.push(v.cf >= 1 ? aviso('Gasta 1 punto de Confianza y consigue 1 peón de vis de una Forma adecuada a su naturaleza.', true) : aviso('Necesita al menos 1 punto de Confianza para gastar.', false));
    } else {
      const falta = v.fe + 1;
      L.push(v.cf > v.fe ? aviso('Su Confianza (' + v.cf + ') supera la Fe (' + v.fe + '): puede profanarla sin gastar el punto de Confianza (la Fe lo sustituye). Da 1 peón de vis.', true) : aviso('Su Confianza (' + v.cf + ') no supera la Fe (' + v.fe + '): la reliquia se resiste. Necesita ' + falta + '.', false),
        nota('Profanar una reliquia atrae la enemistad del santo asociado (ver «Realms of Power: The Divine»).'));
    }
    L.push(nota('La vis es normalmente vis infesta (cap. 1); un objeto muy santo puede dar vis sordida o incluso vis prava.'));
    return { base: null, lineas: L };
  }, 'Reglas de la p. 96: profanar cuesta 1 punto de Confianza y da un peón de vis de la Forma adecuada; con una reliquia, la Fe sustituye al punto de Confianza, pero la Confianza del personaje debe ser mayor que la Fe (una reliquia de Fe 3 exige Confianza 4).'))];
}

/* ------------------------------------------------------------------ pestaña «Personajes manchados» (pp. 96-97) */
function manchado() {
  return [sinDado(calc('Comprobar un personaje manchado (Tainted) (p. 97)', [{ k: 'tl', l: 'Tiene el Defecto Tragic Life', chk: true, v: true }, { k: 'ps', l: 'Tiene el Defecto Plagued by Supernatural Entity', chk: false },
    { k: 'vm', l: 'Puntos de Virtudes manchadas', v: 0, min: 0 }, { k: 'dm', l: 'Puntos de Defectos manchados', v: 3, min: 0 }, { k: 'mc', l: 'Es un Compañero mítico', chk: false }], v => {
    const L = [], tv = v.mc ? 10 : 5;
    L.push(v.tl && v.ps ? aviso('Tiene a la vez Tragic Life y Plagued: el libro da uno o el otro (el primero, si aún vive bajo el control de su creador; el segundo, si se rebeló y soporta su enemistad).', false)
      : v.tl || v.ps ? aviso('Tiene ' + (v.tl ? 'Tragic Life (aún bajo el control de su creador demoníaco)' : 'Plagued by Supernatural Entity (se rebeló contra el diseño y sufre la enemistad del demonio)') + ': cumple.', true)
        : aviso('Un personaje jugador manchado debe tener Tragic Life o Plagued by Supernatural Entity (los no jugadores libres de su creador pueden no tener ninguno, pero ninguno empieza independiente y sin amenazas).', false));
    L.push(v.vm + v.dm >= 1 ? aviso('Tiene al menos una Virtud o Defecto manchado: cumple.', true) : aviso('Todos los personajes manchados deberían tener al menos una Virtud o un Defecto manchado.', false));
    L.push(v.vm > tv || v.dm > 5 ? aviso('Se pasa del tope inicial: Virtudes manchadas ' + v.vm + ' de ' + tv + ', Defectos manchados ' + v.dm + ' de 5.', false) : aviso('Dentro del tope inicial: Virtudes manchadas ' + v.vm + ' de ' + tv + ', Defectos manchados ' + v.dm + ' de 5.', true));
    return { base: null, lineas: L };
  }, 'Recuadro «Key Flaws for the Tainted» (p. 97) y «Tainted Virtues and Flaws» (p. 82): los personajes jugadores manchados tienen Tragic Life o Plagued by Supernatural Entity, al menos una Virtud o Defecto manchado y hasta cinco puntos de cada (diez de Virtudes en un Compañero mítico).'))];
}

/* ------------------------------------------------------------------ pestaña «Los hijos de los demonios y la sangre demoníaca» (pp. 99-100) */
function hijos() {
  return [sinDado(calc('¿Puede tener Sangre demoníaca (Demonic Blood)? (pp. 84-85 y 99-100)', [{ k: 'tl', l: 'Tiene Tragic Life Mayor que compense la Virtud', chk: true, v: true }, { k: 'ib', l: 'Quiere o tiene Infernal Blessing', chk: false },
    { k: 'or', l: 'Quiere o tiene una Virtud que lo afilie a otro reino (El Don, True Faith, Faerie Blood, Blood of the Nephilim, The False Gift…)', chk: false }, { k: 'ua', l: 'Quiere o tiene Unaging o Age Quickly', chk: false },
    { k: 'hi', l: 'Quiere tener hijos o Dependientes de ese tipo', chk: false }, { k: 'gr', l: 'Es un grog', chk: false }], v => {
    const m = [];
    if (!v.tl) m.push('debe compensar la Virtud con el Defecto Mayor Tragic Life (p. 84)');
    if (v.ib) m.push('no puede tomar Infernal Blessing: Demonic Powers la sustituye (p. 84)');
    if (v.or) m.push('no puede tomar ninguna Virtud que lo afilie a otro reino, ni versiones corruptas como The False Gift (p. 84)');
    if (v.ua) m.push('no puede tomar Unaging ni Age Quickly (p. 84)');
    if (v.hi) m.push('no puede tener hijos (es estéril) ni Dependientes de ese tipo (pp. 84 y 99)');
    if (v.gr) m.push('los grogs no deberían tomar esta Virtud (p. 84)');
    return { base: null, lineas: [m.length ? aviso('No cumple: ' + m.join('; ') + '.', false) : aviso('Cumple los requisitos del libro.', true),
      nota('Además: no necesita comer ni beber ni puede tener hijos, aunque siente los impulsos; no es un mago (no puede tener El Don: para un aprendiz o mago marcado por el Infierno se usan las reglas de los niños manchados y The False Gift, cap. 12) y vive la mitad de años que un humano (p. 84).')] };
  }, 'Comprobación a partir de los requisitos que da el libro para Demonic Blood (pp. 84-85 y 99-100). Con permiso del máster; los personajes con sangre demoníaca son sobre todo personajes del máster (p. 100).'))];
}

/* ------------------------------------------------------------------ pestaña «Compañero mítico: Devil Child» (pp. 100-101) */
function devilChild() {
  return [sinDado(calc('Compañero mítico Devil Child: presupuesto (p. 100)', [{ k: 'x', l: 'Puntos de Defectos además de Tragic Life (hasta 7)', v: 7, min: 0 }, { k: 'dm', l: 'Veces que toma Demonic Might', v: 0, min: 0 }, { k: 'dp', l: 'Veces que toma Demonic Powers', v: 0, min: 0 },
    { k: 'vm', l: 'Puntos de Virtudes manchadas', v: 3, min: 0 }], v => {
    const x = Math.min(7, Math.max(0, v.x)), df = 3 + x, tot = 2 * df + 1, req = 3 + 1, libres = tot - req, mitad = Math.floor(tot / 2), L = [];
    L.push(linea('Defectos:', 'Tragic Life Mayor (3) + ' + x + ' = ' + df + ' puntos (máximo 10).'), linea('Virtudes:', '2 × ' + df + ' + 1 (Virtud Menor gratuita) = ' + tot + ' puntos' + (df === 10 ? ' (el máximo de 21)' : '') + '.'),
      linea('Obligatorias:', 'Devil Child (gratuita), Demonic Blood (3) y Puissant Guile (1) = ' + req + ' puntos.'), linea('Libres para el resto:', tot + ' − ' + req + ' = ' + libres + ' puntos' + (x === 0 ? ' (las 3 gratuitas del libro)' : '') + '.'));
    if (v.dm > mitad) L.push(aviso('Demonic Might ' + v.dm + ' veces pasa de la mitad de sus Virtudes (' + mitad + ').', false));
    if (v.dp > mitad) L.push(aviso('Demonic Powers ' + v.dp + ' veces pasa de la mitad de sus Virtudes (' + mitad + ').', false));
    if (v.vm > 10) L.push(aviso('Pasa de diez puntos de Virtudes manchadas.', false));
    if (v.dm + v.dp > libres) L.push(aviso('Demonic Might y Demonic Powers (' + (v.dm + v.dp) + ' puntos) pasan de los puntos libres (' + libres + ').', false));
    return { base: null, lineas: L };
  }, 'Cifras de la p. 100: cada punto de Defecto vale dos de Virtudes y la Virtud Menor gratuita permite hasta 21 puntos con 10 de Defectos; Tragic Life es obligatorio, Demonic Blood y Puissant Guile también, y el libro dice que pueden tomar «tres puntos de Virtudes más sin coste» y «siete puntos de Defectos más». Lectura de las «tres»: las que quedan de 6 (por Tragic Life) + 1 (la Menor gratuita) − 4 (Demonic Blood y Puissant Guile) = 3. Cualquiera de las Debilidades demoníacas (cap. 4) puede tomarse como el Defecto Lesser Malediction.'))];
}

export const CALC = {
  'd-intro': presupuesto,
  'd-virtudes-a': () => consulta('V'),
  'd-sangre': sangre,
  'd-bendicion': bendicion,
  'd-virtudes-c': entrenado,
  'd-defectos-a': () => consulta('D').concat(corruptos()),
  'd-falso-poder': falsoPoder,
  'd-hab-a': ceremonia,
  'd-hex': hex,
  'd-sentir': sentir,
  'd-afiliacion': afiliacion,
  'd-infernalistas': jerarquia,
  'd-vituperacion': vituperacion,
  'd-sacrificio': sacrificio,
  'd-profanar': profanar,
  'd-manchados': manchado,
  'd-hijos': hijos,
  'd-devilchild': devilChild
};
