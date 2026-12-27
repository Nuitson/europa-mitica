/* Calculadoras de «El Reino Divino» («Realms of Power: The Divine»), grupo a (introducción y cap. 2, pp. 4-33): CALC[id de pestaña] = () => [nodos] (con calc() de tradiciones.js).
   Aplican solo las fórmulas del libro (cada una cita su página). La referencia de auras (auras.js) ya tiene la tabla de niveles de aura del Manual y la creación de ángeles
   (criaturaasistd.js, criaturareglad.js) los coros, el Poder Divino mínimo, los Rasgos y los poderes de cada coro; aquí van las cuentas de este libro: la fuerza del Dominion según
   el lugar y la hora y su pulso con otras auras, el rito que lo crea y cómo crece o se apaga, las auras empíreas, la desorientación en las regiones celestiales, el coste de crear
   una regio divina, los poderes con cifras de los coros y de los ángeles de ejemplo, y una ayuda para dar voz a un ángel. */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';
import { anotaTirada } from './registrotiradas.js';

const ent = n => Math.max(0, Math.floor(Number(n) || 0));
const pts = n => n + (n === 1 ? ' punto' : ' puntos');

/* p. 10, «Dominion Power Examples» y las guías de «Dominion Power»: [id, texto, mínimo, máximo] */
const LUGARES = [['rural', 'Zona rural', 1, 1], ['pueblo', 'Pueblo o fortificación', 2, 2], ['ciudad', 'Ciudad', 3, 3], ['consagrado', 'Terreno consagrado', 3, 5], ['iglesia', 'Iglesia pequeña', 4, 4],
  ['catedral', 'Iglesia grande o catedral', 5, 5], ['peregrinacion', 'Lugar de peregrinación o veneración', 4, 8],
  ['grande', 'San Pedro de Roma, Santa Sofía, la Cúpula de la Roca, el monte Sinaí', 5, 10], ['culto', 'Donde se reúnen a rezar, en lugar consagrado (guía de la p. 10)', 4, 4],
  ['casas', 'Las casas de los fieles (guía de la p. 10)', 3, 3], ['trabajo', 'Los lugares de trabajo de los fieles (guía de la p. 10)', 1, 2]];
const HORAS = [['dia', 'Día corriente'], ['noche', 'De noche (−1)'], ['santo', 'Día santo, como los domingos (+1)']];
const AREAS = [['familia', 'Una familia', 5], ['aldea', 'Una aldea o un pueblo', 10], ['ciudad', 'Una ciudad', 15], ['ducado', 'Un ducado', 20], ['reino', 'Un reino o una nación', 30], ['imperio', 'Un imperio (Bizancio, el Califato)', 40]];
const OFICIOS = [['flor', 'Una flor (Poder Divino 5, según el libro)', '5'], ['tormenta', 'Una tormenta de truenos o una montaña', '15 a 20'], ['invierno', 'El invierno (Amabael)', '40'], ['sol', 'El sol (Galgilliel)', '70']];
const DICHOS = ['Profecías terribles (Dire prophecies)', 'Misiones imposibles (Impossible quests)', 'Instrucciones inexplicables (Inexplicable instructions)', 'Silencio inescrutable (Inscrutable silence)',
  'Insultos y burlas (Insults and derision)', 'Presagios gozosos (Joyous foretelling)', 'Alabanzas a Dios (Praises to God)', 'Frases que suenan profundas pero no se entienden (Statements that sound profound but are otherwise incomprehensible)',
  'Cuentos extraños (Strange tales)', 'Saludos cálidos (Warm salutations)'];

const CALC = {
  'a-dominion': () => [
    calc('Fuerza del Dominion de un lugar y de la hora (p. 10)', [
      { k: 'lug', l: 'Lugar', op: LUGARES.map(x => [x[0], x[1]]) }, { k: 'hora', l: 'Momento', op: HORAS }],
    v => {
      const L = LUGARES.find(x => x[0] === v.lug), aj = v.hora === 'noche' ? -1 : v.hora === 'santo' ? 1 : 0;
      const lo = Math.max(0, L[2] + aj), hi = Math.max(0, L[3] + aj);
      return { base: null, lineas: [linea('Fuerza del Dominion:', lo === hi ? String(lo) : lo + ' a ' + hi + ' (según lo santo que sea el sitio)'),
        linea('Cálculo:', 'la tabla da ' + (L[2] === L[3] ? L[2] : L[2] + ' a ' + L[3]) + (aj ? ', ' + sg(aj) + ' por ' + (aj < 0 ? 'ser de noche' : 'ser día santo') : ', sin ajuste de hora') + '.')] };
    }, 'La tabla es del libro (p. 10); «de noche, resta uno al nivel, y suma uno en los días santos». Las mezquitas y sinagogas de importancia igual a la de una iglesia tienen el mismo Dominion. Dentro de una iglesia el Dominion baja del altar al umbral y a su cementerio (el ejemplo: 5 en el altar, 4 en la iglesia y 3 alrededor); las ciudades rara vez pasan de 3, salvo cerca de la iglesia o el monasterio (4).'),
    calc('El Dominion frente al aura de otro reino (pp. 10-11)', [
      { k: 'dom', l: 'Fuerza del Dominion de día', v: 4 }, { k: 'otra', l: 'Fuerza del aura de otro reino', v: 4 }, { k: 'sub', l: 'Puntos que sube esa aura en sus días sagrados', v: 1 },
      { k: 'sag', l: 'Hoy es día sagrado del otro aura', chk: true }],
    v => {
      const O = Math.max(0, v.otra) + (v.sag ? Math.max(0, v.sub) : 0);
      const fila = (t, d) => {
        d = Math.max(0, d);
        return linea('Dominion ' + t + ' (' + d + ' contra ' + O + '):', d > O ? 'manda el Dominion.' : d === O ? 'con la misma fuerza, el Dominion se impone al otro aura.' : 'manda el otro aura, que es más fuerte.');
      };
      return { base: null, lineas: [fila('de día', v.dom), fila('de noche (−1)', v.dom - 1), fila('en día santo (+1)', v.dom + 1)] };
    }, 'Regla del libro (pp. 10-11): ante un aura de otro reino de la misma fuerza, el Dominion se impone; un aura más fuerte lo arrolla. Ejemplo del libro: iglesia de Dominion 4 sobre un templo de Pan con aura feérica 4: de día manda el Dominion; de noche (Dominion 3) y en los días sagrados de Pan (aura feérica 5) sale el aura feérica. Ponlo con 4, 4 y +1 y marca el día sagrado.')],
  'a-dominion-crear': () => [
    calc('Rito del Dominion (p. 11)', [
      { k: 'com', l: 'Comunicación del oficiante', v: 0 }, { k: 'teo', l: 'Teología o Saber del Dominio (el mayor)', v: 2 }, { k: 'fieles', l: 'Fieles reunidos', v: 10 }],
    v => {
      const base = v.com + v.teo, falta = [];
      if (v.teo < 2) falta.push('el oficiante necesita Teología o Saber del Dominio de 2 o más');
      if (v.fieles < 10) falta.push('hacen falta al menos diez creyentes');
      return { base: falta.length ? null : base, pifia: 1, lineas: [linea('Tirada:', 'dado de estrés ' + sg(base) + ' (Comunicación + Teología) contra Dificultad 6.'),
        linea('Requisitos:', falta.length ? 'no se cumplen: ' + falta.join('; ') + '.' : 'el oficiante tiene la Virtud Social adecuada (sacerdote, rabino, ’alim…) y hay quien lo escuche en un sitio consagrado o bendecido.')],
      res: t => (t >= 6 ? 'Rito logrado (' + dec(t) + ' ≥ 6). Hace falta otro rito logrado (puede ser de otra persona) para que el Dominion aparezca; con el primero solo se consagra el lugar.' : 'Rito fallido (' + dec(t) + ' < 6).') };
    }, 'Fórmula del libro (p. 11): Comunicación + Teología (o Saber del Dominio) + dado de estrés contra Dificultad 6. Un rito logrado consagra el lugar o deja entrar al Dominion; hacen falta dos ritos logrados para crear un Dominion (el aura nace con nivel 3). Una pifia puede traer Deformación, el desagrado divino o la atención de seres infernales.'),
    calc('Cuánto crece el Dominion que se crea (p. 12)', [
      { k: 'anos', l: 'Años que la congregación lleva rezando cada semana', v: 0 }, { k: 'grande', l: 'Congregación grande e iglesia importante, de amplia fama', chk: true },
      { k: 'fe', l: 'Puntos de Fe de la reliquia más santa que haya (0 si no hay)', v: 0 }],
    v => {
      let r = 3, mot = '3 al terminar el segundo rito';
      if (v.anos >= 1) { r = 4; mot += ', 4 tras un año de culto regular'; }
      if (v.anos >= 10 && v.grande) { r = 5; mot += ', 5 tras una década si la congregación es grande y la iglesia importante'; }
      if (v.fe > 5) { const rr = 5 + (v.fe - 5); if (rr > r) { r = rr; mot += ', y 5 + 1 por cada Punto de Fe de la reliquia por encima de cinco (' + (v.fe - 5) + ')'; } }
      return { base: null, lineas: [linea('Dominion del lugar de culto:', String(r)), linea('Cálculo:', mot + '.'),
        linea('Alrededor:', 'las viviendas de la congregación, 3; sus lugares de trabajo, 2 o 1 (p. 12).')] };
    }, 'El libro (p. 12): el Dominion nace con nivel 3 y llega «tan lejos como se oigan las oraciones o se vea el suelo consagrado»; a los cinco hace falta una congregación grande y una iglesia de importancia. Más de cinco solo con objetos o reliquias de más de cinco Puntos de Fe: +1 por cada punto por encima de cinco.'),
    calc('Cuándo se apaga un Dominion abandonado (p. 12)', [
      { k: 'aura', l: 'Fuerza del Dominion al abandonar el sitio', v: 4 }, { k: 'culto', l: 'Meses que fue un lugar de culto regular', v: 6 }, { k: 'desde', l: 'Meses desde que se abandonó', v: 0 }],
    v => {
      const A = ent(v.aura), T = Math.max(0, v.culto), t = Math.max(0, v.desde);
      if (A === 0 || T === 0) return { base: null, lineas: [linea('Dominion actual:', '0.')] };
      const paso = T / A, perdido = Math.min(A, Math.floor(t / paso + 1e-9)), ahora = A - perdido;
      return { base: null, lineas: [linea('Dominion actual:', String(ahora)), linea('Se apaga del todo a los:', dec(T) + ' meses (lo que duró el culto).'),
        linea('Pierde un punto cada:', dec(paso) + ' meses (el tiempo de culto ÷ el nivel).')] };
    }, 'Regla del libro (p. 12): «el tiempo que tarda en apagarse es el mismo que el lugar fue de culto regular», y la caída es regular. Su ejemplo (aura 4, seis meses de culto): baja a 3 a las seis semanas, a 2 a los tres meses, a 1 a los cuatro meses y medio y a 0 a los seis; la cuenta lo generaliza dividiendo el tiempo por el nivel. La basílica de Letrán, que lleva siglos siendo centro de culto, no baja aunque dure la saga.'),
    calc('La Hostia consagrada (p. 11)', [{ k: 'pasos', l: 'Pasos de distancia a la Hostia', v: 0 }, { k: 'prof', l: 'Ha sido profanada', chk: true }],
    v => {
      const r = v.prof ? 0 : Math.max(0, 5 - Math.floor(Math.max(0, v.pasos) / 5));
      return { base: null, lineas: [linea('Dominion a esa distancia:', String(r)), linea('Cálculo:', v.prof ? 'una Hostia profanada (por ejemplo, para un uso supersticioso) pierde todo su Dominion.' : '5 en la Hostia, menos 1 cada cinco pasos: ' + ent(v.pasos) + ' pasos = −' + Math.floor(Math.max(0, v.pasos) / 5) + '.')] };
    }, 'La Eucaristía irradia un Dominion (no un aura empírea) de 5 hasta el Viernes Santo siguiente; baja uno cada cinco pasos y se desvanece del todo si se profana (p. 11).')],
  'a-empireas': () => [
    calc('Aura empírea de un milagro (p. 12)', [{ k: 'niv', l: 'Nivel del milagro', v: 50 }],
    v => {
      const r = v.niv >= 50 ? Math.floor((v.niv - 50) / 5) + 1 : 0;
      return { base: null, lineas: [linea('Aura empírea:', String(r)), linea('Cálculo:', r ? '1 punto por cada cinco niveles por encima de 50, contando el 50 como 1 (' + v.niv + ' → ' + r + ').' : 'el milagro es de menos de nivel 50: no deja aura.')] };
    }, 'Regla del libro (p. 12): «un punto por cada cinco niveles del milagro por encima de 50»; un milagro de nivel 50 da un aura empírea de 1 y uno de nivel 65, de 4. Dura mientras el efecto siga presente o influya en la persona o el lugar; es estática (no se mueve) y se extiende en una esfera hasta donde llega el efecto del milagro. La actividad milagrosa continua la mantiene.'),
    calc('Aura empírea de la morada de un ser divino (pp. 12-13)', [{ k: 'est', l: 'Estaciones que pasa en el lugar', v: 1 }, { k: 'poder', l: 'Poder Divino del ser', v: 20 }],
    v => {
      const tope = Math.floor(Math.max(0, v.poder) / 10), r = Math.min(ent(v.est), tope);
      return { base: null, lineas: [linea('Aura empírea:', String(r)), linea('Tope:', 'Poder Divino ÷ 10 = ' + tope + '.')] };
    }, 'Regla del libro (pp. 12-13), con el ejemplo del lobo santo Lupersus: si pasa una estación o más en un sitio, este empieza a tener un aura empírea de 1, que sube uno por estación hasta un máximo de su Poder Divino ÷ 10, en una esfera hasta los límites de su morada. Las personas y las reliquias solo irradian un aura empírea con cinco o más Puntos de Fe (si están bajo un altar dan Dominion); el libro no da una cifra para ellas.')],
  'a-celestiales': () => [
    calc('Desorientación en una regio celestial (p. 14)', [
      { k: 'sta', l: 'Vitalidad', v: 0 }, { k: 'hab', l: 'Saber del Dominio, o Parma Magica u otra protección (la mayor)', v: 0 }, { k: 'reg', l: 'Nivel de la regio', v: 1 }, { k: 'fe', l: 'Gasta un Punto de Fe', chk: true }],
    v => {
      const ef = 3 * Math.max(0, v.reg);
      if (v.fe) return { base: null, lineas: [linea('Resultado:', 'gastando un Punto de Fe ignora la desorientación celestial del todo (sigue sintiendo la regio, pero actúa sin penalización).')] };
      return { base: v.sta + v.hab, pifia: 1, lineas: [linea('Tirada:', 'dado de estrés ' + sg(v.sta + v.hab) + ' (Vitalidad + habilidad) contra ' + ef + ' (nivel × 3).'),
        linea('Si falla:', 'queda aturdido hasta que salga, con ' + sg(-ef) + ' a toda tirada (nivel × 3).')],
      res: t => (t >= ef ? 'Supera la desorientación (' + dec(t) + ' ≥ ' + ef + '): actúa con normalidad.' : 'Falla (' + dec(t) + ' < ' + ef + '): ' + sg(-ef) + ' a toda tirada.') };
    }, 'Fórmulas del libro (pp. 14-15): superar la desorientación celestial = Vitalidad + Saber del Dominio + dado de estrés contra un Factor de Facilidad igual al nivel de la regio × 3; un personaje con Parma Magica u otra protección mágica usa esa habilidad si es mayor; fallar da una penalización igual al nivel × 3. Superarla no quita las sensaciones, solo la penalización.'),
    calc('Exposición prolongada a una regio celestial (p. 15)', [
      { k: 'sta', l: 'Vitalidad', v: 0 }, { k: 'par', l: 'Parma Magica (o habilidad parecida)', v: 0 }, { k: 'reg', l: 'Nivel de la regio', v: 1 }, { k: 'fat', l: 'Niveles de Fatiga que puede perder antes de quedar Inconsciente', v: 5 },
      { k: 'tiempo', l: 'Horas dentro (días, si tiene Fe Verdadera)', v: 0 }, { k: 'fv', l: 'Tiene Fe Verdadera (cuenta días en vez de horas)', chk: true }],
    v => {
      const lim = Math.max(0, v.sta + v.par + 3), u = v.fv ? 'días' : 'horas', t = Math.max(0, v.tiempo), fat = ent(v.fat), reg = ent(v.reg);
      const extra = Math.max(0, t - lim), fperd = Math.min(extra, fat), warp = Math.max(0, extra - fat) * reg;
      return { base: null, lineas: [linea('Aguanta sin daño:', lim + ' ' + u + ' (Vitalidad + Parma Magica + 3).'),
        linea('Pierde Fatiga:', 'un nivel por ' + (v.fv ? 'día' : 'hora') + ' desde entonces; ' + (extra ? 'en ' + t + ' ' + u + ' lleva ' + fperd + ' nivel' + (fperd === 1 ? '' : 'es') + ' perdido' + (fperd === 1 ? '' : 's') + '.' : 'aún no.')),
        linea('Se queda Inconsciente a los:', (lim + fat) + ' ' + u + '.'),
        linea('Puntos de Deformación:', warp + ' (' + reg + ' por ' + (v.fv ? 'día' : 'hora') + ' desde que está Inconsciente)' + (reg >= 2 ? '; con dos o más al ' + (v.fv ? 'día' : 'hora') + ' puede venir el Ascenso Divino, y mientras dure no gana más.' : '.'))] };
    }, 'Fórmulas del libro (p. 15): límite de exposición = Vitalidad + Parma Magica (o habilidad parecida) + 3 horas; después pierde 1 nivel de Fatiga por hora; ya Inconsciente, gana tantos Puntos de Deformación por hora como el nivel de la regio. Con Fe Verdadera cuenta días en vez de horas. Si la ganancia es de dos o más, puede causar Ascenso Divino (véase «Bendecidos por Dios, Deformación divina»).')],
  'a-crear-regio': () => [
    calc('Poder Divino para crear una regio divina (pp. 15-16)', [
      { k: 'niveles', l: 'Niveles de la regio', v: 1, min: 1 }, { k: 'rating', l: 'Nivel (rating) de la regio', v: 1, min: 1 }, { k: 'poder', l: 'Poder Divino del ser', v: 20 }, { k: 'pool', l: 'Puntos de Poder que tiene ahora', v: 20 }],
    v => {
      const n = Math.max(1, ent(v.niveles)), r = Math.max(1, ent(v.rating)), coste = 10 * (n + r - 1);
      const puede = v.poder >= 20;
      return { base: null, lineas: [linea('Coste de crearla:', coste + ' Puntos de Poder (10 por la primera, y 10 más por cada nivel o punto de rating adicional).'),
        linea('Mantenerla:', 'dura un año; después, ' + coste + ' Puntos de Poder cada mes (tantos como se gastaron en crearla) o se vuelve inestable y desaparece.'),
        linea('¿Puede?', (puede ? 'Poder Divino ' + v.poder + ' (20 o más): sí' : 'con menos de 20 de Poder Divino no puede crear regiones') + (puede ? (v.pool >= coste ? '; le alcanza con su reserva.' : '; no le alcanza ahora con su reserva (' + v.pool + ' de ' + coste + ').') : '.'))] };
    }, 'Regla del libro (pp. 15-16): los seres divinos con Poder Divino de 20 o más pueden crear regiones divinas temporales de cualquiera de los dos tipos; gastan al menos 10 puntos para una regio de un nivel y rating 1, y 10 puntos más por cada nivel o punto de rating adicional. Un efecto de décima magnitud o más puede crear una regio temporal espontánea, pero el libro no da sistema: queda a la historia.')],
  'a-rasgos': () => [
    calc('Características no físicas de un ángel y su Clarividencia (pp. 19, 21)', [{ k: 'poder', l: 'Poder Divino del ángel', v: 20 }],
    v => {
      if (v.poder < 1) return { base: null, lineas: [linea('Resultado:', 'un ángel tiene al menos 1 punto de Poder Divino; con un Poder negativo está destruido para siempre.')] };
      const m = Math.ceil(v.poder / 10);
      return { base: null, lineas: [linea('Inteligencia, Percepción, Presencia y Comunicación:', sg(m) + ' (de 1 a 10 de Poder +1, de 11 a 20 +2, y así).'),
        linea('Clarividencia para hallar regiones de otros reinos:', dec(v.poder / 5) + ' (Poder Divino ÷ 5).'), linea('Características físicas del Manto:', '7 puntos del libro básico (p. 30), más si el ángel es muy poderoso.')] };
    }, 'Fórmulas del libro: Características no físicas según el Poder Divino (p. 19: «1-10 +1; 11-20 +2, y así; Poder 90, +9») y Clarividencia igual al Poder ÷ 5 para hallar regiones no divinas (p. 21). El libro no da el redondeo de la Clarividencia. Ojo: la ficha de Nasir (Poder 25) tiene +2 en vez de +3. Para crear un ángel entero, usa «Crear criatura» del Bestiario (ángel).')],
  'a-coro1': () => [
    calc('Castigar el mal (Smite Evil) de un serafín (p. 21)', [{ k: 'pts', l: 'Puntos de Poder gastados', v: 1 }, { k: 'mult', l: 'Quién lo usa', op: [['10', 'Serafín (nivel = puntos × 10)'], ['20', 'San Miguel (nivel = puntos × 20)']] }],
    v => {
      const n = Math.max(0, v.pts) * Number(v.mult);
      return { base: null, lineas: [linea('Nivel del efecto:', String(n)), linea('Cálculo:', pts(Math.max(0, v.pts)) + ' × ' + v.mult + '.'), linea('Alcance:', 'como el Olvido eterno del demonio, y afecta también a las hadas.')] };
    }, 'Fórmula del libro: «el nivel del efecto se determina por el número de Puntos de Poder gastados multiplicado por 10» (serafines, p. 21); la ficha de san Miguel (p. 31) lo multiplica por 20. Fuego celestial: como Pilum de fuego, pero con +30 de daño.'),
    calc('El Carro de los cuatro querubines (p. 22)', [{ k: 'cada', l: 'Puntos de Poder que paga cada querubín', v: 30 }],
    v => ({ base: null, lineas: [linea('Querubines:', '4, cada uno paga ' + v.cada + ' puntos: ' + (4 * v.cada) + ' en total.'),
      linea('Efecto:', 'el objetivo queda purificado: quita toda su Deformación, Decrepitud y Puntos de Envejecimiento; o sube Inteligencia, Percepción, Presencia y Comunicación a +3 (si son menores); o sube en 1 su Fe Verdadera.')] }),
    'El Carro (p. 22) cuesta 30 puntos y lo han de usar cuatro querubines a la vez, cada uno pagando su coste. Los querubines lo usan rara vez y solo con los más santos y piadosos.')],
  'a-coro2': () => [
    calc('Espejo radiante de un trono (p. 22)', [{ k: 'poder', l: 'Poder Divino del trono', v: 25 }],
    v => ({ base: null, lineas: [linea('Aura divina creada:', '+2 sobre el aura divina del lugar, con Temple Justo.'), linea('Influencia Santa total:', dec(Math.max(0, v.poder) / 2) + ' (Poder Divino ÷ 2).'),
      linea('Coste:', '30 puntos de Poder.')] }),
    'Regla del libro (p. 22): refleja una parte de la Luz Divina primordial en un lugar; sube el aura divina dos puntos y le da un Temple Justo; actúa como las demás auras divinas creadas y sin atender, y se desvanece con el tiempo. Su Influencia Santa total es el Poder Divino del trono ÷ 2 (véase «Bendecidos por Dios, Influencia Santa»).'),
    calc('Mandato divino de una dominación (p. 23)', [{ k: 'poder', l: 'Poder Divino de la dominación', v: 10 }, { k: 'obj', l: 'Poder Divino del ser al que manda', v: 5 }, { k: 'alin', l: 'El objetivo no tiene Poder Divino, pero está alineado con el reino Divino (Fe Verdadera, Poderes Santos)', chk: true }],
    v => {
      const ok = v.alin ? true : v.obj <= v.poder;
      return { base: null, lineas: [linea('¿Puede mandarle?', ok ? 'sí' + (v.alin ? ', pagando 5 puntos de Poder.' : ', sin gasto (0 puntos).') : 'no: su Poder Divino es mayor que el de la dominación.'),
        linea('Resistencia:', 'el poder tiene que superar la Resistencia Mágica del objetivo.')] };
    }, 'Regla del libro (p. 23): una dominación puede mandar a cualquier ser con Poder Divino igual o menor que el suyo que cumpla una tarea, use uno de sus poderes o revele lo que sepa; también a cualquiera alineado con el reino Divino gastando cinco puntos de Poder. Debe vencer la Resistencia Mágica.'),
    calc('Poder Divino de una autoridad según su oficio (p. 23)', [{ k: 'of', l: 'Oficio', op: OFICIOS.map(x => [x[0], x[1]]) }],
    v => { const o = OFICIOS.find(x => x[0] === v.of); return { base: null, lineas: [linea('Poder Divino:', o[2] + '.')] }; },
    'Regla del libro (p. 23): «el Poder Divino de una autoridad debe reflejar su oficio»: una autoridad de una flor puede tener 5; una de una tormenta o una montaña, 15 o 20; Galgilliel, que cuida el sol, tiene 70 y Amabael, que cuida el invierno, 40. Mínimo 5 para una autoridad.')],
  'a-coro3': () => [
    calc('Poderes de un principado: expulsar y mover los corazones (p. 24)', [{ k: 'area', l: 'Tamaño del dominio afectado', op: AREAS.map(x => [x[0], x[1]]) }, { k: 'extra', l: 'Puntos de Poder más, de 5 en 5, para subir el temple', v: 0 }],
    v => {
      const A = AREAS.find(x => x[0] === v.area), temple = 2 + Math.floor(Math.max(0, v.extra) / 5);
      return { base: null, lineas: [linea('Fuerza incalculable del Cielo:', A[2] + ' puntos de Poder (expulsa de su dominio hasta el ocaso a los seres con Poder no Divino; Penetración doble contra Poder Infernal).'),
        linea('Mover los corazones de los hombres:', A[2] + ' puntos de Poder, con un temple de ' + sg(temple) + ' (+2 y +1 por cada 5 puntos más).')] };
    }, 'Cifras del libro (p. 24): una familia 5 puntos; una aldea o pueblo 10; una ciudad 15; un ducado 20; un reino o nación 30; un imperio 40. «Mover los corazones» cuesta lo mismo y solo actúa en áreas y sobre personas bajo un aura divina; el temple es +2 y +1 por cada 5 puntos más. La ficha da «10 o más puntos» para este poder y «5 o más» para el otro.'),
    calc('Luz irresistible de un arcángel (p. 25)', [{ k: 'pen', l: 'Poder Divino del arcángel (su Penetración)', v: 50 }, { k: 'obj', l: 'Poder (Might) del ser alcanzado', v: 30 }, { k: 'inf', l: 'Tiene Poder Infernal', chk: true }],
    v => {
      const golpes = Math.floor(Math.max(0, v.obj) / 10) + 1;
      return { base: null, lineas: [linea('Daño:', '+' + (v.inf ? 80 : 40) + ' a todo ser no divino que lo perciba' + (v.inf ? ' (el doble contra Poder Infernal)' : '') + '.'),
        linea('Poder que quita:', '10 puntos por uso. Un ser con ' + v.obj + ' queda destruido (Poder negativo) al ' + golpes + '.º uso.'), linea('Penetración:', v.pen + ' (el Poder entero, sin reducir).'), linea('Coste:', '20 puntos de Poder.')] };
    }, 'Regla del libro (p. 25): el rayo alcanza a todos los que puedan sentir al arcángel (los que él elija), hace +40 de daño a los seres no divinos (el doble contra los de Poder Infernal) y les quita 10 puntos de Poder; los reducidos a Poder negativo quedan destruidos para siempre. Penetración igual a su Poder entero.')],
  'a-dirigir': () => [h('section', { class: 'cr-card', style: 'margin:10px 0' }, (() => {
    const out = h('p', { class: 'note', 'aria-live': 'polite' });
    return [h('h3', { class: 'm-sub', text: 'Qué suele decir un ángel (p. 27)' }),
      h('p', { class: 'fh', text: 'El libro da diez cosas que suele haber en una charla con un ángel (en una Visión o invocado por Merkavah). No hay tabla de dados: tirar un d10 sobre la lista es solo una ayuda para el narrador.' }),
      h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { const i = Math.floor(Math.random() * 10); anotaTirada({ n: 'd10: qué dice el ángel', tipo: 'simple', dados: [i + 1], total: i + 1 }); out.textContent = 'd10 = ' + (i + 1) + ': ' + DICHOS[i] + '.'; } }, 'Tirar un d10')),
      out, h('p', { class: 'fh', text: 'Orden del libro: ' + DICHOS.map((d, i) => (i + 1) + ' ' + d.split(' (')[0].toLowerCase()).join('; ') + '.' })];
  })())],
  'a-ej1': () => [
    calc('Bendición de un ángel: coste en Poder (pp. 27-28)', [{ k: 'niv', l: 'Nivel del efecto de la Bendición', v: 10 }],
    v => ({ base: null, lineas: [linea('Poder Divino que cuesta:', String(Math.ceil(Math.max(0, v.niv) / 10)) + ' (nivel ÷ 10, redondeado hacia arriba).')] }),
    'Regla de las fichas de Asuryal y Camuel: la Bendición es el poder santo del capítulo «Bendecidos por Dios», con el coste en Poder Divino determinado por el nivel de la Bendición ÷ 10. El libro no dice cómo redondear.')],
  'a-ej2': () => [
    calc('Magia santa de Eiael (p. 29)', [{ k: 'mag', l: 'Magnitud del efecto', v: 10 }],
    v => ({ base: null, lineas: [linea('Puntos de Poder:', String(Math.ceil(Math.max(0, v.mag) / 2)) + ' (1 por cada dos magnitudes).'), linea('Rituales:', 'no necesita vis ni tiempo largo.')] }),
    'Regla de la ficha de Eiael (p. 29): copia cualquier efecto de magia hermética o santa a 1 Punto de Poder por cada dos magnitudes, sin más límite que su reserva. El libro no dice cómo redondear una magnitud impar.'),
    calc('Iluminar de Gabriel (p. 30)', [{ k: 'act', l: 'Puntuación actual de la Habilidad (o Conocimiento)', v: 0 }, { k: 'obj', l: 'Puntuación que le quiere dar', v: 5 }],
    v => {
      const a = ent(v.act), o = ent(v.obj), xp = o > a ? 5 * (o * (o + 1) - a * (a + 1)) / 2 : 0;
      return { base: null, lineas: [linea('Puntos de experiencia:', String(xp) + ' (5 por cada nivel nuevo, multiplicado por su número).'), linea('Poder de Gabriel:', xp + ' puntos (1 por punto de experiencia).'),
        linea('Límite:', o > 15 ? 'no puede: Gabriel no da a nadie una Habilidad por encima de 15.' : 'dentro del límite de 15.')] };
    }, 'Regla de la ficha de Gabriel (p. 30): Iluminar implanta cualquier Conocimiento en la mente de otro a 1 Punto de Poder por cada punto de experiencia implantado, sin pasar la Habilidad de 15. La experiencia necesaria por nivel (5 × el nivel nuevo) es del libro básico.')],
  'a-ej3': () => [
    calc('Poderes de san Miguel que se miden por puntos (p. 31)', [{ k: 'pts', l: 'Puntos de Poder gastados', v: 1 }, { k: 'niv', l: 'Nivel del efecto que quiere', v: 20 }],
    v => ({ base: null, lineas: [linea('Bendición o Castigar el mal:', 'con ' + pts(Math.max(0, v.pts)) + ', nivel ' + (Math.max(0, v.pts) * 20) + ' (puntos × 20).'),
      linea('Para un efecto de nivel ' + Math.max(0, v.niv) + ':', pts(Math.ceil(Math.max(0, v.niv) / 20)) + ' de Poder.')] }),
    'Regla de la ficha de san Miguel (p. 31): tanto la Bendición como Castigar el mal tienen un nivel igual al número de Puntos de Poder gastados × 20 (Midael no tiene poderes de este tipo).')]
};

export { CALC };
